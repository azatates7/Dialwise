import Contacts
import CryptoKit
import Foundation

/// iPhone'un rehberi. Change notification dışında her şey Work.queue üzerinde çağrılır.
final class ContactBook {
  static let shared = ContactBook()

  struct Phone {
    let number: String
    let label: String
  }

  struct Person {
    let id: Int
    let name: String
    let photo: String
    let phones: [Phone]
  }

  /// iPhone kişileri metinle, uygulama sayıyla tanır. Eşleme kalıcıdır; favoriler de burada durur,
  /// çünkü iOS yıldızı uygulamalara açmıyor.
  private struct State: Codable {
    var next = 1
    var ids: [String: Int] = [:]
    var favorites: Set<String> = []
  }

  let store = CNContactStore()
  /// Rehber değişti (başka uygulamada veya burada) ya da izin verildi.
  var onChange: (() -> Void)?

  private let state = JSONFile("contacts.json", empty: State())
  private var people: [Person]?
  private var pendingChange: DispatchWorkItem?

  static let nameKeys: [CNKeyDescriptor] = [
    CNContactFormatter.descriptorForRequiredKeys(for: .fullName),
    CNContactOrganizationNameKey as CNKeyDescriptor,
    CNContactPhoneNumbersKey as CNKeyDescriptor,
    CNContactEmailAddressesKey as CNKeyDescriptor,
  ]
  private static let listKeys = nameKeys + [CNContactThumbnailImageDataKey as CNKeyDescriptor]

  private init() {
    NotificationCenter.default.addObserver(forName: .CNContactStoreDidChange, object: nil, queue: nil) {
      [weak self] _ in
      Work.queue.async { self?.changed() }
    }
  }

  static var permission: String {
    let status = CNContactStore.authorizationStatus(for: .contacts)
    switch status {
    case .authorized: return "granted"
    case .notDetermined: return "undetermined"
    case .denied, .restricted: return "denied"
    // iOS 18: kullanıcı yalnızca bazı kişileri paylaştı.
    default: return "granted"
    }
  }

  /// Eşitleme sırasında bildirimler art arda gelir; liste bir kez yenilenir.
  func changed() {
    people = nil
    pendingChange?.cancel()
    let work = DispatchWorkItem { [weak self] in
      self?.onChange?()
      BirthdayReminders.refresh()
    }
    pendingChange = work
    Work.queue.asyncAfter(deadline: .now() + 0.4, execute: work)
  }

  func forgetList() { people = nil }

  // MARK: - Liste

  func everyone(reload: Bool = false) throws -> [Person] {
    if !reload, let people { return people }
    var found: [(identifier: String, name: String, thumbnail: Data?, phones: [Phone])] = []
    try store.enumerateContacts(with: CNContactFetchRequest(keysToFetch: ContactBook.listKeys)) { contact, _ in
      found.append(
        (
          contact.identifier, ContactBook.name(of: contact), contact.thumbnailImageData,
          contact.phoneNumbers.map {
            Phone(number: $0.value.stringValue, label: FieldKind.localized($0.label))
          }
        ))
    }
    let ids = try self.ids(for: found.map(\.identifier))
    let locale = Locale(identifier: AppSettings.isTurkish ? "tr_TR" : "en_US")
    let list = found.compactMap { item -> Person? in
      guard let id = ids[item.identifier] else { return nil }
      return Person(
        id: id, name: item.name, photo: Thumbnails.url(id: id, data: item.thumbnail), phones: item.phones)
    }.sorted {
      $0.name.compare($1.name, options: .caseInsensitive, range: nil, locale: locale) == .orderedAscending
    }
    Thumbnails.keepOnly(list.map(\.photo))
    people = list
    return list
  }

  /// Görünen ad: ad soyad, yoksa şirket, numara veya e-posta.
  static func name(of contact: CNContact) -> String {
    let candidates = [
      CNContactFormatter.string(from: contact, style: .fullName) ?? "",
      contact.organizationName,
      contact.phoneNumbers.first?.value.stringValue ?? "",
      contact.emailAddresses.first.map { $0.value as String } ?? "",
    ]
    return candidates.lazy.map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.first { !$0.isEmpty } ?? ""
  }

  func person(number: String) throws -> Person? {
    let key = PhoneKey.tail(number)
    return try everyone().first { $0.phones.contains { PhoneKey.tail($0.number) == key } }
  }

  /// Rehber izni yoksa veya kişi kayıtlı değilse boş.
  func displayName(number: String) -> String {
    guard ContactBook.permission == "granted" else { return "" }
    return (try? person(number: number))?.name ?? ""
  }

  // MARK: - Kimlikler ve favoriler

  func ids(for identifiers: [String]) throws -> [String: Int] {
    let known = try state.read().ids
    if identifiers.allSatisfy({ known[$0] != nil }) { return known }
    return try state.update { state in
      for identifier in identifiers where state.ids[identifier] == nil {
        state.ids[identifier] = state.next
        state.next += 1
      }
      return state.ids
    }
  }

  func identifier(of id: Int) throws -> String? {
    try state.read().ids.first { $0.value == id }?.key
  }

  func favoriteIds() throws -> Set<Int> {
    let state = try self.state.read()
    return Set(state.favorites.compactMap { state.ids[$0] })
  }

  func setFavorite(id: Int, _ favorite: Bool) throws {
    guard let identifier = try self.identifier(of: id) else { throw DialwiseError("Contact not found") }
    try state.update { state in
      if favorite {
        state.favorites.insert(identifier)
      } else {
        state.favorites.remove(identifier)
      }
    }
  }

  /// Kişi silinmişse nil.
  func contact(id: Int, keys: [CNKeyDescriptor]) throws -> CNContact? {
    guard let identifier = try self.identifier(of: id) else { return nil }
    do {
      return try store.unifiedContact(withIdentifier: identifier, keysToFetch: keys)
    } catch let error as CNError where error.code == .recordDoesNotExist {
      return nil
    }
  }
}

/// Kişi fotoğraflarının küçükleri. React Native dosyadan çizer; silinen kişinin fotoğrafı da silinir.
enum Thumbnails {
  private static let folder: URL? = {
    let caches = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first
    guard let folder = caches?.appendingPathComponent("photos", isDirectory: true) else { return nil }
    try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    return folder
  }()

  /// Fotoğraf değişince ad da değişir; ekranda eskisi kalmaz.
  static func url(id: Int, data: Data?) -> String {
    guard let data, let folder else { return "" }
    let hash = SHA256.hash(data: data).prefix(8).map { String(format: "%02x", $0) }.joined()
    let file = folder.appendingPathComponent("\(id)-\(hash).jpg")
    if !FileManager.default.fileExists(atPath: file.path) {
      do { try data.write(to: file, options: .atomic) } catch { return "" }
    }
    return file.absoluteString
  }

  static func keepOnly(_ urls: [String]) {
    guard let folder,
      let files = try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)
    else { return }
    let used = Set(urls.compactMap { URL(string: $0)?.lastPathComponent })
    for file in files where !used.contains(file.lastPathComponent) {
      try? FileManager.default.removeItem(at: file)
    }
  }
}

/// JavaScript'teki Contacts (src/native/Contacts.ts).
@objc(DWContactsService)
final class ContactsService: NSObject, DWContacts {
  private let book = ContactBook.shared

  var onChange: (() -> Void)? {
    get { book.onChange }
    set { book.onChange = newValue }
  }

  func list(limit: Int, offset: Int, reply: @escaping DWReply) {
    Work.run(reply) { [book] in
      // İlk sayfa rehberi yeniden okur, sonrakiler aynı okumadan verilir.
      let people = try book.everyone(reload: offset == 0)
      let favorites = try book.favoriteIds()
      return people.dropFirst(offset).prefix(limit).map { person -> [String: Any] in
        [
          "id": person.id, "name": person.name, "starred": favorites.contains(person.id), "photo": person.photo,
        ]
      }
    }
  }

  func listPhones(limit: Int, offset: Int, reply: @escaping DWReply) {
    Work.run(reply) { [book] in
      let rows = try book.everyone().flatMap { person in
        person.phones.map { phone -> [String: Any] in
          ["contactId": person.id, "number": phone.number, "label": phone.label]
        }
      }
      return Array(rows.dropFirst(offset).prefix(limit))
    }
  }

  func contact(id: Int, reply: @escaping DWReply) {
    Work.run(reply) { [book] in
      guard let person = try book.everyone().first(where: { $0.id == id }) else { return nil }
      return [
        "id": person.id,
        "name": person.name,
        "starred": try book.favoriteIds().contains(id),
        "photo": person.photo,
        "numbers": person.phones.map { ["number": $0.number, "label": $0.label] },
      ] as [String: Any]
    }
  }

  func find(number: String, reply: @escaping DWReply) {
    Work.run(reply) { [book] in try book.person(number: number)?.id ?? 0 }
  }

  func star(id: Int, starred: Bool, reply: @escaping DWReply) {
    Work.run(reply) { [book] in
      try book.setFavorite(id: id, starred)
      return nil
    }
  }
}

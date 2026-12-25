import Contacts
import UIKit
import UniformTypeIdentifiers

/// JavaScript'teki Transfer (src/native/Transfer.ts): not yedeği, rehberi dosyaya aktarma ve dosyadan alma.
@objc(DWTransferService)
final class TransferService: NSObject, DWTransfer {
  private static let cancelled = -1
  /// Tek seferde yazılan kişi sayısı.
  private static let batch = 100

  private let book = ContactBook.shared
  /// Okunan ve onay bekleyen kişiler.
  private var found: [CNContact] = []

  // MARK: - Notlar

  func exportNotes(reply: @escaping DWReply) {
    save(as: "notes", "json", reply) {
      let backup = try FollowUpStore.shared.backup()
      return (try backup.encoded(), backup.notes.count)
    }
  }

  func importNotes(reply: @escaping DWReply) {
    open([.json, .data], reply) { try FollowUpStore.shared.restore(NotesBackup.read($0)) }
  }

  // MARK: - Rehber

  func exportContacts(format: String, reply: @escaping DWReply) {
    save(as: "contacts", format == "vcf" ? "vcf" : "txt", reply) { [self] in
      try format == "vcf" ? cards(nil) : numbers()
    }
  }

  /// ids nil ise tüm rehber. Kişinin Notlar alanı ve fotoğrafı eklenmez.
  private func cards(_ ids: [Int]?) throws -> (Data, Int) {
    let keys = [CNContactVCardSerialization.descriptorForRequiredKeys()]
    var contacts: [CNContact] = []
    if let ids {
      contacts = try ids.compactMap { try book.contact(id: $0, keys: keys) }
    } else {
      try book.store.enumerateContacts(with: CNContactFetchRequest(keysToFetch: keys)) { contact, _ in
        contacts.append(contact)
      }
    }
    if contacts.isEmpty { return (Data(), 0) }
    return (try CNContactVCardSerialization.data(with: contacts), contacts.count)
  }

  /// Her satırda bir numara; aynı numara bir kez yazılır.
  private func numbers() throws -> (Data, Int) {
    var seen = Set<String>()
    let numbers = try book.everyone(reload: true).flatMap(\.phones).map(\.number)
      .filter { seen.insert(PhoneKey.normalize($0)).inserted }
    return (Data((numbers.joined(separator: "\n") + "\n").utf8), numbers.count)
  }

  func findInFile(reply: @escaping DWReply) {
    open([.vCard, .data], reply) { [self] data in
      let contacts = try CNContactVCardSerialization.contacts(with: data)
      if contacts.isEmpty { throw DialwiseError("Not a vCard file") }
      // Aynı ad ve numaralarla zaten kayıtlı olanlar ayıklanır; aynı dosya iki kez alınabilir.
      let known = Set(try book.everyone(reload: true).flatMap { person in
        person.phones.map { Self.key(person.name, $0.number) }
      })
      var seen = Set<String>()
      found = contacts.filter { contact in
        let name = ContactBook.name(of: contact)
        let keys = contact.phoneNumbers.map { Self.key(name, $0.value.stringValue) }
        if name.isEmpty || (!keys.isEmpty && known.isSuperset(of: keys)) { return false }
        let emails = contact.emailAddresses.map { $0.value as String }
        return seen.insert(([name] + keys + emails).joined(separator: "\n")).inserted
      }
      return found.count
    }
  }

  private static func key(_ name: String, _ number: String) -> String { "\(name)|\(PhoneKey.tail(number))" }

  func importFound(reply: @escaping DWReply) {
    Work.run(reply) { [self] in
      let contacts = found
      found = []
      var notes: [NotesBackup.Item] = []
      var added = 0
      while added < contacts.count {
        let part = contacts[added..<min(added + Self.batch, contacts.count)]
        let request = CNSaveRequest()
        for contact in part {
          request.add(Self.copy(contact), toContainerWithIdentifier: nil)
          // Rehberin Notlar alanına yazılamıyor; not kaybolmasın diye uygulamanın notlarına eklenir.
          if contact.isKeyAvailable(CNContactNoteKey), !contact.note.isEmpty,
            let number = contact.phoneNumbers.first?.value.stringValue
          {
            notes.append(
              .init(number: PhoneKey.normalize(number), text: contact.note, createdAt: FollowUpStore.now))
          }
        }
        try book.store.execute(request)
        added += part.count
      }
      book.forgetList()
      _ = try? FollowUpStore.shared.restore(notes)
      return added
    }
  }

  /// Notlar dışındaki bilgiler. Dosyadan gelen kişi olduğu gibi kaydedilirse Notlar izni istenir.
  private static func copy(_ from: CNContact) -> CNMutableContact {
    let to = CNMutableContact()
    to.contactType = from.contactType
    to.namePrefix = from.namePrefix
    to.givenName = from.givenName
    to.middleName = from.middleName
    to.familyName = from.familyName
    to.nameSuffix = from.nameSuffix
    to.nickname = from.nickname
    to.organizationName = from.organizationName
    to.departmentName = from.departmentName
    to.jobTitle = from.jobTitle
    to.phoneNumbers = from.phoneNumbers
    to.emailAddresses = from.emailAddresses
    to.postalAddresses = from.postalAddresses
    to.urlAddresses = from.urlAddresses
    to.birthday = from.birthday
    to.dates = from.dates
    to.contactRelations = from.contactRelations
    to.socialProfiles = from.socialProfiles
    to.instantMessageAddresses = from.instantMessageAddresses
    to.imageData = from.imageData
    return to
  }

  func shareCards(ids: [NSNumber], reply: @escaping DWReply) {
    Work.queue.async { [self] in
      do {
        let (data, count) = try cards(ids.map(\.intValue))
        if count == 0 { throw DialwiseError("Contact not found") }
        let file = try Self.temporary("contacts.vcf", data)
        DispatchQueue.main.async {
          let screen = UIActivityViewController(activityItems: [file], applicationActivities: nil)
          screen.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: file) }
          Presenter.present(screen) { _ in }
          reply(nil, nil)
        }
      } catch {
        reply(nil, error)
      }
    }
  }

  // MARK: - Dosya

  private static func temporary(_ name: String, _ data: Data) throws -> URL {
    let file = FileManager.default.temporaryDirectory.appendingPathComponent(name)
    try data.write(to: file, options: .atomic)
    return file
  }

  /// Kullanıcının seçtiği yere yazar. Yazılacak bir şey yoksa ekran açılmadan 0 döner.
  private func save(
    as name: String, _ type: String, _ reply: @escaping DWReply, content: @escaping () throws -> (Data, Int)
  ) {
    Work.queue.async {
      do {
        let (data, count) = try content()
        if count == 0 {
          reply(0, nil)
          return
        }
        let day = DateFormatter()
        day.locale = Locale(identifier: "en_US_POSIX")
        day.dateFormat = "yyyy-MM-dd"
        let file = try Self.temporary("dialwise-\(name)-\(day.string(from: Date())).\(type)", data)
        DispatchQueue.main.async {
          FilePicker.save(file) { result in
            try? FileManager.default.removeItem(at: file)
            switch result {
            case .success(let saved): reply(saved == nil ? Self.cancelled : count, nil)
            case .failure(let error): reply(nil, error)
            }
          }
        }
      } catch {
        reply(nil, error)
      }
    }
  }

  private func open(_ types: [UTType], _ reply: @escaping DWReply, read: @escaping (Data) throws -> Int) {
    DispatchQueue.main.async {
      FilePicker.open(types) { result in
        switch result {
        case .failure(let error): reply(nil, error)
        case .success(nil): reply(Self.cancelled, nil)
        case .success(let file?):
          Work.run(reply) {
            defer { try? FileManager.default.removeItem(at: file) }
            return try read(Data(contentsOf: file))
          }
        }
      }
    }
  }
}

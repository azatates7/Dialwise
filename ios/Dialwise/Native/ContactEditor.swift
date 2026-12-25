import Contacts
import Foundation

/// JavaScript'teki ContactEditor (src/native/ContactEditor.ts): kişi kartı, kaydetme, silme.
/// Rehberdeki Notlar alanı Apple'ın ayrı iznini ister; hiç okunmaz ve değiştirilmez.
@objc(DWContactEditorService)
final class ContactEditorService: NSObject, DWContactEditor {
  /// Tek seferde silinebilecek kişi sayısı. Ekran da aynı sınırı uygular (src/native/ContactEditor.ts).
  private static let maxDelete = 3

  private static let keys: [CNKeyDescriptor] =
    ContactBook.nameKeys
    + [
      CNContactTypeKey, CNContactNamePrefixKey, CNContactGivenNameKey, CNContactMiddleNameKey,
      CNContactFamilyNameKey, CNContactNameSuffixKey, CNContactJobTitleKey, CNContactBirthdayKey,
      CNContactPostalAddressesKey, CNContactUrlAddressesKey, CNContactThumbnailImageDataKey, CNContactImageDataKey,
    ].map { $0 as CNKeyDescriptor }

  private let book = ContactBook.shared
  /// Karttaki satırların uygulamadaki numarası; uygulama açık kaldıkça geçerlidir.
  private var rowIds: [String: Int] = [:]
  private var rowNames: [Int: String] = [:]

  private func rowId(_ identifier: String) -> Int {
    if let id = rowIds[identifier] { return id }
    let id = rowIds.count + 1
    rowIds[identifier] = id
    rowNames[id] = identifier
    return id
  }

  // MARK: - Okuma

  func card(id: Int, reply: @escaping DWReply) {
    Work.run(reply) { [self] in
      guard let contact = try book.contact(id: id, keys: Self.keys) else { return nil }
      return [
        "id": id,
        "name": ContactBook.name(of: contact),
        "photo": Thumbnails.url(id: id, data: contact.thumbnailImageData),
        "starred": try book.favoriteIds().contains(id),
        "phones": rows(contact.phoneNumbers, .phone) { $0.stringValue },
        "emails": rows(contact.emailAddresses, .email) { $0 as String },
        "addresses": rows(contact.postalAddresses, .address, text: Self.address),
        "websites": rows(contact.urlAddresses, .website) { $0 as String },
        "company": contact.organizationName,
        "title": contact.jobTitle,
        "birthday": Self.birthday(contact.birthday),
        "note": "",
        "groups": [String](),
        "ringtone": "",
        "accounts": [String](),
        "links": [[String: Any]](),
      ] as [String: Any]
    }
  }

  private func rows<Value: NSObject & NSCopying & NSSecureCoding>(_ values: [CNLabeledValue<Value>], _ kind: FieldKind, text: (Value) -> String)
    -> [[String: Any]]
  {
    values.map { item in
      [
        "ids": [rowId(item.identifier)],
        "value": text(item.value),
        "type": kind.typeId(for: item.label),
        "label": FieldKind.localized(item.label),
        "readOnly": false,
      ]
    }
  }

  private static func address(_ address: CNPostalAddress) -> String {
    CNPostalAddressFormatter.string(from: address, style: .mailingAddress)
      .trimmingCharacters(in: .whitespacesAndNewlines)
  }

  /// "1990-05-12" veya yılı yoksa "--05-12".
  static func birthday(_ date: DateComponents?) -> String {
    guard let date, let month = date.month, let day = date.day else { return "" }
    let monthDay = String(format: "%02d-%02d", month, day)
    // Bazı hesaplar yılı olmayan tarihi 1604 yılıyla saklar.
    guard let year = date.year, year != 1604 else { return "--" + monthDay }
    return String(format: "%04d-", year) + monthDay
  }

  private static func date(_ text: String) -> DateComponents? {
    let parts = text.suffix(5).split(separator: "-").compactMap { Int($0) }
    guard parts.count == 2 else { return nil }
    var date = DateComponents(calendar: Calendar(identifier: .gregorian))
    date.month = parts[0]
    date.day = parts[1]
    if !text.hasPrefix("--") { date.year = Int(text.prefix(4)) }
    return date
  }

  func fieldTypes(kind: String) -> [[String: Any]] {
    FieldKind(rawValue: kind)?.types ?? []
  }

  // MARK: - Yazma

  private struct Edit {
    let rows: [Int]
    let value: String
    let type: Int
    let label: String

    init(_ values: [String: Any]) {
      rows = (values["ids"] as? [NSNumber] ?? []).map(\.intValue)
      value = values["value"] as? String ?? ""
      type = (values["type"] as? NSNumber)?.intValue ?? 0
      label = values["label"] as? String ?? ""
    }
  }

  func save(form: [String: Any], reply: @escaping DWReply) {
    Work.run(reply) { [self] in
      let id = (form["id"] as? NSNumber)?.intValue ?? 0
      let contact: CNMutableContact
      if id == 0 {
        contact = CNMutableContact()
      } else {
        guard let found = try book.contact(id: id, keys: Self.keys),
          let copy = found.mutableCopy() as? CNMutableContact
        else { throw DialwiseError("Contact not found") }
        contact = copy
      }
      func text(_ key: String) -> String { form[key] as? String ?? "" }
      func edits(_ key: String) -> [Edit] { (form[key] as? [[String: Any]] ?? []).map(Edit.init) }
      let removed = Set(try (form["removed"] as? [NSNumber] ?? []).map { try rowName($0.intValue) })

      // Ad, numaralar değişmeden önce karşılaştırılır: adı olmayan kişide numara ad yerine görünür.
      let name = text("name")
      if id == 0 || name != ContactBook.name(of: contact) { setName(name, of: contact) }
      contact.phoneNumbers = try merge(
        contact.phoneNumbers, edits("phones"), removed, .phone, text: { $0.stringValue },
        make: { CNPhoneNumber(stringValue: $0) })
      contact.emailAddresses = try merge(
        contact.emailAddresses, edits("emails"), removed, .email, text: { $0 as String }, make: { $0 as NSString })
      contact.urlAddresses = try merge(
        contact.urlAddresses, edits("websites"), removed, .website, text: { $0 as String }, make: { $0 as NSString })
      contact.postalAddresses = try merge(
        contact.postalAddresses, edits("addresses"), removed, .address, text: Self.address,
        make: {
          let address = CNMutablePostalAddress()
          address.street = $0
          return address
        })
      if contact.organizationName != text("company") { contact.organizationName = text("company") }
      if contact.jobTitle != text("title") { contact.jobTitle = text("title") }
      if Self.birthday(contact.birthday) != text("birthday") { contact.birthday = Self.date(text("birthday")) }
      switch text("photo") {
      case "": break
      case "remove": contact.imageData = nil
      case let picked: contact.imageData = try PickedPhoto.data(picked)
      }

      let request = CNSaveRequest()
      if id == 0 {
        request.add(contact, toContainerWithIdentifier: nil)
      } else {
        request.update(contact)
      }
      try book.store.execute(request)
      book.forgetList()
      return try book.ids(for: [contact.identifier])[contact.identifier] ?? id
    }
  }

  private func rowName(_ id: Int) throws -> String {
    guard let name = rowNames[id] else { throw DialwiseError("The contact was changed elsewhere") }
    return name
  }

  /// Son sözcük soyad, kalanı ad olur. Kullanıcı adı değiştirmediyse hiç çağrılmaz.
  private func setName(_ name: String, of contact: CNMutableContact) {
    let words = name.split(whereSeparator: \.isWhitespace).map(String.init)
    contact.namePrefix = ""
    contact.middleName = ""
    contact.nameSuffix = ""
    contact.givenName = words.count > 1 ? words.dropLast().joined(separator: " ") : words.first ?? ""
    contact.familyName = words.count > 1 ? words.last ?? "" : ""
    if !words.isEmpty { contact.contactType = .person }
  }

  /// Formda dokunulmayan satır rehberde olduğu gibi kalır.
  private func merge<Value: NSObject & NSCopying & NSSecureCoding>(
    _ existing: [CNLabeledValue<Value>], _ edits: [Edit], _ removed: Set<String>, _ kind: FieldKind,
    text: (Value) -> String, make: (String) -> Value
  ) throws -> [CNLabeledValue<Value>] {
    var changed: [String: Edit] = [:]
    for edit in edits {
      for row in edit.rows { changed[try rowName(row)] = edit }
    }
    let kept = existing.compactMap { item -> CNLabeledValue<Value>? in
      if removed.contains(item.identifier) { return nil }
      guard let edit = changed[item.identifier] else { return item }
      let label = kind.label(type: edit.type, custom: edit.label, current: item.label)
      if text(item.value).trimmingCharacters(in: .whitespacesAndNewlines) == edit.value {
        return label == item.label ? item : item.settingLabel(label)
      }
      return item.settingLabel(label, value: make(edit.value))
    }
    let added = edits.filter(\.rows.isEmpty).map { edit in
      CNLabeledValue(label: kind.label(type: edit.type, custom: edit.label, current: nil), value: make(edit.value))
    }
    return kept + added
  }

  func remove(ids: [NSNumber], reply: @escaping DWReply) {
    Work.run(reply) { [book] in
      guard (1...Self.maxDelete).contains(ids.count) else {
        throw DialwiseError("At most \(Self.maxDelete) contacts can be deleted at once")
      }
      let request = CNSaveRequest()
      var count = 0
      for id in ids {
        let contact = try book.contact(id: id.intValue, keys: [CNContactIdentifierKey as CNKeyDescriptor])
        if let copy = contact?.mutableCopy() as? CNMutableContact {
          request.delete(copy)
          count += 1
        }
      }
      if count > 0 { try book.store.execute(request) }
      book.forgetList()
      return count
    }
  }

  // MARK: - Fotoğraf ve doğum günü

  func pickPhoto(camera: Bool, reply: @escaping DWReply) {
    DispatchQueue.main.async { PhotoPicker.pick(camera: camera, reply: reply) }
  }

  func updateBirthdays() {
    BirthdayReminders.refresh(ask: true)
  }
}

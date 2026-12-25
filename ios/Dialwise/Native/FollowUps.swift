import Foundation

struct Note: Codable {
  let id: Int
  /// Uluslararası biçimde (PhoneKey.normalize).
  let number: String
  let text: String
  /// Epoch ms.
  let createdAt: Int64
}

struct Reminder: Codable {
  let id: Int
  let number: String
  let note: String
  let dueAt: Int64
}

/// Not yedeğinin dosya biçimi. Android'deki NotesBackup.kt ile aynıdır: yedek iki telefonda da açılır.
struct NotesBackup: Codable {
  struct Item: Codable, Hashable {
    let number: String
    let text: String
    let createdAt: Int64
  }

  static let fileType = "dialwise-notes"
  static let fileVersion = 1

  var type = NotesBackup.fileType
  var version = NotesBackup.fileVersion
  var notes: [Item]

  func encoded() throws -> Data {
    let encoder = JSONEncoder()
    encoder.outputFormatting = [.prettyPrinted, .withoutEscapingSlashes]
    return try encoder.encode(self)
  }

  /// Dosya bir not yedeği değilse hata verir.
  static func read(_ data: Data) throws -> [Item] {
    let mark = Data([0xEF, 0xBB, 0xBF])
    let content = data.starts(with: mark) ? Data(data.dropFirst(mark.count)) : data
    let backup = try JSONDecoder().decode(NotesBackup.self, from: content)
    guard backup.type == fileType else { throw DialwiseError("Not a notes backup") }
    guard backup.version <= fileVersion else { throw DialwiseError("The backup was made by a newer version") }
    return backup.notes.filter { !isBlank($0.number) && !isBlank($0.text) }
  }

  private static func isBlank(_ text: String) -> Bool {
    text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
  }
}

/// Notlar ve kullanıcının kurduğu geri arama hatırlatmaları. Yalnızca Work.queue üzerinde kullanılır.
final class FollowUpStore {
  static let shared = FollowUpStore()

  private struct State: Codable {
    var next = 1
    var notes: [Note] = []
    var reminders: [Reminder] = []

    mutating func newId() -> Int {
      defer { next += 1 }
      return next
    }
  }

  private let file = JSONFile("followups.json", empty: State())
  static var now: Int64 { Int64(Date().timeIntervalSince1970 * 1000) }

  func addNote(number: String, text: String) throws {
    try file.update { state in
      let id = state.newId()
      state.notes.append(Note(id: id, number: PhoneKey.normalize(number), text: text, createdAt: Self.now))
    }
  }

  /// Yeniden eskiye.
  func notes() throws -> [Note] {
    try file.read().notes.sorted { ($0.createdAt, $0.id) > ($1.createdAt, $1.id) }
  }

  func deleteNote(id: Int) throws {
    try file.update { $0.notes.removeAll { $0.id == id } }
  }

  func backup() throws -> NotesBackup {
    NotesBackup(notes: try notes().map { .init(number: $0.number, text: $0.text, createdAt: $0.createdAt) })
  }

  /// Telefonda olmayan notları ekler, eklenen sayısını döndürür.
  func restore(_ items: [NotesBackup.Item]) throws -> Int {
    var known = Set(try backup().notes)
    let new = items.filter { known.insert($0).inserted }
    if new.isEmpty { return 0 }
    try file.update { state in
      for item in new {
        let id = state.newId()
        state.notes.append(Note(id: id, number: item.number, text: item.text, createdAt: item.createdAt))
      }
    }
    return new.count
  }

  func addReminder(number: String, note: String, dueAt: Int64) throws -> Reminder {
    try file.update { state in
      state.reminders.removeAll { $0.dueAt <= Self.now }
      let reminder = Reminder(id: state.newId(), number: number, note: note, dueAt: dueAt)
      state.reminders.append(reminder)
      return reminder
    }
  }

  /// Henüz zamanı gelmemiş olanlar.
  func reminders() throws -> [Reminder] {
    try file.read().reminders.filter { $0.dueAt > Self.now }.sorted { $0.dueAt < $1.dueAt }
  }

  func deleteReminder(id: Int) throws {
    try file.update { $0.reminders.removeAll { $0.id == id } }
  }
}

/// JavaScript'teki FollowUps (src/native/FollowUps.ts).
@objc(DWFollowUpsService)
final class FollowUpsService: NSObject, DWFollowUps {
  private let store = FollowUpStore.shared

  func save(number: String, note: String, remindAt: Double, reply: @escaping DWReply) {
    guard remindAt > 0 else {
      Work.run(reply) { [store] in
        if !note.isEmpty { try store.addNote(number: number, text: note) }
        return true
      }
      return
    }
    // Bildirim izni ilk hatırlatmada istenir. Verilmezse hatırlatma yine kaydedilir, ekran uyarır.
    Notifications.authorize { [store] allowed in
      Work.run(reply) {
        if !note.isEmpty { try store.addNote(number: number, text: note) }
        Notifications.schedule(try store.addReminder(number: number, note: note, dueAt: Int64(remindAt)))
        return allowed
      }
    }
  }

  func notes(numbers: [String], reply: @escaping DWReply) {
    Work.run(reply) { [store] in
      let keys = Set(numbers.map(PhoneKey.tail))
      return try store.notes().filter { keys.contains(PhoneKey.tail($0.number)) }.map { note -> [String: Any] in
        ["id": note.id, "text": note.text, "date": note.createdAt]
      }
    }
  }

  func allNotes(reply: @escaping DWReply) {
    Work.run(reply) { [store] in
      var names: [String: String] = [:]
      return try store.notes().map { note -> [String: Any] in
        let name = names[note.number] ?? ContactBook.shared.displayName(number: note.number)
        names[note.number] = name
        return ["id": note.id, "text": note.text, "date": note.createdAt, "number": note.number, "name": name]
      }
    }
  }

  func deleteNote(id: Int, reply: @escaping DWReply) {
    Work.run(reply) { [store] in
      try store.deleteNote(id: id)
      return nil
    }
  }

  func reminders(numbers: [String], reply: @escaping DWReply) {
    Work.run(reply) { [store] in
      let keys = Set(numbers.map(PhoneKey.tail))
      return try store.reminders().filter { keys.contains(PhoneKey.tail($0.number)) }.map { item -> [String: Any] in
        ["id": item.id, "date": item.dueAt]
      }
    }
  }

  func cancelReminder(id: Int, reply: @escaping DWReply) {
    Work.run(reply) { [store] in
      try store.deleteReminder(id: id)
      Notifications.cancel(reminder: id)
      return nil
    }
  }

  func pickTime(reply: @escaping DWReply) {
    DispatchQueue.main.async { TimePicker.pick(reply: reply) }
  }
}

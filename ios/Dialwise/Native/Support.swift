import Foundation

/// Rehber ve dosya işleri tek sırada, ana iş parçacığının dışında yapılır.
enum Work {
  static let queue = DispatchQueue(label: "com.azatates.dialwise.work", qos: .userInitiated)

  static func run(_ reply: @escaping DWReply, _ block: @escaping () throws -> Any?) {
    queue.async {
      do {
        reply(try block(), nil)
      } catch {
        reply(nil, error)
      }
    }
  }
}

struct DialwiseError: LocalizedError {
  let text: String
  init(_ text: String) { self.text = text }
  var errorDescription: String? { text }
}

/// Uygulamanın özel alanında duran bir JSON dosyası. Yalnızca Work.queue üzerinde kullanılır.
final class JSONFile<Value: Codable> {
  private let name: String
  private let empty: Value
  private var cache: Value?

  init(_ name: String, empty: Value) {
    self.name = name
    self.empty = empty
  }

  private func url() throws -> URL {
    try FileManager.default
      .url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
      .appendingPathComponent(name)
  }

  /// Dosya var ama okunamıyorsa hata verir: üstüne boş veri yazılmaz.
  func read() throws -> Value {
    if let cache { return cache }
    let file = try url()
    guard FileManager.default.fileExists(atPath: file.path) else { return empty }
    let value = try JSONDecoder().decode(Value.self, from: Data(contentsOf: file))
    cache = value
    return value
  }

  @discardableResult
  func update<Result>(_ change: (inout Value) throws -> Result) throws -> Result {
    var value = try read()
    let result = try change(&value)
    try JSONEncoder().encode(value).write(to: url(), options: .atomic)
    cache = value
    return result
  }
}

/// JavaScript'in yazdığı ayarlar (src/store/settings.ts).
enum AppSettings {
  private static var values: [String: Any] {
    guard let text = UserDefaults.standard.string(forKey: "settings"),
      let json = try? JSONSerialization.jsonObject(with: Data(text.utf8))
    else { return [:] }
    return json as? [String: Any] ?? [:]
  }

  static var birthdayReminder: Bool { values["birthdayReminder"] as? Bool ?? false }

  static var isTurkish: Bool {
    switch values["language"] as? String {
    case "tr": return true
    case "en": return false
    default: return Locale.preferredLanguages.first?.hasPrefix("tr") ?? false
    }
  }
}

/// Bildirimlerde ve sistem ekranlarında görünen metinler; diğerleri src/i18n'de.
enum Texts {
  private static func pick(_ tr: String, _ en: String) -> String { AppSettings.isTurkish ? tr : en }

  static func callBack(_ who: String) -> String { pick("Geri ara: \(who)", "Call back: \(who)") }
  static var callBackBody: String {
    pick("Geri aramak için hatırlatma kurmuştun.", "You asked to be reminded to call back.")
  }
  static func birthday(_ who: String) -> String { pick("Bugün \(who) kişisinin doğum günü", "\(who)'s birthday") }
  static var birthdayBody: String {
    pick("Aramak veya mesaj göndermek için dokun.", "Tap to call or send a message.")
  }
  static var notificationsOff: String {
    pick(
      "Bildirimler kapalı olduğu için hatırlatma gösterilemeyecek.",
      "Reminders can't be shown because notifications are off."
    )
  }
  static var call: String { pick("Ara", "Call") }
  static var message: String { pick("Mesaj", "Message") }
  static var pickTime: String { pick("Saat seç", "Pick a time") }
  static var cancel: String { pick("Vazgeç", "Cancel") }
  static var done: String { pick("Tamam", "Done") }
}

/// Aynı numaranın farklı yazımlarını (0555…, +90555…) eşleştirir.
enum PhoneKey {
  /// Dahili numara (virgül veya noktalı virgülden sonrası) sayılmaz.
  private static func onlyDigits(_ number: String) -> String {
    let main = number.prefix { $0 != "," && $0 != ";" }
    return String(main.filter { $0.isASCII && $0.isNumber })
  }

  /// Notların saklandığı biçim. Türkiye numaralarında Android'dekiyle aynıdır: yedek iki telefonda da eşleşir.
  static func normalize(_ number: String) -> String {
    let digits = onlyDigits(number)
    if digits.isEmpty { return number }
    if number.trimmingCharacters(in: .whitespaces).hasPrefix("+") { return "+" + digits }
    if digits.hasPrefix("00") { return "+" + digits.dropFirst(2) }
    guard Locale.current.regionCode == "TR" else { return digits }
    if digits.count == 11, digits.hasPrefix("0") { return "+9" + digits }
    if digits.count == 10, let first = digits.first, "2345".contains(first) { return "+90" + digits }
    return digits
  }

  /// Karşılaştırma için son 10 hane (JavaScript'teki tail ile aynı).
  static func tail(_ number: String) -> String {
    let digits = onlyDigits(number)
    return digits.isEmpty ? number : String(digits.suffix(10))
  }
}

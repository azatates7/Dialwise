import Contacts
import UIKit
import UserNotifications

/// Dokunulan bildirimin adresi. JavaScript hazır olunca alır (src/native/Links.ios.ts).
enum LinkInbox {
  private static let lock = NSLock()
  private static var pending = ""
  private static var listener: (() -> Void)?

  static var onLink: (() -> Void)? {
    get { lock.withLock { listener } }
    set { lock.withLock { listener = newValue } }
  }

  static func open(_ link: String) {
    lock.withLock { pending = link }
    onLink?()
  }

  static func take() -> String {
    lock.withLock {
      defer { pending = "" }
      return pending
    }
  }
}

/// Geri arama bildirimleri: dokununca numara tuş takımında açılır; Ara ve Mesaj doğrudan çalışır.
final class Notifications: NSObject, UNUserNotificationCenterDelegate {
  private static let shared = Notifications()
  private static let center = UNUserNotificationCenter.current()
  private static let category = "callback"

  /// Uygulama açılırken çağrılır: bildirime dokunularak açıldıysa adres kaçmasın.
  static func start() {
    center.delegate = shared
  }

  static func authorize(_ done: @escaping (Bool) -> Void) {
    center.requestAuthorization(options: [.alert, .sound]) { allowed, _ in done(allowed) }
  }

  static func dialable(_ number: String) -> String {
    number.filter { ($0.isASCII && $0.isNumber) || "+*,;".contains($0) }
  }

  static func schedule(_ reminder: Reminder) {
    // Düğmelerin dili ayardan gelir.
    let actions = [
      UNNotificationAction(identifier: "tel", title: Texts.call, options: .foreground),
      UNNotificationAction(identifier: "sms", title: Texts.message, options: .foreground),
    ]
    center.setNotificationCategories([
      UNNotificationCategory(identifier: category, actions: actions, intentIdentifiers: [], options: [])
    ])
    let content = UNMutableNotificationContent()
    let name = ContactBook.shared.displayName(number: reminder.number)
    content.title = Texts.callBack(name.isEmpty ? reminder.number : name)
    content.body = reminder.note.isEmpty ? Texts.callBackBody : reminder.note
    content.sound = .default
    content.categoryIdentifier = category
    let number = dialable(reminder.number)
    content.userInfo = ["link": "tel:\(number)", "number": number]
    let seconds = max(1, Double(reminder.dueAt - FollowUpStore.now) / 1000)
    let trigger = UNTimeIntervalNotificationTrigger(timeInterval: seconds, repeats: false)
    center.add(UNNotificationRequest(identifier: "callback:\(reminder.id)", content: content, trigger: trigger))
  }

  static func cancel(reminder id: Int) {
    center.removePendingNotificationRequests(withIdentifiers: ["callback:\(id)"])
  }

  // MARK: - UNUserNotificationCenterDelegate

  func userNotificationCenter(
    _ center: UNUserNotificationCenter, willPresent notification: UNNotification,
    withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
  ) {
    completionHandler([.banner, .list, .sound])
  }

  func userNotificationCenter(
    _ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
    withCompletionHandler completionHandler: @escaping () -> Void
  ) {
    let info = response.notification.request.content.userInfo
    let action = response.actionIdentifier
    DispatchQueue.main.async {
      if action == "tel" || action == "sms" {
        if let number = info["number"] as? String, let url = URL(string: "\(action):\(number)") {
          UIApplication.shared.open(url)
        }
      } else if action == UNNotificationDefaultActionIdentifier, let link = info["link"] as? String {
        LinkInbox.open(link)
      }
      completionHandler()
    }
  }
}

/// Doğum günü sabahı 09.00 bildirimi. Varsayılan kapalı (src/store/settings.ts, birthdayReminder).
/// iOS bir uygulamanın en çok 64 bekleyen bildirimini tutar: en yakın 40 doğum günü kurulur,
/// uygulama açıldıkça ve rehber değiştikçe yenilenir. Kalan yer geri arama hatırlatmalarınındır.
enum BirthdayReminders {
  private static let limit = 40
  private static let prefix = "birthday:"
  private static let hour = 9

  /// ask: ayar yeni açıldı; bildirim izni istenir, kapalıysa uyarılır.
  static func refresh(ask: Bool = false) {
    guard ask, AppSettings.birthdayReminder else {
      Work.queue.async(execute: rebuild)
      return
    }
    Notifications.authorize { allowed in
      if !allowed {
        DispatchQueue.main.async { Toast.show(Texts.notificationsOff, seconds: 3.5) }
      }
      Work.queue.async(execute: rebuild)
    }
  }

  private static func rebuild() {
    let requests: [UNNotificationRequest]
    do {
      requests = try AppSettings.birthdayReminder && ContactBook.permission == "granted" ? upcoming() : []
    } catch {
      return  // Rehber şu an okunamadı: kurulu olanlar kalsın.
    }
    let center = UNUserNotificationCenter.current()
    center.getPendingNotificationRequests { pending in
      let keep = Set(requests.map(\.identifier))
      let stale = pending.map(\.identifier).filter { $0.hasPrefix(prefix) && !keep.contains($0) }
      center.removePendingNotificationRequests(withIdentifiers: stale)
      // Aynı kimlikle eklenen bildirim eskisinin yerine geçer.
      requests.forEach { center.add($0) }
    }
  }

  private static func upcoming() throws -> [UNNotificationRequest] {
    let book = ContactBook.shared
    var people: [(identifier: String, name: String, date: Date, month: Int, day: Int)] = []
    let request = CNContactFetchRequest(
      keysToFetch: ContactBook.nameKeys + [CNContactBirthdayKey as CNKeyDescriptor])
    let now = Date()
    try book.store.enumerateContacts(with: request) { contact, _ in
      guard let month = contact.birthday?.month, let day = contact.birthday?.day,
        let date = next(month: month, day: day, after: now)
      else { return }
      people.append((contact.identifier, ContactBook.name(of: contact), date, month, day))
    }
    let nearest = people.filter { !$0.name.isEmpty }.sorted { $0.date < $1.date }.prefix(limit)
    let ids = try book.ids(for: nearest.map(\.identifier))
    return nearest.compactMap { person in
      guard let id = ids[person.identifier] else { return nil }
      let content = UNMutableNotificationContent()
      content.title = Texts.birthday(person.name)
      content.body = Texts.birthdayBody
      content.sound = .default
      content.userInfo = ["link": "dialwise://contact/\(id)"]
      let leapDay = person.month == 2 && person.day == 29
      // Her yıl yinelenir; 29 Şubat'ın günü yıla göre değiştiği için yalnızca bir sonraki kurulur.
      let when =
        leapDay
        ? Calendar.current.dateComponents([.year, .month, .day, .hour], from: person.date)
        : DateComponents(month: person.month, day: person.day, hour: hour)
      let trigger = UNCalendarNotificationTrigger(dateMatching: when, repeats: !leapDay)
      return UNNotificationRequest(identifier: prefix + String(id), content: content, trigger: trigger)
    }
  }

  /// 29 Şubat, artık yıl değilse 28 Şubat'ta hatırlatılır.
  static func next(month: Int, day: Int, after now: Date) -> Date? {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = .current
    let year = calendar.component(.year, from: now)
    return [year, year + 1].lazy.compactMap { year -> Date? in
      let isLeap = (year % 4 == 0 && year % 100 != 0) || year % 400 == 0
      let actual = month == 2 && day == 29 && !isLeap ? 28 : day
      return calendar.date(from: DateComponents(year: year, month: month, day: actual, hour: hour))
    }.first { $0 > now }
  }
}

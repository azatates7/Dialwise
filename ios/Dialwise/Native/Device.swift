import AVFoundation
import Foundation

/// JavaScript'teki NativeDevice (src/specs/NativeDevice.ts).
@objc(DWDeviceService)
final class DeviceService: NSObject, DWDevice {
  var onLink: (() -> Void)? {
    get { LinkInbox.onLink }
    set { LinkInbox.onLink = newValue }
  }

  func contactsPermission() -> String { ContactBook.permission }

  func requestContacts(reply: @escaping DWReply) {
    ContactBook.shared.store.requestAccess(for: .contacts) { granted, _ in
      reply(granted, nil)
      if granted { Work.queue.async { ContactBook.shared.changed() } }
    }
  }

  func showToast(text: String, seconds: Double) {
    DispatchQueue.main.async { Toast.show(text, seconds: seconds) }
  }

  func playKeyTone(key: String) { KeyTones.shared.play(key) }

  func composeMessage(numbers: [String], reply: @escaping DWReply) {
    DispatchQueue.main.async { MessageScreen.open(numbers, reply: reply) }
  }

  func takeLink() -> String { LinkInbox.take() }
}

/// Tuş sesleri (DTMF). Uygulamada üretilir; telefon sessizdeyken çalmaz, çalan müziği kesmez.
final class KeyTones {
  static let shared = KeyTones()

  private static let rows = [697.0, 770, 852, 941]
  private static let columns = [1209.0, 1336, 1477]
  private static let keys = Array("123456789*0#")
  private static let rate = 22_050
  private static let seconds = 0.12

  private let queue = DispatchQueue(label: "com.azatates.dialwise.tones", qos: .userInteractive)
  private var players: [Character: AVAudioPlayer] = [:]
  private var ready = false

  func play(_ key: String) {
    guard let key = key.first else { return }
    queue.async { [self] in
      if !ready {
        try? AVAudioSession.sharedInstance().setCategory(.ambient)
        ready = true
      }
      if players[key] == nil, let index = Self.keys.firstIndex(of: key) {
        players[key] = try? AVAudioPlayer(data: Self.wave(Self.rows[index / 3], Self.columns[index % 3]))
      }
      players[key]?.currentTime = 0
      players[key]?.play()
    }
  }

  /// 16 bit tek kanallı WAV.
  private static func wave(_ low: Double, _ high: Double) -> Data {
    let count = Int(Double(rate) * seconds)
    // Başta ve sonda çıtlama olmasın diye ses yumuşak açılıp kapanır.
    let fade = Double(rate) * 0.008
    var data = Data()
    func append<Number: FixedWidthInteger>(_ value: Number) {
      withUnsafeBytes(of: value.littleEndian) { data.append(contentsOf: $0) }
    }
    data.append(contentsOf: "RIFF".utf8)
    append(UInt32(36 + count * 2))
    data.append(contentsOf: "WAVEfmt ".utf8)
    append(UInt32(16))
    append(UInt16(1))
    append(UInt16(1))
    append(UInt32(rate))
    append(UInt32(rate * 2))
    append(UInt16(2))
    append(UInt16(16))
    data.append(contentsOf: "data".utf8)
    append(UInt32(count * 2))
    for i in 0..<count {
      let time = Double(i) / Double(rate)
      let volume = min(1, Double(i) / fade, Double(count - i) / fade) * 0.18
      let sample = (sin(2 * .pi * low * time) + sin(2 * .pi * high * time)) * volume
      append(Int16(sample * Double(Int16.max)))
    }
    return data
  }
}

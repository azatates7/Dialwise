import MessageUI
import UIKit
import UniformTypeIdentifiers

/// Sistem ekranlarını açar.
@MainActor
enum Presenter {
  static var window: UIWindow? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    let scene = scenes.first { $0.activationState == .foregroundActive } ?? scenes.first
    return scene?.windows.first { $0.isKeyWindow } ?? scene?.windows.first
  }

  /// React Native'in seçenek listesi yeni kapanıyorsa bitmesi beklenir; yoksa açılan ekran onunla birlikte kapanır.
  static func present(_ screen: UIViewController, failed: @escaping (Error) -> Void) {
    Task {
      for _ in 0..<60 {
        if let top = topScreen(), !isLeaving(top) {
          screen.popoverPresentationController?.sourceView = top.view
          top.present(screen, animated: true)
          return
        }
        try? await Task.sleep(nanoseconds: 50_000_000)
      }
      failed(DialwiseError("The screen could not be opened"))
    }
  }

  private static func topScreen() -> UIViewController? {
    var top = window?.rootViewController
    while let next = top?.presentedViewController { top = next }
    return top
  }

  private static func isLeaving(_ screen: UIViewController) -> Bool {
    screen.isBeingDismissed || screen.isBeingPresented
      || String(describing: type(of: screen)).contains("ModalHost")
  }
}

/// Ekranın altında kısa süre görünen yazı.
@MainActor
enum Toast {
  private static weak var current: UIView?

  static func show(_ text: String, seconds: Double) {
    guard let window = Presenter.window else { return }
    current?.removeFromSuperview()
    let label = UILabel()
    label.text = text
    label.textColor = .white
    label.font = .preferredFont(forTextStyle: .subheadline)
    label.adjustsFontForContentSizeCategory = true
    label.numberOfLines = 0
    label.textAlignment = .center
    label.translatesAutoresizingMaskIntoConstraints = false

    let box = UIView()
    box.backgroundColor = UIColor(white: 0.18, alpha: 0.96)
    box.layer.cornerRadius = 20
    box.isUserInteractionEnabled = false
    box.alpha = 0
    box.translatesAutoresizingMaskIntoConstraints = false
    box.addSubview(label)
    window.addSubview(box)
    current = box
    NSLayoutConstraint.activate([
      label.topAnchor.constraint(equalTo: box.topAnchor, constant: 11),
      label.bottomAnchor.constraint(equalTo: box.bottomAnchor, constant: -11),
      label.leadingAnchor.constraint(equalTo: box.leadingAnchor, constant: 18),
      label.trailingAnchor.constraint(equalTo: box.trailingAnchor, constant: -18),
      box.centerXAnchor.constraint(equalTo: window.centerXAnchor),
      box.widthAnchor.constraint(lessThanOrEqualTo: window.widthAnchor, constant: -48),
      box.bottomAnchor.constraint(equalTo: window.safeAreaLayoutGuide.bottomAnchor, constant: -84),
    ])
    UIAccessibility.post(notification: .announcement, argument: text)
    UIView.animate(withDuration: 0.2) { box.alpha = 1 }
    Task {
      try? await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000))
      UIView.animate(withDuration: 0.3, animations: { box.alpha = 0 }) { _ in box.removeFromSuperview() }
    }
  }
}

/// Dosyalar ekranı. Seçilen dosyanın bir kopyası gelir.
@MainActor
final class FilePicker: NSObject, UIDocumentPickerDelegate {
  /// Ekran açıkken yaşasın.
  private static var active: FilePicker?
  private var done: ((Result<URL?, Error>) -> Void)?

  /// Vazgeçilirse nil.
  static func open(_ types: [UTType], done: @escaping (Result<URL?, Error>) -> Void) {
    show(UIDocumentPickerViewController(forOpeningContentTypes: types, asCopy: true), done)
  }

  /// file'ın kopyasını kullanıcının seçtiği yere kaydeder.
  static func save(_ file: URL, done: @escaping (Result<URL?, Error>) -> Void) {
    show(UIDocumentPickerViewController(forExporting: [file], asCopy: true), done)
  }

  private static func show(
    _ screen: UIDocumentPickerViewController, _ done: @escaping (Result<URL?, Error>) -> Void
  ) {
    guard active == nil else {
      done(.failure(DialwiseError("Another file is being picked")))
      return
    }
    let picker = FilePicker()
    picker.done = done
    active = picker
    screen.delegate = picker
    Presenter.present(screen) { picker.finish(.failure($0)) }
  }

  private func finish(_ result: Result<URL?, Error>) {
    done?(result)
    done = nil
    FilePicker.active = nil
  }

  func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
    finish(.success(urls.first))
  }

  func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
    finish(.success(nil))
  }
}

/// Seçilen fotoğrafın geçici dosyası.
enum PickedPhoto {
  private static var folder: URL {
    FileManager.default.temporaryDirectory.appendingPathComponent("picked-photo", isDirectory: true)
  }

  /// Adres her seçimde değişir; ekranda önceki fotoğraf kalmaz ve dosyası silinir.
  static func save(_ image: UIImage) throws -> String {
    guard let data = image.jpegData(compressionQuality: 0.85) else { throw DialwiseError("The photo can't be read") }
    try? FileManager.default.removeItem(at: folder)
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    let file = folder.appendingPathComponent("\(UUID().uuidString).jpg")
    try data.write(to: file, options: .atomic)
    return file.absoluteString
  }

  /// Yalnızca bizim yazdığımız dosya okunur.
  static func data(_ address: String) throws -> Data {
    guard let name = URL(string: address)?.lastPathComponent, name.hasSuffix(".jpg") else {
      throw DialwiseError("Not a picked photo")
    }
    return try Data(contentsOf: folder.appendingPathComponent(name))
  }
}

/// Kare fotoğraf seçme veya çekme.
@MainActor
final class PhotoPicker: NSObject, UIImagePickerControllerDelegate, UINavigationControllerDelegate {
  private static var active: PhotoPicker?
  private static let side: CGFloat = 720
  private var reply: DWReply?

  static func pick(camera: Bool, reply: @escaping DWReply) {
    let source: UIImagePickerController.SourceType = camera ? .camera : .photoLibrary
    guard active == nil, UIImagePickerController.isSourceTypeAvailable(source) else {
      reply(nil, DialwiseError("The camera or photo library is not available"))
      return
    }
    let picker = PhotoPicker()
    picker.reply = reply
    active = picker
    let screen = UIImagePickerController()
    screen.sourceType = source
    screen.allowsEditing = true
    screen.delegate = picker
    // Aşağı çekilerek kapatılırsa sistem haber vermiyor; tam ekranda yalnızca düğmeyle kapanır.
    screen.modalPresentationStyle = .fullScreen
    Presenter.present(screen) { picker.finish(nil, $0) }
  }

  private func finish(_ result: Any?, _ error: Error?) {
    reply?(result, error)
    reply = nil
    PhotoPicker.active = nil
  }

  func imagePickerController(
    _ picker: UIImagePickerController, didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]
  ) {
    picker.dismiss(animated: true)
    guard let image = (info[.editedImage] ?? info[.originalImage]) as? UIImage else {
      finish(nil, DialwiseError("The photo can't be read"))
      return
    }
    do {
      finish(try PickedPhoto.save(Self.square(image)), nil)
    } catch {
      finish(nil, error)
    }
  }

  func imagePickerControllerDidCancel(_ picker: UIImagePickerController) {
    picker.dismiss(animated: true)
    finish("", nil)
  }

  /// Ortadan kare kırpar ve küçültür.
  private static func square(_ image: UIImage) -> UIImage {
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    format.opaque = true
    let size = CGSize(width: side, height: side)
    return UIGraphicsImageRenderer(size: size, format: format).image { _ in
      let scale = max(side / image.size.width, side / image.size.height)
      let width = image.size.width * scale
      let height = image.size.height * scale
      image.draw(in: CGRect(x: (side - width) / 2, y: (side - height) / 2, width: width, height: height))
    }
  }
}

/// Hatırlatma saati: seçilen saatin bir sonraki gelişi. Vazgeçilirse 0.
@MainActor
final class TimePicker: UIViewController {
  private let wheel = UIDatePicker()
  private var reply: DWReply?

  static func pick(reply: @escaping DWReply) {
    let picker = TimePicker()
    picker.reply = reply
    let screen = UINavigationController(rootViewController: picker)
    screen.sheetPresentationController?.detents = [.medium()]
    // Yalnızca düğmelerle kapanır; her durumda bir cevap verilir.
    screen.isModalInPresentation = true
    Presenter.present(screen) { reply(nil, $0) }
  }

  override func viewDidLoad() {
    super.viewDidLoad()
    title = Texts.pickTime
    view.backgroundColor = .systemBackground
    navigationItem.leftBarButtonItem = UIBarButtonItem(
      title: Texts.cancel, style: .plain, target: self, action: #selector(cancel))
    navigationItem.rightBarButtonItem = UIBarButtonItem(
      title: Texts.done, style: .done, target: self, action: #selector(done))
    wheel.datePickerMode = .time
    wheel.preferredDatePickerStyle = .wheels
    wheel.date = Date().addingTimeInterval(3600)
    wheel.translatesAutoresizingMaskIntoConstraints = false
    view.addSubview(wheel)
    NSLayoutConstraint.activate([
      wheel.centerXAnchor.constraint(equalTo: view.centerXAnchor),
      wheel.centerYAnchor.constraint(equalTo: view.safeAreaLayoutGuide.centerYAnchor),
    ])
  }

  @objc private func cancel() { finish(0) }

  @objc private func done() {
    let time = Calendar.current.dateComponents([.hour, .minute], from: wheel.date)
    let next = Calendar.current.nextDate(after: Date(), matching: time, matchingPolicy: .nextTime)
    finish((next?.timeIntervalSince1970 ?? 0) * 1000)
  }

  private func finish(_ at: Double) {
    dismiss(animated: true)
    reply?(at, nil)
    reply = nil
  }
}

/// Birden çok kişiye mesaj ekranı.
@MainActor
final class MessageScreen: NSObject, MFMessageComposeViewControllerDelegate {
  private static let shared = MessageScreen()

  static func open(_ numbers: [String], reply: @escaping DWReply) {
    guard MFMessageComposeViewController.canSendText() else {
      reply(nil, DialwiseError("This device can't send messages"))
      return
    }
    let screen = MFMessageComposeViewController()
    screen.recipients = numbers
    screen.messageComposeDelegate = shared
    Presenter.present(screen) { reply(nil, $0) }
    reply(nil, nil)
  }

  func messageComposeViewController(
    _ controller: MFMessageComposeViewController, didFinishWith result: MessageComposeResult
  ) {
    controller.dismiss(animated: true)
  }
}

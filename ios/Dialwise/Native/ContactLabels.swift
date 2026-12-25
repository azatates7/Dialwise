import Contacts

/// Numara, e-posta, adres ve web sitesi türleri. Sayılar Android'dekilerle aynıdır; form iki telefonda ortaktır.
enum FieldKind: String {
  case phone, email, address, website

  private var labels: [(type: Int, label: String)] {
    switch self {
    case .phone:
      return [
        (2, CNLabelPhoneNumberMobile), (1, CNLabelHome), (3, CNLabelWork), (20, CNLabelPhoneNumberiPhone),
        (12, CNLabelPhoneNumberMain), (4, CNLabelPhoneNumberWorkFax), (5, CNLabelPhoneNumberHomeFax),
        (7, CNLabelOther),
      ]
    case .email, .address:
      return [(1, CNLabelHome), (2, CNLabelWork), (3, CNLabelOther)]
    case .website:
      return [(7, CNLabelOther), (1, CNLabelURLAddressHomePage), (4, CNLabelHome), (5, CNLabelWork)]
    }
  }

  static func localized(_ label: String?) -> String {
    guard let label, !label.isEmpty else { return "" }
    return CNLabeledValue<NSString>.localizedString(forLabel: label)
  }

  var types: [[String: Any]] {
    labels.map { ["type": $0.type, "label": FieldKind.localized($0.label)] }
  }

  /// Tabloda olmayan veya kullanıcının yazdığı tür 0'dır; adı ayrıca gösterilir.
  func typeId(for label: String?) -> Int {
    guard let label, !label.isEmpty else { return self == .phone || self == .website ? 7 : 3 }
    return labels.first { $0.label == label }?.type ?? 0
  }

  /// Formdaki türün rehberdeki etiketi. Değişmediyse var olan etiket aynen kalır.
  func label(type: Int, custom: String, current: String?) -> String? {
    if type == 0 {
      if let current, FieldKind.localized(current) == custom { return current }
      return custom.isEmpty ? nil : custom
    }
    if current != nil, typeId(for: current) == type { return current }
    return labels.first { $0.type == type }?.label ?? CNLabelOther
  }
}

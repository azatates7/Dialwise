# Dialwise / Rehberim

Android için sade ve çevrimdışı telefon uygulaması. Tuş takımı, son aramalar, kişiler ve görüşme ekranı tek yerde. Telefon Türkçeyse **Rehberim**, değilse **Dialwise** adıyla görünür.

**Sürüm:** 2.0 · **Android:** 10 ve üzeri · [Gizlilik politikası](PRIVACY.md)

![Rehberim](docs/play-store/feature-tr.png)

## Özellikler

- **Tuş takımı:** T9 ile kişi önerisi, tuş sesleri, `tel:` bağlantılarını açma
- **Son aramalar:** güne göre gruplu liste, cevapsızlar filtresi, arama detayı
- **Kişiler:** arama, favoriler, Türkçe alfabeye göre harf dizini; liste kayarken geçilen harf parlar
- **Kaydırma:** Son aramalar ve Kişiler'de sağa kaydırınca arar, sola kaydırınca SMS açar (varsayılan olarak açık). Alt menüde kaydırınca sekme değişir
- **Görüşme ekranı:** cevaplama, reddetme, sessiz, hoparlör, Bluetooth, bekletme, tuşlama
- **SIM:** tek SIM varsa hiç sorulmaz; birden çoksa varsayılan seçilebilir
- **Arama kaydı:** varsayılan olarak kapalı; elle, tüm aramalar veya seçilen kişiler için
- **Dil ve tema:** Türkçe ve İngilizce, açık ve koyu tema. İkisi de telefonu takip eder; dil Ayarlar'dan değiştirilebilir

## Bilinen sınırlar

- Kayıt yalnızca mikrofonla yapılır. Android 10 ve üzeri, görüşme sırasında mikrofonu çoğu telefonda kapatır; kayıt sessiz olabilir. Ayrıntı: [docs/existing-recorder.md](docs/existing-recorder.md)
- Görüşme sürerken gelen ikinci arama için "Beklet ve cevapla" ve "Sonlandır ve cevapla" henüz yok.

## Kurulum

Node.js 22.11 veya üzeri, JDK 17 ve Android SDK gerekir.

```sh
npm install
npm start
```

Ayrı bir terminalde, bağlı telefon veya emülatörle:

```sh
npm run android
```

Uygulamanın çalışması için varsayılan telefon uygulaması yapılması gerekir. APK elle yüklendiyse Android bunu engelleyebilir: Ayarlar → Uygulamalar → Rehberim → ⋮ → **Kısıtlanmış ayarlara izin ver**.

## Kontroller

```sh
npx tsc --noEmit
npm run lint
npm test
```

Telefonda denenecekler: [docs/test-checklist.md](docs/test-checklist.md)

## Yayın paketi

```sh
cd android
./gradlew :app:bundleRelease
```

İmza anahtarı, mağaza metinleri ve Play beyanları: [docs/play-store/README.md](docs/play-store/README.md)

Sürüm `android/app/build.gradle` içindeki `versionName` ve `versionCode` ile belirlenir. Ayarlar → Hakkında aynı değeri gösterir.

## Proje yapısı

| Klasör | İçerik |
|---|---|
| `src/screens` | Ekranlar |
| `src/components`, `src/hooks` | Ortak bileşenler ve mantık |
| `src/specs`, `src/native` | Native modül tanımları ve sarmalayıcıları |
| `src/i18n` | Türkçe ve İngilizce metinler |
| `android/app/src/main/java/com/azatates/dialwise` | Kotlin: çağrılar, bildirimler, kayıt, rehber |

## Gizlilik

Uygulamanın yayın sürümünde internet izni yoktur; hiçbir veri telefondan çıkmaz. Politika metni `src/i18n` dosyalarındadır. Değişince `npm run privacy` komutu [PRIVACY.md](PRIVACY.md) ve [docs/privacy/index.html](docs/privacy/index.html) dosyalarını yeniden üretir.

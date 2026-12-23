# Dialwise / Rehberim

Android için sade ve çevrimdışı telefon uygulaması. Tuş takımı, son aramalar, kişiler ve görüşme ekranı tek yerde. Telefon Türkçeyse **Rehberim**, değilse **Dialwise** adıyla görünür.

**Sürüm:** 2.0 · **Android:** 10 ve üzeri · [Gizlilik politikası](PRIVACY.md)

![Rehberim](docs/play-store/feature-tr.png)

## Özellikler

- **Tuş takımı:** T9 ile kişi önerisi, tuş sesleri, `tel:` bağlantılarını açma
- **Son aramalar:** güne göre gruplu liste, arama, cevapsız / gelen / giden filtreleri, arama detayı; basılı tutunca seçim, tek veya toplu silme
- **Kişiler:** arama, favoriler, Türkçe alfabeye göre harf dizini; liste kayarken geçilen harf parlar
- **Kaydırma:** Son aramalar ve Kişiler'de sağa kaydırınca arar, sola kaydırınca SMS açar (varsayılan olarak açık). Alt menüde kaydırınca sekme değişir
- **Sık arananlar:** Kişiler'in başında en çok görüşülen 8 kişi (Ayarlar'dan açılır, varsayılan olarak kapalı)
- **Gelen arama:** kişinin fotoğrafı, son görüşme ve yazılan not; not kilit ekranında yalnızca Ayarlar'dan açılırsa görünür. Kapatma tuşu zili susturur, istenirse telefonu ters çevirmek de (varsayılan olarak kapalı)
- **Kulakta ekran kapanır:** ses ahizedeyken telefon kulağa yaklaşınca ekran kapanır, uzaklaşınca açılır
- **Meşgulse yeniden ara:** Ayarlar'dan açılır (varsayılan olarak kapalı); deneme sayısı ve aralığı seçilir, geri sayım ekranda görünür ve ekrandan çıkınca durur
- **Görüşme ekranı:** cevaplama, reddetme, sessiz, hoparlör, Bluetooth, bekletme, tuşlama. Yanlışlıkla kapanmasın diye görüşme kaydırılarak biter
- **Görüşmede Bluetooth'u otomatik kapat:** Ayarlar'dan açılınca görüşme sesi telefonda kalır; telefonun Bluetooth'u kapanmaz (varsayılan olarak kapalı)
- **Arama ekle:** görüşürken ikinci bir kişi aranır; sistem ilk görüşmeyi beklemeye alır. Operatör destekliyorsa iki arama **Birleştir** ile konferansa dönüşür
- **Engelleme:** kişi detayında numaranın yanındaki simgeyle; Ayarlar → Engellenen numaralar'da liste, ekleme ve silme. Android'in kendi listesi kullanılır, uygulama kapalıyken de çalışır
- **İkinci arama:** görüşürken gelen aramada beklet ve cevapla, sonlandır ve cevapla veya reddet; bekleyen aramaya geçme
- **Mesajla reddet:** hazır veya o an yazılan SMS ile; metinler Ayarlar → Ret mesajları'nda
- **Hızlı arama:** 2–9 tuşlarına Ayarlar'dan kişi atanır; atanmamış tuşta uzun basmanın ek işlemi yoktur
- **Arama sonrası:** not ve geri arama hatırlatması; reddedilen kişiyle 30 dakika içinde yeniden görüşülmezse bildirim
- **SIM:** tek SIM varsa hiç sorulmaz; birden çoksa varsayılan seçilebilir
- **Arama kaydı:** varsayılan olarak kapalı; Ayarlar'dan açılınca tüm aramalar, kayıtlı olmayan numaralar veya seçilen kişiler kendiliğinden kaydedilir
- **Dil ve tema:** Türkçe ve İngilizce, açık ve koyu tema. İkisi de telefonu takip eder; dil Ayarlar'dan değiştirilebilir

## Bilinen sınırlar

- Kayıt yalnızca mikrofonla yapılır. Android 10 ve üzeri, görüşme sırasında mikrofonu çoğu telefonda kapatır; kayıt sessiz olabilir. Ayrıntı: [docs/existing-recorder.md](docs/existing-recorder.md)
- Hatırlatmalar için dakik alarm izni istenmez; Android 12 ve üzerinde bildirim birkaç dakika, telefon uzun süre uykudaysa daha geç gelebilir.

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

Uygulamanın çalışması için varsayılan telefon uygulaması yapılması gerekir. APK elle yüklendiyse Android bunu engelleyebilir: Ayarlar → Uygulamalar → Rehberim → ⋮ → **Kısıtlanmış ayarlara izin ver**. Bu seçenek, engelleme penceresi bir kez göründükten sonra çıkar; uygulama ilk ekranda aynı adımları gösterir. Google Play'den (dahili test dahil) yüklenince bu adım gerekmez.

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

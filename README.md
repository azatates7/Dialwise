# Dialwise / Rehberim

Android için sade ve çevrimdışı telefon uygulaması. Tuş takımı, son aramalar, kişiler ve görüşme ekranı tek yerde. Telefon Türkçeyse **Rehberim**, değilse **Dialwise** adıyla görünür.

**Sürüm:** 4.0 · **Android:** 10 ve üzeri · [Gizlilik politikası](PRIVACY.md)

![Rehberim](docs/play-store/feature-tr.png)

## Özellikler

- **Tuş takımı:** T9 ile kişi önerisi, tuş sesleri, `tel:` bağlantılarını açma
- **Son aramalar:** güne göre gruplu liste, arama, cevapsız / gelen / giden filtreleri, arama detayı; basılı tutunca seçim, tek veya toplu silme
- **Kişiler:** arama, yan yana favoriler (uygulama içinden eklenip çıkarılır, telefonun rehberine kaydedilir), Türkçe alfabeye göre harf dizini; liste kayarken geçilen harf parlar
- **Kişi yönetimi:** kişi ekleme, düzenleme ve silme uygulamanın içinde; e-posta, adres, web sitesi, şirket, doğum günü, not ve fotoğraf. Yeni kişinin kaydedileceği hesap seçilir. Kişiler Android'in ortak rehberindedir, diğer uygulamalar da görür
- **Çoklu seçim:** kişiye basılı tutunca; paylaşma, gruba ekleme, birleştirme ve silme. Yanlışlıkla silmeyi önlemek için tek seferde en çok 3 kişi silinir, fazlasında uyarı çıkar
- **Gruplar ve tekrarlananlar:** ⋮ menüsünden; aynı numara veya aynı tam adla kayıtlı kişiler onayla birleştirilir
- **Kişi sayfası:** WhatsApp gibi uygulamalarda açma, QR koduyla paylaşma, kişiye özel zil sesi, ana ekran kısayolu. Doğum günü hatırlatması Ayarlar'dan açılır (varsayılan olarak kapalı)
- **Diğer uygulamalar:** "kişilere ekle", "kişi seç" ve `.vcf` açma istekleri Rehberim'le karşılanabilir
- **Tema:** aydınlık, karanlık veya telefonun teması (varsayılan); Ayarlar → Tema
- **Kaydırma:** Son aramalar ve Kişiler'de sağa kaydırınca arar, sola kaydırınca SMS açar (varsayılan olarak açık). İşlemin yapılacağı noktada ikon büyür ve telefon hafifçe titrer. Boş alanda veya alt menüde kaydırınca komşu sekme parmakla birlikte gelir; açık sekmeye yeniden dokununca liste başa döner. Kişiler'de harf dizinine dokununca harf büyük bir balonda görünür
- **Sık arananlar:** Kişiler'in başında en çok görüşülen 8 kişi (Ayarlar'dan açılır, varsayılan olarak kapalı)
- **Gelen arama:** telefon kilitliyken yalnızca arama ekranı açılır; kilit açmadan cevaplanır, reddedilir veya mesajla reddedilir. Telefon kullanılırken yalnızca üstten bildirim iner. Arama ekranında cevaplamak ve reddetmek için düğme hafifçe kaydırılır; yalnızca dokunmak bir şey yapmaz. Ekranda: kişinin fotoğrafı, son görüşme ve yazılan not; not kilit ekranında yalnızca Ayarlar'dan açılırsa görünür. Kapatma tuşu zili susturur, istenirse telefonu ters çevirmek de (varsayılan olarak kapalı)
- **Arama bildirimleri:** gelen ve süren aramada kişinin resmi, numara türü ve çift SIM'de SIM; cevapsız aramada Ara, Mesaj ve Hatırlat (1 saat sonra) düğmeleri
- **Kulakta ekran kapanır:** ses ahizedeyken telefon kulağa yaklaşınca ekran kapanır, uzaklaşınca açılır
- **Meşgulse yeniden ara:** Ayarlar'dan açılır (varsayılan olarak kapalı); deneme sayısı ve aralığı seçilir, geri sayım ekranda görünür ve ekrandan çıkınca durur
- **Görüşme ekranı:** cevaplama, reddetme, sessiz, hoparlör, Bluetooth, bekletme, tuşlama. Kişinin resmi, numara türü, SIM ve son not görünür; kırmızı düğmeye tek dokunuş görüşmeyi bitirir
- **Görüşmede Bluetooth'u otomatik kapat:** Ayarlar'dan açılınca görüşme sesi telefonda kalır; telefonun Bluetooth'u kapanmaz (varsayılan olarak kapalı)
- **Arama ekle:** görüşürken ikinci bir kişi aranır; sistem ilk görüşmeyi beklemeye alır. Operatör destekliyorsa iki arama **Birleştir** ile konferansa dönüşür; konferanstan bir kişi çıkarılabilir veya onunla özel konuşulabilir
- **Engelleme:** kişi detayında numaranın yanındaki simgeyle; Ayarlar → Engelleme ve ret mesajları'nda liste, ekleme ve silme. Android'in kendi listesi kullanılır, uygulama kapalıyken de çalışır. **Gizli numaraları engelle** ayarı (varsayılan olarak kapalı) numarasını gizleyenleri reddeder; acil çağrıdan sonra 48 saat durur
- **İkinci arama:** görüşürken gelen aramada beklet ve cevapla, sonlandır ve cevapla veya reddet; bekleyen aramaya geçme
- **Mesajla reddet:** hazır veya o an yazılan SMS ile; metinler Ayarlar → Engelleme ve ret mesajları'nda
- **Hızlı arama:** 2–9 tuşlarına Ayarlar'dan kişi atanır; atanmamış tuşta uzun basmanın ek işlemi yoktur
- **Sesli mesaj ve dahili numara:** 1 tuşuna uzun basınca operatörün sesli mesajı aranır. Numaraya `*` uzun basılarak bekleme (`,`), `#` uzun basılarak onay (`;`) eklenir; `0850…;204` arandığında dahili numara sorulup gönderilir
- **Notlar:** kişi detayından eklenir; tümü ⋮ → **Notlarım**'da aranabilir listede
- **Geri arama hatırlatması:** yalnızca cevapsız kalan aramalarda (cevapsız, reddedilen, açılmayan) satırdaki **Hatırlat** ile kurulur, kişiyle konuşulunca kalkar. Reddedilen kişiyle 30 dakika içinde yeniden görüşülmezse bildirim gelir
- **Yedekleme ve aktarma:** Ayarlar'dan notlar yedeklenir ve geri yüklenir; rehber `.vcf` veya yalnızca numaralar olarak `.txt` dışa, `.vcf`'den veya SIM karttan içe aktarılır. Yer sistemin dosya ekranında seçilir: Drive veya telefondaki bir klasör. Ses kayıtları hiçbir zaman eklenmez
- **Paylaşma:** kişi detayından isim ve numara, yalnızca numara, kişi kartı veya QR kodu
- **SIM:** tek SIM varsa hiç sorulmaz; birden çoksa varsayılan seçilebilir
- **Arama kaydı:** varsayılan olarak kapalı; Ayarlar'dan açılınca tüm aramalar, kayıtlı olmayan numaralar veya seçilen kişiler kendiliğinden kaydedilir
- **Dil ve tema:** Türkçe ve İngilizce, açık ve koyu tema. İkisi de telefonu takip eder; dil Ayarlar'dan değiştirilebilir

## Bilinen sınırlar

- Kayıt yalnızca mikrofonla yapılır. Android 10 ve üzeri, görüşme sırasında mikrofonu çoğu telefonda kapatır; kayıt sessiz olabilir. Ayrı kurulan kayıt yardımcısı bunu aşmak içindir: [docs/recorder-helper.md](docs/recorder-helper.md). Kısıtın ayrıntısı: [docs/existing-recorder.md](docs/existing-recorder.md)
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

## iPhone (ilk sürüm, henüz derlenmedi)

Kişiler, tuş takımı, notlar, geri arama ve doğum günü hatırlatmaları, yedekleme ve ayarlar vardır. iOS başka uygulamalara arama geçmişini, gelen arama ekranını ve görüşme kaydını açmaz; bu bölümler iPhone'da hiç görünmez. Gruplar, birleştirme ve rehberin Notlar alanı da yoktur. Aramayı iPhone'un Telefon uygulaması, mesajı Mesajlar yapar.

Swift kodu bir Mac'te derlenip denenmeden yayımlanmamalıdır. macOS, Xcode ve CocoaPods gerekir:

```sh
npm install
bundle install
cd ios && bundle exec pod install && cd ..
npm run ios
```

İki telefonun farkları `src/app/features.ios.ts` ve `.ios.ts` dosyalarında, native kod `ios/Dialwise/Native` klasöründedir. Sürüm Xcode'daki `MARKETING_VERSION` ve `CURRENT_PROJECT_VERSION` ile belirlenir. Android simgesi eklenince aynı adla `ios/Dialwise/Images.xcassets` içine de konur.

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
| `ios/Dialwise/Native` | Swift: rehber, notlar, hatırlatmalar, yedekleme |

## Gizlilik

Uygulamanın yayın sürümünde internet izni yoktur. Notlar ve kişiler yalnızca kullanıcı paylaşır, yedekler veya dışa aktarırsa telefondan çıkar. Ses kayıtlarını paylaşma veya yedekleme seçeneği yoktur. Politika metni `src/i18n` dosyalarındadır. Değişince `npm run privacy` komutu [PRIVACY.md](PRIVACY.md) ve [docs/privacy/index.html](docs/privacy/index.html) dosyalarını yeniden üretir.

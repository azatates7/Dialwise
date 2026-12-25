# Google Play'e yükleme

Şartlar 23 Aralık 2026'da Play Console Yardım sayfalarından kontrol edildi.

## 1. Yükleme anahtarı (bir kez)

```bash
./android/create-upload-key.sh
```

`android/dialwise-upload.keystore` dosyasını ve parolayı bilgisayar dışında bir yere yedekle. İkisi de git'e girmez.

## 2. Paketi üret

```bash
cd android && ./gradlew :app:bundleRelease
```

Çıktı: `android/app/build/outputs/bundle/release/app-release.aab`

Şu anki sürüm 4.0 (`versionCode` 4). Her yeni yüklemede `android/app/build.gradle` içindeki `versionCode` artırılmalı. Anahtar yokken üretilen paket debug anahtarıyla imzalanır ve Play onu reddeder.

Telefondaki deneme sürümü farklı anahtarla imzalı. Play sürümünü kurmadan önce kaldırılmalı; içindeki kayıtlar silinir.

## 3. Yayın sırası

1. **Dahili test:** Paketi yükle, kendi telefonunda dene.
2. **Kapalı test:** Kişisel geliştirici hesabı 13 Kasım 2023'ten sonra açıldıysa en az 12 kişi, 14 gün kesintisiz katılmalı.
3. **Üretim:** Ardından üretim erişimi için başvurulur.

## 4. Mağaza kaydı

- **Kategori:** İletişim
- **Uygulama ikonu:** `icon-512.png`
- **Öne çıkan görsel:** `feature-tr.png`, `feature-en.png`
- **Ekran görüntüleri:** En az 2 tane, telefondan alınmalı. `docs/previews/` gerçek ekran görüntüsü değildir, yükleme. Gerçek kişilerin adı ve numarası görünmesin.
- **Gizlilik politikası:** `docs/privacy/index.html` herkese açık bir adreste yayınlanmalı (örneğin GitHub Pages). Metin `src/i18n` içinden gelir; değişirse `npm run privacy` çalıştır. Aynı metin uygulamada Ayarlar → Gizlilik politikası'nda.

### Türkçe

**Ad:** Rehberim: Telefon ve Kişiler

**Kısa açıklama:** Aramaların, rehberin ve tuş takımın tek, sade ve çevrimdışı bir uygulamada.

**Tam açıklama:**

> Rehberim, telefonunun arama ve rehber uygulamasının yerine geçer. Çalışması için varsayılan telefon uygulaması olarak ayarlanması gerekir.
>
> Arama
> • İsim önerileri sunan tuş takımı
> • Kilit ekranında gelen aramayı cevaplama veya reddetme
> • Hoparlör, sessiz, bekletme ve Bluetooth
> • Aramayı mesajla reddetme ve hızlı arama tuşları
> • Geri arama hatırlatmaları ve arama notları
> • Çift SIM desteği
>
> Son aramalar ve kişiler
> • Gelen, giden ve cevapsız aramalar gün gün
> • Kaydırarak arama veya mesaj gönderme
> • İstenmeyen numaraları engelleme
> • Kişi ekleme, düzenleme, silme, birleştirme ve gruplar
> • QR koduyla paylaşma, .vcf ve SIM karttan içe aktarma
> • Türkçe alfabeye göre sıralama ve hızlı harf indeksi
>
> Arama kaydı (isteğe bağlı)
> • Varsayılan olarak kapalıdır
> • Yalnızca mikrofonla kaydeder; birçok telefonda Android görüşme sırasında mikrofonu kapattığı için kayıt sessiz olabilir
> • Karşı tarafa haber vermek ve yasalara uymak senin sorumluluğundadır
>
> Gizlilik
> • İnternet izni, reklam, hesap ve analiz yoktur
> • Uygulama hiçbir bilgini göndermez; Google gibi bir hesaba kaydettiğin kişileri o hesap eşitler

### English

**Name:** Dialwise: Phone & Contacts

**Short description:** Your calls, contacts and keypad in one simple, offline phone app.

**Full description:**

> Dialwise replaces your phone's calling and contacts app. It needs to be set as your default phone app to work.
>
> Calls
> • Keypad with name suggestions
> • Answer or decline from the lock screen
> • Speaker, mute, hold and Bluetooth
> • Decline with a message and speed dial
> • Call back reminders and call notes
> • Dual SIM support
>
> Recents and contacts
> • Incoming, outgoing and missed calls, day by day
> • Swipe to call or message
> • Block unwanted numbers
> • Add, edit, delete, merge and group contacts
> • Share by QR code, import from .vcf or SIM card
> • Alphabetical contacts with a quick letter index
>
> Call recording (optional)
> • Off by default
> • Records with the microphone only; many phones block the microphone during calls, so recordings may be silent
> • You're responsible for telling the other person and following the law
>
> Privacy
> • No internet permission, ads, accounts or analytics
> • The app never sends your information; contacts you save to an account such as Google are synced by that account

## 5. Beyanlar (Uygulama içeriği)

| Beyan | Cevap |
|---|---|
| Arama geçmişi izinleri (`READ_CALL_LOG`, `WRITE_CALL_LOG`) | "Default Phone handler". Uygulama geçmişi yalnızca varsayılan telefon uygulamasıyken ister ve okur; kullanıcı seçip onaylarsa arama siler. |
| Kişi izinleri (`READ_CONTACTS`, `WRITE_CONTACTS`) | Okuma: arayanın adı, kişi listesi ve arama. Yazma: kullanıcının kişi eklemesi, düzenlemesi, silmesi (tek seferde en çok 3), birleştirmesi, grupları, favorileri, zil sesi ve onayladığı içe aktarma. Uygulama kendiliğinden değişiklik yapmaz. |
| Ön plan servisi: `phoneCall` | Kullanıcının başlattığı veya cevapladığı görüşme sürerken çalışır. |
| Ön plan servisi: `microphone` | Kullanıcı Ayarlar'da otomatik kaydı açtıysa görüşmeyi kaydeder. |
| Tam ekran bildirimi | Gelen arama ekranı; uygulamanın temel işlevi arama almak. |
| Veri güvenliği | Veri toplanmıyor ve paylaşılmıyor: internet izni yok, geliştiriciye hiçbir şey gelmiyor. Yedek ve dışa aktarma yalnızca kullanıcının başlattığı ve yerini seçtiği dosya kaydıdır. |
| Reklam | Yok |
| Hedef kitle | 18 yaş ve üzeri |

**İnceleme videosu** şunları göstermeli: varsayılan telefon uygulaması yapma, arama yapma ve alma, son aramalar listesi, Ayarlar'da otomatik kaydı açma ve mikrofon açıklaması.

## 6. Yayından önce kalanlar

- [ ] Kayıtta ses olup olmadığını telefonda dene. Sessizse özelliği çıkarmak daha güvenli: çalışmayan özellik ve mikrofon izni incelemede ret sebebi olabilir.
- [ ] `docs/test-checklist.md` maddeleri

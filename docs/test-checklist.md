# Cihaz test listesi

Gerçek cihazda elle yapılır. Geçen maddeyi cihaz modeli ve Android sürümüyle işaretle.

## Faz 1

- [ ] Uygulama varsayılan telefon uygulaması yapılabiliyor
- [ ] Giden arama yapılıyor, görüşme ekranı açılıyor
- [ ] Kilit ekranında gelen arama: cevapla / reddet
- [ ] Uygulama kapalıyken gelen arama: cevapla / reddet (bildirimden ve ekrandan)
- [ ] Sessiz, hoparlör, beklet, kapat
- [ ] Görüşmede tuş takımı: ton gidiyor, küçük ekranda taşma yok
- [ ] Çift SIM, varsayılan SIM yok: SIM seçimi çıkıyor
- [ ] Bluetooth bağlıyken buton görünüyor ve ses geçiyor
- [ ] "Görüşmede Bluetooth'u otomatik kapat" açıkken: gelen ve giden aramada ses telefondan geliyor, telefonun Bluetooth'u ve cihaz bağlantısı açık kalıyor, görüşme bitince müzik Bluetooth'tan sürüyor
- [ ] Aynı ayar açıkken panelden Bluetooth seçilince ses Bluetooth'a geçiyor ve orada kalıyor
- [ ] Görüşme ekranındaki ikonlar release derlemesinde de görünüyor
- [ ] TR/EN ve aydınlık/karanlık: uygulama adı, bildirimler, görüşme ekranı
- [ ] Açılışta yanlış renkte ekran yanıp sönmüyor
- [ ] Görüşme ekranının soğuk açılış süresi (hedef 1,5 sn altı): ____

## Faz 2

- [ ] Liste sistem arama geçmişiyle birebir aynı (sıra, yön, saat)
- [ ] Cevapsızlar kırmızı; Cevapsız filtresi doğru
- [ ] Ekran açıkken yeni arama listeye kendiliğinden ekleniyor
- [ ] Satır açılınca Ara, Mesaj ve Detay çalışıyor
- [ ] Sağa kaydırınca arama, sola kaydırınca mesaj; dikey kaydırma bozulmuyor
- [ ] Detay: aynı numaranın +90 / 0 ile yazılmış aramaları birlikte geliyor
- [ ] Uzun geçmişte aşağı kaydırdıkça eski aramalar yükleniyor
- [ ] Çift SIM: rozetteki SIM numarası doğru
- [ ] Gizli numara "Gizli numara" olarak görünüyor
- [ ] Sekme açılınca sistemin cevapsız arama bildirimi kalkıyor
- [ ] Arama geçmişi izni reddedilince "İzin ver" ekranı çıkıyor

## Faz 3

- [ ] 1000+ kişiyle liste akıcı kayıyor, indeks doğru harfe atlıyor
- [ ] Sıralama ve indeks: TR'de Türkçe alfabe (Ç, Ğ, İ…), EN'de A–Z
- [ ] T9: İ/ı, Ç, Ş içeren isimler bulunuyor; öneriye dokununca numara doluyor
- [ ] Tuş sesi çalıyor; telefon sessizdeyken veya ayar kapalıyken çalmıyor
- [ ] `0` basılı tutunca `+`, silme tuşuna basılı tutunca alan temizleniyor
- [ ] Numara alanına uzun basınca yapıştırılabiliyor
- [ ] Başka uygulamadaki telefon bağlantısı tuş takımını açıp numarayı dolduruyor (uygulama açıkken ve kapalıyken)
- [ ] "Kişilere ekle", "Düzenle" ve + butonu sistem editörünü açıyor; dönünce liste güncelleniyor
- [ ] Kişi detayında tüm numaralar ve hepsinin aramaları görünüyor
- [ ] Gelen aramada ekranda ve bildirimde kişi adı çıkıyor
- [ ] Çift SIM: seçici çıkıyor; varsayılan SIM ayarlanınca çıkmıyor
- [ ] Ayarlar uygulama yeniden açılınca korunuyor
- [ ] Acil numara SIM sorulmadan arama ekranını açıyor (gerçek acil arama yapma)

## Faz 4

- [ ] **Önce bunu dene:** kayıtta ses var mı, yoksa sessiz mi? Ahize ve hoparlörle dene, sonucu `docs/existing-recorder.md` tablosuna yaz
- [ ] Otomatik kayıt açıkken gelen ve giden arama kendiliğinden kaydediliyor, süre doğru; görüşme panelinde kayıt alanı yok
- [ ] Mikrofon izni ilk kayıtta isteniyor; reddedilince arama sürüyor
- [ ] Beklet / devam et sırasında kayıt kopmuyor
- [ ] Kayıt sürerken "● REC" ve bildirimde "● Kaydediliyor" görünüyor
- [ ] Arama bitince birkaç saniye içinde Son aramalar satırında mikrofon ikonu çıkıyor
- [ ] İkinci arama gelince ilk kayıt sürüyor, yenisi açılmıyor
- [ ] Uygulama kapalıyken gelen aramada kayıt başlıyor (Android 14+)
- [ ] Mikrofon izni yokken Faz 1–3 maddeleri hâlâ geçiyor

## Faz 5

- [ ] İlk kurulumda otomatik kayıt kapalı; hiçbir arama kendiliğinden kaydedilmiyor
- [ ] Otomatik kaydı açınca mikrofon izni isteniyor; reddedilince anahtar kapalı kalıyor
- [ ] Tüm aramalar / kayıtlı olmayan numaralar / seçili kişiler modları doğru aramaları kaydediyor
- [ ] Kayıtlar: oynat, duraklat, çubuğu sürükle; kayıt sonuna gelince baştan çalınabiliyor
- [ ] Dinlerken arama gelince oynatma duruyor
- [ ] Uzun basınca seçim başlıyor; birden çok kayıt paylaşılıyor ve siliniyor; geri tuşu seçimi bırakıyor
- [ ] Son aramalar satırında "Kaydı dinle" doğru kaydı çalıyor
- [ ] Kişi detayında yalnızca o kişinin kayıtları görünüyor
- [ ] Eski kayıtları silme: süresi dolanlar siliniyor, yeniler duruyor
- [ ] "Kayıt bildirimi" satırı sistem bildirim ayarını açıyor

## Play hazırlığı

- [ ] Yeni ikon ana ekranda, Android 13+ temalı ikonlarda ve açılış ekranında doğru görünüyor
- [ ] İlk kayıtta önce açıklama, sonra mikrofon izni çıkıyor; açıklama reddedilince izin sorulmuyor
- [ ] Varsayılan uygulama değilken Son aramalar geçmişi göstermiyor, "Varsayılan yap" sunuyor
- [ ] Ayarlar → Gizlilik politikası açılıyor

## Dil, harf parlaması ve kaydırma

- [ ] İlk açılışta telefonun dili kullanılıyor; Ayarlar → Dil seçimi arayüzü ve arama bildirimlerini değiştiriyor, uygulama kapanınca korunuyor
- [ ] Kişiler kayarken geçilen harf sağdaki indekste kısaca parlıyor; liste takılmadan kayıyor
- [ ] Alt menüde ve boş alanlarda sola / sağa kaydırınca komşu sekmeye geçiliyor
- [ ] Kişide sağa kaydırınca arama, sola kaydırınca mesaj açılıyor; birden çok numarada seçim soruluyor
- [ ] Dikey kaydırma ve satıra dokunma eskisi gibi çalışıyor

## 2.0

- [ ] Tek SIM'li telefonda hiçbir aramada SIM sorulmuyor; Ayarlar'da SIM bölümü ve listede SIM rozeti yok
- [ ] Çift SIM'de seçim eskisi gibi çalışıyor
- [ ] Yeni kurulumda kaydırarak arama ve mesaj açık geliyor
- [ ] Ayarlar → Hakkında → Sürüm 2.0 gösteriyor

## Numara engelleme

- [ ] Kişi detayında 🚫 simgesi numaranın sağında, arama ve mesaj simgelerinin solunda; dokununca onay soruyor, engelliyken kırmızı
- [ ] Engellenen numaradan gelen arama çalmıyor, SMS gelmiyor (uygulama kapalıyken de); aramalar Son aramalar'da "Engellenen" görünüyor
- [ ] `0555…` olarak engellenen numara `+90555…` ile arayınca da engelleniyor
- [ ] Ayarlar → Engellenen numaralar: kişi detayından engellenen numara listede; yeni numara eklenip siliniyor
- [ ] Listeden silinen numara yeniden arayabiliyor
- [ ] Varsayılan uygulama değilken "Varsayılan yap" sunuluyor

## İkinci arama, ret mesajı, hızlı arama, arama sonrası

- [ ] Görüşürken ikinci arama: "Beklet ve cevapla" ilkini bekletiyor, "Geç" ile iki arama arasında geçiliyor
- [ ] Arama ekle: tuş takımı açılıyor (kilitliyken önce kilit soruluyor), ikinci arama başlayınca ilki beklemeye geçiyor, "Geç" çalışıyor
- [ ] Birleştir: üç kişi birbirini duyuyor, ekranda "Konferans" ve kişiler yazıyor; biri kapatınca diğeriyle görüşme sürüyor; kapatma kaydırması tümünü bitiriyor
- [ ] Birleştirme sonrası ikinci arama, bekletme ve kayıt hata vermiyor
- [ ] Arama eklemekten vazgeçince "Görüşmeye dön" görüşme ekranını açıyor
- [ ] Kapatma: dokunmak veya yarım kaydırmak görüşmeyi kesmiyor, sonuna kadar kaydırmak bitiriyor; TalkBack'te çift dokunma bitiriyor
- [ ] Gelen arama ekranı mor-mavi geçişli görünüyor; Mesaj gönder hazır mesajları ve Diğer alanını açıyor, klavye alanı kapatmıyor
- [ ] "Sonlandır ve cevapla" ilkini bitirip ikinciyi açıyor; "Reddet" görüşmeyi kesmiyor
- [ ] Mesajla reddet: SMS karşıya ulaşıyor (hazır mesaj ve kendi mesajı, kilit ekranında da)
- [ ] Hızlı arama: atanan tuşa uzun basınca arıyor; atanmamış tuşta ve numara yazarken yalnızca rakam yazılıyor
- [ ] Reddedilen kişiyle hiç görüşülmezse yaklaşık 30 dakika sonra "… dakika önce aradı, dönüş yapılmadı" bildirimi geliyor; kayıtlı değilse numara yazıyor
- [ ] Bu sürede kişi yeniden ararsa veya aranırsa (başka numarasından da) bildirim gelmiyor
- [ ] Bildirimdeki "Ara" ve "Mesaj" doğru numarayı açıyor
- [ ] Görüşme bitince not ekranı açılıyor, dokunulmazsa 8 saniyede kapanıyor; not kişi detayında görünüyor
- [ ] Kurulan geri arama hatırlatması, telefon yeniden başlatılsa da geliyor

## Geçmiş, arayan bilgisi, yeniden arama, susturma

- [ ] Ahizeyle görüşürken telefon kulağa yaklaşınca ekran kapanıyor, uzaklaşınca açılıyor; hoparlör ve Bluetooth'ta kapanmıyor, görüşme bitince ekran normal çalışıyor
- [ ] Son aramalar: Gelen (reddedilenler dahil), Giden ve Cevapsız filtreleri doğru; isim ve numarayla arama tüm geçmişi buluyor
- [ ] Basılı tutunca seçim başlıyor; tek, çoklu ve "Tümünü seç" ile silinen aramalar telefonun geçmişinden de kalkıyor, ses kayıtları duruyor
- [ ] Gelen aramada fotoğraf, son görüşme ve not doğru; telefon kilitliyken not yalnızca ayar açıksa görünüyor
- [ ] Çalarken kapatma tuşu zili susturuyor, arama sürüyor
- [ ] "Ters çevirince zili sustur" açıkken: masadan alınıp yüz üstü konunca zil susuyor; zaten yüz üstü duran telefon çalmaya devam ediyor; kapalıyken etkisiz
- [ ] "Sık arananları göster" açıkken kişiler doğru sırada, dokununca arıyor, basılı tutunca kişi açılıyor; harf dizini doğru yere atlıyor
- [ ] "Meşgulse yeniden ara": meşgul hatta geri sayım çıkıyor, seçilen aralık ve sayıya uyuyor; Vazgeç, geri tuşu ve ekrandan çıkmak durduruyor; cevapsız veya reddedilen aramada başlamıyor
- [ ] APK elle yüklendiğinde engelleme sonrası ilk ekrandaki adımlar doğru; "Uygulama bilgisini aç" doğru sayfayı açıyor

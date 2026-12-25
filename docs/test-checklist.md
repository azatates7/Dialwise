# Cihaz test listesi

Gerçek cihazda elle yapılır. Geçen maddeyi cihaz modeli ve Android sürümüyle işaretle.

## Faz 1

- [ ] Uygulama varsayılan telefon uygulaması yapılabiliyor
- [ ] Giden arama yapılıyor, görüşme ekranı açılıyor
- [ ] Kilit ekranında gelen arama: cevapla / reddet
- [ ] Gelen arama ekranında dokunmak aramayı açmıyor veya kapatmıyor; düğmeyi her yöne kaydırınca halka büyüyor, dolunca telefon titriyor ve bırakınca işlem yapılıyor; geri çekilince yapılmıyor
- [ ] TalkBack açıkken cevapla ve reddet çift dokunuşla çalışıyor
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
- [ ] "Kişilere ekle", "Düzenle" ve + butonu uygulamanın kendi formunu açıyor; kaydedince liste güncelleniyor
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
- [ ] Uzun basınca seçim başlıyor; birden çok kayıt siliniyor, paylaşma düğmesi yok; geri tuşu seçimi bırakıyor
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
- [ ] Ayarlar → Hakkında → Sürüm 4.0 gösteriyor

## Numara engelleme

- [ ] Kişi detayında 🚫 simgesi numaranın sağında, arama ve mesaj simgelerinin solunda; dokununca onay soruyor, engelliyken kırmızı
- [ ] Engellenen numaradan gelen arama çalmıyor, SMS gelmiyor (uygulama kapalıyken de); aramalar Son aramalar'da "Engellenen" görünüyor
- [ ] Gizli numaraları engelle: kapalıyken gizli arama çalıyor; açıkken ekran ve bildirim çıkmadan reddediliyor (zil çok kısa duyuluyor mu, not al), Son aramalar'da görünüyor; numarası görünen kayıtsız arayan etkilenmiyor
- [ ] `0555…` olarak engellenen numara `+90555…` ile arayınca da engelleniyor
- [ ] Ayarlar → Engelleme ve ret mesajları → Engellenen numaralar: kişi detayından engellenen numara listede; yeni numara eklenip siliniyor
- [ ] Listeden silinen numara yeniden arayabiliyor
- [ ] Varsayılan uygulama değilken "Varsayılan yap" sunuluyor

## İkinci arama, ret mesajı, hızlı arama, arama sonrası

- [ ] Görüşürken ikinci arama: "Beklet ve cevapla" ilkini bekletiyor, "Geç" ile iki arama arasında geçiliyor
- [ ] Arama ekle: tuş takımı açılıyor (kilitliyken önce kilit soruluyor), ikinci arama başlayınca ilki beklemeye geçiyor, "Geç" çalışıyor
- [ ] Birleştir: üç kişi birbirini duyuyor, ekranda "Konferans" ve kişiler yazıyor; biri kapatınca diğeriyle görüşme sürüyor; kapatma düğmesi tümünü bitiriyor
- [ ] Birleştirme sonrası ikinci arama, bekletme ve kayıt hata vermiyor
- [ ] Arama eklemekten vazgeçince "Görüşmeye dön" görüşme ekranını açıyor
- [ ] Kapatma: kırmızı düğmeye tek dokunuş bitiriyor; bekleyen görüşme varken çift dokunmak onu da bitirmiyor; telefon kulaktayken ekran kapalı ve düğmeye basılmıyor
- [ ] Gelen arama ekranı mor-mavi geçişli görünüyor; Mesaj gönder hazır mesajları ve Diğer alanını açıyor, klavye alanı kapatmıyor
- [ ] "Sonlandır ve cevapla" ilkini bitirip ikinciyi açıyor; "Reddet" görüşmeyi kesmiyor
- [ ] Mesajla reddet: SMS karşıya ulaşıyor (hazır mesaj ve kendi mesajı, kilit ekranında da)
- [ ] Hızlı arama: atanan tuşa uzun basınca arıyor; atanmamış tuşta ve numara yazarken yalnızca rakam yazılıyor
- [ ] Reddedilen kişiyle hiç görüşülmezse yaklaşık 30 dakika sonra "… dakika önce aradı, dönüş yapılmadı" bildirimi geliyor; kayıtlı değilse numara yazıyor
- [ ] Bu sürede kişi yeniden ararsa veya aranırsa (başka numarasından da) bildirim gelmiyor
- [ ] Bildirimdeki "Ara" ve "Mesaj" doğru numarayı açıyor
- [ ] Görüşme bitince not veya hatırlatma ekranı açılmıyor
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

## Kilit ekranı, notlar, hatırlatma, Bluetooth

- [ ] Telefon kilitliyken (ekran kapalı, ekran açık, uygulama kapatılmış) gelen arama ekranı kilidin üstünde açılıyor; kilit açmadan cevaplanıyor, konuşuluyor, bitiriliyor
- [ ] Bildirim izni kapalıyken de kilit ekranında arama ekranı açılıyor
- [ ] Telefon kilitliyken (ekran kapalı ve açık) gelen aramada yalnızca arama ekranı var, üstünde bildirim yok; cevapla, reddet ve mesaj gönder kilit sorulmadan çalışıyor
- [ ] Çalarken kapatma tuşuna basınca zil susuyor; ekran yeniden açılınca arama ekranı görünüyor
- [ ] Telefon kullanılırken yalnızca üstten bildirim iniyor; dokunup arama ekranı açılınca bildirim kayboluyor
- [ ] Xiaomi / Oppo / Vivo: ekran açılmıyorsa uygulama izinlerinden "Kilit ekranında göster" ve "Arka planda pencere aç" izinleri verilince açılıyor
- [ ] Not kişi detayından ekleniyor; Notlarım'da görünüyor, aranıyor, siliniyor, dokununca kişi açılıyor
- [ ] Hatırlat yalnızca cevapsız, reddedilen ve açılmayan aramalarda var; kurulan hatırlatma geliyor, kişiyle konuşulunca kalkıyor
- [ ] Bluetooth düğmesi görüşmede hep görünüyor; cihaz yokken uyarı çıkıyor. "Bluetooth'u otomatik kapat" açıkken cihaz yoksa görünmüyor
- [ ] "Kayıtta ses yok" bildirimi her aramada değil bir kez geliyor; Ayarlar → Arama kaydı'nda durum yazıyor

## Kayıt yardımcısı

- [ ] Yardımcı kurulu değilken Ayarlar'da adı geçmiyor; kurulunca "Kayıt yardımcısı" satırı çıkıyor
- [ ] Yardımcıda mikrofon izni ve erişilebilirlik açılınca iki tarafta da "Hazır" yazıyor
- [ ] Otomatik kayıt açıkken arama: kayıtta kendi sesim var; karşı tarafın sesi ahizede ve hoparlörde nasıl: ____
- [ ] Telefon kulaktayken (ekran kapalı) kayıt susmuyor
- [ ] Bluetooth kulaklıkla kayıt: ____
- [ ] Erişilebilirlik kapatılınca arama etkilenmiyor, Rehberim kendi yöntemine dönüyor
- [ ] Görüşme bitince mikrofon göstergesi kayboluyor

## Yedekleme, aktarma ve paylaşma

- [ ] Notları yedekle: dosya ekranında Drive ve telefon klasörleri görünüyor, dosya Drive'da oluşuyor
- [ ] Yedek Drive'dan geri yükleniyor; ikinci kez yüklenince not tekrarlanmıyor, sıralama tarihe göre
- [ ] Not yedeği olmayan bir dosya seçilince uyarı çıkıyor, notlar değişmiyor
- [ ] Rehber .vcf: kişi sayısı doğru, Türkçe harfler ve birden çok numara bozulmuyor
- [ ] Rehber .txt: her satırda bir numara, tekrar yok
- [ ] .vcf ve SIM içe aktarma kaç yeni kişi olduğunu soruyor, seçilen hesaba ekliyor; aynı dosya ikinci kez alınınca yeni kişi yok deniyor
- [ ] Kişi detayı → Paylaş: isim ve numara, yalnızca numara, kişi kartı (WhatsApp ve SMS'te)

## Yeni arayüz

- [ ] Alt menüde görülmemiş cevapsız arama sayısı çıkıyor, Son aramalar açılınca sıfırlanıyor
- [ ] Tuş takımı: "Son arananlar" kartı doğru; küçük ekranda tuşlar kesilmiyor
- [ ] Son aramalar: art arda aramalar tek satırda; açılınca hepsi ve kayıtları görünüyor, seçince hepsi siliniyor
- [ ] Kişiler: harf dizini noktalı hâliyle doğru harfe gidiyor; Ekle ve yıldız favoriyi uygulama içinde değiştiriyor; telefonun Kişiler uygulamasında da görünüyor
- [ ] Kayıtlar: 10 sn geri / ileri ve 1,5× / 2× hız çalışıyor; duraklatılmışken hız değiştirmek çalmayı başlatmıyor
- [ ] Ayarlar: tüm bölümler açılıyor, "Ayarlarda ara" doğru bölüme götürüyor
- [ ] Notlarım → Not ekle: kişi seçilince yazma alanı açık geliyor
- [ ] Görüşme: çift SIM'de SIM numarası, kişinin resmi ve notu düğmelerin üstüne binmeden görünüyor
- [ ] Kişide ve son aramada yana kaydırma: satır parmağı izliyor, sağa yeşil sola mavi boyanıyor, "Ara" / "Mesaj" yazısı çıkıyor; eşikte ikon büyüyüp telefon hafifçe titriyor; geri çekip bırakınca işlem yapılmıyor
- [ ] Sekmeler arasında kaydırırken komşu ekran parmakla birlikte geliyor (boş alan yok), hızlı fiske de geçiriyor; ilk ve son sekmede yalnızca esniyor
- [ ] Alt menüde seçili zemin parmakla birlikte değişiyor; Tuş takımı → Kişiler dokunuşu akıcı; açık sekmeye yeniden dokununca liste başa dönüyor
- [ ] Kişiler'de arama klavyesi açıkken kaydırınca klavye kapanıyor, alt menü yerine geliyor
- [ ] Harf dizininde parmak gezerken büyük harf balonu görünüyor, parmak kalkınca kayboluyor
- [ ] Uzun rehberde ve arama geçmişinde hızlı kaydırma takılmıyor, boş alan görünmüyor

## Kişi yönetimi

Önce rehberi dışa aktar, denemeleri yeni oluşturulan kişilerle yap.

- [ ] Yeni kişi: tüm alanlar ve fotoğrafla kaydediliyor; telefonun Kişiler uygulamasında ve Google Kişiler'de aynı görünüyor
- [ ] Kaydedileceği yer: her hesap ve telefon belleği denendi; kişi doğru yere gidiyor (Android 16'da varsayılan hesap ayarıyla da)
- [ ] Düzenleme: numara türü, silinen satır, kaldırılan fotoğraf doğru; değiştirilmeyen alanlar aynen kalıyor
- [ ] Birden çok hesapta duran ve WhatsApp'a bağlı bir kişi düzenlenince diğer hesaptaki bilgiler kaybolmuyor
- [ ] Değişiklik varken geri tuşu soruyor
- [ ] Basılı tutunca seçim başlıyor; 3 kişi onayla siliniyor, 4 kişide uyarı çıkıyor ve kimse silinmiyor; geri tuşu seçimi kapatıyor
- [ ] Birleştirme: iki kayıt tek kişi oluyor, hiçbir numara kaybolmuyor
- [ ] Gruplar: oluşturma, ekleme, çıkarma, ad değiştirme, silme; Google Kişiler'de etiket olarak görünüyor; gruba mesaj doğru kişilerle açılıyor
- [ ] Zil sesi: kişiye özel ses o kişi arayınca çalıyor
- [ ] WhatsApp satırları görünüyor ve doğru sohbeti açıyor
- [ ] QR kodu iPhone ve Android kamerasıyla okunuyor, Türkçe harfler doğru
- [ ] Ana ekran kısayolu kişiyi açıyor, kişi silinince "artık yok" diyor
- [ ] Doğum günü hatırlatması 09.00 civarında geliyor, telefon yeniden başlatıldıktan sonra da
- [ ] Başka uygulamadan kişi ekleme, kişi seçme ve .vcf açmada Rehberim listede çıkıyor ve çalışıyor

## Tema

- [ ] Varsayılan "Telefonun teması": telefonun teması değişince uygulama da değişiyor
- [ ] Aydınlık ve Karanlık seçimi hemen uygulanıyor, uygulama kapatılıp açılınca korunuyor; açılışta ters renkte ekran yanıp sönmüyor
- [ ] Telefon aydınlıkken Karanlık (ve tersi): uyarı ve saat seçme pencereleri, durum çubuğu ve görüşme ekranı seçilen temada
- [ ] Yeniden "Telefonun teması" seçilince telefonunkine hemen dönüyor

## Arama bildirimleri, konferans, sesli mesaj

- [ ] Gelen aramada durum çubuğunda beyaz ahize var, eski yeşil Android simgesi yok; bildirimde kişinin resmi, numara türü ve SIM doğru
- [ ] Kayıtsız ve gizli numarada bildirim düzgün; kilitliyken gelen aramada arama ekranı eskisi gibi hemen açılıyor
- [ ] Çift SIM'de gelen arama ekranında doğru SIM ve adı yazıyor; tek SIM'de yazmıyor
- [ ] Cevapsız arama: tek bildirim çıkıyor (sistemin kendi bildirimi ayrıca çıkmıyor); aynı kişi ikinci kez arayınca "2 cevapsız arama" oluyor
- [ ] Cevapsız arama bildirimi: Ara, Mesaj ve Hatırlat çalışıyor; dokununca Son aramalar açılıyor ve bildirim kalkıyor; telefon yeniden başlayınca kaybolmuyor
- [ ] Konferans: kişiler listeleniyor; Özel ve kırmızı düğme yalnızca operatör izin veriyorsa var ve doğru kişiye uygulanıyor
- [ ] 1 tuşuna uzun basınca sesli mesaj aranıyor; çift SIM'de doğru SIM'den; numara tanımlı değilse uyarı çıkıyor
- [ ] `0850…;204` arandığında dahili numara soruluyor, Gönder deyince santral tuşlamayı alıyor

## iPhone

iOS 15, 18 ve güncel sürümde; önce rehberi yedekle.

- [ ] Yalnızca Tuş takımı ve Kişiler sekmesi var; tüm simgeler görünüyor
- [ ] Rehber izni: ilk açılışta soruluyor; reddedilince iPhone Ayarları açılıyor; iOS 18'de "kişileri seç" ile yalnızca seçilenler geliyor
- [ ] Ad soyada göre Türkçe sıralama doğru; 1000+ kişide liste akıcı
- [ ] Kişi ekleme ve düzenleme: tür, özel tür, fotoğraf, yılı olmayan doğum günü; dokunulmayan alanlar ve rehberdeki not aynen kalıyor
- [ ] Favori uygulama kapanıp açılınca korunuyor; 3 kişi siliniyor, 4 kişide uyarı çıkıyor
- [ ] Arama Telefon'u, mesaj Mesajlar'ı açıyor; tuş sesi sessiz modda çalmıyor, çalan müziği kesmiyor
- [ ] Geri arama hatırlatması: uygulama açıkken, arka plandayken ve kapalıyken geliyor; dokununca numara tuş takımında; Ara ve Mesaj çalışıyor
- [ ] Doğum günü bildirimi 09.00'da geliyor, dokununca kişi açılıyor; ayar kapanınca gelmiyor
- [ ] Not yedeği iPhone ile Android arasında iki yönde açılıyor; aynı yedek ikinci kez alınınca not çoğalmıyor
- [ ] Rehber .vcf ve .txt dışa aktarma, .vcf içe aktarma, kişi kartı paylaşma; Dosyalar ekranında vazgeçince hata çıkmıyor
- [ ] ⋮ menüsünden ve onay pencerelerinden açılan sistem ekranları (saat, fotoğraf, dosya) kendiliğinden kapanmıyor

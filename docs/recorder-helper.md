# Kayıt yardımcısı

`android/recorder-helper`: Rehberim'in yanına kurulan küçük, ayrı bir uygulama. Play'e yüklenmez.

## Neden var

Android 10'dan beri görüşme sırasında mikrofon sıradan uygulamalara kapalıdır; varsayılan telefon uygulaması istisna değildir. AOSP `AudioPolicyService::updateActiveClients_l` sesi üç koşul birlikteyken verir:

1. Uygulamanın erişilebilirlik servisi açık (`isA11yUid`)
2. Uygulama ön plan önceliğinde (`isA11yOnTop`: `TOP` ile `BOUND_FOREGROUND_SERVICE` arası)
3. Ses kaynağı `VOICE_RECOGNITION`

Play, erişilebilirlik servisiyle arama kaydını yasakladığı için servis Rehberim'de değil burada durur.

## Nasıl çalışır

- Rehberim kayıt başlarken `RecorderService`'e bağlanır (`RecordingHelper.kt`); ön plan önceliği ve mikrofon hakkı bağlantıyla geçer.
- Rehberim kendi dosyasını açıp yardımcıya verir. Ses doğrudan oraya yazılır, yardımcıda kopya kalmaz.
- Yardımcı kurulu veya hazır değilse Rehberim eskisi gibi kendisi dener.
- İki uygulama birbirini imzasından tanır. Yardımcı başka uygulamalara cevap vermez.
- Erişilebilirlik servisi hiçbir olay dinlemez, ekranı okumaz. İnternet izni yoktur.
- Kaydın açılıp kapatılması ve hangi aramaların kaydedileceği Rehberim'in ayarlarındadır.

## Derleme

```sh
cd android
./gradlew :recorder-helper:assembleRelease
```

## Play ile birlikte kullanım

- **İmza:** Play, uygulamayı varsayılan olarak kendi anahtarıyla imzalar. Yardımcı da aynı anahtarla imzalanmazsa Play'den kurulan Rehberim onu tanımaz. Play Console'da uygulama imzalama ayarlanırken kendi anahtarını kullanma seçilmeli ve yardımcı o anahtarla imzalanmalı.
- **Politika:** Rehberim yardımcı kurulu değilken ondan söz etmez. Yine de bu yapı Play onayını garanti etmez.

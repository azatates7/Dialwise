# CallRecorder incelemesi (Faz 0)

Kaynak: `github.com/azatates7/CallRecorder`, commit `75e6e48`. O depoda değişiklik yapılmadı.

## Altı soru

1. **Proje türü:** Bare React Native 0.88.1, TypeScript, New Architecture. Expo yok; notlarında `expo` eklenmesinin derlemeyi kırdığı ayrıca yazıyor.
2. **Tetikleyici:** `CallMonitorService` sürekli çalışan bir ön plan servisi. API 31+ `TelephonyCallback`, altında `PhoneStateListener` dinliyor. `OFFHOOK` kaydı başlatıyor, `IDLE` durduruyor. **Dialwise'a taşınmadı**; yerini `CallManager` olayları aldı.
3. **Kayıt:** `MediaRecorder`, MPEG-4 / AAC, mono, 16 kHz (44,1 kHz seçilebiliyor), 64 kbps, `.m4a`.
   - Kaynak sırası: `VOICE_CALL → VOICE_COMMUNICATION → VOICE_RECOGNITION → MIC`. Hata veren veya ilk 2 saniyesi sessiz olan kaynaktan sonrakine geçiliyor.
   - Dosya adı: `yyyyMMdd_HHmmss_<4 rakam>.m4a`. Klasör: `getExternalFilesDir(Recordings veya Music)`.
   - 1 saniyeden kısa kayıtlar siliniyor.
4. **Ön plan servisi:** `foregroundServiceType="microphone"`, düşük öncelikli kalıcı bildirim (kanal `call_monitor`). Açılışta `BootReceiver` ile geri getirilmeye çalışılıyor.
5. **Liste ve oynatıcı:** Ek kütüphane yok. Oynatıcı native `MediaPlayer` (`RecordingPlayer.kt`), 250 ms'de bir ilerleme olayı gönderiyor. Paylaşım `FileProvider` ile.
6. **Ayarlar:** `SharedPreferences` (`Prefs.kt`). Kayıt bilgileri veritabanında değil, ses dosyasının yanındaki `<id>.json` dosyasında.

## Dialwise'a taşınanlar

| CallRecorder | Dialwise | Fark |
|---|---|---|
| `CallRecorder.kt` | `recording/CallRecorder.kt` | Kaynak sırası, sessizlik kontrolü ve encoder aynı. Ayar seçenekleri ve ses yolu tespiti alınmadı, `isSilenced()` eklendi. |
| `CallMonitorService.kt` | `recording/RecorderService.kt` | Yalnızca kayıt süresince çalışır; telefon durumu dinleyicisi yok. |
| `RecordingRepository.kt` (JSON) | `recording/RecordingsDb.kt` | AGENTS.md Bölüm 7'deki SQLite şeması. Klasör `filesDir/recordings`, dosya adı biçimi aynı. |
| `RecordingPlayer.kt` | `recording/RecordingPlayer.kt`, `modules/RecordingsModule.kt` | Oynatıcı aynı; arama başlayınca duraklar. Paylaşım bilerek yok: kayıtlar telefondan çıkmaz. |
| `KeepAliveAccessibilityService` | `android/recorder-helper` | Rehberim'de değil, ayrı yardımcı uygulamada ([recorder-helper.md](recorder-helper.md)). |
| `BootReceiver` | — | Taşınmayacak. |

## Kritik kısıt: arama sırasında mikrofon

**Android 10'dan itibaren sistem, telefon görüşmesi sürerken sıradan uygulamalara mikrofondan sessizlik verir.**

- Android belgesi ([Sharing audio input](https://developer.android.com/media/platform/sharing-audio-input), "Voice call + ordinary app"): görüşme sırasında uygulama ancak erişilebilirlik servisiyse ses alabilir.
- AOSP `AudioPolicyService.cpp`: ses modu `AUDIO_MODE_IN_CALL` iken ses, erişilebilirlik servisi dışında yalnızca önyüklü sistem uygulamalarına verilen izinlerle (`CAPTURE_AUDIO_OUTPUT` gibi) alınabiliyor.
- **Varsayılan telefon uygulaması olmak bu kurala istisna değildir.**
- CallRecorder'ın son sürümü bunu erişilebilirlik servisiyle aşıyor. Play bunu yasakladığı için o sürüm Play'e uygun değil, AGENTS.md de aynı yolu Dialwise için yasaklıyor.

Beklenen sonuç: çoğu cihazda dosya doğru süreyle oluşur ama **sessizdir**. Üreticiye göre farklılık olabilir. Hoparlörü açmak bu kısıtı kaldırmaz; yalnızca mikrofon zaten açıksa karşı tarafın sesini duyulur yapar.

Dialwise bu yüzden kayıt boyunca `AudioRecordingConfiguration.isClientSilenced` değerini izler. Kayıt baştan sona susturulmuşsa görüşme bitince bildirimle söyler.

## Cihaz sonuçları

24 Aralık 2026: Aynı telefonda uyarı "Android bu arama sırasında kayıt için mikrofonu kapattı" (`isClientSilenced`). Sistem kısıtı kesinleşti; ses kaynağını veya Bluetooth'u değiştirmek çözmez. Uyarı artık yalnızca ilk seferde gösterilir.

23 Aralık 2026: Kullanıcının telefonunda (Android sürümü bilinmiyor) kayıt oluştu ama **ses yok**; Bluetooth açıktı. Kayıtlar listesi artık nedeni yazıyor: "Android mikrofonu kapattı" kesin sistem kısıtıdır, "hiç ses gelmedi" ise ses yoluyla ilgilidir. Bluetooth bağlıyken telefonun kendi mikrofonu tercih edilir.

| Cihaz / Android | Ahize | Hoparlör | Seçilen kaynak | Not |
|---|---|---|---|---|
| | | | | |

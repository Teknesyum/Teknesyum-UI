# Plan: 0.40.0 Yay Yardımcısı ve Argus/rustyfiles Özellik Haritası

Kaynak: `docs/arastirma/argus-rustyfiles-arayuz-analizi.md` (bölüm 6 ve 7), `docs/arastirma/yay-olcumleri.md`.

Düstur (sahibin kararı, 2026-12-18): Teknesyum programları mümkünse Rust ile, Windows, macOS ve Linux'ta
çalışan, yaylı ve kesilebilir hareketle çıkar. Core bu düsturu kendi önerilerinde de uygular
(`docs/olaylar/core-teklif-rust-first.md`, `docs/olaylar/core-teklif-akici-hareket.md`).

## Bu Tur (0.40.0, yapıldı)

1. `hareket/yay.ts`, `hareket/wpf/Yay.cs`, `hareket/avalonia/Yay.cs`: aynı kapalı form çözüm, kare hızından bağımsız.
2. `scaffold.js hareket` hedefi (web, `--wpf`, `--avalonia`), derleme sınaması her iki kabukta, 0 hata.
3. Ölçüm: kapalı form ile RK4 farkı 1e-14; C# ile JS aynı adımda 16 hane aynı; yarıda ters çevirmede hız atlaması yok.
4. Kural `spring-toggle-transition` (uyarı): düğme parçası sabit süreli geçişle oynuyorsa.
5. Sınama: `test/yay.js` 12 madde; toplam 618 geçti.

## Özellik Envanteri ve Karar

Durum: **Alındı** (jeton ya da şablon var), **Sıradaki** (sürüm numarası verildi), **Karar** (sahibin kararı lazım), **Alınmaz** (gerekçeli).

| Özellik | Kaynak | Durum | İş |
| --- | --- | --- | --- |
| Süre ve eğri merdiveni (120/180/280) | gpui `theme/motion.rs` | Alındı | 0.39.0 |
| Giriş eğrisi, gecikmeler | Argus, rustyfiles | Alındı | 0.39.0 |
| Yay jetonları (tepki 180/280, sönüm 0,85) | `motion.rs` | Alındı | 0.39.0 |
| Kesilebilir yay yardımcısı | `Switch`, `Spring` | Alındı | 0.40.0 |
| Azaltılmış hareket (işletim sistemi ayarı) | `reduce_motion.rs` | Alındı | yay yardımcıları okur, kural var |
| Kenarda lastik kaydırma (izleme 0,075, dönüş 12,5/sn, en çok 36 px) | `scroll_bounce.rs` | Sıradaki | 0.41.0, jeton ve yay yardımcısı örneği |
| Gölge ölçeği sm/md/lg, negatif yayılma | `theme_tokens.rs` | Sıradaki | 0.41.0 |
| Çıkış girişten uzunsa uyar | Argus ölçümü | Sıradaki | 0.41.0, kural |
| Kaydırma çubuğu: 48 px taban, 2 sn boşta gizleme, 300/500 ms | `scrollbar.rs` | Sıradaki | 0.41.0, jeton |
| İskelet ve parıltı: 2 sn süpürme, %30 yayılma, 12 katman | `skeleton.rs`, `shimmer.rs` | Sıradaki | 0.42.0, şablon |
| Bildirim yığını: 400/200 ms, katlı katmanlar | `toast.rs` | Sıradaki | 0.42.0, mevcut bildirim şablonuna yay |
| Cam malzeme ayarları (`hg_frost` 52, `hg_refraction` 67, `hg_saturation` 62, `hg_tint` 50, `hg_surface` 50) | rustyfiles `settings.toml` | Karar | Mica yalnız Windows 11; macOS/Linux karşılığı seçilmeli |
| Mica arka plan, opaklık 0,20 | rustyfiles | Karar | Avalonia için var, WPF için kendi kodu gerekir |
| Durum katman sırası: örnek, değer durumu, devre dışı en son | `state_style.rs` | Sıradaki | 0.42.0, kural: devre dışı en son çözülür |
| Odak tuzağı (modal içinde Tab döner) | `focus_trap.rs` | Sıradaki | 0.43.0, şablon ve kural |
| Canlı bölge (nazik/ısrarcı duyuru) | `live_region.rs` | Sıradaki | 0.43.0, `aria-live` kuralı var, şablon yok |
| Açılır pencere yerleştirme: çevir, ekrana kıstır | `positioner.rs` | Sıradaki | 0.43.0, açık TEKLIF "seçim açılır pencereleri listenin üstüne binmemeli" ile birleşir |
| Sanal liste, tablo, komut paleti, aranabilir liste | gpui-component | Karar | Rust hedefiyle gelir, web için karşılığı ayrı iş |
| Dosya yöneticisi kalıpları: klasör başına görünüm hafızası, sekmeler, çift bölme, hızlı arama, DirectLook | rustyfiles | Alınmaz | Uygulama özelliği, arayüz standardı değil; kalıp olarak `docs/arastirma` altında kalır |
| Görev yöneticisi kalıpları: eşik, sızıntı denetimi, geçmiş kaydı, başlangıç yöneticisi | Argus | Alınmaz | Aynı gerekçe |
| Ayar kataloğu araması (Windows ayarlarını adla bulma) | rustyfiles `settings-catalogue.tsv` | Alınmaz | Windows'a özgü veri |
| İpucu sayacı, "yıldız ver" ve bağış istemleri | rustyfiles, Argus | Alınmaz | Sahibin onayı olmadan hiçbir programa istem eklenmez |
| Güncelleme kanalı (kararlı/beta) ve vekil yolu | Argus | Karar | Güncelleme paneli şablonu zaten var; kanal seçimi eklenebilir |
| Etiket renkleri (7 sabit renk) | rustyfiles `tags.json` | Alınmaz | Renkler jeton paletinden gelir, sabit renk listesi yazılmaz |

## Sürüm Sırası

- **0.41.0**: gölge ölçeği, çıkış-girişten-uzun kuralı, kaydırma çubuğu jetonları, kenar lastiği jetonları. Her biri `generate.js` çıktısı, jeton ve kural fixture'ı ile.
- **0.42.0**: iskelet/parıltı ve bildirim yığını şablonları (yaya bağlı), durum katman sırası kuralı.
- **0.43.0**: odak tuzağı, canlı bölge, açılır pencere yerleştirme; açık iki TEKLIF log burada kapanır.
- **0.44.0**: Rust/GPUI hedefi. Sırası: `tema.rs` üretimi (jetonlardan `Theme` sabitleri), `hello_world` düzeyinde tek pencere şablonu, `.rs` dosyalarını okuyan tarayıcı kuralları, `cargo check` ile CI (Windows ve Linux; macOS için CI gerekir).

Her sürümün ölçütü aynı: `npm test` yeşil, üç kabukta (web, Avalonia, WPF) derleme 0 hata, bulgu bir fixture çiftiyle kayıtlı.

## Karar Bekleyenler (sahibe tek satır)

1. Cam malzeme: Windows'ta Mica, macOS'ta vibrancy, Linux'ta düz yarı saydam mı?
2. Rust hedefi 0.44.0'da mı başlasın, öne mı alınsın?

## Core ile Anlaşma

- Portable proje türü ve ui-duzeni metni yapıldı (Unreleased). Core 0.44.0 Rust/GPUI hedefi çıkınca `scaffold.js` hedef adını bekliyor; ad Rust hedefi eklenirken `docs/olaylar` altına yazılıp bildirilecek.
- 0.41.0 numarasını tema paketi ve `rust` hedefi aldı ([plan](plan-0.41.0.md)). Yukarıdaki 0.41–0.43 işleri birer sürüm kayar. Hedef adı `rust`: `setup.js --targets rust` ve `scaffold.js hareket --rust`. Pencere şablonu ve `.rs` tarayıcı kuralları hâlâ açık.

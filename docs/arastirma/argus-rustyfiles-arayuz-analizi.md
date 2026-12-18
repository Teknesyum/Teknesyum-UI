# Argus ve rustyfiles Arayüz Analizi

Tarih: 2026-12-17. Konu: bu makinede Görev Yöneticisi ve Dosya Gezgini yerine geçen iki
uygulamanın arayüzü neden bu kadar akıcı, ve bundan Teknesyum UI için ne alınır.

## 1. Ne İncelendi

- **Argus Privileged** (`C:\Program Files\Argus Privileged`): `taskmgr.exe` çağrısını
  `Image File Execution Options` kaydıyla kendi başlatıcısına yönlendiriyor.
- **rustyfiles 1.3.0-beta.2** (`%LOCALAPPDATA%\rustyfiles`, ayarlar `%APPDATA%\rustyfiles`):
  klasör açma kaydını (`Folder\shell`, `Directory\shell`) üstlenen dosya yöneticisi.
- Yöntem: ikili dosyalardaki gömülü yollar ve metinler, `settings.toml`, günlükler ve
  açık kaynak bileşen kütüphanesinin kaynağı (gpui-component, Apache-2.0). Hiçbir şey
  derlenmedi, çalışan uygulamaların ayarına dokunulmadı.

## 2. Akıcılığın Kaynağı

İkisi de web arayüzü değil, **GPUI** ile yazılmış yerel Rust uygulaması. GPUI, Zed editörünün
GPU arayüz çatısıdır: pencere içeriğini DOM yerine doğrudan Direct3D 11.1 ile çizer
(günlükte `gpui_renderer_d3d11`, RTX 5070 Ti üzerinde). Bunun sonuçları:

1. **Kare bütçesi tek yerde.** Düzen (taffy, flex), yazı (DirectWrite, Segoe UI) ve çizim
   aynı çerçevede bitiyor; tarayıcıdaki gibi stil hesabı, düzen, boyama, bileşim zinciri yok.
2. **Hareket sürücüsü ortak.** Her geçiş aynı zaman çizelgesinden (`Transition`, `Spring`,
   `Stagger`) geçiyor; elle yazılmış, birbirine uymayan süreler yok.
3. **Açılış ölçülüyor.** rustyfiles günlüğü ilk çizimi 368 ms, simgeli ilk kareyi 379 ms,
   tüm simge resimlerini 454 ms'de veriyor; kartın aygıtı 92 ms'de açılıyor, hazır olana
   kadar WARP (yazılım) ile başlıyor. Yani "hızlı" bir his, ölçülen bir bütçeden geliyor.
4. **Kaydırma fiziği.** `scroll_bounce`, `overscroll` modülleri: ivme boşluğu 250 ms,
   taşma taşıma katsayısı 0,31, kare 1/60 s. Parmak bırakıldığında hız korunuyor.

Teknesyum UI'ın yapamayacağı tek şey bu motorun kendisi (Electron/WPF/Avalonia kalıyor).
Ama akıcılığın görünen yarısı sayılardan ibaret ve o sayılar alınabilir.

## 3. Ölçülen Sayılar

### 3.1 Süre ve eğri (gpui-component `theme/motion.rs`)

| Jeton | Değer |
|---|---|
| duration_fast | 120 ms |
| duration_normal | 180 ms |
| duration_slow | 280 ms |
| easing_enter | cubic-bezier(0.16, 1, 0.3, 1) |
| easing_exit | cubic-bezier(0.4, 0, 1, 1) |
| easing_move | cubic-bezier(0.2, 0, 0, 1) |
| spring_control | tepki 180 ms |
| spring_move | tepki 280 ms, sönüm 0,85 |

Teknesyum'daki karşılıklar: `out` (0.2, 0, 0, 1) = `easing_move`, `in` (0.4, 0, 1, 1) =
`easing_exit`. Yani **iki eğri zaten aynı**; eksik olan `easing_enter` idi (0.16, 1, 0.3, 1:
mesafenin neredeyse tamamı ilk üçte birde). Bu turda `easing.enter` olarak eklendi.

### 3.2 Giriş çıkıştan uzun

- Bildirim: giriş 400 ms, çıkış 200 ms.
- Kaydırma çubuğu: giriş 300 ms, çıkış 500 ms (ters, çünkü çıkışta solma görünür kalmalı) ama
  çıkış eğrisi `ease-in`, yani ilk yarıda hâlâ görünür.
- Diyalog 250 ms, kenar çubuğu 200 ms, açılır menü 150 ms, sheet 150 ms.
- Kural: kullanıcıyı bekleten şey (giriş) yavaş ve yumuşak, kullanıcının geçtiği şey (çıkış)
  kısa. Teknesyum'da süreler `fast 160 / base 240 / slow 360`; GPUI'ye göre yaklaşık yüzde 33
  daha uzun. Bu bilinçli bırakıldı (okunurluk kuralı: hareket fark edilmeli), ama çıkışta
  `fast` kullanmak artık belgeli.

### 3.3 Gecikmeler

- Hover kartı: açılış 600 ms, kapanış 300 ms.
- Düğme ipucu: 100 ms.
- İmleç yanıp sönme: 500 ms açık/kapalı, yazarken 300 ms duraklama, 5 s boşta durur.
- Kademe (stagger): 24 ms (orta başlangıç) ile 90 ms (ilkten) arası; Teknesyum 40 ms.

Bu turda `motion.hover-open-delay` (600), `motion.hover-close-delay` (300) ve
`motion.tooltip-delay` (100) jetonları eklendi; CSS, XAML ve C# sabitlerine akıyor.

### 3.4 Biçim

- Köşe: sm 3, md 6, lg 8, xl 12 px. Teknesyum tek köşe (6) ve pencere 12: uyumlu.
- Aralık: 2, 4, 8, 12, 16, 24, 32. Teknesyum 4, 8, 12, 16, 24: uyumlu.
- Gölge: `0 1 2 0`, `0 4 8 -2`, `0 12 24 -4`: **negatif yayılma** gölgeyi kenara taşırmıyor,
  altta tutuyor. Teknesyum tek `shadow-panel` (blur 40, alfa 0,8) kullanıyor.
- Yazı: 12/16, 14/20, 16/24, 18/28, 20/28; yazı tipi sistem arayüz yazısı (Segoe UI).
- Kaydırma çubuğu: 6 px iz, üzerine gelince 8 px, parmak 48 px'den küçülmez, 2 s boşta kalınca
  gizlenir. Teknesyum 4 px; `hover`, `fade`, `shrink` biçimleri zaten var.
- Simgeler: Lucide (24×24, çizgi 2, yuvarlak uç). Tek aile, tek kalınlık.

### 3.5 Renk

Argus'un gömülü teması shadcn "neutral": zemin neutral-950, yazı neutral-50, kenar
neutral-800, vurgu mavi (`#1d4ed8` seçim, `#1e40af33` liste). rustyfiles `theme = "black"`
ve turuncu vurgu (`#ff6a1a`). İkisinde de renk **kullanım yeri başına bir jeton**; ham renk
yok. Bu Teknesyum'un jeton yaklaşımıyla aynı.

### 3.6 Arka plan ve imleç

rustyfiles ayarları: `backdrop = "mica"`, `background_opacity = 0.2`, `animations = "system"`,
`smooth_scroll = true`, `cursor_blur = true`, `look_transition = true`. İki fikir öne çıkıyor:

- **Mica** (Windows 11 yarı saydam malzeme) zemini düz renk yerine masaüstüne uyduruyor.
  Teknesyum'da yalnız Avalonia/WPF için anlamlı; `docs/plan.md`'ye aday olarak yazıldı.
- **`animations = "system"`**: animasyon, işletim sisteminin "animasyon efektleri" ayarını
  izliyor (`SPI_GETCLIENTAREAANIMATION`). Teknesyum'un `reduced-motion-missing` kuralı ve
  `wpf-animation-guard` kuralı zaten bunu zorunlu kılıyor; yeni bir iş yok.

## 4. Ne Alınmadı

- GPUI/GPU çizimi: arayüz çatısı değişmeden alınamaz.
- Dock büyütme, imleç bulanıklığı, canlı duvar kağıdı: marka kimliği, uygulama özelliği;
  "fazla hareket" yasağıyla (SKILL §5.4) çatışır.
- Turuncu vurgu ve Bricolage Grotesque yazı tipi: rustyfiles'ın kendi kimliği, kopyalanmaz.

## 5. Sonuç ve 0.39.0 Kararları

Eklendi (bu tur): `easing.enter`, `motion.hover-open-delay`, `motion.hover-close-delay`,
`motion.tooltip-delay` (iki jeton dosyası, `theme.css`, `Theme.xaml`, `Theme.axaml`,
`Palette.cs`).

Aday (sonraki tur, ayrıca onay gerekir):

1. Gölge ölçeği `sm/md/lg` (negatif yayılma) ve `shadow-panel` yerine bu ölçek.
2. Giriş/çıkış asimetrisini tarayan kural (aynı öğede çıkış süresi girişten uzunsa uyar).
3. Mica arka planı seçeneği (`backdrop`) Avalonia/WPF şablonunda.
4. Kaydırma çubuğu parmak taban boyu 48 px ve 2 s boşta gizleme jetonları.

Kaynak koddan okunan kaynaklar: `crates/component/src/theme/motion.rs`,
`crates/base/src/theme_tokens.rs`, `crates/base/src/scrollbar.rs`,
`crates/component/src/notification.rs`, `hover_card.rs`, `dialog/dialog.rs`.

## 6. Ek: Kaynak Okuması ve Linux Derlemesi (2026-12-17)

- **Yaylı hareket asıl fark.** `Switch` düğmesinin konumu sabit süreli geçiş değil, `spring_move` yayı (tepki 280 ms, sönüm 0,85). Düğme yarı yoldayken tekrar çevrilirse yay mevcut hızıyla döner; CSS geçişi ise yeni eğrinin başlangıç hızına zıplar. "Smooth" hissin ana kaynağı bu. Teknesyum'a `motion.spring-control-ms`, `spring-move-ms` ve `spring-move-damping` jetonları olarak eklendi.
- **Sönüm yalnız serbest alanda.** Kaynak yorumu: 1 altı sönüm hedefi aşıp geri döner; yükseklik veya opaklık gibi sınırlı değerler 1 kalmalı. Jeton gerekçesine yazıldı.
- **Azaltılmış hareket çatıda.** `reduce_motion.rs` işletim sistemi ayarını (Windows: `SPI_GETCLIENTAREAANIMATION`) başlangıçta okuyor; her geçiş, yay ve belirme bunu sorar. Teknesyum kuralları bunu zaten istiyor.
- **Linux derlemesi.** WSL2 Ubuntu 26.04'te Rust 1.100.1 kuruldu. `cargo check -p gpui-component -p hello_world` ilk denemede `fontconfig` geliştirme paketi yüzünden düştü; `libfontconfig-dev`, `libxkbcommon-dev`, `libwayland-dev`, `libvulkan-dev` ve ilgili X11 paketleri kurulunca 31 sn'de geçti (`EXIT=0`). Pencere açılmadı; macOS denenmedi.
- **Bulunan kusur.** Yalnız bir `cargo` uyarısı: `gpui-component` bildiriminde kullanılmayan `enum-iterator` bağımlılığı. Çatıda daha ciddi bir hata görmedim; "daha iyisini inşa et" için şimdilik ortada hata yok.

Sonraki aday: tarayıcı için kesilebilir yay yardımcısı (`requestAnimationFrame`, hızı koruyan ters çevirme), WPF/Avalonia için eşdeğeri ve sabit süreli geometri geçişini uyaran kural.

## 7. Ek: Özellik Envanteri (2026-12-18)

- **Argus** da GPUI ile çiziliyor (`gpui_base::motion`, `gpui_component::plot`, `table`, `tooltip` izleri ikili dosyada; Tauri izleri bağımlılıktan). Sayfalar: işlemler (sütunlar, sızıntı denetimi, kullanıcı grupları, WebView işlemleri), performans (CPU, bellek, disk, GPU, ağ, pil), başlangıç yöneticisi, hizmetler, bağlantılar, geçmiş (kayıt, aralık, eşik, tablo), tepsi, ilk açılış, güncelleme (kanal, vekil yolu), ayarlar (görünüm, hareket, yazı tipleri, kısayollar, sensörler, yetki).
- **rustyfiles** ayarları: cam malzeme (`hg_frost` 52, `hg_refraction` 67, `hg_saturation` 62, `hg_tint` 50, `hg_surface` 50), Mica, arka plan opaklığı 0,20, `smooth_scroll`, `cursor_blur` 25, `dock_magnify`, `animations = system`. DirectLook: `look_transition`, `look_hold_to_close`, `look_backdrop = mica`.
- **gpui-component** bileşenleri: accordion, avatar, breadcrumb, carousel, chart, command, dialog, dock, form, hover_card, list, menu, notification, plot, popover, sheet, sidebar, skeleton, shimmer, stepper, tab, table, tooltip, tree, virtual_list. Taban: odak tuzağı, canlı bölge, durum katmanı, yerleştirici (`positioner`), kaydırma lastiği.
- **Sayılar:** lastik kaydırma izleme 0,075, dönüş 12,5/sn, en çok 36 px; dokunmatikte izleme 0,55, tepki 524 ms. İskelet 2 sn, parıltı 2 sn, yayılma %30, 12 katman. Bildirim 400/200 ms.
- **Durum katman sırası:** örnek stili, değer durumları (işaretli, basılı, seçili, odaklı), devre dışı en son.

Karar tablosu ve sürüm sırası: `docs/plan-0.40.0.md`. Ölçümler: `docs/arastirma/yay-olcumleri.md`.

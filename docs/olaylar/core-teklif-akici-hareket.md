# Teklif: Düstur: sahibin programları Rust öncelikli, üç platform, yaylı ve kesilebilir hareketle çıksın; Core kendini buna göre güncellesin

**State:** open
**Tür:** Teklif
**İlk görüldüğü yer:** Teknesyum-UI, 2026-12-18
**Amaç:** Sahip (2026-12-18): Core ile Teknesyum-UI birlikte gidecek; Core kendini günceller; sahibin programları şu düsturda çıkar: mümkünse Rust (GPUI), Windows+macOS+Linux, jeton güdümlü, yaylı ve yarıda kesilebilir hareket (sabit süreli geçiş yok), azaltılmış hareket saygısı. Teknesyum-UI tarafı hazır: yay yardımcısı (web, WPF, Avalonia), spring jetonları, spring-toggle-transition kuralı, ölçümler docs/arastirma/yay-olcumleri.md, plan docs/plan-0.40.0.md. Core'dan beklenen: (1) yeni proje önerisinde varsayılan Rust ve bu düstur, (2) sahibin tercihini kalıcı kural/hafıza olarak taşıması, (3) bir proje kurulurken teknesyum-ui hareket hedefini ve Rust şablonunu (0.44.0) önermesi, (4) mevcut projeleri kendiliğinden yeniden yazmaması.

## Durum

Teknesyum-UI 0.40.0 düsturun arayüz yarısını taşıyor: yay yardımcısı (tarayıcı, WPF, Avalonia; kapalı form çözüm, kare hızından bağımsız, yarıda ters çevirmede hız korunur), yay jetonları (180/280 ms, sönüm 0,85), `spring-toggle-transition` kuralı, `scaffold.js hareket` hedefi. Ölçümler `docs/arastirma/yay-olcumleri.md` (Teknesyum-UI): oturma 267/400 ms, aşım %0 / %0,63, C# ile JS 16 hane aynı, CSS geçişi yarıda ters çevrilince hız 6,1/sn'den -0,05/sn'ye atlıyor, yay atlamıyor. Rust/GPUI hedefi henüz yok (plan: 0.44.0).

## Teklif

Düstur, sahibin programları için varsayılandır: (1) mümkünse Rust (GPUI), (2) Windows, macOS ve Linux, (3) renk, süre, yay ve boşluk jetonlardan gelir, (4) hareket yaylı ve yarıda kesilebilir, sabit süreli geometri geçişi yok, (5) işletim sisteminin azaltılmış hareket ayarına uyulur. Bir tercih; mevcut projeler kendiliğinden yeniden yazılmaz. Linux (WSL2) derlemesi doğrulandı, macOS doğrulanmadı.

## Core İçin Öneri

1. Düstur Core'un kalıcı tercih bölümüne yazılmalı ve yeni proje iskeleti ile öneri akışı onu okumalı.
2. Arayüzlü yeni bir proje kurulurken Core `scaffold.js hareket` hedefini ve Teknesyum-UI standardını önermeli; Rust/GPUI şablonu 0.44.0'da gelince onu da.
3. Core kendi arayüzlerinde (varsa) sabit süreli geometri geçişi yerine yay kullanmalı.
4. Kapatma ölçütü: düstur Core'un kalıcı kuralında yer alınca ve yeni bir arayüz projesi önerisinde hareket hedefi anılınca log arşivlenir. Bu log `TEKLIF-rust-first-tercihi…` ile birlikte okunmalı.

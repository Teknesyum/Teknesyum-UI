# Plan: 0.39.0 Hareket Jetonları

Kaynak: `docs/arastirma/argus-rustyfiles-arayuz-analizi.md` (Argus ve rustyfiles incelemesi).

## Bu Tur

1. `easing.enter` ve üç gecikme jetonu, iki jeton dosyasında (`neon.tokens.json`, `theme.tokens.json`).
2. `generate.js`: CSS değişkenleri, XAML süreleri, C# sabitleri.
3. Üretilen dosyalar yenilendi, `npm test` 606 geçti.
4. Sürüm 0.39.0, CHANGELOG.

## Eklendi (aynı tur, kaynak okumasından)

1. Yay jetonları: `spring-control-ms`, `spring-move-ms`, `spring-move-damping`.
2. Linux (WSL2) derleme denetimi geçti; ayrıntı raporun 6. bölümünde.

## Sonraki Tur (onay bekler)

0. Kesilebilir yay yardımcısı (tarayıcı, WPF, Avalonia) ve sabit süreli geometri geçişini uyaran kural.
1. Gölge ölçeği sm/md/lg, negatif yayılmalı; `shadow-panel` ile ilişkisi karar ister.
2. Çıkış süresi giriş süresinden uzunsa uyaran kural.
3. Avalonia ve WPF için Mica arka plan seçeneği.
4. Kaydırma çubuğu: parmak tabanı 48 px, 2 s boşta gizleme jetonları.

# 0.41.0 Planı: Tema Paketi ve Rust Süreleri

Kaynak: Core'un iki logu, `TEKLIF-core-iskeleti-icin-tema-sozlesmesi` ve
`BUG-rust-output-ignores-duration-token-changes`.

## Kararlar

- **Girdi:** `theme/<kimlik>.tokens.json`. Klasör taranır. Eksik alan projenin
  `teknesyum-ui/theme.tokens.json` dosyasından, o yoksa neon şablonundan gelir.
- **Hata:** bilinmeyen anahtar, bozuk değer, döngüsel ref ya da geçersiz kimlik bütün koşuyu
  durdurur. Hiçbir dosya yazılmaz, eski çıktı kalır.
- **Çıktı:** `teknesyum-ui/<hedef>/` altında, depoya girer. Projenin derlemesi eklentiyi istemez.
- **Çağrı:** `setup.js --apply` ya da tek başına `temapaket.js --project <kök>`.
- **Seçme:** `temaSec` (css, react), `Tema.Sec` (wpf, avalonia), `tema_sec` (rust).
- **WPF ve Avalonia:** tema sözlüğü bütün olarak değişir. Şablon içindeki `StaticResource`
  süreleri ancak böyle yenilenir.
- **Rust:** `tema.rs` sabitleri kalır; açık pencere `temalar.rs` içindeki `Global` değeri okur.
- **WinForms:** tema paketi yok, yalnız `Palette.cs`.

## Sıra

1. `emitRust` süreleri `duration.*.ms` okusun, sınaması yazılsın.
2. `rust` hedefi `setup.js` içine girsin.
3. `temapaket.js`: tarama, birleştirme, denetim, beş çıktı.
4. Core iskeletinin geçici kopyalarında dört hedefi açık pencerede ölç.
5. Sürüm, CHANGELOG, README, loglar.

## Ölçü

Yalnız ikinci tema dosyası eklenir ve açık pencerede seçilir. O dosyada `duration.fast.ms`
321'dir; değer dört hedefin çıktısında ve açık pencerede görülür.

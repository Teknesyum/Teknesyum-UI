# test/ekran

Headless Avalonia 11.3.20 harness for the Avalonia shell templates in `ui/templates`.
Templates are filled at build time by `Sablon.targets` (`{{AD}}` -> `Ekran`,
`{{PENCERE}}` -> `SinamaPenceresi`) into `obj/sablon/`; the theme is regenerated
from `ui/templates/neon.tokens.json` with `ui/scripts/generate.js`.

- Screenshots: `dotnet run --project test/ekran/Ekran.csproj`
  writes 5 PNGs (dinlenik, hover, basili, odak, edilgen) and `kirpma.txt`
  to `ui/templates/{ustcubuk,durum,kur,temalar,bildirim}/avalonia/ekran/`. Exit code 1 on any overflow.
- The run also switches the theme (light, dark, back to standard), writes `tema-*.png`
  and fails when a brush does not change or does not come back.
- The feedback form sends through a stub (`BildirimAnahtar.cs` is a fake key, `{{DEPO}}` ->
  `teknesyum/deneme`), shrinks a 3200x2000 image and writes `hata.png` and `ulasti.png`.
- Tests: `dotnet test test/ekran/Testler` runs `KabukTests` and `KontrastTests`.
- `App.cs` registers an `ITransform` animator; the generated theme animates
  `RenderTransform` and crashes without it.
- `Testler/HeadlessScalingShim.cs` is copied from DustyBytes for `SetRenderScaling`.
- The guide and pattern blocks write `bant.png`, `balon.png`, `rehber.png` (templates/rehber) and
  `onay.png`, `suruklenen.png`, `desenler.png` (templates/desenler); headless timers do not tick,
  so the long-press fill is driven through `UzunBasisYuvasi.Adim` by reflection.

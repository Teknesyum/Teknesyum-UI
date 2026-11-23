# Plan: Defterdeki #6 ve #7

Kaynak: GitHub issue #6 (uygulama içi rehber) ve #7 (HemsireNobet 1.6-1.7 desenleri). İkisi de
GitHub'da kapalı ama standarda girmedi: şablon, tarayıcı kuralı ve kapsam yok.

## Kapsam (bu tur)

HTML/Electron ve React. Avalonia ve WPF karşılıkları ayrı iş: derleme sınaması `test/ekran` ve
`test/wpf` çatılarını ister, defterde açık satır olarak kalır.

### #6 Rehber

1. `ui/templates/rehber/html/` ve `react/`: sağ Ctrl balonu, ilk çalıştırma bandı, yeşil yol,
   rehber akışı (ilk basışta bir kez yönlendirme, ilk sonuçtan sonra "Rehberle devam / Rehberi kapat").
2. `scaffold.js rehber [--react|--html]` bu dosyaları `teknesyum-ui/rehber` altına yazar.
3. `ui/scripts/rules/rehber.js`: `rehber/aciklama-yok`, `rehber/simdi-durum`, `rehber/bant-kapanmaz`
   ve her birinin bad/good fixture çifti.

### #7 Desenler

4. `ui/templates/desenler/`: `desenler.css` (sabit tablo başlığı, tek satır yardım, iş akışı ayracı,
   sorun sayacı rozeti, uzun basış dolumu, sürükle-bırak uygunluk renkleri, iğne, çerçeve vurgusu) ve
   `desenler.ts` (iki basışlı tehlikeli düğme, uzun basış yuvası, sürükle-bırak uygunluk boyaması).
5. `scaffold.js desenler` bunları `teknesyum-ui/desenler` altına yazar.

### Ortak

6. `test/scaffold.js` yeni hedefleri sınar; `npm test` yeşil kalır.
7. `CHANGELOG.md`, sürüm artışı, `SKILL.md` içinde sürüm bildirimi satırı (sol üst hap).
8. `.claude/acik.md`: #6 ve #7 satırları işaretlenir; Avalonia/WPF karşılığı gerekçeyle açık satır olur.

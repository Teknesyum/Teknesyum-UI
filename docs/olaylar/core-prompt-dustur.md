# Core'a Prompt: Düstur ve Teknesyum-UI ile Birleşik Gidiş

Teknesyum-Core klasöründe yeni bir oturuma yapıştır.

```text
Teknesyum-UI ile birlikte gideceğiz; sen kendini güncelleyeceksin. Sahibin (benim) programları şu düsturda çıkar:

1. Mümkünse Rust (GPUI). Zorunluluk değil, tercih. Mevcut projeleri kendiliğinden yeniden yazma.
2. Windows, macOS ve Linux. Linux (WSL2) derlemesi doğrulandı, macOS doğrulanmadı.
3. Renk, süre, yay ve boşluk teknesyum-ui jetonlarından gelir.
4. Hareket yaylı ve yarıda kesilebilir; düğme, kaydırıcı gibi parçalarda sabit süreli geometri geçişi yok. İşletim sisteminin azaltılmış hareket ayarına uyulur.

Önce şu üç logu oku ve çöz:
- logs/openlogs/TEKLIF-rust-first-tercihi-yeni-arac-ve-uygulamalarda-mumkunse-rust-secilsin.md
- logs/openlogs/TEKLIF-dustur-sahibin-programlari-rust-oncelikli-uc-platform-yayli-ve-kesileb.md
- Teknesyum-UI'da: logs/openlogs/TEKLIF-portable-electron-app-cannot-follow-update-panel-version-button-scale-.md ("portable" proje türü kararı sende)

Sonra:
- Düstürü kalıcı tercih bölümüne yaz; yeni proje iskeleti ve öneri akışı onu okusun, Rust ilk aday olsun.
- Arayüzlü yeni projede teknesyum-ui `scaffold.js hareket` hedefini öner (0.40.0'da çıktı: web, --wpf, --avalonia). Rust/GPUI şablonu Teknesyum-UI 0.44.0'da gelecek.
- Kendi arayüzlerinde sabit süreli geometri geçişi yerine yay kullan; `spring-toggle-transition` kuralı örnek.
- Kaynaklar: Teknesyum-UI docs/plan-0.40.0.md, docs/arastirma/argus-rustyfiles-arayuz-analizi.md, docs/arastirma/yay-olcumleri.md.

Bitince `log.js archive` ile logları kapat, kapatamadığına tek satır gerekçe yaz, sonunda Teknesyum-UI tarafına ne istediğini listele.
```

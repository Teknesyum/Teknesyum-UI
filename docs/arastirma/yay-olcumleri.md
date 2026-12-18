# Yay Ölçümleri

Çalıştırma: `node test/yay.js`. Tarih 2026-12-18. Yay kapalı form çözümle ilerler; kare hızı sonucu değiştirmez.

| Yay | Tepki | Sönüm | Oturma 60 fps | Oturma 144 fps | Oturma 1 ms | Aşım |
| --- | --- | --- | --- | --- | --- | --- |
| kontrol | 180 ms | 1 | 267 ms | 271 ms | 265 ms | %0,00 |
| hareket | 280 ms | 0,85 | 400 ms | 396 ms | 396 ms | %0,63 |

- Kapalı form ile RK4 farkı (300 ms, hareket yayı): konum 6,88e-15, hız 1,13e-13.
- Kare hızı farkı (1 adım ile 300 adım): 0.
- Yarıda ters çevirme, yay: hız atlaması 1,37e-3/sn (hız 7,409/sn); bu bir adımın fiziksel etkisi.
- Yarıda ters çevirme, CSS 240 ms ease: hız atlaması 6,084/sn (önce 6,134, sonra -0,049); hareket durup yeniden başlıyor.

## C# ile JS Eşliği

`test/ekran` çıktısındaki `yay:` satırı ve `node`, aynı adımı (başlangıç 0,4, hız 3, hedef 1, 120 ms, hareket yayı) hesapladı:

- C#: 0,9191892855167989 / 2,122246648935793
- JS: 0.9191892855167989 / 2.122246648935793

16 haneye kadar aynı. Jetonlar (`SpringControl` 180 ms, `SpringMove` 280 ms, `SpringMoveDamping` 0,85) `Theme.axaml` içinden okundu.

## Ölçülmeyenler

- Gerçek ekran kare süresi: pencere açılıp GPU ölçümü yapılmadı.
- macOS.

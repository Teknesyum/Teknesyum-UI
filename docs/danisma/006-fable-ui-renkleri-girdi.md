# Danışma 006 girdi: Soru: Eski Neon Paleti mi, Şimdiki Teknesyum Paleti mi?

Ajana giden metin:

---

[[danisma:006]]

# Soru: Eski Neon Paleti mi, Şimdiki Teknesyum Paleti mi?

Sahibin sorusu (aynen): "ui renklerimiz konusunda ne düşünüyorsun eski cyan mavi ve şuanki hali hakkında"

Bağlam: Masaüstü uygulamalarının (Avalonia, Tauri/React) ortak arayüz standardı. Koyu tema, siyah zemin.
Üç marka rengi var: renk-1 (birincil, odak, düğme parıltısı, ilerleme başı), renk-2 (vurgu, "Kurulum"
gibi başlık eki), renk-3 (ara ton, gradyan ortası). İlerleme çubuğu renk-1 → renk-3 → renk-2 gradyanı.
Gövde yazısı beyaz, 14 px; ikincil yazı "text-label".

Değerler HSL (ton°/doygunluk%/açıklık%) ve zemine karşı WCAG kontrastı (k). Hex bilerek verilmedi.

| Rol | Eski "Neon" | Şimdiki "Teknesyum" |
|---|---|---|
| renk-1 (mavi) | 183/100/50 k14.8 (saf cyan) | 210/100/72 k9.9 (gök mavisi, açık) |
| renk-2 (pembe) | 305/100/50 k6.2 (magenta) | 290/32/74 k10.0 (soluk leylak-mor) |
| renk-3 (mor) | 278/100/57 k4.4 | 261/100/82 k10.0 (lavanta) |
| renk-2 metin | 305/100/66 k7.6 | 297/100/77 k10.3 |
| başarı | 158/64/52 k10.6 | 143/82/67 k14.5 |
| zemin | 240/17/2 | 0/0/0 (saf siyah) |
| edilgen yazı | 240/4/46 k4.2 | 221/7/57 k6.5 |

Gözlemler (Opus):
- Eski: üç renk tam doygun, L≈50; cyan ile magenta neredeyse tamamlayıcı → yüksek enerji, "siberpunk".
  Mor 4.4 ile küçük yazıda AA sınırında; renklerin kontrastı 4.4–14.8 arası dağınık.
- Yeni: üç renk ≈10:1'de eşit; tonlar 210–290 arasında komşu → sakin, tutarlı, okunur.
  renk-2'nin doygunluğu %32, diğer ikisi %100 → yan yana griye kaçıyor. renk-2 ile renk-3 arası 29° ve
  açıklıkları yakın → küçük boyutta ayırt etmek zor olabilir. Kimlik/enerji eskisine göre düşük.
- Bir uygulamada sahibin kayıtlı ayarı hâlâ Neon'u açıyor; kullanıcı iki paleti de gördü.

İstenen: Bu iki paleti marka kimliği, okunurluk, tutarlılık ve koyu zeminde "neon" hissi açısından
değerlendir. Hangisi daha iyi, neden? Şimdiki palette değiştirilmesi gereken tek-iki nokta varsa hangi
rol ve hangi yönde (ton/doygunluk/açıklık)? Yeni hex uydurma; yön ve gerekçe ver. Kısa, maddeli, Türkçe.

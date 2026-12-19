# Danışma 006: Soru: Eski Neon Paleti mi, Şimdiki Teknesyum Paleti mi?

claude-fable-5-1, 2.993 çıktı token, 66 sn. Girdi: [006-fable-ui-renkleri-girdi.md](006-fable-ui-renkleri-girdi.md). Cevap olduğu gibi:

---

## Cevap: Hangi Palet?

**Karar: Şimdiki Teknesyum paleti temel kalsın; iki rolde geri adım atılsın.** Eski Neon kimlik olarak daha güçlü, sistem olarak daha zayıf; yeni palet sistem olarak doğru, kimlik olarak yavan. Ortak standart birden fazla uygulamaya dağıldığı için sistem tarafı ağır basar.

**Marka kimliği**
- Eski: cyan–magenta neredeyse tamamlayıcı, L≈50, tam doygun → akılda kalan, "bize ait" bir imza. Bedeli: yorucu, ucuz siberpunk'a kayma riski.
- Yeni: 210–290 arası komşu tonlar, L 72–82 → sakin ama anonim. Pek çok koyu temalı arayüzün sky-400/violet-300 ikilisine benzer; ayırt edici değil.

**Okunurluk**
- Yeni açık ara önde. Üçü de ≈10:1; hiçbir rolde eşik derdi yok.
- Eskide mor 4.4 küçük yazıda sınırda, cyan 14.8 ise siyahta yazı boyutunda "parlama" (halation) yapar. Eskinin kontrast dağılımı (4.4–14.8) bir standardın taşıyamayacağı kadar dağınık.

**Tutarlılık**
- Yeni kazanır, ama bir çatlakla: renk-2 %32 doygun, diğer ikisi %100. Yan yana renk-2 "kirli gri-leylak" okunur. renk-2 ile renk-3 arası 29° ve açıklıkları yakın → küçük boyutta aynı renk sanılır. Gradyan mavi → lavanta → griye söner; sonu ölü.
- renk-2'nin kendi metin varyantı (297/100/77) tam doygun; ana renk-2 ile aynı ailede değil. Bu bir iç çelişki.

**Koyu zeminde "neon" hissi**
- Neon hissi açıklıktan değil doygunluk + parıltıdan (rengin düşük alfa gölgesi) gelir. L 72–82 pastel demektir; pastel siyahta parlamaz, "boyalı beyaz" gibi durur. Yeni palet bu yüzden neon hissini kaybetti; parıltı kullanılıyor olsa bile.
- Eski paletin L≈50 değerleri neonun tam kendisi; sorun neon değil, üçünün de aynı anda bağırması.

**Şimdiki palette değiştirilecek iki nokta**
1. **renk-2 (vurgu):** doygunluğu 32 → 75–90 arasına çek, tonu 290'dan 300–308'e (pembeye) kaydır, açıklığı ~72'de tut ki kontrast 10:1 civarında kalsın. Böylece griye kaçma biter, renk-3'ten ayrışır, gradyanın bir bitiş noktası olur ve renk-2 metin varyantıyla aynı aileye girer. Cyan'ın karşısındaki eski magenta enerjisi, yumuşatılmış halde geri gelir.
2. **renk-1 (birincil):** açıklığı 72 → 62–65'e indir, tonu 210'dan 198–202'ye (hafif cyan'a) kaydır. Kontrast ~7–8:1'e düşer; bu rol ağırlıkla odak, parıltı, ilerleme başı gibi yazı dışı yüzeylerde kullanıldığı için yeter. Birincil renk eskinin izini taşır, geri kalan palet sakin kalır.

**Not, ayrı bir iş:** zemin 0/0/0 yerine eskinin 240/17/2 gibi hafif mavi tonlu bir karası paleti bir arada tutar ve parlamayı azaltır; küçük ama görünür fark. Kayıtlı ayarı hâlâ Neon'u açan uygulama ise standart ihlali; ayar göçü yapılıp Neon kaldırılmalı, iki palet yan yana yaşamamalı.

Yok

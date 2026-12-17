# Teklif: Rust-first tercihi: yeni araç ve uygulamalarda mümkünse Rust seçilsin

**State:** open
**Tür:** Teklif
**İlk görüldüğü yer:** Teknesyum-UI, 2026-12-17
**Amaç:** Sahip bundan sonra mümkünse Rust tercih edeceklerini söyledi (Argus ve rustyfiles incelemesinin ardından: GPUI ile yerel, GPU çizimli, akıcı arayüz). Core'un yeni proje, araç ve eklenti önerilerinde varsayılan dil olarak Rust düşünülmesini istiyorum.

## Durum

Bugün Teknesyum projeleri Node/JS (betikler, eklenti), Electron ve React (arayüz), WPF ve Avalonia (C#) üzerinde. Sahip, makinelerindeki yeni Görev Yöneticisi (Argus Privileged) ve Dosya Gezgini (rustyfiles) uygulamalarını beğendi. İkisi de GPUI (Zed'in GPU arayüz çatısı, Direct3D 11.1) ile yazılmış yerel Rust uygulaması; akıcılık ve açılış hızı ölçülebilir (rustyfiles günlüğü: ilk çizim 368 ms). Ayrıntılı çözümleme: Teknesyum-UI `docs/arastirma/argus-rustyfiles-arayuz-analizi.md`. Bu karar sahibin sözlü tercihi; henüz bir proje dönüştürülmedi, mevcut projeler olduğu gibi kalıyor.

## Teklif

Karar bir tercih, zorunluluk değil: "mümkünse Rust". Yeni bir araç, hizmet, komut satırı programı veya masaüstü uygulaması önerilirken Rust ilk aday olsun; JS/C#/Electron yalnız gerekçeyle seçilsin (ekosistem, mevcut kod tabanı, Rust'ın uymadığı iş). Mevcut projeleri yeniden yazma önerisi kendiliğinden yapılmasın; sahip isterse ayrı iş olur.

## Core İçin Öneri

1. Sahibin kalıcı tercihlerine (`~/.claude/CLAUDE.md` ya da Core'un tercih bölümüne) tek satır eklenmeli: "Yeni araç ve uygulamada mümkünse Rust; başka dil seçilirse bir satır gerekçe."
2. Core'un yeni proje iskeleti ve öneri akışı (`yordam.md` ilgili bölümü) dil seçerken bu tercihi okumalı ve ilk seçenek olarak Rust'ı sunmalı.
3. Teknesyum-UI için ayrı not: standart arayüz çatıları (React, Electron, WPF, Avalonia) kalıyor; Rust/GPUI bir dördüncü hedef olarak ancak sahip isterse açılır. Bu log onu başlatmaz.
4. Kapatma ölçütü: tercih Core'un kalıcı kuralında yer alınca ve bir yeni-proje önerisinde Rust ilk aday olarak göründüğünde log arşivlenir.

// teknesyum-ui template rehber/html/rehber.js
const YOL_MS = 2000;

const LABELS = {
  bant: 'Rehberi açmak için sağ Ctrl tuşunu basılı tut…',
  simdi: 'Şimdi:',
  devam: 'Rehberle devam',
  kapat: 'Rehberi kapat',
};

export function mountRehber({ yardim, bolum, simdi, calisiyor, depo, ayar, host = document.body, labels = LABELS }) {
  const balon = document.createElement('div');
  balon.className = 'tk-rehber-balon';
  balon.setAttribute('role', 'tooltip');
  balon.dataset.open = '0';
  const baslik = document.createElement('p');
  baslik.className = 'tk-rehber-baslik';
  const metin = document.createElement('p');
  metin.className = 'tk-rehber-metin';
  const simdiSatiri = document.createElement('p');
  simdiSatiri.className = 'tk-rehber-simdi';
  balon.append(baslik, metin, simdiSatiri);
  document.body.append(balon);

  let acik = false;
  let imlec = { x: 0, y: 0 };
  let hedef = null;

  const bul = (el) => {
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      for (const [secici, ad, aciklama] of yardim) if (n.matches(secici)) return { ad, aciklama };
    }
    const acikBolum = bolum();
    const kayit = yardim.find(([secici]) => secici === acikBolum);
    return kayit ? { ad: kayit[1], aciklama: kayit[2] } : null;
  };

  const yerlestir = () => {
    const pay = 16;
    const w = balon.offsetWidth;
    const h = balon.offsetHeight;
    const x = Math.min(imlec.x + pay, window.innerWidth - w - pay);
    const y = imlec.y + pay + h > window.innerHeight ? imlec.y - h - pay : imlec.y + pay;
    balon.style.left = Math.max(pay, x) + 'px';
    balon.style.top = Math.max(pay, y) + 'px';
  };

  const doldur = () => {
    const bulunan = bul(hedef);
    if (!bulunan) {
      balon.dataset.open = '0';
      return;
    }
    baslik.textContent = bulunan.ad;
    metin.textContent = bulunan.aciklama;
    const cumle = calisiyor && calisiyor() ? calisiyor() : simdi(bolum());
    simdiSatiri.textContent = cumle ? labels.simdi + ' ' + cumle : '';
    simdiSatiri.hidden = !cumle;
    balon.dataset.open = '1';
    yerlestir();
  };

  const kapat = () => {
    acik = false;
    balon.dataset.open = '0';
  };

  document.addEventListener('keydown', (e) => {
    if (e.code !== 'ControlRight' || acik) return;
    acik = true;
    if (bant) gorulduYap();
    doldur();
  });
  document.addEventListener('keyup', (e) => {
    if (e.code === 'ControlRight') kapat();
  });
  window.addEventListener('blur', kapat);
  document.addEventListener('mousemove', (e) => {
    imlec = { x: e.clientX, y: e.clientY };
    hedef = e.target;
    if (acik) doldur();
  });

  let bant = null;
  const goruldu = () => ayar.oku('yardimGoruldu') === true;
  const gorulduYap = () => {
    ayar.yaz('yardimGoruldu', true);
    if (!bant) return;
    bant.dataset.kapaniyor = '1';
    const b = bant;
    bant = null;
    setTimeout(() => b.remove(), 240);
  };

  if (ayar.oku('rehberAcik') !== false && !goruldu()) {
    bant = document.createElement('div');
    bant.className = 'tk-rehber-bant';
    bant.setAttribute('role', 'note');
    bant.textContent = labels.bant;
    host.append(bant);
  }

  return { kapat, gorulduIsaretle: gorulduYap };
}

export function yol(el, ayar) {
  if (!el || (ayar && ayar.oku('yolAcik') === false)) return;
  el.classList.add('tk-rehber-yol');
  setTimeout(() => el.classList.remove('tk-rehber-yol'), YOL_MS);
}

export function ilkBasis({ birincil, atlanan, git, bildir, ayar }) {
  birincil.addEventListener(
    'click',
    (e) => {
      if (ayar.oku('rehberAcik') === false || ayar.oku('ilkBasisYapildi') === true) return;
      ayar.yaz('ilkBasisYapildi', true);
      if (!atlanan()) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      git();
      bildir();
    },
    true
  );
}

export function devamBari({ host, ayar, labels = LABELS }) {
  if (ayar.oku('rehberAcik') === false || ayar.oku('rehberKarari')) return null;
  const bar = document.createElement('div');
  bar.className = 'tk-rehber-akis';
  bar.setAttribute('role', 'group');
  const karar = (deger) => {
    ayar.yaz('rehberKarari', deger);
    ayar.yaz('rehberAcik', deger === 'devam');
    bar.remove();
  };
  for (const [ad, deger] of [[labels.devam, 'devam'], [labels.kapat, 'kapat']]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = deger === 'devam' ? 'tk-btn tk-btn-primary' : 'tk-btn tk-btn-ghost';
    b.textContent = ad;
    b.addEventListener('click', () => karar(deger));
    bar.append(b);
  }
  host.append(bar);
  return bar;
}

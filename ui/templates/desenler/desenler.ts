// teknesyum-ui template desenler/desenler.ts
export function ikiBasis(button: HTMLElement, opts: { onay: string; run: () => void; ms?: number }) {
  const ilk = button.textContent ?? '';
  const ms = opts.ms ?? 3000;
  let sayac: number | undefined;
  const geri = () => {
    window.clearTimeout(sayac);
    button.textContent = ilk;
    button.removeAttribute('data-onay');
  };
  button.classList.add('tk-iki-basis');
  button.addEventListener('click', () => {
    if (button.dataset.onay === '1') {
      geri();
      opts.run();
      return;
    }
    button.dataset.onay = '1';
    button.textContent = opts.onay;
    sayac = window.setTimeout(geri, ms);
  });
  return geri;
}

export type UzunBasisIslem = { yukle: () => void; kaydet: () => void; sil: () => void };

export function uzunBasis(el: HTMLElement, islem: UzunBasisIslem, ms = 1000) {
  let dugme = -1;
  let basla = 0;
  let kare = 0;
  let tamam = false;
  el.classList.add('tk-uzun-basis');
  const dolum = (v: number) => el.style.setProperty('--dolum', String(v));
  const iptal = () => {
    cancelAnimationFrame(kare);
    dolum(0);
    dugme = -1;
  };
  const adim = (an: number) => {
    const v = Math.min(1, (an - basla) / ms);
    dolum(v);
    if (v < 1) {
      kare = requestAnimationFrame(adim);
      return;
    }
    tamam = true;
    if (dugme === 0) islem.kaydet();
    else if (dugme === 2) islem.sil();
    dolum(0);
    dugme = -1;
  };
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.button !== 2) return;
    dugme = e.button;
    tamam = false;
    basla = performance.now();
    kare = requestAnimationFrame(adim);
  });
  el.addEventListener('pointerup', () => {
    const erken = dugme === 0 && !tamam;
    iptal();
    if (erken) islem.yukle();
  });
  el.addEventListener('pointerleave', iptal);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      islem.yukle();
    }
  });
}

export type Uygunluk = 'temiz' | 'uyari' | 'iki' | 'kural';

export type SurukleOpts = {
  hedefler: () => HTMLElement[];
  degerlendir: (kaynak: HTMLElement, hedef: HTMLElement) => { durum: Uygunluk; neden: string };
  birak: (kaynak: HTMLElement, hedef: HTMLElement, durum: Uygunluk) => void;
  bildir: (metin: string, ton: 'warning' | 'danger') => void;
  esik?: number;
};

export function surukleUygunluk(kaynak: HTMLElement, o: SurukleOpts) {
  const esik = o.esik ?? 4;
  let x0 = 0;
  let y0 = 0;
  let basili = false;
  let suruklenen = false;
  let sonuc = new Map<HTMLElement, { durum: Uygunluk; neden: string }>();
  const temizle = () => {
    for (const h of o.hedefler()) {
      h.removeAttribute('data-uygun');
      h.removeAttribute('title');
    }
    kaynak.removeAttribute('data-kaynak');
  };
  kaynak.addEventListener('pointerdown', (e) => {
    basili = true;
    suruklenen = false;
    x0 = e.clientX;
    y0 = e.clientY;
  });
  document.addEventListener('pointermove', (e) => {
    if (!basili || suruklenen || Math.hypot(e.clientX - x0, e.clientY - y0) < esik) return;
    suruklenen = true;
    kaynak.dataset.kaynak = '1';
    sonuc = new Map();
    for (const h of o.hedefler()) {
      const s = o.degerlendir(kaynak, h);
      sonuc.set(h, s);
      h.dataset.uygun = s.durum;
      h.title = s.neden;
    }
  });
  document.addEventListener('pointerup', (e) => {
    if (!basili) return;
    basili = false;
    if (!suruklenen) return;
    const hedef = o.hedefler().find((h) => h.contains(e.target as Node));
    const s = hedef ? sonuc.get(hedef) : undefined;
    temizle();
    if (!hedef || !s) return;
    if (s.durum === 'kural') o.bildir(s.neden, 'danger');
    else {
      if (s.durum !== 'temiz') o.bildir(s.neden, 'warning');
      o.birak(kaynak, hedef, s.durum);
    }
  });
  kaynak.addEventListener('click', (e) => {
    if (suruklenen) {
      e.preventDefault();
      e.stopImmediatePropagation();
      suruklenen = false;
    }
  }, true);
}

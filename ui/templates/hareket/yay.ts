// teknesyum-ui template hareket/yay.ts
export type YayAyar = { tepki: number; sonum: number; esik: number };
export type YayDurum = { x: number; v: number };

export const YAY_KONTROL: YayAyar = { tepki: 180, sonum: 1, esik: 0.001 };
export const YAY_HAREKET: YayAyar = { tepki: 280, sonum: 0.85, esik: 0.001 };

export function yayAdim(d: YayDurum, hedef: number, ms: number, a: YayAyar): YayDurum {
  const t = ms / 1000;
  if (a.tepki <= 0) return { x: hedef, v: 0 };
  const w = (2 * Math.PI) / (a.tepki / 1000);
  const z = a.sonum;
  const x0 = d.x - hedef;
  const v0 = d.v;
  let x: number;
  let v: number;
  if (z < 1) {
    const wd = w * Math.sqrt(1 - z * z);
    const e = Math.exp(-z * w * t);
    const c = Math.cos(wd * t);
    const s = Math.sin(wd * t);
    const b = (v0 + z * w * x0) / wd;
    x = e * (x0 * c + b * s);
    v = e * (v0 * c - (x0 * wd + (z * w * (v0 + z * w * x0)) / wd) * s);
  } else if (z === 1) {
    const e = Math.exp(-w * t);
    const b = v0 + w * x0;
    x = e * (x0 + b * t);
    v = e * (v0 - w * b * t);
  } else {
    const q = Math.sqrt(z * z - 1);
    const r1 = -w * (z - q);
    const r2 = -w * (z + q);
    const c2 = (v0 - r1 * x0) / (r2 - r1);
    const c1 = x0 - c2;
    x = c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t);
    v = c1 * r1 * Math.exp(r1 * t) + c2 * r2 * Math.exp(r2 * t);
  }
  return { x: hedef + x, v };
}

export function yayDurdu(d: YayDurum, hedef: number, a: YayAyar): boolean {
  const w = (2 * Math.PI) / (Math.max(a.tepki, 1) / 1000);
  return Math.abs(d.x - hedef) <= a.esik && Math.abs(d.v) <= a.esik * w;
}

export function azHareket(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function yayJeton(tur: 'kontrol' | 'hareket', kok: Element = document.documentElement): YayAyar {
  const s = getComputedStyle(kok);
  const ms = (ad: string, yedek: number) => {
    const n = parseFloat(s.getPropertyValue(ad));
    return Number.isFinite(n) ? (s.getPropertyValue(ad).includes('ms') ? n : n * 1000) : yedek;
  };
  if (tur === 'kontrol') return { ...YAY_KONTROL, tepki: ms('--tk-spring-control', YAY_KONTROL.tepki) };
  const sn = parseFloat(s.getPropertyValue('--tk-spring-move-damping'));
  return { ...YAY_HAREKET, tepki: ms('--tk-spring-move', YAY_HAREKET.tepki), sonum: Number.isFinite(sn) ? sn : YAY_HAREKET.sonum };
}

export type YayOpts = { ayar?: YayAyar; baslangic?: number; guncelle: (x: number, v: number) => void; bitti?: () => void };

export function yay(o: YayOpts) {
  const ayar = o.ayar ?? YAY_KONTROL;
  let d: YayDurum = { x: o.baslangic ?? 0, v: 0 };
  let hedef = d.x;
  let kare = 0;
  let onceki = 0;
  const dur = () => {
    if (kare) cancelAnimationFrame(kare);
    kare = 0;
  };
  const tik = (simdi: number) => {
    const ms = Math.min(simdi - onceki, 64);
    onceki = simdi;
    d = yayAdim(d, hedef, ms, ayar);
    if (yayDurdu(d, hedef, ayar)) {
      d = { x: hedef, v: 0 };
      kare = 0;
      o.guncelle(d.x, 0);
      o.bitti?.();
      return;
    }
    o.guncelle(d.x, d.v);
    kare = requestAnimationFrame(tik);
  };
  return {
    git(yeni: number) {
      hedef = yeni;
      if (azHareket()) {
        dur();
        d = { x: yeni, v: 0 };
        o.guncelle(yeni, 0);
        o.bitti?.();
        return;
      }
      if (!kare) {
        onceki = performance.now();
        kare = requestAnimationFrame(tik);
      }
    },
    ayarla(x: number) {
      dur();
      hedef = x;
      d = { x, v: 0 };
      o.guncelle(x, 0);
    },
    deger: () => d.x,
    hiz: () => d.v,
    hedef: () => hedef,
    caliyor: () => kare !== 0,
    dur,
  };
}

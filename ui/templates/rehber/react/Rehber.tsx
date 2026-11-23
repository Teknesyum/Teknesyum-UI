// teknesyum-ui template rehber/react/Rehber.tsx
import { useEffect, useRef, useState, type ReactNode } from 'react';
import './rehber.css';

export type YardimKaydi = [selector: string, title: string, text: string];

export type RehberAyar = {
  oku: (anahtar: string) => unknown;
  yaz: (anahtar: string, deger: unknown) => void;
};

export type RehberLabels = {
  bant: string;
  simdi: string;
  devam: string;
  kapat: string;
};

export const REHBER_LABELS: RehberLabels = {
  bant: 'Rehberi açmak için sağ Ctrl tuşunu basılı tut…',
  simdi: 'Şimdi:',
  devam: 'Rehberle devam',
  kapat: 'Rehberi kapat',
};

const YOL_MS = 2000;

type Props = {
  yardim: YardimKaydi[];
  bolum: () => string;
  simdi: (bolum: string) => string;
  calisiyor?: () => string;
  ayar: RehberAyar;
  labels?: Partial<RehberLabels>;
};

type Balon = { x: number; y: number; ad: string; aciklama: string; simdi: string } | null;

export function Rehber({ yardim, bolum, simdi, calisiyor, ayar, labels }: Props) {
  const t = { ...REHBER_LABELS, ...labels };
  const [balon, setBalon] = useState<Balon>(null);
  const [bant, setBant] = useState(() => ayar.oku('rehberAcik') !== false && ayar.oku('yardimGoruldu') !== true);
  const acik = useRef(false);
  const imlec = useRef({ x: 0, y: 0, hedef: null as Element | null });

  useEffect(() => {
    const bul = (el: Element | null) => {
      for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
        for (const [secici, ad, aciklama] of yardim) if (n.matches(secici)) return { ad, aciklama };
      }
      const kayit = yardim.find(([secici]) => secici === bolum());
      return kayit ? { ad: kayit[1], aciklama: kayit[2] } : null;
    };
    const goster = () => {
      const bulunan = bul(imlec.current.hedef);
      if (!bulunan) return setBalon(null);
      const cumle = (calisiyor && calisiyor()) || simdi(bolum());
      setBalon({ x: imlec.current.x, y: imlec.current.y, ...bulunan, simdi: cumle });
    };
    const kapat = () => {
      acik.current = false;
      setBalon(null);
    };
    const asagi = (e: KeyboardEvent) => {
      if (e.code !== 'ControlRight' || acik.current) return;
      acik.current = true;
      ayar.yaz('yardimGoruldu', true);
      setBant(false);
      goster();
    };
    const yukari = (e: KeyboardEvent) => {
      if (e.code === 'ControlRight') kapat();
    };
    const hareket = (e: MouseEvent) => {
      imlec.current = { x: e.clientX, y: e.clientY, hedef: e.target as Element };
      if (acik.current) goster();
    };
    document.addEventListener('keydown', asagi);
    document.addEventListener('keyup', yukari);
    document.addEventListener('mousemove', hareket);
    window.addEventListener('blur', kapat);
    return () => {
      document.removeEventListener('keydown', asagi);
      document.removeEventListener('keyup', yukari);
      document.removeEventListener('mousemove', hareket);
      window.removeEventListener('blur', kapat);
    };
  }, [yardim, bolum, simdi, calisiyor, ayar]);

  return (
    <>
      {bant ? (
        <div className="tk-rehber-bant" role="note">
          {t.bant}
        </div>
      ) : null}
      <div
        className="tk-rehber-balon"
        role="tooltip"
        data-open={balon ? '1' : '0'}
        style={balon ? { left: Math.min(balon.x + 16, window.innerWidth - 360), top: balon.y + 16 } : undefined}
      >
        {balon ? (
          <>
            <p className="tk-rehber-baslik">{balon.ad}</p>
            <p className="tk-rehber-metin">{balon.aciklama}</p>
            {balon.simdi ? <p className="tk-rehber-simdi">{t.simdi + ' ' + balon.simdi}</p> : null}
          </>
        ) : null}
      </div>
    </>
  );
}

export function yol(el: HTMLElement | null, ayar?: RehberAyar) {
  if (!el || (ayar && ayar.oku('yolAcik') === false)) return;
  el.classList.add('tk-rehber-yol');
  window.setTimeout(() => el.classList.remove('tk-rehber-yol'), YOL_MS);
}

type DevamProps = { ayar: RehberAyar; labels?: Partial<RehberLabels>; children?: ReactNode };

export function RehberDevam({ ayar, labels }: DevamProps) {
  const t = { ...REHBER_LABELS, ...labels };
  const [gorunur, setGorunur] = useState(() => ayar.oku('rehberAcik') !== false && !ayar.oku('rehberKarari'));
  if (!gorunur) return null;
  const karar = (deger: 'devam' | 'kapat') => {
    ayar.yaz('rehberKarari', deger);
    ayar.yaz('rehberAcik', deger === 'devam');
    setGorunur(false);
  };
  return (
    <div className="tk-rehber-akis" role="group">
      <button type="button" className="tk-btn tk-btn-primary" onClick={() => karar('devam')}>
        {t.devam}
      </button>
      <button type="button" className="tk-btn tk-btn-ghost" onClick={() => karar('kapat')}>
        {t.kapat}
      </button>
    </div>
  );
}

// teknesyum-ui template durum/react/UpdateBadge.tsx
import { useRef, useState, type MouseEvent } from 'react';
import './update.css';

export type UpdateBadgePhase = 'available' | 'downloading' | 'ready';

export type UpdateBadgeLabels = {
  available: string;
  downloadingPercent: (percent: number) => string;
  ready: string;
  availableAria: (version: string) => string;
  downloadingAria: (percent: number) => string;
  readyAria: string;
  downloadTitle: string;
  installTitle: string;
};

export const UPDATE_BADGE_LABELS: UpdateBadgeLabels = {
  available: 'Güncelleme',
  downloadingPercent: (percent) => 'İniyor %' + percent,
  ready: 'Hazır, kur',
  availableAria: (version) => 'Yeni sürüm ' + version + ' var, indirmek için tıkla',
  downloadingAria: (percent) => 'Güncelleme iniyor, yüzde ' + percent,
  readyAria: 'Güncelleme yüklemeye hazır, kurmak için tıkla',
  downloadTitle: 'İndir',
  installTitle: 'Yükle',
};

type Props = {
  phase: UpdateBadgePhase | null | undefined;
  percent: number;
  version?: string;
  labels?: Partial<UpdateBadgeLabels>;
  onOpen: (opener: HTMLElement) => void;
};

export function UpdateBadge({ phase, percent, version, labels, onOpen }: Props) {
  const t = { ...UPDATE_BADGE_LABELS, ...labels };
  if (phase !== 'available' && phase !== 'downloading' && phase !== 'ready') return null;
  const n = Math.floor(Math.min(100, Math.max(0, percent)));
  const text = phase === 'ready' ? t.ready : phase === 'downloading' ? t.downloadingPercent(n) : t.available;
  const name = phase === 'ready' ? t.readyAria : phase === 'downloading' ? t.downloadingAria(n) : t.availableAria(version ?? '');
  return (
    <button
      type="button"
      className="tk-update"
      data-step={phase === 'ready' ? 'install' : 'download'}
      aria-label={name}
      aria-haspopup="dialog"
      title={phase === 'ready' ? t.installTitle : t.downloadTitle}
      onClick={(e: MouseEvent<HTMLButtonElement>) => onOpen(e.currentTarget)}
    >
      {text}
    </button>
  );
}

export type VersionCheck =
  | { state: 'current' }
  | { state: 'available'; latest?: string; notes?: string }
  | { state: 'error'; message?: string };

export type VersionButtonLabels = {
  check: string;
  checking: string;
  current: (version: string) => string;
  error: (reason: string) => string;
};

export const VERSION_BUTTON_LABELS: VersionButtonLabels = {
  check: 'Güncellemeleri denetle',
  checking: 'Güncelleme denetleniyor…',
  current: (version) => 'Güncel sürümdesiniz (' + version + ')',
  error: (reason) => 'Güncelleme denetlenemedi' + (reason ? ': ' + reason : ''),
};

type VersionProps = {
  version: string;
  check: () => Promise<VersionCheck>;
  install: (found: VersionCheck) => void;
  askFirst?: boolean;
  ask?: (found: VersionCheck, opener: HTMLElement) => void;
  labels?: Partial<VersionButtonLabels>;
  toastMs?: number;
};

type Status = { text: string; tone: 'busy' | 'success' | 'danger'; open: boolean };

export function VersionButton({ version, check, install, askFirst, ask, labels, toastMs = 6000 }: VersionProps) {
  const t = { ...VERSION_BUTTON_LABELS, ...labels };
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>({ text: '', tone: 'busy', open: false });
  const timer = useRef<number | undefined>(undefined);

  const say = (text: string, tone: Status['tone'], hold: boolean) => {
    window.clearTimeout(timer.current);
    setStatus({ text, tone, open: true });
    if (!hold) timer.current = window.setTimeout(() => setStatus((s) => ({ ...s, open: false })), toastMs);
  };

  const hide = () => {
    window.clearTimeout(timer.current);
    setStatus((s) => ({ ...s, open: false }));
  };

  const run = async (opener: HTMLElement) => {
    if (busy) return;
    setBusy(true);
    say(t.checking, 'busy', true);
    try {
      const found = await check();
      if (found.state === 'current') say(t.current(version), 'success', false);
      else if (found.state === 'error') say(t.error(found.message ?? ''), 'danger', false);
      else {
        hide();
        if (askFirst && ask) ask(found, opener);
        else install(found);
      }
    } catch (e) {
      say(t.error(e instanceof Error ? e.message : String(e)), 'danger', false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="tk-version"
        aria-label={t.check}
        aria-busy={busy || undefined}
        title={t.check}
        onClick={(e: MouseEvent<HTMLButtonElement>) => void run(e.currentTarget)}
      >
        {version}
      </button>
      <div className={'tk-version-status' + (status.tone === 'busy' ? ' tk-version-status-progress' : '')} role="status" aria-live="polite" data-tone={status.tone} data-open={status.open ? '1' : '0'}>
        {status.text}
      </div>
    </>
  );
}

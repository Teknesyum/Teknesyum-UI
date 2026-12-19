const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const A = require('../../ui/scripts/artik.js');

const KOK = path.resolve(__dirname, '..', '..', '..');
const tabanDosya = path.join(__dirname, 'artik-taban-2026-09-27.json');
const tabanYaz = process.argv.includes('--taban');
const mb = (b) => (b / 1048576).toFixed(1);

function neden(proje, x) {
  if (x.sil) return 'silinebilir';
  if (x.tur === 'node_modules') return 'node_modules (yalnız rapor)';
  if (x.tur === 'trash') return 'trash (senin kararın)';
  if (!fs.existsSync(path.join(proje, '.git'))) return 'git deposu değil';
  const ig = spawnSync('git', ['-C', proje, 'check-ignore', '-q', x.rel], { windowsHide: true }).status === 0;
  if (!ig) return '.gitignore\'da yok';
  return 'git izliyor';
}

const sonuc = {};
for (const ad of fs.readdirSync(KOK)) {
  const proje = path.join(KOK, ad);
  if (!fs.existsSync(path.join(proje, '.git'))) continue;
  const kalem = A.tara(proje).filter((x) => x.bayt >= 1048576);
  sonuc[ad] = kalem.map((x) => ({ rel: x.rel, mb: +mb(x.bayt), neden: neden(proje, x) }));
}

const taban = !tabanYaz && fs.existsSync(tabanDosya) ? JSON.parse(fs.readFileSync(tabanDosya, 'utf8')) : null;
if (tabanYaz) fs.writeFileSync(tabanDosya, JSON.stringify(sonuc, null, 2));

const top = (l, f) => l.filter(f).reduce((t, x) => t + x.mb, 0);
const out = [];
out.push('| Proje | Toplam MB | Silinebilir MB | Kalıcı MB' + (taban ? ' | Tabanda Silinebilir MB | Değişim MB' : '') + ' |');
out.push('|---|---:|---:|---:' + (taban ? '|---:|---:' : '') + '|');
const adlar = Object.keys(sonuc).sort((a, b) => top(sonuc[b], () => true) - top(sonuc[a], () => true));
for (const ad of adlar) {
  const l = sonuc[ad];
  const s = top(l, (x) => x.neden === 'silinebilir');
  let satir = '| ' + ad + ' | ' + top(l, () => true).toFixed(1) + ' | ' + s.toFixed(1) + ' | ' + top(l, (x) => x.neden !== 'silinebilir').toFixed(1);
  if (taban) {
    const ts = top(taban[ad] || [], (x) => x.neden === 'silinebilir');
    satir += ' | ' + ts.toFixed(1) + ' | ' + (s - ts).toFixed(1);
  }
  out.push(satir + ' |');
}
out.push('');
for (const ad of adlar) {
  if (!sonuc[ad].length) continue;
  out.push('### ' + ad);
  out.push('| Yol | MB | Durum |');
  out.push('|---|---:|---|');
  for (const x of sonuc[ad].slice(0, 25)) out.push('| `' + x.rel + '` | ' + x.mb.toFixed(1) + ' | ' + x.neden + ' |');
  if (sonuc[ad].length > 25) out.push('| … ' + (sonuc[ad].length - 25) + ' kalem daha | ' + top(sonuc[ad].slice(25), () => true).toFixed(1) + ' | |');
  out.push('');
}
process.stdout.write(out.join('\n') + '\n');

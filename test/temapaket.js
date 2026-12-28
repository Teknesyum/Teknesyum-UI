'use strict';

const fs = require('fs');
const path = require('path');
const L = require('./lib');

const HEDEFLER = ['css', 'react', 'wpf', 'avalonia', 'rust'];

module.exports = function temapaket() {
  const root = L.tmp('tkui-temapaket-');
  const tema = (ad, icerik) => {
    fs.mkdirSync(path.join(root, 'theme'), { recursive: true });
    fs.writeFileSync(path.join(root, 'theme', ad + '.tokens.json'), JSON.stringify(icerik));
  };
  const kos = () => L.node(L.SETUP, ['--apply', '--template', 'neon', '--targets', HEDEFLER.join(','), '--project', root], { env: L.cleanEnv() });
  const oku = (...p) => {
    const f = path.join(root, 'teknesyum-ui', ...p);
    return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
  };
  const liste = () => JSON.parse(oku('temalar', 'liste.json') || '{"temalar":[]}');

  tema('neon', {});
  const ilk = kos();
  L.ok('setup.js packs the themes in theme/', ilk.status === 0, ilk.stderr || ilk.stdout);
  L.ok('one theme file makes a one-item list', liste().temalar.length === 1);

  tema('gece-mavi', { duration: { fast: { ms: 321 } } });
  const iki = kos();
  L.ok('a second theme file alone is enough', iki.status === 0, iki.stderr || iki.stdout);
  L.ok('the list holds both themes and neon stays the default', liste().varsayilan === 'neon' && liste().temalar.map((t) => t.kimlik).join() === 'neon,gece-mavi', JSON.stringify(liste()));

  const cikti = {
    css: [oku('css', 'temalar.css'), /--tk-t-fast:\s*321ms/, /--tk-t-fast:\s*160ms/],
    react: [oku('react', 'temalar.css'), /--tk-t-fast:\s*321ms/, /--tk-t-fast:\s*160ms/],
    wpf: [oku('wpf', 'temalar', 'gece-mavi.xaml'), /x:Key="TFast">0:0:0\.321</],
    avalonia: [oku('avalonia', 'temalar', 'gece-mavi.axaml'), /x:Key="TFast">0:0:0\.321</],
    rust: [oku('rust', 'temalar.rs'), /\("duration\.fast", 321\)/, /\("duration\.fast", 160\)/],
  };
  for (const [hedef, [metin, ...desenler]] of Object.entries(cikti))
    L.ok(hedef + ' carries duration.fast.ms = 321 of the second theme', desenler.every((d) => d.test(metin)), (metin.match(/.*(?:TFast|t-fast|duration\.fast).*/g) || ['none']).join(' | ').slice(0, 300));

  const cagri = { 'css/temalar.js': 'function temaSec(', 'react/temalar.ts': 'function temaSec(', 'wpf/temalar/Tema.cs': 'static bool Sec(', 'avalonia/temalar/Tema.cs': 'static bool Sec(', 'rust/temalar.rs': 'pub fn tema_sec(' };
  for (const [ad, imza] of Object.entries(cagri)) L.ok(ad + ' has the runtime call', oku(...ad.split('/')).includes(imza));

  tema('acik', { meta: { dark: false }, brand: { surface: { value: '#fff4d6' } }, role: { text: { value: '#101010' } } });
  const acik = kos();
  L.ok('a light theme that leaves black dark is warned about', acik.status === 0 && /text on black \(window gradient start\)/.test(acik.stdout + acik.stderr), acik.stdout + acik.stderr);
  fs.unlinkSync(path.join(root, 'theme', 'acik.tokens.json'));
  kos();

  const once = oku('rust', 'temalar.rs');
  tema('bozuk', { duration: { fast: { ms: 'hizli' } } });
  const kotu = kos();
  L.ok('an invalid theme is refused', kotu.status !== 0, kotu.stdout);
  L.ok('a refused theme leaves the previous output in place', once !== '' && oku('rust', 'temalar.rs') === once);
  fs.unlinkSync(path.join(root, 'theme', 'bozuk.tokens.json'));

  fs.unlinkSync(path.join(root, 'theme', 'gece-mavi.tokens.json'));
  kos();
  L.ok('a removed theme leaves no generated file behind', !oku('wpf', 'temalar', 'gece-mavi.xaml') && !oku('avalonia', 'temalar', 'gece-mavi.axaml'));

  const tokens = L.readJson(path.join(L.ASSETS, 'theme.tokens.json'));
  tokens.duration.fast.ms = 321;
  const dosya = path.join(root, 'sure.json');
  const out = path.join(root, 'sure');
  fs.writeFileSync(dosya, JSON.stringify(tokens));
  fs.mkdirSync(out);
  const g = L.node(L.GENERATE, [dosya, out], { env: L.cleanEnv() });
  L.ok('generate.js accepts a changed duration', g.status === 0, g.stderr || g.stdout);
  const sure = { 'theme.css': /--tk-t-fast:\s*321ms/, 'Theme.xaml': /TFast">0:0:0\.321</, 'Theme.axaml': /TFast">0:0:0\.321</, 'tema.rs': /MOTION_FAST_MS\s*:[^=]*=\s*321/ };
  for (const [ad, d] of Object.entries(sure)) {
    const f = path.join(out, ad);
    L.ok('duration.fast.ms reaches ' + ad, fs.existsSync(f) && d.test(fs.readFileSync(f, 'utf8')));
  }
};

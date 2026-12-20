'use strict';

const fs = require('fs');
const path = require('path');
const L = require('./lib');

const MIN_RULES = 80;
const MODULE_EXT = new Set(['.ts', '.js', '.mjs', '.cjs']);

const CONFIG = {
  version: '1.1.0',
  off: false,
  template: 'neon',
  targets: ['css'],
  signature: { off: false },
};

function moduleNames() {
  return fs
    .readdirSync(L.RULE_DIR)
    .filter((n) => n.endsWith('.js'))
    .sort();
}

function listRules() {
  const r = L.node(L.SCAN, ['--list-rules'], { env: L.cleanEnv() });
  L.ok('--list-rules exits 0', r.status === 0, r.stderr);
  const rows = r.stdout
    .trim()
    .split(/\r?\n/)
    .filter((l) => /\s{2}(error|warn|[a-z]+)$/.test(l));
  const total = Number((/(\d+) rules/.exec(r.stdout) || [])[1]);
  L.ok('--list-rules counts at least ' + MIN_RULES + ' rules', total >= MIN_RULES, total + ' rules');
  const bad = rows.filter((l) => !/\s{2}(error|warn)$/.test(l));
  L.ok('every listed severity is error or warn', bad.length === 0, bad.slice(0, 3).join(' | '));
}

function shape() {
  const seen = new Map();
  for (const name of moduleNames()) {
    let mod = null;
    try {
      mod = require(path.join(L.RULE_DIR, name));
    } catch (e) {
      L.ok(name + ' can be required', false, e.message);
      continue;
    }
    L.ok(name + ' can be required', true);
    L.ok(name + ' exports an id', typeof mod.id === 'string' && mod.id.length > 0);
    let arrays = true;
    for (const group of ['lineRules', 'fileRules', 'projectRules']) {
      if (mod[group] !== undefined && !Array.isArray(mod[group])) arrays = false;
    }
    L.ok(name + ' declares rule groups as arrays', arrays);

    const local = new Set();
    let fields = true;
    let unique = true;
    for (const group of ['lineRules', 'fileRules', 'projectRules']) {
      for (const rule of mod[group] || []) {
        if (typeof rule.id !== 'string' || !rule.id) fields = false;
        if (rule.severity !== 'error' && rule.severity !== 'warn') fields = false;
        if (local.has(rule.id)) unique = false;
        local.add(rule.id);
        const full = mod.id + '/' + rule.id;
        if (seen.has(full)) unique = false;
        seen.set(full, name);
      }
    }
    L.ok(name + ' rules carry an id and a severity', fields);
    L.ok(name + ' rule ids are unique', unique);
  }
  L.ok('rule ids are unique across modules', seen.size > 0);
}

function assets() {
  const tokens = L.readJson(path.join(L.ASSETS, 'theme.tokens.json'));
  const css = fs.readFileSync(path.join(L.ASSETS, 'theme.css'), 'utf8');
  const theme = {};
  for (const m of css.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) theme[m[1]] = m[2].trim();
  return { tokens, theme };
}

const SHELF = process.env.TEKNESYUM_PRIVATE;

function contextFor(root) {
  const shelf = path.join(root, '_raf');
  if (fs.existsSync(shelf)) process.env.TEKNESYUM_PRIVATE = shelf;
  else if (SHELF === undefined) process.env.TEKNESYUM_PRIVATE = path.join(root, '_raf-yok');
  else process.env.TEKNESYUM_PRIVATE = SHELF;
  const { tokens, theme } = assets();
  const files = [];
  const modules = [];
  for (const full of L.walk(root)) {
    const ext = path.extname(full).toLowerCase();
    const entry = {
      path: full,
      rel: path.relative(root, full).replace(/\\/g, '/'),
      ext,
      text: fs.readFileSync(full, 'utf8'),
    };
    files.push(entry);
    if (MODULE_EXT.has(ext)) modules.push(entry);
  }
  files.sort((a, b) => a.rel.localeCompare(b.rel));
  return {
    root,
    config: CONFIG,
    tokens,
    theme,
    files,
    modules,
    ext: '',
    read(target) {
      try {
        return fs.readFileSync(path.join(root, target), 'utf8');
      } catch {
        return null;
      }
    },
  };
}

function accepts(rule, ext) {
  if (!Array.isArray(rule.exts) || !rule.exts.length) return true;
  return rule.exts.includes(ext);
}

function findingsFor(rule, kind, ctx) {
  const out = [];
  if (kind === 'project') {
    for (const row of rule.check(ctx) || []) if (row && row.message) out.push(row);
    return out;
  }
  for (const file of ctx.files) {
    if (!accepts(rule, file.ext)) continue;
    ctx.ext = file.ext;
    if (kind === 'line') {
      const lines = file.text.split(/\r?\n/);
      ctx.lines = lines;
      lines.forEach((line, i) => {
        ctx.lineIndex = i;
        const result = rule.test(line, ctx);
        const message = result && typeof result === 'object' ? result.message : result;
        if (typeof message === 'string' && message) out.push({ file: file.rel, line: i + 1, message });
      });
      ctx.lines = null;
      ctx.lineIndex = -1;
    } else {
      for (const row of rule.check(file.rel, file.text, ctx) || []) if (row && row.message) out.push(row);
    }
  }
  ctx.ext = '';
  return out;
}

function rulesOf(mod) {
  const out = [];
  for (const r of mod.lineRules || []) out.push({ rule: r, kind: 'line' });
  for (const r of mod.fileRules || []) out.push({ rule: r, kind: 'file' });
  for (const r of mod.projectRules || []) out.push({ rule: r, kind: 'project' });
  return out;
}

function flatCase(dir, rule, side) {
  const names = fs.readdirSync(dir).filter((n) => n.startsWith(rule.id + '.') && n.includes('.' + side + '.'));
  if (!names.length) return null;
  const cases = [];
  for (const name of names) {
    const staged = L.tmp('tkui-fx-');
    fs.copyFileSync(path.join(dir, name), path.join(staged, name));
    cases.push({ label: name, root: staged });
  }
  return cases;
}

function dirCase(dir, rule, side) {
  const src = path.join(dir, rule.id, side);
  if (!fs.existsSync(src)) return null;
  const staged = L.tmp('tkui-fx-');
  fs.cpSync(src, staged, { recursive: true });
  return [{ label: rule.id + '/' + side, root: staged }];
}

function fixtures() {
  for (const name of moduleNames()) {
    const mod = require(path.join(L.RULE_DIR, name));
    const dir = path.join(L.FIXTURES, mod.id);
    if (!fs.existsSync(dir)) {
      L.ok(mod.id + ' has a fixture directory', false, 'no ' + path.join('__fixtures__', mod.id));
      continue;
    }
    let pairs = 0;
    let good = 0;
    const missing = [];
    const wrong = [];
    for (const { rule, kind } of rulesOf(mod)) {
      const bad = flatCase(dir, rule, 'bad') || dirCase(dir, rule, 'bad');
      const clean = flatCase(dir, rule, 'good') || dirCase(dir, rule, 'good');
      if (!bad || !clean) {
        missing.push(rule.id);
        continue;
      }
      pairs += 1;
      let fine = true;
      for (const c of bad) {
        if (findingsFor(rule, kind, contextFor(c.root)).length === 0) {
          fine = false;
          wrong.push(rule.id + ' bad ' + c.label + ': no finding');
        }
      }
      for (const c of clean) {
        const found = findingsFor(rule, kind, contextFor(c.root));
        if (found.length) {
          fine = false;
          wrong.push(rule.id + ' good ' + c.label + ': ' + found[0].message);
        }
      }
      if (fine) good += 1;
    }
    L.ok(mod.id + ' covers every rule with a bad/good pair', missing.length === 0, missing.join(' '));
    L.ok(mod.id + ' fixture pairs behave (' + good + '/' + pairs + ')', good === pairs, wrong.slice(0, 3).join(' | '));
  }
}

function cleanProject() {
  const root = L.tmp('tkui-clean-');
  L.write(path.join(root, '.claude', 'teknesyum-ui.json'), JSON.stringify(CONFIG, null, 2));
  L.write(path.join(root, 'locale', 'en.json'), JSON.stringify({ ok: 'Save' }, null, 2) + '\n');
  L.write(path.join(root, 'locale', 'tr.json'), JSON.stringify({ ok: 'Kaydet' }, null, 2) + '\n');
  return root;
}

function fixDurations() {
  const env = L.cleanEnv();
  const root = cleanProject();
  const loops = [
    '.spin { animation: spin 2s linear infinite; }',
    '.pulse {',
    '  animation-name: pulse;',
    '  animation-duration: 1.2s;',
    '  animation-iteration-count: infinite;',
    '}',
    '.blink { animation: blink 200ms steps(2) infinite; }',
    '',
  ].join('\n');
  L.write(path.join(root, 'loops.css'), loops);
  L.write(path.join(root, 'fade.css'), '.fade { transition: opacity .8s ease, transform 0.2s ease; }\n');
  const r = L.node(L.SCAN, [root, '--fix', '--rules', 'core'], { env });
  const loopsAfter = fs.readFileSync(path.join(root, 'loops.css'), 'utf8');
  const fadeAfter = fs.readFileSync(path.join(root, 'fade.css'), 'utf8');
  L.ok('--fix leaves infinite loop durations alone', loopsAfter === loops, loopsAfter);
  L.ok(
    'infinite loops are still reported by duration-ceiling',
    /loops\.css:\d+\s+core\/duration-ceiling/.test(r.stdout) && /reported only/.test(r.stdout),
    r.stdout
  );
  L.ok('--fix never writes .var(', !/\.var\(/.test(fadeAfter), fadeAfter);
  L.ok(
    '--fix reads .8s as 800 ms and tokenises both durations',
    /opacity var\(--tk-t-[a-z]+\) ease, transform var\(--tk-t-[a-z]+\) ease/.test(fadeAfter),
    fadeAfter
  );
}

function exitCodes() {
  const env = L.cleanEnv();

  const bare = L.tmp('tkui-bare-');
  L.ok('an unconfigured root exits 2', L.node(L.SCAN, [bare], { env }).status === 2);

  const off = L.tmp('tkui-off-');
  L.write(path.join(off, '.claude', 'teknesyum-ui.json'), JSON.stringify({ ...CONFIG, off: true }, null, 2));
  L.ok('off: true exits 2', L.node(L.SCAN, [off], { env }).status === 2);

  const clean = cleanProject();
  const r = L.node(L.SCAN, [clean], { env });
  L.ok('a clean project exits 0', r.status === 0, r.stdout + r.stderr);

  const dirty = cleanProject();
  L.write(path.join(dirty, 'panel.css'), '.panel { color: #ff00ea; }\n');
  const d = L.node(L.SCAN, [dirty], { env });
  L.ok('a project with violations exits 1', d.status === 1, d.stdout + d.stderr);

  const gone = path.join(L.tmp('tkui-gone-'), 'nowhere');
  L.ok('a root that does not exist exits 3', L.node(L.SCAN, [gone], { env }).status === 3);

  return dirty;
}

function jsonShape(dirty) {
  const r = L.node(L.SCAN, [dirty, '--json'], { env: L.cleanEnv() });
  let parsed = null;
  try {
    parsed = JSON.parse(r.stdout);
  } catch (e) {
    L.ok('--json output parses', false, e.message);
    return;
  }
  L.ok('--json output parses', Array.isArray(parsed) && parsed.length > 0);
  const keys = ['file', 'line', 'rule', 'severity', 'message'];
  const bad = parsed.filter((f) => keys.some((k) => !(k in f)));
  L.ok('every finding carries file, line, rule, severity, message', bad.length === 0, JSON.stringify(bad[0] || {}));
  const severity = parsed.filter((f) => f.severity !== 'error' && f.severity !== 'warn');
  L.ok('every finding severity is error or warn', severity.length === 0, JSON.stringify(severity[0] || {}));
}

function brokenModuleSurvives(dirty) {
  const planted = path.join(L.RULE_DIR, '_bad.js');
  fs.writeFileSync(planted, 'throw new Error("planted");\n', 'utf8');
  try {
    const r = L.node(L.SCAN, [dirty], { env: L.cleanEnv() });
    L.ok('a broken rule module does not sink the scan', r.status === 1, 'status ' + r.status + ' ' + r.stderr);
    L.ok('the broken module is named on stderr', /_bad\.js/.test(r.stderr), r.stderr);
  } finally {
    fs.unlinkSync(planted);
  }
  L.ok('the planted module is gone', !fs.existsSync(planted));
}

function ignorePath() {
  const env = L.cleanEnv();
  const root = cleanProject();
  const configPath = path.join(root, '.claude', 'teknesyum-ui.json');
  L.write(path.join(root, 'panel.css'), '.panel { color: #ff00ea; }\n');

  const before = L.node(L.SCAN, [root], { env });
  L.ok('a raw colour is open with no ignore entry', /colour\/raw-colour/.test(before.stdout), before.stdout);

  const entry = {
    rule: 'colour/raw-colour',
    file: 'panel.css',
    line: 1,
    reason: 'Vendor swatch pinned by a test.',
  };
  L.write(configPath, JSON.stringify(Object.assign({}, CONFIG, { ignore: [entry] }), null, 2));
  const after = L.node(L.SCAN, [root], { env });
  L.ok('an ignore entry drops the finding', !/colour\/raw-colour/.test(after.stdout), after.stdout);
  L.ok('the summary counts what was ignored', /·\s1 ignored/.test(after.stdout), after.stdout);

  const json = L.node(L.SCAN, [root, '--json'], { env });
  let rows = [];
  try {
    rows = JSON.parse(json.stdout);
  } catch {
    rows = [];
  }
  const hit = rows.find((f) => f.rule === 'colour/raw-colour');
  L.ok(
    '--json keeps the ignored finding with its reason',
    !!hit && hit.ignored === true && /Vendor swatch/.test(hit.reason || ''),
    JSON.stringify(hit || {})
  );

  L.write(
    configPath,
    JSON.stringify(
      Object.assign({}, CONFIG, { ignore: [{ rule: 'colour/raw-colour', file: 'panel.css' }] }),
      null,
      2
    )
  );
  const bare = L.node(L.SCAN, [root], { env });
  L.ok(
    'an ignore entry without a reason is refused on stderr',
    /ignore entry without a reason: colour\/raw-colour panel\.css/.test(bare.stderr),
    bare.stderr
  );
  L.ok('the refused entry leaves the finding open', /colour\/raw-colour/.test(bare.stdout), bare.stdout);
}

function dogfood() {
  const repo = path.resolve(__dirname, '..');
  const config = path.join(repo, '.claude', 'teknesyum-ui.json');
  const had = fs.existsSync(config);
  if (!had) L.write(config, JSON.stringify(CONFIG, null, 2));
  const r = L.node(L.SCAN, [repo], { env: L.cleanEnv() });
  if (!had) fs.rmSync(config, { force: true });
  L.ok('the standard passes its own scanner', r.status === 0, r.stdout + r.stderr);
  L.ok('the scanner skips gitignored files', !/Teknesyum-Base/.test(r.stdout));
  L.ok('the scanner skips its own source', !/scripts\/rules\//.test(r.stdout));
}

function onlyFiles() {
  const env = L.cleanEnv();
  const root = cleanProject();
  L.write(path.join(root, 'panel.css'), '.panel { color: #ff00ea; }\n');
  L.write(path.join(root, 'kart.css'), '.kart { color: #00ffd0; }\n');

  const parse = (r) => {
    try {
      return JSON.parse(r.stdout);
    } catch {
      return [];
    }
  };
  const every = parse(L.node(L.SCAN, [root, '--json'], { env }));
  const picked = parse(L.node(L.SCAN, [root, '--json', '--files', 'panel.css'], { env }));
  const named = picked.filter((f) => f.file);
  L.ok('--files narrows the scan to the named file', named.length > 0 && named.every((f) => /panel\.css$/.test(f.file)), JSON.stringify(named.map((f) => f.file)));
  L.ok('without --files both files are seen', every.some((f) => /kart\.css$/.test(f.file)), JSON.stringify(every.map((f) => f.file)));

  const none = L.node(L.SCAN, [root, '--json', '--files', 'yok.css'], { env });
  L.ok('--files with an untouched file exits 0', none.status === 0, none.stdout + none.stderr);
}

function filesSeeProjectStyles() {
  const env = L.cleanEnv();
  const root = cleanProject();
  const eol = String.fromCharCode(10);
  L.write(path.join(root, 'panel.css'), '.panel { padding: 8px; }' + eol);
  L.write(path.join(root, 'focus.css'), '.btn:focus-visible { outline: 2px solid var(--tk-accent); }' + eol);
  L.write(path.join(root, 'Views', 'Overview.axaml'), '<UserControl xmlns="https://github.com/avaloniaui"><Grid/></UserControl>' + eol);
  L.write(path.join(root, 'Styles', 'App.axaml'), '<Styles xmlns="https://github.com/avaloniaui"><Style Selector="Button"><Setter Property="FocusVisualStyle" Value="{x:Null}"/></Style></Styles>' + eol);
  const parse = (r) => {
    try {
      return JSON.parse(r.stdout);
    } catch {
      return [];
    }
  };
  const full = parse(L.node(L.SCAN, [root, '--json', '--rules', 'core'], { env }));
  const one = parse(L.node(L.SCAN, [root, '--json', '--rules', 'core', '--files', 'panel.css,Views/Overview.axaml'], { env }));
  const ring = (list) => list.filter((f) => f.rule === 'core/focus-ring-missing');
  L.ok('the full scan sees the focus styles in other files', ring(full).length === 0, JSON.stringify(ring(full)));
  L.ok('--files still sees project-wide focus styles', ring(one).length === 0, JSON.stringify(ring(one)));
  L.ok('--files reports only findings on the named files', one.every((f) => f.file === 'panel.css' || f.file === 'Views/Overview.axaml'), JSON.stringify(one.map((f) => f.file)));

  const av = cleanProject();
  L.write(path.join(av, 'Views', 'Main.axaml'), '<UserControl xmlns="https://github.com/avaloniaui"><Grid/></UserControl>' + eol);
  const bare = ring(parse(L.node(L.SCAN, [av, '--json', '--rules', 'core'], { env })));
  L.ok('an Avalonia project with no focus adorner is reported', bare.some((f) => /FocusAdorner/.test(f.message)), JSON.stringify(bare));
  L.write(path.join(av, 'teknesyum-ui', 'avalonia', 'Theme.axaml'), '<Styles xmlns="https://github.com/avaloniaui"><Style Selector="Control"><Setter Property="FocusAdorner"/></Style></Styles>' + eol);
  const bound = ring(parse(L.node(L.SCAN, [av, '--json', '--rules', 'core'], { env })));
  L.ok('the generated Avalonia theme counts as the focus adorner', bound.length === 0, JSON.stringify(bound));
}

function denetimKaydi() {
  const env = L.cleanEnv();
  const root = L.tmp('tkui-denetim-');
  L.write(path.join(root, '.claude', 'teknesyum-ui.json'), JSON.stringify(CONFIG, null, 2));
  const css = '.a{color:var(--tk-text)}\n.a:focus-visible{outline:2px solid var(--tk-text);box-shadow:inset 0 0 0 1px var(--tk-bg)}\n.n{font-variant-numeric:tabular-nums}\n';
  L.write(path.join(root, 'temiz.css'), css);

  const configPath = path.join(root, '.claude', 'teknesyum-ui.json');
  const before = L.readJson(configPath) || {};
  L.ok('the config carries no denetim entry before the first scan', before.denetim === undefined, JSON.stringify(before.denetim));

  const fix = L.node(L.SCAN, [root, '--fix'], { env });
  L.ok('a --fix pass on the clean css exits 0 or fixes what it can', fix.status === 0 || fix.status === 1, fix.stdout + fix.stderr);

  const clean = L.node(L.SCAN, [root], { env });
  L.ok('the second pass is clean', clean.status === 0, clean.stdout + clean.stderr);

  const after = L.readJson(configPath) || {};
  L.ok('a 0-open scan records a denetim entry in the project config', !!after.denetim && typeof after.denetim.tarih === 'string', JSON.stringify(after.denetim));
  L.ok('the recorded tarih is a real ISO date', !Number.isNaN(Date.parse(after.denetim.tarih)), after.denetim && after.denetim.tarih);
  L.ok('denetim.duzen is null when the project has no benim layout', after.denetim.duzen === null, JSON.stringify(after.denetim));

  L.write(configPath, JSON.stringify(Object.assign({}, CONFIG, { duzen: 'abcdef0123456789' }), null, 2));
  const withDuzen = L.node(L.SCAN, [root], { env });
  L.ok('a clean pass with a configured duzen exits 0', withDuzen.status === 0, withDuzen.stdout + withDuzen.stderr);
  const afterDuzen = L.readJson(configPath) || {};
  L.ok('denetim.duzen is copied from the project config', afterDuzen.denetim && afterDuzen.denetim.duzen === 'abcdef0123456789', JSON.stringify(afterDuzen.denetim));

  const dirty = cleanProject();
  L.write(path.join(dirty, 'kirli.css'), '.k { color: #ff00ea; }\n');
  const dirtyRun = L.node(L.SCAN, [dirty], { env });
  L.ok('a project with open findings is not denetim-recorded', dirtyRun.status === 1, dirtyRun.stdout);
  const dirtyCfg = L.readJson(path.join(dirty, '.claude', 'teknesyum-ui.json')) || {};
  L.ok('the dirty project config carries no denetim entry', dirtyCfg.denetim === undefined, JSON.stringify(dirtyCfg.denetim));

  const pickedRoot = cleanProject();
  const pickedRun = L.node(L.SCAN, [pickedRoot, '--files', 'panel.css'], { env });
  L.ok('a scan narrowed with --files never writes denetim', pickedRun.status === 0, pickedRun.stdout + pickedRun.stderr);
  const pickedCfg = L.readJson(path.join(pickedRoot, '.claude', 'teknesyum-ui.json')) || {};
  L.ok('a --files scan does not record denetim even when clean', pickedCfg.denetim === undefined, JSON.stringify(pickedCfg.denetim));
}

function ownOutputSkipped() {
  const env = L.cleanEnv();
  const root = cleanProject();
  L.write(path.join(root, 'teknesyum-ui', 'css', 'theme.css'), '.own { color: #ff00ea; }\n');
  const r = L.node(L.SCAN, [root], { env });
  L.ok('the scan is clean even though the own output dir carries a raw colour', r.status === 0, r.stdout + r.stderr);
  L.ok('the own output dir is never named in the findings', !/teknesyum-ui[\\/]css/.test(r.stdout), r.stdout);
}

function tokenizeColour() {
  const C = require(require('path').join(L.UI, 'scripts', 'rules', 'colour.js'));
  const ctx = { theme: { '--tk-renk-1': '#abcdef', '--tk-focus': '#abcdef', '--tk-text': '#123' } };
  const y = C.fixes.tokenizeColour.line;
  L.ok('tokenizeColour binds a palette hex to its first token', y('.a { border-color: #ABCDEF; }', ctx) === '.a { border-color: var(--tk-renk-1); }');
  L.ok('tokenizeColour expands short hex', y('.a { color: #112233; }', ctx) === '.a { color: var(--tk-text); }');
  L.ok('tokenizeColour leaves unknown colours', y('.a { color: #ff00ea; }', ctx) === '.a { color: #ff00ea; }');
  L.ok('tokenizeColour leaves alpha hex', y('.a { color: #abcdef80; }', ctx) === '.a { color: #abcdef80; }');
  L.ok('tokenizeColour leaves custom property definitions', y('  --x: #abcdef;', ctx) === '  --x: #abcdef;');
}

function signatureText() {
  const env = L.cleanEnv();
  const root = cleanProject();
  const eol = String.fromCharCode(10);
  L.write(path.join(root, 'src', 'locale', 'tr.json'), JSON.stringify({ app: { first: 'Teknesyum ' }, titlebar: { sponsor: 'Buy me a coffee', brand: 'by Teknesyum' } }, null, 2) + eol);
  L.write(path.join(root, 'src', 'Bar.tsx'), 'export const B = () => <a title="x">Teknesyum</a>;' + eol);
  L.write(path.join(root, 'src', 'Yol.cs'), 'var d = Path.Combine(app, "Teknesyum");' + eol);
  L.write(path.join(root, 'teknesyum-ui', 'css', 'labels.en.json'), JSON.stringify({ 'sig.brand': 'Teknesyum' }) + eol);
  let list = [];
  try {
    list = JSON.parse(L.node(L.SCAN, [root, '--json', '--rules', 'etiket'], { env }).stdout);
  } catch {}
  const at = list.filter((x) => x.rule === 'etiket/signature-text').map((x) => x.file + ':' + x.line);
  L.ok('hand-written signature texts are reported in locale and UI files', at.includes('src/locale/tr.json:6') && at.includes('src/locale/tr.json:7') && at.includes('src/Bar.tsx:1'), at.join(','));
  L.ok('an app title piece, a code path and the generated labels are left alone', !at.includes('src/locale/tr.json:3') && !at.some((a) => /Yol\.cs|teknesyum-ui\//.test(a)), at.join(','));
}

function portableTur() {
  const bul = (cfg) => {
    const root = L.tmp('tkui-portable-');
    L.write(path.join(root, 'Pencere.axaml'), fs.readFileSync(path.join(L.FIXTURES, 'guncelleme', 'surum-yok', 'bad', 'Pencere.axaml'), 'utf8'));
    L.write(path.join(root, '.claude', 'teknesyum-ui.json'), JSON.stringify(Object.assign({}, CONFIG, cfg), null, 2));
    try {
      return JSON.parse(L.node(L.SCAN, [root, '--json'], { env: L.cleanEnv() }).stdout).map((x) => x.rule);
    } catch {
      return null;
    }
  };
  const normal = bul({});
  const tasinabilir = bul({ tur: 'portable' });
  L.ok('a normal project is told it has no version button', Array.isArray(normal) && normal.includes('guncelleme/surum-yok'), JSON.stringify(normal));
  L.ok('a portable project is not asked for the version button', Array.isArray(tasinabilir) && !tasinabilir.some((r) => /^guncelleme\//.test(r)), JSON.stringify(tasinabilir));
}

module.exports = function scanner() {
  signatureText();
  tokenizeColour();
  listRules();
  shape();
  fixtures();
  fixDurations();
  const dirty = exitCodes();
  jsonShape(dirty);
  brokenModuleSurvives(dirty);
  ignorePath();
  portableTur();
  onlyFiles();
  filesSeeProjectStyles();
  denetimKaydi();
  ownOutputSkipped();
  dogfood();
};

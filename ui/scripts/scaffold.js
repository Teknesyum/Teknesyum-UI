#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const raf = require('./raf');

const TEMPLATES = path.resolve(__dirname, '..', 'templates');
const BOM = '﻿';
const SAFE = /^[^"`$\r\n]*$/;
const ASCII = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };

const HELP = [
  'Usage: node scaffold.js <target> [options] [--project <dir>]',
  '',
  '  kur <AppName>   Kur.bat + kur-<name>.ps1 into the project root; colours and sizes',
  '                  come from teknesyum-ui/theme.tokens.json (plugin default when absent)',
  '      --kaynak releases|ssh|yerel  source (default ssh; ssh is the private-repo exception)',
  '      releases: latest GitHub release, <asset> + <asset>.sha256, no admin',
  '        --depo <owner/repo>  repository (default: origin)',
  '        --varlik <asset.zip> release asset to install (required)',
  '        --exe <file.exe>     program inside the zip (default <AppName>.exe)',
  '      ssh: clone over a USB deploy key',
  '        --depo <url>         git remote (default: origin, as ssh)',
  '        --anahtar <name>     deploy key file under .kurulum\\anahtar (default usb-01)',
  '      --simge <path>      icon, relative to the script (default simge.ico)',
  '      --altbaslik <text>  subtitle under the title',
  '      yerel: files already unpacked beside the script (e.g. by Teknesyum Base); target is',
  '        that folder, no Değiştir; --adimlar required, step names read from its Adim calls',
  '        --exe <file>         file that must be present (optional)',
  '      --adimlar <file>    project steps fragment (default templates/kur/adimlar[-releases].ps1)',
  '      run: KUR_PROVA=1 temp target, no shortcut · KUR_OTOMATIK=1 no window, exit code',
  '           KUR_KOK=<dir> fake root for target, shortcuts, log · KUR_SONUC=<file> result JSON',
  '           KUR_API=<url> releases API base for tests (default https://api.github.com)',
  '      --avalonia          also the KurulumEkrani install screen into teknesyum-ui/kur',
  '      --ns <Namespace>    its C# namespace (default: the app name)',
  '  ustcubuk [<Namespace>]  title bar into teknesyum-ui/ustcubuk',
  '      --avalonia | --react  flavour (default: avalonia when the project has .axaml);',
  '                            Avalonia: TitleBar + KabukStilleri, needs the namespace',
  '  durum [<Namespace>]     update badge and panel into teknesyum-ui/durum',
  '      --avalonia | --electron | --react  flavour (default as above); Avalonia: GuncellemePaneli',
  '  temalar [<Namespace>]   theme list, role-to-token code and the picker into teknesyum-ui/temalar;',
  '      --react | --avalonia | --wpf  flavour (default: avalonia when the project has .axaml, else React);',
  '                          Avalonia and WPF switch the theme while the app runs and need the namespace;',
  '                          themes.json comes from the private shelf (teknesyum-ui/temalar/temalar.json),',
  '                          or from the shipped themes when the shelf has none; setup.js --apply refreshes it',
  '  bildirim [<Namespace>]  the "Bize ulaşın" feedback form into teknesyum-ui/bildirim: a note, an optional',
  '      --react | --avalonia | --wpf  contact line and one image, sent as an issue to the feedback repository;',
  '                          Avalonia and WPF need the namespace; the key is embedded at build time from',
  '                          TEKNESYUM_BILDIRIM_KEY and the build stops without it',
  '      --depo <owner/repo> feedback repository (default: the one the shelf book bildirim.md names)',
  '  rehber                  the in-app guide into teknesyum-ui/rehber: hold right Ctrl for a balloon on the control',
  '      --react | --html | --avalonia | --wpf  under the cursor, the first-run band, the green path and the guide flow',
  '                          (default: avalonia when the project has .axaml, else React); Avalonia and WPF need the namespace',
  '  desenler                workflow patterns into teknesyum-ui/desenler: two-press button, long-press slots,',
  '                          drag-and-drop eligibility colours, sticky header, one-line help, problem badge',
  '      --avalonia | --wpf  the same patterns as controls (IkiBasisDugme, UzunBasisYuvasi, SurukleUygunluk, SabitTablo,',
  '                          SorunRozeti); need the namespace, e.g. desenler Runly --wpf (default: the web files)',
  '  hareket                 the spring helper into teknesyum-ui/hareket: a value that follows its target and, when the',
  '                          target changes mid-flight, turns around at its current speed instead of restarting (yay.ts)',
  '      --avalonia | --wpf | --rust  the same spring as Yay and YayAyarlari, tokens read from SpringControl, SpringMove and',
  '                          SpringMoveDamping; need the namespace for C#, e.g. hareket Runly --wpf (default: yay.ts)',
  '  ilerleme                progress bar into teknesyum-ui/ilerleme (React ProgressBar)',
  '      --electron          also main-process work.ts (ranged percent) and fstree.ts (async pooled copy/remove)',
  '      --tauri             also setup.rs (hidden launch)',
  '  denetim <Namespace>  headless contrast and shell tests into teknesyum-ui/denetim',
  '      --wpf | --avalonia  test flavour (default: avalonia when the project has .axaml)',
  '      --pencere <Class>   window to open (default MainWindow)',
  '      --esik <ratio>      threshold (default 7)',
  '',
  'An existing file is never overwritten.',
  'Exit: 0 done · 2 usage error',
].join('\n');

function flag(args, name) {
  const i = args.indexOf('--' + name);
  if (i >= 0 && args[i + 1] !== undefined && !args[i + 1].startsWith('--')) return args[i + 1];
  const inline = args.find((a) => a.startsWith('--' + name + '='));
  return inline ? inline.slice(name.length + 3) : null;
}

function positional(args) {
  const out = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      if (!args[i].includes('=') && args[i + 1] !== undefined && !args[i + 1].startsWith('--')) i++;
      continue;
    }
    out.push(args[i]);
  }
  return out;
}

function template(rel) {
  return fs.readFileSync(path.join(TEMPLATES, rel), 'utf8').replace(/^﻿/, '');
}

function slug(name) {
  return name
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşü]/g, (c) => ASCII[c])
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function sshRemote(root) {
  const r = spawnSync('git', ['-C', root, 'remote', 'get-url', 'origin'], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 10000,
  });
  const url = r.status === 0 ? String(r.stdout).trim() : '';
  const https = /^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(url);
  if (https) return 'git@github.com:' + https[1] + '/' + https[2] + '.git';
  return url || null;
}

function fill(text, values) {
  return text.replace(/\{\{([A-Z0-9_]+)\}\}/g, (all, key) => (key in values ? values[key] : all));
}

function originRepo(root) {
  const r = spawnSync('git', ['-C', root, 'remote', 'get-url', 'origin'], { encoding: 'utf8', windowsHide: true, timeout: 10000 });
  const url = r.status === 0 ? String(r.stdout).trim() : '';
  const m = /github\.com[:/]([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(url);
  return m ? m[1] + '/' + m[2] : null;
}

function kurTokens(root) {
  const own = path.join(root, 'teknesyum-ui', 'theme.tokens.json');
  const file = fs.existsSync(own) ? own : path.join(__dirname, '..', 'skills', 'teknesyum-ui', 'assets', 'theme.tokens.json');
  const T = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
  const find = (n) => {
    for (const g of ['brand', 'role', 'derived']) if (T[g] && T[g][n]) return T[g][n];
    throw new Error('unknown token in ' + file + ': ' + n);
  };
  const res = (n, trail = []) => {
    if (trail.includes(n)) throw new Error('ref cycle: ' + trail.concat(n).join(' -> '));
    const t = find(n);
    if (t.value !== undefined) return { hex: t.value.toLowerCase(), a: t.alpha !== undefined ? t.alpha : 1 };
    const b = res(t.ref, trail.concat(n));
    return { hex: b.hex, a: t.alpha !== undefined ? t.alpha : b.a };
  };
  const hex = (n) => res(n).hex;
  const num = (g, k) => {
    const t = T[g] && T[g][k];
    if (!t) throw new Error('unknown token in ' + file + ': ' + g + '.' + k);
    if (t.ref) return num(...t.ref.split('.'));
    return t.value;
  };
  const tone = (v) => {
    if (!T.derived['tone-scale'].steps.includes(v)) throw new Error('tone-scale has no ' + v + ' step');
    return v / 100;
  };
  const edge = T.shape['window-edge'] && T.shape['window-edge'].ref;
  const bare = !edge || edge === 'none';
  const label = (T.label && T.label.brand) || {};
  const links = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'skills', 'teknesyum-ui', 'assets', 'links.json'), 'utf8'));
  return {
    RENK_ZEMIN: hex('surface'),
    RENK_METIN: hex('text'),
    RENK_ETIKET: hex('text-label'),
    RENK_1: hex('renk-1'),
    RENK_2: hex('renk-2'),
    RENK_3: hex('renk-3'),
    RENK_VURGU: hex('renk-2-text'),
    RENK_BASARI: hex('success'),
    RENK_TEHLIKE: hex('danger-text'),
    RENK_EDILGEN: hex('disabled'),
    RENK_USTU_TEHLIKE: hex(T.on['danger-text'].on),
    RENK_MARKA: hex(label.ref || 'renk-1'),
    RENK_IZ: hex('border-decorative'),
    IZ_ALFA: String(res('border-decorative').a),
    TON_10: String(tone(10)),
    TON_20: String(tone(20)),
    TON_30: String(tone(30)),
    TON_50: String(tone(50)),
    TON_60: String(tone(60)),
    PENCERE_KENARI: bare ? '' : hex(edge),
    PENCERE_ALFA: bare ? '1' : String(res(edge).a),
    FS_1: String(num('size', 'fs-1')),
    FS_3: String(num('size', 'fs-3')),
    SATIR_GOVDE: String(Math.round(num('size', 'fs-1') * num('size', 'lh-body'))),
    SATIR_MONO: String(Math.round(num('size', 'fs-1') * num('size', 'lh-mono'))),
    BOSLUK_1: String(num('space', '1')),
    BOSLUK_2: String(num('space', '2')),
    BOSLUK_3: String(num('space', '3')),
    BOSLUK_4: String(num('space', '4')),
    BOSLUK_5: String(num('space', '5')),
    CUBUK_H: String(num('metric', 'titlebar-h-min')),
    KONTROL_W: String(num('metric', 'titlebar-h-max')),
    IKON_1: String(num('metric', 'icon-1')),
    IKON_3: String(num('metric', 'icon-3')),
    HEDEF_MIN: String(num('metric', 'target-min')),
    DUGME_PX: String(num('metric', 'btn-px')),
    KOSE: String(num('shape', 'r')),
    KENAR_W: String(num('shape', 'border-w')),
    PENCERE_W: String(num('metric', 'installer-w')),
    PENCERE_H: String(num('metric', 'installer-h')),
    MARKA: label.tr || '',
    MARKA_ADRES: links.github || '',
    YAZI_SANS: T.font.sans.chain.join(','),
    YAZI_MONO: T.font.mono.chain.join(','),
  };
}

function kur(root, args, name) {
  if (!name) throw new Error('kur needs an application name');
  const file = slug(name);
  if (!file) throw new Error('application name has no usable letters: ' + name);
  const kaynak = flag(args, 'kaynak') || 'ssh';
  if (kaynak !== 'releases' && kaynak !== 'ssh' && kaynak !== 'yerel') throw new Error('--kaynak is releases, ssh or yerel, not ' + kaynak);
  const releases = kaynak === 'releases';
  const yerel = kaynak === 'yerel';
  const values = {
    AD: name,
    ALTBASLIK: flag(args, 'altbaslik') || '',
    SIMGE: (flag(args, 'simge') || 'simge.ico').replace(/\//g, '\\'),
    BETIK: 'kur-' + file + '.ps1',
  };
  if (releases) {
    values.DEPO = flag(args, 'depo') || originRepo(root) || '';
    if (!/^[\w.-]+\/[\w.-]+$/.test(values.DEPO)) throw new Error('--kaynak releases needs --depo owner/repo');
    values.VARLIK = flag(args, 'varlik') || '';
    if (!/^[^\\/]+\.zip$/i.test(values.VARLIK)) throw new Error('--kaynak releases needs --varlik <asset.zip>');
    values.EXE = flag(args, 'exe') || name.replace(/\s+/g, '') + '.exe';
    values.ANAHTAR = '';
  } else if (yerel) {
    values.DEPO = '';
    values.VARLIK = '';
    values.EXE = flag(args, 'exe') || '';
    values.ANAHTAR = '';
  } else {
    values.DEPO = flag(args, 'depo') || sshRemote(root) || 'git@github.com:Teknesyum/' + name + '.git';
    values.ANAHTAR = flag(args, 'anahtar') || 'usb-01';
    values.VARLIK = '';
    values.EXE = '';
  }
  for (const [key, value] of Object.entries(values))
    if (!SAFE.test(value)) throw new Error(key.toLowerCase() + ' may not contain " ` $ or a newline');
  Object.assign(values, kurTokens(root));
  const custom = flag(args, 'adimlar');
  if (yerel && !custom) throw new Error('--kaynak yerel needs --adimlar <file> with the project steps');
  const steps = (custom
    ? fs.readFileSync(path.resolve(custom), 'utf8').replace(/^﻿/, '')
    : template(releases ? 'kur/adimlar-releases.ps1' : 'kur/adimlar.ps1')
  ).replace(/\s+$/, '');
  let [ayar, is] = template('kur/kaynak-' + kaynak + '.ps1').split(/^#-- is\r?\n/m);
  if (yerel) {
    const names = [['Dosyalar denetleniyor', 0]];
    for (const m of steps.matchAll(/^[ \t]*Adim[ \t]+(\d+)[ \t]+\d+[ \t]+"([^"$`]+)"/gm)) names.push([m[2], Number(m[1])]);
    if (names.length < 2) throw new Error('--adimlar has no Adim <from> <to> "name" step');
    ayar = ayar.replace('{{YEREL_ADIMLAR}}', names.map(([n, y]) => '@("' + n + '", ' + y + ')').join(', '));
  }
  const script = template('kur/kur.ps1')
    .replace(/^\{\{KAYNAK_AYAR\}\}[ \t]*$/m, () => ayar.replace(/\s+$/, ''))
    .replace(/^\{\{KAYNAK_IS\}\}[ \t]*$/m, () => is.replace(/\s+$/, ''))
    .replace(/^[ \t]*\{\{ADIMLAR\}\}[ \t]*$/m, () => steps);
  return [
    { to: path.join(root, 'Kur.bat'), text: fill(template('kur/Kur.bat'), values), crlf: true },
    { to: path.join(root, values.BETIK), text: fill(script, values), crlf: true, bom: true },
  ];
}

function hasAxaml(dir, depth) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return false;
  }
  for (const e of entries) {
    if (e.isFile() && e.name.toLowerCase().endsWith('.axaml')) return true;
    if (e.isDirectory() && depth < 4 && !/^(\.|node_modules$|bin$|obj$)/.test(e.name) && hasAxaml(path.join(dir, e.name), depth + 1))
      return true;
  }
  return false;
}

function denetim(root, args, name) {
  if (!name) throw new Error('denetim needs the application namespace, e.g. denetim Runly');
  const ident = /^[A-Za-z_]\w*(\.[A-Za-z_]\w*)*$/;
  const pencere = flag(args, 'pencere') || 'MainWindow';
  if (!ident.test(name)) throw new Error('namespace is not a C# name: ' + name);
  if (!/^[A-Za-z_]\w*$/.test(pencere)) throw new Error('window class is not a C# name: ' + pencere);
  const esik = flag(args, 'esik') || '7';
  if (!/^\d+(\.\d+)?$/.test(esik) || Number(esik) < 1) throw new Error('--esik takes a ratio of 1 or more');
  const kind = args.includes('--wpf') ? 'wpf' : args.includes('--avalonia') ? 'avalonia' : hasAxaml(root, 0) ? 'avalonia' : 'wpf';
  const values = { AD: name, PENCERE: pencere, ESIK: esik.includes('.') ? esik : esik + '.0' };
  const plan = templateFiles('denetim/' + kind).map((n) => ({
    to: path.join(root, 'teknesyum-ui', 'denetim', n),
    text: fill(template('denetim/' + kind + '/' + n), values),
    crlf: true,
  }));
  plan.note = DENETIM_NOTE[kind];
  return plan;
}

const DENETIM_OUTPUT =
  'output: tmp/uc/kontrast-<UC_ETIKET>.txt and ana-<scale>-<UC_ETIKET>.png beside the .sln (UC_CIKTI overrides the folder)';

const DENETIM_NOTE = {
  avalonia: [
    'test project: xunit.v3 - Avalonia.Headless.XUnit does not run on xunit 2',
    '  packages: xunit.v3, xunit.runner.visualstudio 3+, Avalonia.Headless.XUnit and Avalonia.Skia at the app\'s Avalonia version',
    '  OutputType Exe, a ProjectReference to the app, and the file linked in:',
    '  <Compile Include="../../teknesyum-ui/denetim/*.cs" Link="Denetim/%(Filename)%(Extension)" />',
    DENETIM_OUTPUT,
  ].join('\n'),
  wpf: [
    'test project: net*-windows with UseWPF, xunit 2 or xunit.v3, a ProjectReference to the app',
    DENETIM_OUTPUT,
  ].join('\n'),
};

const IDENT = /^[A-Za-z_]\w*(\.[A-Za-z_]\w*)*$/;

function isAvalonia(root, args, other) {
  if (args.includes('--avalonia')) return true;
  if (args.includes('--' + other)) return false;
  return hasAxaml(root, 0);
}

function templateFiles(dir) {
  return fs
    .readdirSync(path.join(TEMPLATES, dir), { withFileTypes: true })
    .filter((e) => e.isFile() && /\.(axaml|cs)$/.test(e.name))
    .map((e) => e.name)
    .sort();
}

function linkNote(target) {
  const dir = '../teknesyum-ui/' + target;
  const lines = [
    'link into the app .csproj (paths relative to it):',
    '  <AvaloniaXaml Include="' + dir + '/*.axaml" Link="Kabuk/%(Filename)%(Extension)" />',
    '  <Compile Include="' + dir + '/*.cs" Link="Kabuk/%(Filename)%(Extension)" />',
  ];
  if (target === 'ustcubuk') lines.push('  App.axaml Styles: <StyleInclude Source="avares://<Assembly>/Kabuk/KabukStilleri.axaml"/>');
  if (target === 'ustcubuk') lines.push('  main window, once after InitializeComponent: UygulamaOlcegi.Bagla(this) - default scale from the logical screen height, Ctrl +/-/0, saved');
  lines.push('hover and press stay inside each button: do not add RenderTransform scale or a negative Margin to these files');
  return lines.join('\n');
}

function avaloniaShell(root, target, ns, kind = 'avalonia') {
  if (!ns || !IDENT.test(ns)) throw new Error(target + ' --' + kind + ' needs the application namespace as a C# name, e.g. ' + target + ' Runly');
  const plan = templateFiles(target + '/' + kind).map((n) => ({
    to: path.join(root, 'teknesyum-ui', target, n),
    text: fill(template(target + '/' + kind + '/' + n), { AD: ns }),
    crlf: true,
  }));
  plan.note = kind === 'wpf' ? wpfLinkNote(target) : linkNote(target);
  return plan;
}

function wpfLinkNote(target) {
  return [
    'link into the app .csproj (paths relative to it):',
    '  <Compile Include="../teknesyum-ui/' + target + '/*.cs" Link="Kabuk/%(Filename)%(Extension)" />',
    'colours and sizes come from the app Theme.xaml resource keys; no raw colour is written in the file',
  ].join('\n');
}

const TEMA_FILES = {
  avalonia: ['avalonia/Temalar.cs', 'avalonia/TemaSecici.axaml', 'avalonia/TemaSecici.axaml.cs', 'ortak/TemaHesap.cs'],
  wpf: ['wpf/Temalar.cs', 'wpf/TemaSecici.cs', 'ortak/TemaHesap.cs'],
};

function temaShell(root, kind, ns, tema, o) {
  if (!ns || !IDENT.test(ns)) throw new Error('temalar --' + kind + ' needs the application namespace as a C# name, e.g. temalar Runly --' + kind);
  const plan = TEMA_FILES[kind].map((n) => ({
    to: path.join(root, 'teknesyum-ui', 'temalar', path.basename(n)),
    text: fill(template('temalar/' + n), { AD: ns }),
    crlf: true,
  }));
  plan.push({ to: tema.projeListesi(root), text: tema.ortakMetin(o.liste) });
  const dir = '../teknesyum-ui/temalar';
  plan.note = [
    '  themes.json: ' + o.liste.length + ' theme(s) from ' + (o.kaynak === 'raf' ? 'the private shelf' : 'the plugin') + '; the first one is the standard look',
    'link into the app .csproj (paths relative to it):',
    kind === 'avalonia' ? '  <AvaloniaXaml Include="' + dir + '/*.axaml" Link="Kabuk/%(Filename)%(Extension)" />' : null,
    '  <Compile Include="' + dir + '/*.cs" Link="Kabuk/%(Filename)%(Extension)" />',
    '  <EmbeddedResource Include="' + dir + '/themes.json" LogicalName="themes.json" />',
    'at start-up, after the theme resources load: Temalar.Baslat(); settings page: new TemaSecici(); from code: Temalar.Uygula(id)',
    kind === 'wpf'
      ? 'WPF freezes brushes: your own XAML reads theme brushes with {DynamicResource Renk1}, not StaticResource; regenerate Theme.xaml and copy the new States.xaml, Forms.xaml, Signature.xaml'
      : 'Avalonia: brushes change in place, {StaticResource Renk1} keeps working; a colour written as a literal does not follow the theme',
  ].filter(Boolean).join('\n');
  return plan;
}

const BILDIRIM_FILES = {
  react: ['react/bildirim.ts', 'react/BizeUlasin.tsx', 'react/bizeulasin.css', 'react/bildirim-anahtar.mjs'],
  avalonia: ['ortak/Bildirim.cs', 'ortak/BildirimAnahtar.targets', 'avalonia/BizeUlasin.axaml', 'avalonia/BizeUlasin.axaml.cs', 'avalonia/Goruntu.cs'],
  wpf: ['ortak/Bildirim.cs', 'ortak/BildirimAnahtar.targets', 'wpf/BizeUlasin.cs', 'wpf/Goruntu.cs'],
};
const DEPO = /^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9._-]+$/;

function bildirimDepo(args) {
  const given = flag(args, 'depo');
  if (given) {
    if (!DEPO.test(given)) throw new Error('bildirim --depo needs owner/repo, e.g. --depo acme/feedback');
    return given;
  }
  const book = raf.oku('bildirim');
  const m = book ? /repos\/([A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9._-]+)\/issues/.exec(book) : null;
  if (!m) throw new Error('bildirim: the shelf book bildirim.md names no feedback repository; pass --depo owner/repo');
  return m[1];
}

function bildirim(root, args, name) {
  const kind = args.includes('--wpf') ? 'wpf' : args.includes('--react') ? 'react' : isAvalonia(root, args, 'react') ? 'avalonia' : 'react';
  if (kind !== 'react' && (!name || !IDENT.test(name))) {
    throw new Error('bildirim --' + kind + ' needs the application namespace as a C# name, e.g. bildirim Runly --' + kind);
  }
  const depo = bildirimDepo(args);
  const plan = BILDIRIM_FILES[kind].map((n) => ({
    to: path.join(root, 'teknesyum-ui', 'bildirim', path.basename(n)),
    text: fill(template('bildirim/' + n), { AD: name, DEPO: depo }),
    crlf: kind !== 'react',
  }));
  const dir = '../teknesyum-ui/bildirim';
  if (kind === 'react') {
    plan.push({ to: path.join(root, 'teknesyum-ui', 'bildirim', '.gitignore'), text: 'bildirim.anahtar.ts\n' });
    plan.note = [
      '  feedback goes to ' + depo + ' as an issue; the page never opens a public issue link',
      'package.json, before every build: "prebuild": "node teknesyum-ui/bildirim/bildirim-anahtar.mjs" (stops without TEKNESYUM_BILDIRIM_KEY)',
      "settings or help page: import { ANAHTAR } from './bildirim.anahtar'; <BizeUlasin app=\"Runly\" version={version} anahtar={ANAHTAR} />",
      'bildirim.anahtar.ts is generated and git-ignored; never commit it, never log the key',
    ].join('\n');
    return plan;
  }
  plan.note = [
    '  feedback goes to ' + depo + ' as an issue; the app never opens a public issue link',
    'link into the app .csproj (paths relative to it):',
    kind === 'avalonia' ? '  <AvaloniaXaml Include="' + dir + '/*.axaml" Link="Kabuk/%(Filename)%(Extension)" />' : null,
    '  <Compile Include="' + dir + '/*.cs" Link="Kabuk/%(Filename)%(Extension)" />',
    '  <Import Project="' + dir + '/BildirimAnahtar.targets" />  (after the item groups; the build stops without TEKNESYUM_BILDIRIM_KEY)',
    'settings or help page: new BizeUlasin { Uygulama = "Runly", Surum = surum }',
    kind === 'avalonia' ? 'Avalonia: the JPEG is made with SkiaSharp, which Avalonia.Skia already brings' : 'WPF: the JPEG is made with the built-in JpegBitmapEncoder, no package needed',
  ].filter(Boolean).join('\n');
  return plan;
}

function kurAll(root, args, name) {
  const plan = kur(root, args, name);
  if (!args.includes('--avalonia')) return plan;
  const shell = avaloniaShell(root, 'kur', flag(args, 'ns') || name);
  const all = plan.concat(shell);
  all.note = shell.note;
  return all;
}

function copies(root, dir, names) {
  return names.map((n) => ({ to: path.join(root, 'teknesyum-ui', dir, n), text: template(dir + '/' + n) }));
}

const TARGETS = {
  kur: (root, args, name) => kurAll(root, args, name),
  ustcubuk: (root, args, name) =>
    isAvalonia(root, args, 'react')
      ? avaloniaShell(root, 'ustcubuk', name)
      : copies(root, 'ustcubuk', ['react/TitleBar.tsx', 'react/ScaleSwitch.tsx', 'react/titlebar.css']).map((f) => ({
          ...f,
          to: f.to.replace(path.sep + 'react' + path.sep, path.sep),
        })),
  denetim: (root, args, name) => denetim(root, args, name),
  temalar: (root, args, name) => {
    const tema = require('./tema');
    const o = tema.ortakListe(tema.projeTokenlari(root));
    const kind = args.includes('--wpf') ? 'wpf' : args.includes('--react') ? 'react' : isAvalonia(root, args, 'react') ? 'avalonia' : 'react';
    if (kind !== 'react') return temaShell(root, kind, name, tema, o);
    const plan = copies(root, 'temalar', ['react/theme.ts', 'react/ThemePicker.tsx', 'react/themepicker.css']).map((f) => ({
      ...f,
      to: f.to.replace(path.sep + 'react' + path.sep, path.sep),
    }));
    plan.push({ to: tema.projeListesi(root), text: tema.ortakMetin(o.liste) });
    plan.note = '  themes.json: ' + o.liste.length + ' theme(s) from ' + (o.kaynak === 'raf' ? 'the private shelf' : 'the plugin') + '; the first one is the standard look\n' +
      '  entry file, before render: applyStoredTheme(); settings: <ThemePicker value={id} onChange={(id) => applyTheme(id)} />';
    return plan;
  },
  bildirim: (root, args, name) => bildirim(root, args, name),
  rehber: (root, args, name) => {
    const html = args.includes('--html');
    const kabuk = args.includes('--wpf') ? 'wpf' : !html && isAvalonia(root, args, 'react') ? 'avalonia' : null;
    if (kabuk) return avaloniaShell(root, 'rehber', name, kabuk);
    const names = html ? ['html/rehber.js', 'html/rehber.css'] : ['react/Rehber.tsx', 'react/rehber.css'];
    const plan = copies(root, 'rehber', names).map((f) => ({ ...f, to: f.to.replace(/[\\/](?:react|html)[\\/]/, path.sep) }));
    const keep = '\n  ayar is { oku, yaz }; keep yardimGoruldu in it so the band never comes back';
    plan.note = html
      ? '  mountRehber({ yardim: [[selector, title, text]], bolum, simdi, calisiyor, ayar }); yol(el, ayar) after each step; ilkBasis and devamBari for the flow' + keep
      : '  <Rehber yardim={[[selector, title, text]]} bolum={...} simdi={...} ayar={ayar} /> once at the root; yol(el, ayar) after each step; <RehberDevam /> after the first result' + keep;
    return plan;
  },
  desenler: (root, args, name) => {
    const kabuk = args.includes('--wpf') ? 'wpf' : args.includes('--avalonia') ? 'avalonia' : null;
    return kabuk ? avaloniaShell(root, 'desenler', name, kabuk) : copies(root, 'desenler', ['desenler.css', 'desenler.ts']);
  },
  hareket: (root, args, name) => {
    if (args.includes('--rust')) {
      const outDir = flag(args, 'out');
      const target = outDir ? path.resolve(root, outDir, 'yay.rs') : path.join(root, 'teknesyum-ui', 'hareket', 'yay.rs');
      const plan = [{ to: target, text: template('hareket/rust/yay.rs') }];
      plan.note = '  let mut y = Yay::new(YayAyarlari::HAREKET, 0.0); y.hedef_ver(target); y.ilerle(dt_sn);';
      return plan;
    }
    const kabuk = args.includes('--wpf') ? 'wpf' : args.includes('--avalonia') ? 'avalonia' : null;
    if (kabuk) {
      const plan = avaloniaShell(root, 'hareket', name, kabuk);
      plan.note += '\nanimate with new Yay(YayAyarlari.Kontrol, (x, v) => ...); y.Git(target) again mid-flight keeps the speed; Yay.AzHareket (Avalonia) reads the reduced-motion setting';
      return plan;
    }
    const plan = copies(root, 'hareket', ['yay.ts']);
    plan.note = '  const y = yay({ ayar: yayJeton("kontrol"), guncelle: (x) => el.style.setProperty("--x", x + "px") }); y.git(target) again mid-flight keeps the speed; prefers-reduced-motion snaps';
    return plan;
  },
  ilerleme: (root, args) => {
    const names = ['react/ProgressBar.tsx', 'react/progressbar.css'];
    if (args.includes('--electron')) names.push('electron/work.ts', 'electron/fstree.ts');
    if (args.includes('--tauri')) names.push('tauri/setup.rs');
    return copies(root, 'ilerleme', names).map((f) => ({ ...f, to: f.to.replace(/[\\/](?:react|electron|tauri)[\\/]/, path.sep) }));
  },
  durum: (root, args, name) => {
    const kind = args.includes('--avalonia') ? 'avalonia' : args.includes('--react') ? 'react' : args.includes('--electron') ? 'electron' : hasAxaml(root, 0) ? 'avalonia' : 'electron';
    if (kind === 'avalonia') return avaloniaShell(root, 'durum', name);
    const names =
      kind === 'react'
        ? ['react/UpdateBadge.tsx', 'react/UpdatePanel.tsx', 'react/update.css']
        : ['electron/sync.js', 'electron/preload.js', 'electron/badge.js', 'electron/badge.css'];
    return copies(root, 'durum', names).map((f) => ({ ...f, to: f.to.replace(path.sep + kind + path.sep, path.sep) }));
  },
};

function emit(root, plan) {
  let written = 0;
  const lines = [];
  for (const f of plan) {
    const rel = path.relative(root, f.to).replace(/\\/g, '/');
    if (fs.existsSync(f.to)) {
      lines.push('kept   ' + rel + ' (exists)');
      continue;
    }
    let text = f.text.replace(/\r?\n/g, f.crlf ? '\r\n' : '\n');
    if (f.bom) text = BOM + text;
    fs.mkdirSync(path.dirname(f.to), { recursive: true });
    fs.writeFileSync(f.to, text, 'utf8');
    lines.push('wrote  ' + rel);
    written += 1;
  }
  lines.push(written + ' file(s) written, ' + (plan.length - written) + ' kept');
  return lines.join('\n');
}

const BOOKS = { kur: 'guncelleme-paneli', durum: 'guncelleme-paneli', ustcubuk: 'ui-duzeni', temalar: 'temalar', bildirim: 'bildirim', rehber: 'ui-duzeni', desenler: 'ui-duzeni', hareket: 'ui-duzeni' };

function shelfNote(target) {
  const book = BOOKS[target];
  if (!book) return '';
  if (!raf.var()) return 'shelf missing at ' + raf.dir() + ' - the written standard is not on this machine';
  if (raf.oku(book) === null) return 'shelf has no ' + book + '.md - write the standard there before editing the panel';
  return 'shelf: node <plugin>/scripts/raf.js ' + book + ' - follow it before editing the generated files';
}

function main(argv) {
  const args = argv.slice(2);
  if (!args.length || args.includes('--help') || args.includes('-h')) {
    process.stdout.write(HELP + '\n');
    return args.length ? 0 : 2;
  }
  const [target, name] = positional(args);
  if (!TARGETS[target]) {
    process.stderr.write('unknown target: ' + target + '; pick from ' + Object.keys(TARGETS).join(', ') + '\n');
    return 2;
  }
  const root = path.resolve(flag(args, 'project') || process.cwd());
  let plan;
  try {
    plan = TARGETS[target](root, args, name);
  } catch (e) {
    process.stderr.write(e.message + '\n');
    return 2;
  }
  process.stdout.write(emit(root, plan) + '\n');
  if (plan.note) process.stdout.write(plan.note + '\n');
  process.stdout.write(shelfNote(target) + '\n');
  return 0;
}

process.exitCode = main(process.argv);

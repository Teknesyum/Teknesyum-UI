'use strict';

const fs = require('fs');
const path = require('path');
const L = require('./lib');

const OUTPUTS = ['theme.css', 'Theme.xaml', 'Theme.axaml', 'Palette.cs', 'tema.rs'];
const HEX = /#[0-9a-fA-F]{3,8}\b/g;

function tokenColours(value, out) {
  const found = out || new Set();
  if (typeof value === 'string') {
    for (const m of value.matchAll(HEX)) found.add(normalise(m[0]));
  } else if (Array.isArray(value)) {
    for (const v of value) tokenColours(v, found);
  } else if (value && typeof value === 'object') {
    for (const v of Object.values(value)) tokenColours(v, found);
  }
  return found;
}

function normalise(hex) {
  let h = hex.toLowerCase().slice(1);
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  if (h.length === 4) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  if (h.length === 8) h = h.slice(2);
  return '#' + h;
}

function rgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mixOf(target, a, b) {
  const t = rgb(target);
  const x = rgb(a);
  const y = rgb(b);
  let span = 0;
  let axis = 0;
  for (let i = 0; i < 3; i++) {
    const d = Math.abs(y[i] - x[i]);
    if (d > span) {
      span = d;
      axis = i;
    }
  }
  if (span === 0) return false;
  const ratio = (t[axis] - x[axis]) / (y[axis] - x[axis]);
  if (ratio < -0.01 || ratio > 1.01) return false;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(x[i] + (y[i] - x[i]) * ratio - t[i]) > 1) return false;
  }
  return true;
}

function derivable(hex, palette) {
  if (palette.has(hex)) return true;
  const list = [...palette];
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) if (mixOf(hex, list[i], list[j])) return true;
  return false;
}

module.exports = function generate() {
  const out = L.tmp('tkui-gen-');
  const tokensFile = path.join(L.ASSETS, 'theme.tokens.json');
  const r = L.node(L.GENERATE, [tokensFile, out], { env: L.cleanEnv() });
  L.ok('generate.js exits 0', r.status === 0, r.stderr || r.stdout);

  const written = fs.readdirSync(out).sort();
  L.ok('generate.js writes the theme files and both label files', written.length === 7 && written.includes('labels.tr.json') && written.includes('labels.en.json'), written.join(' '));
  L.ok('generate.js writes the expected five names', OUTPUTS.every((n) => written.includes(n)), written.join(' '));

  const palette = tokenColours(L.readJson(tokensFile));
  L.ok('the token file carries a palette', palette.size > 0, palette.size + ' colours');

  for (const name of OUTPUTS) {
    const file = path.join(out, name);
    if (!fs.existsSync(file)) {
      L.ok(name + ' has no colour outside the token file', false, 'not generated');
      continue;
    }
    const text = fs.readFileSync(file, 'utf8');
    const stray = new Set();
    for (const m of text.matchAll(HEX)) {
      const hex = normalise(m[0]);
      if (!derivable(hex, palette)) stray.add(m[0]);
    }
    L.ok(name + ' has no colour outside the token file', stray.size === 0, [...stray].slice(0, 5).join(' '));
  }

  const cssFile = path.join(out, 'theme.css');
  const css = fs.existsSync(cssFile) ? fs.readFileSync(cssFile, 'utf8') : '';
  const reduced = (/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}/.exec(css) || [''])[0];
  L.ok('theme.css carries a reduced-motion block', reduced.length > 0);
  L.ok('reduced motion never clears transform', !/transform\s*:\s*none/.test(reduced), reduced);
  L.ok(
    'reduced motion stops animation by duration and repeat',
    /animation-duration:\s*0\.01ms !important/.test(reduced) &&
      /animation-iteration-count:\s*1 !important/.test(reduced),
    reduced
  );
  const xmlFiles = ['Theme.xaml', 'Theme.axaml']
    .map((n) => path.join(out, n))
    .concat(fs.readdirSync(L.ASSETS).filter((n) => /\.a?xaml$/.test(n)).map((n) => path.join(L.ASSETS, n)));
  for (const file of xmlFiles) {
    const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    const bad = [...text.matchAll(/<!--([\s\S]*?)-->/g)].map((m) => m[1]).filter((b) => b.includes('--') || b.endsWith('-'));
    L.ok(path.basename(file) + ' has no double hyphen inside an XML comment', text.length > 0 && bad.length === 0, bad.slice(0, 2).join(' | '));
  }
  const read = (n) => (fs.existsSync(path.join(out, n)) ? fs.readFileSync(path.join(out, n), 'utf8') : '');
  const axaml = read('Theme.axaml');
  const xaml = read('Theme.xaml');
  const primaryAx = (/<ControlTheme x:Key="PrimaryButton"[\s\S]*?<\/ControlTheme>/.exec(axaml) || [''])[0];
  L.ok('Avalonia PrimaryButton sets FontSize2', primaryAx.includes('<Setter Property="FontSize" Value="{StaticResource FontSize2}"/>'));
  L.ok('Avalonia DangerButton builds on PrimaryButton', /<ControlTheme x:Key="DangerButton" TargetType="Button" BasedOn="\{StaticResource PrimaryButton\}">/.test(axaml));
  const windowAx = (/<Style Selector=":is\(Window\)">[\s\S]*?<\/Style>/.exec(axaml) || [''])[0];
  L.ok(
    'Avalonia windows get FontSans and FontSize2 at the root',
    windowAx.includes('Value="{StaticResource FontSans}"') && windowAx.includes('Value="{StaticResource FontSize2}"'),
    windowAx
  );
  const primaryX = (/<Style x:Key="PrimaryButton"[\s\S]*?<\/Style>/.exec(xaml) || [''])[0];
  L.ok('WPF PrimaryButton sets FontSize2', primaryX.includes('<Setter Property="FontSize" Value="{StaticResource FontSize2}"/>'));
  L.ok('WPF DangerButton builds on PrimaryButton', /<Style x:Key="DangerButton" TargetType="Button" BasedOn="\{StaticResource PrimaryButton\}">/.test(xaml));
  const windowX = (/<Style x:Key="TkWindow" TargetType="Window">[\s\S]*?<\/Style>/.exec(xaml) || [''])[0];
  L.ok(
    'WPF TkWindow carries FontSans and FontSize2',
    windowX.includes('Value="{StaticResource FontSans}"') && windowX.includes('Value="{StaticResource FontSize2}"'),
    windowX
  );
  const shipped = fs.readFileSync(path.join(L.ASSETS, 'theme.css'), 'utf8');
  L.ok('the shipped theme.css matches the generator', shipped.replace(/\r\n/g, '\n') === css.replace(/\r\n/g, '\n'));
};

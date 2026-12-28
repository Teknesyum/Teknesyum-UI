'use strict';

const path = require('path');
const L = require('./lib');

const Y = () => require(path.join(L.UI, 'templates', 'hareket', 'yay.ts'));

function rk4(a, hedef, ms, x0, v0) {
  const w = (2 * Math.PI) / (a.tepki / 1000);
  const z = a.sonum;
  const f = (x, v) => [v, -w * w * (x - hedef) - 2 * z * w * v];
  let x = x0;
  let v = v0;
  const h = 0.0001;
  for (let t = 0; t < ms / 1000 - 1e-12; t += h) {
    const [k1x, k1v] = f(x, v);
    const [k2x, k2v] = f(x + (h / 2) * k1x, v + (h / 2) * k1v);
    const [k3x, k3v] = f(x + (h / 2) * k2x, v + (h / 2) * k2v);
    const [k4x, k4v] = f(x + h * k3x, v + h * k3v);
    x += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  }
  return { x, v };
}

function yurut(Y, a, ms, kare, d0, hedef) {
  let d = d0;
  for (let t = 0; t < ms; t += kare) d = Y.yayAdim(d, hedef, Math.min(kare, ms - t), a);
  return d;
}

function oturma(Y, a, kare) {
  let d = { x: 0, v: 0 };
  let tepe = 0;
  for (let t = 0; t < 4000; t += kare) {
    d = Y.yayAdim(d, 1, kare, a);
    tepe = Math.max(tepe, d.x);
    if (Y.yayDurdu(d, 1, a)) return { ms: t + kare, asim: Math.max(0, tepe - 1) };
  }
  return { ms: Infinity, asim: tepe - 1 };
}

function bezier(x1, y1, x2, y2) {
  const kx = (t) => 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3;
  const ky = (t) => 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  return (x) => {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2;
      if (kx(m) < x) lo = m;
      else hi = m;
    }
    return ky((lo + hi) / 2);
  };
}

function cssTersleme(sure, yarida) {
  const e = bezier(0.2, 0, 0, 1);
  const dt = 0.5;
  const hiz = (t0, a, b, p) => {
    const f = (t) => a + (b - a) * e(Math.min(Math.max(t / sure, 0), 1));
    return (f(p + dt) - f(p)) / (dt / 1000);
  };
  const once = hiz(0, 0, 1, yarida);
  const konum = 0 + 1 * e(yarida / sure);
  const sonra = hiz(0, konum, 0, 0);
  return { once, sonra, sicrama: Math.abs(sonra - -once) };
}

function olc() {
  const Yy = Y();
  const kontrol = Yy.YAY_KONTROL;
  const hareket = Yy.YAY_HAREKET;
  const rows = {};
  for (const [ad, a] of [['kontrol', kontrol], ['hareket', hareket]]) {
    rows[ad] = { oturma60: oturma(Yy, a, 1000 / 60), oturma144: oturma(Yy, a, 1000 / 144), oturma1: oturma(Yy, a, 1) };
  }
  const bir = yurut(Yy, hareket, 300, 300, { x: 0, v: 0 }, 1);
  const cok = yurut(Yy, hareket, 300, 1, { x: 0, v: 0 }, 1);
  const k60 = yurut(Yy, hareket, 300, 1000 / 60, { x: 0, v: 0 }, 1);
  const referans = rk4(hareket, 1, 300, 0, 0);
  const referansV = rk4(hareket, 1, 120, 0.4, 3);
  const tek = Yy.yayAdim({ x: 0.4, v: 3 }, 1, 120, hareket);
  const ters = (() => {
    let d = { x: 0, v: 0 };
    for (let t = 0; t < 70; t += 1) d = Yy.yayAdim(d, 1, 1, kontrol);
    const oncekiHiz = d.v;
    const sonrakiHiz = Yy.yayAdim(d, 0, 0.001, kontrol).v;
    return { konum: d.x, oncekiHiz, sonrakiHiz, sicrama: Math.abs(sonrakiHiz - oncekiHiz) };
  })();
  const css = cssTersleme(240, 70);
  return { rows, bir, cok, k60, referans, referansV, tek, ters, css };
}

module.exports = function yay() {
  const Yy = Y();
  const m = olc();
  L.ok('one 300 ms step equals 300 one-millisecond steps (frame rate independent)', Math.abs(m.bir.x - m.cok.x) < 1e-9 && Math.abs(m.bir.v - m.cok.v) < 1e-7);
  L.ok('a 60 fps run lands on the same place as one big step', Math.abs(m.bir.x - m.k60.x) < 1e-9);
  L.ok('the closed form matches a fine RK4 integration of the same spring', Math.abs(m.bir.x - m.referans.x) < 1e-4 && Math.abs(m.bir.v - m.referans.v) < 1e-3);
  L.ok('the closed form matches RK4 when it starts with a speed', Math.abs(m.tek.x - m.referansV.x) < 1e-4 && Math.abs(m.tek.v - m.referansV.v) < 1e-3);
  L.ok('the control spring (damping 1) never passes its target', m.rows.kontrol.oturma60.asim < 1e-9);
  L.ok('the move spring (damping 0.85) passes its target by under 1.5 percent', m.rows.hareket.oturma60.asim > 0 && m.rows.hareket.oturma60.asim < 0.015);
  L.ok('the control spring settles within 700 ms at any frame rate', [m.rows.kontrol.oturma60.ms, m.rows.kontrol.oturma144.ms, m.rows.kontrol.oturma1.ms].every((n) => n <= 700));
  L.ok('the move spring settles within 1100 ms at any frame rate', [m.rows.hareket.oturma60.ms, m.rows.hareket.oturma144.ms, m.rows.hareket.oturma1.ms].every((n) => n <= 1100));
  L.ok('reversing mid flight keeps the speed (no jump)', m.ters.sicrama < 0.01 * Math.abs(m.ters.oncekiHiz));
  L.ok('a fixed time CSS transition reversed at the same moment jumps in speed', m.css.sicrama > 1);
  L.ok('a zero response snaps to the target', Yy.yayAdim({ x: 0, v: 5 }, 1, 16, { tepki: 0, sonum: 1, esik: 0.001 }).x === 1);
  L.ok('an over damped spring (2) settles without passing the target', (() => {
    let d = { x: 0, v: 0 };
    const a = { tepki: 280, sonum: 2, esik: 0.001 };
    for (let t = 0; t < 4000; t++) {
      d = Yy.yayAdim(d, 1, 1, a);
      if (d.x > 1 + 1e-9) return false;
    }
    return Math.abs(d.x - 1) < 1e-3;
  })());
  const fs = require('fs');
  const tmp = L.tmp('tkui-yay-rust-');
  const sr = L.node(path.join(L.UI, 'scripts', 'scaffold.js'), ['hareket', '--rust', '--project', tmp], { env: L.cleanEnv() });
  const rustYay = path.join(tmp, 'teknesyum-ui', 'hareket', 'yay.rs');
  L.ok('scaffold.js hareket --rust writes yay.rs', sr.status === 0 && fs.existsSync(rustYay), sr.stderr || sr.stdout);
};

if (require.main === module) {
  const m = olc();
  const f = (n) => (Number.isFinite(n) ? n.toFixed(0) : 'yok');
  const lines = [
    '| Yay | Tepki | Sönüm | Oturma 60 fps | Oturma 144 fps | Oturma 1 ms | Aşım |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...['kontrol', 'hareket'].map((ad) => {
      const a = Y()[ad === 'kontrol' ? 'YAY_KONTROL' : 'YAY_HAREKET'];
      const r = m.rows[ad];
      return '| ' + ad + ' | ' + a.tepki + ' ms | ' + a.sonum + ' | ' + f(r.oturma60.ms) + ' ms | ' + f(r.oturma144.ms) + ' ms | ' + f(r.oturma1.ms) + ' ms | %' + (r.oturma60.asim * 100).toFixed(2) + ' |';
    }),
    '',
    'Kapalı form ile RK4 farkı (300 ms, hareket yayı): konum ' + Math.abs(m.bir.x - m.referans.x).toExponential(2) + ', hız ' + Math.abs(m.bir.v - m.referans.v).toExponential(2),
    'Kare hızı farkı (1 adım ile 300 adım): ' + Math.abs(m.bir.x - m.cok.x).toExponential(2),
    'Yarıda ters çevirme, yay: hız atlaması ' + m.ters.sicrama.toExponential(2) + ' (hız ' + m.ters.oncekiHiz.toFixed(3) + '/sn)',
    'Yarıda ters çevirme, CSS 240 ms ease: hız atlaması ' + m.css.sicrama.toFixed(3) + '/sn (önce ' + m.css.once.toFixed(3) + ', sonra ' + m.css.sonra.toFixed(3) + ')',
  ];
  process.stdout.write(lines.join('\n') + '\n');
}

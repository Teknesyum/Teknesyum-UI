'use strict';

const CODE = ['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx'];
const NO_TEXT = /(?:a[cç][iı]klama\s+(?:yok|bulunamad[iı])|no\s+description|description\s+not\s+found|n\/a\b)/i;
const NOW_LINE = /(['"`])\s*(?:[ŞS]imdi|Now)\s*:\s*([^'"`\n]*)\1/g;
const ACTION = /(?:\bbas|tıkl|tikl|seç|sec\b|gir\b|girin|bekle|yaz|\baç|\bac\b|kapat|ekle|kaydet|başlat|baslat|sürükle|surukle|işaretle|isaretle|üret|uret|\bgit\b|devam|onayla|doldur|yenile|düzelt|duzelt|\bsil\b|yükle|yukle|indir|\bpress|click|select|choose|enter|wait|type|open|close|add|save|start|drag|mark|continue|fill|refresh|fix|delete|upload|download|go to)/i;
const BAND = /(?:ipucu-?bar|rehber-?bant|tk-rehber-bant|rehberBant)/i;
const FLAG = /(?:yardimGoruldu|rehberGoruldu)/;

module.exports = {
  id: 'rehber',

  lineRules: [
    {
      id: 'aciklama-yok',
      severity: 'error',
      exts: CODE,
      test(line) {
        if (NO_TEXT.test(line))
          return 'A "no description" fallback string: an unmatched area must fall back to the description of the open section, never to an empty answer.';
        return null;
      },
    },
  ],

  fileRules: [
    {
      id: 'simdi-durum',
      severity: 'error',
      exts: CODE,
      check(file, text) {
        const out = [];
        for (const m of text.matchAll(NOW_LINE)) {
          if (!m[2].trim() || ACTION.test(m[2])) continue;
          out.push({
            line: text.slice(0, m.index).split('\n').length,
            message: 'The "Şimdi:" line reports a state and names no action: say what to do in the open section (which control, which click).',
          });
        }
        return out;
      },
    },
  ],

  projectRules: [
    {
      id: 'bant-kapanmaz',
      severity: 'error',
      check(ctx) {
        const code = ctx.files.filter((f) => CODE.includes(f.ext) || f.ext === '.css');
        const band = code.find((f) => BAND.test(f.text));
        if (!band) return [];
        if (code.some((f) => FLAG.test(f.text))) return [];
        return [
          {
            file: band.rel,
            line: 1,
            message: 'The first-run band has no persisted dismiss flag: save yardimGoruldu when the guide is used once, and never show the band again.',
          },
        ];
      },
    },
  ],
};

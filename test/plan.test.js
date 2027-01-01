// node test/plan.test.js – prüft den Planer mit vielen Zufallsreisen
const P = require('../plan.js'), A = require('assert'); let s = 7; const z = () => (s = s * 16807 % 2147483647) / 2147483647;
const K = ['strand','natur','aussicht','kultur','aktiv','essen','cafe','shop','nacht','well'];
const tage = n => Array.from({ length: n }, (_, i) => { const d = new Date(Date.UTC(2027, 1, 1 + i)); return d.toISOString().slice(0, 10); });
let t0 = Date.now(), max = 0;
for (let r = 0; r < 250; r++) {
  const n = Math.floor(z() * 70), D = 1 + Math.floor(z() * 24), tempo = 1 + Math.floor(z() * 3), R = z() < .3 ? .6 : .15;
  const o = Array.from({ length: n }, (_, i) => ({ id: i, k: K[Math.floor(z() * 10)], lat: 7.9 + (z() - .5) * R, lon: 98.3 + (z() - .5) * R, oh: z() < .3 ? '10:00-18:00' : '', ins: z() < .05 ? 1 : 0 }));
  const T = tage(D), basis = z() < .5 ? { lat: 7.9, lon: 98.3 } : null, a = Date.now(), e = P.erstelle(o, T, { basis, tempo }); max = Math.max(max, Date.now() - a);
  const alle = T.flatMap(d => e.tage[d].map(h => h.o.id)).concat(e.rest.map(x => x.id)).sort((x, y) => x - y);
  A.deepStrictEqual(alle, o.map(x => x.id), 'jeder Ort genau einmal'); for (const d of T) A(e.tage[d].length <= 5, 'Tag zu voll');
  for (const d of T) if (e.tage[d].some(h => h.o.ins)) A(e.tage[d].filter(h => h.o.k !== 'nacht').length === 1 || e.tage[d].every(h => h.o.ins && h.o.k === 'nacht'), 'Insel nicht allein');
  for (const d of T) for (const x of P.zeiten(e.tage[d], { basis, datum: d }).zeilen) if (x.typ === 'halt') A(x.bis > x.von && x.von >= 540);
  // Einsortieren lässt Bestehendes in Ruhe
  const neu = { id: 999, k: 'kultur', lat: 7.9, lon: 98.31 }, f = P.erstelle([neu], T, { basis, tempo, fest: e.tage });
  for (const d of T) A.deepStrictEqual(f.tage[d].filter(h => h.o.id !== 999), e.tage[d]);
}
A.deepStrictEqual(P.offen('Mo-Fr 09:00-12:00,14:00-18:00; Sa 10:00-14:00; Su off', 0), []); A.strictEqual(P.offen('Apr-Oct 10:00-18:00', 1), null); A.deepStrictEqual(P.offen('18:00-02:00', 1), [[1080, 1560]]); A.strictEqual(P.offen('nach Absprache', 1), null);
console.log('ok', Date.now() - t0, 'ms, längste Planung', max, 'ms');

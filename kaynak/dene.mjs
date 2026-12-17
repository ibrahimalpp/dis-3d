// Model kontrolü: yüzey kapalı mı, yönü doğru mu (hacim +). Diş etinde diş yerleri açık olduğundan açık kenar normaldir.
import { disleriUret, disEtiUret } from './model.js';
const bak = (ad, g) => {
  const k = new Map(); let hac = 0; const P = g.poz;
  for (let i = 0; i < g.ind.length; i += 3) {
    const t = [g.ind[i], g.ind[i + 1], g.ind[i + 2]];
    for (let j = 0; j < 3; j++) { const a = t[j], b = t[(j + 1) % 3]; k.set(a + '_' + b, (k.get(a + '_' + b) || 0) + 1); }
    const [a, b, c] = t.map((x) => [P[3 * x], P[3 * x + 1], P[3 * x + 2]]);
    hac += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  }
  let acik = 0; for (const [e] of k) { const [a, b] = e.split('_'); if (!k.has(b + '_' + a)) acik++; }
  console.log(ad, 'üçgen', g.ind.length / 3, 'açık kenar', acik, 'hacim mm3', hac.toFixed(0));
};
console.time('üretim'); const d = disleriUret(), e = disEtiUret(); console.timeEnd('üretim');
d.forEach((x) => bak(x.no, x)); bak('diş eti', e);

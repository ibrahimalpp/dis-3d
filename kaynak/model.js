// Örnek alt çene. Gerçek hasta taraması değil: her diş bir uzaklık fonksiyonuyla
// tarif edilir, sonra "surface nets" yöntemiyle üçgen yüzeye çevrilir. Birim: mm.

// FDI numarası, ad, genişlik (yakın-uzak), kalınlık (yanak-dil), taç boyu, tür
const DISLER = [
  [1, 'Orta kesici', 5.3, 5.9, 8.8, 'kesici'],
  [2, 'Yan kesici', 5.8, 6.2, 8.9, 'kesici'],
  [3, 'Köpek dişi', 6.8, 7.4, 9.8, 'kopek'],
  [4, 'Birinci küçük azı', 7.0, 7.6, 8.4, 'kucuk'],
  [5, 'İkinci küçük azı', 7.2, 8.2, 8.0, 'kucuk'],
  [6, 'Birinci büyük azı', 11.2, 10.3, 7.4, 'buyuk'],
  [7, 'İkinci büyük azı', 10.6, 10.0, 7.2, 'buyuk'],
];

const yumusakMax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k / 4; };
const kar = (a, b, t) => a + (b - a) * t;
const adim = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const tepe = (x, y, r) => Math.exp(-(x * x + y * y) / (r * r));

// --- diş kavsi ---
const kavisY = (x) => 40 * Math.pow(Math.abs(x) / 25, 3) + 0.012 * x * x;
const KAVIS = (() => {
  const n = []; let s = 0, px = 0, py = 0;
  for (let x = 0; x <= 28; x += 0.02) { const y = kavisY(x); s += Math.hypot(x - px, y - py); n.push([s, x, y]); px = x; py = y; }
  return n;
})();
function kavisNokta(s) {
  let a = 0, b = KAVIS.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (KAVIS[m][0] < s) a = m; else b = m; }
  const [, x0, y0] = KAVIS[a], [, x1, y1] = KAVIS[b], L = Math.hypot(x1 - x0, y1 - y0) || 1;
  return { x: x1, y: y1, tx: (x1 - x0) / L, ty: (y1 - y0) / L };
}

// Dişin kendi ekseninde uzaklık: x yakın-uzak, y yanak(+)-dil(-), z yukarı, boyun z=0
function disAlani([, , w, d, h, tur]) {
  const a = w / 2, b = d / 2;
  return (x, y, z) => {
    const t = z / h;
    let ra, rb, us = 2.5, ust, cy = 0;
    if (tur === 'kesici' || tur === 'kopek') {
      const g = adim(-0.1, 0.8, t);
      ra = a * kar(0.8, 1, g);
      rb = b * (tur === 'kesici' ? kar(0.98, 0.2, Math.pow(Math.max(0, Math.min(1, t)), 0.85)) : kar(1, 0.34, Math.pow(Math.max(0, Math.min(1, t)), 1.15)));
      cy = b * 0.28 * adim(0, 1, t);
      us = kar(2.1, 3, g);
      ust = tur === 'kesici' ? h - 0.05 * x * x : h - 0.52 * Math.sqrt(x * x + 0.35);
    } else {
      const bel = Math.sin(Math.min(1, Math.max(0, (t + 0.35) / 1.25)) * Math.PI);
      ra = a * kar(0.82, 1.02, bel); rb = b * kar(0.8, 1.02, bel);
      us = tur === 'buyuk' ? 3.1 : 2.4;
      if (tur === 'kucuk') {
        ust = h - 1.9 + 2.2 * tepe(x, y - b * 0.42, 2.5) + 1.35 * tepe(x, y + b * 0.52, 2.0)
          + 0.55 * tepe(Math.abs(x) - a * 0.8, y, 1.3) - 0.7 * Math.exp(-((y + b * 0.08) ** 2) / 0.22) * (1 - adim(a * 0.45, a * 0.75, Math.abs(x)));
      } else {
        const ic = 1 - adim(a * 0.62, a * 0.95, Math.abs(x));
        ust = h - 2.1 + 1.9 * tepe(Math.abs(x) - a * 0.47, y - b * 0.5, 2.15) + 2.0 * tepe(Math.abs(x) - a * 0.47, y + b * 0.52, 2.05)
          + 0.6 * tepe(Math.abs(x) - a * 0.85, y, 1.8)
          - 0.75 * Math.exp(-((y + 0.25 * Math.sin(x * 1.1)) ** 2) / 0.2) * ic
          - 0.6 * Math.exp(-((x + 0.12 * y) ** 2) / 0.2) * (1 - adim(b * 0.6, b * 1.0, Math.abs(y)));
      }
    }
    const yy = y - cy;
    const n = Math.pow(Math.pow(Math.abs(x) / ra, us) + Math.pow(Math.abs(yy) / rb, us), 1 / us);
    // Uzaklığı yaklaşık mm'ye çevir
    const L = Math.hypot(x, yy) || 1e-6, yan = n < 1e-4 ? -Math.min(ra, rb) : L - L / n;
    return yumusakMax(yumusakMax(yan, (z - ust) * 0.8, tur === 'kesici' ? 0.7 : 1.5), -z - 3, 1);
  };
}

const YER = [];
for (const yan of [1, -1]) {
  let s = 0;
  for (const d of DISLER) {
    const p = kavisNokta(s + d[2] / 2); s += d[2] * 0.985;
    // Yanak yönü kavsin dışına bakar; x ekseni kavis boyunca
    YER.push({ d, no: (yan > 0 ? 30 : 40) + d[0], taraf: yan > 0 ? 'sol' : 'sağ', x: yan * p.x, y: p.y, tx: yan * p.tx, ty: p.ty, nx: yan * p.ty, ny: -p.tx, s: yan * (s - d[2] * 0.4925) });
  }
}

function disEtiAlani() {
  // Her (x,y) sütunu için kavise uzaklığı ve boyundaki yeri bir kez hesapla
  const hat = [];
  const son = YER[6].s + 8;
  for (let s = -son; s <= son; s += 0.35) { const p = kavisNokta(Math.abs(s)), g = s < 0 ? -1 : 1; hat.push([g * p.x, p.y, s, g * p.ty, -p.tx]); }
  const sinir = YER.map((y) => [y.s, y.d[2] / 2]).sort((a, b) => a[0] - b[0]);
  const bellek = new Map();
  const sutun = (x, y) => {
    const k = x.toFixed(3) + ',' + y.toFixed(3); let r = bellek.get(k); if (r) return r;
    // En yakın yer iki örnek nokta arasındaki doğru parçasında aranır, yoksa yüzey basamaklanır
    let en = 1e9, sec = hat[0];
    for (let i = 1; i < hat.length; i++) {
      const a = hat[i - 1], b = hat[i], ux = b[0] - a[0], uy = b[1] - a[1];
      const t = Math.min(1, Math.max(0, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy)));
      const q = (a[0] + ux * t - x) ** 2 + (a[1] + uy * t - y) ** 2;
      if (q < en) { en = q; sec = a.map((v, j) => kar(v, b[j], t)); }
    }
    const uz = Math.sqrt(en), dis = (x - sec[0]) * sec[3] + (y - sec[1]) * sec[4], s = sec[2];
    let ara = 0.6;
    for (const [c, w] of sinir) { const u = Math.abs(s - c) / w; if (u <= 1.02) { ara = Math.pow((1 - Math.cos(Math.PI * Math.min(1, u))) / 2, 1.6); break; } }
    const arka = adim(8, 30, Math.abs(s));
    const oyuk = ara * (1 - adim(2.2, 6.5, Math.abs(dis)));
    r = { uz, dis, s, arka, ust: 0.15 + 2.1 * oyuk, son: Math.abs(s) - (YER[6].s + 5.5) };
    if (bellek.size > 60000) bellek.clear();
    bellek.set(k, r); return r;
  };
  return (x, y, z) => {
    const c = sutun(x, y);
    const derin = Math.min(1, Math.max(0, (c.ust - z) / 11));
    const en = kar(kar(3.9, 5.6, c.arka), kar(6.4, 7.6, c.arka), Math.pow(derin, 0.6)) + 0.35 * Math.sin(derin * 7);
    const merkez = kar(0, 0.6, derin);
    return yumusakMax(yumusakMax(yumusakMax(Math.abs(c.dis - merkez) * 0.2 + c.uz * 0.8 - en, (z - c.ust) * 0.85, 2.6), c.son, 3), -z - 12, 1.2);
  };
}

// --- yüzey çıkarma ---
function yuzey(f, kutu, adimBoyu) {
  const [x0, y0, z0, x1, y1, z1] = kutu, h = adimBoyu;
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1;
  const V = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) V[I(i, j, k)] = f(x0 + i * h, y0 + j * h, z0 + k * h);
  const no = new Int32Array(nx * ny * nz).fill(-1), poz = [], ind = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, n = 0;
    const v = (a, b, c) => V[I(i + a, j + b, k + c)];
    const kenar = (a, b, c, A, B, C) => { const p = v(a, b, c), q = v(A, B, C); if ((p < 0) !== (q < 0)) { const t = p / (p - q); sx += a + (A - a) * t; sy += b + (B - b) * t; sz += c + (C - c) * t; n++; } };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { kenar(0, a, b, 1, a, b); kenar(a, 0, b, a, 1, b); kenar(a, b, 0, a, b, 1); }
    if (n) { no[I(i, j, k)] = poz.length / 3; poz.push(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h); }
  }
  const dort = (a, b, c, d, ters) => { if (ters) ind.push(a, c, b, a, d, c); else ind.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const p = V[I(i, j, k)] < 0;
    if (p !== V[I(i + 1, j, k)] < 0) dort(no[I(i, j - 1, k - 1)], no[I(i, j, k - 1)], no[I(i, j, k)], no[I(i, j - 1, k)], !p);
    if (p !== V[I(i, j + 1, k)] < 0) dort(no[I(i - 1, j, k - 1)], no[I(i - 1, j, k)], no[I(i, j, k)], no[I(i, j, k - 1)], !p);
    if (p !== V[I(i, j, k + 1)] < 0) dort(no[I(i - 1, j - 1, k)], no[I(i, j - 1, k)], no[I(i, j, k)], no[I(i - 1, j, k)], !p);
  }
  // Normali alanın eğiminden al, yüzey pürüzsüz görünsün
  const nor = new Float32Array(poz.length), e = h * 0.5;
  for (let i = 0; i < poz.length; i += 3) {
    const x = poz[i], y = poz[i + 1], z = poz[i + 2];
    const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), L = Math.hypot(a, b, c) || 1;
    nor[i] = a / L; nor[i + 1] = b / L; nor[i + 2] = c / L;
  }
  return { poz: new Float32Array(poz), nor, ind: new Uint32Array(ind) };
}

export function disleriUret() {
  return YER.map((y) => {
    const alan = disAlani(y.d), w = y.d[2] / 2 + 0.9, b = y.d[3] / 2 + 1.6;
    const g = yuzey(alan, [-w, -b, -4, w, b, y.d[4] + 1], 0.3);
    const aynali = y.tx * y.ny - y.ty * y.nx < 0;
    for (let i = 0; i < g.poz.length; i += 3) {
      const [a, c] = [g.poz[i], g.poz[i + 1]], [p, q] = [g.nor[i], g.nor[i + 1]];
      g.poz[i] = y.x + a * y.tx + c * y.nx; g.poz[i + 1] = y.y + a * y.ty + c * y.ny;
      g.nor[i] = p * y.tx + q * y.nx; g.nor[i + 1] = p * y.ty + q * y.ny;
    }
    if (aynali) for (let i = 0; i < g.ind.length; i += 3) { const t = g.ind[i]; g.ind[i] = g.ind[i + 1]; g.ind[i + 1] = t; }
    return { ...g, no: y.no, ad: y.d[1], taraf: y.taraf, en: y.d[2] };
  });
}

// Diş eti tek parça üretilir; dişlerin içinde kalan üçgenler atılır.
// Dışarıdan görünmezler ama kesitte dişin içinden pembe şerit gibi geçerlerdi.
export function disEtiUret() {
  const g = yuzey(disEtiAlani(), [-36, -9, -13, 36, 56, 5], 0.45);
  const disler = YER.map((y) => ({ ...y, f: disAlani(y.d) })), P = g.poz, icte = new Uint8Array(P.length / 3);
  for (let i = 0; i < icte.length; i++) for (const d of disler) {
    const a = P[3 * i] - d.x, b = P[3 * i + 1] - d.y;
    if (a * a + b * b < 100 && d.f(a * d.tx + b * d.ty, a * d.nx + b * d.ny, P[3 * i + 2]) < -0.15) { icte[i] = 1; break; }
  }
  const ind = [];
  for (let i = 0; i < g.ind.length; i += 3) { const [a, b, c] = [g.ind[i], g.ind[i + 1], g.ind[i + 2]]; if (!(icte[a] && icte[b] && icte[c])) ind.push(a, b, c); }
  return { ...g, ind: new Uint32Array(ind) };
}

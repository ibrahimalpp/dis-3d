// Örnek modeli ornek.bin dosyasına yazar.
// Biçim: uint32 başlık boyu, JSON başlık, sonra her parça için int16 konum (1/500 mm), int8 normal, uint16 üçgen.
import { writeFileSync } from 'node:fs';
import { disleriUret, disEtiUret } from './model.js';
const parcalar = [...disleriUret(), { ...disEtiUret(), no: 0, ad: 'Diş eti' }], govde = []; let yer = 0;
const ekle = (dizi) => { let b = Buffer.from(dizi.buffer, dizi.byteOffset, dizi.byteLength); if (b.length % 4) b = Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]); const o = yer; govde.push(b); yer += b.length; return o; };
const baslik = parcalar.map((p) => ({ no: p.no, ad: p.ad, taraf: p.taraf, en: p.en, n: p.poz.length / 3, u: p.ind.length,
  p: ekle(Int16Array.from(p.poz, (v) => Math.round(v * 500))), q: ekle(Int8Array.from(p.nor, (v) => Math.round(v * 127))), i: ekle(Uint16Array.from(p.ind)) }));
let j = Buffer.from(JSON.stringify(baslik)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]);
const b = Buffer.alloc(4); b.writeUInt32LE(j.length);
const son = Buffer.concat([b, j, ...govde]); writeFileSync(new URL('../ornek.bin', import.meta.url), son); console.log('ornek.bin', (son.length / 1024).toFixed(0), 'KB');

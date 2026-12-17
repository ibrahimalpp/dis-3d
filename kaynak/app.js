import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const $ = (s) => document.querySelector(s);
const tuval = $('#tuval'), bilgi = $('#bilgi'), etiket = $('#etiket');
const sayi = (v, b = 1) => v.toLocaleString('tr-TR', { minimumFractionDigits: b, maximumFractionDigits: b });

let cizici;
try { cizici = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, preserveDrawingBuffer: true }); }
catch { $('#hata').hidden = false; $('#hata').textContent = 'Bu tarayıcı 3D görüntüyü açamıyor. Güncel Chrome, Edge ya da Safari ile dene.'; throw new Error('WebGL yok'); }
cizici.setPixelRatio(Math.min(devicePixelRatio, 2));
cizici.toneMapping = THREE.ACESFilmicToneMapping;
cizici.toneMappingExposure = 1.05;
const sahne = new THREE.Scene();
sahne.background = new THREE.Color('#dfe6e8');
const pm = new THREE.PMREMGenerator(cizici);
sahne.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
sahne.environmentIntensity = 0.55;
const isik = new THREE.DirectionalLight('#fff6ea', 1.9); sahne.add(isik, isik.target);
const kamera = new THREE.PerspectiveCamera(32, 1, 0.5, 5000); kamera.up.set(0, 0, 1);
const kontrol = new OrbitControls(kamera, tuval);
kontrol.enableDamping = true; kontrol.dampingFactor = 0.12; kontrol.zoomToCursor = true;

const duzlem = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
const mDis = { color: '#efe6d3', roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.25 };
const mEt = { color: '#c9787a', roughness: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.4 };
const mTarama = { color: '#d9c7a3', roughness: 0.55 };
const ic = (renk) => new THREE.MeshBasicMaterial({ color: renk, side: THREE.BackSide, toneMapped: false });

let model = null, kutu = new THREE.Box3(), boyut = new THREE.Vector3(), orta = new THREE.Vector3(), secili = null, ornek = true;
let kip = 'dondur', noktalar = [];
const olcu = new THREE.Group(); sahne.add(olcu);

let bekleyen = false;
const ciz = () => { if (!bekleyen) { bekleyen = true; requestAnimationFrame(kare); } };
function kare() {
  bekleyen = false;
  const suruyor = kontrol.update();
  isik.target.position.copy(orta);
  isik.position.copy(kamera.position).add(new THREE.Vector3(-0.35, 0.2, 0.75).multiplyScalar(kamera.position.distanceTo(orta)));
  const g = kamera.position.distanceTo(kontrol.target) * 0.007;
  olcu.children.forEach((o) => { if (o.isMesh) o.scale.setScalar(g); });
  cizici.render(sahne, kamera); etiketYerlestir();
  if (suruyor) ciz();
}
kontrol.addEventListener('change', ciz);

function etiketYerlestir() {
  if (noktalar.length < 2) { etiket.hidden = true; return; }
  const p = noktalar[0].clone().add(noktalar[1]).multiplyScalar(0.5).project(kamera);
  etiket.hidden = p.z > 1;
  etiket.style.transform = `translate(${(p.x + 1) / 2 * tuval.clientWidth}px, ${(1 - p.y) / 2 * tuval.clientHeight}px) translate(-50%, -150%)`;
}

function parca(geo, oz, icRenk, veri) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial(oz)); m.userData = veri; g.add(m);
  const b = new THREE.Mesh(geo, ic(icRenk)); b.raycast = () => {}; g.add(b);
  return g;
}

function goster(yeni, ornekMi) {
  if (model) { sahne.remove(model); model.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
  model = yeni; ornek = ornekMi; secili = null; sahne.add(model);
  kutu.setFromObject(model); kutu.getSize(boyut); kutu.getCenter(orta);
  olcuSil(); $('#dis-eti').closest('label').hidden = !ornek;
  $('#kesit').value = 50; $('#kesit-ac').checked = false; kesitAyarla();
  bak('on', false); anlat();
}

function anlat(metin) {
  if (metin) bilgi.textContent = metin;
  else if (kip === 'olc') bilgi.textContent = noktalar.length === 1 ? 'Şimdi ikinci noktaya dokun.' : 'Ölçmek için modelde iki noktaya dokun.';
  else bilgi.textContent = ornek ? 'Sürükle: döndür. Tekerlek: yakınlaş. Adını görmek için bir dişe dokun.' : 'Sürükle: döndür. Tekerlek: yakınlaş.';
}

const YON = { on: [0, -1, 0.42], ust: [0, -0.001, 1], sag: [-1, -0.12, 0.25], sol: [1, -0.12, 0.25] };
let ucus = 0;
function bak(ad, yumusak = true) {
  const yon = new THREE.Vector3(...YON[ad]).normalize(), dik = Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2));
  // Kutunun sekiz köşesi de görüntüye sığsın
  const sag = new THREE.Vector3().crossVectors(kamera.up, yon).normalize(), yuk = new THREE.Vector3().crossVectors(yon, sag);
  let uzak = 0;
  for (let i = 0; i < 8; i++) {
    const k = new THREE.Vector3(i & 1 ? kutu.max.x : kutu.min.x, i & 2 ? kutu.max.y : kutu.min.y, i & 4 ? kutu.max.z : kutu.min.z).sub(orta);
    uzak = Math.max(uzak, k.dot(yon) + Math.max(Math.abs(k.dot(sag)) / (dik * kamera.aspect), Math.abs(k.dot(yuk)) / dik));
  }
  uzak *= 1.2;
  const R = boyut.length() || 1; kamera.near = R / 200; kamera.far = R * 30; kamera.updateProjectionMatrix();
  kontrol.minDistance = R * 0.08; kontrol.maxDistance = R * 8;
  const hedef = orta.clone().addScaledVector(yon, uzak), t0 = performance.now(), ilk = kamera.position.clone(), ilkH = kontrol.target.clone(), no = ++ucus;
  if (!yumusak || matchMedia('(prefers-reduced-motion: reduce)').matches) { kamera.position.copy(hedef); kontrol.target.copy(orta); kontrol.update(); ciz(); return; }
  const r0 = ilk.distanceTo(ilkH), y0 = ilk.clone().sub(ilkH).normalize();
  (function adim(t) {
    if (no !== ucus) return;
    const a = Math.min(1, Math.max(0, (t - t0) / 450)), e = 1 - (1 - a) ** 3;
    kontrol.target.lerpVectors(ilkH, orta, e);
    const y = y0.clone().lerp(yon, e); if (y.lengthSq() < 1e-4) y.set(0, -0.1, 1);
    kamera.position.copy(kontrol.target).addScaledVector(y.normalize(), r0 + (uzak - r0) * e); ciz();
    if (a < 1) requestAnimationFrame(adim);
  })(t0);
}
kontrol.addEventListener('start', () => { ucus++; });

// --- kesit ---
function kesitAyarla() {
  const acik = $('#kesit-ac').checked, e = $('#eksen').value, v = $('#kesit').value / 100;
  $('#kesit-ayar').hidden = !acik;
  duzlem.normal.set(e === 'x' ? -1 : 0, e === 'y' ? 1 : 0, e === 'z' ? -1 : 0);
  const k = kutu.min[e] + boyut[e] * v; duzlem.constant = e === 'y' ? -k : k;
  cizici.clippingPlanes = acik ? [duzlem] : []; ciz();
}
['kesit-ac', 'eksen', 'kesit'].forEach((i) => $('#' + i).addEventListener('input', kesitAyarla));

// --- dokunma: ölçüm ve diş seçme ---
const isin = new THREE.Raycaster(), kucuk = new THREE.SphereGeometry(1, 20, 14);
function vur(e) {
  const r = tuval.getBoundingClientRect();
  isin.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), kamera);
  return isin.intersectObject(model, true).find((h) => {
    for (let o = h.object; o; o = o.parent) if (!o.visible) return false;
    return !$('#kesit-ac').checked || duzlem.distanceToPoint(h.point) >= 0;
  });
}
function olcuSil() { noktalar = []; olcu.children.forEach((o) => { if (o.isLine) o.geometry.dispose(); o.material.dispose(); }); olcu.clear(); etiket.hidden = true; $('#olcu-sil').hidden = true; ciz(); }
function sec(m) {
  if (secili) secili.material.color.set(mDis.color);
  secili = m && m.userData.no ? m : null;
  if (secili) { secili.material.color.set('#5fb3bd'); const d = secili.userData; anlat(`${d.no} numara: ${d.taraf} alt ${d.ad.toLocaleLowerCase('tr')}, genişliği ${sayi(d.en)} mm`); } else anlat();
  ciz();
}
let bas = null;
tuval.addEventListener('pointerdown', (e) => { bas = e.isPrimary ? [e.clientX, e.clientY] : null; });
tuval.addEventListener('pointerup', (e) => {
  if (!bas || !model || e.button || Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) > 5) return;
  const h = vur(e);
  if (kip !== 'olc') return sec(h?.object);
  if (!h) return;
  if (noktalar.length === 2) olcuSil();
  noktalar.push(h.point.clone());
  const n = new THREE.Mesh(kucuk, new THREE.MeshBasicMaterial({ color: '#0b5560', depthTest: false, toneMapped: false })); n.position.copy(h.point); n.renderOrder = 3; olcu.add(n);
  $('#olcu-sil').hidden = false;
  if (noktalar.length === 2) {
    const c = new THREE.Line(new THREE.BufferGeometry().setFromPoints(noktalar), new THREE.LineBasicMaterial({ color: '#0b5560', depthTest: false, toneMapped: false })); c.renderOrder = 2; olcu.add(c);
    const mm = noktalar[0].distanceTo(noktalar[1]); etiket.textContent = sayi(mm, 2) + ' mm';
    anlat(`İki nokta arası düz çizgi: ${sayi(mm, 2)} mm`);
  } else anlat();
  ciz();
});
function kipSec(k) { kip = k; sec(null); document.querySelectorAll('[data-kip]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.kip === k)); tuval.classList.toggle('olc', k === 'olc'); anlat(); }
document.querySelectorAll('[data-kip]').forEach((b) => b.addEventListener('click', () => kipSec(b.dataset.kip)));
document.querySelectorAll('[data-yon]').forEach((b) => b.addEventListener('click', () => bak(b.dataset.yon)));
$('#olcu-sil').addEventListener('click', () => { olcuSil(); anlat(); });
$('#dis-eti').addEventListener('change', (e) => { model.children.forEach((g) => { if (g.children[0].userData.no === 0) g.visible = e.target.checked; }); ciz(); });
$('#resim').addEventListener('click', () => {
  kare(); tuval.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'dis-modeli.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
});

// --- STL ---
function hata(m) { const h = $('#hata'); h.textContent = m || ''; h.hidden = !m; }
async function dosyaAc(d) {
  if (!d) return; hata();
  if (!/\.stl$/i.test(d.name)) return hata('Sadece .stl dosyası açabiliyorum. Seçtiğin dosya: ' + d.name);
  if (d.size > 200e6) return hata('Dosya 200 MB’tan büyük, tarayıcı kaldırmayabilir.');
  anlat('Dosya okunuyor…');
  try {
    const geo = new STLLoader().parse(await d.arrayBuffer()), p = geo.getAttribute('position');
    if (!p || p.count < 3) throw 0;
    geo.deleteAttribute('color'); geo.computeBoundingBox();
    const b = geo.boundingBox.getSize(new THREE.Vector3());
    if (!Number.isFinite(b.length()) || b.length() === 0) throw 0;
    geo.computeVertexNormals();
    const g = new THREE.Group(); g.add(parca(geo, mTarama, '#a8895a', { no: 0 })); goster(g, false);
    $('#ad').textContent = d.name;
    $('#olculer').textContent = `${sayi(boyut.x)} × ${sayi(boyut.y)} × ${sayi(boyut.z)} mm, ${(p.count / 3).toLocaleString('tr-TR')} üçgen`;
    $('#ornege').hidden = false;
  } catch { anlat(); hata('Bu dosya okunamadı. Bozuk olabilir ya da içi STL değil.'); }
}
$('#dosya').addEventListener('change', (e) => { dosyaAc(e.target.files[0]); e.target.value = ''; });
addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('birak'); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('birak'); });
addEventListener('drop', (e) => { e.preventDefault(); document.body.classList.remove('birak'); dosyaAc(e.dataTransfer.files[0]); });

// --- örnek model ---
async function ornekAc() {
  hata();
  try {
    const y = await fetch('ornek.bin'); if (!y.ok) throw 0;
    const b = await y.arrayBuffer(), boy = new DataView(b).getUint32(0, true), bas = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, boy))), o = 4 + boy;
    const g = new THREE.Group(); let ucgen = 0;
    for (const p of bas) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(b, o + p.p, p.n * 3), (v) => v / 500), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, o + p.q, p.n * 3), 3, true));
      geo.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o + p.i, p.u), 1)); ucgen += p.u / 3;
      g.add(p.no ? parca(geo, mDis, '#d8c08c', p) : parca(geo, mEt, '#a9555a', p));
    }
    goster(g, true); $('#dis-eti').checked = true; $('#ad').textContent = 'Örnek alt çene';
    $('#olculer').textContent = '14 diş, bilgisayarda üretildi. Gerçek hasta taraması değil.'; $('#ornege').hidden = true;
  } catch { hata('Örnek model yüklenemedi. Sayfayı yenile ya da kendi STL dosyanı aç.'); }
}
$('#ornege').addEventListener('click', ornekAc);

new ResizeObserver(() => {
  const w = tuval.clientWidth, h = tuval.clientHeight; if (!w || !h) return;
  cizici.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix(); ciz();
}).observe(tuval);
tuval.width = tuval.clientWidth; kamera.aspect = tuval.clientWidth / tuval.clientHeight || 1;
kipSec('dondur'); ornekAc();

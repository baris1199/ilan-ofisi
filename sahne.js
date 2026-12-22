import * as T from './vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';

/* ---------- yardımcılar ---------- */
const PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), sec = a => a[Math.floor(Math.random() * a.length)];
const karma = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rasgele = t => () => { t = (t + 0x6D2B79F5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
export const istanbulSaati = () => { const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()).split(':').map(Number); return h % 24 + m / 60; };
export const geceMi = () => { const h = istanbulSaati(); return h < 7 || h >= 18; };

/* ---------- yumuşak hatlı şekiller, tek ağda toplanır ---------- */
function kutuKalibi(n) {
  const g = new T.BoxGeometry(1, 1, 1, n, n, n), a = g.attributes.position.array, s = [], y = [], o = (n - 1) / 2;
  for (let i = 0; i < a.length; i += 3) {
    const v = new T.Vector3(); ['x', 'y', 'z'].forEach((k, j) => { const t = a[i + j] * n, sg = t < 0 ? -1 : 1; s.push(sg); v[k] = sg * Math.max(0, (Math.abs(t) - .5) / o); }); v.normalize(); y.push(v.x, v.y, v.z);
  }
  return { s, y, i: [...g.index.array] };
}
const KABA = kutuKalibi(3), INCE = kutuKalibi(5), TOP = new T.SphereGeometry(1, 14, 10), SIL = new T.CylinderGeometry(1, 1, 1, 16);
class Yigin {
  constructor(ince) { this.k = ince ? INCE : KABA; this.p = []; this.n = []; this.c = []; this.i = []; }
  ekle(poz, nor, ind, x, y, z, renk, don) {
    const b = this.p.length / 3, v = new T.Vector3(), e = don && new T.Euler(...don), r = new T.Color(renk);
    for (let i = 0; i < poz.length; i += 3) {
      v.set(poz[i], poz[i + 1], poz[i + 2]); if (e) v.applyEuler(e); this.p.push(v.x + x, v.y + y, v.z + z);
      v.set(nor[i], nor[i + 1], nor[i + 2]); if (e) v.applyEuler(e); this.n.push(v.x, v.y, v.z); this.c.push(r.r, r.g, r.b);
    }
    for (const i of ind) this.i.push(i + b); return this;
  }
  kutu(x, y, z, w, h, d, renk, r = .07, don) {
    r = Math.min(r, w * .49, h * .49, d * .49); const { s, y: q, i } = this.k, b = [w / 2 - r, h / 2 - r, d / 2 - r];
    return this.ekle(s.map((t, j) => t * b[j % 3] + q[j] * r), q, i, x, y, z, renk, don);
  }
  sekil(g, x, y, z, a, b, c, renk, don) {
    const p = g.attributes.position.array, n = g.attributes.normal.array, o = [a, b, c], v = new T.Vector3(), q = [];
    for (let i = 0; i < n.length; i += 3) { v.set(n[i] / a, n[i + 1] / b, n[i + 2] / c).normalize(); q.push(v.x, v.y, v.z); }
    return this.ekle([...p].map((t, i) => t * o[i % 3]), q, g.index.array, x, y, z, renk, don);
  }
  top(x, y, z, a, b, c, renk, don) { return this.sekil(TOP, x, y, z, a, b, c, renk, don); }
  sil(x, y, z, r, h, renk, don) { return this.sekil(SIL, x, y, z, r, h, r, renk, don); }
  ag(mat, golge = true) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = golge; return m;
  }
}
const OYUNCAK = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), ESYAMAT = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78 });
function tabela(yazi, w, h, zemin, renk) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d');
  g.fillStyle = zemin; g.beginPath(); g.roundRect(0, 0, c.width, c.height, c.height * .3); g.fill(); g.fillStyle = renk; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 ${Math.round(c.height * .6)}px ui-rounded,"Arial Rounded MT Bold",system-ui,sans-serif`; g.fillText(yazi, 256, c.height / 2 + 4, 470);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true }));
}

/* ---------- plan: masa sayısı ajan sayısına eşit, oda ona göre uzar ---------- */
const EN = 29, HUC = .5, GX = EN / HUC;
let BOY, GZ, EK, dolu, esya, camlar, isikli, yerler, masalar, tohum, masaSay, jolePoz;
const kapat = (x0, z0, x1, z1) => { for (let i = Math.max(0, Math.floor(x0 / HUC)); i < Math.min(GX, Math.ceil(x1 / HUC)); i++) for (let k = Math.max(0, Math.floor(z0 / HUC)); k < Math.min(GZ, Math.ceil(z1 / HUC)); k++) dolu[k * GX + i] = 1; };
const B = (x, y, z, w, h, d, c, r) => esya.kutu(x, y + h / 2, z, w, h, d, c, r);
const S = (x, y, z, r, h, c) => esya.sil(x, y + h / 2, z, r, h, c);
const O = (x, y, z, a, b, c, renk) => esya.top(x, y, z, a, b, c, renk);
const I = (x, y, z, w, h, d, c, ad, no) => isikli.push({ x, y, z, w, h, d, c, ad, no });
const Y = (tur, x, z, yaw, poz, metin, ek = {}) => { const y = { tur, x, z, yaw, poz, metin, y: 0, kim: null, ...ek }; yerler.push(y); return y; };
const R = ['#ff6b6b', '#ffb52e', '#4d96ff', '#3ecf8e', '#b57bff', '#ff8fc7'];

function bitki(x, z, b = 1, cicek) {
  S(x, 0, z, .3 * b, .46 * b, sec5([R[0], R[1], R[4], '#ffffff'])); S(x, .44 * b, z, .33 * b, .08, '#ffffff');
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; O(x + Math.cos(a) * .28 * b, (.72 + (i % 3) * .2) * b, z + Math.sin(a) * .28 * b, .27 * b, .3 * b, .27 * b, i % 2 ? '#35b56a' : '#58cf7f'); }
  O(x, 1.2 * b, z, .32 * b, .36 * b, .32 * b, '#6fdc8f'); if (cicek) for (let i = 0; i < 6; i++) { const a = i * 1.05; O(x + Math.cos(a) * .42 * b, (.85 + (i % 3) * .24) * b, z + Math.sin(a) * .42 * b, .09, .09, .09, cicek); }
  kapat(x - .3, z - .3, x + .3, z + .3);
}
const sec5 = a => a[Math.floor(tohum() * a.length)];
const sandalye = (x, z, c, y = 1) => { S(x, .36, z, .32, .1, c); S(x, .08, z, .05, .3, '#5b5f7a'); S(x, .02, z, .26, .06, '#5b5f7a'); esya.kutu(x, .82, z - .33 * y, .56, .52, .12, c, .06); };
const tabure = (x, z, c) => { S(x, .34, z, .27, .12, c); S(x, 0, z, .07, .34, '#5b5f7a'); };

const AHSAP = '#a8714b', KOYU = '#5b6072', DOSYA = '#aeb7c4', KOLI = ['#d9a566', '#cf9857', '#e2b478'];
const koltuk = (x, z, c) => { B(x, .08, z, 2.75, .3, 1.2, c, .12); B(x, .1, z - .58, 2.8, .92, .26, c, .12); for (const a of [-1.36, 1.36]) B(x + a, .08, z, .26, .62, 1.24, c, .1); };
const koli = (x, y, z, w, h, d) => { B(x, y, z, w, h, d, sec5(KOLI), .035); B(x, y + h - .012, z, w * .16, .02, d * .98, '#f1dcae', .006); };
// alçak ya da camlı bölme; yönü uçlarından anlaşılır
function bolme(x0, z0, x1, z1, cam) {
  const yatay = x1 - x0 > z1 - z0, b = Math.max(x1 - x0, z1 - z0), x = (x0 + x1) / 2, z = (z0 + z1) / 2, k = (y, h, kal, c) => B(x, y, z, yatay ? b : kal, h, yatay ? kal : b, c, .04);
  if (cam) { k(0, .7, .14, '#d9cfb8'); k(.68, .08, .2, AHSAP); k(2.2, .12, .2, AHSAP); camlar.kutu(x, 1.48, z, yatay ? b : .04, 1.45, yatay ? .04 : b, '#d8f3ff', .01); for (const u of [0, 1]) B(yatay ? x0 + u * b : x, 0, yatay ? z : z0 + u * b, .16, 2.32, .16, AHSAP, .04); }
  else { k(0, .95, .16, '#d9cfb8'); k(.93, .08, .24, AHSAP); }
  kapat(x0 - (yatay ? 0 : .05), z0 - (yatay ? .05 : 0), x1 + (yatay ? 0 : .05), z1 + (yatay ? .05 : 0));
}
function masaKoy(no, x, z, y, c, mudur) {
  const w = mudur ? 2.5 : 2, ust = mudur ? AHSAP : '#e9dfca';
  B(x, .62, z, w, .1, 1, ust, .04); B(x, .1, z + .42 * y, w - .2, .54, .06, mudur ? '#8d5b3a' : DOSYA); for (const a of [-1, 1]) B(x + a * (w / 2 - .22), .02, z, .4, .6, .8, mudur ? '#8d5b3a' : DOSYA, .04);
  B(x, .72, z - .22 * y, .66, .035, .24, '#d8dcef', .015); S(x, .72, z + .24 * y, .16, .03, '#3c4152'); B(x, .8, z + .28 * y, .78, .5, .06, '#3c4152', .03); I(x, 1.05, z + .245 * y, .68, .4, .012, '#8fe8ff', 'ekran', no); I(x, 1.05, z + .315 * y, .11, .11, .02, '#ffffff', 'logo', no);
  B(x + w / 2 - .3, .72, z + .14 * y, .24, .1, .3, '#3c4152', .03); esya.kutu(x + w / 2 - .3, .86, z + .14 * y, .1, .07, .34, '#565c70', .03); S(x + .5, .72, z - .2 * y, .07, .15, mudur ? '#ffffff' : c); // telefon, kupa
  const px = x - w / 2 + .32, pz = z + .1 * y;
  if (no === 1 || (no === 0 && masaSay === 1)) { S(px, .72, pz, .27, .02, '#ffffff'); jolePoz = [px, .86, pz]; esya.kutu(px, .82, pz, .22, .045, .07, '#2f3444', .015).kutu(px + .01, .88, pz, .22, .04, .06, '#d9383a', .015, [0, 0, .16]); }
  else if (mudur) { S(px, .72, pz, .09, .07, '#5a3d2b'); S(px, .79, pz, .03, .14, '#ffd43b'); O(px, 1, pz, .08, .1, .08, '#ffd43b'); }
  else if (no % 3 === 0) { O(px, .82, pz, .16, .12, .13, '#ffd43b'); O(px, .97, pz + .08, .09, .09, .09, '#ffd43b'); O(px, .95, pz + .18, .05, .025, .05, '#ff8c2e'); }
  else for (let i = 0; i < 4; i++) B(px + (i % 2) * .03, .72 + i * .05, pz, .3, .045, .4, i % 2 ? '#ffffff' : sec5(R), .012);
  sandalye(x, z - 1.02 * y, mudur ? '#4a3a34' : KOYU, y); kapat(x - w / 2, z - .5, x + w / 2, z + .5); masalar[no] = Y('masa', x, z - .95 * y, y > 0 ? 0 : PI, 'yaz', '', { no, y: .02 });
}
function araba(x, z, c) {
  B(x, .22, z, 3.5, .5, 1.6, c, .2); B(x - .15, .66, z, 1.9, .5, 1.4, c, .2); B(x - .15, .74, z, 1.96, .32, 1.2, '#bfe6f5', .1); B(x - .15, .74, z, 1.5, .32, 1.44, '#bfe6f5', .1);
  for (const a of [-1.1, 1.1]) for (const b of [-.75, .75]) { esya.sekil(SIL, x + a, .28, z + b, .28, .18, .28, '#2f3444', [PI / 2, 0, 0]); esya.sekil(SIL, x + a, .28, z + b * 1.13, .13, .04, .13, '#e4e8f0', [PI / 2, 0, 0]); }
  for (const b of [-.5, .5]) { O(x + 1.74, .52, z + b, .05, .11, .15, '#fff3c4'); O(x - 1.74, .52, z + b, .05, .09, .15, '#ff5a5a'); } kapat(x - 1.8, z - .8, x + 1.8, z + .8);
}

function plan(renkler, mudurNo) {
  const n = masaSay = renkler.length, acik = [...renkler.keys()].filter(i => i !== mudurNo), kume = Math.ceil(acik.length / 2), satir = Math.max(1, Math.ceil(kume / 3)); EK = (satir - 1) * 5;
  BOY = 18 + EK; GZ = BOY / HUC; dolu = new Uint8Array(GX * GZ); esya = new Yigin(); camlar = new Yigin(); isikli = []; yerler = []; masalar = []; tohum = rasgele(7);
  const L = EK, D = 13 + L;
  // zemin: karo halı, depo betonu, otopark
  esya.kutu(14.4, -.85, BOY / 2, 30, .9, BOY + 1, '#4f5a78', .4); esya.kutu(11, -.2, D / 2, 22.4, .4, D + .4, '#93a1b3', .1); esya.kutu(11, -.2, (D + BOY) / 2 + .1, 22.4, .4, BOY - D + .2, '#d3cfc6', .1); esya.kutu(25.7, -.24, BOY / 2, 6.9, .4, BOY + .4, '#6d7486', .12);
  for (let i = 0; i < 11; i++) for (let k = 0; k * 2 < D - .1; k++) if ((i + k) % 2) { const d = Math.min(2, D - k * 2); B(i * 2 + 1, 0, k * 2 + d / 2, 2, .012, d, '#8a98ab', .004); }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) B(15.4 + i * 1.7, .004, .55 + k, 1.66, .02, .96, (i + k) % 2 ? '#f1ece0' : '#dfe6df', .006); // mutfak karosu
  for (let i = 0; i < 24; i++) esya.kutu(.5 + i * .92, .012, D + .28, .42, .012, .2, i % 2 ? '#ffd43b' : '#3c4152', .004);
  // dış duvarlar, jaluzili pencereler
  esya.kutu(11, 1.55, -.18, 22.7, 3.3, .36, '#efe5cf', .1); esya.kutu(-.18, 1.55, BOY / 2, .36, 3.3, BOY + .36, '#e7dabf', .1); B(11, 0, .05, 22, .2, .1, AHSAP); B(.05, 0, BOY / 2, .1, .2, BOY, AHSAP);
  for (const z of [2.7, 8.6].concat(L ? [8.6 + L] : [])) { B(.02, 1, z, .16, 1.6, 2.7, '#ffffff', .05); I(.12, 1.8, z, .06, 1.35, 2.4, '#bfe9ff', 'cam'); for (let i = 0; i < 9; i++) B(.17, 1.14, z - 1.12 + i * .28, .03, 1.34, .1, '#fbf6ea', .01); B(.16, 2.46, z, .16, .12, 2.6, '#fbf6ea', .03); }
  // müdür odası: son kararı veren ajanın masası burada
  bolme(0, 5.4, 4, 5.4, 1); bolme(6, 5.4, 6.4, 5.4, 1); bolme(6.4, 0, 6.4, 5.4, 1);
  if (mudurNo >= 0) masaKoy(mudurNo, 2.9, 2.6, 1, renkler[mudurNo], true); for (const x of [2.1, 3.7]) sandalye(x, 4.2, '#7a8296', -1);
  B(5.2, 0, .4, 1.7, 1.15, .5, AHSAP, .05); for (let i = 0; i < 4; i++) { const x = 4.6 + i * .4; S(x, 1.15, .42, .1, .1, '#5a3d2b'); S(x, 1.25, .42, .035, .18, '#ffd43b'); O(x, 1.52, .42, .09, .12, .09, '#ffd43b'); } kapat(4.3, 0, 6.1, .7);
  for (let i = 0; i < 3; i++) { B(1.2 + i * .95, 1.75, .03, .72, .55, .06, KOYU, .02); B(1.2 + i * .95, 1.8, .06, .6, .43, .04, ['#fff6dd', '#ffe3e3', '#e3f1ff'][i], .01); }
  // toplantı odası
  bolme(6.5, 5.4, 11.9, 5.4, 1); bolme(13.6, 5.4, 14.4, 5.4, 1); bolme(14.4, 0, 14.4, 5.4, 1);
  esya.kutu(8.6, 1.75, .06, 3.3, 1.5, .1, '#c5ccd8', .04); I(8.6, 1.75, .12, 3.1, 1.32, .04, '#ffffff', 'tahta');
  [[7.6, 1.3, .16, 2], [8, 1.55, .16, 3], [8.4, 1.8, .16, 1], [8.8, 2.1, .16, 0]].forEach(([x, y, w, c]) => I(x, (1.2 + y) / 2, .15, w, y - 1.15, .02, R[c], 'yazi')); for (let i = 0; i < 3; i++) I(9.6, 2.15 - i * .25, .15, .8 - i * .15, .06, .02, '#4d96ff', 'yazi');
  for (const x of [7.6, 9.4]) Y('tahta', x, 1.05, PI, 'tahta', 'Toplantı odasında tahtaya yazıyor');
  B(13.2, 1.65, .05, .52, .34, .08, '#2f3444', .03); I(13.2, 1.82, .1, .44, .26, .01, '#7fd6ff', 'cam'); // gururla asılmış minik televizyon
  B(10.4, .6, 3.35, 4.2, .1, 1.25, AHSAP, .1); for (const a of [-1.4, 1.4]) B(10.4 + a, 0, 3.35, .3, .6, .7, '#8d5b3a'); kapat(8.4, 2.8, 12.4, 3.9); for (let i = 0; i < 3; i++) B(9.2 + i * 1.2, .7, 3.3 + (i % 2) * .2, .3, .015, .4, '#ffffff', .004); S(11.9, .7, 3.2, .18, .14, '#ffffff'); S(11.9, .84, 3.2, .19, .03, '#ff8fc7'); S(11.9, .87, 3.2, .02, .12, '#ffd43b'); // pasta
  for (let i = 0; i < 3; i++) for (const k of [-1, 1]) sandalye(9.1 + i * 1.3, 3.35 + k * 1.08, KOYU, k > 0 ? -1 : 1); Y('toplanti', 9.1, 2.3, 0, 'masada', 'Toplantı uzadı, uyuyakaldı', { y: .02 }); Y('toplanti', 11.7, 2.3, 0, 'masada', 'Toplantı uzadı, uyuyakaldı', { y: .02 });
  for (let q = 0; q < 3; q++) { S(14, .1, .5, .012, 1.6 + (q % 2) * .3, '#ffffff'); O(13.75 + q * .25, 2 + (q % 2) * .32, .5, .2, .25, .2, R[q * 2]); }
  // mutfak ve mola odası
  B(16.4, 0, .5, 2.9, .92, .8, '#c9a077', .05); B(16.4, .9, .5, 3, .08, .92, '#f4efe4', .03); B(15.5, .98, .45, .5, .6, .46, '#3c4152', .08); I(15.5, 1.42, .7, .06, .06, .03, '#ff6a4d', 'ampul'); S(16.3, .98, .45, .17, .28, '#d9383a'); O(16.3, 1.33, .45, .12, .1, .12, '#d9383a'); B(17.3, .98, .42, .7, .42, .46, '#e4e8f0', .04); B(17.22, 1.05, .66, .44, .28, .02, '#3c4152', .01); kapat(14.9, 0, 17.9, 1);
  B(18.7, 0, .55, .95, 2.05, .85, '#f4f6fa', .1); B(18.36, 1.1, 1, .05, .5, .06, '#aeb7c4'); for (let i = 0; i < 4; i++) B(18.55 + (i % 2) * .3, 1.35 + (i >> 1) * .3, .98, .2, .2, .02, R[i], .01); kapat(18.2, 0, 19.2, 1);
  B(20.6, 0, .6, 1.4, 2.2, .95, '#d9383a', .08); B(20.45, .5, 1.06, .92, 1.45, .05, '#2f3444', .02); for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) I(20.12 + i * .22, .72 + r * .34, 1.1, .13, .2, .04, R[(i + r * 2) % 6], 'yazi'); I(21.12, 1.4, 1.08, .12, .2, .03, '#8fffd0', 'yazi'); kapat(19.9, 0, 21.3, 1.1);
  for (const x of [15.5, 16.7]) Y('kahve', x, 1.6, PI, 'kahve', x < 16 ? 'Kahve alıyor' : 'Çay koyuyor'); Y('otomat', 20.6, 1.75, PI, 'otomat', 'Otomat parasını yuttu, hesap soruyor');
  S(16.9, 0, 3.8, .1, .62, KOYU); esya.sekil(SIL, 16.9, .67, 3.8, 1, .1, 1, '#f4efe4'); S(16.9, .72, 3.8, .36, .03, '#d9a566'); S(16.9, .75, 3.8, .32, .05, '#ffb52e'); for (let i = 0; i < 6; i++) O(16.9 + Math.cos(i) * .19, .81, 3.8 + Math.sin(i) * .19, .05, .025, .05, '#e8413c'); kapat(16.1, 3, 17.7, 4.6);
  for (const [dx, dz, a] of [[-1.3, 0, PI / 2], [1.3, 0, -PI / 2], [0, -1.3, 0], [0, 1.3, PI]]) { tabure(16.9 + dx, 3.8 + dz, '#4d7ea8'); Y('yemek', 16.9 + dx, 3.8 + dz, a, 'yemek', 'Pizza yiyor', { y: .02 }); }
  koltuk(20.2, 4.2, '#5f8f7b'); esya.top(19.28, .54, 4.25, .3, .13, .42, '#ffffff'); B(20.8, .4, 4.25, 1.42, .5, 1.1, '#ffb52e', .24); kapat(18.8, 3.5, 21.6, 4.9); Y('uyku', 20.98, 4.25, PI / 2, 'uyku', 'Kanepede kestiriyor', { y: .72 });
  // açık ofis: karşılıklı ikili masalar, arada alçak bölme
  for (let q = 0, i = 0; q < kume; q++) {
    const s = Math.floor(q / 3), kac = Math.min(3, kume - s * 3), x = 6 + (q % 3 - (kac - 1) / 2) * 4.5, z = 8.25 + s * 5;
    for (const y of [1, -1]) if (i < acik.length) masaKoy(acik[i], x, z + (y > 0 ? 0 : 1.12), y, renkler[acik[i++]]);
    B(x, .5, z + .56, 2.1, .62, .07, '#7f8ea3', .03);
  }
  // su sebili, kâğıt basketi, röportaj köşesi
  B(10.3, 0, 5.95, .5, .95, .46, '#f4f6fa', .06); S(10.3, .95, 5.95, .19, .1, '#9fdcf5'); esya.top(10.3, 1.28, 5.95, .23, .28, .23, '#8fd3f2'); kapat(10, 5.6, 10.6, 6.2); Y('sebil', 9.55, 6.3, PI / 2, 'sebil', 'Su sebilinde dedikodu yapıyor'); Y('sebil', 11.05, 6.3, -PI / 2, 'sebil', 'Su sebilinde dedikodu yapıyor');
  S(13.1, 0, 10.9, .26, .55, '#5b6072'); S(13.1, .5, 10.9, .29, .06, '#7a8296'); for (const [a, b] of [[-.5, .2], [.45, .3], [.3, -.45]]) O(13.1 + a, .06, 10.9 + b, .08, .07, .08, '#ffffff'); kapat(12.8, 10.6, 13.4, 11.2); Y('basket', 13.1, 7.7, 0, 'basket', 'Çöp kutusuna kâğıt basketi atıyor');
  sandalye(1.15, 11.6 + L, KOYU); Y('roportaj', 1.15, 11.6 + L, PI / 2, 'roportaj', 'Kameraya dert yanıyor', { y: .02 }); const kx = 3.3, kz = 11.6 + L; for (let i = 0; i < 3; i++) { const a = i * 2.1; esya.kutu(kx + Math.cos(a) * .2, .5, kz + Math.sin(a) * .2, .05, 1.08, .05, '#2f3444', .02, [Math.sin(a) * -.36, 0, Math.cos(a) * .36]); } B(kx, 1, kz, .56, .34, .3, '#2f3444', .05); esya.sekil(SIL, kx - .36, 1.18, kz, .11, .2, .11, '#565c70', [0, 0, PI / 2]); I(kx + .1, 1.4, kz, .05, .05, .05, '#ff4040', 'yazi2'); kapat(3, 11.3 + L, 3.6, 11.9 + L);
  // dosya dolapları, fotokopi, resepsiyon
  for (let i = 0; i < 5; i++) { const x = 5 + i * .92; B(x, 0, D - .45, .88, 1.1, .6, DOSYA, .04); for (let r = 0; r < 2; r++) { B(x, .1 + r * .5, D - .77, .76, .42, .05, '#c3cad5', .02); B(x, .32 + r * .5, D - .81, .24, .05, .04, KOYU, .01); } } B(5.2, 1.1, D - .45, .5, .24, .4, KOLI[0], .02); for (let i = 0; i < 5; i++) B(6.4 + i * .1, 1.1, D - .45, .08, .3, .34, R[i], .01); kapat(4.5, D - .9, 9.2, D); for (const x of [5.9, 7.8]) Y('raf', x, D - 1.4, 0, 'raf', 'Dosya dolabını karıştırıyor');
  B(14, 0, D - .6, 1.3, .8, .8, '#e4e8f0', .06); B(14, .8, D - .6, 1.2, .2, .74, '#c5ccd8', .05); B(14, 1.02, D - .62, 1.1, .08, .66, '#565c70', .03); B(14.85, .55, D - .6, .45, .05, .5, '#ffffff', .01); I(13.6, 1.04, D - .97, .07, .06, .05, '#5cff9d', 'led'); kapat(13.3, D - 1, 15.1, D); Y('yazici', 14, D - 1.6, 0, 'yazici', 'Fotokopi makinesini bekliyor');
  B(17.4, 0, 8.7, .75, 1.05, 3.6, AHSAP, .08); B(17.4, 1.04, 8.7, .95, .08, 3.8, '#f1e2c8', .03); sandalye(16.28, 8.7, KOYU, 0); B(15.85, .3, 8.7, .1, .9, .56, KOYU, .05); B(15.6, .77, 10.45, .8, .46, .06, '#3c4152', .03); S(15.6, .74, 10.45, .15, .05, '#3c4152'); B(16, 0, 10.35, 2.2, .72, .7, AHSAP, .06); B(16, .7, 10.35, 2.3, .07, .8, '#f1e2c8', .03); kapat(15.6, 8, 17, 9.4); kapat(17, 6.8, 17.9, 10.6); kapat(14.9, 10, 17.5, 10.8); S(17.45, 1.12, 8.5, .2, .1, '#bfe6f5'); for (let i = 0; i < 12; i++) O(17.45 + Math.cos(i * 2.4) * .11, 1.23 + (i % 3) * .025, 8.5 + Math.sin(i * 2.4) * .11, .05, .04, .05, R[i % 6]);
  B(17.35, 1.12, 9.7, .3, .1, .3, '#3c4152', .03); esya.kutu(17.35, 1.26, 9.7, .1, .07, .36, '#565c70', .03); S(17.4, 1.12, 7.4, .1, .14, '#ffffff'); for (let i = 0; i < 5; i++) O(17.4 + Math.cos(i * 1.26) * .1, 1.38 + (i % 2) * .08, 7.4 + Math.sin(i * 1.26) * .1, .08, .08, .08, R[(i * 5) % 6]); for (const z of [8.1, 9.2]) Y('seker', 18.6, z, -PI / 2, 'seker', 'Resepsiyondaki şekerlere dadandı');
  bolme(0, D, 10, D); bolme(12.4, D, 22, D);
  // depo: raflar, forklift, koliler, masa tenisi, tavla, gizli disko
  for (const z of [D + .9, D + 2.6, D + 4.3]) for (const x of [.25, 1.15]) S(x, 0, z, .05, 2.3, '#e8792b'); for (const y of [.1, .85, 1.6]) { B(.7, y, D + 2.6, 1.05, .08, 3.6, '#4d7ea8', .02); for (let i = 0; i < 4; i++) if (tohum() > .12) koli(.7, y + .08, D + 1.25 + i * .9, .7, .34 + tohum() * .24, .66); } kapat(0, D + .7, 1.3, D + 4.5);
  { const x = 3.2, z = D + 1.5; B(x, .2, z, 1.3, .55, .9, '#ffc02e', .12); B(x - .42, .7, z, .42, .3, .85, '#3c4152', .08); for (const a of [-.45, .5]) for (const b of [-.36, .36]) S(x + a, .7, z + b, .035, 1, '#3c4152'); B(x, 1.7, z, 1.15, .07, .9, '#ffc02e', .03); for (const b of [-.24, .24]) { B(x + .72, .05, z + b, .07, 1.9, .07, KOYU, .02); B(x + 1.15, .1, z + b, .85, .05, .12, '#aeb7c4', .01); } koli(x + 1.2, .15, z, .75, .55, .75); for (const a of [-.42, .42]) for (const b of [-.44, .44]) esya.sekil(SIL, x + a, .2, z + b, .2, .14, .2, '#2f3444', [PI / 2, 0, 0]); kapat(2.4, D + 1, 4.9, D + 2); }
  for (let i = 0; i < 3; i++) koli(3.2 + i * .93, .02, D + 3.7, .9, .45, 1.2); esya.top(3.18, .54, D + 3.7, .3, .13, .42, '#ffffff'); B(4.7, .4, D + 3.7, 1.42, .5, 1.1, '#4d96ff', .24); kapat(2.7, D + 3.1, 5.6, D + 4.3); Y('uyku', 4.88, D + 3.7, PI / 2, 'uyku', 'Depoda kolilerin üstünde kestiriyor', { y: .72 });
  koli(7.4, 0, D + 1.7, .95, .54, .85); B(7.4, .54, D + 1.7, .8, .05, .66, '#ffdca8', .02); for (let i = 0; i < 12; i++) S(7.1 + (i % 6) * .12, .59, D + 1.48 + (i > 5) * .42, .048, .035, i % 2 ? '#d9383a' : '#ffffff'); kapat(6.9, D + 1.2, 7.9, D + 2.2); for (const [x, a] of [[6.35, PI / 2], [8.45, -PI / 2]]) { tabure(x, D + 1.7, '#e8792b'); Y('tavla', x, D + 1.7, a, 'tavla', 'Tavla oynuyor', { y: .02 }); }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) I(9.9 + i * .9, .04, D + 1.9 + k * .9, .86, .08, .86, '#ff8fc7', 'pist'); S(13.9, 0, D + 4.2, .05, 2.7, KOYU); B(12.7, 2.65, D + 4.2, 2.4, .05, .05, KOYU, .02); I(11.5, 2.35, D + 4.2, .24, .24, .24, '#ffffff', 'disko'); kapat(13.7, D + 4, 14.1, D + 4.4); for (const [x, z] of [[10.2, 2], [11.9, 2.4], [10.9, 3.6]]) Y('dans', x, D + z, .7, 'dans', 'Depoda gizli diskoda dans ediyor', { y: .08 });
  B(18, .68, D + 2.5, 3, .1, 1.6, '#3f7fcf', .04); B(18, .785, D + 2.5, 2.9, .01, .05, '#ffffff', .004); B(18, .78, D + 2.5, .05, .2, 1.8, '#ffffff', .02); for (const a of [-1.1, 1.1]) for (const b of [-.55, .55]) S(18 + a, 0, D + 2.5 + b, .06, .7, KOYU); kapat(16.4, D + 1.6, 19.6, D + 3.4); Y('tenis', 15.9, D + 2.5, PI / 2, 'tenis', 'Masa tenisi oynuyor'); Y('tenis', 20.1, D + 2.5, -PI / 2, 'tenis', 'Masa tenisi oynuyor');
  koli(20.9, 0, D + .7, .9, .6, .8); koli(20.8, .6, D + .7, .6, .45, .6); koli(19.9, 0, D + .6, .7, .5, .6); kapat(19.5, D + .2, 21.5, D + 1.1);
  // giriş cephesi ve otopark
  for (const [a, b] of [[0, 7.6], [10.6, D + 1.4], [D + 4.2, BOY]]) if (b - a > .3) bolme(22, a, 22, b); B(20.9, .005, 9.1, 1.7, .02, 1.8, '#6b4a3a', .006);
  for (const z of [.9, 3.6, 6.3]) B(25.7, -.035, z, 4.4, .02, .1, '#ffffff', .005); araba(25.8, 2.25, '#4f9d8a'); araba(25.6, 4.95, '#d9583f');
  S(25.5, 0, 10.4, .16, .7, '#aeb7c4'); S(25.5, .7, 10.4, .2, .05, KOYU); kapat(25.2, 10.1, 25.8, 10.7); [[24.4, 10.4, PI / 2], [26.6, 10.4, -PI / 2], [25.5, 9.3, 0], [25.5, 11.5, PI]].forEach(([x, z, a]) => Y('sigara', x, z, a, 'sigara', 'Otoparkta sigara molasında'));
  B(28, .36, 14, .62, .12, 2.3, AHSAP); B(28.34, .48, 14, .12, .5, 2.3, AHSAP); for (const z of [13.1, 14.9]) S(28, 0, z, .06, .38, KOYU); kapat(27.7, 12.8, 28.8, 15.2); for (const z of [13.5, 14.5]) Y('hava', 27.92, z, -PI / 2, 'hava', 'Otoparkta hava alıyor', { y: .02 });
  for (let z = .6; z < BOY; z += 1.15) O(28.85, .22, z, .34, .4, .62, Math.round(z) % 2 ? '#4fae6a' : '#62c17c'); for (const z of [7.5, BOY - 1]) { S(28.2, 0, z, .06, 2.7, KOYU); B(27.9, 2.68, z, .8, .08, .22, KOYU, .03); I(27.7, 2.64, z, .2, .06, .1, '#ffe9a8', 'ampul'); }
  B(24, 0, BOY - 1.2, 1.9, 1.05, 1.1, '#3f7a5a', .06); B(24, 1.05, BOY - 1.2, 2, .1, 1.2, '#356a4d', .04); kapat(23, BOY - 1.9, 25, BOY);
  for (const [x, z, b, c] of [[.75, .8, .85], [7, 4.75, .7], [21.3, 6.6, .95], [21.3, 11.9 + L, 1, R[1]], [.7, 6.5, .8], [15.6, 6.3, .75, R[5]]]) bitki(x, z, b, c);
}

/* ---------- yol bulma ---------- */
const bos = (i, k) => i >= 0 && k >= 0 && i < GX && k < GZ && !dolu[k * GX + i];
function enYakin(x, z) {
  let e = 1e9, b = null;
  for (let k = 0; k < GZ; k++) for (let i = 0; i < GX; i++) if (bos(i, k)) { const d = ((i + .5) * HUC - x) ** 2 + ((k + .5) * HUC - z) ** 2; if (d < e) { e = d; b = [i, k]; } }
  return b;
}
function gorur(a, b) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 5);
  for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; for (const [p, q] of [[.22, .22], [-.22, .22], [.22, -.22], [-.22, -.22]]) if (!bos(Math.floor((x + p) / HUC), Math.floor((z + q) / HUC))) return false; }
  return true;
}
function yol(x0, z0, x1, z1) {
  const a = enYakin(x0, z0), b = enYakin(x1, z1), on = new Int32Array(GX * GZ).fill(-1), h = b[1] * GX + b[0];
  const q = [a[1] * GX + a[0]]; on[q[0]] = q[0];
  for (let n = 0; n < q.length && on[h] < 0; n++) {
    const i = q[n] % GX, k = (q[n] - i) / GX;
    for (const [p, r] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      if (!bos(i + p, k + r) || (p && r && (!bos(i + p, k) || !bos(i, k + r)))) continue;
      const m = (k + r) * GX + i + p; if (on[m] < 0) { on[m] = q[n]; q.push(m); }
    }
  }
  if (on[h] < 0) return [[x1, z1]];
  const p = []; for (let c = h; ; c = on[c]) { p.unshift([(c % GX + .5) * HUC, (Math.floor(c / GX) + .5) * HUC]); if (on[c] === c) break; }
  const s = [p[0]]; for (let i = 0; i < p.length - 1;) { let j = p.length - 1; while (j > i + 1 && !gorur(p[i], p[j])) j--; s.push(p[j]); i = j; }
  s.push([x1, z1]); return s;
}

/* ---------- düşünce balonları ---------- */
const SIMGE = { uyku: '💤', fikir: '💡', kod: '💻', belge: '📄', yemek: '🍕', cay: '☕', zar: '🎲', dans: '🎵', selam: '👋', kutla: '🎉', kalp: '💛', kitap: '🗂️', tenis: '🏓', dal: '🌿', kamera: '🎥', seker: '🍬', laf: '💬', otomat: '🥤', basket: '🏀', yazici: '🖨️', telefon: '☎️' };
const dokular = {};
function doku(ad) {
  if (dokular[ad]) return dokular[ad];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 54, 50, 0, 7); g.fill(); g.beginPath(); g.arc(52, 108, 10, 0, 7); g.arc(42, 122, 5, 0, 7); g.fill();
  if (ad.startsWith('dusun')) { const n = +ad.at(-1); [0, 1, 2].forEach(i => { g.fillStyle = ['#ff6b6b', '#ffb52e', '#4d96ff'][i]; g.beginPath(); g.arc(36 + i * 28, i === n ? 44 : 56, 10, 0, 7); g.fill(); }); }
  else { g.font = '60px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#333'; g.fillText(SIMGE[ad], 64, 58); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return dokular[ad] = t;
}

/* ---------- karakterler: yumuşak vinil oyuncaklar ---------- */
const TEN = ['#ffd3b0', '#f0b98d', '#d2925f', '#9a6240', '#ffe2c9'], SAC = ['#3a2620', '#6b412a', '#c9742e', '#f2bd4b', '#3c4260', '#e0563f', '#9d6bff', '#ff8fc7'], PANT = ['#4b5a8a', '#5d6480', '#8a5f45', '#3f6e78'];
const GIYSI = ['#ff6b6b', '#4d96ff', '#3ecf8e', '#ffb52e', '#b57bff', '#22c1c3', '#ff8fc7', '#ff8a4c', '#7bd44a', '#6c7bff'];
export const renkSec = id => ({ arastirmaci: '#5aa9f0', firma: '#e0a92e', analist: '#57a874', editor: '#c98be0', denetci: '#e0574f', resepsiyon: '#f08aa8' })[id] ?? GIYSI[karma(id + 'r') % GIYSI.length];
// ofis tipleri: rahat satışçı, kuralcı satışçı, süveterli muhasebeci, titiz editör, takım elbiseli müdür, resepsiyonist
const TIP = {
  arastirmaci: { ten: TEN[0], sac: '#7a4a2c', pant: '#4f5668', ust: '#a9cdf2', kravat: '#33507d', stil: 'daginik', kolsuz: 1 },
  firma: { ten: TEN[0], sac: '#5a3a26', pant: '#5b4a3c', ust: '#e3b23c', kravat: '#6b4326', stil: 'ortadan', gozluk: '#c9b37a', kolsuz: 1 },
  analist: { ten: TEN[4], sac: '#6d4a34', pant: '#6a5a48', ust: '#f4f1e6', suveter: '#57a874', kravat: '#b8463f', stil: 'kel', en: 1.2 },
  editor: { ten: TEN[4], sac: '#f0cf7a', pant: '#5d6480', ust: '#fbf7f0', hirka: '#b98bd0', stil: 'topuz', gozluk: '#6b5a80' },
  denetci: { ten: TEN[1], sac: '#33241d', pant: '#343b55', ust: '#ffffff', ceket: '#3f4766', kravat: '#e0574f', stil: 'duz' },
  resepsiyon: { ten: TEN[0], sac: '#a8603a', pant: '#7a7f96', ust: '#ffffff', hirka: '#f08aa8', stil: 'bukle' },
};

class Kisi {
  constructor(v) {
    this.id = v.id; const r = rasgele(karma(v.id)), al = a => a[Math.floor(r() * a.length)], c = this.renk = renkSec(v.id);
    const { ten, sac, pant, ust, kravat, suveter, hirka, ceket, stil, kolsuz, gozluk, en = 1 } = TIP[v.id] ?? { ten: al(TEN), sac: al(SAC), pant: al(PANT), ust: c, kravat: al(R), stil: al(['daginik', 'ortadan', 'duz', 'topuz', 'bukle']), gozluk: r() < .3 ? '#3c4152' : null };
    const g = this.kok = new T.Group(); g.rotation.order = 'YXZ';
    const uzuv = (x, y, y_, ust_ = g) => { const p = new T.Group(); p.position.set(x, y, 0); if (y_) p.add(y_.ag(OYUNCAK)); ust_.add(p); return p; }, N = () => new Yigin(true);
    const bacak = () => N().kutu(0, -.17, 0, .21, .38, .22, pant, .1).kutu(0, -.37, .05, .23, .15, .33, '#3a3140', .07);
    this.bl = uzuv(-.13, .44, bacak()); this.br = uzuv(.13, .44, bacak());
    const dis = ceket ?? hirka, on = .2 * en, gv = N().kutu(0, .7, 0, .52 * en, .58, .4 * en, dis ?? suveter ?? ust, .2).kutu(0, .47, 0, .5 * en, .16, .39 * en, pant, .08);
    if (dis) { gv.kutu(0, .74, on - .03, .2, .42, .08, ust, .03); for (const x of [-1, 1]) gv.kutu(x * .125, .76, on, .075, .4, .04, ceket ? '#2f3650' : '#fff6fa', .015, [0, 0, x * -.16]); }
    else if (suveter) { gv.kutu(0, .84, on - .02, .24, .16, .06, ust, .03); for (const x of [-1, 1]) gv.kutu(x * .13, .82, on, .05, .22, .035, '#3f8259', .012, [0, 0, x * -.6]); gv.kutu(0, .46, 0, .53 * en, .06, .41 * en, '#3f8259', .03); }
    else gv.kutu(.13, .78, on, .13, .13, .025, ust, .01).kutu(.13, .84, on + .008, .13, .025, .025, '#ffffff', .008);
    for (const x of [-.07, .07]) gv.kutu(x, .95, on - .05, .14, .07, .12, ust === '#ffffff' || dis || suveter ? '#ffffff' : ust, .025, [0, 0, x * 5]);
    if (kravat) gv.kutu(0, .885, on + .015, .1, .08, .05, kravat, .02).kutu(0, suveter ? .8 : .7, on + .02, .105, suveter ? .14 : .3, .035, kravat, .015); else gv.top(0, .9, on + .01, .03, .03, .02, '#ffd98a');
    if (!suveter) gv.kutu(0, .5, on - .01, .09, .06, .04, '#d8c08a', .015); g.add(gv.ag(OYUNCAK));
    const kc = dis ?? ust, kol = () => kolsuz ? N().kutu(0, -.09, 0, .18, .24, .2, kc, .085).kutu(0, -.25, 0, .125, .2, .13, ten, .06).top(0, -.37, 0, .1, .1, .1, ten) : N().kutu(0, -.15, 0, .17, .36, .19, kc, .085).top(0, -.37, 0, .1, .1, .1, ten); this.kl = uzuv(-.32 * en, .87, kol()); this.kr = uzuv(.32 * en, .87, kol());
    // baş ve saç
    const h = N().kutu(0, .32, 0, .72, .62, .62, ten, .28).top(0, .28, .315, .05, .04, .04, ten); for (const x of [-.24, .24]) h.top(x, .2, .27, .075, .045, .04, '#ff9d9d'); for (const x of [-.36, .36]) h.top(x, .3, 0, .06, .09, .08, ten);
    if (stil === 'kel') { h.kutu(0, .37, -.16, .8, .27, .42, sac, .12); for (const x of [-.09, 0, .09]) h.kutu(x, .622, .0, .03, .03, .3, sac, .01); }
    else h.kutu(0, .5, -.05, .77, .36, .62, sac, .17).kutu(0, .33, -.23, .75, .5, .24, sac, .12);
    if (stil === 'daginik') for (const [x, y, z, a] of [[-.2, .6, .24, .5], [.02, .64, .25, .15], [.21, .59, .23, -.5], [-.1, .72, 0, .4], [.16, .72, -.05, -.4], [-.33, .46, .16, .2], [.33, .46, .16, -.2]]) h.kutu(x, y, z, .24, .15, .16, sac, .06, [.2, 0, a]);
    if (stil === 'ortadan') for (const x of [-1, 1]) h.kutu(x * .19, .58, .22, .33, .15, .14, sac, .06, [0, 0, x * -.34]).kutu(x * .355, .42, .1, .08, .3, .26, sac, .035);
    if (stil === 'duz') h.kutu(-.05, .63, .16, .62, .16, .3, sac, .07, [-.15, 0, .08]).kutu(.24, .57, .24, .2, .12, .12, sac, .05);
    if (stil === 'topuz') { h.top(0, .78, -.2, .19, .17, .19, sac).kutu(0, .7, -.17, .24, .05, .24, '#b98bd0', .02); h.kutu(0, .6, .2, .66, .12, .18, sac, .055); }
    if (stil === 'bukle') { for (const x of [-1, 1]) for (let i = 0; i < 5; i++) h.top(x * (.37 + (i % 2) * .05), .46 - i * .115, -.04 - (i % 2) * .07, .115, .1, .13, sac); for (let i = 0; i < 5; i++) h.top(-.26 + i * .13, .02 - (i % 2) * .06, -.28, .12, .14, .11, sac); h.kutu(-.14, .58, .23, .36, .13, .13, sac, .05, [0, 0, .28]).kutu(.2, .57, .23, .26, .12, .13, sac, .05, [0, 0, -.3]).top(.33, .55, .1, .06, .06, .04, '#ffffff'); }
    const b = this.bas = uzuv(0, .96, h);
    if (gozluk) for (const x of [-.15, .15]) { const m = new T.Mesh(new T.TorusGeometry(.105, .02, 8, 20), new T.MeshStandardMaterial({ color: gozluk })); m.position.set(x, .32, .34); b.add(m); }
    const goz = x => N().top(0, 0, 0, .055, .08, .03, '#2a2140').top(.018, .03, .024, .02, .022, .012, '#ffffff'); this.gozler = [-.15, .15].map(x => { const e = uzuv(x, .32, goz(x), b); e.position.z = .305; return e; });
    this.agiz = uzuv(0, .16, N().kutu(0, 0, 0, .13, .045, .03, '#d9485f', .022), b); this.agiz.position.z = .305;
    // eldeki eşyalar
    this.esya = {}; const el = (ad, y) => { const q = new T.Group(); q.position.set(0, -.42, .08); q.add(y.ag(OYUNCAK)); q.visible = false; this.kr.add(q); this.esya[ad] = q; };
    el('sigara', N().kutu(0, 0, .12, .04, .04, .22, '#ffffff', .02).top(0, 0, .24, .028, .028, .028, '#ff6a2e')); el('fincan', N().sil(0, .02, .08, .09, .18, '#ffffff')); el('kagit', N().kutu(-.3, 0, .1, .36, .02, .28, '#ffffff', .01)); el('kitap', N().kutu(-.3, 0, .1, .44, .06, .32, R[0], .02).kutu(-.3, .035, .1, .4, .03, .28, '#ffffff', .01));
    el('raket', N().sil(0, -.1, .06, .16, .04, '#ff4d4d', [PI / 2, 0, 0]).kutu(0, .08, .06, .05, .14, .05, '#c98a55')); el('pizza', N().kutu(0, 0, .12, .16, .03, .24, '#ffc93b', .015).top(0, .02, .14, .035, .015, .035, '#ff4d4d')); el('ahize', N().kutu(0, .02, .04, .09, .1, .34, '#3c4152', .04)); el('kalem', N().kutu(0, 0, .1, .05, .05, .2, '#4d96ff', .025));
    this.balon = new T.Sprite(new T.SpriteMaterial({ map: doku('kod'), depthTest: false })); this.balon.renderOrder = 5;
    this.faz = r() * 9; this.yolu = []; this.sure = 0; this.poz = 'dur'; this.veri = v; this.selam = 0; this.kutla = 0;
  }
  metin() {
    if (this.kutla > 0) return 'İşi bitti, kutluyor';
    if (this.yolu.length) return this.veri.calisiyor ? 'Ofiste dolaşıp düşünüyor' : `${{ uyku: 'Kestirmeye', yemek: 'Pizza yemeye', sigara: 'Sigara molasına', tavla: 'Tavlaya', tenis: 'Masa tenisine', kahve: 'Mutfağa', hava: 'Otoparka', dans: 'Depodaki diskoya', masa: 'Masasına', roportaj: 'Röportaja', seker: 'Resepsiyona', sebil: 'Su sebiline', otomat: 'Otomata', basket: 'Kâğıt basketine', toplanti: 'Toplantıya' }[this.yer.tur] ?? 'Bir yere'} gidiyor`;
    if (this.yer === this.masa) return this.veri.calisiyor ? this.veri.metin ?? { yaz: 'Klavye başında', oku: 'Araştırıyor', dusun: 'Düşünüyor', telefon: 'Telefonda' }[this.poz] ?? 'Masasında' : 'Masasında uyuyakaldı';
    return this.yer.metin;
  }
}

export function sahneKur(kap, etiketKap, secildi) {
  const ren = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; kap.prepend(ren.domElement);
  const sah = new T.Scene(), kam = new T.PerspectiveCamera(28, 1, 1, 160), merkez = new T.Vector3(14.3, 0, 9);
  const kon = new OrbitControls(kam, ren.domElement); Object.assign(kon, { enableDamping: true, dampingFactor: .08, minPolarAngle: .35, maxPolarAngle: 1.25, minAzimuthAngle: .08, maxAzimuthAngle: 1.4, minDistance: 9, zoomSpeed: .7 });
  const gok = new T.HemisphereLight('#ffffff', '#b08a68', 1.7), gun = new T.DirectionalLight('#fff1d6', 2.3);
  gun.position.set(27, 26, 21); gun.target.position.set(13, 0, 8); gun.castShadow = true; gun.shadow.mapSize.set(2048, 2048); gun.shadow.bias = -.0006; gun.shadow.normalBias = .04;
  Object.assign(gun.shadow.camera, { left: -21, right: 21, top: 19, bottom: -19, near: 5, far: 75 });
  sah.add(gok, gun, gun.target);
  const tabelalar = [
    [tabela('MÜDÜR', 1.5, .34, '#a8714b', '#fff6e4'), 2, 2.5, () => 5.52], [tabela('TOPLANTI', 1.9, .34, '#a8714b', '#fff6e4'), 9.2, 2.5, () => 5.52], [tabela('BUGÜN DOĞUM GÜNÜN.', 2.7, .4, '#ffffff', '#3c4152'), 11.9, 2.62, () => .06],
    [tabela('MOLA ODASI', 2.4, .42, '#ffffff', '#3c4152'), 16.5, 2.55, () => .06], [tabela('İLAN OFİSİ', 2.9, .56, '#ffffff', '#33407a'), 17.79, .62, () => 8.7, 1], [tabela('DEPO', 1.7, .5, '#ffd43b', '#2f3444'), .06, 2.72, () => 15.5 + EK, 1],
  ].map(([m, x, y, z, yan]) => { m.position.set(x, y, 0); if (yan) m.rotation.y = PI / 2; sah.add(m); return [m, z]; });
  const CAMMAT = new T.MeshStandardMaterial({ color: '#d8f3ff', transparent: true, opacity: .2, roughness: .1, depthWrite: false });
  const jole = new Yigin(true).kutu(0, 0, 0, .4, .27, .3, '#ffd21f', .09).ag(new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .55, roughness: .12 }), false); jole.renderOrder = 2; sah.add(jole);
  let durgun = null, camAg = null, isikAg = [];
  function odaKur(renkler, mudurNo) {
    plan(renkler, mudurNo); for (const m of [durgun, camAg, ...isikAg]) if (m) { sah.remove(m); m.geometry.dispose(); m.dispose?.(); }
    durgun = esya.ag(ESYAMAT); camAg = camlar.ag(CAMMAT, false); camAg.renderOrder = 1; sah.add(durgun, camAg); jole.position.set(...jolePoz); for (const [m, z] of tabelalar) m.position.z = z();
    const o = new T.Object3D(), r = new T.Color(); isikAg = [false, true].map(yuvarlak => {
      const l = isikli.filter(b => ['led', 'ampul', 'disko'].includes(b.ad) === yuvarlak), m = new T.InstancedMesh(yuvarlak ? new T.SphereGeometry(1, 12, 8) : new T.BoxGeometry(1, 1, 1), ISIK, l.length);
      l.forEach((b, i) => { b.ag = m; b.i = i; o.position.set(b.x, b.y, b.z); o.scale.set(b.w, b.h, b.d); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, r.set(b.c)); }); m.frustumCulled = false; sah.add(m); return m;
    });
    merkez.z = BOY / 2; gun.position.set(27, 26, BOY + 3); gun.target.position.set(13, 0, BOY / 2 - 1); const k = 21 + EK; Object.assign(gun.shadow.camera, { left: -k, right: k, top: k, bottom: -k, near: 5, far: 80 }); gun.shadow.camera.updateProjectionMatrix(); isikImza = '';
  }
  const ISIK = new T.MeshBasicMaterial(); let isikImza = '';

  // robot süpürgeye binen kedi
  const kedi = new T.Group(), kr = '#ffab4a', KY = f => { const y = new Yigin(true); f(y); return y.ag(OYUNCAK); }; kedi.scale.setScalar(1.15);
  kedi.add(KY(y => y.sil(0, .09, 0, .4, .12, '#ffffff').sil(0, .16, 0, .3, .03, '#4d96ff').top(0, .34, -.05, .19, .2, .23, kr).top(0, .33, .09, .11, .14, .09, '#fff3e0').top(-.09, .2, .18, .06, .05, .08, '#fff3e0').top(.09, .2, .18, .06, .05, .08, '#fff3e0')));
  const kb = new T.Group(); kb.position.set(0, .55, .08); kedi.add(kb); kb.add(KY(y => { y.kutu(0, .06, 0, .38, .32, .32, kr, .14); for (const x of [-.12, .12]) y.kutu(x, .22, 0, .12, .12, .07, kr, .03, [0, 0, PI / 4]).top(x * .75, .08, .16, .03, .045, .015, '#2a2140'); y.top(0, .02, .16, .025, .018, .015, '#ff6b8a'); }));
  const kk = new T.Group(); kk.position.set(0, .28, -.24); kedi.add(kk); kk.add(KY(y => y.kutu(0, .18, 0, .09, .42, .09, kr, .045).top(0, .38, 0, .055, .06, .055, '#ffffff')));
  kedi.position.set(11, 0, 11.7); sah.add(kedi); const kd = { yolu: [], sure: 2 };
  const kalp = new T.Sprite(new T.SpriteMaterial({ map: doku('kalp'), depthTest: false })); kalp.renderOrder = 6; kalp.visible = false; sah.add(kalp); let kalpT = 0;

  // duman ve top
  const dumanlar = Array.from({ length: 26 }, () => { const m = new T.Mesh(TOP, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.om = 0; sah.add(m); return m; });
  const duman = p => { const m = dumanlar.find(d => d.om <= 0); if (!m) return; const a = p.kok.rotation.y; m.om = 1; m.position.set(p.kok.position.x + Math.sin(a) * .35 + rnd(-.05, .05), 1.15, p.kok.position.z + Math.cos(a) * .35 + rnd(-.05, .05)); m.hiz = [Math.sin(a) * .18 + rnd(-.06, .06), rnd(.3, .5), Math.cos(a) * .18]; m.visible = true; };
  const top = new T.Mesh(TOP, new T.MeshBasicMaterial({ color: '#ff8a2e' })); top.scale.setScalar(.075); top.visible = false; sah.add(top);
  const kagit = new T.Mesh(new T.IcosahedronGeometry(.085, 0), new T.MeshStandardMaterial({ color: '#ffffff', flatShading: true })); kagit.visible = false; sah.add(kagit);
  const konfeti = new T.InstancedMesh(new T.BoxGeometry(.1, .1, .015), new T.MeshBasicMaterial(), 160), kf = Array.from({ length: 160 }, (_, i) => { konfeti.setColorAt(i, new T.Color(R[i % 6])); return { o: 0, p: new T.Vector3(), h: new T.Vector3() }; }), ko = new T.Object3D(); konfeti.frustumCulled = false; sah.add(konfeti);
  const patlat = (x, y, z, n = 40) => { for (const k of kf) { if (n <= 0) break; if (k.o > 0) continue; n--; k.o = rnd(1.4, 2.4); k.p.set(x, y, z); k.h.set(rnd(-1.8, 1.8), rnd(3, 5.4), rnd(-1.8, 1.8)); } };

  const kisiler = new Map(); let secili = null, hareket = true, sonHazir = 0, uzak = 40, gece = null, sira = [];

  // resepsiyonist: ekipten sayılmaz, hep bankosunda durur, sorulara ofisin durumuna bakıp cevap verir
  const res = new Kisi({ id: 'resepsiyon', ad: 'Resepsiyonist', calisiyor: true, is: 'yaz' }); res.yer = res.masa = { tur: 'masa', x: 16.35, z: 8.7, yaw: PI / 2, y: .24, no: -1, kim: 'resepsiyon' };
  res.kok.position.set(16.35, .24, 8.7); res.kok.rotation.y = PI / 2; res.poz = 'yaz'; res.sure = 12; sah.add(res.kok, res.balon); res.et = document.createElement('div'); res.et.textContent = 'Resepsiyonist'; etiketKap.append(res.et);
  const soz = document.createElement('p'); soz.hidden = true; etiketKap.append(soz); let sozT = 0;
  const bul = id => id === 'resepsiyon' ? res : kisiler.get(id), herkes = () => [...kisiler.values(), res];

  /* --- davranış --- */
  const birak = p => { if (p.yer !== p.masa && p.yer.kim === p.id) p.yer.kim = null; };
  function git(p, y, isinla) {
    birak(p); p.yer = y; y.kim = p.id;
    const k = p.kok.position;
    if (isinla || !hareket) { p.yolu = []; vardi(p); k.set(y.x, p.kok.position.y, y.z); p.kok.rotation.y = y.yaw; return; }
    if (Math.hypot(k.x - y.x, k.z - y.z) < .1) { p.yolu = []; return vardi(p); }
    p.poz = 'yuru'; p.yolu = yol(k.x, k.z, y.x, y.z);
  }
  function vardi(p) {
    const y = p.yer, c = p.veri.calisiyor;
    if (y === p.masa) { p.poz = c ? p.veri.is ?? 'dusun' : 'masada'; p.sure = c ? rnd(14, 34) : rnd(60, 120); }
    else { p.poz = y.poz; p.sure = c ? rnd(6, 11) : ({ kahve: 14, otomat: 18, seker: 18, basket: 36, roportaj: 34, sebil: 45, sigara: 55, yemek: 80, uyku: 170 }[y.tur] ?? 70) * rnd(.8, 1.3); }
  }
  const bosYer = turler => { const l = yerler.filter(y => turler.includes(y.tur) && !y.kim); return l.length ? sec(l) : null; };
  function molaSec(p, ilk) {
    const s = istanbulSaati(), uzunBos = (p.veri.bosta ?? 0) >= 180, agir = { uyku: 1.8, yemek: 2, sigara: 1.6, tavla: 1.3, tenis: 1.4, hava: .8, dans: 1.4, roportaj: 2, sebil: 2, basket: 1.4, toplanti: 1.1, seker: ilk ? .4 : 1.2, otomat: ilk ? .4 : 1, kahve: ilk ? .3 : 1 };
    if (s >= 12 && s < 14) agir.yemek = 6; if (s >= 23 || s < 8) agir.uyku = 8; if (uzunBos) agir.uyku += 2.5;
    // karşısında biri bekliyorsa oyuna katıl
    for (const t of ['tavla', 'tenis']) { const d = yerler.filter(y => y.tur === t && y.kim).length; if (d === 1) agir[t] = 9; else if (d === 2) agir[t] = 0; }
    if (yerler.filter(y => y.tur === 'sebil' && y.kim).length === 1) agir.sebil = 6;
    if (p.yer !== p.masa) agir[p.yer.tur] = 0;
    let l = Object.entries(agir).filter(([t]) => yerler.some(y => y.tur === t && !y.kim)), n = Math.random() * l.reduce((a, [, w]) => a + w, 0);
    for (const [t, w] of l) if ((n -= w) <= 0 && w) return bosYer([t]);
    return p.masa;
  }
  function karar(p, ilk) {
    if (p === res) { p.poz = sec(['yaz', 'telefon', 'oku'].filter(z => z !== p.poz)); p.sure = rnd(9, 20); return; }
    if (!p.veri.calisiyor) return git(p, molaSec(p, ilk), ilk);
    if (p.yer !== p.masa || ilk) return git(p, p.masa, ilk);
    const hedef = { yaz: ['tahta', 'yazici', 'raf'], oku: ['raf', 'raf', 'yazici'], dusun: ['tahta', 'raf', 'kahve'] }[p.veri.is] ?? ['tahta'];
    if (Math.random() < .55) { const y = bosYer(hedef); if (y) return git(p, y); }
    p.poz = p.poz === 'dusun' ? p.veri.is ?? 'dusun' : 'dusun'; p.sure = rnd(6, 16);
  }
  function guncelle(liste) {
    const ilk = !kisiler.size, harita = new Map(liste.map(v => [v.id, v])), yeni = [...sira.filter(id => harita.has(id)), ...liste.map(v => v.id).filter(id => !sira.includes(id))];
    if (ilk || yeni.join() !== sira.join()) {
      // ajan sayısı değişti: masaları yeniden diz, herkes bulunduğu işe devam etsin
      const kalan = new Map([...kisiler].map(([id, p]) => [id, p.yer === p.masa ? -1 : yerler.filter(y => y.tur !== 'masa').indexOf(p.yer)])); sira = yeni;
      const mud = sira.indexOf('denetci'); odaKur(sira.map(renkSec), mud < 0 ? sira.length - 1 : mud); const diger = yerler.filter(y => y.tur !== 'masa');
      for (const [id, p] of kisiler) if (!harita.has(id)) { sah.remove(p.kok, p.balon); p.balon.material.dispose(); p.et.remove(); kisiler.delete(id); if (secili === id) { secili = null; secildi(null); } }
      sira.forEach((id, i) => {
        let p = kisiler.get(id); const yeniKisi = !p; if (!p) { p = new Kisi(harita.get(id)); kisiler.set(id, p); sah.add(p.kok, p.balon); p.et = document.createElement('div'); etiketKap.append(p.et); }
        p.masa = masalar[i]; p.masa.kim = id;
        if (yeniKisi) { p.yer = p.masa; p.veri = harita.get(id); karar(p, true); p.sure *= Math.random(); if (!ilk && hareket) patlat(p.kok.position.x, 1, p.kok.position.z, 30); }
        else { const e = kalan.get(id), s = p.sure, y = e < 0 ? p.masa : diger[e]; p.yer = y; git(p, y, true); p.sure = s; }
      });
      boyut();
    }
    for (const v of liste) {
      const p = kisiler.get(v.id), e = p.veri; p.veri = v; p.et.textContent = v.ad; p.et.classList.toggle('calisiyor', v.calisiyor);
      if (e.calisiyor && !v.calisiyor && hareket && !document.hidden) { p.yolu = []; p.poz = 'kutla'; p.kutla = 3.2; patlat(p.kok.position.x, 1.6, p.kok.position.z); }
      else if (e.calisiyor !== v.calisiyor) { p.kutla = 0; karar(p, false); } else if (e.is !== v.is && p.yer === p.masa && !p.yolu.length) vardi(p);
    }
    if (ilk || !hareket) kare(0, true);
  }

  /* --- duruşlar: [sol kol, sağ kol, sol bacak, sağ bacak, baş x, baş y, gövde x, yükseklik] --- */
  function durus(p, t) {
    const f = t + p.faz, s = Math.sin, o = -1.45;
    switch (p.poz) {
      case 'yuru': { const a = s(f * 9) * .8; return [a, -a, -a, a, 0, s(f * 4.5) * .12, .06, Math.abs(s(f * 9)) * .12]; }
      case 'dans': { const a = Math.abs(s(f * 4.4)); return [-2.6 + s(f * 4.4) * .5, -2.6 - s(f * 4.4) * .5, s(f * 4.4) * .45, -s(f * 4.4) * .45, -.1, s(f * 2.2) * .35, 0, a * .18]; }
      case 'kutla': case 'selam': return [-2.9 + s(f * 14) * .25, -2.9 - s(f * 14) * .25, .2, .2, -.2, 0, 0, Math.abs(s(t * 6)) * .38];
      case 'yaz': return [-1.35 + s(f * 21) * .16, -1.35 + s(f * 21 + 2.2) * .16, o, o, .16 + s(f * 1.3) * .05, s(f * .8) * .14, 0, .02];
      case 'telefon': return [-1.2 + s(f * 9) * .06, -2.45, o, o, s(f * 1.7) * .08, .25 + s(f * .9) * .15, 0, .02];
      case 'oku': return [-1.3, -1.3, o, o, .3, s(f * 1.1) * .22, 0, .02];
      case 'dusun': return [-1.2, -2.3, o, o, -.16 + s(f * .9) * .08, s(f * .6) * .4, 0, .02];
      case 'tahta': return [0, -2.1 + s(f * 5) * .28, 0, 0, -.1, s(f * 1.6) * .2, 0, 0];
      case 'otomat': { const a = Math.max(0, s(f * 7)); return s(f * .8) > 0 ? [-1.5 - a * .4, -1.5 - Math.max(0, s(f * 7 + PI)) * .4, 0, 0, .1, 0, .08, 0] : [.5, .5, 0, 0, -.1, s(f * 5) * .3, 0, 0]; }
      case 'yazici': return [.35, .35, 0, s(f * 6) > 0 ? -.12 : 0, .3, s(f * .7) * .4, 0, 0];
      case 'seker': { const a = Math.max(0, s(f * 2.2)); return [0, -.95 - a * 1.2, 0, 0, .2 - a * .25, s(f * .6) * .5, 0, 0]; }
      case 'sebil': { const a = Math.max(0, s(f * .8)); return [-.5 - Math.max(0, s(f * 2.7)) * .7, -1.1 - a * .85, 0, 0, s(f * 2.7) * .09 - a * .1, s(f * .5) * .15, 0, 0]; }
      case 'basket': { const u = t % 3 / 3; return u < .3 ? [-.4, -2.7, 0, 0, -.05, 0, -.05, 0] : u < .42 ? [-.4, -1.2, 0, 0, 0, 0, .1, .1] : u > .7 && Math.floor(t / 3) % 3 !== 1 ? [-2.8, -2.8, 0, 0, -.2, 0, 0, Math.abs(s(t * 9)) * .16] : [0, -.3, 0, 0, .15, 0, 0, 0]; }
      case 'roportaj': return [-.75 + s(f * 2.3) * .35, -1.05 + s(f * 3.1) * .45, o, o, s(f * 1.9) * .07, s(f * .7) * .22, 0, .02];
      case 'raf': return [-1.2, -1.2, 0, 0, .35, s(f) * .2, 0, 0];
      case 'kahve': { const a = Math.max(0, s(f * 1.1)); return [0, -1.1 - a * .95, 0, 0, -a * .15, 0, 0, 0]; }
      case 'uyku': return [-.25, -.25, 0, 0, 0, .25, -PI / 2, s(f * 1.6) * .02];
      case 'otururken': return [-.5, -.5, -1.3, -1.3, .5 + s(f * 1.5) * .05, .2, -.12, -.06];
      case 'masada': return [-1.5, -1.5, o, o, .75 + s(f * 1.5) * .04, .3, .28, .02];
      case 'yemek': { const a = Math.max(0, s(f * 2.4)); return [-1, -1 - a * 1.1, o, o, .15 - a * .1, 0, 0, 0]; }
      case 'sigara': { const a = s(f * .9) > .35 ? 1 : 0; return [0, -.35 - a * 1.85, 0, 0, s(f * .5) * .08 - (1 - a) * .06, s(f * .4) * .3, 0, 0]; }
      case 'tavla': { const a = Math.max(0, s(f * 1.3)); return [-.7, -.7 - a * .8, o, o, .25, s(f * .7) * .1, 0, 0]; }
      case 'tenis': { const w = Math.cos(t * 4.2) * (p.yer.x < 18 ? -1 : 1); return [-.5, -1.1 - Math.max(0, w) * .7, .15, -.15, .1, 0, .08, Math.abs(s(t * 4.2)) * .05]; }
      case 'hava': return [-.35, -.35, o, o, -.2, s(f * .5) * .5, 0, 0];
      default: return [0, 0, 0, 0, 0, 0, 0, 0];
    }
  }
  const ESYA = { sigara: 'sigara', kahve: 'fincan', sebil: 'fincan', oku: 'kagit', raf: 'kitap', tenis: 'raket', yemek: 'pizza', tahta: 'kalem', telefon: 'ahize' };
  const BALON = { yaz: 'kod', oku: 'belge', raf: 'kitap', tahta: 'fikir', telefon: 'telefon', yazici: 'yazici', otomat: 'otomat', seker: 'seker', sebil: 'laf', basket: 'basket', roportaj: 'kamera', dans: 'dans', kutla: 'kutla', selam: 'selam', tenis: 'tenis', hava: 'dal', uyku: 'uyku', otururken: 'uyku', masada: 'uyku', yemek: 'yemek', kahve: 'cay', tavla: 'zar' };
  function hareketEt(p, dt, t, anlik) {
    const g = p.kok; if (p.selam > 0) p.selam -= dt;
    if (p.kutla > 0) { p.kutla -= dt; if (p.kutla <= 0) karar(p, false); }
    else if (p.yolu.length) {
      let adim = (p.veri.calisiyor ? 2.1 : 1.6) * dt;
      while (adim > 0 && p.yolu.length) {
        const [x, z] = p.yolu[0], dx = x - g.position.x, dz = z - g.position.z, d = Math.hypot(dx, dz);
        if (d > .02) { let f = Math.atan2(dx, dz) - g.rotation.y; f = Math.atan2(Math.sin(f), Math.cos(f)); g.rotation.y += f * Math.min(1, dt * 11); }
        if (d <= adim) { g.position.x = x; g.position.z = z; p.yolu.shift(); adim -= d; } else { g.position.x += dx / d * adim; g.position.z += dz / d * adim; adim = 0; }
      }
      if (!p.yolu.length) vardi(p);
    } else if (hareket) {
      let f = p.yer.yaw - g.rotation.y; f = Math.atan2(Math.sin(f), Math.cos(f)); g.rotation.y += f * Math.min(1, dt * 9);
      p.sure -= dt; if (p.sure <= 0) karar(p, false);
    }
    const ayakta = p.selam > 0 && !['uyku', 'otururken'].includes(p.poz), eskiPoz = p.poz; if (ayakta) p.poz = 'selam'; const h = durus(p, t); p.poz = eskiPoz; if (p.kutla <= 0 && p.yer === p.masa && ayakta) h[2] = h[3] = -1.45;
    // belgesel usulü: arada bir dönüp kameraya bakarlar
    const uyuyor = ['uyku', 'otururken', 'masada'].includes(p.poz); if (hareket && (p.bak = (p.bak ?? rnd(3, 16)) - dt) < -2) p.bak = rnd(9, 26);
    if (hareket && p.bak < 0 && !p.yolu.length && !uyuyor && !ayakta && p.kutla <= 0) { let a = Math.atan2(kam.position.x - g.position.x, kam.position.z - g.position.z) - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) < 1.7) { h[4] = -.12; h[5] = Math.max(-1.15, Math.min(1.15, a)); } }
    const k = anlik ? 1 : 1 - Math.exp(-(p.poz === 'yaz' || p.poz === 'yuru' ? 26 : 10) * dt), y = (v, a, b) => v[a] += (b - v[a]) * k;
    y(p.kl.rotation, 'x', h[0]); y(p.kr.rotation, 'x', h[1]); y(p.bl.rotation, 'x', h[2]); y(p.br.rotation, 'x', h[3]); y(p.bas.rotation, 'x', h[4]); y(p.bas.rotation, 'y', h[5]); y(g.rotation, 'x', h[6]); y(g.position, 'y', h[7] + (p.yolu.length ? 0 : p.yer.y));
    g.rotation.z = p.poz === 'dans' && !p.yolu.length ? Math.sin((t + p.faz) * 4.4) * .14 : 0;
    const uyur = uyuyor, nefes = 1 + Math.sin((t + p.faz) * (uyur ? 1.6 : 3)) * .018; g.scale.set(1 / nefes, nefes, 1 / nefes); p.agiz.scale.set(uyur ? .6 : 1, ['dans', 'kutla', 'yemek'].includes(p.poz) || ayakta ? 2.4 : ['roportaj', 'sebil'].includes(p.poz) && !p.yolu.length && p.bak > 0 ? 1 + Math.abs(Math.sin((t + p.faz) * 9)) * 1.6 : 1, 1); const kirp = uyur || Math.sin((t + p.faz) * 1.7) > .985;
    for (const z of p.gozler) z.scale.y = kirp ? .14 : 1;
    for (const [ad, q] of Object.entries(p.esya)) q.visible = !p.yolu.length && ESYA[p.poz] === ad;
    if (hareket && p.poz === 'sigara' && Math.sin((t + p.faz) * .9) < .3 && Math.sin((t + p.faz) * .9) > -.5 && Math.random() < dt * 5) duman(p);
    const b = ayakta ? 'selam' : p.yolu.length ? (p.veri.calisiyor ? 'dusun' : null) : p.poz === 'dusun' ? 'dusun' : BALON[p.poz];
    p.balon.visible = !!b;
    if (b) { const ad = b === 'dusun' ? 'dusun' + (hareket ? Math.floor((t * 4 + p.faz) % 3) : 1) : b; if (p.balon.material.map !== doku(ad)) p.balon.material.map = doku(ad); const yat = p.poz === 'uyku' ? -1.1 : 0; p.balon.position.set(g.position.x + yat, (yat ? 1.85 : 2.12) + g.position.y * (yat ? 0 : 1) + Math.sin((t + p.faz) * 2) * .05, g.position.z); }
  }
  function kediEt(dt, t) {
    if (kd.yolu.length) {
      const [x, z] = kd.yolu[0], dx = x - kedi.position.x, dz = z - kedi.position.z, d = Math.hypot(dx, dz), a = 1.25 * dt;
      if (d > .02) { let f = Math.atan2(dx, dz) - kedi.rotation.y; f = Math.atan2(Math.sin(f), Math.cos(f)); kedi.rotation.y += f * Math.min(1, dt * 7); }
      if (d <= a) { kedi.position.x = x; kedi.position.z = z; kd.yolu.shift(); if (!kd.yolu.length) kd.sure = rnd(4, 14); } else { kedi.position.x += dx / d * a; kedi.position.z += dz / d * a; }
    } else if ((kd.sure -= dt) < 0) { let i, k; do { i = Math.floor(rnd(0, GX)); k = Math.floor(rnd(2, GZ)); } while (!bos(i, k)); kd.yolu = yol(kedi.position.x, kedi.position.z, (i + .5) * HUC, (k + .5) * HUC); }
    kk.rotation.set(-.35, 0, Math.sin(t * 2.4) * .35); kb.rotation.y = kd.yolu.length ? 0 : Math.sin(t * .7) * .5;
  }

  /* --- ışıklar --- */
  const rk = new T.Color();
  function isiklar(t) {
    const calisan = new Set([...kisiler.values()].filter(p => p.veri.calisiyor && p.yer === p.masa && !p.yolu.length).map(p => p.masa.no)), imza = [...calisan].join() + gece, degis = imza !== isikImza, dans = [...kisiler.values()].some(p => p.poz === 'dans'), vur = Math.floor(t * 2.6);
    const boya = (b, c) => b.ag.setColorAt(b.i, rk.set(c));
    isikli.forEach((b, i) => {
      if (b.ad === 'led') boya(b, Math.sin(i * 12.9 + Math.floor(t * 3 + i * .37) * 78.2) > -.2 ? ['#5cff9d', '#ffe066', '#ff8fc7'][i % 3] : '#47457a');
      else if (b.ad === 'pist') boya(b, dans ? R[(i + vur * 5 + (i % 4) * vur) % 6] : ['#ffd5e5', '#d5e5ff'][(i + Math.floor(i / 4)) % 2]);
      else if (b.ad === 'disko') boya(b, dans ? R[vur % 6] : '#e4e8ff');
      else if (!degis) return; else if (b.ad === 'ekran') boya(b, calisan.has(b.no) ? '#a5efff' : '#4a4f7a'); else if (b.ad === 'logo') boya(b, calisan.has(b.no) ? '#ffd43b' : '#b9bfd9');
      else if (b.ad === 'cam') boya(b, gece ? '#3a4a9c' : '#c9efff'); else if (b.ad === 'ampul') boya(b, gece ? '#ffe49a' : '#fff6dd');
    });
    isikImza = imza; for (const m of isikAg) m.instanceColor.needsUpdate = true;
  }
  function gunIsigi() {
    const g = geceMi(); if (g === gece) return; gece = g;
    document.documentElement.toggleAttribute('data-gece', g); sah.background = new T.Color(g ? '#2b3150' : '#bcdde6');
    gok.color.set(g ? '#e6e2ff' : '#ffffff'); gok.groundColor.set(g ? '#c08fb0' : '#ffd0a8'); gok.intensity = g ? 2.6 : 1.75; gun.color.set(g ? '#ffe0b5' : '#fff4dc'); gun.intensity = g ? 2 : 2.3;
  }

  /* --- kamera --- */
  function boyut() {
    const w = kap.clientWidth, h = kap.clientHeight; if (!w || !h) return;
    ren.setPixelRatio(Math.min(devicePixelRatio, 1.75)); ren.setSize(w, h, false); kam.aspect = w / h; kam.updateProjectionMatrix();
    // ofis ekrana tam sığsın ve ortalansın
    if (!BOY) return;
    const yon = new T.Vector3(.62, .78, .86).normalize(), v = new T.Vector3(), kose = [[0, 3.2, 0], [22, 3.2, 0], [0, 3.2, BOY], [29, 1, 0], [29, -1.2, 0], [29, -1.2, BOY], [0, -1.2, BOY]]; merkez.set(14.3, 0, BOY / 2); let d = 30;
    for (let n = 0; n < 10; n++) {
      kam.position.copy(merkez).addScaledVector(yon, d); kam.lookAt(merkez); kam.updateMatrixWorld(); let a = 9, b = -9, c = 9, e = -9;
      for (const [x, y, z] of kose) { v.set(x, y, z).project(kam); a = Math.min(a, v.x); b = Math.max(b, v.x); c = Math.min(c, v.y); e = Math.max(e, v.y); }
      const t = Math.tan(kam.fov * PI / 360) * d; merkez.add(new T.Vector3().setFromMatrixColumn(kam.matrixWorld, 0).multiplyScalar((a + b) / 2 * t * kam.aspect)).add(new T.Vector3(-yon.x, 0, -yon.z).normalize().multiplyScalar((c + e) / 2 * t / yon.y));
      d *= Math.max((b - a) / 1.9, (e - c) / 1.88);
    }
    uzak = d; kon.maxDistance = d * 1.15; if (!secili) { kon.target.copy(merkez); kam.position.copy(merkez).addScaledVector(yon, d); } else { kon.target.copy(bul(secili).kok.position).setY(.7); kam.position.copy(kon.target).addScaledVector(yon, 14); }
    kon.update(); if (!hareket && kisiler.size) kare(0, true);
  }
  new ResizeObserver(boyut).observe(kap);
  let ucus = null;
  function sec_(id) {
    secili = id && bul(id) ? id : null; secildi(secili); if (secili) bul(secili).selam = 1.8;
    const h = secili ? bul(secili).kok.position.clone() : merkez.clone(), d = secili ? 14 : uzak, y = kam.position.clone().sub(kon.target).normalize();
    ucus = { h, p: h.clone().addScaledVector(y, d), t: 0 }; if (!hareket) { kon.target.copy(h); kam.position.copy(ucus.p); ucus = null; kon.update(); kare(0, true); }
  }
  const isin = new T.Raycaster(), fare = new T.Vector2(); let bas_ = null;
  ren.domElement.addEventListener('pointerdown', e => { bas_ = [e.clientX, e.clientY]; ucus = null; });
  ren.domElement.addEventListener('pointerup', e => {
    if (!bas_ || Math.hypot(e.clientX - bas_[0], e.clientY - bas_[1]) > 5) return;
    const r = ren.domElement.getBoundingClientRect(); fare.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); isin.setFromCamera(fare, kam);
    let en = 1e9, k = null; for (const p of herkes()) { const i = isin.intersectObject(p.kok, true)[0]; if (i && i.distance < en) { en = i.distance; k = p.id; } } if (isin.intersectObject(kedi, true).length) { kalpT = 1.6; return; } if (k) sec_(k === secili ? null : k); else if (secili) sec_(null);
  });

  const p_sifirla = () => { for (const p of herkes()) { p.selam = 0; if (p.kutla > 0) { p.kutla = 0; karar(p, false); } } };
  const v3 = new T.Vector3(); let ledT = 0;
  function kare(dt, anlik) {
    if (!durgun) return; const t = performance.now() / 1000; gunIsigi();
    for (const p of herkes()) hareketEt(p, dt, t, anlik);
    if (hareket) {
      kediEt(dt, t);
      for (const m of dumanlar) if (m.om > 0) { m.om -= dt * .45; m.position.x += m.hiz[0] * dt; m.position.y += m.hiz[1] * dt; m.position.z += m.hiz[2] * dt; m.scale.setScalar(.08 + (1 - m.om) * .22); m.material.opacity = Math.max(0, m.om * .7); m.visible = m.om > 0; }
    }
    if (hareket) {
      kf.forEach((k, i) => { if (k.o > 0) { k.o -= dt; k.h.y -= 7 * dt; k.h.multiplyScalar(1 - 1.1 * dt); k.p.addScaledVector(k.h, dt); if (k.p.y < .05) { k.p.y = .05; k.h.set(0, 0, 0); } } ko.position.copy(k.p); ko.rotation.set(t * 5 + i, t * 3 + i, i); ko.scale.setScalar(k.o > 0 ? Math.min(1, k.o * 2) : 0); ko.updateMatrix(); konfeti.setMatrixAt(i, ko.matrix); }); konfeti.instanceMatrix.needsUpdate = true;
      kalpT -= dt; kalp.visible = kalpT > 0; if (kalpT > 0) { kalp.position.copy(kedi.position); kalp.position.y = 1.4 + (1.6 - kalpT) * .5; kalp.scale.setScalar(.7); }
    } else { konfeti.visible = false; } if (hareket) konfeti.visible = true;
    if (sozT > 0) res.balon.visible = false; for (const p of herkes()) p.balon.scale.setScalar(secili === p.id ? .62 : .82);
    const ikili = [...kisiler.values()].filter(p => p.poz === 'tenis').length === 2; top.visible = ikili && hareket;
    if (ikili) { const f = t * 4.2; top.position.set(18 + Math.sin(f) * 1.75, 1.0 + Math.abs(Math.cos(f)) * .35, 15.5 + EK + Math.sin(f * .37) * .45); }
    const bu = t % 3 / 3, ka = (bu - .34) / .26, atan = [...kisiler.values()].some(p => p.poz === 'basket' && !p.yolu.length); kagit.visible = atan && hareket && ka >= 0 && ka <= 1;
    if (kagit.visible) { const iska = Math.floor(t / 3) % 3 === 1; kagit.position.set(13.1 + (iska ? .55 : 0) * ka, 1.5 + Math.sin(ka * PI) * 1.1 - ka * (iska ? 1.4 : .95), 7.95 + ka * 2.95); kagit.rotation.set(t * 9, t * 7, 0); }
    if (t - ledT > .3 || anlik) { ledT = t; isiklar(hareket ? t : 0); }
    if (ucus) { ucus.t += dt; const k = 1 - Math.exp(-5 * dt); kon.target.lerp(ucus.h, k); kam.position.lerp(ucus.p, k); if (ucus.t > 1.2) ucus = null; }
    else if (secili && dt) { v3.copy(bul(secili).kok.position).setY(.6).sub(kon.target).multiplyScalar(1 - Math.exp(-4 * dt)); kon.target.add(v3); kam.position.add(v3); }
    kon.update(); ren.render(sah, kam);
    const w = kap.clientWidth, h = kap.clientHeight, dar = w < 640;
    // isimler üst üste binmesin: önce seçili, sonra çalışanlar, yer kalırsa molacılar
    const kondu = []; if (hareket) sozT -= dt; soz.hidden = !(sozT > 0) || w < 560;
    if (!soz.hidden) { v3.copy(res.kok.position); v3.y = 1.95; v3.project(kam); const g = soz.offsetWidth / 2 + 8, x = Math.max(g, Math.min(w - g, (v3.x + 1) / 2 * w)), y = Math.max(soz.offsetHeight + 8, (1 - v3.y) / 2 * h); soz.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; soz.style.visibility = v3.z < 1 && Math.abs(v3.x) < 1 && Math.abs(v3.y) < 1.1 ? '' : 'hidden'; }
    for (const p of herkes().sort((a, b) => (b.id === secili) - (a.id === secili) || b.veri.calisiyor - a.veri.calisiyor)) {
      v3.copy(p.kok.position); if (p.poz === 'uyku') v3.x -= .7; v3.y = p.poz === 'uyku' ? .3 : -.1; v3.project(kam);
      const x = (v3.x + 1) / 2 * w, y = (1 - v3.y) / 2 * h, en = p.et.textContent.length * 4 + 9;
      const g = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05 && (!dar || secili === p.id) && !kondu.some(k => Math.abs(k[0] - x) < k[2] + en && Math.abs(k[1] - y) < 22);
      p.et.style.display = g ? '' : 'none'; if (g) { kondu.push([x, y, en]); p.et.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,0)`; }
    }
  }
  ren.setAnimationLoop(() => { const n = performance.now(), dt = Math.min(.1, (n - sonHazir) / 1000); sonHazir = n; if (hareket) kare(dt, false); });
  kon.addEventListener('change', () => { if (!hareket) requestAnimationFrame(() => { ren.render(sah, kam); }); });
  boyut();
  return {
    guncelle, sec: sec_, konus(m) { soz.textContent = m; sozT = 14; res.selam = 1.4; if (!hareket) kare(0, true); }, masaSayisi: () => masalar.length,
    dokum: () => [...kisiler.values()].map(p => ({ id: p.id, ad: p.veri.ad, calisiyor: p.veri.calisiyor, renk: p.renk, metin: p.metin() })),
    hareket(a) { hareket = a; if (!a) { for (const p of kisiler.values()) if (p.yolu.length) git(p, p.yer, true); p_sifirla(); dumanlar.forEach(m => { m.om = 0; m.visible = false; }); kare(0, true); } },
    bilgi: () => ({ cizim: ren.info.render.calls, ucgen: ren.info.render.triangles }),
  };
}

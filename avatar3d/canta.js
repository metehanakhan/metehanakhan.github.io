// Kadın çantaları: kendi tasarımımız, dosyasız (kodla kurulur, inecek bir şey yok). Beş çanta, her birinin kendi taşınışı:
//  el (kısa saplı): bükülü ön kolda · omuz (kısa askılı): kolun altında, el askıda · capraz: askı göğüste çapraz, çanta kalçada
//  clutch: elde, bel hizasında · tote: kapalı parmaklarla yanda.
// Askı, giyilen kıyafetin yüzeyine gerilir: askı düzleminin kestiği kumaş noktalarının dış zarfı alınır (gergin kayış böyle durur),
// her nokta altındaki kumaşın kemiklerine bağlanır; ne kumaşın içine girer ne havada kalır. Dansta çanta kendiliğinden kalkar.
import * as THREE from 'three';
import { desen } from './gorsel.js';
import { elEksen, gevsekEl } from './parmak.js';

const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
const kis = (v, a, b) => (v < a ? a : v > b ? b : v), yum = (u) => u * u * (3 - 2 * u);
const UV = 0.2; // bir uv birimi kaç metre
/** true: el ele tutuşurken elde taşınan çanta kalkar. Çanta zaten boştaki kolda, tutuşan elle çakışmaz: kalır (date kombininde çanta görünsün) */
const EL_ELE_KALKAR = false;

// ---------------- biçim ----------------
/** Köşeleri yuvarlak dörtgen (alt eni w0, üst eni w1, boy h, köşe r): saat yönünün tersine noktalar, tabanı y=0 */
function dortgen(w0, w1, h, r, n = 5, ra = r) {
  const K = [[w0 / 2, 0, ra], [w1 / 2, h, r], [-w1 / 2, h, r], [-w0 / 2, 0, ra]], P = [];
  K.forEach(([x, y, r], i) => {
    const o = K[(i + 3) % 4], s = K[(i + 1) % 4], a = new THREE.Vector2(o[0] - x, o[1] - y), b = new THREE.Vector2(s[0] - x, s[1] - y);
    const la = a.length(), lb = b.length();
    a.divideScalar(la), b.divideScalar(lb);
    const p0 = [x + a.x * r, y + a.y * r], p2 = [x + b.x * r, y + b.y * r];
    for (let k = 0; k <= n; k++) {
      const t = k / n, u = 1 - t;
      P.push([u * u * p0[0] + 2 * u * t * x + t * t * p2[0], u * u * p0[1] + 2 * u * t * y + t * t * p2[1]]);
    }
    // düz kenarda ara noktalar (kabarıklık düzgün dağılsın)
    const e = [x + b.x * (lb - s[2]), y + b.y * (lb - s[2])];
    for (let k = 1; k < 4; k++) P.push([p2[0] + ((e[0] - p2[0]) * k) / 4, p2[1] + ((e[1] - p2[1]) * k) / 4]);
  });
  return P;
}
const normalleri = (P) => P.map((p, i) => {
  const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
});
const icte = (P, d) => { const N = normalleri(P); return P.map((p, i) => [p[0] - N[i][0] * d, p[1] - N[i][1] * d]); };
class Ag {
  constructor() { this.p = []; this.u = []; this.i = []; }
  nokta(x, y, z, u = x / UV, v = y / UV) { this.p.push(x, y, z); this.u.push(u, v); return this.p.length / 3 - 1; }
  halka(a, b, n) { for (let k = 0; k < n; k++) { const j = (k + 1) % n; this.i.push(a + k, a + j, b + j, a + k, b + j, b + k); } }
  /** Yastık: dış hattı P, kalınlığı kal(y), yüzü puf kadar kabarık, kenarı r yarıçapla döner; one(y): yüzün öne kayması */
  yastik(P, kal, { puf = 0.004, r = 0.005, one = () => 0, arka = true } = {}) {
    const n = P.length, cx = P.reduce((s, p) => s + p[0], 0) / n, cy = P.reduce((s, p) => s + p[1], 0) / n, ic = icte(P, r), hx = Math.max(...P.map((p) => Math.abs(p[0] - cx))), hy = (Math.max(...P.map((p) => p[1])) - Math.min(...P.map((p) => p[1]))) / 2;
    const kab = (p) => puf * Math.max(0, 1 - ((p[0] - cx) / hx) ** 2) * Math.max(0, 1 - ((p[1] - cy) / hy) ** 2); // yastık kabarıklığı: düzgün, köşegen iz bırakmaz
    const yuz = (yon) => {
      const L = [], m = [];
      for (const t of [0, 0.35, 0.65, 0.88, 1]) m.push([ic.map((p) => [cx + (p[0] - cx) * t, cy + (p[1] - cy) * t]), 0]);
      for (const a of [0.45, 1, 1.57]) m.push([icte(P, r * (1 - Math.sin(a))), r * (1 - Math.cos(a))]);
      for (const [R, d] of m) { const b = this.p.length / 3; for (const p of R) this.nokta(p[0], p[1], one(p[1]) + yon * (kal(p[1]) / 2 + kab(p) - d), p[0] / UV, p[1] / UV); L.push(b); }
      return L;
    };
    const o = yuz(1), a = yuz(-1);
    for (let k = 0; k + 1 < o.length; k++) this.halka(o[k + 1], o[k], n), arka && this.halka(a[k], a[k + 1], n);
    // yan yüz: kendi uv'siyle
    const cev = [0]; for (let k = 1; k < n; k++) cev.push(cev[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
    const y1 = this.p.length / 3; P.forEach((p, k) => this.nokta(p[0], p[1], one(p[1]) + kal(p[1]) / 2 - r, cev[k] / UV, 0));
    const y2 = this.p.length / 3; P.forEach((p, k) => this.nokta(p[0], p[1], one(p[1]) - kal(p[1]) / 2 + r, cev[k] / UV, kal(p[1]) / UV));
    this.halka(y2, y1, n);
    return this;
  }
  /** Boru: L noktaları boyunca ra (yan) x rb (dik) kesitli; kapali: halka */
  boru(L, ra, rb = ra, { n = 8, kapali = false, dik = null } = {}) {
    const m = L.length, T = L.map((p, i) => { const a = L[kapali ? (i + m - 1) % m : Math.max(0, i - 1)], b = L[kapali ? (i + 1) % m : Math.min(m - 1, i + 1)]; return new V3().subVectors(b, a).normalize(); });
    let nr = dik ? dik.clone() : Math.abs(T[0].z) < 0.9 ? new V3(0, 0, 1) : new V3(1, 0, 0);
    const bas = []; let boy = 0;
    for (let i = 0; i < m; i++) {
      nr = nr.clone().addScaledVector(T[i], -nr.dot(T[i])).normalize();
      const b = new V3().crossVectors(T[i], nr); if (i) boy += L[i].distanceTo(L[i - 1]);
      bas.push(this.p.length / 3);
      for (let k = 0; k <= n; k++) { const a = (k / n) * Math.PI * 2, c = Math.cos(a) * ra, s = Math.sin(a) * rb; this.nokta(L[i].x + nr.x * c + b.x * s, L[i].y + nr.y * c + b.y * s, L[i].z + nr.z * c + b.z * s, (a * (ra + rb)) / 2 / UV, boy / UV); }
    }
    for (let i = 0; i + (kapali ? 0 : 1) < m; i++) { const a = bas[i], b = bas[(i + 1) % m]; for (let k = 0; k < n; k++) this.i.push(a + k, a + k + 1, b + k + 1, a + k, b + k + 1, b + k); }
    if (!kapali) for (const [i, s] of [[0, -1], [m - 1, 1]]) { const o = this.nokta(L[i].x, L[i].y, L[i].z); for (let k = 0; k < n; k++) s > 0 ? this.i.push(o, bas[i] + k, bas[i] + k + 1) : this.i.push(o, bas[i] + k + 1, bas[i] + k); }
    return this;
  }
  kutu(x, y, z, a, b, c, donme = 0) {
    const cs = Math.cos(donme), sn = Math.sin(donme);
    for (const [e, u, v] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [1, -1]) {
      const o = this.p.length / 3, h = [a / 2, b / 2, c / 2];
      for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const d = [0, 0, 0]; d[e] = s * h[e]; d[u] = p * h[u]; d[v] = q * h[v]; this.nokta(x + d[0] * cs - d[1] * sn, y + d[0] * sn + d[1] * cs, z + d[2]); }
      s > 0 ? this.i.push(o, o + 1, o + 2, o, o + 2, o + 3) : this.i.push(o, o + 2, o + 1, o, o + 3, o + 2);
    }
    return this;
  }
  /** İplik: yalnız öne bakan ince dörtgen (kutunun altıda biri köşe) */
  ilik(x, y, z, a, b, donme) {
    const c = Math.cos(donme), s = Math.sin(donme), o = this.p.length / 3;
    for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.nokta(x + (p * a * c - q * b * s) / 2, y + (p * a * s + q * b * c) / 2, z);
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  bitir() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeVertexNormals();
    return g;
  }
}
const cember = (x, y, z, r, n = 14, eks = 'z', ry = r) => Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * ry; return eks === 'z' ? new V3(x + c, y + s, z) : eks === 'x' ? new V3(x, y + s, z + c) : new V3(x + c, y, z + s); });
/** Kenar dikişi: hattın d içinde kesik iplik */
function dikis(ag, P, d, z, alt = -1, ust = 9) {
  const I = icte(P, d), n = I.length; let kal = 0;
  for (let k = 0; k < n; k++) {
    const a = I[k], b = I[(k + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = kal;
    while (t < L) { const x = a[0] + ((b[0] - a[0]) * t) / L, y = a[1] + ((b[1] - a[1]) * t) / L; if (y > alt && y < ust) ag.ilik(x, y, z(y) + 0.0009, 0.0052, 0.0011, Math.atan2(b[1] - a[1], b[0] - a[0])); t += 0.0085; }
    kal = t - L;
  }
}
/**
 * Ölçüler (m): w0 alt en, w1 üst en, h boy, d0 alt kalınlık, d1 üst kalınlık, r köşe. sap: [bağ aralığı/2, yükseklik]. aski: kayış eni.
 * Çanta kendi uzayında: taban y=0, ön yüz +z.
 */
export const CANTA = {
  el: { w0: 0.25, w1: 0.205, h: 0.172, d0: 0.105, d1: 0.05, r: 0.014, kapak: 0.5, sap: [0.062, 0.112], sapR: 0.0052, el: true },
  omuz: { w0: 0.25, w1: 0.258, h: 0.128, d0: 0.058, d1: 0.046, r: 0.022, kapak: 0.56, aski: 0.019, halka: 0.122 },
  capraz: { w0: 0.198, w1: 0.198, h: 0.134, d0: 0.056, d1: 0.05, r: 0.026, kapak: 0.62, aski: 0.011, halka: 0.094 },
  clutch: { w0: 0.232, w1: 0.232, h: 0.118, d0: 0.026, d1: 0.022, r: 0.01, kapak: 0.7, zarf: true, el: true },
  tote: { w0: 0.27, w1: 0.32, h: 0.245, d0: 0.115, d1: 0.1, r: 0.012, sap: [0.068, 0.15], sapR: 0.0055, el: true, acik: true },
};
function bicim(o) {
  const deri = new Ag(), metal = new Ag(), ip = new Ag(), ic = new Ag();
  const P = dortgen(o.w0, o.w1, o.h, o.r, 5), kal = (y) => o.d0 + (o.d1 - o.d0) * kis(y / o.h, 0, 1), on = (y) => kal(y) / 2;
  deri.yastik(P, kal, { puf: o.acik ? 0.003 : 0.0045, r: 0.0045 });
  // biye: ön ve arka kenarda ince deri fitil
  for (const s of [1, -1]) deri.boru(icte(P, 0.0012).map(([x, y]) => new V3(x, y, s * (on(y) - 0.0022))), 0.0021, 0.0021, { n: 5, kapali: true });
  const yz = (y) => on(y) + 0.0035;
  dikis(ip, P, 0.0085, (y) => on(y) + 0.0006, -1, o.kapak ? o.h * (1 - o.kapak) - 0.008 : 9);
  if (o.kapak) {
    // kapak: üstten öne iner, alt kenarı yuvarlak (zarfta sivri)
    const hk = o.h * o.kapak, w = o.w1 + 0.003, y0 = o.h - hk;
    let K = dortgen(w * (o.zarf ? 0.86 : 0.97), w, hk + 0.004, 0.012, 5, o.zarf ? 0.012 : 0.034).map(([x, y]) => [x, y + y0]);
    if (o.zarf) K = K.map(([x, y]) => [x, y - Math.max(0, 1 - (y - y0) / (hk * 0.9)) * (0.034 * (1 - Math.abs(x) / (w / 2)) - 0.012)]);
    deri.yastik(K, () => 0.0034, { puf: 0.0036, r: 0.0016, one: (y) => on(y) + 0.0034 });
    dikis(ip, K, 0.006, (y) => on(y) + 0.0056, -1, o.h - 0.012);
    // kapağın üstten dönüşü
    const L = Array.from({ length: 9 }, (_, k) => { const a = (k / 8) * Math.PI; return new V3(0, o.h - 0.003 + Math.sin(a) * 0.008, Math.cos(a) * (on(o.h) + 0.0034)); });
    deri.boru(L, w / 2 - 0.0015, 0.0022, { n: 16, dik: new V3(1, 0, 0) });
    // kilit: kendi tasarımımız, yatık oval plaka ve ince çubuk
    const ky = y0 + (o.zarf ? -0.004 : 0.02), kz = yz(ky) + 0.0045;
    metal.yastik(dortgen(0.03, 0.03, 0.017, 0.0082, 4).map(([x, y]) => [x, y + ky - 0.0085]), () => 0.0034, { puf: 0.0008, r: 0.0012, one: () => kz });
    metal.boru([new V3(-0.0085, ky, kz + 0.0034), new V3(0.0085, ky, kz + 0.0034)], 0.0021, 0.0021, { n: 8 });
  }
  if (o.sap) {
    const [a, yuk] = o.sap, sira = o.acik ? [1, -1] : [1, -1];
    for (const s of sira) {
      const z = s * (o.acik ? on(o.h) + 0.001 : on(o.h) - 0.006), zt = s * (o.acik ? 0.012 : 0.0062), y0 = o.acik ? o.h - 0.03 : o.h - 0.004;
      const L = Array.from({ length: 25 }, (_, k) => { const t = (k / 24) * Math.PI, sn = Math.sin(t); return new V3(-Math.cos(t) * a * (1 - 0.1 * sn), y0 + 0.012 + Math.pow(sn, 0.72) * (yuk - 0.012 + o.h - y0), z + (zt - z) * Math.min(1, sn * 1.25)); });
      deri.boru(L, o.sapR, o.sapR * 0.9, { n: 9 });
      for (const x of [-a, a]) {
        metal.boru(cember(x, y0 + 0.007, z, 0.0085, 14, 'z', 0.0078), 0.0016, 0.0016, { n: 6, kapali: true });
        deri.yastik(dortgen(0.017, 0.015, o.acik ? 0.04 : 0.026, 0.006, 4).map(([p, y]) => [p + x, y + y0 - (o.acik ? 0.034 : 0.022)]), () => 0.003, { puf: 0.0006, r: 0.0012, one: (y) => s * (on(Math.min(y, o.h)) + (o.kapak && s > 0 ? 0.0066 : 0.0026)) });
        metal.yastik(cember(x, y0 - (o.acik ? 0.02 : 0.012), 0, 0.0026, 10).map((p) => [p.x, p.y]), () => 0.002, { puf: 0.0008, r: 0.0006, one: (y) => s * (on(y) + (o.kapak && s > 0 ? 0.0094 : 0.0052)) });
      }
    }
  }
  if (o.acik) ic.yastik(icte(P, 0.006).map(([x, y]) => [x, y > o.h / 2 ? o.h + 0.0008 : y + 0.02]), (y) => kal(y) - 0.014, { puf: 0, r: 0.002 });
  if (o.halka) for (const x of [-o.halka, o.halka]) {
    metal.boru(cember(x, o.h + 0.006, 0, 0.0095, 14, 'x', 0.0085), 0.0017, 0.0017, { n: 6, kapali: true });
    deri.kutu(x, o.h - 0.004, 0, 0.012, 0.018, 0.013);
  }
  if (o.w0 > 0.24 && !o.zarf) for (const x of [-1, 1]) for (const z of [-1, 1]) metal.boru([new V3(x * (o.w0 / 2 - 0.022), 0.001, z * (o.d0 / 2 - 0.018)), new V3(x * (o.w0 / 2 - 0.022), -0.0035, z * (o.d0 / 2 - 0.018))], 0.0045, 0.0045, { n: 8 });
  return { deri, metal, ip, ic };
}
/** Çantayı kurar: malzeme(mt, tur, {...}) gorsel.malzeme'dir. Kök, avatarın modeline (set.model) eklenir */
export function cantaKur(id, renk, malzeme) {
  const o = CANTA[id];
  if (!o) return null;
  const kok = new THREE.Group(), govde = new THREE.Group(), B = bicim(o);
  kok.name = 'canta__' + id;
  const mal = (ad, renk, pur, yan, dok, kare, kab) => {
    const m = new THREE.MeshStandardMaterial({ color: renk, roughness: pur, metalness: 0 });
    m.name = ad;
    if (dok) (m.normalMap = desen(dok, Math.max(2, Math.round(UV / kare)))), m.normalScale.set(kab, kab);
    malzeme(m, 'kumas', { yansima: yan });
    return m;
  };
  const deri = mal('deri', renk, 0.4, 0.95, 'deri', 0.028, 0.16), metal = mal('sabit-metal', '#D3AE68', 0.24, 1.7), ip = mal('sabit-dikis', '#D9C6A6', 0.8, 0.3), ic = mal('sabit-ic', '#3A2C26', 0.85, 0.25);
  metal.metalness = 0.55;
  ip.color.lerp(new THREE.Color(renk), 0.45);
  for (const [ad, mt] of [['deri', deri], ['metal', metal], ['ip', ip], ['ic', ic]]) {
    if (!B[ad].p.length) continue;
    const m = new THREE.Mesh(B[ad].bitir(), mt);
    m.name = kok.name + '_' + ad; m.castShadow = ad === 'deri'; m.receiveShadow = true;
    govde.add(m);
  }
  kok.add(govde);
  let kayis = null;
  if (o.aski) {
    const n = NK, g = new THREE.BufferGeometry(), ix = [], uv = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 8 * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 8 * 3), 3));
    for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) uv.push(((k >> 1) * o.aski) / UV, (i * 0.024) / UV);
    for (let i = 0; i + 1 < n; i++) for (let f = 0; f < 4; f++) { const a = i * 8 + f * 2, b = a + 8; ix.push(a, b, b + 1, a, b + 1, a + 1); }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    kayis = new THREE.Mesh(g, mal('deri', renk, 0.46, 0.8)); kayis.frustumCulled = false; kayis.castShadow = kayis.receiveShadow = true; kayis.name = kok.name + '_kayis';
    kok.add(kayis);
  }
  kok.userData.canta = { id, o, govde, kayis };
  kok.traverse((m) => m.isMesh && (m.frustumCulled = false));
  return kok;
}

// ---------------- taşıma ----------------
const NK = 64; // askıdaki kesit sayısı
const yer = (b, v = new V3()) => v.setFromMatrixPosition(b.matrixWorld);
const YON = { l: 1, r: -1 };
/** Kapalı parmaklar: sapı kavrayan el / clutch'ı alttan tutan el / askıya dokunan el / kolda çanta varken bilekten düşen el; parmaklar yan yana (son sayı: yana açı) (gevsekEl tabloları) */
const TUT = {
  yumruk: { index: [62, 78, 40, 0], middle: [66, 80, 42, 0], ring: [68, 80, 42, 0], pinky: [70, 78, 40, 0], thumb: [[0.62, 0.42, 0.66], [0.72, -0.35, 0.6], 24] },
  clutch: { index: [2, 6, 6, -4], middle: [2, 6, 6, 0], ring: [3, 7, 6, 4], pinky: [3, 7, 6, 8], thumb: [[0.55, 0.5, 0.67], [0.72, -0.1, 0.68], 10] },
  aski: { index: [30, 46, 24, -2], middle: [34, 48, 26, 0], ring: [38, 50, 28, 2], pinky: [42, 50, 28, 4], thumb: [[0.7, 0.5, 0.5], [0.86, 0.1, 0.5], 12] },
  kolda: { index: [14, 20, 12, -6], middle: [15, 21, 12, -1], ring: [16, 22, 13, 5], pinky: [17, 23, 13, 11], thumb: [[0.9, 0.3, 0.32], [0.97, -0.1, 0.24], 8] },
  zarif: { index: [10, 22, 14, 1], middle: [24, 34, 18, 0], ring: [30, 38, 20, 0], pinky: [26, 34, 18, -1], thumb: [[0.85, 0.36, 0.38], [0.93, 0.0, 0.36], 8] },
};
/** Görünen yüzeyin (kol, el, baş hariç) model uzayındaki noktaları ve kemikleri; dinlenme duruşunda bir kez */
function yuzey(set, aglar) {
  const { model } = set, L = [], v = new V3(), atla = /^(upperarm|lowerarm|hand|index|middle|ring|pinky|thumb|neck|head|calf|foot|ball)/;
  for (const m of aglar) {
    const g = m.geometry.attributes, S = g.skinIndex, W = g.skinWeight, ix = m.geometry.index;
    if (!S) continue;
    const at = m.skeleton.bones.map((b) => atla.test(b.name)), kul = ix ? new Uint8Array(g.position.count) : null;
    if (kul) for (let k = 0; k < ix.count; k++) kul[ix.getX(k)] = 1;
    for (let i = 0; i < g.position.count; i++) {
      if (kul && !kul[i]) continue;
      let kol = 0;
      for (let j = 0; j < 4; j++) if (at[S.getComponent(i, j)]) kol += W.getComponent(i, j);
      if (kol > 0.45) continue;
      m.getVertexPosition(i, v);
      model.worldToLocal(m.localToWorld(v));
      const w = [];
      for (let j = 0; j < 4; j++) { const a = W.getComponent(i, j), k = S.getComponent(i, j); if (a > 0.02 && !at[k]) w.push([m.skeleton.bones[k], a]); }
      L.push({ p: v.clone(), w });
    }
  }
  return L;
}
/** Düzlemdeki noktaların dış zarfı (Andrew), saat yönünün tersine */
function zarf(P) {
  const S = [...P].sort((a, b) => a.x - b.x || a.y - b.y), capraz = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const yari = (L) => { const H = []; for (const p of L) { while (H.length > 1 && capraz(H[H.length - 2], H[H.length - 1], p) <= 0) H.pop(); H.push(p); } H.pop(); return H; };
  return [...yari(S), ...yari(S.reverse())];
}
/** Noktayı kemiklere bağlar: [kemik, ağırlık, kemik uzayındaki yeri, yönü] */
const bagla = (set, w, p, n) => {
  const t = w.reduce((s, x) => s + x[1], 0) || 1, P = set.model.localToWorld(p.clone()), N = n?.clone().transformDirection(set.model.matrixWorld);
  return w.map(([b, a]) => { const ters = b.matrixWorld.clone().invert(); return [b, a / t, P.clone().applyMatrix4(ters), N?.clone().transformDirection(ters)]; });
};
const _v = new V3(), _u = new V3(), _m = new M4(), _mt = new M4(), _q = new Q(), _q2 = new Q();
const cozP = (B, out) => { out.set(0, 0, 0); for (const [b, a, p] of B) out.addScaledVector(_v.copy(p).applyMatrix4(b.matrixWorld), a); return out; };
const cozN = (B, out) => { out.set(0, 0, 0); for (const [b, a, , n] of B) out.addScaledVector(_v.copy(n).transformDirection(b.matrixWorld), a); return out.normalize(); };

/** Askılı çantanın yeri ve askının yolu (dinlenme duruşunda, giysi değişince) */
function askiOlc(set, o, id, y, L) {
  const s = YON[y], cap = id === 'capraz', B = set.B, ml = (b) => set.model.worldToLocal(yer(b)), om = ml(B['upperarm_' + y]), op = ml(B[(y === 'l' ? 'upperarm_r' : 'upperarm_l')]), pel = ml(B.pelvis), gog = ml(B.spine_03);
  // çantanın üst kenarı (halka hizası) ve baktığı yön
  const yTop = cap ? pel.y + 0.035 : om.y - 0.248, aci = s * (cap ? 0.52 : 1.38), nr = new V3(Math.sin(aci), 0, Math.cos(aci)), tn = new V3(Math.cos(aci), 0, -Math.sin(aci));
  const orta = cap ? pel : new V3().copy(ml(B.spine_02));
  // o yönde kumaşın en dış noktası: çanta oraya yaslanır
  let en = 0;
  for (const { p } of L) if (p.y < yTop + 0.01 && p.y > yTop - o.h - 0.01) { _v.copy(p).sub(orta); if (Math.abs(_v.x * tn.x + _v.z * tn.z) < o.w0 * 0.36) en = Math.max(en, _v.x * nr.x + _v.z * nr.z); }
  const C = new V3(orta.x, yTop, orta.z).addScaledVector(nr, en + o.d0 / 2 + 0.007);
  // askının geçtiği omuz noktası
  const S = cap ? new V3(gog.x + (op.x - gog.x) * 0.56, op.y + 0.1, op.z - 0.012) : new V3(om.x - (om.x - gog.x) * 0.36, om.y + 0.1, om.z);
  const e2 = S.clone().sub(C).normalize(), e1 = tn.clone().addScaledVector(e2, -tn.dot(e2)).normalize(), nd = new V3().crossVectors(e1, e2);
  const iki = (p) => { _v.copy(p).sub(C); return { x: _v.dot(e1), y: _v.dot(e2) }; };
  const D = [];
  for (const k of L) { _v.copy(k.p).sub(C); const d = Math.abs(_v.dot(nd)); if (d < 0.5 * o.aski + 0.006 && k.p.y > yTop - 0.02) { const q = iki(k.p); q.k = k; D.push(q); } }
  // baş ve boyun yana kaçmasın: omuz üstünden yukarı çıkan nokta alınmaz
  const A = { ...iki(C.clone().addScaledVector(tn, -o.halka)), uc: 1 }, Z = { ...iki(C.clone().addScaledVector(tn, o.halka)), uc: 2 };
  A.y += 0.012; Z.y += 0.012;
  const H = zarf([...D.filter((q) => q.y > 0.01), A, Z]);
  const a = H.findIndex((q) => q.uc === 1), z = H.findIndex((q) => q.uc === 2);
  if (a < 0 || z < 0) return null;
  // Z'den A'ya omuzun üstünden (saat yönünün tersine)
  const yol = []; for (let i = z; ; i = (i + 1) % H.length) { yol.push(H[i]); if (i === a) break; if (yol.length > H.length) return null; }
  if (yol.length < 4) return null;
  // eşit aralıkla örnekle; kumaşın üstünde 2,5 mm; kemikleri en yakın kumaş noktasından, yol boyunca yumuşatılmış
  const Lk = [0]; for (let i = 1; i < yol.length; i++) Lk.push(Lk[i - 1] + Math.hypot(yol[i].x - yol[i - 1].x, yol[i].y - yol[i - 1].y));
  const top = Lk[Lk.length - 1], R = [];
  for (let i = 0; i < NK; i++) { const d = (i / (NK - 1)) * top; let j = 1; while (j < Lk.length - 1 && Lk[j] < d) j++; const t = kis((d - Lk[j - 1]) / (Lk[j] - Lk[j - 1] || 1), 0, 1); R.push({ x: yol[j - 1].x + (yol[j].x - yol[j - 1].x) * t, y: yol[j - 1].y + (yol[j].y - yol[j - 1].y) * t }); }
  for (let tur = 0; tur < 3; tur++) for (let i = 1; i < NK - 1; i++) (R[i].x = R[i].x * 0.5 + (R[i - 1].x + R[i + 1].x) * 0.25), (R[i].y = R[i].y * 0.5 + (R[i - 1].y + R[i + 1].y) * 0.25);
  const W = R.map((r) => { let e = 1e9, k = null; for (const q of D) { const d = (q.x - r.x) ** 2 + (q.y - r.y) ** 2; if (d < e) (e = d), (k = q.k); } return k ? k.w : [[B.spine_03, 1]]; });
  const kem = [[cap ? B.pelvis : B.spine_02, 1]], nk = [], ort = { x: R.reduce((s, r) => s + r.x, 0) / NK, y: R.reduce((s, r) => s + r.y, 0) / NK };
  for (let i = 0; i < NK; i++) {
    const m = new Map();
    for (let j = -4; j <= 4; j++) for (const [b, w] of W[kis(i + j, 0, NK - 1)]) m.set(b, (m.get(b) ?? 0) + w);
    const t = [...m].reduce((s, x) => s + x[1], 0), u = yum(kis(Math.min(i, NK - 1 - i) / 14, 0, 1)); // uçlar çantanın kemiğiyle
    const w = [...m].map(([b, a]) => [b, (a / t) * u]); w.push([kem[0][0], 1 - u + 1e-4]);
    const p0 = R[Math.max(0, i - 1)], p1 = R[Math.min(NK - 1, i + 1)], l = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
    let nx = (p1.y - p0.y) / l, ny = -(p1.x - p0.x) / l; if (nx * (R[i].x - ort.x) + ny * (R[i].y - ort.y) < 0) (nx = -nx), (ny = -ny);
    const pay = 0.0042, p = C.clone().addScaledVector(e1, R[i].x + nx * pay).addScaledVector(e2, R[i].y + ny * pay), n = e1.clone().multiplyScalar(nx).addScaledVector(e2, ny);
    nk.push(bagla(set, w, p, n));
  }
  // el askının neresinde: önde, omuzdan aşağı
  let ust = 0; R.forEach((r, i) => r.y > R[ust].y && (ust = i));
  const onUc = C.clone().addScaledVector(e1, R[0].x).z + (cap ? 0 : 0) > C.clone().addScaledVector(e1, R[NK - 1].x).z ? 0 : NK - 1;
  return { nk, C: bagla(set, kem, C, nr), T: bagla(set, kem, C, tn), dik: nd, el: Math.round(ust + (onUc - ust) * 0.5) };
}

/** Bir kare: giyilen çantayı (varsa) kola/omuza yerleştirir. Kemikler o karenin son hâlindeyken çağrılır.
 *  s: { gizle: dans, el: el ele tutuşuluyor mu, yan: çantanın kolu, yuru: yürüyüş payı, es: ikinci avatar mı } */
export function cantaKare(set, dt, s) {
  let P = null;
  for (const k in set.parts) if (set.parts[k].kat === 'canta' && set.parts[k].obj.visible) P = set.parts[k].obj;
  const D = (set.cantaD ??= { w: 0, P: null, sx: 0, vx: 0, sz: 0, vz: 0, h: null });
  if (!P) return void ((D.w = 0), (D.P = null));
  const u = P.userData.canta, { o, id } = u, y = s.yan;
  if (D.P !== P || D.y !== y) (D.P = P), (D.y = y), (D.w = s.hemen || !D.w ? +!s.gizle : D.w), (D.h = null);
  const ister = s.gizle || (s.el && o.el && EL_ELE_KALKAR) ? 0 : 1;
  D.w = s.hemen ? ister : kis(D.w + (ister ? dt : -dt) / 0.6, 0, 1);
  const w = yum(D.w);
  u.govde.visible = w > 0.02;
  if (u.kayis) u.kayis.visible = u.govde.visible;
  if (!u.govde.visible) return;
  const boy = kis(w * 2.2, 0.01, 1); // kalkarken küçülerek kaybolur
  set.model.updateMatrixWorld(true);
  const { root, model, B } = set, x = YON[y], mq = model.getWorldQuaternion(new Q()), dn = (a, b, c) => new V3(a * x, b, c).applyQuaternion(mq);
  const ua = B['upperarm_' + y], la = B['lowerarm_' + y], el = B['hand_' + y];
  const cevir = (b, q) => { b.quaternion.copy(b.parent.getWorldQuaternion(_q2).invert().multiply(q).multiply(b.getWorldQuaternion(new Q()))); b.updateMatrixWorld(true); };
  const bak = (b, c, d) => cevir(b, new Q().setFromUnitVectors(yer(c).sub(yer(b)).normalize(), d.clone().normalize()));
  const kolu = [ua, la, el]; for (const f of ['index', 'middle', 'ring', 'pinky', 'thumb']) for (const n of [1, 2, 3]) { const b = root.getObjectByName(`${f}_0${n}_${y}`); b && kolu.push(b); }
  const once = kolu.map((b) => b.quaternion.clone());
  /** Elin parmak (F) ve avuç (N) yönü; dönmenin yarısı ön koldan */
  const elYon = (F, N) => {
    const E = elEksen(root, y), kur = (f, n) => { f = f.clone().normalize(); n = n.clone().addScaledVector(f, -n.dot(f)).normalize(); return new Q().setFromRotationMatrix(_m.makeBasis(new V3().crossVectors(f, n), f, n)); };
    const q = kur(F, N).multiply(kur(E.F, E.N).invert()), on = yer(el).sub(yer(la)).normalize();
    let a = 2 * Math.atan2(q.x * on.x + q.y * on.y + q.z * on.z, q.w); a = a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a;
    const hq = q.clone().multiply(el.getWorldQuaternion(new Q()));
    cevir(la, new Q().setFromAxisAngle(on, a * 0.55));
    el.quaternion.copy(la.getWorldQuaternion(_q2).invert().multiply(hq)); el.updateMatrixWorld(true);
  };
  const zincir = (T, kutup) => {
    const h = yer(ua), a = h.distanceTo(yer(la)), b = yer(la).distanceTo(yer(el)), d = T.clone().sub(h), dd = Math.min(d.length(), (a + b) * 0.998); d.normalize();
    const c = kis((a * a + dd * dd - b * b) / (2 * a * dd), -1, 1), K = kutup.clone().addScaledVector(d, -kutup.dot(d)).normalize().multiplyScalar(a * Math.sqrt(1 - c * c)).addScaledVector(d, a * c);
    bak(ua, la, K); bak(la, el, h.clone().addScaledVector(d, dd).sub(yer(la)));
  };
  const yu = yum(kis(s.yuru ?? 0, 0, 1)); // yürürken eldeki kol gövdeye toplanır, öne uzanmaz
  const G = u.govde, gYaz = (p, X, Y, Z) => { // dünya yeri ve eksenleri -> modelin uzayı
    _m.makeBasis(X, Y, Z); G.quaternion.setFromRotationMatrix(_m).premultiply(_q.copy(mq).invert()); G.position.copy(model.worldToLocal(_u.copy(p))); G.scale.setScalar(boy);
  };
  /** Asılı çantanın sarkacı: asıldığı noktanın hızlanması çantayı geride bırakır */
  const sarkac = (p) => {
    const h = Math.min(dt, 0.05), m = model.worldToLocal(p.clone());
    if (D.h && h > 0.001) {
      const vx = (m.x - D.h.x) / h, vz = (m.z - D.h.z) / h; const ax = kis((vx - (D.hx ?? vx)) / h, -6, 6), az = kis((vz - (D.hz ?? vz)) / h, -6, 6);
      D.hx = vx; D.hz = vz;
      for (let i = 0; i < 4; i++) { const g = h / 4; D.vx += (-42 * D.sx - 3.2 * D.vx - ax * 0.9) * g; D.vz += (-42 * D.sz - 3.2 * D.vz - az * 0.9) * g; D.sx = kis(D.sx + D.vx * g, -0.22, 0.22); D.sz = kis(D.sz + D.vz * g, -0.22, 0.22); }
    }
    D.h = m;
  };
  const Y1 = () => new V3(D.sx, -1, D.sz).applyQuaternion(mq).negate().normalize();
  if (o.sap) {
    const dik = set.cantaAc?.[y] ?? 0;
    if (id === 'el') {
      // dirsek yanda, ön kol yukarı kalkık (öne uzanmaz); el bilekten yumuşakça aşağı düşer, avuç aşağı
      bak(ua, la, dn(0.2 + dik, -1, -0.06)); bak(la, el, dn(-0.05 - 0.3 * yu, 0.5 + 0.3 * yu, 0.85 - 0.3 * yu));
      elYon(dn(-0.32 - 0.3 * yu, -0.3 - 0.15 * yu, 0.9 - 0.3 * yu), dn(-0.5, -1, -0.2 - 0.3 * yu)); gevsekEl(root, y, TUT.kolda, 1);
    } else {
      bak(ua, la, dn(0.13 + dik, -1, -0.04)); bak(la, el, dn(0.1 + dik * 0.4, -1, 0.12));
      elYon(dn(0.02, -1, 0.08), dn(-1, 0, 0.1)); gevsekEl(root, y, TUT.yumruk, 1);
    }
  } else if (o.zarf) {
    // clutch: el bel hizasında, avuç yukarı; parmaklar alt kenarın altında yan yana, başparmak ön yüzde
    bak(ua, la, dn(0.12, -1, -0.12 - 0.12 * yu)); bak(la, el, dn(-0.35 - 0.12 * yu, -0.55, 0.8 - 0.12 * yu));
    elYon(dn(-0.75 - 0.15 * yu, -0.3, 0.6 - 0.2 * yu), dn(-0.2, 1, -0.3)); gevsekEl(root, y, TUT.clutch, 1);
  } else if (id === 'omuz' && set.cantaO) {
    // omuz askısı: dirsek aşağıda çantanın üstünde, el askının önünde
    const n = cozN(set.cantaO.nk[set.cantaO.el], new V3()), p = cozP(set.cantaO.nk[set.cantaO.el], new V3());
    const T = p.clone().addScaledVector(n, 0.026).add(dn(0.012, -0.083, 0)); zincir(T, dn(0.4, -1, -0.2));
    elYon(dn(-0.34, 1, -0.12), n.clone().negate()); gevsekEl(root, y, TUT.aski, 1);
  }
  else if (id === 'capraz') {
    // çapraz askı: kol askının dışında, çantanın hemen arkasında sarkar
    const dik = set.cantaAc?.[y] ?? 0;
    bak(ua, la, dn(0.15 + dik, -1, -0.13)); bak(la, el, dn(0.05 + dik * 0.3, -1, 0.1));
    elYon(dn(-0.02, -1, 0.12), dn(-1, 0, 0.12)); gevsekEl(root, y, TUT.zarif, 0.8);
  }
  if (w < 1) kolu.forEach((b, i) => b.quaternion.slerp(once[i], 1 - w)), ua.updateMatrixWorld(true);

  if (o.sap) {
    let p, en;
    if (id === 'el') {
      const a = yer(la), b = yer(el), f = b.clone().sub(a).normalize();
      p = a.clone().lerp(b, 0.36).add(new V3(0, (set.cantaKol ?? 0.036) - 0.002, 0)); en = new V3(-f.z, 0, f.x).normalize(); // çanta eni ön kola dik
      en.applyAxisAngle(new V3(0, 1, 0), x * 0.42); // hafif dışa dönük: öne de yüzünü gösterir
    } else {
      const E = elEksen(root, y), k = yer(root.getObjectByName('middle_01_' + y)), k2 = yer(root.getObjectByName('middle_02_' + y));
      p = k.lerp(k2, 0.45).addScaledVector(E.N, 0.021).add(new V3(0, -0.004, 0)); en = E.R.clone().setY(0).normalize();
    }
    sarkac(p);
    const Y = Y1(), X = en.clone().addScaledVector(Y, -en.dot(Y)).normalize(), Z = new V3().crossVectors(X, Y);
    if (Z.dot(id === 'el' ? dn(0, 0, 1) : dn(1, 0, 0)) < 0) X.negate(), Z.negate();
    gYaz(p.addScaledVector(Y, -(o.h + o.sap[1] - o.sapR) * boy), X, Y, Z);
  } else if (o.zarf) {
    // alt kenarı avuca ve parmaklara oturur, yüzü başparmağın arkasında; üstü hafifçe gövdeye yaslanır
    const E = elEksen(root, y), k = yer(root.getObjectByName('middle_01_' + y)), X = E.F.clone().multiplyScalar(-x), Y = E.N.clone().addScaledVector(X, -E.N.dot(X)).normalize(), Z = new V3().crossVectors(X, Y);
    gYaz(k.addScaledVector(E.F, 0.045).addScaledVector(E.N, 0.017).addScaledVector(E.R, -0.008), X, Y, Z);
  } else if (set.cantaO) {
    const A = set.cantaO, p = cozP(A.C, new V3()), Z0 = cozN(A.C, new V3()), T = cozN(A.T, new V3());
    sarkac(p);
    // yalnız dışa doğru sallanır (gövdenin içine değil)
    const dis = Math.max(-0.01, D.sx * Z0.clone().applyQuaternion(_q.copy(mq).invert()).x + D.sz * _u.copy(Z0).applyQuaternion(_q).z);
    const X = T, Y = new V3(0, 1, 0).addScaledVector(X, -X.y).normalize().addScaledVector(Z0, -dis * 0.8).normalize(), Z = new V3().crossVectors(X, Y);
    gYaz(p.addScaledVector(Y, -o.h * boy), X, Y, Z);
    askiCiz(set, u, A, boy);
  }
}
function askiCiz(set, u, A, boy) {
  const g = u.kayis.geometry, P = g.attributes.position.array, N = g.attributes.normal.array, L = [], n = [], ters = _mt.copy(set.model.matrixWorld).invert(), e = (u.o.aski / 2) * boy, k = 0.0014;
  for (const b of A.nk) L.push(cozP(b, new V3()).applyMatrix4(ters)), n.push(cozN(b, new V3()).transformDirection(ters));
  const t = new V3(), y = new V3(), nn = new V3(), kose = [[1, 1], [-1, 1], [-1, 1], [-1, -1], [-1, -1], [1, -1], [1, -1], [1, 1]], kn = [[0, 1], [-1, 0], [0, -1], [1, 0]];
  for (let i = 0; i < NK; i++) {
    t.subVectors(L[Math.min(NK - 1, i + 1)], L[Math.max(0, i - 1)]).normalize();
    nn.copy(n[i]).addScaledVector(t, -n[i].dot(t)).normalize(); y.crossVectors(t, nn);
    for (let j = 0; j < 8; j++) {
      const [a, b] = kose[j], [c, d] = kn[j >> 1], o = (i * 8 + j) * 3;
      for (let c3 = 0; c3 < 3; c3++) (P[o + c3] = L[i].getComponent(c3) + y.getComponent(c3) * a * e + nn.getComponent(c3) * b * k), (N[o + c3] = y.getComponent(c3) * c + nn.getComponent(c3) * d);
    }
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
}
/** Dinlenme duruşunda, giysi ya da duruş değişince: askı yolu, kolun çantaya göre açıklığı, kol kalınlığı. an: giysi anahtarı */
export function cantaOlc(set, aglar, an, y) {
  let P = null;
  for (const k in set.parts) if (set.parts[k].kat === 'canta' && set.parts[k].obj.visible) P = set.parts[k].obj;
  if (!P) return void (set.cantaAn = null);
  const u = P.userData.canta, a = `${an}|${u.id}|${y}`;
  if (set.cantaAn === a) return;
  set.cantaAn = a;
  set.model.updateMatrixWorld(true); // modelin dönüşü bu karede değişmiş olabilir: kemik ve model aynı andan okunsun
  const ag = aglar();
  const L = yuzey(set, ag), B = set.B, ml = (b) => set.model.worldToLocal(yer(b));
  set.cantaO = u.o.aski ? askiOlc(set, u.o, u.id, y, L) : null;
  if (!u.o.sap && u.id !== 'capraz') return;
  // elde/kolda asılı çantanın iç kenarı kalçaya, eteğe girmesin: gereken kadar açılır
  const om = ml(B['upperarm_' + y]), dr = ml(B['lowerarm_' + y]), kol = om.distanceTo(dr), tam = kol + dr.distanceTo(ml(B['hand_' + y])), x = YON[y], cap = u.id === 'capraz', tote = u.id === 'tote' || cap;
  const ustY = cap ? om.y - tam + 0.12 : tote ? om.y - tam - 0.1 : om.y - kol - 0.06, altY = cap ? ustY - 0.1 : ustY - u.o.h - u.o.sap[1], z0 = tote ? -0.14 : 0.0, z1 = cap ? 0.05 : tote ? 0.16 : 0.2;
  let en = 0;
  for (const { p } of L) if (p.y < ustY && p.y > altY && p.z > z0 && p.z < z1) en = Math.max(en, p.x * x);
  const ic = tote ? om.x * x + 0.13 * kol + 0.1 * (tam - kol) - (cap ? 0.045 : u.o.d0 / 2) : om.x * x + 0.17 * kol + 0.02 - u.o.w0 * 0.46;
  set.cantaAc = { [y]: kis((en + 0.012 - ic) / (tote ? kol + (tam - kol) * 0.4 : kol), 0, 0.42) };
  // ön kolun kumaşlı yarıçapı: sap kumaşın üstüne otursun
  let r = 0.03, n = 0; const v = new V3(), a0 = ml(B['lowerarm_' + y]), f = ml(B['hand_' + y]).sub(a0), l = f.length(); f.normalize();
  const D = [];
  for (const m of ag) {
    const g = m.geometry.attributes, S = g.skinIndex, W = g.skinWeight, i0 = m.skeleton?.bones.findIndex((b) => b.name === 'lowerarm_' + y);
    if (!S || i0 < 0) continue;
    for (let i = 0; i < g.position.count; i++) { let w = 0; for (let j = 0; j < 4; j++) if (S.getComponent(i, j) === i0) w += W.getComponent(i, j); if (w < 0.7) continue; m.getVertexPosition(i, v); set.model.worldToLocal(m.localToWorld(v)).sub(a0); const t = v.dot(f) / l; if (t > 0.3 && t < 0.55) D.push(v.addScaledVector(f, -v.dot(f)).length()), n++; }
  }
  if (n > 8) D.sort((p, q) => p - q), (r = D[Math.floor(n * 0.9)]);
  set.cantaKol = kis(r, 0.028, 0.075);
}

// Bakımlı saç ve sakal kesimleri: berber elinden çıkmış biçimler. Kökler deriden örneklenir, tutamlar tarama yönünde
// yüzeye yatar; dipte kapatıcı bir kat, üstünde akan katlar vardır. Dosya inmez, cihazda kurulur.
import * as THREE from 'three';
import { kokler, rastgele, ss } from './kil.js';
import { telCiz } from './tel.js';
import { KADIN, kadinTara } from './sac3d.js';

const V3 = THREE.Vector3;
// yumuşak gürültü (öbekler bir arada aksın)
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const gur = (x, y, z) => {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z);
  let t = 0;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) t += h3(X + i, Y + j, Z + k) * (i ? a : 1 - a) * (j ? b : 1 - b) * (k ? c : 1 - c);
  return t * 2 - 1;
};

// ---------------- sakal ----------------
// Bağlama duruşunda cm: a = orta çizgiden uzaklık, y = yükseklik, z = öne. Dudak çizgisi 168.7, burun altı 171, çene ucu 164.
const dudakDisi = (a, y) => ss(1.0, 1.28, Math.hypot(a / 2.5, (y - 168.3) / 1.04));
const mx = Math.max;
const B = {
  /** yanak ve çene. ust: yanak çizgisi kayması, yum: çizginin yumuşaklığı (cm) */
  yanak(a, y, z, { ust = 0, yum = 1, boyun = 0 } = {}) {
    const u = Math.min(1, mx(0, (12.4 - z) / 5.4)), yc = 169.6 + 4.6 * Math.pow(u, 1.5) + ust + 0.16 * Math.sin(z * 4.1) + 0.1 * Math.sin(z * 9.7 + a);
    const yn = 162.9 + mx(0, 9.6 - z) * 1.12 + boyun;
    return ss(yc + yum * 0.8, yc - yum * 1.2, y) * ss(yn - yum, yn + yum, y) * ss(4.9, 7.2, z) * (y > 170.8 ? ss(6.6, 7.2, z) : 1);
  },
  favori: (a, y, z, { yum = 1 } = {}) => (a < 4 ? 0 : ss(6.2, 6.9, z) * ss(9.7 + yum * 0.8 - (y - 172) * 0.04, 8.7 - yum * 0.6 - (y - 172) * 0.04, z) * ss(170.0, 171.4, y) * ss(180, 175.4, y) * (1 - 0.35 * ss(171, 176, y))),
  /** bıyık: burun kanadından ağız köşesine. en: ağız köşesinden taşma, alt/ust: bandın kayması */
  biyik(a, y, z, { en = 3.6, ust = 0, alt = 0, orta = 1 } = {}) {
    if (z < 10.6) return 0;
    const bu = 171.05 + ust - 0.34 * Math.pow(mx(0, a - 0.8), 1.3), ba = 169.0 + alt - 0.5 * mx(0, a - 2.2);
    return ss(ba - 0.3, ba + 0.3, y) * ss(bu + 0.2, bu - 0.5, y) * ss(en + 0.6, en - 0.6, a) * (orta + (1 - orta) * ss(0.05, 0.45, a));
  },
  /** ağız köşesinden çeneye inen kol */
  kol: (a, y, z, { ic = 2.5, dis = 3.5 } = {}) => (z < 9.5 ? 0 : ss(9.6, 11.2, z) * ss(ic - 0.35, ic + 0.25, a) * ss(dis + 0.45, dis - 0.35, a) * ss(170, 169.2, y) * ss(163, 164.6, y)),
  tutam: (a, y, z) => (z < 11 ? 0 : ss(1.0, 0.45, a) * ss(167.4, 167.0, y) * ss(164.6, 165.6, y)),
  cene: (a, y, z, { en = 2.4, ust = 166.6 } = {}) => (z < 8.6 ? 0 : ss(8.6, 10.4, z + (2.4 - a) * 0.6) * ss(en + 0.7, en - 0.5, a) * ss(ust + 0.4, ust - 0.4, y) * ss(162.4, 163.6, y)),
};
const tam = (o = {}) => (a, y, z) => mx(B.yanak(a, y, z, o), B.favori(a, y, z, o), B.biyik(a, y, z));
/** Alt dudağın iki yanındaki doğal seyreklik */
const seyrek = (a, y, z, g) => 1 - g * ss(0.6, 1.0, a) * ss(2.4, 1.9, a) * ss(165.8, 166.3, y) * ss(167.6, 167.1, y) * (z > 11 ? 1 : 0);
const cene = (a, y, z) => ss(168.6, 165.2, y) * ss(7.5, 10.5, z);
// yog: yoğunluk · boy: cm · sik: tutam/cm² · en: tutam yarı eni (cm) · kil: tutamdaki kıl · kalk: yüzeyden kalkış · boya: derideki gölge
const KISA = { sik: 62, en: 0.05, kil: 4, kalk: 0.26, boya: 1, uc: 0.45, bol: 1, seyrek: 0.12 };
const ORTA = { sik: 78, en: 0.05, kil: 5, kalk: 0.34, boya: 1, uc: 0.5, bol: 1, seyrek: 0.12, dolgun: 1 };
const DOLGUN = { sik: 74, en: 0.06, kil: 5, kalk: 0.42, boya: 1, uc: 0.6, bol: 2, seyrek: 0.12, dolgun: 1 };
const KIRLI = { sik: 95, en: 0.007, kil: 1, kalk: 0.1, uc: 0.2, bol: 1, seyrek: 0.4 };
const BIYIK = { sik: 70, en: 0.062, kil: 5, kalk: 0.2, boya: 1, uc: 0.45, bol: 2, seyrek: 0 };
const kirliYog = (a, y, z) => tam({ ust: 0.1, yum: 1.15 })(a, y, z) * (0.5 + 0.5 * mx(cene(a, y, z), ss(4, 2.2, a) * ss(168.6, 169.2, y), ss(170, 166, y) * ss(6.5, 8.5, z) * 0.9));
const SAKAL = {
  sakal__kirli: { ...KIRLI, yog: kirliYog, boy: () => 0.34, boya: 0.78, leke: 0.3 },
  sakal__agirkirli: { ...KISA, sik: 118, en: 0.015, kil: 2, kalk: 0.12, boya: 0.9, leke: 0.2, seyrek: 0.3, yog: (a, y, z) => 0.55 * kirliYog(a, y, z) + 0.45 * tam({ yum: 0.95 })(a, y, z), boy: () => 0.4 },
  sakal__kisa: { ...KISA, yog: tam({ ust: -0.1 }), boy: (a, y, z) => 0.6 + 0.22 * cene(a, y, z) },
  sakal__fade: { ...KISA, yog: (a, y, z) => tam({ ust: -0.3 })(a, y, z) * (0.16 + 0.84 * ss(174.5, 167.5, y)), boy: (a, y, z) => 0.2 + 0.7 * ss(172.5, 166, y) },
  sakal__italyan: { ...ORTA, yog: tam({ ust: -0.5, boyun: 0.4, yum: 0.8 }), boy: (a, y, z) => 0.7 + 0.6 * cene(a, y, z) },
  sakal__dolgunkisa: { ...ORTA, yog: tam(), boy: (a, y, z) => 0.95 + 0.75 * cene(a, y, z) },
  sakal__dolgun: { ...DOLGUN, yog: tam(), boy: (a, y, z) => 1.0 + 1.5 * cene(a, y, z) + 0.5 * ss(171, 167, y) * ss(6, 8, z) },
  sakal__daginik: { ...DOLGUN, yog: tam(), boy: (a, y, z) => 1.1 + 3.2 * cene(a, y, z) + 0.7 * ss(171, 167, y) * ss(6, 8, z) }, // uzun bakımlı
  sakal__yanak: { ...ORTA, yog: (a, y, z) => mx(B.yanak(a, y, z) * (a < 2.9 && z > 10.5 ? ss(168.5, 167.4, y) : 1), B.favori(a, y, z)), boy: (a, y, z) => 0.95 + 0.8 * cene(a, y, z) },
  sakal__cene: { ...KISA, yog: (a, y, z) => mx(B.yanak(a, y, z, { ust: -3.0 + 1.5 * ss(9, 6.5, z), yum: 0.7 }) * (z > 11 ? ss(166.7, 166.0, y) : 1), B.favori(a, y, z) * ss(9.4, 7.8, z)), boy: () => 0.55 },
  sakal__fransiz: { ...ORTA, dolgun: 0, yog: (a, y, z) => mx(B.biyik(a, y, z, { en: 3.0 }), B.kol(a, y, z), B.cene(a, y, z, { en: 2.8 }), B.tutam(a, y, z)), boy: (a, y, z) => 0.75 + 0.5 * cene(a, y, z) },
  sakal__keci: { ...ORTA, yog: (a, y, z) => mx(B.cene(a, y, z, { en: 2.2 }) * ss(10.4, 12.2, z), B.tutam(a, y, z)), boy: (a, y, z) => 0.9 + 1.1 * ss(166.6, 164, y) * ss(2.4, 0.4, a) },
  sakal__vandyke: { ...ORTA, yog: (a, y, z) => mx(B.cene(a, y, z, { en: 1.4 }) * ss(10.4, 12.2, z), B.tutam(a, y, z)), boy: (a, y, z) => 0.8 + 1.3 * ss(166.4, 164, y) * ss(1.6, 0.1, a) },
  // kısa ve doğal: favoriden çeneye tek parça; yanakta kısa ve biraz açık, çenede ve bıyıkta dolgun
  sakal__dogal: { ...KISA, sik: 112, en: 0.021, kil: 2, kalk: 0.13, leke: 0.12, seyrek: 0.25, dipBoy: 0.6,
    yog: (a, y, z) => { const c = cene(a, y, z), on = ss(4.6, 2.6, a) * ss(9, 11, z); return mx(mx(B.yanak(a, y, z, { ust: -0.35, yum: 1.25 }), B.favori(a, y, z, { yum: 1.2 })) * (0.7 + 0.28 * mx(c, on, 0.6 * ss(168.5, 165, y))), 0.95 * B.biyik(a, y, z, { en: 3.7, ust: -0.15, orta: 0.75 }), 0.85 * B.kol(a, y, z, { ic: 2.65, dis: 3.7 })); },
    boya: (a, y, z) => 0.72 + 0.22 * mx(cene(a, y, z), ss(3.8, 2.4, a) * ss(9, 11, z)), boy: (a, y, z) => 0.4 + 0.26 * cene(a, y, z) * ss(4.4, 1.6, a) + 0.16 * ss(168.8, 169.4, y) * ss(4, 3, a) },
  biyik__kirli: { ...KIRLI, yog: (a, y, z) => 0.85 * B.biyik(a, y, z), boy: () => 0.34, boya: 0.78, leke: 0.3 },
  biyik__kisa: { ...BIYIK, en: 0.045, yog: (a, y, z) => B.biyik(a, y, z, { en: 2.9, ust: -0.1 }), boy: () => 0.55 },
  biyik__klasik: { ...BIYIK, yog: (a, y, z) => B.biyik(a, y, z, { en: 3.1 }), boy: (a) => 0.8 + 0.25 * ss(1, 2.6, a) },
  biyik__daginik: { ...BIYIK, yog: (a, y, z) => B.biyik(a, y, z, { en: 3.4 }), boy: (a) => 1.0 + 0.35 * ss(0.8, 1.8, a) - 0.6 * ss(2.2, 3.2, a), kalk: 0.24 }, // doğal, taranmış
  biyik__dolgun: { ...BIYIK, en: 0.07, yog: (a, y, z) => B.biyik(a, y, z, { en: 3.5, ust: 0.1 }), boy: (a) => 1.25 + 0.3 * ss(0.8, 1.8, a) - 0.75 * ss(2.2, 3.3, a), kalk: 0.34 },
  biyik__kalem: { ...BIYIK, en: 0.04, kil: 3, sik: 95, yog: (a, y, z) => 1.5 * B.biyik(a, y, z, { en: 2.9, ust: -0.7, orta: 0.45 }), boy: () => 0.42 },
  biyik__dali: { ...BIYIK, en: 0.05, yog: (a, y, z) => B.biyik(a, y, z, { en: 2.7, ust: -0.35, orta: 0.6 }), boy: (a) => 0.8 + 2.6 * ss(0.7, 2.3, a), kivrim: 1 },
  biyik__atnali: { ...BIYIK, yog: (a, y, z) => mx(B.biyik(a, y, z), B.kol(a, y, z, { ic: 2.6, dis: 3.5 })), boy: () => 0.9 },
};
export const bakimliSakal = (mesh) => mesh in SAKAL;
const yogun = (b, a, y, z) => b.yog(a, y, z) * seyrek(a, y, z, b.seyrek) * (z > 10.5 ? dudakDisi(a, y) : 1);
export function sakalBoya(mesh) {
  const b = SAKAL[mesh];
  return (x, y, z) => {
    if (y < 158 || y > 181 || z < 4.5) return 0;
    // büyüme düzgün değildir: birkaç milimetrelik yumuşak öbekler
    return yogun(b, Math.abs(x), y, z) * (typeof b.boya === 'function' ? b.boya(Math.abs(x), y, z) : b.boya) * (1 + 0.16 * (b.leke ?? 1) * gur(x * 1.3, y * 1.3, z * 1.3) + 0.1 * gur(x * 4, y * 4, z * 4));
  };
}
export function bakimliSakalKur(beden, mesh, isiklandir) {
  const b = SAKAL[mesh], G = beden.geometry, N = G.attributes.normal, idx = beden.userData.idx0 ?? G.index.array, K = b.kivrim ? 8 : 5, kisaMi = b.sik > 100 || b.dipBoy;
  const ks = kokler(beden, idx, (p) => p.y > 1.59 && p.y < 1.8 && p.z > 0.045, (p) => {
    const a = Math.abs(p.x) * 100, y = p.y * 100, z = p.z * 100, d = yogun(b, a, y, z);
    if (d < (b.kil === 1 ? 0.3 : kisaMi ? 0.16 : 0.05)) return null; // kısa sakalda en dış kenarı yalnız derideki gölge taşır: tek tük kıl nokta gibi durur
    // kenarda kıllar seyrek, kısa ve ince: sakal çizgiyle değil incelerek biter
    return [(b.kil > 1 ? 0.25 * d + 0.75 * ss(0.1, 0.75, d) : d) * (z > 10.8 && y > 169 && a < 3.6 ? 1 : 0.72), b.boy(a, y, z) * (kisaMi ? 0.72 + 0.28 * ss(0.1, 0.9, d) : 0.3 + 0.7 * ss(0, 0.9, d)) * (1 - 0.35 * ss(171, 175, y)), ss(0.1, 0.85, d)];
  }, b.sik * 1.4, 11 + mesh.length * 13);
  const nok = new Float32Array(ks.length * K * 4), n = new V3(), q = new V3(), d = new V3(), p = new V3(), dis = new V3();
  const tut = ks.map((k, j) => {
    n.set(0, 0, 0);
    [k.w, k.u, k.v].forEach((w, t) => n.addScaledVector(q.fromBufferAttribute(N, idx[k.i + t]), w));
    n.normalize();
    const x = k.p.x * 100, a = Math.abs(x), y = k.p.y * 100, z = k.p.z * 100, L = k.boy, by = z > 10.6 && y > 168.9 && a < 3.8;
    // orta çizgide kıllar iki yana karışır, arada ten açılmaz
    const s = a < 0.35 ? (k.r2 < 0.5 + x ? 1 : -1) : x < 0 ? -1 : 1;
    const g1 = gur(x * 0.9, y * 0.9, z * 0.9 + 7), g2 = gur(x * 0.9 + 31, y * 0.9, z * 0.9);
    // bıyık ortada aşağı, yana gittikçe dudak boyunca; yanak aşağı ve öne, çene boyunca; çene altı aşağı ve öne
    if (by) d.set(s * (0.12 + 1.15 * ss(0, 1.8, a)), -0.95 + 0.25 * ss(0.8, 2.6, a), 0);
    else d.set(-s * 0.2 * ss(168, 164, y), -1, 0.1 + 0.42 * ss(173, 167, y) * ss(11.5, 7, z));
    d.x += g1 * 0.16 + (k.r - 0.5) * (by ? 0.2 : 0.14);
    d.z += g2 * 0.16 + (k.r2 - 0.5) * 0.14;
    d.addScaledVector(n, -d.dot(n)).normalize();
    const kat = 0.25 + 0.75 * k.r, kalk = b.kalk * (0.35 + 0.9 * kat) * (0.4 + 0.6 * k.ek);
    p.copy(k.p).multiplyScalar(100).addScaledVector(n, 0.05); // çene ucunda kıl deriye gömülmesin
    // dolgun sakalda dış yüzey çeneden aşağı düşen yumuşak bir biçim alır
    dis.copy(n);
    if (b.dolgun && !by) dis.lerp(q.set(x * 0.09, -0.15, 0.8).normalize(), 0.4).normalize();
    const kv = b.kivrim && a > 0.6;
    for (let i = 0; i < K; i++) {
      const t = i / (K - 1);
      nok.set([p.x * 0.01, p.y * 0.01, p.z * 0.01, 0], (j * K + i) * 4);
      if (kv) q.set(s * (1 - 0.35 * t), -0.35 + 1.9 * t * t + (169.9 - y) * 0.35 * (1 - t), -0.3 + 0.12 * t).addScaledVector(n, 0.25 * (1 - t));
      else q.copy(d).addScaledVector(dis, kalk * (1 - 1.25 * t));
      if (b.dolgun) q.y -= 0.35 * t * cene(a, y, z);
      if (b.dolgun && L > 2.4) q.x -= x * 0.16 * t * cene(a, y, z);
      p.addScaledVector(q.normalize(), L / (K - 1));
    }
    return { kar: [[idx[k.i], k.w], [idx[k.i + 1], k.u], [idx[k.i + 2], k.v]], kose: k.kose, en: b.en * 0.01 * (0.75 + 0.5 * k.r2) * (b.kil > 1 ? 0.22 + 0.78 * k.ek * (b.dolgun ? k.ek : 1) : 1) * (by && !mesh.startsWith('biyik') ? 0.6 : 1), kil: b.kil, don: (k.r2 - 0.5) * 0.7, uc: b.uc, kat, r: k.r, n: dis.clone().addScaledVector(n, 0.6).normalize() };
  });
  return telCiz(beden, nok, K, tut, { bol: b.bol, golgeKat: b.dolgun ? 0.5 : 0.35, dip: b.boya < 0.85 ? 0.9 : b.dipBoy ? 0.8 : 0.55, kokDagin: 1, adim: b.kil <= 2 ? 2 : b.dolgun ? 4 : 3, isiklandir });
}

// ---------------- kaş ----------------
// Kaşın orta çizgisi içten dışa: [x, y, yarı kalınlık] cm. Kıllar içte yukarı, sonra dışa yatar; üsttekiler aşağı, alttakiler yukarı
// eğilip ortada buluşur (gerçek kaşın yönü). boy: cm · sik: tutam/cm² · bas: iç uçta seyrelme uzunluğu
const KAS = {
  erkek: {
    kas__k1: { hat: [[1.15, 177.14, 0.4], [2.3, 177.20, 0.46], [3.8, 177.32, 0.42], [5.1, 177.22, 0.27], [6.3, 176.75, 0.1]] },
    kas__k2: { hat: [[1.15, 176.99, 0.36], [2.4, 177.19, 0.42], [3.9, 177.60, 0.36], [4.8, 177.60, 0.26], [6.2, 176.85, 0.09]] },
    kas__k3: { hat: [[1.15, 176.99, 0.36], [2.4, 177.14, 0.42], [3.9, 177.42, 0.34], [5.1, 177.52, 0.22], [6.3, 177.25, 0.08]] },
    kas__k4: { hat: [[1.45, 177.15, 0.24], [2.5, 177.38, 0.27], [3.8, 177.60, 0.23], [4.9, 177.45, 0.17], [6.1, 176.85, 0.07]], sik: 0.85, boy: 0.85 },
    kas__k5: { hat: [[1, 177.15, 0.5], [2.3, 177.25, 0.58], [3.8, 177.45, 0.54], [5, 177.42, 0.38], [6.3, 176.95, 0.14]], sik: 1.15, boy: 1.15 },
    kas__k6: { hat: [[1.05, 177.15, 0.38], [2.4, 177.21, 0.42], [3.9, 177.45, 0.36], [5, 177.35, 0.25], [6.2, 176.85, 0.09]], bas: 1.7 },
  },
  kadin: {
    kas__k1: { hat: [[1.12, 147.08, 0.29], [2.1, 147.26, 0.32], [3.5, 147.56, 0.27], [4.4, 147.42, 0.18], [5.6, 146.72, 0.06]] },
    kas__k2: { hat: [[1.1, 147.09, 0.28], [2.1, 147.24, 0.3], [3.35, 147.52, 0.25], [4.1, 147.45, 0.18], [5.5, 146.65, 0.06]] },
    kas__k3: { hat: [[1.15, 147.09, 0.27], [2.2, 147.21, 0.29], [3.5, 147.43, 0.23], [4.5, 147.42, 0.15], [5.6, 147.05, 0.05]] },
    kas__k4: { hat: [[1.25, 147.13, 0.17], [2.2, 147.29, 0.19], [3.4, 147.47, 0.16], [4.3, 147.35, 0.11], [5.4, 146.85, 0.045]], sik: 0.85, boy: 0.8 },
    kas__k5: { hat: [[0.95, 147.18, 0.38], [2.1, 147.32, 0.43], [3.4, 147.47, 0.37], [4.5, 147.25, 0.25], [5.7, 146.65, 0.09]], sik: 1.1, boy: 1.1 },
    kas__k6: { hat: [[1, 147.15, 0.3], [2.1, 147.24, 0.32], [3.4, 147.44, 0.27], [4.4, 147.28, 0.17], [5.5, 146.75, 0.06]], bas: 1.6 },
  },
};
// kadın kaşı da dolu dursun: seçilen biçim aynı, gövdesi biraz kalın
for (const k in KAS.kadin) for (const h of KAS.kadin[k].hat) h[2] = h[2] * 1.1 + 0.01;
for (const k in KAS.erkek) for (const h of KAS.erkek[k].hat) h[2] *= 0.86;
export const telliKas = (beden, mesh) => !!KAS[beden]?.[mesh];
/** a noktasında kaşın [y, yarı kalınlık, eğim] değeri (yumuşak eğri) */
function kasHat(h, a) {
  let i = 0;
  while (i < h.length - 2 && a > h[i + 1][0]) i++;
  const p1 = h[i], p2 = h[i + 1], eg = (j, e) => (j <= 0 ? (h[1][e] - h[0][e]) / (h[1][0] - h[0][0]) : j >= h.length - 1 ? (h[j][e] - h[j - 1][e]) / (h[j][0] - h[j - 1][0]) : (h[j + 1][e] - h[j - 1][e]) / (h[j + 1][0] - h[j - 1][0]));
  const L = p2[0] - p1[0], t = Math.min(1, mx(0, (a - p1[0]) / L)), t2 = t * t, t3 = t2 * t;
  const f = (e) => (2 * t3 - 3 * t2 + 1) * p1[e] + (t3 - 2 * t2 + t) * L * eg(i, e) + (3 * t2 - 2 * t3) * p2[e] + (t3 - t2) * L * eg(i + 1, e);
  return [f(1), mx(0.03, f(2)), eg(i, 1) * (1 - t) + eg(i + 1, 1) * t];
}
const kasYog = (b, a, y) => {
  const h = b.hat, a0 = h[0][0], a1 = h[h.length - 1][0], [yc, w] = kasHat(h, a), v = (y - yc) / w;
  return ss(a0 - 0.12, a0 + (b.bas ?? 1), a) * ss(a1 + 0.1, a1 - 0.5, a) * ss(1.12, 0.45, Math.abs(v)) + 0.45 * ss(a0 - 0.2, a0 + 0.25, a) * ss(a0 + 1.3, a0 + 0.7, a) * ss(1.1, 0.3, Math.abs(v));
};
/** Kaşın altındaki yumuşak renk: kılların arası boş kalmaz */
export function kasBoya(beden, mesh) {
  const b = KAS[beden][mesh];
  return (x, y, z) => (z < 7 ? 0 : 0.8 * mx(0, Math.min(1, 1.1 * kasYog({ ...b, bas: (b.bas ?? 1) * 1.4 }, Math.abs(x), y))));
}
export function telliKasKur(beden, cins, mesh, isiklandir) {
  const b = KAS[cins][mesh], er = cins === 'erkek', G = beden.geometry, N = G.attributes.normal, idx = beden.userData.idx0 ?? G.index.array, K = 4, h = b.hat;
  const y0 = h[0][1] / 100, a0 = h[0][0], a1 = h[h.length - 1][0];
  const ks = kokler(beden, idx, (p) => Math.abs(p.y - y0) < 0.03 && p.z > 0.07 && Math.abs(p.x) < 0.085, (p) => {
    const d = kasYog(b, Math.abs(p.x) * 100, p.y * 100);
    return d < 0.05 ? null : [Math.min(1, 1.25 * d), 1];
  }, (er ? 400 : 480) * (b.sik ?? 1), 41 + mesh.charCodeAt(6) * 7);
  const nok = new Float32Array(ks.length * K * 4), n = new V3(), q = new V3(), d = new V3(), p = new V3();
  const tut = ks.map((k, j) => {
    n.set(0, 0, 0);
    [k.w, k.u, k.v].forEach((w, t) => n.addScaledVector(q.fromBufferAttribute(N, idx[k.i + t]), w));
    n.normalize();
    const x = k.p.x * 100, a = Math.abs(x), s = x < 0 ? -1 : 1, y = k.p.y * 100, [yc, w, eg] = kasHat(h, a), v = Math.max(-1.1, Math.min(1.1, (y - yc) / w)), u = (a - a0) / (a1 - a0);
    const ic = ss(0.34, 0, u), L = (er ? 0.62 : 0.5) * (b.boy ?? 1) * (0.75 + 0.45 * k.r2) * (0.72 + 0.28 * ss(0, 0.2, u)) * (1 - 0.42 * ss(0.55, 1, u));
    const kay = (k.r - 0.5) * 0.16 + 0.12 * gur(x * 1.7, y * 1.7, 3);
    p.copy(k.p).multiplyScalar(100).addScaledVector(n, 0.012);
    for (let i = 0; i < K; i++) {
      const t = i / (K - 1);
      nok.set([p.x * 0.01, p.y * 0.01, p.z * 0.01, 0], (j * K + i) * 4);
      // içte dik başlar, ucuna doğru kaşın çizgisine yatar
      d.set(s, eg + ic * (1.15 - 0.95 * t) + (1 - ic) * (0.24 - 0.26 * t) - v * (0.5 + 0.2 * t) * (1 - 0.3 * ic) + kay, 0);
      d.addScaledVector(n, -d.dot(n)).normalize().addScaledVector(n, 0.2 - 0.2 * t);
      p.addScaledVector(d.normalize(), L / (K - 1));
    }
    return { kar: [[idx[k.i], k.w], [idx[k.i + 1], k.u], [idx[k.i + 2], k.v]], kose: k.kose, en: (er ? 0.0095 : 0.0075) * 0.01 * (0.8 + 0.4 * k.r2), kil: 1, don: (k.r2 - 0.5) * 0.5, uc: 0.35, kat: 0.35 + 0.65 * k.r, r: k.r, n: n.clone() };
  });
  return telCiz(beden, nok, K, tut, { bol: 1, adim: 2, golgeKat: 0, dip: 1.4, kokDagin: 0.3, isiklandir });
}

// ---------------- kirpik ----------------
// Göz kapağının ön kenarı (içten dışa): [x, y, z] cm erkek ağında; iki bedende köşe düzeni aynı olduğundan köşe numarası bir kez bulunur
const KAPAK_UST = [7452, 12454, 7446, 7393, 7392, 7398, 7401, 7404, 7410];
const KAPAK_ALT = [7445, 7442, 12450, 7436, 14509, 7428, 14511, 7422];
const KIRPIK = { kirpik__r1: { boy: 1, sik: 1 }, kirpik__r2: { boy: 1.15, sik: 1.1 }, kirpik__r3: { boy: 1.35, sik: 1.25 } };
export const telliKirpik = (mesh) => mesh in KIRPIK;
export function telliKirpikKur(beden, cins, mesh, isiklandir) {
  const G = beden.geometry, P = G.attributes.position, N = G.attributes.normal, o = KIRPIK[mesh], er = cins === 'erkek', K = 5, rnd = rastgele(57), tut = [], yol = [], v = new V3(), w = new V3(), d = new V3();
  // öbür göz: aynadaki en yakın köşe
  const ayna = (i) => { let e = 1e9, en = i; const x = -P.getX(i), y = P.getY(i), z = P.getZ(i); for (let j = 0; j < P.count; j++) { const m = (P.getX(j) - x) ** 2 + (P.getY(j) - y) ** 2 + (P.getZ(j) - z) ** 2; if (m < e) (e = m), (en = j); } return en; };
  for (const s of [1, -1]) for (const ust of [1, 0]) {
    const h = (ust ? KAPAK_UST : KAPAK_ALT).map((i) => (s > 0 ? i : ayna(i))), sayi = Math.round((ust ? (er ? 62 : 86) : er ? 26 : 34) * o.sik);
    for (let j = 0; j < sayi; j++) {
      const t = ust ? (j + 0.5 * rnd()) / sayi : 0.12 + 0.88 * ((j + 0.7 * rnd()) / sayi), u = t * (h.length - 1), i = Math.min(h.length - 2, Math.floor(u)), f = u - i;
      v.fromBufferAttribute(P, h[i]).lerp(w.fromBufferAttribute(P, h[i + 1]), f).multiplyScalar(100);
      // dışa doğru yelpaze: içte kısa ve dik, dışta uzun ve yana
      const yan = -0.35 + 1.25 * t, L = (ust ? (er ? 0.5 : 0.66) : er ? 0.2 : 0.27) * (ust ? o.boy : 1) * (0.62 + 0.55 * Math.sin(Math.min(1, t * 1.15) * 2.4)) * (0.8 + 0.35 * rnd());
      const kay = (rnd() - 0.5) * 0.3, p = v.clone(), nk = [];
      for (let e = 0; e < K; e++) {
        const c = e / (K - 1);
        nk.push(p.x * 0.01, p.y * 0.01, p.z * 0.01, 0);
        // önce öne, sonra yukarı kıvrılır; alttakiler aşağı ve öne
        if (ust) d.set(s * (yan * 0.75 + kay), -0.25 + 1.3 * c, 1 - 0.3 * c);
        else d.set(s * (yan * 0.6 + kay), -0.75 + 0.35 * c, 0.75);
        p.addScaledVector(d.normalize(), L / (K - 1));
      }
      yol.push(nk);
      tut.push({ kose: h[i], kar: [[h[i], 1 - f], [h[i + 1], f]], en: (ust ? 0.012 : 0.006) * 0.01 * (er ? 0.9 : 1.1), kil: 1, don: 0, uc: 0.05, dip: 1, kat: 1, r: rnd(), n: new V3(0, 0.3, 1).normalize() });
    }
  }
  const nok = new Float32Array(yol.length * K * 4);
  yol.forEach((y, j) => nok.set(y, j * K * 4));
  return telCiz(beden, nok, K, tut, { bol: 2, golgeKat: 0, dip: 1, kokDagin: 0, isiklandir });
}

// ---------------- erkek saçı ----------------
// Q: kafa merkezinden birim yön (x yana, y yukarı, z öne). ust(q): 1 = uzun üst bölüm, 0 = kısa yan. boy, kabar: cm.
// kisa: yanların boyu [üstte, altta] · fade: yanın [tam, bitiş] yüksekliği · tutam: uçların öbekleşmesi · kay/once: tutamın katı köküne göre
const on3 = (q) => ss(0.3, 0.7, q.z), ax = (q) => Math.abs(q.x);
const ustu = (a, b, one = 0.32) => (q) => ss(a, b, q.y + one * on3(q));
const FADE = { kisa: [0.75, 0.14], fade: [0.42, -0.3], favori: 0.6 }, SKIN = { kisa: [0.5, 0.1], fade: [0.52, 0.1] }, DUZ = { kisa: [1.05, 0.3], fade: [0.12, -0.72], favori: 1 };
const quiff = (o) => ({
  ust: ustu(0.48, 0.6), boy: (q) => o.boy * (1 - 0.35 * ss(0.2, -0.7, q.z)), kabar: (q) => (0.9 + o.kalk * ss(-0.1, 0.6, q.z)) * (1 - 0.6 * ss(0.35, 0.8, ax(q))),
  yon: (q, d) => d.set((o.yana ?? 0.3) + q.x * 0.35, 0.55 * on3(q), -0.9), kay: 0.3, once: (q) => ss(-0.8, 0.7, q.z), kivrim: o.kivrim ?? 0.32, tutam: o.tutam ?? 0.55, acik: 1, ...o.yan,
});
const geriye = (o) => ({
  ust: ustu(o.sinir ?? 0.47, (o.sinir ?? 0.47) + 0.1, 0.35), boy: (q) => o.boy * (1 - 0.3 * ss(0.2, -0.7, q.z)), kabar: (q) => (0.8 + o.kalk * ss(-0.1, 0.62, q.z)) * (1 - 0.72 * ss(0.3, 0.75, ax(q))),
  yon: (q, d) => d.set(q.x * 0.25 - 0.22, 0.1, -1), kay: 0.5, once: (q) => ss(-0.8, 0.7, q.z), kivrim: 0.1, tutam: 0.25, acik: 1, ...o.yan,
});
/** Ortadan ya da yandan ayrılan perde: ayrımda kalkar, alnın iki yanından yay çizerek iner, uçları hafif dışa döner */
const perde = (o) => ({
  ust: ustu(o.sinir ?? 0.3, (o.sinir ?? 0.3) + 0.14, 0.35), boy: (q) => o.boy * (1 - 0.34 * ss(0.35, -0.5, q.z)), perde: 1, ayrim: o.ayrim ?? 0,
  kabar: (q) => 1.15 + ((o.kalk ?? 1.3) - 0.7) * ss(-0.3, 0.6, q.z) + 0.75 * ss(0.25, 0.65, ax(q)) * ss(-0.2, 0.4, q.z), kalkis: 1.2, kay: 0.6, once: (q) => 1 - ss(0, 0.85, ax(q)), kivrim: 0.18, tutam: o.tutam ?? 0.55, dalga: o.dalga ?? 0.2, ...o.yan,
});
const SAC = {
  sac__buzz: { ust: () => 0, kisa: [0.55, 0.4], fade: [0.1, -0.6], kivrim: 0.1, ince: 0.03, favori: 0.8 },
  // tepeden öne ve yana düşen kalın tutamlar, alında kırık bir kahkül; yanlar deriye iner
  sac__kisacrop: { ust: ustu(0.42, 0.56), boy: (q) => 3.4 - 0.7 * on3(q), kabar: (q) => (1.5 - 0.85 * on3(q)) * (1 - 0.45 * ss(0.45, 0.9, ax(q))), yon: (q, d) => d.set(q.x * 1.1 + 0.12, q.y - 1.05, q.z + 0.55), kay: 0.25, once: (q) => ss(0.8, -0.3, q.z), kivrim: 0.55, tutam: 0.95, obek: 20, boyFark: 0.35, ...FADE },
  // öne taranmış, alna düşen dokulu kesim
  sac__shag_f: { ust: ustu(0.46, 0.58), boy: (q) => 4.4 - 1.3 * on3(q), kabar: (q) => (1.5 - 0.5 * on3(q)) * (1 - 0.5 * ss(0.4, 0.85, ax(q))), yon: (q, d) => d.set(0.2 + q.x * 0.35, -0.1, 1), kay: 0.45, once: (q) => ss(0.7, -0.5, q.z), kivrim: 0.4, tutam: 0.6, ...FADE },
  sac__daginikquiff: quiff({ boy: 5.2, kalk: 1.9, yan: DUZ }),
  sac__daginikquiff_f: quiff({ boy: 5.2, kalk: 1.9, yan: FADE }),
  sac__quiff_kisaon: quiff({ boy: 3.6, kalk: 1.2, yan: FADE, yana: 0.5 }),
  sac__yuksekquiff: quiff({ boy: 6.4, kalk: 3.0, yan: SKIN, yana: 0.15, kivrim: 0.2 }),
  sac__hacimliquiff: geriye({ boy: 8, kalk: 3.0, yan: DUZ }), // pompadur
  sac__geri: geriye({ boy: 7, kalk: 2.0, yan: DUZ }),
  sac__undercut: geriye({ boy: 9, kalk: 1.2, yan: SKIN, sinir: 0.44 }),
  // yandan ayrık, karşı yana ve arkaya taranmış klasik kesim
  sac__shag: { ...geriye({ boy: 7.5, kalk: 1.5, yan: DUZ }), ust: (q) => ss(0.45, 0.56, q.y + 0.35 * on3(q)) * ss(0.5, 0.44, q.x), yon: (q, d) => d.set(-0.95 + 0.5 * ss(0.2, -0.6, q.z), 0.25 * on3(q), -0.6), kabar: (q) => (0.9 + 1.5 * on3(q)) * (1 - 0.6 * ss(0.4, 0.9, ax(q))), once: (q) => ss(-0.7, 0.45, q.x), kay: 0.6, cizgi: 0.46 },
  // yandan ayrılıp öne kabararak karşı yana savrulan kesim: şakağın üstünde arkaya döner, kulağa inmez; yanlar ve ense kademeli kısalır
  sac__savruk: { arka: 1.1, ust: (q) => ss(0.42 - 0.2 * ss(0, -0.6, q.z), 0.56, q.y + 0.3 * on3(q)), boy: (q) => (q.x > 0.36 ? 4.2 : 8.2 - 2.6 * ss(0.3, -0.6, q.z) - 1.6 * ss(-0.35, -0.7, q.x)), kabar: (q) => (0.85 + 1.75 * on3(q) * ss(-0.8, 0.1, q.x)) * (1 - 0.55 * ss(0.45, 0.85, ax(q))),
    yon: (q, d) => { const sag = ss(0.26, 0.42, q.x), t = ss(0, -0.6, q.x), on = on3(q), in_ = ss(0.4 - 0.14 * on, 0.66 - 0.14 * on, q.y); return d.set(-1 + 0.8 * t + 1.1 * sag, 0.5 * on * (1 - t) * (1 - sag) - (0.75 * t + 0.3 * sag) * in_, (-0.45 - 0.35 * (1 - on)) * (1 - sag) - 1.0 * sag - 0.45 * t * (1 - 0.6 * on * in_)); },
    once: (q) => ss(-0.7, 0.4, q.x) * 0.6 + 0.4 * on3(q), kay: 0.45, kivrim: 0.22, tutam: 0.62, obek: 16, boyFark: 0.2, dalga: 0.12, acik: 1, ...DUZ },
  // orta boy, kulağın arkasından enseye akan
  sac__hacimlishag: { ...geriye({ boy: 12, kalk: 1.7, yan: { kisa: [3, 2], fade: [-0.5, -0.9], favori: 0.9 }, sinir: 0.0 }), yon: (q, d) => d.set(q.x * 0.25 - 0.12, 0.12 - 0.55 * ss(0.5, 0, q.y) - 0.8 * ss(0, -0.7, q.z), -1), kabar: (q) => 0.7 + 1.6 * ss(0.2, 0.75, q.y), kivrim: 0.2, tutam: 0.5, dalga: 0.22 },
  sac__shag_ayrik: perde({ boy: 10, ayrim: 2.6, tutam: 0.42, yan: { kisa: [2.2, 1.2], fade: [-0.3, -0.75], favori: 0.95 } }),
  sac__perdelim: perde({ boy: 11, tutam: 0.42, yan: { kisa: [2.2, 1.2], fade: [-0.3, -0.75], favori: 0.95 } }),
  sac__perdelim_f: perde({ boy: 10.5, sinir: 0.42, yan: FADE }),
  sac__ortaayrik: perde({ boy: 8, sinir: 0.4, kalk: 1.5, dalga: 0.3, yan: DUZ }),
  sac__ortaayrik_f: perde({ boy: 8, sinir: 0.42, kalk: 1.5, dalga: 0.3, yan: FADE }),
};
export const bakimliSac = (beden, mesh) => mesh in (beden === 'erkek' ? SAC : KADIN);

/** Saç dibi boyası: çevredeki köklerin sıklığı ve boyu; saç çizgisinde yumuşar */
function dipBoya(h, kokBoya, tepeDolu, cizgi, dolu = 22, bos = 1) {
  const { M } = h, HU = 1.2, huc = new Map(), an = (x, y, z) => Math.floor(x / HU) * 10007 + Math.floor(y / HU) * 101 + Math.floor(z / HU), S = new V3(), or = 11000 / h.ks.length;
  for (const [c, w] of kokBoya) { const a = an(c.x, c.y, c.z); (huc.get(a) ?? huc.set(a, []).get(a)).push([c, w]); }
  return (x, y, z) => {
    S.set(x, y, z);
    if (y < M.y - 9 || S.distanceTo(M) > 13) return 0;
    const iz = cizgi ? 1 - 0.12 * ss(0.3, 0.05, Math.abs(x - cizgi(z))) : 1;
    if (tepeDolu && (y - M.y) / S.distanceTo(M) > 0.78) return iz;
    let t = 0, ag = 0;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++)
      for (const [c, w] of huc.get(an(x + i * HU, y + j * HU, z + k * HU)) ?? []) { const e = c.distanceToSquared(S) / (HU * HU); if (e < 1) (t += w * (1 - e)), (ag += 1 - e); }
    return iz * ss(bos, dolu, ag * or) * Math.pow(t / Math.max(ag, 0.01), 0.75) * (1 + 0.08 * gur(x * 2, y * 2, z * 2));
  };
}

export function bakimliSacKur(mesh, kabuk, h, { ombre, isiklandir }) {
  const b = SAC[mesh], K = 9, { M, R, kafa, q } = h, Q = new V3(), N = new V3(), D = new V3(), p = new V3(), d = new V3(), T = new V3(), rnd = rastgele(77);
  const yollar = [], tut = [], kokBoya = [], acik = !!b.acik; // acik: ön saç kalkık, saç çizgisi görünür
  if (b.favori && !h.favori) {
    // kabukta favori yoktur: şakaktan kulağın önüne inen kökler burada eklenir, aşağı doğru daralıp seyrelir
    h.favori = 1;
    const yk = new Map(), r0 = rastgele(131), sik = h.ks.length / 11000;
    for (const k of h.ks) if (k.c.z > 5 && k.c.y < M.y + 4) { const s = Math.sign(k.c.x); if (!yk.has(s) || k.c.y < yk.get(s).c.y) yk.set(s, k); }
    for (const s of [1, -1]) for (let i = 0; i < 1000 * b.favori * sik && yk.has(s); i++) {
      const v = r0(), y = 180.8 - 6.4 * v, fr = r0(), z = 6.1 + 0.2 * v + fr * (3.1 - 1.3 * v), c = new V3(s * 7, y, z).sub(M);
      if (r0() < ss(0.7, 1, v) * 0.75 + 0.6 * ss(8.3, 9.3, z + 1.2 * v)) continue;
      c.multiplyScalar((kafa(c) + 0.05) / c.length()).add(M);
      h.ks.push({ kose: yk.get(s).kose, c, ek: 1, r: r0(), r2: r0(), boyK: 0.9, kat: 0.5, fv: 1 - v, fr });
    }
  }
  for (const k of h.ks) {
    // saç çizgisi cetvelle çizilmiş durmaz: kökler dalgalı bir sınırda seyrelerek başlar
    const ken = ss(0.05, 0.5, k.ek + 0.16 * gur(k.c.x * 1.1, k.c.y * 1.1, 3) + 0.08 * gur(k.c.x * 3.3, k.c.y * 3.3, 9));
    q(k.c, Q);
    if (b.favori && k.c.y < 178 && Math.hypot((k.c.z - 4.1) / 2.3, (k.c.y - 173.9) / 3.6) < 1) continue; // kulağın üstünde kıl olmaz
    const cizgide = Q.z > 0.1 && ken < 0.9, sk = b.favori ? ss(0.62, 0.5, Q.y) * ss(0.05, 0.25, Q.z) * ss(0.45, 0.65, ax(Q)) : 0; // sk: şakak kenarı
    if (cizgide && rnd() > 0.12 + 0.88 * ken) continue;
    if (k.fv == null && Q.y < 0.2 && Q.z > 0.05 && (b.favori || ken < 0.8)) continue; // favorinin önünde tek tük kıl kalmasın
    const u = b.ust(Q), ayr = !!b.perde, s = ayr ? (k.c.x - b.ayrim < 0 ? -1 : 1) : 1;
    // yanlar: aşağı indikçe kısalır
    const sakak = ss(-0.3, -0.02, Q.z), f = ss(b.fade[1], b.fade[0], Q.y) * (1 - sakak * (b.favori ? 0.75 * ss(-0.05, -0.5, Q.y) : ss(0.36, 0.0, Q.y))), kis = k.fv != null ? 0.34 + 0.3 * k.fv : b.kisa[1] + (b.kisa[0] - b.kisa[1]) * f * (1 + (b.arka ?? 0.5) * f * ss(0, -0.6, Q.z)), uzun = rnd() < u;
    const bebek = uzun && Q.z > 0.15 && Q.y < 0.85 && (k.r2 > 0.4 ? k.r2 < 0.8 : ken < 0.6);
    kokBoya.push([k.c, (uzun ? 1 : k.fv != null ? b.favori * (0.4 + 0.5 * k.fv) * (1 - 0.85 * ss(0.35, 1, k.fr)) : f) * (!acik ? (cizgide ? 0.03 + 0.97 * ken * ken : 1) : Math.max(cizgide ? 0.95 * ss(0.8, 1, ken) * (uzun ? 1 : ken) * (1 - 0.75 * sk) : 0, ss(0.1 + 0.2 * sk, 0.5 + 0.7 * sk, k.ek) * (1 - 0.3 * sk))), uzun]);
    if (b.ince && k.fv != null) continue; // sıfıra yakın kesimde favori yalnız gölgedir
    if (!uzun && cizgide && rnd() > ken * ken) continue;
    if (uzun ? k.r2 > 0.4 && !bebek : k.r2 > f * 1.25 + (b.fade[1] < -0.3 ? 0.3 : 0)) continue;
    // uzun bölümde az ve geniş, yanlarda sık ve ince tutam
    const kat = bebek ? 0.15 + 0.6 * rnd() : uzun ? b.kay * b.once(Q) + (1 - b.kay) * Math.pow(rnd(), 0.75) : 0.4 + 0.6 * rnd();
    const g1 = gur(k.c.x * 0.45, k.c.y * 0.45, k.c.z * 0.45), g2 = gur(k.c.x * 0.45 + 9, k.c.y * 0.45, k.c.z * 0.45);
    const L = (uzun ? b.boy(Q) : kis) * (0.82 + 0.18 * kat) * (uzun && ayr ? Math.pow(k.boyK, 0.35) : k.boyK) * (uzun ? (0.45 + 0.55 * u) * (1 + (b.boyFark ?? 0.12) * g2) : 1) * (bebek ? 0.3 + 0.4 * rnd() : 1), adim = L / (K - 1);
    p.copy(k.c);
    let sy = 0;
    const yol = [p.x, p.y, p.z];
    for (let i = 1; i < K; i++) {
      const t = i / (K - 1);
      q(p, Q);
      N.set(Q.x / R.x, Q.y / R.y, Q.z / R.z).normalize();
      if (uzun && ayr) {
        const yan = ss(0.35, 0.85, ax(Q)), on = ss(0.1, 0.5, Q.z);
        D.set((s * on + Q.x * 0.9 * (1 - on)) * (1 - 0.9 * yan), -0.3 * on - 1.4 * yan, 0.5 * on * (1 - 0.8 * yan) - 1.2 * ss(0.5, 0.05, Q.z) * (1 - 0.65 * yan));
      } else if (uzun) b.yon(Q, D);
      else D.set(Q.x * 0.1, -1, -0.55 * ss(-0.4, 0.4, Q.z)); // yan ve ense: aşağı ve hafif geriye
      D.normalize();
      D.addScaledVector(T.crossVectors(N, D), g1 * b.kivrim + (k.r - 0.5) * 0.16 + (uzun && b.dalga ? b.dalga * Math.sin(sy * 0.75 + g2 * 2 + (s > 0 ? 0 : 1.2)) : 0));
      D.addScaledVector(N, -D.dot(N)).normalize();
      if (i === 1) d.copy(D);
      else d.lerp(D, 0.6).normalize();
      sy += adim;
      p.addScaledVector(d, adim);
      // tarama yüzeyi: kesimin biçimi yüksekliği belirler; perdede uç yüzden biraz ayrılır
      const yuk = uzun ? 0.12 + kat * b.kabar(Q) * (0.3 + 0.7 * ss(0, 1, ayr ? Math.max(b.ust(Q), 0.75) : b.ust(Q))) * (1 + 0.18 * g2) * ss(0, b.kalkis ?? 2.6, sy) * (ayr ? 1 - 0.25 * t : 1 - 0.5 * ss(0.7, 1, t) * (1 - 0.4 * k.r)) + (ayr ? 0.45 * ss(0.72, 1, t) : 0) : 0.05 + kat * 0.22 * Math.min(1.4, kis) * ss(0, 0.7, sy);
      p.sub(M);
      p.multiplyScalar((kafa(p) + yuk) / p.length()).add(M);
      yol.push(p.x, p.y, p.z);
    }
    yollar.push(yol);
    const en = bebek ? 0.03 : uzun ? 0.3 * (cizgide ? 0.4 + 0.6 * ken : 1) : b.ince ?? 0.008 + 0.034 * Math.min(1, kis) * f;
    tut.push({ kose: k.kose, c: k.c, uzun: uzun && !bebek, en: en * 0.01 * (k.fv != null ? 0.6 + 0.25 * k.fv : 1) * (0.7 + 0.75 * k.r2), on: acik && Q.z > -0.1 && (uzun || f > 0.6) && k.ek < 0.7, kil: bebek ? 2 : uzun ? 22 : Math.max(1, Math.round(en * 70)), don: (k.r - 0.5) * (uzun ? 0.5 : 0.8), uc: uzun ? (ayr ? 0.55 : 0.4) : 0.3, dip: uzun ? (ayr ? 1.0 : 0.75) : 0.9, kat: uzun ? kat : 0.75, r: k.r, az: uzun && !bebek ? undefined : kis > 1.4 || bebek ? 4 : 3 });
    // kısa yanlar kalın birkaç fırça izi değil, sık ve ince kıllardır: her kökün çevresinde birkaç kıl daha
    if (!uzun && !b.ince && (ken > 0.45 || !cizgide)) for (let c = 0; c < (k.fv != null ? 1 : 2); c++) {
      T.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.7);
      N.copy(k.c).sub(M).normalize();
      T.addScaledVector(N, -T.dot(N));
      const bk = 0.7 + 0.5 * rnd();
      yollar.push(yol.map((v, i) => { const e = i % 3; return yol[e] + (v - yol[e]) * bk + (e ? (e > 1 ? T.z : T.y) : T.x); }));
      tut.push({ ...tut[tut.length - 1], en: en * 0.01 * (0.65 + 0.7 * rnd()), on: false, don: (rnd() - 0.5) * 0.8, r: rnd() });
    }
  }
  // uçlar yakındaki rehber tutama toplanır: saç öbek öbek, taranmış durur
  if (b.tutam) {
    const re = tut.map((t, i) => i).filter((i) => tut[i].uzun).filter((_, i) => i % (b.obek ?? 14) === 0);
    tut.forEach((t, i) => {
      if (!t.uzun) return;
      let en = 1e9, yak = i;
      for (const r of re) { const e = t.c.distanceToSquared(tut[r].c) + (b.perde && (t.c.x - b.ayrim) * (tut[r].c.x - b.ayrim) < 0 ? 400 : 0); if (e < en) (en = e), (yak = r); }
      for (let e = 3; e < K * 3; e++) yollar[i][e] += (yollar[yak][e] - yollar[i][e]) * b.tutam * 0.8 * Math.pow(Math.floor(e / 3) / (K - 1), 1.3);
    });
  }
  // alın çizgisinde ince ön teller: kalın tutamlar çıplak deriden birden başlamaz
  for (let j = 0, n0 = tut.length; j < n0; j++) {
    if (!tut[j].on) continue;
    const y = yollar[j], Lt = Math.min(1, (1.6 + 1.6 * rnd()) / Math.max(1, b.boy(q(tut[j].c, Q) ?? Q)));
    for (let c = 0; c < 7; c++) {
      T.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.1);
      N.copy(tut[j].c).sub(M).normalize();
      T.addScaledVector(N, -T.dot(N));
      const L = Lt * (0.6 + 0.7 * rnd()), yl = [], sap = (rnd() - 0.5) * 0.35;
      D.crossVectors(N, d.fromArray(y, 6).sub(p.fromArray(y, 0)).normalize());
      for (let i = 0; i < K; i++) {
        const u = Math.min(K - 1.001, (i / (K - 1)) * L * (K - 1)), a = Math.floor(u), f = u - a, t = i / (K - 1);
        p.fromArray(y, a * 3).lerp(d.fromArray(y, a * 3 + 3), f).add(T).addScaledVector(D, sap * t);
        yl.push(p.x, p.y, p.z);
      }
      yollar.push(yl);
      tut.push({ kose: tut[j].kose, en: (0.011 + 0.014 * rnd()) * 0.01, kil: 2, don: (rnd() - 0.5) * 0.8, uc: 0.3, dip: 0.9, kat: 0.4 + 0.5 * rnd(), r: rnd(), az: 4 });
    }
  }
  const nok = new Float32Array(tut.length * K * 4);
  yollar.forEach((y, j) => { for (let i = 0; i < K; i++) nok.set([y[i * 3] * 0.01, y[i * 3 + 1] * 0.01, y[i * 3 + 2] * 0.01, 0], (j * K + i) * 4); });
  const kil = telCiz(kabuk, nok, K, tut, { bol: 2, yumru: yumru(h), ombre, golgeKat: b.perde ? 0.14 : 0.55, isiklandir });
  kil.userData.boya = dipBoya(h, kokBoya, mesh !== 'sac__buzz', b.perde ? () => b.ayrim : null, 14, mesh === 'sac__buzz' ? 0 : 3);
  return kil;
}
const yumru = ({ M, R, kafa }) => ({ mer: M.clone().multiplyScalar(0.01), yari: R.clone().multiplyScalar(0.01), bas: new V3(kafa(new V3(1, 0.4, 0)), kafa(new V3(0, 0.4, -1)), kafa(new V3(0, 0.25, 1)) * 1.07).multiplyScalar(0.0103) }); // bas: şapkanın altında saçın sığacağı ölçü

// ---------------- kadın saçı ----------------
/** Tarama yolları sac3d.js'ten gelir; her yol ince bir tel değil, içinde kıllar olan bir tutam olur */
export function bakimliKadinKur(mesh, beden, kabuk, h, { ombre, isiklandir }) {
  const b = KADIN[mesh], K = b.K ?? 22, { M } = h, ay = (z) => (b.ayrim ?? 0) * ss(-2, 5, z - M.z);
  for (const k of h.ks) {
    // ayrımdan başlayan tutam üstte kalır, altındaki kökleri örter
    const yakin = b.topla || b.orgu ? ss(-8, 8, k.c.z - M.z) : 1 - ss(0, 8, Math.abs(k.c.x - ay(k.c.z))), w = b.topla || b.orgu ? 0.55 : 0.55 * ss(1, 4, k.c.z - M.z);
    k.kat = w * yakin + (1 - w) * Math.pow(k.r2, 0.7);
    // tepeden inen tutam her yerde üstte akar, aşağıdan çıkanın kökü onun altında kalır: tepede ve arkada pul pul kök görünmez
    if (b.salon) k.kat = Math.min(k.kat, 0.35 + 0.65 * k.r2) * 0.3 + 0.7 * Math.min(1, 0.12 + 0.88 * ss(M.y - 3, M.y + 7.5, k.c.y + 0.9 * (k.r2 - 0.5)));
    // tepede tutamlar aynı yükseklikte akar, tek tük kabarmaz
    if (!b.topla && !b.orgu) k.kat += (0.5 + 0.2 * k.r2 - k.kat) * ss(M.y + 6.5, M.y + 8.5, k.c.y) * ss(5, 2, k.c.z - M.z);
  }
  const kok = h.ks.map((k) => [k.c, 0.04 + 0.96 * ss(0.05, 0.75, k.ek + 0.12 * gur(k.c.x * 1.3, k.c.y * 1.3, 3))]), n0 = h.ks.length, { nok: y, n } = kadinTara(b, h, K, beden);
  // saç çizgisinde ince ön teller: kalın tutamlar çıplak deriden birden başlamaz
  const bebek = [], rnd = rastgele(91), T = new V3();
  for (let j = 0; j < n0; j++) {
    const k = h.ks[j];
    const tp = b.topla || b.orgu, onde = tp ? k.c.z > M.z - 1 && k.c.y > M.y - 7 : k.c.z > M.z + 2 && k.c.y > M.y + 1, ayk = onde && !b.topla && b.ayrim != null ? ss(1.3, 0.3, Math.abs(k.c.x - ay(k.c.z))) : 0;
    k.inc = Math.max(ayk, onde ? (tp ? 0.9 : 0.55) * ss(tp ? 0.8 : 0.6, 0.2, k.ek) : 0); // ayrımda ve alın çizgisinde tutam ince başlar
    if (tp && k.c.y < M.y + 1.4 && k.c.z > M.z - 1.5) k.yok = true; // kulağın önünde tek başına kalan tutam çizilmez
    if (k.yok || (k.ek > 0.75 && ayk < 0.2)) continue;
    for (let c = 0; c < (b.orgu ? (onde ? 26 : 11) : b.salon ? (onde ? 7 : 3) : onde ? (b.topla ? 28 : 14) : 6); c++) {
      const g0 = onde ? (tp ? 1.15 : 0.5) : 0.8, o = [(rnd() - 0.5) * g0, (rnd() - 0.5) * g0, (rnd() - 0.5) * g0], L = (tp ? 3.4 : 2.4) + 2.6 * rnd(), yol = [];
      T.set(o[0], o[1], o[2]);
      const nn = k.c.clone().sub(M).normalize();
      T.addScaledVector(nn, -T.dot(nn));
      let i = 0, gec = 0, uz = 0;
      const A = new V3().fromArray(y, j * K * 3), Bn = new V3().fromArray(y, (j * K + 1) * 3);
      for (let e = 0; e < K; e++) {
        const hd = (e / (K - 1)) * L;
        while (gec + (uz = A.distanceTo(Bn)) < hd && i < K - 2) { gec += uz; i++; A.copy(Bn); Bn.fromArray(y, (j * K + i + 1) * 3); }
        const p = A.clone().lerp(Bn, Math.min(1, (hd - gec) / Math.max(uz, 1e-4))).addScaledVector(T, 1 - 0.5 * (e / (K - 1)));
        // deriye yakın durur, kalın tutamın altına girer
        yol.push(p.x, p.y, p.z);
      }
      bebek.push({ yol, k });
    }
  }
  // tepede telleri iki yana ve arkaya ayrılan yerin altı boş kalmaz: aynı yöne yatan geniş ve kısa bir alt kat
  if (!b.topla && !b.orgu) for (let j = 0; j < n0; j++) {
    const k = h.ks[j], u = ss(M.y + 4.2, M.y + 6.5, k.c.y);
    if (k.pr || k.ek < 0.8 || (k.c.z > M.z + 3.5 && Math.abs(k.c.x - ay(k.c.z)) > 1.5) || rnd() > u) continue;
    for (let c = 0; c < 2; c++) {
      const A = new V3().fromArray(y, j * K * 3), Y = new V3().fromArray(y, (j * K + 3) * 3).sub(A), nn = k.c.clone().sub(M).normalize(), yol = [], L = 3 + 2.4 * rnd(), yan = ay(k.c.z);
      Y.addScaledVector(nn, -Y.dot(nn)).normalize();
      T.set(rnd() - 0.5, 0, rnd() - 0.5).multiplyScalar(0.9);
      A.add(T).addScaledVector(Y, k.c.z > M.z + 3 ? 0 : -0.5 - 0.7 * rnd()); // kök biraz geriden başlar: ayrılan tellerin arası örtülür
      if (k.c.z > M.z + 1.5 && ((A.x - yan) * (k.c.x - yan) < 0 || Math.abs(k.c.x - yan) < 1)) A.x = yan - 0.12 * Math.sign(k.c.x - yan); // ayrım ince bir çizgi kalır
      for (let e = 0; e < K; e++) {
        const p = A.clone().addScaledVector(Y, (e / (K - 1)) * L).sub(M), kl = h.kafa(p) + 0.1 + (0.18 + 0.3 * Math.min(1.3, b.hacim ?? 1) * ss(4, 1, Math.abs(k.c.x)) * ss(4, 0, k.c.z - M.z)) * ss(0, 0.35, e / (K - 1));
        p.multiplyScalar(kl / p.length()).add(M);
        yol.push(p.x, p.y, p.z);
      }
      bebek.push({ yol, k, tepe: 1 });
    }
  }
  const n1 = n + bebek.length, nok = new Float32Array(n1 * K * 4);
  bebek.forEach((e, j) => { for (let i = 0; i < K; i++) nok.set([e.yol[i * 3] * 0.01, e.yol[i * 3 + 1] * 0.01, e.yol[i * 3 + 2] * 0.01, 0], ((n + j) * K + i) * 4); });
  for (let i = 0; i < n * K; i++) nok.set([y[i * 3] * 0.01, y[i * 3 + 1] * 0.01, y[i * 3 + 2] * 0.01, ss(M.y - 9, M.y - 18, y[i * 3 + 1])], i * 4);
  const kivir = b.dalga && b.dalga[1] < 7;
  // renk geçişi telin kendi boyunca ilerler: boyu, topuz ve örgünün kaldığı yer, telin açıklığı
  const boylar = h.ks.map((k, j) => { if (k.L) return k.L; let l = 0; for (let i = 1; i < K; i++) l += Math.hypot(y[(j * K + i) * 3] - y[(j * K + i) * 3 - 3], y[(j * K + i) * 3 + 1] - y[(j * K + i) * 3 - 2], y[(j * K + i) * 3 + 2] - y[(j * K + i) * 3 - 1]); return l; });
  const enBoy = b.topla?.ust > 1 ? 22 : boylar.slice(0, n0).sort((p, q) => p - q)[Math.floor(n0 * 0.8)];
  const renkYol = (k, i) => {
    const ek = i >= n0 && !k.L, on = k.c ? ss(1.1, 0.5, Math.atan2(Math.abs(k.c.x), k.c.z - M.z)) * ss(M.y, M.y + 4, k.c.y) * ss(M.z + 4, M.z + 7, k.c.z) : 0;
    return new V3(Math.max(0.05, ek ? 0.35 : Math.min(1.15, (k.pr && b.salon ? 1.5 : 1) * boylar[i] / enBoy)), ek ? 0.55 : 0.1 * on, 0.4 * (k.yak != null ? h.ks[k.yak].r2 : k.r2) + 0.6 * k.r);
  };
  const tut = h.ks.map((k, i) => {
    const ek = i >= n0, ken = ek ? 1 : ss(0.05, 0.5, k.ek + 0.1 * gur(k.c.x * 1.3, k.c.y * 1.3, 3)), en = (k.ince ? 0.014 : ek && !k.pr ? 0.12 : kivir ? 0.16 : b.salon ? (k.pr ? (b.percem.kalin ?? 0.1) : 0.21) : k.pr ? (k.L ? 0.055 : 0.3) : b.topla ? 0.2 : 0.26) * (0.45 + 0.55 * ken) * (1 - (b.topla || b.orgu ? 0.88 : 0.65) * (k.inc ?? 0));
    return { kose: k.kose, en: k.yok ? 0 : en * 0.01 * (0.7 + 0.6 * k.r2) * (b.salon && k.c ? 1 + 0.7 * ss(M.y + 6, M.y + 8, k.c.y) * ss(3, 0, k.c.z - M.z) : b.topla && k.c ? 1 + 0.8 * ss(2.5, 5, Math.abs(k.c.x)) * ss(-6, 0, k.c.z - M.z) : 1), kil: Math.max(3, Math.round(en * (k.pr && b.salon ? 36 : 75))), don: (k.r - 0.5) * 0.6 * (k.c && k.c.y > M.y + 6.5 ? 0.15 : 1), uc: b.salon || (k.pr && k.L) ? (k.pr ? (b.percem?.tur === 'kut' ? 0.12 : 0.3) : b.ucTuy ?? 0.27) : k.pr ? 0.16 : (b.kat ?? 0) > 0.3 ? 0.26 : 0.14, dip: k.pr && b.salon && b.percem?.tur !== 'kut' ? 1.6 : ek ? 0.8 : 0.95, kat: k.kat, r: k.r, n: renkYol(k, i), az: ek && k.L ? 14 : undefined };
  });
  for (const { k, tepe } of bebek) tut.push(tepe ? { kose: k.kose, en: 0.0032 * (0.7 + 0.6 * rnd()), kil: 20, don: 0, uc: 0.4, dip: 1, kat: 0.5, r: rnd(), n: new V3(0.12, 0, k.yak != null ? 0.4 * h.ks[k.yak].r2 + 0.6 * rnd() : rnd()), az: 4 } : { az: 5, kose: k.kose, en: (0.014 + 0.02 * rnd()) * (b.topla || b.orgu ? 0.015 : 0.01), kil: 2, don: (rnd() - 0.5) * 0.8, uc: 0.3, dip: 1, kat: 0.45 + 0.4 * rnd(), r: rnd(), n: new V3(0.12, 0, rnd()) });
  const kil = telCiz(kabuk, nok, K, tut, { bol: 2, yumru: yumru(h), ombre, golgeKat: b.salon ? 0.14 : 0.24, kadin: true, adim: b.salon ? 30 : b.K ? 52 : 32, acik: !!b.salon, sivri: b.topla?.ust > 1 || !!b.orgu, kokDagin: b.salon ? 0.22 : b.topla?.ust > 1 || b.orgu ? 0.11 : Math.min(0.4, 2.2 / (b.boy ?? 14)), govdeKemik: Math.max(0, kabuk.skeleton.bones.findIndex((x) => x.name === 'spine_03')), isiklandir });
  kil.userData.merkez = M;
  kil.userData.boya = dipBoya(h, kok, true, b.ayrim == null || b.topla ? null : ay, ...(b.topla || b.orgu ? [17, 2] : [28, 12]));
  return kil;
}

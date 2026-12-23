// Çizilen gözlük: çerçeve burada kurulur, dosyadaki ince gözlüğün ağı yalnız taşıyıcıdır (iskelet, malzeme ve kafa ölçüsü ondan gelir).
import * as THREE from 'three';
import { ORAN } from './yuz.js';

export const GOZLUK_TASIYICI = 'gozluk__ince';
export const cizimGozluk = (mesh) => mesh === 'gozluk__ciftkopru';

/** Cam çevresi: köşeleri yuvarlak, altı biraz dar kare. n nokta, d: dışa pay (cm) */
function cevre(n, d) {
  const l = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), r = Math.pow(Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4, -1 / 3.4), x = c * r, y = s * r;
    // dış üst köşe hafif kalkık, burun yanı aşağıda içe çekik
    l.push([x * (2.5 + d) * (1 - 0.09 * Math.max(0, -y)) + 0.12 * y, y * (1.86 + d) + 0.1 * x * Math.max(0, y)]);
  }
  return l;
}
const topla = () => ({ p: [], i: [] });
/** Kapalı ya da açık yol boyunca dikdörtgen kesitli çubuk: en (yüzeyde), kal (derinlikte), köşeleri kırık */
function cubuk(g, yol, en, kal, kapali = false) {
  const n = yol.length, t = new THREE.Vector3(), z = new THREE.Vector3(), y = new THREE.Vector3(), b = g.p.length / 3, K = 8;
  const kes = [[1, 0.55], [0.55, 1], [-0.55, 1], [-1, 0.55], [-1, -0.55], [-0.55, -1], [0.55, -1], [1, -0.55]];
  yol.forEach((q, k) => {
    const a = yol[kapali ? (k + n - 1) % n : Math.max(0, k - 1)], c = yol[kapali ? (k + 1) % n : Math.min(n - 1, k + 1)];
    t.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize();
    y.set(0, 0, 1).addScaledVector(t, -t.z);
    if (Math.abs(t.z) > 0.8) y.set(t.z > 0 ? -1 : 1, 0, 0).addScaledVector(t, t.x * (t.z > 0 ? 1 : -1)); // saplarda kalınlık yana bakar
    y.normalize();
    z.crossVectors(y, t).normalize();
    const e = (typeof en === 'function' ? en(k / (n - 1)) : en) / 2;
    for (const [u, v] of kes) g.p.push(q[0] + z.x * u * e + (y.x * v * kal) / 2, q[1] + z.y * u * e + (y.y * v * kal) / 2, q[2] + z.z * u * e + (y.z * v * kal) / 2);
  });
  for (let k = 0; k < (kapali ? n : n - 1); k++) for (let j = 0; j < K; j++) {
    const A = b + k * K + j, B = b + k * K + ((j + 1) % K), C = b + ((k + 1) % n) * K + j, D = b + ((k + 1) % n) * K + ((j + 1) % K);
    g.i.push(A, C, B, B, C, D);
  }
  if (!kapali) for (const [o, ters] of [[b, 0], [b + (n - 1) * K, 1]]) for (let j = 1; j < K - 1; j++) g.i.push(o, o + (ters ? j + 1 : j), o + (ters ? j : j + 1));
}
const egri = (l, n = 24) => new THREE.CatmullRomCurve3(l.map((q) => new THREE.Vector3(...q))).getPoints(n).map((v) => [v.x, v.y, v.z]);

/** Taşıyıcının ağını yeni çerçeveyle değiştirir; dönen işlev kurulumdan sonra camları ve menteşeleri takar */
export function gozlukKur(o, ad, beden) {
  let m = null;
  o.traverse((x) => (m ??= x.isSkinnedMesh ? x : null));
  const b = ORAN[beden], S = b.o, on = (b.z + 11.75 * S) * 0.01, orta = (b.E - 0.95 * S) * 0.01; // göz hizası ve kafa ölçüsü yüzün kendisinden
  const bukul = (x, y, z = 0) => [x, y, z - 0.026 * x * x - 0.06 * y]; // önü yüze göre hafif kavisli, altı içe yatık
  const g = topla(), cam = topla(), met = topla(), M = 3.3, KD = beden === 'kadin', fx = KD ? 0.94 : 1, ince = KD ? 0.78 : 1; // kadında çerçeve biraz dar ve ince; sap saçın altından geçer
  for (const s of [1, -1]) {
    const hat = cevre(56, 0.1).map(([x, y]) => bukul(s * (M + x), y));
    cubuk(g, hat, 0.25 * ince, 0.32 * ince, true);
    const c0 = cam.p.length / 3, ic = cevre(56, 0.02).map(([x, y]) => bukul(s * (M + x), y));
    cam.p.push(...bukul(s * M, 0, 0.05));
    for (const q of ic) cam.p.push(...q);
    for (let k = 0; k < 56; k++) s > 0 ? cam.i.push(c0, c0 + 1 + k, c0 + 1 + ((k + 1) % 56)) : cam.i.push(c0, c0 + 1 + ((k + 1) % 56), c0 + 1 + k);
    // sap: menteşeden kulağa, sonra kulağın arkasından aşağı
    const h = bukul(s * 5.9, 1.4);
    cubuk(g, egri([h, [s * (KD ? 6.45 : 6.7), 1.42, h[2] - 0.3], [s * (KD ? 6.85 : 7.15), 1.4, h[2] - 1.4], [s * 7.5, 1.5, h[2] - 5.5], [s * 7.65, 1.62, h[2] - 9.4], [s * 7.65, 1.0, h[2] - 11.2], [s * 7.4, -0.9, h[2] - 12.3]], 40), (t) => (0.42 - 0.12 * t) * ince, 0.17);
    const r = bukul(s * 5.72, 1.4, 0.2);
    cubuk(met, [[r[0] - 0.2, r[1], r[2]], [r[0] + 0.2, r[1], r[2] - 0.05]], 0.11, 0.04);
  }
  if (KD) for (const t of [g, cam, met]) for (let i = 0; i < t.p.length; i += 3) if (t.p[i + 2] > -2) t.p[i] *= fx;
  // çift köprü: üstte düz çubuk, altta hafif kemer
  cubuk(g, egri([bukul(-1.5, 1.74), bukul(0, 1.8, 0.05), bukul(1.5, 1.74)], 16), 0.2, 0.26);
  cubuk(g, egri([bukul(-0.8, 0.35), bukul(-0.45, 0.78, 0.1), bukul(0, 0.92, 0.16), bukul(0.45, 0.78, 0.1), bukul(0.8, 0.35)], 18), 0.19, 0.26);
  const kemik = m.skeleton.bones.findIndex((b) => b.name === 'head');
  const ag = (t) => {
    const n = t.p.length / 3, G = new THREE.BufferGeometry(), P = new Float32Array(n * 3), I = new Uint16Array(n * 4), W = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      P.set([t.p[i * 3] * 0.01 * S, orta + t.p[i * 3 + 1] * 0.01 * S, on + t.p[i * 3 + 2] * 0.01 * S], i * 3);
      I[i * 4] = kemik;
      W[i * 4] = 1;
    }
    G.setAttribute('position', new THREE.BufferAttribute(P, 3));
    G.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    G.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4));
    G.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
    G.setIndex(t.i);
    G.computeVertexNormals();
    return G;
  };
  m.geometry = ag(g);
  m.name = o.name = ad;
  m.material = new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.32, metalness: 0.1, side: THREE.DoubleSide });
  const ek = [[cam, new THREE.MeshStandardMaterial({ name: 'sabit-cam', color: '#dfe8ee', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 })], [met, new THREE.MeshStandardMaterial({ name: 'sabit-metal', color: '#c9c6c0', roughness: 0.3, metalness: 1, side: THREE.DoubleSide })]].map(([t, mt]) => new THREE.SkinnedMesh(ag(t), mt));
  for (const x of ek) {
    x.name = ad;
    x.bind(m.skeleton, m.bindMatrix);
    m.add(x);
  }
  // kurulum bütün parçalara aynı malzemeyi verir; cam ve menteşe kendi malzemesine döner, rengi seçimden etkilenmez
  const kendi = ek.map((x) => x.material);
  return () => ek.forEach((x, i) => ((x.material = kendi[i]), (x.frustumCulled = false), (x.castShadow = false), x.userData.softMesh?.removeFromParent(), delete x.userData.soft, delete x.userData.softMesh));
}

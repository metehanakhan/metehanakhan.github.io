// Yeni yüz modeli: gerçek yüz taramalarının ortalamasından türetilen biçim ve ifadeler bizim baş ağımıza işlenir.
// Kaynak: ICT-FaceKit (c) 2020 USC Institute for Creative Technologies, MIT lisansı (LISANS-yuz.txt). Köşe düzeni değişmediği için
// saç, sakal, kaş ve kıyafetler olduğu gibi üstüne oturur; kayıtlı yüzler (yeni = 0) eski biçimini korur.
import * as THREE from 'three';
import { normalFarki } from './hat.js';

const V3 = THREE.Vector3;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// ---------------- oran ----------------
// Yüz kafatasının içinde kalsın: göz hizası (E) sabit, altı kısalıp daralır, üstü dolgunlaşır. Ölçüler erkek ağında cm;
// kadın ağı o ile oranlanır. KAFA saç köklerine de gölgelendiricide aynen uygulanır (tel.js uOran).
export const ORAN = {
  erkek: { E: 176.05, z: 5.5, o: 1, en: 0.05, boy: 0.85, arka: 0.5, alt: 0.955, dudak: 0.14, hat: 1, dar: 0.05, cene: 0.07, boyun: 0.07, kose: 0.36, yanak: 0.4, uc: 0.34, gul: 0.22 },
  // kadın yetişkin durur: orta ve alt yüz uzun, göz ölçülü ve biraz derinde, elmacık belirgin, altı düz, çene ucu dolgun
  kadin: { E: 145.89, z: 3.75, o: 0.925, en: 0.03, boy: 0.35, arka: 0.5, alt: 0.965, dar: 0.055, cene: 0.06, dudak: 0.32, boyun: 0.05, kose: 0.04, yanak: 0.1, uc: 0.08, gul: 0.05, goz: 0.06, derin: 0.12, orta: 0.06, elma: 0.12, burun: 0.17 },
};
/** Gölgelendirici için iki satır: [E, z, o, en] ve [boy, arka] (metre) */
export const oranVek = (b) => { const o = ORAN[b]; return new THREE.Matrix3().set(o.E * 0.01, o.z * 0.01, o.o, o.en, o.boy * 0.01, o.arka * 0.01, 0, 0, 0).transpose(); };
const can = (x, m, r) => Math.exp(-(((x - m) / r) ** 2));
const GM = [3.12, 0]; // göz merkezi (erkek ölçüsünde cm, göz hizasına göre)
/** p: [x, y, z] cm (yeni yüzlü) → oranlanmış yer */
function oranla(p, b) {
  const a = Math.abs(p[0]) / b.o, s = p[0] < 0 ? -1 : 1, Y = (p[1] - b.E) / b.o, Z = (p[2] - b.z) / b.o;
  let x = a, y = Y, z = Z;
  // kafatası: yanlara, tepeye ve arkaya dolgunluk
  x *= 1 + b.en * ss(-1, 6, Y);
  y += b.boy * ss(3, 11.5, Y);
  z -= b.arka * ss(1, -8, Z) * ss(-4, 4, Y);
  // yüzün altı: göz hizasına doğru toplanır, boyunda söner
  if (Y < 0) y += -Y * (1 - b.alt) * ss(-20, -13, Y);
  const on = ss(-1.5, 4, Z) * ss(-17, -12.5, Y);
  x *= 1 - on * (b.dar * ss(1.5, -4, Y) + b.cene * ss(-5, -11, Y));
  x *= 1 - b.boyun * ss(-8.5, -12, Y) * ss(-21, -16.5, Y) * ss(6, 3, Z);
  y -= b.dudak * (Y + 6.8) * can(Y, -6.8, 1.5) * can(a, 0, 3) * ss(6.5, 8.5, Z); // dudak dolgunluğu ölçülü
  // göz: merkezine doğru küçülür ve biraz içeri oturur (küre gozKur'da aynı oranda küçülür); burun ve orta yüz uzar
  if (b.goz) {
    const gx = a - GM[0], gy = Y - GM[1], w = ss(3.6, 1.7, Math.hypot(gx, gy * 1.25)) * ss(5, 8, Z);
    x -= gx * b.goz * w;
    y -= gy * b.goz * w;
    z -= b.derin * w;
    y -= b.orta * ss(-1.2, -4.2, Y) * ss(-20, -13, Y);
    x *= 1 - b.burun * can(a, 0, 1.9) * ss(-0.5, -2.5, Y) * ss(-6, -4.9, Y) * ss(8.2, 9.6, Z);
    // burun: uç daha az öne çıkar ve yuvarlaktır (altı dolgun), kanatlar dar; ucu belli belirsiz kalkık
    y += 0.2 * can(a, 0, 1.2) * can(Y, -3.4, 0.9) * ss(9.4, 11, Z);
    z += (0.06 * can(a, 0, 0.75) * can(Y, -3.95, 0.45) - 0.1 * can(a, 0, 0.9) * can(Y, -1.5, 0.8) - 0.55 * can(a, 0, 1.5) * can(Y, -2.95, 1.35)) * ss(9.4, 11.2, Z);
    x -= 0.12 * can(a, 1.6, 0.6) * can(Y, -3.75, 0.9) * ss(9.4, 10.2, Z);
    x += b.elma * can(Y, -2.9, 1.5) * can(Z, 6.6, 2.4) * ss(3.4, 5, a);
  }
  // erkekte yan çizgi: dudaklar burunla çene arasındaki doğrunun biraz gerisinde, çenenin kenarı belirgin, altı boş
  if (b.hat) {
    z += -0.16 * can(Y, -6.9, 1.15) * can(a, 0, 2.6) * ss(7, 9, Z) + 0.14 * can(Y, -11, 1.3) * can(a, 0, 1.8) * ss(7, 9, Z);
    x -= 0.34 * can(Y, -12.6, 1.2) * ss(8.5, 6, Z) * ss(-2, 1, Z) * ss(3, 5, a);
    y += 0.4 * can(Y, -13.2, 1.3) * ss(1.5, 4, Z) * ss(10, 7.5, Z);
  }
  // kulak: başa yaklaşır, biraz küçülür
  const k = ss(6.9, 7.7, a) * ss(-10, -7.5, Y) * ss(4, 2.5, Y) * ss(5, 3, Z);
  if (k > 0) (x -= k * 0.32 * (a - 6.9)), (y += k * (-0.12 * (Y + 1.4) + 0.25));
  // çene köşesi, elmacığın altı ve çene ucu
  const kk = b.kose * can(Y, -9, 1.7) * can(Z, 2.6, 2.6) * ss(3, 5, a), ya = b.yanak * can(Y, -6.2, 1.9) * can(Z, 6.4, 2.6) * ss(2.8, 4.4, a), uc = b.uc * can(Y, -11.6, 1.2) * ss(6, 8.5, Z);
  x += kk - ya + uc * can(a, 2.1, 1.0);
  y -= 0.5 * kk + 0.35 * uc * can(a, 1.2, 1.6);
  z += 0.45 * uc * can(a, 0, 2);
  return [x * b.o * s, y * b.o + b.E, z * b.o + b.z];
}
// ---------------- ek kaydırıcılar ----------------
// Ağın kendisinde olmayan yedi yüz ayarı burada hesaplanır; her biri tek anahtardır ('s_ad*'), eksi değerde ters yöne işler. 0'da hiçbir şey değişmez.
// a, Y, Z: yeni yüzde yer (erkek ölçüsünde cm, göz hizasına göre) · yb: deri köşesinin özgün yeri (kaş kökleri ona göre dizilir)
const KAS_Y = (a) => 1.2 + 0.14 * ss(1.5, 3.6, a) - 0.75 * ss(4.6, 6.4, a);
const EK = {
  yuzBoy: (a, Y) => [0, -0.95 * ss(-0.6, -10.5, Y) * ss(-20.5, -13.5, Y), 0],
  yanak: (a, Y, Z) => { const w = can(Y, -6.3, 2.7) * can(Z, 5.6, 3.6) * ss(2.3, 4.6, a); return [0.62 * w, 0, 0.26 * w]; },
  dudakDolgun: (a, Y, Z) => { const u = Y + 6.95, w = can(u, 0, 1.25) * can(a, 0, 3.1) * ss(6.5, 8.2, Z); return [0, 0.56 * u * w, 0.75 * w * can(a, 0, 2.4)]; },
  burunSirt: (a, Y, Z) => { const w = can(a, 0, 0.8) * can(Y, -1.0, 1.9) * ss(7.2, 8.4, Z); return [-0.1 * w * Math.min(1, a), 0, 0.36 * w]; },
  gozKapak: (a, Y, Z) => { const w = can(Y, 1.0, 0.55) * ss(1.2, 2.3, a) * ss(5.6, 4.3, a) * ss(5, 7, Z); return [0, -0.3 * w, 0.1 * w]; },
  kasDuz: (a, Y, Z, yb) => { const w = can(yb, KAS_Y(a), 1.0) * ss(4, 6, Z); return [0, (-0.2 * can(a, 4, 1.3) + 0.34 * ss(4.7, 6.2, a) + 0.05 * ss(2, 1, a)) * w, 0]; },
  kasKalin: (a, Y, Z, yb) => { const u = yb - KAS_Y(a); return [0, 0.62 * u * can(u, 0, 0.75) * ss(0.4, 1.1, a) * ss(4, 6, Z), 0]; },
};
export const EK_KAYDIRICI = Object.keys(EK);
// Kaydırıcı uçları: değer küçükken aynen geçer, uca yaklaştıkça bu payda durur (orta ayarlar ve kayıtlı yüzler değişmez).
// Kadında hiçbir uç ya da uçların toplamı çocuksu (iri göz, dolgun yanak, küçük çene, kısa kalkık burun) bir yüz vermez.
const UC = {
  kadin: { 'gozBoyu+': 0.45, 'gozBoyu-': 0.3, 'gozAciklik+': 0.6, 'gozAciklik-': 0.45, 'kasYukseklik+': 0.6, 'kasAci+': 0.65, 'burunEn+': 0.8, 'burunBoy-': 0.35, 'burunUcu+': 0.45, 'burunKemer+': 0.8, 'dudakUst+': 0.7, 'dudakAlt+': 0.7, 'elmacik+': 0.55, 'elmacik-': 0.45, 'ceneEn+': 0.45, 'ceneEn-': 0.6, 'ceneUc+': 0.5, 'ceneUc-': 0.35, 'yuzEn+': 0.4, 'yuzEn-': 0.45, 'hat+': 0.65, 'hat-': 0.5, 'yuzBoy-': 0.35, 'yanak+': 0.6, 'dudakDolgun+': 0.5 },
  erkek: { 'gozBoyu+': 0.55, 'gozBoyu-': 0.25, 'gozAciklik+': 0.7, 'gozAciklik-': 0.45, 'kasYukseklik+': 0.45, 'burunBoy-': 0.6, 'burunUcu+': 0.6, 'dudakUst+': 0.7, 'dudakAlt+': 0.7, 'elmacik+': 0.6, 'elmacik-': 0.6, 'ceneEn+': 0.45, 'ceneEn-': 0.6, 'ceneUc+': 0.45, 'ceneUc-': 0.5, 'yuzEn+': 0.5, 'yuzEn-': 0.4, 'hat+': 0.75, 'hat-': 0.6, 'yuzBoy-': 0.5, 'yanak+': 0.75, 'dudakDolgun+': 0.6 },
};
// kadında bir arada yüzü küçülten yönler: toplamları 1,4'ü aşınca hepsi birlikte yumuşar
const COCUK = { gozBoyu: 1, gozAciklik: 1, kasYukseklik: 1, burunBoy: -1, burunUcu: 1, elmacik: -1, ceneUc: -1, ceneEn: -1, yuzEn: 1, hat: -1, yanak: 1, yuzBoy: -1 };
/** k: 's_ad+' ya da 's_ad-' · v: kaydırıcı (-1..1) · yuz: bütün kaydırıcılar */
export function uclar(k, v, beden, yuz) {
  const u = UC[beden]?.[k.slice(2)], ad = k.slice(2, -1), yon = COCUK[ad];
  if (u) v *= 1 - (1 - u) * Math.min(1, Math.abs(v));
  if (beden !== 'kadin' || !yon || v * yon <= 0) return v;
  let t = 0;
  for (const a in COCUK) t += Math.max(0, COCUK[a] * Number(yuz?.[a] ?? 0));
  return t > 1.4 ? v * Math.pow(1.4 / t, 0.8) : v;
}
export async function yuzOku(beden, surum) {
  const t = await fetch(`yuz_${beden}.bin?v=${surum}`).then((r) => r.arrayBuffer());
  const n = new DataView(t).getUint32(0, true), o = JSON.parse(new TextDecoder().decode(new Uint8Array(t, 4, n)));
  return { ...o, veri: t.slice(4 + n) };
}
/** Beden ağına 's_yeni+' (biçim) ve 'y_…' (ifade) anahtarlarını ekler */
export function yuzEkle(mesh, yz, beden) {
  const b = ORAN[beden];
  const g = mesh.geometry, P = g.attributes.position, n = P.count, mp = g.morphAttributes.position;
  if (mesh.morphTargetDictionary['s_yeni+'] !== undefined) return;
  const bos = new THREE.BufferAttribute(new Float32Array(n * 3), 3), mn = (g.morphAttributes.normal ??= mp.map(() => bos));
  // yüz genişliği yalnız yüzü oynatır: kafatası sabit kalır, deri saçın içinden çıkmaz
  for (const ad of ['s_yuzEn+', 's_yuzEn-']) {
    const D = mp[mesh.morphTargetDictionary[ad]];
    if (D && b) for (let i = 0; i < n; i++) {
      const w = 1 - Math.max(ss(1.2, 4.5, (P.getY(i) * 100 - b.E) / b.o), ss(2.5, -1, (P.getZ(i) * 100 - b.z) / b.o) * ss(-9, -5, (P.getY(i) * 100 - b.E) / b.o));
      if (w < 1) for (let e = 0; e < 3; e++) D.setComponent(i, e, D.getComponent(i, e) * w);
    }
  }
  let yeni = null;
  for (const k of yz.kanal) {
    const ix = new Uint16Array(yz.veri, k.i, k.n), dv = new DataView(yz.veri, k.i + k.n * 2), d = new Float32Array(n * 3);
    for (let i = 0; i < k.n; i++) for (let e = 0; e < 3; e++) d[ix[i] * 3 + e] = dv.getInt16((i * 3 + e) * 2, true) * k.olcek;
    if (k.ad === 'yeni' && b) {
      // hafif gülümseme biçimin kendisinde
      for (const m of yz.kanal) if (m.ad.startsWith('y_mouthSmile')) {
        const mx = new Uint16Array(yz.veri, m.i, m.n), mv = new DataView(yz.veri, m.i + m.n * 2);
        for (let i = 0; i < m.n; i++) for (let e = 0; e < 3; e++) d[mx[i] * 3 + e] += mv.getInt16((i * 3 + e) * 2, true) * m.olcek * b.gul;
      }
      for (let i = 0; i < n; i++) {
        const p = [0, 1, 2].map((e) => (P.getComponent(i, e) + d[i * 3 + e]) * 100);
        if (p[1] < b.E - 21 || Math.abs(p[0]) > 11) continue;
        const q = oranla(p, b);
        for (let e = 0; e < 3; e++) d[i * 3 + e] += (q[e] - p[e]) * 0.01;
      }
    }
    const ad = k.ad === 'yeni' ? 's_yeni+' : k.ad, once = k.ad === 'yeni' ? null : yeni;
    mesh.morphTargetDictionary[ad] = mp.length;
    mesh.morphTargetInfluences[mp.length] = 0;
    mp.push(new THREE.BufferAttribute(d, 3));
    // ışık yeni biçimi göstersin: ifadelerin normali yeni yüzün üstünden hesaplanır
    mn.push(new THREE.BufferAttribute(normalFarki(P, g.index.array, d, once), 3));
    if (k.ad === 'yeni') yeni = d;
  }
  if (b && yeni) for (const ad in EK) {
    const d = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = (P.getX(i) + yeni[i * 3]) * 100, Y = ((P.getY(i) + yeni[i * 3 + 1]) * 100 - b.E) / b.o;
      if (Y < -21 || Math.abs(x) > 11) continue;
      const e = EK[ad](Math.abs(x) / b.o, Y, ((P.getZ(i) + yeni[i * 3 + 2]) * 100 - b.z) / b.o, (P.getY(i) * 100 - b.E) / b.o);
      d.set([e[0] * (x < 0 ? -1 : 1), e[1], e[2]].map((v) => v * b.o * 0.01), i * 3);
    }
    mesh.morphTargetDictionary[`s_${ad}*`] = mp.length;
    mesh.morphTargetInfluences[mp.length] = 0;
    mp.push(new THREE.BufferAttribute(d, 3));
    mn.push(new THREE.BufferAttribute(normalFarki(P, g.index.array, d, yeni), 3));
  }
}
/** Şapka ve gözlük: kafatasının dolgunluğunu izleyen 's_yeni+' anahtarı */
export function basEkle(mesh, beden) {
  const b = ORAN[beden], g = mesh.geometry, P = g.attributes.position, n = P.count, d = new Float32Array(n * 3);
  if (!b || mesh.morphTargetDictionary?.['s_yeni+'] !== undefined) return;
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), Y = (P.getY(i) * 100 - b.E) / b.o, Z = (P.getZ(i) * 100 - b.z) / b.o;
    d[i * 3] = x * b.en * ss(-1, 6, Y);
    d[i * 3 + 1] = b.boy * b.o * 0.01 * ss(3, 11.5, Y);
    d[i * 3 + 2] = -b.arka * b.o * 0.01 * ss(1, -8, Z) * ss(-4, 4, Y);
  }
  const mp = (g.morphAttributes.position ??= []);
  g.morphTargetsRelative = true;
  (mesh.morphTargetDictionary ??= {})['s_yeni+'] = mp.length;
  (mesh.morphTargetInfluences ??= [])[mp.length] = 0;
  mp.push(new THREE.BufferAttribute(d, 3));
  if (g.morphAttributes.normal) g.morphAttributes.normal.push(new THREE.BufferAttribute(new Float32Array(n * 3), 3));
}
/** Göz küreleri baştan kurulur: her iki göz de ileri bakan düzgün küre, iris ve parlama gölgelendiricide çizilir */
export function gozKur(mesh, gz, beden) {
  const eski = mesh.geometry, P = eski.attributes.position, kure = new THREE.SphereGeometry(1, 40, 30), Q = kure.attributes.position, m = Q.count, n = m * 2;
  const pos = new Float32Array(n * 3), yon = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = [], g = new THREE.BufferGeometry(), yeni = new Float32Array(n * 3);
  const [c, r] = [gz.eski.slice(0, 3), gz.eski[3]], [c2, r2] = [ORAN[beden] ? oranla(gz.yeni.slice(0, 3), ORAN[beden]) : gz.yeni.slice(0, 3), gz.yeni[3] * (1 - (ORAN[beden]?.goz ?? 0))], v = new V3();
  for (let s = 0; s < 2; s++) {
    const yan = s ? -1 : 1;
    for (let i = 0; i < m; i++) {
      v.fromBufferAttribute(Q, i);
      const o = (s * m + i) * 3;
      // kornea hafif öne kabarır
      const kab = 1 + 0.045 * Math.max(0, (v.z - 0.9) / 0.1) ** 1.3;
      const x = [c[0] * yan, c[1], c[2]], y = [c2[0] * yan, c2[1], c2[2]], b = [v.x, v.y, v.z];
      for (let e = 0; e < 3; e++) (yon[o + e] = b[e]), (pos[o + e] = (x[e] + b[e] * r * kab) * 0.01), (yeni[o + e] = (y[e] - x[e] + b[e] * kab * (r2 - r)) * 0.01);
      uv.set([yan, 0], (s * m + i) * 2);
    }
    for (const i of kure.index.array) ix.push(i + s * m);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(yon.slice(), 3));
  g.setAttribute('aYon', new THREE.BufferAttribute(yon, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(ix);
  for (const ad of ['skinIndex', 'skinWeight']) {
    const a = eski.attributes[ad];
    if (!a) continue;
    const d = new a.array.constructor(n * 4);
    for (let i = 0; i < n; i++) for (let e = 0; e < 4; e++) d[i * 4 + e] = a.array[e];
    g.setAttribute(ad, new THREE.BufferAttribute(d, 4, a.normalized));
  }
  // eski kaydırıcılar (göz aralığı, yüz eni) göz küresini olduğu gibi kaydırır
  const mp = (g.morphAttributes.position = []), dic = {};
  for (const [ad, k] of Object.entries(mesh.morphTargetDictionary ?? {})) {
    const a = eski.morphAttributes.position[k], t = [0, 1].map(() => [0, 0, 0, 0]), d = new Float32Array(n * 3);
    for (let i = 0; i < P.count; i++) { const s = P.getX(i) > 0 ? 0 : 1; for (let e = 0; e < 3; e++) t[s][e] += a.getComponent(i, e); t[s][3]++; }
    for (let i = 0; i < n; i++) { const s = i < m ? 0 : 1; for (let e = 0; e < 3; e++) d[i * 3 + e] = t[s][e] / t[s][3]; }
    dic[ad] = mp.length;
    mp.push(new THREE.BufferAttribute(d, 3));
  }
  dic['s_yeni+'] = mp.length;
  mp.push(new THREE.BufferAttribute(yeni, 3));
  g.morphTargetsRelative = true;
  mesh.geometry = g;
  mesh.morphTargetDictionary = dic;
  mesh.morphTargetInfluences = mp.map(() => 0);
}
// Göz renkleri: [dış halka, orta, bebeğin çevresi]
const GOZ_RENK = {
  brown: ['#1E0F08', '#54331F', '#83583A'], darkbrown: ['#150A05', '#3E2413', '#643C20'], brownlight: ['#3A2410', '#8F6330', '#C2924C'],
  blue: ['#142C48', '#4C84B4', '#A9C6D2'], lightblue: ['#2A4766', '#7FAACB', '#C6DAE2'], deepblue: ['#0C1D3C', '#2F5793', '#7F9FC0'],
  bluegreen: ['#123A3C', '#4A908A', '#A9BE8E'], green: ['#1B2E16', '#5F8044', '#B09A52'], grey: ['#2C343B', '#7B8790', '#B3B7AE'],
  grigyesil: ['#2E332C', '#747A6D', '#A8A48C'],
  // ela: dışı koyu kahve halka, ortası yeşile çalan bal, bebeğin çevresi sıcak amber
  ela: ['#2B2010', '#6A5A32', '#A6662E'],
  ice: ['#3A5566', '#A5C3D2', '#DCE8EA'], purple: ['#25163F', '#6C4FA6', '#A98CC8'],
};
/** Kadının dudağı ve hafif makyajı deri gölgelendiricisinde bu ölçüyle çizilir (gorsel.js KADIN_YUZ) */
export function yuzBoya(mt, beden) {
  const o = ORAN[beden];
  if (beden === 'kadin' && mt.userData.gorsel) mt.userData.gorsel.uKadin.value.set(o.E, o.z, o.o, 1);
}
export function gozRengi(mt, id) {
  const u = mt.userData.gorsel, r = GOZ_RENK[id] ?? GOZ_RENK.brown;
  if (u) [u.uIris1, u.uIris2, u.uIris3].forEach((x, i) => x.value.set(r[i]));
}

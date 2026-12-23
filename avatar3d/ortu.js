// Kıyafetin altında kalan ten hiç çizilmez: her giysinin örttüğü beden köşeleri önceden ışınla ölçüldü
// (scripts/avatar-kiyafet-denetim/ortu.py -> ortu_<beden>.json). Üstle altın örtüsü önce birleşir, kenar payı sonra
// birleşimin sınırından verilir: kazağın eteğiyle kemer arasında ten şeridi kalmaz, yaka ve kol ağzında ten eksilmez.
import * as THREE from 'three';
export const ortuOku = (beden, surum) => fetch(`ortu_${beden}.json?v=${surum}`).then((r) => r.json()).catch(() => ({}));
const PAY = 0.016; // açıklıklardan bu kadar içeride kalan ten durur (metre)
const coz = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
/** Bedenin kenarları: uv dikişinde çift duran köşeler tek sayılır */
function komsuluk(m) {
  if (m.userData.ortuAg) return m.userData.ortuAg;
  const p = m.geometry.attributes.position, idx = m.userData.idx0, n = p.count, tek = new Uint32Array(n), var_ = new Map();
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(p.getX(i) * 1e5)},${Math.round(p.getY(i) * 1e5)},${Math.round(p.getZ(i) * 1e5)}`;
    if (!var_.has(k)) var_.set(k, i);
    tek[i] = var_.get(k);
  }
  const a = [], b = [], u = [], gor = new Set();
  for (let i = 0; i < idx.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const x = tek[idx[i + k]], y = tek[idx[i + ((k + 1) % 3)]], h = x < y ? x * n + y : y * n + x;
      if (x === y || gor.has(h)) continue;
      gor.add(h);
      a.push(x);
      b.push(y);
      u.push(Math.hypot(p.getX(x) - p.getX(y), p.getY(x) - p.getY(y), p.getZ(x) - p.getZ(y)));
    }
  return (m.userData.ortuAg = { tek, a: Uint32Array.from(a), b: Uint32Array.from(b), u: Float32Array.from(u), hazir: new Map() });
}
/** Tek parçanın ortasında kalan ten adası (cep ağzı, kalçaya gömülen kumaş) örtülür; çok küçükse her yerde.
 *  Üstle alt arasındaki bilerek açık bel bandı ve göğüsteki damla yaka kalır, yoksa oradan arka plan görünürdü */
function adaDoldur(m, g, d, bit) {
  if (!g.kalca) {
    const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, b = m.skeleton.bones;
    g.kalca = Uint8Array.from({ length: g.tek.length }, (_, i) => {
      let en = 0;
      for (let k = 1; k < 4; k++) if (sw.getComponent(i, k) > sw.getComponent(i, en)) en = k;
      return /^(pelvis|spine_01|thigh)/.test(b[si.getComponent(i, en)]?.name ?? '') ? 1 : 0;
    });
  }
  const ata = Uint32Array.from(g.tek), bul = (x) => {
    while (ata[x] !== x) x = ata[x] = ata[ata[x]];
    return x;
  };
  for (let e = 0; e < g.a.length; e++) if (!d[g.a[e]] && !d[g.b[e]]) ata[bul(g.a[e])] = bul(g.b[e]);
  const say = new Map(), kal = new Map();
  for (let i = 0; i < d.length; i++) {
    if (g.tek[i] !== i || d[i]) continue;
    const k = bul(i);
    say.set(k, (say.get(k) ?? 0) + 1);
    if (g.kalca[i]) kal.set(k, (kal.get(k) ?? 0) + 1);
  }
  // adayı çevreleyen köşelerin hepsini örten bir parça var mı
  const cevre = new Map(), bak = (x, y) => {
    const k = bul(x);
    let c = cevre.get(k) ?? 255;
    for (let t = 0; t < bit.length; t++) if (!((bit[t][y >> 3] >> (y & 7)) & 1)) c &= ~(1 << t);
    cevre.set(k, c);
  };
  for (let e = 0; e < g.a.length; e++) {
    const x = g.a[e], y = g.b[e];
    if (!d[x] && d[y]) bak(x, y);
    else if (d[x] && !d[y]) bak(y, x);
  }
  const tekParca = (1 << bit.length) - 1;
  for (let i = 0; i < d.length; i++) {
    if (g.tek[i] !== i || d[i]) continue;
    const k = bul(i), n = say.get(k);
    if (n <= 10 || (n <= 90 && (kal.get(k) ?? 0) > n * 0.8 && (cevre.get(k) ?? 0) & tekParca)) d[i] = 8;
  }
}
/** Giyilen parçaların birlikte örttüğü köşeler (1 = çizilmez); aynı takım yeniden hesaplanmaz */
export function ortuBirles(m, ortu, adlar) {
  const l = adlar.filter((x) => ortu?.[x]).sort();
  if (!l.length) return null;
  const g = komsuluk(m), ad = l.join('|');
  if (g.hazir.has(ad)) return g.hazir.get(ad);
  const n = g.tek.length, bit = l.map((x) => coz(ortu[x])), d = new Float32Array(n);
  for (let i = 0; i < n; i++) if (bit.some((t) => (t[i >> 3] >> (i & 7)) & 1)) d[g.tek[i]] = 9;
  adaDoldur(m, g, d, bit);
  for (let k = 0, degisti = true; degisti && k < 12; k++) {
    degisti = false;
    for (let e = 0; e < g.a.length; e++) {
      const x = g.a[e], y = g.b[e], s = g.u[e];
      if (d[x] > d[y] + s) (d[x] = d[y] + s), (degisti = true);
      else if (d[y] > d[x] + s) (d[y] = d[x] + s), (degisti = true);
    }
  }
  const o = new Uint8Array(n);
  for (let i = 0; i < n; i++) o[i] = d[g.tek[i]] > PAY ? 1 : 0;
  if (g.hazir.size > 30) g.hazir.clear();
  g.hazir.set(ad, o);
  return o;
}
/** Üst, alt parçanın üstüne iniyorsa kemerin orada kalan yeri çizilmez: (x,y,z) -> çizilmesin mi; içe sokulan üstte null */
export function etekAlti(ortu, ust, alt) {
  const e = ortu?._etek?.[ust];
  if (!e || !alt || !(ortu._distaS ??= new Set(ortu._dista)).has(ust.slice(5) + '+' + alt.slice(5))) return null;
  return (x, y, z) => {
    const d = (Math.atan2(x, z - ortu._z) / (2 * Math.PI) + 1) * 24, a = Math.floor(d) % 24;
    return y > Math.max(e[a], e[(a + 1) % 24], e[(a + 23) % 24]) + 0.035;
  };
}
/** Dışta duran üstün eteği altındaki pantolonu ya da eteği içine alır: alt parça uca 5 cm kala incelmeye başlar, uçta üstün
 *  iç yüzeyinin gerisine iner. Pileli etek, cep ağzı ve yüksek kemer böylece kazağın ucundan diş diş taşmaz.
 *  Bağlama duruşunda 72 dilimde ölçülür; dönen işlev üstün altında kalan (çizilmeyecek) köşeyi söyler. Ucu kapalı değilse null */
const DILIM = 72;
export function altiOturt(altlar, ustler, z0) {
  const uc = new Float32Array(DILIM).fill(9), yari = new Float32Array(DILIM).fill(9), v = []; // yari: ucun dış yüzünün yarıçapı (kıvrılan iç kat ölçülünce kalça 4 cm daralıp ucun altında çıkıntı yapıyordu)
  const dilim = (x, z) => (Math.atan2(x, z - z0) / (2 * Math.PI) + 1) * DILIM;
  for (const m of ustler) {
    const p = m.geometry.attributes.position, si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, b = m.skeleton?.bones, idx = m.userData.idx0 ?? m.geometry.index.array;
    const kol = Uint8Array.from({ length: p.count }, (_, i) => {
      let en = 0;
      if (si) for (let k = 1; k < 4; k++) if (sw.getComponent(i, k) > sw.getComponent(i, en)) en = k;
      return si && /arm|hand|thumb|index|middle|ring|pinky|clavicle|neck|head/.test(b?.[si.getComponent(i, en)]?.name ?? '') ? 1 : 0;
    });
    // köşesi seyrek eski parçalarda kenarlar 1 cm aralıkla örneklenir
    for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) {
      const i = idx[t + k], j = idx[t + ((k + 1) % 3)];
      if (kol[i] || kol[j]) continue;
      const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), dx = p.getX(j) - X, dy = p.getY(j) - Y, dz = p.getZ(j) - Z, n = Math.min(40, Math.ceil(Math.hypot(dx, dy, dz) / 0.01));
      for (let q = 0; q < n; q++) {
        const x = X + (dx * q) / n, y = Y + (dy * q) / n, z = Z + (dz * q) / n, d = Math.floor(dilim(x, z)) % DILIM;
        v.push(d, y, Math.hypot(x, z - z0));
        if (y < uc[d]) uc[d] = y;
      }
    }
  }
  const dip = Math.min(...uc); // 0.6'nın altı uzun kaban: pileli eteğin sivri uçları kabandan çıkmasın diye daha çok daralır
  // önü açık ceket: kumaşı uca kadar inmeyen dilim boştur
  let dolu = 0;
  for (let d = 0; d < DILIM; d++) if (uc[d] < dip + 0.12) dolu++;
  if (dolu < DILIM * 0.8) return null;
  const kom = (a, d) => [a[(d + DILIM - 1) % DILIM], a[d], a[(d + 1) % DILIM]];
  for (let t = 0; t < 8; t++) for (let d = 0; d < DILIM; d++) if (uc[d] >= dip + 0.12) uc[d] = Math.min(...kom(uc, d));
  const KAT = 20, dis = new Float32Array(DILIM * KAT); // 6 mm'lik katlarda dış yüz (12 cm); uçta ilk altı katın en darı, yukarıda o boya kadarki en dar esas alınır
  for (let i = 0; i < v.length; i += 3) { const q = Math.floor((v[i + 1] - uc[v[i]]) / 0.006); if (q >= 0 && q < KAT) dis[v[i] * KAT + q] = Math.max(dis[v[i] * KAT + q], v[i + 2]); }
  for (let d = 0; d < DILIM; d++) for (let q = 0; q < 6; q++) if (dis[d * KAT + q] && dis[d * KAT + q] < yari[d]) yari[d] = dis[d * KAT + q];
  for (let t = 0; t < 8; t++) for (let d = 0; d < DILIM; d++) if (yari[d] > 8) yari[d] = Math.min(...kom(yari, d));
  const R = yari.map((_, d) => Math.min(...kom(yari, d))), RK = [R];
  for (let q = 1; q < KAT; q++) { const dq = dis.filter((_, i) => i % KAT === q); RK.push(q < 6 ? R : R.map((_, d) => Math.min(RK[q - 1][d], ...kom(dq, d).filter((x) => x > 0)))); }
  const U = uc.map((_, d) => kom(uc, d).reduce((a, x) => a + x) / 3);
  const oku = (a, k) => { const d = Math.floor(k - 0.5), t = k - 0.5 - d; return a[(d + DILIM) % DILIM] * (1 - t) + a[(d + 1) % DILIM] * t; };
  for (const m of altlar) {
    const p = m.geometry.attributes.position, h = (m.userData.ham ??= p.array.slice());
    // etek: üstün ucundan kendi ucuna doğru düz açılır (kısa mesafede açılınca kabanın altında fırfır gibi kabarıyordu)
    let ea = 9;
    if (m.geometry.attributes._sark) for (let i = 0; i < p.count; i++) ea = Math.min(ea, h[i * 3 + 1]);
    const ek = ea > 8 ? 0 : Math.max(0.05, Math.min(0.3, dip - ea));
    for (let i = 0; i < p.count; i++) {
      const x = h[i * 3], y = h[i * 3 + 1], z = h[i * 3 + 2], k = dilim(x, z), r = Math.hypot(x, z - z0), s = Math.max(0, Math.min(1, ek ? (y - oku(U, k) + ek + 0.005) / ek : dip < 0.6 ? (y - oku(U, k) + 0.055) / 0.05 : (y - oku(U, k) + 0.125) / 0.12));
      const yu = y - oku(U, k), rk = oku(RK[Math.max(0, Math.min(KAT - 1, Math.round(yu / 0.006)))], k), f = 1 - (1 - Math.min(1, (rk - (dip < 0.6 ? 0.032 : 0.013 + 0.012 * Math.max(0, Math.min(1, yu / 0.05)))) / (r || 1))) * (ek ? s * (0.6 + 0.4 * s) : s * s * (3 - 2 * s));
      p.setXYZ(i, x * f, y, z0 + (z - z0) * f);
    }
    p.needsUpdate = true;
  }
  // kesik kenar ucun 10 cm içeridedir: kol kalkıp ceket yükselince altından dişli kenar görünüyordu (uzun kabanda uca yakın kalır)
  const kes = dip < 0.6 ? 0.01 : 0.1;
  return (x, y, z) => y > oku(U, dilim(x, z)) + kes;
}
/** İçe sokulan üst: kemerin gerçek üst kenarı 72 dilimde ölçülür, üst o çizginin altında kemerin içine daralır. Kesik yeri kemerin
 *  arkasında kalır, dışarıdan düz kemer çizgisi görünür. Dönen işlev: üstün çizilmeyecek köşesi */
export function ustuSok(ustler, altlar, z0) {
  const T = new Float32Array(DILIM).fill(-9), R = new Float32Array(DILIM).fill(9), dilim = (x, z) => (Math.atan2(x, z - z0) / (2 * Math.PI) + 1) * DILIM, v = [];
  for (const m of altlar) {
    const p = m.geometry.attributes.position, idx = m.userData.idx0 ?? m.geometry.index.array;
    for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) {
      const i = idx[t + k], j = idx[t + ((k + 1) % 3)], X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), dx = p.getX(j) - X, dy = p.getY(j) - Y, dz = p.getZ(j) - Z, n = Math.min(20, Math.ceil(Math.hypot(dx, dy, dz) / 0.005));
      for (let q = 0; q < n; q++) { const x = X + (dx * q) / n, y = Y + (dy * q) / n, z = Z + (dz * q) / n, d = Math.floor(dilim(x, z)) % DILIM; v.push(d, y, Math.hypot(x, z - z0)); if (y > T[d]) T[d] = y; }
    }
  }
  for (let i = 0; i < v.length; i += 3) if (v[i + 1] > T[v[i]] - 0.04 && v[i + 2] < R[v[i]]) R[v[i]] = v[i + 2];
  const kom = (a, d, f) => f(a[(d + DILIM - 1) % DILIM], a[d], a[(d + 1) % DILIM]), RR = R.map((_, d) => kom(R, d, Math.min)), TT = T.map((_, d) => kom(T, d, Math.min));
  const oku = (a, k) => { const d = Math.floor(k - 0.5), t = k - 0.5 - d; return a[(d + DILIM) % DILIM] * (1 - t) + a[(d + 1) % DILIM] * t; };
  for (const m of ustler) {
    const p = m.geometry.attributes.position, h = (m.userData.ham ??= p.array.slice());
    for (let i = 0; i < p.count; i++) {
      const x = h[i * 3], y = h[i * 3 + 1], z = h[i * 3 + 2], k = dilim(x, z), r = Math.hypot(x, z - z0), s = Math.abs(x) > 0.24 ? 0 : Math.max(0, Math.min(1, (oku(TT, k) + 0.03 - y) / 0.03));
      const f = 1 - (1 - Math.min(1, (oku(RR, k) - 0.004) / (r || 1))) * s * s * (3 - 2 * s);
      p.setXYZ(i, x * f, y, z0 + (z - z0) * f);
    }
    p.needsUpdate = true;
  }
  return (x, y, z) => Math.abs(x) < 0.24 && y < oku(TT, dilim(x, z)) - 0.022;
}
/** Üst içe sokulunca alt parça kendi biçimine döner */
export function altiBirak(altlar) {
  for (const m of altlar) if (m.userData.ham) {
    m.geometry.attributes.position.array.set(m.userData.ham);
    m.geometry.attributes.position.needsUpdate = true;
  }
}
/** Etek ucunun gölgelendiricisi: bacağın yukarı çektiği uç, leğenle birlikte duracağı boya sarkar (büyük kalkışta kumaş bacakla kalkar) */
export const sarkYama = (vs) => vs.replace('#include <common>', '#include <common>\nattribute vec4 _sark;\nattribute vec4 _sarkb;').replace('#include <skinnormal_vertex>', `vec3 nHam = objectNormal;
#include <skinnormal_vertex>
#ifdef USE_SKINNING
if (_sark.w > 0.0) objectNormal = mix(objectNormal, (bindMatrixInverse * getBoneMatrix(_sark.y) * bindMatrix * vec4(nHam, 0.0)).xyz, _sark.w);
#endif`).replace('#include <skinning_vertex>', `#include <skinning_vertex>
#ifdef USE_SKINNING
if (_sark.x > 0.0) {
  vec3 lg = (bindMatrixInverse * getBoneMatrix(_sark.y) * skinVertex).xyz;
  transformed = mix(transformed, lg, _sark.w);
  vec3 fr = transformed - lg;
  float in_ = _sark.x * fr.y * exp(-fr.y * fr.y / (abs(_sark.z - 3.3) < 0.01 ? 0.04 : 0.0081)); // 3.3: kısa ceket ve üst, uç yürürken de düz
  transformed.y -= in_;
  transformed.xz += fr.xz * max(in_, 0.0) * _sark.z * 2.0;
  transformed.xz += normalize(transformed.xz - bindMatrixInverse[3].xz + 1e-5) * _sark.x * 0.009;
  // geriye bükülen baldır eteğin arkasını iter: kumaş yukarı kalkmadan baldırın gerisine geçer
  if (_sarkb.z + _sarkb.w > 0.0) {
    vec2 geri = normalize((bindMatrixInverse * getBoneMatrix(_sark.y) * bindMatrix * vec4(0.0, 0.0, -1.0, 0.0)).xz);
    float on = _sarkb.x > 500.0 ? 1000.0 : 0.0; // ön yüz: öne atılan uyluk kumaşı iter, diz delmez
    if (on > 0.0) geri = -geri;
    float a1 = dot((bindMatrixInverse * getBoneMatrix(_sarkb.x - on) * skinVertex).xz - transformed.xz, geri) * _sarkb.z;
    float a2 = dot((bindMatrixInverse * getBoneMatrix(_sarkb.y - on) * skinVertex).xz - transformed.xz, geri) * _sarkb.w;
    float ge = max(0.0, max(a1, a2)); transformed.xz += geri * ge * (on > 0.0 ? 1.0 : 1.4);
  }
}
#endif`);
/** Eteğin içinde kalan bacak çizilmez: uç 24 dilimde ölçülür, uçtan kasığa kadar diz ve uyluk kumaşı delemez */
export function etekIci(beden, ms, z0) {
  ms = ms.filter((m) => m.geometry.attributes._sark && m.userData.sark);
  if (!ms.length) return null;
  const u = beden.userData, N = 24, U = new Float32Array(N).fill(9), dl = (x, z) => Math.floor((Math.atan2(x, z - z0) / (2 * Math.PI) + 1) * N) % N;
  if (!u.bacak) {
    const si = beden.geometry.attributes.skinIndex, sw = beden.geometry.attributes.skinWeight, b = beden.skeleton.bones;
    u.bacak = Uint8Array.from({ length: si.count }, (_, i) => { let e = 0; for (let k = 1; k < 4; k++) if (sw.getComponent(i, k) > sw.getComponent(i, e)) e = k; return /^(thigh|calf|pelvis)/.test(b[si.getComponent(i, e)]?.name ?? '') ? 1 : 0; });
  }
  const pay = Math.max(...ms.map((m) => m.userData.icPay ?? 0.002)); // dar elbisede kesik kenar 5 cm içeridedir: uç kalkınca alttan görünmez (dizi derinlik payı tutar, gorsel.js ten)
  let kas = 9, bel = 0; // bel: eteğin üst ucunun 3 cm altı; oradan uca kadar kalça da çizilmez (kumaşı arkada deliyordu)
  for (const m of ms) { const p = m.geometry.attributes.position, s = m.geometry.attributes._sark; kas = Math.min(kas, m.userData.sark); for (let i = 0; i < p.count; i++) bel = Math.max(bel, p.getY(i) - 0.03); for (let i = 0; i < p.count; i++) if (s.getX(i) > 0.05) { const d = dl(p.getX(i), p.getZ(i)); if (p.getY(i) < U[d]) U[d] = p.getY(i); } }
  if (U.filter((x) => x < kas - 0.06).length < N * 0.9) return null; // önü açık ceket
  const p = beden.geometry.attributes.position;
  return (v) => u.bacak[v] === 1 && p.getY(v) < bel && p.getY(v) > (() => { const d = dl(p.getX(v), p.getZ(v)); return Math.max(U[d], U[(d + 1) % N], U[(d + N - 1) % N]); })() + pay;
}
/** Gölge de sarkan eteğin gölgesidir: yoksa sarkmamış hâlinin gölgesi eteğin kendi üstüne düşüyordu */
let sarkGolge = null;
export const sarkGolgesi = () => (sarkGolge ??= (() => { const g = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide, depthPacking: THREE.RGBADepthPacking }); g.onBeforeCompile = (sh) => { sh.vertexShader = sarkYama(sh.vertexShader); }; g.customProgramCacheKey = () => 'sark'; return g; })());
/** Etek ve ceket eteği: orta çizginin iki yanı iki ayrı bacağa bağlıydı; bacaklar ayrılınca önde ve arkada yırtık ya da basamak
 *  açılıyordu. Kasığın altında bacak payı soldan sağa 2 x EN boyunca geçer (dar geçişte bacaklar yaklaşınca kumaş kendi üstüne katlanıyordu): etek ucu tek parça, düz kalır */
export function etekBirles(m, kasik, EN = 0.18, bald = 0, astar = false) {
  const g = m.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ad = m.skeleton?.bones.map((b) => b.name);
  if (!si || !ad) return;
  const no = ['thigh_l', 'thigh_r', 'calf_l', 'calf_r'].map((x) => ad.indexOf(x)), n = p.count, SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
  // geçişin eni eteğin o boydaki yarı enidir: bacaklar bağlama duruşundan yaklaşınca geniş etek ortada kendi üstüne katlanıp yırtmaç gibi çizgi veriyordu
  const LP = new Float32Array(n), GV = new Float32Array(n), YE = new Float32Array(80), et = new Uint8Array(n);
  let uc = 9;
  for (let i = 0; i < n; i++) {
    let w = 0;
    for (let j = 0; j < 4; j++) if (/^(pelvis|thigh|calf|foot)/.test(ad[si.getComponent(i, j)])) w += sw.getComponent(i, j);
    GV[i] = w;
    if (w < 0.6 || Math.abs(p.getX(i)) > 0.45) continue;
    et[i] = 1;
    uc = Math.min(uc, p.getY(i));
    const h = Math.max(0, Math.min(79, Math.floor(p.getY(i) / 0.02)));
    YE[h] = Math.max(YE[h], Math.abs(p.getX(i)));
  }
  const yari = YE.map((_, h) => Math.max(YE[Math.max(0, h - 1)], YE[h], YE[Math.min(79, h + 1)]));
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), k = Math.max(0, Math.min(1, (kasik + 0.03 - p.getY(i)) / 0.06)), a = new Map();
    for (let j = 0; j < 4; j++) if (sw.getComponent(i, j)) a.set(si.getComponent(i, j), (a.get(si.getComponent(i, j)) ?? 0) + sw.getComponent(i, j));
    // bükülen baldır eteğin arkasını kuyruk gibi kaldırıyordu: baldır payının bir bölümü (bald) uyluğa geçer
    if (k > 0) for (const [c, u] of [[no[2], no[0]], [no[3], no[1]]]) { const w = (a.get(c) ?? 0) * bald; if (w) a.set(c, a.get(c) - w), a.set(u, (a.get(u) ?? 0) + w); }
    if (k > 0 && Math.abs(x) < 0.3) {
      const E = Math.max(EN, Math.min(0.32, yari[Math.max(0, Math.min(79, Math.floor(p.getY(i) / 0.02)))])), u = Math.max(0, Math.min(1, (x / E + 1) / 2)), s = u * 0.7 + 0.3 * u * u * (3 - 2 * u);
      for (const [l, r] of [[no[0], no[1]], [no[2], no[3]]]) {
        const L = a.get(l) ?? 0, R = a.get(r) ?? 0, T = L + R;
        if (T) a.set(l, L + (T * s - L) * k), a.set(r, R + (T * (1 - s) - R) * k);
      }
    }
    // leğen + iki uyluk + iki baldır beş kemiktir: en küçüğü atılınca ortada baldır payı sıçrayıp yırtmaç gibi çizgi bırakıyordu; leğen payı ayrı taşınır
    const lp = ad.indexOf('pelvis');
    if (a.size > 4 && et[i] && a.has(lp)) (LP[i] = a.get(lp)), a.delete(lp);
    const q = [...a].sort((c, d) => d[1] - c[1]).slice(0, 4), t = q.reduce((c, d) => c + d[1], 0) || 1;
    q.forEach(([b, w], j) => ((SI[i * 4 + j] = b), (SW[i * 4 + j] = w / t)));
  }
  // astar dış kumaşın 3 mm içindeydi: seyrek üçgenler bükülünce uçta dış yüzü delip koyu leke bırakıyordu, 9 mm içeri alınır
  const nr = g.attributes.normal;
  if (astar && kasik - uc > 0.2 && nr) {
    let zo = 0, zn = 0;
    for (let i = 0; i < n; i++) if (et[i]) (zo += p.getZ(i)), zn++;
    zo /= zn || 1;
    for (let i = 0; i < n; i++) if (et[i] && p.getY(i) < kasik) {
      const x = p.getX(i), z = p.getZ(i) - zo, r = Math.hypot(x, z) || 1, ic = -(nr.getX(i) * x + nr.getZ(i) * z) / r;
      if (ic > 0.3) { const d = Math.min(0.009, 0.3 * r) * Math.min(1, (p.getY(i) - uc) / 0.012); p.setXYZ(i, x - (x / r) * d, p.getY(i), p.getZ(i) - (z / r) * d); }
    }
    p.needsUpdate = true;
  }
  // arka ortadaki yırtmacın iki kapağı ayrı ayrı ağırlık taşıyordu, yürürken ucu tırtıklı açılıyordu: orta şerit (±4 cm) boyunca tek parça oynar
  if (kasik > 0.8 && kasik - uc > 0.2) { // yalnız erkek kabanında yırtmaç var
    const lp = ad.indexOf('pelvis'), nb = 48, kt = Array.from({ length: nb }, () => new Map()), bn = (y) => ((kasik - y) / (kasik - uc + 0.001)) * (nb - 1), ek = (m2, b, w) => m2.set(b, (m2.get(b) ?? 0) + w);
    const top = (i, f) => { ek(f, lp, LP[i]); for (let j = 0; j < 4; j++) if (SW[i * 4 + j]) ek(f, SI[i * 4 + j], SW[i * 4 + j] * (1 - LP[i])); };
    for (let i = 0; i < n; i++) if (et[i] && p.getZ(i) < -0.02 && Math.abs(p.getX(i)) < 0.04 && p.getY(i) < kasik) { const h = Math.floor(bn(p.getY(i))); for (const q of [h - 1, h, h + 1, h + 2]) if (kt[q]) top(i, kt[q]); }
    for (const f of kt) { const t = [...f.values()].reduce((a, x) => a + x, 0) || 1; for (const [b, w] of f) f.set(b, w / t); }
    const yk = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let i = 0; i < n; i++) if (et[i] && p.getZ(i) < -0.02 && Math.abs(p.getX(i)) < 0.1 && p.getY(i) < kasik) {
      const t = yk(0.1, 0.045, Math.abs(p.getX(i))) * yk(kasik, kasik - 0.08, p.getY(i)), h = bn(p.getY(i)), h0 = Math.floor(h), a = new Map(), own = new Map();
      if (!t || !kt[h0]?.size) continue;
      top(i, own); for (const [b, w] of own) ek(a, b, w * (1 - t)); for (const [b, w] of kt[h0]) ek(a, b, w * t * (1 - h + h0)); for (const [b, w] of kt[Math.min(nb - 1, h0 + 1)]) ek(a, b, w * t * (h - h0));
      LP[i] = Math.min(0.999, a.get(lp) ?? 0); a.delete(lp);
      const q = [...a].sort((c, d) => d[1] - c[1]).slice(0, 4), T = q.reduce((c, d) => c + d[1], 0) || 1;
      for (let j = 0; j < 4; j++) (SI[i * 4 + j] = q[j]?.[0] ?? 0), (SW[i * 4 + j] = q[j] ? q[j][1] / T : 0);
    }
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
  // etek ucu yere sarkar (viewer.js yamala): öne atılan bacak ucu yukarı çekip önü kısa, arkası uzun gösteriyordu
  // _sark: sarkma payı, leğen kemiği, 1/kasıktan uzaklık (inen kumaş uyluğun eğimince öne de gider, diz kumaşı delmez), leğen payı
  // kısa ceket ve üst: kalçayı örten uç da leğenle düz durur (öne gelen uyluk ucu iki yandan kaldırıp dalgalandırıyordu)
  const boy = kasik - uc, kisa = boy <= 0.08 && uc < kasik + 0.12, A = new Float32Array(n * 4), lp = ad.indexOf('pelvis');
  for (let i = 0; i < n; i++) if (et[i]) {
    const d = kasik + 0.02 - p.getY(i), k = boy > 0.08 ? Math.max(0, Math.min(1, d / Math.min(boy, 0.3))) : 0;
    const y1 = kisa ? Math.max(0, Math.min(1, (uc + 0.15 - p.getY(i)) / 0.13)) * Math.max(0, Math.min(1, (GV[i] - 0.6) / 0.3)) : 0;
    A[i * 4] = Math.max(k * k * (3 - 2 * k), y1 * y1 * (3 - 2 * y1), LP[i] ? 1e-4 : 0); A[i * 4 + 1] = lp; A[i * 4 + 2] = kisa ? 3.3 : 1 / Math.max(0.12, d + 0.06); A[i * 4 + 3] = LP[i];
  }
  m.userData.sark = boy > 0.08 ? kasik : 0;
  m.customDepthMaterial = sarkGolgesi();
  g.setAttribute('_sark', new THREE.BufferAttribute(A, 4));
  const Bk = new Float32Array(n * 4), diz = kasik - 0.27, yk = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  if (kasik - uc > 0.36) for (let i = 0; i < n; i++) if (et[i]) {
    const s = (p.getX(i) / 0.2 + 1) / 2, w = yk(diz + 0.04, diz - 0.12, p.getY(i)) * yk(0.05, -0.04, p.getZ(i));
    Bk.set([no[2], no[3], w * yk(0.1, 0.45, s), w * yk(0.1, 0.45, 1 - s)], i * 4);
  }
  if (kasik - uc > 0.2) for (let i = 0; i < n; i++) if (et[i] && !(Bk[i * 4 + 2] + Bk[i * 4 + 3])) {
    const s = (p.getX(i) / 0.2 + 1) / 2, w = yk(kasik - 0.04, kasik - 0.24, p.getY(i)) * yk(0.05, 0.11, p.getZ(i)) * (1 - 0.4 * yk(kasik - 0.4, kasik - 0.75, p.getY(i))); // dizin altında kumaş yere döner
    if (w) Bk.set([no[0] + 1000, no[1] + 1000, w * yk(0.1, 0.45, s), w * yk(0.1, 0.45, 1 - s)], i * 4);
  }
  g.setAttribute('_sarkb', new THREE.BufferAttribute(Bk, 4));
}
/** Yaka boyna oturur: beden bükülünce omuz daralıyor, boynun üstü daralmıyordu; yaka tabak gibi açıkta duruyordu. Bağlama duruşunda
 *  boyun ekseninin çevresinde (48 yön x 5 mm) kumaşın iç yüzeyiyle boynun arası ölçülür, fazlası yumuşak bir kaymayla kapanır.
 *  İçte kazak varsa (sabit-ic) önce o, sonra ceketin yakası onun üstüne oturur */
export function yakaOturt(ms, beden, ny) {
  const N = 48, YN = 40, y0 = ny - 0.09, DY = 0.005, uc = 2 * Math.PI, bp = beden.geometry.attributes.position;
  let on = -9, ar = 9;
  for (let i = 0; i < bp.count; i++) if (Math.abs(bp.getX(i)) < 0.02 && Math.abs(bp.getY(i) - ny - 0.025) < 0.012) (on = Math.max(on, bp.getZ(i))), (ar = Math.min(ar, bp.getZ(i)));
  const zc = (on + ar) / 2;
  const kol = (m) => { const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, b = m.skeleton.bones.map((x) => /arm|hand|thumb|index|middle|ring|pinky/.test(x.name)); return (i) => { let e = 0; for (let j = 0; j < 4; j++) if (b[si.getComponent(i, j)]) e += sw.getComponent(i, j); return e > 0.6; }; };
  /** (y, yön) -> yarıçap: buyuk ? en dış : en iç */
  const olc = (m, buyuk, d) => {
    const p = m.geometry.attributes.position, ix = m.userData.idx0 ?? m.geometry.index.array, K = kol(m);
    for (let t = 0; t < ix.length; t += 3) for (let k = 0; k < 3; k++) {
      const i = ix[t + k], j = ix[t + ((k + 1) % 3)], Y = p.getY(i);
      if (Y < y0 - 0.02 || Y > y0 + YN * DY + 0.02 || K(i)) continue;
      const X = p.getX(i), Z = p.getZ(i), dx = p.getX(j) - X, dy = p.getY(j) - Y, dz = p.getZ(j) - Z, n = Math.min(12, Math.ceil(Math.hypot(dx, dy, dz) / 0.004));
      for (let q = 0; q < n; q++) {
        const x = X + (dx * q) / n, z = Z + (dz * q) / n - zc, h = Math.floor((Y + (dy * q) / n - y0) / DY), a = Math.floor((Math.atan2(x, z) / uc + 1) * N) % N, r = Math.hypot(x, z);
        if (h < 0 || h >= YN || r > 0.2) continue;
        const e = h * N + a;
        if (!d[e] || (buyuk ? r > d[e] : r < d[e])) d[e] = r;
      }
    }
    return d;
  };
  /** boş gözler komşudan dolar, sonra yumuşatılır */
  const doldur = (d) => { for (let t = 0; t < 30; t++) { const o = d.slice(); let bos = 0; for (let h = 0; h < YN; h++) for (let a = 0; a < N; a++) if (!o[h * N + a]) { let s = 0, n = 0; for (const [u, v] of [[h - 1, a], [h + 1, a], [h, (a + 1) % N], [h, (a + N - 1) % N]]) if (u >= 0 && u < YN && o[u * N + v]) (s += o[u * N + v]), n++; if (n) d[h * N + a] = s / n; else bos++; } if (!bos) break; } return d; };
  const yum = (d, kac) => { for (let t = 0; t < kac; t++) { const o = d.slice(); for (let h = 0; h < YN; h++) for (let a = 0; a < N; a++) d[h * N + a] = (o[h * N + a] * 2 + o[Math.max(0, h - 1) * N + a] + o[Math.min(YN - 1, h + 1) * N + a] + o[h * N + ((a + 1) % N)] + o[h * N + ((a + N - 1) % N)]) / 6; } return d; };
  const boyunK = [], bSI = beden.geometry.attributes.skinIndex, bSW = beden.geometry.attributes.skinWeight, bAd = beden.skeleton.bones.map((b) => b.name);
  for (let i = 0; i < bp.count; i++) if (bp.getY(i) > ny - 0.06 && bp.getY(i) < ny + 0.08 && Math.abs(bp.getX(i)) < 0.15) boyunK.push(i);
  let ten = yum(doldur(olc(beden, true, new Float32Array(YN * N))), 2);
  const ic = ms.filter((m) => /^sabit-ic/.test(m.material?.name ?? '')), dis = ms.filter((m) => !ic.includes(m));
  for (const grup of [ic, dis]) {
    if (!grup.length) continue;
    const g = new Float32Array(YN * N);
    for (const m of grup) olc(m, false, g);
    const dolu = g.map((x) => (x ? 1 : 0)), pay = grup === dis && ic.length ? 0.004 : 0.0035;
    // kayma yalnız kumaşın olduğu yerde ölçülür; ön açıklık komşusunu izler
    let d = new Float32Array(YN * N);
    for (let e = 0; e < d.length; e++) if (dolu[e]) d[e] = Math.max(1e-5, Math.min(0.06, g[e] - ten[e] - pay));
    d = yum(doldur(d), 5);
    const kay = (x, y, z, o) => {
      const r = Math.hypot(x, z - zc) || 1e-6, h = Math.max(0, Math.min(YN - 1.001, (y - y0) / DY - 0.5)), a = (Math.atan2(x, z - zc) / uc + 1) * N - 0.5, h0 = Math.floor(h), a0 = Math.floor(a), th = h - h0, ta = a - a0, D = (u, v) => d[u * N + ((v + N) % N)];
      let k = (D(h0, a0) * (1 - ta) + D(h0, a0 + 1) * ta) * (1 - th) + (D(h0 + 1, a0) * (1 - ta) + D(h0 + 1, a0 + 1) * ta) * th;
      const s = Math.max(0, Math.min(1, (y - y0 - 0.005) / 0.05)), f = Math.max(0, Math.min(1, (0.17 - r) / 0.05));
      k *= s * s * (3 - 2 * s) * f;
      o[0] = x - (x / r) * k; o[1] = y; o[2] = z - ((z - zc) / r) * k;
      return o;
    };
    for (const m of grup) {
      const p = m.geometry.attributes.position, q = m.geometry.attributes.normal, K = kol(m), a = [], b = [], c = [], e = [], w = 0.002, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        if (y < y0 || K(i)) continue;
        kay(x, y, z, a), kay(x + w, y, z, b), kay(x, y + w, z, c), kay(x, y, z + w, e);
        for (let k = 0; k < 3; k++) (b[k] -= a[k]), (c[k] -= a[k]), (e[k] -= a[k]);
        const X = q.getX(i), Y = q.getY(i), Z = q.getZ(i);
        v.set(X * (c[1] * e[2] - c[2] * e[1]) + Y * (e[1] * b[2] - e[2] * b[1]) + Z * (b[1] * c[2] - b[2] * c[1]), X * (c[2] * e[0] - c[0] * e[2]) + Y * (e[2] * b[0] - e[0] * b[2]) + Z * (b[2] * c[0] - b[0] * c[2]), X * (c[0] * e[1] - c[1] * e[0]) + Y * (e[0] * b[1] - e[1] * b[0]) + Z * (b[0] * c[1] - b[1] * c[0])).normalize();
        p.setXYZ(i, a[0], a[1], a[2]);
        if (v.lengthSq() > 0.5) q.setXYZ(i, v.x, v.y, v.z);
      }
      p.needsUpdate = q.needsUpdate = true;
    }
    // duruşta boyun öne eğilir: yaka, yanındaki boyun teninin ağırlıklarını alır, onunla birlikte eğilir
    for (const m of grup) {
      const p = m.geometry.attributes.position, K = kol(m), SI = m.geometry.attributes.skinIndex, SW = m.geometry.attributes.skinWeight, ad = m.skeleton.bones.map((b) => b.name), n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z - zc), u = Math.max(0, Math.min(1, (y - ny + 0.045) / 0.055)), s = K(i) ? 0 : 0.92 * u * u * (3 - 2 * u) * Math.max(0, Math.min(1, (0.15 - r) / 0.05)), a = new Map();
        const ek = (g, w) => { if (g >= 0 && w > 0) a.set(g, (a.get(g) ?? 0) + w); };
        for (let j = 0; j < 4; j++) ek(SI.getComponent(i, j), SW.getComponent(i, j) * (1 - s));
        if (s > 0.01) {
          let en = -1, u2 = 9;
          for (const b of boyunK) { const d = (bp.getX(b) - x) ** 2 + (bp.getY(b) - y) ** 2 + (bp.getZ(b) - z) ** 2; if (d < u2) (u2 = d), (en = b); }
          for (let j = 0; j < 4; j++) ek(ad.indexOf(bAd[bSI.getComponent(en, j)]), bSW.getComponent(en, j) * s);
        }
        const q = [...a].sort((c, d) => d[1] - c[1]).slice(0, 4), t = q.reduce((c, d) => c + d[1], 0) || 1;
        q.forEach(([b, w], j) => ((si[i * 4 + j] = b), (sw[i * 4 + j] = w / t)));
      }
      m.geometry.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
      m.geometry.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    }
    if (grup === ic) { const t = ten.slice(); for (const m of ic) olc(m, true, t); for (let e = 0; e < t.length; e++) t[e] = Math.max(t[e], ten[e]); ten = yum(t, 1); }
  }
}

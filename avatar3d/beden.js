// Kadın ve erkek bedeni: yüklenince bir kez, bağlama duruşunda yumuşak bir uzay bükmesi. Aynı bükme deriye, bütün
// giysilere, ayakkabılara ve kemiklere uygulanır; bu yüzden eski, yeni her parça bedene kendiliğinden uyar.
//  - BAŞ (boynun üstü) bağlama uzayında hiç kıpırdamaz: saç, kaş, kirpik kodu oradaki mutlak ölçüleri kullanır.
//    Boyun, gövde ve bacaklar aşağı doğru uzar; iskelet o kadar yukarı kurulur, ayaklar yine yere basar.
//  - Uyluk ve baldır aynı oranda (KB) uzar: dans ve yürüyüş kayıtlarında kalça konumu da KB ile ölçeklenince
//    ayaklar yere aynı yerden basar, kaymaz, batmaz (klipUydur).
//  - Kollar kendi kemik eksenleri çevresinde incelir. Belde bol duran kumaş bedene yaklaştırılır (sıra bozulmaz, ten taşmaz).
//  - Kadın başı boyuna göre küçük kalmasın diye baş kemiği BAS kadar büyür (saç, gözlük, şapka da onunla).
// Ölçüler cm, eski iskeletin yerlerinde. Erkek: daha dar omuz, ince üst kol, 1.88 -> 1.82 m.
import * as THREE from 'three';

const kis = (x, a, b) => Math.max(a, Math.min(b, x));
const yum = (a, b, x) => ((x = kis((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x));
/** Tablo: [y, değer...] artan y; ara değerler yumuşak (tek düze) */
function tablo(t) {
  return (y, k = 1) => {
    if (y <= t[0][0]) return t[0][k];
    for (let i = 1; i < t.length; i++) if (y < t[i][0]) return t[i - 1][k] + (t[i][k] - t[i - 1][k]) * yum(t[i - 1][0], t[i][0], y);
    return t[t.length - 1][k];
  };
}
const AYAR = {
  kadin: {
    KB: 1.18, KUST: 1.07, KON: 1.07, KEL: 0.97, BAS: 1.02, // bacak, üst kol, ön kol, el, baş oranı
    KALCA: [9.2, 80.9, 1.7], DIZ: [13.1, 46.0, 4.7], BILEK: [15.8, 6.5, 2.3], // bağlama duruşundaki eklemler
    OM: [15.3, 123.2, 2.0], DR: [30.8, 106.4, 2.2], BL: [41.6, 94.6, 15.8],
    // Aşağı kayma (cm): boyun ve gövde, geçtiği aralıklar; GEC bacaktan gövdeye geçiş
    BOYUN: 1.7, BOYUN_Y: [125, 135.5], GOVDE: 1.1, GOVDE_Y: [82, 126], GEC: [74, 86], BAS_Y: 137.5, YAKA: { y0: 122.5, y1: 139, gec: 4, en: 14, on: 11, oran: 0.15 },
    ILERI: 1.3, ILERI_Y: [122, 137], // gövde başın altına gelir: baş önde durmaz
    // Gövde: yatay ölçek (en, derinlik): omuz ve kalça dengeli, bel ince, geçişler yumuşak
    GOV: tablo([[76, 1.03, 1.02], [84, 1.03, 1.02], [91, 0.96, 0.96], [100, 0.85, 0.89], [109, 0.91, 0.95], [117, 0.94, 0.98], [124, 0.89, 0.94], [131, 0.93, 0.95], [136, 1, 1]]),
    // Çıplak gövdenin yarım eni, ön ve arka sınırı: bol kumaş buraya göre toplanır (1: dokunma)
    SINIR: tablo([[80, 17.3, 11.2, -8.7], [86, 15.4, 12, -8.3], [92, 14.1, 13.1, -4.1], [98, 11.5, 12.8, -2.4], [104, 11.4, 13.7, -2.4], [110, 12.5, 14, -3.6], [116, 14.1, 14.5, -5.7], [122, 15.4, 11.1, -6.3]]),
    TOPLA: tablo([[80, 1], [89, 0.7], [98, 0.34], [104, 0.4], [113, 0.75], [119, 1]]),
    // Bacak: eksen çevresinde kalınlık; YARI: bacağın yarım eni
    BAC: tablo([[2, 1.05], [7, 1.03], [14, 1], [30, 1.05], [38, 1.02], [47, 0.98], [60, 0.98], [74, 1.02], [81, 1.03]]),
    YARI: tablo([[8, 4], [30, 6], [48, 7], [62, 8], [76, 9.5]]),
    INCE1: tablo([[-4, 0.93], [3, 0.9], [12, 0.89], [23, 0.9]]), INCE2: tablo([[-2, 0.9], [8, 0.91], [18, 0.94], [21, 0.96]]),
  },
  erkek: {
    KB: 0.975, KUST: 0.97, KON: 0.96, KEL: 0.97, BAS: 1,
    KALCA: [11.5, 102.1, -0.5], DIZ: [15.6, 54.5, 3.1], BILEK: [20.9, 7.8, 1.5],
    OM: [21.9, 150.9, 2.2], DR: [39.9, 130.1, 2.2], BL: [54.1, 116.4, 22.5],
    BOYUN: 0, BOYUN_Y: [152, 163], GOVDE: -3.6, GOVDE_Y: [104, 150], GEC: [94, 108], BAS_Y: 163.5, YAKA: { y0: 148, y1: 166, gec: 5, en: 17, on: 13, oran: 0.35 },
    ILERI: 0.8, ILERI_Y: [148, 163],
    GOV: tablo([[96, 0.94, 0.95], [104, 0.92, 0.93], [113, 0.9, 0.9], [121, 0.91, 0.9], [131, 0.92, 0.92], [140, 0.9, 0.93], [150, 0.89, 0.93], [156, 0.89, 0.95], [163, 1, 1]]),
    SINIR: tablo([[102, 16.9, 13.3, -9.7], [112, 15.3, 14.5, -6.9], [120, 14.6, 14.1, -5.6], [132, 16, 14.8, -7.7], [140, 20, 15.6, -8.5], [152, 22, 10.3, -8.2]]),
    TOPLA: tablo([[102, 1], [110, 0.7], [116, 0.55], [124, 0.6], [136, 1]]),
    BAC: tablo([[2, 1], [8, 0.98], [20, 0.94], [36, 0.97], [52, 0.93], [70, 0.95], [88, 0.97], [102, 0.95]]),
    YARI: tablo([[8, 5], [36, 7], [56, 8], [74, 9], [92, 10.5]]),
    INCE1: tablo([[-4, 0.93], [3, 0.88], [12, 0.84], [26, 0.89]]), INCE2: tablo([[-2, 0.89], [8, 0.91], [20, 0.96], [28, 1]]),
  },
};
const fark = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], uz = (a) => Math.hypot(...a), ekle = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const ara = (a, b, t) => a + (b - a) * t;
// kemik -> [tür, yan]: 0 gövde/bacak, 1 üst kol, 2 ön kol, 3 el ve parmaklar
function tur(ad) {
  const s = /_r$/.test(ad) ? -1 : 1;
  return [/^upperarm/.test(ad) ? 1 : /^lowerarm/.test(ad) ? 2 : /^(hand|index|middle|ring|pinky|thumb)/.test(ad) ? 3 : 0, s];
}
const TEK = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
/** Bir bedenin bükmesi: { buk, kemikYeri, uzama } */
function bukme(A) {
  const { KB, KUST, KON, KEL, KALCA, DIZ, BILEK, OM, DR, BL, GOV, SINIR, TOPLA, BAC, YARI, INCE1, INCE2, BOYUN, GOVDE, ILERI } = A;
  const uzama = (BOYUN + GOVDE + (KALCA[1] - BILEK[1]) * (KB - 1)) / 100; // boy farkı (m)
  const inis = (y) => BOYUN * (1 - yum(...A.BOYUN_Y, y)) + GOVDE * (1 - kis((y - A.GOVDE_Y[0]) / (A.GOVDE_Y[1] - A.GOVDE_Y[0]), 0, 1)) + kis(KALCA[1] - y, 0, KALCA[1] - BILEK[1]) * (KB - 1);
  /** Gövde ve bacak bükmesi: o = [x, y, z] (cm) */
  function govde(x, y, z, o) {
    const s = x < 0 ? -1 : 1, X = Math.abs(x);
    let gx = X, gz = z, bx = X, bz = z;
    const w = yum(...A.GEC, y); // 0 bacak, 1 gövde
    if (w > 0) {
      // gövde: önce bol kumaş toplanır, sonra ölçek
      const c = TOPLA(y), hx = SINIR(y, 1), on = SINIR(y, 2), ar = SINIR(y, 3), zc = (on + ar) / 2, hz = (on - ar) / 2;
      if (c < 1) {
        const r = Math.hypot(X / hx, (z - zc) / hz);
        if (r > 1.07) {
          // yanlarda tam, sırtta yarım, karında hiç: göbekte kumaşla ten arası daralmasın
          const yan = X / hx / r, p = yan * yan + (z < zc ? 0.6 * (1 - yan * yan) : 0);
          const f = (1.07 + (r - 1.07) * (1 - (1 - c) * p)) / r;
          gx = X * f;
          gz = zc + (z - zc) * f;
        }
      }
      gx *= GOV(y, 1);
      gz = zc + (gz - zc) * GOV(y, 2);
    }
    if (w < 1) {
      const Y = kis(y, BILEK[1], KALCA[1]), alt = Y < DIZ[1], a = alt ? DIZ : KALCA, b = alt ? BILEK : DIZ, t = (a[1] - Y) / (a[1] - b[1]);
      const ex = ara(a[0], b[0], t), ez = ara(a[2], b[2], t);
      // yön korunur: eksenin yana ve öne açılması da KB kadar uzar
      const ex2 = KALCA[0] + (ex - KALCA[0]) * KB, ez2 = KALCA[2] + (ez - KALCA[2]) * KB, k = BAC(y);
      const c = Math.max(0.6, ex - YARI(y)); // iki bacağın arası (etek burada kesintisiz)
      bx = X >= c ? ex2 + (X - ex) * k : (X * (ex2 + (c - ex) * k)) / c;
      bz = ez2 + (z - ez) * k;
    }
    o[0] = s * ara(bx, gx, w);
    o[1] = y - inis(y);
    o[2] = ara(bz, gz, w) + ILERI * (1 - yum(...A.ILERI_Y, y));
    return o;
  }
  // ---------------- kollar ----------------
  const U1 = fark(DR, OM), L1 = uz(U1), U2 = fark(BL, DR), L2 = uz(U2);
  const OM2 = govde(...OM, []), DR2 = ekle(OM2, U1, KUST), BL2 = ekle(DR2, U2, KON);
  const e1 = U1.map((v) => v / L1), e2 = U2.map((v) => v / L2);
  function parca(x, y, z, s, P, P2, e, L, K, ince, o) {
    const dx = x * s - P[0], dy = y - P[1], dz = z - P[2], t = dx * e[0] + dy * e[1] + dz * e[2], r = ince(t);
    const T = t < 0 ? t : t > L ? L * K + t - L : t * K;
    o[0] = s * (P2[0] + e[0] * T + (dx - e[0] * t) * r);
    o[1] = P2[1] + e[1] * T + (dy - e[1] * t) * r;
    o[2] = P2[2] + e[2] * T + (dz - e[2] * t) * r;
    return o;
  }
  const ustKol = (x, y, z, s, o) => parca(x, y, z, s, OM, OM2, e1, L1, KUST, INCE1, o);
  const onKol = (x, y, z, s, o) => parca(x, y, z, s, DR, DR2, e2, L2, KON, INCE2, o);
  function el(x, y, z, s, o) {
    o[0] = s * (BL2[0] + (x * s - BL[0]) * KEL);
    o[1] = BL2[1] + (y - BL[1]) * KEL;
    o[2] = BL2[2] + (z - BL[2]) * KEL;
    return o;
  }
  const _o = [0, 0, 0];
  /** Noktayı ağırlıklarına göre bük: w = [gövde, üst, ön, el], s = kolun yanı */
  function buk(x, y, z, w, s, o) {
    let a = 0, b = 0, c = 0;
    for (let k = 0; k < 4; k++) {
      if (!w[k]) continue;
      const p = k === 0 ? govde(x, y, z, _o) : k === 1 ? ustKol(x, y, z, s, _o) : k === 2 ? onKol(x, y, z, s, _o) : el(x, y, z, s, _o);
      a += p[0] * w[k];
      b += p[1] * w[k];
      c += p[2] * w[k];
    }
    o[0] = a;
    o[1] = b;
    o[2] = c;
    return o;
  }
  /** Bir kemiğin bağlama yerinin yenisi (m) */
  function kemikYeri(ad, p) {
    const [k, s] = tur(ad);
    if (ad === 'iskelet' || ad === 'Root') return p.clone();
    const o = buk(p.x * 100, p.y * 100, p.z * 100, TEK[k], s, []);
    return new THREE.Vector3(o[0], o[1], o[2]).multiplyScalar(0.01);
  }
  return { ...A, buk, kemikYeri, uzama, kok: null, eskiYer: {}, yeniYer: {} };
}
const BEDEN = { kadin: bukme(AYAR.kadin), erkek: bukme(AYAR.erkek) };

const islenen = new WeakSet();
function agBuk(m, { buk, BAS_Y }) {
  const g = m.geometry;
  if (islenen.has(g)) return;
  islenen.add(g);
  const P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, n = P.count;
  const T = m.skeleton.bones.map((b) => tur(b.name)), p2 = new Float32Array(n * 3), n2 = N && new Float32Array(n * 3);
  const w = [0, 0, 0, 0], a = [], b = [], c = [], d = [], h = 0.2;
  for (let i = 0; i < n; i++) {
    const x = P.getX(i) * 100, y = P.getY(i) * 100, z = P.getZ(i) * 100;
    w[0] = w[1] = w[2] = w[3] = 0;
    let s = x < 0 ? -1 : 1, top = 0, enAg = 0;
    for (let j = 0; j < 4; j++) {
      const t = T[SI.getComponent(i, j)], ag = SW.getComponent(i, j);
      if (!t || !ag) continue;
      w[t[0]] += ag;
      top += ag;
      if (t[0] && ag > enAg) (s = t[1]), (enAg = ag); // yan, en ağır kemikten (öbür elden kırıntı ağırlık noktayı karşıya fırlatmasın)
    }
    if (top) for (let k = 0; k < 4; k++) w[k] /= top;
    else w[0] = 1;
    const bas = y > BAS_Y && w[0] > 0.999;
    if (bas) a[0] = x, a[1] = y, a[2] = z;
    else buk(x, y, z, w, s, a);
    p2[i * 3] = a[0] / 100;
    p2[i * 3 + 1] = a[1] / 100;
    p2[i * 3 + 2] = a[2] / 100;
    if (!N) continue;
    let nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
    if (!bas) {
      // ışık da yeni biçime uysun: normal, bükmenin yerel eğimiyle döner (J^-T n = kofaktör)
      buk(x + h, y, z, w, s, b), buk(x, y + h, z, w, s, c), buk(x, y, z + h, w, s, d);
      for (let k = 0; k < 3; k++) (b[k] -= a[k]), (c[k] -= a[k]), (d[k] -= a[k]);
      const X = nx * (c[1] * d[2] - c[2] * d[1]) + ny * (d[1] * b[2] - d[2] * b[1]) + nz * (b[1] * c[2] - b[2] * c[1]);
      const Y = nx * (c[2] * d[0] - c[0] * d[2]) + ny * (d[2] * b[0] - d[0] * b[2]) + nz * (b[2] * c[0] - b[0] * c[2]);
      const Z = nx * (c[0] * d[1] - c[1] * d[0]) + ny * (d[0] * b[1] - d[1] * b[0]) + nz * (b[0] * c[1] - b[1] * c[0]);
      const u = Math.hypot(X, Y, Z) || 1;
      nx = X / u;
      ny = Y / u;
      nz = Z / u;
    }
    n2[i * 3] = nx;
    n2[i * 3 + 1] = ny;
    n2[i * 3 + 2] = nz;
  }
  g.setAttribute('position', new THREE.BufferAttribute(p2, 3));
  if (N) g.setAttribute('normal', new THREE.BufferAttribute(n2, 3));
  g.boundingBox = g.boundingSphere = null;
}
// ---------------- yaka: kumaş boynu ve omuz başını izler ----------------
// Giysilerin çoğunda yaka, boyundan 3-5 cm açıkta tabak gibi duruyordu. Boyun çevresindeki kumaşın tene uzaklığı
// (en yakın ten noktalarının yumuşak ortalamasından ölçülür) YAKIN'a kadar aynen kalır, fazlası ORAN kadar kısılır.
// Tek düze olduğundan iç ve dış katın sırası bozulmaz; zaten yakın duran yakaya dokunmaz.
const YAKA_AD = /^(ust|elbise|takim)__/, YAKIN = 0.6;
function yakaTen(C, body) {
  const { position: P, normal: N, skinIndex: SI, skinWeight: SW } = body.geometry.attributes, r = [], ag = [], t = C.YAKA;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i) * 100, y = P.getY(i) * 100, z = P.getZ(i) * 100;
    if (Math.abs(x) < t.en + 3 && y > t.y0 - 3 && y < t.y1 && z < t.on) {
      r.push(x, y, z, N.getX(i), N.getY(i), N.getZ(i));
      const w = {};
      for (let j = 0; j < 4; j++) {
        const g = SW.getComponent(i, j), ad = body.skeleton.bones[SI.getComponent(i, j)]?.name.replace('head', 'neck_01'); // baş dönünce yaka burulmaz
        if (g > 0.01) w[ad] = (w[ad] ?? 0) + g;
      }
      ag.push(w);
    }
  }
  C.yakaAg = ag;
  C.yakaTen = new Float32Array(r);
}
function yakaOturt(m, C) {
  const T = C.yakaTen, t = C.YAKA, { position: P, skinIndex: SI, skinWeight: SW } = m.geometry.attributes;
  if (!T || !t) return;
  const D = new Float32Array(T.length / 6), no = Object.fromEntries(m.skeleton.bones.map((b, i) => [b.name, i]));
  const G = SW.normalized === false ? SW : new THREE.BufferAttribute(new Float32Array(SW.count * 4), 4); // sıkıştırılmış ağırlık açılır
  if (G !== SW) for (let i = 0; i < SW.count * 4; i++) G.array[i] = SW.getComponent(i >> 2, i & 3);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i) * 100, y = P.getY(i) * 100, z = P.getZ(i) * 100, W = yum(t.y0, t.y0 + t.gec, y) * (1 - yum(t.en - 5, t.en, Math.abs(x)));
    if (W < 0.01) continue;
    let en = 1e9;
    for (let k = 0, j = 0; k < D.length; k++, j += 6) (D[k] = (T[j] - x) ** 2 + (T[j + 1] - y) ** 2 + (T[j + 2] - z) ** 2), D[k] < en && (en = D[k]);
    let a = 0, qx = 0, qy = 0, qz = 0, nx = 0, ny = 0, nz = 0;
    for (let k = 0, j = 0; k < D.length; k++, j += 6) {
      const e = (D[k] - en) / 1.6;
      if (e > 7) continue;
      const w = Math.exp(-e);
      a += w, (qx += T[j] * w), (qy += T[j + 1] * w), (qz += T[j + 2] * w), (nx += T[j + 3] * w), (ny += T[j + 4] * w), (nz += T[j + 5] * w);
    }
    // ağırlıklar da altındaki tenden: boyun eğilince ya da omuz düşünce yaka tenle birlikte gider
    const w = {}, kn = W * (1 - yum(t.en - 7, t.en - 2, Math.abs(x))) * yum(t.y0 + 1, t.y0 + 1 + t.gec, y);
    if (kn > 0.02) {
      for (let j = 0; j < 4; j++) w[SI.getComponent(i, j)] = (w[SI.getComponent(i, j)] ?? 0) + G.getComponent(i, j) * (1 - kn);
      for (let k = 0; k < D.length; k++) {
        const e = (D[k] - en) / 1.6;
        if (e < 5) for (const ad in C.yakaAg[k]) if (no[ad] !== undefined) w[no[ad]] = (w[no[ad]] ?? 0) + (C.yakaAg[k][ad] * Math.exp(-e) * kn) / a;
      }
      const l = Object.entries(w).sort((p, q) => q[1] - p[1]).slice(0, 4), to = l.reduce((p, q) => p + q[1], 0) || 1;
      for (let j = 0; j < 4; j++) SI.setComponent(i, j, +(l[j]?.[0] ?? 0)), G.setComponent(i, j, (l[j]?.[1] ?? 0) / to);
    }
    const u = Math.hypot(nx, ny, nz) || 1, d = ((x - qx / a) * nx + (y - qy / a) * ny + (z - qz / a) * nz) / u;
    if (d <= YAKIN) continue;
    const k = ((d - YAKIN) * (1 - t.oran) * W) / u / 100;
    P.setXYZ(i, x / 100 - nx * k, y / 100 - ny * k, z / 100 - nz * k);
  }
  P.needsUpdate = SI.needsUpdate = G.needsUpdate = true;
  if (G !== SW) m.geometry.setAttribute('skinWeight', G);
}
/** Nesnedeki bütün kemikli ağları ve bağlama matrislerini yeni bedene uydurur (sonradan inen giysi de buradan geçer) */
export function parcaUydur(beden, o) {
  const C = BEDEN[beden];
  if (!C) return;
  o.traverse((m) => {
    if (!m.isSkinnedMesh) return;
    if (!islenen.has(m.geometry) && (agBuk(m, C), !m.userData.yakaKendi && (YAKA_AD.test(m.name) || YAKA_AD.test(m.parent?.name)))) yakaOturt(m, C); // yakaKendi: ortu.js yakaOturt'u kullanır (katlı ceket yakası)
    const { bones, boneInverses: I } = m.skeleton;
    if (islenen.has(I)) return;
    islenen.add(I);
    const p = new THREE.Vector3();
    for (let i = 0; i < I.length; i++) {
      const M = I[i].clone().invert();
      M.setPosition(C.kemikYeri(bones[i].name, p.setFromMatrixPosition(M)));
      I[i] = M.invert();
    }
  });
}
/** İlk yükleme: ağlar + iskeletin duruşu. Kemik dönüşleri aynı kalır, yalnız eklem yerleri değişir. */
export function bedenKur(beden, root) {
  const C = BEDEN[beden];
  if (!C) return;
  root.updateMatrixWorld(true);
  const ters = root.matrixWorld.clone().invert(), yeni = new Map();
  root.traverse((b) => b.isBone && yeni.set(b, C.kemikYeri(b.name, new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(ters))));
  parcaUydur(beden, root);
  const ten = root.getObjectByName('beden');
  if (ten?.isMesh) yakaTen(C, ten);
  const kaldir = new THREE.Vector3(0, C.uzama, -C.ILERI / 100);
  root.traverse((b) => {
    if (b.name === 'Root') C.kok = { p: b.position.clone(), q: b.quaternion.clone() };
    if (!b.isBone || b.name === 'Root' || b.name === 'iskelet') return;
    C.eskiYer[b.name] = b.position.clone();
    b.position.copy(b.parent.worldToLocal(yeni.get(b).clone().add(kaldir).applyMatrix4(root.matrixWorld)));
    b.updateMatrixWorld(true);
    C.yeniYer[b.name] = b.position.clone();
    if (b.name === 'head') b.scale.setScalar(C.BAS), b.updateMatrixWorld(true);
  });
}
// Kayıttaki en alçak basma noktası (parmak kökü ya da topuk): eski ve yeni bacakla aynı yükseklikte kalsın diye
const ZINCIR = ['pelvis', 'thigh', 'calf', 'foot', 'ball'];
function enAlcak(kok, yer, oku, pel) {
  let en = Infinity;
  for (const y of ['_l', '_r']) {
    const p = kok.p.clone(), q = kok.q.clone();
    for (const z of ZINCIR) {
      const ad = z === 'pelvis' ? z : z + y;
      p.add((z === 'pelvis' ? pel : yer[ad]).clone().applyQuaternion(q));
      if (z === 'foot') en = Math.min(en, p.y - 0.055);
      if (z !== 'ball') q.multiply(oku[ad]);
    }
    en = Math.min(en, p.y);
  }
  return en;
}
/** Dans ve yürüyüş kaydı: kalça bacakla aynı oranda gezer, ayaklar yere kayıttaki kadar basar (kök kemik uzayı: x, -z, y; metre) */
export function klipUydur(beden, clip) {
  const C = BEDEN[beden], t = C && clip.tracks.find((x) => x.name === 'pelvis.position');
  if (!t || t.uydu) return;
  t.uydu = true;
  const v = t.values, n = v.length / 3, orta = [0, 0], oku = {}, ara = {}, e = new THREE.Vector3(), g = new THREE.Vector3();
  for (const x of clip.tracks) {
    const ad = x.name.split('.')[0];
    if (x.name.endsWith('.quaternion') && ZINCIR.includes(ad.replace(/_[lr]$/, ''))) (ara[ad] = x.createInterpolant(new Float32Array(4))), (oku[ad] = new THREE.Quaternion());
  }
  if (!C.kok || Object.keys(ara).length < 7) return;
  for (let i = 0; i < n; i++) for (const k of [0, 1]) orta[k] += v[i * 3 + k] / n;
  for (let i = 0; i < n; i++) {
    for (const ad in ara) oku[ad].fromArray(ara[ad].evaluate(t.times[i])).normalize();
    e.fromArray(v, i * 3);
    g.set(orta[0] + (e.x - orta[0]) * C.KB, orta[1] + (e.y - orta[1]) * C.KB, e.z);
    g.z += enAlcak(C.kok, C.eskiYer, oku, e) - enAlcak(C.kok, C.yeniYer, oku, g);
    g.toArray(v, i * 3);
  }
}
/** Yürüme hızı da bacakla uzar */
export const adimOrani = (beden) => BEDEN[beden]?.KB ?? 1;

// Eşli danslar (yavaş dans, vals, tango): kayıt yok, hareket her karede hesaplanır; adımlar bu uygulama için yazıldı.
//  - Çiftin ortak çerçevesi (yer + yön) yumuşak bir yolda gezer; ayaklar vuruşa göre bu yola basar, bastıkları yerde kilitlidir.
//  - Kalça basan ayağın üstüne geçer, göğüs ve baş gecikerek uyar; bacaklar ve kollar iki kemikli çözümle yerleşir.
//  - Eller eşin GERÇEK yüzeyine konur: sırt, omuz ve kol noktaları giysisiyle birlikte ölçülür (hiçbir beden ölçüsü sabit değil).
// Bütün eğriler zamanın düzgün işlevi: kesik, sıçrama ve döngü izi yok.
import * as THREE from 'three';

const V3 = THREE.Vector3;
const Q = THREE.Quaternion;
const PI = Math.PI;
const kis = (v, a, b) => (v < a ? a : v > b ? b : v);
const yum = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (u * (u * 6 - 15) + 10));
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);

/** Çift dönerken yandan görünen yerde oyalanır, birinin sırtı kameraya geldiğinde biraz hızlanır */
const yandan = (u) => u + 0.37 * Math.sin(2 * u);
/**
 * vurus: bir adımın süresi (sn). yol(b): b. vuruşta çiftin yeri ve yönü [x, z, yaw]. kalk/bas: vuruş içinde ayağın kalkıp bastığı an.
 * yan: kalçanın basan ayağa kayması (m), yat: gövdenin buna eğilmesi, yuksel(b): vals yükselişi (0..1).
 */
// Tango: adım listesi (kendi düzenlememiz; uzun yürüyüş, yana açılan gezinti, sekizler, dik bekleme, dönerek çıkış). 32 vuruşluk yarı,
// yarım tur dönüp karşı yöne aynen sürer; 64 vuruşta başladığı yere gelir.
// [başı, süresi, yönetenin ayağı (1 sol, -1 sağ), dx, dz, dönüş, yönetenin ayak kaçıklığı [x, z], eşinin ayak kaçıklığı [x, z], eşinin kalça dönüşü]
const YARI = [
  [0, 2, 1, 0.31, 0, 0.05, [0, 0], [0, 0], 0],
  [2, 2, -1, 0.33, 0, 0.04, [0, 0], [0, 0], 0],
  [4, 1, 1, 0.13, -0.13, 0, [0, 0], [0, 0], 0],
  [5, 1, -1, 0.1, -0.13, 0, [0, 0], [0, 0], 0],
  [6, 2, 1, 0.04, -0.08, 0.06, [-0.02, 0], [0.15, 0.03], 0.12],
  [8, 2, -1, 0, 0.04, 0.12, [-0.02, 0], [-0.17, -0.09], 0.5],
  [10, 2, 1, 0, -0.05, -0.16, [0.02, 0], [0.17, -0.09], -0.5],
  [12, 2, -1, 0, 0.04, 0.14, [-0.02, 0], [-0.17, -0.09], 0.5],
  [14, 2, 1, 0.02, -0.03, 0.05, [0, 0], [0, 0], 0],
  [16, 2.4, -1, -0.17, 0, -0.1, [-0.02, -0.1], [0.02, 0.06], 0],
  [22, 2, 1, 0.08, -0.02, 0.45, [0, 0], [0, 0], 0.1],
  [24, 2, -1, 0, -0.03, 0.85, [0, 0], [0, 0], 0.12],
  [26, 2, 1, 0, -0.02, 0.85, [0, 0], [0, 0], 0.08],
  [28, 2, -1, 0, -0.01, PI - 2.35, [0, 0], [0, 0], 0],
];
const TX = YARI.reduce((t, a) => t + a[3], 0) / 2, TZ = YARI.reduce((t, a) => t + a[4], 0) / 2;
const ADIM = [...YARI, ...YARI.map((a) => [a[0] + 32, a[1], a[2], -a[3], -a[4], ...a.slice(5)])];
const BOY = 64;
/** n. adım (döngü boyunca artar) */
const adimAl = (n) => {
  const m = ADIM.length, d = Math.floor(n / m);
  return [ADIM[n - d * m], d * BOY];
};
/** b. vuruşta süren (son başlamış) adım */
const adimNo = (b) => {
  const d = Math.floor(b / BOY), r = b - d * BOY;
  let i = ADIM.length - 1;
  while (i > 0 && ADIM[i][0] > r) i--;
  return d * ADIM.length + i;
};
const pencere = (b, a, c, d, e) => yum((b - a) / (c - a)) * (1 - yum((b - d) / (e - d)));

export const ESDANS = {
  tango: {
    vurus: 0.56, kalk: 0.12, bas: 0.72, yan: 0.03, yat: 0.015, ayak: 0.024, topuk: 0.34, en: 2.2, bosluk: 0.05, kay: 0.13, tut: 'salon', dirsek: 0.4, alcak: 0.004, el: [0.88, 1, 0.02], omuzda: true, dik: 0.09, one: 0.04, uc: 0.195,
    adim: true, dongu: 64,
    yol: (b) => {
      const d = Math.floor(b / BOY), r = b - d * BOY, p = [-TX, -TZ, 1.22 + d * 2 * PI];
      for (const [t, s, , x, z, y] of ADIM) {
        const u = yum((r - t) / (s * 1.3));
        (p[0] += x * u), (p[1] += z * u), (p[2] += y * u);
      }
      return [-p[0], -p[1], p[2] + PI - 0.12]; // tutuşan eller kameradan yana açılır
    },
    yuksel: () => 0,
    /** gezinti: ikisi tutuşan ellerden yana açılır (0..1) */
    acil: (b) => pencere(((b % 32) + 32) % 32, 3.1, 4.6, 6.7, 8.3),
    /** bekleme: 0..1 */
    egil: (b) => pencere(((b % 32) + 32) % 32, 16.6, 19.2, 21, 23.4),
  },
  yavas: {
    vurus: 1.3, kalk: 0.14, bas: 0.66, yan: 0.055, yat: 0.045, ayak: 0.022, topuk: 0.22, en: 1.75, bosluk: 0.06, kay: 0.09, tut: 'sarilma', dongu: 32, dik: 0.1, one: 0.055,
    // tam tur atmaz: yandan görünüşün iki yanına salınır, biri öbürünün sırtında kaybolmaz
    yol: (b) => [0.05 * Math.sin((2 * PI * b) / 16), 0.05 * Math.cos((2 * PI * b) / 16), 1.42 + 0.74 * Math.sin((2 * PI * b) / 32) + 0.05 * Math.sin((2 * PI * b) / 8)],
    yuksel: () => 0,
  },
  vals: {
    vurus: 0.72, kalk: 0.05, bas: 0.68, yan: 0.03, yat: 0.02, ayak: 0.03, topuk: 0.3, en: 2.05, bosluk: 0.075, dongu: 12, kay: 0.12, tut: 'salon', dik: 0.09, one: 0.045,
    yol: (b) => {
      const y = yandan(-0.9 + (2 * PI * b) / 12) + 0.08 * Math.sin((2 * PI * b) / 3), a = (2 * PI * b) / 6;
      const on = 0.17 * Math.sin(a), yan = 0.1 * Math.cos(a) + 0.02 * Math.cos(2 * a);
      return [on * Math.sin(y) + yan * Math.cos(y), on * Math.cos(y) - yan * Math.sin(y), y];
    },
    yuksel: (b) => {
      const u = (((b - 0.35) % 3) + 3) % 3 / 3; // 1'de alçak, 2 ve 3'te yükselir, sonunda iner
      return yum(u / 0.62) * (1 - yum((u - 0.68) / 0.32));
    },
  },
};

const GOVDE = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r'];
const PAYEN = 0.12; // bacak payının en çoğu (m)
const BH = 8; // bacak halkası (uyluk ve baldırda ayrı ayrı)
const GIYSI_AD = /^(ust|alt|tam|takim|elbise)__/;
const _q = new Q(), _q2 = new Q(), _q3 = new Q(), _mq = new Q(), _v = new V3(), _w = new V3(), _a = new V3(), _b = new V3(), _c = new V3(), _K = new V3();

const giysiAnahtar = (s) => {
  let g = s.durusAd + '|' + s.H.toFixed(3) + '|';
  for (const ad in s.parts) if (s.parts[ad].obj.visible && GIYSI_AD.test(ad)) g += ad + ',';
  return g;
};
/** Eteğin izin verdiği adım payı (1: pantolon, bol ya da uzun etek): diz çevresinde dar biten etekte adım kısalır */
function etekPayi(P, n, k) {
  const diz = k.calf_l.p.y, cat = k.thigh_l.p.y - 0.12;
  let uc = 9;
  for (let i = n; i < P.length; i++) if (P[i].y < cat && Math.abs(P[i].x) < 0.025 && P[i].z > k.pelvis.p.z + 0.03) uc = Math.min(uc, P[i].y); // iki bacağın arasında kumaş: etek
  if (uc > 8) return 1;
  if (uc < diz - 0.12) return 0.6; // uzun etek baldırla açılamaz
  let en = 0;
  for (let i = n; i < P.length; i++) if (P[i].y < uc + 0.06) en = Math.max(en, Math.abs(P[i].x));
  return kis(0.55 + (en - 0.2) * 4, 0.55, 1);
}
/** Bedenin ölçüleri: model duruşundaki kemik yerleri ve yönleri, giysili yüzey noktaları (giysi ya da duruş değişince yeniden) */
function olc(set) {
  const an = giysiAnahtar(set);
  if (set.ed?.an === an) return set.ed;
  const sakli = set.ham.map((h) => [h.o.quaternion.clone(), h.o.position.clone()]);
  for (const h of set.ham) h.o.quaternion.copy(h.q), h.o.position.copy(h.p);
  set.model.updateMatrixWorld(true);
  set.model.getWorldQuaternion(_mq).invert();
  const k = {}, B = {};
  for (const ad of GOVDE) {
    const o = (B[ad] = set.root.getObjectByName(ad));
    k[ad] = { o, q: o.getWorldQuaternion(new Q()).premultiply(_mq), p: set.model.worldToLocal(new V3().setFromMatrixPosition(o.matrixWorld)) };
  }
  // giysili yüzey (seyrek değil: noktalar az, bir kez)
  const P = [];
  const topla = (o) => o?.traverse?.((m) => {
    if (!m.isSkinnedMesh) return;
    const g = m.geometry.attributes;
    if (!g.skinIndex) return;
    for (let i = 0; i < g.position.count; i += g.position.count > 9000 ? 2 : 1) {
      let w = 0, j0 = 0;
      for (let j = 0; j < 4; j++) if (g.skinWeight.getComponent(i, j) > w) (w = g.skinWeight.getComponent(i, j)), (j0 = g.skinIndex.getComponent(i, j));
      const b = m.skeleton.bones[j0]?.name ?? '';
      if (/^(lowerarm|hand|index|middle|ring|pinky|thumb|head|jaw|eye)/.test(b)) continue;
      const v = set.model.worldToLocal(m.getVertexPosition(i, new V3()).applyMatrix4(m.matrixWorld)); // biçim hedefleri ve kemik ölçekleri de sayılır
      v.kol = b.startsWith('upperarm');
      P.push(v);
    }
  });
  topla(set.body);
  let etek = 1;
  for (const ad in set.parts) if (set.parts[ad].obj.visible && GIYSI_AD.test(ad)) {
    const n = P.length;
    topla(set.parts[ad].obj);
    if (!ad.startsWith('ust')) etek = Math.min(etek, etekPayi(P, n, k));
  }
  /** p'den d yönüne bakınca yüzeyin yeri; kemiğe bağlı nokta */
  const boyu = (p, d, kol, r, en) => {
    for (const v of P) {
      if (v.kol && !kol) continue;
      _v.subVectors(v, p);
      const u = _v.dot(d);
      if (u > en && _v.addScaledVector(d, -u).lengthSq() < r * r) en = u;
    }
    return en;
  };
  const nokta = (ad, p, d, kol = false, r = 0.028) => {
    d.normalize();
    let en = boyu(p, d, kol, r, kol ? 0.03 : 0.01);
    {
      // el büyüktür: yüzeyin gerçek eğimi el boyunda dört noktadan ölçülür, avuç o düzleme yatar (parmak ve başparmak içine girmez)
      for (let i = 0; i < 2; i++) {
        const yan = new V3().crossVectors(Y, d).normalize(), dik = new V3().crossVectors(d, yan), u = kol ? 0.035 : 0.055;
        const h = [[u, 0], [-u, 0], [0, u], [0, -u]].map(([a, b]) => boyu(_w.copy(p).addScaledVector(yan, a).addScaledVector(dik, b), d, kol, r, -0.06));
        const n = d.clone().addScaledVector(yan, -kis((h[0] - h[1]) / (2 * u), -0.8, 0.8)).addScaledVector(dik, -kis((h[2] - h[3]) / (2 * u), -0.6, 0.6)).normalize();
        const m = p.clone().addScaledVector(d, en); // değme noktası aynı kalır, yön yüzeye döner
        d.copy(n);
        p = m.addScaledVector(d, -0.1);
        en = boyu(p, d, kol, r, 0.05);
      }
    }
    const o = B[ad], s = p.clone().addScaledVector(d, en);
    return { o, y: o.worldToLocal(set.model.localToWorld(s.clone())), n: d.clone().applyQuaternion(_q.copy(k[ad].q).invert()), p: new V3(), d: new V3(), q: k[ad].q };
  };
  const ara = (a, b, u) => k[a].p.clone().lerp(k[b].p, u);
  // önün çıkıntısı: yüksekliğe göre (5 cm'lik dilimler)
  const on = new Float32Array(40);
  for (const v of P) if (!v.kol && Math.abs(v.x) < 0.17) {
    const i = Math.floor(v.y / 0.05);
    if (i > 11 && i < 40) on[i] = Math.max(on[i], v.z - k.pelvis.p.z);
  }
  // bacağın öne bakan yarıçapı (pantolon, etek dahil): uyluk ve baldır boyunca sekiz halka
  const bacak = new Float32Array(BH * 2);
  {
    const say = Array.from(bacak, () => []);
    for (const v of P) {
      if (v.kol || v.y > k.thigh_l.p.y - 0.02 || v.z < k.thigh_l.p.z - 0.03) continue;
      const y = v.x > 0 ? 'l' : 'r', ust = v.y > k['calf_' + y].p.y, a = k[(ust ? 'thigh_' : 'calf_') + y].p, b = k[(ust ? 'calf_' : 'foot_') + y].p, u = (a.y - v.y) / (a.y - b.y);
      if (u < 0 || u > 1) continue;
      say[(ust ? 0 : BH) + Math.min(BH - 1, Math.floor(u * BH))].push(_v.copy(a).lerp(b, u).sub(v).length());
    }
    say.forEach((l, i) => (bacak[i] = l.length > 5 ? l.sort((a, b) => a - b)[Math.floor(l.length * 0.9)] : bacak[i - 1] ?? 0.08));
  }
  const s = { an, k, B, on, etek, bacak, N: {} };
  s.N.sirt_o = nokta('spine_02', ara('spine_01', 'spine_03', 0.92).setX(0.075), new V3(0.5, 0, -0.86));
  s.N.kurek = nokta('spine_03', ara('spine_02', 'neck_01', 0.28).setX(0.085), new V3(0.5, 0, -0.86));
  for (const y of ['l', 'r']) {
    const i = y === 'l' ? 1 : -1;
    s.N['omuz_' + y] = nokta('spine_03', ara('neck_01', 'upperarm_' + y, 0.66).add(_w.set(0, -0.06, 0)), new V3(0, 0.6, 0.8));
    s.N['sirt_' + y] = nokta('spine_02', ara('spine_01', 'spine_03', 1).setX(i * 0.075), new V3(i * 0.55, 0, -0.84));
    s.N['bel_' + y] = nokta('spine_01', ara('pelvis', 'spine_03', 0.56).setX(i * 0.07), new V3(i * 0.66, 0, -0.75));
    s.N['kol_' + y] = nokta('upperarm_' + y, ara('upperarm_' + y, 'lowerarm_' + y, 0.3), new V3(i * 0.62, 0.62, 0.35), true);
    s.N['tepe_' + y] = nokta('upperarm_' + y, ara('upperarm_' + y, 'lowerarm_' + y, 0.06), new V3(i * 0.3, 0.9, -0.25), true);
    const th = k['thigh_' + y].p, ca = k['calf_' + y].p, ft = k['foot_' + y].p, bl = k['ball_' + y].p;
    s['la' + y] = th.distanceTo(ca);
    s['lb' + y] = ca.distanceTo(ft);
    s['bilek' + y] = new V3(0, ft.y - bl.y, ft.z - bl.z);
  }
  s.enAyak = k.thigh_l.p.x * 0.86;
  s.onAyak = k.ball_l.p.z - k.pelvis.p.z;
  s.yer = k.ball_l.p.y;
  set.ham.forEach((h, i) => (h.o.quaternion.copy(sakli[i][0]), h.o.position.copy(sakli[i][1])));
  set.model.updateMatrixWorld(true);
  return (set.ed = s);
}

export function esDansKur() {
  const E = { id: null, b: 0, ara: 0, one: 0, adim: 1, ist: 0, es: null };
  const yoneten = (ben, es) => (ben.man.beden !== 'erkek' && es.man.beden === 'erkek' ? es : ben);

  function ilerle(dt, id) {
    if (id && ESDANS[id] && id !== E.id) (E.id = id), (E.b = 0), (E.ara = 0);
    if (E.id) E.b += dt / ESDANS[E.id].vurus;
  }
  /** Dansçının çerçevesi b. vuruşta, çiftin uzayında: [x, z, yaw]. rol 0 yöneten, 1 eşi, -1 tek başına */
  function cerceve(D, b, rol) {
    const [x0, z0, y] = D.yol(b), x = x0 * E.adim, z = z0 * E.adim;
    if (rol < 0) return [x, z, 0.5 * Math.sin((2 * PI * b) / 16)]; // tek başına: yüzü hep kameradan yana
    const i = rol ? 1 : -1, s = Math.sin(y), c = Math.cos(y), ac = D.acil?.(b) ?? 0, a = (E.ara / 2 + ac * 0.03 + pay(b) / 2) * i, o = (-D.kay / 2) * i;
    return [x + a * s + o * c, z + a * c - o * s, rol ? y + PI - ac * 0.42 : y + ac * 0.34];
  }
  // Bacak payı: iki bacak (kumaşıyla) iç içe geçecekken çift o vuruşlarda biraz açılır. Dans döngüsü bir kez önceden gezilir,
  // pay yumuşatılır: açılma adımın içinde erir, sıçrama olmaz.
  const PS = 4; // vuruş başına örnek
  function pay(b) {
    const L = E.pay;
    if (!L) return 0;
    const n = L.length, u = b * PS, i = Math.floor(u), f = u - i, t = f * f * (3 - 2 * f), m = (((i % n) + n) % n);
    return L[m] + (L[(m + 1) % n] - L[m]) * t;
  }
  /** Bacağın çiftin uzayındaki halka ortaları (poz() ile aynı kalça ve ayak) */
  function bacakYer(D, s, b, rol, out) {
    const k = s.k, c = cerceve(D, b, rol), cs = Math.cos(c[2]), sn = Math.sin(c[2]), ka = D.adim ? agirlik(b, rol) : null, ks = rol ? E.adim : 1, kz = (ka ? ka[2] * 0.4 * ks : 0) + E.one;
    const w0 = ka ? ka[0] : Math.sin((PI / 2) * -Math.cos(PI * (b - (D.kalk + D.bas) / 2)) * (rol ? -1 : 1) * 0.94) / 0.9956, kx = D.yan * w0 + (ka ? ka[1] * 0.5 * ks : 0), kd = D.adim ? kalca(b, rol) : 0;
    let j = 0;
    for (const y of ['l', 'r']) {
      const f = ayak(D, s, b, rol, y === 'l'), th = k['thigh_' + y].p, yk = c[2] + kd, hx = th.x - k.pelvis.p.x, hz = th.z - k.pelvis.p.z;
      _a.set(c[0] + kx * cs + kz * sn + hx * Math.cos(yk) + hz * Math.sin(yk), th.y, c[1] - kx * sn + kz * cs - hx * Math.sin(yk) + hz * Math.cos(yk));
      _b.copy(s['bilek' + y]).applyQuaternion(_q.setFromAxisAngle(Y, f[2]).multiply(_q2.setFromAxisAngle(X, f[4]))).add(_v.set(f[0], s.yer + f[3], f[1]));
      const la = s['la' + y], lb = s['lb' + y], d = Math.min(_c.subVectors(_b, _a).length(), (la + lb) * 0.9995), co = kis((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), ym = (c[2] + f[2]) / 2;
      _c.normalize();
      _w.set(Math.sin(ym), 0, Math.cos(ym));
      _w.addScaledVector(_c, -_w.dot(_c)).normalize();
      _K.copy(_a).addScaledVector(_c, la * co).addScaledVector(_w, la * Math.sqrt(1 - co * co));
      for (let i = 0; i < BH * 2; i++) out[j++].copy(i < BH ? _a : _K).lerp(i < BH ? _K : _b, ((i % BH) + 0.5) / BH);
    }
    return c;
  }
  const HA = Array.from({ length: BH * 4 }, () => new V3()), HB = HA.map(() => new V3());
  function payKur(D, A, B, g) {
    const sakli = [E.ara, E.adim, E.one, E.pay], n = D.dongu * PS, L = new Float32Array(n);
    (E.ara = g.ara), (E.adim = g.adim), (E.one = g.one), (E.pay = null);
    for (let i = 0; i < n; i++) {
      const a = bacakYer(D, A, i / PS, 0, HA), b = bacakYer(D, B, i / PS, 1, HB), ux = b[0] - a[0], uz = b[1] - a[1], um = Math.hypot(ux, uz) || 1;
      let en = 0;
      for (let p = 0; p < HA.length; p++) for (let q = 0; q < HB.length; q++) {
        const R = A.bacak[p % (BH * 2)] + B.bacak[q % (BH * 2)] + 0.012, dy = HB[q].y - HA[p].y;
        if (Math.abs(dy) > 0.05) continue;
        const dx = HB[q].x - HA[p].x, dz = HB[q].z - HA[p].z, bo = (dx * ux + dz * uz) / um, d2 = dx * dx + dz * dz;
        if (d2 < R * R) en = Math.max(en, Math.min(PAYEN, Math.sqrt(Math.max(0, R * R - (d2 - bo * bo))) - bo));
      }
      L[i] = en;
    }
    [E.ara, E.adim, E.one, E.pay] = sakli;
    // komşu vuruşların en büyüğü, sonra yumuşak ortalama
    const M = L.map((_, i) => { let m = 0; for (let e = -3; e <= 3; e++) m = Math.max(m, L[(i + e + n) % n]); return m; });
    return M.map((_, i) => { let t = 0, w = 0; for (let e = -4; e <= 4; e++) { const v = Math.exp(-(e * e) / 6); (t += v * M[(i + e + n) % n]), (w += v); } return t / w; });
  }
  /** İki gövdenin arası: göğüs ve karın çıkıntıları (giysili) birbirine değmeyecek kadar */
  function aralik(D, a, b, dt) {
    const A = olc(a), B = olc(b);
    let g = 0.3;
    for (let i = 12; i < 34; i++) if (A.on[i] && B.on[i]) g = Math.max(g, A.on[i] + B.on[i]);
    // ayak uçları birbirine değmesin; aradaki fark kadar iki kalça da ayakların önüne geçer (kalça geride kalmaz, göğüsler yaklaşır)
    const govde = g + D.bosluk, uc = Math.max(govde, A.onAyak + B.onAyak + (D.uc ?? 0.175));
    const o = kis((uc - govde) / 2, 0, D.one ?? 0) + 0.4 * (D.one ?? 0);
    g = Math.min(Math.max(uc, govde + 2 * o), 0.6);
    E.one += (o - E.one) * (E.ara ? Math.min(1, dt * 3) : 1);
    // dar etek uzun adımda bacağı göstermesin: adımlar eteğin açılabildiği kadar
    const kisa = Math.min(A.etek, B.etek);
    E.adim += (kisa - E.adim) * (E.ara ? Math.min(1, dt * 1.5) : 1);
    const an = E.id + A.an + B.an;
    if (E.payAn !== an) (E.payAn = an), (E.payH = payKur(D, A, B, { ara: g, adim: kisa, one: o })), (E.pay = E.pay?.length === E.payH.length && E.ara ? E.pay : E.payH.slice());
    if (E.pay !== E.payH) { const u = Math.min(1, dt * 2.5); for (let i = 0; i < E.pay.length; i++) E.pay[i] += (E.payH[i] - E.pay[i]) * u; }
    E.ara += (g - E.ara) * (E.ara ? Math.min(1, dt * 3) : 1);
  }
  /** ciftdans.js hedefYer: [benim x, z, yaw, eşin x, z, yaw] (çiftin ortasına göre) */
  function yer(ben, es, dt) {
    const D = ESDANS[E.id], yon = yoneten(ben, es);
    aralik(D, yon, yon === ben ? es : ben, dt);
    const a = cerceve(D, E.b, 0), b = cerceve(D, E.b, 1);
    return yon === ben ? [...a, ...b] : [...b, ...a];
  }

  const yaz = (o, qm) => {
    o.parent.getWorldQuaternion(_q3).invert();
    o.quaternion.copy(_q3.multiply(_mq).multiply(qm));
  };
  const _d = new Q();
  const don = (x, y, z) => _d.setFromAxisAngle(Y, y).multiply(_q.setFromAxisAngle(Z, z)).multiply(_q.setFromAxisAngle(X, x));
  const cevir = (o, cocuk, hedef) => {
    _a.setFromMatrixPosition(o.matrixWorld);
    _b.setFromMatrixPosition(cocuk.matrixWorld).sub(_a).normalize();
    _c.copy(hedef).sub(_a).normalize();
    _q.setFromUnitVectors(_b, _c).multiply(o.getWorldQuaternion(_q2));
    o.quaternion.copy(o.parent.getWorldQuaternion(_q3).invert().multiply(_q));
    o.updateMatrixWorld(true);
  };

  /** Ayağın b. vuruştaki hâli (çiftin uzayında): parmak kökünün yeri, yönü, yerden yüksekliği, topuk açısı */
  function ayak(D, s, b, rol, sol) {
    const tek = (sol ? 0 : 1) ^ (rol === 1 ? 1 : 0); // aynalı: yönetenin solu ile eşinin sağı birlikte kalkar
    let k = Math.floor(b - D.kalk);
    if (((k % 2) + 2) % 2 !== tek) k--;
    // adım listesi olan dans (tango): bu ayağın son adımı, ondan öncekisi ve sonraki kalkışı listeden
    let bas = 0, sure = 1, bit = 2;
    if (D.adim) {
      const yon = (sol ? 1 : -1) * (rol === 1 ? -1 : 1);
      let n = adimNo(b - D.kalk);
      if (adimAl(n)[0][2] !== yon) n--;
      const [a, d] = adimAl(n), [a2, d2] = adimAl(n + 2);
      (k = n), (bas = a[0] + d), (sure = a[1]), (bit = a2[0] + d2 - bas);
    }
    const orta = (n) => {
      let t = n + (D.kalk + D.bas) / 2 + 1, ex = 0, ez = 0;
      if (D.adim) {
        const [a, d] = adimAl(n + 1), o = adimAl(n)[0][rol === 1 ? 7 : 6];
        (t = a[0] + d + a[1] * 0.5), (ex = o[0] * (rol === 1 ? E.adim : 1)), (ez = o[1] * (rol === 1 ? E.adim : 1));
        if (a[0] === 22) t = 21 + d; // eğilirken basılan ayak beklemenin yerine göre
        else if (a[0] === 54) t = 53 + d;
      }
      const c = cerceve(D, t, rol), i = sol ? 1 : -1;
      const x = i * s.enAyak + ex, z = s.onAyak + ez, si = Math.sin(c[2]), co = Math.cos(c[2]);
      return [c[0] + x * co + z * si, c[1] + z * co - x * si, c[2] + i * 0.13];
    };
    const p = orta(k), f = D.adim ? b - bas : b - k, kal = D.adim ? D.kalk * 1 : D.kalk, u = (f - kal) / (D.adim ? sure * D.bas - kal : D.bas - kal);
    let y = 0, t = 0;
    if (u < 1) {
      const o = orta(k - 2), v = yum(u);
      for (let i = 0; i < 3; i++) p[i] = o[i] + (p[i] - o[i]) * v;
      y = D.ayak * Math.sin(PI * kis(u, 0, 1)) ** 2;
      t = D.topuk * (1 - yum(u / 0.85));
    } else t = D.topuk * yum((f - (bit + D.kalk - 0.34)) / 0.34); // kalkmadan önce topuk ayrılır, parmaklar yerde
    if (D.adim) p[2] += kalca(b, rol) * 0.8; // sekizde ayak parmak kökünün üstünde kalçayla birlikte döner
    return [p[0], p[1], p[2], y, t];
  }
  /** Tangoda kalçanın göğse göre dönüşü (sekizler onda, yönetende çok az) */
  function kalca(b, rol) {
    const n = adimNo(b + 0.5), [a, d] = adimAl(n), o = adimAl(n - 1)[0];
    const y = o[8] + (a[8] - o[8]) * yum((b + 0.5 - a[0] - d) / 1.5);
    return rol === 1 ? y * E.adim : rol === 0 ? -y * 0.18 : y * 0.7;
  }
  /** Tangoda ağırlık: basan ayağın yanı (kendi solu 1) ve o ayağın kaçıklığı */
  function agirlik(b, rol) {
    const n = adimNo(b), [a, d] = adimAl(n), o = adimAl(n - 1)[0], u = yum((b - a[0] - d - 0.15) / (a[1] * 0.85)), i = rol === 1 ? 7 : 6;
    const s = rol === 1 ? -1 : 1;
    return [s * (o[2] + (a[2] - o[2]) * u) * 0.94, o[i][0] + (a[i][0] - o[i][0]) * u, o[i][1] + (a[i][1] - o[i][1]) * u];
  }

  /** Gövde, baş ve bacaklar. rol: 0 yöneten, 1 eşi, -1 tek başına */
  function poz(set, rol) {
    const D = ESDANS[E.id], s = olc(set), k = s.k, b = E.b;
    set.canli.sifirla();
    for (const h of set.ham) if (k[h.o.name]) h.o.position.copy(h.p);
    set.model.updateMatrixWorld(true);
    set.model.getWorldQuaternion(_mq);
    const c = cerceve(D, b, rol), kad = set.man.beden === 'kadin';
    // modelin kökü çerçevede durur; tek başına kök sabittir, çerçeveyi kalça taşır
    const kok = rol < 0 ? [0, 0, 0] : c;
    const yy = c[2] - kok[2], co = Math.cos(kok[2]), si = Math.sin(kok[2]);
    const yerel = (x, y, z, v) => v.set((x - kok[0]) * co - (z - kok[1]) * si, y, (z - kok[1]) * co + (x - kok[0]) * si);
    // ağırlık: 1 kendi solunda, -1 sağında
    const ag = (t) => {
      if (D.adim) return agirlik(t, rol)[0];
      const w = -Math.cos(PI * (t - (D.kalk + D.bas) / 2)) * (rol === 1 ? -1 : 1);
      return Math.sin((PI / 2) * w * 0.94) / 0.9956; // basan ayakta biraz bekler
    };
    const w0 = ag(b), w1 = ag(b - 0.16), w2 = ag(b - 0.3), r = D.yuksel(b), nef = Math.sin(b * D.vurus * 1.45 + (rol === 1 ? 0.8 : 0));
    const F = {};
    for (const y of ['l', 'r']) F[y] = ayak(D, s, b, rol, y === 'l');
    // kalça
    const cs = Math.cos(c[2]), sn = Math.sin(c[2]), eg = D.egil?.(b) ?? 0, ka = D.adim ? agirlik(b, rol) : null, ks = rol === 1 ? E.adim : 1, kz = (ka ? ka[2] * 0.4 * ks : 0) + (rol < 0 ? 0 : E.one);
    const kx = D.yan * w0 * (kad ? 0.92 : 1) + (ka ? ka[1] * 0.5 * ks : 0), kd = ka ? kalca(b, rol) : 0;
    const pel = yerel(c[0] + kx * cs + kz * sn, 0, c[1] - kx * sn + kz * cs, new V3());
    pel.y = k.pelvis.p.y + (rol < 0 ? -0.004 : 0.014) - 0.005 * (1 - Math.abs(w0)) + 0.032 * r - (D.alcak ?? 0) - 0.012 * eg;
    // ayak hedefleri (model uzayı)
    const T = {};
    for (const y of ['l', 'r']) {
      const f = F[y], yaw = f[2] - kok[2], q = new Q().setFromAxisAngle(Y, yaw), t = f[4] + (0.34 - f[4]) * r * 0.85;
      const p = yerel(f[0], s.yer + f[3], f[1], new V3());
      const qe = q.clone().multiply(_q.setFromAxisAngle(X, t));
      T[y] = { p: p.add(_v.copy(s['bilek' + y]).applyQuaternion(qe)), q, qe, yaw };
      // bacak yetişsin: gerekirse kalça iner
      const hx = pel.x + (k['thigh_' + y].p.x - k.pelvis.p.x) * Math.cos(yy + kd), hz = pel.z - (k['thigh_' + y].p.x - k.pelvis.p.x) * Math.sin(yy + kd);
      const L = (s['la' + y] + s['lb' + y]) * 0.997, yat = (hx - T[y].p.x) ** 2 + (hz - T[y].p.z) ** 2;
      T[y].ust = T[y].p.y + Math.sqrt(Math.max(0.01, L * L - yat)) + (k.pelvis.p.y - k['thigh_' + y].p.y);
    }
    // yumuşak en küçük
    const em = (a, b2) => 0.5 * (a + b2 - Math.sqrt((a - b2) ** 2 + 0.0002));
    pel.y = em(em(pel.y, T.l.ust), T.r.ust);
    s.B.pelvis.position.copy(s.B.pelvis.parent.worldToLocal(set.model.localToWorld(pel.clone())));
    // gövde: kalça ağırlığa yatar, göğüs geri alır; öne çok hafif eğim eşine sokulur
    const sok = rol < 0 ? 0 : D.tut === 'sarilma' ? 0.012 : -0.012, oy = 0.05 * w1;
    // tangoda bekleme: dik durur, ikisi aynı yana hafifçe uzar
    const ey = eg * 0.05 * (rol === 1 ? -1 : 1), eo = eg * (rol === 1 ? -0.035 : 0.01), gx = kx * -0.25 * (ka ? 1 : 0);
    // tangoda dimdik durur: kalça geriye kaçmaz, göğüs öne açılır
    const dik = rol < 0 ? 0 : (D.dik ?? 0) * (kad ? 1 : 0.6);
    const G = [['pelvis', eo * 0.2 - dik, yy + oy + kd, D.yat * w0 + ey * 0.25], ['spine_01', sok * 0.5 + eo * 0.45 - dik * 0.9, yy + oy * 0.7 + kd * 0.62, D.yat * 0.45 * w1 + ey * 0.5 + gx], ['spine_02', sok - 0.004 * nef + eo * 0.75, yy + oy * 0.4 + kd * 0.28, -D.yat * 0.1 * w1 + ey * 0.8 + gx], ['spine_03', sok - 0.011 * nef + eo, yy + oy * 0.1, -D.yat * 0.45 * w2 + ey]];
    for (const [ad, x, y, z] of G) yaz(s.B[ad], don(x, y, z).multiply(k[ad].q)), s.B[ad].updateMatrixWorld(true);
    // baş: birbirlerine bakarlar; arada kadın başını göğsüne yaslar gibi yana çevirir, erkek ona doğru eğilir
    let hx = 0, hy = 0, hz = 0;
    const yas = 0.5 - 0.5 * Math.cos((2 * PI * (b + 3)) / 24), yk = yum((yas - 0.25) / 0.6);
    if (rol >= 0 && D.tut === 'sarilma') {
      const fark = kis((E.es?.ed?.k.head.p.y ?? k.head.p.y) + (E.es?.topukT?.yuksek ?? 0) - k.head.p.y - (set.topukT?.yuksek ?? 0), -0.35, 0.35);
      const bak = -kis(fark * 1.25, -0.4, 0.32); // eşi uzunsa yukarı, kısaysa aşağı
      if (rol) (hx = bak + (0.17 - bak) * yk), (hy = 0.4 * yk), (hz = -0.16 * yk + 0.04 * (1 - yk));
      else (hx = bak * (1 - 0.25 * yk)), (hy = -0.2 * yk), (hz = 0.07 * yk - 0.03);
    } else if (rol >= 0) {
      const ac = D.acil?.(b) ?? 0, y0 = D.adim ? 0.2 : 0.24;
      (hy = rol ? y0 + 0.06 - ac * 0.95 : y0 + ac * 0.4), (hx = rol ? -0.1 : 0.04), (hz = rol ? -0.07 + 0.08 * ac : 0.02); // gezintide ikisi de gidilen yöne bakar
    }
    else (hx = 0.08 * yk), (hy = 0.12 * Math.sin((PI * b) / 8)), (hz = 0.05 * w2);
    if (eg && rol >= 0) (hx += eo * 1.3), (hz += ey * 1.1), (hy += rol ? eg * 0.25 : eg * -0.15);
    hy += 0.02 * w2, (hx += 0.006 * nef);
    yaz(s.B.neck_01, don(sok * 0.6 + hx * 0.42, yy + hy * 0.42, hz * 0.45 - D.yat * 0.15 * w2).multiply(k.neck_01.q));
    yaz(s.B.head, don(hx, yy + hy, hz).multiply(k.head.q));
    // omuzlar ve kolların başlangıcı (tutuş sonra kollar() ile)
    const kalk = rol < 0 ? 0.03 : D.tut === 'sarilma' ? (rol ? 0.2 : 0.02) : 0.07;
    for (const y of ['l', 'r']) {
      const i = y === 'l' ? 1 : -1;
      yaz(s.B['clavicle_' + y], don(0, yy - i * 0.06, i * (kalk + 0.008 * nef) - D.yat * 0.45 * w2).multiply(k['clavicle_' + y].q));
      s.B['clavicle_' + y].updateMatrixWorld(true);
      for (const ad of ['upperarm_', 'lowerarm_', 'hand_']) yaz(s.B[ad + y], don(0, yy, 0).multiply(k[ad + y].q)), s.B[ad + y].updateMatrixWorld(true);
    }
    // bacaklar
    for (const y of ['l', 'r']) {
      const th = s.B['thigh_' + y], ca = s.B['calf_' + y], ft = s.B['foot_' + y], bl = s.B['ball_' + y], t = T[y], la = s['la' + y], lb = s['lb' + y];
      for (const ad of ['thigh_', 'calf_', 'foot_', 'ball_']) yaz(s.B[ad + y], don(0, (yy + t.yaw) / 2, 0).multiply(k[ad + y].q)), s.B[ad + y].updateMatrixWorld(true);
      const kal = new V3().setFromMatrixPosition(th.matrixWorld), he = set.model.localToWorld(t.p.clone());
      const yon = he.clone().sub(kal), d = Math.min(yon.length(), (la + lb) * 0.9995);
      yon.normalize();
      const cos = kis((la * la + d * d - lb * lb) / (2 * la * d), -1, 1);
      const kut = _w.set(Math.sin((yy + t.yaw) / 2), 0, Math.cos((yy + t.yaw) / 2)).applyQuaternion(_mq);
      kut.addScaledVector(yon, -kut.dot(yon)).normalize();
      _K.copy(kal).addScaledVector(yon, la * cos).addScaledVector(kut, la * Math.sqrt(1 - cos * cos));
      cevir(th, ca, _K.clone());
      cevir(ca, ft, he);
      yaz(ft, _d.copy(t.qe).multiply(k['foot_' + y].q));
      ft.updateMatrixWorld(true);
      yaz(bl, _d.copy(t.q).multiply(k['ball_' + y].q));
    }
    set.model.updateMatrixWorld(true);
  }

  /** Eşin yüzey noktasının şimdiki yeri ve dışa bakan yönü */
  function nok(set, ad) {
    const n = set.ed.N[ad];
    n.p.copy(n.y).applyMatrix4(n.o.matrixWorld);
    n.d.copy(n.n).applyQuaternion(n.o.getWorldQuaternion(_q)).normalize();
    return n;
  }
  return { ilerle, yer, poz, nok, olc, yoneten, var: (id) => !!ESDANS[id], durum: E };
}

// ---------------- kayıtlı danslarda boyun ve omuz ----------------
/** Yumuşak sınır: küçük açıya dokunmaz, sınıra yaklaşınca bükülür ama takılmaz */
const sinir = (x, m) => {
  const a = Math.abs(x), e = m * 0.55;
  return a <= e ? x : Math.sign(x) * (e + (m - e) * Math.tanh((a - e) / (m - e)));
};
/** Kemiklerin model duruşundaki yönleri (bir kez) */
function bagla(set) {
  if (set.bagQ) return set.bagQ;
  const s = set.ham.map((h) => h.o.quaternion.clone());
  for (const h of set.ham) h.o.quaternion.copy(h.q);
  set.model.updateMatrixWorld(true);
  const ters = set.model.getWorldQuaternion(new Q()).invert(), L = {};
  for (const ad of ['spine_03', 'neck_01', 'head', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r']) {
    const o = set.root.getObjectByName(ad);
    L[ad] = { o, q: o.getWorldQuaternion(new Q()).premultiply(ters), t: null, p: new V3().setFromMatrixPosition(o.matrixWorld) };
    L[ad].t = L[ad].q.clone().invert();
  }
  for (const y of ['l', 'r']) L['yon_' + y] = L['lowerarm_' + y].p.clone().sub(L['upperarm_' + y].p).normalize().applyQuaternion(ters);
  set.ham.forEach((h, i) => h.o.quaternion.copy(s[i]));
  set.model.updateMatrixWorld(true);
  return (set.bagQ = L);
}
const _t = new Q(), _g = new Q(), _r1 = new Q(), _r2 = new Q(), _o1 = new Q(), _o2 = new Q(), _y = new V3();
/**
 * Kayıttaki baş, göğse göre insanın çevirebileceğinden çok dönüyordu (boyun kopuk görünüyordu): dönme doğal sınırda
 * kalır ve boyunla paylaşılır. Kol kalkınca omuz kare durmasın diye kalkışın bir kısmını köprücük alır, üst kolun
 * kendi ekseninde burulmasının yarısı dirseğe iner. Ön kolun ve elin yönü değişmez.
 */
export function kayitDuzelt(set) {
  const L = bagla(set);
  set.model.updateMatrixWorld(true);
  set.model.getWorldQuaternion(_mq);
  _t.copy(_mq).invert();
  const dunya = (ad, q) => L[ad].o.getWorldQuaternion(q).premultiply(_t).multiply(L[ad].t); // model duruşundan sapma
  const koy = (ad, D) => {
    const o = L[ad].o;
    _q3.copy(o.parent.getWorldQuaternion(_q3)).invert();
    o.quaternion.copy(_q3.multiply(_q2.copy(_mq).multiply(D).multiply(L[ad].q)));
    o.updateMatrixWorld(true);
  };
  dunya('spine_03', _g);
  // baş
  _r1.copy(_g).invert().multiply(dunya('head', _r2));
  if (_r1.w < 0) _r1.set(-_r1.x, -_r1.y, -_r1.z, -_r1.w);
  let yaw = 2 * Math.atan2(_r1.y, _r1.w);
  if (yaw > PI) yaw -= 2 * PI;
  else if (yaw < -PI) yaw += 2 * PI;
  _r2.setFromAxisAngle(Y, -yaw).premultiply(_r1);
  if (_r2.w < 0) _r2.set(-_r2.x, -_r2.y, -_r2.z, -_r2.w);
  const h = Math.hypot(_r2.x, _r2.z), a = 2 * Math.atan2(h, _r2.w) / Math.max(h, 1e-6);
  set.basHam = [yaw, _r2.x * a, _r2.z * a]; // ölçüm için
  const kap = Math.abs(yaw) > 2 ? (PI - Math.abs(yaw)) / (PI - 2) : 1; // ters dönmüş kayıt bir yandan öbürüne atlamasın
  const px = sinir(_r2.x * a, _r2.x > 0 ? 0.5 : 0.42), pz = sinir(_r2.z * a, 0.3), m = Math.hypot(px, pz);
  _r2.setFromAxisAngle(_y.set(m ? px / m : 1, 0, m ? pz / m : 0), m).multiply(_q.setFromAxisAngle(Y, sinir(yaw, 0.85) * kap));
  koy('neck_01', _r1.set(0, 0, 0, 1).slerp(_r2, 0.45).premultiply(_g));
  koy('head', _r1.copy(_r2).premultiply(_g));
  // omuzlar
  for (const y of ['l', 'r']) {
    const i = y === 'l' ? 1 : -1, ua = 'upperarm_' + y;
    dunya(ua, _r1);
    dunya('lowerarm_' + y, _o1);
    // kolun göğse göre yüksekliği: -1 aşağı, 0 yatay, 1 yukarı
    _r2.copy(_g).invert().multiply(_r1);
    _y.copy(L['yon_' + y]).applyQuaternion(_r2);
    const kalk = yum((_y.y + 0.45) / 1.35);
    if (kalk > 0.001) {
      dunya('clavicle_' + y, _o2);
      _q.setFromAxisAngle(Z, i * 0.36 * kalk).premultiply(_g).multiply(_q2.copy(_g).invert()); // göğsün ekseninde yukarı
      koy('clavicle_' + y, _r2.copy(_q).multiply(_o2));
    }
    // burulma: kolun model duruşundan en kısa yolla geldiği hâle göre
    _r2.copy(_g).invert().multiply(_r1);
    _q.setFromUnitVectors(L['yon_' + y], _y).invert().multiply(_r2); // yon ekseninde dönme kalır
    const d = L['yon_' + y], b = 2 * Math.atan2(_q.x * d.x + _q.y * d.y + _q.z * d.z, _q.w), bb = b > PI ? b - 2 * PI : b < -PI ? b + 2 * PI : b;
    const azal = -bb * 0.5 * (Math.abs(bb) > 2.2 ? (PI - Math.abs(bb)) / (PI - 2.2) : 1);
    koy(ua, _r1.multiply(_r2.setFromAxisAngle(d, azal)));
    koy('lowerarm_' + y, _o1);
  }
}

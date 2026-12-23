// Birlikte dans: iki avatar aynı anda dans ederken birbirinin (ve giysilerin) içinden geçmez.
//  - Yer: her dansın kendi aralığı ve dönüklüğü var; çift, parmakla çevrilince ortak merkez etrafında döner.
//  - Eş zaman: iki kayıt aynı anda aynı karede yürür (biri geç inse de yavaşça yetişir).
//  - Tutuş: halayda ve horonda iç taraftaki eller kenetlenir; salsada eller kaydın kendi tutuşlarında buluşur.
//  - Pay: kollar, gövdeyi saran birkaç kapsülün (iki uçlu yuvarlak çubuk) dışında kalır; köşe başına hesap yok.
// Tek başına dans bu dosyadan etkilenmez.
import * as THREE from 'three';
import { ESDANS, esDansKur, kayitDuzelt } from './esdans.js';
import { kenetKur, kenetYeri, kenetBos } from './kenet.js';

const V3 = THREE.Vector3;
const Q = THREE.Quaternion;
const kis = (v, a, b) => (v < a ? a : v > b ? b : v);
const yum = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/**
 * ara: iki gövdenin arası (m), z: sağdakinin geride durması, sag/sol: kendi eksenindeki dönüklük (0 karşıya bakar),
 * dongu: kaydın başa dönüşü düzeltilmiş kopyası oynar. en: kadrajın gösterdiği genişlik (m). tut: 'omuz' (halay), 'yukari' (horon), 'kayit' (salsa).
 */
const PLAN = {
  halay: { ara: 0.76, z: 0, sag: -0.06, sol: 0.06, en: 2.3, tut: 'omuz' },
  horon: { ara: 0.78, z: 0, sag: 0, sol: 0, en: 2.25, tut: 'yukari' },
  '55_01': { ara: 1.04, z: 0, sag: 0, sol: 0.1, en: 2.6 },
  '131_02': { ara: 0.88, z: 0, sag: -0.2, sol: 0.35, en: 2.1 },
  '90_32': { ara: 0.8, z: 0, sag: -0.1, sol: 0.3, en: 1.8 },
  '93_05': { ara: 0.92, z: 0, sag: -0.1, sol: 0.2, en: 2.2 },
  '141_12': { ara: 0.98, z: 0, sag: -0.1, sol: 0.2, en: 2.5 },
  '143_35': { ara: 0.88, z: 0, sag: -0.05, sol: 0.1, en: 2.15 },
  '55_02': { ara: 0.86, z: 0, sag: -0.1, sol: 0.2, en: 2.0 },
  '05_02': { ara: 1.06, z: 0, sag: -0.3, sol: 0.3, en: 2.55 },
  '93_08': { ara: 0.92, z: 0, sag: -0.15, sol: 0.3, en: 2.3 },
  '94_01': { ara: 1.24, z: 0, sag: -0.1, sol: 0.3, en: 2.85 },
  '05_11': { ara: 1.16, z: 0, sag: -0.1, sol: 0.3, en: 2.75, dongu: true },
};
// Salsa: 61 ve 60 numaralı kayıtlar aynı çekimin iki eşi (el ele gerçek salsa). Kayıtlar tek tek ortalandığı için
// aralarındaki yol silinmişti; ayak basışlarından ve buluşan ellerden geri çıkarıldı (a: yöneten, b: eşi).
const SALSA = {
  en: 2.3,
  tut: 'kayit',
  klip: ['61_03', '60_03'],
  don: (163 * Math.PI) / 180, // eşin, yönetene göre dönüklüğü
  bas: (285 * Math.PI) / 180, // çift yandan görünsün (biri hep sırtını dönmesin): yöneten sağda; değilse yarım tur
  fps: 7.5,
  // YOL-BAS
  a: [170, -380, 180, -372, 195, -362, 200, -346, 192, -323, 179, -300, 166, -285, 161, -282, 170, -290, 187, -315, 201, -350, 213, -378, 213, -390, 194, -381, 164, -346, 130, -296, 84, -247, 33, -203, -1, -161, -23, -117, -56, -76, -89, -41, -95, -16, -86, -11, -86, -39, -98, -85, -111, -105, -129, -72, -178, -3, -268, 57, -326, 55, -266, 26, -128, 50, -2, 131, 42, 242, -30, 310, -128, 283, -176, 215, -171, 159, -142, 124, -128, 91, -130, 41, -120, -41, -97, -159, -81, -293, -75, -379, -76, -380, -70, -327, -54, -262, -43, -215, -23, -208, 33, -245, 104, -318, 158, -419, 197, -519, 230, -586, 249, -599, 246, -555, 216, -469, 168, -370, 119, -283, 98, -230, 118, -228, 157, -271, 184, -340, 204, -407, 223, -446, 228, -449, 214, -416, 192, -349, 166, -283, 137, -244, 129, -236, 156, -256, 196, -293, 222, -337, 235, -372, 248, -382, 253, -359, 239, -304, 218, -224, 198, -135, 184, -63, 194, -15, 241, 26, 288, 88, 287, 165, 251, 219, 212, 249, 171, 279, 151, 305, 180, 304, 237, 256, 283, 140, 316, -2, 340, -87, 340, -102, 312, -108, 269, -149, 228, -220, 199, -294, 178, -349, 161, -372],
  b: [-38, -10, -33, 32, -48, 115, -103, 232, -171, 353, -224, 431, -261, 451, -284, 436, -286, 409, -264, 379, -221, 353, -174, 338, -139, 326, -105, 319, -66, 329, -59, 361, -95, 377, -129, 352, -117, 310, -79, 270, -60, 232, -44, 203, 8, 174, 82, 127, 125, 51, 124, -39, 117, -112, 139, -164, 191, -196, 250, -178, 272, -85, 215, 25, 109, 44, 26, -77, 34, -285, 148, -406, 244, -352, 253, -227, 229, -116, 223, -43, 238, -12, 266, 8, 288, 56, 264, 117, 186, 143, 100, 152, 27, 197, -38, 283, -108, 373, -189, 423, -244, 438, -248, 451, -232, 472, -236, 486, -247, 487, -239, 485, -214, 484, -178, 471, -145, 440, -126, 400, -126, 365, -129, 340, -122, 321, -128, 313, -161, 319, -200, 334, -223, 347, -235, 358, -227, 364, -192, 362, -164, 347, -164, 325, -171, 310, -166, 309, -175, 315, -219, 320, -272, 328, -304, 328, -308, 309, -297, 279, -269, 246, -245, 202, -250, 148, -266, 98, -251, 43, -180, -56, -77, -193, -38, -299, -116, -339, -246, -326, -333, -280, -353, -216, -352, -145, -369, -84, -381, -16, -367, 84, -340, 186, -307, 243, -253, 255, -173, 257, -110, 271, -97, 284, -111, 287],
  rl: [[0.33, 3.8], [6.5, 7.1], [7.93, 11.2], [11.85, 12.73]],
  lr: [[0.0, 0.2], [1.33, 3.6], [8.07, 9.87], [12.07, 13.6]],
  // YOL-SON
};
PLAN['61_01'] = PLAN['60_02'] = SALSA;
// Eşli danslar: yerleri, adımları ve tutuşları esdans.js hesaplar
for (const id in ESDANS) PLAN[id] = { esli: true, en: ESDANS[id].en };

// ---------------- el ele: avuç avuca ----------------
/** Avucun gerçek ölçüsü (iskelet ve deri değiştikçe kendiliğinden doğru): orta: bilekten avuç ortasına, kalin: kemikten deriye */
export function avucOlc(set, o) {
  if (o.orta) return o;
  const e = set.root.getObjectByName('hand_' + o.y), m = set.root.getObjectByName('middle_01_' + o.y);
  const olcek = e.getWorldScale(new V3()).x, ters = o.q.clone().invert(), F = o.f.clone().applyQuaternion(ters), A = o.avuc.clone().applyQuaternion(ters);
  const L = new V3().setFromMatrixPosition(e.matrixWorld).distanceTo(new V3().setFromMatrixPosition(m.matrixWorld)), v = new V3(), K = [];
  set.body.traverse((d) => {
    if (!d.isSkinnedMesh || !d.geometry.attributes.skinIndex) return;
    const g = d.geometry.attributes, h = d.skeleton.bones.findIndex((b) => b.name === e.name);
    if (h < 0) return;
    const M = d.skeleton.boneInverses[h].clone().multiply(d.bindMatrix);
    for (let i = 0; i < g.position.count; i++) {
      let w = 0;
      for (let j = 0; j < 4; j++) if (g.skinIndex.getComponent(i, j) === h) w += g.skinWeight.getComponent(i, j);
      if (w < 0.4) continue;
      v.fromBufferAttribute(g.position, i).applyMatrix4(M).multiplyScalar(olcek);
      const f = v.dot(F), a = v.dot(A);
      if (a > 0 && Math.abs(f - L * 0.8) < 0.02 && v.addScaledVector(F, -f).addScaledVector(A, -a).length() < 0.022) K.push(a);
    }
  });
  K.sort((a, b) => a - b);
  o.orta = L * 0.86;
  o.kalin = K.length > 3 ? K[Math.floor(K.length * 0.7)] : 0.02;
  return o;
}

// ---------------- kapsüller ----------------
// Yarıçaplar gövde + ince kumaş; kalın giysinin fazlası giysiPayi ile ölçülüp eklenir
const YAR = {
  erkek: { bas: 0.105, boyun: 0.07, omuz: 0.085, govde: 0.125, gx: 0.062, gz: 0.03, kalca: 0.115, uyluk: 0.1, baldir: 0.075, ustkol: 0.072, onkol: 0.046, el: 0.034, tepe: 0.11 },
  kadin: { bas: 0.095, boyun: 0.055, omuz: 0.07, govde: 0.105, gx: 0.044, gz: 0.045, kalca: 0.105, uyluk: 0.09, baldir: 0.06, ustkol: 0.055, onkol: 0.038, el: 0.028, tepe: 0.1 },
};
/** Bir ucu kemiğe bağlı nokta: model duruşundayken verilen dünya noktası kemikle birlikte gezer */
function uc(b, p) {
  return { b, y: p ? b.worldToLocal(p.clone()) : new V3(), p: new V3() };
}
/** Avatarın kapsülleri; dinlenme duruşunda (model dönmemişken bile olur) bir kez kurulur */
export function kapsulKur(set) {
  const r = YAR[set.man.beden] ?? YAR.kadin;
  const k = (ad) => set.root.getObjectByName(ad);
  const yer = (ad) => new V3().setFromMatrixPosition(k(ad).matrixWorld);
  const mq = set.model.getWorldQuaternion(new Q());
  const X = new V3(1, 0, 0).applyQuaternion(mq), U = new V3(0, 1, 0), Z = new V3(0, 0, 1).applyQuaternion(mq);
  const L = [];
  const ekle = (ad, a, pa, b, pb, yr, tur) => L.push({ ad, a: uc(k(a), pa), b: uc(k(b), pb), r: yr, r0: yr, tur });
  const bas = yer('head');
  ekle('bas', 'head', bas.clone().addScaledVector(U, r.tepe * 0.25).addScaledVector(Z, 0.01), 'head', bas.clone().addScaledVector(U, r.tepe), r.bas, 'govde');
  ekle('boyun', 'neck_01', null, 'head', null, r.boyun, 'govde');
  ekle('omuz', 'upperarm_l', null, 'upperarm_r', null, r.omuz, 'govde');
  const pel = yer('pelvis'), boy = yer('neck_01').sub(pel);
  for (const s of [1, -1]) {
    const o = (v) => v.addScaledVector(X, s * r.gx).addScaledVector(Z, r.gz);
    ekle('govde_' + (s > 0 ? 'l' : 'r'), 'pelvis', o(pel.clone()), 'spine_03', o(pel.clone().addScaledVector(boy, 0.7)), r.govde, 'govde');
  }
  ekle('kalca', 'thigh_l', null, 'thigh_r', null, r.kalca, 'govde');
  for (const y of ['l', 'r']) {
    ekle('uyluk_' + y, 'thigh_' + y, null, 'calf_' + y, null, r.uyluk, 'bacak');
    ekle('baldir_' + y, 'calf_' + y, null, 'foot_' + y, null, r.baldir, 'bacak');
    ekle('ayak_' + y, 'foot_' + y, null, 'ball_' + y, null, 0.045, 'bacak');
  }
  for (const y of ['l', 'r']) {
    const orta = yer('middle_01_' + y).lerp(yer('middle_03_' + y), 0.65);
    ekle('ustkol_' + y, 'upperarm_' + y, null, 'lowerarm_' + y, null, r.ustkol, 'kol');
    ekle('onkol_' + y, 'lowerarm_' + y, null, 'hand_' + y, null, r.onkol, 'kol');
    ekle('el_' + y, 'hand_' + y, null, 'middle_01_' + y, orta, r.el, 'kol');
  }
  L.ad = Object.fromEntries(L.map((c) => [c.ad, c]));
  return L;
}
/** Kapsül uçlarının şimdiki dünya yerleri */
export function kapsulOku(L) {
  for (const c of L) {
    c.a.p.copy(c.a.y).applyMatrix4(c.a.b.matrixWorld);
    c.b.p.copy(c.b.y).applyMatrix4(c.b.b.matrixWorld);
  }
}
const _d1 = new V3(), _d2 = new V3(), _r = new V3();
/** İki doğru parçasının en yakın noktaları; aradaki uzaklık döner. en.s, en.t: parçalardaki yer, en.n: ikinciden birinciye yön */
export const en = { s: 0, t: 0, n: new V3() };
export function yakin(p1, q1, p2, q2) {
  _d1.subVectors(q1, p1);
  _d2.subVectors(q2, p2);
  _r.subVectors(p1, p2);
  const a = _d1.lengthSq() + 1e-9, e = _d2.lengthSq() + 1e-9, f = _d2.dot(_r), c = _d1.dot(_r), b = _d1.dot(_d2), D = a * e - b * b;
  let s = D > 1e-9 ? kis((b * f - c * e) / D, 0, 1) : 0;
  let t = (b * s + f) / e;
  if (t < 0) (t = 0), (s = kis(-c / a, 0, 1));
  else if (t > 1) (t = 1), (s = kis((b - c) / a, 0, 1));
  en.s = s;
  en.t = t;
  en.n.copy(_r).addScaledVector(_d1, s).addScaledVector(_d2, -t);
  const d = en.n.length();
  if (d > 1e-6) en.n.multiplyScalar(1 / d);
  else en.n.set(0, 1, 0);
  return d;
}
const GIYSI_AD = /^(ust|alt|tam|takim|elbise)__/;
/**
 * Kabarık etek, kaban gibi giysiler kapsülü ne kadar aşıyor: giysi değişince bir kez, seyrek örnekle ölçülür
 * (bağlama duruşunda, köşenin en çok bağlı olduğu kemiğe göre).
 */
function giysiPayi(set, L, model) {
  const pay = { uyluk: 0, baldir: 0, govde: 0, onkol: 0, ustkol: 0 };
  const say = { uyluk: [], baldir: [], govde: [], onkol: [], ustkol: [] };
  const v = new V3(), p = new V3(), q = new V3();
  for (const ad in set.parts) {
    const o = set.parts[ad].obj;
    if (!o.visible || !GIYSI_AD.test(ad)) continue;
    o.traverse((m) => {
      if (!m.isSkinnedMesh) return;
      const g = m.geometry.attributes, sk = m.skeleton;
      if (!g.skinIndex) return;
      const yer = {};
      const kemik = (n) => {
        if (yer[n]) return yer[n];
        const i = sk.bones.findIndex((b) => b.name === n);
        return (yer[n] = i < 0 ? null : new V3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()));
      };
      const adim = Math.max(1, Math.floor(g.position.count / 700));
      for (let i = 0; i < g.position.count; i += adim) {
        let w = 0, k = 0;
        for (let j = 0; j < 4; j++) if (g.skinWeight.getComponent(i, j) > w) (w = g.skinWeight.getComponent(i, j)), (k = g.skinIndex.getComponent(i, j));
        const b = sk.bones[k]?.name ?? '';
        const y = b.endsWith('_l') ? '_l' : '_r';
        const tur = /^(thigh)/.test(b) ? 'uyluk' : /^(calf|foot|ball)/.test(b) ? 'baldir' : /^(pelvis|spine_0[12])/.test(b) ? 'govde' : /^lowerarm/.test(b) ? 'onkol' : /^upperarm/.test(b) ? 'ustkol' : null;
        if (!tur) continue;
        const uclar = tur === 'uyluk' ? ['thigh' + y, 'calf' + y] : tur === 'baldir' ? ['calf' + y, 'foot' + y] : tur === 'onkol' ? ['lowerarm' + y, 'hand' + y] : tur === 'ustkol' ? ['upperarm' + y, 'lowerarm' + y] : ['pelvis', 'spine_03'];
        const a = kemik(uclar[0]), c = kemik(uclar[1]);
        if (!a || !c) continue;
        v.fromBufferAttribute(g.position, i).applyMatrix4(m.bindMatrix);
        q.subVectors(c, a);
        p.subVectors(v, a);
        const t = p.dot(q) / q.lengthSq();
        if (tur === 'govde' && t < -0.1) {
          // kalçaya bağlı kabarık etek: bacakların payı sayılır
          let d = 9;
          for (const z of ['_l', '_r']) {
            const u = kemik('thigh' + z), k2 = kemik('calf' + z);
            if (u && k2) d = Math.min(d, p.subVectors(v, u).addScaledVector(q.subVectors(k2, u), -kis(p.dot(q) / q.lengthSq(), 0, 1)).length());
          }
          if (d < 9) say.uyluk.push(d);
          continue;
        }
        say[tur].push(p.addScaledVector(q, -kis(t, 0, 1)).length());
      }
    });
  }
  const r = YAR[set.man.beden] ?? YAR.kadin;
  const taban = { uyluk: r.uyluk + 0.02, baldir: r.baldir + 0.015, govde: r.govde + r.gx + 0.005, onkol: r.onkol - 0.002, ustkol: r.ustkol };
  for (const t in say) {
    const d = say[t].sort((a, b) => a - b);
    if (d.length > 20) pay[t] = kis(d[Math.floor(d.length * 0.88)] - taban[t], 0, t.endsWith('kol') ? 0.03 : 0.13);
  }
  for (const c of L) {
    const t = c.ad.startsWith('uyluk') || c.ad === 'kalca' ? 'uyluk' : c.ad.startsWith('baldir') ? 'baldir' : c.ad.startsWith('govde') ? 'govde' : /^(on|ust)kol/.test(c.ad) ? c.ad.slice(0, -2) : null;
    c.r = c.r0 + (t ? pay[t] : 0);
  }
  return Math.max(pay.uyluk, pay.baldir, pay.govde);
}

// ---------------- kol çözümü ----------------
const _a = new V3(), _c = new V3(), _d = new V3(), _e = new V3(), _q = new Q(), _q2 = new Q(), _q3 = new Q();
function dunyaYaz(b, qw) {
  b.parent.getWorldQuaternion(_q3).invert();
  b.quaternion.copy(_q3.multiply(qw));
  b.updateMatrixWorld(true);
}
function cevir(b, cocuk, hedef) {
  _d.setFromMatrixPosition(b.matrixWorld);
  _e.setFromMatrixPosition(cocuk.matrixWorld).sub(_d).normalize();
  _c.copy(hedef).sub(_d).normalize();
  dunyaYaz(b, _q.setFromUnitVectors(_e, _c).multiply(b.getWorldQuaternion(_q2)));
}
const _K = new V3(), _T = new V3(), _yon = new V3(), _kut = new V3();
/** Omuz-dirsek-bilek: bilek T'ye, dirsek kutup yönüne */
function kolCoz(k, T, kutup) {
  _a.setFromMatrixPosition(k.u.matrixWorld);
  _yon.copy(T).sub(_a);
  const dd = kis(_yon.length(), Math.abs(k.la - k.lb) + 0.02, (k.la + k.lb) * 0.995);
  _yon.normalize();
  const cos = kis((k.la * k.la + dd * dd - k.lb * k.lb) / (2 * k.la * dd), -1, 1);
  _kut.copy(kutup).addScaledVector(_yon, -kutup.dot(_yon));
  if (_kut.lengthSq() < 1e-8) _kut.set(0, -1, 0).addScaledVector(_yon, _yon.y);
  _kut.normalize();
  _K.copy(_a).addScaledVector(_yon, k.la * cos).addScaledVector(_kut, k.la * Math.sqrt(1 - cos * cos));
  _T.copy(_a).addScaledVector(_yon, dd);
  cevir(k.u, k.a, _K);
  cevir(k.a, k.e, _T);
}
function hazirla(set, elOlc) {
  if (set.cd) return set.cd;
  const c = set.canli;
  c.sakla();
  c.sifirla();
  set.model.updateMatrixWorld(true);
  const kap = kapsulKur(set);
  const kol = {};
  const yer = (o) => new V3().setFromMatrixPosition(o.matrixWorld);
  for (const y of ['l', 'r']) {
    const u = set.B['upperarm_' + y], a = set.B['lowerarm_' + y], e = set.B['hand_' + y], orta = set.root.getObjectByName('middle_01_' + y);
    const parmak = [];
    const ib = yer(set.root.getObjectByName('index_01_' + y)), pb = yer(set.root.getObjectByName('pinky_01_' + y));
    const eks = pb.sub(ib).normalize();
    for (const f of ['index', 'middle', 'ring', 'pinky', 'thumb'])
      for (const n of [1, 2, 3]) {
        const o = set.root.getObjectByName(`${f}_0${n}_${y}`);
        if (o) parmak.push({ o, n, bas: f === 'thumb', e: eks.clone().applyQuaternion(o.parent.getWorldQuaternion(new Q()).invert()) });
      }
    kol[y] = {
      y, u, a, e, orta, parmak, isaret: y === 'r' ? -1 : 1, la: yer(u).distanceTo(yer(a)), lb: yer(a).distanceTo(yer(e)), uzan: yer(e).distanceTo(yer(orta)) + yer(orta).distanceTo(yer(set.root.getObjectByName('middle_02_' + y))) * 0.2, // bilekten kenetlenme yerine
      S: new V3(), E: new V3(), W: new V3(), F: new V3(), dW: new V3(), hW: new V3(), dE: new V3(), hE: new V3(), vW: new V3(), vE: new V3(),
      tut: 0, P: new V3(), Pw: new V3(), kutup: new V3(), qe: new Q(), qe2: new Q(),
    };
  }
  set.cd = { kap, kol, giysi: null, giysiPay: 0, el: { l: elOlc(set, 'l'), r: elOlc(set, 'r') } };
  return set.cd;
}

/**
 * sahne: { dansPayi(set) (0..1, yumuşak), elOlc, elYonu, merkez (çiftin ortası, x) }.
 * Kullanım: yer() duruşlardan önce, coz() ikisi de canlandıktan sonra.
 */
export function ciftDansKur({ elOlc, elYonu, merkez }) {
  const D = { plan: null, k: 0, w: 0, gec: 1, eski: null, son: null, ara: 0, salin: new V3(), ilk: true, dt: 1, kare: 0 };
  const esli = esDansKur();
  const acik = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  /** Aynı açı, ama geçiş sürerken hedef yarım turu aşınca öbür yandan dolanmasın: bir önceki karenin yönünde kalır */
  const surekli = (L, i, a, b) => {
    let d = acik(a, b);
    if (L[i] !== undefined) d += 2 * Math.PI * Math.round((L[i] - d) / (2 * Math.PI));
    return (L[i] = d);
  };

  /** Bu dansta bu avatarın oynayacağı kayıt (salsada eşlerin kayıtları ayrı) */
  function klip(dans, set, ben, es) {
    const p = PLAN[dans];
    if (!p || !ben || !es) return dans;
    if (!p.klip) return p.dongu ? dans + '~' : dans;
    return p.klip[yoneten(ben, es) === set ? 0 : 1];
  }
  const yoneten = (ben, es) => (ben.man.beden !== 'erkek' && es.man.beden === 'erkek' ? es : ben);

  /** Kaydın zamanı; döngü geçişinde iki kopya üst üsteyken ikisi de sayılır */
  function zamanlar(set) {
    const d = set.dansAkt ?? set.dansBiten;
    if (!d) return null;
    let t = 0;
    const L = [];
    for (const a of d.a) {
      const w = a.isRunning() || a.paused ? a.getEffectiveWeight() : 0;
      if (w > 0.001) L.push([a.time, w]), (t += w);
    }
    if (!t) return [[d.a[d.i].time, 1]];
    for (const l of L) l[1] /= t;
    return L;
  }
  function yolOku(L, fps, t) {
    const n = L.length / 2, u = kis(t * fps, 0, n - 1.001), i = Math.floor(u), f = u - i;
    const al = (j, e) => L[kis(j, 0, n - 1) * 2 + e];
    const cr = (e) => {
      const a = al(i - 1, e), b = al(i, e), c = al(i + 1, e), d = al(i + 2, e);
      return (b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))) / 1000;
    };
    return [cr(0), cr(1)];
  }
  const RAMPA = 0.32;
  function aralik(L, t) {
    let w = 0;
    for (const [a, b] of L) w = Math.max(w, Math.min(a <= 0 ? 1 : yum((t - a + RAMPA * 0.5) / RAMPA), yum((b + RAMPA * 0.5 - t) / RAMPA)));
    return w;
  }

  /** İki kaydı aynı karede tut */
  function esle(ben, es) {
    if (es.mixer) es.mixer.timeScale = 1;
    const a = ben.dansAkt, b = es.dansAkt;
    if (!a || !b || Math.abs(a.sure - b.sure) > 0.05) return;
    const ta = a.a[a.i].time, B = b.a[b.i], tur = a.sure - 0.55;
    let f = ta - B.time;
    f -= Math.round(f / tur) * tur;
    if (Math.abs(f) < 0.004) return;
    // görünmeye yeni başladıysa doğrudan otursun; yoksa fark edilmeden yetişsin
    if (ta < a.sure - 0.6 && B.time < b.sure - 0.6 && (es.dansK < 0.25 || Math.abs(f) > 0.6)) {
      if (es.dansK >= 0.25 && !(es.gecis?.t < 0.1)) es.gecis = pozAl(es);
      B.time = ta;
    } else es.mixer.timeScale = 1 + kis(f * 2.5, -0.16, 0.16);
  }

  function hedefYer(p, ben, es, yaw, dt) {
    let xb, zb, yb, xe, ze, ye;
    if (p.esli) {
      [xb, zb, yb, xe, ze, ye] = esli.yer(ben, es, dt);
    } else if (p.klip) {
      const yon = yoneten(ben, es);
      const A = [0, 0], B = [0, 0];
      for (const [t, w] of zamanlar(yon) ?? [[0, 1]]) {
        const a = yolOku(p.a, p.fps, t), b = yolOku(p.b, p.fps, t);
        for (let i = 0; i < 2; i++) (A[i] += a[i] * w), (B[i] += b[i] * w);
      }
      [xb, zb, yb, xe, ze, ye] = yon === ben ? [...A, 0, ...B, p.don] : [...B, p.don, ...A, 0];
      yaw += p.bas + (yon === ben ? 0 : Math.PI);
      // kabarık etekte biraz açılırlar
      const dx = xe - xb, dz = ze - zb, m = Math.hypot(dx, dz) || 1, g = D.ara * 0.5;
      (xb -= (dx / m) * g), (zb -= (dz / m) * g), (xe += (dx / m) * g), (ze += (dz / m) * g);
    } else {
      const y = (p.ara + D.ara) / 2;
      [xb, zb, yb, xe, ze, ye] = [y, -p.z / 2, p.sag, -y, p.z / 2, p.sol];
    }
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return [xb * c + zb * s, zb * c - xb * s, yb + yaw, xe * c + ze * s, ze * c - xe * s, ye + yaw];
  }

  /**
   * Yerler ve dönüklük. uygun: ikisi de sahnede, boydan bakış, dans açık. pay: dansın görünme payı (0..1).
   * Sonuç D.w > 0 ise iki modelin yeri/dönüşü yazılmıştır.
   */
  function yer(ben, es, dt, { dans, uygun, spin, pay }) {
    const p = dans ? PLAN[dans] : null;
    esli.ilerle(dt, p?.esli ? dans : null);
    if (D.yanda !== !!es) (D.yanda = !!es), ben.dansK > 0.01 && D.esliydi && (ben.gecis = pozAl(ben));
    D.esliydi = !!(p?.esli);
    D.ben = ben;
    D.es = es;
    D.k = kis(D.k + (uygun && p ? dt : -dt) / 0.85, 0, 1);
    if (p && p !== D.plan) {
      if (D.plan && D.son && D.w > 0.01) {
        D.eski = D.son;
        D.gec = 0;
        D.donG = [];
        // kollar eski dansın tutuşunu bir karede bırakmasın: son duruştan yumuşakça ayrılır
        for (const x of [ben, es]) if (x?.cd) for (const k of [x.cd.kol.l, x.cd.kol.r]) if (k.son) (k.birak = 1), (k.don = k.son.map((q) => q.clone()));
      }
      D.plan = p;
      D.ilk = true;
    }
    // eş ortadan kalktıysa (İkimiz kapandı) eski yerine yumuşakça döner
    D.w = D.plan && (es || D.son) ? yum(D.k) * pay : 0;
    if (es?.mixer && (!uygun || !p)) es.mixer.timeScale = 1;
    if (D.w <= 0.0005) {
      D.w = 0;
      if (!D.k) D.plan = D.son = null;
      D.donY = [];
      ben.model.position.set(0, 0, 0);
      if (es) es.model.position.z = 0;
      return false;
    }
    if (!es) return true;
    for (const s of [ben, es]) {
      const c = hazirla(s, elOlc);
      const g = giysiAnahtar(s);
      if (g !== c.giysi) {
        c.giysi = g;
        c.giysiPay = giysiPayi(s, c.kap);
      }
    }
    // kabarık giyside ara açılır
    const ek = D.plan.tut === 'omuz' || D.plan.tut === 'yukari' ? 0.5 : D.plan.klip ? 1.3 : 0.8;
    D.ara += ((ben.cd.giysiPay + es.cd.giysiPay) * ek - D.ara) * Math.min(1, dt * 4);
    if (uygun && !D.plan.esli) esle(ben, es);
    let h = hedefYer(D.plan, ben, es, spin + 0.3, dt);
    if (D.gec < 1) {
      D.gec = Math.min(1, D.gec + dt / 0.9);
      const u = yum(D.gec);
      h = h.map((v, i) => (i % 3 === 2 ? D.eski[i] + surekli((D.donG ??= []), i, D.eski[i], v) * u : D.eski[i] + (v - D.eski[i]) * u));
    }
    D.son = h;
    return true;
  }
  /** Modelin yerini ve dönüşünü (kendi olağan yeriyle karışık) yazar */
  function yaz(set, i, x0, z0, y0) {
    const h = D.son, w = D.w, o = i * 3;
    set.model.position.x = x0 + (merkez + h[o] - x0) * w;
    set.model.position.z = z0 + (h[o + 1] - z0) * w;
    set.model.rotation.y = y0 + (w > 0.999 ? h[o + 2] - y0 : surekli((D.donY ??= []), i, y0, h[o + 2]) * w);
    set.model.updateMatrixWorld(true);
  }
  const giysiAnahtar = (s) => {
    let g = '';
    for (const ad in s.parts) if (s.parts[ad].obj.visible && GIYSI_AD.test(ad)) g += ad + ',';
    return g;
  };

  // ---------------- tutuş ----------------
  const KENET = 0.015; // iki elin yarı aralığı
  const BUKUM = [0, 0.05, 1.05, 0.5], BASPARMAK = [0, 0, 0.2, 0.25]; // parmak boğumlarının ek kıvrılması
  const _p1 = new V3(), _n = new V3(), _u = new V3(), _w = new V3(), _s = new V3(), _m = new V3();
  function kolOku(k) {
    k.S.setFromMatrixPosition(k.u.matrixWorld);
    k.E.setFromMatrixPosition(k.a.matrixWorld);
    k.W.setFromMatrixPosition(k.e.matrixWorld);
    k.F.setFromMatrixPosition(k.orta.matrixWorld);
    // dirseğin baktığı yön (omuz-bilek çizgisine dik); kol dümdüzse aşağı
    _u.subVectors(k.W, k.S).normalize();
    k.kutup.subVectors(k.E, k.S);
    k.kutup.addScaledVector(_u, -k.kutup.dot(_u));
  }
  /**
   * a ve b elleri P'de buluşur, avuçlar birbirine dönük (u: a'dan b'ye).
   */
  function tutus(sa, ka, sb, kb, P, u, w, kavA, kavB, kutA, kutB) {
    if (w < 0.002) return;
    // iki kolun da yetişeceği yere çek
    for (let i = 0; i < 4; i++)
      for (const k of [ka, kb]) {
        _p1.subVectors(P, k.S);
        const d = _p1.length(), en = (k.la + k.lb) * 0.97 + k.uzan * 0.9;
        if (d > en) P.addScaledVector(_p1, (en - d) / d);
      }
    const acik1 = Math.max(P.distanceTo(ka.S) - (ka.la + ka.lb + ka.uzan), P.distanceTo(kb.S) - (kb.la + kb.lb + kb.uzan));
    w *= 1 - yum((acik1 - 0.01) / 0.1); // yetişemiyorsa eller yumuşakça bırakır
    if (w < 0.002) return;
    const iki = [[sa, ka, kavA, -1, kutA], [sb, kb, kavB, 1, kutB]];
    // önce kabaca çöz: parmaklar ön kolun doğrultusunda
    const ilk = iki.map(([, k, , , kut]) => {
      const q0 = [k.u.quaternion.clone(), k.a.quaternion.clone(), k.e.quaternion.clone(), k.e.getWorldQuaternion(new Q())];
      k.kut2 = (k.kut2 ?? new V3()).copy(k.kutup).normalize().multiplyScalar(0.45).add(kut).normalize();
      k.f = (k.f ?? new V3()).subVectors(P, k.S).normalize();
      for (let n = 0; n < 2; n++) {
        kolCoz(k, _w.copy(P).addScaledVector(k.f, -k.uzan), k.kut2);
        k.f.subVectors(P, _s.setFromMatrixPosition(k.a.matrixWorld)).normalize();
      }
      return q0;
    });
    // iki el karşıdan gelip parmak uçlarını birbirine takar (avuçlar bakışır): eller iç içe geçmeden kenetlenir
    const d = ka.f.clone().sub(kb.f).addScaledVector(_p1.subVectors(kb.S, ka.S).setY(0).normalize(), 0.8).normalize();
    const U = u.clone().addScaledVector(d, -u.dot(d));
    if (U.lengthSq() < 0.01) U.set(0, 1, 0).addScaledVector(d, -d.y);
    U.normalize();
    for (let i = 0; i < 2; i++) {
      const [s, k, kav, yon] = iki[i];
      k.f.lerp(_p1.copy(d).multiplyScalar(-yon), 0.75).normalize();
      _w.copy(P).addScaledVector(U, yon * KENET * (s.man.beden === 'erkek' ? 1.1 : 0.9)).addScaledVector(k.f, -k.uzan);
      // yumuşak giriş: kol kemikleri değil bileğin yeri karışır (kol ters yönden dolanıp fırlamasın)
      k.u.quaternion.copy(ilk[i][0]);
      k.a.quaternion.copy(ilk[i][1]);
      k.e.quaternion.copy(ilk[i][2]);
      k.u.updateMatrixWorld(true);
      _w.lerp(k.W, 1 - w);
      kolCoz(k, _w, _m.copy(k.kutup).multiplyScalar(1 - w).addScaledVector(k.kut2, w * 0.25));
      const q = elYonu(s.cd.el[k.y], k.f, _n.copy(U).multiplyScalar(-yon)).slerp(ilk[i][3], 1 - w);
      // bileğin dönmesinin yarısı ön koldan gelir (bilekte burulma olmasın)
      _q2.copy(q).multiply(k.e.getWorldQuaternion(_q).invert());
      _s.setFromMatrixPosition(k.a.matrixWorld);
      _s.subVectors(_p1.setFromMatrixPosition(k.e.matrixWorld), _s).normalize();
      let aci = 2 * Math.atan2(_q2.x * _s.x + _q2.y * _s.y + _q2.z * _s.z, _q2.w);
      if (aci > Math.PI) aci -= 2 * Math.PI;
      else if (aci < -Math.PI) aci += 2 * Math.PI;
      // yarım turu geçerken ön kol bir karede dolanmaz (elDon ile aynı)
      if (k.twK === D.kare - 1 && Math.abs(k.aci ?? 9) < 3.6) aci += 2 * Math.PI * Math.round((k.aci - aci) / (2 * Math.PI));
      k.aci = aci;
      const pay = D.dt * 9;
      k.tw = k.twK === D.kare - 1 ? k.tw + kis(aci * 0.5 - k.tw, -pay, pay) : aci * 0.5 * kis(w * 4, 0, 1);
      k.twK = D.kare;
      dunyaYaz(k.a, _q2.setFromAxisAngle(_s, k.tw).multiply(k.a.getWorldQuaternion(new Q())));
      dunyaYaz(k.e, q);
      for (const f of k.parmak) f.o.quaternion.premultiply(_q.setFromAxisAngle(f.e, (f.bas ? BASPARMAK[f.n] : BUKUM[f.n]) * kav * w * k.isaret));
      k.u.updateMatrixWorld(true);
      k.tut = Math.max(k.tut, w);
      k.es = iki[1 - i][1];
      kolOku(k);
    }
  }

  function tutuslar(ben, es, dt) {
    const p = D.plan, w = D.w * yum(D.gec), A = ben.cd.kol, B = es.cd.kol;
    if (p.tut === 'omuz' || p.tut === 'yukari') {
      // benim sağım, onun solu (o ekranda solumda)
      const a = A.r, b = B.l;
      const on = _u.set(0, 0, 1).applyQuaternion(ben.model.quaternion).clone();
      const yan = new V3(1, 0, 0).applyQuaternion(ben.model.quaternion);
      const alt = a.S.y < b.S.y ? a : b;
      // eller kısa olanın omzuna göre; kayıttaki el sallanışı (ortalamadan sapması) korunur
      const P = a.S.clone().add(b.S).multiplyScalar(0.5);
      _p1.copy(a.F).add(b.F).multiplyScalar(0.5).sub(P);
      if (D.ilk) D.salin.copy(_p1);
      D.salin.lerp(_p1, Math.min(1, dt * 0.6));
      _p1.sub(D.salin);
      if (p.tut === 'omuz') P.setY(alt.S.y - 0.1).addScaledVector(on, 0.2);
      else P.setY(alt.S.y + 0.25).addScaledVector(on, 0.14);
      P.addScaledVector(_p1, 0.45 * (1 - yum((_p1.length() - 0.1) / 0.5) * 0.6));
      const kut = (s) => new V3(0, -1, 0).addScaledVector(yan, s * (p.tut === 'omuz' ? 0.12 : 0.4)).addScaledVector(on, p.tut === 'omuz' ? -0.25 : 0.55);
      // avuçlar birbirine bakar: benimki arkaya, onunki öne
      // avuç avuca kenet: saran el erkeğin (yoksa benim); saran sağ elde avuç arkaya, sol elde yine arkaya bakar
      const ark = on.clone().negate(), s = new V3(0, 1, 0).addScaledVector(on, 0.4), cev = yoneten(ben, es) !== ben;
      const ok = cev ? kenetle(es, b, ben, a, P, w, kut(-1), kut(1), s, on.clone(), on.clone().multiplyScalar(0.5), true) : kenetle(ben, a, es, b, P, w, kut(1), kut(-1), s, on.clone(), on.clone().multiplyScalar(0.5), true);
      if (ok) for (const [k, o] of [[a, b], [b, a]]) (k.tut = w), (k.es = o);
      else tutus(ben, a, es, b, P, ark, w, 1, 1, kut(1), kut(-1));
    } else if (p.tut === 'kayit') {
      const yon = yoneten(ben, es), e = yon === ben ? es : ben, Y = yon.cd.kol, E = e.cd.kol;
      const z = zamanlar(yon) ?? [];
      for (const [yk, ek, L] of [[Y.r, E.l, p.rl], [Y.l, E.r, p.lr]]) {
        let c = 0;
        for (const [t, a] of z) c += aralik(L, t) * a;
        c *= w;
        if (c < 0.002) continue;
        const P = yk.F.clone().add(ek.F).multiplyScalar(0.5);
        disari(P, 0.06, yon.cd.kap, e.cd.kap);
        // eşin eli yönetenin elinin üstünde durur; yukarıdayken avuçlar karşılıklı
        const u = new V3(0, 1, 0);
        _p1.subVectors(ek.S, yk.S).setY(0).normalize();
        u.lerp(_p1, yum((P.y - ek.S.y + 0.02) / 0.3) * 0.8).normalize();
        const kut = (s, k) => new V3(k.y === 'l' ? 0.3 : -0.3, -1, -0.25).applyQuaternion(s.model.quaternion);
        tutus(yon, yk, e, ek, P, u, c, 1, 0.9, kut(yon, yk), kut(e, ek));
      }
    }
  }
  /** Noktayı gövde ve başların dışına iter */
  function disari(P, r, ...L) {
    for (let i = 0; i < 3; i++)
      for (const l of L)
        for (const c of l) {
          if (c.tur !== 'govde') continue;
          const d = yakin(P, P, c.a.p, c.b.p), g = r + c.r - d;
          if (g > 0) P.addScaledVector(en.n, g);
        }
  }

  // ---------------- kolların dışarıda kalması ----------------
  const PAY = 0.012;
  const _on = new V3(), _orta = new V3();
  const y0 = (set) => set.cd.kap.ad;
  /** Kendi gövdesinde itme yönü: kol öndeyse öne, arkadaysa arkaya (iki gövde kapsülü birbirini götürmesin) */
  function kendiYon(P, E) {
    const s = _w.copy(P).lerp(E, 0.5).sub(_orta).dot(_on) >= -0.01 ? 1 : -1;
    _w.subVectors(P, _orta);
    // el yana doğruysa kapsülün kendi yönü kalır
    const orta = 1 - yum((Math.abs(_w.x * _on.z - _w.z * _on.x) - 0.06) / 0.08);
    if (orta <= 0) return 1;
    const c = en.n.dot(_on) * s;
    en.n.multiplyScalar(1 - orta * 0.7).addScaledVector(_on, s * orta).normalize();
    return 1 + orta * (1 / Math.max(0.6, c) - 1);
  }
  /** Kendi başından itilen el karşı yana atılmaz: kendi yanından ya da önden dolanır (başın içinden geçmez) */
  function basYon(k) {
    const s = (en.n.x * _on.z - en.n.z * _on.x) * (k.y === 'l' ? 1 : -1);
    if (s >= 0) return;
    const f = en.n.dot(_on) < -0.3 ? -1 : 1, yan = k.y === 'l' ? 1 : -1;
    _w.set(_on.z, 0, -_on.x).multiplyScalar(-s * 0.7 * yan).addScaledVector(_on, -s * f);
    en.n.add(_w).normalize();
  }
  function it(set, k, engeller, dt) {
    kolOku(k);
    // göğsün baktığı yön ve gövdenin ortası
    const go = y0(set);
    _on.subVectors(go.omuz.b.p, go.omuz.a.p).setY(0).normalize();
    _on.set(_on.z, 0, -_on.x);
    _orta.addVectors(go.govde_l.a.p, go.govde_r.b.p).multiplyScalar(0.5);
    const y = set.cd.kap, rk1 = y.ad['onkol_' + k.y].r, rk0 = y.ad['onkol_' + k.y].r0, re = y.ad['el_' + k.y].r, ru = y.ad['ustkol_' + k.y].r;
    const E = k.hE.copy(k.E), W = k.hW.copy(k.W), F = _p1.copy(y.ad['el_' + k.y].b.p);
    const serbest = 1 - k.tut;
    for (let n = 0; n < 4; n++) {
      let oldu = false;
      for (const c of engeller) {
        const pay = c.kendi ? 0 : PAY, rk = c.kendi ? rk0 : rk1; // kolluk kalınlığı yalnız eşe karşı sayılır
        const kr = c.kendi && c.tur !== 'kol' ? c.r0 - (c.iki ? 0 : c.ad === 'bas' ? -0.035 : 0.008) + (c.r - c.r0) * 0.75 : c.kendi ? c.r0 : c.r;
        if (serbest > 0.01) {
          let g = re + kr + pay - yakin(W, F, c.a.p, c.b.p);
          if (g > 0 && c.iki) g *= kendiYon(W, E);
          if (g > 0 && c.kendi && c.ad === 'bas') basYon(k);
          if (g > 0) (oldu = true), W.addScaledVector(en.n, g * serbest), F.addScaledVector(en.n, g * serbest);
          g = rk + kr + pay - yakin(E, W, c.a.p, c.b.p);
          if (g > 0) {
            oldu = true;
            const s = en.s;
            if (c.iki) g *= kendiYon(W, E);
            if (c.kendi && c.ad === 'bas') basYon(k);
            W.addScaledVector(en.n, g * serbest * Math.min(1, s * 1.6));
            F.addScaledVector(en.n, g * serbest * Math.min(1, s * 1.6));
            E.addScaledVector(en.n, g * (1 - s) * 1.2);
          }
        } else {
          const g = rk + kr + pay - yakin(E, W, c.a.p, c.b.p);
          if (g > 0) (oldu = true), E.addScaledVector(en.n, g * 1.6 * (1 - en.s));
        }
        if (c.kendi) continue;
        const g = ru + kr + pay - yakin(k.S, E, c.a.p, c.b.p);
        if (g > 0 && en.s > 0.15) (oldu = true), E.addScaledVector(en.n, (g / Math.max(0.4, en.s)) * 0.8);
      }
      if (!oldu) break;
    }
    W.sub(k.W).clampLength(0, 0.32);
    E.sub(k.E).clampLength(0, 0.2);
    // düzeltme aniden gelip gitmez: hızlı açılır, yavaş kapanır
    const yay = (x, v, h) => {
      const s = h.lengthSq() > x.lengthSq() ? (k.tut > 0.3 ? 0.075 : 0.05) : 0.3, om = 4.6 / s, e = Math.exp(-om * dt);
      _s.subVectors(x, h);
      _w.copy(v).addScaledVector(_s, om);
      x.copy(h).addScaledVector(_s, e).addScaledVector(_w, dt * e);
      v.addScaledVector(_w, -om * dt).multiplyScalar(e);
    };
    const w0 = _yon.copy(k.dW), ix = _yon.x, iy = _yon.y, iz = _yon.z;
    yay(k.dW, k.vW, W);
    yay(k.dE, k.vE, E);
    // itiş saniyede en çok 2,2 m değişir: yön değiştirince kol bir karede savrulmaz
    w0.subVectors(k.dW, w0).clampLength(0, 2.2 * Math.max(dt, 0.001));
    k.dW.set(ix, iy, iz).add(w0);
    if (k.dW.lengthSq() + k.dE.lengthSq() < 1e-7) return;
    k.e.getWorldQuaternion(k.qe2);
    _p1.copy(k.W).addScaledVector(k.dW, D.w);
    _m.copy(k.kutup).addScaledVector(k.dE, D.w);
    if (_m.lengthSq() < 1e-6) _m.set(0, -1, 0);
    kolCoz(k, _p1, _m);
    dunyaYaz(k.e, k.qe2);
  }
  const liste = [];
  function kollar(set, oteki, dt) {
    const c = set.cd, o = oteki.cd;
    kapsulOku(c.kap);
    kapsulOku(o.kap);
    for (const y of ['r', 'l']) {
      const k = c.kol[y];
      liste.length = 0;
      for (const x of o.kap) {
        x.kendi = x.iki = false;
        // tuttuğu elin kendisi engel sayılmaz
        if (k.tut > 0.3 && k.es === o.kol[x.ad.slice(-1)] && /^(el|onkol)_/.test(x.ad)) continue;
        liste.push(x);
      }
      for (const x of c.kap) {
        if (x.tur === 'kol' ? x.ad.endsWith('_' + y) || x.ad.startsWith('ustkol') : x.ad === 'omuz' || x.ad.startsWith('ayak') || x.ad.startsWith('baldir')) continue;
        x.kendi = true;
        x.iki = x.ad.startsWith('govde');
        liste.push(x);
      }
      it(set, k, liste, dt);
      for (const ad of ['ustkol_', 'onkol_', 'el_']) {
        const x = c.kap.ad[ad + y];
        x.a.p.copy(x.a.y).applyMatrix4(x.a.b.matrixWorld);
        x.b.p.copy(x.b.y).applyMatrix4(x.b.b.matrixWorld);
      }
    }
  }

  // ---------------- eşli danslar ----------------
  /** Eşli dansın duruşu: karıştırıcıdan sonra, kayıt yerine (viewer.js kareCanlandir). Kayıtlı dansta bir şey yapmaz */
  function poz(set) {
    const id = (set.dansAkt ?? set.dansBiten)?.id;
    if (id && !ESDANS[id]) return kayitDuzelt(set);
    if (!ESDANS[id] || esli.durum.id !== id) return;
    const iki = D.es && D.es !== D.ben && D.es.dansAd !== undefined;
    esli.durum.es = iki ? (set === D.ben ? D.es : D.ben) : null;
    esli.poz(set, iki ? (esli.yoneten(D.ben, D.es) === set ? 0 : 1) : -1);
    if (!iki) tekKollar(set);
  }
  /**
   * Dirsek menteşesi: üst kol kendi ekseninde döner ki ön kol, insanın dirseği gibi önden kapansın. Yoksa kalan
   * dönme ön kola yığılır ve yarım turu geçince kol bir karede öbür yandan dolanır.
   */
  function dirsekDon(set, k, H) {
    const r = set.ed?.k['upperarm_' + k.y];
    if (!r) return;
    const S = _s.setFromMatrixPosition(k.u.matrixWorld), E = _p1.setFromMatrixPosition(k.a.matrixWorld), W = _w.setFromMatrixPosition(k.e.matrixWorld);
    const ek = E.sub(S).normalize(), on = W.sub(S).addScaledVector(ek, -W.dot(ek));
    if (on.length() < 0.02) return;
    on.normalize();
    k.men ??= new V3(0, 0, 1).applyQuaternion(r.q.clone().invert());
    const d = _n.copy(k.men).applyQuaternion(k.u.getWorldQuaternion(_q));
    d.addScaledVector(ek, -d.dot(ek)).normalize();
    const a = Math.atan2(_m.crossVectors(d, on).dot(ek), d.dot(on));
    dunyaYaz(k.u, _q2.setFromAxisAngle(ek, a).multiply(k.u.getWorldQuaternion(new Q())));
    cevir(k.a, k.e, H);
  }
  /**
   * Eli bir yüzeye koyar: T yüzeydeki nokta, n yüzeyden dışa, f parmakların yönü, kut dirseğin yönü.
   * Bilek en çok BILEK kadar bükülür; gerekirse parmakların yönü ön kola yaklaşır.
   */
  const BILEK = 0.75;
  /** Eli q dönüşüne getirir; dönmenin çoğu ön koldan gelir (bilekte burulma olmasın) */
  function elDon(k, q) {
    _q2.copy(q).multiply(k.e.getWorldQuaternion(_q).invert());
    _s.setFromMatrixPosition(k.a.matrixWorld);
    _s.subVectors(_p1.setFromMatrixPosition(k.e.matrixWorld), _s).normalize();
    let aci = 2 * Math.atan2(_q2.x * _s.x + _q2.y * _s.y + _q2.z * _s.z, _q2.w);
    if (aci > Math.PI) aci -= 2 * Math.PI;
    else if (aci < -Math.PI) aci += 2 * Math.PI;
    if (k.aci !== undefined && Math.abs(k.aci) < 3.6) aci += 2 * Math.PI * Math.round((k.aci - aci) / (2 * Math.PI)); // yarım turu geçerken ters yandan dolanmasın
    k.aci = aci;
    // yarım turu aşınca burulma öbür yandan başlar: ön kol bir karede değil, saniyede en çok yedi radyan dönerek geçer (elin yönü değişmez)
    const pay = D.dt * 7 * Math.max(1, D.kare - (k.twK ?? -99));
    k.tw = k.tw === undefined ? aci * 0.6 : k.tw + kis(aci * 0.6 - k.tw, -pay, pay);
    k.twK = D.kare;
    dunyaYaz(k.a, _q2.setFromAxisAngle(_s, k.tw).multiply(k.a.getWorldQuaternion(new Q())));
    dunyaYaz(k.e, q);
  }
  function elKoy(set, k, T, n, f, kut, w, duz = 0.55, egri = 0.06) {
    if (w < 0.002) return;
    kolOku(k);
    const q0 = [k.u.quaternion.clone(), k.a.quaternion.clone()], qe = k.e.getWorldQuaternion(new Q());
    const F = f.clone().addScaledVector(n, -f.dot(n)).normalize(), H = new V3(), O = new V3();
    const av = avucOlc(set, set.cd.el[k.y]), kalin = av.kalin + 0.001;
    // kalın kollukta (kaban, deri mont) bilek o kadar yukarıda durur: el yüzeye hafif eğik iner, kolluk kumaşa gömülmez
    const ek = set.cd.kap.ad['onkol_' + k.y], egim = Math.min(0.4, (1.2 * (ek.r - ek.r0)) / av.orta), Fe = new V3();
    for (let i = 0; i < 4; i++) {
      k.u.quaternion.copy(q0[0]);
      k.a.quaternion.copy(q0[1]);
      k.u.updateMatrixWorld(true);
      H.copy(T).addScaledVector(n, kalin + av.orta * Math.sin(egim)).addScaledVector(F, -av.orta * Math.cos(egim));
      if (i === 3) H.lerp(k.W, 1 - w);
      kolCoz(k, H, kut);
      dirsekDon(set, k, H);
      if (i === 3) break;
      O.setFromMatrixPosition(k.e.matrixWorld).sub(_s.setFromMatrixPosition(k.a.matrixWorld)).normalize();
      const a = F.angleTo(O);
      if (a > BILEK) F.lerp(O, 1 - BILEK / a).normalize();
    }
    Fe.copy(F).multiplyScalar(Math.cos(egim)).addScaledVector(n, -Math.sin(egim));
    const nn = n.clone().multiplyScalar(-Math.cos(egim)).addScaledVector(F, -Math.sin(egim));
    const q = elYonu(set.cd.el[k.y], Fe, nn).slerp(qe, 1 - w);
    elDon(k, q);
    // parmaklar yüzeye uzanır: gevşek kıvrımın bir kısmı açılır
    for (const p of k.parmak) {
      p.duz ??= set.ham.find((h) => h.o === p.o)?.q;
      if (p.duz) p.o.quaternion.slerp(p.duz, duz * w);
      if (!p.bas) p.o.quaternion.premultiply(_q.setFromAxisAngle(p.e, egri * w * k.isaret)); // parmak uçları yüzeye iner
    }
    k.u.updateMatrixWorld(true);
    // yüzeyin altında kalan parmak kökünden kalkar: uç boğumu yüzeyin üstünde durur
    for (const p of k.parmak) {
      if (!/_01_/.test(p.o.name)) continue;
      const u = p.o.children.find((c) => c.isBone)?.children.find((c) => c.isBone);
      if (!u) continue;
      _s.setFromMatrixPosition(p.o.matrixWorld);
      _p1.setFromMatrixPosition(u.matrixWorld);
      const eksik = (p.bas ? 0.017 : 0.007) - _m.subVectors(_p1, T).dot(n);
      _p1.sub(_s);
      if (eksik <= 0) continue;
      const a = Math.min(0.9, eksik / Math.max(0.03, _p1.length())) * w;
      dunyaYaz(p.o, new Q().setFromAxisAngle(_n.crossVectors(_p1, n).normalize(), a).multiply(p.o.getWorldQuaternion(new Q())));
    }
    k.u.updateMatrixWorld(true);
    kolOku(k);
  }
  /**
   * elKoy, dirseği başka kapsüllere girmeyecek açıyla: omuz-bilek ekseni çevresindeki açılar denenir, girme payı ve istenen
   * yönden sapma tartılır; ağırlıklı ortalama alındığı için dirsek kareden kareye sıçramaz.
   */
  function elKoyAcik(set, k, T, n, f, kut, w, duz, engel) {
    if (w < 0.002) return;
    const L = [k.u, k.a, k.e, ...k.parmak.map((p) => p.o)], q0 = L.map((o) => o.quaternion.clone()), aci0 = k.aci, tw0 = k.tw, twK0 = k.twK;
    const ru = set.cd.kap.ad['ustkol_' + k.y].r, rk = set.cd.kap.ad['onkol_' + k.y].r + 0.012, K2 = kut.clone(), E2 = new V3(), ek = new V3(), R = new V3(), m = new V3();
    for (let t = 0; t < 2; t++) {
      elKoy(set, k, T, n, f, K2, w, duz);
      ek.subVectors(k.W, k.S).normalize();
      const u = _w.subVectors(k.E, k.S).dot(ek);
      m.copy(k.S).addScaledVector(ek, u);
      const yc = k.E.distanceTo(m);
      R.copy(kut).addScaledVector(ek, -kut.dot(ek)).normalize();
      let top = 0, or = 0, enaz = 1e9;
      const H = [];
      for (let i = -14; i <= 14; i++) {
        const a = i * 0.12;
        E2.copy(R).applyAxisAngle(ek, a).multiplyScalar(yc).add(m);
        let e = (a / 0.9) ** 2;
        for (const c of engel) {
          const g = ru + c.r - yakin(k.S, E2, c.a.p, c.b.p), g2 = rk + c.r - yakin(E2, k.W, c.a.p, c.b.p);
          if (g > 0) e += (g / 0.012) ** 2;
          if (g2 > 0) e += (g2 / 0.012) ** 2;
        }
        H.push([a, e]);
        enaz = Math.min(enaz, e);
      }
      for (const [a, e] of H) {
        const p = Math.exp(enaz - e);
        (top += p), (or += a * p);
      }
      K2.copy(R).applyAxisAngle(ek, or / top);
      L.forEach((o, i) => o.quaternion.copy(q0[i]));
      (k.aci = aci0), (k.tw = tw0), (k.twK = twK0);
      k.u.updateMatrixWorld(true);
      kolOku(k);
    }
    elKoy(set, k, T, n, f, K2, w, duz);
    for (const ad of ['ustkol_', 'onkol_', 'el_']) {
      const x = set.cd.kap.ad[ad + k.y];
      x.a.p.copy(x.a.y).applyMatrix4(x.a.b.matrixWorld);
      x.b.p.copy(x.b.y).applyMatrix4(x.b.b.matrixWorld);
    }
  }
  /** Kenetli el: bilek W'ye, el q dönüşüne, parmaklar çözülmüş duruşa (kenet.js) */
  function elTasi(set, k, W, q, kut, w, par) {
    if (w < 0.002) return;
    kolOku(k);
    const H = W.clone().lerp(k.W, 1 - w), qe = k.e.getWorldQuaternion(new Q());
    kolCoz(k, H, kut);
    dirsekDon(set, k, H);
    if (par) {
      elDon(k, q.clone().slerp(qe, 1 - w));
      for (const p of k.parmak) p.o.quaternion.slerp(par[p.o.name], w);
    }
    k.u.updateMatrixWorld(true);
    kolOku(k);
  }
  /**
   * İki eli O'da kenetler (kenet.js, tek parça): yönü iki ön kolun ortasından gelir, bilekler eşit ve az bükülür.
   * sa saran (büyük) el; s, n ilk tahmin: parmakların ortak yönü ve saran avucun yönü; nk: avuç yönüne hafif çekim.
   */
  const kkY = kenetBos();
  function kenetle(sa, a, sb, b, O, w, ka, kb, s, n, nk, sabit = false) {
    const KN = w < 0.002 ? null : kenetKur(sa, sa.cd.el[a.y], sb, sb.cd.el[b.y]), kk = kkY;
    if (!KN) return false;
    const cift = [a, b], L = (k) => [k.u, k.a, k.e], q0 = cift.map((k) => L(k).map((o) => o.quaternion.clone()));
    for (let i = 0; i < 4; i++) {
      kenetYeri(KN, O, s, n, kk);
      // iki kol da yetişsin: gerekirse eller omuzlara yaklaşır (kenet ayrılmaz)
      for (let j = 0; j < 3; j++) {
        for (const [k, W] of [[a, kk.wa], [b, kk.wb]]) {
          const d = W.distanceTo(k.S), en2 = (k.la + k.lb) * 0.965;
          if (d > en2) O.addScaledVector(_s.subVectors(k.S, W), (d - en2) / d);
        }
        kenetYeri(KN, O, s, n, kk);
      }
      const son = i === 3;
      elTasi(sa, a, kk.wa, kk.qa, ka, son ? w : 1, son ? KN.pa : null);
      elTasi(sb, b, kk.wb, kk.qb, kb, son ? w : 1, son ? KN.pb : null);
      if (son) break;
      const oa = a.W.clone().sub(a.E).normalize(), ob = b.W.clone().sub(b.E).normalize();
      s.copy(oa).add(ob).normalize();
      n.crossVectors(oa, ob).multiplyScalar(KN.isaret);
      if (sabit) {
        // ön kollar koşut hâle gelince çarpımın yönü bir karede ters döner, eller takla atardı: yön hep nk yanında kalır
        const g = nk.lengthSq(), t = n.dot(nk);
        if (t < 0) n.addScaledVector(nk, -t / g);
        n.multiplyScalar(0.8 / (n.length() + 0.35)).add(nk);
      } else n.normalize().multiplyScalar(0.8).add(nk);
      cift.forEach((k, j) => (L(k).forEach((o, m) => o.quaternion.copy(q0[j][m])), k.u.updateMatrixWorld(true), kolOku(k)));
    }
    return true;
  }
  function esliKollar(ben, es) {
    const yon = esli.yoneten(ben, es), e = yon === ben ? es : ben, w = D.w * yum(D.gec), P = ESDANS[esli.durum.id];
    const Y = yon.cd.kol, K = e.cd.kol;
    const yy = (s, x, y, z) => new V3(x, y, z).applyQuaternion(s.model.quaternion);
    kapsulOku(ben.cd.kap);
    kapsulOku(es.cd.kap);
    const kp = (s, ...a) => a.map((x) => s.cd.kap.ad[x]);
    if (P.tut === 'sarilma') {
      // onun kolları omzunun üstünden ensesine, benimkiler sırtına
      for (const [y, o, i] of [['l', 'r', 1], ['r', 'l', -1]]) {
        const a = esli.nok(yon, 'omuz_' + o);
        elKoy(e, K[y], a.p, a.d, yy(e, -i * 0.12, 0.75, 0.8), yy(e, i * 1, -0.35, 0.05), w, 0.3); // dirsekler onun kollarının üstünde
        const b = esli.nok(e, (i > 0 ? 'bel_' : 'sirt_') + o);
        elKoy(yon, Y[y], b.p, b.d, yy(yon, -i * 1, i > 0 ? -0.12 : 0.22, 0.35), yy(yon, i * 1, -0.8, -0.1), w, 0.35);
      }
      return;
    }
    // salon tutuşu: onun sağı benim solumda, omuz yüksekliğinde, yana açık; sağ elim sırtında, sol eli kolumda
    const a = Y.l, b = K.r, sal = Math.sin(Math.PI * esli.durum.b * 0.5) * 0.012;
    const EL = P.el ?? [0.6, 0.45, 0]; // tutuşan eller: yana açıklık (kol boyu payı), yükseklik payı (onun omzu / benim omzum), ek yükseklik
    const O = a.S.clone().add(b.S).multiplyScalar(0.5).addScaledVector(yy(yon, 1, 0, 0), EL[0] * (b.la + b.lb)).setY(b.S.y * EL[1] + a.S.y * (1 - EL[1]) - 0.02 + EL[2] + sal);
    const g = P.dirsek ?? 0.55;
    kenetle(yon, a, e, b, O, w, yy(yon, 0.45, -g, -0.4), yy(e, -0.45, -g, -0.35), yy(yon, 0.6, 0.6, 0.1), yy(yon, -0.25, 0.5, 0.8), yy(yon, -0.1, 0.35, 0.3));
    const s = esli.nok(e, P.omuzda ? 'kurek' : 'sirt_o');
    elKoyAcik(yon, Y.r, s.p, s.d, yy(yon, 1, 0.16, 0), yy(yon, -1, -0.12 - 1.1 * (P.acil?.(esli.durum.b) ?? 0), -0.05), w, 0.8, kp(e, 'govde_l', 'govde_r'));
    const c = esli.nok(yon, 'kol_r');
    elKoyAcik(e, K.l, c.p, c.d, yy(e, -0.1, 0.55, 0.85), yy(e, 1, -0.6, 0), w, 0.7, kp(yon, 'ustkol_r', 'onkol_r')); // kolu onun kolunun üstünde durur
  }
  /** Tek başına: kollar önde yumuşak bir çember, ağırlıkla birlikte salınır */
  function tekKollar(set) {
    const c = hazirla(set, elOlc), b = esli.durum.b;
    esli.poz(set, -1);
    const kal = set.root.getObjectByName('spine_03').getWorldQuaternion(new Q()).multiply(set.ed.k.spine_03.q.clone().invert());
    for (const y of ['l', 'r']) {
      const k = c.kol[y], i = y === 'l' ? 1 : -1, o = 0.03 * Math.sin(Math.PI * b + i * 0.5);
      kolOku(k);
      const L = k.la + k.lb;
      const T = k.S.clone().add(new V3(i * (0.12 + o) * L, (-0.66 + o) * L, 0.5 * L).applyQuaternion(kal));
      const n = new V3(i * 0.55, 0.15, 0.8).applyQuaternion(kal).normalize();
      elKoy(set, k, T, n, new V3(-i, -0.15, 0.5).applyQuaternion(kal), new V3(i, -0.7, -0.1).applyQuaternion(kal), 1, 0.3);
    }
  }

  /** İki avatar da canlandıktan sonra: tutuşlar ve pay */
  function coz(ben, es, dt) {
    if (!D.w || !es.cd || !ben.cd) return;
    D.dt = Math.min(dt, 0.05);
    D.kare++;
    for (const s of [ben, es]) {
      s.model.updateMatrixWorld(true);
      kapsulOku(s.cd.kap);
      for (const y of ['l', 'r']) {
        const k = s.cd.kol[y];
        k.tut = 0;
        kolOku(k);
      }
    }
    if (D.plan.esli) esliKollar(ben, es);
    else {
      if (D.plan.tut) tutuslar(ben, es, dt);
      kollar(ben, es, dt);
      kollar(es, ben, dt);
    }
    D.ilk = false;
    for (const x of [ben, es])
      for (const k of [x.cd.kol.l, x.cd.kol.r]) {
        const L = [k.u, k.a, k.e];
        if (k.birak > 0) {
          k.birak = Math.max(0, k.birak - dt / 0.7);
          const u = yum(k.birak);
          if (k.don.length) (k.bL = L.map((b, i) => ({ o: b, q: k.don[i], p: b.position.clone() }))), (k.don = []); // en kısa yol yarım turda yön değiştirmesin
          pozGec(k.bL, u);
          k.u.updateMatrixWorld(true);
        }
        k.son ??= L.map(() => new Q());
        L.forEach((b, i) => k.son[i].copy(b.quaternion));
      }
  }

  /** Avatarın o anki duruşu: yeni harekete yarım saniyede bundan geçilir (viewer.js set.gecis) */
  function pozAl(set) {
    return { t: 0, dans: true, k: set.ham.map((h) => ({ o: h.o, q: h.o.quaternion.clone(), p: h.o.position.clone() })) };
  }
  /**
   * Donmuş duruştan (k.q) süren harekete geçiş, u: donmuş duruşun payı. En kısa yoldan değil, başladığı yönden döner:
   * aradaki açı yarım turu aşınca gövde öbür yana fırlamaz.
   */
  function pozGec(L, u) {
    for (const k of L) {
      _q.copy(k.o.quaternion).multiply(_q2.copy(k.q).invert());
      if (k.fark ? _q.dot(k.fark) < 0 : _q.w < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w);
      (k.fark ??= new Q()).copy(_q);
      const s = Math.hypot(_q.x, _q.y, _q.z);
      if (s > 1e-6) {
        _p1.set(_q.x / s, _q.y / s, _q.z / s);
        k.o.quaternion.copy(_q2.setFromAxisAngle(_p1, 2 * Math.atan2(s, _q.w) * (1 - u)).multiply(k.q));
      }
      k.o.position.lerp(k.p, u);
    }
  }

  return { pozAl, pozGec, poz, esliMi: (id) => !!ESDANS[id], klip, yer, yaz, coz, var: (id) => !!PLAN[id], en: (id) => PLAN[id]?.en ?? 2, durum: D };
}

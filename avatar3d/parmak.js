// Gevşek el: parmakların dinlenme duruşu doğrudan yön olarak kurulur (bağlama duruşundaki yelpaze gibi açık parmaklar
// ve dışarı fırlayan başparmak kalmaz). Parmaklar yan yana, işaretten serçeye doğru artarak kıvrık, başparmak işaret
// parmağının yanında. Duruş (viewer.js durusUygula) ve isteyen her yer (dans tutuşu, oturma) aynı işlevi kullanır.
import * as THREE from 'three';

const V3 = THREE.Vector3, Q = THREE.Quaternion;
const D = Math.PI / 180;
/** Kök, orta, uç boğum bükümü (derece) ve yana açıklık (+ işaret yanına) */
export const GEVSEK = {
  erkek: {
    index: [9, 17, 10, 1], middle: [14, 24, 13, 0], ring: [18, 27, 14, 0], pinky: [22, 28, 15, -1],
    // başparmak: her boğum için [parmak yönü, işaret yanı, avuç içi]
    thumb: [[0.87, 0.4, 0.28], [0.98, 0.05, 0.2], 6],
  },
  kadin: {
    index: [6, 15, 10, 1], middle: [14, 24, 13, 0], ring: [19, 28, 15, 0], pinky: [23, 28, 15, -1],
    thumb: [[0.88, 0.4, 0.26], [0.98, 0.02, 0.2], 4],
  },
};
const yer = (b, v = new V3()) => v.setFromMatrixPosition(b.matrixWorld);
const _p = new Q(), _w = new Q();
function cevir(b, q) {
  b.parent.getWorldQuaternion(_p).invert();
  b.quaternion.copy(_p.multiply(q.multiply(b.getWorldQuaternion(_w))));
  b.updateMatrixWorld(true);
}
/** Elin dünya eksenleri: F parmak yönü, R işaret (başparmak) yanı, N avuç içi yönü */
export function elEksen(root, y) {
  const b = (n) => root.getObjectByName(`${n}_${y}`);
  const el = b('hand'), or = b('middle_01'), is = b('index_01'), se = b('pinky_01');
  if (!el || !or || !is || !se) return null;
  const F = yer(or).sub(yer(el)).normalize(), R = yer(is).sub(yer(se));
  R.addScaledVector(F, -R.dot(F)).normalize();
  return { F, R, N: new V3().crossVectors(R, F).multiplyScalar(y === 'r' ? 1 : -1) };
}
/**
 * y: 'l' | 'r'. kiv: büküm çarpanı (0 düz, 1 gevşek, 2 yarım yumruk). tablo: GEVSEK.erkek / GEVSEK.kadin.
 * El bileği yerindeyken çağrılır; yalnız parmak kemiklerine yazar.
 */
export function gevsekEl(root, y, tablo, kiv = 1) {
  const E = elEksen(root, y);
  if (!E) return;
  const { F, R, N } = E;
  const bak = (b, c, d) => b && c && cevir(b, new Q().setFromUnitVectors(yer(c).sub(yer(b)).normalize(), d.normalize()));
  const kem = (f, n) => root.getObjectByName(`${f}_0${n}_${y}`);
  for (const f of ['index', 'middle', 'ring', 'pinky']) {
    const [a, b, c, yan] = tablo[f];
    const yon = (t) => F.clone().multiplyScalar(Math.cos(t)).addScaledVector(N, Math.sin(t)).addScaledVector(R, Math.sin(yan * D));
    const k1 = kem(f, 1), k2 = kem(f, 2), k3 = kem(f, 3);
    bak(k1, k2, yon(a * kiv * D));
    bak(k2, k3, yon((a + b) * kiv * D));
    if (k3) cevir(k3, new Q().setFromAxisAngle(new V3().crossVectors(F, N), c * kiv * D));
  }
  const [t1, t2, uc] = tablo.thumb, k1 = kem('thumb', 1), k2 = kem('thumb', 2), k3 = kem('thumb', 3);
  const v = (t) => F.clone().multiplyScalar(t[0]).addScaledVector(R, t[1]).addScaledVector(N, t[2]);
  bak(k1, k2, v(t1));
  bak(k2, k3, v(t2));
  if (k3) cevir(k3, new Q().setFromAxisAngle(new V3().crossVectors(R, F).multiplyScalar(y === 'r' ? 1 : -1).cross(F).normalize(), -uc * kiv * D));
}

/**
 * Kolun bacağa (etek, ceket, bol pantolon dahil) girmemesi için üst kolun açılması gereken açı (rad), iki yan ayrı.
 * Avatar dinlenme duruşundayken görünen yüzeylerden ölçülür; giysi değişince bir kez.
 */
export function kolBosluk(set, aglar, pay = 0.008) {
  const { root, model } = set, v = new V3();
  const Y = {};
  for (const y of ['l', 'r']) {
    const b = (n) => model.worldToLocal(yer(root.getObjectByName(`${n}_${y}`)));
    const el = b('hand'), or = b('middle_01'), om = b('upperarm'), dr = b('lowerarm');
    Y[y] = { om, elb: el, or, dr, ust: el.y + 0.16, alt: or.y - 0.11, i: y === 'l' ? 1 : -1, el: new Map(), bd: new Map() };
  }
  const H = 0.02, kol = /^(lowerarm|hand|index|middle|ring|pinky|thumb)/, atla = /^(upperarm|clavicle|head|neck|foot|ball)/;
  const ust = Math.max(Y.l.ust, Y.r.ust), alt = Math.min(Y.l.alt, Y.r.alt);
  for (const m of aglar) {
    const g = m.geometry.attributes, S = g.skinIndex, W = g.skinWeight;
    if (!S) continue;
    const tur = m.skeleton.bones.map((b) => (kol.test(b.name) ? 1 : atla.test(b.name) ? 2 : 0));
    for (let i = 0; i < g.position.count; i += g.position.count > 9000 ? 3 : 1) {
      let w = 0, j0 = 0;
      for (let j = 0; j < 4; j++) if (W.getComponent(i, j) > w) (w = W.getComponent(i, j)), (j0 = S.getComponent(i, j));
      const t = tur[j0];
      if (t === 2) continue;
      m.getVertexPosition(i, v);
      model.worldToLocal(m.localToWorld(v));
      if (v.y > ust || v.y < alt) continue;
      const k = v.x > 0 ? Y.l : Y.r, x = v.x * k.i, d = t ? k.el : k.bd;
      if (t) {
        // kolun kendi yüzeyi: eksenden uzak kumaş (yanlış kemiğe bağlı etek ucu) sayılmaz
        const u = v.y > k.elb.y ? (v.y - k.elb.y) / (k.dr.y - k.elb.y) : 0;
        if (x < (k.elb.x + (k.dr.x - k.elb.x) * u) * k.i - 0.055) continue;
      }
      const a = Math.floor(v.y / H) * 1000 + Math.floor(v.z / H), e = d.get(a);
      if (t ? e === undefined || x < e : e === undefined || x > e) d.set(a, x);
    }
  }
  const s = {};
  for (const y of ['l', 'r']) {
    const k = Y[y];
    let en = -0.03;
    for (const [a, x] of k.el) {
      let b = -1;
      for (const o of [0, 1, -1]) b = Math.max(b, k.bd.get(a + o) ?? -1);
      if (b > 0) {
        const h = k.om.y - (Math.floor(a / 1000 + 0.5) * H); // omuzdan aşağı uzaklık
        en = Math.max(en, (b + pay - x) / Math.max(0.3, h));
      }
    }
    s[y] = Math.min(0.24, en);
  }
  return s;
}

// ---------------- el kendi başına ve gövdesine girmesin (kayıtlı dans) ----------------
const GOVDE = ['pelvis', 'spine_01', 'spine_02', 'spine_03'];
const DIL = 0.05;
/**
 * Giysili gövdenin kesitleri: her gövde kemiğine bağlı yüzey, o kemiğin dinlenme uzayında 5 cm'lik dilimlerde elips olur.
 * Dinlenme duruşunda çağrılır (kolBosluk ile aynı anda). ag: görünen ağlar.
 */
export function govdeOlc(set, ag) {
  const { root, model } = set, mq = model.getWorldQuaternion(new Q()).invert(), K = [], v = new V3();
  for (const ad of [...GOVDE, 'head', 'thigh_l', 'thigh_r']) { // uyluk: kalçadan inen el bacağa girmez
    const o = root.getObjectByName(ad), q = o.getWorldQuaternion(new Q()).premultiply(mq);
    K.push({ ad, o, p: model.worldToLocal(yer(o)), t: q.invert(), d: new Map() }); // t: kemik dönüşünden model dönüşüne
  }
  for (const m of ag) {
    const g = m.geometry.attributes, S = g.skinIndex, W = g.skinWeight;
    if (!S) continue;
    const kem = m.skeleton.bones.map((b) => K.find((k) => k.ad === b.name));
    for (let i = 0; i < g.position.count; i += 2) {
      let w = 0, j0 = 0;
      for (let j = 0; j < 4; j++) if (W.getComponent(i, j) > w) (w = W.getComponent(i, j)), (j0 = S.getComponent(i, j));
      const k = kem[j0];
      if (!k) continue;
      m.getVertexPosition(i, v);
      model.worldToLocal(m.localToWorld(v)).sub(k.p);
      const a = Math.floor(v.y / DIL);
      let e = k.d.get(a);
      if (!e) k.d.set(a, (e = { x: 0, on: -1, ar: 1, n: 0 }));
      e.x = Math.max(e.x, Math.abs(v.x));
      e.on = Math.max(e.on, v.z);
      e.ar = Math.min(e.ar, v.z);
      e.n++;
    }
  }
  return K;
}
// üçüncü değer: ön kolun dirsekten bileğe yeri (noktayı kaldırmak için el o kadar daha çok gider)
const NOKTA = [['lowerarm', 0.036, 0.45], ['lowerarm', 0.034, 0.75], ['hand', 0.03], ['middle_01', 0.018], ['middle_03', 0.012], ['index_03', 0.01], ['pinky_02', 0.01], ['thumb_03', 0.012]];
const _n = new V3(), _y = new V3(), _it = new V3(), _mq = new Q(), _kq = new Q();
/** Kayıttan sonra her kare: bileğin ve elin beş noktası gövde ya da baş yüzeyinin içindeyse el en yakın yoldan dışarı alınır */
export function elDisari(set, K, dt, elIt, hal = 'elDis', tutuyor = null) {
  const D = (set[hal] ??= { l: new V3(), r: new V3() });
  for (const y of ['l', 'r']) {
    _it.set(0, 0, 0);
    if (!tutuyor?.(y))
    for (const [ad, pay, on2] of NOKTA) {
      const b = set.root.getObjectByName(`${ad}_${y}`);
      if (!b) continue;
      yer(b, _n);
      if (on2) _n.lerp(yer(set.root.getObjectByName('hand_' + y)), on2);
      for (const k of K) {
        // noktanın kemiğe göre dinlenme uzayındaki yeri
        _mq.copy(k.o.getWorldQuaternion(_kq)).multiply(k.t);
        _y.copy(_n).sub(yer(k.o)).applyQuaternion(_kq.copy(_mq).invert());
        const f = _y.y / DIL - 0.5, i = Math.floor(f), u = f - i, e0 = k.d.get(i), e1 = k.d.get(i + 1);
        const e = e0?.n > 6 ? e0 : e1, g = e1?.n > 6 ? e1 : e0;
        if (!e || !g || e.n < 7 || g.n < 7) continue;
        const ax = e.x + (g.x - e.x) * u + pay, on = e.on + (g.on - e.on) * u + pay, ar = e.ar + (g.ar - e.ar) * u - pay;
        const zc = (on + ar) / 2, az = (on - ar) / 2, r = Math.hypot(_y.x / ax, (_y.z - zc) / az);
        if (r >= 1 || az < 0.03) continue;
        // merkeze çok yakınsa öne; değilse merkezden dışarı
        let dx = _y.x, dz = _y.z - zc;
        if (r < 0.25) dz += (0.25 - r) * az * 2;
        // başta el kendi yanından ya da önden dolanır: öbür yana itilirse başın içinden geçerdi
        if (k.ad === 'head' && dx * (y === 'l' ? 1 : -1) < 0) (dz += (dz < 0 ? -1 : 1) * Math.abs(dx)), (dx *= 0.3);
        const h = Math.hypot(dx / ax, dz / az) || 1;
        _y.set(dx / h - _y.x, 0, dz / h + zc - _y.z).applyQuaternion(_mq);
        if (on2) _y.multiplyScalar(0.8 / on2);
        if (_y.lengthSq() > _it.lengthSq()) _it.copy(_y);
      }
    }
    // yumuşak girer, yumuşak bırakır
    const d = D[y];
    // girerken en çok 2.6, bırakırken 1.3 m/sn: hızlı el başa gömülmeden döner, itiş yön değiştirince fırlamaz
    const gir = _it.lengthSq() > d.lengthSq();
    _it.sub(d).multiplyScalar(1 - Math.exp(-dt / (gir ? 0.028 : 0.14)));
    d.add(_it.clampLength(0, (gir ? 2.6 : 1.3) * dt));
    if (d.lengthSq() > 4e-6) elIt(y, d);
  }
}

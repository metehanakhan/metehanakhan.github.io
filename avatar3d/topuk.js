// Topuk: yeni ayakkabılar düz ayağın üstüne, topuğu yere doğru uzanan bir kalıpla kurulur (scripts/dolap/ayakkabi_*.py).
// Manifestteki `topuk` (radyan) kadar ayak bilekten öne eğilir, parmaklar yerde düz kalır; sonra bütün beden, yere en
// yakın basma noktası çıplak ayaktakiyle aynı yükseklikte kalacak kadar yükselir. Dizler, duruş, kollar ve kayıtlar
// değişmez: durma, yürüyüş ve danslarda aynı yoldan çalışır (viewer.js kareCanlandir: en başta geri al, en sonda uygula).
import * as THREE from 'three';

/** Ayakkabı malzemeleri (glb malzeme adı -> pürüz, yansıma, dokunun derinliği); addaki "sabit-" rengi değişmeyen parça */
export const AYAK_MALZEME = {
  rugan: [0.16, 1.5, 0.03], deri: [0.34, 1.0, 0.07], suet: [0.92, 0.25, 0.6], bez: [0.9, 0.3, 0.6], bag: [0.85, 0.35, 0.5],
  taban: [0.55, 0.5, 0.1], lastik: [0.75, 0.3, 0.1], metal: [0.28, 1.6, 0], ic: [0.7, 0.4, 0.2],
};
const Q = THREE.Quaternion, V3 = THREE.Vector3, X = new V3(1, 0, 0), KEMIK = ['foot_l', 'ball_l', 'foot_r', 'ball_r'];
const q1 = new Q(), q2 = new Q(), qp = new Q(), ek = new V3(), v = new V3(), M = new THREE.Matrix4();

/** Bağlama uzayındaki köşelerden her kemiğin basma noktaları: verilen eğimde en alçakta kalanların uçları (kemik uzayında) */
function noktalar(aglar, aci, tam = 0.97, pay = 0.004) {
  const R = {};
  for (const ad of KEMIK) {
    const egim = ad.startsWith('foot') ? aci : 0, c = Math.cos(egim), s = Math.sin(egim), D = [];
    let ters = null, en = Infinity;
    for (const m of aglar) {
      const i = m.skeleton.bones.findIndex((b) => b.name === ad);
      if (i < 0) continue;
      ters = m.skeleton.boneInverses[i];
      const P = m.geometry.attributes.position, SI = m.geometry.attributes.skinIndex, SW = m.geometry.attributes.skinWeight;
      for (let k = 0; k < P.count; k++) {
        let w = 0;
        for (let j = 0; j < 4; j++) if (SI.getComponent(k, j) === i) w += SW.getComponent(k, j);
        if (w < tam) continue;
        const x = P.getX(k), y = P.getY(k), z = P.getZ(k), h = y * c - z * s;
        en = Math.min(en, h);
        D.push([h, y * s + z * c, x, y, z]);
      }
    }
    if (!ters) return null;
    const A = D.filter((d) => d[0] < en + pay).sort((a, b) => a[1] - b[1]);
    R[ad] = [A[0], A[A.length >> 1], A[A.length - 1]].map((d) => new V3(d[2], d[3], d[4]).applyMatrix4(ters));
  }
  return R;
}
const enAlcak = (B, N) => {
  let y = Infinity;
  for (const ad of KEMIK) for (const n of N[ad]) y = Math.min(y, v.copy(n).applyMatrix4(B[ad].matrixWorld).y);
  return y;
};
const aglari = (o) => {
  const l = [];
  o.traverse((m) => m.isSkinnedMesh && l.push(m));
  return l;
};
/** Giyilen ayakkabı: p = set.parts kaydı (topuk alanı yoksa hiçbir şey yapılmaz) */
function kur(set, p) {
  const B = Object.fromEntries(KEMIK.map((ad) => [ad, set.root.getObjectByName(ad)])), ten = aglari(set.body)[0];
  if (!ten || KEMIK.some((ad) => !B[ad])) return null;
  const ters = {};
  for (const ad of KEMIK) ters[ad] = new Q().setFromRotationMatrix(ten.skeleton.boneInverses[ten.skeleton.bones.findIndex((b) => b.name === ad)]);
  const giy = noktalar(aglari(p.obj), p.topuk), cip = noktalar([ten], 0, 0.8);
  return giy && cip ? { B, ters, giy, cip, aci: p.topuk, kok: set.root.getObjectByName('pelvis'), ham: null } : null;
}
/** Önceki karede eklenen eğim ve yükseklik geri alınır: duruş ve kayıt hep çıplak ayakla hesaplanır */
export function topukGeri(set) {
  const T = set.topukT;
  if (!T?.ham) return;
  for (const [b, q] of T.ham.q) b.quaternion.copy(q);
  T.kok.position.copy(T.ham.p);
  T.ham = null;
}
export function topukUygula(set) {
  let p = null;
  for (const k in set.parts) {
    const x = set.parts[k];
    if (x.kat === 'ayakkabi' && x.obj.visible && x.topuk) p = x;
  }
  if (set.topukP !== p) (set.topukP = p), (set.topukT = p && kur(set, p));
  const T = set.topukT;
  if (!T) return;
  set.root.updateMatrixWorld(true);
  const once = enAlcak(T.B, T.cip);
  T.ham = { p: T.kok.position.clone(), q: KEMIK.map((ad) => [T.B[ad], T.B[ad].quaternion.clone()]) };
  for (const y of ['l', 'r']) {
    const f = T.B['foot_' + y], b = T.B['ball_' + y];
    // ayağın yan ekseni ve o anki eğimi (parmak ucunda yükselen ayak zaten eğik: topuk o kadar eklenmez)
    f.getWorldQuaternion(q1);
    b.getWorldQuaternion(q2);
    qp.copy(q1).multiply(T.ters['foot_' + y]);
    ek.copy(X).applyQuaternion(qp);
    const egik = Math.max(0, Math.asin(Math.max(-1, Math.min(1, -v.set(0, 0, 1).applyQuaternion(qp).y))));
    const a = T.aci * (1 - 0.6 * Math.min(1, egik / 0.9));
    q1.premultiply(qp.setFromAxisAngle(ek, a));
    f.quaternion.copy(f.parent.getWorldQuaternion(qp).invert().multiply(q1));
    f.updateMatrixWorld(true);
    b.quaternion.copy(q1.invert().multiply(q2));
    b.updateMatrixWorld(true);
  }
  const kalk = once - enAlcak(T.B, T.giy), k = T.kok, s = new V3().setFromMatrixPosition(k.matrixWorld);
  s.y += kalk;
  k.position.copy(s.applyMatrix4(M.copy(k.parent.matrixWorld).invert()));
  T.yuksek = kalk;
}

/**
 * Yere basma (kayıtlı danslar): kayıtlardaki iskelet bu bedenlerden uzun ya da kısa olduğu için ayaklar yerin 2-11 cm
 * üstünde kalıyor ya da halıya gömülüyordu. En alçak basma noktası yavaşça yere oturtulur: batan ayak hemen, havadaki
 * gövde gecikerek düzelir; bu yüzden sıçrayışlar kaybolmaz. w: kaydın görünme payı.
 */
export function yereBas(set, dt, w, id) {
  let p = null;
  for (const k in set.parts) if (set.parts[k].kat === 'ayakkabi' && set.parts[k].obj.visible) p = set.parts[k];
  if (!set.yerN || set.yerP !== p) {
    const B = Object.fromEntries(KEMIK.map((ad) => [ad, set.root.getObjectByName(ad)]));
    set.yerP = p;
    set.yerN = { B, N: set.topukT ? set.topukT.giy : noktalar(aglari(p ? p.obj : set.body).slice(0, p ? 9 : 1), 0, 0.8, 0.02), id: null, y: 0 };
  }
  const Y = set.yerN;
  if (!Y.N || w < 0.001) return void (Y.id = null);
  set.root.updateMatrixWorld(true);
  const a = enAlcak(Y.B, Y.N);
  if (!Number.isFinite(a)) return;
  if (Y.id === null) Y.y = a;
  Y.id = id;
  Y.y += (a - Y.y) * (1 - Math.exp(-dt / (a < Y.y ? 0.035 : 0.38)));
  const k = set.B.pelvis, s = new V3().setFromMatrixPosition(k.matrixWorld);
  s.y -= Y.y * w;
  k.position.copy(s.applyMatrix4(M.copy(k.parent.matrixWorld).invert()));
}

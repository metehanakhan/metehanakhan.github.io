// El ele kenetlenme: iki elin birbirine göre yeri ve parmakların kapanışı, ellerin GERÇEK derisine göre bir kez çözülür.
//  - Avuç avuca, eller çapraz: büyük elin (a) parmakları öbürünün serçe kenarından sırtına dolanır, öbür elin (b)
//    parmakları büyük elin baş parmak çatalından geçip kapanır; baş parmaklar üste yatar.
//  - Parmak boğumları tek tek, karşı elin derisine değene kadar kapanır: ne iç içe geçer ne havada açık kalır.
// Sonuç katıdır (el çifti tek parça gibi taşınır); dansta ve ayakta yalnız çiftin yeri ve yönü hesaplanır.
import * as THREE from 'three';

const V3 = THREE.Vector3;
const Q = THREE.Quaternion;
const PARMAK = ['index', 'middle', 'ring', 'pinky', 'thumb'];

/** Bir elin yerel (el kemiği, metre) ölçüsü. o: elOlc çıktısı { y, f, avuc, q } */
function elKur(set, o) {
  const ben = o.q.clone().invert(), f = o.f.clone().applyQuaternion(ben).normalize(), n = o.avuc.clone().applyQuaternion(ben);
  n.addScaledVector(f, -n.dot(f)).normalize();
  const t = o.y === 'r' ? new V3().crossVectors(f, n) : new V3().crossVectors(n, f); // baş parmak yanı
  const el = set.root.getObjectByName('hand_' + o.y), olcek = el.getWorldScale(new V3()).x;
  const ham = new Map(set.ham.map((h) => [h.o, h.q]));
  const P = [], N = [], D = {}, v = new V3(), nv = new V3(), nm = new THREE.Matrix3();
  set.body.traverse((d) => {
    if (!d.isSkinnedMesh || !d.geometry.attributes.skinIndex) return;
    const g = d.geometry.attributes, M = {};
    const kul = d.geometry.index ? new Set(d.geometry.index.array) : null;
    for (let i = 0; i < g.position.count; i++) {
      if (kul && !kul.has(i)) continue;
      let w = 0, k = 0;
      for (let j = 0; j < 4; j++) if (g.skinWeight.getComponent(i, j) > w) (w = g.skinWeight.getComponent(i, j)), (k = g.skinIndex.getComponent(i, j));
      const ad = d.skeleton.bones[k]?.name ?? '';
      if (!ad.endsWith('_' + o.y) || !/^(hand|index|middle|ring|pinky|thumb)_/.test(ad)) continue;
      const m = (M[k] ??= d.skeleton.boneInverses[k].clone().multiply(d.bindMatrix));
      v.fromBufferAttribute(g.position, i).applyMatrix4(m).multiplyScalar(olcek);
      if (ad.startsWith('hand')) {
        nv.fromBufferAttribute(g.normal, i).applyNormalMatrix(nm.getNormalMatrix(m)).normalize();
        P.push(v.clone()), N.push(nv.clone());
      } else (D[ad] ??= []).push(v.clone());
      if (!/_01_/.test(ad)) continue;
      // parmak köklerinin derisi avuca yakın yerde avucun devamıdır (çatal ve kenar açık kalmasın)
      const h = d.skeleton.bones.indexOf(el), kk = d.skeleton.bones[k];
      if (h < 0) continue;
      const mh = (M['h' + h] ??= d.skeleton.boneInverses[h].clone().multiply(d.bindMatrix));
      v.fromBufferAttribute(g.position, i).applyMatrix4(mh).multiplyScalar(olcek);
      if (v.distanceTo(nv.copy(kk.position).multiplyScalar(olcek)) > (ad.startsWith('thumb') ? 0.03 : 0.022)) continue;
      nv.fromBufferAttribute(g.normal, i).applyNormalMatrix(nm.getNormalMatrix(mh)).normalize();
      P.push(v.clone()), N.push(nv.clone());
    }
  });
  const parmak = {};
  for (const ad of PARMAK) {
    const K = [];
    for (const i of [1, 2, 3]) {
      const b = set.root.getObjectByName(`${ad}_0${i}_${o.y}`);
      if (b) K.push({ ad: b.name, p: b.position.clone().multiplyScalar(b.parent.getWorldScale(new V3()).x), q0: (ham.get(b) ?? b.quaternion).clone(), q: new Q(), r: 0.008 });
    }
    if (K.length < 3) return null;
    K.forEach((k, i) => {
      // boğumun ekseni ve kalınlığı deriden; ucun yeri en uzak deri noktasından
      const e = i < 2 ? K[i + 1].p.clone() : K[2].p.clone().normalize(), L = e.length(), d = D[k.ad] ?? [];
      if (i === 2) k.boy = Math.max(0.012, ...d.map((x) => x.dot(e)));
      const y = e.clone().normalize(), R = d.map((x) => [x.dot(y), v.copy(x).addScaledVector(y, -x.dot(y)).length()]).filter((x) => x[0] > 0.004 && x[0] < (i < 2 ? L : k.boy * 0.8)).map((x) => x[1]).sort((a, b) => a - b);
      k.r = R.length ? R[Math.floor(R.length * 0.6)] : 0.008;
      k.uc = i < 2 ? K[i + 1].p.clone() : y.multiplyScalar(Math.max(0.006, k.boy - k.r));
    });
    parmak[ad] = K;
  }
  const kalin = P.filter((p) => { const a = p.dot(f), b = p.dot(t); return p.dot(n) > 0 && a > 0.05 && a < 0.09 && Math.abs(b) < 0.02; }).map((p) => p.dot(n)).sort((a, b) => a - b);
  const mcp = v.copy(parmak.middle[0].p).dot(f);
  return { y: o.y, f, n, t, P, N, D, parmak, orta: mcp * 0.86, kalin: kalin.length ? kalin[Math.floor(kalin.length * 0.7)] : 0.02, boy: mcp };
}
const _p = new V3(), _q = new Q(), _a = new V3(), _b = new V3(), _s = new V3();
/** Parmağın boğum yerleri (el yerelinde): [kök, 2, 3, uç] */
function diz(K) {
  const L = [K[0].p.clone()], q = new Q();
  for (let i = 0; i < 3; i++) (q.multiply(K[i].q)), L.push(L[i].clone().add(_p.copy(K[i].uc).applyQuaternion(q)));
  return L;
}
/** Karşı el: avuç derisi (nokta + normal) ve parmak çubukları, bu elin yerelinde */
function engel(E, q, p, parmaklar) {
  const P = E.P.map((x) => x.clone().applyQuaternion(q).add(p)), N = E.N.map((x) => x.clone().applyQuaternion(q)), C = [];
  for (const ad of PARMAK.slice(0, 4)) {
    // parmak kökleri her zaman engeldir: avuç derisi orada biter
    if (parmaklar.includes(ad)) continue;
    const K = E.parmak[ad][0], a = K.p.clone().applyQuaternion(q).add(p);
    C.push([a.clone().lerp(new V3().applyQuaternion(q).add(p), 0.3), a, K.r * 1.15], [a, K.uc.clone().applyQuaternion(K.q0).multiplyScalar(0.45).add(K.p).applyQuaternion(q).add(p), K.r]);
  }
  for (const ad of parmaklar) {
    const L = diz(E.parmak[ad]).map((x) => x.applyQuaternion(q).add(p));
    for (let i = 0; i < 3; i++) C.push([L[i], L[i + 1], E.parmak[ad][i].r]);
  }
  return { P, N, C };
}
/** s merkezli r yarıçaplı küre engele ne kadar giriyor (m); eksi: aradaki boşluk */
function girme(H, s, r) {
  let d = 1, j = -1, g = -1;
  for (let i = 0; i < H.P.length; i++) {
    const z = s.distanceToSquared(H.P[i]);
    if (z < d) (d = z), (j = i);
  }
  if (j >= 0 && d < 0.0016) {
    const h = _s.subVectors(s, H.P[j]).dot(H.N[j]), u = Math.sqrt(d);
    g = r - (h < 0 ? h : u);
  }
  for (const [a, b, rr] of H.C) {
    _a.subVectors(b, a);
    _b.subVectors(s, a);
    const t = Math.max(0, Math.min(1, _b.dot(_a) / _a.lengthSq()));
    g = Math.max(g, r + rr - _b.addScaledVector(_a, -t).length());
  }
  return g;
}
const PAY = 0.0015; // deri hafifçe ezilir
const bogumGir = (H, L, K, i) => {
  let g = -1;
  for (const u of i < 2 ? [0.35, 0.7, 1] : [0.5, 1]) g = Math.max(g, girme(H, _p.lerpVectors(L[i], L[i + 1], u).clone(), K[i].r));
  return g;
};
/** Dört parmağı karşı ele değene kadar kapatır. en: boğumların en çok kapanışı */
function kapat(E, H, en, ara) {
  let once = null;
  PARMAK.slice(0, 4).forEach((ad, no) => {
    const K = E.parmak[ad];
    // açık duran parmaklar toplanır: doğrultu el eksenine yaklaşır
    K.forEach((k) => k.q.copy(k.q0));
    const L0 = diz(K), d = L0[1].clone().sub(L0[0]).normalize(), yan = Math.atan2(d.dot(E.t), d.dot(E.f));
    const eks = new V3().crossVectors(E.f, E.n).normalize(); // bu eksende artı açı avuca kapatır
    const top = new Q().setFromAxisAngle(new V3().crossVectors(E.f, E.t).normalize(), -yan * 0.85);
    const a = [-0.25, 0, 0], son = (en ?? [1, 1, 1]).map((x, i) => x * (1 + (i < 2 ? 0.05 * no : 0))), dur = [false, false, false], hiz = [1, 1.15, 0.7];
    const kur = () => {
      const w = new Q();
      for (let i = 0; i < 3; i++) {
        // eksen el yerelinde; üst boğumların dönüşüyle o boğumun kendi yereline taşınır
        const y = i ? eks.clone().applyQuaternion(_q.copy(w).invert()) : eks;
        K[i].q.copy(K[i].q0);
        if (!i) K[i].q.premultiply(top);
        K[i].q.premultiply(_q.setFromAxisAngle(y, a[i]));
        w.multiply(K[i].q);
      }
      return diz(K);
    };
    if (ara) {
      // çatalda sıkışan el: en rahat, karşı deriye değen ama girmeyen kapanış aranır (yan parmakla uyumlu)
      let en2 = 1e9, iyi = a;
      for (let x = -0.45; x < 1.1; x += 0.15)
        for (let y = 0.1; y < 1.45; y += 0.15)
          for (const z of [0.25, 0.6]) {
            (a[0] = x), (a[1] = y), (a[2] = z);
            const L = kur();
            let m = Math.abs(x - 0.35) * 0.05 + Math.abs(y - 0.8) * 0.05 + (once ? Math.abs(x - once[0]) * 0.12 + Math.abs(y - once[1]) * 0.1 : 0);
            for (let i = 0; i < 3 && m < en2; i++) {
              const g = bogumGir(H, L, K, i);
              m += Math.max(0, g - PAY) * (i ? 70 : 40) + Math.max(0, -g) * 4;
            }
            if (m < en2) (en2 = m), (iyi = [...a]);
          }
      iyi.forEach((x, i) => (a[i] = x));
      kur();
      once = iyi;
      E.aci = { ...E.aci, [ad]: iyi.map((x) => +x.toFixed(2)) };
      return;
    }
    let L = kur();
    for (let n = 0; n < 14 && bogumGir(H, L, K, 0) > PAY; n++) (a[0] -= 0.05), (L = kur());
    for (let n = 0; n < 60 && !dur.every(Boolean); n++)
      for (let i = 0; i < 3; i++) {
        if (dur[i]) continue;
        const e = a[i];
        a[i] = Math.min(son[i], a[i] + 0.045 * hiz[i]);
        L = kur();
        let c = -1;
        for (let j = i; j < 3; j++) {
          const g = bogumGir(H, L, K, j);
          if (g > PAY) c = Math.max(c, j);
        }
        if (c >= 0) {
          a[i] = e;
          // değen boğumun gerisindekiler durur; öndekiler sarmayı sürdürür
          for (let j = 0; j <= Math.min(i, c); j++) dur[j] = true;
          if (c > i && a[c] < 0.1) dur[i] = true;
          else if (c > i) dur[i] = true;
        } else if (a[i] >= son[i]) dur[i] = true;
      }
    kur();
    E.aci = { ...E.aci, [ad]: a.map((x) => +x.toFixed(2)) };
  });
}
/** b'nin parmak derisi a'nın elini delip sırtından çıkmasın: çıkan parmak orta ve uç boğumundan biraz daha kapanır, avucun içinde kalır */
function sirtAcik(A, B, q, p) {
  const S = new Map(), v = new V3(), eks = new V3().crossVectors(B.f, B.n).normalize(), k0 = (x) => Math.round(x / 0.006);
  for (const x of A.P) { const z = x.dot(A.n), f = k0(x.dot(A.f)), t = k0(x.dot(A.t)); if (z < 0.004) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
      const k = (f + i) * 1000 + t + j, e = S.get(k), oz = !i && !j; // kendi gözü en derin noktayı, boş komşu en yakınını alır
      if (oz) S.set(k, [e?.[1] ? Math.min(e[0], z) : z, 1]);
      else if (!e?.[1]) S.set(k, [Math.max(e?.[0] ?? -1, z), 0]);
    }
  }
  for (const ad of PARMAK.slice(0, 4)) {
    const K = B.parmak[ad];
    for (let n = 0; n < 14; n++) {
      const L = diz(K), w = new Q();
      let en = 1;
      for (let i = 0; i < 3; i++) {
        w.multiply(K[i].q);
        for (const d of B.D[K[i].ad] ?? []) {
          v.copy(d).applyQuaternion(w).add(L[i]).applyQuaternion(q).add(p);
          const s = S.get(k0(v.dot(A.f)) * 1000 + k0(v.dot(A.t)));
          if (s) en = Math.min(en, v.dot(A.n) - s[0]);
        }
      }
      if (en > 0.0035) break;
      w.copy(K[0].q);
      for (const i of [1, 2]) {
        const y = eks.clone().applyQuaternion(_q.copy(w).invert());
        w.multiply(K[i].q);
        K[i].q.premultiply(_q.setFromAxisAngle(y, i > 1 ? 0.12 : 0.06));
      }
    }
  }
}
/** Baş parmak: hedefe (el yerelinde) yatar, karşı elin derisine değer, içine girmez */
function basParmak(E, H, hedef, agir) {
  const K = E.parmak.thumb;
  K.forEach((k) => k.q.copy(k.q0));
  const L0 = diz(K), d = L0[2].clone().sub(L0[0]).normalize(), y2 = new V3().crossVectors(d, E.n).normalize();
  let en = 1e9, iyi = null;
  const bir = new Q(), iki = new Q();
  for (let a = -1.2; a <= 1.21; a += 0.15)
    for (let b = -0.9; b <= 1.21; b += 0.15)
      for (let c = 0; c <= 1.01; c += 0.25) {
        K[0].q.copy(K[0].q0).premultiply(bir.setFromAxisAngle(E.n, a)).premultiply(iki.setFromAxisAngle(y2, b));
        const w = K[0].q.clone();
        // ucu hedefe doğru bükülür
        const d1 = K[0].uc.clone().applyQuaternion(w), buk = new V3().crossVectors(d1, hedef.clone().sub(K[0].p)).normalize();
        for (const i of [1, 2]) {
          const e = buk.clone().applyQuaternion(_q.copy(w).invert());
          K[i].q.copy(K[i].q0).premultiply(_q.setFromAxisAngle(e, c * (i === 1 ? 0.8 : 1)));
          w.multiply(K[i].q);
        }
        const L = diz(K);
        let g = 0, bos = 1;
        for (const i of [0, 1, 2]) {
          const z = bogumGir(H, L, K, i);
          if (i) g += Math.max(0, z - PAY);
          else g += Math.max(0, z - 0.004) * 0.5;
          if (i === 2) bos = Math.max(0, -z);
        }
        const m = g * 60 + bos * 2 + L[3].distanceTo(hedef) * agir + (a * a + b * b + c * c * 0.5) * 0.03;
        if (m < en) (en = m), (iyi = K.map((k) => k.q.clone()));
      }
  iyi.forEach((q, i) => K[i].q.copy(q));
}
const KAY = [-0.026, 0.034]; // öbür el: saran avucun köküne doğru, kendi parmakları yönünde (m)
/**
 * a (saran, büyük el) ile b'yi kenetler. capraz: parmak yönleri arasındaki açı. Dönen: b'nin a'ya göre yeri/yönü,
 * değme noktası, ikisinin parmak duruşları. Aynı çift için bir kez çözülür.
 */
export function kenetKur(sa, oa, sb, ob, capraz = 1.35) {
  const olc = (s, o) => s.root.getObjectByName('hand_' + o.y).getWorldScale(_s).x.toFixed(4);
  const an = olc(sa, oa) + oa.y + olc(sb, ob) + ob.y + capraz;
  if (oa.kenet?.an === an && oa.kenet.sb === sb) return oa.kenet;
  const A = elKur(sa, oa), B = elKur(sb, ob);
  if (!A || !B) return null;
  // b'nin a yerelindeki eksenleri: avuçlar bakışır, parmakları a'nın baş parmak çatalına doğru
  const fb = A.f.clone().multiplyScalar(Math.cos(capraz)).addScaledVector(A.t, Math.sin(capraz)), nb = A.n.clone().negate();
  const taban = (f, n) => new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3().crossVectors(f, n), f, n));
  const q = taban(fb, nb).multiply(taban(B.f, B.n).invert());
  const c = A.f.clone().multiplyScalar(A.orta).addScaledVector(A.n, A.kalin);
  const p = c.clone().addScaledVector(A.f, KAY[0]).addScaledVector(fb, KAY[1]).sub(_p.copy(B.f).multiplyScalar(B.orta).addScaledVector(B.n, B.kalin).applyQuaternion(q));
  // avuçların derisi değsin: kaba bir yükseklik haritasında en yakın yer
  const M = {}, h = (x) => Math.round(x.dot(A.f) / 0.009) + ',' + Math.round(x.dot(A.t) / 0.009);
  for (const x of A.P) { const k = h(x), z = x.dot(A.n); if (z > 0) M[k] = Math.max(M[k] ?? -1, z); }
  let ac = -1;
  for (const x of B.P) { const y = x.clone().applyQuaternion(q).add(p), z = M[h(y)]; if (z !== undefined && x.dot(B.n) > 0) ac = Math.max(ac, z - y.dot(A.n)); }
  if (ac > -0.5) p.addScaledVector(A.n, ac - 0.005);
  const qt = q.clone().invert(), pt = p.clone().negate().applyQuaternion(qt);
  kapat(B, engel(A, qt, pt, []), null, true);
  sirtAcik(A, B, q, p);
  kapat(A, engel(B, q, p, ['index', 'middle', 'ring', 'pinky']), [1.35, 1.35, 0.8]);
  // a'nın baş parmağı öbür elin sırtına, işaret parmağının köküne yatar; b'ninki a'nın elinin kenarında gevşek
  const sirt = B.parmak.index[0].p.clone().addScaledVector(B.n, -0.018).addScaledVector(B.t, -0.012).applyQuaternion(q).add(p);
  basParmak(A, engel(B, q, p, ['index', 'middle', 'ring']), sirt, 14);
  basParmak(B, engel(A, qt, pt, ['index', 'middle', 'ring', 'pinky']), B.f.clone().multiplyScalar(B.boy * 0.8).addScaledVector(B.t, 0.038), 3);
  const par = (E) => Object.fromEntries(PARMAK.flatMap((ad) => E.parmak[ad].map((k) => [k.ad, k.q.clone()])));
  const s = A.f.clone().add(fb).normalize();
  return (oa.kenet = { an, sb, q, p, c, ter: new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3().crossVectors(s, A.n), s, A.n)).invert(), isaret: oa.y === 'l' ? 1 : -1, pa: par(A), pb: par(B), aci: [A.aci, B.aci] });
}
const _qa = new Q(), _m4 = new THREE.Matrix4(), _n = new V3(), _x = new V3();
/** Kenetli çifti yerleştirir: O değme noktası, s iki elin ortak yönü, n a'nın avucunun baktığı yön (dünya) */
export function kenetYeri(K, O, s, n, c) {
  _p.copy(s).normalize();
  _n.copy(n).addScaledVector(_p, -n.dot(_p)).normalize();
  c.qa.copy(_qa.setFromRotationMatrix(_m4.makeBasis(_x.crossVectors(_p, _n), _p, _n))).multiply(K.ter);
  c.wa.copy(O).sub(_x.copy(K.c).applyQuaternion(c.qa));
  c.qb.copy(c.qa).multiply(K.q);
  c.wb.copy(K.p).applyQuaternion(c.qa).add(c.wa);
  return c;
}
export const kenetBos = () => ({ qa: new Q(), wa: new V3(), qb: new Q(), wb: new V3() });

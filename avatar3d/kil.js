// Saç ve sakalın ortak araçları: yumuşak geçiş, tohumlu rastgele, ağdan kök örnekleme, saydam kenarlı malzeme.
import * as THREE from 'three';

const V3 = THREE.Vector3;
export const ss = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const rastgele = (tohum) => {
  let s = tohum >>> 0 || 1;
  return () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9), (((s ^ (s >>> 13)) >>> 0) % 1048576) / 1048576);
};

// ---------------- ağdan kök örnekleme ----------------
export function kokler(mesh, idx, bolge, yog, sik, tohum) {
  const g = mesh.geometry, P = g.attributes.position, rnd = rastgele(tohum);
  const a = new V3(), b = new V3(), c = new V3(), n = new V3(), p = new V3();
  const out = [];
  for (let i = 0; i < idx.length; i += 3) {
    a.fromBufferAttribute(P, idx[i]);
    if (!bolge(a)) continue;
    b.fromBufferAttribute(P, idx[i + 1]);
    c.fromBufferAttribute(P, idx[i + 2]);
    n.copy(b).sub(a).cross(p.copy(c).sub(a));
    const alan = n.length() * 0.5e4; // cm²
    let adet = alan * sik;
    adet = Math.floor(adet) + (rnd() < adet % 1 ? 1 : 0);
    for (let k = 0; k < adet; k++) {
      let u = rnd(), v = rnd();
      if (u + v > 1) (u = 1 - u), (v = 1 - v);
      const w = 1 - u - v;
      p.set(0, 0, 0).addScaledVector(a, w).addScaledVector(b, u).addScaledVector(c, v);
      const s = yog(p, i, u, v);
      if (!s || s[0] <= rnd()) continue;
      const en = w > u && w > v ? idx[i] : u > v ? idx[i + 1] : idx[i + 2];
      out.push({ p: p.clone(), i, u, v, w, kose: en, y: s[0], boy: s[1] * (0.72 + 0.5 * rnd()), r: rnd(), r2: rnd(), ek: s[2] });
    }
  }
  // karışık sıra: uzaktan bakınca yalnız ilk N tanesi çizilir, dağılım bozulmaz
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Kenarı seyrelen (alphaToCoverage) malzeme tuvalin saydamlığını delmesin: renk olduğu gibi, saydamlık dolu yazılır */
export function tamOrtu(mt) {
  mt.blending = THREE.CustomBlending;
  mt.blendSrc = THREE.OneFactor;
  mt.blendDst = THREE.ZeroFactor;
  mt.blendSrcAlpha = THREE.OneFactor;
  mt.blendDstAlpha = THREE.OneFactor;
}

// Köşeli yüz hattı: ağdaki kaydırıcıların yapamadığı kemik hatları (çene köşesi, çene altı, elmacık, yanak çukuru, kaş kemeri).
// Yumuşak itmelerle yeni bir şekil anahtarı kurulur; normali de hesaplanır ki ışık yeni hattı göstersin.
import * as THREE from 'three';

// [a, y, z] merkez (cm, bağlama duruşu, a = orta çizgiden uzaklık), [ra, ry, rz] yayılım, [da, dy, dz] itme
const HAT = {
  erkek: [
    [[6.0, 169.0, 5.4], [1.7, 1.2, 2.0], [0.4, -0.12, -0.15]], // çene köşesi
    [[4.9, 165.9, 8.6], [1.7, 1.2, 2.6], [-0.34, 0.12, 0.05]], // köşeden çene ucuna düz iner
    [[3.8, 163.3, 7.6], [2.4, 1.1, 3.2], [-0.5, 0.55, -0.15]], // çene altı içeri: hat keskinleşir
    [[1.7, 164.7, 14.4], [1.0, 1.1, 1.6], [0.24, -0.1, 0.24]], // çene ucu köşeli
    [[0, 164.2, 15.6], [1.6, 1.1, 1.6], [0, -0.32, 0.42]],
    [[6.7, 174.2, 9.6], [1.4, 1.1, 2.0], [0.34, 0.12, 0.32]], // elmacık
    [[5.6, 170.4, 10.6], [1.3, 1.5, 2.2], [-0.46, 0, -0.34]], // yanak çukuru
    [[2.7, 177.9, 15.6], [2.2, 0.8, 1.6], [0, -0.08, 0.24]], // kaş kemeri
    [[7.2, 179.5, 8.5], [1.4, 2.4, 2.6], [-0.22, 0, 0]], // şakak
  ],
  kadin: [
    [[5.2, 139.0, 5.4], [1.8, 1.4, 2.0], [0.18, 0.05, 0]],
    [[4.6, 138.6, 9.0], [1.4, 1.3, 2.2], [-0.24, 0, 0]], // yanaktan çeneye incelir
    [[3.2, 135.0, 6.8], [2.2, 1.0, 3.0], [-0.4, 0.5, -0.1]],
    [[1.2, 136.2, 12.0], [0.9, 0.9, 1.4], [-0.06, -0.08, 0.16]],
    [[0, 135.9, 12.9], [1.3, 1.0, 1.4], [0, -0.22, 0.3]],
    [[6.2, 144.4, 7.6], [1.3, 1.0, 1.8], [0.3, 0.14, 0.3]],
    [[5.2, 141.0, 8.6], [1.2, 1.3, 2.0], [-0.36, 0, -0.26]],
    [[2.4, 148.0, 12.8], [2.0, 0.7, 1.4], [0, 0.04, 0.08]],
  ],
};
/** Şekil anahtarları olan ağa 's_hat+' ve 's_hat-' ekler (yüz bölgesi dışında bir şey oynamaz) */
export function hatEkle(mesh, beden) {
  const g = mesh.geometry, P = g.attributes.position, n = P.count, mp = g.morphAttributes.position;
  if (!mp?.length || mesh.morphTargetDictionary['s_hat+'] !== undefined) return;
  const d = new Float32Array(n * 3), itme = HAT[beden];
  let oynayan = 0;
  for (let i = 0; i < n; i++) {
    const x = P.getX(i) * 100, y = P.getY(i) * 100, z = P.getZ(i) * 100, a = Math.abs(x), s = x < 0 ? -1 : 1;
    if (z < -1) continue;
    let da = 0, dy = 0, dz = 0;
    for (const [c, r, v] of itme) {
      const e = ((a - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2;
      if (e > 9) continue;
      const w = Math.exp(-e * 0.7);
      da += v[0] * w;
      dy += v[1] * w;
      dz += v[2] * w;
    }
    // orta çizgide yana itme sıfırlanır (yüz ortadan yarılmaz)
    da *= Math.min(1, a / 0.8);
    if (Math.abs(da) + Math.abs(dy) + Math.abs(dz) > 1e-4) oynayan++;
    d[i * 3] = s * da * 0.01;
    d[i * 3 + 1] = dy * 0.01;
    d[i * 3 + 2] = dz * 0.01;
  }
  if (!oynayan) return;
  const eksi = d.map((v) => -v);
  mp.push(new THREE.BufferAttribute(d, 3), new THREE.BufferAttribute(eksi, 3));
  if (n > 5000 && g.index) {
    // normaller: dikişteki ikiz köşeler ayrı kalmasın diye fark, konuma göre birleştirilerek hesaplanır
    const N = normalFarki(P, g.index.array, d), bos = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    g.morphAttributes.normal = mp.map((_, i) => (i === mp.length - 2 ? new THREE.BufferAttribute(N, 3) : i === mp.length - 1 ? new THREE.BufferAttribute(N.map((v) => -v), 3) : bos));
  }
  const ad = mesh.morphTargetDictionary, inf = mesh.morphTargetInfluences;
  ad['s_hat+'] = mp.length - 2;
  ad['s_hat-'] = mp.length - 1;
  inf[mp.length - 2] = inf[mp.length - 1] = 0;
}
export function normalFarki(P, ix, d, once) {
  const n = P.count, tek = new Int32Array(n), harita = new Map(), A = P.array, st = P.isInterleavedBufferAttribute;
  const kx = (i) => (st ? P.getX(i) : A[i * 3]) + (once ? once[i * 3] : 0), ky = (i) => (st ? P.getY(i) : A[i * 3 + 1]) + (once ? once[i * 3 + 1] : 0), kz = (i) => (st ? P.getZ(i) : A[i * 3 + 2]) + (once ? once[i * 3 + 2] : 0);
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(kx(i) * 2e4)},${Math.round(ky(i) * 2e4)},${Math.round(kz(i) * 2e4)}`;
    if (!harita.has(k)) harita.set(k, i);
    tek[i] = harita.get(k);
  }
  const hesap = (w) => {
    const N = new Float32Array(n * 3);
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]];
      const ax = kx(a) + d[a * 3] * w, ay = ky(a) + d[a * 3 + 1] * w, az = kz(a) + d[a * 3 + 2] * w;
      const ux = kx(b) + d[b * 3] * w - ax, uy = ky(b) + d[b * 3 + 1] * w - ay, uz = kz(b) + d[b * 3 + 2] * w - az;
      const vx = kx(c) + d[c * 3] * w - ax, vy = ky(c) + d[c * 3 + 1] * w - ay, vz = kz(c) + d[c * 3 + 2] * w - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const i of [tek[a], tek[b], tek[c]]) (N[i * 3] += nx), (N[i * 3 + 1] += ny), (N[i * 3 + 2] += nz);
    }
    for (let i = 0; i < n; i++) if (tek[i] === i) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l; }
    return N;
  };
  const N0 = hesap(0), N1 = hesap(1), out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) out[i * 3 + e] = N1[tek[i] * 3 + e] - N0[tek[i] * 3 + e];
  return out;
}

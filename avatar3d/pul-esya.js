// Kitabın çift pullarında elde duran eşyalar: mağaza poşetleri ve patlamış mısır kovası. Dosyasız, kodla kurulur; yazı ve marka yok.
// Grubun başlangıç noktası elin tuttuğu yerdir (poşette sapın tepesi, kovada gövdenin ortası). birak(): belleği bırakır.
const RENK = [['#C8523F', '#F3E3CC'], ['#2F6F78', '#F0C878'], ['#E9C46A', '#8C3B2E'], ['#F2E6D3', '#C8523F']];
const birakan = (g) => { g.birak = () => g.traverse((m) => { m.geometry?.dispose(); for (const k of [].concat(m.material ?? [])) k.map?.dispose(), k.dispose(); }); return g; };
const kalp = (x, X, Y, r) => { x.beginPath(); x.moveTo(X, Y + r); x.bezierCurveTo(X - r * 1.9, Y - r * 0.1, X - r * 1.05, Y - r * 1.35, X, Y - r * 0.45); x.bezierCurveTo(X + r * 1.05, Y - r * 1.35, X + r * 1.9, Y - r * 0.1, X, Y + r); x.fill(); };
function doku(T, w, h, ciz) { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }

function tekPoset(T, [ana, ikinci], w, h, d, sapBoy) {
  const g = new T.Group(), kagit = doku(T, 256, 320, (x, W, H) => {
    x.fillStyle = ana; x.fillRect(0, 0, W, H); const q = x.createLinearGradient(0, 0, W, 0); q.addColorStop(0, 'rgba(0,0,0,.16)'); q.addColorStop(0.12, 'rgba(255,255,255,.10)'); q.addColorStop(0.55, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(0,0,0,.12)'); x.fillStyle = q; x.fillRect(0, 0, W, H);
    x.fillStyle = ikinci; x.fillRect(0, H * 0.1, W, H * 0.018); x.fillRect(0, H * 0.885, W, H * 0.018); kalp(x, W / 2, H * 0.5, W * 0.13); x.fillStyle = 'rgba(0,0,0,.10)'; x.fillRect(0, 0, W, 4);
  });
  const on = new T.MeshStandardMaterial({ map: kagit, roughness: 0.62 }), yan = new T.MeshStandardMaterial({ color: ana, roughness: 0.7 }), ic = new T.MeshStandardMaterial({ color: '#2A211B', roughness: 1 });
  const geo = new T.BoxGeometry(w, h, d, 6, 8, 2), P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) { const u = P.getY(i) / h + 0.5, x = P.getX(i) / w; P.setX(i, P.getX(i) * (0.94 + 0.06 * u)); P.setZ(i, P.getZ(i) * (1 - 0.34 * u) + Math.sign(P.getZ(i)) * 0.010 * Math.sin(Math.PI * (x + 0.5)) * Math.sin(Math.PI * u)); } // kâğıt ortadan kabarık, ağzı dar
  geo.computeVertexNormals(); const kutu = new T.Mesh(geo, [yan, yan, ic, yan, on, on]); kutu.position.y = -sapBoy - h / 2; g.add(kutu);
  const ip = new T.MeshStandardMaterial({ color: ikinci, roughness: 0.8 });
  for (const s of [-1, 1]) { const z = s * d * 0.33, e = new T.CatmullRomCurve3([[-w * 0.22, -sapBoy - 0.03, z], [-w * 0.20, -sapBoy * 0.55, z * 0.8], [-w * 0.07, -0.006, z * 0.15], [w * 0.07, -0.006, z * 0.15], [w * 0.20, -sapBoy * 0.55, z * 0.8], [w * 0.22, -sapBoy - 0.03, z]].map((v) => new T.Vector3(...v))); g.add(new T.Mesh(new T.TubeGeometry(e, 24, 0.0042, 6), ip)); }
  const ince = new T.MeshStandardMaterial({ color: '#FBF4E8', roughness: 0.95, side: T.DoubleSide, flatShading: true }); // ağzından taşan ince kâğıt
  for (let i = 0; i < 5; i++) { const k = new T.Mesh(new T.ConeGeometry(0.030, 0.052, 7, 1, true), ince); k.position.set((i - 2) * w * 0.17, -sapBoy + 0.004 + 0.012 * (i % 2), (i % 2 ? 1 : -1) * d * 0.1); k.rotation.set(0.25 * (i % 2 ? 1 : -1), i, 0.3 * (i - 2) * 0.5 + Math.PI); g.add(k); }
  return g;
}
/** Bir elde iki poşet; sira: kişiye göre renkler */
export function poset(T, sira) {
  const g = new T.Group(), a = tekPoset(T, RENK[sira * 2], 0.25, 0.31, 0.105, 0.155), b = tekPoset(T, RENK[sira * 2 + 1], 0.19, 0.235, 0.085, 0.12);
  a.rotation.y = -0.22; a.position.z = -0.028; b.rotation.y = 0.35; b.position.set(0, -0.004, 0.052); g.add(a, b); return birakan(g);
}
/** Çizgili kova, tepeleme mısır */
export function misirKovasi(T) {
  const g = new T.Group(), R = 0.082, r = 0.060, h = 0.165;
  const cizgi = doku(T, 512, 128, (x, W, H) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#F6EBDA' : '#C5283A'; x.fillRect((i * W) / 16, 0, W / 16 + 1, H); } x.fillStyle = '#E0B062'; x.fillRect(0, 0, W, 5); });
  const kova = new T.Mesh(new T.CylinderGeometry(R, r, h, 40, 1, true), new T.MeshStandardMaterial({ map: cizgi, roughness: 0.5, side: T.DoubleSide })); g.add(kova);
  const tane = new T.IcosahedronGeometry(0.0165, 2), P = tane.attributes.position, v = new T.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = v.clone().normalize(), s = 1 + 0.34 * Math.sin(n.x * 5.1 + 1) * Math.sin(n.y * 4.7 + 2) * Math.sin(n.z * 5.3); P.setXYZ(i, v.x * s, v.y * s, v.z * s); } tane.computeVertexNormals();
  const N = 110, m = new T.InstancedMesh(tane, new T.MeshStandardMaterial({ color: '#FFF3D0', roughness: 0.75 }), N), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color(); let z = 7; const rast = () => (z = (z * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) { const a = i * 2.39996, k = Math.sqrt((i + 0.5) / N) * (R - 0.008), y = h / 2 - 0.012 + 0.052 * Math.sqrt(Math.max(0, 1 - (k / R) ** 2)) + 0.010 * rast(); q.setFromEuler(e.set(rast() * 6, rast() * 6, rast() * 6)); const s = 0.85 + 0.4 * rast(); M.compose(v.set(k * Math.cos(a), y, k * Math.sin(a)), q, new T.Vector3(s, s, s)); m.setMatrixAt(i, M); m.setColorAt(i, c.set(rast() < 0.3 ? '#FFD98A' : '#FFF6DF')); }
  m.frustumCulled = false; g.add(m); return birakan(g);
}

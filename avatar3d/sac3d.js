// Saçın ölçüleri ve tarama yolları: kafa ve gövde haritası, kadın saçı biçimleri. Çizim bakim.js ve tel.js'te.
import * as THREE from 'three';
import { kokler, rastgele, ss } from './kil.js';

const V3 = THREE.Vector3;
// Kadın saçları: boy (cm), kat = boy farkı (katmanlı kesim), ayrim = ayrımın yeri (cm), percem = kahkül,
// dalga = [genlik cm, dalga boyu cm, nereden başlar], topla = tepede/ensede toplanan, orgu = örgü
// salon = yeni kuşak kesim (salonTara): uc = en uzun ucun yeri (kafa merkezinden cm), kat = kısa katmanın payı, cerceve = yüzün
// yanındaki en kısa tutamın ucu, kivrik = uçların dönüşü (+ dışa, - içe)
export const KADIN = {
  sac__katlikahkul: { salon: 1, boy: 36, uc: -30, kat: 0.16, cerceve: -16, ayrim: 1.3, hacim: 1.35, dalga: [0.75, 15, 0.22], kivrik: 1, kivBoy: 9, onEsik: -2.8, percem: { tur: 'seyrek', en: 5.6, orta: 0.3, yan: -5, us: 1.2, sik: 0.13, yanSik: 0.42, cok: 1, oyna: 1.7, basla: 1.5, acil: 1.25, kalin: 0.07, derin: 6, kalk: 0.12 } },
  sac__kelebekfon: { salon: 1, boy: 38, uc: -32, kat: 0.52, cerceve: -8, ayrim: 0, hacim: 2.1, dalga: [0.9, 17, 0.2], kivrik: 1.2, kivBoy: 9, onEsik: -2.8, percem: { tur: 'seyrek', en: 5.4, orta: -5, yan: -11, us: 0.9, sik: 0.3, basla: 5.6, acil: 0.55, yay: 0.62, kabar: 1.5, kalin: 0.09, oyna: 2 } },
  sac__lob: { salon: 1, boy: 24, uc: -20.5, kat: 0.08, ayrim: 1.8, hacim: 1.15, dalga: [0.3, 16, 0.3], kivrik: -0.25, kivBoy: 5, onEsik: -1.5, onKisa: -1, uchiza: 1.2, yay: 6 },
  sac__yumusakshag: { salon: 1, boy: 28, uc: -24, kat: 0.62, cerceve: -5, ayrim: 0.4, hacim: 1.9, dalga: [0.75, 10, 0.2], kivrik: 0.7, kivBoy: 6, dagin: 0.3, onEsik: -2.5, ucusan: 700, percem: { tur: 'seyrek', en: 5.6, orta: 1.4, yan: -7.5, us: 1.1, sik: 0.24, basla: 1, kalin: 0.065, oyna: 3.4 } },
  sac__ipekuzun: { salon: 1, boy: 42, uc: -36, kat: 0.12, cerceve: -20, ayrim: 0, hacim: 0.75, onEsik: -2.6, tutam: 0.35, dagin: 0.06, uchiza: 1.2, ucusan: 220 },
  sac__gevsektopuz: { boy: 36, ayrim: 0.6, hacim: 0.95, topla: { y: -3.2, z: -9.2, ust: 9, r: 3.2 }, yuzTel: 26, ince: 1 },
  sac__uzun: { salon: 1, boy: 42, uc: -35, kat: 0.1, cerceve: -18, ayrim: 2.2, hacim: 1.0, onEsik: -2.6, tutam: 0.4, kivrik: 0.2, dalga: [0.25, 17, 0.4], ucusan: 300 },
  sac__katli: { salon: 1, boy: 38, uc: -31, kat: 0.45, cerceve: -9, ayrim: 0, hacim: 1.7, dalga: [0.6, 15, 0.3], kivrik: 0.8, kivBoy: 7, onEsik: -2.8 },
  sac__duzkatli: { salon: 1, boy: 42, uc: -35, kat: 0.38, cerceve: -8, ayrim: 0, hacim: 1.1, kivrik: 0.35, onEsik: -2.8, tutam: 0.42 },
  sac__perdeli: { salon: 1, boy: 32, uc: -25, kat: 0.22, cerceve: -14, ayrim: 0, hacim: 1.4, dalga: [0.4, 16, 0.4], kivrik: -0.2, onEsik: -2.8, percem: { tur: 'seyrek', en: 5.4, orta: -4, yan: -9, us: 0.9, sik: 0.4, basla: 5.4, acil: 0.55, yay: 0.65, kabar: 1.3, kalin: 0.09, oyna: 1.6 } },
  sac__dalgali: { salon: 1, boy: 42, uc: -33, kat: 0.25, cerceve: -13, ayrim: 2.4, hacim: 2.0, dalga: [1.5, 12.5, 0.12], onEsik: -2.8, tutam: 0.64, kivrik: 0.3 },
  sac__yanadalga: { boy: 44, kat: 0.2, ayrim: 2.4, hacim: 2.0, tutam: 0.62, tek: -1, dalga: [1.8, 13.5, 0.2] },
  sac__bohem: { salon: 1, boy: 40, uc: -32, kat: 0.4, cerceve: -10, ayrim: 1.2, hacim: 1.8, dalga: [1.05, 10.5, 0.15], onEsik: -2.8, tutam: 0.62, dagin: 0.26, duzensiz: 1.4, ucusan: 800 },
  sac__yarimtopuz: { boy: 42, kat: 0.2, ayrim: 0, hacim: 1.1, dalga: [0.6, 13, 0.35], topla: { y: 4.6, z: -8.2, ust: 0.55, r: 2.1 } },
  sac__afro: { boy: 38, kat: 0.35, ayrim: 0.6, hacim: 3.4, dalga: [1.15, 6.4, 0.06], K: 36, sayi: 6500, kalin: 0.6, dagin: 0.6 },
  sac__bukle: { boy: 29, kat: 0.35, ayrim: 1.6, hacim: 2.8, dalga: [0.95, 5.0, 0.05], K: 36, sayi: 6500, kalin: 0.6, tutam: 0.85, dagin: 0.45 },
  sac__kisakut: { salon: 1, boy: 20, uc: -14.5, kat: 0.03, ayrim: 0, hacim: 1.2, kivrik: -0.35, kivBoy: 5, onEsik: -1.5, onKisa: -1, uchiza: 0.7, tutam: 0.35 },
  sac__dalgalibob: { salon: 1, boy: 18, uc: -13, kat: 0.2, ayrim: 2.4, hacim: 1.9, yanHacim: 0.7, dalga: [0.85, 9, 0.12], kivrik: -0.3, kivBoy: 4, onEsik: -1.5, onKisa: -1.2, tutam: 0.62, ucusan: 420 },
  sac__frbob: { salon: 1, boy: 16, uc: -9.5, kat: 0.05, ayrim: 0, hacim: 1.3, kivrik: -0.4, kivBoy: 4, onEsik: -1.5, uchiza: 0.8, tutam: 0.35, percem: { tur: 'kut', en: 5.8, orta: 2, yan: -0.4, us: 3, sik: 0.7, kabar: 1.2, kalin: 0.12, oyna: 0.8 } },
  sac__kut: { salon: 1, boy: 22, uc: -17, kat: 0.05, ayrim: 0, hacim: 1.2, kivrik: -0.2, kivBoy: 5, onEsik: -1.5, uchiza: 0.8, tutam: 0.35, percem: { tur: 'kut', en: 5.8, orta: 2, yan: -0.6, us: 3, sik: 0.7, kabar: 1.2, kalin: 0.12, oyna: 0.8 } },
  sac__sleek: { ayrim: 0, hacim: 0.35, topla: { y: -1.2, z: -9.4, ust: 9, r: 3.0 } },
  sac__topuz: { ayrim: null, hacim: 0.5, topla: { y: 8.6, z: -5.2, ust: 9, r: 3.5 } },
  sac__ciftorgu: { ayrim: 0, hacim: 0.55, orgu: 2, orguBoy: 34 },
  sac__orgu: { ayrim: 3, hacim: 0.6, orgu: 1, orguBoy: 38, tek: -1 },
};
// Kafanın gerçek biçimi: merkezden her yöne yüzey uzaklığı (cm). Kulak sayılmaz, saç kulağın üstüne yatar.
const EN_A = 36, BOY_A = 18;
const haritalar = new WeakMap();
const sakla = (beden, ad, f) => {
  const h = haritalar.get(beden) ?? {};
  haritalar.set(beden, h);
  return (h[ad] ??= f());
};
function kafaHarita(beden, M, R) {
  let bastepe = 0;
  const P = beden.geometry.attributes.position, top = new Float32Array(EN_A * BOY_A), say = new Float32Array(EN_A * BOY_A), v = new V3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).multiplyScalar(100).sub(M);
    bastepe = Math.max(bastepe, v.y);
    if (v.y < -13 || v.length() > 14.5 || Math.abs(v.x) > 9.5) continue;
    const l = v.length(), el = Math.hypot(v.x / R.x, v.y / R.y, v.z / R.z);
    if (el < 0.6 || (el > 1.02 && Math.abs(v.x) > 6.6 && v.z < 2.5 && v.z > -5)) continue;
    const a = ((Math.atan2(v.x, v.z) / (2 * Math.PI) + 1) % 1) * EN_A, b = (Math.acos(v.y / l) / Math.PI) * (BOY_A - 1);
    for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
      const y = Math.round(b) + j, x = (Math.round(a) + k + EN_A) % EN_A;
      if (y < 0 || y >= BOY_A) continue;
      const w = Math.exp(-((y - b) ** 2 + (Math.round(a) + k - a) ** 2) * 1.6);
      top[y * EN_A + x] += l * w;
      say[y * EN_A + x] += w;
    }
  }
  for (let y = 0; y < BOY_A; y++) for (let x = 0; x < EN_A; x++) {
    const i = y * EN_A + x;
    if (say[i] > 0.02) top[i] /= say[i];
    else top[i] = y > 3 ? top[i - EN_A] : bastepe;
  }
  let tepe = 0;
  for (let x = 0; x < EN_A; x++) tepe += top[EN_A + x] / EN_A;
  top.fill(tepe, 0, EN_A);
  return (d) => {
    const l = d.length() || 1, a = ((Math.atan2(d.x, d.z) / (2 * Math.PI) + 1) % 1) * EN_A, b = (Math.acos(Math.max(-1, Math.min(1, d.y / l))) / Math.PI) * (BOY_A - 1);
    const x = Math.floor(a), y = Math.min(BOY_A - 2, Math.floor(b)), f = a - x, g = b - y, t = (i, j) => top[j * EN_A + (i % EN_A)];
    return (t(x, y) * (1 - f) + t(x + 1, y) * f) * (1 - g) + (t(x, y + 1) * (1 - f) + t(x + 1, y + 1) * f) * g;
  };
}

// Boyun, omuz ve göğsün çevresi: yükseklik x açı → eksenden uzaklık (cm). Uzun saç omuza ve sırta yaslanır, içine girmez.
const GA = 24, GY = 30, GAD = 2, GX = 33;
function govdeHarita(beden, M) {
  const P = beden.geometry.attributes.position, ix = beden.userData.idx0 ?? beden.geometry.index.array;
  const zt = new Float32Array(GY), zn = new Float32Array(GY), r = new Float32Array(GY * GA), zo = new Float32Array(GY * GX).fill(-99), za = new Float32Array(GY * GX).fill(99), ust = M.y - 9;
  const v = new V3(), w = new V3(), u = new V3(), hep = [];
  for (let i = 0; i < ix.length; i += 3) {
    v.fromBufferAttribute(P, ix[i]);
    if (v.y * 100 > ust + 2 || v.y * 100 < ust - GY * GAD || Math.abs(v.x) > 0.24) continue;
    w.fromBufferAttribute(P, ix[i + 1]);
    u.fromBufferAttribute(P, ix[i + 2]);
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [0.5, 0], [0, 0.5], [0.5, 0.5], [0.33, 0.33]]) hep.push((v.x * (1 - a - b) + w.x * a + u.x * b) * 100, (v.y * (1 - a - b) + w.y * a + u.y * b) * 100, (v.z * (1 - a - b) + w.z * a + u.z * b) * 100);
  }
  const kat = (y) => Math.min(GY - 1, Math.max(0, Math.round((ust - y) / GAD)));
  for (let i = 0; i < hep.length; i += 3) if (Math.abs(hep[i]) < 7) (zt[kat(hep[i + 1])] += hep[i + 2]), zn[kat(hep[i + 1])]++;
  for (let y = 0; y < GY; y++) zt[y] = zn[y] ? zt[y] / zn[y] : y ? zt[y - 1] : 0;
  for (let i = 0; i < hep.length; i += 3) {
    const y = kat(hep[i + 1]), z = hep[i + 2] - zt[y], a = Math.round(((Math.atan2(hep[i], z) / (2 * Math.PI) + 1) % 1) * GA) % GA, l = Math.hypot(hep[i], z);
    if (l > r[y * GA + a]) r[y * GA + a] = l;
    const x = Math.round(hep[i]) + 16;
    if (x >= 0 && x < GX) (zo[y * GX + x] = Math.max(zo[y * GX + x], hep[i + 2])), (za[y * GX + x] = Math.min(za[y * GX + x], hep[i + 2]));
  }
  // omzun üstünden aşağı inen saç: her sütunda yüzey yukarıdan aşağı açılır, boşluk komşudan dolar
  for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) {
    const i = y * GX + x;
    if (zo[i] < -90) (zo[i] = y ? Math.max(zt[y], zo[i - GX] - 1) : zt[y]), (za[i] = y ? Math.min(zt[y], za[i - GX] + 1) : zt[y]);
  }
  for (let y = 1; y < GY; y++) for (let a = 0; a < GA; a++) r[y * GA + a] = Math.max(r[y * GA + a], r[(y - 1) * GA + a] * 0.93);
  const yuzey = (m, p) => {
    const f = Math.min(GY - 1.001, Math.max(0, (ust - p.y) / GAD)), y = Math.floor(f), g = f - y, a = Math.min(GX - 1.001, Math.max(0, p.x + 16)), x = Math.floor(a), h = a - x, t = (i, j) => m[j * GX + i];
    return (t(x, y) * (1 - h) + t(x + 1, y) * h) * (1 - g) + (t(x, y + 1) * (1 - h) + t(x + 1, y + 1) * h) * g;
  };
  const cevre = (p, o) => {
    const f = Math.min(GY - 1.001, Math.max(0, (ust - p.y) / GAD)), y = Math.floor(f), g = f - y, z0 = zt[y] * (1 - g) + zt[y + 1] * g;
    const z = p.z - z0, a = ((Math.atan2(p.x, z) / (2 * Math.PI) + 1) % 1) * GA, x = Math.floor(a), h = a - x, t = (i, j) => r[j * GA + (i % GA)];
    o.z0 = z0;
    o.l = Math.hypot(p.x, z);
    o.r = (t(x, y) * (1 - h) + t(x + 1, y) * h) * (1 - g) + (t(x, y + 1) * (1 - h) + t(x + 1, y + 1) * h) * g;
    return o;
  };
  return { cevre, on: (p) => yuzey(zo, p), arka: (p) => yuzey(za, p) };
}

const D = new V3(), N = new V3(), T = new V3(), Q = new V3();
/** Giysinin gövdeden ne kadar taştığı (önde, arkada, m): uzun saç kabanın ve atkının içinden geçmez, üstüne yatar. Dokunun üçüncü kanalı ön/arka sınırı */
export const GIYSI = { en: GX, boy: GY };
export function giysiPayi(veri, beden, M, giysiler, atki) { // atkı kalın bir halkadır: payı daha büyük, saç biraz da üstünde durur
  const EN = atki ? 7 : 5, UST = atki ? 0.2 : 0;
  const g0 = sakla(beden, 'govde', () => govdeHarita(beden, M)), hs = giysiler.map((m) => sakla(m, 'govde', () => govdeHarita(m, M))), p = new V3(), ham = new Float32Array(GX * GY * 2);
  for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) {
    p.set(Math.min(15.99, x - 16), M.y - 9 - y * GAD, 0);
    const o = g0.on(p), a = g0.arka(p), i = (y * GX + x) * 2;
    for (const h of hs) (ham[i] = Math.max(ham[i], Math.min(EN, h.on(p) - o + UST))), (ham[i + 1] = Math.max(ham[i + 1], Math.min(EN, a - h.arka(p) + UST)));
    veri[(y * GX + x) * 4 + 2] = (o + a) * 0.005;
  }
  for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) for (let e = 0; e < 2; e++) {
    let t = 0, n = 0, en = 0;
    for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const Y = y + j, X = x + k; if (Y >= 0 && Y < GY && X >= 0 && X < GX) { const v = ham[(Y * GX + X) * 2 + e]; t += v; n++; en = Math.max(en, v); } }
    veri[(y * GX + x) * 4 + e] = (0.5 * (t / n) + 0.5 * en) * 0.01;
  }
  veri[3] = +!!atki;
}
/** Ortak ölçüler: kafanın merkezi, yarıçapları, biçim haritaları ve kafa derisindeki kökler */
export function hazirla(kabuk, beden, sayi, tohum, fade, erkek, percem, ayrik) {
  const ALIN = erkek ? 1.5 : 1.75; // kadında alın yetişkin oranında: çizgi biraz aşağıda
  const g0 = kabuk.geometry, at = g0.attributes, idx = kabuk.userData.idx0 ?? g0.index.array;
  g0.computeBoundingBox();
  const bb = g0.boundingBox, ry = 0.094 * ((bb.max.x - bb.min.x) / 0.16);
  const R = new V3(Math.max(bb.max.x, -bb.min.x), ry, (bb.max.z - bb.min.z) / 2).multiplyScalar(100);
  const M = new V3(0, bb.max.y - ry, (bb.max.z + bb.min.z) / 2).multiplyScalar(100);
  const al = (a, i, u, v) => a.getX(idx[i]) * (1 - u - v) + a.getX(idx[i + 1]) * u + a.getX(idx[i + 2]) * v;
  const ks = kokler(kabuk, idx, () => true, (p, i, u, v) => {
    const on = ss(M.z, M.z + 4, p.z * 100), alt = ss(M.y - 8.5, M.y - 6, p.y * 100);
    let y = ss(0.03 + 0.3 * (1 - on), 0.4 + 0.35 * (1 - on), al(at._kenar, i, u, v)) * (0.25 + 0.75 * alt) * (0.6 + (erkek ? 1.7 : 1) * ss(M.z + 4.5, M.z + 8, p.z * 100)) * (ayrik != null ? 1 + (erkek ? 0.7 : 1.5) * ss(1.2, 0.2, Math.abs(p.x * 100 - ayrik * ss(-2, 5, p.z * 100 - M.z))) : 1), kisa = 0.35 + 0.65 * alt;
    if (fade) {
      const f = al(at._kok, i, u, v) - (fade[0] - fade[1] * al(at._arka, i, u, v)), yan = Math.min(1, Math.max(0, al(at._yan, i, u, v)));
      y *= 1 - yan * (1 - ss(-0.006, 0.006, f));
      kisa *= 1 - yan * (1 - (0.25 + 0.75 * ss(0, 0.03, f)));
    }
    if (percem && Math.abs(p.x) * 100 < percem.en) y *= 1 + 1.6 * ss(M.z + 1, M.z + 4, p.z * 100);
    return y > 0.02 ? [y / 2.6, kisa, al(at._kenar, i, u, v)] : null;
  }, (sayi * 2.6) / 460, tohum);
  const kafa = sakla(beden, 'kafa', () => kafaHarita(beden, M, R));
  const q = (p, o) => o.set((p.x - M.x) / R.x, (p.y - M.y) / R.y, (p.z - M.z) / R.z).normalize();
  // saç çizgisi kabuktan biraz aşağıda başlar (alın fazla yüksek durmasın), kök deriye oturur
  for (const k of ks) {
    const p = k.c = k.p.clone().multiplyScalar(100);
    q(p, Q);
    p.sub(M);
    p.y -= ALIN * ss(0.25, 0.75, Q.z) * ss(0.3, 0.6, Q.y);
    p.multiplyScalar((kafa(p) + 0.05) / p.length()).add(M);
    k.kat = Math.pow(k.r2, 0.7);
    k.boyK = 0.45 + 0.55 * Math.min(1, k.boy);
  }
  if (!erkek) {
    // alın çizgisi pürüzsüz bir yay olsun: köklerin alt sınırı 1, x², x⁴ eğrisine oturtulur
    const alt = new Map();
    for (const k of ks) if (k.c.z > M.z + 3 && k.c.y > M.y + 1 && Math.abs(k.c.x) < 5.6) { const i = Math.round(k.c.x / 0.5); (alt.get(i) ?? alt.set(i, []).get(i)).push(k.c.y); }
    const nk = [...alt].filter(([, l]) => l.length > 5).map(([i, l]) => [i * 0.5, l.sort((a, b) => a - b)[Math.floor(l.length * 0.04)]]);
    if (nk.length > 8) {
      const A = [0, 1, 2].map(() => [0, 0, 0, 0]);
      for (const [x, y] of nk) { const u = (x / 5) ** 2, f = [1, u, u * u]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) A[i][j] += f[i] * f[j]; A[i][3] += f[i] * y; } }
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j) { const m = A[j][i] / A[i][i]; for (let e = i; e < 4; e++) A[j][e] -= m * A[i][e]; }
      const c = A.map((r, i) => r[3] / r[i]), s = new Map(nk.map(([x, y]) => [Math.round(x / 0.5), y]));
      for (const k of ks) {
        const p = k.c, a = Math.abs(p.x);
        if (p.z < M.z + 3 || p.y < M.y + 1 || a > 5.5) continue;
        const f = p.x / 0.5, i = Math.floor(f), y0 = s.get(i), y1 = s.get(i + 1);
        if (y0 == null || y1 == null) continue;
        const y = y0 + (y1 - y0) * (f - i), u = (p.x / 5) ** 2;
        p.y += (c[0] + c[1] * u + c[2] * u * u - y) * ss(4, 0.5, p.y - y) * ss(5.5, 4.6, a);
        const en = c[0] + c[1] * u + c[2] * u * u + 0.35 * k.r2;
        if (p.y < en) p.y += (en - p.y) * ss(5.5, 4.6, a);
        p.sub(M);
        p.multiplyScalar((kafa(p) + 0.05) / p.length()).add(M);
      }
    }
  }
  return { ks, R, M, kafa, q };
}
/** Kafanın dışında tut: en az ek kadar yukarıda */
const kafaDisi = (h, p, ek) => {
  p.sub(h.M);
  const l = p.length(), en = h.kafa(p) + ek;
  if (l < en) p.multiplyScalar(en / l);
  p.add(h.M);
};
/** Her tel, kendine en yakın rehber tutama uçta yaklaşır: saç öbek öbek durur */
function tutamla(nok, K, ks, RS, tutam, ayir) {
  for (let j = RS; j < ks.length; j++) {
    const k = ks[j];
    const kacak = k.r > 0.95 ? 0.2 : 1, yak = k.yak;
    if (ayir?.(k)) continue;
    for (let i = 1; i < K; i++) {
      const w = tutam * kacak * Math.pow(i / (K - 1), 1.1) * 0.86, a = (j * K + i) * 3, c = (yak * K + i) * 3;
      for (let e = 0; e < 3; e++) nok[a + e] += (nok[c + e] - nok[a + e]) * w;
    }
  }
}
function rehberBul(ks, RS, ayrim) {
  for (let j = RS; j < ks.length; j++) {
    const k = ks[j];
    let en = 1e9;
    for (let r = 0; r < RS; r++) {
      const o = ks[r], e = (k.c.x - o.c.x) ** 2 + (k.c.y - o.c.y) ** 2 + (k.c.z - o.c.z) ** 2 + (ayrim != null && (k.c.x - ayrim) * (o.c.x - ayrim) < 0 ? 400 : 0);
      if (e < en) (en = e), (k.yak = r);
    }
  }
}

const W0 = new V3();
function esitBol(yol, K) { // eşit aralıklı K nokta
  const n = yol.length / 3, bo = new Float32Array(n), out = [];
  for (let i = 1; i < n; i++) bo[i] = bo[i - 1] + Math.hypot(yol[i * 3] - yol[i * 3 - 3], yol[i * 3 + 1] - yol[i * 3 - 2], yol[i * 3 + 2] - yol[i * 3 - 1]);
  for (let i = 0, a = 0; i < K; i++) {
    const l = (bo[n - 1] * i) / (K - 1);
    while (a < n - 2 && bo[a + 1] < l) a++;
    const f = Math.min(1, (l - bo[a]) / Math.max(1e-4, bo[a + 1] - bo[a]));
    for (let e = 0; e < 3; e++) out.push(yol[a * 3 + e] * (1 - f) + yol[a * 3 + 3 + e] * f);
  }
  return [out, bo[n - 1]];
}
// kahkül: ortada kaşın üstünde biter, yana doğru uzar ve elmacığa, çeneye süzülür
function kahkulYol(h, pc, ay, p0, kr, r2, r4) {
  const { M } = h, w = W0;
  const x0 = p0.x, y0 = p0.y, ox = x0 - ay * 0.5, u = Math.min(1, Math.abs(ox) / pc.en), uu = Math.pow(u, pc.us ?? 1.5), sg = ox < 0 ? -1 : 1, yol = [x0, y0, p0.z], n = 16;
  const ye = M.y + pc.orta + (pc.yan - pc.orta) * uu + (r4 - 0.5) * (pc.oyna ?? 3.2) * (pc.tur === 'kut' ? 1 : 1 + 2.4 * uu * uu), xe = pc.tur === 'kut' ? x0 * 1.12 + (kr - 0.5) * 0.7 : sg * Math.min(7.6, (pc.basla ?? 0.4) + (pc.acil ?? 1.1) * Math.abs(ox) + 2.4 * uu) + (kr - 0.5) * 1.1;
  const goz = M.y + 0.9, son = pc.tur !== 'kut' && Math.abs(xe) < 5 ? Math.max(ye, goz + 0.55 + 0.9 * r4) : ye; // gözün önüne inen tel yok: ya kaşın üstünde biter ya şakaktan geçer
  let z = p0.z - M.z;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    w.set(x0 + (xe - x0) * Math.pow(t, pc.yay ?? 1.25) + sg * 0.35 * Math.sin(t * 6.3 + kr * 3) * t * u, y0 + (pc.kalk ?? 0.9) * Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - t) + (son - y0) * Math.pow(t, 1.12), 0);
    if (pc.tur !== 'kut') { const kn = 5.4 * ss(goz + 4.6, goz + 0.7, w.y) * ss(goz + 1, goz - 0.2, son); if (Math.abs(w.x) < kn) w.x = sg * kn; }
    // yüzeyin o x, y'deki derinliği birkaç adımda yakınsar
    for (let e = 0; e < 4; e++) { T.set(w.x, w.y - M.y, Math.max(1, z)); const r = h.kafa(T) + 0.3 + 0.75 * ss(0.15, 0.55, t) * ss(M.y - 9, M.y - 4, w.y) + (pc.kabar ?? 0.9) * (0.45 + 0.55 * r2) * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.62)) + 0.5 * uu * ss(0.4, 1, t); z = Math.sqrt(Math.max(4, r * r - T.x * T.x - T.y * T.y)); }
    yol.push(w.x, w.y, M.z + z);
  }
  return yol;
}
/**
 * Yeni kuşak kesimler: her tel kökten ucun yerine kadar yürür (boy değil biçim verilir), sonra K noktaya eşit bölünür.
 * Ön saç yüzün yanından omzun önüne, arka saç sırta iner; arada boşluk kalmaz. Kahkül alnın üstünde kendi eğrisiyle durur.
 */
function salonTara(b, h, K, beden) {
  const { ks, M, R, q } = h, n0 = ks.length, rnd = rastgele(57), gov = sakla(beden, 'govde', () => govdeHarita(beden, M)), dl = b.dalga, pc = b.percem, ay = b.ayrim ?? 0;
  const RS = 420, dagin = b.dagin ?? 0.12, nok = [], ekler = [], p = new V3(), d = new V3(), yan = new V3(), w = new V3(), H = b.hacim;
  rehberBul(ks, RS, b.ayrim);
  const bol = (yol) => esitBol(yol, K), kahkul = (p0, kr, r2, r4) => kahkulYol(h, pc, ay, p0, kr, r2, r4), kah = [];
  for (let j = 0; j < n0; j++) {
    const k = ks[j], g = j < RS ? k : ks[k.yak];
    if (g === k) (k.dag = [(rnd() - 0.5) * dagin, (rnd() - 0.5) * dagin]), (k.kr = rnd()), (k.faz = (k.c.x < ay ? 0 : 1.9) + 1.3 * Math.sin(Math.atan2(Math.abs(k.c.x), k.c.z - M.z) * 3.1) + (rnd() - 0.5) * (b.duzensiz ?? 0.5));
    p.copy(k.c);
    q(p, Q);
    const r3 = rnd(), r4 = rnd(), s = p.x - ay * ss(-2, 5, p.z - M.z) < 0 ? -1 : 1, aci = Math.atan2(Math.abs(p.x), p.z - M.z), yol = [p.x, p.y, p.z];
    k.pr = !!pc && Q.z > 0.45 && Q.y > 0.3 && Math.abs(p.x - ay * 0.5) < pc.en && p.z > M.z + (pc.derin ?? 4.4) - 2.2 * ss(3, 5.5, Math.abs(p.x)) && r3 < pc.sik + (pc.yanSik ?? 0.5) * ss(1.5, 5, Math.abs(p.x));
    k.kr0 = k.r;
    k.salon = 1;
    if (k.pr) {
      const [o1, L1] = bol(kahkul(p, g.kr, k.r2, r4));
      k.L = L1;
      nok.push(o1);
      // seyrek kahkül ince ince ayrılır: her kökten birkaç tel daha
      for (let c = 0; c < (pc.cok ?? 2); c++) {
        w.set(p.x + (rnd() - 0.5) * 0.9, p.y + (rnd() - 0.5) * 0.5, p.z + (rnd() - 0.5) * 0.9).sub(M);
        w.multiplyScalar((h.kafa(w) + 0.05) / w.length()).add(M);
        const [o2, L2] = bol(kahkul(w.clone(), g.kr * 0.5 + rnd() * 0.5, rnd(), rnd()));
        kah.push({ yol: o2, kose: k.kose, kat: 0.7, r: rnd(), L: L2, pr: true, inc: 0.2 });
      }
      continue;
    }
    // önden mi arkadan mı ineceği, kafadan ayrıldığı yere göre kesinleşir: saç omzun üstünden çapraz geçmez
    let one = b.arkaya ? false : g.c.z > M.z + (b.onEsik ?? -1.5) && k.r > 0.12, kesin = false, orta = false;
    const ong = ss(1.35, 0.5, aci) * ss(0.05, 0.4, Q.y);
    const lay = (b.kat ?? 0) * (0.15 + 0.85 * g.kr) * ss(-0.35, 0.6, Q.y);
    let ye = b.uc * (1 - lay) + (r4 - 0.5) * (b.uchiza ?? 1.6);
    if (b.cerceve) ye = Math.max(ye, b.cerceve + (b.uc - b.cerceve) * Math.min(1, 1.15 - ong + 0.7 * (g.kr - 0.35) + 0.1 * r4));
    if (one) ye += (b.onKisa ?? 0) * ss(M.z - 2, M.z + 4, k.c.z); // önde uzun duran bob: eksi
    const xh = s * ((b.ic ?? 5.1) + (b.yay ?? 8) * ss(6.5, -1.5, k.c.z - M.z) + 1.5 * (r4 - 0.5) + 0.9 * (g.kr - 0.5)), ax = 0.8;
    const ust = ss(M.y + 5.5, M.y + 8, k.c.y); // tepede kökler yatık: ayrımda açıklık kalmaz
    let sy = 0;
    for (let i = 0; i < 110; i++) {
      if (!kesin && p.y < M.y - 3.5) (kesin = true), (one = !b.arkaya && k.r > 0.1 && p.z > M.z - 2.2 + 1.6 * (g.kr - 0.5)), (orta = !b.arkaya && b.uc < -13.5 && r3 < 0.93 && Math.abs(p.z - M.z + 1.5) < 4.2) && ((one = false), (ye = b.uc < -24 ? Math.max(ye, -24 - 5 * r4) : ye)); // orta: önle arka ayrılırken boynun yanı açılmasın, bu teller dimdik omza iner, ucu omuzda kaybolur
      q(p, Q);
      N.set(Q.x / R.x, Q.y / R.y, Q.z / R.z).normalize();
      const bas = ss(M.y - 6, M.y + 0.5, p.y), yy = ss(0.12, 0.72, Math.abs(Q.x)), oa = ss(0.2, 0.6, Q.z);
      const ek = 0.18 + H * (0.22 + 0.78 * k.kat) * Math.min(1, 0.3 - 0.2 * ust + sy / 2.6) * (0.3 + 0.7 * ss(0.05, 0.75, Q.y)) + (b.yanHacim ?? 0) * ss(0.5, -0.4, Q.y) * k.kat * ss(0.2, 0.6, Math.abs(Q.x));
      D.set((s * oa + Q.x * 1.1 * (1 - oa)) * (1 - 0.96 * yy), -0.34 - 1.6 * yy, (-0.3 * ss(-0.2, 0.5, Q.z) - 1.1 * ss(0.45, -0.3, Q.z) * (1 - yy)) * (one ? 0.35 : 1) + 0.55 * ss(1.15, 0.6, aci) * ss(1.5, 5, sy) * ss(0.2, 0.6, Math.abs(Q.x)));
      const ge = 1 - ss(0.4, 3.4, sy);
      if (ge > 0) T.set(s * 0.5, 0.75, -0.9).multiplyScalar(1.5 * ge * ss(0.35, 0.7, Q.z) * ss(0.3, 0.55, Q.y)), D.add(T);
      D.x += g.dag[0];
      D.z += g.dag[1];
      if (bas > 0) D.addScaledVector(N, -D.dot(N) * bas);
      D.normalize();
      // ayrımda kökler hafif kalkar
      D.addScaledVector(N, 0.42 * (1 - 0.85 * ust) * Math.min(1.3, H) * Math.max(0, 1 - sy / 3) * (0.3 + 0.7 * k.kat));
      T.set(((one ? xh : orta ? Math.sign(p.x) * (6.9 + 1.6 * k.kat) : Math.max(-8.8, Math.min(8.8, p.x * 0.94))) - p.x) * 0.085, -1, one ? 0.03 : orta ? 0.02 : -0.08);
      D.lerp(T, 1 - bas).normalize();
      if (!i) d.copy(D);
      else d.lerp(D, 0.42).normalize();
      p.addScaledVector(d, ax);
      sy += ax;
      if (p.y > M.y - 13) kafaDisi(h, p, (0.2 + (ek - 0.2) * (0.55 + 0.45 * bas)) * ss(M.y - 13, M.y - 9, p.y) + 0.1);
      if (bas > 0) {
        T.copy(p).sub(M);
        const l = T.length(), en = h.kafa(T) + ek + 0.35;
        if (l > en) p.copy(T.multiplyScalar(1 - (1 - en / l) * (0.55 + 0.4 * ss(M.y + 5, M.y + 7.5, k.c.y)) * ss(-0.3, 0.2, Q.y)).add(M));
      }
      if (!orta && p.y < M.y - 9) {
        const pay = (b.pay ?? 1.1) + (0.5 + 0.4 * H) * k.kat, z = one ? gov.on(p) + pay : gov.arka(p) - pay;
        if (one ? p.z < z : p.z > z) p.z += (z - p.z) * ss(M.y - 9, M.y - 13, p.y);
      }
      yol.push(p.x, p.y, p.z);
      if (p.y < M.y + ye) break;
    }
    const [o1, L] = bol(yol);
    k.L = L;
    k.onden = one;
    k.orta = orta;
    // yol yumuşar: kafadan boyna, omza geçişte dirsek kalmaz
    for (let c = 0; c < 6; c++) for (let i = 2; i < K - 1; i++) for (let e = 0; e < 3; e++) o1[i * 3 + e] += 0.45 * ((o1[i * 3 - 3 + e] + o1[i * 3 + 3 + e]) * 0.5 - o1[i * 3 + e]);
    // dalga ve uç dönüşü: boy bilindikten sonra
    for (let i = 1; i < K; i++) {
      const t = i / (K - 1), l = t * L;
      w.fromArray(o1, i * 3);
      yan.fromArray(o1, Math.min(K - 1, i + 1) * 3).sub(d.fromArray(o1, (i - 1) * 3)).normalize();
      T.set(w.x, 0, w.z - M.z).normalize();
      d.crossVectors(yan, T).normalize();
      if (dl) {
        const am = dl[0] * ss(dl[2] * L * 0.5, dl[2] * L + 7, l) * (0.7 + 0.6 * g.kr) * ss(M.y + 6, M.y - 2, w.y), f = (l / dl[1]) * 6.283 * (0.95 + 0.1 * g.kr) + g.faz;
        w.addScaledVector(d, Math.sin(f) * am).addScaledVector(T, (Math.cos(f) * 0.6 + 0.45) * am);
      }
      if (b.kivrik && !k.orta) {
        const uz = L - l, e = ss(b.kivBoy ?? 6, 0, uz);
        w.addScaledVector(T, b.kivrik * e * e * 2.2 * (0.6 + 0.8 * g.kr));
        if (k.onden && b.kivrik > 0) w.x += s * b.kivrik * e * e * 1.6;
        w.y += Math.abs(b.kivrik) * e * e * e * 0.9;
      }
      if (w.y > M.y - 13) kafaDisi(h, w, 0.25 * ss(M.y - 13, M.y - 9, w.y));
      w.toArray(o1, i * 3);
    }
    nok.push(o1);
  }
  const n2 = n0 + kah.length, n1 = n2 + (b.ucusan ?? 420), out = new Float32Array(n1 * K * 3);
  nok.forEach((y, j) => out.set(y, j * K * 3));
  kah.forEach((k, j) => (out.set(k.yol, (n0 + j) * K * 3), ekler.push(k)));
  tutamla(out, K, ks, RS, b.tutam ?? 0.5, (k) => k.pr !== ks[k.yak].pr || k.orta !== ks[k.yak].orta || Math.abs(k.L - ks[k.yak].L) > 9);
  for (let j = 0; j < n0; j++) if (ks[j].onden) for (let i = 1; i < K; i++) if (out[(j * K + i) * 3 + 1] < M.y - 10 && Math.abs(out[(j * K + i) * 3]) < 3.8) ks[j].yok = true;
  // yüzün önünden çapraz geçen tek tük tel çizilmez
  for (let j = 0; j < n0; j++) if (!ks[j].pr) for (let i = 2; i < K; i++) { const a = (j * K + i) * 3; if (out[a + 1] < M.y + 3 && out[a + 1] > M.y - 11 && out[a + 2] > M.z + 5 && Math.abs(out[a]) < 4.6) { ks[j].yok = true; break; } }
  // uçuşan ince teller: kütlenin dışında tek tek, ışığı yakalar
  for (let j = n2; j < n1; j++) {
    const kj = Math.floor(rnd() * n0), a = kj * K * 3, o = [(rnd() - 0.5) * 1.6, (rnd() - 0.5) * 0.8, (rnd() - 0.5) * 1.4], f = rnd() * 6, ac = 0.25 + 0.6 * rnd() * rnd(), pr = ks[kj].pr;
    for (let i = 0; i < K; i++) {
      const t = i / (K - 1), m = ss(0, 0.35, t);
      w.fromArray(out, a + i * 3);
      T.copy(w).sub(M);
      if (T.y < -4) T.y = 0;
      T.normalize();
      w.addScaledVector(T, ac * m * (pr ? 0.3 : 1) * (0.7 + 0.5 * Math.sin(f + t * 5)));
      w.x += o[0] * m * (pr ? 0.5 : 1) * Math.sin(f * 2 + t * 4);
      w.y += o[1] * m;
      w.z += o[2] * m * 0.6;
      w.toArray(out, (j * K + i) * 3);
    }
    ekler.push({ kose: ks[kj].kose, kat: 0.8, r: rnd(), L: ks[kj].L, ince: true, yok: ks[kj].yok || pr });
  }
  for (const e of ekler) ks.push({ ...e, r2: rnd() });
  return { nok: out, n: n1 };
}

export function kadinTara(b, h, K, beden) {
  if (b.salon) return salonTara(b, h, K, beden);
  const { ks, R, M, q } = h, n0 = ks.length, rnd = rastgele(41), gov = sakla(beden, 'govde', () => govdeHarita(beden, M)), o = {};
  const RS = 260, dagin = b.dagin ?? 0.14, tutam = b.tutam ?? 0.6, dl = b.dalga;
  rehberBul(ks, RS, b.ayrim);
  const Tp = b.topla ? new V3(0, M.y + b.topla.y, M.z + b.topla.z) : null;
  const orguKok = (s) => new V3(s * (b.orgu === 2 ? 6.4 : 6.2), M.y - 8.6, M.z - 3.4);
  const ekler = []; // topuz ve örgü telleri
  const nok = [];
  const d = new V3(), w = new V3(), yan = new V3();
  for (let j = 0; j < n0; j++) {
    const k = ks[j], p = k.c.clone();
    q(p, Q);
    const g = j < RS ? k : ks[k.yak];
    if (g === k) (k.dag = [(rnd() - 0.5) * dagin, (rnd() - 0.5) * dagin, 0]), (k.faz = b.dalga?.[1] > 7 ? (k.c.x < (b.ayrim ?? 0) ? 0 : 1.9) + 1.3 * Math.sin(Math.atan2(Math.abs(k.c.x), k.c.z - M.z) * 3.1) + (rnd() - 0.5) * 0.3 : rnd() * 6.28), (k.don = rnd() < 0.5 ? -1 : 1), (k.kr = rnd());
    k.kr0 = k.r;
    const ay = b.ayrim ?? 0;
    let s = p.x - ay * ss(-2, 5, p.z - M.z) < 0 ? -1 : 1;
    const on = ss(0.35, 0.62, Q.z) * ss(0.3, 0.5, Q.y);
    const pr = b.percem && on > 0.3 && Math.abs(p.x) < b.percem.en ? b.percem : null;
    k.pr = !!pr;
    // ön tutamlar omzun önünden, gerisi sırttan iner
    const one = b.topla ? false : b.tek ? (b.tek * p.x > 0 && Q.z > -0.35) || (Q.z > 0.35 && b.tek * s > 0) : g.c.z > M.z - 1.2 && k.r > 0.18;
    let hedef = null;
    if (Tp && Q.y > (b.topla.ust > 1 ? -9 : b.topla.ust - 0.25 * ss(0.2, -0.6, Q.z) - 0.8 * ss(-0.1, 0.25, Q.z)) && (b.topla.ust > 1 || Q.z > -0.35) && !pr) hedef = Tp;
    if (b.orgu) hedef = orguKok(b.tek ?? s);
    // boy: uca doğru katman farkı, iç katmanlar daha uzun
    let L = pr ? pr.boy * (pr.tur === 'perde' ? 0.8 + 0.06 * Math.abs(p.x) : 1) * (0.94 + 0.08 * k.r) : (b.boy ?? 0) * (1 - (b.kat ?? 0) * (0.25 + 0.75 * g.kr) * ss(-0.3, 0.7, Q.y)) * (0.96 + 0.06 * k.r);
    // küt kesim: kökün yüksekliği boydan düşülür ki uçlar aynı hizada bitsin
    if (!pr && !hedef && !(b.kat > 0.3)) L -= (M.y + 8 - p.y) * 0.75;
    if (hedef) L = 1.5 * Math.max(3, p.distanceTo(hedef));
    const adim = L / (K - 1), yol = [p.x, p.y, p.z];
    for (let i = 1; i < K; i++) {
      const t = i / (K - 1), sy = t * L;
      q(p, Q);
      N.set(Q.x / R.x, Q.y / R.y, Q.z / R.z).normalize();
      // 1 kafada, 0 serbest düşüşte (saç kulak hizasından sonra dümdüz iner; toplanan saç enseye kadar yapışık)
      const bas = hedef ? ss(M.y - 9.5, M.y - 3.5, p.y) : ss(M.y - 6, M.y + 0.5, p.y);
      let ek = 0.15 + b.hacim * (0.25 + 0.75 * k.kat) * Math.min(1, sy / (3.2 + 3.5 * ss(M.y + 5.5, M.y + 8.5, k.c.y))) * (0.32 + 0.68 * ss(0.1, 0.8, Q.y));
      if (hedef) {
        D.copy(hedef).sub(p);
        const uz = D.length();
        if (uz < 0.9) { p.copy(hedef); yol.push(p.x, p.y, p.z); continue; }
        D.divideScalar(uz);
        // yüzün üstünden geçmesin: önce geriye taranır
        if (hedef.y < M.y + 3) D.lerp(T.set(Q.x * 0.5, 0.25, -1).normalize(), 0.9 * ss(-0.15, 0.35, Q.z));
        // önce geriye taranır, sonra toplandığı yere
        D.addScaledVector(N, -D.dot(N)).normalize();
        if (b.orgu) D.lerp(T.set((b.tek ?? s) * 0.5, -0.4, -0.75), ss(3, 12, uz) * 0.55).normalize();
        ek *= ss(0, 5, uz);
      } else if (pr) {
        if (pr.tur === 'duz') D.set(p.x * 0.02, -1, 0.55);
        else D.set((p.x - ay < 0 ? -1 : 1) * (0.5 + 1.0 * ss(2, 6, sy) * ss(1, 0.6, t)) * (0.1 + 0.9 * ss(8.4, 5.6, Math.abs(p.x))), -1, 0.5 - 0.9 * t); // şakağı geçince yanağın yanından iner, kanat gibi açılmaz
        D.x += g.dag[0] * 0.8;
        ek = 0.35 + 0.9 * k.kat * ss(0, 3, sy);
      } else {
        const yy = ss(0.12, 0.72, Math.abs(Q.x));
        // ayrım yalnız önde: tepeden sonra saç arkaya akar, ortada yarık kalmaz
        const oa = ss(0.2, 0.6, Q.z);
        D.set((s * oa + Q.x * 1.1 * (1 - oa)) * (1 - 0.96 * yy), -0.34 - 1.6 * yy, -0.26 * ss(-0.2, 0.5, Q.z) - 1.1 * ss(0.45, -0.3, Q.z) * (1 - yy));
        if (b.tek) D.set(D.x * (1 - 0.7 * ss(0.2, -0.4, Q.z)) + b.tek * 1.2 * ss(0.1, -0.5, Q.z) * bas, D.y, D.z);
        // alın çizgisindeki kök önce geriye yatar, sonra yana döner: çizgi basamaklanmaz
        const ge = 1 - ss(0.4, 3.2, sy);
        if (ge > 0) T.set(s * 0.45, 0.75, -1).multiplyScalar(1.5 * ge * ss(0.35, 0.7, Q.z) * ss(0.3, 0.55, Q.y)), D.add(T);
        D.x += g.dag[0];
        D.z += g.dag[1];
      }
      if (bas > 0) D.addScaledVector(N, -D.dot(N) * bas);
      D.normalize();
      if (!hedef) {
        D.addScaledVector(N, (0.5 - 0.42 * ss(M.y + 5.5, M.y + 8.5, k.c.y)) * Math.min(1.4, b.hacim) * Math.max(0, 1 - sy / 3.5) * (0.4 + 0.6 * k.kat));
        // boyundan aşağıda serbest düşer; ön tutamlar omzun önünden iner
        const xh = b.tek && one ? b.tek * (5 + 5 * k.kr0) : one ? Math.sign(p.x || s) * (5.6 + 6.4 * k.kr0) : Math.max(-11, Math.min(11, p.x * 0.95));
        T.set((xh - p.x) * 0.09, -1, one ? 0.04 : -0.1);
        D.lerp(T, 1 - bas);
      }
      D.normalize();
      if (i === 1) d.copy(D);
      else d.lerp(D, 0.6).normalize();
      p.addScaledVector(d, adim);
      if (p.y > M.y - 13) kafaDisi(h, p, ek * bas + 0.1);
      if (!hedef && !pr && bas > 0) {
        // kafadan fazla açılmaz: yanlarda yüze yakın iner
        T.copy(p).sub(M);
        const l = T.length(), en = h.kafa(T) + ek + 0.6;
        if (l > en) p.copy(T.multiplyScalar(1 - (1 - en / l) * (0.6 + 0.38 * ss(M.y + 5.5, M.y + 7.5, k.c.y)) * ss(-0.15, 0.25, Q.y)).add(M));
      }
      if (hedef && bas > 0) {
        // toplu saç kafaya yapışık taranır, tepede şişmez
        T.copy(p).sub(M);
        const l = T.length(), en = h.kafa(T) + ek + 0.1, uz = p.distanceTo(hedef);
        if (l > en) p.copy(T.multiplyScalar(1 - (1 - en / l) * bas * ss(2, 6, uz)).add(M));
      }
      if (p.y < M.y - 9 && !hedef) {
        const pay = 1.0 + (0.6 + 0.6 * b.hacim) * k.kat, gec = ss(M.y - 9, M.y - 12, p.y);
        const z = one ? gov.on(p) + pay : gov.arka(p) - pay;
        if (one ? p.z < z : p.z > z) p.z += (z - p.z) * gec;
      }
      // dalga ve bukle: rehberin fazıyla, uca doğru büyür
      w.copy(p);
      if (dl && !hedef && !pr) {
        const am = dl[0] * ss(dl[2] * L * 0.5, dl[2] * L + 6, sy) * (0.8 + 0.4 * g.kr) * (dl[1] > 7 ? 1 - 0.85 * bas : 1), f = (sy / dl[1]) * 6.283 * (dl[1] > 7 ? 0.98 + 0.04 * g.kr : 0.92 + 0.16 * g.kr) + g.faz;
        T.set(p.x, 0, p.z - M.z).normalize();
        yan.crossVectors(d, T).normalize();
        w.addScaledVector(yan, Math.sin(f) * am).addScaledVector(T, (Math.cos(f) * (dl[1] < 7 ? 1 : 0.6) + 0.5) * am * (dl[1] < 7 ? g.don : 1));
      }
      yol.push(w.x, w.y, w.z);
    }
    // toplanan saçın ucu mutlaka düğüme girer
    if (hedef) for (let i = 1; i < K; i++) {
      const w1 = ss(0.55, 1, i / (K - 1));
      [hedef.x, hedef.y, hedef.z].forEach((x, e) => (yol[i * 3 + e] += (x - yol[i * 3 + e]) * w1));
    }
    // boynun ortasına kaçan tek tük tel ve topuzun altında kalan ense kılı çizilmez
    k.onden = one && !hedef && !pr;
    if (Tp && b.topla.ust > 1 && k.c.y < M.y - 6.5) k.yok = true;
    nok.push(yol);
  }
  // topuz: halkanın çevresine sarılan teller
  if (Tp) {
    const r = b.topla.r, eksen = T.copy(Tp).sub(M).normalize().clone(), C = Tp.clone().addScaledVector(eksen, r * 0.42), e1 = new V3(1, 0, 0), e2 = new V3().crossVectors(eksen, e1).normalize();
    e1.crossVectors(e2, eksen);
    for (let j = 0; j < (b.topla.ust > 1 ? 2200 : 1100); j++) {
      const f0 = rnd() * 6.283, a0 = rnd() * 6.283, ic = 0.8 + 0.2 * Math.sqrt(rnd()), bukum = 0.9 + 0.3 * Math.sin(f0 * 3), yol = [];
      for (let i = 0; i < K; i++) {
        const t = i / (K - 1), a = a0 + t * 2.6, f = f0 + t * bukum, rr = r * 0.62 + r * 0.5 * ic * Math.cos(a);
        w.copy(C).addScaledVector(e1, Math.cos(f) * rr).addScaledVector(e2, Math.sin(f) * rr).addScaledVector(eksen, r * 0.55 * ic * Math.sin(a));
        yol.push(w.x, w.y, w.z);
      }
      ekler.push({ yol, kat: ic * 0.9, r: rnd() });
    }
  }
  // gevşek toplu saç: yüzün iki yanına düşen, çeneye süzülen ince teller
  if (b.yuzTel) {
    const pc = { en: 5, orta: -5, yan: -7.6, us: 0.7, basla: 6.5, acil: 0.22, yay: 0.5, kabar: 1.1, oyna: 2.2 }, onde = ks.filter((k) => k.c.z > M.z + 5 && k.c.y > M.y + 3 && Math.abs(k.c.x - (b.ayrim ?? 0)) > 2.4 && Math.abs(k.c.x) < 5);
    for (let j = 0; j < b.yuzTel * 2; j++) {
      const k = onde[Math.floor(rnd() * onde.length)], [yol, L] = esitBol(kahkulYol(h, pc, b.ayrim ?? 0, k.c.clone(), rnd(), rnd(), rnd()), K);
      ekler.push({ yol, kat: 0.8, r: rnd(), L, pr: true, kose: k.kose });
    }
  }
  if (b.orgu) for (const s of b.orgu === 2 ? [-1, 1] : [b.tek]) {
    // örgünün orta çizgisi: ensenin yanından omzun önüne, göğse iner
    const c = [orguKok(s)], y = new V3(s * 0.35, -0.75, 0.6).normalize(), B2 = b.orguBoy, ad = 1;
    for (let i = 1; i <= B2; i++) {
      const p = c[i - 1].clone().addScaledVector(y, ad);
      p.z += Math.max(0, gov.on(p) + 1.9 - p.z) * ss(0, 8, i);
      c.push(p);
      y.lerp(T.set((s * 9.5 - p.x) * 0.08, -1, 0.1), 0.25).normalize();
    }
    const al = (u, out) => { const i = Math.min(B2 - 1, Math.floor(u)); return out.copy(c[i]).lerp(c[i + 1], u - i); };
    for (let j = 0; j < 1700; j++) {
      const kol = Math.floor(rnd() * 3), u0 = rnd() * (B2 - 5), a = rnd() * 6.283, rr = Math.sqrt(rnd()), yol = [];
      for (let i = 0; i < K; i++) {
        const u = Math.min(B2 - 0.01, u0 + (i / (K - 1)) * 6.5), f = (u / 5.4) * 6.283 + (kol * 6.283) / 3, uc = u > B2 - 5 ? 1 : 0;
        const kalin = 1.5 * (1 - 0.35 * (u / B2)) * (uc ? 1 - 0.35 * Math.sin((u - B2 + 5) * 0.63) : 1);
        al(u, w);
        al(Math.min(B2 - 0.01, u + 0.6), d).sub(w).normalize();
        N.set(w.x * 0.05, 0, 1).normalize();
        yan.crossVectors(d, N).normalize();
        const x = Math.sin(f) * kalin * 0.8 * (1 - uc) + Math.cos(a) * rr * kalin * 0.62, z = Math.sin(2 * f) * kalin * 0.42 * (1 - uc) + Math.sin(a) * rr * kalin * 0.5;
        w.addScaledVector(yan, x).addScaledVector(N, z);
        yol.push(w.x, w.y, w.z);
      }
      ekler.push({ yol, kat: 0.35 + 0.65 * rr, r: rnd() });
    }
  }
  const n = n0 + ekler.length, out = new Float32Array(n * K * 3);
  nok.forEach((y, j) => out.set(y, j * K * 3));
  tutamla(out, K, ks, RS, tutam, (k) => k.pr !== ks[k.yak].pr || (k.pr && b.percem.tur === 'duz'));
  // tepede halka halka kabaran tel kalmaz: saç yüzeyinden yukarı taşan noktalar yüzeye iner
  if (!Tp && !b.orgu && !(b.dagin > 0.3)) for (let j = 0; j < n0; j++) for (let i = 1; i < K; i++) {
    T.fromArray(out, (j * K + i) * 3);
    if (T.y < M.y + 6.5) continue;
    const l = T.sub(M).length(), en = h.kafa(T) + 0.3 + b.hacim * (0.5 + 0.12 * ks[j].r);
    if (l > en) T.multiplyScalar(1 - (1 - en / l) * ss(M.y + 6.5, M.y + 8, T.y + M.y)).add(M).toArray(out, (j * K + i) * 3);
  }
  for (let j = 0; j < n0; j++) if (ks[j].onden) for (let i = 1; i < K; i++) if (out[(j * K + i) * 3 + 1] < M.y - 9 && Math.abs(out[(j * K + i) * 3]) < 4.6) ks[j].yok = true;
  ekler.forEach((e, j) => {
    out.set(e.yol, (n0 + j) * K * 3);
    ks.push({ kose: e.kose ?? ks[0].kose, kat: e.kat, r: e.r, r2: rnd(), L: e.L, pr: e.pr });
  });
  return { nok: out, n };
}

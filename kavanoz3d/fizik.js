/* Kâğıdın katlanması ve kavanozdaki yığının fiziği. DOM'a dokunmaz; uygulamada worklet olarak taşınabilir. */
(function (g) {
  'use strict';
  const PI = Math.PI;
  const sinir = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const kar = (a, b, t) => a + (b - a) * t;
  const yumusak = (t) => { t = sinir(t); return t * t * (3 - 2 * t); };

  /* ---------- katlama ----------
   * Kâğıt eni 1, boyu ORAN. Yazılı yüz +z'ye bakar. Her kat, kendinden önceki katların sonucuna uygulanır.
   * Kat çizgisinde kâğıt bir silindire sarılır; kat kapandıkça silindirin yarıçapı küçülür: elle katlanan
   * kâğıdın önce kavis yapıp sonra oturması buradan gelir.
   */
  const ORAN = 0.74;
  const KATLAR = [
    { eks: 1, cizgi: -ORAN / 6, yon: -1, boy: ORAN / 3, r0: 0.1, r1: 0.003 },
    { eks: 1, cizgi: ORAN / 6, yon: 1, boy: ORAN / 3, r0: 0.1, r1: 0.0062 },
    { eks: 0, cizgi: 0, yon: 1, boy: 0.5, r0: 0.13, r1: 0.0152 },
    { eks: 0, cizgi: -0.25, yon: -1, boy: 0.25, r0: 0.08, r1: 0.0152 },
  ];
  // Ağ kat çizgilerinin yanında sıklaşır, katlar birbirinin içinden geçmez
  const UX = [0, 0.06, 0.12, 0.165, 0.19, 0.207, 0.222, 0.236, 0.25, 0.3, 0.36, 0.42, 0.47, 0.5, 0.514, 0.528, 0.542, 0.558, 0.58, 0.63, 0.69, 0.75, 0.764, 0.778, 0.793, 0.81, 0.835, 0.88, 0.94, 1];
  const VY = [0, 0.08, 0.16, 0.24, 0.285, 0.308, 0.322, 1 / 3, 0.4, 0.46, 0.54, 0.6, 2 / 3, 0.678, 0.692, 0.715, 0.76, 0.84, 0.92, 1];
  const SUTUN = UX.length - 1, SATIR = VY.length - 1, NOKTA = (SUTUN + 1) * (SATIR + 1);

  /** acilar: dört katın 0..1 ilerlemesi. Çıktı: konum, normal (Float32Array) ve kutunun ortası */
  function katla(acilar, konum, normal, kivrim = 0) {
    let k = 0;
    let ax = 1e9, ay = 1e9, az = 1e9, bx = -1e9, by = -1e9, bz = -1e9;
    for (let j = 0; j <= SATIR; j++) for (let i = 0; i <= SUTUN; i++) {
      const p = [UX[i] - 0.5, (0.5 - VY[j]) * ORAN, 0];
      for (let f = 0; f < 4; f++) {
        const t = acilar[f];
        if (t <= 0) continue;
        const K = KATLAR[f];
        const d = (p[K.eks] - K.cizgi) * K.yon;
        if (d <= 0) continue;
        const aci = t * PI;
        const r = kar(K.r0, K.r1, Math.pow(sinir(t), 0.6));
        const fi = Math.min(d / r, aci);
        const s = Math.sin(fi), c = Math.cos(fi), kalan = d - r * fi;
        p[K.eks] = K.cizgi + K.yon * (r * s + kalan * c - p[2] * s);
        p[2] = r * (1 - c) + kalan * s + p[2] * c;
      }
      if (kivrim) { const u = p[0] + 0.125, v = p[1]; p[2] += kivrim * (u * u * 1.6 + u * v * 1.1 - v * v * 0.5); } // kâğıt düz durmaz, hafif kıvrılır
      konum[k] = p[0]; konum[k + 1] = p[1]; konum[k + 2] = p[2]; k += 3;
      ax = Math.min(ax, p[0]); bx = Math.max(bx, p[0]);
      ay = Math.min(ay, p[1]); by = Math.max(by, p[1]);
      az = Math.min(az, p[2]); bz = Math.max(bz, p[2]);
    }
    if (normal) for (let j = 0; j <= SATIR; j++) for (let i = 0; i <= SUTUN; i++) {
      const o = (j * (SUTUN + 1) + i) * 3;
      const l = (j * (SUTUN + 1) + Math.max(0, i - 1)) * 3, r = (j * (SUTUN + 1) + Math.min(SUTUN, i + 1)) * 3;
      const u = (Math.max(0, j - 1) * (SUTUN + 1) + i) * 3, a = (Math.min(SATIR, j + 1) * (SUTUN + 1) + i) * 3;
      const x1 = konum[r] - konum[l], y1 = konum[r + 1] - konum[l + 1], z1 = konum[r + 2] - konum[l + 2];
      const x2 = konum[u] - konum[a], y2 = konum[u + 1] - konum[a + 1], z2 = konum[u + 2] - konum[a + 2];
      let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2;
      const n = Math.hypot(nx, ny, nz) || 1;
      normal[o] = nx / n; normal[o + 1] = ny / n; normal[o + 2] = nz / n;
    }
    return { orta: [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2], boy: [bx - ax, by - ay, bz - az] };
  }

  /** Paketlerin üç hâli: son kat ne kadar aralık kalmış */
  const HALLER = [[1, 1, 1, 0.965], [1, 1, 1, 0.978], [1, 1, 1, 0.95]];

  /* ---------- kavanoz ---------- */
  // Dış çizgi (yarıçap, yükseklik); fizik bundan camın kalınlığını düşer
  const DIS = [[0, 0], [0.62, 0], [0.8, 0.012], [0.9, 0.05], [0.965, 0.13], [0.99, 0.26], [1, 0.5], [1, 0.9], [1, 1.35], [0.99, 1.62], [0.955, 1.79], [0.88, 1.93], [0.79, 2.02], [0.725, 2.09], [0.705, 2.16], [0.71, 2.22], [0.755, 2.25], [0.785, 2.3], [0.78, 2.355], [0.735, 2.385], [0.685, 2.375], [0.655, 2.33], [0.65, 2.24], [0.65, 2.1]];
  const CAM = 0.055, TABAN = 0.16, AGIZ = 2.38;
  // İç yüzün yarıçapı ve eğimi, yüksekliğe göre tablo
  const TN = 160, TR = new Float32Array(TN + 1), TE = new Float32Array(TN + 1);
  function disYaricap(y) { if (y >= 2.12) return 0.705; for (let i = 1; i < 14; i++) if (y <= DIS[i + 1][1]) { const b = DIS[i], c = DIS[i + 1]; return kar(b[0], c[0], sinir((y - b[1]) / (c[1] - b[1]))); } return 0.705; }
  for (let i = 0; i <= TN; i++) TR[i] = disYaricap(kar(TABAN, AGIZ, i / TN)) - CAM;
  for (let i = 0; i <= TN; i++) TE[i] = (TR[Math.min(TN, i + 1)] - TR[Math.max(0, i - 1)]) / ((AGIZ - TABAN) / TN * (i === 0 || i === TN ? 1 : 2));

  /* ---------- yığın ----------
   * Her paket dokuz küre taşıyan katı bir levha (konum tabanlı çözüm, biçim eşleme).
   */
  const PAKET = 0.55;          // paketin kavanozdaki eni
  const YR = 0.066;            // kürelerin yarıçapı
  const UZAK = 0.202;          // orta küreden kenar kürelere
  const YEREL = [];
  // Hazır yığın sık küreyle pişirilir (__sik), telefonda dokuz küre yeter
  const IZGARA = g.__sik || 1; for (let j = -IZGARA; j <= IZGARA; j++) for (let i = -IZGARA; i <= IZGARA; i++) YEREL.push([i * UZAK / IZGARA, j * UZAK / IZGARA, 0]);
  const KURE = YEREL.length, UC = KURE * 3, SINIR2 = (2 * (UZAK * 1.42 + YR)) ** 2;

  const qdon = (q, v) => {
    const [x, y, z, w] = q, [a, b, c] = v;
    const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a);
    return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx];
  };
  const qcarp = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qbirim = (q) => { const n = Math.hypot(...q) || 1; return q.map((v) => v / n); };
  const qeksen = (x, y, z, a) => { const s = Math.sin(a / 2), n = Math.hypot(x, y, z) || 1; return [x / n * s, y / n * s, z / n * s, Math.cos(a / 2)]; };
  function qara(a, b, t) {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    if (d < 0) { b = b.map((v) => -v); d = -d; }
    if (d > 0.9995) return qbirim(a.map((v, i) => kar(v, b[i], t)));
    const o = Math.acos(d), s = Math.sin(o), p = Math.sin((1 - t) * o) / s, r = Math.sin(t * o) / s;
    return a.map((v, i) => v * p + b[i] * r);
  }

  class Yigin {
    constructor() { this.b = []; this.sakin = 0; this.sure = 0; this.uyku = true; this.carpma = null; }
    ekle(o) {
      const b = { ...o, x: new Float32Array(UC), p: new Float32Array(UC), c: [...o.c], q: [...o.q], ortu: o.ortu ?? 0 };
      YEREL.forEach((l, i) => { const v = qdon(b.q, l); for (let k = 0; k < 3; k++) b.x[i * 3 + k] = b.p[i * 3 + k] = b.c[k] + v[k]; });
      if (o.hiz) for (let i = 0; i < UC; i++) b.p[i] -= o.hiz[i % 3] / 120;
      if (o.don) YEREL.forEach((l, i) => { const v = qdon(b.q, l); b.p[i * 3] -= (o.don[1] * v[2] - o.don[2] * v[1]) / 120; b.p[i * 3 + 1] -= (o.don[2] * v[0] - o.don[0] * v[2]) / 120; b.p[i * 3 + 2] -= (o.don[0] * v[1] - o.don[1] * v[0]) / 120; });
      this.b.push(b);
      return b;
    }
    cikar(b) { this.b = this.b.filter((x) => x !== b); this.uyan(); }
    uyan() {
      this.uyku = false; this.sakin = 0; this.sure = 0;
      // Dolu kavanozda alttakiler sıkışıktır, kımıldamaz: hesap yalnız üst katmana
      const cok = this.b.length > 34, ys = cok ? this.b.map((b) => b.c[1]).sort((a, b) => b - a)[20] : -1;
      for (const b of this.b) { b.dur = cok && b.c[1] < ys; if (b.dur) { b.v = 0; b.p.set(b.x); } }
    }
    /** gx, gy, gz: ivme (kavanozun sallanması buraya katılır) */
    adim(gx, gy, gz) {
      const h = 1 / 120, B = this.b;
      let enHizli = 0;
      // Uyandıktan sonra süre geçtikçe sönüm artar: yığın titremeden oturur
      this.sure += h;
      const son = this.sure < 1.8 ? 0.994 : Math.max(0.8, 0.994 - (this.sure - 1.8) * 0.12);
      for (const b of B) {
        if (b.dur) continue;
        for (let i = 0; i < UC; i += 3) {
          for (let k = 0; k < 3; k++) {
            const v = (b.x[i + k] - b.p[i + k]) * son;
            b.p[i + k] = b.x[i + k];
            b.x[i + k] += v + (k === 0 ? gx : k === 1 ? gy : gz) * h * h;
          }
        }
      }
      for (let tur = 0; tur < 4; tur++) {
        for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (!B[i].dur || !B[j].dur) this.cift(B[i], B[j]);
        for (const b of B) if (!b.dur) { this.duvar(b, tur === 0); this.bicim(b); }
      }
      for (const b of B) if (!b.dur) this.duvar(b, false);
      for (const b of B) {
        if (b.dur) continue;
        let v = 0;
        for (let i = 0; i < UC; i++) v = Math.max(v, Math.abs(b.x[i] - b.p[i]));
        b.v = v * 120;
        // Yavaşlayan paket sürünmesin
        if (b.v < 0.14) for (let i = 0; i < UC; i++) b.p[i] = kar(b.p[i], b.x[i], 0.35);
        enHizli = Math.max(enHizli, b.v);
      }
      this.sakin = enHizli < 0.09 ? this.sakin + 1 : 0;
      if (this.sakin > 40 || this.sure > 4.2) this.uyku = true;
      if ((this.sayac = (this.sayac || 0) + 1) % 8 === 0) this.ortuler(0.45);
    }
    cift(a, b) {
      const dx = a.c[0] - b.c[0], dy = a.c[1] - b.c[1], dz = a.c[2] - b.c[2];
      if (dx * dx + dy * dy + dz * dz > SINIR2) return;
      const D = YR * 2, wa = a.dur ? 0 : b.dur ? 2 : 1, wb = b.dur ? 0 : a.dur ? 2 : 1;
      for (let i = 0; i < UC; i += 3) for (let j = 0; j < UC; j += 3) {
        const x = a.x[i] - b.x[j]; if (x > D || x < -D) continue;
        const y = a.x[i + 1] - b.x[j + 1]; if (y > D || y < -D) continue;
        const z = a.x[i + 2] - b.x[j + 2];
        const u2 = x * x + y * y + z * z;
        if (u2 >= D * D || u2 < 1e-9) continue;
        const u = Math.sqrt(u2), it = (D - u) * 0.5 / u;
        const ex = x * it, ey = y * it, ez = z * it;
        a.x[i] += ex * wa; a.x[i + 1] += ey * wa; a.x[i + 2] += ez * wa;
        b.x[j] -= ex * wb; b.x[j + 1] -= ey * wb; b.x[j + 2] -= ez * wb;
        // sürtünme: göreli kaymanın bir bölümü söner
        const nx = x / u, ny = y / u, nz = z / u;
        let vx = a.x[i] - a.p[i] - b.x[j] + b.p[j], vy = a.x[i + 1] - a.p[i + 1] - b.x[j + 1] + b.p[j + 1], vz = a.x[i + 2] - a.p[i + 2] - b.x[j + 2] + b.p[j + 2];
        const n = vx * nx + vy * ny + vz * nz, m = 0.2;
        vx = (vx - n * nx) * m; vy = (vy - n * ny) * m; vz = (vz - n * nz) * m;
        if (wa) { a.p[i] += vx; a.p[i + 1] += vy; a.p[i + 2] += vz; }
        if (wb) { b.p[j] -= vx; b.p[j + 1] -= vy; b.p[j + 2] -= vz; }
      }
    }
    duvar(b, sek) {
      for (let i = 0; i < UC; i += 3) {
        const y = b.x[i + 1];
        const alt = TABAN + YR;
        if (y < alt) {
          const vy = y - b.p[i + 1];
          b.x[i + 1] = alt;
          if (sek) {
            if (vy * 120 < -1.1) { b.p[i + 1] = alt + vy * 0.34; if (this.carpma) this.carpma(-vy * 120, b); }
            b.p[i] += (b.x[i] - b.p[i]) * 0.3; b.p[i + 2] += (b.x[i + 2] - b.p[i + 2]) * 0.3;
          }
        }
        const Y = b.x[i + 1], r = Math.hypot(b.x[i], b.x[i + 2]);
        if (Y < AGIZ && r > 1e-4) {
          const k = sinir((Y - TABAN) / (AGIZ - TABAN)) * TN | 0, e = TE[k], n = Math.sqrt(1 + e * e), it = (r - TR[k]) / n + YR;
          if (it > 0 && it < 0.6) {
            // camın eğimine dik it: karın kâğıdı içeri ve yukarı, omuz aşağı yollar
            const nx = b.x[i] / r / n, ny = -e / n, nz = b.x[i + 2] / r / n;
            b.x[i] -= nx * it; b.x[i + 1] -= ny * it; b.x[i + 2] -= nz * it;
            if (sek) {
              const vx = b.x[i] - b.p[i], vy = b.x[i + 1] - b.p[i + 1], vz = b.x[i + 2] - b.p[i + 2], vn = vx * nx + vy * ny + vz * nz;
              if (vn > 0.012) { b.p[i] += nx * vn * 1.25; b.p[i + 1] += ny * vn * 1.25; b.p[i + 2] += nz * vn * 1.25; if (this.carpma) this.carpma(vn * 120, b); }
              b.p[i] += (vx - vn * nx) * 0.13; b.p[i + 1] += (vy - vn * ny) * 0.13; b.p[i + 2] += (vz - vn * nz) * 0.13;
            }
          }
        }
      }
    }
    bicim(b) {
      const x = b.x;
      let cx = 0, cy = 0, cz = 0;
      for (let i = 0; i < UC; i += 3) { cx += x[i]; cy += x[i + 1]; cz += x[i + 2]; }
      cx /= KURE; cy /= KURE; cz /= KURE;
      b.c[0] = cx; b.c[1] = cy; b.c[2] = cz;
      // A = toplam (x - c) yerel^T; dönüşü çeyrekliğe yinelemeyle oturt
      let a00 = 0, a01 = 0, a10 = 0, a11 = 0, a20 = 0, a21 = 0;
      for (let i = 0; i < KURE; i++) {
        const l = YEREL[i], u = x[i * 3] - cx, v = x[i * 3 + 1] - cy, w = x[i * 3 + 2] - cz;
        a00 += u * l[0]; a01 += u * l[1]; a10 += v * l[0]; a11 += v * l[1]; a20 += w * l[0]; a21 += w * l[1];
      }
      // Levha düz olduğundan iki eksen yeter: dikleştir, üçüncüyü çarpımdan al
      const n1 = Math.hypot(a00, a10, a20) || 1; a00 /= n1; a10 /= n1; a20 /= n1;
      const n2 = Math.hypot(a01, a11, a21) || 1; a01 /= n2; a11 /= n2; a21 /= n2;
      const d = (a00 * a01 + a10 * a11 + a20 * a21) / 2;
      let e0 = a00 - a01 * d, e1 = a10 - a11 * d, e2 = a20 - a21 * d, f0 = a01 - a00 * d, f1 = a11 - a10 * d, f2 = a21 - a20 * d;
      const m1 = Math.hypot(e0, e1, e2) || 1; e0 /= m1; e1 /= m1; e2 /= m1;
      const dd = e0 * f0 + e1 * f1 + e2 * f2; f0 -= dd * e0; f1 -= dd * e1; f2 -= dd * e2;
      const m2 = Math.hypot(f0, f1, f2) || 1; f0 /= m2; f1 /= m2; f2 /= m2;
      const g0 = e1 * f2 - e2 * f1, g1 = e2 * f0 - e0 * f2, g2 = e0 * f1 - e1 * f0;
      b.m = [e0, e1, e2, f0, f1, f2, g0, g1, g2];
      for (let i = 0; i < KURE; i++) {
        const l = YEREL[i];
        x[i * 3] = cx + e0 * l[0] + f0 * l[1]; x[i * 3 + 1] = cy + e1 * l[0] + f1 * l[1]; x[i * 3 + 2] = cz + e2 * l[0] + f2 * l[1];
      }
      b.q = matristen(b.m);
    }
    /** Üstünde kâğıt olan paket kararır */
    ortuler(hiz) {
      for (const a of this.b) {
        let o = 0;
        for (const b of this.b) if (b !== a) {
          const dy = b.c[1] - a.c[1]; if (dy < 0.05) continue;
          const u = Math.hypot(b.c[0] - a.c[0], b.c[2] - a.c[2]);
          if (u < 0.55 && dy < 0.9) o += (1 - u / 0.55) * (1 - dy / 0.9);
        }
        a.ortu = kar(a.ortu, sinir(o / 1.8), hiz);
      }
    }
  }
  function matristen(m) {
    const [a, b, c, d, e, f, g0, h, i] = m; // sütunlar
    const iz = a + e + i;
    let q;
    if (iz > 0) { const s = Math.sqrt(iz + 1) * 2; q = [(f - h) / s, (g0 - c) / s, (b - d) / s, s / 4]; }
    else if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; q = [s / 4, (d + b) / s, (g0 + c) / s, (f - h) / s]; }
    else if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; q = [(d + b) / s, s / 4, (h + f) / s, (g0 - c) / s]; }
    else { const s = Math.sqrt(1 + i - a - e) * 2; q = [(g0 + c) / s, (h + f) / s, s / 4, (b - d) / s]; }
    return qbirim(q);
  }
  function zar(tohum) { let s = tohum >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  g.Fizik = { katla, ORAN, KATLAR, SUTUN, SATIR, UX, VY, NOKTA, HALLER, DIS, TABAN, AGIZ, CAM, PAKET, disYaricap, Yigin, qdon, qcarp, qbirim, qeksen, qara, matristen, zar, kar, sinir, yumusak };
})(globalThis);

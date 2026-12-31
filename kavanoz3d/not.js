/* Kitaba yazılan notlar. Harflerin iskeleti çıkarılır, elin yazacağı sıraya dizilir; her mürekkep noktasına yazıldığı an işlenir.
 * Sayfa o ana kadar olan mürekkebi gösterir, tüyün ucu da aynı yolu izler: uç hep yazılan harfin üstündedir. */
(function (g) {
  'use strict';
  const B = 70, GW = 146, GH = 168, OX = 32, OY = 106, R = 11; // harf hücresi ve satırdaki yeri
  const el = (p) => { const e = g.EL_YAZISI || { aile: 'Patrick Hand', agirlik: 400 }; return `${e.agirlik} ${p}px "${e.aile}", cursive`; };
  const bezi = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const harfler = new Map(); let hc;
  const KX = [0, 1, 1, 1, 0, -1, -1, -1], KY = [-1, -1, 0, 1, 1, 1, 0, -1];
  /** Zhang-Suen inceltme: kalın harften bir noktalık iskelet */
  function incelt(m, X0, X1, Y0, Y1) {
    let deg = true; const sil = []; const K = KX.map((x, i) => KY[i] * GW + x);
    while (deg) { deg = false; for (let a = 0; a < 2; a++) { sil.length = 0;
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const o = y * GW + x; if (!m[o]) continue; let n = 0, s = 0; for (let i = 0; i < 8; i++) { const v = m[o + K[i]]; n += v; if (!v && m[o + K[(i + 1) % 8]]) s++; } if (n < 2 || n > 6 || s !== 1) continue; const u = m[o + K[0]], r = m[o + K[2]], d = m[o + K[4]], l = m[o + K[6]]; if (a ? u * r * l || u * d * l : u * r * d || r * d * l) continue; sil.push(o); }
      for (const o of sil) m[o] = 0; if (sil.length) deg = true; } }
  }
  /** Bir harfin çizgileri, yazılış sırasıyla: önce gövde, sonra nokta, çengel ve şapka */
  function harf(ch) {
    let v = harfler.get(ch); if (v) return v; hc ??= bezi(GW, GH)[1]; hc.clearRect(0, 0, GW, GH); hc.font = el(B); hc.fillStyle = '#000'; hc.fillText(ch, OX, OY); const im = hc.getImageData(0, 0, GW, GH).data, m = new Uint8Array(GW * GH); let dolu = 0, X0 = GW, X1 = 0, Y0 = GH, Y1 = 0; for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) if (im[(y * GW + x) * 4 + 3] > 120) { m[y * GW + x] = 1; dolu++; if (x < X0) X0 = x; if (x > X1) X1 = x; if (y < Y0) Y0 = y; if (y > Y1) Y1 = y; }
    v = { cizgi: [], X: null, Y: null, etiket: null, uzak: null }; harfler.set(ch, v); if (!dolu) return v; incelt(m, X0, X1, Y0, Y1); const K = KX.map((x, i) => KY[i] * GW + x), kom = (o) => { const l = []; for (const k of K) if (m[o + k]) l.push(o + k); return l; };
    // parçalar
    const no = new Int16Array(m.length), par = []; for (let o = 0; o < m.length; o++) if (m[o] && !no[o]) { const l = [o]; no[o] = par.length + 1; for (let i = 0; i < l.length; i++) for (const q of kom(l[i])) if (!no[q]) { no[q] = par.length + 1; l.push(q); } par.push(l); }
    const kut = par.map((l) => { let a = 1e9, b = 0, c = 1e9, d = 0; for (const o of l) { const x = o % GW, y = (o / GW) | 0; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return { l, a, b, c, d, boy: Math.max(b - a, d - c) }; }), enb = Math.max(...kut.map((k) => k.boy)); kut.sort((p, q) => (q.boy > enb * 0.55) - (p.boy > enb * 0.55) || p.a - q.a);
    const git = new Uint8Array(m.length);
    for (const k of kut) {
      if (k.l.length < 8) { const x = (k.a + k.b) / 2, y = (k.c + k.d) / 2; v.cizgi.push([[x - 1, y - 1], [x, y], [x + 1, y + 1]]); continue; }
      let ilk = true; for (;;) {
        const kal = k.l.filter((o) => !git[o]); if (kal.length < (ilk ? 1 : 5)) break; const uc = kal.filter((o) => kom(o).filter((q) => !git[q]).length <= 1), aday = uc.length ? uc : kal; let bas = aday[0], e = 1e9; for (const o of aday) { const x = o % GW, y = (o / GW) | 0, p = uc.length ? x * 0.6 + y : y * 1.0 - x * 0.35; if (p < e) { e = p; bas = o; } }
        const yol = []; let o = bas; const dis = kom(o).find((q) => git[q]); if (dis !== undefined) yol.push([dis % GW, (dis / GW) | 0]);
        while (o !== undefined) { git[o] = 1; yol.push([o % GW, (o / GW) | 0]); const a = yol[Math.max(0, yol.length - 6)], s = yol.at(-1), dx = s[0] - a[0], dy = s[1] - a[1]; let iyi, en = -1e9; for (const q of kom(o)) if (!git[q]) { const x = q % GW - s[0], y = ((q / GW) | 0) - s[1], p = (dx * x + dy * y) / (Math.hypot(dx, dy) * Math.hypot(x, y) || 1) - (x && y ? 0.12 : 0); if (p > en) { en = p; iyi = q; } } if (iyi === undefined) { const son = kom(o).find((q) => git[q] && Math.hypot(q % GW - yol[0][0], ((q / GW) | 0) - yol[0][1]) < 3 && yol.length > 12); if (son !== undefined) yol.push([...yol[0]]); } o = iyi; }
        if (yol.length < 5 && !ilk) continue; const a = yol[0], b = yol.at(-1); if (a[1] > b[1] + 0.22 * enb && a[0] > b[0] - 4) yol.reverse(); // el yukarıdan aşağı yazar
        // yumuşat ve seyrelt
        const d = []; for (let i = 0; i < yol.length; i += 2) { let x = 0, y = 0, n = 0; for (let j = Math.max(0, i - 3); j <= Math.min(yol.length - 1, i + 3); j++) { x += yol[j][0]; y += yol[j][1]; n++; } d.push(i ? [x / n, y / n] : [...yol[0]]); } d.push([...yol.at(-1)]); v.cizgi.push(d); ilk = false;
      }
    }
    // her noktanın en yakın yol noktası
    const n = v.cizgi.reduce((a, l) => a + l.length, 0); v.X = new Float32Array(n); v.Y = new Float32Array(n); v.etiket = new Int16Array(m.length).fill(-1); v.uzak = new Uint8Array(m.length).fill(255); let q = 0; for (const l of v.cizgi) for (const [x, y] of l) { v.X[q] = x; v.Y[q] = y; q++; }
    for (let i = 0; i < n; i++) { const x0 = v.X[i], y0 = v.Y[i]; for (let y = Math.max(0, Math.floor(y0 - R)); y <= Math.min(GH - 1, y0 + R); y++) for (let x = Math.max(0, Math.floor(x0 - R)); x <= Math.min(GW - 1, x0 + R); x++) { const ax = x - x0, ay = y - y0, d = Math.sqrt(ax * ax + ay * ay) * 15, o = y * GW + x; if (d < v.uzak[o]) { v.uzak[o] = d; v.etiket[o] = i; } } } return v;
  }
  /** İmzanın altındaki tek kıvrım (sayfa noktalarıyla) */
  function kivrim(i) { const x1 = i.x + i.en + 6, x0 = i.x - 8, y = i.y + i.p * 0.26, h = i.p, l = []; const bz = (a, b, c, d, n) => { for (let k = l.length ? 1 : 0; k <= n; k++) { const t = k / n, s = 1 - t; l.push([s * s * s * a[0] + 3 * s * s * t * b[0] + 3 * s * t * t * c[0] + t * t * t * d[0], s * s * s * a[1] + 3 * s * s * t * b[1] + 3 * s * t * t * c[1] + t * t * t * d[1]]); } }; bz([x1, y - h * 0.10], [x1 - i.en * 0.3, y - h * 0.02], [x0 + i.en * 0.3, y + h * 0.02], [x0, y + h * 0.10], 18); bz([x0, y + h * 0.10], [x0 - h * 0.26, y + h * 0.16], [x0 - h * 0.16, y + h * 0.30], [x0 + h * 0.14, y + h * 0.20], 10); bz([x0 + h * 0.14, y + h * 0.20], [x0 + i.en * 0.4, y + h * 0.05], [x1 - i.en * 0.2, y + h * 0.06], [x1 + h * 0.35, y - h * 0.02], 16); return l; }
  /** Notu (düz) çizer: x bezi sayfanın kendisi */
  function ciz(x, n, renk) { x.fillStyle = x.strokeStyle = renk; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; for (const s of [...n.satirlar, n.imza]) { x.font = el(s.p); x.fillText(s.s, s.x, s.y); } x.lineCap = x.lineJoin = 'round'; x.lineWidth = n.imza.p * 0.062; x.beginPath(); kivrim(n.imza).forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); }
  /** Yazılış planı: yol (X, Y, T, kalem yerde mi), mürekkep haritası ve süre (sn) */
  async function planla(n, nefes = () => {}) {
    const [x0, y0, x1, y1] = n.kutu.map(Math.round), w = x1 - x0, h = y1 - y0, X = [], Y = [], T = [], D = []; const [c, k] = bezi(w, h); k.translate(-x0, -y0); ciz(k, n, '#000'); const im = k.getImageData(0, 0, w, h).data, uz = new Float32Array(w * h).fill(1e6), za = new Float32Array(w * h * 2); let t = 0;
    const hc2 = bezi(4, 4)[1]; const isler = []; let son = null; const atla = (x, y, bekle) => { if (son) t += bekle + Math.hypot(x - son[0], y - son[1]) * 0.42; };
    const cizgi = (l) => { l.forEach(([x, y], i) => { if (i) t += Math.hypot(x - son[0], y - son[1]); X.push(x); Y.push(y); T.push(t); D.push(i ? 1 : 0); son = [x, y]; }); };
    for (const ch of new Set([...n.satirlar.map((s) => s.s).join(''), ...n.imza.s])) { harf(ch); await nefes(); }
    [...n.satirlar, n.imza].forEach((s, si) => { hc2.font = el(s.p); const o = s.p / B, hs = [...s.s]; let on = ''; hs.forEach((ch) => { const en0 = hc2.measureText(on + ch).width - hc2.measureText(ch).width; on += ch; if (ch === ' ') { t += 16; return; } const v = harf(ch); if (!v.X) return; const bx = s.x + en0 - OX * o, by = s.y - OY * o, ilk = X.length; for (const l of v.cizgi) { const q = l.map(([x, y]) => [bx + x * o, by + y * o]); atla(...q[0], 7); cizgi(q); } isler.push({ v, bx, by, o, ilk }); }); if (si === n.satirlar.length - 1) t += 60; });
    { const l = kivrim(n.imza); atla(...l[0], 14); const ilk = X.length; cizgi(l); isler.push({ l, ilk }); }
    // hız: kısa not acele etmez, uzun not göz yormaz
    const harfSay = n.satirlar.reduce((a, s) => a + s.s.length, 0) + n.imza.s.length, sure = Math.max(1.3, Math.min(4.6, 0.7 + harfSay * 0.047)), e = sure / t; for (let i = 0; i < T.length; i++) T[i] *= e;
    const koy = (o, d, z) => { if (d < uz[o]) { uz[o] = d; za[o * 2 + 1] = z; } };
    for (const q of isler) { await nefes(); if (q.l) { q.l.forEach(([x, y], i) => { const z = T[q.ilk + i]; for (let b = Math.max(0, Math.floor(y - y0 - 7)); b < Math.min(h, y - y0 + 7); b++) for (let a = Math.max(0, Math.floor(x - x0 - 7)); a < Math.min(w, x - x0 + 7); a++) koy(b * w + a, Math.hypot(a + x0 - x, b + y0 - y), z); }); continue; }
      const { v, bx, by, o, ilk } = q, a0 = Math.max(0, Math.floor(bx - x0)), a1 = Math.min(w, Math.ceil(bx - x0 + GW * o)), b0 = Math.max(0, Math.floor(by - y0)), b1 = Math.min(h, Math.ceil(by - y0 + GH * o)); for (let b = b0; b < b1; b++) for (let a = a0; a < a1; a++) { const sx = Math.round((a + x0 - bx) / o), sy = Math.round((b + y0 - by) / o); if (sx < 0 || sy < 0 || sx >= GW || sy >= GH) continue; const j = sy * GW + sx, r = v.etiket[j]; if (r >= 0) koy(b * w + a, v.uzak[j] / 15 * o, T[ilk + r]); } }
    for (let i = 0; i < w * h; i++) { za[i * 2] = im[i * 4 + 3] / 255; if (uz[i] > 1e5) za[i * 2 + 1] = 99; }
    return { w, h, x0, y0, veri: za, X: Float32Array.from(X), Y: Float32Array.from(Y), T: Float32Array.from(T), D: Uint8Array.from(D), sure };
  }
  /** T anında uç nerede: cikti[0..1] sayfa noktası, [2] kâğıttan yükseklik payı. p.i ileri giden işaret, kare başına nesne yok */
  function uc(p, t, c) { const n = p.T.length; let i = p.i ?? 0; if (p.T[i] > t) i = 0; while (i < n - 1 && p.T[i + 1] <= t) i++; p.i = i; if (i >= n - 1) { c[0] = p.X[n - 1]; c[1] = p.Y[n - 1]; c[2] = 0; return c; } const a = p.T[i], b = p.T[i + 1], k = b > a ? Math.max(0, Math.min(1, (t - a) / (b - a))) : 1, yer = p.D[i + 1], e = yer ? k : k * k * (3 - 2 * k); c[0] = p.X[i] + (p.X[i + 1] - p.X[i]) * e; c[1] = p.Y[i] + (p.Y[i + 1] - p.Y[i]) * e; c[2] = yer ? 0 : Math.sin(Math.PI * k) * Math.min(1, Math.hypot(p.X[i + 1] - p.X[i], p.Y[i + 1] - p.Y[i]) / 60); return c; }
  /** Uzun hazırlığı küçük parçalara böler, çizilen kareler beklemez */
  function nefesler() { let t0 = performance.now(); return () => (performance.now() - t0 > 5 ? new Promise((r) => setTimeout(() => { t0 = performance.now(); r(); }, 0)) : undefined); }
  g.Not = { nefesler, planla, uc, ciz, harf, el };
})(globalThis);

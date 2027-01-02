/* Ay kapakları: biten her ay bir albüm, biten yıl 12 renkli bir plak. Uygulama bu sayfayı görünmeden açar (src/components/hikaye/kapak-uretici*.tsx),
   kapaklar hikâyenin kendi parçalarıyla (public/hikaye) bir kez çizilip resim olur ve telefonda saklanır: uzun liste hiçbir şey çizmez.
   Uygulamadan: window.hohlaKapak({ no, kat, pozlar, isler }). Sayfadan: hazir, kapak (iki resim: plak ve kılıf), bitti, hata. Dil: src/lib/hikaye/kapak.ts */
const KAPAK = (() => {
  const R = RENK.ic, N = 12;
  let kat = 2;
  const renk = (m) => AYPAL[m].m;
  /** Gölge resmin dışına taşmasın diye bırakılan pay: sol, üst, sağ, alt (src/lib/hikaye/kapak.ts KAPAK_PAY ile aynı) */
  const PAY = [6, 4, 14, 16];
  function resim(W, H, fn) { const t = tuval(W * kat, H * kat), g = t.getContext('2d'); g.scale(kat, kat); g.imageSmoothingQuality = 'high'; fn(g); return t; }
  const golge = (g, r, b, y, fn) => { g.save(); g.shadowColor = r; g.shadowBlur = b * kat; g.shadowOffsetY = y * kat; fn(); g.restore(); };
  /** Aynı ayın iki kişisi: poz aydan aya değişir */
  const POZ = ['sar', 'yan', 'sar', 'yan', 'sar', 'yan', 'sar', 'yan', 'sar', 'yan', 'yan', 'sar'];
  function ikisi(g, d, x, ayak, boy, o = {}) { const P = pal(d); avatar(g, o.tur || POZ[d.m], 0.5, x, ayak, boy, { ton: o.ton || P.d, yedek: kari(P.k, '#05030C', 0.35), key: 'kp' + d.id, az: 1 }); }

  /* ------------------------------------------------ ayın simgesi: kılıfta arkadaki büyük biçim. u: kutunun yarısı */
  const don = (g, n, fn) => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * TAU); fn(i); g.restore(); } };
  const yapr = (g, b, e) => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(e, -b * 0.5, 0, -b); g.quadraticCurveTo(-e, -b * 0.5, 0, 0); g.fill(); };
  const SIMGE = [
    (g, u, c) => { g.strokeStyle = c[0]; g.lineCap = 'round'; don(g, 6, () => { g.lineWidth = u * 0.075; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -u * 0.94); for (const [a, b] of [[0.42, 0.24], [0.66, 0.2]]) { g.moveTo(0, -u * a); g.lineTo(-u * b, -u * (a + b)); g.moveTo(0, -u * a); g.lineTo(u * b, -u * (a + b)); } g.stroke(); }); g.fillStyle = c[1]; don(g, 6, () => { g.beginPath(); g.arc(0, -u * 1.06, u * 0.05, 0, TAU); g.fill(); }); },
    (g, u, c) => { [[1, c[2]], [0.78, c[1]], [0.55, c[0]]].forEach(([s, r]) => { g.fillStyle = r; kalp(g, 0, u * 0.02, u * 0.96 * s); g.fill(); }); },
    (g, u, c) => { const D = [[-0.62, -0.66, 0.2], [0.02, -0.9, 0.15], [0.6, -0.5, 0.24], [-0.24, -0.26, 0.28], [0.36, 0.16, 0.2], [-0.72, 0.2, 0.17], [0.82, 0.3, 0.14], [0.1, 0.56, 0.16]]; D.forEach(([x, y, r], i) => { g.fillStyle = c[i % 3]; g.beginPath(); g.moveTo(x * u, (y - r * 1.5) * u); g.bezierCurveTo((x + r * 0.5) * u, (y - r * 0.5) * u, (x + r) * u, (y - r * 0.1) * u, (x + r) * u, (y + r * 0.3) * u); g.arc(x * u, (y + r * 0.3) * u, r * u, 0, Math.PI); g.bezierCurveTo((x - r) * u, (y - r * 0.1) * u, (x - r * 0.5) * u, (y - r * 0.5) * u, x * u, (y - r * 1.5) * u); g.fill(); }); },
    (g, u, c) => { don(g, 8, (i) => { g.fillStyle = c[i % 2]; g.beginPath(); g.ellipse(0, -u * 0.58, u * 0.25, u * 0.4, 0, 0, TAU); g.fill(); }); g.fillStyle = c[2]; g.beginPath(); g.arc(0, 0, u * 0.24, 0, TAU); g.fill(); },
    (g, u, c) => { g.translate(0, u * 0.7); [-1.15, -0.77, -0.38, 0, 0.38, 0.77, 1.15].forEach((a, i) => { g.save(); g.rotate(a); g.fillStyle = c[i % 2 ? 1 : 0]; yapr(g, u * (1.66 - Math.abs(a) * 0.25), u * 0.36); g.strokeStyle = c[2]; g.lineWidth = u * 0.018; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -u * 1.3); g.stroke(); g.restore(); }); },
    (g, u, c) => { g.fillStyle = c[1]; don(g, 16, (i) => { g.beginPath(); g.moveTo(-u * 0.075, -u * 0.66); g.lineTo(0, -u * (i % 2 ? 0.92 : 1.08)); g.lineTo(u * 0.075, -u * 0.66); g.fill(); }); g.fillStyle = c[0]; g.beginPath(); g.arc(0, 0, u * 0.58, 0, TAU); g.fill(); },
    (g, u, c) => { g.fillStyle = c[0]; g.beginPath(); g.arc(0, 0, u * 0.74, Math.PI, 0); g.fill(); [0, 1, 2, 3].forEach((i) => { g.strokeStyle = c[i % 2 ? 1 : 0]; g.lineWidth = u * 0.085; g.lineCap = 'round'; const w = u * (0.98 - i * 0.14), y = u * (0.14 + i * 0.2); g.beginPath(); for (let x = -w; x <= w; x += 3) { const Y = y + Math.sin((x / u) * 7 + i * 1.3) * u * 0.045; g[x === -w ? 'moveTo' : 'lineTo'](x, Y); } g.stroke(); }); },
    (g, u, c) => { g.fillStyle = c[0]; g.beginPath(); g.arc(-u * 0.1, 0, u * 0.74, 0.5, TAU - 0.9); g.arc(u * 0.24, -u * 0.1, u * 0.6, TAU - 1.12, 0.72, true); g.fill(); g.fillStyle = c[1]; [[0.56, -0.5, 0.17], [0.86, 0.02, 0.1], [0.34, 0.1, 0.12], [-0.86, -0.78, 0.11], [0.7, 0.56, 0.13]].forEach(([x, y, r]) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, q = (i % 2 ? 0.34 : 1) * r * u; g.lineTo(x * u + Math.sin(a) * q, y * u - Math.cos(a) * q); } g.fill(); }); },
    (g, u, c) => { g.lineCap = 'round'; [[0.9, 0], [0.68, 1], [0.46, 0], [0.24, 1]].forEach(([r, i], j) => { g.strokeStyle = c[i]; g.lineWidth = u * 0.085; g.beginPath(); g.arc(0, 0, r * u, 0.5 + j * 0.9, 0.5 + j * 0.9 + TAU * 0.78); g.stroke(); }); },
    (g, u, c) => { [[-0.5, -0.5, 0.7, -0.5], [0.52, -0.62, 0.6, 0.6], [0.02, 0.1, 0.86, 0.15], [-0.74, 0.34, 0.5, 1.1], [0.74, 0.4, 0.52, -0.9]].forEach(([x, y, b, a], i) => { g.save(); g.translate(x * u, y * u); g.rotate(a); g.translate(0, b * u * 0.5); g.fillStyle = c[i % 2]; yapr(g, b * u, b * u * 0.5); g.strokeStyle = c[2]; g.lineWidth = u * 0.024; g.beginPath(); g.moveTo(0, b * u * 0.16); g.lineTo(0, -b * u * 0.8); g.stroke(); g.restore(); }); },
    (g, u, c) => { [[1.08, 2], [0.84, 1], [0.6, 0]].forEach(([r, i]) => { g.fillStyle = c[i]; g.beginPath(); g.arc(0, 0, r * u, 0, TAU); g.fill(); }); },
    (g, u, c) => { g.fillStyle = c[0]; g.beginPath(); g.arc(u * 0.26, -u * 0.36, u * 0.42, 0, TAU); g.fill(); [[-0.66, 1.1, 1], [0.7, 0.96, 1], [0.1, 0.7, 2], [-0.24, 0.84, 2]].forEach(([x, b, r]) => { g.fillStyle = c[r]; for (let i = 0; i < 3; i++) { const y = u * 0.86 - i * b * u * 0.36, w = b * u * (0.46 - i * 0.1); g.beginPath(); g.moveTo(x * u - w, y); g.lineTo(x * u, y - b * u * 0.58); g.lineTo(x * u + w, y); g.fill(); } }); },
  ];
  const simge = (g, m, x, y, u, c) => { g.save(); g.translate(x, y); SIMGE[m](g, u, c); g.restore(); };

  /* ------------------------------------------------ ayın albümü. d.bos: kaydı olmayan ay; kılıfı solgun, içinden plak çıkmaz */
  function kilif(g, d, S) {
    const P = pal(d), b = d.bos, z = b ? kari(P.d, P.k, 0.45) : kari(P.m, P.d, 0.42), z2 = b ? P.k : kari(P.d, P.k, 0.25);
    golge(g, 'rgba(0,0,8,.6)', 9, 4, () => { g.fillStyle = z; g.beginPath(); g.roundRect(0, 0, S, S, 5); g.fill(); }); g.save(); g.beginPath(); g.roundRect(0, 0, S, S, 5); g.clip(); g.fillStyle = R.gr(g, 0, 0, S * 0.5, S, [z, z2]); g.fillRect(0, 0, S, S);
    g.globalAlpha = b ? 0.28 : 1; simge(g, d.m, S * 0.5, S * 0.56, S * 0.36, [kari(P.a, P.m, 0.25), kari(P.m, P.a, 0.2), kari(P.m, P.d, 0.5)]); g.globalAlpha = 1;
    if (!b) { g.fillStyle = R.gr(g, 0, S * 0.55, 0, S, [rgba(P.k, 0), rgba(P.k, 0.5)]); g.fillRect(0, S * 0.5, S, S * 0.5); ikisi(g, d, S * 0.5, S * 1.3, S * 1.02, { ton: P.m }); }
    g.shadowColor = rgba(P.k, 0.55); g.shadowBlur = 8; yaz(g, d.ad, 13, 33, { boy: 30, kal: 800, renk: b ? P.a : P.p, hiza: 'left', ara: -0.045, en: S - 26 }); g.shadowColor = 'transparent';
    g.fillStyle = R.gr(g, 0, 0, 12, 0, ['rgba(255,255,255,.34)', 'rgba(255,255,255,0)', 'rgba(0,0,0,.24)', 'rgba(0,0,0,0)']); g.fillRect(0, 0, 13, S); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0, 0, S, 0.8); g.fillStyle = 'rgba(0,0,10,.35)'; g.fillRect(S - 1.2, 0, 1.2, S); kum(g, S, S, 0.15); g.restore();
  }
  /** Yeni çıkan albümün üstündeki yuvarlak etiket */
  function etiket(g, x, y, P) { g.save(); g.translate(x, y); g.rotate(0.16); golge(g, 'rgba(0,0,10,.45)', 5, 2, () => { g.fillStyle = '#FFF1DC'; g.beginPath(); for (let i = 0; i <= 48; i++) { const a = (i / 48) * TAU, r = 20 + (i % 2 ? 1.5 : 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }); g.strokeStyle = P.m; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 16.5, 0, TAU); g.stroke(); yaz(g, 'Yeni', 0, 4.4, { boy: 13, kal: 800, renk: P.d, ara: -0.03 }); g.restore(); }

  /* ------------------------------------------------ yılın plağı: her bandı bir ay, kapağında on iki ışınlı güneş. Kaydı olmayan ayın yeri koyu kalır */
  const yilRenk = (y) => { const var_ = new Set(y.aylar); return (i) => (var_.has(i) ? renk(i) : '#2A3540'); };
  function yilDisk(g, y, x, S, r) {
    const c_ = yilRenk(y);
      golge(g, 'rgba(0,0,8,.6)', 10, 5, () => { g.fillStyle = '#0C0A12'; g.beginPath(); g.arc(x, S / 2, r, 0, TAU); g.fill(); }); const r0 = r * 0.37, b = (r * 0.965 - r0) / N; for (let i = 0; i < N; i++) { const q = r * 0.965 - (i + 0.5) * b; g.strokeStyle = kari(c_(i), '#0C0A12', 0.12); g.lineWidth = b - 1.1; g.beginPath(); g.arc(x, S / 2, q, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(10,6,16,.3)'; g.lineWidth = 0.5; for (const s of [-0.24, 0, 0.24]) { g.beginPath(); g.arc(x, S / 2, q + b * s, 0, TAU); g.stroke(); } }
      if (g.createConicGradient) { g.save(); g.globalCompositeOperation = 'screen'; const G = g.createConicGradient(-0.6, x, S / 2); for (const [t, v] of [[0, 0.5], [0.07, 0], [0.43, 0], [0.5, 0.42], [0.57, 0], [0.93, 0], [1, 0.5]]) G.addColorStop(t, `rgba(255,246,230,${v})`); g.fillStyle = G; g.beginPath(); g.arc(x, S / 2, r * 0.965, 0, TAU); g.fill(); g.restore(); }
      g.fillStyle = R.rg(g, x, S / 2, r0, ['#FFF3D6', '#F0C98A', '#C98F4C'], 0, x - r0 * 0.3, S / 2 - r0 * 0.4); g.beginPath(); g.arc(x, S / 2, r0 - 1, 0, TAU); g.fill(); g.strokeStyle = 'rgba(90,50,20,.4)'; g.lineWidth = 0.8; g.beginPath(); g.arc(x, S / 2, r0 * 0.8, 0, TAU); g.stroke(); g.fillStyle = '#17101C'; g.beginPath(); g.arc(x, S / 2, 3.4, 0, TAU); g.fill();
  }
  function yilKilif(g, y, S) {
    const c_ = yilRenk(y);
      golge(g, 'rgba(0,0,8,.65)', 11, 5, () => { g.fillStyle = '#1A2130'; g.beginPath(); g.roundRect(0, 0, S, S, 5); g.fill(); }); g.save(); g.beginPath(); g.roundRect(0, 0, S, S, 5); g.clip(); const cx = S / 2, cy = S * 0.62; for (let i = 0; i < N; i++) { const a0 = -Math.PI / 2 + ((i - 0.5) / N) * TAU, a1 = a0 + TAU / N; g.fillStyle = R.rg(g, cx, cy, S * 0.95, [kari(c_(i), '#FFFFFF', 0.06), [0.55, c_(i)], [1, kari(c_(i), '#0A0A1C', 0.34)]]); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, S * 1.2, a0, a1 + 0.004); g.fill(); g.strokeStyle = 'rgba(20,14,30,.28)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a0) * S * 1.2, cy + Math.sin(a0) * S * 1.2); g.stroke(); }
      golge(g, 'rgba(20,10,30,.5)', 9, 2, () => { g.fillStyle = '#141B2E'; g.beginPath(); g.arc(cx, cy, S * 0.335, 0, TAU); g.fill(); }); g.fillStyle = R.rg(g, cx, cy, S * 0.3, ['#FFF4DF', '#FFDDB0', '#F6AF7E'], 0, cx - 12, cy - 20); g.beginPath(); g.arc(cx, cy, S * 0.3, 0, TAU); g.fill(); g.fillStyle = R.gr(g, 0, S * 0.66, 0, S, ['rgba(16,12,30,0)', 'rgba(16,12,30,.6)']); g.fillRect(0, S * 0.6, S, S * 0.4); ikisi(g, { ...y, m: 11, id: 'yp' + y.id }, cx, S * 1.2, S * 0.9, { tur: 'sar', ton: '#7A5A6A' });
      g.fillStyle = 'rgba(16,13,30,.93)'; g.beginPath(); g.roundRect(12, 12, 92, 42, 4); g.fill(); yaz(g, String(y.yil), 58, 44.5, { boy: 33, kal: 800, renk: '#FFF1DC', ara: -0.045 }); g.fillStyle = R.gr(g, 0, 0, 12, 0, ['rgba(255,255,255,.34)', 'rgba(255,255,255,0)', 'rgba(0,0,0,.24)', 'rgba(0,0,0,0)']); g.fillRect(0, 0, 13, S); kum(g, S, S, 0.14); g.restore(); g.strokeStyle = 'rgba(255,214,150,.75)'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(0.7, 0.7, S - 1.4, S - 1.4, 5); g.stroke();
  }

  /** is → iki resim. S: kılıfın kenarı; plak kare, ortası resmin ortasında */
  function ciz(is) {
    const S = is.S, d = { ...is, yilMi: false, kis: false, bant: [] }, r = S * (is.yilMi ? 0.478 : 0.475), W = r * 2 + PAY[0] + PAY[2];
    const plak = is.bos ? null : resim(W, W, (g) => { const x = W / 2; if (is.yilMi) { g.translate(0, x - S / 2); yilDisk(g, d, x, S, r); } else RENK.plak(g, x, x, r, d, { a: 0.35 + d.m, u: 1, k: kat, adsiz: true }); });
    const kilif_ = resim(S + PAY[0] + PAY[2], S + PAY[1] + PAY[3], (g) => { g.translate(PAY[0], PAY[1]); if (is.yilMi) yilKilif(g, { ...d, m: 11 }, S); else { kilif(g, d, S); if (is.yeni) etiket(g, S - 27, 29, pal(d)); } });
    return { plak, kilif: kilif_ };
  }
  const veriUrl = (t) => { if (!t) return null; const u = t.toDataURL('image/webp', 0.92); const s = u.startsWith('data:image/webp') ? u : t.toDataURL('image/png'); t.width = t.height = 0; return s; };

  const olay = (o) => { try { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({ kaynak: 'kapak', ...o })); else if (window.hohlaKapakOlay) window.hohlaKapakOlay(o); } catch {} };
  let son = 0, hazir = null;
  /** İşler sırayla, her turda biri: yeni istek gelince eskisi yarıda kalır */
  async function uret({ no, kat: k, pozlar, isler }) {
    son = no; await hazir; if (son !== no) return;
    try {
      kat = cl(k || 2, 1, 3); for (const ad in AVI) delete AVI[ad]; await avYukle(pozlar || {}); AVVAR.e = AVVAR.k = !!(AVI.sar && AVI.yan);
      for (const is of isler) { await new Promise((r) => setTimeout(r, 0)); if (son !== no) return; const c = ciz(is); olay({ tur: 'kapak', no, id: is.id, plak: veriUrl(c.plak), kilif: veriUrl(c.kilif) }); RENK.temizle(); }
      olay({ tur: 'bitti', no });
    } catch (x) { olay({ tur: 'hata', no, mesaj: String((x && x.message) || x) }); }
  }
  hazir = Promise.race([Promise.all(['700', '800'].map((k) => document.fonts.load(`${k} 30px Bricolage`, 'Aralık'))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  window.hohlaKapak = (o) => void uret(o);
  hazir.then(() => olay({ tur: 'hazir' }));
  return { ciz, PAY };
})();

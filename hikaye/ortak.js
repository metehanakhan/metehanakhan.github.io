/* Ortak parçalar: veri, zaman eğrileri, Hohla'nın kendi sembolü ve yazısı (depodan aynen) */
const TAU = Math.PI * 2;
/** Eski telefonun tarayıcısı (iOS 15, güncellenmemiş WebView) yuvarlak köşe çizmeyi bilmez; olmazsa her sahne yarıda kalırdı */
{ const C = CanvasRenderingContext2D.prototype; if (!C.roundRect) C.roundRect = function (x, y, w, h, r = 0) { const m = Math.min(Math.abs(w), Math.abs(h)) / 2, [a, b = a, d = a, e = b] = (Array.isArray(r) ? r : [r]).map((k) => Math.max(0, Math.min(m, +k || 0))); this.moveTo(x + a, y); this.arcTo(x + w, y, x + w, y + h, b); this.arcTo(x + w, y + h, x, y + h, d); this.arcTo(x, y + h, x, y, e); this.arcTo(x, y, x + w, y, a); this.closePath(); }; }
const cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const kar = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => cl((t - a) / (b - a));
const yum = (x) => x * x * (3 - 2 * x);
const o3 = (x) => 1 - Math.pow(1 - x, 3);
const io3 = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
/** Sahne i'nin görünürlüğü: q sürekli konum */
const env = (q, i, gen = 0.5) => yum(cl(1 - Math.abs(q - i) / gen));
const rastgele = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };
const kari = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(kar(v, B[i], t)).toString(16).padStart(2, '0')).join(''); };
/** Telefon grafik belleğini geri alınca (arka plana gidiş, dar bellek) hazır resimler boşalır: sayfa hepsini yeniden çizer (oynat.js) */
const kayip = () => window.dispatchEvent(new Event('tuvalkaybi'));
/** Ekran kartıyla çizim boş çıkan (eski tarayıcılı) telefonda hazır resimler işlemcide üretilir; öbürlerinde hiç açılmaz (oynat.js) */
let ISLEMCI = false;
const islemciyeGec = () => { const ilk = !ISLEMCI; ISLEMCI = true; return ilk; };
const tuval = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); c.addEventListener('contextlost', kayip); if (ISLEMCI) { const al = c.getContext; c.getContext = (t, o) => al.call(c, t, { ...o, willReadFrequently: true }); } return c; };

/* ------------------------------------------------------------ kişiler. 0: ekrandaki kişi, 1: sevgilisi. Adlar, bedenler ve sayılar uygulamadan gelir (veri.js); burada örnek yoktur */
const ADLAR = ['Sen', 'Sevgilin'], BEDEN = [null, null];
/** Kişinin sahnedeki boy oranı */
const kisiBoy = (i) => (BEDEN[i] === 'kadin' ? 0.95 : 1);
/** Ağacın dallanması: uygulamadaki ağaçla aynı tohum */
const TOHUM = { s: 'hohla' };
/** Yılın gün sırasından ayın gününe */
const gunYeri = (d, i) => (d.yilMi ? d.gunler[i] : { g: i + 1, ay: d.ad, kis: d.kis });
/* Hikâyenin bütün süreleri (sn) tek yerde: örnek ve uygulama aynı değerleri okur */
const TEMPO = {
  sahne: { imza: 3.8, ilk: 7.8, gun: 8.2, bugu: 9.4, seri: 8.6, ikiniz: 8.2, oyun: 10.2, opucuk: 8.6, agac: 8.6, sir: 9, surpriz: 9, gelis: 6.4, son: 1e9 },
  /** Yılın üç anı: her biri bu kadar kalır */
  uc: 3.2,
  /** Takvim. bas: açılış sorusu; ucus: yaprakların akışı [en az, gün başına, en çok]; sus: durunca sessizlik; soru, cevap: okuma; ara: sonraki güne geçmeden */
  takvim: { bas: 4, ucus: [1.4, 0.12, 3.1], sus: 0.5, soru: 2.2, cevap: 3.1, ara: 0.45, son: 5.4, kisa: { ucus: [0.75, 0.06, 1.2], sus: 0.2, soru: 1, cevap: 1.75, ara: 0.3 }, kalabalik: { ucus: [0.6, 0.05, 0.9], sus: 0.15, soru: 0.75, cevap: 1.35, ara: 0.2 } },
};
const SURELER = { ...TEMPO.sahne, uc: 2.25 + TEMPO.uc * 3 + 0.35 };
/** Kanca bu kadar yalnız durur, sonra veri açılır */
const AC = 2.25;
/** Azaltılmış hareket (gecis.js'ten buraya alındı: surpriz.js de okur) */
const AZHAR = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const SIFIR = { x: 0, y: 0 };
/** Çentiğin ve alt çubuğun altında kalan pay (sahne ölçüsünde): zeminler oraya da uzanır */
const KEN = { u: 0, a: 0 };
/** Hazır resimlerin yoğunluğu: video yapılırken ekranınkinden bağımsız */
const NET = { k: 0 };
function durum(d, i, e, q, T, el = {}, dk = {}) {
  const yer = {}; d.sahne.forEach((s, k) => (yer[s.t] = k));
  const S = { d, i, e, q, T, s: d.sahne[i], son: d.sahne.length - 1, w0: 0, adsiz: !!d.adsiz };
  S.yer = (t) => yer[t] ?? 99;
  S.E = (t, gen = 0.6) => env(q, S.yer(t), gen);
  S.dk = (t) => dk[t] || SIFIR; S.sn = (k) => (i > k ? el[k] ?? 9 : i === k ? e : 0);
  S.et = (t) => S.sn(S.yer(t)); S.z = (t, sn = 2, gec = AC) => cl((S.et(t) - gec) / sn);
  return S;
}
/** Kanca ve söz: önce merak cümlesi ile muzip eki, sonra küçük hikâye. o.alt: yazının oturacağı alt sınır */
function anlat(c, w, s, e, o) {
  if (!s.k) return; const x = o.hiza === 'left' ? o.x : w / 2, en = w - (o.hiza === 'left' ? o.x * 2 : 60), a = o.a ?? 1;
  const g = 1 - yum(seg(e, AC - 0.3, AC)), kk = (() => { let b = o.kb; while (bol(c, s.k, b, o.kkal, en).length > 2 && b > 24) b -= 1; return b; })(), kb = kk, ks = bol(c, s.k, kb, o.kkal, en);
  if (g > 0 && !o.kart) { const y0 = o.ky; ks.forEach((l, i) => { const u = o3(seg(e, 0.12 + i * 0.1, 0.6 + i * 0.1)); yaz(c, l, x, y0 + i * kb * 1.1 + (1 - u) * 16 - (1 - g) * 14, { boy: kb, kal: o.kkal, renk: o.renk, hiza: o.hiza, ara: -0.028, a: a * u * g, en }); }); if (s.e) parag(c, s.e, x, y0 + (ks.length - 1) * kb * 1.1 + 36 - (1 - g) * 14, { boy: o.eb || 19, kal: o.ekal || 500, renk: o.soluk, hiza: o.hiza, en, a: a * g * o3(seg(e, 1.0, 1.45)) }); }
  if (!s.s) return; const gc = AC + (s.gec ?? (o.gec || 0.5)), ar_ = s.ara ?? 0.8, v = yum(seg(e, gc, gc + 0.6)), v2 = yum(seg(e, gc + ar_, gc + ar_ + 0.6)); if (v <= 0) return;
  const ir = s.iri || 1, ab = 16.5 * ir, bol_ = (b) => s.s[0].split('\n').flatMap((q) => bol(c, q, b, o.skal, en)); let sb = (o.sb || 25) * ir, st = bol_(sb); if (s.iri) while (st.length > 2 && sb > 18) st = bol_((sb -= 0.5)); const at = bol(c, s.s[1], ab, o.akal || 400, en), y2 = o.alt - (s.kalk || 0) + (s.iri && !s.s[1] ? 14 : 0) - (at.length - 1) * ab * 1.39, y1 = y2 - ab * 1.94 - (st.length - 1) * sb * 1.16;
  st.forEach((l, i) => yaz(c, l, x, y1 + i * sb * 1.16 + (1 - v) * 12, { boy: sb, kal: o.skal, renk: o.renk, hiza: o.hiza, ara: -0.022, a: a * v })); at.forEach((l, i) => yaz(c, l, x, y2 + i * ab * 1.39 + (1 - v2) * 10, { boy: ab, kal: o.akal || 400, renk: o.soluk, hiza: o.hiza, a: a * v2 }));
}

/* ------------------------------------------------------------ yazı */
const AILE = 'Bricolage, "Bricolage Grotesque", system-ui, sans-serif';
/** Tek satır; en fazla genişliği aşarsa küçülür. Kapladığı genişliği döner */
function yaz(c, s, x, y, o = {}) {
  let { boy = 16, kal = 400, renk = '#fff', hiza = 'center', en = 1e9, ara = 0, a = 1 } = o;
  if (a <= 0.004) return 0;
  c.save();
  c.globalAlpha *= a;
  c.textAlign = hiza; c.textBaseline = 'alphabetic';
  const kur = () => { c.font = `${kal} ${boy}px ${AILE}`; if ('letterSpacing' in c) c.letterSpacing = `${ara * boy}px`; };
  kur();
  let g = c.measureText(s).width;
  if (g > en) { boy *= en / g; kur(); g = en; }
  c.fillStyle = renk;
  c.fillText(s, x + (hiza === 'center' ? (ara * boy) / 2 : 0), y);
  c.restore();
  return g;
}
/** Satırlara böler; son satırda tek kelime bırakmaz */
function bol(c, s, boy, kal, en) {
  c.save(); c.font = `${kal} ${boy}px ${AILE}`; if ('letterSpacing' in c) c.letterSpacing = '0px';
  const k = s.split(' '), dene = (g) => { const out = []; let l = ''; for (const w of k) { const t = l ? l + ' ' + w : w; if (c.measureText(t).width > g && l) { out.push(l); l = w; } else l = t; } out.push(l); return out; };
  let r = dene(en); const n = r.length;
  if (n > 1) for (let g = en * 0.96; g > en * 0.5; g -= en * 0.04) { const t = dene(g); if (t.length > n) break; r = t; }
  c.restore(); return r;
}
function parag(c, s, x, y, o) {
  const st = bol(c, s, o.boy, o.kal || 400, o.en), ar = o.boy * (o.satir || 1.4);
  st.forEach((l, i) => yaz(c, l, x, y + i * ar, o));
  return y + (st.length - 1) * ar;
}

/* ------------------------------------------------------------ Hohla el yazısı: src/lib/handwriting.ts cursiveHohla ile aynı noktalar */
const HOHLA = [[-0.25,0.05],[0.15,0.8],[0.45,1.7],[0.42,2.12],[0.26,1.95],[0.21,1.15],[0.19,0.35],[0.2,0],[0.27,0.52],[0.44,0.88],[0.63,0.93],[0.77,0.66],[0.8,0.22],[0.92,0],[1.1,0.16],[1.36,0.6],[1.62,0.95],[1.4,0.82],[1.27,0.42],[1.41,0.04],[1.68,0.1],[1.81,0.5],[1.67,0.92],[1.61,0.84],[1.8,0.85],[2.05,0.8],[2.3,1.4],[2.48,1.95],[2.4,2.14],[2.24,1.88],[2.21,1],[2.2,0],[2.26,0.5],[2.43,0.87],[2.62,0.93],[2.77,0.66],[2.8,0.22],[2.91,0],[3.08,0.18],[3.3,1],[3.47,1.82],[3.38,2.15],[3.21,1.86],[3.2,1],[3.24,0.22],[3.38,0],[3.56,0.16],[3.96,0.86],[3.74,0.96],[3.53,0.7],[3.49,0.3],[3.64,0.02],[3.88,0.2],[3.98,0.62],[4,0.96],[3.98,0.42],[4.03,0.05],[4.2,0.08],[4.38,0.32]];
const HOHLA_YOL = (() => {
  const out = [];
  for (let i = 0; i < HOHLA.length - 1; i++) {
    const p0 = HOHLA[Math.max(0, i - 1)], p1 = HOHLA[i], p2 = HOHLA[i + 1], p3 = HOHLA[Math.min(HOHLA.length - 1, i + 2)];
    for (let k = 0; k < 9; k++) { const t = k / 9, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); }
  }
  out.push(HOHLA[HOHLA.length - 1]);
  const s = 0.92 / 4.63, titre = (i) => Math.sin(i * 1.3) * 0.012 + Math.cos(i * 0.7) * 0.008;
  const p = out.map(([u, v], i) => [(u - 2.065) * s, -(v - 1.05 + titre(i) * 0.4) * s]);
  const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return { p, L };
})();
/** Noktalardan geçen yumuşak çizginin ilk `u` kadarı */
function cizgi(c, p, L, u, X, Y, s) {
  const top = L[L.length - 1] * cl(u);
  c.beginPath(); c.moveTo(X + p[0][0] * s, Y + p[0][1] * s);
  for (let i = 1; i < p.length - 1; i++) {
    if (L[i] >= top) { const f = (top - L[i - 1]) / (L[i] - L[i - 1] || 1); c.lineTo(X + kar(p[i - 1][0], p[i][0], f) * s, Y + kar(p[i - 1][1], p[i][1], f) * s); return; }
    c.quadraticCurveTo(X + p[i][0] * s, Y + p[i][1] * s, X + ((p[i][0] + p[i + 1][0]) / 2) * s, Y + ((p[i][1] + p[i + 1][1]) / 2) * s);
  }
  const e = p[p.length - 1]; c.lineTo(X + e[0] * s, Y + e[1] * s);
}
/** stil A: uygulamanın açılışındaki mürekkep (src/components/marka/yazi.tsx). stil E: uygulama simgesindeki (simge-e.svg) */
function hohla(c, cx, cy, en, o = {}) {
  const { u = 1, stil = 'A', a = 1 } = o;
  if (u <= 0 || a <= 0.004) return;
  const { p, L } = HOHLA_YOL, k = (stil === 'E' ? 0.0353 : 0.042) * en, x0 = cx - en * 0.46, x1 = cx + en * 0.46;
  c.save(); c.globalAlpha *= a; c.lineCap = c.lineJoin = 'round';
  if (stil === 'E') {
    c.save(); c.globalAlpha *= 0.07; c.strokeStyle = '#3A1A22'; for (const g of [1.5, 1.2, 0.95]) { c.lineWidth = k * g; cizgi(c, p, L, u, cx, cy + k * 0.3, en); c.stroke(); } c.restore();
    const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, '#E8834E'); g.addColorStop(0.5, '#DE5F5C'); g.addColorStop(1, '#C4416C');
    c.strokeStyle = g; c.lineWidth = k; cizgi(c, p, L, u, cx, cy, en); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.24)'; c.lineWidth = k * 0.22; cizgi(c, p, L, u, cx - k * 0.14, cy - k * 0.2, en); c.stroke();
  } else {
    c.save(); c.strokeStyle = 'rgb(255,190,140)'; for (const [g, al] of [[2.2, 0.06], [1.75, 0.09], [1.35, 0.12]]) { c.globalAlpha = al * a; c.lineWidth = k * g; cizgi(c, p, L, u, cx, cy, en); c.stroke(); } c.restore();
    const g = c.createLinearGradient(cx - en / 2, cy - en / 4, cx + en / 2, cy + en / 4); g.addColorStop(0, '#FFC27A'); g.addColorStop(0.5, '#FF8A6B'); g.addColorStop(1, '#F06A86');
    c.strokeStyle = g; c.lineWidth = k; cizgi(c, p, L, u, cx, cy, en); c.stroke();
  }
  c.restore();
}

/* ------------------------------------------------------------ silüet (couple-shape.ts) ve dans (video-dans-temiz.ts) */
const dansOn = new Map();
function dansYol(i) {
  while (!window.DANS[i] && i > 0) i--; // yalnız iki karede biri taşınır (scripts/hikaye-uret.mjs)
  if (dansOn.has(i)) return dansOn.get(i);
  const kod = window.DANS[i], b = new Path2D(), n = kod.length, D = (j) => { const c = kod.charCodeAt(j); return (c > 92 ? c - 1 : c) - 35; };
  let xs = [], ys = [], k = 0;
  while (k <= n) {
    const c = k < n ? kod.charCodeAt(k) : 33;
    if (c === 33) {
      const m = xs.length;
      if (m >= 3) { b.moveTo((xs[m - 1] + xs[0]) / 2, (ys[m - 1] + ys[0]) / 2); for (let j = 0; j < m; j++) { const j2 = (j + 1) % m; b.quadraticCurveTo(xs[j], ys[j], (xs[j] + xs[j2]) / 2, (ys[j] + ys[j2]) / 2); } b.closePath(); }
      xs = []; ys = []; k++; continue;
    }
    const v = D(k);
    if (!xs.length || v === 0) { const o = xs.length ? k + 1 : k; xs.push(D(o) * 91 + D(o + 1)); ys.push(D(o + 2) * 91 + D(o + 3)); k = o + 4; }
    else { const m = xs.length; xs.push(xs[m - 1] + v - 45); ys.push(ys[m - 1] + D(k + 1) - 45); k += 2; }
  }
  if (dansOn.size > 40) dansOn.delete(dansOn.keys().next().value);
  dansOn.set(i, b); return b;
}
/** Dansın ayakların da göründüğü bölümü; uçlarda yavaşlayıp geri döner, hiç kesilmez */
const DANS_A = 150, DANS_B = 590;
const dansKare = (t) => Math.round(kar(DANS_A, DANS_B, 0.5 - 0.5 * Math.cos((t * Math.PI) / 9)));
/** Tek kişinin silüeti: avatarı olmayan (ya da karesi daha gelmemiş) kişi */
function tekKisi(c, i, x, ayak, boy, renk) { const k = BEDEN[i] === 'kadin' || (!BEDEN[i] && BEDEN[1 - i] !== 'kadin' && i === 1) ? 'kadin' : 'erkek', T = window.TEK[k], s = boy / T.boy; c.save(); c.translate(x, ayak); c.scale(s, s); c.translate(-T.cx, -T.ayak); c.fillStyle = renk; c.fill(dansYol(k), 'evenodd'); c.restore(); }
function dans(c, cx, ayak, boy, kare, renk = '#07040A') { const s = boy / 1000; c.save(); c.translate(cx - 298 * s, ayak - 1000 * s); c.scale(s / 2, s / 2); c.fillStyle = renk; c.fill(dansYol(kare), 'evenodd'); c.restore(); }

const DANS_SON = 590;
/** İmza çıkartması: açılış ekranının son karesi (silüet + yazı), arka plansız, krem kenarlı. x: orta, alt: alt kenar, boy: toplam boy */
function cikartma(c, x, alt, boy, a = 1) {
  const en = boy * 0.72, b = boy * 0.8, s = b / 1000, cy = alt - en * 0.25, ay = alt - en * 0.4, k = boy * 0.05, { p, L } = HOHLA_YOL;
  c.save(); c.globalAlpha *= a; c.lineJoin = c.lineCap = 'round';
  c.save(); c.shadowColor = 'rgba(10,4,14,.45)'; c.shadowBlur = boy * 0.16; c.shadowOffsetY = boy * 0.06; c.strokeStyle = '#FFF4E6'; c.lineWidth = en * 0.042 + k * 1.7; cizgi(c, p, L, 1, x, cy, en); c.stroke(); c.restore();
  c.save(); c.translate(x - 298 * s, ay - 1000 * s); c.scale(s / 2, s / 2); c.strokeStyle = '#FFF4E6'; c.lineWidth = (k * 2) / (s / 2); c.stroke(dansYol(DANS_SON)); c.fillStyle = '#FFF4E6'; c.fill(dansYol(DANS_SON)); c.restore();
  c.strokeStyle = '#FFF4E6'; c.lineWidth = en * 0.042 + k * 1.7; cizgi(c, p, L, 1, x, cy, en); c.stroke();
  dans(c, x, ay, b, DANS_SON, '#1A0F16');
  const g = c.createLinearGradient(x - en / 2, 0, x + en / 2, 0); g.addColorStop(0, '#F59A4E'); g.addColorStop(0.5, '#F2705A'); g.addColorStop(1, '#DB4E74');
  c.strokeStyle = g; c.lineWidth = en * 0.046; cizgi(c, p, L, 1, x, cy, en); c.stroke(); c.restore();
}

/* ------------------------------------------------------------ hazır küçük resimler */
const isikOn = {};
/** Yumuşak ışık lekesi (bulanıklık yerine: her tarayıcıda hızlı) */
function isik(c, x, y, r, renk, a = 1) {
  if (a <= 0.004 || r <= 0) return;
  let s = isikOn[renk];
  if (!s) { s = isikOn[renk] = tuval(128, 128); const g = s.getContext('2d'), R = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 8; i++) { const t = i / 8; R.addColorStop(t, rgba(renk, Math.pow(1 - t, 2.2))); } g.fillStyle = R; g.fillRect(0, 0, 128, 128); }
  const o = c.globalAlpha; c.globalAlpha = o * a; c.drawImage(s, x - r, y - r, r * 2, r * 2); c.globalAlpha = o;
}
let kumT = null;
/** İnce kâğıt / film dokusu */
/* Doku işlemcide durur (willReadFrequently): ekran kartında durunca Android 13-16'da onunla yapılan desenden sonra çizilen her şey (yazı, çivi, bazen bütün kart) kayboluyordu */
function kumDoku() { if (kumT) return kumT; kumT = tuval(180, 180); const g = kumT.getContext('2d', { willReadFrequently: true }), d = g.createImageData(180, 180), r = rastgele(7); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return kumT; }
/** Hazır resmin desende kullanılacak işlemcideki kopyası; bir kez alınır (neden: kumDoku) */
function desenlik(t) { if (!t.islemci) { const k = (t.islemci = tuval(t.width, t.height)); k.getContext('2d', { willReadFrequently: true }).drawImage(t, 0, 0); } return t.islemci; }
function kum(c, w, h, a, kip = 'soft-light') { c.save(); c.globalAlpha = a; c.globalCompositeOperation = kip; c.fillStyle = c.createPattern(kumDoku(), 'repeat'); c.fillRect(0, 0, w, h); c.restore(); }
function kalp(c, x, y, r) { c.beginPath(); c.moveTo(x, y + r * 0.95); c.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.8, y - r * 1.15, x, y - r * 0.4); c.bezierCurveTo(x + r * 0.8, y - r * 1.15, x + r * 1.5, y - r * 0.1, x, y + r * 0.95); c.closePath(); }
let gulT = {};
/** Bellek geri alınınca ışıkların ve güllerin hazır resimleri de boşalır: onlar da atılır */
const ortakSil = () => { for (const k in isikOn) delete isikOn[k]; gulT = {}; };
/** Gül: iç içe taç yaprakları; bir kez çizilir */
function gulResmi(ana = '#D8505F') {
  if (gulT[ana]) return gulT[ana];
  const N = 220, t = tuval(N, N), g = t.getContext('2d'), r = rastgele(11); g.translate(N / 2, N / 2);
  const kat = [[5, 62, 58, 0], [5, 48, 50, 0.6], [4, 34, 40, 0.2], [3, 21, 30, 0.9], [2, 10, 20, 0.3]];
  kat.forEach(([n, uz, b, f], k) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(f + (i / n) * TAU + r() * 0.2); const G = g.createRadialGradient(uz * 0.2, 0, 4, uz * 0.6, 0, b * 1.15); G.addColorStop(0, kari(ana, '#2A0610', 0.62 - k * 0.05)); G.addColorStop(0.62, kari(ana, '#5A1020', 0.12)); G.addColorStop(1, kari(ana, '#FFD9CC', 0.32)); g.fillStyle = G; g.shadowColor = 'rgba(30,4,12,.55)'; g.shadowBlur = 9; g.shadowOffsetX = -2; g.beginPath(); g.ellipse(uz * 0.62, 0, b * 0.72, b * 0.8, 0, 0, TAU); g.fill(); g.restore(); } });
  return (gulT[ana] = t);
}
/* parmakla rakamlar: noktalardan sayı kurmak için */
const RY = { 0: ['M.3 0C.08 0 0 .25 0 .5C0 .78 .1 1 .3 1C.52 1 .6 .76 .6 .5C.6 .22 .5 .01 .27 .01', 0.6], 1: ['M0 .24L.24 0L.25 1', 0.26], 2: ['M.03 .26C.05 .07 .19 0 .31 0C.47 0 .57 .11 .57 .27C.57 .5 .25 .68 .02 .99L.6 .98', 0.6], 3: ['M.05 .1C.2 -.04 .54 -.03 .54 .23C.54 .42 .38 .47 .24 .47C.42 .47 .6 .55 .6 .73C.6 1.03 .18 1.07 0 .87', 0.6], 4: ['M.4 0L0 .68L.64 .67', 0.64, 'M.46 .36L.46 1'], 5: ['M.12 .02L.07 .44C.2 .33 .6 .32 .6 .67C.6 1.01 .2 1.07 0 .87', 0.6, 'M.12 .02L.55 .01'], 6: ['M.46 0C.2 .15 0 .4 0 .68C0 .9 .13 1 .3 1C.47 1 .6 .87 .6 .68C.6 .5 .47 .38 .3 .38C.15 .38 .03 .5 0 .66', 0.6], 7: ['M0 .01L.58 0C.4 .3 .25 .65 .2 1', 0.58], 8: ['M.5 .1C.4 -.03 .1 -.02 .07 .2C.05 .5 .6 .45 .6 .75C.6 1.06 0 1.08 0 .76C0 .48 .52 .46 .53 .2C.53 .15 .52 .12 .49 .09', 0.6], 9: ['M.57 .3C.55 .5 .42 .6 .28 .6C.12 .6 0 .48 0 .3C0 .1 .13 0 .3 0C.48 0 .59 .12 .59 .32C.59 .66 .5 .85 .32 1', 0.6] };
const DARBE = {};
const orne = (yol) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('d', yol); const T = s.getTotalLength(), n = Math.max(12, Math.round(T * 26)), p = [], L = []; for (let i = 0; i <= n; i++) { const a = s.getPointAtLength((T * i) / n); p.push([a.x + Math.sin(i * 0.5) * 0.003, a.y + Math.cos(i * 0.37) * 0.003]); L.push((T * i) / n); } return { p, L, T }; };
const darbeler = (r) => DARBE[r] || (DARBE[r] = [orne(RY[r][0]), ...(RY[r][2] ? [orne(RY[r][2])] : [])]);
const sayiEn = (s, b, ar = 0.2) => [...s].reduce((t, r) => t + RY[r][1] * b + ar * b, -ar * b);
/** n noktayı sayının çizgilerine eşit aralıkla dizer: rakam, günlerin kendisinden */
function noktaliSayi(s, n) { const D = []; let X = 0; for (const r of s) { for (const d of darbeler(r)) D.push([d, X]); X += RY[r][1] + 0.3; } const T = D.reduce((t, [d]) => t + d.T, 0), P = [], G = []; let kalan = n; D.forEach(([d, x], i) => { const m = i === D.length - 1 ? kalan : Math.max(1, Math.round((n * d.T) / T)); kalan -= m; G.push([P.length, m]); for (let k = 0; k < m; k++) { const t = m === 1 ? 0.5 * d.T : (k / (m - 1)) * d.T; let a = 1; while (a < d.L.length - 1 && d.L[a] < t) a++; const f = (t - d.L[a - 1]) / (d.L[a] - d.L[a - 1] || 1); P.push([x + kar(d.p[a - 1][0], d.p[a][0], f), kar(d.p[a - 1][1], d.p[a][1], f)]); } }); const ar = T / n; for (let t = 0; t < (n / s.length < 9 ? 0 : 24); t++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], u = Math.hypot(dx, dy) || 1e-3, m = ar * 0.86 - u; if (m > 0) { const k = (m * 0.25) / u, ax = dx || 0.01, ay = dy || 0.01; P[i][0] -= ax * k; P[i][1] -= ay * k; P[j][0] += ax * k; P[j][1] += ay * k; } } return { P, G, en: X - 0.3, ara: ar }; }

/* ------------------------------------------------------------ ağaç: src/lib/agac.ts, uygulamadaki iskelet ve yapraklar */
/* AGAC: agac.js */
const agacOn = {};
/** n yaprak: her yaprak bir buğu. İskelet uygulamadakiyle aynı hesaptan */
function agacHazir(n, eski = 0) { const k = n + '|' + eski + TOHUM.s; if (agacOn[k]) return agacOn[k]; const t = AGAC.tohumla(TOHUM.s), d = AGAC.buyut(AGAC.iskelet(t), 0.62), al = AGAC.kapsam(d), r = AGAC.rasgele(t + 3); const Y = AGAC.yapraklar(d, t, 0.62, 1).map((y) => ({ ...y, z: r() })).sort((a, b) => a.z - b.z), sec = []; let m = 0.075; while (sec.length < n && m > 0.004) { for (const y of Y) { if (sec.length >= n) break; if (!y.al && sec.every((s) => Math.hypot(s.x - y.x, s.y - y.y) > m)) { y.al = 1; sec.push(y); } } m *= 0.88; } sec.forEach((y, i) => { y.sira = i; }); return (agacOn[k] = { d, al, Y: sec, r: Math.min(0.036, 0.36 / Math.sqrt(n)) }); }
/** o: cx, zemin, boy, u (0..1 büyüme), kabuk, ton[3], yeni (şu kadarı son ayın), yeniTon, T, sal, kar */
function agacCiz(c, n, o) {
  if (n > 420) { o = { ...o, yeni: Math.round(((o.yeni || 0) * 420) / n) }; n = 420; } // dal sayısı bellidir: daha çoğu yeşil bir leke olurdu
  const A = agacHazir(n); if (!A.x0) { A.al.D = Math.max(...A.d.map((p) => Math.hypot(p.x1, p.y1))); A.x0 = Math.min(...A.Y.map((y) => y.x)); A.x1 = Math.max(...A.Y.map((y) => y.x)); } const k = Math.min(o.boy / A.al.boy, (o.en || 1e9) / (A.x1 - A.x0 + 0.1)), CX = o.cx - ((A.x0 + A.x1) / 2) * k; o = { ...o, cx: CX }; const X = (x, y) => o.cx + x * k + (o.sal || 0) * y * y * 46 + Math.sin(o.T * 0.8 + y * 3) * y * 1.6, Y = (y) => o.zemin - y * k, g = cl(o.u * 1.6);
  const ciz = (dx, dy, renk) => { c.fillStyle = renk; c.beginPath(); for (const p of A.d) { const v = cl((g * A.al.D * 1.06 - Math.hypot(p.x0, p.y0)) / Math.max(0.015, Math.abs(Math.hypot(p.x1, p.y1) - Math.hypot(p.x0, p.y0)))); if (p.e < 0.02 || v <= 0) continue; const x0 = X(p.x0, p.y0) + dx, y0 = Y(p.y0) + dy, x1 = kar(x0, X(p.x1, p.y1) + dx, v), y1 = kar(y0, Y(p.y1) + dy, v), L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L, a = Math.max(0.7, p.w0 * k), b = Math.max(0.5, p.w1 * k) * (0.4 + 0.6 * v); c.moveTo(x0 - nx * a, y0 - ny * a); c.lineTo(x1 - nx * b, y1 - ny * b); c.lineTo(x1 + nx * b, y1 + ny * b); c.lineTo(x0 + nx * a, y0 + ny * a); c.closePath(); c.moveTo(x1 + b, y1); c.arc(x1, y1, b, 0, TAU); } const G = A.d[0], q = G.w0 * k * g, hk = q * 2.4, kx = X(kar(G.x0, G.x1, cl(hk / k / (G.y1 - G.y0))), G.y0) + dx, gx = X(G.x0, G.y0) + dx, qz = kar(G.w0, G.w1, cl(hk / k / (G.y1 - G.y0))) * k * g; c.moveTo(gx - q * 2.1, o.zemin + 3 + dy); c.quadraticCurveTo(gx - q * 0.98, o.zemin - q * 0.3 + dy, kx - qz, o.zemin - hk + dy); c.lineTo(kx + qz, o.zemin - hk + dy); c.quadraticCurveTo(gx + q * 1.02, o.zemin - q * 0.3 + dy, gx + q * 2.1, o.zemin + 3 + dy); c.closePath(); c.fill(); };
  if (o.golge) ciz(3, 5, 'rgba(2,5,18,.4)'); ciz(0, 0, o.kabuk);
  if (o.yeni > n * 0.7) o.yeni = 0; // neredeyse hepsi yeniyse ayırmanın anlamı kalmaz
  const lu = cl((o.u - 0.3) / 0.7) * 1.25; A.Y.forEach((y) => { const v = o3(cl((lu - (y.sira / n)) * 6)); if (v <= 0) return; const yeni = o.yeni && y.sira >= n - o.yeni, r = A.r * k * v * (0.85 + y.z * 0.5) * (yeni ? 1.12 : 1), x = X(y.x, y.y), Q = Y(y.y), a = y.aci + Math.sin(o.T * 1.3 + y.z * 9) * 0.12 + (o.sal || 0) * 0.9, C = Math.cos(a) * r, Z = -Math.sin(a) * r; const yol = (dx, dy) => { c.beginPath(); c.moveTo(x - C + dx, Q - Z + dy); c.quadraticCurveTo(x - Z * 0.8 + dx, Q + C * 0.8 + dy, x + C + dx, Q + Z + dy); c.quadraticCurveTo(x + Z * 0.8 + dx, Q - C * 0.8 + dy, x - C + dx, Q - Z + dy); }; if (o.golge) { c.fillStyle = 'rgba(2,5,18,.34)'; yol(1.4, 2.6); c.fill(); } c.fillStyle = yeni ? o.yeniTon : o.ton[y.ton]; yol(0, 0); c.fill(); if (o.golge) { c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x - C, Q - Z); c.lineTo(x + C, Q + Z); c.stroke(); } if (yeni && o.kar) { const f = C > 0 ? -1 : 1; c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(x - C * 0.92, Q - Z * 0.92); c.quadraticCurveTo(x - f * Z * 0.92, Q + f * C * 0.92, x + C * 0.92, Q + Z * 0.92); c.quadraticCurveTo(x - f * Z * 0.2, Q + f * C * 0.2, x - C * 0.92, Q - Z * 0.92); c.fill(); } });
}

/* ------------------------------------------------------------ avatarlar: uygulamanın 3B sahnesinden alınmış kareler */
const AVI = {}, avKagit = new Map();
/** Kimin avatarı var: yoksa o kişi silüet görünür */
const AVVAR = { e: false, k: false }, AVAD = { bDur: 'eDur', bSev: 'eSev', bTuh: 'eTuh', sDur: 'kDur', sSev: 'kSev', sTuh: 'kTuh' };
const avYukle = (V) => Promise.all(Object.entries(V || {}).map(([k, v]) => Promise.all(v.kare.map((u) => new Promise((r) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => r(i)); i.onerror = () => r(null); i.src = u; }))).then((l) => { if (l.every(Boolean)) AVI[AVAD[k] || k] = { ...v, kare: l }; })));
/** Sahnenin ışığına giren hâli: gölge yanı ana renge, ışık yanı şeftaliye döner; kâğıtta krem kesik kenar ve kâğıt dokusu */
function avIsik(im, o) {
  const k = `${o.siluet || ''}${o.key || ''}|${o.kagit ? 1 : 0}|${o.az ? 1 : 0}`; let m = avKagit.get(im); if (!m) avKagit.set(im, (m = {})); if (m[k]) return m[k];
  const P = o.kagit ? 26 : 16, t = tuval(im.width + P * 2, im.height + P * 2), r = tuval(im.width, im.height), a = r.getContext('2d'), g = t.getContext('2d'), W = im.width, H = im.height; a.drawImage(im, 0, 0); a.globalCompositeOperation = 'source-atop';
  if (o.siluet) { a.fillStyle = o.siluet; a.fillRect(0, 0, W, H); } else if (o.ton) { a.globalAlpha = o.az ? 0.13 : 0.2; a.fillStyle = o.ton; a.fillRect(0, 0, W, H); a.globalAlpha = 1; a.globalCompositeOperation = 'soft-light'; const G = a.createLinearGradient(0, 0, W, H); G.addColorStop(0, 'rgba(255,226,190,.75)'); G.addColorStop(0.5, 'rgba(255,226,190,.12)'); G.addColorStop(1, rgba(o.ton, 0.6)); a.fillStyle = G; a.fillRect(0, 0, W, H); const Q = a.createLinearGradient(0, H * 0.55, 0, H); Q.addColorStop(0, rgba(o.ton, 0)); Q.addColorStop(1, rgba(o.ton, 0.55)); a.fillStyle = Q; a.fillRect(0, 0, W, H); a.globalCompositeOperation = 'source-atop'; }
  const kes = () => { a.globalAlpha = 1; a.globalCompositeOperation = 'destination-in'; a.drawImage(im, 0, 0); a.globalCompositeOperation = 'source-atop'; }; kes();
  if (o.kagit) { a.globalAlpha = 0.1; a.fillStyle = '#FFF1DC'; a.fillRect(0, 0, W, H); a.globalAlpha = 0.15; a.globalCompositeOperation = 'soft-light'; a.fillStyle = a.createPattern(kumDoku(), 'repeat'); a.fillRect(0, 0, W, H); kes(); const s = tuval(t.width, t.height), z = s.getContext('2d'), K = Math.max(5, H * 0.0085); for (let i = 0; i < 28; i++) { const f = (i / 28) * TAU; z.drawImage(im, P + Math.cos(f) * K, P + Math.sin(f) * K); } z.globalCompositeOperation = 'source-in'; z.fillStyle = '#FBF1DF'; z.fillRect(0, 0, s.width, s.height); g.save(); g.shadowColor = 'rgba(2,5,18,.5)'; g.shadowBlur = 16; g.shadowOffsetX = 5; g.shadowOffsetY = 9; g.drawImage(s, 0, 0); g.restore(); }
  else { /* kenar ışığı: giysinin rengi sahneye karışsa da kişi ayrılır */ const s = tuval(t.width, t.height), z = s.getContext('2d'); for (const [X, Y] of [[-1, -1], [1, -1], [-1.4, 0], [1.4, 0], [0, -1.6]]) z.drawImage(im, P + X * H * 0.0024, P + Y * H * 0.0024); z.globalCompositeOperation = 'source-in'; const G = z.createLinearGradient(0, 0, 0, t.height); G.addColorStop(0, '#FFF1DC'); G.addColorStop(0.7, rgba('#FFE3C2', 0.75)); G.addColorStop(1, rgba('#FFE3C2', 0)); z.fillStyle = G; z.fillRect(0, 0, s.width, s.height); g.save(); g.shadowColor = rgba(kari(o.ton || '#1A0F2A', '#0A0414', 0.5), 0.55); g.shadowBlur = 14; g.shadowOffsetY = 3; g.drawImage(s, 0, 0); g.restore(); }
  g.imageSmoothingQuality = 'high'; g.drawImage(r, P, P); t.P = P; return (m[k] = t);
}
/** tur: 'sar' (sarılıp dans), 'yan' (el ele), 'eDur','kDur','eSev','kSev','eTuh'. boy: erkeğin boyu px */
function avatar(c, tur, t, x, ayak, boy, o = {}) {
  const cift = tur === 'sar' || tur === 'yan', var_ = cift ? AVVAR.e && AVVAR.k : AVVAR[tur[0]];
  const A = AVI[tur]; if (!A || !var_) { const r = o.yedek || kari(o.ton || '#2A1A3A', '#0A0414', 0.72); if (cift) dans(c, x, ayak, boy, DANS_SON, o.yedek || '#1A0F16'); else tekKisi(c, tur[0] === 'k' ? 1 : 0, x, ayak, boy, r); return; }
  const n = A.kare.length, f = ((Math.max(0, t) * (A.fps || 7)) % (n * 2 - 2 || 1)), z = n > 1 ? (f > n - 1 ? 2 * n - 2 - f : f) : 0, i = Math.min(n - 1, NET.k ? Math.floor(z) : Math.round(z)), q = avIsik(A.kare[i], o), P = q.P, s = boy / A.boy; if (o.w) x = cl(x, A.cx * s + 5, o.w - (q.width - P * 2 - A.cx) * s - 5); c.imageSmoothingQuality = 'high'; const koy_ = (q) => c.drawImage(q, x - (A.cx + P) * s, ayak - (A.ayak + P) * s, q.width * s, q.height * s); koy_(q);
  // Videoda kare kare görünmesin: iki kare arası eriyerek geçer
  const r = z - i; if (NET.k && r > 0.02 && i + 1 < n) { const a = c.globalAlpha; c.globalAlpha = a * yum(r); koy_(avIsik(A.kare[i + 1], o)); c.globalAlpha = a; }
}
/* ------------------------------------------------------------ iki tasarımın ortak iskeleti */
/** Her ayın kendi rengi: koyu, derin, ana, açık, yazı. Ocak'tan Aralık'a. Ana renkler uygulamadakilerle aynı (src/lib/recap.ts MONTH_TINT): kapak, hikâye ve ay adları tek renk */
const AYPAL = [
  ['#171C30', '#445480', '#C9D1EA', '#DEE4F5', '#F6F8FF'], ['#3A0B14', '#8E1F30', '#E5484D', '#FBB1AB', '#FFEDEA'], ['#0B2B26', '#1C6656', '#58BE9C', '#AEE6D0', '#E8FAF2'],
  ['#3B1030', '#8A2C66', '#EC7FB2', '#F9C3DC', '#FFEDF6'], ['#14301A', '#35703A', '#86C76B', '#C9EAB4', '#F2FBE9'], ['#3A2608', '#8A5A14', '#E9B04A', '#F8DDA0', '#FFF7E4'],
  ['#40170F', '#98402E', '#FF9A7A', '#FFD0BD', '#FFF1EA'], ['#08303A', '#126878', '#3FB7C4', '#A8E3E8', '#E6FAFB'], ['#2B0C1B', '#6C2443', '#B04A70', '#EBB3C8', '#FCEBF2'],
  ['#331405', '#86420F', '#D9701F', '#F6BE8C', '#FFEFE0'], ['#21123B', '#482B82', '#9C7BEA', '#CBB8F7', '#F0EAFF'], ['#0A2240', '#15558C', '#4FA3E3', '#A9D4F5', '#E8F4FD'],
].map(([k, d, m, a, p], i, L) => ({ k, d, m, a, p, sonra: L[(i + 1) % 12][2] }));
const YILPAL = { k: '#3A0F22', d: '#8A2142', m: '#F0624F', a: '#FFB199', p: '#FFEFE4', sonra: '#FFD9A0' };
const pal = (d) => (d.yilMi ? YILPAL : AYPAL[d.m]), MER = '#FF7F5E', SEF = '#FFCBA6';
/** 0 kış, 1 bahar, 2 yaz, 3 güz */
const mev = (d) => Math.floor(((d.m + 1) % 12) / 3);
/** Ağacın mevsimi: yaprak tonları, gövde, bu ayın yaprakları */
const agacRenk = (d, kagit) => { const s = mev(d), T = [kagit ? ['#2F5A48', '#4C7C62', '#86AE8E'] : ['#2A4638', '#47705A', '#7FA187'], ['#4E8A4A', '#7DB45F', '#B8DA84'], ['#2F6B3C', '#4C9150', '#86BE68'], kagit ? ['#8A3F1C', '#C4682E', '#EDAA44'] : ['#6E3318', '#B8602A', '#E8A23C']][s]; return { ton: T, yeniTon: s === 1 ? '#FFC4D8' : s === 2 ? '#F4F0A8' : s === 0 && !kagit ? '#F4F8FF' : kagit ? '#FFD9B0' : SEF, kar: s === 0 }; };
const zipla = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + Math.pow(2, -9 * x) * Math.sin((x * 8.5 - 0.75) * (TAU / 3.4)));
/** Kartın altı: adlar ve imza çıkartması aynı tabanda. İki tasarımda da aynı yerde */
function kartAlt(c, d, s, renk) { if (s.ad) yaz(c, `${ADLAR[0]} ve ${ADLAR[1]}`, 28, 612, { boy: 19, kal: 600, renk, hiza: 'left', ara: -0.015, en: 222 }); cikartma(c, 300, 616, 100); }
/** Kart sözü: tek güçlü cümle, dengeli satırlar; seçilen ekler altında okunur boyda. Çıkartmanın yanına inen satır kısalır */
function kartSoz(c, bas, alt, y, o) {
  alt = alt.filter(Boolean); const EN = (Y, b) => (Y + b * 0.25 < 508 ? 304 : 224), gz = (s, b, k) => { c.font = `${k} ${b}px ${AILE}`; return c.measureText(s).width * (1 - 0.012); };
  const sar = (s, b, k, Y0, lh, f = 1) => { const L = ['']; for (const w of s.split(' ')) { const t = L[L.length - 1], n = t ? t + ' ' + w : w, E = EN(Y0 + (L.length - 1) * lh, b); if (t && gz(n, b, k) > (E > 300 ? E * f : E)) L.push(w); else L[L.length - 1] = n; } return L; };
  c.save(); let b = o.b || 22, st, A, son; for (; b > 15; b -= 0.5) { const lh = b * 1.18; st = sar(bas, b, o.kal, y, lh); { const n = st.length, bed = (L) => { const G = L.map((l) => gz(l, b, o.kal)), m = Math.max(...G); return G.reduce((t, g) => t + (m - g) ** 2, 0); }; let eb = bed(st); for (let f = 0.98; f > 0.5; f -= 0.02) { const t = sar(bas, b, o.kal, y, lh, f); if (t.length === n && bed(t) < eb) { st = t; eb = bed(t); } } } for (const ar of [20, 18]) { let Y = y + (st.length - 1) * lh + 24; A = []; for (const a of alt) for (const l of sar(a, 14.5, o.akal || 500, Y, ar)) { A.push([l, Y]); Y += ar; } son = A.length ? Y - ar : Y - 24; if (son <= 584) break; } if (son <= 584 && st.every((l, i) => gz(l, b, o.kal) <= EN(y + i * lh, b))) break; } c.restore();
  st.forEach((l, i) => yaz(c, l, 28, y + i * b * 1.18, { boy: b, kal: o.kal, renk: o.renk, hiza: 'left', ara: -0.022 })); A.forEach(([l, Y]) => yaz(c, l, 28, Y, { boy: 14.5, kal: o.akal || 500, renk: o.soluk, hiza: 'left', en: Y > 508 ? 226 : 304 }));
}
/** Son sahnenin ortak düzeni: kapı üstte, imza ve adlar ortada, altında "Hohla'yı aç" düğmesi ile üç küçük iş */
const sonYer = (w, h) => { const en = Math.min(w * 0.44, h * 0.19); return { en, yer: h - 186 - en * 0.62, logo: h - 186 - en * 0.24 }; };
function sonYazi(c, w, h, S, k, e, renk, soluk, a = 1) { const Q = sonYer(w, h), x = w / 2, s = S.d.sahne[k].s; hohla(c, x, Q.logo, Q.en, { u: io3(seg(e, 0.9, 2.3)), a }); yaz(c, S.d.sahne[k].adsiz ? '' : `${ADLAR[0]} ve ${ADLAR[1]}`, x, h - 152, { boy: 17, kal: 600, renk, en: w - 48, a: a * o3(seg(e, 1.6, 2.3)) }); [0, 1].forEach((j) => yaz(c, s[j], x, 80 + j * 27, { boy: 23, kal: 600, renk: j ? soluk : renk, ara: -0.02, en: w - 100, a: a * o3(seg(e, 0.2 + j * 1.5, 0.9 + j * 1.5)) })); }

/** Kapanış kapısı: gelecek ayın ışığı aralıktan sızar, içi görünmez. ac: 0..1 */
function kapiYol(c, x, alt, W, H) { c.beginPath(); c.moveTo(x - W / 2, alt); c.lineTo(x - W / 2, alt - H + W / 2); c.arc(x, alt - H + W / 2, W / 2, Math.PI, TAU); c.lineTo(x + W / 2, alt); c.closePath(); }


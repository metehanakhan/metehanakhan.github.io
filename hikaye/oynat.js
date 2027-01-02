/* Oynatıcı: uygulamayla konuşma (src/lib/hikaye/tur.ts), sahne saati, dokunuş (dokun, sürükle, basılı tut), geçişler, an kartları, paylaş adımı */
(() => {
  const $ = (s) => document.querySelector(s), sah = $('#sahne'), tv = $('#tuval'); let c = tv.getContext('2d', { alpha: false });
  /** W, H: sahnenin kendi ölçüsü (en az 340x560); ol: ekrana büyütme; US, AL: çentik ve alt çubuk (sahne ölçüsünde) */
  let W = 386, H = 702, ol = 1, US = 0, AL = 0, guv = { ust: 0, alt: 0 }, V = null, acik = '', gor = 'birlikte', d = null, i = 0, e = 0, q = 0, qa = 0, qt = 1, qs = 0.9, T = 0, dur = false, uyku = false, gir = 1, son = 0, el = {}, px = 193, py = 350, elle = false;
  const SUR = (s) => s.sure || SURELER[s.t];
  /** Avatar kareleri değişince artar: eski avatarla yapılmış video yeniden yapılır */
  let avSurum = 0, veriSurum = 0;
  /** Video karesi çizilirken ilerleme çubuğu ve dokunma daveti çizilmez */
  let film = false;
  let bek = 0, hed = null, hedH = 1, vt = 9, vno = 0;
  const dk = {};

  /* ---- uygulamaya söz. Web'de dokunuşun içinde doğrudan çağrılır: iPhone paylaşımı ve panoyu ancak öyle açar */
  function olay(o) { try { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({ kaynak: 'hikaye', ...o })); else if (window.hohlaHikayeOlay) window.hohlaHikayeOlay(o); } catch {} }
  const titre = (guc) => olay({ tur: 'titres', guc });
  const hatalar = new Set(); function hata(x) { const m = String((x && x.stack) || x).slice(0, 400); if (hatalar.has(m) || hatalar.size > 5) return; hatalar.add(m); olay({ tur: 'hata', mesaj: m }); }
  addEventListener('error', (ev) => hata(ev.error || ev.message));

  /** Tek aylar Renk, çift aylar Kâğıt; yılın ilk yarısı Renk, sonrası Kâğıt */
  const ayStil = (d_) => (gor === 'renk' ? 'R' : d_.yilMi ? 'B' : d_.m % 2 ? 'K' : 'R');
  function hazirla(d_) { const st = ayStil(d_), n = Object.create(d_), R = d_.sahne.R, K = d_.sahne.K, g = Math.ceil(R.length / 2); n.stil = st; n.sahne = st === 'B' ? R.map((s, k) => (k < g ? { ...s, st: 'R' } : { ...K[k], st: 'K' })) : d_.sahne[st].map((s) => ({ ...s, st })); return n; }
  const bul = (a) => (a.yil ? V.yillar.find((x) => x.id === a.yil) : V.aylar.find((x) => x.id === a.ay));
  const temizle = () => { RENK.temizle(); KAGIT.temizle(); PLAN.temizle(); GECIS.temizle(); SURP.temizle(); avKagit.clear(); };

  function olc() {
    const r = sah.getBoundingClientRect(); if (r.width < 40 || r.height < 40) return; ol = r.width > 430 ? r.width / 430 : Math.min(1, r.width / 340, (r.height - guv.ust - guv.alt) / 560); if (r.width > 430) ol = Math.min(ol, (r.height - guv.ust - guv.alt) / 640);
    const k = Math.min((window.devicePixelRatio || 1) * ol, 2.25), W0 = W, H0 = H; W = Math.round(r.width / ol); US = guv.ust / ol; AL = guv.alt / ol; H = Math.round(r.height / ol - US - AL); KEN.u = Math.ceil(US); KEN.a = Math.ceil(AL); tv.width = Math.round(W * k); tv.height = Math.round((H + US + AL) * k); c.setTransform(k, 0, 0, k, 0, US * k); c.K = k; document.documentElement.style.setProperty('--o', ol.toFixed(4)); if (W !== W0 || H !== H0) temizle();
  }
  function git(k, x, y) {
    dur = false; // boşlukla durdurulup okla geçilirse yeni sahne oynar
    k = cl(k, 0, d.sahne.length - 1); if (x != null) { px = x; py = y; } else { px = W / 2; py = H * 0.42; }
    if (k === i && qt >= 1 && q === i) { e = 0; return; } qa = q; qt = 0; qs = cl(Math.abs(k - q), 0.4, 1) * 1.02; hed = null; bek = 0; vt = 9; if (k === i) return;
    el[i] = e; e = k < i ? el[k] ?? 0 : 0; if (k < i && e > SUR(d.sahne[k]) - 2.6) e = Math.max(AC + 2, SUR(d.sahne[k]) - 3.2); i = k; for (const t in dk) if (t !== d.sahne[i].t) delete dk[t]; duyur(); arayuz(); titre('hafif');
  }
  /** Ekran okuyucuya sahnenin tamamı; takvimde buluşmalar da tek tek (çoksa ilk on ikisi) */
  const bulusOku = () => (d.yilMi ? [] : (d.bulus || []).slice(0, 12).map((x) => `${x.g} ${x.ay}: ${x.ad}.`));
  const okunur = (s) => (s.t === 'plan' ? [...PLAN.sonuc(d), ...bulusOku()].join(' ') : s.t === 'uc' ? `${s.k} ${s.uc.map((x) => x.join('. ')).join(' ')}` : s.t === 'imza' ? `${d.yilMi ? `${d.yil}, yılın hikâyesi` : `${d.ad} ${d.yil} hikâyeniz`}` : s.k ? `${s.k} ${s.e} ${(s.s || []).join(' ')}` : (s.s || []).join(' '));
  function duyur() { $('#duyuru').textContent = okunur(d.sahne[i]); }
  function basla(d_) { paylasKapat(); d = hazirla(d_); hed = null; bek = 0; vt = 9; i = 0; e = 0; q = 0; qt = 1; el = {}; for (const t in dk) delete dk[t]; dur = false; gir = 0; T = 0; duyur(); arayuz(); }
  const paylasir = () => d && ANSOZ[d.sahne[i].t] && d.sahne[i].t !== 'son' && e > (d.sahne[i].t === 'plan' ? PLAN.zaman(d).dur[0].don + 0.6 : AC + 2) && qt >= 1;
  /** Sıradaki biten ay; yılda ve son ayda yok */
  const sonraki = () => (!d || d.yilMi ? null : V.aylar[V.aylar.findIndex((a) => a.id === d.id) + 1]), sonrakiVar = () => { const s = sonraki(); return s && !s.suren && s.sahne.R.length > 2 ? s : null; };
  function arayuz() {
    if (!d) return; const sonda = i === d.sahne.length - 1; $('#son').hidden = !sonda; const n = sonrakiVar(); $('#oteki').hidden = !n; if (n) $('#oteki').textContent = duz(`${yaH(n.ad)} geç`); $('#not').hidden = d.yilMi; const g = $('#gor'), kagitli = d.yilMi || d.m % 2; g.hidden = !(sonda && kagitli); g.textContent = gor === 'renk' ? (d.yilMi ? 'Karışık hâli' : 'Kâğıt hâli') : 'Renk hâli';
    const p = pal(d), r = document.documentElement.style, K = d.sahne[i].st === 'K', v = { zem: K ? kari(p.k, '#040814', 0.3) : p.k, yazi: K ? '#F7EBD3' : p.p, soluk: p.a, vurgu: MER, dug: SEF, dugm: p.k, cizgi: rgba(p.a, 0.2), derin: p.d }; for (const k in v) r.setProperty('--' + k, v[k]);
  }
  let kapR = '', anG = null;
  function cubuklar() {
    const n = d.sahne.length, x0 = 16, ar = n > 10 ? 3 : 4, g = (W - 32 - ar * (n - 1)) / n, yk = cl(Math.round(q), 0, n - 1), renk = d.sahne[yk].st === 'K' ? '#F7EBD3' : RENK.murek(d, yk), a = d.sahne[i].t === 'son' ? 1 : cl(e / SUR(d.sahne[i])); if (kapR !== renk) { kapR = renk; $('#kapat').style.color = $('#ses').style.color = $('#an').style.color = $('#gor').style.color = renk; }
    for (let k = 0; k < n; k++) { const x = x0 + k * (g + ar); c.globalAlpha = 0.26; c.fillStyle = renk; c.beginPath(); c.roundRect(x, 14, g, 2.5, 1.25); c.fill(); const f = k < i ? 1 : k === i ? a : 0; if (f > 0) { c.globalAlpha = 0.95; c.beginPath(); c.roundRect(x, 14, Math.max(2.5, g * f), 2.5, 1.25); c.fill(); } } c.globalAlpha = 1; const p = paylasir(); if (p !== anG) { anG = p; $('#an').classList.toggle('var', !!p); $('#an').tabIndex = p ? 0 : -1; $('#an').setAttribute('aria-hidden', p ? 'false' : 'true'); }
  }
  /** Yeni sahne kendi simgesinin içinden açılır: buğu plak, öpücük kalp, plan ve not kâğıt, son kapı */
  function simge(t, x, y, r) {
    c.beginPath(); if (t === 'opucuk') { kalp(c, x, y + r * 0.1, r * 1.75); } else if (t === 'agac') { const b = r * 1.95; c.moveTo(x - b, y + b); c.quadraticCurveTo(x - b, y - b * 0.95, x + b, y - b); c.quadraticCurveTo(x + b, y + b * 0.95, x - b, y + b); c.closePath(); } else if (t === 'oyun') { const b = r * 1.05; c.roundRect(x - b, y - b, b * 2, b * 2, b * 0.22); } else c.arc(x, y, r, 0, TAU);
  }
  function hikaye() {
    const S = durum(d, i, e, q, T, el, dk), K_ = AZHAR ? 0 : 0.032 * Math.exp(-5.2 * vt) * Math.min(1, vt * 22); c.save(); if (K_ > 0.0005) { const g = GECIS.bas(d, d.sahne[i], W, H); c.translate(g.x, g.y); c.scale(1 + K_, 1 + K_); c.translate(-g.x, -g.y); }
    const n = d.sahne.length, f = cl(Math.floor(q + 1e-6), 0, n - 1), u = q - f, A = d.sahne[f], B = d.sahne[Math.min(n - 1, f + 1)], tek = (k) => (d.sahne[k].st === 'K' ? KAGIT : RENK).tek(c, W, H, S, k);
    if (u < 0.0015 || f === n - 1) tek(f); else if (A.st === 'K' && B.st === 'K') KAGIT.hikaye(c, W, H, S, q, px, py);
    else if (AZHAR) { tek(f); const o = katman(), c0 = o.getContext('2d'); (B.st === 'K' ? KAGIT : RENK).tek(c0, W, H, S, f + 1); c.save(); c.globalAlpha = u; c.drawImage(o, 0, 0, W, H); c.restore(); }
    else { // sahnenin kendi nesnesi büyür ve sıradaki sahnenin kapısı olur
      const g = GECIS.bas(d, A, W, H), z = 1 + 0.95 * Math.pow(u, 1.25), X = kar(g.x, W / 2, yum(u) * 0.55), Y = kar(g.y, H * 0.45, yum(u) * 0.55), mx = Math.hypot(Math.max(X, W - X), Math.max(Y, H - Y)) * (g.sek === 'opucuk' ? 1.25 : 1) + 10 + US + AL, r = kar(g.r * z, mx, Math.pow(u, 1.9)); c.save(); c.translate(X, Y); c.scale(z, z); c.translate(-g.x, -g.y); tek(f); c.restore();
      const D = cl(u / 0.1); c.save(); c.globalAlpha = D; simge(g.sek, X, Y, r + 1 + 8 * Math.sin(Math.PI * u)); { const G = c.createLinearGradient(X - r, Y - r, X + r, Y + r); G.addColorStop(0, '#FFF6E8'); G.addColorStop(0.5, kari(g.renk, '#FFF3E2', 0.4)); G.addColorStop(1, g.renk); c.fillStyle = G; } c.fill(); simge(g.sek, X, Y, r); c.clip(); const s = kar(1.3, 1, o3(u)); c.translate(X, Y); c.scale(s, s); c.translate(-X, -Y); tek(f + 1); c.restore(); const a = 1 - yum(seg(u, 0.04, 0.5)); if (a > 0) { /* nesnenin kendi ışığı: ortadan parlar, kenara doğru saydamlaşır, içeride hep sıradaki sahne görünür */ c.save(); c.globalAlpha = a * D; simge(g.sek, X, Y, r); c.clip(); c.globalCompositeOperation = 'screen'; const q = r * 1.25, G = c.createRadialGradient(X - r * 0.22, Y - r * 0.28, 0, X, Y, q); G.addColorStop(0, rgba(kari(g.renk, '#FFFFFF', 0.72), 0.85)); G.addColorStop(0.4, rgba(kari(g.renk, '#FFFFFF', 0.25), 0.5)); G.addColorStop(1, rgba(g.renk, 0.16)); c.fillStyle = G; c.fillRect(X - q * 1.5, Y - q * 1.5, q * 3, q * 3); c.restore(); }
    }
    if (u > 0.0015 && f < n - 1) GECIS.tasi(c, W, H, d, A, B, u);
    c.restore(); if (qt >= 1 && u < 0.0015) { const s = d.sahne[i]; GECIS.vin(c, W, H, GECIS.gerilim(d, s, e)); if (vt < 1.1) GECIS.sac(c, W, H, d, s, vt, vno); if (!film) ipucu(); }
    if (!film) cubuklar();
  }
  let kat_ = null; const katman = () => { const w = Math.round(W * c.K), h = Math.round(H * c.K); kat_ = kat_ && kat_.width === w && kat_.height === h ? kat_ : tuval(w, h); kat_.getContext('2d').setTransform(w / W, 0, 0, h / H, 0, 0); return kat_; };
  /** Sorunun altında küçük davet; dokunulmazsa hikâye kendiliğinden sürer */
  const IPUCU = { bugu: (s) => (s.st === 'R' ? 'Dokunun, iğne insin.' : 'Dokunun, saymaya başlayalım.'), oyun: (s) => (s.tahmin ? 'Dokunup tahmin edin.' : '') }, BEKLE = { bugu: 1.5, oyun: 2.2 }, bekler = (s) => (s.t === 'oyun' ? (s.tahmin ? BEKLE.oyun : 0) : BEKLE[s.t] || 0), DUR_ = AC - 0.32;
  function ipucu() { const s = d.sahne[i]; if (bekler(s) && e < AC && hed == null) { const t = IPUCU[s.t](s); yaz(c, t, W / 2, H - (H < 600 ? 13 : 30), { boy: H < 600 ? 14.5 : 16, kal: 500, renk: s.st === 'K' ? '#F7EBD3' : RENK.murek(d, i), a: 0.8 * seg(e, 1.3, 1.7) * (0.75 + 0.25 * Math.sin(T * 4)) }); } if (s.t === 'oyun' && s.sec != null && e < 5.4) { const v = zipla(cl((T - s.secT) / 0.6)) * (1 - seg(e, 5, 5.4)), b = 46 * v; if (b > 1) { c.save(); c.translate(W * (s.sec ? 0.9 : 0.1), H * 0.5); c.rotate(s.sec ? 0.14 : -0.14); c.drawImage(PLAN.kalpS(0, 3), -b / 2, -b / 2, b, b * 0.93); c.restore(); } } }
  /** Sıradaki sahnenin resimleri, bu sahne sakinken parça parça hazırlanır; geçişte takılma olmaz */
  let ist = '', isK = [], isZ = 0; const isC = tuval(4, 4).getContext('2d');
  function isit(dt) {
    const y = d.id + d.stil + i; if (y !== ist) { ist = y; isK = i + 1 < d.sahne.length ? [0.3, 1.3, 2.6, 4, 99].map((z) => [i + 1, z]) : []; isZ = 0.5; } if (!isK.length || (b && b.sur) || qt < 1 || gir < 1) return; isZ -= dt; if (isZ > 0) return; isZ = 0.09;
    const [k, z] = isK.shift(), S = durum(d, k, z, k, 1, {}, {}); isC.save(); isC.globalAlpha = 1; try { (d.sahne[k].st === 'K' ? KAGIT : RENK).tek(isC, W, H, S, k); } catch (x) { hata(x); } isC.restore(); isC.setTransform(1, 0, 0, 1, 0, 0);
  }
  /** Sahnenin saati: soruda bekler, dokununca hızla cevaba akar, büyük andan önce yavaşlar */
  function akit(dt) {
    const s = d.sahne[i], e0 = e; vt += dt; if (hed != null) { e = Math.min(hed, e + dt * hedH); if (e >= hed) hed = null; } else if (bekler(s) && e < AC - 0.3 && e + dt >= DUR_ && bek < bekler(s)) { e = DUR_; bek += dt; } else e += dt * GECIS.hiz(d, s, e);
    GECIS.vuruslar(d, s).forEach((v, k) => { if (e0 < v && e >= v) { vt = 0; vno = k; titre(s.t === 'plan' ? 'hafif' : 'orta'); } });
  }
  /** Sahne saatinin önümüzdeki `sn` saniyesi, `ad` adımlarla (akit ile aynı kural, hiçbir şeyi değiştirmez): ses anına önceden kurulur */
  const onden = (sn, ad) => { const s = d.sahne[i], Y = []; let x = e, z = bek, h = hed; for (let t = ad; t <= sn; t += ad) { if (h != null) { x = Math.min(h, x + ad * hedH); if (x >= h) h = null; } else if (bekler(s) && x < AC - 0.3 && x + ad >= DUR_ && z < bekler(s)) { x = DUR_; z += ad; } else x += ad * GECIS.hiz(d, s, x); Y.push(x); } return Y; };
  const akisa = (t) => { hed = t; hedH = Math.max(2.6, (t - e) / (t - e > 1.5 ? 0.75 : 0.34)); bek = 99; };
  /** Dokunuş önce soruya cevap verir, cevap ekrandaysa sıradaki sahneye geçer */
  function ileri(x, y) {
    const s = d.sahne[i]; if (s.t === 'son') return; if (qt < 1 || s.t === 'imza') return git(i + 1, x, y); if (s.t === 'plan') { const t = PLAN.sonraki(d, hed ?? e); return t == null ? git(i + 1, x, y) : akisa(t); }
    if (e < AC - 0.1 && hed == null && (s.k || s.t === 'uc')) { if (s.tahmin && s.sec == null) { s.sec = x < W / 2 ? 0 : 1; s.secT = T; s.s = [(s.sec === s.sag ? 'Bildiniz. ' : 'Bu kez bilemediniz. ') + s.s[0], s.s[1]]; $('#duyuru').textContent = `${s.s[0]} ${s.s[1]}`; } return akisa(AC + 0.05); } git(i + 1, x, y);
  }
  function geri(x, y) { if (d.sahne[i].t === 'plan' && qt >= 1) { const t = PLAN.onceki(d, e); if (t != null) { e = t; hed = null; return; } } git(i - 1, x, y); }
  function ciz(dt) {
    if (!dur) T += dt; const sur = b && b.yon != null; if (gir < 1) gir = Math.min(1, gir + dt / 0.55);
    if (!dur && !sur) { if (gir > 0.5) akit(dt); if (d.sahne[i].t !== 'son' && e >= SUR(d.sahne[i]) && qt >= 1) git(i + 1); }
    if (qt < 1 && !sur) { qt = Math.min(1, qt + dt / qs); q = kar(qa, i, qs > 0.8 ? io3(qt) * 0.62 + o3(qt) * 0.38 : o3(qt)); if (qt >= 1) q = i; }
    for (const t in dk) { const o = dk[t]; if (b && b.nes === t && b.sur) continue; o.vx += (-150 * o.x - 9 * o.vx) * dt; o.vy += (-150 * o.y - 9 * o.vy) * dt; o.x += o.vx * dt; o.y += o.vy * dt; }
    { const L_ = RENK.PLAK, hd = d.sahne[i].t === 'bugu' && !(e > AC - 0.35) ? 0 : 2.3; if (!L_.tut) { L_.v += (hd - L_.v) * Math.min(1, dt * 2.6); if (!AZHAR) L_.a += L_.v * dt; } }
    hikaye(); if (gir < 1) { c.globalAlpha = 1 - yum(gir); c.fillStyle = '#120C24'; c.fillRect(0, -US, W, H + US + AL); c.globalAlpha = 1; }
  }
  /**
   * Videonun t anı, verilen tuvale. Oynatıcının durumu ödünç alınır ve aynen geri konur; hazır resimler ortaktır, o yüzden
   * video başlarken ve biterken temizle() çağrılır (videoAc, videoKapat)
   */
  function videoKare(hc, v, t) {
    const es = [c, W, H, US, AL, d, i, e, q, T, qt, vt, vno, el, px, py, KEN.u, KEN.a], pl = RENK.PLAK.a, a = VIDEO.an(v, t), P = VIDEO.PAY;
    try {
      film = true; c = hc; W = 360; US = P.ust; AL = P.alt; H = 640 - US - AL; KEN.u = US; KEN.a = AL; c.K = hc.canvas.width / 360; d = v.d; ({ i, e, q, T, el } = a); qt = q === i ? 1 : 0.5; px = W / 2; py = H * 0.42; RENK.PLAK.a = t * 3.4;
      vt = 9; const s = d.sahne[i]; GECIS.vuruslar(d, s).forEach((x, k) => { if (e >= x && (e - x) / a.hiz < vt) { vt = (e - x) / a.hiz; vno = k; } });
      c.setTransform(c.K, 0, 0, c.K, 0, US * c.K); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; hikaye();
    } finally { film = false; [c, W, H, US, AL, d, i, e, q, T, qt, vt, vno, el, px, py, KEN.u, KEN.a] = es; RENK.PLAK.a = pl; }
  }
  /** Yazan dosya yalnız video istenince yüklenir */
  const videoYaz = () => (window.VIDEOYAZ_ ??= new Promise((r, h) => { const s = document.createElement('script'); s.src = 'video-yaz.js'; s.onload = () => r(VIDEOYAZ); s.onerror = () => { window.VIDEOYAZ_ = null; s.remove(); h(new Error('video-yaz.js')); }; document.head.append(s); }));
  const videoAc = (o, d_ = d) => { temizle(); NET.k = 2; return VIDEO.kur(d_, o); }, videoKapat = () => { NET.k = 0; temizle(); };
  let sahHata = 0;
  /** Hikâye başlayınca bir kez: zemin hiçbir sahnede siyah değildir, kare kapkaraysa çizim tutmuyordur */
  let bakildi = 0; const karaMi = () => { const k = tuval(4, 4).getContext('2d', { willReadFrequently: true }); k.drawImage(tv, 0, 0, 4, 4); return !k.getImageData(0, 0, 4, 4).data.some((v, i) => i % 4 < 3 && v > 2); };
  const karaBak = (dt) => { if (bakildi >= 1.2) return; bakildi += dt; if (bakildi >= 1.2 && karaMi() && islemciyeGec()) { ortakSil(); temizle(); } };
  function dongu(t) { requestAnimationFrame(dongu); const dt = cl((t - son) / 1000 || 0.016, 0, 0.05); son = t; if (!d || elle || uyku || document.hidden || !$('#paylas').hidden) return; try { ciz(dt); if (gir > 0.5 && !(b && b.yon != null)) SES.kare({ d, i, e, akar: !dur }, dt, onden); isit(dt); karaBak(dt); sahHata = 0; } catch (x) { /* bir sahne çizilemezse hikâye durmaz, sıradakine geçer */ hata(x); c.setTransform(c.K, 0, 0, c.K, 0, US * c.K); c.globalAlpha = 1; if (++sahHata === 20 && i < d.sahne.length - 1) { i++; e = 0; q = i; qt = 1; arayuz(); } } }

  /* ---- dokunuş. Nesneye değen parmak onu çeker, boşluğa değen sahneyi sürükler */
  const NESNE = { ikiniz: 1, agac: 1, sir: 1, bugu: 1, opucuk: 1, seri: 1 };
  /** Plak: parmakla döner, bırakınca kendi hızına kavuşur */
  const plakta = (x, y) => { if (d.sahne[i].t !== 'bugu' || d.sahne[i].st !== 'R' || e < AC || qt < 1) return null; const p = RENK.plakYer(W, H, durum(d, i, e, q, T, el, dk)); return Math.hypot(x - p.x, y - p.y) < p.R ? p : null; };
  let b = null; const yer = (ev) => { const r = tv.getBoundingClientRect(); return [(ev.clientX - r.left) / ol, (ev.clientY - r.top) / ol - US]; };
  const nesneMi = (x, y) => { const t = d.sahne[i].t; return NESNE[t] && e > AC && qt >= 1 && Math.abs(x - W / 2) < W * 0.3 && y > H * 0.2 && y < H - 215 ? t : null; };
  tv.addEventListener('pointerdown', (ev) => { if (b || !d || gir < 0.4 || ev.button > 0) return; const [x, y] = yer(ev); try { tv.setPointerCapture(ev.pointerId); } catch {} b = { id: ev.pointerId, x, y, x0: x, y0: y, iz: [[x, y, performance.now()]], tut: false, sur: false }; b.pl = plakta(x, y); b.nes = b.pl ? 'plak' : d.sahne[i].t === 'bugu' && d.sahne[i].st === 'R' ? null : nesneMi(x, y); const o = b; if (b.pl) b.aci = Math.atan2(y - b.pl.y, x - b.pl.x); o.z = setTimeout(() => { if (b === o) { o.tut = true; if (!o.sur) dur = true; } }, 190); });
  tv.addEventListener('pointermove', (ev) => {
    if (!b || ev.pointerId !== b.id) return; const [x, y] = yer(ev), dx = x - b.x0, dy = y - b.y0; b.iz.push([x, y, performance.now()]); if (b.iz.length > 6) b.iz.shift(); if (!b.sur && Math.hypot(dx, dy) > 8) { b.sur = true; b.yatay = Math.abs(dx) > Math.abs(dy); } b.x = x; b.y = y; if (!b.sur) return;
    if (b.pl) { dur = false; const L_ = RENK.PLAK, A_ = Math.atan2(y - b.pl.y, x - b.pl.x); let k = A_ - b.aci; k -= TAU * Math.round(k / TAU); b.aci = A_; const z = performance.now(); L_.tut = true; L_.a += k; L_.v = kar(L_.v, cl(k / Math.max(0.008, (z - (b.z_ || z - 16)) / 1000), -22, 22), 0.4); b.z_ = z; return; } if (b.nes) { dur = false; const o = dk[b.nes] || (dk[b.nes] = { x: 0, y: 0, vx: 0, vy: 0 }), f = 170 / (170 + Math.hypot(dx, dy)); o.x = dx * f; o.y = dy * f; o.vx = o.vy = 0; return; }
    if (!b.yatay) return; dur = false; if (b.yon == null) { b.yon = 0; b.q0 = q; } px = x; py = y; const v = b.q0 - dx / (W * 0.92), en = d.sahne.length - 1; q = cl(v, Math.max(0, i - 1), Math.min(en, i + 1)); qt = 1;
  });
  const birak = (ev) => {
    if (!b || ev.pointerId !== b.id) return; const o = b; b = null; clearTimeout(o.z); RENK.PLAK.tut = false; const u = o.iz[0], s = o.iz[o.iz.length - 1], g = Math.max(0.016, (s[2] - u[2]) / 1000), vx = (s[0] - u[0]) / g, up = ev.type === 'pointerup';
    dur = false; const dx = o.x - o.x0, dy = o.y - o.y0;
    if (o.yon != null) { const f = q - i, h = f > 0.32 || (vx < -420 && f > 0.03) ? i + 1 : f < -0.32 || (vx > 420 && f < -0.03) ? i - 1 : i; git(h, o.x, o.y); return; }
    if (o.pl && o.sur) return; if (o.nes && o.sur) { if (Math.abs(vx) > 900 && Math.abs(dx) > 70) git(i + (dx < 0 ? 1 : -1), o.x, o.y); return; }
    if (o.sur) { if (dy > 90 && dy > Math.abs(dx)) olay({ tur: 'kapat' }); return; } if (o.tut || !up) return;
    if (o.nes === 'sir' && !d.sahne[i].dendi) { d.sahne[i].dendi = 1; dk.sir = { x: 0, y: -4, vx: 420, vy: -260 }; return; } if (o.x < W * 0.3 && !(d.sahne[i].tahmin && e < AC - 0.1 && e > 0.4)) geri(o.x, o.y); else ileri(o.x, o.y);
  };
  addEventListener('pointerdown', () => SES.dokun(), true); addEventListener('pointerup', () => SES.dokun(), true); document.addEventListener('visibilitychange', () => { if (document.hidden) SES.bekle(); });
  tv.addEventListener('pointerup', birak); tv.addEventListener('pointercancel', birak);
  addEventListener('keydown', (ev) => { if (!d) return; if (!$('#paylas').hidden) { if (ev.key === 'Escape') paylasKapat(); return; } if (ev.key === 'ArrowRight') ileri(W * 0.8, H / 2); else if (ev.key === 'ArrowLeft') geri(W * 0.2, H / 2); else if (ev.key === 'Escape') olay({ tur: 'kapat' }); else if (ev.key === ' ' && (ev.target === document.body || ev.target === tv)) { ev.preventDefault(); dur = !dur; } });
  /** Ses düğmesi: uygulamanın Sesler ayarı kapalıysa görünmez */
  let sesVar = false; SES.iste = (o) => olay({ tur: 'muzik', ...o }); function sesDugme() { const x = $('#ses'), v = SES.acikMi(); x.hidden = !sesVar; x.setAttribute('aria-pressed', v ? 'true' : 'false'); x.setAttribute('aria-label', v ? 'Sesi kapat' : 'Sesi aç'); x.classList.toggle('sus', !v); }
  SES.d_ = () => d; $('#ses').onclick = () => { const v = SES.ayarla({ acik: !SES.acikMi() }); sesDugme(); if (v) SES.dokun(); olay({ tur: 'ses', acik: v }); };
  $('#kapat').onclick = () => olay({ tur: 'kapat' }); const yeniHali = () => (d.yilMi ? V.yillar : V.aylar).find((x) => x.id === d.id) || Object.getPrototypeOf(d);
  $('#bastan').onclick = () => { const y = yeniHali(); if (y !== Object.getPrototypeOf(d)) temizle(); basla(y); }; $('#not').onclick = () => olay({ tur: 'not', ay: d.id });
  $('#oteki').onclick = () => { const n = sonrakiVar(); if (n) { temizle(); basla(n); } };
  $('#gor').onclick = () => { gor = gor === 'renk' ? 'birlikte' : 'renk'; temizle(); basla(yeniHali()); olay({ tur: 'gorunum', gorunum: gor }); };

  /* ---- paylaş adımı. Kart resmi pencere açılınca ve seçimler değişince hazırlanıp uygulamaya gider; dokununca beklenmez */
  const SEC = [['sayi', 'Sayılar', 'Buğu, öpücük', 1], ['ad', 'Adlarınız', 'İkiniz', 1], ['oyun', 'Oyun skoru', '', 1], ['link', 'Hohla bağlantısı', 'Mesajla birlikte gider', 1], ['plan', 'Plan adları', 'Size özel', 0]], ANS = ['ad', 'link'];
  let sec = {}, an = null, kartZ = 0, kartYeni = true; /* Kart büyük (1080x1920) ve dosyaya çevrilir: işlemcide durur */
  const kt = $('#kart'), kc = kt.getContext('2d', { willReadFrequently: true }); let odak = null, kartDene = 0;
  const stK = () => (d.stil === 'K' || (d.stil === 'B' && an && d.sahne.find((s) => s.t === an).st === 'K') ? KAGIT : RENK);
  function kartCiz(gecis) { if (gecis && kt.animate && !AZHAR) { const y = $('#kartEski'); y.width = 540; y.height = 960; y.getContext('2d').drawImage(kt, 0, 0, 540, 960); y.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-out', fill: 'forwards' }); } kt.width = 1080; kt.height = 1920; kc.setTransform(3, 0, 0, 3, 0, 0); kc.globalAlpha = 1; const ken = { ...KEN }; KEN.u = KEN.a = 0; try { if (an) stK().an(kc, d, an, sec); else stK().kart(kc, d, sec); } catch (x) { hata(x); } kartYeni = true; if (kartBos() && kartDene < 4) { /* parçaların ilk üretildiği çizim eski tarayıcıda düşebilir: önce eldekilerle yeniden, tutmazsa hepsi işlemcide baştan */ if (++kartDene === 2) { islemciyeGec(); ortakSil(); temizle(); } setTimeout(() => $('#paylas').hidden || kip === 'video' || kartCiz(), 200 * kartDene); } else kartDene = 0; clearTimeout(kartZ); kartZ = setTimeout(kartGonder, 120); }
  const dosya = () => `hohla-${d.id}${an ? '-' + an : ''}.png`;
  /** Kartın zemini her yeri kaplar: saydam nokta, çizimin tutmadığını gösterir */
  const kartBos = () => { try { return [[20, 20], [540, 960], [1060, 1900], [300, 1500]].some(([x, y]) => kc.getImageData(x, y, 1, 1).data[3] < 250); } catch { return false; } };
  /** Hazır resimler boşaldı: hepsi atılır, açık olan (sahne, kart) yeniden çizilir */
  let kayipZ = 0; const topla = () => { clearTimeout(kayipZ); kayipZ = setTimeout(() => { if (!d) return; ortakSil(); temizle(); if (!$('#paylas').hidden && kip === 'kart') kartCiz(); }, 60); };
  addEventListener('tuvalkaybi', topla); tv.addEventListener('contextrestored', () => { olc(); topla(); });
  function kartGonder() { if (!kartYeni) return; clearTimeout(kartZ); kartYeni = false; try { olay({ tur: 'kart', png: kt.toDataURL('image/png'), ad: dosya() }); } catch (x) { hata(x); } }
  /** Pencere açıkken arkadaki düğmelere ne Sekme ne ekran okuyucu ulaşır */
  const ARKA = ['#tuval', '#kapat', '#ses', '#an', '#gor', '#son'].map($), arka = (v) => ARKA.forEach((x) => { x.inert = v; });
  /* Video seçeneği (video-ekran.js). kip: 'kart' ya da 'video' */
  let kip = 'kart', vSira = 0; const vAnahtar = () => JSON.stringify([d.id, gor, !!sec.ad, avSurum, veriSurum]);
  const VE = VIDEOEKRAN({ ac: (d_, o) => videoAc(o, d_), kare: videoKare, kapat: () => videoKapat(), yaz: () => videoYaz(), olay, hata, sesli: () => sesVar, donus: (s, ok) => donus(s, ok), uyku: () => uyku || document.hidden, kartaDon: (m) => { $('#tur').hidden = true; kipSec('kart'); donus(m); } });
  const baslik = () => `${d.yilMi ? 'Yılın' : d.ad} ${kip === 'video' ? 'videosu' : 'kartı'}`;
  function kipSec(k) { kip = k; $('#pbas').textContent = baslik(); document.body.classList.remove('tam'); $('#paylas').classList.toggle('video', k === 'video'); for (const b of document.querySelectorAll('#tur button')) b.setAttribute('aria-pressed', b.dataset.k === k); document.querySelectorAll('#liste label').forEach((l) => { l.hidden = k === 'video' && !ANS.includes(l.dataset.k); }); donus(''); if (k === 'video') { clearTimeout(kartZ); VE.basla(d, !!sec.ad, vAnahtar()); } else { VE.birak(); kartCiz(); } }
  document.querySelectorAll('#tur button').forEach((b) => (b.onclick = () => b.dataset.k !== kip && kipSec(b.dataset.k))); $('#vdur').onclick = (ev) => { ev.stopPropagation(); kipSec('kart'); };
  function paylasAc(t) {
    an = t || null; sec = Object.fromEntries(SEC.map((s) => [s[0], !!s[3]])); const el_ = d.oyun[0] + d.oyun[1], L = an ? SEC.filter((s) => ANS.includes(s[0])) : SEC.filter((s) => (s[0] !== 'oyun' || (el_ && d.kart.R.oyun)) && (s[0] !== 'plan' || d.planlar.length)); if (!el_) sec.oyun = false;
    $('#liste').innerHTML = L.map(([k, a, n, v]) => `<label data-k="${k}"><span><b>${a}</b><i>${k === 'oyun' ? `${d.oyun[0]} ve ${d.oyun[1]}` : n}</i></span><input type="checkbox" role="switch" id="s-${k}" ${v ? 'checked' : ''}><em></em></label>`).join('');
    document.querySelectorAll('#liste input').forEach((x) => (x.onchange = () => { sec[x.id.slice(2)] = x.checked; if (x.id !== 's-link') { if (kip === 'video') VE.basla(d, !!sec.ad, vAnahtar()); else kartCiz(true); } donus(''); })); odak = document.activeElement; $('#paylas').hidden = false; SES.kis(true); arka(true); kip = 'kart'; $('#tur').hidden = true; $('#paylas').classList.remove('video'); kartCiz(); if (!an) { const n = ++vSira; VE.varMi(d).then((v) => { if (v && n === vSira && !$('#paylas').hidden) { $('#tur').hidden = false; kipSec('video'); } }); } $('#pbas').textContent = an ? 'Bu anı paylaş' : baslik(); donus(''); $('#pkapat').focus({ preventScroll: true });
    gecmisAc();
  }
  // Tarayıcıda Geri tuşu önce paylaşma penceresini kapatır, hikâyeyi değil (uygulamada bunu `geri` komutu yapar)
  let adim = false; const gecmisAc = () => { if (window.ReactNativeWebView || adim) return; try { history.pushState({ paylas: 1 }, ''); adim = true; } catch {} };
  addEventListener('popstate', () => { if (adim) { adim = false; paylasKapat(); } });
  let dz = 0; function donus(s, ok) { const y = $('#donus'); clearTimeout(dz); y.textContent = s || 'Nereye koyalım?'; y.classList.toggle('ok', !!ok); if (s) dz = setTimeout(() => donus(''), 9000); }
  const HEDEF = { wa: 'wa', ig: 'ig', kay: 'kaydet', dig: 'diger' };
  document.querySelectorAll('#hedef button').forEach((x) => (x.onclick = () => { if (!AZHAR) x.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(.86)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }); if (kip === 'video') { if (!VE.hazirMi()) return donus('Videon hazırlanıyor. Beklemezsen Kart’ı seç.'); olay({ tur: 'paylas', hedef: HEDEF[x.dataset.h], link: !!sec.link, video: true }); return; } kartGonder(); olay({ tur: 'paylas', hedef: HEDEF[x.dataset.h], link: !!sec.link }); }));
  function paylasKapat() { if ($('#paylas').hidden) return false; if (adim) { adim = false; history.back(); } clearTimeout(kartZ); vSira++; VE.birak(); $('#paylas').hidden = true; SES.kis(false); arka(false); document.body.classList.remove('tam'); kt.width = kt.height = 1; son = performance.now(); try { odak?.focus?.({ preventScroll: true }); } catch {} return true; }
  $('#ac').onclick = () => paylasAc(); $('#an').onclick = () => paylasir() && paylasAc(d.sahne[i].t); $('#pkapat').onclick = paylasKapat; $('#kartKap').onclick = () => { if (kip === 'video' && !VE.hazirMi()) return; const v = document.body.classList.toggle('tam'); if (kip === 'video') { VE.tam(v); if (v) SES.bekle(); } }; $('#dugme').textContent = SON_DUGME;

  /* ---- uygulamadan gelen söz */
  const KOMUT = {
    veri(o) {
      const ad = JSON.stringify(o.ac), ayni = acik === ad && d, oz = JSON.stringify(o.veri); if (ayni && oz === KOMUT.oz) { KOMUT.oz = oz; return; } KOMUT.oz = oz; veriSurum++; V = VERI.kur(o.veri); const o_ = ayni ? V.aylar.concat(V.yillar).find((x) => x.id === d.id) : bul(o.ac); if (!o_) { hata(`hikâye yok: ${ad}`); return; }
      if (ayni) { // arşiv tamamlandı. Görülmüş sahneler aynı şeyi söylüyorsa yenisi yerine geçer; söylemiyorsa bu hikâye bildiğiyle biter, baştan izlenince yenisi gelir
        if (i === 0 && e < 2) { temizle(); basla(o_); return; } const y = hazirla(o_), soz = (s) => JSON.stringify([s.t, s.tur, s.k, s.e, s.uc, s.s && s.s.map((q) => q.replace(/^(Bildiniz\.|Bu kez bilemediniz\.) /, ''))]);
        if (d.sahne.slice(0, i + 1).every((s, k) => y.sahne[k] && soz(s) === soz(y.sahne[k])) && d.bugu === y.bugu) { for (let k = 0; k <= i; k++) { const z = d.sahne[k]; Object.assign(y.sahne[k], { s: z.s, sec: z.sec, secT: z.secT, dendi: z.dendi }); } d = y; temizle(); arayuz(); } return; }
      acik = ad; gor = o.gorunum || 'birlikte'; temizle(); paylasKapat(); basla(o_);
    },
    async pozlar(s) { await avYukle(s || {}); { const var_ = new Set(Object.keys(s || {}).map((k) => AVAD[k] || k)); for (const k in AVI) if (!var_.has(k)) delete AVI[k]; } AVVAR.e = !!AVI.eDur; AVVAR.k = !!AVI.kDur; if (!AVI.sar || !AVI.yan) AVVAR.cift = false; avSurum++; temizle(); if (!$('#paylas').hidden) { if (kip === 'video') VE.basla(d, !!sec.ad, vAnahtar()); else kartCiz(); } },
    videoAl(o) { VE.alindi(o); },
    yer(o) { guv = { ust: Math.max(0, o.ust || 0), alt: Math.max(0, o.alt || 0) }; const r = document.documentElement.style; r.setProperty('--ust', guv.ust + 'px'); r.setProperty('--alt', guv.alt + 'px'); olc(); },
    duraklat(o) { uyku = !!o.dur; if (uyku) SES.bekle(); son = performance.now(); },
    ses(o) { sesVar = !!o.acik; SES.ayarla({ izin: sesVar, acik: o.sus == null ? undefined : !o.sus, guc: o.guc }); sesDugme(); },
    muzik(o) { SES.geldi(o); },
    paylasSonuc(o) { donus(o.mesaj, o.oldu); },
    geri() { if (document.body.classList.contains('tam')) { document.body.classList.remove('tam'); VE.tam(false); } else if (!paylasKapat()) olay({ tur: 'kapat' }); },
  };
  const sira = []; let hazir = false; const yap = (ad, o) => { try { const r = KOMUT[ad] && KOMUT[ad](o); if (r && r.catch) r.catch(hata); } catch (x) { hata(x); } };
  window.hohlaHikaye = (ad, o) => { if (hazir) yap(ad, o); else sira.push([ad, o]); };
  new ResizeObserver(() => { if (hazir) { olc(); if (d && !elle) try { ciz(0); } catch (x) { hata(x); } } }).observe(sah);
  // deneme kapısı: yalnız sınamalar kullanır
  window.HIK = { video: { ac: videoAc, kare: videoKare, kapat: videoKapat, yaz: videoYaz, kip: () => kip, hazir: () => VE.hazirMi() }, kur(o) { if (o.gor) gor = o.gor; if (o.ac) basla(bul(o.ac)); gir = 1; i = o.t ? Math.max(0, d.sahne.findIndex((s) => s.t === o.t)) : o.i ?? i; e = o.e ?? e; q = o.dq != null ? i + o.dq : i; qt = 1; T = o.T ?? i * 5 + e; el = {}; arayuz(); }, kare: (dt = 0) => ciz(dt), dur: (v = true) => { elle = v; }, isit: (n = 20) => { while (n-- > 0) isit(1); }, kart(t, s) { an = t || null; sec = { sayi: 1, ad: 1, oyun: 1, link: 1, ...s }; kartCiz(); return kt.toDataURL('image/png'); }, durum: () => ({ i, e, q, qt, W, H, ol, d: d?.id, t: d?.sahne[i]?.t, st: d?.sahne[i]?.st, dur, gor, n: d?.sahne.length, sahneler: d?.sahne.map((s) => s.t) }), veri: () => V, sec: (x, y) => ileri(x, y) };
  Promise.race([Promise.all([400, 500, 600, 700, 800].map((k) => document.fonts.load(`${k} 20px Bricolage`, 'aşİ'))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {}).then(() => { olc(); hazir = true; document.body.classList.add('hazir'); sira.splice(0).forEach(([a, o]) => yap(a, o)); requestAnimationFrame(dongu); olay({ tur: 'hazir' }); });
})();

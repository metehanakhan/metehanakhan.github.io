/* global AC, SURELER, PLAN, GECIS, kardanMi, mev */
/* exported SES */
/* Ses: ayın müziği ve sahne sesleri. Görüntüye hiç karışmaz, yalnız sahne saatini okur.
   Müzik tek dosyadır: giriş, başa dikişsiz dönen gövde, her andan bağlanan final. Kendi temposunda akar; durunca ses saati de
   durur, geri gidilince o sahnede çaldığı yere döner. Sahne sesleri ise kare kare sahnenin saatine bağlıdır: bir sonraki anın
   saati önden hesaplanır, ses tam o ana kurulur; bu yüzden uzun hikâyede de kayma birikmez.
   Hikâye sesi hiç beklemez: dosya geç gelirse müzik o anki yerinden yumuşakça katılır. İlk açılışın işi bitsin diye müzik
   hikâye akmaya başladıktan sonra istenir. Küçük sesler APK'nın içindedir; ayın müziği APK'da yoktur, uygulama siteden bir kez
   indirip telefondaki yerini söyler (SES.iste, `muzik` komutu). Webde doğrudan inip tarayıcıda saklanır (?v=, public/sw.js). */
const SES = (() => {
  /** Ayların parçaları: dosya ve içindeki yerler (sn). ton: küçük çanların ayın tonuna kayması (yarım ses) */
  const PARCA = {
    0: { dosya: 'muzik/01-ocak.mp3', v: 'dbf35612', vurus: 0.53571, olcu: 2.14286, bas: .25, donBas: 13.10714, donSon: 90.25, final: 91.2, finalSon: 107.47, ton: -3 },
    1: { dosya: 'muzik/02-subat.mp3', v: '403433f7', vurus: 0.83333, olcu: 3.33333, bas: .25, donBas: 13.58333, donSon: 106.91667, final: 107.9, finalSon: 131.62, ton: -2 },
    2: { dosya: 'muzik/03-mart.mp3', v: 'cd197940', vurus: 0.48387, olcu: 1.93548, bas: .25, donBas: 11.8629, donSon: 97.02419, final: 98.0, finalSon: 111.79, ton: 4 },
    3: { dosya: 'muzik/04-nisan.mp3', v: 'b9903774', vurus: 0.78947, olcu: 3.15789, bas: .25, donBas: 12.88158, donSon: 101.30263, final: 102.3, finalSon: 124.84, ton: -3 },
    4: { dosya: 'muzik/05-mayis.mp3', v: 'f6fece5e', vurus: 0.27778, olcu: 1.66667, bas: .25, donBas: 10.25, donSon: 96.91667, final: 97.9, finalSon: 111.23, ton: -1 },
    5: { dosya: 'muzik/06-haziran.mp3', v: '78bc1a91', vurus: 0.71429, olcu: 2.85714, bas: .25, donBas: 11.67857, donSon: 103.10714, final: 104.1, finalSon: 124.8, ton: -5 },
    6: { dosya: 'muzik/07-temmuz.mp3', v: '5a07e1c1', vurus: 0.5, olcu: 2.0, bas: .25, donBas: 12.25, donSon: 100.25, final: 101.2, finalSon: 115.66, ton: -6 },
    7: { dosya: 'muzik/08-agustos.mp3', v: '65acce96', vurus: 0.78947, olcu: 2.36842, bas: .25, donBas: 14.46053, donSon: 99.72368, final: 100.7, finalSon: 118.17, ton: 1 },
    8: { dosya: 'muzik/09-eylul.mp3', v: '34d74f2e', vurus: 0.55556, olcu: 2.22222, bas: .25, donBas: 13.58333, donSon: 93.58333, final: 94.5, finalSon: 109.91, ton: 2 },
    9: { dosya: 'muzik/10-ekim.mp3', v: 'fe194733', vurus: 0.625, olcu: 1.875, bas: .25, donBas: 11.5, donSon: 94.0, final: 94.9, finalSon: 109.47, ton: 2 },
    10: { dosya: 'muzik/11-kasim.mp3', v: 'e123ae13', vurus: 0.56604, olcu: 2.26415, bas: .25, donBas: 13.83491, donSon: 95.34434, final: 96.3, finalSon: 112.37, ton: 5 },
    11: { dosya: 'muzik/12-aralik.mp3', v: 'bcc823dc', vurus: 0.625, olcu: 1.875, bas: 0.25, donBas: 15.25, donSon: 90.25, final: 91.3, finalSon: 109.6, ton: 0 },
    yil: { dosya: 'muzik/13-yil.mp3', v: '88f79cb0', vurus: 0.57692, olcu: 2.30769, bas: .25, donBas: 9.48077, donSon: 101.78846, final: 102.7, finalSon: 120.09, ton: -1 },
  };
  const SAHNE_V = '7f98c67b', IGNE = 'muzik/igne.mp3', IGNE_V = '0ead4bba', ILK_BEKLE = 1.2, YEREL = location.protocol === 'file:';
  const PENT = [0, 2, 4, 7, 9, 12, 14, 16], ONDEN = 0.13, MUZ = 0.95, EFK = 0.76;
  let A = null, ana = null, mz = null, ef = null, efekt = null, yer = null, igneT = null, P = null, tampon = null, no = 0;
  /** izin: uygulama söyleyene dek kapalı (Ayarlar > Sesler) */
  let acik = true, izin = false, durdu = true, fis = 0, guc = 1, akti = 0;
  /** Çalan: { s, g, t0, o, final }. m: müzik saati (sn, girişten beri; döngü açılmış hâli) */
  let cal = null, m = 0, kayit = [], onI = -1, onE = 0, dId = null, L = [], LS = null, kuyruk = [], bitti = false, kisik = 1, sonda = false, gun = 0;

  /* ---- bağlam ve dosyalar */
  const AK = () => window.AudioContext || window.webkitAudioContext;
  function bagla() {
    if (A || !AK()) return A; try { A = new (AK())({ latencyHint: 'interactive' }); } catch { return null; }
    ana = A.createGain(); mz = A.createGain(); ef = A.createGain(); ana.gain.value = 0; mz.gain.value = MUZ; ef.gain.value = EFK; mz.connect(ana); ef.connect(ana); ana.connect(A.destination);
    // iPhone: zil kapalıyken çalmasın, başka uygulamanın müziğini de kesmesin
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {}
    return A;
  }
  /** file:// adresinde fetch yok; XHR ikisinde de çalışır */
  const indir = (ad, tip) => new Promise((ok, ret) => { const x = new XMLHttpRequest(); x.open('GET', ad); x.responseType = tip; x.onload = () => (x.response && (x.status === 200 || x.status === 0) ? ok(x.response) : ret(new Error(ad))); x.onerror = () => ret(new Error(ad)); x.send(); });
  const coz = (b) => new Promise((ok, ret) => { const r = A.decodeAudioData(b, ok, ret); if (r && r.then) r.then(ok, ret); });
  const HAZIR = {};
  /** Her dosya bir kez iner; olmadıysa bir sonraki hikâyede yeniden denenir */
  const ses = (ad, al) => HAZIR[ad] || (HAZIR[ad] = (al || indir(ad, 'arraybuffer')).then(coz).catch((x) => { delete HAZIR[ad]; throw x; }));
  const surumlu = (ad, v) => (YEREL ? ad : `${ad}?v=${v}`);
  /** Uygulamadan beklenen müzik: dosya adı → çözücü */
  const ISTEK = {};
  /** Uygulama müziği indirdi (ya da indiremedi): yol, sırayla denenecek adresler */
  function geldi({ ad, yol }) { const f = ISTEK[ad]; delete ISTEK[ad]; if (f) f(yol || []); }
  function muzikAl(p) {
    if (!YEREL) return indir(surumlu(p.dosya, p.v), 'arraybuffer');
    const ad = p.dosya.slice(6); return new Promise((ok) => { ISTEK[ad] = ok; SES.iste?.({ ad, v: p.v }); }).then((yol) => yol.reduce((z, y) => z.catch(() => indir(y, 'arraybuffer')), Promise.reject(new Error('müzik inmedi'))));
  }
  /** Çözülmüş müzik bellekte ~50 MB tutar: yalnız açık hikâyeninki kalır */
  function birak(p) { for (const k in HAZIR) if (k !== p?.dosya && k !== 'muzik/sahne.mp3' && k !== IGNE) delete HAZIR[k]; }
  /** Hikâye birkaç sahne karesi akıttıktan sonra çözülür; yalnız sayfanın ilk hikâyesinde */
  let akinca = null; const aksin = () => (akti >= ILK_BEKLE ? Promise.resolve() : new Promise((ok) => { akinca = ok; }));
  function hazirla(d) {
    const p = d.yilMi ? PARCA.yil : PARCA[d.m], n = ++no; P = p || null; tampon = null; birak(p); if (!acik || !izin || !bagla()) return;
    const sonra = (f) => f.catch(() => {}); // ses gelmezse hikâye sessiz akar
    sonra((efekt ? Promise.resolve() : Promise.all([ses('muzik/sahne.mp3', indir(surumlu('muzik/sahne.mp3', SAHNE_V), 'arraybuffer')), indir(surumlu('muzik/sahne.json', SAHNE_V), 'text'), ses(IGNE, indir(surumlu(IGNE, IGNE_V), 'arraybuffer')).catch(() => null)]).then(([b, y, q]) => { efekt = b; yer = JSON.parse(y); igneT = q; })).catch(() => {}).then(aksin).then(() => n === no && P && ses(P.dosya, muzikAl(P)).then((b) => { if (n === no) tampon = b; })));
  }

  /* ---- müzik */
  const calisir = () => A && A.state === 'running' && !durdu;
  /** Müzik saati → dosyadaki yer */
  const konum = (x) => { const y = P.bas + x, u = P.donSon - P.donBas; return y < P.donSon ? y : P.donBas + ((y - P.donBas) % u); };
  const simdi = () => (cal && !cal.final ? cal.m0 + (A.currentTime - cal.t0) : m);
  function sus(c, sn, t = A.currentTime) { if (!c) return; const g = c.g.gain; try { g.cancelScheduledValues(t); g.setValueAtTime(t > A.currentTime + 0.01 ? 1 : c.v ?? g.value, t); g.setTargetAtTime(0, t, sn / 4); c.s.stop(t + sn * 1.6); } catch {} }
  /** Plak açılışı: müzik iğnenin çıtırtısının içinden yükselir, çıtırtı sönerken kendi gürlüğüne varır */
  const YUKSEL = [[0, 0.0001], [0.6, 0.06], [1.2, 0.16], [2.4, 0.45], [3.4, 0.5], [5.2, 1]];
  function baslat(x, gir, t = A.currentTime + 0.02, plak = false) {
    const s = A.createBufferSource(), g = A.createGain(); s.buffer = tampon; s.loop = true; s.loopStart = P.donBas; s.loopEnd = P.donSon; s.connect(g); g.connect(mz); g.gain.setValueAtTime(plak || gir > 0.005 ? 0.0001 : 1, t); if (plak) for (const [u, v] of YUKSEL.slice(1)) g.gain.linearRampToValueAtTime(v, t + u); else if (gir > 0.005) g.gain.linearRampToValueAtTime(1, t + gir); s.start(t, konum(x)); cal = { s, g, t0: t, m0: x, final: false }; m = x; return cal;
  }
  /** Final: önümüzdeki ölçü başında, uzaksa vuruşta girer; gövde onun altında söner */
  function bitir() {
    if (!cal || cal.final || !P) return; const x = simdi() + 0.04, sonraki = (b) => Math.ceil(x / b) * b - x + 0.04, o = sonraki(P.olcu), t = A.currentTime + (o <= 1 ? o : sonraki(P.vurus)), e = cal; m = simdi(); sus(e, 1.1, t); finalCal(t);
  }
  function finalCal(t) {
    const s = A.createBufferSource(), g = A.createGain(); s.buffer = tampon; s.connect(g); g.connect(mz); s.start(t, P.final, P.finalSon - P.final); cal = { s, g, t0: t, m0: m, final: true };
    vur('igneson', t + P.finalSon - P.final - 1.6, { db: -8 });
  }
  /** Geri gidildi: o anın müziğine, vuruşu bozmadan */
  function don(x) { if (!cal) { m = Math.max(0, x); return; } const f = cal.final; if (!f) { const a = simdi() % P.vurus; x = Math.round((x - a) / P.vurus) * P.vurus + a; } x = Math.max(0, x); temizle(true); sus(cal, f ? 0.5 : 0.22); baslat(x, 0.16); }

  /* ---- sahne sesleri */
  /** Sesi kurar. y: yarım ses kayması */
  function vur(ad, t, o = {}) {
    const q = ad === 'igne' ? igneT : efekt; if (!q || !yer || (ad !== 'igne' && !yer[ad])) return null; const [b, u] = ad === 'igne' ? [0, q.duration] : yer[ad], s = A.createBufferSource(), g = A.createGain(); s.buffer = q; if (o.y) s.playbackRate.value = Math.pow(2, o.y / 12); g.gain.value = Math.pow(10, (o.db || 0) / 20);
    s.connect(g); let c = g; if (o.pan && A.createStereoPanner) { c = A.createStereoPanner(); c.pan.value = o.pan; g.connect(c); } c.connect(ef); s.start(Math.max(A.currentTime, t), b, u); const k = { s, g, t }; kuyruk.push(k); s.onended = () => { kuyruk = kuyruk.filter((q) => q !== k); }; return k;
  }
  /** Kurulmuş ama daha çalmamış sesler geri alınır; hepsi: çalanlar da kısılır */
  function temizle(hepsi) { if (!A) return; const t = A.currentTime; for (const k of kuyruk) { if (k.t > t + 0.004) { try { k.s.stop(); } catch {} k.iptal = true; } else if (hepsi) sus({ s: k.s, g: k.g, v: k.g.gain.value }, 0.15); } kuyruk = []; for (const o of L) if (o.k && o.k.iptal) { o.k = null; o.oldu = false; } }
  const can = (t, adim, o = {}) => ({ t, ad: o.ad || 'tin', y: PENT[((adim % 8) + 8) % 8] + (P ? P.ton : 0) + (o.okt || 0), db: o.db || 0, pan: o.pan });
  const akor = (t, db = 0) => [can(t, 0, { ad: 'cin', db }), can(t + 0.07, 2, { ad: 'cin', db: db - 2, pan: -0.25 }), can(t + 0.15, 3, { ad: 'cin', db: db - 2, pan: 0.25 })];
  /** Sık gelenler seyreltilir: kulak her birini değil akışı duyar */
  const seyrelt = (l, ara) => { let s = -1; return l.filter((o) => (o.t - s < ara ? false : ((s = o.t), true))); };
  const RZ = [3, 5, 2, 6, 4, 7, 1, 5, 3, 6, 2, 4];
  /** Sahnenin sesleri, sahne saatiyle. Anlar sahnelerin kendi çiziminden (renk.js, kagit.js, plan.js) */
  const KUR = {
    gun: (d, s) => { const n = d.gun.length, K = s.st === 'K', l = []; d.gun.forEach((v, i) => { if (v) l.push(can(AC - 0.5 + (2.4 * i) / (n + 1), RZ[l.length % 12], { db: v === 2 ? -2 : -5, pan: -0.5 + i / n })); }); return [...seyrelt(l, 0.085), ...akor(GECIS.vuruslar(d, s)[0] ?? 4.2, K ? -3 : -3)]; },
    bugu: (d, s) => { const n = Math.min(40, d.bugu), l = []; for (let i = 0; i < n; i++) l.push(can(AC - 0.2 + (2.67 * i) / n, RZ[(i * 5) % 12], { db: -6 + (i % 3), pan: Math.sin(i * 2.4) * 0.6 })); const v = GECIS.vuruslar(d, s)[0] ?? 4.85; return s.st === 'K' ? [...seyrelt(l, 0.09), { t: v - 1.35, ad: 'parla', db: -2 }, ...akor(v, -1)] : [{ t: AC - 0.3, ad: 'igne', db: 2 }, ...akor(v, -1)]; },
    ikiniz: (d, s) => { const n = Math.min(31, d.ikiniz), l = []; for (let i = 0; i < n; i++) l.push(can(1.55 + (1.6 * i) / n, i, { ad: i % 2 ? 'tin' : 'cin', db: i % 2 ? -4 : -7, pan: i % 2 ? 0.35 : -0.35 })); const v = GECIS.vuruslar(d, s)[0]; return [...seyrelt(l, 0.09), can(v, 2, { ad: 'cin', pan: -0.3 }), can(v + 0.16, 4, { ad: 'cin', pan: 0.3 })]; },
    seri: (d) => { const n = Math.min(31, d.seri), l = []; for (let k = 0; k < n; k++) l.push(can(AC - 0.3 + (2.4 * (k + 0.5)) / (n + 0.5), k, { ad: 'cin', db: -7 + (4 * k) / n, pan: k % 2 ? 0.25 : -0.25 })); return [...seyrelt(l, 0.09), ...akor(AC + 2.35, -1)]; },
    oyun: (d, s) => { const v = GECIS.vuruslar(d, s)[0], l = []; if (kardanMi(d)) for (let k = 0; k < Math.max(...d.oyun); k++) l.push({ t: AC + 0.25 + (1.7 * k) / Math.max(1, Math.max(...d.oyun)), ad: 'dur', db: -5, y: k }); else l.push({ t: AC - 0.35, ad: 'ruzgar', db: 1 }); return [...l, ...akor(v, 0)]; },
    plan: (d) => {
      const Z = PLAN.zaman(d), l = []; for (let k = 1; k <= Z.G; k++) { const [t, sb] = Z.kop[k], ara = Math.min(t - (Z.kop[k - 1] || [-9])[0], (Z.kop[k + 1] || [1e9])[0] - t); l.push({ t, ad: `yaprak${1 + ((k * 7) % 5)}`, db: sb ? 0 : ara < 0.12 ? -7 : -4, pan: Math.sin(k * 1.9) * 0.3, y: ((k * 5) % 7) * 0.5 - 1.5 }); }
      const y = seyrelt(l, 0.055); for (const x of Z.dur) { y.push({ t: x.t0, ad: 'dur', db: 0 }); if (x.tam) { y.push({ t: x.don, ad: 'cevir', db: 0 }); y.push(can(x.don + 0.62, 2, { ad: 'cin', db: -2, pan: -0.2 }), can(x.don + 0.76, 4, { ad: 'cin', db: -2, pan: 0.2 })); } else y.push(can(x.t0 + 0.05, 3, { ad: 'cin', db: -4 })); } return [...y, { t: Z.son + 0.05, ad: 'parla', db: -2 }, ...akor(Z.son + 0.35, 0)];
    },
    opucuk: (d, s) => { const v = GECIS.vuruslar(d, s)[0]; return [can(v, 1, { ad: 'cin', pan: -0.3 }), can(v + 0.14, 3, { ad: 'cin', pan: 0.3 }), can(v + 0.3, 5, { ad: 'tin', db: -3 })]; },
    agac: (d, s) => [{ t: AC + 0.1, ad: 'yapraklar', db: 0 }, { t: AC + 1.3, ad: 'yapraklar', db: -4, y: 2 }, ...akor(GECIS.vuruslar(d, s)[0], -1)],
    sir: (d, s) => { const v = GECIS.vuruslar(d, s)[0]; return [{ t: v - 0.3, ad: 'cevir', db: -3 }, can(v, 0, { ad: 'pes', db: -2 }), can(v + 0.2, 4, { ad: 'tin', db: -2 })]; },
    surpriz: (d, s) => { const v = GECIS.vuruslar(d, s)[0]; return [{ t: v - 0.9, ad: 'parla', db: -4 }, can(v, 0, { ad: 'pes' }), can(v + 0.02, 5, { ad: 'tin', db: -3 }), ...(s.tur === 'gece' ? [can(v + 1.25, 0, { ad: 'pes', db: -5 })] : [can(v + 0.25, 3, { ad: 'cin', db: -2 })])]; },
    ilk: (d, s) => akor(GECIS.vuruslar(d, s)[0], 0),
    gelis: (d, s) => [{ t: GECIS.vuruslar(d, s)[0] - 0.6, ad: 'parla', db: -3 }],
    uc: (d, s) => GECIS.vuruslar(d, s).map((t, j) => can(t, [0, 2, 3][j % 3], { ad: 'cin', db: 0 })),
    son: () => [{ t: 0.95, ad: 'kalem', db: 0 }],
  };
  function liste(d, i) { const s = d.sahne[i]; let l = []; try { l = (KUR[s.t] ? KUR[s.t](d, s) : []).filter((o) => o && o.t >= 0); } catch { l = []; } if (i === 0) l.push({ t: 0.12, ad: 'igne', db: 2 }); return l.sort((a, b) => a.t - b.t); }

  /* ---- oynatıcıdan gelenler (oynat.js) */
  /**
   * Her karede bir kez. o: { d, i, e, akar, gecis }; akar: sahne saati yürüyor mu. onden(sn, adim): sahne saatinin önümüzdeki yolu.
   */
  function kare(o, dt, onden) {
    const { d, i, e } = o; if (d.id !== dId || (i === 0 && e < 0.1 && onI > 0) || (i === 0 && onI === 0 && e < 0.05 && onE > 1)) yeni(d); gun += dt;
    if (o.akar && akti < ILK_BEKLE && (akti += dt) >= ILK_BEKLE) { akinca?.(); akinca = null; }
    if (!o.akar) { if (!durdu) bekle(); onE = e; onI = i; return; } if (durdu && acik && izin) surdur(); if (!cal) m += dt;
    const ileri = i > onI, geri = i < onI || (i === onI && e < onE - 0.25);
    if (LS !== d.sahne[i]) { LS = d.sahne[i]; temizle(false); L = liste(d, i); for (const x of L) if (x.t < e - 0.03) x.oldu = true; if (onI >= 0 && calisir()) vur(`gecis${1 + (gun * 10 | 0) % 3}`, A.currentTime + 0.05, { pan: ileri ? 0.15 : -0.15, db: geri ? -3 : 0 }); }
    if (ileri) kayit[i] = simdi(); else if (geri) { const x = (kayit[i] ?? 0) + e; if (i !== onI || onE - e > 0.25) don(i === onI ? simdi() - (onE - e) : x); for (const q of L) q.oldu = q.t < e - 0.03; sonda = false; }
    onI = i; onE = e; if (!calisir()) return;
    if (!cal && tampon && !bitti) { if (d.sahne[i].t === 'son') { if (e > 3) bitti = true; else finalCal(A.currentTime + 0.05); } else baslat(m < 3 ? 0 : Math.round(m / P.olcu) * P.olcu, m < 3 ? 0.03 : 1.2, undefined, i === 0 && e < 3 && L.some((x) => x.ad === 'igne' && x.k)); if (cal) kayit[i] = kayit[i] ?? m; }
    if (d.sahne[i].t === 'son' && !sonda && cal) { sonda = true; if (!cal.final) bitir(); }
    // sahne sesleri: önümüzdeki kısa aralığa düşen anlar tam yerine kurulur
    if (!efekt || !yer) return; for (const x of L) if (!x.oldu && x.t < e - 0.03) { x.oldu = true; if (x.ad === 'igne' && i === 0 && e < 1.6) x.k = vur('igne', A.currentTime + 0.02, x); } // dosya geç geldiyse geçen anlar çalınmaz; yalnız iğne
    const gec = Math.min(0.25, Math.max(0, A.outputLatency || A.baseLatency || 0)), ilk = L.find((x) => !x.oldu); if (!ilk || ilk.t > e + 1.6) return; const Y = onden(ONDEN + gec, 1 / 120), t = A.currentTime;
    for (const x of L) { if (x.oldu) continue; if (x.t > Y[Y.length - 1]) break; let k = 0; while (k < Y.length && Y[k] < x.t) k++; const a = k ? Y[k - 1] : e, h = k + (x.t - a) / (Y[k] - a || 1); x.oldu = true; x.k = vur(x.ad, t + h / 120 - gec, x); }
  }
  function yeni(d) { if (A) { temizle(true); sus(cal, 0.3); } cal = null; m = 0; kayit = [0]; onI = -1; onE = 0; LS = null; L = []; bitti = sonda = false; if (dId !== d.id || !tampon) hazirla(d); dId = d.id; }
  /** Dur: 60 ms'de kısılır, sonra ses saati de donar; sürdürünce kaldığı örnekten */
  function bekle() { durdu = true; if (!A) return; temizle(false); const f = ++fis, t = A.currentTime; ana.gain.cancelScheduledValues(t); ana.gain.setTargetAtTime(0, t, 0.018); setTimeout(() => { if (f === fis && durdu) A.suspend().catch(() => {}); }, 80); }
  function surdur() { if (!A && !bagla()) return; fis++; durdu = false; const ac = () => { const t = A.currentTime; ana.gain.cancelScheduledValues(t); ana.gain.setTargetAtTime(kisik * guc, t, 0.04); }; if (A.state === 'running') ac(); else A.resume().then(() => { if (!durdu) ac(); }).catch(() => {}); }
  /** Parmak değdi: tarayıcı sesi ancak dokunuşta açar */
  function dokun() {
    if (!acik || !izin || !bagla() || A.state === 'running') return; if (!durdu) return surdur();
    const f = fis; A.resume().catch(() => {}); setTimeout(() => { if (f === fis && durdu) A.suspend().catch(() => {}); }, 1500); // iPhone bağlamı yalnız dokunuşun içinde açar; hikâye birazdan başlayacak
  }
  /** v: çalsın mı. Düğme (acik) ve uygulamanın ayarı (izin) ayrı durur, ikisi de açıksa çalar */
  function ayarla(o) { const on = acik && izin; if (o.acik != null) acik = o.acik; if (o.izin != null) izin = o.izin; if (o.guc != null) { guc = Math.max(0, Math.min(1, o.guc)); kis(kisik < 1); } const s = acik && izin; if (s === on) return s; if (!s) { if (A) { const x = simdi(); temizle(true); sus(cal, 0.12); cal = null; m = x; bekle(); } } else { bitti = false; sonda = false; if (!tampon && dId) { const d = SES.d_ && SES.d_(); if (d) hazirla(d); } durdu = true; } return s; }
  /** Paylaşma penceresi açıkken müzik geriden gelir */
  function kis(v) { kisik = v ? 0.35 : 1; if (A && !durdu) ana.gain.setTargetAtTime(kisik * guc, A.currentTime, 0.12); }
  return { kare, bekle: () => { if (!durdu) bekle(); }, dokun, ayarla, kis, geldi, acikMi: () => acik && izin, PARCA, liste, durum: () => ({ m: A && cal ? simdi() : m, cal: !!cal, final: !!(cal && cal.final), t0: cal && cal.t0, hal: A && A.state, hazir: !!tampon, kuyruk: kuyruk.length, durdu }) };
})();

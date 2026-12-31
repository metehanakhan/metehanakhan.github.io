/* Dilek kavanozunun ekranı. Veriyi uygulama verir (src/lib/dilek), burada yalnız çizilir ve hareket eder.
 * Karşı tarafın kapalı dileğinin YAZISI bu sayfaya hiç gelmez: sunucu göndermez (0032_dilek.sql). */
{
const $ = (id) => document.getElementById(id);
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- uygulamayla konuşma ---------- */
const RN = globalThis.ReactNativeWebView;
const gonder = (o) => { const m = { source: 'hohla-kavanoz', ...o }; if (RN) RN.postMessage(JSON.stringify(m)); else if (parent !== globalThis) parent.postMessage(m, '*'); };
let istekNo = 0; const bekleyen = new Map();
/** Uygulamadan iş ister. Cevap: { tamam, hata?, ... }; hiç gelmezse 20 saniyede hata sayılır */
const iste = (islev, a = {}, sure = 20000) => new Promise((r) => { const n = ++istekNo; const z = setTimeout(() => { bekleyen.delete(n); r({ tamam: false, hata: 'Şu an ulaşılamadı. Biraz sonra yeniden dene.' }); }, sure); bekleyen.set(n, (v) => { clearTimeout(z); bekleyen.delete(n); r(v); }); gonder({ type: 'iste', no: n, islev, a }); });
const titre = (ne) => gonder({ type: 'titre', ne });
/** Güvenli bağlam olmayan yerel sayfada randomUUID yoktur */
const kimlik = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join(''); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`; };

/* ---------- veri ---------- */
const ENCOK = globalThis.YIGIN.length; // kavanozda çizilen en çok kâğıt; fazlası sayıda durur, en eskiler dipte sayılır
let AD = { ben: 'Sen', es: 'Sevgilin' }, EK = { ben: 'Senin', es: 'Sevgilinin' }, YON = { es: 'Sevgiline' }, DAN = { es: 'Sevgilinden' };
let kapakRenk = 'gece', kapak = ['Sen', 'Sevgilin'], EKAD = 'Senin', ILK = { ben: 'Ben', es: 'Sevgilin' }; // notun altındaki imza: ilk ad
// kapaktaki iki ad, iki telefonda aynı sırada
let dilekler = [], vakit = null, hak = 0, MUR = { ben: 'gece', es: 'gul' }, // günde kalan çekiliş; kimin mürekkebi
   yilsonu = false, taslakYazi = '', bekleyenVeri = null, hazir = false;
const ben = 'ben', ilkAd = (a) => a.trim().split(/\s+/)[0].slice(0, 14);
let sekme = 'onun', mesgul = false, sakin = matchMedia('(prefers-reduced-motion:reduce)').matches, taslak = null, okunan = null;
const es = () => 'es';
const kimin = () => (sekme === 'onun' ? 'es' : 'ben');
const bul = (id) => dilekler.find((d) => d.id === id);
const kapali = (s) => dilekler.filter((d) => d.sahip === s && d.durum === 'kapali');
const gorunen = (s) => kapali(s).filter((d) => s === ben || d.gorulen);
const olanlar = (s) => dilekler.filter((d) => d.durum === 'oldu' && (!s || d.sahip === s));
const acilanlar = () => kapali('es').filter((d) => d.okundu && d.metin);


/* ---------- kâğıttaki yazı ---------- */
const olcum = document.createElement('canvas').getContext('2d');
/* El yazısı tek yerden değişir: eskisine dönmek için SECILEN = 'caveat' yeter. punto: kâğıt doldukça küçülen boylar */
const EL_YAZILARI = {
  patrick: { aile: 'Patrick Hand', agirlik: 400, punto: [27, 24.5, 22, 19.5, 17], satir: 1.2, oran: 0.92, listeSatir: 1.2, etiket: 132 },
  caveat: { aile: 'Caveat', agirlik: 500, punto: [30, 27, 24, 21, 18.5], satir: 1.14, oran: 1, listeSatir: 1.1, etiket: 146 },
};
const SECILEN = 'patrick';
const EL = globalThis.EL_YAZISI = EL_YAZILARI[SECILEN];
for (const [a, v] of [['--el', `"${EL.aile}",cursive`], ['--el-agirlik', EL.agirlik], ['--el-oran', EL.oran], ['--el-satir', EL.listeSatir]]) document.documentElement.style.setProperty(a, v);
const YAZI = EL.punto, elFont = (p) => `${EL.agirlik} ${p}px "${EL.aile}", cursive`;
function satirla(metin, en, punto) {
  olcum.font = elFont(punto); const l = [];
  for (const p of metin.split('\n')) { let s = ''; for (let k of p.split(/(?<= )/)) { while (olcum.measureText(k.trimEnd()).width > en) { const h = [...k]; let n = h.length - 1; while (n > 1 && olcum.measureText(h.slice(0, n).join('')).width > en) n--; if (n < 1) break; if (s) { l.push(s); s = ''; } l.push(h.slice(0, n).join('')); k = h.slice(n).join(''); } if (s && olcum.measureText((s + k).trimEnd()).width > en) { l.push(s); s = k; } else s += k; } l.push(s); }
  return l;
}
const ic = (k) => ({ x: k.width * 0.085, y: k.height * 0.1, en: k.width * 0.83, boy: k.height * 0.82 });
const SATIR_ORAN = EL.satir;
/** Başka telefonda yazılan dilek burada daha küçük kâğıda denk gelebilir: sığana kadar küçülür */
function punto(metin, k) { const i = ic(k), olur = (p) => satirla(metin, i.en, p).length * p * SATIR_ORAN <= i.boy + 1; let p = YAZI.find(olur); if (!p) for (p = YAZI.at(-1); p > 9 && !olur(p);) p -= 0.5; return p; }
const sigar = (metin, k) => satirla(metin, ic(k).en, YAZI.at(-1)).length * YAZI.at(-1) * SATIR_ORAN <= ic(k).boy + 1;
function yaziTuvali(metin, k) {
  const o = Math.max(3, devicePixelRatio || 1) * 1.15, c = document.createElement('canvas'); c.width = Math.round(k.width * o); c.height = Math.round(k.height * o); const x = c.getContext('2d'); x.scale(o, o);
  const p = punto(metin, k), i = ic(k); x.font = elFont(p); x.fillStyle = '#33271d'; const m = x.measureText('Ağ'), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent, L = p * SATIR_ORAN;
  satirla(metin, i.en, p).forEach((s, n) => x.fillText(s.trimEnd(), i.x, i.y + n * L + (L - a - d) / 2 + a)); return c;
}

const dokunmatik = matchMedia('(pointer:coarse)').matches;
let klavye = 0; // telefonda klavye pencereyi küçültmez, boyunu uygulama söyler
/* ---------- sahne ---------- */
let sahne;
const kap = () => $('telefon').getBoundingClientRect();
const goreli = (el) => { const r = el.getBoundingClientRect(), k = kap(); return { left: r.left - k.left, top: r.top - k.top, width: r.width, height: r.height }; };
function yerles() { sahne.boyutla(); const a = goreli($('kavanozAlan')); sahne.yerles(a.top + (a.height < 330 ? 8 : 16), a.top + a.height); if (kitap?.acik) kitapYerles(); } // mantarla üstündeki yazı arasında nefes payı
/* Sayfa boyu sabittir. Telefon klavyesi açılıp kapanırken tarayıcı sayfayı kısaltıp uzatır; sahne buna uyarsa
 * kavanoz ve kâğıt hareketin ortasında büyür. Bu yüzden klavye boyu değiştirmez, yalnız alt kısmı örter. */
const olcu = { en: 0, boy: 0, yazi: 0, gorulen: 0, degisim: 0, klavye: false, saat: 0 };
function sayfaBoyu() {
  const en = innerWidth, boy = innerHeight, simdi = performance.now(), ilk = !olcu.en; clearTimeout(olcu.saat); if (boy !== olcu.gorulen) { olcu.gorulen = boy; olcu.degisim = simdi; } if (en === olcu.en && boy === olcu.boy) { olcu.klavye = false; return; }
  if (!ilk) {
    const yaziyor = mesgul || taslak || /^(TEXTAREA|INPUT)$/.test(document.activeElement?.tagName); if (yaziyor) olcu.yazi = simdi;
    if (dokunmatik && en === olcu.en && olcu.boy - boy > 120) olcu.klavye = true; // klavye boyu: tamamen kapanana kadar öyle sayılır
    const durgun = simdi - Math.max(olcu.yazi, olcu.degisim);
    const olur = en !== olcu.en ? !mesgul : !yaziyor && (boy > olcu.boy || !dokunmatik || durgun > (olcu.klavye ? 5000 : 700));
    if (!olur) { olcu.saat = setTimeout(sayfaBoyu, 300); return; }
  }
  Object.assign(olcu, { en, boy, klavye: false }); document.documentElement.style.setProperty('--sayfa', boy + 'px'); document.documentElement.classList.toggle('kisa', boy <= 660); yerles(); if (taslak && !$('yazma').hidden) { taslak.kutu = yazmaKutusu(); yazmaYerles(); }
}
/** Pencere ya da klavye değişti */
function pencere() { sayfaBoyu(); yazmaSigdir(); notSigdir(); if (scrollY || scrollX) scrollTo(0, 0); }
function kavanozuKur(gizle = []) { const s = kimin(); const l = gorunen(s).filter((d) => !gizle.includes(d.id)); sahne.doldur(l.slice(-ENCOK), AD[s], olanlar(s).length, s === 'ben'); isitla(); }
/** Vakti gelen dilek kavanozda ışıldar */
function fisilti() {
  if (sekme !== 'onun') return null; const c = cekilmis(); if (c) return { d: c, ad: 'Çektiğin dilek seni bekliyor', alt: 'Daha açmadın.' };
  const s = gorunen('es').find((d) => d.simdi && !d.okundu);
  if (s) return { d: s, ad: `${EK.es} sana bir dileği var`, alt: 'Şimdi duymanı istiyor.' };
  const d = vakit && bul(vakit.id); if (!d || !d.gorulen || d.okundu || d.durum !== 'kapali') return null;
  return { d, ad: vakit.ad, alt: vakit.alt };
}
function isitla() { const f = fisilti(); if (f) sahne.kimlikVer(f.d.id); for (const b of sahne.yigin.b) b.isiHedef = f && b.id === f.d.id ? 1 : 0; sahne.uyan(); }

/* ---------- ana ekran ---------- */
function yaz() {
  const s = kimin(), n = gorunen(s).length, onun = sekme === 'onun';
  // uzun ad düğmeye sığmaz
  $('tOnun').textContent = EK.es.length > 14 ? 'Onun dilekleri' : `${EK.es} dilekleri`; $('tOnun').ariaSelected = onun; $('tBenim').ariaSelected = !onun;
  $('sayi').textContent = n ? `${n} dilek` : onun ? 'Kavanoz boş' : 'İlk dileğini yaz';
  $('alt').textContent = n ? (onun ? cekYazisi() : `${AD.es} ne yazdığını merak ediyor.`) : onun ? `${AD.es} dileğini yazınca kâğıdı buraya düşer.` : `Kâğıdın katlanıp ${EK.es} ekranındaki kavanoza düşer.`;
  $('kavanozAlan').ariaLabel = s === 'ben' ? `Senin kavanozun, içinde ${n} katlı dilek var` : `${EK.es} kavanozu, içinde ${n} katlı dilek var`;
  const ok = acilanlar().length; $('yazdiklarim').hidden = onun || !n; $('cek').hidden = !onun || !n || hak < 1 || !!cekilmis(); $('okunanlar').hidden = !onun || !ok; $('okunanlar').textContent = `Okuduğun ${ok} dilek`;
  $('aniSay').textContent = olanlar().length || '';
  const f = fisilti(), h = $('haber'); const yil = !f && yilsonu ? olanlar().filter((d) => d.buYil).length : 0;
  h.hidden = !(f || yil); h.classList.toggle('duz', !!yil);
  if (f) { $('haberAd').textContent = f.ad; $('haberAlt').textContent = f.alt; } else if (yil) { $('haberAd').textContent = 'Bu gece birlikte açın'; $('haberAlt').textContent = `Bu yıl ${yil} dileğiniz gerçek oldu.`; }
  requestAnimationFrame(yerles);
}
/** Mantar açılırken üstteki yazılar çekilir, kapak hiçbir yazının üstüne binmez */
const ustAc = (v) => { $('ana').classList.toggle('gelis', !v); return v ? null : bekle(180); };
const solgun = (id, v) => { $(id).classList.toggle('solgun', v); $(id).inert = v; }; // görünmeyen ekran okuyucuya da kapalı
let sonIs = 0;
/** Tek seferde tek hareket: çift dokunuş ikinci kez saymaz. Bu sırada gelen yeni veri hareket bitince işlenir. */
async function is(fn) { if (mesgul || !sahne) return; mesgul = true; try { await fn(); } catch (e) { console.error(e); gonder({ type: 'iz', ne: String(e?.message ?? e).slice(0, 200) }); ekranlariKapat(); if (hazir) { yaz(); kavanozuKur(); } } finally { mesgul = false; sonIs = performance.now(); } katman(); }
let bilZaman;
function bildir(metin, dugme, fn) { const b = $('bildirim'); b.children[0].textContent = metin; const d = b.children[1]; d.hidden = !dugme; d.textContent = dugme || ''; d.onclick = () => { b.classList.remove('acik'); fn?.(); }; b.classList.add('acik'); clearTimeout(bilZaman); bilZaman = setTimeout(() => b.classList.remove('acik'), dugme ? 9000 : 3600); }

const sekmeAc = (s) => is(async () => { if (sekme === s) return; const yon = s === 'benim' ? 1 : -1; sekme = s; yaz(); await sahne.degis(yon, () => { yerles(); kavanozuKur(); }); });
$('tOnun').onclick = () => sekmeAc('onun'); $('tBenim').onclick = () => sekmeAc('benim');

/* Kavanoza dokunma: sürükle sallansın, basılı tut buğulansın, buğuya parmakla yaz */
{
  const a = $('kavanozAlan'); let p = null;
  const yer = (e) => { const k = kap(); return [e.clientX - k.left, e.clientY - k.top]; };
  const birak = () => { if (!p) return; clearTimeout(p.z); clearInterval(p.b); sahne.kayHedef = 0; if (p.hoh || p.sil) { clearTimeout(birak.z); birak.z = setTimeout(() => sahne.kurut(), 2600); } else if (!p.gez) sahne.kayHiz += p.v && p.v[0] > 0 ? -1.5 : 1.5; sahne.uyan(); p = null; };
  a.onpointerdown = (e) => {
    if (mesgul) return; const [x, y] = yer(e), v = sahne.kavanozda(x, y); if (!v) return; a.setPointerCapture(e.pointerId); p = { x, y, v, sil: sahne.buguOku(...v) > 0.25 }; clearTimeout(birak.z);
    if (!p.sil) p.z = setTimeout(() => { p.hoh = true; let r = 0.25; titre('hafif'); p.b = setInterval(() => { r = Math.min(1.15, r + 0.05); sahne.kuruma = null; sahne.hohla(p.v[0], p.v[1], r, 0.2); }, 34); }, 300); else sahne.kuruma = null;
  };
  a.onpointermove = (e) => {
    if (!p) return; const [x, y] = yer(e), v = sahne.kavanozda(x, y); if (Math.hypot(x - p.x, y - p.y) > 7) p.gez = true;
    if (p.sil) { if (v) { sahne.sil(v[0], v[1], p.v[0], p.v[1]); p.v = v; } } else if (p.hoh) { if (v) p.v = v; } else if (p.gez) { clearTimeout(p.z); if (!sakin) { sahne.kayHedef = Fizik.sinir((x - p.x) / sahne.ppu, -0.42, 0.42); sahne.uyan(); } }
  };
  a.onpointerup = a.onpointercancel = birak;
  a.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sahne.kayHiz += 1.6; sahne.uyan(); } };
}

/* ---------- yazma ---------- */
/** Klavyenin üstünde kalan boy (sahne ölçüsünde) */
const gorunenBoy = () => { const v = visualViewport, k = kap(); return Math.min(k.height, innerHeight - k.top, (olcu.boy || innerHeight) - klavye - k.top, v && v.scale < 1.02 ? v.height + v.offsetTop - k.top : 1e9); };
/** Kâğıt ve düğme klavyenin üstünde kalır. Klavye daha açılmadan ekranın yüzde 44'ü ona ayrılır, açılınca kâğıt yerinden oynamaz. */
function yazmaKutusu() {
  const k = kap(); let alan = Math.max(gorunenBoy(), 250);
  if (dokunmatik) alan = Math.min(alan, Math.max(270, (olcu.boy || screen.height) * 0.56 - k.top));
  const bas = 52 + kenarUst, boy = Math.min(alan - bas - 72, (k.width - 36) * Fizik.ORAN, 250), en = boy / Fizik.ORAN;
  return { left: (k.width - en) / 2, top: bas + 4 + Math.max(0, Math.min(40, (alan - bas - 72 - boy) / 2)), width: en, height: boy };
}
function yazmaYerles() {
  const k = taslak.kutu, i = ic(k), m = $('metin'), p = punto(m.value || m.placeholder, k);
  Object.assign(m.style, { left: k.left + i.x + 'px', top: k.top + i.y + 'px', width: i.en + 'px', height: i.boy + 4 + 'px', fontSize: p + 'px', lineHeight: SATIR_ORAN });
  const en = Math.min(Math.max(k.width, 270), kap().width - 32); Object.assign($('katla').style, { top: k.top + k.height + 12 + 'px', left: (kap().width - en) / 2 + 'px', width: en + 'px' });
  if (sahne.ucan && !taslak.giris) Object.assign(sahne.ucan, sahne.kagitYeri(k)); sahne.uyan();
}
/** Klavye beklenenden büyükse kâğıt, düğme görünene kadar yumuşakça küçülür. Klavye kapanınca geri büyümez. */
function yazmaSigdir() {
  if (!taslak || $('yazma').hidden) return; const k = taslak.kutu, y = yazmaKutusu(); if (k.top + k.height + 68 <= gorunenBoy() || y.top + y.height >= k.top + k.height - 1) return;
  const d = taslak, ilk = { ...k }, no = d.sig = (d.sig || 0) + 1; const koy = (e) => { if (taslak !== d || d.sig !== no) return; d.kutu = Object.fromEntries(Object.keys(y).map((a) => [a, ilk[a] + (y[a] - ilk[a]) * e])); yazmaYerles(); yazmaDenet(); };
  if (sakin) koy(1); else sahne.oynat(0.2, (e) => koy(1 - (1 - e) ** 3));
}
function yazmaDenet() {
  const m = $('metin'); if (!sigar(m.value, taslak.kutu)) { let v = m.value; while (v && !sigar(v, taslak.kutu)) v = v.slice(0, -1); m.value = v; $('kalan').textContent = 'Kâğıt doldu'; } else $('kalan').textContent = m.value.length >= 260 ? 'Kâğıt doldu' : m.value.length > 200 ? `${260 - m.value.length} harf` : '';
  $('katla').disabled = !m.value.trim(); m.style.fontSize = punto(m.value || m.placeholder, taslak.kutu) + 'px';
}
/* Yarım kalan kâğıt kaybolmaz: arama gelse, uygulama kapansa da yazdığı yerde durur */
const taslakYaz = (v) => { if (taslakYazi === v) return; taslakYazi = v; clearTimeout(taslakYaz.z); taslakYaz.z = setTimeout(() => gonder({ type: 'taslak', metin: v }), 350); };
/** Yarıda bırakılan düzeltmeler (dilek kimliği → yazı) */
const duzeltme = new Map();
$('metin').oninput = () => { yazmaDenet(); if (taslak && !taslak.d) taslakYaz($('metin').value); };
function yazmaAc(d) {
  if (mesgul) return; $('bildirim').classList.remove('acik');
  if (d) return is(async () => { // düzenle: kâğıt kavanozdan çıkıp açılır
    pencereKapat(); solgun('ana', true); taslak = { d, kutu: yazmaKutusu() }; $('metin').value = duzeltme.get(d.id) ?? d.metin; const t = yaziTuvali(d.metin, taslak.kutu);
    if (sakin) { sahne.yigin.cikar(sahne.kimlikVer(d.id)); sahne.karartHedef = 0.3; sahne.kagitKoy([0, 0, 0, 0], sahne.kagitYeri(taslak.kutu), { ton: d.ton, iz: 1 }); } else await sahne.cikar(d.id, taslak.kutu, t);
    yazmaGoster(true);
  });
  // Klavye yalnız dokunuşun içinde açılır: odak hemen, sahne arkasından
  taslak = { d: null, kutu: yazmaKutusu(), giris: !sakin }; const yon = { ton: (dilekler.length + 1) % 6, hal: (dilekler.length + 1) % 3 }; taslak.yon = yon; const ton = yon.ton; $('metin').value = taslakYazi; yazmaGoster(!!0); solgun('ana', true); $('metin').style.opacity = 0; $('katla').classList.add('bekle'); // düğme kâğıt yerine oturunca gelir
  is(async () => {
    sahne.karartHedef = 0.32; const yer = sahne.kagitYeri(taslak.kutu); const u = sahne.kagitKoy([0, 0, 0, 0], { ...yer }, { ton, yazi: false });
    if (sekme !== 'benim') { sekme = 'benim'; yaz(); sahne.degis(1, () => { yerles(); kavanozuKur(); }); }
    if (!sakin) await sahne.oynat(0.42, (k) => { const h = taslak ? sahne.kagitYeri(taslak.kutu) : yer, e = 1 - Math.pow(1 - k, 3); Object.assign(u, h); u.c = [h.c[0], h.c[1] - (1 - e) * 2.6, h.c[2]]; u.q = Fizik.qcarp(h.q, Fizik.qcarp(Fizik.qeksen(1, 0, 0, -(1 - e) * 0.9), Fizik.qeksen(0, 0, 1, (1 - e) * 0.2))); });
    if (taslak) { taslak.giris = false; yazmaYerles(); } $('metin').style.opacity = 1; $('katla').classList.remove('bekle');
  });
}
function yazmaGoster(eski) { $('katla').classList.remove('bekle'); $('yazma').hidden = false; solgun('yazma', false); $('yazmaAd').textContent = eski ? 'Dileğini düzelt' : 'Yeni dilek'; $('metin').style.opacity = 1; yazmaYerles(); yazmaDenet(); if (sahne.ucan && eski) { sahne.ucan.yazi = false; sahne.ucan.acildi = true; } $('metin').focus({ preventScroll: true }); if (eski) $('metin').setSelectionRange(999, 999); }
const yazmaKapat = () => { $('metin').blur(); $('yazma').hidden = true; scrollTo(0, 0); };
/** Kâğıdı katlayıp kendi kavanozuna bırakır */
async function kavanozaKoy(d, kutu) {
  const t = yaziTuvali(d.metin, kutu), kagit = { id: d.id, ton: d.ton, hal: d.hal };
  if (sakin) { const u = sahne.kagitKoy([0, 0, 0, 0], sahne.kagitYeri(kutu), { ton: d.ton }); sahne.yaziVer(t); await sahne.oynat(0.35, (k) => { u.solma = 1 - k; }); sahne.ucan = null; sahne.karartHedef = 1; kavanozuKur(); return; }
  sahne.degince = () => { titre('orta'); sahne.degince = null; };
  await sahne.katlaVeAt(kutu, t, kagit);
}
$('katla').onclick = () => is(async () => {
  const kutu = taslak.kutu, metin = $('metin').value.trim(), eski = taslak.d, yon = taslak.yon; if (!metin) return; yazmaKapat(); if (eski) duzeltme.delete(eski.id);
  const d = eski ?? { id: kimlik(), sahip: 'ben', metin, ...yon, durum: 'kapali', gorulen: true, simdi: false, okundu: false, at: Date.now() }, once = d.metin; d.metin = metin; taslak = null;
  if (!eski) { dilekler.push(d); clearTimeout(taslakYaz.z); taslakYazi = ''; gonder({ type: 'taslak', metin: '' }); } else if (once === metin) { await kavanozaKoy(d, kutu); yaz(); solgun('ana', false); return; }
  const cevap = iste('yaz', { id: d.id, metin, ton: d.ton, hal: d.hal, yeni: !eski });
  await kavanozaKoy(d, kutu); yaz(); solgun('ana', false);
  const c = await Promise.race([cevap, bekle(2500).then(() => ({ tamam: true, bekliyor: true }))]);
  if (!c.tamam) { if (eski) { d.metin = once; duzeltme.set(d.id, metin); } else { sahne.yigin.cikar(sahne.kimlikVer(d.id)); dilekler = dilekler.filter((x) => x !== d); taslakYaz(metin); } yaz(); bildir(c.hata); return; }
  // Cevap geç gelip "olmaz" derse yazdığı kaybolmasın
  if (c.bekliyor) cevap.then((g) => { if (g.tamam) return; if (eski) { if (d.metin === metin) d.metin = once; duzeltme.set(d.id, metin); } else { dilekler = dilekler.filter((x) => x.id !== d.id); if (!taslakYazi && !taslak) taslakYaz(metin); } if (bosta()) yaz(); bildir(g.hata); });
  d.bekliyor = !!c.bekliyor; bildir(eski ? 'Yeni hâliyle kavanozda.' : c.bekliyor ? `Bağlantı gelince ${YON.es} ulaşır.` : `${EK.es} kavanozuna da düştü.`);
});
/** Yazmadan çıkış. sakla: yazı kâğıtta kalır, sonraki "Dilek yaz"da yine durur */
const yazmaBirak = (sakla) => is(async () => {
  const { d, kutu } = taslak, yazi = $('metin').value.trim(); yazmaKapat(); taslak = null;
  if (d) { if (sakla && yazi && yazi !== d.metin) duzeltme.set(d.id, yazi); else duzeltme.delete(d.id); await kavanozaKoy(d, kutu); } else { if (!sakla) taslakYaz(''); const u = sahne.ucan; sahne.karartHedef = 1; if (u) await sahne.oynat(0.22, (k) => { u.solma = 1 - k; }); sahne.ucan = null; sahne.uyan(); }
  yaz(); solgun('ana', false);
  if (sakla && yazi && !d) bildir('Kâğıdın duruyor, istediğinde devam et.');
  else if (sakla && d && duzeltme.has(d.id)) bildir('Düzeltmen duruyor, istediğinde devam et.');
  else if (!sakla && yazi && (!d || yazi !== d.metin)) bildir('Yazdığın silindi.', 'Geri getir', () => { if (d) { duzeltme.set(d.id, yazi); yazmaAc(d); } else { taslakYaz(yazi); yazmaAc(); } });
});
$('vazgec').onclick = () => yazmaBirak(false);
$('yaz').onclick = () => yazmaAc();
const kagitDisi = (e, k, pay = 10) => { const t = kap(), x = e.clientX - t.left, y = e.clientY - t.top; return x < k.left - pay || x > k.left + k.width + pay || y < k.top - pay || y > k.top + k.height + pay; };
$('yazma').onclick = (e) => { if (e.target.closest('button,textarea') || !taslak || mesgul || !kagitDisi(e, taslak.kutu)) return; if (!taslak.d && !$('metin').value.trim()) yazmaBirak(false); else $('metin').blur(); };

/* ---------- okuma ---------- */
function okumaKutusu() { const k = kap(), en = Math.min(k.width - 44, 336, (k.height - 270) / Fizik.ORAN), boy = en * Fizik.ORAN; return { left: (k.width - en) / 2, top: Math.max(56, (k.height - 190 - boy) / 2), width: en, height: boy }; }
const oku = (d) => is(async () => {
  const benim = d.sahip === 'ben', ilk = !benim && (!d.okundu || d.cekildi), cekilen = d.cekildi;
  if (ilk) { $('haber').classList.add('bekle'); const c = await iste('ac', { id: d.id }); $('haber').classList.remove('bekle'); if (!c.tamam || !c.metin) { bildir(c.hata || 'Bu kâğıt şu an açılamadı.'); return; } d.metin = c.metin; d.okundu = true; d.cekildi = false; }
  pencereKapat(); solgun('ana', true); const kutu = okumaKutusu(), t = yaziTuvali(d.metin, kutu); okunan = { d, kutu, t, cekilen };
  if (sakin) { sahne.yigin.cikar(sahne.kimlikVer(d.id)); sahne.karartHedef = 0.3; sahne.yaziVer(t); const u = sahne.kagitKoy([0, 0, 0, 0], sahne.kagitYeri(kutu), { ton: d.ton, iz: 1 }); await sahne.oynat(0.3, (k) => { u.solma = k; }); } else await sahne.cikar(d.id, kutu, t);
  if (sahne.ucan) sahne.ucan.acildi = true;
  okumaGoster();
});
function okumaGoster() {
  const { d, cekilen } = okunan, benim = d.sahip === 'ben'; $('baska').hidden = !(cekilen && baskaVar() && hak > 0);
  $('okumaAd').textContent = benim ? 'Senin dileğin' : `${EK.es} dileği`; $('okumaMetin').textContent = d.metin;
  $('okumaNot').textContent = benim ? (d.okundu ? 'Gerçek olduysa ikinizin anısı olur.' : `Gerçek oldu dersen ${AD.es} de okur, ikinizin anısı olur.`) : d.simdi ? `${AD.es} bunu şimdi duymanı istedi.` : cekilen && hak < 1 && baskaVar() ? 'Bugünlük bu kadar, yarın yine çekersin.' : `${AD.es} bunu okuduğunu bilmiyor. İstersen sürpriz yap.`;
  $('okuma').hidden = false; solgun('okuma', true); requestAnimationFrame(() => { solgun('okuma', false); $('okuma').focus({ preventScroll: true }); });
}
/* ---------- birini çek ----------
 * Hangi kâğıdın çıkacağını ve günlük hakkı sunucu tutar (0032 dilek_cek). Yazı ancak "Aç" denince iner.
 * Çekilip açılmayan kâğıt kaybolmaz: kavanozda ışıldar, karttan açılır. */
const cekilmis = () => (sekme === 'onun' ? gorunen('es').find((d) => d.cekildi) : null);
const baskaVar = () => gorunen('es').length > 1;
const cekYazisi = () => (cekilmis() ? `${AD.es} ne dilemiş, merak etmiyor musun?` : hak < 1 ? 'Bugünlük bu kadar, yarın yine çekersin.' : gorunen('es').every((d) => d.okundu) ? 'Hepsini okudun, istediğini yeniden çek.' : `Birini çek, bakalım ${AD.es} ne dilemiş.`);
const cekIste = async (yeniden) => { const c = await iste('cek', { yeniden }); if (c.tamam && !bul(c.id)) return { tamam: false, hata: 'Kavanoz tazeleniyor, birazdan yeniden dene.' }; return c; };
/** Sunucu söyledi, kâğıt kavanozdan çıkar */
async function cekilisYap(c) {
  const d = bul(c.id); for (const v of dilekler) if (v.sahip === 'es') v.cekildi = v === d; hak = c.hak; $('bildirim').classList.remove('acik'); solgun('ana', true); const kutu = okumaKutusu(); okunan = { d, kutu, cekilen: true }; katman();
  const Y = sahne.yigin; if (!Y.b.some((b) => b.id === d.id)) { const b = Y.b[(Math.random() * Y.b.length) | 0]; if (b) b.id = d.id; } // dolu kavanozda çizilmeyen eski kâğıt
  if (sakin) { Y.cikar(sahne.kimlikVer(d.id)); sahne.karartHedef = 0.3; const y = sahne.kagitYeri(kutu), u = sahne.kagitKoy([...Fizik.HALLER[d.hal]], { ...y, s: y.s * 0.85 }, { ton: d.ton, hal: d.hal, yazi: false }); await sahne.oynat(0.3, (k) => { u.solma = k; }); } else await sahne.cek(d.id, kutu);
  $('cekAd').textContent = `${EK.es} bir dileği`; const en = kutu.width * 0.62, boy = kutu.height * 0.62; Object.assign($('cekKagit').style, { left: kutu.left + (kutu.width - en) / 2 + 'px', top: kutu.top + (kutu.height - boy) / 2 + 'px', width: en + 'px', height: boy + 'px' });
  $('cekBaska').hidden = !baskaVar() || hak < 1; $('cekilen').hidden = false; solgun('cekilen', true); requestAnimationFrame(() => { solgun('cekilen', false); $('cekAc').focus({ preventScroll: true }); });
}
const ele = async (id, fn) => { $(id).classList.add('bekle'); try { return await fn(); } finally { $(id).classList.remove('bekle'); } }; // cevap gelene kadar düğme bekler
$('cek').onclick = () => is(async () => { const c = await ele('cek', () => cekIste(false)); if (!c.tamam) return bildir(c.hata); await cekilisYap(c); });
const cekilenKoy = async () => { const { d } = okunan; if (sakin) { sahne.havadanAl(); sahne.ucan = null; kavanozuKur(); } else await sahne.cekileniKoy({ id: d.id, ton: d.ton, hal: d.hal }); };
const anayaDon = () => { okunan = null; sahne.karartHedef = 1; yaz(); isitla(); solgun('ana', false); };
/** Kâğıt yerine dönerken sıradaki istenir: bekleme hareketin içinde geçer */
const yenidenCek = async (koy, yeniden) => {
  const cevap = cekIste(yeniden); if (!sakin) sahne.cabuk(0.7); try { await koy(); } finally { sahne.cabuk(1); } const c = await cevap; if (!c.tamam) { anayaDon(); return bildir(c.hata); } await cekilisYap(c);
};
$('baska').onclick = () => is(async () => { const { d, kutu } = okunan; $('okuma').hidden = true; if (vakit?.id === d.id) vakit = null; await yenidenCek(() => kavanozaKoy(d, kutu), false); });
$('cekBaska').onclick = () => is(async () => { $('cekilen').hidden = true; await yenidenCek(cekilenKoy, true); });
$('cekAc').onclick = $('cekKagit').onclick = () => is(async () => {
  const { d, kutu } = okunan, c = await ele('cekAc', () => iste('ac', { id: d.id })); if (!c.tamam || !c.metin) return bildir(c.hata || 'Bu kâğıt şu an açılamadı.');
  d.metin = c.metin; d.okundu = true; d.cekildi = false; if (vakit?.id === d.id) vakit = null; const t = okunan.t = yaziTuvali(d.metin, kutu); sahne.yaziVer(t); solgun('cekilen', true);
  if (sakin) { const u = sahne.kagitKoy([0, 0, 0, 0], sahne.kagitYeri(kutu), { ton: d.ton, iz: 1 }); await sahne.oynat(0.3, (k) => { u.solma = k; }); u.acildi = true; } else { sahne.ucan.yazi = true; await sahne.cekileniAc(kutu); }
  $('cekilen').hidden = true; okumaGoster();
});
$('cekKoy').onclick = () => is(async () => { $('cekilen').hidden = true; await cekilenKoy(); anayaDon(); });
$('cekilen').onclick = (e) => { if (!mesgul && !e.target.closest('button') && kagitDisi(e, okunan.kutu)) $('cekKoy').click(); };
$('haber').onclick = () => { const f = fisilti(); if (f) oku(f.d); else is(() => kitapAc()); };
$('kapat').onclick = () => is(async () => { const { d, kutu } = okunan; $('okuma').hidden = true; if (vakit?.id === d.id) vakit = null; await kavanozaKoy(d, kutu); okunan = null; yaz(); isitla(); solgun('ana', false); });
$('oldu').onclick = () => {
  if (mesgul) return; let secim = false; const once = sonFoto?.id === okunan?.d.id ? sonFoto : null; // kayıt düştüyse seçtiği fotoğraf durur
  const foto = async () => { if (secim) return; secim = true; const c = await iste('fotoSec', {}, 600000); secim = false; if (!c.tamam) { bildir(c.hata || 'Bu fotoğraf açılamadı, başka birini seç.'); return; } if (!c.foto) return; const i = await resimAc(c.foto); if (!i) { bildir('Bu fotoğraf açılamadı, başka birini seç.'); return; } gercekOldu(c.foto, i); };
  pencereAc('Ne güzel!', 'O günden bir fotoğraf ekle, dilekle birlikte anı kitabınıza yapışsın.', [...(once ? [dugme('Az önceki fotoğrafla sakla', 'ana', () => gercekOldu(once.veri, once.resim))] : []), dugme(once ? 'Başka fotoğraf seç' : 'Fotoğraf seç', once ? 'ikincil' : 'ana', foto), dugme('Fotoğrafsız sakla', 'ikincil', () => gercekOldu(null, null))]);
};
const resimAc = (v) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = v; });
const fotolar = new Map(); // id → resim; bir kez iner
const fotoGetir = async (d) => { if (fotolar.has(d.id)) return fotolar.get(d.id); const c = await iste('foto', { id: d.id }); const i = c.tamam && c.foto ? await resimAc(c.foto) : null; if (i) fotolar.set(d.id, i); return i; };
let sonFoto = null;
const gercekOldu = (veri, resim) => is(async () => {
  pencereKapat(); const { d, kutu, t } = okunan; const cv = await iste('gercek', { id: d.id, foto: veri }); if (!cv.tamam) { sonFoto = veri ? { id: d.id, veri, resim } : null; bildir(cv.hata); return; }
  sonFoto = null;
  $('okuma').hidden = true; okunan = null; d.durum = 'oldu'; d.tarih = cv.tarih; d.oldu = Date.now(); d.buYil = true; d.foto = !!resim; if (resim) fotolar.set(d.id, resim); d.yeni = true; if (vakit?.id === d.id) vakit = null;
  d.ton = sahne.ucan?.ton ?? d.ton; await sahne.isigaDon(kutu, t, d.ton); sahne.ucan = null; sahne.karartHedef = 1; yaz(); sahne.isikKur(olanlar(kimin()).length); isitla(); await kitapAc(true);
});

/* ---------- alt pencere ---------- */
const dugme = (yazi, sinif, fn) => { const b = document.createElement('button'); b.className = sinif; b.textContent = yazi; b.onclick = fn; return b; };
let oncekiOdak;
/** Parmakla kapatma: yuzey parmağı izler, boyunun dörtte birini geçince ya da hızlı itince kapanır, yoksa geri yaylanır.
 *  kaydirici: içinde kayan liste (yalnız en başındayken çekilir). yon 1 aşağı, -1 yukarı. */
function cekKapat(el, { kaydirici, yon = 1, izin = () => true, tasi, birak, kapat }) {
  let p = null;
  el.addEventListener('touchstart', (e) => { if (e.touches.length > 1 || !izin(e)) { if (p?.cek) birak(); p = null; return; } const t = e.touches[0]; p = { x: t.clientX, y: t.clientY, iz: [[e.timeStamp, t.clientY]], liste: kaydirici?.contains(e.target), cek: false }; }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (!p) return; const t = e.touches[0], dx = t.clientX - p.x, dy = (t.clientY - p.y) * yon;
    if (!p.cek) { if (Math.hypot(dx, dy) < 7) return; if (dy <= 0 || Math.abs(dx) > dy || (p.liste && kaydirici.scrollTop > 0)) { p = null; return; } p.cek = true; p.y += 7 * yon; }
    if (e.cancelable) e.preventDefault(); p.iz.push([e.timeStamp, t.clientY]); if (p.iz.length > 6) p.iz.shift(); p.d = Math.max(0, (t.clientY - p.y) * yon); tasi(p.d * yon);
  }, { passive: false });
  const son = (e) => { if (!p?.cek) { p = null; return; } const [t0, y0] = p.iz[0], [t1, y1] = p.iz.at(-1), hiz = (y1 - y0) * yon / Math.max(16, t1 - t0) * (e.timeStamp - t1 < 80 ? 1 : 0), d = p.d || 0; p = null; if (e.type === 'touchend' && (d > el.offsetHeight / 4 || (hiz > 0.5 && d > 20))) kapat(d); else birak(); };
  el.addEventListener('touchend', son); el.addEventListener('touchcancel', son);
}
let pencereAcik = false;
function pencereAc(ad, alt, ogeler) { for (const v of ['pencere', 'perde']) $(v).getAnimations().forEach((a) => a.id === 'kapan' && a.cancel()); for (const v of ['pencere', 'perde']) $(v).style.cssText = ''; $('pIc').scrollTop = 0; pencereAcik = true; oncekiOdak = document.activeElement; $('pAd').textContent = ad; $('pAlt').textContent = alt; $('pIc').replaceChildren(...ogeler); $('perde').hidden = $('pencere').hidden = false; katman(); $('pencere').focus({ preventScroll: true }); }
function pencereKapat(d = 0) {
  if (!pencereAcik) return; pencereAcik = false; katman(); oncekiOdak?.focus?.({ preventScroll: true }); const p = $('pencere'), q = $('perde'), bitir = () => { if (!pencereAcik) { p.hidden = q.hidden = true; p.style.cssText = q.style.cssText = ''; } };
  if (sakin) return bitir(); const h = p.offsetHeight, o = +getComputedStyle(q).opacity, sure = { duration: Math.max(110, 230 * (1 - d / h)), easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards', id: 'kapan' }; p.style.animation = 'none'; q.style.pointerEvents = p.style.pointerEvents = 'none';
  q.animate([{ opacity: o }, { opacity: 0 }], sure); const a = p.animate([{ transform: `translateY(${d}px)` }, { transform: 'translateY(100%)' }], sure); a.onfinish = () => { bitir(); if (!pencereAcik) for (const v of [p, q]) v.getAnimations().forEach((x) => x.id === 'kapan' && x.cancel()); };
}
$('perde').onclick = () => pencereKapat(); addEventListener('keydown', (e) => { if (e.key === 'Escape') geriGel(); });
cekKapat($('pencere'), { kaydirici: $('pIc'), izin: () => pencereAcik, kapat: (d) => pencereKapat(d),
  tasi: (d) => { const p = $('pencere'), q = $('perde'); p.style.animation = q.style.animation = 'none'; p.style.transition = 'none'; p.style.transform = `translateY(${d}px)`; q.style.opacity = 1 - 0.75 * Math.min(1, d / p.offsetHeight); },
  birak: () => { const p = $('pencere'); p.style.transition = 'transform .32s cubic-bezier(.2,1.25,.4,1)'; p.style.transform = ''; $('perde').style.opacity = ''; } });
cekKapat($('perde'), { izin: () => pencereAcik, tasi() {}, birak() {}, kapat: () => pencereKapat() });
cekKapat.fare = (() => { let y0 = null; const b = $('pBas'); b.onpointerdown = (e) => { y0 = e.pointerType === 'mouse' ? e.clientY : null; }; b.onpointermove = (e) => { if (y0 !== null && e.buttons && e.clientY - y0 > 50) { y0 = null; pencereKapat(50); } }; })();
$('okunanlar').onclick = () => {
  if (mesgul) return; pencereAc('Okuduklarım', `${EK.es} sana açılan dilekleri. Gerçek olunca buradan söyle.`, acilanlar().reverse().map((d) => { const k = document.createElement('div'); k.className = `dilek ton${d.ton}`; const b = document.createElement('button'), p = document.createElement('p'), s = document.createElement('small'); p.textContent = d.metin; s.textContent = 'Kâğıdı aç'; b.append(p, s); b.onclick = () => oku(d); k.append(b); return k; }));
};
$('yazdiklarim').onclick = () => {
  if (mesgul) return; const o = 'es';
  pencereAc('Yazdıklarım', `Vakti gelene kadar ${YON.es} sürpriz.`, kapali('ben').reverse().map((d) => {
    const k = document.createElement('div'); k.className = `dilek ton${d.ton}` + (d.simdi && !d.okundu ? ' isikli' : ''); const b = document.createElement('button'), p = document.createElement('p'), s = document.createElement('small'); p.textContent = d.metin;
    s.textContent = d.okundu ? `${AD[o]} okudu` : d.bekliyor ? 'Bağlantı bekliyor' : d.simdi ? `${EK[o]} kavanozunda ışıldıyor` : 'Katlı duruyor'; b.append(p, s); b.ariaExpanded = false;
    b.onclick = () => { const a = !k.classList.contains('acik'); for (const v of $('pIc').children) { v.classList.remove('acik'); v.firstChild.ariaExpanded = false; } k.classList.toggle('acik', a); b.ariaExpanded = a; if (a) requestAnimationFrame(() => k.scrollIntoView({ block: 'nearest', behavior: sakin ? 'auto' : 'smooth' })); };
    const i = document.createElement('div'); i.className = 'isler';
    if (!d.okundu) i.append(dugme(d.simdi ? 'Işığını söndür' : 'Bunu şimdi duysun', 'oncel', () => simdiDuysun(d)));
    const s2 = document.createElement('div'); s2.className = 'sira'; if (!d.okundu) s2.append(kucukIs('Düzelt', 'duzelt', () => yazmaAc(d))); s2.append(kucukIs('Geri al', 'geri', () => geriAl(d))); if (!d.bekliyor) s2.append(kucukIs('Gerçek oldu', 'oldu', () => oku(d))); i.append(s2); k.append(b, i); return k;
  }));
};
/** Kâğıdın altındaki sessiz iş: küçük simge ve adı */
const SIMGE = { duzelt: 'M4 20l1-4.5L16.5 4a2.1 2.1 0 013 3L8 18.8z', geri: 'M9 7L4.5 11.5 9 16M5 11.5h9a5 5 0 010 10h-2', oldu: 'M12 3.5l2.5 5.3 5.8.7-4.3 4 1.1 5.8-5.1-2.9-5.1 2.9 1.1-5.8-4.3-4 5.8-.7z' };
const kucukIs = (ad, simge, fn) => { const b = dugme('', 'is', fn); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SIMGE[simge]}"/></svg>`; b.append(Object.assign(document.createElement('span'), { textContent: ad })); return b; };
const simdiDuysun = (d) => is(async () => { const v = !d.simdi; pencereKapat(); const c = await iste('simdi', { id: d.id, acik: v }); if (!c.tamam) return bildir(c.hata); d.simdi = v; bildir(v ? `${EK.es} kavanozunda bu dilek ışıldıyor.` : 'Yine sırasını bekliyor.'); });
const geriAl = (d) => is(async () => {
  pencereKapat(); const c = await iste('geri', { id: d.id }); if (!c.tamam) return bildir(c.hata);
  if (sakin) sahne.yigin.cikar(sahne.kimlikVer(d.id)); else { await ustAc(false); await sahne.cikar(d.id); ustAc(true); } dilekler = dilekler.filter((x) => x.id !== d.id); yaz();
  bildir('Dileğini kavanozdan aldın.', 'Geri koy', () => is(async () => { const y = { ...d, id: kimlik(), simdi: false, okundu: false, bekliyor: false }; const v = await iste('yaz', { id: y.id, metin: y.metin, ton: y.ton, hal: y.hal, yeni: false }); if (!v.tamam) return bildir(v.hata); y.bekliyor = !!v.bekliyor; dilekler.push(y); if (sakin) kavanozuKur(); else { sahne.yaziVer(document.createElement('canvas')); await ustAc(false); await sahne.gelsin({ id: y.id, ton: y.ton, hal: y.hal }); ustAc(true); } yaz(); }));
});

/* Açık dilek: kâğıdın dışındaki boşluk ya da aşağı çekmek onu geri katlar */
$('okuma').onclick = (e) => { if (!mesgul && !e.target.closest('button') && kagitDisi(e, okunan.kutu)) $('kapat').click(); };
{ const it = (d) => { if (sahne.ucan) Object.assign(sahne.ucan, sahne.kagitYeri({ ...okunan.kutu, top: okunan.kutu.top + d })); sahne.uyan(); }; let son = 0;
  cekKapat($('okuma'), { izin: () => !mesgul && !!sahne.ucan, tasi: (d) => { son = d * 0.6; it(son); }, birak: () => { const b = son; sahne.oynat(0.25, (k) => { if (!mesgul) it(b * (1 - k) ** 3); }); }, kapat: () => { okunan.kutu = { ...okunan.kutu, top: okunan.kutu.top + son }; $('kapat').click(); } }); }

/** Dokunulabilen şeyleri bir kez, sözsüz gösterir; araya başka iş girerse sonraki açılışa kalır */
function ipucu(ad, bekleme, fn) { const k = 'kavanoz.ipucu.' + ad; try { if (globalThis.__dene || localStorage.getItem(k)) return; } catch { return; } setTimeout(() => { if (mesgul || taslak || okunan || pencereAcik || (ad === 'kitap') !== !!kitap?.acik) return; try { localStorage.setItem(k, 1); } catch { /* depo yok */ } fn(); }, bekleme); }

/* ---------- anı kitabı ---------- */
let kitap = null;
function kitapHazirla() {
  if (!kitap) { kitap = sahne.kitap = new Kitap(sahne); kitap.titre = titre; kitap.bildir = kitapYaz; kitap.tuyde = (v) => $('kitap').classList.toggle('tuyde', v); }
  const l = olanlar().sort((a, b) => (b.oldu || 0) - (a.oldu || 0)), y = l.map((d) => new Date(d.oldu || Date.now()).getFullYear()), son = y[0] ?? new Date().getFullYear(), ilk = y.at(-1) ?? son;
  kitap.kur({ adlar: kapak, yil: ilk === son ? son : `${ilk} · ${son}`, kapak: kapakRenk, resimGetir: fotoGetir, liste: l.map((d) => ({ id: d.id, metin: d.metin, foto: !!d.foto, ton: d.ton, kimin: d.sahip === 'ben' ? `${EKAD} dileği` : `${EK.es} dileği`, tarih: d.tarih, buYil: d.buYil, notlar: notSirasi(d) })), ben: 'ben', benAd: ILK.ben });
}
function kitapYaz() {
  if (!kitap?.acik) return; const n = kitap.liste.length, k = kitap.sayfa, d = kitap.liste[k], y = kitap.liste.filter((v) => v.buYil).length, [p, s] = $('kitapAlt').children;
  if (k >= 0 && n) $('kitapNo').textContent = `${k + 1} / ${n}`; $('kitapNo').classList.toggle('solgun', k < 0 || !n); $('kitapAlt').classList.toggle('solgun', k >= 0);
  p.textContent = !n ? 'İlk anınızı bekliyor.' : y ? `Bu yıl ${y} dileğiniz gerçek oldu.` : `${n} dileğiniz gerçek oldu.`; const nk = kitap.liste.findIndex((v) => v.notlar.some((q) => q.kim === 'es' && q.yeni)); s.textContent = nk < 0 ? 'Açmak için dokun' : `${AD.es} ${nk + 1}. sayfaya bir not bıraktı`;
  if (d && !kitap.yaprak && !mesgulNot) partnerNotu(k, d);
  $('kitapAlan').ariaLabel = k < 0 ? `${kitap.kapakYazi ? `${kitap.kapakYazi} yazılı ` : ''}anı kitabı, kapalı. Açmak için Enter’a bas.` : d ? `${k + 1}. sayfa, ${n} anıdan. ${d.metin} ${d.kimin}, ${d.tarih}.${d.notlar.map((v) => ` ${v.ad}: ${v.metin}`).join('')}` : 'Boş sayfa. Gerçek olan ilk dileğiniz buraya yapışacak.';
}
/** Kitap açıkken alt ve üst yazılar güvenli alanda durur */
function kitapYerles() { sahne.boyutla(); const a = goreli($('kitapAlan')), alt = goreli($('kitapAlt')), b = goreli($('kitap').querySelector('header')); kitap.yerles(b.top + b.height - 6, alt.top - 12); kitap.yakinAlt = a.top + a.height; }
/** yeni: az önce gerçek olan dilek ilk sayfaya bantlanır */
async function kitapAc(yeni, id) { // id: bildirimden gelinen anı, kitap o yaprağın önünden açılır
  kitapHazirla(); const hedef = id ? kitap.liste.findIndex((d) => d.id === id) : -1, once = Math.max(-1, hedef - 1); kitap.kapakYazi = kapak.filter(Boolean).join(' ile '); kitap.gizli = yeni ? 0 : -1; const t = $('tuval'); solgun('ana', true); $('kitap').hidden = false; solgun('kitap', true); if (yeni) $('kitap').classList.add('yapisiyor');
  await sahne.oynat(0.24, (k) => { t.style.opacity = 1 - k; }); Object.assign(kitap, { acik: true, sayfa: once, yaprak: null, esya: null, yakin: 0, giris: 0, los: 1, inis: 0 }); gonder({ type: 'kitap' }); kitapYaz(); kitapYerles(); kitap.sayfaDoku(Math.max(0, once), !yeni); solgun('kitap', false);
  await sahne.oynat(sakin ? 0.2 : 0.85, (k) => { t.style.opacity = Math.min(1, k * 2.4); kitap.giris = sakin ? 1 : k; }); t.style.opacity = '';
  if (!yeni) $('kitapAlan').focus({ preventScroll: true });
  if (hedef >= 0) { await sahne.oynat(0.35, () => {}); await kitapCevir(1); } else if (!yeni) ipucu('kitap', 900, () => { sahne.mekan.surpriz.alev.vx += 3.6; kitap.tuy?.ipucu(); });
  if (yeni) { await sahne.oynat(0.12, () => {}); await kitapCevir(1); await kitap.yapistir(0); $('kitap').classList.remove('yapisiyor'); }
}
const kitapCevir = async (y) => { if (!sakin) return kitap.cevir(y); const k = kitap.sayfa + y; if (k < -1 || k >= kitap.n) return; const t = $('tuval'); await sahne.oynat(0.14, (v) => { t.style.opacity = 1 - v; }); kitap.sayfa = k; kitapYaz(); kitap.hazirla(); await sahne.oynat(0.16, (v) => { t.style.opacity = v; }); t.style.opacity = ''; };
const kitapKapa = () => is(async () => {
  if (!kitap?.acik) return; const t = $('tuval'), i = kitap.inis; solgun('kitap', true); await sahne.oynat(0.24, (k) => { t.style.opacity = 1 - k; if (!sakin) kitap.inis = i + k * k * 0.16; });
  kitap.notBirak(); kitap.acik = false; kitap.esya = null; kitap.yakin = 0; $('kitapYakin').hidden = true; $('kitap').hidden = true; solgun('ana', false); await sahne.oynat(0.26, (k) => { t.style.opacity = k; }); t.style.opacity = ''; $('anilarAc').focus({ preventScroll: true });
});
const yakinAc = () => is(async () => {
  const d = kitap.liste[kitap.sayfa]; if (!d) return; const y = $('kitapYakin'), [p, s] = y.children; p.textContent = d.foto ? d.metin : ''; p.hidden = !d.foto; s.textContent = `${d.kimin}, ${d.tarih}`; $('yakinNot').replaceChildren(...d.notlar.map((n) => { const q = document.createElement('p'), e = document.createElement('em'); q.className = n.mur; e.textContent = n.ad; q.append(n.metin, e); return q; })); y.hidden = false; y.classList.add('solgun'); y.style.top = '0'; kitap.yaziPay = y.offsetHeight;
  const u = kitap.alt; kitap.alt = kitap.yakinAlt; const yer = kitap.yakinYer(kitap.sayfa); kitap.alt = u; kitap.yakinSon = kitap.yakinAlt; y.style.top = yer.alt + 14 + 'px'; $('kitap').classList.add('yakin'); setTimeout(() => y.classList.remove('solgun'), sakin ? 0 : 320); await kitap.yaklas();
});
const yakinKapa = () => is(async () => { $('kitapYakin').classList.add('solgun'); $('kitap').classList.remove('yakin'); await kitap.uzaklas(); $('kitapYakin').hidden = true; });
/* ---------- anıya not ---------- */
/** Notlar yazılış sırasıyla gelir. Ötekinin görülmemiş notu, tüyü gelene kadar sayfada görünmez */
const notSirasi = (d) => (d.notlar ?? []).map((n) => (n.g ??= { kim: n.kim, ad: ILK[n.kim], metin: n.metin, mur: MUR[n.kim], yeni: n.kim === 'es' && !n.gorulen }));
const anilarda = (k) => dilekler.find((d) => d.id === kitap.liste[k]?.id);
const benimNot = (d) => d?.notlar?.find((n) => n.kim === 'ben');
let mesgulNot = false;
const notTazele = () => { const d = anilarda(kitap.sayfa); if (d) kitap.liste[kitap.sayfa].notlar = notSirasi(d); sahne.uyan(); };
/** Uç, sayfanın alt yarısındaki boş yerde mi */
function notUstunde(T) { const nd = kitap.notlar(kitap.sayfa); if (!nd?.davet) return false; const a = kitap.sayfaNokta(0, nd.davet.y - 170, [0, 0, 0]); return T.u[2] > a[2] && T.u[0] > kitap.sirt && T.u[0] < kitap.sirt + 1 && T.u[2] < 0.72; }
/** Yarıda kalan notlar (anı kimliği → yazı): kâğıt kapanınca ya da kayıt düşünce durur */
const yarimNot = new Map();
function notAc() {
  const ani = anilarda(kitap.sayfa), n = benimNot(ani), m = $('notMetin'); document.documentElement.style.setProperty('--not-renk', MUR.ben === 'gul' ? '#8c1f4b' : '#1d2c62'); m.value = yarimNot.get(ani?.id) ?? n?.metin ?? ''; for (const e of ['notPerde', 'notYaz']) { $(e).hidden = false; $(e).classList.add('solgun'); } notSigdir(); notDenet(); m.focus({ preventScroll: true }); m.setSelectionRange(99, 99); requestAnimationFrame(() => { for (const e of ['notPerde', 'notYaz']) $(e).classList.remove('solgun'); });
}
function notKapat() { if ($('notYaz').hidden) return; $('notMetin').blur(); for (const e of ['notPerde', 'notYaz']) { $(e).classList.add('solgun'); setTimeout(() => { if ($(e).classList.contains('solgun')) $(e).hidden = true; }, 220); } scrollTo(0, 0); }
function notSigdir() { if ($('notYaz').hidden) return; const k = kap(), b = k.height - gorunenBoy(); $('notYaz').style.setProperty('--klavye', Math.max(b + 10, b > 60 ? 0 : 24) + 'px'); }
function notDenet() { const m = $('notMetin'); let v = m.value.replace(/\n+/g, ' '); while (v && !kitap.notSigar(kitap.sayfa, v)) v = [...v].slice(0, -1).join(''); if (v !== m.value) m.value = v; m.style.height = 'auto'; m.style.height = Math.min(m.scrollHeight, 96) + 'px'; $('notKalan').textContent = v.length > 60 ? 80 - v.length : ''; $('notTamam').disabled = !v.trim(); clearTimeout(notDenet.s); notDenet.s = setTimeout(() => { for (const c of new Set(v)) Not.harf(c); }, 120); }
$('notMetin').oninput = () => { notDenet(); const d = anilarda(kitap.sayfa), v = $('notMetin').value; if (!d) return; if (v.trim() && v !== benimNot(d)?.metin) yarimNot.set(d.id, v); else yarimNot.delete(d.id); }; $('notMetin').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); if (!e.isComposing) $('notTamam').click(); } else if (e.key === 'Escape') notKapat(); };
$('notPerde').onclick = notKapat;
/** Not hemen sayfaya geçer; sunucu "olmaz" derse eski hâli geri gelir */
function notKoy(d, metin) {
  const once = d.notlar ?? [], eski = benimNot(d); d.notlar = !metin ? once.filter((n) => n !== eski) : eski ? once.map((n) => (n === eski ? { kim: 'ben', metin, gorulen: true } : n)) : [...once, { kim: 'ben', metin, gorulen: true }]; notTazele();
  iste('not', { id: d.id, metin }).then((c) => { if (c.tamam) { if (c.bekliyor) bildir(`Bağlantı gelince ${YON.es} ulaşır.`); return; } d.notlar = once; if (metin) yarimNot.set(d.id, metin); bildir(c.hata); if (kitap.acik) { kitap.notBirak(); const k = kitap.liste.findIndex((v) => v.id === d.id); if (k >= 0) { kitap.liste[k].notlar = notSirasi(d); sahne.uyan(); } } });
}
$('notYaz').onsubmit = (e) => {
  e.preventDefault(); const metin = $('notMetin').value.replace(/\s+/g, ' ').trim(), k = kitap.sayfa, d = anilarda(k); if (!metin || !d) return; const eski = benimNot(d); yarimNot.delete(d.id); notKapat(); if (eski?.metin === metin) return;
  notKoy(d, metin); kitap.liste[k].notlar.find((v) => v.kim === 'ben').yeni = true; notCanlandir(k, 'ben', false, 260);
};
async function notCanlandir(k, kim, konuk, bekle) { mesgulNot = true; try { await new Promise((r) => setTimeout(r, sakin ? 0 : bekle)); if (kitap.acik && kitap.sayfa === k) await kitap.notYazdir(k, kim, konuk); } finally { mesgulNot = false; const n = kitap.liste[k]?.notlar.find((v) => v.kim === kim); if (n) n.yeni = false; sahne.uyan(); } const d = kitap.liste[kitap.sayfa]; if (kitap.acik && d && !kitap.yaprak) partnerNotu(kitap.sayfa, d); }
/** Ötekinin yeni notu: sayfa ilk açıldığında kendi tüyüyle gözünün önünde yazılır */
function partnerNotu(k, v) { const d = anilarda(k), n = d?.notlar?.find((q) => q.kim === 'es'); if (!n || n.gorulen) return; n.gorulen = true; iste('notGoruldu', { ids: [d.id] }); notCanlandir(k, 'es', true, 420); }
function notSecenek() { const d = anilarda(kitap.sayfa); pencereAc('Notun', benimNot(d).metin, [dugme('Değiştir', 'ana', () => { pencereKapat(); notAc(); }), dugme('Sil', 'ikincil', () => { pencereKapat(); notKoy(d, ''); })]); }
$('anilarAc').onclick = () => is(() => kitapAc()); $('kitapKapat').onclick = () => (kitap.esya ? yakinKapa() : kitapKapa());
{ // yana: yaprak parmağı izler; aşağı: yakındaki fotoğraf ya da kitap kapanır; dokunma: fotoğraf yaklaşır, kenar sayfa çevirir
  const a = $('kitapAlan'); let p = null; const yer = (e) => { const k = kap(); return [e.clientX - k.left, e.clientY - k.top]; };
  a.onpointerdown = (e) => { if (kitap?.notAn) return kitap.notBitir(); if (mesgul || !kitap?.acik || p) return; const [x, y] = yer(e); a.setPointerCapture(e.pointerId); p = { no: e.pointerId, x, y, iz: [[e.timeStamp, x, y]], yon: 0, tur: kitap.esya || kitap.yaprak ? undefined : kitap.mumda(x, y) ? 'mum' : kitap.tuy?.mod === 'dur' && kitap.tuy.uzerinde(x, y) ? 'tuy' : kitap.tuy?.hokkada(x, y) ? 'hokka' : undefined }; if (p.tur === 'tuy') { kitap.tuy.al(x, y); kitap.titre('hafif'); } };
  a.onpointermove = (e) => {
    if (!p || p.no !== e.pointerId) return; const [x, y] = yer(e), dx = x - p.x, dy = y - p.y; p.iz.push([e.timeStamp, x, y]); if (p.iz.length > 6) p.iz.shift();
    if (p.tur === 'tuy') return kitap.tuy.gotur(x, y);
    if (!p.tur) { if (Math.hypot(dx, dy) < 8) return; p.tur = Math.abs(dx) > Math.abs(dy) ? 'yan' : 'dik'; if (kitap.esya) p.tur = 'foto'; else if (p.tur === 'yan') { p.yon = dx < 0 ? 1 : -1; if (sakin) p.tur = 'sakin'; else if (!kitap.tut(p.yon)) p.tur = 'bos'; } p.x = x; p.y = y; return; }
    if (p.tur === 'yan') kitap.cek(dx / kitap.S, p.yon); else if (p.tur === 'foto') { kitap.esya.sx = dx * 0.8; kitap.esya.sy = dy * 0.8; $('kitapYakin').style.translate = `0 ${dy * 0.8}px`; sahne.uyan(); } else if (p.tur === 'dik') { kitap.inis = Math.max(0, dy) / kitap.S * 0.55; sahne.uyan(); }
  };
  const don = (fn) => sahne.oynat(0.26, (k) => fn((1 - k) ** 3));
  a.onpointerup = a.onpointercancel = (e) => {
    if (!p || p.no !== e.pointerId) return; const q = p; p = null; const [x, y] = yer(e), [t0, x0, y0] = q.iz[0], ge = Math.max(16, e.timeStamp - t0), hx = (x - x0) / ge, hy = (y - y0) / ge, dy = y - q.y, iptal = e.type === 'pointercancel';
    if (q.tur === 'tuy') { const T = kitap.tuy, n = !iptal && T.islak > 0.3 && kitap.sayfa >= 0 && Math.hypot(x - q.x, y - q.y) > 24 && notUstunde(T); T.birak(); if (n) notAc(); return; } if (q.tur === 'hokka') { if (!iptal) kitap.tuy.dalga(); return; }
    if (q.tur === 'mum') { if (!iptal && Math.hypot(x - q.x, y - q.y) < 14) sahne.mekan.surpriz?.mumDokun(); return; }
    if (q.tur === 'yan') return kitap.birak(iptal ? 0 : hx); if (q.tur === 'sakin') return void (iptal || is(() => kitapCevir(q.yon)));
    if (q.tur === 'foto') { const o = kitap.esya, sx = o.sx || 0, sy = o.sy || 0; const geri = don((k) => { o.sx = sx * k; o.sy = sy * k; $('kitapYakin').style.translate = `0 ${sy * k}px`; }); if (!iptal && (Math.hypot(sx, sy) > 60 || Math.abs(hy) > 0.5)) yakinKapa(); return geri; }
    if (q.tur === 'dik') { if (!iptal && (dy > 90 || (hy > 0.5 && dy > 24))) return kitapKapa(); const i = kitap.inis; return void don((k) => { if (kitap.acik) kitap.inis = i * k; }); }
    if (q.tur || iptal) return; if (kitap.esya) return void yakinKapa(); if (kitap.yaprak) return; const [ust, alt] = kitap.boylar(), en = kap().width;
    const nt = kitap.notta(x, y); if (nt === 'davet') return notAc(); if (nt === 'benim') return notSecenek();
    if (y < ust - 8 || y > alt + 8) return void kitapKapa(); if (kitap.sayfa < 0) return void (Math.abs(x - en / 2) < kitap.S * 0.56 ? is(() => kitapCevir(1)) : kitapKapa());
    if (kitap.esyada(x, y)) return void yakinAc(); if (x > en * 0.66) is(() => kitapCevir(1)); else if (x < en * 0.34) is(() => kitapCevir(-1));
  };
  a.onkeydown = (e) => { if (mesgul) return; const y = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (y && !kitap.esya) { e.preventDefault(); is(() => kitapCevir(y)); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); kitap.esya ? yakinKapa() : kitap.sayfa < 0 ? is(() => kitapCevir(1)) : yakinAc(); } };
}
$('geri').onclick = () => gonder({ type: 'cik' });

/* ---------- iki telefon ---------- */
function ekranlariKapat() { pencereKapat(); ustAc(true); $('yazma').hidden = $('okuma').hidden = $('cekilen').hidden = $('kitap').hidden = $('kitapYakin').hidden = true; notKapat(); if (kitap) { kitap.notBirak(); kitap.acik = false; kitap.esya = kitap.yaprak = null; kitap.bantlar = []; kitap.yakin = 0; $('tuval').style.opacity = ''; $('kitap').classList.remove('yakin', 'yapisiyor'); } taslak = okunan = null; sahne.havadanAl(); sahne.cabuk(1); sahne.ucan = null; sahne.kapakHedef = 0; sahne.karartHedef = 1; solgun('ana', false); $('bildirim').classList.remove('acik'); }
const kalpCiz = async () => { // buğuya parmakla çizilen kalp
  const n = (t) => { const a = t * 2 * Math.PI; return [0.3 * Math.sin(a) ** 3 * 1.25, 1.28 + 0.021 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; }; let o = n(0);
  await sahne.oynat(0.8, (k) => { for (let i = 0; i < 6; i++) { const p = n(Math.max(0, k - (5 - i) * 0.008)); sahne.sil(p[0], p[1], o[0], o[1], 0.075); o = p; } });
};
const DUSEN = 3; // art arda düşen en çok kâğıt; daha eskiler yığında hazır durur
const gelenler = () => kapali('es').filter((d) => !d.gorulen);
async function karsila() { // görülmemiş dilekler sırayla düşer, her biri bir kez
  const l = gelenler(); if (!l.length) return;
  $('haber').hidden = true; bildir(l.length > 1 ? `${AD.es} ${l.length} dilek bıraktı.` : `${AD.es} kavanozuna bir dilek bıraktı.`);
  const gordu = (d) => { for (const x of d) x.gorulen = true; iste('goruldu', { ids: d.map((x) => x.id) }); };
  if (l.length > DUSEN) gordu(l.slice(0, -DUSEN));
  for (const d of l.slice(-DUSEN)) {
    if (sakin) { gordu([d]); kavanozuKur(); yaz(); continue; }
    let sis; sahne.degince = () => { titre('orta'); sis = sahne.oynat(0.5, (k) => { sahne.kuruma = null; sahne.hohla(0, 1.25, 0.5 + k * 0.75, 0.22); }).then(kalpCiz); sahne.degince = null; };
    await ustAc(false); await sahne.gelsin({ id: d.id, ton: d.ton, hal: d.hal }); gordu([d]); await sis; ustAc(true); yaz(); await bekle(900); sahne.kurut(2.2);
  }
  yaz(); isitla();
}

/* ---------- veri gelince ---------- */
const bosta = () => !mesgul && !taslak && !okunan && !pencereAcik && $('kitap').hidden;
/** Uygulamadan gelen liste. Ekran meşgulse (yazıyor, okuyor, kâğıt uçuyor) iş bitince işlenir. */
function veriAl(v) {
  if (hazir && !bosta()) { bekleyenVeri = v; return; }
  bekleyenVeri = null; const yeni = !hazir; hazir = true; ({ dilekler, vakit, yilsonu } = v); hak = v.hak ?? 0; MUR = v.murekkep ?? MUR; [AD, EK, YON, DAN] = [v.ad, v.ek, v.yon, v.dan]; kapak = v.kapak ?? [AD.ben, AD.es]; kapakRenk = v.kapakRenk ?? 'gece'; if (sahne.mekan.kisi !== kapakRenk) { sahne.mekan.kisi = kapakRenk; yerles(); } EKAD = v.ek.benAd ?? 'Senin'; ILK = { ben: ilkAd(AD.ben), es: ilkAd(AD.es) }; if (yeni) taslakYazi = v.taslak || ''; sakin = sahne.sakinHareket = v.sakin || matchMedia('(prefers-reduced-motion:reduce)').matches; document.documentElement.classList.toggle('sakin', sakin); document.documentElement.style.setProperty('--yz', v.yazi || 1);
  const dus = gelenler().slice(-DUSEN).map((d) => d.id), hedef = gorunen(kimin()).slice(-ENCOK).map((d) => d.id), dolu = new Set(sahne.yigin.b.map((b) => b.id)); if (yeni && dus.length) sekme = 'onun';
  yaz();
  if (yeni || sekme === 'onun' && gelenler().length > DUSEN) kavanozuKur();
  else { const h = new Set(hedef), giden = [...dolu].filter((i) => !h.has(i)); if (hedef.some((i) => !dolu.has(i)) || giden.length > 3) kavanozuKur(); else { for (const i of giden) sahne.yigin.cikar(sahne.kimlikVer(i)); sahne.isikKur(olanlar(kimin()).length); isitla(); } }
  $('telefon').classList.add('hazir'); if (yeni) gonder({ type: 'cizildi' });
  if (sekme === 'onun' && dus.length && !durdu) setTimeout(() => is(karsila), yeni ? 650 : 0);
}
/** Geri tuşu ve Esc: en üstteki kapanır; hiçbiri açık değilse sayfadan çıkılır */
const katmanVar = () => pencereAcik || !$('kitap').hidden || !!okunan || !!taslak;
let sonKatman = false; function katman() { const v = katmanVar(); if (v !== sonKatman) { sonKatman = v; gonder({ type: 'katman', acik: v }); } if (bekleyenVeri) setTimeout(() => { if (bekleyenVeri && bosta()) veriAl(bekleyenVeri); }); if (kitapIste) setTimeout(kitapDene, 900); }
function geriGel() { if (pencereAcik) return pencereKapat(); if (!$('notYaz').hidden) return notKapat(); if (mesgul) return; if (!$('kitap').hidden) return void (kitap.notAn ? kitap.notBitir() : kitap.esya ? yakinKapa() : kitapKapa()); if (okunan) return $($('cekilen').hidden ? 'kapat' : 'cekKoy').click(); if (taslak) return yazmaBirak(true); gonder({ type: 'cik' }); }

let durdu = false, kenarUst = 0, kitapIste = null, kitapSaat = 0, kisaYol = null, kisaSaat = 0;
/** Veri gelmemiş, ekran durmuş ya da bir hareket sürüyorsa bırakmaz, yeri gelince açar */
const kitapDene = () => { if (!kitapIste) return; if (hazir && !durdu && bosta() && !gelenler().length) { const v = kitapIste; kitapIste = null; is(() => kitapAc(false, v === true ? undefined : v)); } else if (!durdu) { clearTimeout(kitapSaat); kitapSaat = setTimeout(kitapDene, 500); } };
/** Biz'deki karttan ya da hızlı erişimden "Dilek bırak" / "Birini çek": ekran yerleşince o iş kendiliğinden başlar. Düşecek kâğıt varsa önce o düşer */
const kisaDene = () => { if (!kisaYol) return; if (hazir && !durdu && bosta() && (kisaYol === 'yaz' || !gelenler().length)) { const ne = kisaYol; kisaYol = null; if (ne === 'yaz' || !$('cek').hidden) $(ne).click(); } else if (!durdu) { clearTimeout(kisaSaat); kisaSaat = setTimeout(kisaDene, 400); } };
const AL = {
  veri: (v) => (sahne ? veriAl(v) : (bekleyenVeri = v)),
  cevap: (v) => bekleyen.get(v.no)?.(v),
  klavye: (v) => { klavye = v || 0; yazmaSigdir(); notSigdir(); },
  kenar: ({ ust = 0, alt = 0 }) => { kenarUst = ust; document.documentElement.style.setProperty('--ust-bos', ust + 'px'); document.documentElement.style.setProperty('--alt-bos', alt + 'px'); if (sahne) yerles(); },
  /** Ekran arkadayken hiçbir şey çizilmez */
  duraklat: (v) => { if (durdu === !!v) return; durdu = !!v; if (!sahne) return; sahne.durdur(durdu); if (!durdu) { setTimeout(kitapDene, 900); setTimeout(kisaDene, 500); } if (!durdu && hazir && bosta() && sekme === 'onun' && gelenler().length) is(karsila); },
  geri: () => geriGel(),
  /** Bildirimden gelen: düşecek kâğıt varsa önce o düşer, sonra kitap açılır */
  kitap: (v) => { kitapIste = v || true; setTimeout(kitapDene, 900); },
  kisaYol: (v) => { kisaYol = v === 'cek' ? 'cek' : 'yaz'; setTimeout(kisaDene, 350); },
  bildir: (v) => bildir(v),
};
const al = (type, data) => AL[type]?.(data);
globalThis.hohlaKavanoz = { al };
addEventListener('message', (e) => { if (e.source === parent && e.data?.target === 'hohla-kavanoz') al(e.data.type, e.data.data); });

/* ---------- başlangıç ---------- */
Promise.race([Promise.all(['300 30px Bricolage', elFont(30), elFont(30), 'italic 600 30px "Kapak Kitap"'].map((f, i) => document.fonts.load(f, i === 2 ? 'ğşı' : 'Aa'))), bekle(2500)]).finally(() => {
  try { sahne = new Sahne($('tuval')); } catch (e) { console.error(e); gonder({ type: 'olmadi', ne: String(e?.message ?? e).slice(0, 200) }); return; }
  $('tuval').addEventListener('webglcontextlost', (e) => { e.preventDefault(); gonder({ type: 'baglam' }); });
  sahne.titre = titre; sahne.mekan.surpriz.bagla($('ana'), { mesgul: () => mesgul, alt: $('alt') }); sahne.sakinHareket = sakin; sayfaBoyu(); yerles(); if (durdu) sahne.durdur(true);
  addEventListener('resize', pencere); for (const o of ['resize', 'scroll']) visualViewport?.addEventListener(o, pencere); document.addEventListener('visibilitychange', () => { if (!document.hidden) sahne.uyan(); });
  gonder({ type: 'hazir' }); if (bekleyenVeri) veriAl(bekleyenVeri);
  if (globalThis.__dene) globalThis.ornek = { sahne, al, get mesgul() { return mesgul; }, get dilekler() { return dilekler; } };
});
}

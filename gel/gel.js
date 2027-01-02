/**
 * Karşılama (/gel/): hikâye kartından ya da davetten gelen kişiyi telefonuna göre yollar. Sol kanat Android (APK iner), sağ kanat iPhone (Safari'de uygulama).
 * Kendi başına durur, uygulamanın kodunu yüklemez. Kapının çizimi kapi.js'te; hangi tarayıcı sorusu yer.js'te (src/lib/ana-ekran.ts'ten
 * üretilir, uygulamadaki "ana ekrana ekle" kartıyla tek mantık). Sınaması: scripts/gel-sinama/sinama.mjs
 */
'use strict';

/** Kapının yazıları kapi.js DAVET'te. Burada yalnız küçük ekler ve ekran okuyucunun okuduğu tam cümleler */
const SESLI = {
  indir: 'İndir: Hohla’nın Android uygulaması telefonunuza iner.',
  ac: 'Tarayıcıda aç: Hohla iPhone’unuzda Safari’de açılır.',
  pc: 'Bilgisayardan gir: Hohla bu tarayıcıda açılır.',
  davetAc: 'Tarayıcıda aç: Davetiniz iPhone’unuzda Safari’de açılır.',
  davetPc: 'Bilgisayardan gir: Davetiniz bu tarayıcıda açılır.',
  yukle: 'Davetiniz bu tarayıcıda açılır, uygulama gerekmez.',
  uygulama: 'Uygulamada aç: Hohla telefonunuzda kuruluysa davetiniz orada açılır.',
};
const KURULU = 'Uygulama kuruluysa aç';
/** Oyun kolu, "Yüklemeden oyna" düğmesinde. Çizim Ionicons (MIT), uygulamadaki "game-controller" ile aynı */
// prettier-ignore
const OYUN_KOLU = '<svg viewBox="14 80 484 362" aria-hidden="true"><path d="M144 87Q160 85 175 88Q183 89 200 94Q218 98 225 99Q246 103 268 102Q287 100 313 93Q339 86 352 86Q421 86 457 167Q482 224 494 311Q495 324 495 346Q495 369 494 378Q484 423 452 435Q436 440 420 436Q394 430 363 394Q348 377 334 370Q313 360 274 359Q205 356 178 369Q162 377 146 396Q123 423 103 432Q67 449 40 422Q26 408 20 382Q16 365 16 342Q16 297 31 237Q49 165 76 129Q103 93 144 87ZM166 167Q164 166 160 166Q156 167 154 167Q149 169 146 175Q144 178 144 196V214H126Q105 214 100 219Q96 224 96 230Q96 237 101 241Q105 246 126 246H144V264Q144 282 146 285Q150 292 156 293L160 294Q162 294 164 293Q170 292 174 285Q176 282 176 264V246H194Q209 246 213 245Q217 244 221 239Q223 236 223 230Q223 224 221 221Q217 216 213 215Q209 214 194 214H176V196Q176 178 174 175Q171 169 166 167ZM327 168Q313 176 316 191Q320 206 336 206Q345 206 351 199Q357 191 355 182Q353 172 344 168Q335 164 327 168ZM301 212Q298 211 293 210Q282 209 276 218Q269 228 274 238Q277 245 284 248Q295 253 305 245Q311 239 311 230Q311 218 301 212ZM385 211Q379 209 374 211Q365 214 362 223Q358 232 363 240Q371 253 386 249Q400 245 400 230Q400 215 385 211ZM344 256Q338 253 331 255Q324 257 320 262Q315 269 316 278Q318 286 325 291Q339 300 351 287Q357 280 355 270Q353 260 344 256Z"/></svg>';
/** Basınca kapı açılır, ikisi sarılır: söylenecek söz varsa ondan sonra gelir */
const SARILMA_MS = 1700;

// ------------------------------------------------------------------ hangi telefon, hangi pencere
const $ = (s) => document.querySelector(s);
const SITE = location.origin;
const KONAK = location.host;
const SORGU = new URLSearchParams(location.search);
const UA = navigator.userAgent;
const ANDROID = /Android/i.test(UA);
/** Davetle gelindiyse hangisi ve kodu. Kod yalnız adreste durur: yenilemede, geri tuşunda, filmde, indirmede yerinde kalır */
const TUR = ['misafir', 'davet'].find((t) => SORGU.has(t)) ?? null;
const KOD = TUR && SORGU.get(TUR).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
/** "Aç", "Yüklemeden oyna" gibi yolların vardığı yer. ac=1: davet sayfası bir daha buraya yollamasın */
/** "Filmle davet et" bağlantısı (src/lib/invite.ts film=1): kapıda film düğmesi öne çıkar. Başka pencereye geçince de sürsün diye adreste kalır */
const FILMLI = TUR && SORGU.get('film') === '1' ? 'film=1' : '';
const HEDEF = TUR ? `/${TUR}?k=${KOD}&ac=1` : '/';
/** Başkasına ya da başka tarayıcıya verilecek adres: davette davetin kendi bağlantısı */
const PAYLAS = TUR ? `/${TUR}?k=${KOD}${FILMLI && `&${FILMLI}`}` : '/gel/';
// Eksik kodla gelindi: kalanını davet ekranı sorar
if (TUR && KOD.length !== 6) location.replace(HEDEF);
/** Bu sayfanın adresi; ek: 'indir=1' gibi */
const burasi = (ek) => `/gel/?${[TUR && `${TUR}=${KOD}`, FILMLI, ek].filter(Boolean).join('&')}`;
const ANA_EKRANDAN = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
/**
 * iPhone'da hangi tarayıcı: uygulamanın kendi kuralı (yer.js yerBul). iPad'e uygulama kart göstermez ama burada o da sağ kapıdan
 * girer, tarayıcısı iPhone gibi ayırt edilir; iPad kendini Mac gibi tanıtır, dokunmatik Mac yoktur.
 */
const YER = (() => {
  const ortam = { ua: UA, platform: navigator.platform, dokunma: navigator.maxTouchPoints || 0, kisaKenar: Math.min(screen.width || 9999, screen.height || 9999), anaEkrandan: false };
  const y = yerBul(ortam);
  const ipad = y === 'degil' && !ANDROID && (/iPad/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1));
  return ipad ? yerBul({ ...ortam, ua: UA.replace('iPad', 'iPhone'), kisaKenar: 390 }) : y;
})();
const IOS = YER === 'safari' || YER === 'baska' || YER === 'gomulu';

/**
 * Uygulamaların kendi pencerelerinden çıkış: [belirti, iPhone'da Safari'ye çıkış, menüdeki ad]. Sıra önemli: Messenger, Facebook'un belirtilerini
 * de taşır. Pencere mi değil mi sorusunu iPhone'da yerBul cevaplar; bu liste yalnız nasıl çıkılacağını bilir.
 * iPhone'da çıkış: dis: uygulamanın kendi "dışarıda aç" adresi · pencere: yalnız window.open ile · safari: x-safari-https · null: bilinen yolu yok.
 * Bunlar belgelenmemiş yollar; uygulama güncellenince değişebilir. O yüzden 1,5 sn sonra hâlâ buradaysak menüden nasıl çıkılacağı yazılır.
 * Kaynaklar: github.com/shalanah/inapp-debugger (iPhone Mart 2026, Android Kasım 2024), plugwith.me (iPhone, Eylül-Ekim 2026).
 */
const HARICI = 'Harici tarayıcıda aç';
const TARAYICI = 'Tarayıcıda aç';
const PENCERELER = [
  [/Barcelona/, 'dis:barcelona', HARICI],
  [/Instagram/, 'dis:instagram', HARICI],
  [/MessengerForiOS|MessengerLite|Orca-Android|FB_IAB\/MESSENGER/i, 'safari', TARAYICI],
  [/FBAN|FBAV|FB_IAB|FBIOS/, 'pencere', HARICI],
  [/musical_ly|Bytedance|TikTok|\btrill_/i, null, TARAYICI],
  [/Snapchat/, null, TARAYICI],
  [/MicroMessenger/, null, TARAYICI],
  [/Twitter|TelegramBot|Telegram|WhatsApp|LinkedInApp|\bLine\/|Pinterest/i, 'safari', TARAYICI],
];
const pencere = (() => {
  if (ANA_EKRANDAN || !(ANDROID || IOS)) return null;
  // Telegram'ın iPhone'daki penceresi kendini Safari gibi tanıtır, yalnız nesnesinden belli olur
  const telegram = !!(window.TelegramWebviewProxy || window.TelegramWebview);
  const p = PENCERELER.find(([belirti]) => belirti.test(UA));
  // Android'de genel "wv" damgası
  if (ANDROID ? !p && !telegram && !/; wv\)/.test(UA) : YER === 'safari' && !telegram) return null;
  // iPhone'da Chrome gibi başka tarayıcı: ana ekrana yalnız Safari'den eklenir, o da Safari'ye geçer
  if (YER === 'baska' && !telegram) return { ios: 'safari', baska: true };
  return p ? { ios: p[1], menu: p[2], yokAndroid: /MicroMessenger/.test(UA) } : { ios: 'safari', menu: TARAYICI };
})();

/** Uygulamanın penceresinden telefonun kendi tarayıcısına çıkaran adres; bilinen yolu yoksa null */
function cikis(yol) {
  if (ANDROID) return pencere.yokAndroid ? null : `intent://${KONAK}${yol}#Intent;scheme=https;action=android.intent.action.VIEW;end`;
  const [tur, sema] = (pencere.ios ?? '').split(':');
  if (tur === 'dis') return `${sema}://extbrowser/?url=${encodeURIComponent(SITE + yol)}`;
  return tur ? `x-safari-https://${KONAK}${yol}` : null;
}

// ------------------------------------------------------------------ kapı
/** Hohla el yazısı: src/lib/handwriting.ts cursiveHohla ile aynı noktalar, aralarından yumuşak eğri geçer */
const YAZI = (() => {
  // prettier-ignore
  const N = [[-0.25,0.05],[0.15,0.8],[0.45,1.7],[0.42,2.12],[0.26,1.95],[0.21,1.15],[0.19,0.35],[0.2,0],[0.27,0.52],[0.44,0.88],[0.63,0.93],[0.77,0.66],[0.8,0.22],[0.92,0],[1.1,0.16],[1.36,0.6],[1.62,0.95],[1.4,0.82],[1.27,0.42],[1.41,0.04],[1.68,0.1],[1.81,0.5],[1.67,0.92],[1.61,0.84],[1.8,0.85],[2.05,0.8],[2.3,1.4],[2.48,1.95],[2.4,2.14],[2.24,1.88],[2.21,1],[2.2,0],[2.26,0.5],[2.43,0.87],[2.62,0.93],[2.77,0.66],[2.8,0.22],[2.91,0],[3.08,0.18],[3.3,1],[3.47,1.82],[3.38,2.15],[3.21,1.86],[3.2,1],[3.24,0.22],[3.38,0],[3.56,0.16],[3.96,0.86],[3.74,0.96],[3.53,0.7],[3.49,0.3],[3.64,0.02],[3.88,0.2],[3.98,0.62],[4,0.96],[3.98,0.42],[4.03,0.05],[4.2,0.08],[4.38,0.32]];
  const egri = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const olcek = 0.92 / 4.63;
  const nokta = [];
  for (let i = 0; i < N.length - 1; i++) {
    const [a, b, c, d] = [N[Math.max(0, i - 1)], N[i], N[i + 1], N[Math.min(N.length - 1, i + 2)]];
    for (let k = 0; k < 9; k++) nokta.push([0, 1].map((e) => egri(a[e], b[e], c[e], d[e], k / 9)));
  }
  nokta.push(N.at(-1));
  const titre = (i) => Math.sin(i * 1.3) * 0.0048 + Math.cos(i * 0.7) * 0.0032;
  const p = nokta.map(([u, v], i) => [(u - 2.065) * olcek, -(v - 1.05 + titre(i)) * olcek]);
  const boy = [0];
  for (let i = 1; i < p.length; i++) boy.push(boy[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return { p, boy };
})();
/** Yazının ilk `u` kadarını çizer */
function adiYaz(c, x, y, en, u) {
  if (u <= 0) return;
  const { p, boy } = YAZI;
  const son = boy.at(-1) * u;
  const yol = new Path2D();
  yol.moveTo(x + p[0][0] * en, y + p[0][1] * en);
  for (let i = 1; i < p.length; i++) {
    if (boy[i] >= son || i === p.length - 1) {
      const f = Math.min(1, (son - boy[i - 1]) / (boy[i] - boy[i - 1] || 1));
      yol.lineTo(x + (p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f) * en, y + (p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f) * en);
      break;
    }
    yol.quadraticCurveTo(x + p[i][0] * en, y + p[i][1] * en, x + ((p[i][0] + p[i + 1][0]) / 2) * en, y + ((p[i][1] + p[i + 1][1]) / 2) * en);
  }
  const k = 0.042 * en;
  c.lineCap = c.lineJoin = 'round';
  // Neon: yazının çevresinde çok hafif bir aydınlık
  for (const [g, a] of [
    [1.9, 0.05],
    [1.4, 0.08],
  ]) {
    c.strokeStyle = `rgba(255,196,150,${a})`;
    c.lineWidth = k * g;
    c.stroke(yol);
  }
  const r = c.createLinearGradient(x - en / 2, y - en / 4, x + en / 2, y + en / 4);
  r.addColorStop(0, '#FFC27A');
  r.addColorStop(0.5, '#FF8A6B');
  r.addColorStop(1, '#F06A86');
  c.strokeStyle = r;
  c.lineWidth = k;
  c.stroke(yol);
}


/**
 * İkisinin duruşu (durus.js: 75, uzanan eller), iki katı ölçekte kapalı eğri. Çözücü components/acilis-sahneleri.tsx danscoz ile aynı.
 */
const kareler = new Map();
function kare(i) {
  if (kareler.has(i)) return kareler.get(i);
  const kod = window.DANS[i];
  const b = new Path2D();
  const oku = (j) => {
    const k = kod.charCodeAt(j);
    return (k > 92 ? k - 1 : k) - 35;
  };
  let x = [];
  let y = [];
  for (let k = 0; k <= kod.length; ) {
    if (k === kod.length || kod.charCodeAt(k) === 33) {
      const m = x.length;
      if (m >= 3) {
        b.moveTo((x[m - 1] + x[0]) / 2, (y[m - 1] + y[0]) / 2);
        for (let j = 0; j < m; j++) {
          const s = (j + 1) % m;
          b.quadraticCurveTo(x[j], y[j], (x[j] + x[s]) / 2, (y[j] + y[s]) / 2);
        }
        b.closePath();
      }
      x = [];
      y = [];
      k += 1;
      continue;
    }
    const v = oku(k);
    if (!x.length || v === 0) {
      const o = x.length ? k + 1 : k;
      x.push(oku(o) * 91 + oku(o + 1));
      y.push(oku(o + 2) * 91 + oku(o + 3));
      k = o + 4;
    } else {
      x.push(x.at(-1) + v - 45);
      y.push(y.at(-1) + oku(k + 1) - 45);
      k += 2;
    }
  }
  kareler.set(i, b);
  return b;
}

const SOZ = TUR && DAVET[TUR];
const kapi = kapiKur($('#kapi'), {
  kim: ANDROID ? 'android' : IOS ? 'ios' : null,
  kare,
  hohla: adiYaz,
  film: !!FILM,
  soz: SOZ && { baslik: SOZ.baslik(''), dugme: SOZ.dugme },
});
const and = kapi.sol;
const elma = kapi.sag;
and.href = '#android';
elma.href = HEDEF;
kapi.pc.href = HEDEF;
for (const [d, ad] of [
  [and, 'indir'],
  [elma, TUR ? 'davetAc' : 'ac'],
  [kapi.pc, TUR ? 'davetPc' : 'pc'],
])
  d.setAttribute('aria-label', SESLI[ad]);
for (const a of [and, elma, kapi.pc]) a.draggable = false;
// Yazı tipi sonradan gelirse sözlerin boyu değişir: kemer yeniden ölçülür
document.fonts?.ready.then(() => kapi.olc());
/** Kapı dokunuşun içinde açılmaya başlar, yönlendirme onu beklemez. Sayfada kalındıysa söz sarılmadan sonra gelir */
let kapiSaati = 0;
function kapiAc(kanat, sonra) {
  clearTimeout(kapiSaati);
  kapiSaati = 0;
  kapi.bas(kanat);
  if (sonra) kapiSaati = setTimeout(() => ((kapiSaati = 0), sonra()), matchMedia('(prefers-reduced-motion: reduce)').matches ? 150 : SARILMA_MS);
}
const kapiKapat = () => {
  clearTimeout(kapiSaati);
  kapiSaati = 0;
  kapi.kapan();
};
// Gidip geri dönen kapıyı kapalı bulur; söylenecek söz sıradaysa (indirme başladı) o beklenir, kaybolmaz
addEventListener('pageshow', (e) => e.persisted && kapiKapat());
document.addEventListener('visibilitychange', () => !document.hidden && !kapiSaati && !kutu.classList.contains('acik') && kapiKapat());

// ------------------------------------------------------------------ alttan gelen kısa yol tarifi
const kutu = $('.yol');
let donus = null;
let acilis = 0;
function kapat() {
  kutu.classList.remove('acik');
  $('#kapi').inert = false;
  kapiKapat();
  donus?.focus?.({ preventScroll: true });
  donus = null;
}
/** dugmeler: [ad, adres ya da iş]; ilki öne çıkar. `soz` içinde «…» kalın yazılır */
function soyle(baslik, soz, dugmeler = []) {
  $('#yolBas').textContent = baslik;
  const p = $('#yolSoz');
  p.replaceChildren(
    ...soz.split(/(«[^»]+»)/).map((s) => {
      if (!s.startsWith('«')) return s;
      const b = document.createElement('b');
      b.textContent = `“${s.slice(1, -1)}”`;
      return b;
    }),
  );
  const sira = kutu.querySelector('div');
  sira.replaceChildren(
    ...[...dugmeler, ['Kapat', kapat]].map(([ad, is], i) => {
      const d = document.createElement(typeof is === 'string' ? 'a' : 'button');
      d.textContent = ad;
      if (i === 0 && dugmeler.length) d.className = 'ana';
      if (typeof is === 'string') d.href = is;
      else d.onclick = () => is(d);
      return d;
    }),
  );
  if (!kutu.classList.contains('acik')) donus = document.activeElement === document.body ? null : document.activeElement;
  kutu.classList.add('acik');
  kutu.scrollTop = 0;
  $('#kapi').inert = true; // klavye ve ekran okuyucu pencerenin arkasına geçmez
  acilis = Date.now();
  $('#yolBas').focus({ preventScroll: true });
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && kutu.classList.contains('acik')) kapat();
});
// Pencerenin dışına dokunmak da kapatır; açılışına denk gelen ikinci dokunuş kapatmaz
addEventListener('click', (e) => {
  if (kutu.classList.contains('acik') && Date.now() - acilis > 500 && e.isTrusted && !e.composedPath().includes(kutu)) kapat();
});

/** Panoya yazıldıysa true */
async function panoya(adres, dugme) {
  let oldu = false;
  try {
    await navigator.clipboard.writeText(adres);
    oldu = true;
  } catch {
    const t = document.createElement('textarea');
    t.value = adres;
    t.style.cssText = 'position:fixed;opacity:0';
    document.body.append(t);
    t.select();
    try {
      oldu = document.execCommand('copy');
    } catch {
      // aşağıda adres gösterilir
    }
    t.remove();
    dugme.focus({ preventScroll: true });
  }
  return oldu;
}
/** "Kopyalandı" yalnız gerçekten panoya yazıldıysa denir; olmazsa adres elle seçilsin diye görünür */
const kopyaDugmesi = (yol) => [
  'Bağlantıyı kopyala',
  async (dugme) => {
    const adres = SITE + yol;
    if (await panoya(adres, dugme)) {
      dugme.textContent = 'Kopyalandı';
      return;
    }
    const g = document.createElement('input');
    g.value = adres;
    g.readOnly = true;
    g.setAttribute('aria-label', 'Bağlantı');
    dugme.replaceWith(g);
    g.focus();
    g.select();
  },
];

// ------------------------------------------------------------------ uygulama penceresinden çıkış
/** Çıkılamadıysa (ya da bilinen yol yoksa) menüden nasıl açılacağı */
function elleAc(yol) {
  const ad = ANDROID ? 'Chrome' : 'Safari';
  const buradan = yol === HEDEF ? [['Burada devam et', HEDEF]] : [];
  // Burada devam ederse uygulamanın "ana ekrana ekle" kartı aynı sözü hemen bir daha söylemesin (src/lib/ana-ekran.ts cikar)
  if (IOS)
    try {
      sessionStorage.setItem(KARSILAMA_ANLATTI, '1');
    } catch {
      // depolama kapalı: kart bir kez daha anlatır
    }
  soyle(
    ANDROID ? 'Tarayıcınızda açın' : 'Safari’de açın',
    pencere.baska
      ? 'Bağlantıyı kopyalayıp Safari’ye yapıştırın. Hohla ana ekrana yalnız oradan eklenir.'
      : `Ekranın köşesindeki üç noktaya dokunup «${pencere.menu}» seçeneğine basın. Menüde yoksa bağlantıyı kopyalayıp ${ad}’${ANDROID ? 'a' : 'ye'} yapıştırın.`,
    [kopyaDugmesi(yol), ...buradan],
  );
}
/**
 * Çıkış denendi; sayfa hâlâ öndeyse yolu anlat. Çıkıldıysa saat durur ve dönünce geç çalar: o zaman bir şey denmez.
 * Uygulamanın "Safari'de açılsın mı?" sorusu odağı alır ama sayfayı gizlemez: cevaptan sonra hâlâ buradaysak anlatılır.
 */
function kaldiysaAnlat(yol) {
  const bas = Date.now();
  let gitti = false;
  const git = () => (gitti = gitti || document.hidden);
  const ayril = () => (gitti = true);
  document.addEventListener('visibilitychange', git);
  addEventListener('pagehide', ayril, { once: true });
  const bak = () => {
    if (gitti || document.hidden || Date.now() - bas > 30_000) return bitir();
    if (!document.hasFocus()) return void addEventListener('focus', () => setTimeout(bak, 700), { once: true });
    bitir();
    elleAc(yol);
  };
  const bitir = () => {
    document.removeEventListener('visibilitychange', git);
    removeEventListener('pagehide', ayril);
  };
  setTimeout(() => (Date.now() - bas > SARILMA_MS + 1100 ? bitir() : bak()), SARILMA_MS);
}
/** Bağlantının kendisi çıkış adresine gider (gerçek dokunuş: betikle gidilirse Instagram sessizce yok sayıyor) */
function cikisaBagla(a, yol) {
  const adres = cikis(yol);
  if (adres) a.href = adres;
  a.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;
    if (!adres) {
      e.preventDefault();
      return kapiAc(a, () => elleAc(yol));
    }
    kapiAc(a);
    if (IOS && pencere.ios === 'pencere') {
      e.preventDefault();
      window.open(adres, '_blank');
    }
    kaldiysaAnlat(yol);
  });
}

// ------------------------------------------------------------------ Android: en yeni APK
/** src/lib/surum/karar.ts adresBizim ile aynı kural: APK yalnız bu siteden ya da sitenin GitHub yayınlarından iner */
function adresBizim(adres) {
  if (typeof adres !== 'string' || !/^https:\/\/[\w./-]+\.apk$/.test(adres) || adres.includes('..')) return false;
  const sahip = /^https:\/\/([\w-]+)\.github\.io$/.exec(SITE)?.[1];
  return adres.startsWith(`${SITE}/`) || (!!sahip && adres.startsWith(`https://github.com/${sahip}/${sahip}.github.io/releases/download/`));
}
/** En yeni sürümün adresi; /surum.json yok, bozuk ya da yabancı adresliyse null. Dokunuştan önce, sayfa açılırken sorulur */
let apk = null;
/** "Sürüm 1.0, 84 MB" */
let surumAdi = '';
let agYok = false;
const surumSor = async () => {
  agYok = false;
  try {
    const c = await fetch(`/surum.json?surum=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout?.(8000) });
    const b = c.ok ? await c.json() : null;
    if (!b || !/^\d+(\.\d+){1,3}$/.test(b.surum) || !adresBizim(b.adres)) return;
    apk = b.adres;
    const boyut = Number.isInteger(b.boyut) && b.boyut >= 1e6 && b.boyut <= 1e9 ? `, ${Math.round(b.boyut / 1e6)} MB` : '';
    surumAdi = `Sürüm ${b.surum.replace(/^(\d+\.\d+)\.0$|^(1\.0)\.1$/, '$1$2')}${boyut}`;
    and.setAttribute('aria-label', `${SESLI.indir} ${surumAdi}.`);
    if (!(ANDROID && pencere)) and.href = apk;
  } catch {
    agYok = true; // dokununca yeniden sorulur
  }
};
let surum = surumSor();
addEventListener('online', () => apk || (surum = surumSor()));
const agSoyle = () => soyle('İnternet bağlantınız yok', TUR ? 'Bağlantınız gelince yeniden basın. Davet kodunuz bu sayfada durur.' : 'Bağlantınız gelince yeniden basın.');
// APK'ya giden her bağlantı ("İndir", "Yeniden indir"): art arda iki dokunuş iki dosya indirmez; ağ yokken sayfa tarayıcının hata ekranına dönmez
let sonInis = 0;
document.addEventListener(
  'click',
  (e) => {
    if (IOS || !e.target.closest?.('a[href$=".apk"]')) return;
    if (!navigator.onLine) {
      e.preventDefault();
      return agSoyle();
    }
    if (Date.now() - sonInis < 2500) e.preventDefault();
    else sonInis = Date.now();
  },
  true,
);

/** Uygulamaya geçiş: src/lib/invite.ts uygulamadaAc ile aynı. Kurulu değilse tarayıcı yedek adrese döner: o da bu sayfa, kodu yanında */
const UYGULAMA = `intent://${TUR ? `${TUR}?k=${KOD}${FILMLI && `&${FILMLI}`}` : '/'}#Intent;scheme=bugu;package=app.bugu.cam;S.browser_fallback_url=${encodeURIComponent(SITE + burasi('kal=1&yok=1'))};end`;
/**
 * APK mağazadan değil bu siteden iner: kurulan uygulama hangi davetle indirildiğini bilemez. Kodun yolu bu sayfadır: kurulunca
 * "Uygulamada aç" daveti kodla açar; sayfayı kaybeden için kod görünür ve kopyalanır (uygulamada elle yazılır).
 */
const kodDugmesi = () => [`Kodu kopyala: ${KOD}`, async (d) => void ((await panoya(KOD, d)) && (d.textContent = `Kopyalandı: ${KOD}`))];

function indiSoyle() {
  if (ANDROID && TUR)
    return soyle(
      'İndirme başlıyor',
      `${surumAdi}. Bitince bildirime dokunup kurun; telefonunuz sorarsa «Bu kaynağa izin ver» ayarını açıp geri dönün. Kurulunca bu sayfaya gelip «${DAVET.uygulama}» düğmesine basın, davetiniz orada açılır.`,
      [[DAVET.uygulama, UYGULAMA], kodDugmesi(), ['Yeniden indir', apk]],
    );
  if (ANDROID)
    return soyle('İndirme başlıyor', `${surumAdi}. Bitince bildirime dokunup kurun. Telefonunuz sorarsa «Bu kaynağa izin ver» ayarını açıp geri dönün, kurulum kaldığı yerden sürer.`, [
      ['Tarayıcıdan başla', '/'],
      ['Yeniden indir', apk],
    ]);
  soyle('İndirme başlıyor', `${surumAdi}. Bu dosya Android telefonda kurulur. En kolayı, bu sayfayı telefonunuzdan açmak.`, [kopyaDugmesi(PAYLAS), ['Yeniden indir', apk]]);
}
const yokSoyle = () => soyle('Android uygulaması hazırlanıyor', TUR ? 'Beklemeden tarayıcıdan devam edin, davetiniz orada açılır.' : 'Beklemeden tarayıcıdan başlayabilirsiniz. Hesabınız uygulamada da aynı kalır.', [[TUR ? SOZ.yukle : 'Tarayıcıdan başla', HEDEF]]);

/** Sürüm daha gelmediyse bekler, sonra indirir */
async function indir() {
  if (and.classList.contains('mesgul')) return;
  if (!navigator.onLine) return agSoyle();
  and.classList.add('mesgul');
  await surum;
  if (!apk && agYok && navigator.onLine) await (surum = surumSor());
  and.classList.remove('mesgul');
  if (!apk) return kapiAc(and, navigator.onLine ? yokSoyle : agSoyle);
  sonInis = Date.now();
  location.assign(apk);
  kapiAc(and, indiSoyle);
}

if (ANDROID && pencere) cikisaBagla(and, burasi('indir=1'));
else
  and.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;
    if (IOS) {
      e.preventDefault();
      return kapiAc(and, () => soyle('Bu dosya Android telefonlar için', 'iPhone’da Hohla Safari’den açılır, indirmeniz gerekmez. Android kullanan birine gönderecekseniz bağlantıyı kopyalayın.', [kopyaDugmesi(PAYLAS)]));
    }
    if (apk) return kapiAc(and, indiSoyle);
    e.preventDefault();
    indir();
  });

// ------------------------------------------------------------------ iPhone: Safari'de uygulama
if (pencere) cikisaBagla(elma, HEDEF);
// Yeni sekmede açan (orta tuş, ctrl) bu sayfada kalır: kapı açılmaz
else elma.addEventListener('click', (e) => !(e.ctrlKey || e.metaKey || e.shiftKey) && kapiAc(elma));

// ------------------------------------------------------------------ alttaki küçük bağlantılar
// Robotun lisansının istediği atıf gizlilik sayfasının en altında durur (src/lib/aydinlatma-metni.ts GORSEL)
if (ANDROID && !pencere) {
  const k = document.createElement('a');
  k.href = UYGULAMA;
  k.className = 'kurulu';
  k.textContent = TUR ? DAVET.uygulama : KURULU;
  if (TUR) k.setAttribute('aria-label', SESLI.uygulama);
  kapi.ek.append(k);
}
if (SORGU.has('indir') || SORGU.has('yok')) history.replaceState(null, '', burasi('kal=1')); // yenileyince bir daha olmasın
if (SORGU.get('yok') === '1') soyle('Uygulama bu telefonda bulunamadı', `Sol kapıdaki «${DAVET.indir}» sözüne dokunarak indirebilirsiniz.`, TUR ? [[SOZ.yukle, HEDEF]] : []);
// Uygulama penceresinden "indir" diyerek buraya geçti: yeniden dokundurmadan sürdür
else if (SORGU.get('indir') === '1' && ANDROID && !pencere) indir();

// ------------------------------------------------------------------ davet: kim çağırıyor, kodu
if (TUR) {
  /**
   * Davetlinin asıl işi uygulamayı indirmeden girmek: kapının altında düğme olur, oyunda daha belirgin. iPhone'da yoktur: "Aç" aynı
   * adrese (HEDEF) götürür, ikinci düğme onu tekrar ederdi.
   */
  if (!IOS) {
    kapi.pc.className = `pc hap${TUR === 'misafir' ? ' oyun' : ''}`;
    if (ANDROID) {
      kapi.pc.textContent = SOZ.yukle;
      kapi.pc.setAttribute('aria-label', `${SOZ.yukle}: ${SESLI.yukle}`);
    } else if (SOZ.pc) {
      kapi.pc.textContent = SOZ.pc;
      kapi.pc.setAttribute('aria-label', `${SOZ.pc}: Davetiniz bu tarayıcıda açılır.`);
    }
    if (TUR === 'misafir') kapi.pc.insertAdjacentHTML('afterbegin', OYUN_KOLU);
  }
  const kod = document.createElement('button');
  kod.type = 'button';
  kod.className = 'kod';
  const kodYaz = (is) => {
    const b = document.createElement('b');
    b.textContent = KOD;
    const s = document.createElement('span');
    s.textContent = is;
    kod.replaceChildren(DAVET.kod, b, s);
    kod.setAttribute('aria-label', `${DAVET.kod} ${KOD} ${is}`);
  };
  kodYaz('Kopyala');
  kod.onclick = async () => {
    if (!(await panoya(KOD, kod))) return; // kod ekranda duruyor, elle yazılır
    kodYaz('Kopyalandı');
    setTimeout(() => kodYaz('Kopyala'), 2500);
  };
  const sira = kapi.pc.parentNode;
  sira.replaceChildren(kod);
  if (!IOS) {
    const ust = document.createElement('div');
    ust.className = 's0';
    ust.append(kapi.pc);
    sira.before(ust);
  }
  kapi.olc();

  /**
   * Çağıranın adı ve davetin hâli: uygulamanın davet ekranının sorduğu aynı açık soru (davet_bak, 0050; cloud.ts davetBak). Cevap
   * gelmezse, sunucuda bu soru daha yoksa ya da ad boşsa adsız söylenir. Açılmayan davet beklemeden uygulamaya gider, nedenini o söyler.
   */
  const { sunucu, anahtar } = document.documentElement.dataset;
  const bas = Date.now();
  if (sunucu && anahtar)
    fetch(`${sunucu}/rest/v1/rpc/davet_bak`, {
      method: 'POST',
      headers: { apikey: anahtar, 'content-type': 'application/json' },
      body: JSON.stringify({ p_kod: KOD, p_tur: TUR === 'davet' ? 'cift' : 'misafir' }),
      signal: AbortSignal.timeout?.(8000),
    })
      .then((c) => (c.ok ? c.json() : null))
      .then((b) => {
        if (!b) return;
        const tur = { cift: 'davet', misafir: 'misafir' }[b.tur];
        const erken = Date.now() - bas < 3000 && !document.hidden && !kutu.classList.contains('acik') && !document.querySelector('.oyuncu, .kapi.acik') && SORGU.get('indir') !== '1';
        if (['yok', 'bitti', 'dolu'].includes(b.durum)) return void (erken && location.replace(HEDEF));
        if (tur && tur !== TUR) return void (erken && location.replace(`/gel/?${tur}=${KOD}`));
        // Görünür bir harfi olmayan ad boş sayılır
        const harf = typeof b.ad === 'string' && /[\p{L}\p{N}\p{S}]/u.test(b.ad) ? [...b.ad.replace(/\s+/g, ' ').trim()] : [];
        const ad = harf.length > 30 ? `${harf.slice(0, 29).join('').trim()}…` : harf.join('');
        if (ad) kapi.baslik(SOZ.baslik(ad));
      })
      .catch(() => {});
}

// ------------------------------------------------------------------ tanıtım filmi (film.js)
if (kapi.film) {
  if (FILMLI) kapi.film.classList.add('one');
  kapi.film.setAttribute('aria-label', `${DAVET.film}: ${FILM.saniye ? `${FILM.saniye} saniyelik ` : ''}film bu sayfada tam ekran açılır.`);
  kapi.film.onclick = () =>
    filmOynat(FILM, {
      bitti: () => kapi.film.focus({ preventScroll: true }),
      olmadi: () => soyle('Film şu an açılmadı', 'Birazdan yeniden deneyebilirsiniz. Hohla’ya girmek için filmi izlemeniz gerekmez.'),
    });
}
if (history.state?.film) history.replaceState(null, '');

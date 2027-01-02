/* Hazır pullar: fotoğraf koymak istemeyenler için, kitaptaki fotoğraf karesiyle aynı boyda. Resimleri pul-resim.js ve
 * pul-resim2.js'te durur (yalnız gerekince iner; APK'da da tuvali kirletmesin diye veri olarak gömülü). Kenarı, kâğıdı, adı
 * ve buluşmanın gününü taşıyan posta damgası burada çizilir.
 * 'biz' grubundaki ikisi çiftin o günkü avatarlarıyla kurulur (`bizKur`); yapıştırılınca resim sayfayla saklanır, avatar
 * sonradan değişse de o sayfa değişmez. */
(function (g) {
  'use strict';
  const PI = Math.PI, ADLAR = [
    // [kimlik, adı, grup, hangi buluşma adlarına yakışır]
    ['avm', 'AVM turu', 'biz', /avm|al[ıi]şveriş|mağaza|hediye|vitrin/], ['salon', 'Sinemada', 'biz', /sinema|film|vizyon/],
    ['uskudar', 'Üsküdar', 'istanbul', /üsküdar|kız kulesi|salacak|boğaz|gün ?bat/], ['vapur', 'Vapur', 'istanbul', /vapur|kadıköy|karaköy|eminönü|beşiktaş|boğaz|adalar|moda/], ['kar', 'Karlı cadde', 'istanbul', /kar(?![a-zçğıöşü])|karl|kış|taksim|istiklal|beyoğlu|tramvay|galata/],
    ['kahvalti', 'Kahvaltı', 'sofra', /kahvalt|brunch|menemen|serpme/], ['kahve', 'İki kahve', 'sofra', /kahve(?!lt)|kafe|cafe|latte|tatlı/], ['yemek', 'Akşam yemeği', 'sofra', /yemek|restoran|lokanta|balık|akşam|pizza|makarna|yıl ?dönüm/], ['cay', 'İki çay', 'sofra', /çay(?!ır)|simit|sohbet/],
    ['sahil', 'Sahil yürüyüşü', 'gez', /sahil|yürüyüş|park|orman|sonbahar|koru/], ['sergi', 'Sergi', 'gez', /sergi|müze|galeri|sanat|resim|tiyatro/], ['sinema', 'Sinema', 'gez', /sinema|film|dizi/], ['donmedolap', 'Dönme dolap', 'gez', /lunapark|dönme|panayır|festival|eğlence|konser/], ['balon', 'Balonlar', 'gez', /balon|kapadokya|tatil|gezi|seyahat|uçak/],
    ['pasta', 'Doğum günü', 'ozel', /doğum|pasta|yaş gün|kutlama|mezun/], ['gul', 'Güller', 'ozel', /yıl ?dönüm|sevgililer|nişan|söz(?![a-zçğıöşü])|çiçek|gül(?![a-zçğıöşü])|ilk buluş/],
    ['kumsal', 'Kumsal', 'mevsim', /kumsal|deniz|plaj|yaz(?![a-zçğıöşü])|tatil|kaş|bodrum|antalya|çeşme/], ['semsiye', 'Yağmur', 'mevsim', /yağmur|şemsiye|sağanak/], ['kamp', 'Kamp', 'mevsim', /kamp|çadır|doğa|dağ|yıldız/], ['ay', 'Dolunay', 'mevsim', /dolunay|mehtap|ay ?ışığı|sandal|göl(?![a-zçğıöşü])/],
  ], GRUP = [['biz', 'Bizim'], ['istanbul', 'İstanbul'], ['sofra', 'Yeme içme'], ['gez', 'Gezme'], ['ozel', 'Özel gün'], ['mevsim', 'Mevsim']];
  const DIS = 17, KN = 0.064, ALT = 0.118; // kenardaki diş sayısı, resmin çevresindeki pay, alttaki yazı payı
  const resimler = new Map(), inen = {}, BIZ = ['avm', 'salon'], ILK = new Set(['vapur', 'cay', 'balon', 'semsiye', 'ay', 'sinema', 'gul', 'kamp']);
  /** Resim dosyası bir kez iner; olmazsa sonraki istekte yeniden denenir */
  const indir = (ad) => { const f = ILK.has(ad) ? 'pul-resim.js' : 'pul-resim2.js'; return (inen[f] ??= new Promise((r, olmadi) => { if (g.PUL_RESIM?.[ad]) return r(); const s = document.createElement('script'); s.src = f; s.onload = () => r(); s.onerror = () => { delete inen[f]; s.remove(); olmadi(new Error('pul')); }; document.head.append(s); })); };
  const resim = async (ad) => { if (resimler.has(ad)) return resimler.get(ad); await indir(ad); const v = g.PUL_RESIM[ad]; if (!v) return null; const i = new Image(); i.src = 'data:image/webp;base64,' + v; await i.decode(); resimler.set(ad, i); return i; };
  /** Çiftin pulu: mekân, önünde avatarları, sinemada en önde koltukların sırtı. poz: saydam zeminli kare { kare: [veri], boy } */
  const OKU = { willReadFrequently: true }; // sonuç geri okunur (sayfayla saklanır): ekran kartında çizilip beklenmesin
  async function bizKur(ad, poz) {
    const N = 720, k = new Image(); k.src = poz.kare[0]; const [arka, on] = await Promise.all([resim(ad), ad === 'salon' ? resim('salonon') : null, k.decode()]); const salon = ad === 'salon';
    const c = document.createElement('canvas'), x = c.getContext('2d', OKU); c.width = c.height = N; x.imageSmoothingQuality = 'high'; x.drawImage(arka, 0, 0, N, N);
// salonda oturuyorlar: gövdeleri kendi koltuklarının önüne gelir, belden aşağısı ön sıranın arkasında kalır
    const s = (salon ? 965 : 730) / poz.boy, w = Math.min(k.width * s, N * 1.02), h = w / k.width * k.height, X = salon ? N / 2 - w * 0.467 : (N - w) / 2, Y = salon ? 150 : 58, f = document.createElement('canvas'), y = f.getContext('2d', OKU); f.width = f.height = N; y.imageSmoothingQuality = 'high'; y.drawImage(k, X, Y, w, h); y.globalCompositeOperation = 'source-atop';
    // avatarlar mekânın ışığına girer: salonda perdenin serin ışığı yüzden aşağı söner, AVM'de sıcak ve hafif
    const q = y.createLinearGradient(0, Y, 0, N); if (salon) { q.addColorStop(0, 'rgba(70,40,58,.05)'); q.addColorStop(0.45, 'rgba(46,14,26,.22)'); q.addColorStop(1, 'rgba(24,6,12,.62)'); } else { q.addColorStop(0, 'rgba(255,214,158,.07)'); q.addColorStop(1, 'rgba(96,62,34,.20)'); } y.fillStyle = q; y.fillRect(0, 0, N, N);
    x.save(); x.shadowColor = salon ? 'rgba(10,0,4,.75)' : 'rgba(70,44,20,.42)'; x.shadowBlur = salon ? 40 : 30; x.shadowOffsetY = 6; x.drawImage(f, 0, 0); x.restore(); if (on) x.drawImage(on, 0, 0, N, N); f.width = 0; return c;
  }
  const kucult = (s) => s.toLocaleLowerCase('tr');
  /** Buluşmanın adına yakışan en çok üç pul */
  const yakisan = (ad) => ADLAR.filter((p) => p[3].test(kucult(ad))).slice(0, 3).map((p) => p[0]);
  /** Delikli kenar: köşeler dolu kalır, her kenarda aynı sayıda yarım daire */
  function kenar(x, W) { const a = W / DIS, r = a * 0.29; x.beginPath(); for (let k = 0; k < 4; k++) { x.save(); x.translate(W / 2, W / 2); x.rotate(k * PI / 2); x.translate(-W / 2, -W / 2); if (!k) x.moveTo(0, 0); for (let i = 1; i < DIS; i++) { x.lineTo(i * a - r, 0); x.arc(i * a, 0, r, PI, 0, true); } x.lineTo(W, 0); x.restore(); } x.closePath(); }
  let lifD; const lif = () => { if (lifD) return lifD; const c = document.createElement('canvas'), N = 256; c.width = c.height = N; const x = c.getContext('2d'), z = g.Fizik.zar(41); for (let i = 0; i < 900; i++) { x.strokeStyle = z() > 0.5 ? `rgba(120,92,52,${0.03 + z() * 0.05})` : 'rgba(255,255,250,.14)'; x.lineWidth = 0.7; const X = z() * N, Y = z() * N, A = z() * 6.28, L = 3 + z() * 9; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(A) * L, Y + Math.sin(A) * L); x.stroke(); } return (lifD = c); };
  const yay = (x, s, R, orta, ters, bosluk) => { const g0 = [...s].map((h) => x.measureText(h).width + bosluk), t = g0.reduce((a, b) => a + b, 0) / R; let a = orta + (ters ? t / 2 : -t / 2); [...s].forEach((h, i) => { const w = g0[i] / R; a += (ters ? -1 : 1) * w / 2; x.save(); x.rotate(a); x.translate(0, ters ? R : -R); x.fillText(h, 0, 0); x.restore(); a += (ters ? -1 : 1) * w / 2; }); };
  /** Damga: çift halka, ortada buluşmanın günü, yanında dalgalı çizgiler. gun: 'YYYY-AA-GG' */
  const AY = ['OCA', 'ŞUB', 'MAR', 'NİS', 'MAY', 'HAZ', 'TEM', 'AĞU', 'EYL', 'EKİ', 'KAS', 'ARA'], damgalar = new Map();
  function damga(gun, s = 7) {
    const ad = gun + s; if (damgalar.has(ad)) return damgalar.get(ad); const N = 560, c = document.createElement('canvas'); c.width = 760; c.height = N; const x = c.getContext('2d'), z = g.Fizik.zar(s * 17 + 3); x.translate(480, N / 2); x.strokeStyle = x.fillStyle = '#23263c'; x.lineCap = 'round';
    for (const [r, w] of [[248, 11], [162, 6]]) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = '600 50px Bricolage, sans-serif'; yay(x, 'BİZİM POSTANE', 186, 0, false, 7); x.beginPath(); for (const a of [-1, 1]) { x.save(); x.rotate(PI + a * 0.52); x.translate(0, -205); kalp(x, 15); x.restore(); } x.save(); x.translate(0, 205); kalp(x, 19); x.restore();
    const [y, a, d] = gun.split('-'); x.font = '600 92px Bricolage, sans-serif'; x.fillText(`${+d} ${AY[a - 1]}`, 0, 12, 290); x.font = '600 70px Bricolage, sans-serif'; x.fillText(y, 0, 88);
    x.lineWidth = 9; for (let i = -2; i < 3; i++) { x.beginPath(); for (let u = 0; u <= 40; u++) { const X = -268 - u * 5, Y = i * 52 + 13 * Math.sin(u * 0.47); u ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); }
    // kuru mürekkep: yer yer tutmamış
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { x.globalAlpha = 0.25 + z() * 0.6; x.beginPath(); x.arc(z() * 760, z() * N, 0.8 + z() * z() * 5.5, 0, 7); x.fill(); } const q = x.createRadialGradient(560, 120, 30, 560, 120, 300); q.addColorStop(0, 'rgba(0,0,0,.5)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = 0.8; x.fillStyle = q; x.fillRect(0, 0, 760, N);
    if (damgalar.size > 12) damgalar.delete(damgalar.keys().next().value); damgalar.set(ad, c); return c;
  }
  function kalp(x, r) { x.beginPath(); x.moveTo(0, r); x.bezierCurveTo(-r * 1.9, -r * 0.1, -r * 1.05, -r * 1.35, 0, -r * 0.45); x.bezierCurveTo(r * 1.05, -r * 1.35, r * 1.9, -r * 0.1, 0, r); x.fill(); }
  /** Pulu W boyunda çizer (sol üst köşe 0,0) */
  function ciz(x, W, im, ad) {
    x.save(); kenar(x, W); x.fillStyle = '#f7f1e3'; x.fill(); x.clip(); const l = W / 616; for (let i = 0; i < W; i += 256 * l) for (let j = 0; j < W; j += 256 * l) x.drawImage(lif(), i, j, 256 * l + 0.5, 256 * l + 0.5);
    const q = x.createLinearGradient(0, 0, W, W); q.addColorStop(0, 'rgba(255,255,255,.28)'); q.addColorStop(0.5, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(120,88,44,.14)'); x.fillStyle = q; x.fillRect(0, 0, W, W);
    const k = W * KN, w = W - 2 * k, h = W - k - W * ALT; x.imageSmoothingQuality = 'high'; if (im) { const s = im.width / w; x.drawImage(im, 0, (im.height - h * s) * 0.42, im.width, h * s, k, k, w, h); } else { x.fillStyle = '#cbbd9f'; x.fillRect(k, k, w, h); }
    x.strokeStyle = 'rgba(40,28,16,.55)'; x.lineWidth = W * 0.0022; x.strokeRect(k, k, w, h);
    x.fillStyle = '#43352a'; x.textBaseline = 'middle'; const P = W * 0.050, y = W - W * ALT * 0.53; x.font = `600 ${P}px Bricolage, sans-serif`; x.textAlign = 'left'; let X = k; for (const c of ad.toLocaleUpperCase('tr')) { x.fillText(c, X, y); X += x.measureText(c).width + W * 0.0065; }
    x.restore(); x.save(); kenar(x, W); x.strokeStyle = 'rgba(96,70,36,.30)'; x.lineWidth = W * 0.0026; x.stroke(); x.restore();
  }
  /** Damganın puldaki yeri: günü pulun beyaz payına denk gelir, altı sayfaya taşar */
  function damgaCiz(x, W, gun, s) { const r = g.Fizik.zar(s + 11), aci = -0.10 - r() * 0.20, d = damga(gun, s % 5), b = W * 0.300; x.save(); x.translate(W * 0.800, W * 0.925); x.rotate(aci); x.globalCompositeOperation = 'multiply'; x.globalAlpha = 0.86; x.drawImage(d, -b * 480 / 560, -b / 2, b * 760 / 560, b); x.restore(); }
  g.Pul = { ADLAR, adi: (ad) => (ADLAR.find((p) => p[0] === ad) ?? ['', 'Pul'])[1], var: (ad) => ADLAR.some((p) => p[0] === ad), biz: (ad) => BIZ.includes(ad), GRUP, yakisan, bizKur, resim, ciz, kenar, damgaCiz };
})(globalThis);

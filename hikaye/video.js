/* Hikâyenin kısa videosu: aynı sahneler, soru beklemeden, her biri bir nefes. Burada yalnız hangi sahnenin ne zaman olduğu söylenir;
   çizen oynat.js, sahneler RENK ve KAGIT. Sözler ANSOZ'dan gelir: kartta görünmeyen hiçbir şey (plan adı, yer, saat, not, mektup) girmez */
/* exported VIDEO */
const VIDEO = (() => {
  const EN = 1080, BOY = 1920, KARE = 30;
  /** Paylaşılan hikâyenin üstünde ad, altında cevap kutusu durur: yazılar ve yüzler bu payların içinde kalır (360x640'ta) */
  const PAY = { ust: 46, alt: 34 };
  /** Geçişin süresi: önceki sahne sürerken sıradaki açılır */
  const GEC = 0.62;
  /* Sahnenin video hâli. e0: hangi andan başlar, hiz: kaç kat hızlı akar, sn: ekranda kaç saniye kalır */
  const TEK = {
    gelis: { e0: 0.72, hiz: 1.3, sn: 2.75 }, imza: { e0: 1.05, hiz: 1.1, sn: 2.6 },
    ilk: { e0: 2.1, hiz: 1.15, sn: 2.6 }, bugu: { e0: 1.95, hiz: 1.3, sn: 2.75 }, gun: { e0: 1.7, hiz: 1.2, sn: 2.6 }, seri: { e0: 1.9, hiz: 1.15, sn: 2.6 }, ikiniz: { e0: 1.3, hiz: 1.15, sn: 2.6 },
    oyun: { e0: 2.15, hiz: 1.32, sn: 2.95 }, opucuk: { e0: 2, hiz: 1.15, sn: 2.6 }, agac: { e0: 2.1, hiz: 1.2, sn: 2.6 }, surpriz: { e0: 2.1, hiz: 1.15, sn: 2.75 }, son: { e0: 0.15, hiz: 1.15, sn: 3.3 },
  };
  /* Her ayın kısa müziğinin vuruşu ve sahne değişimleri (sn). Değişim ölçü başında, sığmadığı yerde ölçünün ortasındaki vuruşta;
     son akor hepsinde 14,375'te, parça 17,5 saniye. Sıra: Ocak'tan Aralık'a, sonda yıl. Parça değişirse burası da değişir */
  const SONK = 14.375, SURE = 17.5;
  const MUZIK = [
    [60 / 112, 3.661, 7.946, 11.161], [60 / 72, 4.375, 7.708, 11.042], [60 / 124, 2.762, 6.633, 10.504], [60 / 76, 3.322, 8.059, 11.217], [60 / 72, 2.708, 6.042, 10.208], [60 / 84, 2.946, 5.804, 10.089],
    [0.5, 2.375, 6.375, 10.375], [60 / 76, 2.533, 7.27, 11.217], [60 / 108, 3.264, 7.708, 11.042], [0.625, 3.125, 6.875, 10.625], [60 / 106, 3.054, 6.45, 9.847], [0.625, 3.125, 6.875, 10.625], [60 / 104, 2.837, 7.452, 10.913],
  ].map(([vurus, ...kes]) => ({ vurus, kes: [...kes, SONK], sure: SURE }));
  /** Saati yazan sürprizler videoya girmez */
  const SAATSIZ = { gece: 1, rekor: 1, yil: 1 };
  const DIZI = { gun: 1, seri: 1, ikiniz: 1 };
  /** Videoda yeri olan sahne ve gücü: önce ikisinin de göründüğü, sonra sayısı büyük olan */
  function guc(d, s) {
    const el = d.oyun[0] + d.oyun[1];
    switch (s.t) {
      case 'bugu': return 2;
      case 'ilk': return 1.5;
      case 'surpriz': return SAATSIZ[s.tur] && !(s.tur === 'gece' && s.st === 'R') ? 1.3 : 0; // Renk'te o gecenin saati rakamla yazar
      case 'oyun': return el >= 5 ? 1.1 : 0.4;
      case 'opucuk': return 0.9 + Math.min(0.3, (d.opucuk + d.cicek) / 60);
      case 'agac': return 0.85;
      case 'seri': return 0.3 + Math.min(0.5, d.seri / 20);
      case 'ikiniz': return 0.3 + Math.min(0.45, d.ikiniz / 25);
      case 'gun': return 0.3 + 0.3 * (d.aktif / d.gun.length);
      default: return 0;
    }
  }
  const bizim = (ad) => { const u = darU(ad); return `Bizim ${ad}'${u}m${u}z`; };
  /** o: { ad: adlar görünsün mü, muzik: { vurus, kes: [sahne değişimleri, sn], sure } }. d: hazirla() görmüş ay ya da yıl. Videonun kendi sahne dizisi ve zamanı döner */
  function kur(d, o = {}) {
    const ad = o.ad !== false, x = hesap(d), L = d.sahne, orta = L.filter((s) => guc(d, s) > 0).sort((a, b) => guc(d, b) - guc(d, a)), al = []; let dizi = 0;
    for (const s of orta) { if (al.length === 3) break; if (DIZI[s.t] && dizi++) continue; al.push(s); }
    const bas = L[0], son = L[L.length - 1], sec = [bas, ...L.filter((s) => al.includes(s)), son], f = Object.create(d); let t = 0; f.adsiz = !ad;
    f.sahne = sec.map((s) => {
      const y = { ...s, v_: null, tahmin: 0, sec: null, k: ' ', e: '', gec: 0.02, ara: 0.42, iri: 1.22, kalk: s.st === 'K' ? 30 : 4 };
      if (s.t === 'imza') { y.baslik = [d.yilMi ? d.yil : `${d.ad} ${d.yil}`, ad && `${ADLAR[0]} ve ${ADLAR[1]}`].filter(Boolean).join(', '); } else if (s === bas) { y.gec = -2.2; y.ara = 1.1; y.iri = 1.45; } // ilk kare kapaktır: başlık en baştan durur
      if (s === son) { y.s = s.s; y.adsiz = !ad; }
      else if (s.t === 'imza') y.s = null;
      else if (s === bas) y.s = (d.yilMi ? [`Bizim ${d.yil}`, ad ? `${ADLAR[0]} ve ${ADLAR[1]}` : ''] : [bizim(d.ad), ad ? `${ADLAR[0]} ve ${ADLAR[1]}` : String(d.yil)]).map(duz);
      else y.s = ANSOZ[s.t](d, x, ad).map((q) => duz(q.replace(/\. (?=\S)/, '.\n')));
      return y;
    });
    // Sahneler müziğin vuruşlarında değişir, video müzikle birlikte biter; sahne azsa her biri daha uzun durur
    const n = f.sahne.length, M = o.muzik ?? MUZIK[d.yilMi ? 12 : d.m], yer = [0, ...(n - 1 === M.kes.length ? M.kes : Array.from({ length: n - 1 }, (_, j) => M.kes[Math.round(((j + 1) * M.kes.length) / (n - 1)) - 1])), M.sure];
    const kes = f.sahne.map((s, j) => { const k = TEK[s.t], sn = yer[j + 1] - yer[j], hiz = Math.max(0.85, k.hiz * Math.min(1.12, k.sn / sn)), r = { t0: t, e0: k.e0, sn, hiz }; t += sn;
      // Sahnenin büyük anı (67'nin tamamlanması, çanın çalması) müziğin vuruşuna denk gelir, sonrasına bakacak zaman kalır
      const b = GECIS.vuruslar(f, s)[0]; if (b > k.e0) { const z = Math.max(1, Math.min(Math.round((b - k.e0) / hiz / M.vurus), Math.floor((sn - 0.6) / M.vurus))) * M.vurus; r.e0 = Math.max(0, b - z * hiz); }
      return r;
    });
    return { d: f, kes, sure: t };
  }
  /** t anında hangi sahne, kendi saatinde kaçıncı saniye, kamera nerede */
  function an(v, t) {
    let i = 0; while (i < v.kes.length - 1 && t >= v.kes[i + 1].t0) i++;
    const k = v.kes[i], e = k.e0 + (t - k.t0) * k.hiz, el = {}, u = i ? cl((t - k.t0) / GEC) : 1;
    for (let j = 0; j < i; j++) { const z = v.kes[j]; el[j] = z.e0 + Math.min(t - z.t0, z.sn + GEC) * z.hiz; }
    return { i, e, el, q: u >= 1 ? i : i - 1 + io3(u) * 0.55 + yum(u) * 0.45, T: 2 + t, hiz: k.hiz };
  }
  return { EN, BOY, KARE, PAY, MUZIK, kur, an };
})();

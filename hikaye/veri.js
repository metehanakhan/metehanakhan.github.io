/* Veri köprüsü: uygulamanın verdiği HikayeVeri'den (src/lib/hikaye/tur.ts) sahnelerin okuduğu ay ve yıl nesneleri.
   Hesap burada biter; sahneler yalnız bu nesneleri okur. Hiçbir şey dışarı gitmez */
const VERI = (() => {
  /** Ad: süs işaretleri ve taşan uzunluk atılır; geriye bir şey kalmazsa olduğu gibi bırakılır */
  function adTemiz(s, yedek) { const t = String(s || '').replace(/\s+/g, ' ').trim(); let a = t; try { a = t.replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200b-\u200f\u2060\ufe0e\ufe0f\u20e3]|\p{Regional_Indicator}/gu, '').replace(/\s+/g, ' ').trim(); } catch {} a = a || t || yedek; const h = [...a]; if (h.length <= 18) return a; const ilk = a.split(' ')[0]; return [...ilk].length <= 18 ? ilk : h.slice(0, 17).join('') + '…'; }
  const kisMi = (m) => m === 11 || m < 2;
  function ay(a) {
    const [yil, m1] = a.ay.split('-').map(Number), m = m1 - 1, kis = kisMi(m), bulus = (a.bulusma || []).map((b) => ({ g: b.g, ay: a.ad, gunAd: b.gunAd, kis, saat: b.saat, ad: b.ad, tip: b.tur }));
    return { id: a.ay, m, ad: a.ad, yil, suren: !!a.suren, kis, ilkGun: (new Date(yil, m, 1).getDay() + 6) % 7, gun: a.gun, aktif: a.aktif, ikiniz: a.ikiniz, bugu: a.bugu, opucuk: a.opucuk, cicek: a.cicek, oyun: a.oyun || [0, 0], seri: a.seri ? a.seri.n : 0, seriAra: a.seri ? [a.seri.ilk - 1, a.seri.son - 1] : null, bulus, planlar: planAd(bulus), ilk: a.ilk, acilan: a.acilan, surpriz: a.surpriz || null, doruk: a.doruk || null, saat: a.saat ?? null, agacTop: a.agac || 0, masa: !!a.masa, karsi: ikisiDe(a.yazan && a.yazan.bugu), karsiH: ikisiDe(a.yazan && a.yazan.hediye), yazan: a.yazan, seriOnce: 0, seriDevam: false, rovans: false, onceki: null, gecmis: [] };
  }
  const planAd = (l) => [...new Set(l.map((b) => b.ad))].slice(0, 3);
  const ikisiDe = (w) => !w || (w[0] && w[1]), birles = (L, k) => [0, 1].map((i) => L.some((a) => !a.yazan || a.yazan[k][i]));
  const top = (L, k) => L.reduce((t, a) => t + a[k], 0);
  function yil(y, L) {
    const gun = L.flatMap((a) => a.gun), gunler = L.flatMap((a) => a.gun.map((_, i) => ({ g: i + 1, ay: a.ad, kis: a.kis }))), bugu = top(L, 'bugu'), son = L[L.length - 1]; let seri = 0, seriAra = null, b = -1; gun.forEach((v, i) => { if (!v) { b = -1; return; } if (b < 0) b = i; if (i - b + 1 > seri) { seri = i - b + 1; seriAra = [b, i]; } });
    const bant = []; let t = 0; if (bugu) for (const a of L.slice(0, -1)) { t += a.bugu; if (a.bugu) bant.push(t / bugu); } const bulus = L.flatMap((a) => a.bulus), ilkAy = L.find((a) => a.ilk);
    const d = { id: y, m: son.m, ad: y, yil: Number(y), yilMi: true, suren: L.some((a) => a.suren), kis: false, ilkGun: L[0].ilkGun, gun, gunler, aylar: L, ikiAy: L.length === 2, aktif: top(L, 'aktif'), ikiniz: top(L, 'ikiniz'), bugu, opucuk: top(L, 'opucuk'), cicek: top(L, 'cicek'), cicekKis: L.flatMap((a) => Array(a.cicek).fill(a.kis)), oyun: [0, 1].map((i) => L.reduce((s, a) => s + a.oyun[i], 0)), seri, seriAra, bant: bant.filter((v) => v < 1), bulus, planlar: planAd(bulus), ilk: ilkAy ? ilkAy.ilk : null, acilan: null, surpriz: null, doruk: null, saat: null, agacTop: son.agacTop, karsi: ikisiDe(birles(L, 'bugu')), karsiH: ikisiDe(birles(L, 'hediye')), onceki: null, gecmis: [] };
    // Üç anın içindeki seri, kendi gün sayılarıyla çizilsin
    if (seri >= 5) { const s = gunler[seriAra[1]]; d.ucSeri_ = { et: `${s.g} ${s.ay}`, n: seri, son: s.g }; }
    return d;
  }
  /** Seri ay sınırında kesilmez: her aya, bu ayın serisinden önce biten en uzun seri (seriOnce) ve serinin önceki aydan gelip gelmediği (seriDevam) yazılır */
  function seriGecmisi(aylar) { let kos = 0, en = 0; for (const d of aylar) { const b = d.seriAra ? d.seriAra[0] : -1; d.gun.forEach((v, i) => { if (i === b) { d.seriOnce = en; d.seriDevam = b === 0 && kos > 0; } if (v) kos++; else { en = Math.max(en, kos); kos = 0; } }); } }
  /** v: HikayeVeri → { aylar, yillar } (hepsi kurulmuş) */
  function kur(v) {
    const [k0, k1] = v.kisiler; ADLAR[0] = adTemiz(k0.ad, 'Sen'); ADLAR[1] = adTemiz(k1.ad, 'Sevgilin'); BEDEN[0] = k0.beden; BEDEN[1] = k1.beden; TOHUM.s = v.tohum || 'hohla';
    const aylar = v.aylar.map(ay); aylar.forEach((d, i) => { d.gecmis = aylar.slice(0, i); const o = aylar[i - 1]; if (o && (o.yil * 12 + o.m + 1 === d.yil * 12 + d.m)) { d.onceki = o; d.rovans = o.oyun[0] + o.oyun[1] > 0; } });
    seriGecmisi(aylar);
    const yillar = v.yillar.map((y) => yil(y, aylar.filter((a) => String(a.yil) === y))).filter((d) => d.aylar.length);
    for (const d of [...aylar, ...yillar]) { hikayeKur(d); const u = d.ucSeri_ && d.sahne.R.find((s) => s.t === 'uc'); if (u) { const j = u.uc.findIndex((x) => x[0].replace(/\u00a0/g, ' ') === d.ucSeri_.et); if (j >= 0) d.ucSeri = { ...d.ucSeri_, j }; } }
    return { aylar, yillar };
  }
  return { kur, adTemiz };
})();

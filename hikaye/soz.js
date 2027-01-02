/* global ADLAR, PLAN */
/* exported SON_DUGME, ANSOZ, hikayeKur, kardanMi */
/* Sözler. Sizi sessizce izlemiş bir anlatıcı "siz" diye konuşur. Her anlatım dört satır: kanca, muzip ek, cevap, küçük
   hikâyenin sonu. R: Renk (konuşur gibi), K: Kâğıt (gösterdiği resmi anlatır). Veride olmayan hiçbir şey söylenmez;
   cevabı kayıtta olmayan soru sorulmaz, azalan şey söylenmez.
   Hangi anlatımın seçileceği ayın kendisinden çıkar (anahtar()): aynı ay hep aynı, iki telefonda aynı, art arda iki ayda
   farklı. Her şey telefonda hesaplanır. Sınama: scripts/hikaye-sinama/soz.mjs */

/* ------------------------------------------------------------ Türkçe ekler */
/** Sayının son söylenen kelimesi: 1240 → kırk, 2000 → bin */
const sonSoz = (n) => (n % 10 ? ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'][n % 10] : n % 100 ? ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'][(n % 100) / 10] : n % 1000 ? 'yüz' : n % 1e6 ? 'bin' : n ? 'milyon' : 'sıfır');
/** Yazılışı kalın, söylenişi ince biten adlar: Kemal'e, Hilal'in */
const INCE = /(kemal|cemal|celal|bilal|hilal|nihal|meral|zuhal|ikbal|iclal|şevval|melal|zülal|belal|delal)$/;
/** Ekten önce bakılan: küçük harfe Türkçe çevrilir, sondaki işaret ve boşluk sayılmaz */
const yalin = (s) => { const t = s.toLocaleLowerCase('tr').normalize('NFC').replace(/[^\p{L}]+$/u, ''); return t || 'e'; };
const sonUnlu = (s) => { s = yalin(s).replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u'); return INCE.test(s) ? 'e' : /(resul|rasul)$/.test(s) ? 'ü' : (s.match(/[aeıioöuü]/g) || ['e']).pop(); };
const acikMi_ = (s) => /\p{L}/u.test(s) && /[aeıioöuüâîû]$/.test(yalin(s)), kalinMi = (s) => /[aıou]/.test(sonUnlu(s));
const darU = (s) => ({ a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' })[sonUnlu(s)];
/** Ekler: s okunuş (sayıda sonSoz), y yazılış */
const ekYa = (s) => `${acikMi_(s) ? 'y' : ''}${kalinMi(s) ? 'a' : 'e'}`, ekDa = (s) => `${/[fstkçşhp]$/.test(yalin(s)) ? 't' : 'd'}${kalinMi(s) ? 'a' : 'e'}`, ekDan = (s) => `${ekDa(s)}n`;
const ekNin = (s) => `${acikMi_(s) ? 'n' : ''}${darU(s)}n`, ekI = (s) => `${acikMi_(s) ? 'y' : ''}${darU(s)}`, ekSi = (s) => `${acikMi_(s) ? 's' : ''}${darU(s)}`;
const nin = (s) => `${s}'${ekNin(s)}`, dan = (s) => `${s}'${ekDan(s)}`, yaH = (s) => `${s}'${ekYa(s)}`, da = (s) => `${s}'${ekDa(s)}`, yiAd = (s) => `${s}'${ekI(s)}`;
/** 19'u, 23'ü, 30'u */
const iye = (n) => `${n}'${ekSi(sonSoz(n))}`;
/** 19'unda, 23'ünde */
const nde = (n) => { const e = ekSi(sonSoz(n)); return `${n}'${e}n${/[ıu]$/.test(e) ? 'da' : 'de'}`; };
/** 45'e, 47'ye; 2026'da; 2027'nin */
const ye = (n) => `${n}'${ekYa(sonSoz(n))}`, nda = (n) => `${n}'${ekDa(sonSoz(n))}`, ninS = (n) => `${n}'${ekNin(sonSoz(n))}`;

const SAYI = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on', 'on bir', 'on iki', 'on üç', 'on dört', 'on beş'];
const yz = (n) => SAYI[n] || String(n), Bas = (s) => s[0].toLocaleUpperCase('tr') + s.slice(1);
const sv = (n, a, b) => (n >= b ? 2 : n >= a ? 1 : 0);
/** "sabah dokuz", "gece on bir" */
const saatDilimi = (s) => `${s < 5 ? 'gece' : s < 12 ? 'sabah' : s < 13 ? 'öğlen' : s < 18 ? 'öğleden sonra' : s < 22 ? 'akşam' : 'gece'} ${SAYI[s % 12 || 12]}`;
const noktali = (s) => s.replace(':', '.');

/* ------------------------------------------------------------ hesap */
const AYLAR_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
/** 0 kış, 1 ilkbahar, 2 yaz, 3 sonbahar */
const mevsim = (d) => Math.floor(((d.m + 1) % 12) / 3);
/** Ayın hesapları: söz ve sahnelerin kullandığı her şey */
function hesap(d) {
  const [m, e] = d.oyun || [0, 0], on = m >= e ? 0 : 1, g2 = d.gun.map((v, i) => (v === 2 ? i + 1 : 0)).filter(Boolean);
  return { G: d.gun.length, n: d.aktif, iki: d.ikiniz, g2, kez: Math.round(d.bugu / Math.max(1, d.aktif)), ara: Math.round(d.gun.length / Math.max(1, d.aktif)), pay: d.aktif / d.gun.length, el: m + e, fark: Math.abs(m - e), on: ADLAR[on], arka: ADLAR[1 - on], cok: Math.max(m, e), az: Math.min(m, e), s0: d.seriAra ? d.seriAra[0] + 1 : 0, s1: d.seriAra ? d.seriAra[1] + 1 : 0, liste: g2.length > 1 ? g2.slice(0, -1).join(', ') + ' ve ' + g2[g2.length - 1] : String(g2[0]) };
}
const bitis = (d, x) => `${x.s1} ${yaH(d.ad)}`, basla = (d, x) => `${x.s0} ${dan(d.ad)}`;
/** "8 Kasım'dan 21 Kasım'a": yılda ayı seriAy söyler */
const seriArasi = (d, x) => `${basla(d, x)} ${bitis(d, x)}`;
/** Önceki aydan gelen seri bu ay "başladı" denmez */
const seriYolu = (d, x) => (d.seriDevam ? `${seriArasi(d, x)} kadar hiç kesilmedi.` : `${x.s0} ${da(d.ad)} başladı, ${bitis(d, x)} kadar sürdü.`);
const gunu_ = (d, o) => `${o.g} ${d.ad}`;
/** "20 öpücük, 8 çiçek": olmayan söylenmez */
const opCic = (d, a = '', b = '', yazi = d.opucuk < 10 && d.cicek < 10) => { const s = yazi ? yz : String; return Bas([d.opucuk ? `${s(d.opucuk)} öpücük${a}` : '', d.cicek ? `${s(d.cicek)} çiçek${b}` : ''].filter(Boolean).join(', ')); };

/**
 * Anlatım sırası: ay ilerledikçe bir kayar, her yıl bir fazla kayar; böylece art arda iki ay da, gelecek yılın aynı ayı da
 * başka anlatılır. Havuzlar en az üç anlatımlıdır (yıl dönümünde iki kaydığı için ikiyle olmaz).
 */
const anahtar = (d) => { if (d.yilMi) return +d.yil - 2026; const q = (d.yil - 2026) * 12 + d.m - 10; return q + Math.floor(q / 12); };
const sec = (l, q) => l[((q % l.length) + l.length) % l.length];
/** Ayın kimliğinden küçük bir sayı; sıralı değil dağınık */
const dagit = (d) => { let h = 7; for (const c of d.id) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };

/* ------------------------------------------------------------ anlatımlar */
/** Kışın oyun iki kardan adamdır; eller çoksa kar yetmez, uçurtma uçar. Söz, resim ve geçiş aynı ölçüye bakar */
const kardanMi = (d) => d.kis && Math.max(...d.oyun) <= 5;
/** Onun sözü: hikâyedeki ilk büyük sayının önünde */
const SAY = ['Siz saymış mıydınız?', 'Biz sizin yerinize saydık.'];
const gunSonu = (x) => (x.n === x.G ? 'Tek boş göz kalmadı.' : x.pay >= 0.85 ? 'Neredeyse her gün, aranızdan biri cama uğradı.' : x.pay > 0.5 ? 'Karanlık gözler azınlıkta kaldı.' : x.ara >= 2 && x.n > 3 ? `Aşağı yukarı ${yz(x.ara)} günde bir, aranızdan biri cama uğradı.` : 'Işık yananlar yerinde duruyor.');
const onde = (x) => (x.fark ? `${x.on} ${yz(x.fark)} el önde.` : 'Berabere.');
const ilkGunu = (d) => `${gunu_(d, d.ilk)}, bir ${d.ilk.gunAd.toLocaleLowerCase('tr')} günü.`;
const ilkSonu = (d) => { const a = ADLAR[d.ilk.kim]; return d.ilk.ikiniz ? `O gün ikiniz de yazdınız. Önce ${a} hohladı.` : `İlk nefes ${dan(a)}.`; };
const agacT = (d) => d.agacTop;
/** Ağaçta bu ay açan yapraklar; ilk ayda hepsi bu ayındır */
const agacYeni = (d) => (agacT(d) > d.bugu && d.bugu ? `${Bas(yz(d.bugu))} tanesi bu ay açtı.` : 'Camdaki her buğuya bir yaprak.');

const hepsini = (d) => (d.karsiH === false ? 'Hepsi cama bırakılmış.' : 'Hepsini birbirinize bıraktınız.');

const SOZ = {
  R: {
    gun: [
      (d, x) => ['Bir pencere düşünün, her gözü bir gün.', x.n === 1 ? 'Hangisine hohladınız dersiniz?' : 'Hangilerine hohladınız dersiniz?', x.pay < 0.25 ? `Bu ay ${yz(x.n)} gün yazdınız.` : `${x.G} günün ${nde(x.n)} cama yazdınız.`, gunSonu(x)],
      (d, x) => ['Takvimi ışığa tuttuk.', 'Bazı günler buğuluydu. Kaç tane dersiniz?', `${Bas(yz(x.n))} gün cama yazdınız.`, 'Işık yanan her göz, aranızdan birinin hohladığı bir gün.'],
      (d, x) => [`${nin(d.ad)} ${x.G} gözü var.`, 'Kaçı buğulandı dersiniz?', `${Bas(yz(x.n))} göz, ${yz(x.n)} gün.`, x.n === 1 ? 'İçinde parmak izi duruyor.' : 'Hepsinin içinde bir parmak izi duruyor.'],
      (d, x) => ['Günler sırayla önünüzden geçti.', 'Biz cama bakıyorduk.', x.pay < 0.25 ? `${Bas(yz(x.n))} gün cama yazdınız.` : `${x.G} günün ${nde(x.n)} cama yazdınız.`, gunSonu(x)],
    ],
    seri: [
      (d, x) => [...[['Kısa ama boşluksuz bir yer var.', 'Az kalsın gözden kaçıyordu.'], ['Şurada hiç boşluk yok.', 'Takvime iki kez baktık.'], ['Bir yerde hiç durmadınız.', 'Biz bir gün ara verirsiniz sandık.']][sv(d.seri, 5, 10)], d.seri >= 10 ? `Vermediniz. ${d.seri} gün üst üste.` : `${Bas(yz(d.seri))} gün üst üste yazdınız.`, `${seriArasi(d, x)} kadar, her gün cama bir şey yazıldı.`],
      (d, x) => ['Bir ip gerdik, her güne bir ampul.', 'Hangi aralık hiç sönmedi dersiniz?', `${seriArasi(d, x)}.`, `${Bas(yz(d.seri))} gün üst üste yazdınız.`],
      (d, x) => ['En uzun nefesiniz hangisiydi?', 'Takvimden bulduk.', `${Bas(yz(d.seri))} gün, hiç ara vermeden.`, seriYolu(d, x)],
      (d, x) => ['Ampuller sırayla yandı.', 'Araya bir karanlık girer sandık.', `Girmedi. ${Bas(yz(d.seri))} gün peş peşe.`, `${seriArasi(d, x)} kadar cam her gün buğulandı.`],
    ],
    ikiniz: [
      (d, x) => x.iki < 5 ? [x.iki === 1 ? 'Bir gün başkaydı.' : `${Bas(yz(x.iki))} gün başkaydı.`, 'Sebebini siz biliyorsunuz.', `${x.liste} ${d.ad}.`, x.iki === 1 ? 'İki ip, ikiniz. Kalp aynı güne denk geldiğiniz yer.' : 'İki ip, ikiniz. Kalpler aynı güne denk geldiğiniz yer.'] : ['Peki aynı gün, ikiniz birden?', 'En çok burayı merak ettik.', `${Bas(yz(x.iki))} günde cama ikiniz de yazdınız.`, x.iki < 10 ? 'İki ip, ikiniz. Kalpler aynı güne denk geldiğiniz yer.' : `Yazılan ${x.n} günün ${iye(x.iki)}. Kalpler buluştuğunuz yer.`],
      (d, x) => ['İki ip çektik, her birinize bir tane.', 'Kaç yerde birleşti dersiniz?', `${Bas(yz(x.iki))} günde.`, x.iki === 1 ? 'O gün cama ikiniz de yazdınız.' : 'O günler cama ikiniz de yazdınız. Kalpler düğüm yerleri.'],
      (d, x) => ['Bazen biriniz yazar, öbürünüz okur.', 'Bazen de ikiniz birden yazarsınız.', `Bu ay ${yz(x.iki)} gün öyle oldu.`, x.iki < 5 ? `${x.liste} ${d.ad}. İki ip orada birbirine değiyor.` : 'İki ip o günlerde birbirine değiyor.'],
      (d, x) => ['Aynı gün, aynı cam, iki el yazısı.', 'Bu kaç gün oldu dersiniz?', `${Bas(yz(x.iki))} gün.`, x.iki === 1 ? 'O gün ikiniz de yazdınız. Kalbi oraya astık.' : 'O günler ikiniz de yazdınız. Her birine bir kalp astık.'],
    ],
    bugu: [
      (d, x) => [...SAY, `Telefonun camına ${d.bugu} kez hohladınız.`, d.bugu < 30 ? (d.karsi === false ? 'Her oluk bir buğu. Az ama her biri yerinde.' : 'Her oluk bir buğu. Az ama hepsi birbirinize.') : x.kez < 3 ? 'Her biri bu plakta bir oluk. Yan yana gelince bir şarkı kadar yer tuttular.' : `Her oluk bir buğu. Yazdığınız güne ${yz(x.kez)} tane düşüyor.`],
      (d) => ['Bu plağı siz doldurdunuz.', 'Kaç oluğu var dersiniz?', `${d.bugu} oluk, ${d.bugu} buğu.`, 'Telefonun camına her hohladığınızda bir tane eklendi.'],
      (d) => [...SAY, `Bu ay cama ${d.bugu} kez hohladınız.`, dorukSozu(d) || 'Her biri plakta bir oluk. Dönerken hepsi bir kez geçiyor.'],
      (d) => ['Camınız bu ay kaç kez buğulandı?', 'Telefon saymaz, biz saydık.', `Tam ${d.bugu} kez.`, saatSozu(d) || 'Yazıp sildikleriniz de bu plakta, yazıp bıraktıklarınız da.'],
      (d) => [...SAY, `${Bas(da(d.ad))} ${d.bugu} kez hohladınız.`, saatSozu(d) || dorukSozu(d) || (d.karsi === false ? 'Her oluk bir buğu. Plak bu yüzden sıcak.' : 'Hepsi birbirinize. Plak bu yüzden sıcak.')],
    ],
    opucuk: [
      (d) => d.opucuk + d.cicek < 8 ? ['Bazen yazmak yerine bunu bıraktınız.', 'Az yer tutuyorlar.', `${opCic(d)}.`, 'Hangisinin ne günü geldiğini siz biliyorsunuz.'] : ['Bir de yazıya dökmedikleriniz var.', 'Onları da saydık.', `${opCic(d)}.`, 'Hepsi bu kemerde. Hiçbirinin açıklamaya ihtiyacı yoktu.'],
      (d) => ['Bazı günler kelime aramadınız.', 'Onun yerine bunları bıraktınız.', `${opCic(d)}.`, 'Tek harf yok, yine de anlaşılıyor.'],
      (d) => ['Bu kemeri kim ördü dersiniz?', 'Tuğlası yok, harcı yok.', `${opCic(d)}.`, 'Siz bıraktınız, biz yalnız dizdik.'],
      (d) => ['Yazmadan da konuşulur.', 'Camda kanıtı var.', `${opCic(d)}.`, d.karsiH === false ? 'Cama bırakıldılar. Kemer oradan çıktı.' : 'Birbirinize bıraktınız. Kemer oradan çıktı.'],
    ],
    oyun: [
      (d, x) => x.el >= 40 ? ['Gelelim şu oyun meselesine.', `${x.el} el. Burada ciddi bir iş dönüyor.`, onde(x), x.fark ? `${Bas(yz(x.fark))} el için kimse küsmez. Ama kimse unutmaz da.` : `${x.el} el oynanıp eşit kalınır mı? Kalınmış.`] : x.el >= 10 ? ['Oyunda işler kızışmış.', `${x.el} el oynadınız.`, onde(x), x.fark ? (x.fark < 8 ? `${Bas(yz(x.fark))} el, kapanmayacak bir ara değil.` : 'Ara biraz açıldı. Oyun hâlâ masada.') : `${x.el} elden sonra eşit kalmak kolay değil.`] : [d.rovans && d.onceki ? `${dan(d.onceki.ad)} kalan bir hesap vardı.` : 'Oyuna da vakit ayırdınız.', d.rovans ? `Bu kez ${yz(x.el)} el oynadınız.` : `${Bas(yz(x.el))} el, sakin bir masa.`, onde(x), x.fark ? `${x.arka} ${yz(x.fark)} el alsa eşitsiniz.` : 'Bir el daha oynansa belli olacaktı.'],
      (d, x) => ['İki balon havalandı.', `İçlerinde siz varsınız. ${Bas(yz(x.el))} el oynadınız.`, onde(x), x.fark ? `${nin(x.on)} balonu ${x.fark < 8 ? 'biraz' : 'epey'} yukarıda. Rüzgâr dönebilir.` : 'İkisi de aynı yükseklikte. Kimse aşağı bakmıyor.'],
      (d, x) => ['Şu skor konusunu açalım.', `${Bas(yz(x.el))} el oynanmış, not aldık.`, onde(x), x.fark ? 'İtirazı olan rövanş isteyebilir.' : 'Bu işi bir rövanş çözer.'],
      (d, x) => ['Oyunda şakanız yokmuş.', `${Bas(yz(x.el))} el saydık.`, onde(x), x.fark ? (x.fark < 6 ? `${Bas(yz(x.fark))} el bir akşamda kapanır. Ya da açılır.` : `${x.arka} için güzel bir geri dönüş hikâyesi olur.`) : 'Berabere bitti demeyelim, sürüyor diyelim.'],
    ],
    ilk: [
      (d) => ['İlk buğu hangi gündü?', 'Hatırlamıyorsanız cama bakın.', ilkGunu(d), ilkSonu(d)],
      (d) => ['Cam tertemizdi.', 'Sonra biriniz yaklaştı ve hohladı.', ilkGunu(d), ilkSonu(d)],
      (d) => ['Her hikâyenin bir ilk nefesi var.', 'Sizinki hangi gündü dersiniz?', ilkGunu(d), ilkSonu(d)],
    ],
    agac: [
      (d) => agacT(d) > d.bugu && d.onceki ? [`${da(d.onceki.ad)}ki ağaç yerinde duruyor.`, d.kis ? 'Kışın boş mu durdu dersiniz?' : 'Boş mu durdu dersiniz?', `Durmadı. ${agacT(d)} yaprak oldu.`, `Son ${iye(d.bugu)} bu ay açtı, her buğuya bir tane.`] : ['Siz yazarken arkada bir şey büyüyordu.', 'Fark etmemiş olabilirsiniz.', `Ağacınız ${d.bugu} yaprak açtı.`, 'Camdaki her buğuya bir yaprak.'],
      (d) => ['Ağacınızın yapraklarını saydık.', 'Birkaç kez karıştırdık, baştan aldık.', `${agacT(d)} yaprak.`, agacYeni(d)],
      (d) => ['Buğu silinince nereye gider?', 'Biz nereye gittiğini biliyoruz.', `Ağacınıza. ${agacT(d)} yaprak oldu.`, 'Cama her hohladığınızda bir yaprak açıyor.'],
      (d) => ['Ağacın dalları biraz daha dolmuş.', ['Soğuk ona işlememiş.', 'Bahar ona da uğramış.', 'Gölgesine iki kişi sığar.', 'Sonbaharı hiç umursamamış.'][mevsim(d)], `${agacT(d)} yaprağı var.`, agacYeni(d)],
    ],
    sir: [
      (d) => ['Bir şey daha var.', 'Bir zarf, mührü açılmış.', `${d.acilan.g} ${da(d.ad)} bir mektup yerine ulaştı.`, 'İçini okumadık. Bize yazılmamıştı.'],
      (d) => ['Bir zarf vaktini bekledi.', 'Mührü hangi gün açıldı dersiniz?', `${d.acilan.g} ${da(d.ad)}.`, 'Zarfa kadar geldik, içine bakmadık.'],
      (d) => ['Az kalsın bunu atlıyorduk.', 'Masada açılmış bir mektup duruyor.', `Mühür ${d.acilan.g} ${da(d.ad)} açıldı.`, 'Ne yazdığını siz biliyorsunuz. Öyle de kalsın.'],
    ],
  },
  K: {
    gun: [
      (d, x) => x.pay < 0.25 ? ['Kasaba erkenden uyumuş.', x.n < 4 ? 'Ama bir iki pencerede ışık var.' : 'Ama birkaç pencerede ışık var.', `${Bas(yz(x.n))} pencere yanıyor.`, x.n === 1 ? 'Cama yazdığınız gün.' : 'Her biri, cama yazdığınız bir gün.'] : d.kis ? ['Kar yağıyor, kasaba uyuyor.', 'Ama bazı pencerelerde ışık var.', `${Bas(yz(x.n))} pencere açık kalmış.`, `Her biri, cama yazdığınız bir ${d.ad} günü.`] : ['Kasabada akşam oldu.', 'Işıkları saymaya başladık.', `${Bas(yz(x.n))} pencere yanıyor.`, `${x.n === x.G ? 'Karanlık kalan yok. ' : x.pay >= 0.55 ? 'Karanlık olanlar azınlıkta. ' : ''}Her ışık, cama yazdığınız bir gün.`],
      (d, x) => ['Bu kasabanın her evi bir gün.', 'Hangilerinde ışık var dersiniz?', x.n === 1 ? 'Bir evde.' : `${Bas(yz(x.n))} evde.`, x.n === 1 ? 'O gün cama yazdınız.' : 'O günler cama yazdınız. Işıklar o yüzden yanıyor.'],
      (d, x) => [['Bacalar tütüyor, sokaklar boş.', 'Akşam serin, kapılar kapanmış.', 'Sıcak bir akşam, kimse uyumamış.', 'Yapraklar sararmış, sokaklar sessiz.'][mevsim(d)], 'Biz pencerelere bakıyoruz.', `${Bas(yz(x.n))} tanesinde ışık var.`, x.n === 1 ? 'O gün cama bir şey yazdınız.' : 'Her ışığın arkasında cama yazdığınız bir gün.'],
      (d, x) => ['Gece bekçisi olsanız ne görürdünüz?', `${x.G} ev, ${x.G} gün.`, `${Bas(yz(x.n))} pencerede ışık.`, x.n === 1 ? 'Cama yazdığınız gün.' : 'Cama yazdığınız günler. Söndürmeye kıyamadık.'],
    ],
    seri: [
      (d, x) => d.seri >= 10 ? ['Bir sokak var, ışığı hiç sönmemiş.', 'Dönüp dönüp baktık.', `${Bas(yz(d.seri))} pencere, peş peşe.`, `${seriArasi(d, x)} kadar cama her gün yazdınız.`] : d.seri >= 5 ? ['Şu pencereler sırayla yanmış.', 'Arada karanlık yok.', `${Bas(yz(d.seri))} gün üst üste yazdınız.`, `${seriArasi(d, x)} kadar biri hep açık kaldı.`] : ['Yan yana yanmış birkaç pencere var.', 'Arası hiç kararmamış.', `${Bas(yz(d.seri))} gün üst üste yazdınız.`, `${seriArasi(d, x)}, ışık elden ele geçmiş.`],
      (d, x) => ['Bir ışık yola çıkmış.', 'Kaç eve uğradı dersiniz?', `${Bas(yz(d.seri))} eve, hiç atlamadan.`, `${seriArasi(d, x)} kadar her gün yazdınız.`],
      (d, x) => ['Komşular birbirine ışık vermiş.', 'Uzaktan bakınca tek çizgi.', `${Bas(yz(d.seri))} gün üst üste yazdınız.`, seriYolu(d, x)],
      (d, x) => ['Sokağın bir ucunda ilk ışık yandı.', 'Öbür uca kadar hiç kesilmedi.', `${Bas(yz(d.seri))} pencere, ${yz(d.seri)} gün.`, `${seriArasi(d, x)} kadar cama her gün bir şey yazıldı.`],
    ],
    ikiniz: [
      (d, x) => ['Bazı pencerelerde iki kişi var.', 'Yakından bakın, gölgeleri belli.', x.iki < 5 ? `${x.liste} ${d.ad}.` : `${Bas(yz(x.iki))} pencere daha parlak.`, x.iki === 1 ? 'Cama aynı gün ikiniz de yazdınız. Işık bu yüzden daha parlak.' : 'O günler cama ikiniz de yazdınız.'],
      (d, x) => ['Perdede iki gölge gördük.', x.iki === 1 ? 'Bir evde.' : 'Bir evde değil. Kaç evde dersiniz?', `${Bas(yz(x.iki))} pencere, ikişer gölge.`, x.iki === 1 ? 'O gün cama ikiniz de yazdınız.' : 'O günler cama ikiniz de yazdınız.'],
      (d, x) => ['Kimi ışık tek kişilik.', 'Kimi iki kişilik.', `Bu ay ${yz(x.iki)} tanesi iki kişilikti.`, x.iki < 5 ? `${x.liste} ${d.ad}. Cama ikiniz de yazdınız.` : 'O günler cama ikiniz de yazdınız. Uzaktan seçiliyor.'],
      (d, x) => ['Aynı pencerede iki kişi oturmuş.', 'Takvime baktık, doğru.', `${Bas(yz(x.iki))} gün, ikiniz birden.`, 'Aynı gün, aynı cama yazdınız.'],
    ],
    bugu: [
      (d) => [...SAY, `Gökte ${d.bugu} yıldız var.`, d.bugu < 30 ? 'Her biri, telefonun camına bıraktığınız bir buğu.' : d.bugu < 80 ? 'Hepsi camdaki buğularınız. Hangisi kimin, siz bilirsiniz.' : 'Her biri, telefonun camına bıraktığınız bir buğu. Gök biraz kalabalık.'],
      (d) => ['Başınızı kaldırın.', 'Kaç yıldız görüyorsunuz?', `Biz ${d.bugu} saydık.`, 'Cama her hohladığınızda biri yandı.'],
      (d) => [...SAY, `${d.bugu} yıldız, ${d.bugu} buğu.`, dorukSozu(d) || 'Camdan silindiler ama buradan silinmediler.'],
      (d) => ['Bu gökyüzünü başka yerde göremezsiniz.', 'Haritası yok, çünkü siz yaptınız.', `${d.bugu} yıldızı var.`, saatSozu(d) || 'Her biri telefonun camına bıraktığınız bir buğu.'],
      (d) => [...SAY, `${Bas(nin(d.ad))} göğünde ${d.bugu} yıldız var.`, saatSozu(d) || dorukSozu(d) || 'Hepsi camdaki buğularınız.'],
    ],
    opucuk: [
      (d) => d.kis && d.cicek ? ['Karda çiçek açmaz derler.', 'Biz de öyle bilirdik.', d.opucuk ? `${Bas(yz(d.cicek))} çiçek açmış, ${yz(d.opucuk)} öpücük asılı.` : `${Bas(yz(d.cicek))} çiçek açmış.`, 'Kış bu bahçede biraz yumuşak geçmiş.'] : ['Bahçede bir şey kıpırdıyor.', 'Yaprak değil onlar.', `${opCic(d, ' asılı', ' açmış')}.`, hepsini(d)],
      (d) => d.opucuk ? ['İplerde sallananları gördünüz mü?', 'Çamaşır değil onlar.', `${opCic(d)}.`, hepsini(d)] : ['Bahçeyi kim ekti dersiniz?', 'Tohum da almamışsınız.', `${opCic(d)}.`, hepsini(d)],
      (d) => ['Bu bahçenin kapısı hep açık kalmış.', ['Kar bile girmeye çekinmiş.', 'Bahar önce buraya gelmiş.', 'Yaz en çok buraya yakışmış.', 'Sonbahar bu bahçeyi atlamış.'][mevsim(d)], `${opCic(d)}.`, 'Yazmak yerine bunları bıraktınız.'],
      (d) => ['Rüzgâr bir şeyleri sallıyor.', 'Yaklaşıp baktık.', `${opCic(d, ' asılı', ' açmış')}.`, 'Kimden kime olduğunu siz biliyorsunuz.'],
    ],
    oyun: [
      (d, x) => kardanMi(d) ? ['Bahçede iki kardan adam var.', 'Her el bir kartopu.', x.fark ? `${nin(x.on)}ki ${yz(x.fark)} top daha uzun.` : 'Boyları aynı.', x.fark ? `Kar duruyor. ${x.arka} ${yz(x.fark)} top koysa eşitsiniz.` : 'Bir top daha koyan öne geçer.'] : ['Uçurtma havası.', `İki ip, ${yz(x.el)} el.`, x.fark ? `${nin(x.on)} uçurtması ${yz(x.fark)} el yukarıda.` : 'İkisi de aynı yükseklikte.', x.fark ? `${nin(x.arka)}ki hemen altında. Rüzgâr daha dinmedi.` : 'İki ip de gergin, kimse bırakmıyor.'],
      (d, x) => kardanMi(d) ? ['Kar toplanmış, iş ciddileşmiş.', `${Bas(yz(x.el))} el, ${yz(x.el)} kartopu.`, x.fark ? `${nin(x.on)}ki ${yz(x.fark)} top önde.` : 'İki kardan adam göz göze.', x.fark ? 'Havuç burunlar eşit, boylar değil.' : 'Boyları aynı. Kimse erimeye niyetli değil.'] : ['Hafif bir rüzgâr çıktı.', `İki uçurtma, ${yz(x.el)} el.`, x.fark ? `${nin(x.on)} uçurtması yukarıda.` : 'İkisi de aynı yükseklikte.', x.fark ? (x.fark < 8 ? `${Bas(yz(x.fark))} el, bir esintiye bakar.` : `${Bas(yz(x.fark))} el fark var, rüzgâr da.`) : 'Bir el daha oynansa belli olacaktı.'],
      (d, x) => kardanMi(d) ? ['İki kardan adam yan yana.', `Her elde biri uzadı. ${Bas(yz(x.el))} el.`, x.fark ? `${x.on} ${yz(x.fark)} el önde.` : 'Tam berabere.', x.fark ? 'Öbürü de az değil. Kar bol.' : 'Kim önce kartopu bulursa.'] : ['İki uçurtma aynı göğe çıkmış.', `İpleri tutan sizsiniz. ${Bas(yz(x.el))} el oynadınız.`, x.fark ? `${x.on} ${yz(x.fark)} el önde.` : 'Tam berabere.', x.fark ? 'İp uzun, gök geniş. Daha oynanır.' : 'İpler dolaşmadan bir el daha oynanır.'],
    ],
    ilk: [
      (d) => ['Önce bütün pencereler karanlıktı.', 'İlk ışık hangi gün yandı dersiniz?', ilkGunu(d), ilkSonu(d)],
      (d) => ['Kasaba daha yeni kurulmuştu.', 'Bir pencerede bir kıpırtı oldu.', ilkGunu(d), ilkSonu(d)],
      (d) => ['Gökte hiç yıldız yoktu.', 'İlkini kim yaktı dersiniz?', `${ADLAR[d.ilk.kim]}, ${gunu_(d, d.ilk)}.`, d.ilk.ikiniz ? 'Aynı gün ikincisi de yandı.' : `Bir ${d.ilk.gunAd.toLocaleLowerCase('tr')} günüydü.`],
    ],
    agac: [
      (d) => agacT(d) > d.bugu && d.onceki ? [d.kis ? 'Ağacınız kar altında.' : 'Ağacınız tepede duruyor.', 'Dallarına yakından bakın.', `${Bas(yz(d.bugu))} yeni yaprak${d.kis ? ', karın içinden çıkmış' : ' açmış'}.`, `Öncekilerin ${iye(agacT(d) - d.bugu)} de hâlâ dalında.`] : ['Tepenin üstünde bir şey büyüyor.', 'Önce bir dal, sonra yapraklar.', `${d.bugu} yaprağı var.`, 'Her buğunuzda biri açtı.'],
      (d) => ['Kasabanın tepesinde bir ağaç var.', 'Kaç yaprağı var dersiniz?', `Tam ${agacT(d)}.`, agacYeni(d)],
      (d) => ['Rüzgâr esti, yapraklar yerinde.', 'Bir daha saydık, emin olmak için.', `${agacT(d)} yaprak.`, 'Cama her hohladığınızda bir tane açtı.'],
      (d) => [['Kar en güzel bu ağaca yağmış.', 'Tepedeki ağaç baharı duymuş.', 'Tepedeki ağacın gölgesi uzamış.', 'Tepedeki ağaç sonbahara aldırmamış.'][mevsim(d)], 'Kimse sulamadı. Siz hohladınız.', `${agacT(d)} yaprağı var.`, agacYeni(d)],
    ],
    sir: [
      (d) => ['Bir şey daha var.', 'Kapının önünde bir zarf duruyor.', `${d.acilan.g} ${da(d.ad)} bir mektup yerine ulaştı.`, 'Mührü açık. İçini okumadık, bize yazılmamıştı.'],
      (d) => ['Eşikte bir zarf bulduk.', 'Mührü hangi gün çözüldü dersiniz?', `${d.acilan.g} ${da(d.ad)}.`, 'Kapattık, yerine koyduk. İçi sizin.'],
      (d) => ['Postacı bu kapıya uğramış.', 'Zarfın mührü açılmış.', `Mektup ${d.acilan.g} ${da(d.ad)} açıldı.`, 'Ne yazdığını bir siz biliyorsunuz.'],
    ],
  },
};
/** Bir aydan öbürüne; iki ayda bir gelir (sahneSec). Görünümden bağımsız: iki resimde de eski ayın ışığı yenisine geçer */
const GELIS = [
  (p, a) => [`${p.ad} gitti.`, 'Işığını açık bıraktı.', `Sonra ${a.ad} geldi.`, 'Sessizce, bir gece yarısı.'],
  (p, a) => [`${p.ad} ${mevsim(p) === 2 ? 'şapkasını' : 'paltosunu'} aldı, çıktı.`, 'Kapıyı çarpmadı.', `${a.ad} eşikte bekliyordu.`, ['Omuzlarında biraz soğuk vardı.', 'Ceplerinde biraz bahar vardı.', 'Yanında uzun akşamlar getirdi.', 'Ayağına birkaç yaprak takılmıştı.'][mevsim(a)]],
  (p, a) => [`Bir gece yarısı ${p.ad} bitti.`, 'Kimse ışığı kapatmadı.', `${a.ad} kaldığınız yerden başladı.`, 'Takvimde yeni bir yaprak, camda yeni bir yer.'],
  (p, a) => [`${p.ad} yerini topladı.`, 'Giderken dönüp bir kez baktı.', `${a.ad} içeri girdi.`, 'Cam temizdi. Çok sürmedi.'],
];
/** Ayın sürprizi: kanca ne geleceğini söylemez. Alanlar: lib/hikaye/tur.ts HikayeSurpriz */
const SURPRIZ = (() => {
  const an = (d, s) => `${gunu_(d, s)}, saat ${noktali(s.saat)}.`, gunde = (d, s) => `${s.g} ${da(d.ad)}`;
  const dk = 'İkiniz de aynı dakikada cama hohladınız.', op = 'İkiniz de aynı dakikada öpücük bıraktınız.', re = 'O güne kadarki en kalabalık gününüzdü.';
  const ge = (s) => `Gece yarısı geçti, siz sürdürdünüz. Sonuncusu saat ${noktali(s.saat)}.`, sa = 'O saatte cama bir şey yazıldı. Kimin yazdığını siz biliyorsunuz.';
  const yi = (s) => `O gün yine cama yazdınız. ${s.n === 1 ? 'Tam bir yıl sonra.' : `Tam ${yz(s.n)} yıl sonra.`}`, yS = (d, s) => `${gunu_(d, s)}, ilk buğunuzun günü.`;
  return {
    R: {
      dakika: [(d, s) => ['Bunu söylesek mi diye düşündük.', 'Tesadüf demek içimizden gelmedi.', an(d, s), dk], (d, s) => ['Saatlere bakarken durduk.', 'Bir dakika iki kez geçiyordu.', an(d, s), dk], (d, s) => ['Durun, burada bir şey var.', 'İki nefes üst üste gelmiş.', an(d, s), dk]],
      opucuk: [(d, s) => ['Bunu planlasanız olmazdı.', 'Ama oldu.', an(d, s), op], (d, s) => ['İki kalp havada çarpışmış.', 'Kaza yerini bulduk.', an(d, s), op], (d, s) => ['Kim önce davrandı dersiniz?', 'Ona biz de karar veremedik.', an(d, s), op]],
      gece: [(d, s) => ['Bir gece cam hiç kurumadı.', 'Saate baktık, sonra bir daha baktık.', `${gunu_(d, s)} gecesi, ${yz(s.n)} buğu.`, ge(s)], (d, s) => ['Takvim döndü, siz fark etmediniz.', 'Hangi geceydi dersiniz?', `${gunde(d, s)} başladı, ertesi gün bitti.`, `${Bas(yz(s.n))} buğu. Sonuncusu saat ${noktali(s.saat)}.`], (d, s) => ['O gece yastıklar beklemiş.', 'Cam bırakmamış.', `${gunu_(d, s)} gecesi, ${yz(s.n)} buğu.`, ge(s)]],
      rekor: [(d, s) => ['Bir gün diğerlerine hiç benzemiyordu.', 'Cam neredeyse yetişemedi.', `${gunde(d, s)} ${s.n} kez hohladınız.`, re], (d, s) => ['Bir günün buğusu taşmış.', 'Hangisi dersiniz?', `${gunu_(d, s)}, ${s.gunAd.toLocaleLowerCase('tr')}. Tam ${s.n} buğu.`, re], (d, s) => ['Burada iğne bir an takıldı.', 'Oluklar sıkışmış, sebebini bulduk.', `${gunde(d, s)} ${s.n} kez hohladınız.`, re]],
      safak: [(d, s) => ['Herkes uyurken bir cam buğulandı.', 'Saati görünce biz de şaşırdık.', an(d, s), sa], (d, s) => ['Bir buğu hepsinden erken kalkmış.', 'Çaydan bile önce.', an(d, s), sa], (d, s) => ['Şehir daha sessizdi.', 'Bir telefonun ışığı yandı.', an(d, s), sa]],
      yil: [(d, s) => [s.n === 1 ? 'Takvim bir yerden ikinci kez geçti.' : 'Takvim yine aynı yerden geçti.', 'Siz de oradaydınız.', yS(d, s), yi(s)], (d, s) => ['Bu tarihi bir yerden tanıyoruz.', 'İlk sayfayı açıp baktık.', yS(d, s), yi(s)], (d, s) => ['Aynı gün, aynı cam.', 'Hangi gün dersiniz?', yS(d, s), yi(s)]],
    },
    K: {
      dakika: [(d, s) => ['İki yıldız aynı anda kaydı.', 'Gözümüze inanamadık.', an(d, s), dk], (d, s) => ['Kasabanın saati bir an durdu.', 'İki pencere birden yanmıştı.', an(d, s), dk], (d, s) => ['Karşılıklı iki pencere var.', 'Işıkları aynı anda yandı.', an(d, s), dk]],
      opucuk: [(d, s) => ['İki kâğıt kalp yolda karşılaştı.', 'Birbirlerine yol vermediler.', an(d, s), op], (d, s) => ['Gökte iki küçük şey çarpıştı.', d.kis ? 'Kar tanesi değildi.' : 'Kuş değildi.', an(d, s), op], (d, s) => ['İki zarf aynı anda yola çıkmış.', 'Postacı da ne yapacağını bilememiş.', an(d, s), op]],
      gece: [(d, s) => ['Bütün kasaba uyudu, iki pencere kaldı.', 'Ay tepeden indi, onlar sönmedi.', `${gunu_(d, s)} gecesi, ${yz(s.n)} buğu.`, ge(s)], (d, s) => ['Gece yarısı çanı çaldı.', 'İki kişi duymadı.', `${gunde(d, s)} başladı, ertesi gün bitti.`, `${Bas(yz(s.n))} buğu. Sonuncusu saat ${noktali(s.saat)}.`], (d, s) => ['Bekçi bir sokağı iki kez dolaştı.', 'Işıklar hâlâ yanıyordu.', `${gunu_(d, s)} gecesi, ${yz(s.n)} buğu.`, ge(s)]],
      rekor: [(d, s) => ['Bir gece gök yıldıza doydu.', 'Hangisi dersiniz?', `${gunu_(d, s)}, ${s.gunAd.toLocaleLowerCase('tr')}. Tam ${s.n} buğu.`, re], (d, s) => ['Bir evin ışığı bütün sokağa yetti.', 'Kapısındaki tarihe baktık.', `${gunde(d, s)} ${s.n} kez hohladınız.`, re], (d, s) => ['Yıldız yağmuru sandık.', 'Meğer sizmişsiniz.', `${gunde(d, s)} ${s.n} kez hohladınız.`, re]],
      safak: [(d, s) => ['Kasaba uyuyor, horoz bile.', 'Bir pencere çoktan uyanmış.', an(d, s), sa], (d, s) => ['Gökte tek bir yıldız kalmıştı.', 'Tam o sırada bir ışık yandı.', an(d, s), sa], (d, s) => ['Fırından bile önce yanan bir ışık var.', 'Gidip saatine baktık.', an(d, s), sa]],
      yil: [(d, s) => [s.n === 1 ? 'Bir pencere ikinci kez yandı.' : 'Bir pencere yine aynı gün yandı.', `İlki ${s.n === 1 ? 'bir' : yz(s.n)} yıl önceydi.`, yS(d, s), yi(s)], (d, s) => ['Gökteki ilk yıldızı hatırladık.', 'Yine aynı yerdeydi.', yS(d, s), yi(s)], (d, s) => ['Kasabanın kuruluş günü kutlanmış.', 'Davetli listesi iki kişilik.', yS(d, s), yi(s)]],
    },
  };
})();

/* ------------------------------------------------------------ küçük bilgiler: buğu sahnesinin sonuna */
const dorukSozu = (d) => (d.doruk && d.doruk.n >= 5 && d.aktif >= 5 ? `En kalabalık gün ${d.doruk.g} ${d.ad}, tek başına ${yz(d.doruk.n)} buğu.` : '');
const saatSozu = (d) => (d.saat == null ? '' : `En çok da ${saatDilimi(d.saat)} sularında.`);

/* ------------------------------------------------------------ geçmiş: rekor, ilk kez, artış. Azalan söylenmez */
const elToplam = (d) => (d.oyun ? d.oyun[0] + d.oyun[1] : 0), opToplam = (d) => d.opucuk + d.cicek;
/** Karşılaştırmaya yetecek kadar kayıtlı ay */
const yeterli = (d) => d && !d.suren && d.aktif >= 8 && d.bugu >= 12;
const ESIK = [25, 50, 100, 250, 500, 750, 1000, 1500, 2000, 3000, 5000];
/**
 * Sahnenin son satırının yerine geçen cümleler: {t: {g: güç, s: cümle}}; ayda en çok üç tane. "O aya kadar" denir:
 * sonradan rekor kırılsa da o ayın hikâyesi doğru kalır. Arşiv başa kadar inmediyse (ağaç sayılamadıysa) rekor ve ilk denmez.
 */
function gecmisSozu(d, x) {
  const L = {}, H = d.gecmis || [], bastan = d.agacTop > 0 || [...H, d].some((a) => a.ilk), iyi = H.filter(yeterli), q = anahtar(d), P = d.onceki, ekle = (t, g, s) => { if (!L[t] || L[t].g < g) L[t] = { t, g, s }; };
  if (!H.length || d.yilMi) return L;
  const rekor = (f, en) => bastan && yeterli(d) && iyi.length >= 2 && f(d) >= en && H.every((a) => f(a) < f(d));
  const artis = (f, oran, en) => yeterli(d) && yeterli(P) && f(d) >= f(P) * oran && f(d) - f(P) >= en ? f(d) - f(P) : 0;
  const bu = (a) => a.bugu, gu = (a) => a.aktif, se = (a) => a.seri, ik = (a) => a.ikiniz;
  if (rekor(bu, 20)) ekle('bugu', 3, sec(['O aya kadar cama hiç bu kadar hohlamamıştınız.', 'O aya kadarki en buğulu ayınız.', 'Önceki ayların hepsini geçtiniz.'], q));
  else { const f = artis(bu, 1.25, 8); if (f) ekle('bugu', 1, sec([`${dan(P.ad)} ${yz(f)} fazla.`, `${yaH(P.ad)} göre ${yz(f)} buğu daha çok.`], q)); }
  if (rekor(gu, 12)) ekle('gun', 2.5, sec(['O aya kadar hiç bu kadar çok gün yazmamıştınız.', 'O aya kadarki en dolu ayınız.'], q));
  else { const f = artis(gu, 1.15, 3); if (f) ekle('gun', 1, `${dan(P.ad)} ${yz(f)} gün fazla.`); }
  if (rekor(se, 5) && !(d.seriOnce >= d.seri)) ekle('seri', 3, sec(['O güne kadarki en uzun seriniz.', 'Daha önce hiç bu kadar uzun gitmemiştiniz.'], q));
  if (rekor(ik, 6)) ekle('ikiniz', 2.5, sec(['O aya kadar hiç bu kadar sık denk gelmemiştiniz.', 'O aya kadar camda en sık buluştuğunuz ay.'], q));
  if (bastan && opToplam(d) >= 2 && H.every((a) => !opToplam(a))) ekle('opucuk', 3, d.opucuk && d.cicek ? 'Camınıza ilk kez bu ay bırakıldılar.' : d.opucuk ? 'Camınızın ilk öpücükleri bunlar.' : 'Camınızın ilk çiçekleri bunlar.');
  else if (rekor(opToplam, 10)) ekle('opucuk', 2, 'O aya kadar hiç bu kadar çok olmamıştı.');
  const yon = (a) => Math.sign(a.oyun[0] - a.oyun[1]);
  if (bastan && elToplam(d) >= 2 && H.every((a) => !elToplam(a) && !a.masa)) ekle('oyun', 3, 'Masaya ilk kez bu ay oturdunuz.');
  else if (P && P.oyun && x.el >= 6 && elToplam(P) >= 6 && yon(P) && yon(d) && yon(P) !== yon(d)) ekle('oyun', 2.5, `${da(P.ad)} ${x.arka} öndeydi. Sıra değişmiş.`);
  else if (rekor(elToplam, 20)) ekle('oyun', 2, 'O aya kadar en çok oynadığınız ay.');
  const top = d.agacTop || 0, esik = ESIK.filter((e) => e > top - d.bugu && e <= top).pop(), ilk = H.find((a) => a.ilk);
  if (esik) ekle('agac', 2, `Ağaç bu ay ${esik} yaprağı geçti.`); else if (ilk && H.length >= 3 && q % 2 === 0) ekle('agac', 0.5, `En eski yaprak ${ilk.ilk.g} ${da(ilk.ad)} açmıştı.`);
  const gy = H.find((a) => a.m === d.m && a.yil === d.yil - 1); if (gy && yeterli(gy) && yeterli(d) && d.bugu > gy.bugu) ekle('bugu', 2, `Geçen yıl ${da(d.ad)} ${gy.bugu} taneydi.`);
  const S = Object.values(L).sort((a, b) => b.g - a.g || (a.t < b.t ? -1 : 1)).slice(0, 3); return Object.fromEntries(S.map((o) => [o.t, o]));
}

/* ------------------------------------------------------------ yılın kendi cümleleri */
const YILSOZ = (() => {
  const dolu = (d) => (d.aylar || []).filter((a) => a.bugu || a.aktif), enAy = (d, f) => dolu(d).slice().sort((a, b) => f(b) - f(a) || a.m - b.m)[0];
  const bu = (a) => a.bugu;
  /** İki ay varsa ikisini de söyler, çoksa en dolusunu */
  const dagil = (d, birim) => { const L = dolu(d).filter(bu); return L.length === 2 ? `İlk ${iye(L[0].bugu)} ${L[0].ad}, son ${iye(L[1].bugu)} ${L[1].ad}.` : L.length > 2 ? `En çok ${da(enAy(d, bu).ad)}, ${enAy(d, bu).bugu} ${birim}.` : d.karsi === false ? 'Hepsi yerinde duruyor.' : 'Hepsi birbirinize.'; };
  const oran = (x) => (x.pay >= 0.85 ? 'Neredeyse her gün.' : x.pay >= 0.6 ? 'Üç günün ikisi gibi düşünün.' : x.pay >= 0.44 ? 'Neredeyse gün aşırı.' : x.pay >= 0.2 ? `Aşağı yukarı ${yz(x.ara)} günde bir.` : 'Hepsi yerinde duruyor.');
  const ikiO = (x) => { const o = x.iki / x.n; return Math.abs(o - 0.5) < 0.03 ? `Yazdığınız günlerin ${x.iki * 2 === x.n ? 'tam' : 'neredeyse'} yarısı.` : o > 0.5 ? 'Yazdığınız günlerin yarısından çoğu.' : 'Planlasanız bu kadar denk gelmezdi.'; };
  /** Ayları kim aldı */
  const aylarKim = (d, x) => { const L = dolu(d).filter((a) => elToplam(a)); if (L.length === 2 && L.every((a) => a.oyun[0] !== a.oyun[1])) { const k = L.map((a) => ADLAR[a.oyun[0] > a.oyun[1] ? 0 : 1]); return k[0] === k[1] ? `İki ayı da ${k[0]} aldı.` : `${yiAd(L[0].ad)} ${k[0]} aldı, ${yiAd(L[1].ad)} ${k[1]}.`; } return L.length > 2 ? `${Bas(yz(L.length))} ayda ${x.el} el oynadınız.` : `Tam ${x.el} el oynadınız.`; };
  const top = (x, s = 'önde') => (x.fark ? `Toplamda ${x.on} ${yz(x.fark)} el ${s}.` : 'Toplamda berabere.'), farkS = (x) => (x.fark && x.fark < 8 ? `${Bas(yz(x.fark))} el bir akşamda kapanır. Ya da açılır.` : x.fark ? 'Yeni yılda herkes sıfırdan başlar. Kâğıt üstünde.' : 'Bir yıl oynanıp eşit kalınır mı? Kalınmış.');
  const yilYeni = (d) => (d.agacTop > d.bugu ? `Bu yıl ${d.bugu} tane açtı.` : 'Hepsi bu yıl açtı.');
  const opAy = (d) => { const a = enAy(d, opToplam); return dolu(d).length > 2 && a ? `En çok ${da(a.ad)} bıraktınız.` : 'Hepsi bu kemerde. Hiçbirinin açıklamaya ihtiyacı yoktu.'; };
  return {
    R: {
      bugu: [(d) => [...SAY, `${nda(d.yil)} telefonun camına ${d.bugu} kez hohladınız.`, dagil(d, 'kez')], (d) => [...SAY, `Bu yılın plağında ${d.bugu} oluk var.`, `Her biri bir buğu. ${dagil(d, 'kez')}`], (d) => ['Bir yıl bir plağa sığar mı?', 'Sığdı. Oluklarını tek tek saydık.', `${d.bugu} kez hohladınız.`, dagil(d, 'kez')]],
      gun: [(d, x) => ['Bunlar kaç güne yayıldı dersiniz?', `${x.G} göz, ${x.G} gün.`, `${x.G} günün ${nde(x.n)} cama yazdınız.`, oran(x)], (d, x) => ['Yılın bütün günlerini cama dizdik.', 'Kaçı ışıklı dersiniz?', `${x.n} gün cama yazdınız.`, oran(x)], (d, x) => ['Bir yıl kaç kez buğulanır?', `${x.G} güne tek tek baktık.`, `${x.n} gününde cama yazdınız.`, oran(x)]],
      ikiniz: [(d, x) => ['Peki aynı gün, ikiniz birden?', 'Burada ilginç bir şey çıktı.', `${x.n} günün ${nde(x.iki)} ikiniz de yazdınız.`, ikiO(x)], (d, x) => ['İki ip bütün yıl yan yana yürüdü.', 'Kaç yerde birleşti dersiniz?', `${Bas(yz(x.iki))} günde ikiniz de yazdınız.`, ikiO(x)], (d, x) => ['Kaç gün cama iki kişi yazdı?', 'Kalpleri saydık.', `${Bas(yz(x.iki))} gün, ikiniz birden.`, ikiO(x)]],
      oyun: [(d, x) => ['Gelelim yılın hesabına.', aylarKim(d, x), top(x), farkS(x)], (d, x) => ['İki balon bütün yıl havadaydı.', aylarKim(d, x), top(x), farkS(x)], (d, x) => ['Yılın skorunu çıkardık.', aylarKim(d, x), top(x), farkS(x)]],
      opucuk: [(d) => ['Yazıya dökmedikleriniz de birikti.', 'Yılın en sessiz sayısı bu.', `${opCic(d, '', '', 0)}.`, opAy(d)], (d) => ['Bütün yıl kelimesiz bıraktıklarınız.', 'Tek tek dizince kemer oldu.', `${opCic(d, '', '', 0)}.`, opAy(d)], (d) => ['Bu kemer bir yılda örüldü.', 'Ustası siz, kalfası biz.', `${opCic(d, '', '', 0)}.`, opAy(d)]],
      agac: [(d) => ['Siz yazarken arkada bir şey büyüyordu.', 'Fark etmemiş olabilirsiniz.', `Ağacınız ${agacT(d)} yaprak oldu.`, 'Her buğuya bir yaprak.'], (d) => [d.agacTop > d.bugu ? 'Ağaç bir yaş daha aldı.' : 'Bu, ağacınızın ilk yılı.', 'Halkalarını değil, yapraklarını saydık.', `${agacT(d)} yaprağı var.`, yilYeni(d)], (d) => [d.suren ? 'Yıl bitiyor, ağaç yerinde.' : 'Yıl bitti, ağaç yerinde.', 'Dalları dolmuş.', `${agacT(d)} yaprak.`, yilYeni(d)]],
    },
    K: {
      bugu: [(d) => [...SAY, `Bu yılın göğünde ${d.bugu} yıldız var.`, `Hepsi camdaki buğularınız. ${dagil(d, 'yıldız')}`], (d) => [...SAY, `${nda(d.yil)} ${d.bugu} yıldız yaktınız.`, dagil(d, 'yıldız')], (d) => ['Bir yıllık gökyüzüne bakın.', 'Saymaya kalkmayın, biz saydık.', `${d.bugu} yıldız.`, `Her biri bir buğu. ${dagil(d, 'yıldız')}`]],
      gun: [(d, x) => [`Kasaba bu yıl ${x.G} gün gördü.`, 'Işıkları saymaya başladık.', `${Bas(yz(x.n))} pencere yanıyor.`, oran(x)], (d, x) => ['Kasaba bütün yıl burada durdu.', 'Kaç penceresi yandı dersiniz?', `${Bas(yz(x.n))} tanesi.`, `Cama yazdığınız günler. ${oran(x)}`], (d, x) => ['Yılın bütün akşamları yan yana.', 'Işık yananlar cama yazdığınız günler.', `${Bas(yz(x.n))} pencere.`, oran(x)]],
      ikiniz: [(d, x) => ['Bazı pencerelerde iki kişi var.', 'Yakından bakın, gölgeleri belli.', `${Bas(yz(x.iki))} pencere daha parlak.`, `O günler cama ikiniz de yazdınız. ${ikiO(x)}`], (d, x) => ['Perdelerde iki gölge aradık.', 'Bir yıl boyunca kaç kez bulduk dersiniz?', `${Bas(yz(x.iki))} kez.`, `O günler ikiniz de yazdınız. ${ikiO(x)}`], (d, x) => ['İki kişilik ışıkları ayırdık.', 'Uzaktan bile seçiliyorlar.', `${Bas(yz(x.iki))} pencere.`, `O günler cama ikiniz de yazdınız.`]],
      oyun: [(d, x) => [`İki uçurtma, ${x.el} el.`, aylarKim(d, x).replace(/^Tam .*$/, 'İpleri bütün yıl siz tuttunuz.'), top(x, 'yukarıda'), farkS(x)], (d, x) => ['Yılın rüzgârı iki uçurtmaya yetti.', aylarKim(d, x), top(x, 'yukarıda'), farkS(x)], (d, x) => ['Gökte hâlâ iki uçurtma var.', aylarKim(d, x), top(x, 'yukarıda'), farkS(x)]],
      opucuk: [(d) => [dolu(d).length > 1 ? `Bu bahçe ${yz(dolu(d).length)} ay açık kaldı.` : 'Bahçede bir şey kıpırdıyor.', 'Uğrayan bir şey bırakmış.', `${opCic(d, ' asılı', ' açmış', 0)}.`, hepsini(d)], (d) => ['İplerde bir yıl sallanıyor.', 'Hiçbiri düşmemiş.', `${opCic(d, '', '', 0)}.`, hepsini(d)], (d) => ['Bahçede yılın hasadı var.', 'Sepete sığmadı.', `${opCic(d, '', '', 0)}.`, hepsini(d)]],
      agac: [(d) => ['Tepenin üstünde bir şey büyüyor.', 'Önce bir dal, sonra yapraklar.', `Ağacınızın ${agacT(d)} yaprağı var.`, yilYeni(d)], (d) => [d.agacTop > d.bugu ? 'Tepedeki ağaç bir yıl daha gördü.' : 'Bu, tepedeki ağacın ilk yılı.', 'Yapraklarını saydık.', `${agacT(d)} yaprak.`, yilYeni(d)], (d) => ['Bu ağacı kasabada herkes tanır.', 'Kimin diktiği de belli.', `${agacT(d)} yaprağı var.`, 'Cama her hohladığınızda biri açtı.']],
    },
  };
})();
/**
 * Yıldan ayrılan üç an, geri sayımla. İkisi kayıttan: ilk buğu, en uzun seri, sürpriz, en kalabalık gün; birincisi
 * bilerek boş. İki gerçek an çıkmazsa sahne yok.
 */
function ucAn(d) {
  const A = d.aylar || [], L = [];
  const i = A.find((a) => a.ilk); if (i) L.push([`${i.ilk.g} ${i.ad}`, `Cama ilk kez yazdığınız gün.${i.ilk.ikiniz ? ' İkiniz de oradaydınız.' : ''}`]);
  const s = d.seri >= 5 && d.seriAra && d.gunler ? d.gunler[d.seriAra[1]] : null; if (s) L.push([`${s.g} ${s.ay}`, `${Bas(sira_(d.seri))} gün. Hiç ara vermeden geldiğiniz en uzak yer.`]);
  const z = A.filter((a) => a.surpriz && ['dakika', 'gece', 'opucuk'].includes(a.surpriz.tur)), b = z[z.length - 1]; if (b) { const q = b.surpriz; L.push([`${q.g} ${b.ad}`, q.tur === 'gece' ? `Gece yarısını birlikte geçtiniz. ${Bas(yz(q.n))} buğu.` : q.tur === 'dakika' ? `Saat ${noktali(q.saat)}. İkiniz aynı dakikada hohladınız.` : `Saat ${noktali(q.saat)}. İki öpücük aynı dakikada.`]); }
  const k = A.filter((a) => a.doruk && a.doruk.n >= 8).sort((x, y) => y.doruk.n - x.doruk.n || x.m - y.m)[0]; if (k) L.push([`${k.doruk.g} ${k.ad}`, `Yılın en buğulu günü. Cama ${yz(k.doruk.n)} kez hohladınız.`]);
  const ayri = L.filter((o, n) => L.findIndex((p) => p[0] === o[0]) === n); if (ayri.length < 2) return null;
  return { k: 'Bu yıldan üç an ayırdık.', e: 'Üçüncüden başlıyoruz.', l: [...ayri.slice(0, 2), ['Birincisi', 'Onu biz seçemedik. Hangisi olduğunu siz biliyorsunuz.']] };
}
/** on üçüncü, yirmi birinci */
const sira_ = (n) => { const o = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'], b = ['', 'birinci', 'ikinci', 'üçüncü', 'dördüncü', 'beşinci', 'altıncı', 'yedinci', 'sekizinci', 'dokuzuncu'], t = ['', 'onuncu', 'yirminci', 'otuzuncu', 'kırkıncı', 'ellinci', 'altmışıncı', 'yetmişinci', 'sekseninci', 'doksanıncı'], y = Math.floor(n / 100), k = n % 100, on = y ? (y > 1 ? `${SAYI[y]} ` : '') + 'yüz' : ''; return [k ? on : on ? `${on}üncü` : '', k % 10 ? `${o[Math.floor(k / 10)]} ${b[k % 10]}`.trim() : t[k / 10]].filter(Boolean).join(' '); };

/** Hikâyenin sahibi sonda bunu görür. Yabancıya söylenen sözler tek yerde: public/gel DAVET */
const SON_DUGME = 'Paylaş';
/** Son söz: ucu açık. "Kapı aralık" hem aralık kalan kapı, hem gelen ay */
const SONSOZ = [
  (d, s) => [`${d.ad} çıktı.`, 'Kapı aralık kaldı.'],
  (d, s) => [`${nin(s)} kapısı aralandı.`, 'İçerisini biz de göremiyoruz.'],
  (d, s) => [`${d.ad} anlatacağını anlattı.`, `${s} daha ağzını açmadı.`],
  (d, s) => [`Sırada ${s} var.`, 'Camı tertemiz, sizi bekliyor.'],
];
const SONSOZ_YIL = [(d, s) => [`${ninS(s)} kapısı aralandı.`, 'Camı tertemiz, sizi bekliyor.'], (d, s) => [`${d.yil} rafa kalktı.`, `${ninS(s)} plağı daha boş.`], (d, s) => [`Sırada ${s} var.`, 'İçerisini biz de göremiyoruz.']];
function sonSozu(d) {
  if (d.yilMi) return sec(SONSOZ_YIL, anahtar(d))(d, +d.yil + 1);
  if (d.suren) return [`${d.ad} daha bitmedi.`, 'Kalanını siz yazacaksınız.'];
  return sec(SONSOZ, anahtar(d))(d, AYLAR_TR[(d.m + 1) % 12]);
}

/* ------------------------------------------------------------ kartlar: paylaşan ikisi, o yüzden "biz" */
/** Uygulamayı bilmeyen de anlasın diye ne olduğunu söyler */
function kartSozu(d) {
  const x = hesap(d), n = (d.bulus || []).length, Y = d.yilMi, oyun = x.el ? `Oyunda ${x.fark ? `${x.on} ${x.cok}, ${x.arka} ${x.az}.` : `${x.el} el, berabereyiz.`}` : '';
  const bb = d.karsi !== false, kime = d.karsiH !== false ? 'Birbirimize' : 'Cama', oyunAdsiz = x.el ? (x.fark ? `Oyunda ${ye(x.cok)} ${x.az}.` : oyun) : '', sade = bb ? 'Telefonun camına hohlayıp birbirimize yazdık.' : 'Telefonun camına hohlayıp yazdık.';
  const birak = opToplam(d) ? opCic(d, '', '', 0) : '', gunS = `${x.n} gün`;
  const yok = n ? `${Y ? ye(+d.yil) : yaH(d.ad)} ${yz(n)} buluşma sığdırdık.` : birak ? `${kime} ${birak[0].toLocaleLowerCase('tr')}${birak.slice(1)} bıraktık.` : x.el ? `${Y ? nda(+d.yil) : da(d.ad)} ${x.el} el oynadık.` : `${Y ? d.yil : d.ad} bizden geçti.`;
  const alt = (on) => (Y ? [gunS, birak && birak[0].toLocaleLowerCase('tr') + birak.slice(1)].filter(Boolean).join(', ') + '.' : birak ? `${on}${birak}${on ? '' : ' bıraktık'}.` : d.bugu ? `${Bas(gunS)} cama yazdık.` : '');
  return {
    R: { bas: !d.bugu ? yok : Y ? `${nda(+d.yil)} telefonun camına ${d.bugu} kez hohladık${bb ? ', hep birbirimize yazdık' : ''}.` : `Telefonun camına ${d.bugu} kez ${bb ? 'hohlayıp birbirimize yazdık' : 'hohladık'}.`, alt: d.bugu ? alt('') : '', oyun, oyunAdsiz, sade },
    K: { bas: !d.bugu ? yok : Y ? `${nda(+d.yil)} cama ${d.bugu} kez ${bb ? 'hohlayıp birbirimize yazdık' : 'hohladık'}. Her biri bu gökte bir yıldız.` : d.bugu === 1 ? 'Bu gökteki tek yıldız, cama hohlayıp yazdığımız bir not.' : `Bu gökteki ${d.bugu} yıldızın her biri, cama hohlayıp ${bb ? 'birbirimize ' : ''}yazdığımız bir not.`, alt: d.bugu ? alt(d.kis ? 'Karda ' : 'Bahçede ') : '', oyun, oyunAdsiz, sade },
  };
}
/** An kartları: tek sahnenin kartı, "biz" diye */
const ANSOZ = {
  ilk: (d) => [`Her şey ${d.ilk.g} ${da(d.ad)}, buğulu bir camda başladı.`, d.ilk.ikiniz ? 'İlk günden ikimiz de yazdık.' : ''],
  gun: (d, x) => [`${x.G} günün ${nde(x.n)} cama yazdık.`, ''],
  bugu: (d) => [`Telefonun camına ${d.bugu} kez ${d.karsi !== false ? 'hohlayıp birbirimize yazdık' : 'hohladık'}.`, ''],
  seri: (d, x) => [`${d.seri} gün hiç ara vermeden cama yazdık.`, `${seriArasi(d, x)}.`],
  ikiniz: (d, x) => [`${x.iki} gün, aynı cama ikimiz de yazdık.`, ''],
  oyun: (d, x, adli = true) => [x.fark ? (adli ? `${x.on} ${yz(x.fark)} el önde. Şimdilik.` : `Arada ${yz(x.fark)} el var. Şimdilik.`) : 'Oyunda berabereyiz. Şimdilik.', `${x.el} el oynadık.`],
  opucuk: (d) => { const s = opCic(d, '', '', 0); return [`${d.karsiH !== false ? 'Birbirimize' : 'Cama'} ${s} bıraktık.`, '']; },
  plan: (d) => [`${d.yilMi ? ye(+d.yil) : yaH(d.ad)} ${yz((d.bulus || []).length)} buluşma sığdırdık.`, 'Nerede olduğu bizde kalsın.'],
  agac: (d) => [`Biz cama yazdıkça büyüyen ağaç: ${agacT(d)} yaprak.`, ''],
  surpriz: (d) => { const s = d.surpriz, g = `${s.g} ${d.ad}`; return { dakika: ['Aynı dakikada ikimiz de cama hohladık.', `${g}, ${noktali(s.saat || '')}.`], opucuk: ['Aynı dakikada birbirimize öpücük bıraktık.', `${g}, ${noktali(s.saat || '')}.`], gece: ['O gece ikimiz de uyumadık, cama yazdık.', `${g}, ${s.n} buğu.`], rekor: [`Bir günde cama ${s.n} kez hohladık.`, `${g}.`], safak: ['Herkes uyurken cama bir şey yazdık.', `${g}, ${noktali(s.saat || '')}.`], yil: [`İlk buğumuzun üstünden ${yz(s.n)} yıl geçti.`, `${g}.`] }[s.tur]; },
};

/* ------------------------------------------------------------ sahne seçimi */
/** Sayı kendi kelimesinden ayrılıp satır sonunda kalmaz */
const duz = (s) => s.replace(/'/g, '’').replace(/(\d+(?:’\S+)?) (?=\S)/g, '$1\u00a0').replace(/(^|\s)O (?=\S)/g, '$1O\u00a0');
/** Verisi olmayan sahne o ay hiç gelmez */
const VAR = { plan: (d) => (d.bulus || []).length, gun: (d) => d.aktif, seri: (d) => d.seri > 2 && d.seriAra, ikiniz: (d) => d.ikiniz, bugu: (d) => d.bugu > 1, opucuk: opToplam, oyun: elToplam, agac: (d) => d.bugu > 4 && d.agacTop > 0, ilk: (d) => d.ilk, sir: (d) => d.acilan && d.acilan.tur === 'mektup' };
/** Üç anlatım sırası: aylar aynı sırayla akmaz */
const SIRALAR = [
  ['ilk', 'bugu', 'gun', 'seri', 'ikiniz', 'oyun', 'plan', 'opucuk', 'agac', 'sir'],
  ['ilk', 'gun', 'bugu', 'ikiniz', 'oyun', 'plan', 'seri', 'opucuk', 'agac', 'sir'],
  ['ilk', 'bugu', 'seri', 'plan', 'ikiniz', 'gun', 'opucuk', 'oyun', 'agac', 'sir'],
];
/** Sahnenin o aydaki gücü, 0..1 */
const GUC = { gun: (d, x) => x.pay, seri: (d) => d.seri / 12, ikiniz: (d) => d.ikiniz / 10, oyun: (d, x) => 0.15 + x.el / 30, opucuk: (d) => 0.1 + opToplam(d) / 20, agac: (d) => 0.3 + d.bugu / 200, sir: () => 0.9 };
/**
 * Ayın sahneleri. Az kayıtta 3, orta ayda 5, dolu ayda 7 sahne (açılış, sürpriz ve son ayrıca). İlk buğu, buğu ve
 * buluşmalar hep girer; kalan yerler güce göre dolar, her ay sırayla iki sahne dinlenir ki hikâye hep aynı olmasın.
 */
function sahneSec(d, x = hesap(d), G = gecmisSozu(d, x)) {
  const q = anahtar(d), var_ = (t) => VAR[t](d), once = d.onceki && (d.onceki.aktif || (d.onceki.bulus || []).length) ? d.onceki : null;
  if (d.yilMi) { const L = ['bugu', 'gun', 'ikiniz', 'oyun', 'plan', 'opucuk', 'agac'].filter(var_); return ['imza', ...L, ...(ucAn(d) ? ['uc'] : []), 'son']; }
  const yer = x.n < 6 || d.bugu < 12 ? 3 : x.n < 14 ? 5 : 7, hep = ['ilk', 'bugu', 'plan'].filter(var_), R = ['gun', 'opucuk', 'seri', 'agac', 'ikiniz', 'oyun'];
  const din = new Set([0, 3].map((k) => R[(((q + k) % 6) + 6) % 6]));
  const puan = (t) => Math.min(1, GUC[t](d, x)) + (G[t] ? G[t].g * 0.25 : 0) - (din.has(t) ? 0.6 : 0);
  const sec_ = [...R, 'sir'].filter(var_).map((t) => [t, puan(t)]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, Math.max(hep.length < 2 ? 2 : 1, yer - hep.length)).map((l) => l[0]);
  const al = new Set([...hep, ...sec_]), L = [once && q % 2 ? 'gelis' : 'imza', ...sec(SIRALAR, q).filter((t) => al.has(t))];
  // Sürprizin yeri her ay başka: açılıştan ve ilk sahneden sonra, son sahneden önce
  if (d.surpriz) { const a = Math.min(2, L.length), b = Math.max(a, L.length - 1); L.splice(a + (dagit(d) % (b - a + 1)), 0, 'surpriz'); }
  return [...L, 'son'];
}
function sahneler(k, d) {
  const x = hesap(d), G = gecmisSozu(d, x), q = anahtar(d);
  return sahneSec(d, x, G).map((t) => {
    if (t === 'uc') { const u = ucAn(d); return { t, k: u.k, e: u.e, uc: u.l.map((s) => s.map(duz)) }; }
    if (t === 'son') return { t, s: sonSozu(d).map(duz) };
    if (t === 'imza') return { t };
    if (t === 'plan') return { t, sure: PLAN.suresi(d) };
    if (t === 'gelis') { const m = sec(GELIS, (q - 1) / 2)(d.onceki, d).map(duz); return { t, k: m[0], e: m[1], s: [m[2], m[3]], once: d.onceki.id, sonra: d.id }; }
    if (t === 'surpriz') { const m = sec(SURPRIZ[k][d.surpriz.tur], dagit(d))(d, d.surpriz).map(duz); return { t, tur: d.surpriz.tur, k: m[0], e: m[1], s: [m[2], m[3]] }; }
    // Bir iki aylık yılda "bütün yıl" denmez: ilk anlatımlar ona göre yazıldı
    const kisaYil = d.yilMi && (d.aylar || []).filter((a) => a.aktif).length < 3, m = sec(d.yilMi ? YILSOZ[k][t] : SOZ[k][t], kisaYil ? 0 : q)(d, x);
    if (G[t] && !d.yilMi) m[3] = t === 'seri' && !m[2].includes(d.ad) ? `${seriArasi(d, x)}. ${G[t].s}` : G[t].s;
    const o = { t, k: duz(m[0]), e: duz(m[1]), s: [duz(m[2]), duz(m[3])] };
    if (t === 'oyun' && x.fark) { o.e += d.yilMi ? ' Toplamda kim önde dersiniz?' : ' Kim önde dersiniz?'; o.tahmin = 1; o.sag = d.oyun[1] > d.oyun[0] ? 1 : 0; }
    return o;
  });
}
/** Ayın ya da yılın hikâyesini kurar: sahneler, son söz ve kart. d: public/hikaye/veri.js'in ay nesnesi */
function hikayeKur(d) {
  d.sahne = { R: sahneler('R', d), K: sahneler('K', d) }; d.sonsoz = sonSozu(d).map(duz);
  const k = kartSozu(d); for (const g of ['R', 'K']) for (const a in k[g]) k[g][a] = duz(k[g][a]); d.kart = k; return d;
}

/* Karşılamanın görüntüsü: Hohla'nın kapısı. Sol kanat Android, sağ kanat iPhone; yuvarlak pencerede iki sevgili birbirine
   uzanır, basınca kapı aralanır ve ikisi ortada sarılır. Her şey keskin çizim: buğu, bulanıklık, maske yok.
   Görüntü burada, yönlendirme çağıranda. */
const DAVET = {
  baslik: 'Siz de hohlayın', dugme: 'Kendi hikâyenizi başlatın', ucretsiz: 'Ücretsiz', indir: 'İndir', ac: 'Tarayıcıda aç', pc: 'Bilgisayardan gir', film: 'Tanıtımı izle',
  /** Davetle gelen: başlık davetin kendisi, çağıranın adı bilinmiyorsa adsız sözü; yukle: uygulamayı indirmeden sürdüren düğme */
  misafir: { baslik: (ad) => (ad ? `${ad} sizi oyuna çağırıyor` : 'Oyuna çağrıldınız'), dugme: 'Hesap açmadan oynayın', yukle: 'Yüklemeden oyna', pc: 'Bilgisayardan oyna' },
  davet: { baslik: (ad) => (ad ? `${ad} sizi camına çağırıyor` : 'Sevgiliniz sizi bekliyor'), dugme: 'Yalnız ikinizin camı', yukle: 'Yüklemeden gir' },
  kod: 'Davet kodu', uygulama: 'Uygulamada aç',
};
const DAVET_SIMGE = {
  android: 'M380.91 199l42.47-73.57a8.63 8.63 0 00-3.12-11.76 8.52 8.52 0 00-11.71 3.12l-43 74.52c-32.83-15-69.78-23.35-109.52-23.35s-76.69 8.36-109.52 23.35l-43-74.52a8.6 8.6 0 10-14.88 8.64L131 199C57.8 238.64 8.19 312.77 0 399.55h512c-8.19-86.78-57.8-160.91-131.09-200.55zM138.45 327.65a21.46 21.46 0 1121.46-21.46 21.47 21.47 0 01-21.46 21.46zm235 0A21.46 21.46 0 11395 306.19a21.47 21.47 0 01-21.51 21.46z',
  apple: 'M349.13 136.86c-40.32 0-57.36 19.24-85.44 19.24-28.79 0-50.75-19.1-85.69-19.1-34.2 0-70.67 20.88-93.83 56.45-32.52 50.16-27 144.63 25.67 225.11 18.84 28.81 44 61.12 77 61.47h.6c28.68 0 37.2-18.78 76.67-19h.6c38.88 0 46.68 18.89 75.24 18.89h.6c33-.35 59.51-36.15 78.35-64.85 13.56-20.64 18.6-31 29-54.35-76.19-28.92-88.43-136.93-13.08-178.34-23-28.8-55.32-45.48-85.79-45.48zM340.25 32c-24 1.63-52 16.91-68.4 36.86-14.88 18.08-27.12 44.9-22.32 70.91h1.92c25.56 0 51.72-15.39 67-35.11 14.72-18.77 25.88-45.37 21.8-72.66z',
};
/** Dört kalp: boyu, yeri, salınımı ve çıkış anı ayrı. s: hareketi azalt açıkken durduğu yer */
const KALPLER = [[8.6, -1.5, 2.6, 0, 50], [6, 2.6, -3, -1.5, 37], [7.4, -2.2, -2.4, -2.9, 25], [5.2, 1.4, 3.2, -4.3, 13]].map(([b, x, y, d, s]) => `<i style="--b:${b}%;--x:${x}%;--y:${Math.round((y / b) * 100)}%;--d:${d}s;--s:${s}%"><b><svg viewBox="0 0 32 29"><path d="M16 29C6 21.500 0 16 0 8.800 0 3.800 3.800 0 8.600 0 11.600 0 14.400 1.500 16 4 17.600 1.500 20.400 0 23.400 0 28.200 0 32 3.800 32 8.800 32 16 26 21.500 16 29z"/></svg></b></i>`).join('');
/** Basınca soldakinin ve sağdakinin yaklaşması (boya oranı): elleri üst üste gelir */
const KAVUS = [0.034, 0.03];
const KAPI_STIL = `
.kapi{position:absolute;inset:0;overflow:hidden auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#44298A transparent;background:#150B2A;color:#FFF1E2;font-family:Bricolage,system-ui,sans-serif;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.kapi *{box-sizing:border-box}.kapi canvas,.kapi .kasa,.kapi .uzak{position:absolute;left:0;top:0;display:block;pointer-events:none}
.kapi .ust{position:absolute;text-align:center}.kapi .ust canvas{position:static;margin:0 auto}.kapi h1{text-wrap:balance;overflow-wrap:anywhere;padding:0 14px;font-size:1.56em;font-weight:700;letter-spacing:-.03em;line-height:1.1;margin:.2em 0 0}
.kapi .ust p{padding:0 10px;font-size:1.03em;line-height:1.3;color:#CDBDF0;margin:.25em 0 0;text-wrap:balance}.kapi .ust p b{font-weight:600;color:#FFCBA6}
.kapi .kanatlar{position:absolute;perspective:1100px}
.kapi .kanat{position:absolute;top:0;height:100%;width:50%;color:inherit;text-decoration:none;outline:0;transition:transform 1s cubic-bezier(.45,.02,.2,1);cursor:pointer;display:block}
.kapi .sol{left:0;transform-origin:0 50%}.kapi .sag{right:0;transform-origin:100% 50%}
.kapi .kanat>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.kapi .kanat .ic{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center}
.kapi .logo{display:block;transition:transform .4s cubic-bezier(.3,1.5,.5,1)}
/* Kanatta tek bütün: logo ışıklı çizgiye oturur, sözü altında. Kutu, daire yok */
.kapi .dur{position:relative;display:block}.kapi .cizgi{display:block;height:2px;margin:0 auto;border-radius:2px}.kapi .sol .cizgi{background:linear-gradient(90deg,rgba(255,199,149,0),#FFC795 28%,#FFC795 72%,rgba(255,199,149,0))}.kapi .sag .cizgi{background:linear-gradient(90deg,rgba(218,223,232,0),#DADFE8 28%,#DADFE8 72%,rgba(218,223,232,0))}
.kapi .soz{display:block;font-weight:700;letter-spacing:-.02em;line-height:1.16;text-align:center;text-wrap:balance;text-shadow:0 2px 0 rgba(16,6,38,.5);transition:transform .18s}.kapi .sol .soz{color:#FFE4C6}.kapi .sag .soz{color:#F1F3F9}
.kapi.kim-ios .sol .soz,.kapi.kim-android .sag .soz{opacity:.86}.kapi.kim-ios .sol .cizgi,.kapi.kim-android .sag .cizgi{opacity:.55}
.kapi .kanat:active .logo,.kapi .basili .logo{transform:scale(.94)}.kapi .kanat:active .soz,.kapi .basili .soz{transform:translateY(1px) scale(.97)}
/* Hareket logonun kendisinde, sırayla: robot yükselip çizgiye konar (inmek), elma basılır ve halka yayılır (dokunmak). 7,2 sn'nin 2'si hareket, gerisi dinlenme */
.kapi .hrk{position:relative;display:block;transform-origin:50% 100%}.kapi .sol .hrk{animation:kin 7.2s var(--ib,2.4s) infinite both}.kapi .sol .cizgi{animation:kciz 7.2s var(--ib,2.4s) infinite both}.kapi .sag .hrk{transform-origin:50% 56%;animation:kbas 7.2s var(--ib,6s) infinite both}.kapi.kim-ios .sol{--ib:6s}.kapi.kim-ios .sag{--ib:2.4s}
@keyframes kin{0%{transform:none;animation-timing-function:cubic-bezier(.45,0,.4,1)}11%{transform:translateY(var(--yk));animation-timing-function:cubic-bezier(.5,0,.75,.6)}21%{transform:none;animation-timing-function:ease-out}23.5%{transform:scale(1.035,.93);animation-timing-function:ease-in-out}28%{transform:scale(.99,1.02)}32%,100%{transform:none}}
@keyframes kciz{0%{transform:none}11%{transform:scaleX(.72);opacity:.5}21%{transform:scaleX(.8);opacity:.7}24%{transform:scaleX(1.18);opacity:1}34%,100%{transform:none}}
@keyframes kbas{0%{transform:none;animation-timing-function:cubic-bezier(.4,0,.6,1)}8%{transform:scale(.9);animation-timing-function:cubic-bezier(.3,1.4,.5,1)}17%,100%{transform:none}}
.kapi .halka{position:absolute;left:50%;top:56%;border:2px solid #F1F3F9;border-radius:50%;opacity:0;pointer-events:none;animation:khal 7.2s var(--ib,6s) infinite both}@keyframes khal{0%,7.4%{transform:scale(.42);opacity:0;animation-timing-function:step-end}7.5%{transform:scale(.42);opacity:.85;animation-timing-function:cubic-bezier(.2,.6,.35,1)}25%{transform:scale(1);opacity:0}100%{transform:scale(1);opacity:0}}
.kapi .kanat:focus-visible .ic{outline:3px solid #FFF1E2;outline-offset:6px;border-radius:14px}
.kapi .alt{position:absolute;text-align:center}.kapi .alt a,.kapi .alt button{background:none;border:0;color:#F0E6FF;font:500 1.03em Bricolage,system-ui,sans-serif;text-decoration:none;min-width:44px;max-width:100%;min-height:44px;padding:0 14px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}.kapi .alt button{font-size:max(.78em,.76rem);font-weight:400;color:#9C8DC2;padding:0 12px}
.kapi .alt .s2{display:flex;justify-content:center;flex-wrap:wrap}.kapi .alt .s2:empty{display:none}
.kapi .film{position:absolute;padding:0;border:0;background:none;color:#FFF1E2;font:600 .94em Bricolage,system-ui,sans-serif;cursor:pointer;outline:0;-webkit-tap-highlight-color:transparent}
.kapi .film i{position:absolute;left:0;top:0;border-radius:50%}
.kapi .film span{position:absolute;left:50%;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;gap:.55em;width:max-content;min-height:38px;padding:.2em 1.1em .2em .9em;border-radius:3em;line-height:1.15;background:#24134C;border:1.6px solid #C3A9FF;box-shadow:0 4px 0 rgba(10,3,26,.45);transition:opacity .25s,background .18s}
.kapi .film.one span::after{content:"";position:absolute;inset:-5px;border-radius:inherit;border:2px solid #FFC795;opacity:0;animation:kone 2.6s 1.6s infinite}@keyframes kone{0%{transform:scale(.97);opacity:0}25%{opacity:.9}70%,100%{transform:scale(1.05,1.16);opacity:0}}
.kapi .film svg{width:.8em;height:.93em;fill:#FFC795}.kapi .film:active span{background:#3A2379}.kapi .film:focus-visible span{outline:3px solid #FFF1E2;outline-offset:3px}
/* düğmenin köşeleri kanatlara aittir: yalnız daire ve altındaki yazı basılır */.kapi .film{pointer-events:none}.kapi .film i,.kapi .film span{pointer-events:auto}.kapi.acik .film i,.kapi.acik .film span{pointer-events:none}.kapi.acik .film span{opacity:0}
.kapi.acik .sol{transform:rotateY(68deg)}.kapi.acik .sag{transform:rotateY(-68deg)}
.kapi .gir{opacity:0;animation:kgir .7s var(--g,0s) both cubic-bezier(.2,.9,.3,1)}@keyframes kgir{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
/* İkisinin arasından yükselen küçük kalpler: her biri kutunun boyunda bir şeritte kayar, yalnız transform ve opacity oynar. Yüzlerin arasındaki boşlukta kalır, dairede kırpılır */
.kapi .kalpler{position:absolute;border-radius:50%;overflow:hidden;pointer-events:none}.kapi .kalpler>div{position:absolute;inset:0}
.kapi .kalpler i{position:absolute;top:0;height:100%;left:calc(50% + var(--x));width:var(--b);margin-left:calc(var(--b)/-2);transform:translateY(var(--s));animation:kyuk 5.6s var(--d) infinite both cubic-bezier(.3,.35,.55,.9);will-change:transform,opacity}
.kapi .kalpler b{display:block;animation:ksal 2.8s var(--d) infinite alternate ease-in-out}.kapi .kalpler svg{display:block;width:100%;fill:#1C0B2E;animation:kbuy 5.6s var(--d) infinite both ease-out}
@keyframes kyuk{0%{transform:translateY(63%);opacity:0}12%{opacity:1}66%{opacity:1}96%,100%{transform:translateY(7%);opacity:0}}@keyframes ksal{from{transform:translateX(calc(var(--y)*-1))}to{transform:translateX(var(--y))}}@keyframes kbuy{0%{transform:scale(.35)}20%,100%{transform:none}}
/* Konduktan sonra tek göz kırpar: kapak yukarıdan iner, kapalıyken gülen bir çizgi kalır */
.kapi .kapak{transform:translateY(-48px);animation:kkap 7.2s var(--ib,2.4s) infinite both}@keyframes kkap{0%,36%{transform:translateY(-48px);animation-timing-function:cubic-bezier(.5,0,.6,1)}38.200%,42%{transform:none;animation-timing-function:cubic-bezier(.4,0,.4,1)}45%,100%{transform:translateY(-48px)}}
.kapi .kirpik{opacity:0;animation:kkir 7.2s var(--ib,2.4s) infinite both}@keyframes kkir{0%,37.600%{opacity:0}38.300%,41.900%{opacity:1}42.600%,100%{opacity:0}}
.kapi:not(.kim-android):not(.kim-ios) .kanat,.kapi.kim-android .sol,.kapi.kim-ios .sag{--on:1}
@media(prefers-reduced-motion:reduce){.kapi *{animation:none!important;transition:none!important}.kapi .gir{opacity:1}}`;
/** o: {kim:'android'|'ios'|null, kare:(i)=>Path2D, hohla:(c,x,y,en,u)=>void, soz?: {baslik, dugme}, film?: true}.
    Döner: {sol, sag, pc, ek, film, bas(el), kapan(), olc(), baslik(söz)}. Pencerede hep iki sevgili ve kalpler durur; film varsa pencere ve altındaki düğme onu açar, yoksa düğme hiç yoktur */
function kapiKur(kok, o) {
  const az = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, GZ = (k) => (k ? ['#FFFFFF', '#CDD3DE', '#8D96A7'] : ['#5FD381', '#34A853', '#23853F']);
  const logo = (k) => `<svg class="logo ${k ? 'elma' : 'robot'}" viewBox="${k ? '74 31 363 450' : '0 109 512 291'}" aria-hidden="true"><defs><linearGradient id="kg${k}" gradientUnits="userSpaceOnUse" x1="140" y1="${k ? 30 : 110}" x2="360" y2="${k ? 480 : 400}">${GZ(k).map((r, i) => `<stop offset="${i / 2}" stop-color="${r}"/>`).join('')}</linearGradient></defs><path fill="url(#kg${k})" d="${k ? DAVET_SIMGE.apple : DAVET_SIMGE.android}"/>${k ? '' : '<clipPath id="kgz"><circle cx="373.5" cy="306.2" r="23"/></clipPath><g clip-path="url(#kgz)"><rect class="kapak" x="349" y="282" width="49" height="49" fill="url(#kg0)"/></g><path class="kirpik" d="M346 316Q373.500 286 401 316" fill="none" stroke="#3E2680" stroke-width="14" stroke-linecap="round"/>'}</svg>`;
  kok.classList.add('kapi'); kok.classList.toggle('kim-android', o.kim === 'android'); kok.classList.toggle('kim-ios', o.kim === 'ios');
  const kanat = (k) => `<a class="kanat ${k ? 'sag' : 'sol'}" href="#" aria-label="${k ? DAVET.ac : DAVET.indir}"><svg class="tahta" aria-hidden="true"></svg><span class="ic"><span class="gir" style="--g:${k ? 1.15 : 1}s"><span class="dur">${k ? '<i class="halka"></i>' : ''}<span class="hrk">${logo(k)}</span></span><i class="cizgi"></i></span><span class="soz gir" style="--g:${k ? 1.35 : 1.25}s">${k ? DAVET.ac : DAVET.indir}</span></span></a>`;
  kok.innerHTML = `<style>${KAPI_STIL}</style><svg class="kasa" aria-hidden="true"></svg><svg class="uzak" aria-hidden="true"></svg><canvas class="iceri" role="img" aria-label="Kapının ardında birbirine uzanan iki sevgili, aralarından küçük kalpler yükseliyor"></canvas><div class="kalpler" aria-hidden="true"><div class="gir" style="--g:1.3s">${KALPLER}</div></div><div class="ust"><canvas class="ad" role="img" aria-label="Hohla"></canvas><h1 class="gir" style="--g:.9s"></h1><p class="gir" style="--g:1.05s">${o.soz?.dugme ?? DAVET.dugme} · <b>${DAVET.ucretsiz}</b></p></div><div class="kanatlar">${kanat(0)}${kanat(1)}</div>${o.film ? `<button class="film gir" style="--g:.7s" type="button"><i></i><span><svg viewBox="0 0 12 14" aria-hidden="true"><path d="M1 1.3v11.4c0 .7.7 1.1 1.3.8l8.9-5.7c.6-.4.6-1.2 0-1.6L2.3.5C1.7.2 1 .6 1 1.3z"/></svg>${DAVET.film}</span></button>` : ''}<div class="alt gir" style="--g:1.5s"><div class="s1"><a class="pc" href="#">${DAVET.pc}</a></div><div class="s2"></div></div>`;
  const $ = (s) => kok.querySelector(s), ic = $('.iceri'), ad = $('.ad'), c = ic.getContext('2d'), A = ad.getContext('2d'); $('h1').textContent = o.soz?.baslik ?? DAVET.baslik; let W = 0, H = 0, K = 1, Y = null, T = 0, son = 0, tb = -1, bitik = false, yasa = true, cizilen = '';
  const kemer = (x, y, w, h, q = 0) => `M${x - q} ${y + h}V${y + w / 2}A${w / 2 + q} ${w / 2 + q} 0 0 1 ${x + w + q} ${y + w / 2}V${y + h}Z`;
  const sik = (a, x, b) => Math.max(a, Math.min(b, x));
  /**
   * Yerleşim. Ekran adı, kırılım yok: her şey gerçek boş alandan (çentik ve alt çubuk düşülmüş) ve yazıların ölçülen boyundan çıkar.
   * Yazılar kök yazı boyuyla (rem) büyür; yer kalmazsa önce ad küçülür, sonra sayfa aşağı kayar: hiçbir şey kesilmez.
   */
  /** Kanattaki bütünün ölçüleri tek yerde. lg elmanın boyu; robot ona göre ROBOT kadar geniş (alanları göze eşit), söz SOZ kadar, araları ARA ve ALT kadar */
  const ROBOT = 1.16, SOZ_ = 0.285, ARA = 0.16;
  /** Sözler e enine f puntoda nasıl sığar: tek satır ya da (yazısı çok büyütülmüşse) iki; sığmıyorsa 0 */
  const satir = (t, f, e) => (t.bir * f <= e ? 1 : t.soz * f <= e ? 2 : 0);
  /** Sözlerin 1 puntodaki ölçüsü, ekranda ölçülerek (Android'in metin büyütmesi yazıyı ayrıca büyütür): bir, tek satırın eni; soz, en uzun kelimeninki; z, yüksekliği */
  const sozEni = (fe) => {
    let bir = 0, soz = 0, z = 1; const g = document.createRange();
    for (const e of kok.querySelectorAll('.soz')) { const y = e.firstChild, s = y.data; e.style.width = 'max-content'; e.style.whiteSpace = 'nowrap'; e.style.fontSize = fe + 'px'; const en = (a, b) => { g.setStart(y, a); g.setEnd(y, b); return g.getBoundingClientRect().width / fe; }; bir = Math.max(bir, e.offsetWidth / fe); for (const m of s.matchAll(/\S+/g)) soz = Math.max(soz, en(m.index, m.index + m[0].length)); z = Math.max(1, e.offsetHeight / (fe * 1.16)); e.style.whiteSpace = ''; }
    return { bir, soz, z: z < 1.08 ? 1 : z };
  };
  /** Kapının içi w x h'ye sığıyor mu: pencere (R, cy), logo (lg), söz (f punto, n satır). Sığmıyorsa null. Yer darsa logo değil pencere küçülür */
  function ici(w, h, o2, nefes = 15) {
    const { b, fp, hap, en, t, fk } = o2, pan = 13 * b, g = w / 2, e = g - pan * 2 - 2, rahat = (g - pan * 2) * 0.8, R0 = Math.min(w * 0.335, h * (hap ? 0.235 : 0.25)) * (o.film ? 0.95 : 1), ist = Math.min(((g - pan * 2) * 0.74) / ROBOT, 118 * b); let iyi = null;
    if (w < en - 2) return null;
    for (let R = R0; R >= Math.max(36, R0 * 0.76); R -= 1.5) {
      const cy = g + (h - g) * 0.02 - R * (o.film ? 0.2 : 0.1), alan = h - cy - R - fp - pan - 8 * b - nefes * b; if (cy - R < pan * 1.6) continue;
      // Söz okunur boyun altına inmez; logo kalan yeri alır
      for (let lg = ist; lg >= 34; lg -= 1) {
        let f = Math.max(fk, Math.min(lg * SOZ_, fk * 1.75)); if (!satir(t, f, e) || (satir(t, f, e) > 1 && satir(t, fk, e) === 1)) f = Math.max(fk, Math.min(f, (e / t.bir) * 0.995)); if (satir(t, f, e) === 1) f = Math.max(fk, Math.min(f, rahat / t.bir)); let n = satir(t, f, e); if (!n) { /* telefonun yazısı iki katına çıkarılmış: en uzun kelime sığana dek */ f = (e / t.soz) * 0.99; if (f * t.z < 13) break; n = 2; }
        const top = lg * (1 + ARA) + 2 + f * t.z * 1.16 * n; if (top > alan) continue; if (!iyi || lg > iyi.lg + 0.4) iyi = { R, cy, lg, f, n, pan, ara: (alan + nefes * b - top) * 0.6, fp }; break;
      }
      if (iyi && iyi.lg >= ist * 0.84) break;
    }
    if (nefes < 9 || (iyi && iyi.lg >= ist * 0.7)) return iyi; const z = ici(w, h, o2, 7); return z && (!iyi || z.lg > iyi.lg + 2) ? z : iyi;
  }
  /** Bir dizilişi dener: dik (üst üste) ya da yan (yazı solda, kapı sağda). Yazı boyunu verir, ölçer, yerleri döner */
  function dene(yan, a, siki) {
    const ust = $('.ust'), al = $('.alt'), h1 = $('h1'), hap = !!al.querySelector('.hap'), oran = yan ? Math.min(a.w / 800, a.h / 390) : Math.min(a.w / 386, a.h / 750), yz = sik(siki ? 0.84 : 0.9, oran, 1.7), b = sik(siki ? 0.66 : 0.75, oran, 1.7), enAd = siki ? 30 : 38; let sut = yan ? Math.min(a.w * 0.49 - 10, 440 * yz) : a.w;
    kok.style.fontSize = yz + 'rem'; ust.style.width = al.style.width = sut + 'px';
    // Çok büyütülmüş yazıda düğmenin en uzun sözü sütundan geniş olabilir: sütun o kadar açılır
    const hp = yan && al.querySelector('.hap'), ek = hp ? hp.scrollWidth - hp.clientWidth : 0; if (ek > 0) ust.style.width = al.style.width = (sut += Math.min(a.w * 0.1, ek * 2 + 6)) + 'px';
    // Uzun ad önce biraz küçülür; yine sığmazsa satırlara bölünür
    h1.style.fontSize = h1.style.overflowWrap = ''; h1.style.whiteSpace = 'nowrap'; const pay = h1.scrollWidth > h1.clientWidth ? (h1.clientWidth - 28) / (h1.scrollWidth - 14) : 1; if (pay < 1) { h1.style.fontSize = 1.56 * (pay < 0.8 ? 0.88 : pay * 0.995) + 'em'; if (pay < 0.8) { /* en uzun söz satıra sığana dek bir miktar daha; ancak ondan sonra söz bölünür */ h1.style.whiteSpace = ''; h1.style.overflowWrap = 'normal'; const soz = h1.scrollWidth > h1.clientWidth ? (h1.clientWidth - 28) / (h1.scrollWidth - 14) : 1; h1.style.fontSize = 1.56 * 0.88 * Math.max(0.68, soz * 0.99) + 'em'; if (soz < 0.68) h1.style.overflowWrap = ''; } }
    const stil = getComputedStyle(h1), yazi = h1.offsetHeight + parseFloat(stil.marginTop) + $('.ust p').offsetHeight + parseFloat(getComputedStyle($('.ust p')).marginTop), altH = al.offsetHeight;
    const fe = yz * parseFloat(getComputedStyle(document.documentElement).fontSize), c2 = { b, hap, fp: 0, en: 0, t: sozEni(fe), fk: 14 }; c2.fk = Math.max(14 / c2.t.z, 0.875 * fe * (fe * c2.t.z > 20 ? 0.9 : 1));
    /** Kapının eni, boyuna göre. Kısa ekranda sözler sığmıyorsa biraz daha enli; hiçbiri olmuyorsa 0 */
    const eni = (h, enW) => { let iki = 0; for (let k = 0.84; k < 0.985; k += 0.03) { const w = Math.floor(Math.min(enW, h * k) / 2) * 2, y = ici(w, h, c2); if (y && y.n === 1) return w; if (y && !iki) iki = w; } return iki; };
    /** Kapının enW'den geniş olmadan içini sığdıran en kısa boyu. Filmin düğmesi de kapının içinde kalır */
    const enKisa = (enW) => { if (o.film) { const f = $('.film span'); f.style.maxWidth = enW - 24 + 'px'; c2.fp = f.offsetHeight / 2 + 6 * b; c2.en = Math.min(enW, f.offsetWidth + 24); } for (let h = 130; h < 1400; h += 3) { const w = eni(h, enW); if (w) { c2.w0 = w; return h; } } return 1400; };
    if (yan) {
      const q = 10 * b, ky0 = a.h - q * 3 - 8 - 14, enW = Math.min(a.w - sut - q * 7.2 - 12, 470 * b), gerek = enKisa(enW), ky = Math.round(Math.max(ky0, gerek)), kw = eni(ky, enW) || c2.w0 || Math.floor(Math.min(enW, ky * 0.84) / 2) * 2, hh = sik(enAd, (a.h - yazi - altH - 16) * 0.8, Math.min(122 * b, sut * 0.33)), sol = a.x + (a.w - sut - kw - q * 7.2) / 2, top = hh * 1.1 + yazi + 8 + altH, ustY = a.y + Math.max(6, (a.h - top) / 2);
      return { yan, b, yz, q, hen: hh / 0.47, hh, ustX: sol, ustY, sut, altY: ustY + hh * 1.1 + yazi + 8, x: Math.round(sol + sut + q * 3.6), y: Math.round(a.y + q * 3 + 8), w: kw, h: ky, sigdi: ky0 >= gerek && top <= a.h - 4, rahat: true, ic: ici(kw, ky, c2), dip: Math.max(ustY + top + 4, a.y + q * 3 + 8 + ky + 14), sol, sag: sol + sut + kw + q * 7.2 };
    }
    const enW = Math.min(a.w - 40, 470 * b), gerek = enKisa(enW), ustB = siki ? 5 : sik(6, a.h * 0.026, 30 * b), esik = 9 * b + 3, kq = Math.min(10 * b, (a.w - Math.min(enW, a.h * 0.5)) / 6.6), bosluk = kq * 3 + 8, serbest = a.h - ustB - yazi - bosluk - esik - altH - 4;
    let hh = sik(enAd, serbest * 0.185, Math.min(a.w * 0.56, 320 * b) * 0.47), ky = serbest - hh * 1.1; const ky0 = ky; if (ky < gerek) { const k = Math.max(enAd, hh - (gerek - ky) / 1.1); ky += (hh - k) * 1.1; hh = k; }
    const sigdi = ky >= gerek - 0.5; ky = Math.max(ky, gerek); /* tam piksel: kanatla ardındaki resim arasında ince çizgi kalmaz */ const kw = eni(Math.floor(ky), enW) || c2.w0 || Math.floor(Math.min(enW, ky * 0.84) / 2) * 2, fazla = Math.max(0, Math.min(ky - gerek, ky - kw * 1.6)); ky = Math.floor(ky - fazla);
    const ustY = a.y + ustB + fazla * 0.42, y = Math.round(ustY + hh * 1.1 + yazi + bosluk + fazla * 0.08), x = Math.round(a.x + (a.w - kw) / 2);
    return { yan, b, yz, q: Math.min(kq, (a.w - kw) / 6.6), hen: hh / 0.47, hh, ustX: a.x, ustY, sut, altY: y + ky + esik, x, y, w: kw, h: ky, sigdi, rahat: ky0 >= gerek * 1.12, ic: ici(kw, ky, c2), dip: y + ky + esik + altH + 4, sol: x, sag: x + kw };
  }
  /** Geniş ekranda kapının iki yanı: aynı sokakta uzak kapılar, aralarından sızan ince ışık, birkaç yıldız. Durağan çizim, yer yoksa hiç çıkmaz */
  function uzak(Y, boy) {
    const { q, b, w, h, y } = Y, yer = y + h, sol = Y.sol - q * 3.6, sag = Y.sag + q * 3.6, sozen = Y.yan ? 0 : Math.max(0, Math.min(260 * Y.yz, W / 2 - 20) - w / 2 - q * 3.6); let s = '', t = 7; const rast = () => (t = (t * 16807) % 2147483647) / 2147483647;
    for (const [yon, kenar, genis] of [[-1, sol, sol], [1, sag, W - sag]]) {
      if (genis < 84) continue; let u = 30 * b, n = 0;
      for (const k of [0.46, 0.32, 0.23]) { const kw = Math.min(w, h * 0.72) * k, kh = kw * 1.62, hq = Math.max(2, kw * 0.035); if (kw < 46 * b) break; if (u + kw + hq * 2 + 14 > genis) { if (n) break; continue; } const x = yon < 0 ? kenar - u - kw : kenar + u, sol1 = 0.82 - n * 0.2; s += `<g opacity="${sol1.toFixed(2)}"><path d="${kemer(x, yer - kh, kw, kh, hq * 2)}" fill="#22133F"/><path d="${kemer(x, yer - kh, kw, kh, hq)}" fill="#33205F"/><path d="${kemer(x, yer - kh, kw, kh)}" fill="url(#uz)"/><rect x="${x + kw / 2 - 0.7}" y="${yer - kh + 1}" width="1.4" height="${kh - 1}" fill="url(#ui)"/><circle cx="${x + kw / 2}" cy="${yer - kh + kw * 0.56}" r="${kw * 0.25}" fill="url(#up)" stroke="#6A4BBE" stroke-width="${Math.max(1.4, kw * 0.022)}"/><circle cx="${x + kw / 2}" cy="${yer - kh + kw * 0.56}" r="${kw * 0.15}" fill="#FFDDB8" opacity=".4"/></g>`; u += kw + hq * 2 + (40 - n * 6) * b; n++; }
      // Yıldızlar yazıların ve kapının üstüne düşmez
      const pay = genis - sozen; for (let i = Math.min(22, Math.round((pay * yer) / 15000)); i > 0 && pay > 40; i--) { const d = sozen + 10 + rast() * (pay - 20), sy = 14 + Math.pow(rast(), 1.25) * (yer * 0.56), r = 0.7 + rast() * rast() * 1.3; s += `<circle cx="${(kenar + yon * d).toFixed(1)}" cy="${sy.toFixed(1)}" r="${r.toFixed(2)}" fill="${i % 5 ? '#CDBDF0' : '#FFD9B8'}" opacity="${(0.28 + rast() * 0.5).toFixed(2)}"/>`; }
      s += `<rect x="${yon < 0 ? 0 : kenar}" y="${yer}" width="${genis}" height="1.6" fill="url(#uc${yon})"/>`;
    }
    const e = $('.uzak'); e.setAttribute('viewBox', `0 0 ${W} ${boy}`); e.style.width = W + 'px'; e.style.height = boy + 'px';
    e.innerHTML = s && `<defs><linearGradient id="uz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2C1B58"/><stop offset="1" stop-color="#1C1039"/></linearGradient><linearGradient id="up" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A8546A"/><stop offset="1" stop-color="#DE8F78"/></linearGradient><linearGradient id="ui" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF9A78" stop-opacity=".2"/><stop offset="1" stop-color="#FFD2A6" stop-opacity=".55"/></linearGradient>${[-1, 1].map((v) => `<linearGradient id="uc${v}"><stop offset="0" stop-color="#5B3CAE" stop-opacity="${v < 0 ? 0 : 1}"/><stop offset="1" stop-color="#5B3CAE" stop-opacity="${v < 0 ? 1 : 0}"/></linearGradient>`).join('')}</defs>${s}`;
  }
  function olc() {
    W = kok.clientWidth; H = kok.clientHeight; if (!W || !H) return; K = Math.min(window.devicePixelRatio || 1, 3);
    // Zemin çentiğin altına da uzanır; yerleşim payların (kok'un padding'i: env safe-area) içinde kalır
    const cs = getComputedStyle(kok), [pu, ps, pa, pl] = ['Top', 'Right', 'Bottom', 'Left'].map((k) => parseFloat(cs['padding' + k]) || 0), a = { x: pl, y: pu, w: W - pl - ps, h: H - pu - pa };
    Y = dene(false, a); if (!Y.rahat && a.w > a.h * 1.05) { const d = Y, yn = dene(true, a); Y = (yn.sigdi && !d.sigdi) || yn.w > d.w * 1.1 ? yn : dene(false, a); }
    // Kıl payı sığmıyorsa bir kademe sıkışık; o da yetmezse rahat hâliyle aşağı kayar
    if (!Y.sigdi) { const yan = Y.yan; Y = dene(yan, a, true); if (!Y.sigdi) Y = dene(yan, a); }
    const { x, y, w, h, q, b, ic: { R, cy: cyi, lg, f, pan, ara, fp } } = Y, boy = Y.sigdi ? H : Math.max(H, Math.ceil(Y.dip + pa)), ust = $('.ust'), al = $('.alt'); Y.R = R; Y.cy = y + cyi; kok.style.overflowY = Y.sigdi ? 'hidden' : ''; // sığıyorsa giriş canlandırması kaydırma çubuğu çıkarmaz
    const ae = Y.hen * 1.16, ah = Y.hh * 1.1; ad.width = ae * K; ad.height = ah * K; ad.style.width = ae + 'px'; ad.style.height = ah + 'px';
    ust.style.cssText = `left:${Y.ustX}px;width:${Y.sut}px;top:${Y.ustY}px`; al.style.cssText = `left:${Y.ustX}px;width:${Y.sut}px;top:${Y.altY}px;--g:1.5s`;
    if (o.film) { const f = $('.film'), r = R - 2, sp = f.querySelector('span'); f.style.cssText = `left:${x + w / 2 - r}px;top:${Y.cy - r}px;width:${r * 2}px;height:${r * 2 + fp - 6 * b}px;--g:.7s`; /* kapının eninden geniş olamaz (enKisa) */ const im = f.querySelector('i'); im.style.width = im.style.height = r * 2 + 'px'; sp.style.top = r * 2 - sp.offsetHeight / 2 + 'px'; }
    { const r = R - 2; $('.kalpler').style.cssText = `left:${x + w / 2 - r}px;top:${Y.cy - r}px;width:${r * 2}px;height:${r * 2}px`; }
    // Tuval yalnız kapı kadar: geniş ekranda boş yer boyanmaz
    ic.width = w * K; ic.height = h * K; ic.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    const ks = $('.kasa'), ex = Math.max(0, x - q * 3.6), eg = Math.min(W, x + w + q * 3.6) - ex; ks.setAttribute('viewBox', `0 0 ${W} ${boy}`); ks.style.width = W + 'px'; ks.style.height = boy + 'px';
    ks.innerHTML = `<defs><linearGradient id="kz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E1140"/><stop offset="1" stop-color="#120924"/></linearGradient></defs><rect width="${W}" height="${boy}" fill="url(#kz)"/><path d="${kemer(x, y, w, h, q * 3)}" fill="#2A1852"/><path d="${kemer(x, y, w, h, q * 2)}" fill="#44298A"/><path d="${kemer(x, y, w, h, q)}" fill="#7A57D1"/><path d="${kemer(x, y, w, h, 1.5)}" fill="#1A0D36"/><rect x="0" y="${y + h}" width="${W}" height="${boy - y - h}" fill="#150B2A"/><rect x="${ex}" y="${y + h}" width="${eg}" height="${9 * Math.min(b, 1.4)}" rx="3" fill="#7A57D1"/>`; uzak(Y, boy);
    const kl = $('.kanatlar'); kl.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;perspective:${w * 3.2}px`; const g = w / 2, Rp = w / 2, cy = cyi, bb = 1.4, ck = Math.max(1, b);
    for (const k of [0, 1]) {
      const s = kok.querySelector(k ? '.sag' : '.sol'), t = s.querySelector('.tahta'), X = (v) => (k ? g - v : v), sw = k ? 0 : 1, on = o.kim == null || (o.kim === 'ios') === !!k, R2 = R + 11 * b; t.setAttribute('viewBox', `0 0 ${g} ${h}`);
      const dis = (p) => `M${X(p)} ${h - p}V${Rp}A${Rp - p} ${Rp - p} 0 0 ${sw} ${X(g - bb)} ${p + 0.5}V${cy - R}A${R} ${R} 0 0 ${k ? 1 : 0} ${X(g - bb)} ${cy + R}V${h - p}Z`;
      t.innerHTML = `<defs><linearGradient id="kk${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${on ? '#6A48C4' : '#4A318F'}"/><stop offset=".55" stop-color="${on ? '#4C3098' : '#37246E'}"/><stop offset="1" stop-color="${on ? '#3A2379' : '#2B1B59'}"/></linearGradient></defs><path d="${dis(0)}" fill="url(#kk${k})"/><path d="M${X(pan)} ${h - pan}V${Rp}A${Rp - pan} ${Rp - pan} 0 0 ${sw} ${X(g - pan)} ${pan + pan * 0.42}V${cy - R2}A${R2} ${R2} 0 0 ${k ? 1 : 0} ${X(g - pan)} ${cy + R2}V${h - pan}Z" fill="none" stroke="${on ? '#8F6FE6' : '#654AB0'}" stroke-width="${1.6 * ck}" stroke-linejoin="round"/><path d="M${X(g - bb)} ${cy - R}A${R} ${R} 0 0 ${k ? 1 : 0} ${X(g - bb)} ${cy + R}" fill="none" stroke="${on ? '#C3A9FF' : '#8D70D6'}" stroke-width="${5 * ck}"/>`;
      const L = s.querySelector('.logo'), en = k ? (lg * 363) / 450 : lg * ROBOT, boyu = k ? lg : (en * 291) / 512, cz = s.querySelector('.cizgi'), sz = s.querySelector('.soz');
      s.querySelector('.ic').style.top = cy + R + fp + ara + 'px'; L.style.width = en + 'px'; L.style.height = boyu + 'px'; L.style.margin = `${lg - boyu}px auto 0`; // iki logo aynı çizgiye oturur
      cz.style.width = lg * ROBOT * 1.12 + 'px'; sz.style.marginTop = lg * ARA - f * 0.1 + 'px'; sz.style.fontSize = f + 'px'; sz.style.width = g - pan * 1.3 - 4 + 'px'; s.style.setProperty('--yk', -Math.min(lg * 0.3, ara + 5) + 'px');
      if (k) { const ha = s.querySelector('.halka'), r = lg * 1.5; ha.style.width = ha.style.height = r + 'px'; ha.style.margin = `${-r / 2}px 0 0 ${-r / 2}px`; }
    }
    bitik = false; cizilen = ''; ciz(0, true);
  }
  const E = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), y3 = (x) => 1 - Math.pow(1 - E(x), 3), yg = (x) => { x = E(x); return x * x * (3 - 2 * x); }, ar = (a, b, t) => a + (b - a) * t;
  /** Kapının ardı: batan güneşin ışığı, eşikten uzanan yol ve ikisi */
  function ciz(dt, tek) {
    T += dt;
    // Giriş bitince resim durur, yeniden boyanmaz: beklerken oynayan yalnız kalpler ve logolardır (CSS)
    const bek = tb < 0 && T > 2.5 && !az ? 'durdu' : ''; if (bek && bek === cizilen && !tek) return; cizilen = bek;
    const t = tb < 0 ? -1 : T - tb, { x, y, w, h, R, cy } = Y, mx = x + w / 2, u = t < 0 ? 0 : az ? 1 : yg(t / 1.15), isi = az ? 1 : y3((T - 0.25) / 0.9);
    c.setTransform(K, 0, 0, K, -x * K, -y * K); c.clearRect(x, y, w, h); c.save(); c.beginPath(); c.moveTo(x + 1, y + h); c.lineTo(x + 1, y + w / 2); c.arc(mx, y + w / 2, w / 2 - 1, Math.PI, Math.PI * 2); c.lineTo(x + w - 1, y + h); c.closePath(); c.fillStyle = '#1A0D36'; c.fill(); c.clip();
    // ilk an: eşikte yanan çizgi aşağıdan yukarı uzar, sonra pencere dolar
    const bo = az ? 1 : y3(T / 0.8); c.beginPath(); c.rect(x, y + h * (1 - bo), w, h * bo); c.clip();
    const G = c.createLinearGradient(0, y, 0, y + h); G.addColorStop(0, '#FF9A78'); G.addColorStop(0.42, '#FFC59C'); G.addColorStop(0.72, '#FFE6C6'); G.addColorStop(1, '#FFD2A6'); c.fillStyle = G; c.fillRect(x, y, w, h);
    const gr = R * ar(0.66, 0.8, u), gy = cy - R * 0.04; c.fillStyle = '#FFF3DF'; c.beginPath(); c.arc(mx, gy, gr * isi, 0, Math.PI * 2); c.fill();
    const boy = R * ar(2.42, 2.62, u), ayak = Math.min(y + h - 16, cy + R * ar(1.83, 1.95, u)); c.fillStyle = '#E98567'; c.fillRect(x, ayak - 5, w, h); c.fillStyle = '#FFDDB8'; c.beginPath(); c.moveTo(mx - boy * 0.2, ayak - 5); c.lineTo(mx + boy * 0.2, ayak - 5); c.lineTo(mx + w * 0.42, y + h); c.lineTo(mx - w * 0.42, y + h); c.closePath(); c.fill();
    // Tek duruş, kare kare hareket yok: elleri birbirine uzanır ve öyle durur. Basınca ikisi olduğu gibi kayar, elleri kavuşur
    const s = boy / 1000, sl = (1 - isi) * R * 0.3, m = t < 0 ? 0 : az ? 1 : yg(t / 0.9); c.fillStyle = '#1C0B2E'; c.globalAlpha = isi;
    for (const q of [-1, 1]) { c.save(); c.translate(mx + q * (sl - m * boy * KAVUS[q < 0 ? 0 : 1]), ayak); c.beginPath(); c.rect(q < 0 ? -w : 0, -boy * 1.2, w, boy * 1.5); c.clip(); c.translate(-324 * s, -boy); c.scale(s / 2, s / 2); c.fill(o.kare(75), 'evenodd'); c.restore(); } c.restore();
    if (T < 2.4 || tek) { A.setTransform(K, 0, 0, K, 0, 0); A.clearRect(0, 0, ad.width, ad.height); o.hohla(A, ad.width / K / 2, ad.height / K * 0.5, Y.hen, az || tek && T > 2.4 ? 1 : yg((T - 0.2) / 1.5)); }
  }
  function don(z) { if (!yasa) return; requestAnimationFrame(don); const dt = Math.min(0.05, (z - son) / 1000 || 0.016); son = z; if (!Y || kok.hidden || document.hidden || bitik) return; ciz(dt); if (az || (tb >= 0 && T - tb > 2)) bitik = true; }
  const go = new ResizeObserver(olc); go.observe(kok); olc(); requestAnimationFrame(don);
  const api = {
    sol: $('.sol'), sag: $('.sag'), pc: $('.pc'), ek: $('.s2'), film: $('.film'), olc, baslik(s) { $('h1').textContent = s; olc(); },
    /** Dokunuşun içinde çağrılır; yönlendirmeyi bekletmez */
    bas(el) { if (tb >= 0) return; el.classList.add('basili'); tb = T; bitik = false; kok.classList.add('acik'); },
    kapan() { tb = -1; bitik = false; kok.classList.remove('acik'); kok.querySelectorAll('.basili').forEach((x) => x.classList.remove('basili')); },
    bastan() { api.kapan(); T = 0; kok.querySelectorAll('.gir').forEach((x) => { x.style.animationName = 'none'; void x.offsetWidth; x.style.animationName = ''; }); },
    zaman(v, b) { T = v; tb = b ?? -1; kok.classList.toggle('acik', tb >= 0); ciz(0, true); }, birak() { yasa = false; go.disconnect(); },
  };
  return api;
}

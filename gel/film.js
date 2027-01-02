/**
 * Tanıtım filmi. null iken karşılamada filmin hiçbir izi yoktur: düğme çıkmaz, boşluk kalmaz.
 * video: Full HD (1080x1920). hafif: aynı filmin 720x1280 hâli. İkisi de H.264 + AAC, mp4, başı önde (faststart): GitHub Pages parça parça
 * verir, inmeden oynamaya başlar. Yalnız dokununca istenir. Herkes Full HD izler; veri tasarrufu açık ya da bağlantı belirgin yavaşsa hafif
 * açılır, Full HD takılırsa kaldığı saniyeden hafifle sürer.
 * kapak: film inene kadar duran ilk görüntü. Kapının yuvarlak penceresinde o değil, iki sevgili ve kalpler durur; pencere de düğme de filmi açar.
 * Dosyaları uygulamadaki "Filmi izle" de buradan okur (src/lib/film.ts): adları değişirse orası da değişir.
 */
'use strict';
const FILM = { video: 'film.mp4', hafif: 'film-720.mp4', kapak: 'film-kapak.jpg', saniye: 85 };
/** Bu kadar saniye hiç veri gelmezse film açılamadı sayılır, kapıya dönülür */
const FILM_BEKLE = 20;
/** Full HD bu kadar saniye takılı kalırsa ya da ikinci kez takılırsa hafif sürüme geçilir */
const FILM_TAKIL = 5;
/** Ağ bilgisini yalnız Chromium verir; vermeyen (Safari, Firefox) Full HD açar. downlink: megabit/sn, Full HD'nin rahat akması için gereken pay */
const agYavas = (n = navigator.connection) => !!n && (n.saveData === true || /(^|-)[23]g$/.test(n.effectiveType ?? '') || (n.downlink > 0 && n.downlink < 4));

/**
 * Filmi bütün ekranda oynatır. Dokunuşun içinde çağrılır: ses ancak öyle açılır. Bitince, kapatınca, geri tuşuyla, Escape ile ya da
 * açılamazsa kapıya döner; sayfanın adresine dokunmaz (davet kodu yerinde kalır). Yalnız dokununca iner.
 */
function filmOynat(film, { bitti, olmadi }) {
  const k = document.createElement('div');
  k.className = 'oyuncu';
  k.setAttribute('role', 'dialog');
  k.setAttribute('aria-modal', 'true');
  k.setAttribute('aria-label', 'Tanıtım filmi');
  k.innerHTML = `<video playsinline preload="auto" disablepictureinpicture></video>
    <button class="dur" type="button" aria-label="Duraklat"><svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="42" fill="#120924" opacity=".72"/><path d="M33 26.5v31c0 2 2 3.1 3.7 2L60.2 44c1.5-1 1.5-3 0-4L36.7 24.5c-1.7-1.1-3.7 0-3.7 2z" fill="#FFC795"/></svg></button>
    <input type="range" min="0" max="1000" value="0" step="1" aria-label="Filmin neresi" />
    <button class="kapat" type="button" aria-label="Filmi kapat"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2 2l14 14M16 2L2 16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>`;
  const [v, dur, cubuk, kapat] = ['video', '.dur', 'input', '.kapat'].map((s) => k.querySelector(s));
  const arka = [...document.body.children].filter((e) => e.tagName !== 'SCRIPT');
  v.poster = film.kapak;
  let hafifte = !film.hafif || agYavas();
  v.src = hafifte && film.hafif ? film.hafif : film.video;
  document.body.append(k);
  for (const e of arka) e.inert = true;
  kapat.focus({ preventScroll: true });

  let acik = true;
  // Görüntü gelene kadar halka döner; hiç veri gelmezse beklemede bırakmaz
  let saat = 0;
  let takildi = 0;
  let takilma = 0;
  const bekle = () => {
    k.classList.add('bekler');
    clearTimeout(saat);
    saat = setTimeout(() => birak('olmadi'), FILM_BEKLE * 1000);
    if (!hafifte && !takildi) takildi = setTimeout(hafifle, FILM_TAKIL * 1000);
  };
  const geldi = () => {
    clearTimeout(saat);
    clearTimeout(takildi);
    takildi = 0;
    k.classList.remove('bekler');
  };
  /** Full HD yetişmiyor: aynı saniyeden hafif sürümle sürer, durdurulmuşsa durmuş kalır */
  const hafifle = () => {
    if (!acik || hafifte) return;
    hafifte = true;
    const [yer, durmus] = [v.currentTime, v.paused && v.readyState > 1];
    v.addEventListener('loadedmetadata', () => yer > 0.2 && (v.currentTime = yer), { once: true });
    v.src = film.hafif;
    bekle();
    if (!durmus) v.play().catch(isle);
  };
  const birak = (neden) => {
    if (!acik) return;
    acik = false;
    clearTimeout(saat);
    clearTimeout(takildi);
    v.pause();
    v.removeAttribute('src');
    v.load();
    for (const e of arka) e.inert = false;
    removeEventListener('popstate', geri);
    removeEventListener('keydown', tus);
    document.removeEventListener('fullscreenchange', ekran);
    document.removeEventListener('visibilitychange', gizli);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    k.remove();
    if (neden !== 'geri' && history.state?.film) history.back();
    if (neden === 'olmadi') olmadi();
    else bitti();
  };
  // Android'in geri tuşu sayfadan çıkarmaz, filmi kapatır
  const geri = () => birak('geri');
  const tus = (e) => {
    if (e.key === 'Escape') birak();
    if (e.key === ' ' && e.target !== dur && e.target !== kapat) {
      e.preventDefault();
      degis();
    }
  };
  // Tam ekrandan geri tuşuyla ya da Escape ile çıkan filmi bırakmış sayılır
  let tamEkran = false;
  const ekran = () => {
    if (document.fullscreenElement) tamEkran = true;
    else if (tamEkran) birak();
  };
  const gizli = () => document.hidden && v.pause();
  const degis = () => (v.paused ? v.play().catch(() => {}) : v.pause());
  const isle = () => {
    k.classList.toggle('durdu', v.paused);
    dur.setAttribute('aria-label', v.paused ? 'Devam ettir' : 'Duraklat');
  };
  history.pushState({ film: 1 }, '');
  addEventListener('popstate', geri);
  addEventListener('keydown', tus);
  document.addEventListener('fullscreenchange', ekran);
  document.addEventListener('visibilitychange', gizli);
  dur.onclick = degis;
  kapat.onclick = () => birak();
  v.onplay = v.onpause = isle;
  // Sarınca beklemek takılma sayılmaz; kendiliğinden ikinci duruşta beklemeden geçilir
  v.onwaiting = () => {
    bekle();
    if (!v.seeking && v.currentTime > 0.2 && ++takilma > 1) hafifle();
  };
  v.onplaying = v.oncanplay = geldi;
  v.onprogress = () => k.classList.contains('bekler') && bekle();
  v.onended = () => birak();
  v.onerror = () => (hafifte ? birak('olmadi') : hafifle());
  v.ontimeupdate = () => {
    const u = v.duration ? v.currentTime / v.duration : 0;
    cubuk.value = u * 1000;
    cubuk.style.setProperty('--dolu', `${u * 100}%`);
    cubuk.setAttribute('aria-valuetext', `${Math.round(v.currentTime)}. saniye`);
  };
  cubuk.oninput = () => {
    if (v.duration) v.currentTime = (cubuk.value / 1000) * v.duration;
  };
  bekle();
  // iPhone sayfayı tam ekran yapmaz: film orada pencerenin tamamını doldurur
  k.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
  // Tarayıcı sesi vermezse durmuş açılır, ortadaki düğme başlatır; dosya açılmıyorsa onerror söyler
  v.play().catch(isle);
}

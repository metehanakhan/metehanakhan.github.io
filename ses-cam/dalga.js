/* Kayıt ekranının camı: buğuda silinmiş ses dalgası. Yalnız çizer; yazı, düğme ve kayıt uygulamadadır
 * (src/components/ses/cam-dalga.tsx). Uygulama sesCam(ad, o) ile söyler.
 * Dalga üç yerde yaşar: kayıttan önce camda durur, konuşurken gerçek sesle çizilir, dinlerken ışık içinden geçer. */
(function (g) {
  'use strict';
  const N = Cam.CUBUK;
  /** Mikrofon saniyede bu kadar ölçülür (src/lib/ses/ses.ts ORNEK_HZ) */
  const HZ = 11;
  const E = Math.exp;
  const sakin = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const tuval = document.querySelector('canvas');
  const soyle = (o) => {
    // Web çerçevesi olayı kaçırmış olabilir: son durum burada da durur
    if (o.tur !== 'hazir') g.sesCamDurum = o.tur;
    if (g.ReactNativeWebView) g.ReactNativeWebView.postMessage(JSON.stringify({ kaynak: 'ses-cam', ...o }));
    else g.hohlaCamOlay?.(o);
  };
  const dizi = (f) => Array.from({ length: N }, (_, i) => f(i));

  let cam = null;
  let r = Math.min(g.devicePixelRatio || 1, 2.25);
  /** src/lib/ses/kayit-yer.ts: dalganın yeri, su çizgisi, alttaki düğmelerin boyu */
  let yer = null;
  let hal = 'once';
  /** Duran dalganın çubukları (önce ve dinlerken) */
  let cubuk = dizi(() => 0.07);
  /** `v`: son çubuktan beri en yüksek ses. En sağdaki çubuk onunla, ses gelirken büyür */
  const canli = { l: [], n: 0, gecen: 0, v: 0 };
  const cal = { p: 0, sure: 0, calar: false };
  let seviye = 0;
  let dur = false;
  const gidis = new Son({ sakin });
  const D = { amp: dizi(() => 0), al: dizi(() => 0), is: dizi(() => 0), kay: 0, x1: null };

  /** Çubukların o anki hedefi */
  function hedef() {
    if (hal === 'kayit' || hal === 'kesildi') {
      const olan = [...canli.l, canli.v];
      const bas = olan.length - N;
      const v = dizi((i) => olan[bas + i]);
      return {
        amp: v.map((x) => (x == null ? 0 : 0.06 + 0.94 * x)),
        al: v.map((x, i) => (x == null ? 0 : Math.min(1, 0.16 + (i / N) * 1.5))),
        is: v.map((x, i) => (x == null || hal !== 'kayit' ? 0 : Math.max(0, (i - N + 9) / 9) * 0.95)),
        hizli: true,
      };
    }
    if (hal === 'sayim') return { amp: dizi(() => 0), al: dizi(() => 0), is: dizi(() => 0), hizli: true };
    if (hal === 'gitti') {
      // Işık ortadan iki yana yayılır; toplanma aşağıda (son.js)
      const y = bitis.yayil * 20;
      return { amp: cubuk, al: dizi(() => 1), is: dizi((i) => sik(y - Math.abs(i - N / 2 + 0.5))) };
    }
    if (hal === 'bak') return { amp: cubuk, al: dizi(() => 1), is: dizi((i) => (cal.calar ? Math.max(0, Math.min(1, cal.p * N - i)) : 0)) };
    // Önce: ılık bir ışık arada bir içinden geçer
    const p = ((cam?.t ?? 0) * 0.22) % 1.9;
    return { amp: cubuk, al: dizi(() => 1), is: dizi((i) => (sakin ? 0 : 0.55 * Math.max(0, 1 - Math.abs(p * N - i) / 5))) };
  }

  const sik = (v) => Math.max(0, Math.min(1, v));
  /** Gönderildi: dalganın ne kadarı toplandı, cam ne kadar açık, hâlâ çizilecek mi */
  let bitis = { topla: 0, yayil: 0, acik: 0, karart: 1, ciz: true };

  function adim(dt) {
    if (hal === 'gitti') {
      bitis = gidis.adim(dt, soyle);
      // Pencere camı bütünüyle örttü: altta kalan çizilmez
      if (!bitis.ciz) return;
    }
    const h = hedef();
    const yum = (k) => (sakin ? 1 : 1 - E(-dt * k));
    for (let i = 0; i < N; i++) {
      D.amp[i] += (h.amp[i] - D.amp[i]) * yum(h.hizli ? 22 : 8);
      D.al[i] += (h.al[i] - D.al[i]) * yum(h.hizli ? 14 : 8);
      D.is[i] += (h.is[i] - D.is[i]) * yum(13);
    }
    if (hal === 'kayit') canli.gecen += dt;
    if (cal.calar && cal.sure) cal.p = Math.min(1, cal.p + dt / cal.sure);
    const ses = hal === 'kayit' ? Math.max(canli.l.at(-1) ?? 0, canli.v) : cal.calar ? cubuk[Math.min(N - 1, Math.floor(cal.p * N))] : 0;
    seviye += (ses - seviye) * (1 - E(-dt * 8));

    const s = cam.d;
    const y = (ad, v, k) => (s[ad] += (v - s[ad]) * yum(k));
    y('aciklik', hal === 'gitti' ? bitis.acik : 0, 2.4);
    s.karart = hal === 'gitti' ? bitis.karart : 1;
    y('renkli', hal === 'kayit' ? seviye : 0, 5);
    s.ust = yer.ust;
    s.alt = yer.alt;
    const nefes = hal === 'sayim' ? 0.75 : hal === 'kayit' ? 0.15 + 0.55 * seviye : 0;
    s.nefes[0] = cam.en / 2;
    s.nefes[1] = yer.y;
    s.nefes[2] += (cam.en * (0.62 + 0.25 * nefes) - s.nefes[2]) * (1 - E(-dt * 3));
    s.nefes[3] += (nefes - s.nefes[3]) * (1 - E(-dt * 2.6));
    if (sayi.ne) {
      sayi.t += dt;
      s.yaziAlfa = sik(sayi.t * 6) * Math.min(1, Math.max(0, (0.8 - sayi.t) * 5));
    } else s.yaziAlfa += (0 - s.yaziAlfa) * (1 - E(-dt * 5));

    const en = yer.x1 - yer.x0;
    // Yeni ölçü gelene kadar dalga yarım çubuk yarım çubuk sola akar, sıçramaz
    D.x1 = yer.x0 + en * (h.hizli && hal !== 'gitti' ? 0.92 : 1);
    D.kay = hal === 'kayit' ? Math.min(1, canli.gecen * HZ) : 0;
    const w = (en / N) * 0.3;
    // Dalga ortasına toplanır: çubuklar yaklaşır, kısalır, iz buğuya karışır
    const k = hal === 'gitti' ? bitis.topla : 0;
    const cx = cam.en / 2;
    const top = (v) => v + (cx - v) * k;
    cam.ciz({ ...D, amp: D.amp.map((v) => v * (1 - k)), al: D.al.map((v) => v * (1 - sik((k - 0.55) / 0.4))), x0: top(yer.x0), x1: top(D.x1), y: yer.y, h: yer.h, w: w * (1 - 0.55 * k) }, dt);
  }

  /** Geri sayım parmakla cama yazılır */
  const sayi = { ne: '', t: 0 };
  function sayiYaz(n) {
    // İlk sayı dalga silindikten sonra yazılır, üstüne binmez
    Object.assign(sayi, { t: sayi.ne ? 0 : -0.2, ne: String(n) });
    const c = cam.yazi;
    const x = c.getContext('2d');
    const o = c.width / cam.en;
    x.setTransform(o, 0, 0, o, 0, 0);
    x.clearRect(0, 0, cam.en, cam.boy);
    x.fillStyle = x.strokeStyle = '#fff';
    x.font = `${Math.min(170, yer.h * 3)}px "Patrick Hand"`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineWidth = 5;
    x.lineJoin = 'round';
    x.strokeText(sayi.ne, cam.en / 2, yer.y);
    x.fillText(sayi.ne, cam.en / 2, yer.y);
    cam.yaziYeni = true;
  }

  function olc() {
    const en = document.documentElement.clientWidth;
    // Klavye açılınca pencere kısalır; cam boyunu korur
    const boy = en === cam.en ? Math.max(g.innerHeight, cam.boy) : g.innerHeight;
    if (!en || !boy || !yer) return;
    cam.boyutla(en, boy, r, yer.ufuk);
    gidis.olc(en, boy, yer);
  }
  let son = 0;
  let yavas = 0;
  let kare = 0;
  let gorundu = false;
  function dongu(z) {
    if (dur) return;
    requestAnimationFrame(dongu);
    // Dalga dururken saniyede 30 kare yeter: telefon ısınmasın
    if (hal === 'once' && z - son < 30) return;
    const ham = z - son;
    son = z;
    if (document.hidden || !yer) return;
    olc();
    if (kare++ > 40 && ham < 200 && hal !== 'once') {
      yavas += (Number(ham > 26) - yavas) * 0.03;
      if (yavas > 0.7 && r > 1.3) {
        r = Math.max(1.25, r * 0.75);
        yavas = kare = 0;
      }
    }
    adim(Math.min(0.05, ham / 1000 || 0.016));
    if (!gorundu) {
      gorundu = true;
      tuval.classList.add('gorunur');
      soyle({ tur: 'gorundu' });
    }
  }

  const KOMUT = {
    yer(o) {
      yer = o;
    },
    /** { hal, cubuk?, sayi?, beden?, arama? } */
    hal(o) {
      if (o.hal === 'kayit' && hal !== 'kayit' && hal !== 'kesildi') Object.assign(canli, { l: [], n: 0, gecen: 0, v: 0 });
      if (o.hal === 'bak') gidis.hazirla(o.beden);
      if (o.hal === 'gitti' && hal !== 'gitti' && yer && cam.en) {
        bitis = { topla: 0, yayil: 0, acik: 0, karart: 1, ciz: true };
        cal.calar = false;
        gidis.basla(!!o.arama);
      } else if (hal === 'gitti' && o.hal !== 'gitti') gidis.birak();
      hal = o.hal;
      if (o.cubuk) cubuk = dizi((i) => o.cubuk[i] ?? 0.07);
      if (hal !== 'sayim') sayi.ne = '';
      else if (o.sayi && yer && cam) {
        olc();
        sayiYaz(o.sayi);
      }
    },
    /** Kaydın son ölçüleri ve toplam sayısı: her ölçü bir çubuk */
    canli(o) {
      const yeni = o.n - canli.n;
      if (yeni > 0) {
        // Çubuklar bir yer kayar, yumuşatılan boylar da onlarla
        for (let k = 0; k < Math.min(yeni, N); k++)
          for (const ad of ['amp', 'al', 'is']) {
            D[ad].shift();
            D[ad].push(0);
          }
        canli.gecen = 0;
        canli.v = 0;
      }
      canli.n = o.n;
      canli.l = o.l;
    },
    seviye(o) {
      canli.v = Math.max(canli.v, o.v);
    },
    konum(o) {
      if (o.calar !== cal.calar || Math.abs(o.p - cal.p) * o.sure > 0.35) cal.p = o.p;
      cal.calar = o.calar;
      cal.sure = o.sure;
    },
    duraklat(o) {
      const once = dur;
      dur = o.dur;
      if (once && !dur) requestAnimationFrame(dongu);
    },
  };
  try {
    cam = new Cam(tuval);
  } catch (e) {
    // Çizemeyen telefonda uygulama kendi sade dalgasını gösterir
    soyle({ tur: 'olmadi', mesaj: String(e?.message ?? e).slice(0, 200) });
  }
  tuval.addEventListener('webglcontextlost', () => {
    dur = true;
    soyle({ tur: 'olmadi', mesaj: 'çizim bağlamı kapandı' });
  });
  g.sesCam = (ad, o) => {
    if (cam) KOMUT[ad]?.(o ?? {});
  };
  document.fonts?.load?.('40px "Patrick Hand"', '123').catch(() => {});
  if (cam) {
    requestAnimationFrame(dongu);
    soyle({ tur: 'hazir' });
  }
})(globalThis);

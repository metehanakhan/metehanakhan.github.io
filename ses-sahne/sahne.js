/* Ses köşesinin sahnesi: ışıklı pencereler, aralanan kapı, kâğıt uçak.
 * Yalnız çizer ve dokunuşu haber verir. Liste, kayıt, çalma, gönderme ve bütün sözler uygulamadadır
 * (src/components/ses/sahne-ortak.ts). Uygulama sesSahne(ad, o) ile söyler, burası soyle({ tur }) ile cevap verir.
 * Webde soyle, dokunuşun içinde ve beklemeden çağrılır: iPhone sesi ancak öyle açar. */
(function (g) {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const kac = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const sakin = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const soyle = (o) => {
    if (g.ReactNativeWebView) g.ReactNativeWebView.postMessage(JSON.stringify({ kaynak: 'ses-sahne', ...o }));
    else g.hohlaSesOlay?.(o);
  };

  // ---------------------------------------------------------------- ölçü
  const kok = $('#telefon');
  let en = 0;
  let boy = 0;
  let klavye = 0;
  const yaziyor = () => document.activeElement?.tagName === 'TEXTAREA';
  /** Klavye açılınca pencere küçülebilir: sahne boyunu korur, yalnız kâğıt görünen yere sığar (posta.js) */
  function olc() {
    const W = document.documentElement.clientWidth;
    const H = g.innerHeight;
    if (!W || !H || (Math.abs(W - en) < 1 && (Math.abs(H - boy) < 1 || (H < boy && yaziyor())))) return;
    en = W;
    boy = H;
    kok.style.height = `${H}px`;
    kok.classList.toggle('kisa', H < 640);
    evCiz();
  }
  g.gorunurBoy = () => Math.min(boy, g.innerHeight, g.visualViewport?.height ?? boy, klavye ? boy - klavye : boy);

  // ---------------------------------------------------------------- ışıklı pencereler
  const PENCERE_IK = {
    kalp: '<svg viewBox="0 0 24 24"><path d="M12 19.500S4 14.900 4 9.300A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 8 2.100c0 5.600-8 10.200-8 10.200z"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="m7 7 10 10M17 7 7 17"/></svg>',
  };
  const simge = (ad) => PENCERE_IK[ad] ?? `<svg viewBox="0 0 24 24">${Arama.IK[ad] ?? ''}</svg>`;
  let ev;
  try {
    ev = new Ev($('#evTuval'), { sakin });
  } catch {
    ev = { alfa: 0, adim() {}, koy() {}, ortulu() {} };
  }
  if (!ev.x) kok.classList.add('cizimsiz');
  /** { baslik, alt, notu, l: [{ id, ad, hal, yazi, is, ne }], ayak: { yazi } | { tuslar: [{ is, ad, ikon }] }, beden, kilit } */
  let N = null;
  /** Çalan ses: { id: pencere, zarf, sure, kapi } */
  let C = null;
  const K = { p: 0, calar: false, yazi: '', not: '' };
  const saat = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const yaz = (el, h) => {
    if (el.son === h) return false;
    el.son = h;
    el.innerHTML = h;
    return true;
  };
  function evCiz() {
    if (!N || !en) return;
    const B = $('#onun .evBas').getBoundingClientRect();
    const ust = B.bottom - kok.getBoundingClientRect().top + 8;
    const dip = $('#onunAyak');
    const ayak = N.ayak ? boy - (dip.getBoundingClientRect().top - kok.getBoundingClientRect().top) + 8 : 14 + (parseFloat(getComputedStyle(kok).getPropertyValue('--alt')) || 0);
    const yer = Ev.yerles(N.l.length, en, ust, boy - ayak);
    const kap = $('#onunSatir');
    const od = kap.contains(document.activeElement) ? document.activeElement.dataset.an : null;
    const h = N.l
      .map((p, i) => {
        const cal = C && !C.kapi && C.id === p.id;
        const y = yer[i];
        const w = Math.min(y.gen, y.b * 2 + 34);
        const yazi = cal ? saat(K.p * C.sure) : p.yazi;
        const kutu = `left:${(y.x - w / 2).toFixed(1)}px;top:${(y.y - y.h - 4).toFixed(1)}px;width:${w.toFixed(1)}px;height:${(y.h + 62).toFixed(1)}px`;
        return `<button class="pnc" data-an="${kac(p.id)}" data-hal="${cal ? 'caliyor' : kac(p.hal)}" aria-label="${kac(`${p.ad}, ${yazi}. ${cal ? 'Durdur' : p.ne}`)}" style="${kutu}"><b>${kac(p.ad)}</b><small${p.is ? ' class="is"' : ''}>${kac(yazi)}</small></button>`;
      })
      .join('');
    if (yaz(kap, h) && od) kap.querySelector(`[data-an="${od}"]`)?.focus({ preventScroll: true });
    ev.koy(
      N.l.map((p, i) => ({ id: `${N.taraf}-${p.id}`, hal: p.hal, yer: yer[i] })),
      { beden: N.beden, sic: Ev.SIC, ayak: N.ayak ? ayak : 40 },
    );
  }
  function ayakCiz() {
    const caliyor = C && !C.kapi;
    const a = N?.ayak;
    const h = caliyor
      ? `<p class="soyler">${kac(K.yazi)}</p>`
      : a?.tuslar
        ? `<div class="tuslar">${a.tuslar.map((t) => `<button class="tus" data-is="${kac(t.is)}"><i>${simge(t.ikon)}</i>${kac(t.ad)}</button>`).join('')}</div>`
        : a?.yazi
          ? `<p>${kac(a.yazi)}</p>`
          : '';
    yaz($('#onunAyak'), h);
  }
  function pencereler(o) {
    N = o;
    $('#onun').classList.toggle('solgun', !o);
    if (!o) return;
    $('#onunBas').textContent = o.baslik;
    yaz($('#onunSoz'), o.notu ? `<button class="notu">${simge(o.notuIkon ?? 'ucak')}<span>${kac(o.notu)}</span></button>` : kac(o.alt));
    $('#kilit').hidden = !o.kilit;
    ayakCiz();
    evCiz();
  }
  $('#geri').onclick = () => soyle({ tur: 'geri' });
  $('#kilit').onclick = () => soyle({ tur: 'kilit' });
  $('#onunSoz').onclick = (e) => e.target.closest('.notu') && soyle({ tur: 'notu' });
  $('#onunAyak').onclick = (e) => {
    const is = e.target.closest('[data-is]')?.dataset.is;
    if (is) soyle({ tur: 'ayak', is });
  };
  $('#onunSatir').onclick = (e) => {
    const id = e.target.closest('.pnc')?.dataset.an;
    if (id) soyle({ tur: 'pencere', id });
  };

  let hs;
  function haber(yazi) {
    const b = $('#haber');
    if (yazi) b.textContent = yazi;
    b.classList.toggle('acik', !!yazi);
    clearTimeout(hs);
    if (yazi) hs = setTimeout(() => b.classList.remove('acik'), 3600);
  }

  // ---------------------------------------------------------------- kapı ve uçak
  /** Zil kimden: 'gelen' çalar ve titretir, 'giden' kısık çalar, '' susar */
  let zil = '';
  const zilKoy = (v) => {
    if (zil && v !== zil) soyle({ tur: 'zil', cal: false });
    zil = v;
  };
  /** Kayıt sürerken uygulamadan gelen canlı değerler */
  let canli = null;
  let kisi = { ad: '', beden: 'notr' };
  let kime = { e: '' };
  /** Uçak ekranı açık: tuşlar burada karşılanır, uygulamaya yalnız sonucu gider */
  let mesajda = false;
  let sonuc = null;
  const A = new Arama($('#cagri'), {
    sakin,
    tin(n) {
      if (!zil) return;
      if (zil === 'gelen') Cinla.titre(n);
      // Kapı turun başında aralanır, telefon o karede çalar (kayıtta iki kısa çalış, kapının iki aralanışıyla aynı ara)
      if (n === 0) soyle({ tur: 'zil', cal: true, kisik: zil === 'giden' });
    },
    bas(yer, id) {
      if (!mesajda) navigator.vibrate?.(12);
      if (/^hop/.test(id)) {
        const acik = id === 'hop0';
        A.tus('sag', acik ? 'hop1' : 'hop0');
        return soyle({ tur: 'hoparlor', acik });
      }
      if (/^ipucu/.test(id)) {
        A.ipucu = !A.ipucu;
        A.tus('sag', A.ipucu ? 'ipucu1' : 'ipucu0');
        return soyle({ tur: 'ipucu', acik: A.ipucu });
      }
      if (!mesajda) return soyle({ tur: 'dugme', id });
      if (id === 'firlat') P.firlat();
      else if (id === 'duzelt') P.duzelt();
      else if (id === 'cevap') P.yaz(kime);
      else if (id === 'ucakac') {
        P.ac();
        soyle({ tur: 'mesajAcildi' });
      } else if (id === 'x' || id === 'sonra' || id === 'kapa') mesajKapat();
    },
  });
  const P = new Posta($('#cagri'), A, {
    sakin,
    // Sesi uygulama çalar (gerçek kayıt, Ayarlar'daki Sesler düğmesine uyar)
    ses: (ne, i) => soyle({ tur: 'ucakSesi', ne, i }),
    olay: {
      taslak: (metin) => mesajda && soyle({ tur: 'mesajTaslak', metin }),
      yolla: (metin) =>
        new Promise((ok) => {
          sonuc = ok;
          soyle({ tur: 'mesajYolla', metin });
        }),
      bitti() {
        mesajda = false;
        A.kapat();
        soyle({ tur: 'mesajKapandi', metin: '' });
      },
    },
  });
  function mesajKapat() {
    if (!mesajda) return;
    mesajda = false;
    P.kapat();
    A.kapat();
    soyle({ tur: 'mesajKapandi', metin: P.taslak });
  }
  function kapiAc(hal, o, d) {
    kisi = o.kisi ?? kisi;
    if (!A.hal || A.hal === 'kapaniyor' || o.yeniden) A.basla(hal, kisi, d);
    else A.koy(hal, d);
  }

  const KOMUT = {
    /** Güvenli boşluklar ve klavyenin yüksekliği (px) */
    yer({ ust = 0, alt = 0, klavye: k = 0 }) {
      kok.style.setProperty('--ust', `${ust}px`);
      kok.style.setProperty('--alt', `${alt}px`);
      klavye = k;
      if (A.hal) A.olc();
      evCiz();
    },
    pencereler,
    calan(o) {
      // Aynı sesin dalgası sonradan gelir (ilk kez dinlenen): yeri bozulmaz
      const ayni = C && o && C.id === o.id && !!C.kapi === !!o.kapi;
      C = o;
      if (!ayni) Object.assign(K, { p: 0, calar: false, not: '' });
      K.yazi = o?.yazi ?? '';
      ayakCiz();
      evCiz();
    },
    /** Çalanın yeri (saniyede on kez gelir, arası burada tamamlanır) */
    konum({ p, calar, yazi, sure, not = '' }) {
      K.not = not;
      if (C && sure) C.sure = sure;
      K.p = Math.abs(p - K.p) < 0.04 ? K.p + (p - K.p) * 0.3 : p;
      K.calar = calar;
      if (yazi !== undefined && yazi !== K.yazi) {
        K.yazi = yazi;
        ayakCiz();
      }
    },
    /** { hal, kisi, durum, not, sol, sag, bas, x, zil, yeniden } ya da { hal: 'kapat', bekle } */
    kapi(o) {
      zilKoy(o.zil ?? '');
      if (o.hal === 'kapat') return A.kapat(o.bekle ?? 0);
      if (o.ipucu !== undefined) A.ipucu = o.ipucu;
      kapiAc(o.hal, o, o);
    },
    tus: ({ yer, ad }) => A.hal && A.tus(yer, ad),
    canli(o) {
      canli = o && { ...canli, ...o };
    },
    mesajYaz(o) {
      kime = { e: o.e };
      if (!A.hal || A.hal === 'kapaniyor') kapiAc('yaz', o, { sol: 'duzelt', sag: 'firlat', x: true });
      mesajda = true;
      zilKoy('');
      P.taslak = o.ilk ?? '';
      P.yaz(kime);
    },
    mesajGelen(o) {
      kime = { e: o.e };
      kapiAc('firlat', { ...o, yeniden: true }, { sol: 'sonra', sag: 'ucakac' });
      mesajda = true;
      zilKoy('');
      P.taslak = o.ilk ?? '';
      P.gelen(kime, o.metin);
    },
    mesajSonuc({ oldu }) {
      sonuc?.(!!oldu);
      sonuc = null;
    },
    mesajKapat,
    haber: ({ yazi }) => haber(yazi),
    duraklat({ dur }) {
      durdu = dur;
      if (!dur) son = 0;
    },
  };
  g.sesSahne = (ad, o) => KOMUT[ad]?.(o);

  // ---------------------------------------------------------------- her kare
  let durdu = false;
  let son = 0;
  let yavas = 0;
  let kare = 0;
  /** Işığın gücü: sesin o anki yüksekliği */
  const guc = () => {
    const z = C?.zarf;
    if (!z?.length || !K.calar) return 0;
    const x = Math.min(z.length - 1, K.p * z.length);
    const i = Math.floor(x);
    return Math.max(0, z[i] + ((z[i + 1] ?? 0) - z[i]) * (x - i) - 0.06);
  };
  function adim(dt) {
    olc();
    if (C && K.calar && C.sure) {
      const once = Math.floor(K.p * C.sure);
      K.p = Math.min(1, K.p + dt / C.sure);
      if (!C.kapi && Math.floor(K.p * C.sure) !== once) evCiz();
    }
    if (canli?.surer) canli.sure += dt;
    const v = guc();
    if (A.hal) {
      A.adim(dt, canli ? { v: Math.max(0, canli.v - 0.06), sure: canli.sure, yazi: canli.yazi, kalan: canli.kalan } : { v, sure: C ? K.p * C.sure : 0, kalan: K.not });
      P.adim(dt);
      if (!A.hal) {
        canli = null;
        soyle({ tur: 'kapandi' });
      }
    }
    // Kapının örttüğü pencereler çizilmez, telefon yorulmaz
    if (A.orter) ev.ortulu(!!N);
    else ev.adim(dt, !!N, en, boy, { calan: C && !C.kapi && N ? `${N.taraf}-${C.id}` : '', v: C?.kapi ? 0 : v });
  }
  function dongu(z) {
    requestAnimationFrame(dongu);
    if (durdu || document.hidden) return;
    const ham = z - son;
    son = z;
    // Yavaş telefonda çözünürlük kendiliğinden düşer
    if (kare++ > 40 && ham < 200) {
      yavas += ((ham > 26) - yavas) * 0.03;
      if (yavas > 0.7 && (A.kis ?? 1) > 0.45) {
        A.kis = ev.kis = (A.kis ?? 1) * 0.78;
        yavas = kare = 0;
      }
    }
    adim(Math.min(0.05, ham / 1000 || 0.016));
  }
  g.addEventListener('error', (e) => soyle({ tur: 'hata', mesaj: String(e.message).slice(0, 200) }));
  document.addEventListener('contextmenu', (e) => yaziyor() || e.preventDefault());
  // Mesaj kâğıda bu yazıyla işlenir: yazı tipi geç gelirse yeniden işlenir
  document.fonts?.load('20px "Patrick Hand"', 'aığş').then(() => P.hal && P.metin && P.isle(P.metin)).catch(() => {});
  olc();
  requestAnimationFrame(dongu);
  soyle({ tur: 'hazir' });
})(globalThis);

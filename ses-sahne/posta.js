/* Mesaj bırak: kapıdan kâğıt gelir, üstüne yazılır, kat kat uçak olur, parmakla fırlatılır, kapının ışığında kaybolur.
 * Karşı tarafta aynı kapıdan süzülüp yere konar, açılınca katları çözülür ve mesaj okunur.
 * Kâğıdın yeri her an tek bir duruştan gelir: { x, y, s, q } (x, y ekranda css px, s kâğıdın eni, q dönüş). */
(function (g) {
  'use strict';
  const U = g.Ucak,
    SINIR = 160,
    sik = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    kar = (a, b, k) => a + (b - a) * k,
    yum = (p) => {
      p = sik(p);
      return p * p * (3 - 2 * p);
    },
    L = (c) => c * c * (0.7 * c + 0.3);
  const { sin, cos, exp, PI, hypot, min, max } = Math,
    UZAK = 4.6,
    DERIN = 1500,
    OR = U.ORAN,
    YZ = { pay: 0.1, ust: 0.105, px: 0.072, ara: 0.098 },
    EL = U.EL;
  const dunya = (x, y, z) => [x, y * cos(EL) - z * sin(EL), y * sin(EL) + z * cos(EL)]; // odadaki yön (sağ, yukarı, bize doğru) -> ekran
  const DUZ = [0, 0, 0, 1],
    YATIK = U.bak(dunya(0, 0, -1)),
    EGIK = U.Qx(U.Qc(1, 0, 0, -0.52), U.Qc(0, 0, 1, 0.06)),
    YAN = U.Qx(U.Qc(0, 0, 1, -0.62), U.Qx(U.Qc(1, 0, 0, -0.18), U.Qc(0, 1, 0, -1.28))),
    HAZIR = U.bak(dunya(0, 0.16, -1)),
    KONUK = U.bak(dunya(-0.62, 0, 0.8));
  const DEGME = 0.885; // inişte yere değdiği an
  const birak = (a, b, k) => ({ x: kar(a.x, b.x, k), y: kar(a.y, b.y, k), s: kar(a.s, b.s, k), q: U.Qk(a.q, b.q, k) });

  class Posta {
    /** olay: { yolla(metin) -> Promise<bool>, bitti(), haber(ad) } */
    constructor(kap, arama, { sakin, olay, ses }) {
      this.kap = kap;
      this.A = arama;
      this.sakin = sakin;
      this.olay = olay;
      // Hareketi azalt: kâğıt katlanmadan, süzülmeden yerine geçer, sesi de olmaz
      this.ses = sakin || !ses ? () => {} : ses;
      this.hal = '';
      this.el = kap.querySelector('#kagitYazi');
      this.dugme = kap.querySelector('#kagitBitti');
      this.sayac = kap.querySelector('#kagitSayac');
      this.parmak = kap.querySelector('#kagitParmak');
      this.oku = kap.querySelector('#kagitOku');
      this.tuval = kap.querySelector('#ucakTuval');
      this.ucak = new U(this.tuval);
      this.kanvas = document.createElement('canvas');
      this.taslak = '';
      this.el.maxLength = SINIR;
      this.el.addEventListener('input', () => {
        clearTimeout(this.tz);
        this.tz = setTimeout(() => this.hal === 'yaz' && this.olay.taslak?.(this.el.value), 600);
        this.el.value = this.el.value.replace(/\n+/g, ' ');
        this.say();
      });
      this.el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.katla();
        }
      });
      this.dugme.addEventListener('click', (e) => {
        e.stopPropagation();
        this.katla();
      });
      kap.addEventListener('pointerdown', (e) => this.tut(e));
      kap.addEventListener('pointermove', (e) => this.surukle(e));
      for (const t of ['pointerup', 'pointercancel']) kap.addEventListener(t, (e) => this.birak(e));
    }
    say() {
      const n = this.el.value.trim().length,
        k = SINIR - this.el.value.length;
      this.dugme.disabled = !n;
      this.sayac.textContent = k <= 40 ? String(k) : '';
    }

    /* ---------- yerler ---------- */
    olc() {
      const { en, boy, taban, b, h, yT, th } = this.A;
      const gorunur = g.gorunurBoy?.() ?? g.visualViewport?.height ?? boy,
        ustPay = this.A.ustPay || 0,
        gor = this.hal === 'yaz' && gorunur < boy - 90 ? gorunur : boy;
      /* klavyenin üstünde kalan */ this.klavye = gor < boy;
      this.en = en;
      this.boy = boy;
      const alan = yT - th / 2 - 14 - 54 - ustPay;
      this.S = min(en - 44, alan / OR, 372);
      const ust = ustPay + (this.klavye ? 46 : 50) + (this.klavye ? 0 : max(0, (alan - this.S * OR) / 2));
      this.sayfa = { x: en / 2, y: ust + (this.S * OR) / 2, s: this.S, q: DUZ };
      this.gorunen = gor;
      this.kapi = { x: en / 2, y: taban - h * 0.44 };
      this.yerY = (yT - th / 2 + taban) / 2 - 6;
      this.ufukY = (UZAK * taban - this.yerY) / (UZAK - 1);
      this.tabanY = taban;
      this.orta = { x: en / 2, y: boy * 0.46, s: this.S * 0.86, q: EGIK };
      this.hazirYer = { x: en / 2, y: yT - th / 2 - min(en * 0.56, 232) * 0.52 - 14, s: min(en * 0.56, 232), q: HAZIR };
      this.konukYer = { x: en / 2 + 18, y: this.yerY - 38, s: min(en * 0.47, 200), q: KONUK };
      const e = this.el.style,
        S = this.S;
      e.left = en / 2 - S * (0.5 - YZ.pay) + 'px';
      e.top = ust + S * YZ.ust + 'px';
      e.width = S * (1 - 2 * YZ.pay) + 'px';
      e.height = S * YZ.ara * 9 + 'px';
      e.fontSize = S * YZ.px + 'px';
      e.lineHeight = S * YZ.ara + 'px';
      this.ucak.boyutla(en, boy, g.Arama.ol(this.A.kis));
      const pd = min(gor - 34, this.klavye ? 1e9 : (ust + S * OR + boy) / 2 + 4);
      this.dugme.style.transform = `translate(-50%,-50%) translate(${en / 2}px,${pd}px)`;
      this.dugmeY = pd;
      e.height = min(S * YZ.ara * 9, pd - 29 - ust - S * YZ.ust) + 'px';
      e.overflowY = this.klavye ? 'auto' : 'hidden';
      this.sayac.style.transform = `translate(-100%,-50%) translate(${en / 2 + S * 0.42}px,${this.klavye ? pd : ust + S * OR - S * 0.09}px)`;
    }
    /** Yazıyı kâğıdın dokusuna işler. Satırlar ekrandaki yazı alanıyla aynı ölçüden kırılır */
    isle(metin) {
      const W = 1280,
        H = Math.round(W * OR),
        c = this.kanvas;
      c.width = W;
      c.height = H;
      const x = c.getContext('2d');
      x.fillStyle = '#000';
      x.fillRect(0, 0, W, H);
      x.font = `${W * YZ.px}px "Patrick Hand"`;
      x.fillStyle = '#fff';
      x.textBaseline = 'alphabetic';
      const gen = W * (1 - 2 * YZ.pay) + 0.5,
        sat = [];
      let q = '';
      for (let k of metin.trim().split(/\s+/)) {
        if (q && x.measureText(q + ' ' + k).width > gen) {
          sat.push(q);
          q = '';
        }
        while (!q && x.measureText(k).width > gen) {
          let n = k.length - 1;
          while (n > 1 && x.measureText(k.slice(0, n)).width > gen) n--;
          sat.push(k.slice(0, n));
          k = k.slice(n);
        }
        q = q ? q + ' ' + k : k;
      }
      if (q) sat.push(q);
      const m = x.measureText('Hg'),
        a = m.fontBoundingBoxAscent ?? W * YZ.px,
        d = m.fontBoundingBoxDescent ?? 0;
      sat.forEach((s, i) => x.fillText(s, W * YZ.pay, W * (YZ.ust + YZ.ara * i) + (W * YZ.ara - a - d) / 2 + a));
      this.satirlar = sat;
      this.no = (this.no || 0) + 1;
      this.ucak.yaz(c);
    }

    /* ---------- akış ---------- */
    koy(hal) {
      this.hal = hal;
      this.z = 0;
      this.hizli = 1;
      this.kap.dataset.posta = hal;
      this.kap.dataset.yaziyor = hal === 'yaz' ? 'evet' : hal === 'gel' ? 'geliyor' : '';
    }
    /** Kapının altından boş kâğıt gelir */
    yaz(kime, ilk) {
      this.kime = kime;
      this.tau = 0;
      this.iz = [0, 0, 0, 0];
      this.metin = '';
      this.el.value = ilk ?? this.taslak;
      this.el.placeholder = `${kime.e} bir şey yaz`;
      this.say();
      this.isle('');
      this.kalan = 0;
      this.murek = 0;
      this.tuval.hidden = false;
      this.koy('gel');
      const A = this.A;
      A.yaziYok = A.tusYok = true;
      A.koy('yaz', { durum: '', not: '', x: true });
      this.olc();
      this.el.focus({ preventScroll: true });
    }
    katla() {
      if (this.hal !== 'yaz' && this.hal !== 'gel') return;
      const m = this.el.value.trim();
      if (!m) return;
      this.metin = m;
      this.taslak = m;
      this.isle(m);
      this.murek = 1;
      this.bas0 = this.poz;
      this.el.blur();
      this.hedef = 'hazirYer';
      this.koy('katla');
      this.tauO = 0;
    }
    hazir(durum = 'Yukarı kaydır, uçsun') {
      this.koy('hazir');
      this.kay = { x: 0, y: 0, vx: 0, vy: 0 };
      this.nefes = 1;
      const A = this.A;
      A.yaziYok = A.tusYok = false;
      A.koy('firlat', { durum, sol: 'duzelt', sag: 'firlat', x: true });
    }
    duzelt() {
      if (this.hal !== 'hazir') return;
      this.iz = [1, 1, 1, 1];
      this.hedef = 'hazirYer';
      this.donusu = 'yaz';
      this.tauO = U.SON;
      this.koy('ac');
      const A = this.A;
      A.yaziYok = A.tusYok = true;
      A.koy('yaz', { x: true });
    }
    async firlat(vx = 0, vy = -950) {
      if (this.hal !== 'hazir') return;
      const p = this.poz;
      this.koy('ucus');
      this.v0 = { x: sik(vx, -760, 760), y: sik(vy, -1500, -520) };
      this.p0 = p;
      this.dokun = !this.tutulan;
      this.tutulan = false;
      this.uSure = 3.9 - 0.5 * sik((hypot(vx, vy) - 600) / 1800);
      this.hv = { x: sik(vx, -1500, 1500), y: sik(vy, -2200, 300) };
      this.yan = Math.abs(vx) > 60 ? Math.sign(vx) : 1;
      this.sonuc = null;
      this.A.tusYok = true;
      this.A.yaziYok = true;
      this.A.koy('firlat', { durum: '', x: false });
      this.ses('ucus', 0);
      const no = (this.sira = (this.sira || 0) + 1);
      let tamam = false;
      try {
        tamam = await this.olay.yolla(this.metin);
      } catch {}
      if (no === this.sira) this.sonuc = tamam ? 'gitti' : 'gitmedi';
    }
    gelen(kimden, metin) {
      this.kime = kimden;
      this.metin = metin;
      this.isle(metin);
      this.murek = 1;
      this.tau = U.SON;
      this.iz = [1, 1, 1, 1];
      this.kay = { x: 0, y: 0 };
      this.tuval.hidden = false;
      this.koy('bekle');
      const A = this.A;
      A.yaziYok = A.tusYok = true;
      A.koy('firlat', { durum: '', not: '', x: false });
      this.olc();
    }
    ac() {
      if (this.hal !== 'kondu') return;
      this.hedef = 'konukYer';
      this.donusu = 'oku';
      this.duz = 1;
      this.koy('ac');
      const A = this.A;
      A.yaziYok = A.tusYok = true;
      A.koy('oku', { durum: '', x: false });
      this.tauO = U.SON;
    }
    kapat() {
      if (!this.hal) return;
      if (['yaz', 'gel'].includes(this.hal)) this.taslak = this.el.value;
      this.sira = (this.sira || 0) + 1;
      this.el.blur();
      this.koy('kapaniyor');
    }
    bitir() {
      this.koy('');
      this.tuval.hidden = true;
      this.ucak.temizle();
      this.oku.textContent = '';
      this.poz = null;
    }

    /* ---------- parmak ---------- */
    yer(e) {
      const q = this.kap.getBoundingClientRect();
      return { x: e.clientX - q.left, y: e.clientY - q.top };
    }
    tut(e) {
      if (['katla', 'ac', 'gelis', 'gel'].includes(this.hal) && this.z > 0.15 && !e.target.closest?.('button,textarea')) {
        this.hizli = 3.2;
        return;
      }
      if (this.hal !== 'hazir' || this.z < 0.3 || e.target.closest?.('button')) return;
      const p = this.yer(e),
        o = this.poz;
      if (hypot(p.x - o.x, (p.y - o.y) * 0.8) > max(120, o.s * 0.62)) return;
      this.tutan = { id: e.pointerId, x: p.x, y: p.y, iz: [[e.timeStamp, p.x, p.y]] };
      try {
        this.kap.setPointerCapture(e.pointerId);
      } catch {}
    }
    surukle(e) {
      const t = this.tutan;
      if (!t || e.pointerId !== t.id) return;
      const p = this.yer(e);
      t.iz.push([e.timeStamp, p.x, p.y]);
      while (t.iz.length > 2 && e.timeStamp - t.iz[0][0] > 90) t.iz.shift();
      t.dx = p.x - t.x;
      t.dy = p.y - t.y;
    }
    /** Yukarı ve yeterince hızlı ise uçar; yavaş, kısa ya da aşağı ise usulca yerine döner */
    birak(e) {
      const t = this.tutan;
      if (!t || e.pointerId !== t.id) return;
      this.tutan = null;
      if (e.type === 'pointercancel' || t.dx == null) return;
      const a = t.iz[0],
        b = t.iz.at(-1),
        dt = max(8, max(b[0], e.timeStamp) - a[0]) / 1000,
        vx = (b[1] - a[1]) / dt,
        vy = (b[2] - a[2]) / dt;
      if (t.dy < -46 && vy < -420 && Math.abs(vx) < -vy * 2.1) {
        this.tutulan = true;
        return void this.firlat(vx, vy);
      }
      if (t.dy < -24) this.A.koy('firlat', { durum: vy > -420 ? 'Biraz daha hızlı kaydır' : 'Yukarı doğru kaydır', x: true });
    }

    /* ---------- her kare ---------- */
    adim(dt) {
      if (!this.hal) return;
      this.olc();
      this.A.parla = 0;
      const h = this.hal,
        A = this.A,
        sk = this.sakin ? 0 : 1,
        hz = dt * this.hizli;
      this.z += hz;
      const z = this.z;
      let P,
        aci,
        esn,
        er = 0,
        gor = 1,
        golge = 'duvar',
        gk = 1,
        tau = this.tau;
      const kat = (t, yon) => {
        const k = U.kat(t),
          e = [0.17, 0.17, 0.13, 0.06];
        aci = k.a.map((q) => q.slice());
        esn = k.hiz.map((q) => q.map((v, i) => sik(v * e[i] * yon * this.hizli, -2.2, 2.2) * sk));
        return k;
      };
      if (h === 'gel') {
        const p = yum(z / (sk ? 0.95 : 0.3)),
          q = 1 - (1 - p) ** 1.6;
        kat(0, 1);
        const yb = { x: this.kapi.x + A.b * 0.72, y: this.tabanY + 6, s: this.S * 0.12, q: YATIK };
        P = birak(yb, this.sayfa, q);
        P.q = U.Qk(YATIK, DUZ, yum((z - 0.1) / 0.82));
        P.x += sin(p * PI) * 26 * sk;
        er = 0.9 * exp(-z * 5);
        if (z > 0.97) this.koy('yaz');
      }
      if (h === 'yaz') {
        kat(0, 1);
        this.kalan = max(0, (this.kalan || 0) - dt);
        if (this.poz && Math.abs(this.poz.y - this.sayfa.y) > 0.5) {
          const k = 1 - exp(-dt * 14);
          P = birak(this.poz, this.sayfa, k);
        } else P = { ...this.sayfa };
        if (this.iz.some((v) => v > 0)) this.kalinti(aci, 1);
      }
      if (h === 'katla' || h === 'ac') {
        const geri = h === 'ac',
          n = sk ? 1 : 2.6;
        if (geri) tau = this.tau = max(0, (z === hz ? U.SON : this.tau) - hz * 1.55 * n);
        else tau = this.tau = min(U.SON, (z === hz ? 0 : this.tau) + hz * n);
        {
          // Her katın gözle görülür kıpırdadığı an: katlanırken açının ilk %5'i, açılırken son %5'i (ucak.js KAT).
          // Hışırtı dosyada 30-54 ms sonra duyulur, o yüzden 30 ms önce başlar
          const E = geri ? [0.82, 1.06, 1.61, 1.85, 2.56, 3.35, 4.12] : [0.24, 0.48, 1.09, 1.33, 1.98, 2.72, 3.54],
            o = this.tauO ?? tau;
          E.forEach((e, i) => {
            if (o < e === tau < e) return;
            // Kâğıt açılırken iki katın arası çok kısalır: önceki hışırtı bitmeden yenisi başlamaz
            const an = performance.now();
            if (an - (this.katAni || 0) < 200) return;
            this.katAni = an;
            this.ses('kat', i);
          });
          this.tauO = tau;
        }
        const k = kat(tau, geri ? -1.55 : 1),
          son = this[this.hedef],
          o = { ...this.orta },
          yn = k.don * (1 - k.kalk);
        P = birak(this.sayfa, o, k.egil);
        P.x += yn * o.s * 0.25;
        P.y += yn * o.s * 0.02;
        P.s *= 1 - 0.06 * yn;
        P.q = U.Qk(P.q, YAN, k.don);
        P = { ...birak(P, son, k.kalk), q: U.Qk(P.q, son.q, k.kalk) };
        if (!geri && this.bas0 && tau < 0.5) {
          const m = 1 - yum(tau / 0.5);
          P.y += (this.bas0.y - this.sayfa.y) * m;
        }
        P.y -= sin(k.kalk * PI) * 18 * sk;
        // kat izi, kat ilk kez basıldığında kâğıda işler ve kalır
        if (!geri) this.iz = this.iz.map((v, i) => max(v, yum((max(aci[0][i], aci[1][i]) / [PI, PI, PI, PI / 2][i] - 0.82) / 0.16)));
        else this.kalinti(aci, 1);
        if (geri && this.donusu === 'oku') {
          golge = k.kalk > 0.5 ? 'yer' : 'duvar';
          gk = Math.abs(k.kalk * 2 - 1);
        } else {
          golge = k.kalk > 0.5 ? 'yer' : 'duvar';
          gk = Math.abs(k.kalk * 2 - 1);
        }
        if (!geri && tau > 2.7 && A.hal === 'yaz') A.koy('firlat', { durum: '', sol: 'duzelt', sag: 'firlat', x: true });
        if (!geri && tau >= U.SON) this.hazir();
        if (geri && tau <= 0) {
          if (this.donusu === 'yaz') {
            this.koy('yaz');
            this.murek = 0;
          } else {
            this.koy('oku');
            this.oku.textContent = this.metin;
            A.yaziYok = true;
            A.tusYok = false;
            A.koy('oku', { sol: 'kapa', sag: 'cevap', x: false });
          }
        }
      }
      if (h === 'oku') {
        kat(0, 1);
        this.duz = 1 - yum((z - 3) / 1.7);
        this.kalinti(aci, this.duz);
        P = { ...this.sayfa };
      }
      if (h === 'hazir') {
        // havada durur, kanatlar bir nefes alır; parmağı izler
        kat(U.SON, 1);
        const t = this.tutan,
          k = this.kay,
          y = this.yolGoster(z, dt),
          hx = t ? (t.dx || 0) * 0.9 : 0,
          hy = t ? (t.dy || 0) * 0.9 : 0,
          w = t ? 26 : 11;
        for (let i = 0, d = dt; d > 0; i++) {
          const e = min(d, 1 / 240);
          k.vx += (-2 * 0.85 * w * k.vx - w * w * (k.x - hx)) * e;
          k.vy += (-2 * 0.85 * w * k.vy - w * w * (k.y - hy)) * e;
          k.x += k.vx * e;
          k.y += k.vy * e;
          d -= e;
        }
        golge = 'yer';
        const s = this.hazirYer,
          ac = exp(-z * 1.7) * cos(z * 7.2) * 0.17 * sk;
        P = {
          x: s.x + k.x,
          y: s.y + k.y + (sin(z * 1.55) * 4 - y * 13) * sk,
          s: s.s,
          q: U.bak(dunya(sik(k.vx * 0.0007 + k.x * 0.002, -0.7, 0.7), 0.16 + y * 0.13 + sik(-k.vy * 0.0003, -0.2, 0.4), -1), (sin(z * 1.1) * 0.035 - sik(k.vx * 0.0005, -0.4, 0.4)) * sk),
        };
        for (const a of aci) a[2] += -ac + sin(z * 2.3) * 0.018 * sk;
        for (const q of esn) q[2] = ac * 1.6;
      }
      if (h === 'ucus') {
        // geril, kalk, yüksel, alçal, yatarak kapıya dön, ışıkta eri
        golge = 'yer';
        const ger = this.dokun && sk ? 0.26 : 0,
          t = max(0, z - ger),
          u = t / this.uSure;
        kat(U.SON, 1);
        if (!sk) {
          P = { ...this.p0, y: this.p0.y - 60 * yum(u * 2) };
          gor = 1 - yum(u * 2);
        } else {
          P = this.ucusYolu(u, t);
          if (z < ger) {
            const g2 = yum(z / ger);
            P = { ...this.p0, y: this.p0.y + 15 * g2, q: U.Qx(U.Qc(1, 0, 0, 0.16 * g2), this.p0.q) };
            this.g0 = P;
          }
          er = yum((P.D - 0.8) / 0.42);
          gor = 1 - yum((P.D - 1.12) / 0.22);
          A.parla = 0.16 * exp(-(((P.D - 1.06) / 0.13) ** 2));
        }
        const c = sk * (exp(-t * 3.2) * sin(t * 25) * 0.15 + sin(t * 6.1) * 0.035);
        for (const q of aci) q[2] += c;
        for (const q of esn) q[2] = sk * (c * 2.2 + 0.5 * exp(-t * 3.6));
        if ((sk ? u >= 1 : u > 0.55) && this.sonuc) this.sonuc === 'gitti' ? this.gitti() : this.donus();
      }
      if (h === 'donus') {
        golge = 'yer';
        const u = min(1, z / 2.6);
        kat(U.SON, 1);
        P = this.gelisYolu(u, this.hazirYer, HAZIR, false);
        er = yum((P.D - 0.72) / 0.5);
        gor = yum(u / 0.05);
        if (u >= 1) this.hazir('Gitmedi, yeniden fırlat');
      }
      if (h === 'gitti') {
        if (z > 1.75) {
          this.olay.bitti();
          this.koy('sus');
        }
        return this.bosCiz();
      }
      if (h === 'sus') {
        this.bosCiz();
        if (!A.hal) this.bitir();
        return;
      }
      if (h === 'bekle') {
        if (z > (sk ? 0.55 : 0.1)) {
          this.koy('gelis');
          this.degdi = false;
          this.ses('ucus', 1);
        }
        return this.bosCiz();
      }
      if (h === 'gelis') {
        const T = sk ? 4.1 : 0.6,
          u = min(1, z / T);
        kat(U.SON, 1);
        P = sk ? this.gelisYolu(u, this.konukYer, KONUK, true) : { ...this.konukYer };
        er = sk ? yum((P.D - 0.74) / 0.55) : 0;
        A.parla = sk * 0.12 * exp(-(((z - 0.45) / 0.3) ** 2));
        gor = sk ? yum(u / 0.05) : yum(u);
        golge = 'yer';
        const kx = max(0, z - T * DEGME),
          c = sk * (sin(z * 5.6) * 0.045 * (1 - yum(u / DEGME)) + (kx ? exp(-kx * 6) * sin(kx * 27) * 0.13 : 0));
        for (const a of aci) a[2] += c;
        for (const q of esn) q[2] = c * 2 + sk * 0.34 * sin(PI * sik((u - 0.58) / (DEGME - 0.56)));
        if (kx && !this.degdi) {
          this.degdi = true;
          this.ses('kon', 0);
        }
        if (u >= 1) this.kon();
      }
      if (h === 'kondu') {
        kat(U.SON, 1);
        P = { ...this.konukYer };
        golge = 'yer';
        const c = 0;
        for (const a of aci) a[2] += c + sin(z * 1.9) * 0.01 * sk;
        for (const q of esn) q[2] = c * 1.8;
      }
      if (h === 'kapaniyor') {
        P = this.poz;
        if (!P) return this.bosCiz();
        aci = this.sonAci;
        esn = this.sonEsn;
        golge = this.sonGolge;
        if (A.hal === '' || !A.hal) this.bitir();
        if (!this.hal) return;
      }
      this.poz = P;
      this.sonAci = aci;
      this.sonEsn = esn;
      this.sonGolge = golge;
      if (h !== 'hazir') this.parmak.style.opacity = 0;
      this.gonder(P, aci, esn, er, gor * sik(A.y.kap * 1.4 - 0.4), golge, gk);
    }
    /** Açılmış kâğıt dümdüz olmaz, katları hafifçe kalkık durur */
    kalinti(aci, k) {
      const m = [0.075, 0.055, 0, 0.06];
      for (const a of aci) for (const i of [0, 1, 3]) a[i] = max(a[i], m[i] * k * this.iz[i]);
      for (const a of aci) a[2] = Math.abs(a[2]) < 0.01 ? 0 : a[2];
    }
    /** Kaydırmayı gösteren parmak: uçağa basar, yukarı kayar, uçak da ona doğru kıpırdar. Döndürdüğü: uçağın bu ana ortaklığı 0..1 */
    yolGoster(z, dt) {
      const p = this.parmak,
        s = this.hazirYer,
        var2 = !this.tutan && z > 0.9 ? 1 : 0;
      this.pg = (this.pg || 0) + (var2 - (this.pg || 0)) * (1 - exp(-dt * (var2 ? 5 : 16)));
      if (this.sakin) {
        p.style.opacity = var2 * 0.9;
        p.style.transform = `translate(-50%,0) translate(${s.x}px,${s.y + 34}px)`;
        return 0;
      }
      const u = ((z - 0.9) % 2.7) / 2.7,
        bas = yum(u / 0.12),
        yol = yum((u - 0.16) / 0.4),
        a = bas * (1 - yum((u - 0.5) / 0.14)),
        Y = s.y + 58 - 132 * yol;
      if (z < 0.9) {
        p.style.opacity = 0;
        return 0;
      }
      p.style.opacity = (a * this.pg).toFixed(3);
      p.style.transform = `translate(-50%,0) translate(${s.x + 10 * sin(yol * PI)}px,${Y}px) scale(${(1.12 - 0.12 * bas).toFixed(3)})`;
      p.style.setProperty('--kuyruk', (sin(PI * sik((u - 0.16) / 0.42)) * 74).toFixed(1) + 'px');
      return sin(PI * sik((u - 0.14) / 0.6)) * this.pg;
    }
    /** Odanın yerden okunan ölçüsü: D 0 önümüz, 1 kapı eşiği. Uçak ve yerdeki gölgesi aynı yerden hesaplanır */
    buyume(D) {
      return 1 + D * (UZAK - 1);
    }
    yerCiz(m) {
      return this.ufukY + (this.yerY - this.ufukY) / m;
    }
    /** Yoldan durusu: burun gittiği yöne bakar, döndüğü yana yatar. yol(u) -> { x, y, D } ekranda */
    durusu(yol, u, T, ileri) {
      const e = 0.008,
        P = [u - e, u, u + e].map((v) => {
          const p = yol(v),
            m = this.buyume(p.D);
          return [(p.x - this.en / 2) * m, (this.yerCiz(m) - p.y) * m, p.D * DERIN];
        }),
        dt = e * T,
        v = [0, 1, 2].map((i) => (P[2][i] - P[0][i]) / (2 * dt)),
        ax = (P[2][0] + P[0][0] - 2 * P[1][0]) / (dt * dt);
      return { d: [v[0], v[1], -v[2]], yat: sik(Math.atan(ax * ileri * 0.00115), -0.62, 0.62), hiz: hypot(...v) };
    }
    /** Parmağın yönü ve hızıyla çıkar: yükselir, alçalır, yay çizip kapıya döner */
    ucusYolu(u, t) {
      const T = this.uSure,
        p0 = this.g0 && this.dokun ? this.g0 : this.p0,
        k = this.kapi,
        v = this.hv,
        y1 = this.yan,
        ax = y1 * (52 + min(74, Math.abs(v.x) * 0.085)),
        ay = 96 + min(84, max(0, -v.y - 500) * 0.06),
        n = 27 / 256,
        hx = v.x,
        hy = v.y,
        el = this.dokun ? 0.55 : min(1, 1050 / max(1, hypot(hx, hy))); // el: bırakıldığı an parmağın hızı aynen sürer
      const yol = (q) => {
        const w = sik(q, 0, 1.02),
          e = w * w * w * (w * (w * 6 - 15) + 10),
          b1 = (w * (1 - w) ** 3) / n,
          b2 = (w ** 3 * (1 - w)) / n,
          s = w * T,
          it = s * exp(-s / 0.15);
        return {
          x: p0.x + (k.x - p0.x) * e + ax * b1 - ax * 0.46 * b2 + (hx - ax / n / T) * it * el,
          y: p0.y + (k.y + 6 - p0.y) * e - ay * b1 + ay * 0.24 * b2 + (hy + ay / n / T) * it * el,
          D: 1.36 * (0.34 * w ** 1.35 + 0.66 * w ** 2.2),
        };
      };
      const p = yol(u),
        m = this.buyume(p.D),
        r = this.durusu(yol, max(0.008, u), T, 1),
        eg = hypot(r.d[0], r.d[2]) || 1,
        d = dunya(r.d[0] / eg, sik((r.d[1] / eg) * 0.62, -0.3, 0.62), r.d[2] / eg),
        yal = exp(-t * 2.1) * sin(t * 12.5) * 0.17 + sin(t * 3.4) * 0.07;
      return { x: p.x, y: p.y, D: p.D, m, s: p0.s / m, q: U.Qk(p0.q, U.bak(d, r.yat + yal), yum(t / 0.34)) };
    }
    /** Işıkta bir nokta olarak doğar, geniş salınımlarla büyür, burnunu kaldırıp yavaşlar, değer, biraz kayıp durur. inis false: havada durur (gitmeyen uçak) */
    gelisYolu(u, son, qs, inis) {
      const T = inis ? 4.1 : 2.6,
        k = this.kapi,
        W = min(this.en * 0.52, 220),
        dg = inis ? DEGME : 0.93,
        hs = inis ? 0 : this.yerY - son.y,
        ys = son.y - (this.yerY - hs);
      const yol = (q) => {
        const w = sik(q, -0.05, 1),
          v = 1 - w,
          D = 1.42 * v ** 1.72 + (inis ? 0 : 0),
          m = this.buyume(D),
          a = max(0, (dg - w) / dg),
          h0 = (this.yerCiz(this.buyume(1.42)) - k.y + 8) * this.buyume(1.42),
          h2 = hs + (h0 - hs) * a ** 1.45 + 74 * sin(PI * sik(w / dg)) ** 2 * (1 + 0.55 * sin(w * PI * 3.1));
        const sal = W * v ** 0.95 * sin(PI * 2 * 1.32 * v + 0.3) * m ** 0.42;
        return { x: son.x + (k.x - son.x) * yum(D / 1.42) + sal / m, y: this.yerCiz(m) - h2 / m + ys * (1 - yum(D / 1.42)), D };
      };
      const p = yol(u),
        m = this.buyume(p.D),
        r = this.durusu(yol, sik(u, 0.01, 0.985), T, -1),
        eg = hypot(r.d[0], r.d[2]) || 1,
        kal = inis ? 0.3 * yum((u - 0.56) / 0.2) * (1 - yum((u - dg + 0.015) / 0.07)) : 0,
        d = dunya(r.d[0] / eg, sik((r.d[1] / eg) * 0.55, -0.42, 0.3) * (1 - yum((u - dg + 0.05) / 0.06)) + kal, r.d[2] / eg),
        t = u * T,
        yal = sin(t * 3.3) * 0.1 * (1 - yum(u / dg));
      const kx = max(0, u - dg) * T,
        sek = inis ? exp(-kx * 7) * sin(kx * 20) * 3.2 : 0;
      return {
        x: p.x,
        y: p.y - Math.abs(sek),
        D: p.D,
        m,
        s: son.s / m,
        q: U.Qk(U.bak(d, r.yat * (1 - yum((u - dg + 0.12) / 0.12)) + yal), qs, inis ? yum((u - dg + 0.16) / 0.2) : yum((u - 0.5) / 0.42)),
      };
    }
    kon() {
      this.koy('kondu');
      const A = this.A;
      A.yaziYok = A.tusYok = false;
      A.koy('kondu', { durum: 'Mesajın var', sol: 'sonra', sag: 'ucakac', x: false });
      this.olay.haber?.('kondu');
    }
    gitti() {
      this.taslak = '';
      this.koy('gitti');
      const A = this.A;
      A.yaziYok = false;
      A.tusYok = true;
      A.koy('gitti', { durum: 'Mesajın yolda', x: false });
      this.bosCiz();
    }
    donus() {
      this.koy('donus');
      this.ses('ucus', 1);
    }
    bosCiz() {
      this.poz = null;
      if (!this.silik) {
        this.ucak.temizle();
        this.silik = true;
      }
      this.sonD = null;
      this.parmak.style.opacity = 0;
    }
    gonder(P, aci, esn, er, gor, golge, gk) {
      this.silik = false;
      const h2 = this.hal,
        { en, boy } = this,
        X = P.x - en / 2,
        Y = boy / 2 - P.y,
        A = this.A,
        sic = A.sic,
        m = this.konukYer.s / P.s;
      let zemin;
      if (golge === 'yer') {
        const fy = this.yerCiz(P.m || max(1, m)),
          yk = max(0, fy - P.y) / cos(EL);
        const up = U.YUKARI,
          ge = dunya(0, 0, -1);
        zemin = {
          duz: [X, boy / 2 - fy - P.s * U.YATIK.h * 0.02, 0],
          dik: up,
          igk: up.map((v, i) => v + ge[i] * 0.42),
          koyu: 0.6 * exp(-yk / 330) * gor * gk * sik(1.4 - er),
          yay: 0.09 + yk / 1100,
          kes: [this.tabanY - boy / 2, this.tabanY - boy / 2 + 5],
        };
      } else {
        const yk = P.s / (this.S || P.s);
        zemin = {
          duz: [X, Y, -95 * yk - 8],
          dik: [0, 0, 1],
          igk: [-0.42, 0.6, 0.68],
          koyu: 0.36 * gor * gk * sik((yk - 0.25) * 2) * (1 - er) * (1 - 0.9 * yum(((A.cizAci ?? 0) - 0.32) / 0.22)),
          yay: 0.2,
          kes: [-9e3, -8.9e3],
        };
      }
      const k = this.kapi,
        isik = sik(A.cizIsik ?? 0.5, 0, 1.3),
        d = {
          aci,
          esn,
          q: P.q,
          yer: [X, Y, 0, P.s],
          ince: 0.0011,
          oda: 1 - 0.7 * yum((P.D || 0) / 0.55),
          sic,
          isk: [k.x - en / 2, boy / 2 - k.y, -190, 0.8 * isik * sik(0.25 + (A.cizAci ?? 0) * 0.6)],
          erit: [...[0.98, 0.9, 0.74].map((v, i) => L(kar(1, sic[i], 0.46)) * v), sik(er)],
          izg: h2 === 'oku' ? this.iz.map((v) => v * this.duz) : this.iz,
          murek: this.hal === 'yaz' || this.hal === 'gel' ? 0 : this.murek,
          gor: sik(gor),
          zemin,
        };
      this.sonD = d;
      if (gor < 0.004) this.ucak.temizle();
      else this.ucak.ciz(d);
    }
  }
  Posta.YZ = YZ;
  Posta.SINIR = SINIR;
  g.Posta = Posta;
})(globalThis);

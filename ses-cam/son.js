/* Gönderildi: dalganın ışığı tek noktada toplanır, köprünün kablosundan karşıya yürür, gece kararır, ışık pencereye varır;
 * panjur açılır, pencere yanar. Pencere "Sesin" ekranındakinin ta kendisidir (../ses-sahne/ev.js), oraya dönünce aynı pencere yanıyordur.
 * Arar gibi gidende dalga yoktur: ışık doğrudan pencereye varır, pervazdaki telefon çalar.
 * Dalga bitmeden pencere, pencere yanmadan yazı görünmez: sıra tek saatten gelir. */
(function (g) {
  'use strict';
  /** Saniye: toplanma, yol, gecenin kararması, evin belirmesi, varış, yazının yeri boş */
  const Z = { topla: [0.08, 0.66], nokta: 0.44, yol: [0.54, 1.98], karar: [1.16, 1.44], ev: [1.38, 1.82], var: 1.86, yazi: 2.35 };
  /** Arar gibi: kapı ekranı kalkarken ev hazırdır */
  const A = { yol: [0.3, 1.0], var: 0.9, yazi: 1.45 };
  const KUYRUK = 9;
  const sik = (v) => Math.max(0, Math.min(1, v));
  const yum = (v) => {
    const x = sik(v);
    return x * x * x * (x * (x * 6 - 15) + 10);
  };
  const ara = (t, [a, b]) => sik((t - a) / (b - a));
  const kup = (p, t) => [0, 1].map((k) => (1 - t) ** 3 * p[0][k] + 3 * (1 - t) ** 2 * t * p[1][k] + 3 * (1 - t) * t * t * p[2][k] + t ** 3 * p[3][k]);

  /** Işığın yolu: dalganın ortası, sol kule, kablo boyunca sağ kule, pencere (cam.js SEHIR'deki köprüyle aynı ölçüler) */
  function yolCiz(en, boy, yer, yalnizSon) {
    const G = Math.min(en, boy * 0.62);
    const cx = en / 2;
    const su = yer.ufuk * boy;
    const kablo = (x) => [cx + x * G, su - G * (0.112 + 0.16 * (x / 0.375) ** 2)];
    const s = yer.son;
    const l = [];
    // Aşağı düşmez, yana süzülür: camdan kayan damlaya benzemesin
    if (!yalnizSon) {
      const a = kablo(-0.375);
      for (let i = 0; i <= 24; i++) l.push(kup([[cx, yer.y], [cx - 0.16 * G, yer.y - 0.05 * G], [a[0] - 0.05 * G, a[1] - 0.07 * G], a], i / 24));
      for (let i = 1; i <= 40; i++) l.push(kablo(-0.375 + (0.75 * i) / 40));
    }
    const k = kablo(0.375);
    const hedef = [s.x, s.y - s.h * 0.44];
    for (let i = yalnizSon ? 0 : 1; i <= 24; i++) l.push(kup([k, [k[0] + 0.075 * G, k[1] - 0.064 * G], [hedef[0] + G * 0.2, hedef[1] - G * 0.05], hedef], i / 24));
    let top = 0;
    const u = l.map((p, i) => (top += i ? Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0));
    const kule = yalnizSon ? 0 : u[64] / top;
    const yol = (v, geri) => {
      const h = Math.max(0, sik(v) * top - geri);
      let i = 1;
      while (i < u.length - 1 && u[i] < h) i++;
      const f = (h - u[i - 1]) / (u[i] - u[i - 1] || 1);
      return [0, 1].map((n) => l[i - 1][n] + (l[i][n] - l[i - 1][n]) * f);
    };
    return { yol, kule, top };
  }

  class Son {
    constructor({ sakin }) {
      this.sakin = sakin;
      this.t = -1;
      this.ev = null;
      this.isik = Array.from({ length: KUYRUK }, () => {
        const i = document.createElement('i');
        document.body.appendChild(i);
        return i;
      });
    }
    /** Dinlerken arkada hazırlanır: gönderince ne dosya beklenir ne çizim derlenir */
    hazirla(beden) {
      this.beden = beden;
      if (this.yukleniyor) return;
      this.yukleniyor = true;
      const yukle = (l) => {
        const [ad, ...kalan] = l;
        if (!ad) return this.kur();
        const s = document.createElement('script');
        s.src = `../ses-sahne/${ad}?v=${document.documentElement.dataset?.sahne}`;
        s.onload = () => yukle(kalan);
        document.body.appendChild(s);
      };
      yukle(['arama.js', 'ev.js']);
    }
    kur() {
      const c = document.createElement('canvas');
      c.id = 'ev';
      document.body.insertBefore(c, this.isik[0]);
      const ev = new g.Ev(c, { sakin: this.sakin });
      if (ev.x) this.ev = ev;
      this.pencere();
    }
    /** Panjuru kapalı tek pencere; bir kez görünmeden çizilir ki ilk kare takılmasın */
    pencere() {
      const { ev, yer, en, boy } = this;
      if (!ev || !yer) return;
      const s = yer.son;
      ev.D = {};
      ev.koy([{ id: 'son', hal: 'bos', yer: { x: s.x, y: s.y, b: s.b, h: s.h } }], { beden: this.beden, sic: g.Ev.SIC, ayak: 40 });
      ev.boyutla(en, boy);
      ev.ciz();
    }
    olc(en, boy, yer) {
      if (en === this.en && boy === this.boy && yer === this.yer) return;
      Object.assign(this, { en, boy, yer });
      if (this.t < 0) this.pencere();
    }
    basla(arama) {
      this.t = 0;
      this.arama = arama;
      this.soylendi = false;
      this.vardi = false;
      this.pencere();
      if (this.ev && arama) this.ev.ortulu(true);
      this.yol = yolCiz(this.en, this.boy, this.yer, arama && !!this.ev);
    }
    /** Ekran kaldı, yeniden kaydediliyor */
    birak() {
      if (this.t < 0) return;
      this.t = -1;
      this.ev?.adim(1, false, this.en, this.boy);
      this.isik.forEach((i) => (i.style.opacity = 0));
    }
    /** Dalganın o anki toplanması (0..1), camın açıklığı, cam çizilsin mi */
    adim(dt, soyle) {
      const { ev, sakin } = this;
      const t = (this.t += dt);
      const kisa = this.arama && !!ev;
      const z = kisa ? A : Z;
      const eve = !!ev && (kisa || sakin || t >= Z.ev[0]);
      if (!this.vardi && t >= (sakin ? 0 : z.var)) {
        this.vardi = true;
        if (ev) ev.P[0].hal = this.arama ? 'arama' : 'dolu';
      }
      ev?.adim(dt, eve, this.en, this.boy);
      // Ev karanlıktan yumuşak belirir (ev.js'in kendi belirmesi ilk karede hızlıdır)
      if (eve && !kisa && !sakin) {
        ev.alfa = Math.max(0.001, yum(ara(t, Z.ev)));
        ev.son = null;
        ev.tuval.style.opacity = ev.alfa.toFixed(3);
      }
      if (!this.soylendi && t >= (sakin ? 0.4 : z.yazi)) {
        this.soylendi = true;
        soyle({ tur: 'son', pencere: !!ev });
      }
      const v = ara(t, z.yol);
      // Penceresiz telefonda ışık kulenin tepesinde söner
      const son = ev ? 1 : this.yol.kule;
      this.isik.forEach((i, k) => {
        const n = yum(v) * son;
        const [x, y] = this.yol.yol(n, k * 6);
        const g1 = kisa ? sik(v * 6) : yum((t - Z.nokta) / 0.2);
        const g2 = 1 - yum((v - 0.93) / 0.07);
        const o = sakin || n * this.yol.top < k * 6 ? 0 : g1 * g2 * (k ? 0.3 * (1 - k / KUYRUK) : 1);
        const b = (k ? 0.62 - 0.045 * k : 1) * (0.55 + 0.45 * g1);
        Object.assign(i.style, { opacity: o.toFixed(3), transform: `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${b.toFixed(3)})` });
      });
      return { topla: sakin ? 1 : yum(ara(t, Z.topla)), yayil: sik(t / 0.2), acik: !sakin && t > 0.5 ? 1 : 0, karart: ev && !sakin ? 1 - 0.94 * yum(ara(t, Z.karar)) : 1, ciz: !(ev && ev.alfa === 1) };
    }
  }
  Son.Z = Z;
  Son.yolCiz = yolCiz;
  g.Son = Son;
})(globalThis);

/* Kavanozdan rastgele not çekme: kâğıtlar içeride döner, mantar açılır, seçilen kâğıt katlı çıkıp bekler, dokununca kat kat açılır.
 * sahne.js'ten sonra yüklenir, Sahne'ye iki iş ekler: cek() ve cekileniAc(). Katlanma ve düşme hareketi sahnenin kendi hareketidir. */
(function (g) {
  'use strict';
  const F = g.Fizik, PI = Math.PI, PAKET = F.PAKET / 0.262, kar = (a, b, t) => a + (b - a) * t, sinir = (v) => Math.max(0, Math.min(1, v)), yum = (v) => { v = sinir(v); return v * v * (3 - 2 * v); };
  /** Listeden eşit şansla birini seçer (tarayıcının güvenli rastgele sayısı, kalan payı atılır) */
  g.rastgeleSec = (l) => { const n = l.length, u = new Uint32Array(1), s = 2 ** 32 - (2 ** 32 % n); do crypto.getRandomValues(u); while (u[0] >= s); return l[u[0] % n]; };
  const P = g.Sahne.prototype, DURUS = F.qcarp(F.qeksen(1, 0, 0, -0.42), F.qcarp(F.qeksen(0, 1, 0, 0.38), F.qeksen(0, 0, 1, 0.10))); // katlı kâğıt hafif yan durur, katları görünür

  /** Girdap: her küreye dönen bir hız alanı uygular, çarpışmaları yığının kendi hesabı çözer */
  function girdap(Y) {
    const s = { guc: 0 }; let t = 0; const asil = Y.adim; Y.b.forEach((b, i) => { b.faz = (i * 0.618 + 0.13) % 1; });
    Y.adim = function (gx, gy, gz) {
      t += 1 / 120; Y.uyku = false; Y.sakin = 0; Y.sure = Math.min(Y.sure, 0.6);
      if (s.guc > 0.001) for (const b of Y.b) {
        if (b.dur) { // dolu kavanozda sıkışık duranlar tek parça hâlinde döner
          const d = s.guc * 2.6 / 120, S = Math.sin(d), C = Math.cos(d), don = (v, i) => { const x = v[i], z = v[i + 2]; v[i] = x * C - z * S; v[i + 2] = z * C + x * S; }; don(b.c, 0); for (let i = 0; i < b.x.length; i += 3) don(b.x, i); b.p.set(b.x); b.q = F.qcarp(F.qeksen(0, 1, 0, -d), b.q); continue;
        } const r = Math.hypot(b.c[0], b.c[2]), f = b.faz ?? 0.5, vy = (0.55 + 1.05 * (0.5 + 0.5 * Math.sin(t * (1.9 + f * 1.3) + f * 6.28)) - b.c[1]) * 3.4, vr = (0.26 + 0.34 * f - r) * 2.4, a = s.guc * 0.075;
        for (let i = 0; i < b.x.length; i += 3) { const x = b.x[i], z = b.x[i + 2], q = Math.hypot(x, z) + 1e-3, vt = 3.3 * Math.min(1, q / 0.3); const h = [(-z / q * vt + x / q * vr) / 120, vy / 120, (x / q * vt + z / q * vr) / 120]; for (let k = 0; k < 3; k++) { const v = b.x[i + k] - b.p[i + k]; b.p[i + k] = b.x[i + k] - (v + (h[k] - v) * a); } }
      }
      asil.call(Y, gx, gy * (1 - 0.92 * s.guc), gz);
    };
    // kâğıtlar ayakta kalmasın: ortaya doğru hafifçe devrilir
    s.bitir = () => { delete Y.adim; Y.uyan(); for (const b of Y.b) { if (b.dur) continue; const r = Math.hypot(b.c[0], b.c[2]) + 0.01, nx = -b.c[0] / r, nz = -b.c[2] / r; for (let i = 0; i < b.x.length; i += 3) { const h = (b.x[i + 1] - b.c[1]) * 9 / 120; b.p[i] -= nx * h; b.p[i + 2] -= nz * h; } } }; return s;
  }

  P.cek = async function (id, kutu, tuval) {
    const Y = this.yigin; if (tuval) this.yaziVer(tuval); let b = Y.b.find((x) => x.id === id); if (!b) return null; Y.uyan();
    const s = girdap(Y); this.bocekUrk?.(0, 0.8); this.uyan(); this.titre?.('hafif');
    await this.oynat(2.15, (k) => {
      s.guc = yum(k / 0.22); this.kayHedef = Math.sin(k * 30) * 0.045 * Math.sin(PI * k);
      // dolu kavanozda dipteki kâğıt sıkışıktır: hareketin en hızlı anında üstteki bir kâğıtla yer değiştirir
      if (k > 0.3 && b.dur) { const u = this.ustteki(); if (u && u !== b) for (const a of ['c', 'q', 'x', 'p', 'dur']) { const v = b[a]; b[a] = u[a]; u[a] = v; } }
      if (k > 0.66) this.kapakHedef = 1; if (k > 0.72) { b.isiHedef = 0.55; this.bocekGit?.(id, b); }
    });
    this.kayHedef = 0; Y.cikar(b); const hal = F.HALLER[b.hal], m0 = [b.c[0] + this.kay, b.c[1], b.c[2]], q0 = b.q, a0 = Math.atan2(m0[2], m0[0]), r0 = Math.hypot(m0[0], m0[2]);
    const u = this.kagitKoy([...hal], { c: m0, q: q0, s: PAKET }, { ton: b.ton, hal: b.hal, isi: b.isi, icerde: true, yazi: !!tuval }); const q1 = F.qcarp(F.qeksen(0, 1, 0, 0.4), F.qeksen(1, 0, 0, 0.2));
    // sarmal çizerek ağza çıkar, ötekiler yavaşlayıp yerine düşer
    await this.oynat(1.0, (k) => { const e = yum(k), r = r0 * (1 - yum(k / 0.62)), a = a0 + 4.6 * e; s.guc = 1 - yum(k / 0.6); u.isi = kar(b.isi, 0.45, e); u.c = [Math.cos(a) * r + this.kay, kar(m0[1], 3.05, e), kar(Math.sin(a) * r, 0.1, yum((k - 0.5) * 2))]; u.q = F.qara(q0, F.qcarp(F.qeksen(0, 1, 0, -2.2 * (1 - e)), q1), yum(k * 1.4)); });
    s.bitir(); u.icerde = false; this.kapakHedef = 0; this.karartHedef = 0.3; this.titre?.('orta');
    const son = this.kagitYeri(kutu), c1 = [...u.c], q2 = u.q;
    await this.oynat(0.75, (k) => { const e = yum(k); u.c = c1.map((v, i) => kar(v, son.c[i], e)); u.c[1] += Math.sin(PI * k) * 0.16; u.s = kar(PAKET, son.s * 1.25, e); u.q = F.qara(q2, F.qcarp(son.q, DURUS), e); u.isi = kar(0.45, 0.06, e); });
    this.havada(u, son); return u;
  };
  /** Katlı kâğıt ekranın ortasında hafifçe salınarak bekler */
  P.havada = function (u, son) { if (this.sakinHareket) return; let t = 0; const dur = this.havaIsi = { bitti: false }; const tur = () => { this.oynat(30, (k, dt) => { if (dur.bitti) return; t += dt || 0; const g = yum(t / 0.8); u.c = [son.c[0], son.c[1] + Math.sin(t * 1.5) * 0.035 * g, son.c[2]]; u.q = F.qcarp(son.q, F.qcarp(DURUS, F.qcarp(F.qeksen(0, 1, 0, Math.sin(t * 1.1) * 0.14 * g), F.qeksen(1, 0, 0, Math.sin(t * 0.8) * 0.07 * g)))); u.isi = 0.06 + 0.04 * Math.sin(t * 2.2) * g; }).then(() => { if (!dur.bitti) tur(); }); dur.is = this.isler.at(-1); }; tur(); };
  P.havadanAl = function () { const d = this.havaIsi; if (!d) return; d.bitti = true; if (d.is) d.is.t = d.is.sure; this.havaIsi = null; };
  /** Bekleyen kâğıt kat kat açılır */
  P.cekileniAc = async function (kutu) {
    const u = this.ucan; if (!u) return; this.havadanAl(); const son = this.kagitYeri(kutu), hal = F.HALLER[u.hal ?? 0], c0 = [...u.c], q0 = u.q, s0 = u.s, isi = u.isi, egik = F.qcarp(son.q, F.qeksen(1, 0, 0, -0.5)); this.titre?.('hafif');
    await this.oynat(1.9, (k) => { const e = yum(k / 0.25), z = sinir((k - 0.08) / 0.92); u.acilar = this.katAci(1 - z).map((v, i) => v * hal[i]); u.isi = isi * (1 - yum(k * 1.6)); u.s = kar(s0, son.s, yum(k)); u.q = F.qara(F.qara(q0, son.q, e), egik, Math.sin(PI * yum(z))); u.c = c0.map((v, i) => kar(v, son.c[i], e)); });
    Object.assign(u, son, { acilar: [0, 0, 0, 0], acildi: true });
  };
  /** Açılmadan vazgeçilirse aynı kâğıt katlı hâliyle kavanoza döner */
  P.cekileniKoy = async function (kagit) { const u = this.ucan; if (!u) return; this.havadanAl(); this.degince = () => { this.titre?.('orta'); this.degince = null; }; this.cekilen = kagit.id; await this.icineAt(u, kagit); };
  // çekilip açılmadan geri konan kâğıt kendi rengiyle beklesin: adı başka kâğıda geçmez
  const adVer = P.kimlikVer; P.kimlikVer = function (id) { return (this.cekilen === id && this.yigin.b.find((b) => b.id === id)) || adVer.call(this, id); };
  /** Arka arkaya çekerken katlanıp dönme kısalsın: süre çarpanı, 1 olağan hız */
  P.cabuk = function (k) { if (k === 1) delete this.oynat; else this.oynat = (sure, fn) => P.oynat.call(this, sure * k, fn); };
})(globalThis);

// Kadraj: iğneler, üstteki başlıkla alttaki kartın arasında kalan boşluğa en büyük ölçekte otursun.
// Saf hesap (sınaması: scripts/harita-sinama/sinama.mts). MapLibre'nin cameraForBounds'u eğimi (pitch) ve
// iğnenin boyunu bilmez: harita yatırılınca üstteki yüz başlığın, alttaki kartın altına giriyordu.
(function (kok) {
  const FOV = 0.6435011087932844; // MapLibre'nin varsayılan görüş açısı
  const RAD = Math.PI / 180;
  const KARO = 512;
  const mx = (lng) => (180 + lng) / 360;
  const my = (lat) => (180 - (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))) / 360;
  const lngOf = (x) => x * 360 - 180;
  const latOf = (y) => (360 / Math.PI) * Math.atan(Math.exp((180 - y * 360) * RAD)) - 90;

  /** Kamera: { lat, lng, zoom, pitch, bearing }, ekran: { w, h } → nokta ekranda nerede (px, ekranın ortasından) */
  function izdusur(k, e, p) {
    const S = KARO * 2 ** k.zoom;
    const X = (mx(p.lng) - mx(k.lng)) * S;
    const Y = (my(p.lat) - my(k.lat)) * S;
    const a = -k.bearing * RAD;
    const x = X * Math.cos(a) - Y * Math.sin(a);
    const y = X * Math.sin(a) + Y * Math.cos(a);
    const D = (0.5 / Math.tan(FOV / 2)) * e.h;
    const d = Math.max(0.05 * D, D - y * Math.sin(k.pitch * RAD));
    return { x: (x * D) / d, y: (y * Math.cos(k.pitch * RAD) * D) / d };
  }
  /** Ekrandaki noktanın (ortadan px) yeryüzündeki yeri */
  function yere(k, e, q) {
    const S = KARO * 2 ** k.zoom;
    const D = (0.5 / Math.tan(FOV / 2)) * e.h;
    const sp = Math.sin(k.pitch * RAD);
    const y = (q.y * D) / Math.max(0.05 * D, D * Math.cos(k.pitch * RAD) + q.y * sp);
    const x = (q.x * (D - y * sp)) / D;
    const a = k.bearing * RAD;
    const X = x * Math.cos(a) - y * Math.sin(a);
    const Y = x * Math.sin(a) + y * Math.cos(a);
    return { lat: latOf(my(k.lat) + Y / S), lng: lngOf(mx(k.lng) + X / S) };
  }

  /**
   * Noktalar { lat, lng, ust, alt, yan } (yan: iğnenin ucundan taşan px'ler) alana { sol, ust, sag, alt } (ekran px) sığsın.
   * `zoom` verilirse ölçek sabittir, yalnız ortalanır.
   */
  function sigdir(noktalar, alan, e, o) {
    const n = noktalar.length;
    const k = {
      lat: latOf(noktalar.reduce((t, p) => t + my(p.lat), 0) / n),
      lng: lngOf(noktalar.reduce((t, p) => t + mx(p.lng), 0) / n),
      zoom: o.zoom ?? 12,
      pitch: o.pitch || 0,
      bearing: o.bearing || 0,
    };
    const hx = (alan.sol + alan.sag) / 2 - e.w / 2;
    const hy = (alan.ust + alan.alt) / 2 - e.h / 2;
    const gen = Math.max(60, alan.sag - alan.sol);
    const yuk = Math.max(60, alan.alt - alan.ust);
    for (let tur = 0; tur < 60; tur++) {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      let ux0 = Infinity, ux1 = -Infinity, uy0 = Infinity, uy1 = -Infinity;
      for (const p of noktalar) {
        const q = izdusur(k, e, p);
        const yan = p.yan || 0;
        ux0 = Math.min(ux0, q.x); ux1 = Math.max(ux1, q.x); uy0 = Math.min(uy0, q.y); uy1 = Math.max(uy1, q.y);
        x0 = Math.min(x0, q.x - yan); x1 = Math.max(x1, q.x + yan);
        y0 = Math.min(y0, q.y - (p.ust || 0)); y1 = Math.max(y1, q.y + (p.alt || 0));
      }
      let z = k.zoom;
      if (o.zoom == null && (ux1 - ux0 > 0.5 || uy1 - uy0 > 0.5)) {
        // İğnelerin kendi boyu ölçekle büyümez: önce onlara yer ayrılır, kalan yer aradaki mesafenindir
        const oran = (uz, kalan) => (uz > 0.5 ? Math.max(8, kalan) / uz : Infinity);
        const kat = Math.min(oran(ux1 - ux0, gen - (x1 - x0 - (ux1 - ux0))), oran(uy1 - uy0, yuk - (y1 - y0 - (uy1 - uy0))));
        z = Math.max(0.8, Math.min(o.maxZoom ?? 16.5, k.zoom + Math.log2(kat)));
      }
      const dx = (x0 + x1) / 2 - hx;
      const dy = (y0 + y1) / 2 - hy;
      const c = yere(k, e, { x: dx, y: dy });
      const bitti = Math.abs(z - k.zoom) < 0.002 && Math.abs(dx) < 0.4 && Math.abs(dy) < 0.4;
      k.lat = c.lat; k.lng = c.lng; k.zoom = z;
      if (bitti) break;
    }
    return k;
  }

  /**
   * İkiniz: harita biraz döndürülerek (en çok ±34°) aradaki çizgi boşluğa çapraz oturur; dar ekranda yüzler üst üste binmez.
   * Dönüş ancak belirgin yer kazandırıyorsa seçilir, kuzey yukarıda kalmaya çalışır.
   */
  function ikili(a, b, alan, e, o) {
    const acilar = o.dondur === false ? [0] : [0, -8, 8, -16, 16, -25, 25, -34, 34];
    let iyi = null;
    for (const bearing of acilar) {
      const k = sigdir([a, b], alan, e, { ...o, bearing });
      const p = izdusur(k, e, a);
      const q = izdusur(k, e, b);
      const ara = Math.hypot(p.x - q.x, p.y - q.y);
      const puan = ara - Math.abs(bearing) * 1.1;
      if (!iyi || puan > iyi.puan) iyi = { k, puan };
    }
    return iyi.k;
  }

  /**
   * Üst üste binmesin: iğneler öncelik sırasıyla yerini alır; yeri dolu olan önce küçülür, o da sığmazsa çekilir.
   * Öğe: { id, x, y, haller: [{ ad, k: [[sol, ust, sag, alt], …] }, …] }; kutular iğnenin ucuna göre (px).
   * Dönen: id → seçilen hâlin adı, hiçbiri sığmazsa 'gizli'. `sabit` öğeler (kişiler) hep ilk hâliyle kalır.
   */
  function yerles(ogeler, pay = 3) {
    const dolu = [];
    const out = {};
    for (const o of ogeler) {
      let secilen = null;
      for (const h of o.haller) {
        const k = h.k.map(([a, b, c, d]) => [o.x + a - pay, o.y + b - pay, o.x + c + pay, o.y + d + pay]);
        const bos = o.sabit || k.every((p) => !dolu.some((q) => p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1]));
        if (!bos) continue;
        secilen = h.ad;
        dolu.push(...k);
        break;
      }
      out[o.id] = secilen ?? 'gizli';
    }
    return out;
  }

  /** Doğru parçasının kutunun { [sol, ust, sag, alt] } içinde kalan bölümü; değmiyorsa null (Liang–Barsky) */
  function kirp(p, q, k) {
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    let a = 0;
    let b = 1;
    for (const [u, v] of [[-dx, p[0] - k[0]], [dx, k[2] - p[0]], [-dy, p[1] - k[1]], [dy, k[3] - p[1]]]) {
      if (u === 0) {
        if (v < 0) return null;
        continue;
      }
      const t = v / u;
      if (u < 0) a = Math.max(a, t);
      else b = Math.min(b, t);
      if (a > b) return null;
    }
    return [[p[0] + dx * a, p[1] + dy * a], [p[0] + dx * b, p[1] + dy * b]];
  }
  /** Çizgi [[boylam, enlem], …] yalnız görünen yerde { [batı, güney, doğu, kuzey] } → kısa parçalar (kameranın ardı izdüşürülmez) */
  function gorunenCizgi(noktalar, s) {
    const kutu = [mx(s[0]), my(s[3]), mx(s[2]), my(s[1])];
    const geri = ([x, y]) => ({ lng: lngOf(x), lat: latOf(y) });
    const out = [];
    for (let i = 1; i < noktalar.length; i++) {
      const [a, b] = [noktalar[i - 1], noktalar[i]].map(([lng, lat]) => [mx(lng), my(lat)]);
      const k = kirp(a, b, kutu);
      if (k) out.push(k.map(geri));
    }
    return out;
  }

  // Semt adının deneyeceği yerler: önce kendi yeri, sonra çevresinde büyüyen halkalar. [boşluk, yön x, yön y];
  // yön -1..1: yazının o kenarı noktaya "boşluk" kadar yaklaşır, 0.5 yazıyı yarım kaydırır.
  const YONLER = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.5, 1], [-0.5, 1], [0.5, -1], [-0.5, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
  const HALKA = [0, 6, 12, 18, 24, 30, 36, 42, 48, 54, 60, 66];
  function adaylar(w, h, uzak) {
    const out = [[0, 0], [w / 4, 0], [-w / 4, 0]];
    for (const g of HALKA) {
      if (g > uzak) break;
      for (const [x, y] of YONLER) {
        const capraz = Math.abs(x) === 1 && Math.abs(y) === 1 ? 0.7 : 1;
        out.push([x * (w / 2) + (Math.abs(x) === 1 ? x * g * capraz : 0), y * (h / 2 + g * capraz)]);
      }
    }
    return out;
  }

  /**
   * Semt adları: yeri doluysa ad yakınındaki boş yere kayar, ancak hiç yer yoksa gizlenir.
   * Ad: { id, x, y, w, h, onem, uzak } (x, y: semtin ekrandaki yeri; w, h: yazının boyu; onem: küçük olan önce yer kapar;
   * uzak: yazının kenarı semtten en çok bu kadar uzaklaşır, daha uzağı başka semtin adı sanılır).
   * dolu: { kutular: [[sol, ust, sag, alt], …], cizgiler: [[[x, y], [x, y], pay], …] }, alan: kartların arasındaki boşluk.
   * onceki: id → { dx, dy }: sığdığı sürece aynı kalır, harita gezerken yazılar zıplamaz. `hareketli` iken önce yeri olanlar
   * yerini korur ve yazı ekranın yan kenarından kayarak çıkabilir; durunca kenarda kesik ad kalmaz.
   * Dönen: id → { dx, dy } ya da null (yer yok).
   */
  function adlariYerles(adlar, dolu, alan, onceki = {}, hareketli = false) {
    const out = {};
    const yazilar = [];
    const sira = adlar
      .map((a, i) => ({ a, i, var: onceki[a.id] ? 0 : 1 }))
      .sort((p, q) => (hareketli ? p.var - q.var || p.a.onem - q.a.onem : p.a.onem - q.a.onem || p.var - q.var) || p.i - q.i);
    for (const { a } of sira) {
      const sigar = (dx, dy, pay, eski) => {
        const k = [a.x + dx - a.w / 2, a.y + dy - a.h / 2, a.x + dx + a.w / 2, a.y + dy + a.h / 2];
        if (k[1] < alan.ust + pay || k[3] > alan.alt - pay) return null;
        if (eski && hareketli ? k[2] < alan.sol || k[0] > alan.sag : k[0] < alan.sol + pay || k[2] > alan.sag - pay) return null;
        const p = [k[0] - pay, k[1] - pay, k[2] + pay, k[3] + pay];
        const deger = (q) => p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1];
        if (dolu.kutular.some(deger) || yazilar.some(deger)) return null;
        if (dolu.cizgiler.some(([u, v, en]) => kirp(u, v, [p[0] - en, p[1] - en, p[2] + en, p[3] + en]))) return null;
        return k;
      };
      let yer = null;
      let kutu = null;
      const e = onceki[a.id];
      // Eski yer daha küçük payla sınanır: sınırda bir görünüp bir kaybolmasın
      if (e && (kutu = sigar(e.dx, e.dy, 1, true))) yer = { dx: e.dx, dy: e.dy };
      // Semtin kendisi görünmüyorsa adı yeni yer aramaz
      if (!yer && a.x >= alan.sol && a.x <= alan.sag && a.y >= alan.ust - a.h && a.y <= alan.alt + a.h) {
        for (const [dx, dy] of adaylar(a.w, a.h, a.uzak)) {
          // Kayan ad, kendisi kadar önemli başka bir semtin üstüne düşerse yanlış okunur
          const kendi = Math.hypot(dx, dy);
          if (kendi > 0 && adlar.some((b) => b !== a && b.onem <= a.onem && Math.hypot(a.x + dx - b.x, a.y + dy - b.y) < kendi)) continue;
          kutu = sigar(dx, dy, 5, false);
          if (!kutu) continue;
          yer = { dx, dy };
          break;
        }
      }
      if (yer) yazilar.push(kutu);
      out[a.id] = yer;
    }
    return out;
  }

  kok.hohlaKadraj = { izdusur, yere, sigdir, ikili, yerles, gorunenCizgi, adlariYerles };
})(typeof window !== 'undefined' ? window : globalThis);

// Canlı duruş: avatar dururken yaşayan hareket. Kayıt oynatılmaz, her karede hesaplanır (indirme yok).
// Nefes, ağırlığı bir bacaktan öbürüne verme (ayaklar yerinden kaymaz), kolların buna gecikmeli uyması,
// gevşek parmaklar, göz-önce-baş-sonra bakış, düzensiz göz kırpma, küçük mimikler ve olaylara tepki
// (yeni kıyafete bakma, sevgiliye dönme). Dans ve yürüyüşün üstüne binmez: ağırlığı (w) onlara göre iner.
import * as THREE from 'three';
import { elEksen } from './parmak.js';

const V3 = THREE.Vector3;
const Q = THREE.Quaternion;
const M4 = THREE.Matrix4;
const kis = (v, a, b) => (v < a ? a : v > b ? b : v);
const yum = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (u * (u * 6 - 15) + 10));

// Karede yeniden kullanılan geçiciler (çöp toplayıcı takılma yapmasın)
const _q = new Q(), _q2 = new Q(), _q3 = new Q(), _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _e = new V3(), _f = new V3(), _m = new M4();

const PARMAK = ['index', 'middle', 'ring', 'pinky', 'thumb'];

const OMUZ = [0.6, 0.25]; // erkek, kadın

/** Yavaş, tekrar etmeyen salınım (-1..1): oranları tutmayan üç dalga */
const dalga = (t, f, s) => (Math.sin(t * f + s) + 0.6 * Math.sin(t * f * 0.617 + s * 2.3) + 0.4 * Math.sin(t * f * 1.471 + s * 3.7)) / 2;

/** Kritik sönümlü yay: hedefe takılmadan, aşmadan gider */
class Yay {
  constructor(x = 0) {
    this.x = x;
    this.v = 0;
  }
  git(hedef, sure, dt) {
    const w = 4.6 / sure;
    const d = this.x - hedef;
    const k = Math.exp(-w * dt);
    const c = this.v + w * d;
    this.x = hedef + (d + c * dt) * k;
    this.v = (this.v - w * c * dt) * k;
    return this.x;
  }
}
/** Az sönümlü yay: kolun sarkaç gibi birkaç kez sallanıp durulması */
class Sarkac {
  constructor(frekans, sonum) {
    this.w = frekans * Math.PI * 2;
    this.z = sonum;
    this.x = 0;
    this.v = 0;
  }
  git(hedef, dt) {
    const n = Math.max(1, Math.ceil(dt / 0.012));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (this.w * this.w * (hedef - this.x) - 2 * this.z * this.w * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

/**
 * set: { root, model, B, eyes, man, H }. Kurulurken kemikler dinlenme duruşunda olmalı.
 * tohum: iki avatar aynı anda aynı şeyi yapmasın.
 */
export function canliKur(set, tohum = 1) {
  const { root, model, B } = set;
  root.updateMatrixWorld(true);
  const kadin = set.man.beden === 'kadin';
  let r = Math.floor(tohum * 9973) || 7;
  const rast = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const arasi = (a, b) => a + (b - a) * rast();

  // Bütün kemiklerin dinlenme hâli; eksenler üst kemiğin dinlenme yönünde (her karede dünya matrisi gerekmez)
  const kemik = [];
  const kayit = {};
  model.getWorldQuaternion(_q2).invert();
  root.traverse((o) => {
    if (!o.isBone) return;
    const pq = o.parent.getWorldQuaternion(new Q()).premultiply(_q2).invert();
    const k = { o, q0: o.quaternion.clone(), p0: o.position.clone(), x: new V3(1, 0, 0).applyQuaternion(pq), y: new V3(0, 1, 0).applyQuaternion(pq), z: new V3(0, 0, 1).applyQuaternion(pq), qk: new Q(), pk: new V3() };
    kemik.push(k);
    kayit[o.name] = k;
  });
  const dondur = (ad, x, y, z) => {
    const k = kayit[ad];
    if (!k) return;
    if (x) k.o.quaternion.premultiply(_q.setFromAxisAngle(k.x, x));
    if (y) k.o.quaternion.premultiply(_q.setFromAxisAngle(k.y, y));
    if (z) k.o.quaternion.premultiply(_q.setFromAxisAngle(k.z, z));
  };

  // Kol ve parmak: kolun kendi ekseni (ön kolun dönmesi bilekte burulma yapmasın), parmakların kıvrılma ekseni
  const uzay = (o, v) => v.setFromMatrixPosition(o.matrixWorld);
  const modelQ = model.getWorldQuaternion(new Q());
  const modelTers = modelQ.clone().invert();
  const parmak = [];
  for (const y of ['l', 'r']) {
    const ib = root.getObjectByName('index_01_' + y);
    const pb = root.getObjectByName('pinky_01_' + y);
    if (!ib || !pb) continue;
    const eks = uzay(pb, new V3()).sub(uzay(ib, _a)).normalize().applyQuaternion(modelTers);
    PARMAK.forEach((f, i) => {
      for (const n of [1, 2, 3]) {
        const k = kayit[`${f}_0${n}_${y}`];
        if (!k) continue;
        const pq = k.o.parent.getWorldQuaternion(new Q()).premultiply(modelTers).invert();
        parmak.push({ k, e: eks.clone().applyQuaternion(pq), i, n, y, yon: y === 'r' ? -1 : 1 });
      }
    });
  }

  // Ayaklar: yerleri model uzayında saklanır, gövde kayınca bacak iki kemikli çözümle uzar kısalır
  const ayak = [];
  for (const y of ['l', 'r']) {
    const th = B['thigh_' + y], ca = B['calf_' + y], ft = B['foot_' + y];
    if (!th || !ca || !ft) continue;
    const yer = model.worldToLocal(uzay(ft, new V3()));
    const yon = ft.getWorldQuaternion(new Q()).premultiply(modelTers);
    const la = uzay(th, _a).distanceTo(uzay(ca, _b));
    const lb = _b.distanceTo(uzay(ft, _c));
    // dizin baktığı yön: dinlenmedeki kırıklıktan; bacak dümdüzse öne
    const kutup = _b.clone().sub(_a.clone().lerp(_c, la / (la + lb)));
    kutup.applyQuaternion(modelTers);
    if (kutup.length() < 0.012) kutup.set(0, 0, 1);
    ayak.push({ y, th, ca, ft, yer, yon, la, lb, kutup: kutup.normalize() });
  }

  // ---- küçük jestler: 8-15 sn'de bir tek kolla (saça dokunma, el belde, cebe yaslama, yakayı düzeltme). Bilek, bir
  // kemiğe göre sabit noktaya iki kemikli çözümle gider; gövdeye girmesin diye viewer.js elDisari'dan geçirir.
  // [kemik, bilek yeri (o kemiğin dinlenme yerine göre, m; x dışa), parmak yönü, avuç içi yönü, dirsek yönü, tutma sn]
  const JEST = kadin
    ? { sac: ['head', [0.125, -0.1, 0.1], [-0.22, 0.95, -0.22], [-1, 0, -0.35], [0.6, -1, 0.1], 1.1], bel: ['spine_01', [0.175, 0.03, 0.025], [-0.5, -0.4, 0.8], [-1, 0, -0.45], [1, 0, -0.6], 1.5] }
    : { cep: ['thigh', [0.1, 0.1, 0.075], [-0.3, -0.95, 0.12], [-0.8, 0, -0.6], [0.7, 0, -1], 1.7], yaka: ['spine_03', [0.1, 0.02, 0.2], [-0.62, 0.7, -0.15], [0.05, 0, -1], [1, -0.9, -0.1], 1.0], ense: ['neck_01', [0.14, -0.01, 0.075], [-0.55, 0.6, -0.55], [-0.75, -0.1, -0.5], [1, -0.55, 0.35], 1.2] };
  const jestKur = {};
  for (const y of ['l', 'r']) {
    const E = elEksen(root, y), e = B['hand_' + y];
    if (!E || !e) continue;
    const x = y === 'l' ? 1 : -1, taban = (F, N) => _m.makeBasis(F, N, new V3().crossVectors(F, N));
    for (const v of [E.F, E.N]) v.applyQuaternion(modelTers).normalize();
    const eski = new Q().setFromRotationMatrix(taban(E.F, E.N)).invert().multiply(e.getWorldQuaternion(new Q()).premultiply(modelTers));
    for (const ad in JEST) {
      const [kem, p, f, n, k] = JEST[ad], b = root.getObjectByName(kem === 'thigh' ? 'thigh_' + y : kem);
      const F = new V3(x * f[0], f[1], f[2]).normalize(), N = new V3(x * n[0], n[1], n[2]);
      N.addScaledVector(F, -N.dot(F)).normalize();
      const P = model.worldToLocal(uzay(b, new V3())).add(new V3(x * p[0], p[1], p[2])), bq = b.getWorldQuaternion(new Q()).premultiply(modelTers).invert();
      jestKur[ad + y] = { b, p: b.worldToLocal(model.localToWorld(P)), q: bq.multiply(new Q().setFromRotationMatrix(taban(F, N)).multiply(eski)), kut: new V3(x * k[0], k[1], k[2]) };
    }
  }
  let jest = null, jestSonra = arasi(6, 11), jestSon = '';
  const jestTut = { y: 'l', p: new V3(), q: new Q(), kut: null, w: 0 };
  /** Jest başlat (y: kol). Aynı jest üst üste gelmez */
  function jestYap(ad, y) {
    if (jestKur[ad + y]) (jest = { ad, y, t: 0, sure: 2.1 + JEST[ad][5], bitis: 0 }), (jestSon = ad);
  }

  // Göz: bakış yönü gözün kendi biçim anahtarıyla döner (gözler tek parça, kemiği yok)
  const goz = gozBakisi(set);

  // ---- durumlar
  const agir = new Yay(0); // ağırlık: -1 sağ bacak, 1 sol bacak
  const salla = new Yay(0);
  const basY = new Yay(0), basX = new Yay(0), basZ = new Yay(0);
  const gozY = new Yay(0), gozX = new Yay(0);
  const kolOn = { l: new Sarkac(0.85, 0.22), r: new Sarkac(0.8, 0.2) };
  const kolYan = { l: new Sarkac(0.95, 0.28), r: new Sarkac(0.9, 0.26) };
  const kolBos = { l: new Yay(0), r: new Yay(0) }, kolHedef = { l: 0, r: 0 }; // giysinin enine göre kol açıklığı
  const gul = new Yay(0.2);
  // Kadının seçili duruşunda ağırlık zaten bir bacakta (öbür topuk kalkık): kalça ona göre daha az gezer
  const AGIR = kadin ? 0.55 : 1;
  const D = {
    t: arasi(0, 40),
    faz: arasi(0, 1),
    derin: 1,
    hedefAgir: kadin ? 0 : 0.25,
    agirSonra: arasi(2.5, 5),
    agirSure: 1.9,
    bak: { y: 0, x: 0, z: 0, gul: 0 },
    bakSonra: arasi(1.5, 3),
    gozSonra: 0,
    gozK: { x: 0, y: 0 },
    kirp: -1,
    kirpSonra: arasi(1.2, 3),
    kirpIki: false,
    tepki: null,
    oncekiX: 0,
    ilk: true,
  };

  /** Yeni kıyafet: üstüne bakar, kollarını hafifçe açar, sonra gülümseyip karşıya döner. 'selam': ilk görünüş */
  function tepki(ad) {
    if (D.tepki && D.t - D.tepki.bas < 0.6) return;
    D.tepki = { ad, bas: D.t, yan: rast() < 0.5 ? -1 : 1 };
  }

  /**
   * w: bu hareketin payı (dans/yürüyüşte 0). es: sevgilinin bulunduğu yön { yaw } ya da null.
   * tut: el ele tutuşulan nokta { y: 'l'|'r', p: dünya noktası, w } ya da null.
   */
  function adim(dt, { w = 1, es = null, tut = null, azHareket = false, jestKol = null, jestYok = null } = {}) {
    const t = (D.t += dt);
    const g = azHareket ? 0.35 : 1;

    // ---- nefes: alırken kısa, verirken uzun; arada bir derin
    D.faz += dt / (4.1 / (0.92 + 0.08 * dalga(t, 0.11, 1)) / (D.derin > 1.2 ? 0.8 : 1));
    if (D.faz >= 1) {
      D.faz -= 1;
      D.derin = rast() < 0.12 ? arasi(1.7, 2.1) : arasi(0.85, 1.15);
    }
    const f = D.faz;
    const nefes = (f < 0.4 ? yum(f / 0.4) : f < 0.46 ? 1 : 1 - yum((f - 0.46) / 0.5)) * D.derin;

    // ---- ağırlık: birkaç saniyede bir öbür bacağa
    D.agirSonra -= dt;
    if (D.agirSonra < 0) {
      const onceki = D.hedefAgir;
      D.hedefAgir = kis(onceki > 0.1 ? arasi(-0.95, -0.35) : arasi(0.35, 0.95), -1, 1) * (rast() < 0.2 ? 0.3 : 1) * AGIR;
      D.agirSure = arasi(1.5, 2.4);
      D.agirSonra = arasi(6, 13);
    }
    const s = agir.git(D.hedefAgir * g, D.agirSure, dt) + salla.git(dalga(t, 0.5, 4) * 0.09 * g, 0.8, dt);

    // ---- tepki (kıyafet, selam)
    let kolAc = 0, egil = 0, tBakX = 0, tBakY = 0, tGul = 0, tDon = 0, tw = 0;
    if (D.tepki) {
      const u = t - D.tepki.bas;
      const y = D.tepki.yan;
      if (D.tepki.ad === 'kiyafet') {
        // 0-1.3 sn üstüne bakış, sonra karşıya
        const bak = yum(u / 0.45) * (1 - yum((u - 1.25) / 0.5));
        const don = yum((u - 0.25) / 0.6) * (1 - yum((u - 1.6) / 0.9));
        kolAc = yum((u - 0.1) / 0.5) * (1 - yum((u - 1.4) / 0.8)) * 0.17;
        tBakX = bak * 0.42;
        tBakY = bak * 0.2 * y;
        tDon = don * 0.16 * y;
        egil = bak * 0.05;
        tGul = yum((u - 1.1) / 0.5) * (1 - yum((u - 3.4) / 1.2)) * 0.42;
        tw = 1 - yum((u - 1.7) / 0.6);
        if (u > 4.8) D.tepki = null;
      } else {
        // selam: başını hafifçe eğip gülümser
        const e = yum(u / 0.4) * (1 - yum((u - 0.5) / 0.7));
        tBakX = e * 0.14;
        tGul = yum(u / 0.5) * (1 - yum((u - 2.4) / 1.4)) * 0.45;
        tw = 1 - yum((u - 0.9) / 0.6);
        if (u > 4) D.tepki = null;
      }
    }

    // ---- bakış: çoğu zaman karşıya; arada çevreye, yanındaysa sevgilisine
    D.bakSonra -= dt;
    if (D.bakSonra < 0) {
      const z = rast();
      if (es && z < 0.46) D.bak = { y: es.yaw, x: es.egim ?? 0, z: arasi(-0.02, 0.05) * Math.sign(-es.yaw), gul: arasi(0.22, 0.4) };
      else if (z < 0.72) D.bak = { y: arasi(-0.07, 0.07), x: arasi(-0.03, 0.03), z: arasi(-0.05, 0.05), gul: rast() < 0.4 ? arasi(0.05, 0.16) : 0 };
      else D.bak = { y: arasi(0.18, 0.42) * (rast() < 0.5 ? -1 : 1), x: arasi(-0.1, 0.08), z: arasi(-0.03, 0.03), gul: 0 };
      D.bakSonra = D.bak.gul > 0.2 ? arasi(2.2, 4) : Math.abs(D.bak.y) > 0.15 ? arasi(1.1, 2.4) : arasi(2.8, 6);
      if (rast() < 0.55) kirp();
    }
    // küçük göz sıçramaları
    D.gozSonra -= dt;
    if (D.gozSonra < 0) {
      D.gozK = { x: arasi(-0.02, 0.02), y: arasi(-0.045, 0.045) };
      D.gozSonra = arasi(0.5, 2.2);
    }
    const hy = D.bak.y * g * (1 - tw) + tBakY;
    const hx = D.bak.x * g * (1 - tw) + tBakX;
    // göz 0.12 sn'de varır, baş arkasından gelir; baş geldikçe göz ortaya döner
    basY.git(hy * 0.82, 0.75, dt);
    basX.git(hx * 0.85, 0.65, dt);
    basZ.git(D.bak.z * g, 1.1, dt);
    gozY.git(kis(hy - basY.x, -0.42, 0.42) + D.gozK.y, 0.1, dt);
    gozX.git(kis(hx - basX.x, -0.3, 0.3) + D.gozK.x, 0.1, dt);

    if (w > 0.001) {
      // ---- gövde: kalça ağırlık bacağına kayar ve o yan yükselir, omuzlar ters yöne dengeler
      const kx = s * (kadin ? 0.036 : 0.042) * w;
      const pel = kayit.pelvis;
      if (pel) {
        _a.set(kx, -(Math.abs(s) * 0.007 + (1 - Math.min(1, nefes)) * 0.0012) * w, dalga(t, 0.42, 9) * 0.004 * g * w);
        // model uzayındaki kayma, kalçanın üst kemiğinin uzayına
        const p = pel.o.parent;
        p.getWorldScale(_c);
        pel.o.position.add(_b.copy(pel.x).multiplyScalar(_a.x / _c.x)).add(_b.copy(pel.y).multiplyScalar(_a.y / _c.y)).add(_b.copy(pel.z).multiplyScalar(_a.z / _c.z));
      }
      const roll = s * (kadin ? 0.075 : 0.058) * w;
      dondur('pelvis', 0, (s * 0.07 + tDon * 0.35) * w, roll);
      dondur('spine_01', egil * w, tDon * 0.2 * w, -roll * 0.5);
      dondur('spine_02', (-0.006 * nefes + egil * 0.6) * w, tDon * 0.25 * w, -roll * 0.55);
      dondur('spine_03', -0.016 * nefes * w + dalga(t, 0.37, 2) * 0.006 * g * w, (-s * 0.075 + dalga(t, 0.29, 5) * 0.012 * g + tDon * 0.2) * w, -roll * 0.3);
      const om = nefes * 0.016 * w;
      dondur('clavicle_l', 0, 0, om);
      dondur('clavicle_r', 0, 0, -om);

      // ---- baş: nefeste gövdeyle sallanmaz (boyun geri alır), bakışı boyunla paylaşır
      dondur('neck_01', (0.013 * nefes + basX.x * 0.35 - egil) * w, basY.x * 0.36 * w, (roll * 0.35 + basZ.x * 0.4) * w);
      dondur('head', (basX.x * 0.65 + 0.004 * nefes) * w, (basY.x * 0.64 + dalga(t, 0.8, 3) * 0.006 * g) * w, (basZ.x * 0.6 + dalga(t, 0.6, 7) * 0.006 * g) * w);

      // ---- kollar: gövdenin hareketine gecikerek uyar
      const ivme = D.ilk ? 0 : kis((s - D.oncekiX) / Math.max(dt, 0.008), -1.2, 1.2);
      D.oncekiX = s;
      D.ilk = false;
      for (const y of ['l', 'r']) {
        const x = y === 'l' ? 1 : -1;
        const on = kolOn[y].git((dalga(t, 0.31, x * 2 + 6) * 0.022 - ivme * 0.02 * x + tDon * x * 0.12) * g, dt);
        const yan = kolYan[y].git((-ivme * 0.035 + dalga(t, 0.27, x + 11) * 0.008) * g, dt);
        const bos = kolBos[y].git(kolHedef[y], 0.6, dt) * x;
        const ac = (kolAc + nefes * 0.007) * x;
        dondur('upperarm_' + y, on * w, 0, (yan + ac + bos) * w);
        dondur('lowerarm_' + y, (on * 0.8 - kolAc * 0.9 - (0.012 + 0.012 * dalga(t, 0.23, x * 4)) * g) * w, 0, yan * 0.4 * w);
        dondur('hand_' + y, on * 0.6 * w, 0, (yan * 0.8 - ac * 0.3 - bos * 0.7) * w);
      }
      // ---- parmaklar: birlikte ama aynı anda değil, serçeden işarete hafif açılıp kapanır
      for (const p of parmak) {
        const par = tut?.par && tut.y === p.y ? tut.par[p.k.o.name] : null; // el ele: parmaklar öbür eli sarar (kenet.js)
        if (p.i === 4) {
          if (par) p.k.o.quaternion.slerp(par, tut.w);
          continue;
        }
        const a = (dalga(t - p.i * 0.35, 0.34, p.yon * 3 + 1) * 0.055 + dalga(t, 0.9, p.i * 1.7 + p.yon) * 0.015) * g * w * (p.n === 1 ? 0.8 : 1);
        p.k.o.quaternion.premultiply(_q.setFromAxisAngle(p.e, a * p.yon));
        if (par) p.k.o.quaternion.slerp(par, tut.w);
      }
      root.updateMatrixWorld(true);
      bacaklar(w);
      if (tut && tut.w > 0.001) elTut(tut);
      // ---- jest: jestKol { l, r } boştaki kolları söyler; kol dolarsa (el ele, çanta, dans) jest yumuşakça bırakılır
      const bos = (y) => !!jestKol?.[y] && !(tut && tut.y === y && tut.w > 0.001) && !(es && Math.sign(es.yaw) === (y === 'l' ? 1 : -1));
      if (!jest) {
        jestSonra -= dt;
        if (jestSonra < 0 && !D.tepki) {
          jestSonra = arasi(8, 15);
          const ads = Object.keys(JEST).filter((a) => a !== jestSon && !jestYok?.(a)), y = rast() < 0.5 ? 'l' : 'r', k = bos(y) ? y : bos(y === 'l' ? 'r' : 'l') ? (y === 'l' ? 'r' : 'l') : null;
          if (k && ads.length && !azHareket) jestYap(ads[Math.floor(rast() * ads.length)], k);
        }
      }
      if (jest) {
        jest.t += dt;
        if (!bos(jest.y) || D.tepki) jest.bitis += dt / 0.35;
        const u = jest.t, j = jestKur[jest.ad + jest.y];
        jestTut.w = yum(u / 1.0) * (1 - yum((u - jest.sure + 1.1) / 1.1)) * (1 - yum(jest.bitis)) * w;
        if (u >= jest.sure || jest.bitis >= 1) (jest = null), (jestTut.w = 0);
        else {
          jestTut.y = jest.y;
          jestTut.p.copy(j.p);
          j.b.localToWorld(jestTut.p);
          // saçta ve ensede el birkaç cm iner çıkar, öbürlerinde durur
          if (jest.ad === 'sac' || jest.ad === 'ense') jestTut.p.y += 0.018 * Math.sin((u - 1) * 3.1);
          j.b.getWorldQuaternion(jestTut.q).multiply(j.q);
          jestTut.kut = j.kut;
          elTut(jestTut);
        }
      }
    } else if (jest) {
      jest = null;
      jestTut.w = 0;
    }

    // ---- göz kırpma: hızlı kapanır, yavaş açılır; bazen iki kez
    D.kirpSonra -= dt;
    if (D.kirpSonra < 0) kirp();
    let kapak = 0;
    if (D.kirp >= 0) {
      D.kirp += dt;
      const u = D.kirp;
      kapak = u < 0.07 ? yum(u / 0.07) : u < 0.1 ? 1 : 1 - yum((u - 0.1) / 0.15);
      if (u > 0.25) {
        D.kirp = -1;
        if (D.kirpIki) {
          D.kirpIki = false;
          D.kirp = 0;
        }
      }
    }
    // aşağı bakınca göz kapağı da iner
    const asagi = kis((gozX.x + basX.x * 0.25) * 1.5, 0, 0.45);
    goz?.(gozY.x, gozX.x);
    const gu = gul.git(0.17 + (tut ? 0.13 * tut.w : 0) + D.bak.gul * (1 - tw) + tGul + 0.04 * dalga(t, 0.21, 8), 0.7, dt);
    return { kapak: Math.max(kapak, asagi), gul: gu, sol: gu * (1 + 0.1 * dalga(t, 0.13, 2)), sag: gu * (1 - 0.1 * dalga(t, 0.13, 2)) };
  }
  function kirp() {
    if (D.kirp >= 0) return;
    D.kirp = 0;
    D.kirpIki = rast() < 0.14;
    D.kirpSonra = arasi(2.1, 5.6);
  }

  const dunyaYaz = (b, qw) => {
    b.parent.getWorldQuaternion(_q3).invert();
    b.quaternion.copy(_q3.multiply(qw));
  };
  /** b kemiğini, ucu (cocuk) hedefe bakacak kadar en kısa yoldan çevirir */
  function cevir(b, cocuk, hedef) {
    _d.setFromMatrixPosition(b.matrixWorld);
    _e.setFromMatrixPosition(cocuk.matrixWorld).sub(_d).normalize();
    _f.copy(hedef).sub(_d).normalize();
    _q.setFromUnitVectors(_e, _f).multiply(b.getWorldQuaternion(_q2));
    dunyaYaz(b, _q);
    b.updateMatrixWorld(true);
  }
  /** İki kemikli zincir: uç, T noktasına; dirsek/diz kutup yönüne */
  function zincir(u, a, uc, la, lb, T, kutup) {
    const h = _a.setFromMatrixPosition(u.matrixWorld);
    const yon = _b.copy(T).sub(h);
    const dd = Math.min(yon.length(), (la + lb) * 0.9995);
    yon.normalize();
    const cos = kis((la * la + dd * dd - lb * lb) / (2 * la * dd), -1, 1);
    const sin = Math.sqrt(1 - cos * cos);
    const k = _c.copy(kutup).addScaledVector(yon, -kutup.dot(yon)).normalize().multiplyScalar(la * sin).addScaledVector(yon, la * cos).add(h);
    const T2 = zincir.T.copy(h).addScaledVector(yon, dd);
    zincir.K.copy(k);
    cevir(u, a, zincir.K);
    cevir(a, uc, T2);
  }
  zincir.T = new V3();
  zincir.K = new V3();
  const _yer = new V3(), _kut = new V3(), _yon = new Q(), _mq = new Q();
  function bacaklar() {
    model.getWorldQuaternion(_mq);
    for (const a of ayak) {
      _yer.copy(a.yer);
      model.localToWorld(_yer);
      _kut.copy(a.kutup).applyQuaternion(_mq);
      zincir(a.th, a.ca, a.ft, a.la, a.lb, _yer, _kut);
      dunyaYaz(a.ft, _yon.copy(_mq).multiply(a.yon));
      a.ft.updateMatrixWorld(true);
    }
  }

  // ---- el ele: el ortak noktaya gider, dirsek hafifçe dışarı ve geri
  const kolBoy = {};
  for (const y of ['l', 'r']) {
    const u = B['upperarm_' + y], a = B['lowerarm_' + y], e = B['hand_' + y];
    if (u && a && e) kolBoy[y] = [uzay(u, _a).distanceTo(uzay(a, _b)), _b.distanceTo(uzay(e, _c))];
  }
  const _el = new V3(), _q4 = new Q(), _q5 = new Q(), _q6 = new Q();
  function elTut(tut) {
    const y = tut.y;
    const u = B['upperarm_' + y], a = B['lowerarm_' + y], e = B['hand_' + y];
    if (!kolBoy[y]) return;
    _q4.copy(u.quaternion);
    _q5.copy(a.quaternion);
    _q6.copy(e.quaternion);
    model.getWorldQuaternion(_mq);
    _el.copy(tut.p);
    if (tut.kut) _kut.copy(tut.kut).applyQuaternion(_mq);
    else _kut.set(y === 'l' ? 0.35 : -0.35, 0, -1).applyQuaternion(_mq);
    zincir(u, a, e, kolBoy[y][0], kolBoy[y][1], _el, _kut);
    if (tut.q) {
      // elin dönmesinin yarısı ön koldan gelir
      e.getWorldQuaternion(_yon).invert().premultiply(tut.q);
      _d.setFromMatrixPosition(a.matrixWorld);
      _e.setFromMatrixPosition(e.matrixWorld).sub(_d).normalize();
      let aci = 2 * Math.atan2(_yon.x * _e.x + _yon.y * _e.y + _yon.z * _e.z, _yon.w);
      if (aci > Math.PI) aci -= 2 * Math.PI;
      else if (aci < -Math.PI) aci += 2 * Math.PI;
      dunyaYaz(a, _yon.setFromAxisAngle(_e, aci * 0.5).multiply(a.getWorldQuaternion(_q2)));
      a.updateMatrixWorld(true);
      dunyaYaz(e, _yon.copy(tut.q));
    }
    u.quaternion.slerp(_q4, 1 - tut.w);
    a.quaternion.slerp(_q5, 1 - tut.w);
    e.quaternion.slerp(_q6, 1 - tut.w);
    u.updateMatrixWorld(true);
  }

  /** Eli dünya uzayında d kadar öteler: yönü ve dirseğin durduğu yan korunur (parmak.js: el başa, gövdeye girmesin) */
  const _it = new V3(), _ik = new V3();
  function elIt(y, d) {
    const u = B['upperarm_' + y], a = B['lowerarm_' + y], e = B['hand_' + y];
    if (!kolBoy[y]) return;
    e.getWorldQuaternion(_q4);
    _it.setFromMatrixPosition(e.matrixWorld);
    _ik.setFromMatrixPosition(a.matrixWorld).addScaledVector(_it, -0.5).addScaledVector(_d.setFromMatrixPosition(u.matrixWorld), -0.5);
    zincir(u, a, e, kolBoy[y][0], kolBoy[y][1], _it.add(d), _ik);
    dunyaYaz(e, _q5.copy(_q4));
    e.updateMatrixWorld(true);
  }
  /** Kayıttan sonra: dinlenme duruşuna dön (karıştırıcıdan önce) */
  function sifirla() {
    for (const k of kemik) {
      k.o.quaternion.copy(k.q0);
      k.o.position.copy(k.p0);
    }
  }
  /** Canlı duruşu sakla, karıştırıcı (dans/yürüyüş) yazsın; sonra karistir ile ikisinin arası alınır */
  function sakla() {
    for (const k of kemik) {
      k.qk.copy(k.o.quaternion);
      k.pk.copy(k.o.position);
      // karıştırıcı değeri değişmeyen kemiğe yazmaz: kayıttaki son hâlinden devam etsin
      if (k.qm) {
        k.o.quaternion.copy(k.qm);
        k.o.position.copy(k.pm);
      }
    }
  }
  /** Kaydın ham hâli: duruş düzeltmesinden (kayitDuzelt) ÖNCE alınır, yoksa düzeltme sabit duran kemikte her kare birikir */
  function hamSakla() {
    for (const k of kemik) {
      (k.qm ??= new Q()).copy(k.o.quaternion);
      (k.pm ??= new V3()).copy(k.o.position);
    }
  }
  function karistir(kayitPayi) {
    const u = 1 - kayitPayi;
    if (u <= 0) return;
    for (const k of kemik) {
      k.o.quaternion.slerp(k.qk, u);
      k.o.position.lerp(k.pk, u);
    }
  }
  /**
   * Kayıtta köprücük kemikleri kulaklara kadar kalkıyor (erkekte omuzlar dansta hep kasılı duruyordu): dönmelerinin
   * bir kısmı dinlenme duruşuna çekilir. Kolun yönü değişmesin diye üst kol, omzun geri alınan dönüşünü üstlenir.
   */
  function omuzGevset(clip, pay = OMUZ[kadin ? 1 : 0]) {
    if (clip.omuzOldu || !pay) return;
    clip.omuzOldu = true;
    const bul = (ad) => clip.tracks.find((t) => t.name === ad + '.quaternion');
    for (const y of ['l', 'r']) {
      const c = bul('clavicle_' + y), u = bul('upperarm_' + y), q0 = kayit['clavicle_' + y]?.q0;
      if (!c || !q0) continue;
      // eski köprücük × üst kol = yeni köprücük × yeni üst kol (iki izin kare zamanları ayrı olabilir: ara değer alınır)
      if (u) {
        const ara = c.createInterpolant(new Float32Array(4));
        for (let i = 0; i < u.times.length; i++) {
          _q.fromArray(ara.evaluate(u.times[i]));
          _q2.copy(_q).slerp(q0, pay).invert();
          _q3.fromArray(u.values, i * 4).premultiply(_q).premultiply(_q2).toArray(u.values, i * 4);
        }
      }
      for (let i = 0; i < c.times.length; i++) {
        _q2.fromArray(c.values, i * 4).slerp(q0, pay);
        _q2.toArray(c.values, i * 4);
      }
    }
  }
  /** Kolların bacaktan açıklığı (rad, iki yan ayrı): parmak.js kolBosluk ölçer */
  function kolAcikligi(h, hemen) {
    for (const y of ['l', 'r']) {
      kolHedef[y] = h[y];
      if (hemen) (kolBos[y].x = h[y]), (kolBos[y].v = 0);
    }
  }
  return { kolAc: kolAcikligi, elIt, omuzGevset, jestYap, jestKolu: () => (jest ? jest.y : null), adim, tepki, sifirla, sakla, hamSakla, karistir, kirp, durum: D };
}

/**
 * Gözlerin dönmesi: her göz küresi kendi merkezi çevresinde küçük açılarla döner. Geometriye iki biçim anahtarı
 * eklenir (yana ve aşağı 1 birim = 0.35 rad); kemik de ek dosya da gerekmez.
 */
const GOZ_ACI = 0.35;
function gozBakisi(set) {
  const m = [];
  set.eyes?.traverse?.((o) => o.isMesh && m.push(o));
  if (set.eyes?.isMesh && !m.length) m.push(set.eyes);
  const hedef = m.filter((o) => o.userData.bakis);
  if (!hedef.length) return null;
  return (y, x) => {
    for (const o of hedef) {
      const [a, b] = o.userData.bakis;
      o.morphTargetInfluences[a] = kis(y / GOZ_ACI, -1.2, 1.2);
      o.morphTargetInfluences[b] = kis(x / GOZ_ACI, -1, 1);
    }
  };
}
/** Yükleme sırasında (ilk çizimden önce) çağrılır: göz ağına bakış anahtarlarını ekler */
export function gozHazirla(mesh) {
  const g = mesh.geometry;
  const pos = g.attributes.position;
  if (!pos || mesh.userData.bakis) return;
  // yerel eksenler: gözün "yukarı"sı ve "öne"si ağın kendi uzayında aranır (dışa aktarma ekseni değişebilir)
  mesh.updateWorldMatrix(true, false);
  const ters = new Q().setFromRotationMatrix(_m.extractRotation(mesh.matrixWorld)).invert();
  const X = new V3(1, 0, 0).applyQuaternion(ters), Y = new V3(0, 1, 0).applyQuaternion(ters);
  const n = pos.count;
  const v = new V3();
  // iki göz: x işaretine göre ayrı merkez
  const kutu = [new THREE.Box3(), new THREE.Box3()];
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i);
    kutu[v.dot(X) > 0 ? 0 : 1].expandByPoint(v);
  }
  const mer = kutu.map((k) => k.getCenter(new V3()));
  const yana = new Float32Array(n * 3), asagi = new Float32Array(n * 3);
  const qy = new Q().setFromAxisAngle(Y, GOZ_ACI), qx = new Q().setFromAxisAngle(X, GOZ_ACI);
  const d = new V3();
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i);
    const c = mer[v.dot(X) > 0 ? 0 : 1];
    v.sub(c);
    d.copy(v).applyQuaternion(qy).sub(v).toArray(yana, i * 3);
    d.copy(v).applyQuaternion(qx).sub(v).toArray(asagi, i * 3);
  }
  const ma = (g.morphAttributes.position ??= []);
  const bas = ma.length;
  ma.push(new THREE.BufferAttribute(yana, 3), new THREE.BufferAttribute(asagi, 3));
  // normal anahtarları varsa sayılar tutsun
  if (g.morphAttributes.normal) for (let i = 0; i < 2; i++) g.morphAttributes.normal.push(new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.morphTargetsRelative = true;
  const eskiD = mesh.morphTargetDictionary ?? {};
  const eskiE = mesh.morphTargetInfluences ?? [];
  mesh.morphTargetDictionary = { ...eskiD, bakis_y: bas, bakis_x: bas + 1 };
  mesh.morphTargetInfluences = [...eskiE, 0, 0];
  mesh.userData.bakis = [bas, bas + 1];
}

/**
 * Hareket kaydındaki ani dönmeleri (tek karede 45°'den çok: ölçüm hatası, bilek ya da ayak bir an ters döner)
 * onarır: bozuk aralık, iki yanındaki sağlam karelerin arası alınarak doldurulur. Sağlam kayda dokunmaz.
 */
const ANI = 0.8; // rad / kare
export function kaydiOnar(clip) {
  let onarilan = 0;
  for (const tr of clip.tracks) {
    if (!tr.name.endsWith('.quaternion')) continue;
    const v = tr.values, z = tr.times, n = z.length;
    if (n < 8) continue;
    const oku = (i, q) => q.fromArray(v, i * 4);
    const esik = (i) => ANI * Math.max(1, (z[i] - z[i - 1]) * 30);
    const kotu = [];
    for (let i = 1; i < n; i++) if (oku(i - 1, _q).angleTo(oku(i, _q2)) > esik(i)) kotu.push(i);
    if (!kotu.length) continue;
    // Yakın sıçramalar tek aralık: ters dönüp geri dönen parça bütünüyle yeniden doldurulur
    const ara = [];
    for (const i of kotu) {
      const s = ara[ara.length - 1];
      if (s && z[i] - z[s[1]] < 0.62 && oku(Math.max(0, s[0] - 3), _q).angleTo(oku(Math.min(n - 1, i + 2), _q2)) < 1.5) s[1] = i;
      else if (s && i - s[1] < 5) s[1] = i;
      else ara.push([i, i]);
    }
    for (const [i, j] of ara) {
      const a = Math.max(0, i - 3), b = Math.min(n - 1, j + 2);
      oku(a, _q);
      oku(b, _q2);
      for (let k = a + 1; k < b; k++) {
        const u = (z[k] - z[a]) / (z[b] - z[a]);
        _q3.slerpQuaternions(_q, _q2, u * u * (3 - 2 * u)).toArray(v, k * 4);
        onarilan++;
      }
    }
    // işaret sürekliliği (ara değer kısa yoldan gitsin)
    for (let i = 1; i < n; i++) {
      const p = v[i * 4 - 4] * v[i * 4] + v[i * 4 - 3] * v[i * 4 + 1] + v[i * 4 - 2] * v[i * 4 + 2] + v[i * 4 - 1] * v[i * 4 + 3];
      if (p < 0) for (let k = 0; k < 4; k++) v[i * 4 + k] = -v[i * 4 + k];
    }
  }
  yumusat(clip);
  sonuDondur(clip);
  return onarilan;
}
/**
 * Bir iki karelik seğirme (ölçüm gürültüsü: el bir karede 10 cm sıçrıyordu): yalnız çok hızlı dönen yerde, komşu
 * karelerin ağırlıklı ortalaması alınır; yavaş yerler olduğu gibi kalır.
 */
function yumusat(clip) {
  const AG = [0.27, 0.22, 0.12, 0.045];
  for (const tr of clip.tracks) {
    if (!tr.name.endsWith('.quaternion') || /^(pelvis|foot|ball)/.test(tr.name)) continue;
    const v = tr.values, z = tr.times, n = z.length;
    if (n < 12) continue;
    for (let tur = 0; tur < 2; tur++) {
      const k = v.slice(), hiz = new Float32Array(n);
      for (let i = 1; i < n; i++) hiz[i] = _q.fromArray(k, i * 4 - 4).angleTo(_q2.fromArray(k, i * 4)) / Math.max(1e-3, z[i] - z[i - 1]);
      for (let i = 1; i < n - 1; i++) {
        let h = 0;
        for (let j = Math.max(1, i - 2); j <= Math.min(n - 1, i + 3); j++) h = Math.max(h, hiz[j]);
        const w = yum((h - 5) / 5); // rad/sn
        if (w <= 0) continue;
        const o = [0, 0, 0, 0];
        for (let j = -3; j <= 3; j++) {
          const m = kis(i + j, 0, n - 1) * 4;
          let d = 0;
          for (let c = 0; c < 4; c++) d += k[m + c] * k[i * 4 + c];
          for (let c = 0; c < 4; c++) o[c] += (d < 0 ? -1 : 1) * AG[Math.abs(j)] * k[m + c];
        }
        _q.fromArray(k, i * 4).slerp(_q2.fromArray(o).normalize(), w).toArray(v, i * 4);
      }
    }
  }
}
/**
 * Kayıt, başladığı yönün tersine bakarak bitiyorsa başa dönerken gövde bir karede arkasını dönüyordu: son
 * saniyelerde kalça yavaşça başlangıç yönüne döner, geçiş dansın kendi dönüşü gibi görünür.
 */
function sonuDondur(clip) {
  const tr = clip.tracks.find((t) => t.name === 'pelvis.quaternion');
  if (!tr) return;
  const v = tr.values, z = tr.times, n = z.length;
  const son = z[n - 1];
  if (son < 5) return;
  const bas = _q.fromArray(v, 0).clone();
  const bit = _q2.fromArray(v, (n - 1) * 4).clone();
  if (bas.angleTo(bit) < 1.4) return;
  const fark = bas.multiply(bit.invert());
  if (fark.w < 0) fark.set(-fark.x, -fark.y, -fark.z, -fark.w);
  const sure = Math.min(2.6, son * 0.3), birim = new Q();
  for (let i = 0; i < n; i++) {
    const u = (z[i] - (son - sure)) / (sure - 0.45);
    if (u <= 0) continue;
    _q3.slerpQuaternions(birim, fark, yum(u)).multiply(_q.fromArray(v, i * 4)).toArray(v, i * 4);
  }
}
/**
 * Fırıl fırıl dönerek başlayan kısa kayıt (Arabesk): başa dönerken gövde bir karede arkasını dönüyordu. Son bölümde
 * gövde başlangıçtaki dönüşe hızlanarak girer, bindirme sırasında iki kopya aynı yöne bakar. Birlikte dansta kullanılır.
 */
export function donguyuDondur(clip, bindirme = 0.55, hazirlik = 0.65) {
  const tr = clip.tracks.find((t) => t.name === 'pelvis.quaternion');
  if (!tr) return;
  const v = tr.values, z = tr.times, n = z.length, z0 = z[n - 1] - bindirme;
  const oku = tr.createInterpolant(new Float32Array(4));
  const al = (t, q) => q.fromArray(oku.evaluate(t));
  const ilk = [];
  for (let i = 0; i < n; i++) if (z[i] >= z0) ilk[i] = al(z[i] - z0, new Q());
  const fark = al(0, new Q()).multiply(al(z0, new Q()).invert());
  if (fark.w < 0) fark.set(-fark.x, -fark.y, -fark.z, -fark.w);
  const birim = new Q();
  for (let i = 0; i < n; i++) {
    const u = (z[i] - z0 + hazirlik) / hazirlik;
    if (u <= 0) continue;
    (ilk[i] ?? _q3.slerpQuaternions(birim, fark, u * u).multiply(_q.fromArray(v, i * 4))).toArray(v, i * 4);
  }
  for (let i = 1; i < n; i++) if (_q.fromArray(v, i * 4 - 4).dot(_q2.fromArray(v, i * 4)) < 0) for (let k = 0; k < 4; k++) v[i * 4 + k] = -v[i * 4 + k];
}

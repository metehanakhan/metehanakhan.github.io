// Hikâye kareleri: çiftin kendi avatarlarından küçük, saydam zeminli poz kareleri (src/lib/hikaye/tur.ts PozSeti).
// viewer.js api.pozlar çağırınca yüklenir. Saat gerçek zaman değil sabit adımdır: telefon yavaş da olsa kare aynı çıkar.
// Ara adımlar çizilmez (yalnız iskelet yürür), yalnız saklanacak kareler çizilir; her kareden sonra sayfaya nefes verilir.
import { elEksen, gevsekEl } from './parmak.js';
import { misirKovasi, poset } from './pul-esya.js';

const ADIM = 0.05; // sn
const TOHUM = 0.37;
const KESKIN = 1.5; // kare bu kadar büyük çizilip küçültülür
const KENAR = 3; // kırpma payı (px)
const PI = Math.PI;
/** Sayfa aynı iş parçacığını başkasıyla paylaşıyor olabilir: iş ne kadar sürdüyse en çok o kadar yer bırakılır */
let isBasi = 0;
const nefes = async () => {
  const sure = performance.now() - isBasi;
  await new Promise((r) => setTimeout(r, Math.min(100, sure)));
  isBasi = performance.now();
};

/** İfade: yüz.js'in eski (x_) ve yeni (y_) yüz anahtarlarının ikisine de yazar */
function ifade(set, v) {
  const w = set.yeniYuz ?? 0;
  for (const m of set.morphers) {
    const d = m.morphTargetDictionary, inf = m.morphTargetInfluences;
    for (const k in v) {
      const i = d['x_' + k], j = d['y_' + k];
      if (i !== undefined) inf[i] = v[k] * (j === undefined ? 1 : 1 - w);
      if (j !== undefined) inf[j] = v[k] * w;
    }
  }
}
/** Sevinç: çöker, iki kolu havada zıplar, yere yumuşak iner. Kayıttan değil elden: her giyside aynı okunur, başa dikişsiz döner */
function zipla(o, set, u) {
  const tepe = (m, g) => Math.exp(-(((u - m) / g) ** 2));
  const cok = 0.5 * tepe(0.04, 0.1) + 0.62 * tepe(0.72, 0.1) + 0.5 * tepe(1.04, 0.1); // dizlerin kırılması (radyan)
  const v = (u - 0.2) / 0.44, ucus = v > 0 && v < 1 ? 4 * v * (1 - v) : 0;
  const r = (ad, eks, a) => o.rot(ad, eks, a, set);
  const taban = () => Math.min(...['foot_l', 'foot_r', 'ball_l', 'ball_r'].map((ad) => set.root.getObjectByName(ad).matrixWorld.elements[13]));
  const yer = taban();
  const bacak = (y, uyluk, baldir, ayak) => (r('thigh_' + y, 'x', uyluk), r('calf_' + y, 'x', baldir), r('foot_' + y, 'x', ayak));
  for (const y of ['l', 'r']) bacak(y, -cok, cok * 2, -cok);
  // alçaktaki ayak durduğu yükseklikte kalır; havadayken bütün gövde yükselir, dizler arkaya kırılır
  set.model.position.y += yer - taban() + ucus * set.H * 0.11;
  for (const y of ['l', 'r']) {
    const x = y === 'l' ? 1 : -1, geri = ucus * (x > 0 ? 0.5 : 0.25);
    if (ucus) bacak(y, -ucus * 0.3, ucus * 0.6 + geri, ucus * 0.1);
    const kol = 2.2 + 0.3 * ucus - 0.45 * cok;
    r('clavicle_' + y, 'z', x * 0.3);
    r('upperarm_' + y, 'z', x * kol);
    r('lowerarm_' + y, 'z', x * (0.35 - 0.25 * ucus));
  }
  r('spine_02', 'x', 0.16 * cok - 0.06 * ucus);
  r('head', 'x', 0.05 * cok - 0.16 * ucus);
  set.model.updateMatrixWorld(true);
  ifade(set, { mouthSmileLeft: 0.85, mouthSmileRight: 0.85, cheekSquintLeft: 0.5, cheekSquintRight: 0.5, browInnerUp: 0.45, jawOpen: 0.16 });
}
/** "Tüh": omuzlar düşer, baş eğilir ve ağır ağır iki yana sallanır; dudak uçları hafif aşağıda */
function uzul(o, set, u) {
  const r = (ad, eks, a) => o.rot(ad, eks, a, set);
  const iki = Math.sin(2 * PI * u);
  // şapkanın siperi yüzü örtmesin
  const egim = Object.values(set.parts).some((p) => p.kat === 'sapka' && p.obj.visible && !/bere|ponpon|ressam/.test(p.id)) ? 0.3 : 1;
  r('spine_03', 'x', 0.08);
  r('neck_01', 'x', 0.13 * egim);
  r('head', 'x', 0.12 * egim);
  r('head', 'y', 0.2 * iki);
  r('head', 'z', 0.07);
  for (const y of ['l', 'r']) {
    const x = y === 'l' ? 1 : -1;
    r('clavicle_' + y, 'z', -x * 0.05);
    r('clavicle_' + y, 'y', -x * 0.08);
  }
  set.model.updateMatrixWorld(true);
  ifade(set, { mouthSmileLeft: -0.1, mouthSmileRight: -0.1, cheekSquintLeft: 0, cheekSquintRight: 0, browInnerUp: 0.7, eyeBlinkLeft: 0.24, eyeBlinkRight: 0.24 });
}
/** El ele ve sarılırken sıcak bir gülümseme */
const gulumse = (_o, set) => ifade(set, { mouthSmileLeft: 0.6, mouthSmileRight: 0.6, cheekSquintLeft: 0.3, cheekSquintRight: 0.3 });

// ---- kitabın çift pulları (public/kavanoz3d/pul.js): el ele, boştaki ellerde mağaza poşeti ya da patlamış mısır ----
const YUMRUK = { index: [62, 78, 40, 0], middle: [66, 80, 42, 0], ring: [68, 80, 42, 0], pinky: [70, 78, 40, 0], thumb: [[0.62, 0.42, 0.66], [0.72, -0.35, 0.6], 24] };
const KAVRA = { index: [20, 38, 26, 4], middle: [20, 40, 27, 1], ring: [20, 40, 27, -2], pinky: [20, 38, 26, -5], thumb: [[0.42, 0.72, 0.55], [0.7, 0.3, 0.6], 10] };
/** Kemiği, çocuğu verilen dünya yönüne bakacak kadar çevirir */
function bak(o, b, c, yon) {
  const { Vector3: V, Quaternion: Q } = o.THREE, yer = (k) => new V().setFromMatrixPosition(k.matrixWorld);
  const q = new Q().setFromUnitVectors(yer(c).sub(yer(b)).normalize(), yon.normalize()), p = b.parent.getWorldQuaternion(new Q()).invert();
  b.quaternion.copy(p.multiply(q.multiply(b.getWorldQuaternion(new Q()))));
  b.updateMatrixWorld(true);
}
/** Elin parmak yönü F, avuç yönü N olacak biçimde çevrilir */
function elCevir(o, set, y, F, N) {
  const { Matrix4: M, Quaternion: Q, Vector3: V } = o.THREE, E = elEksen(set.root, y), el = set.root.getObjectByName('hand_' + y);
  const taban = (f, n) => { const a = f.clone().normalize(), b = n.clone().addScaledVector(a, -n.dot(a)).normalize(); return new M().makeBasis(a, b, new V().crossVectors(a, b)); };
  const q = new Q().setFromRotationMatrix(taban(F, N).multiply(taban(E.F, E.N).invert())), p = el.parent.getWorldQuaternion(new Q()).invert();
  el.quaternion.copy(p.multiply(q.multiply(el.getWorldQuaternion(new Q()))));
  el.updateMatrixWorld(true);
}
/** Ötekinden uzak (boşta) el: dünya x'inde dış yanda olan */
function disEl(o, set, oteki) {
  const x = (k) => k.matrixWorld.elements[12], sag = x(set.root) > x(oteki.root);
  return x(set.root.getObjectByName('hand_l')) > x(set.root.getObjectByName('hand_r')) === sag ? 'l' : 'r';
}
function tasi(o, set, _u, _k, oteki, sira, tur) {
  const { Vector3: V } = o.THREE, y = disEl(o, set, oteki), b = (n) => set.root.getObjectByName(`${n}_${y}`), dis = Math.sign(b('hand').matrixWorld.elements[12] - set.root.matrixWorld.elements[12]) || 1;
  const d = (x, yy, z) => new V(x * dis, yy, z), yer = (n) => new V().setFromMatrixPosition(b(n).matrixWorld);
  if (tur === 'poset') {
    bak(o, b('upperarm'), b('lowerarm'), d(0.34, -1, -0.02));
    bak(o, b('lowerarm'), b('hand'), d(0.2, -1, 0.2));
    elCevir(o, set, y, d(0.06, -1, 0.1), d(-1, 0, 0.12));
    gevsekEl(set.root, y, YUMRUK, 1);
  } else {
    bak(o, b('upperarm'), b('lowerarm'), d(0.2, -1, 0.1));
    bak(o, b('lowerarm'), b('hand'), d(-0.34, 0.46, 0.8));
    elCevir(o, set, y, d(-0.3, 0.3, 0.9), d(-0.95, 0, -0.25)); // avuç kovanın yanında, parmaklar önünden dolanır
    gevsekEl(set.root, y, KAVRA, 1);
  }
  set.model.updateMatrixWorld(true);
  const E = elEksen(set.root, y), or = yer('middle_01');
  const g = (set.pulEsya ??= tur === 'poset' ? poset(o.THREE, sira) : misirKovasi(o.THREE));
  if (!g.parent) o.scene.add(g);
  if (tur === 'poset') g.position.copy(or).addScaledVector(E.N, 0.022).addScaledVector(E.F, 0.016);
  else g.position.copy(or).addScaledVector(E.N, 0.082).addScaledVector(E.F, -0.012);
  g.rotation.set(0, tur === 'poset' ? dis * 0.5 : 0, tur === 'poset' ? 0 : -dis * 0.06);
  g.updateMatrixWorld(true);
  if (sira === 1) elTutus(o, oteki, set);
  gulumse(o, set);
}
/** Kolu, bileği T noktasına getirecek kadar büker; dirsek bugünkü yönünde kalır */
function kolUzat(o, set, y, T) {
  const { Vector3: V } = o.THREE, b = (n) => set.root.getObjectByName(`${n}_${y}`), yer = (n) => new V().setFromMatrixPosition(b(n).matrixWorld);
  const S = yer('upperarm'), E = yer('lowerarm'), u = E.distanceTo(S), v = yer('hand').distanceTo(E), e = T.clone().sub(S), d = Math.min(e.length(), (u + v) * 0.995);
  e.normalize();
  const k = Math.max(-1, Math.min(1, (u * u + d * d - v * v) / (2 * u * d))), yan = E.sub(S);
  yan.addScaledVector(e, -yan.dot(e)).normalize();
  bak(o, b('upperarm'), b('lowerarm'), e.clone().multiplyScalar(k).addScaledVector(yan, Math.sqrt(1 - k * k)));
  bak(o, b('lowerarm'), b('hand'), T.clone().sub(yer('lowerarm')));
}
/** İçteki iki el avuç avuca gelir, parmaklar birbirine dolanır */
const TUTUS = { index: [34, 42, 26, 2], middle: [38, 44, 28, 0], ring: [42, 46, 28, -1], pinky: [46, 46, 28, -2], thumb: [[0.5, 0.6, 0.6], [0.72, 0.1, 0.6], 14] };
function elTutus(o, A, B) {
  const { Vector3: V } = o.THREE, iki = [[A, B], [B, A]].map(([set, ot]) => ({ set, y: disEl(o, set, ot) === 'l' ? 'r' : 'l', yon: Math.sign(ot.root.matrixWorld.elements[12] - set.root.matrixWorld.elements[12]) || 1 }));
  const yer = (k, n) => new V().setFromMatrixPosition(k.set.root.getObjectByName(`${n}_${k.y}`).matrixWorld);
  const C = yer(iki[0], 'middle_01').add(yer(iki[1], 'middle_01')).multiplyScalar(0.5);
  for (const [i, k] of iki.entries()) {
    const F = new V(k.yon * 0.22, -1, i ? 0.34 : 0.1).normalize(), N = new V(k.yon, 0.22, i ? 0.12 : -0.12).normalize(), el = yer(k, 'middle_01').distanceTo(yer(k, 'hand'));
    for (let t = 0; t < 2; t++) { // bilek dönünce parmak kökü kayar: ikinci tur yerine oturtur
      kolUzat(o, k.set, k.y, t ? yer(k, 'hand').add(C).addScaledVector(N, -0.019).sub(yer(k, 'middle_01')) : C.clone().addScaledVector(F, -el).addScaledVector(N, -0.019));
      elCevir(o, k.set, k.y, F, N);
    }
    gevsekEl(k.set.root, k.y, TUTUS, 1);
    k.set.model.updateMatrixWorld(true);
  }
}

/**
 * n kare, aralarında `adim` adım; `isin`: ilk kareden önceki adım sayısı. en: karenin genişliği (m), ust: kişinin boyuna göre
 * görünen yükseklik. boy: kişinin karedeki boyu (px). ek(o, set, u, k): her adımdan sonra üstüne eklenen hareket.
 */
export const TARIF = {
  Dur: { n: 2, adim: 20, isin: 30, fps: 1.2, boy: 470, yaw: 0.35, en: 1.5, ust: 1.25, durus: { kadin: 'belde', erkek: 'onde' } },
  Sev: { n: 8, adim: 3, isin: 30, fps: 8, boy: 420, yaw: 0.25, en: 2.3, ust: 1.55, durus: { kadin: 'rahat', erkek: 'rahat' }, cantasiz: true, ek: zipla },
  Tuh: { n: 6, adim: 5, isin: 30, fps: 4, boy: 420, yaw: 0.25, en: 1.5, ust: 1.25, ek: uzul },
  yan: { n: 1, adim: 1, isin: 40, fps: 1, boy: 620, yaw: -0.3, en: 2, ust: 1.25, ek: gulumse },
  // Yalnız istenince çekilir (hikâye setine girmez)
  avm: { n: 1, adim: 1, isin: 40, fps: 1, boy: 760, yaw: -0.22, en: 2.3, ust: 1.25, cantasiz: true, istege: true, ek: (o, s, u, k, q, i) => tasi(o, s, u, k, q, i, 'poset') },
  salon: { n: 1, adim: 1, isin: 40, fps: 1, boy: 900, yaw: -0.12, en: 2.1, ust: 1.25, cantasiz: true, istege: true, ek: (o, s, u, k, q, i) => tasi(o, s, u, k, q, i, 'misir') },
  sar: { n: 8, adim: 6, isin: 26, fps: 8, boy: 620, yaw: 0, en: 1.7, ust: 1.25, dans: 'yavas', ek: gulumse },
};

/** Göz kırpma anına denk gelen karede gözler açık çıksın */
function gozAc(set) {
  for (const m of set.morphers) {
    const d = m.morphTargetDictionary, inf = m.morphTargetInfluences;
    for (const k of ['x_eyeBlinkLeft', 'x_eyeBlinkRight', 'y_eyeBlinkLeft', 'y_eyeBlinkRight']) if (d[k] !== undefined && inf[d[k]] > 0.25) inf[d[k]] = 0.12;
  }
}

/** Dolu piksellerin kutusu; boşsa null */
function kutuBul(px, w, h) {
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0, i = 3; y < h; y++)
    for (let x = 0; x < w; x++, i += 4)
      if (px[i] > 24) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        y1 = y;
      }
  return x1 < 0 ? null : { x0, x1, y0, y1 };
}
/** Ayakların ortası: gövdenin en alttaki %7'sinde dolu aralığın ortası */
function ayakOrta(px, w, k) {
  let a = w, b = 0;
  for (let y = Math.round(k.y1 - (k.y1 - k.y0) * 0.07); y <= k.y1; y++)
    for (let x = k.x0; x <= k.x1; x++)
      if (px[(y * w + x) * 4 + 3] > 60) {
        if (x < a) a = x;
        if (x > b) b = x;
      }
  return (a + b) / 2;
}
const tuval = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};
let webp = null;
const webpVar = () => (webp ??= tuval(2, 2).toDataURL('image/webp').startsWith('data:image/webp'));
/** webp yazamayan tarayıcıda (Safari) PNG: dosya büyümesin diye kare biraz küçük, renk basamağı az (gözle seçilmez) */
const kucuk = () => (webpVar() ? 1 : 0.7);
function resimYaz(c, g, kalite) {
  if (webpVar()) return c.toDataURL('image/webp', kalite);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i++) p[i] = (p[i] & 0xf8) | (p[i] >> 5);
  g.putImageData(d, 0, 0);
  return c.toDataURL('image/png');
}

/** Bir pozun kareleri. kisi.oran: duran hâlinin (saç ve şapka dahil) karedeki boyu / modelin boyu; yoksa ilk kareden ölçülür */
async function cek(o, t, kisiler, kisi) {
  const { THREE, renderer, camera } = o;
  const cift = kisiler.length > 1;
  for (const k of kisiler) o.durus(k.set, t.durus?.[k.set.man.beden] ?? null, TOHUM);
  // Kollar havadayken çanta elde kalmaz (dansta da gizlenir)
  const canta = t.cantasiz ? kisiler.flatMap((k) => Object.values(k.set.parts).filter((p) => p.kat === 'canta' && p.obj.visible)) : [];
  for (const p of canta) p.obj.visible = false;
  await o.dans(null);
  if (t.dans) await o.dans(t.dans);

  const H = Math.max(...kisiler.map((k) => k.set.H));
  const gor = H * t.ust;
  const h = Math.round(t.boy * KESKIN * t.ust), w = Math.round((h * t.en) / gor);
  const uzak = H * 2.9, x = cift ? o.orta : 0, bak = gor / 2 - H * 0.07;
  const ben = kisiler[0].set, es = kisiler[1]?.set;
  const yon = () => Math.atan2(es.model.position.x - ben.model.position.x, es.model.position.z - ben.model.position.z);
  const tuvaller = [];
  let olcek = kisi?.oran ? (t.boy * kucuk()) / (H * kisi.oran * (h / gor)) : 0;
  let K = null, ayak = null, yaw = t.yaw, yon0 = null, s = 0;
  const yuru = (k, u) => {
    o.adim(s++ * ADIM, ADIM, yaw);
    // Dansta çift kendi ekseninde ağır ağır döner: kare dizisi başa dönünce sıçramasın diye dönüş geri alınır
    if (cift && t.dans) {
      if (yon0 !== null) yaw -= Math.atan2(Math.sin(yon() - yon0), Math.cos(yon() - yon0));
    }
    for (const [i, q] of kisiler.entries()) {
      t.ek?.(o, q.set, u, k, kisiler[1 - i]?.set, i);
      gozAc(q.set);
    }
  };
  for (let i = 0; i < t.isin; i++) {
    yuru(0, 0);
    if (i % 8 === 7) await nefes();
  }
  if (cift && t.dans) yon0 = yon();
  for (let k = 0; k < t.n; k++) {
    if (k) for (let i = 0; i < t.adim; i++) yuru(k, (k - 1 + (i + 1) / t.adim) / t.n);
    await nefes();
    // çizim ve okuma aynı görevde: tuval içeriği görev bitince silinir
    renderer.setSize(w, h, false);
    camera.clearViewOffset();
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(gor / 2 / uzak));
    camera.aspect = w / h;
    camera.position.set(x, bak + H * 0.06, uzak);
    camera.lookAt(x, bak, 0);
    camera.updateProjectionMatrix();
    renderer.render(o.scene, camera);
    if (!olcek) {
      const c = tuval(w, h), g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(renderer.domElement, 0, 0);
      const b = kutuBul(g.getImageData(0, 0, w, h).data, w, h);
      c.width = 0;
      if (!b) throw new Error('kare boş');
      olcek = (t.boy * kucuk()) / (b.y1 - b.y0 + 1);
      if (kisi) kisi.oran = (b.y1 - b.y0 + 1) / (H * (h / gor));
    }
    const c = tuval(w * olcek, h * olcek), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(renderer.domElement, 0, 0, c.width, c.height);
    const px = g.getImageData(0, 0, c.width, c.height).data, b = kutuBul(px, c.width, c.height);
    if (!b) throw new Error('kare boş');
    ayak ??= { x: ayakOrta(px, c.width, b), y: b.y1 + 1 };
    K = K ? { x0: Math.min(K.x0, b.x0), x1: Math.max(K.x1, b.x1), y0: Math.min(K.y0, b.y0), y1: Math.max(K.y1, b.y1) } : b;
    tuvaller.push(c);
    await nefes();
  }
  for (const p of canta) p.obj.visible = true;
  for (const { set } of kisiler)
    if (set.pulEsya) {
      set.pulEsya.removeFromParent();
      set.pulEsya.birak();
      set.pulEsya = null;
    }
  // Bütün kareler aynı yerden kırpılır
  const X = Math.max(0, K.x0 - KENAR), Y = Math.max(0, K.y0 - KENAR);
  const en = Math.min(tuvaller[0].width, K.x1 + 1 + KENAR) - X, boy = Math.min(tuvaller[0].height, K.y1 + 1 + KENAR) - Y;
  const son = tuval(en, boy), sg = son.getContext('2d'), kare = [];
  for (const c of tuvaller) {
    sg.clearRect(0, 0, en, boy);
    sg.drawImage(c, -X, -Y);
    kare.push(resimYaz(son, sg, 0.8));
    c.width = c.height = 0;
    await nefes();
  }
  son.width = son.height = 0;
  const yuvar = (v) => Math.round(v * 10) / 10;
  return { kare, cx: yuvar(ayak.x - X), ayak: yuvar(ayak.y - Y), boy: yuvar(t.boy * kucuk()), fps: t.fps };
}

/**
 * ben, es: AvatarData ya da null (null olanın pozu ve çift pozları çıkmaz). istenen: yalnız bu pozlar. her(ad, poz): poz
 * bittikçe. kapat: iş bitince çizim bağlamı bırakılır (sayfa yalnız bunun için açıldıysa).
 */
export async function pozlariCek(o, { ben = null, es = null, istenen = null, her = null, kapat = false } = {}) {
  if (!ben && !es) return {};
  const { renderer, camera, mekan } = o;
  const gerek = (ad) => (istenen ? istenen.includes(ad) : !TARIF[ad]?.istege);
  const eski = { fov: camera.fov, pr: renderer.getPixelRatio(), zemin: o.gorsel.zemin.visible };
  const set = {};
  const koy = (ad, poz) => {
    set[ad] = poz;
    her?.(ad, poz);
  };
  o.duraklat(true);
  isBasi = performance.now();
  let B = null, S = null;
  try {
    B = ben && (await o.giydir(ben));
    S = es && (await o.giydir(es, !!ben));
    // Saydam zemin: mekân, yer gölgeleri ve mendil çizilmez
    mekan.gizle(true);
    renderer.setPixelRatio(1);
    o.golge.visible = o.gorsel.zemin.visible = false;
    if (o.cift.golge) o.cift.golge.visible = false;
    const mendil = o.mendil();
    if (mendil) mendil.visible = false;
    for (const [on, kisi] of [['b', B], ['s', S]]) {
      if (!kisi) continue;
      o.kadro(kisi);
      for (const ad of ['Dur', 'Sev', 'Tuh']) if (gerek(on + ad)) koy(on + ad, await cek(o, TARIF[ad], [kisi], kisi));
    }
    if (B && S) {
      o.kadro(B, S);
      for (const ad of ['yan', 'sar', 'avm', 'salon']) if (gerek(ad)) koy(ad, await cek(o, TARIF[ad], [B, S], null));
    }
    return set;
  } finally {
    if (kapat) {
      renderer.dispose();
      renderer.forceContextLoss();
    } else {
      if (B) o.kadro(B, S);
      await o.dans(null).catch(() => {});
      mekan.gizle(false);
      o.gorsel.zemin.visible = eski.zemin;
      renderer.setPixelRatio(eski.pr);
      camera.fov = eski.fov;
      o.geriBoyutla();
      o.duraklat(false);
    }
  }
}

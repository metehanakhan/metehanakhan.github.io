// Hohla 3D avatar görüntüleyicisi: MakeHuman tabanlı karakter, yüz kaydırıcıları, gardırop, dans.
// Uygulama bu sayfayı web'de iframe, Android'de WebView olarak açar ve ayarları mesajla gönderir.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mekanKur, DOLAP_X } from './mekan.js';
import { canliKur, gozHazirla, kaydiOnar, donguyuDondur } from './canli.js';
import { gorselKur, desen, uvMetre } from './gorsel.js';
import { KADIN, hazirla, giysiPayi } from './sac3d.js';
import { bakimliSac, bakimliSacKur, bakimliKadinKur, bakimliSakal, bakimliSakalKur, sakalBoya, telliKas, telliKasKur, kasBoya, telliKirpik, telliKirpikKur } from './bakim.js';
import { deriBoya } from './tel.js';
import { hatEkle } from './hat.js';
import { cizimGozluk, gozlukKur, GOZLUK_TASIYICI } from './gozluk.js';
import { uclar, yuzOku, yuzEkle, gozKur, gozRengi, yuzBoya, oranVek, basEkle } from './yuz.js';
import { tamOrtu } from './kil.js';
import { ciftDansKur } from './ciftdans.js';
import { gevsekEl, GEVSEK, kolBosluk, govdeOlc, elDisari } from './parmak.js';
import { kenetKur, kenetYeri, kenetBos } from './kenet.js';
import { bedenKur, parcaUydur, klipUydur, adimOrani } from './beden.js';
import { topukGeri, topukUygula, yereBas, AYAK_MALZEME } from './topuk.js';
import { cantaKur, cantaKare, cantaOlc } from './canta.js';
import { ortuOku, ortuBirles, etekAlti, altiOturt, altiBirak, ustuSok, etekBirles, yakaOturt, sarkYama, etekIci } from './ortu.js';

const SURUM = '72';
const q = new URLSearchParams(location.search);
const V3 = THREE.Vector3;
const Q = THREE.Quaternion;

// ---------------- sahne ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: q.has('cek') });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 60);
scene.add(new THREE.HemisphereLight('#FFF4E6', '#3D3438', 1.15));
const key = new THREE.DirectionalLight('#FFF1DF', 2.1);
key.position.set(-3, 5, 6);
scene.add(key);
const rimA = new THREE.DirectionalLight('#FFB45E', 1.6);
rimA.position.set(4, 3, -4);
scene.add(rimA);
const rimB = new THREE.DirectionalLight('#F0E9EE', 0.6); // mor ışık koltuk altında ve paça arkasında leke gibi duruyordu
rimB.position.set(-4, 2, -3);
scene.add(rimB);
// Yer gölgesi: ayağın altında koyu, dışa doğru pürüzsüz solan (eskiden iç içe beş halkaydı, kenarları görünüyordu)
function yerGolgesi() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(0,0,0,0.62)');
  r.addColorStop(0.32, 'rgba(0,0,0,0.42)');
  r.addColorStop(0.66, 'rgba(0,0,0,0.13)');
  r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.72), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  // mekân halısının (0.006) ve ışık halkasının üstünde kalsın
  m.position.set(0, 0.0095, 0.04);
  m.renderOrder = -1;
  scene.add(m);
  return m;
}
const golge = yerGolgesi();
const gorsel = gorselKur({ renderer, scene, key, sorgu: q });

// Mekân (arka plan sahnesi): uygulama seçer; test sayfasında ?mekan=oda|teras|sahne
const mekan = mekanKur(THREE, scene, renderer);
mekan.sec(q.get('mekan') || 'sade', q.get('b') === 'erkek' ? 'erkek' : 'kadin');
if (q.get('vakit')) mekan.vakit?.(q.get('vakit'));
let ortamAd = '';
/** Avatarın üstündeki yansımalar mekâna ve vakte uyar */
function ortamGuncelle() {
  const a = `${mekan.ad}|${mekan.vakitAd ?? ''}`;
  if (a === ortamAd) return;
  ortamAd = a;
  gorsel.ortam(mekan.ad, mekan.vakitAd);
}
ortamGuncelle();

const draco = new DRACOLoader().setDecoderPath('./vendor/draco/');
const loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
const texLoader = new THREE.TextureLoader();

// Gölgelendiricileri çizimden önce, arka planda derle (yoksa ilk karede ve her yeni saçta ekran donar).
// Gizli nesneler derlemeye girmesin diye kısa süre görünür yapılır; derleme çizim yapmaz, ekrana yansımaz.
async function onDerle(o) {
  if (!renderer.compileAsync) return;
  const gizli = [];
  o.traverse((c) => {
    if (!c.visible) {
      gizli.push(c);
      c.visible = true;
    }
  });
  try {
    const p = renderer.compileAsync(o, camera, scene);
    for (const c of gizli) c.visible = false;
    // sayfa görünmezken (arka plandaki sekme/uygulama) derleme hiç bitmeyebilir: en çok 1.5 sn bekle
    await Promise.race([p, new Promise((r) => setTimeout(r, 1500))]);
  } catch {
    for (const c of gizli) c.visible = false;
  }
}

// ---------------- iletişim ----------------
function post(type, extra = {}) {
  const msg = { source: 'hohla-avatar', type, ...extra };
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg));
  else if (window.parent && window.parent !== window) window.parent.postMessage(msg, '*');
}
// Çizim bağlamı kaybı (iPhone arka plandan dönüş, bellek darlığı): çoğu zaman tarayıcı geri verir ve three.js
// kendisi toparlar. 2 sn içinde gelmezse sahne boş kalırdı: uygulamaya haber verilir, görüntüleyici baştan yüklenir.
let baglamYok = false;
const baglamBak = () =>
  setTimeout(() => {
    if (baglamYok && !document.hidden) post('baglam');
  }, 2000);
renderer.domElement.addEventListener('webglcontextlost', () => {
  baglamYok = true;
  baglamBak();
});
renderer.domElement.addEventListener('webglcontextrestored', () => {
  baglamYok = false;
});
document.addEventListener('visibilitychange', () => {
  if (baglamYok && !document.hidden) baglamBak();
});
const bar = document.getElementById('bar');
const yuk = document.getElementById('yuk');

// ---------------- varlık seti ----------------
const sets = {};
function loadSet(beden, kim = '') {
  const ad = beden + kim;
  if (sets[ad]) return sets[ad];
  sets[ad] = (async () => {
    const man = await fetch(`avatar_${beden}.json?v=${SURUM}`).then((r) => r.json());
    // gardıroptan kalkan parça (kaldirilan.json) kayıtta kalmışsa yerine geçenin dosyası yüklenir
    const kalk = (await fetch(`kaldirilan.json?v=${SURUM}`).then((r) => r.json()).catch(() => ({})))[beden] ?? {};
    for (const p of man.parcalar) {
      const y = man.parcalar.find((x) => x.kat === p.kat && x.id === kalk[`${p.kat}:${p.id}`]);
      if (y) Object.assign(p, { ...y, id: p.id, ad: p.ad });
    }
    const yz = yuzOku(beden, SURUM), ort = ortuOku(beden, SURUM);
    const gltf = await loader.loadAsync(`avatar_${beden}.glb?v=${SURUM}`, (e) => {
      if (e.total && !kim) bar.style.width = `${Math.round((e.loaded / e.total) * 100)}%`;
    });
    man.ortu = await ort; // giysilerin örttüğü ten (ortu.js)
    return prepare(man, gltf.scene, await yz);
  })();
  // İnemeyen beden bellekte "hatalı" kalmasın: sonraki ayarda yeniden denenir
  sets[ad].catch(() => delete sets[ad]);
  return sets[ad];
}

const meshesOf = (o) => {
  const out = [];
  o.traverse((c) => c.isMesh && out.push(c));
  return out;
};

// Maskeler dosyada üç 8 bitlik parça (_ortu0-2): sıkıştırma 0-255'i bozmadan taşır. Yüklerken tek 24 bitlik değere birleştirilir.
function birlestir(geo, ad) {
  const a0 = geo.attributes[ad + '0'];
  if (!a0) return;
  const a1 = geo.attributes[ad + '1'];
  const a2 = geo.attributes[ad + '2'];
  const n = a0.count;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = Math.round(a0.getX(i)) | (Math.round(a1.getX(i)) << 8) | (Math.round(a2.getX(i)) << 16);
  geo.setAttribute(ad, new THREE.BufferAttribute(out, 1));
  for (let k = 0; k < 3; k++) geo.deleteAttribute(ad + k);
}

function prepare(man, root, yz) {
  bedenKur(man.beden, root); // kadın: boy ve oranlar (kıyafetler ve kemikler birlikte)
  const model = new THREE.Group();
  model.add(root);
  const parts = {};
  const morphers = [];
  const coverables = []; // beden: giyilen kıyafetin altı silinir (_ortu)
  const hatCoverables = []; // saç: şapkanın altı ve tepeden taşan kısmı silinir (_sapka)
  const icMats = []; // beden ve iç katman: giyilen kıyafetin altında 4-5 mm içe çekilir (_ic)
  const bone = (n) => root.getObjectByName(n);
  const byName = (n) => root.getObjectByName(n);

  const hairLike = (k) => k === 'sac' || k === 'sakal' || k === 'biyik' || k === 'kas' || k === 'kirpik' || k === 'gozluk';
  const setup = (obj, kat) => {
    const extra = [];
    // Ombre aralığı saçın tamamından (kahkül nakledilmiş saç birden çok parçadan oluşur)
    let sacBB = null;
    if (kat === 'sac') {
      sacBB = new THREE.Box3();
      for (const mm of meshesOf(obj)) {
        mm.geometry.computeBoundingBox();
        sacBB.union(mm.geometry.boundingBox);
      }
    }
    for (const m of meshesOf(obj)) {
      m.frustumCulled = false;
      if (m.morphTargetDictionary) {
        hatEkle(m, man.beden);
        morphers.push(m);
      }
      for (const ek of ['', 'v', 'w', 'x']) {
        birlestir(m.geometry, '_ortu' + ek);
        birlestir(m.geometry, '_ic' + ek);
      }
      const at = m.geometry.attributes;
      const ortulur = !!(at._ortu || at._ortuv || at._ortuw || at._ortux);
      // örtülü üçgenleri gizlenenler: beden ve üstündeki giysinin tamamen örttüğü iç katman kıyafetler
      if (ortulur || at._sapka) {
        m.userData.idx0 = m.geometry.index.array.slice();
        if (ortulur) coverables.push(m);
        if (at._sapka) hatCoverables.push(m);
      }
      if (obj.name === 'takim__smokin') { // smokinin paçası bileği açıkta bırakıyordu: aşağı uzar
        const y = m.geometry.attributes.position, uc = etekUcu(obj), pay = Math.max(0, uc - 0.128);
        if (m === meshesOf(obj)[0]) obj.userData.pay = [uc, pay];
        const [u0, p0] = obj.userData.pay;
        for (let i = 0; i < y.count; i++) if (y.getY(i) < 0.45) y.setY(i, y.getY(i) - p0 * THREE.MathUtils.smoothstep(0.45 - y.getY(i), 0, 0.45 - u0));
        m.geometry.boundingBox = null;
      }
      if (man.beden === 'erkek' && /^alt__(sort|bermuda)$/.test(obj.name)) { // şortun yanında havada sallanan ince zincir çizilmez
        const k = parcacik(m), ix = Array.from(m.geometry.index.array);
        m.geometry.setIndex(ix.filter((_, i) => { const v = ix[i - (i % 3)]; return k.say[v] > 200 || k.ust[v] > 1.1; }));
        if (m.userData.idx0) m.userData.idx0 = m.geometry.index.array.slice();
      }
      const mats = [].concat(m.material);
      for (const mt of mats) {
        mt.needsUpdate = true;
        const kumas = !['beden', 'goz', 'sac', 'sakal', 'biyik', 'kas', 'kirpik', 'gozluk', 'kabuk'].includes(kat);
        // Kumaş mat olur: paketlerdeki parlak (metalik) ayarlar gömleği deri gibi gösteriyordu
        if (kumas && mt.isMeshStandardMaterial) {
          mt.metalness = 0;
          mt.roughness = Math.max(mt.roughness ?? 1, kat === 'ayakkabi' ? 0.55 : 0.82);
        }
        const icVar = !!(at._ic || at._icv || at._icw || at._icx);
        if (icVar || kumas) {
          const u = yamala(mt, { derinlik: icVar ? (kat === 'beden' ? 0.005 : 0.011) : 0, ic: kumas });
          if (icVar) {
            icMats.push(u);
            (m.userData.icU ??= []).push(u);
          }
        }
        // Kesik (alfa) kenarlar kenar yumuşatmayla pürüzsüz
        if (kat !== 'beden' && kat !== 'goz') {
          mt.alphaToCoverage = true;
          tamOrtu(mt);
        }
        if (['ust', 'alt', 'elbise', 'takim'].includes(kat)) mt.userData.astar = true; // dantelin deliği astarla dolar: altındaki ten örtülü, arkası görünürdü
        // Üst üste binen yüzeylerde dış katman öne çıksın (titreşme olmasın)
        if (['ust', 'elbise', 'takim'].includes(kat)) {
          mt.polygonOffset = true;
          mt.polygonOffsetFactor = -1;
          mt.polygonOffsetUnits = -2;
        } else if (kat === 'beden') {
          mt.polygonOffset = true;
          mt.polygonOffsetFactor = 1;
          mt.polygonOffsetUnits = 2;
        }
        if (kat === 'goz') {
          mt.transparent = true;
          mt.depthWrite = false;
          m.renderOrder = 2;
        } else if ((kat === 'sakal' || kat === 'biyik') && at._kat) {
          // Kendi sakallarımız: katmanlı tüy. İçten dışa sırayla çizilir (aynı ağ içinde dizin sırası)
          mt.transparent = true;
          mt.depthWrite = true;
          mt.alphaTest = 0.02;
          mt.alphaToCoverage = false;
          mt.blending = THREE.NormalBlending;
          mt.side = THREE.FrontSide;
          mt.roughness = 0.85;
          mt.metalness = 0;
          mt.polygonOffset = true;
          mt.polygonOffsetFactor = -1;
          mt.polygonOffsetUnits = -2;
          m.renderOrder = 1;
          sakalYamala(mt);
        } else if (kat === 'kabuk' || (kat === 'sakal' && at._kenar)) {
          // Saç kabuğu: saçın altındaki deriyi saç rengine boyar; saç çizgisinde yumuşak solar
          mt.transparent = true;
          mt.depthWrite = false;
          mt.alphaTest = 0;
          mt.alphaToCoverage = false;
          mt.blending = THREE.NormalBlending;
          mt.side = THREE.FrontSide;
          mt.polygonOffset = true;
          mt.polygonOffsetFactor = -1;
          mt.polygonOffsetUnits = -2;
          m.renderOrder = 0;
          kabukYamala(mt, m, kat === 'sakal');
        } else if (hairLike(kat)) {
          // 1. geçiş opak çekirdek, 2. geçiş yumuşak saydam kenar. Çekirdek derinlik yazmalı: glTF'de
          // saydam (BLEND) gelen malzemede kapalı geliyor, beden sonradan saçın üstüne çiziliyordu
          mt.transparent = false;
          mt.depthWrite = true;
          mt.alphaTest = 0.5;
          mt.side = THREE.DoubleSide;
          const katmanli = kat === 'sac' && !!m.geometry.attributes._kat;
          if (katmanli) {
            mt.roughness = 0.72;
            mt.metalness = 0;
            mt.side = THREE.FrontSide;
            mt.alphaTest = 0.5;
            mt.alphaToCoverage = true;
          }
          if (kat === 'sac') {
            if (!m.userData.ombre) {
              const bb = sacBB;
              m.userData.ombre = { uUcRenk: { value: new THREE.Color() }, uOmbre: { value: 0 }, uKonum: { value: 0.5 }, uYumusak: { value: 0.3 }, uUst: { value: bb.max.y }, uAlt: { value: bb.min.y } };
            }
            ombreYamala(mt, m.userData.ombre, katmanli);
          }
          if (katmanli) continue;
          const soft = mt.clone();
          if (kat === 'sac') ombreYamala(soft, m.userData.ombre);
          soft.alphaTest = 0;
          soft.alphaToCoverage = false;
          soft.blending = THREE.NormalBlending;
          soft.transparent = true;
          soft.depthWrite = false;
          const c = m.isSkinnedMesh ? new THREE.SkinnedMesh(m.geometry, soft) : new THREE.Mesh(m.geometry, soft);
          if (m.isSkinnedMesh) c.bind(m.skeleton, m.bindMatrix);
          c.morphTargetInfluences = m.morphTargetInfluences;
          c.morphTargetDictionary = m.morphTargetDictionary;
          c.position.copy(m.position);
          c.quaternion.copy(m.quaternion);
          c.scale.copy(m.scale);
          c.renderOrder = 1;
          c.frustumCulled = false;
          extra.push([m, c, soft]);
        } else {
          mt.transparent = false;
          mt.depthWrite = true;
          mt.alphaTest = kat === 'beden' ? 0 : 0.5;
          mt.side = kat === 'beden' ? THREE.FrontSide : THREE.DoubleSide;
        }
      }
    }
    for (const [m, c, soft] of extra) {
      m.parent.add(c);
      m.userData.soft = soft;
      m.userData.softMesh = c;
    }
    isiklandir(obj, kat);
  };

  const body = byName('beden');
  setup(body, 'beden');
  const eyes = byName('gozler');
  yuzEkle(meshesOf(body)[0], yz, man.beden);
  for (const m of meshesOf(eyes)) gozKur(m, yz.goz, man.beden), gozHazirla(m); // bakış: gözler kendi merkezinde döner
  setup(eyes, 'goz');
  for (const p of man.parcalar) {
    const o = byName(p.mesh);
    if (!o) continue;
    setup(o, p.kat);
    parts[p.mesh] = { ...p, obj: o };
    o.visible = false;
    for (const m of meshesOf(o)) if (m.userData.softMesh) m.userData.softMesh.visible = false;
  }

  // Kollar: A duruşundan doğal duruşa
  root.updateMatrixWorld(true);
  const rest = new Map();
  const names = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r'];
  const B = {};
  for (const n of names) B[n] = bone(n);
  const aim = (b, child, dir) => {
    if (!b || !child) return;
    const a = new V3().setFromMatrixPosition(b.matrixWorld);
    const c = new V3().setFromMatrixPosition(child.matrixWorld);
    rotWorld(b, new Q().setFromUnitVectors(c.sub(a).normalize(), dir.normalize()));
  };
  // Duruş değiştirilince buradan yeniden kurulur (bkz. durusDegis)
  const ham = [];
  root.traverse((o) => o.isBone && ham.push({ o, q: o.quaternion.clone(), p: o.position.clone() }));
  if (!q.has('ham')) {
    const d = durusSec(man.beden, q.get('durus'));
    if (d === 'eski') {
      aim(B.upperarm_l, B.lowerarm_l, new V3(0.2, -1, 0.02));
      aim(B.upperarm_r, B.lowerarm_r, new V3(-0.2, -1, 0.02));
      aim(B.lowerarm_l, B.hand_l, new V3(0.08, -1, 0.18));
      aim(B.lowerarm_r, B.hand_r, new V3(-0.08, -1, 0.18));
    } else durusUygula(root, B, d);
  }
  for (const n of names) if (B[n]) rest.set(n, { q: B[n].quaternion.clone(), p: B[n].position.clone() });

  const box = new THREE.Box3().setFromObject(body);
  const H = box.max.y - box.min.y;
  const headPos = new V3().setFromMatrixPosition(B.head.matrixWorld);
  // Yüz noktaları (gözlerin ortasından ölçülür): kamera bu noktalara yaklaşır
  const eb = new THREE.Box3().setFromObject(eyes);
  const e = eb.getCenter(new V3());
  const nok = {
    yuz: e.clone().add(new V3(0, -0.035, 0)),
    goz: e.clone().add(new V3(0, 0, 0.01)),
    kas: e.clone().add(new V3(0, 0.02, 0.015)),
    burun: e.clone().add(new V3(0, -0.035, 0.04)),
    agiz: e.clone().add(new V3(0, -0.073, 0.03)),
    cene: e.clone().add(new V3(0, -0.085, 0.0)),
    kulak: e.clone().add(new V3(-0.07, -0.03, -0.075)),
    sac: e.clone().add(new V3(0, 0.045, -0.04)),
    kafa: e.clone().add(new V3(0, 0.015, -0.03)),
  };
  // Yüzün ortası (saç çizgisi ile çene arası) başın kendi ölçüsünde: duruş başı nereye götürürse götürsün portre oradan çekilir
  const yuzOrta = e.clone().add(new V3(0, -0.01, 0));
  const portreYer = { nokta: B.head.worldToLocal(yuzOrta.clone()), z: yuzOrta.z };
  const set = { man, model, root, body, eyes, parts, morphers, coverables, hatCoverables, icMats, B, rest, H, headY: headPos.y, portreYer, nok, skinCache: {}, eyeCache: {}, setup, sacYuk: {}, dansK: 0 };
  parmakKavra(set, 0);
  set.ham = ham;
  set.durusAd = DURUS_VARSAYILAN[man.beden];
  set.canli = canliKur(set, Math.random());
  return set;
}

// Kumaş türü: parçanın adına göre örgü, dimi, yün, deri... (yoksa düz dokuma)
const KUMAS_TUR = [
  [/^deripantolon/, 'deri', { tuy: 0, puruz: 0.44, kare: 0.024, kabarti: 0.2 }],
  [/^esofman/, 'orgu', { tuy: 0.7, puruz: 0.95, kare: 0.014, kabarti: 0.3 }],
  [/^pilimini/, 'yun', { tuy: 0.4, puruz: 0.88, kare: 0.02, kabarti: 0.4 }],
  [/^satenmidi/, 'dokuma', { tuy: 0.3, puruz: 0.5, kare: 0.012, kabarti: 0.22 }],
  [/kazak|triko|hirka|orgu|bogazli|bere/, 'orgu', { tuy: 0.9, puruz: 0.95, kare: 0.05 }],
  [/kot|kargo|ispanyol|duzkot|klasikkot/, 'dimi', { tuy: 0.25, puruz: 0.88, kare: 0.022 }],
  [/kaban|takim|kruvaze|smokin|kumas|chino|is$|fotr|klos/, 'yun', { tuy: 0.6, puruz: 0.9, kare: 0.03 }],
  [/deri|bot|loafer|klasik|topuklu|cizme/, 'deri', { tuy: 0, puruz: 0.42, kare: 0.05 }],
  [/krep/, 'dokuma', { tuy: 0.3, puruz: 0.76, kare: 0.012 }],
  [/saten|gece|kokteyl/, 'dokuma', { tuy: 0.2, puruz: 0.42, kare: 0.02 }],
];
// Yeni erkek ayakkabıları (scripts/dolap/ayakkabi_erkek.py): yüzey, malzeme adından gelir
// Yeni şapkalar (scripts/dolap/sapka.py) da aynı yoldan: sp-*
const SAPKA_TUR = [
  [/^sp-(orgu|pon)/, 'orgu', { tuy: 0.8, puruz: 0.95, kare: 0.045, kabarti: 0.45 }],
  [/^sp-kece/, 'yun', { tuy: 0.7, puruz: 0.96, kare: 0.035, kabarti: 0.3 }],
  [/^sp-pamuk/, 'dimi', { tuy: 0.2, puruz: 0.9, kare: 0.016, kabarti: 0.35 }],
  [/^(sp-dikis|sabit-kurdele)/, 'dokuma', { tuy: 0.15, puruz: 0.7, kare: 0.012, kabarti: 0.45 }],
];
const AYAK_TUR = [
  [/^ay-parlak/, 'deri', { tuy: 0, puruz: 0.33, kare: 0.03, kabarti: 0.1 }],
  [/^ay-suet/, 'yun', { tuy: 0.7, puruz: 0.95, kare: 0.012, kabarti: 0.35 }],
  [/^ay-file/, 'dokuma', { tuy: 0.2, puruz: 0.9, kare: 0.014, kabarti: 0.7 }],
  [/^ay-/, 'deri', { tuy: 0, puruz: 0.48, kare: 0.025, kabarti: 0.16 }],
  [/^sabit-kosele/, 'deri', { tuy: 0, puruz: 0.45, kare: 0.03, kabarti: 0.08 }],
  [/^sabit-taban/, 'yun', { tuy: 0, puruz: 0.78, kare: 0.02, kabarti: 0.08 }],
  [/^sabit-(bag|dikis|lastik)/, 'dokuma', { tuy: 0.2, puruz: 0.92, kare: 0.012, kabarti: 0.6 }],
];
// Kaşe kabanın iki renk iplikli dokusu: çapraz dimi üstüne açık ve koyu benekler (renk çarpanı)
let kaseDoku = null;
function kase() {
  if (kaseDoku) return kaseDoku;
  const n = 128, d = new Uint8Array(n * n * 4);
  let t = 7;
  const r = () => ((t = (t * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const b = r(), i = (y * n + x) * 4, v = (((x + y) >> 1) % 4 < 2 ? 200 : 190) + (b > 0.9 ? 16 : b < 0.14 ? -20 : (b - 0.5) * 16); // kolda uzayan doku çizgi çizgi görünmesin: kısık karşıtlık
    d[i] = v; d[i + 1] = v * 0.985; d[i + 2] = v * 0.96; d[i + 3] = 255;
  }
  kaseDoku = new THREE.DataTexture(d, n, n);
  kaseDoku.wrapS = kaseDoku.wrapT = THREE.RepeatWrapping;
  kaseDoku.repeat.set(1 / 0.16, 1 / 0.16);
  kaseDoku.colorSpace = THREE.SRGBColorSpace;
  kaseDoku.magFilter = THREE.LinearFilter;
  kaseDoku.minFilter = THREE.LinearMipmapLinearFilter;
  kaseDoku.generateMipmaps = true;
  kaseDoku.anisotropy = 4;
  kaseDoku.needsUpdate = true;
  return kaseDoku;
}
// Kot: çapraz dimi, boyuna kalın iplikler ve ağartılmış benekler (renk çarpanı); köşe rengindeki yıkamayla birlikte kumaşı gerçek gösterir
let kotDoku = null;
function kotRenk() {
  if (kotDoku) return kotDoku;
  const n = 256, d = new Uint8Array(n * n * 4), sut = new Float32Array(n), bu = new Float32Array(1024);
  let t = 11;
  const r = () => ((t = (t * 16807) % 2147483647) / 2147483647);
  for (let x = 0; x < n; x++) sut[x] = r() - 0.5;
  for (let i = 0; i < 1024; i++) bu[i] = r() - 0.5;
  const bulut = (x, y) => { // 32 karelik yumuşak bulut, kenarda birleşir
    const X = x / 8, Y = y / 8, a = Math.floor(X), b = Math.floor(Y), u = X - a, v = Y - b, g = (i, j) => bu[((j + 32) % 32) * 32 + ((i + 32) % 32)];
    return (g(a, b) * (1 - u) + g(a + 1, b) * u) * (1 - v) + (g(a, b + 1) * (1 - u) + g(a + 1, b + 1) * u) * v;
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4, dimi = (x + y) % 4 < 2 ? 14 : -20, kal = sut[x] * 34 * (0.6 + bulut(x * 3, y >> 2) * 1.6), v = 206 + dimi + kal + bulut(x, y) * 10 + (r() - 0.5) * 30;
    d[i] = Math.max(0, Math.min(255, v)); d[i + 1] = Math.max(0, Math.min(255, v * 1.0)); d[i + 2] = Math.max(0, Math.min(255, v * 0.93 + 16)); d[i + 3] = 255;
  }
  kotDoku = new THREE.DataTexture(d, n, n);
  kotDoku.wrapS = kotDoku.wrapT = THREE.RepeatWrapping;
  kotDoku.repeat.set(1 / 0.14, 1 / 0.14);
  kotDoku.colorSpace = THREE.SRGBColorSpace;
  kotDoku.magFilter = THREE.LinearFilter;
  kotDoku.minFilter = THREE.LinearMipmapLinearFilter;
  kotDoku.generateMipmaps = true;
  kotDoku.anisotropy = 4;
  kotDoku.needsUpdate = true;
  return kotDoku;
}
// Deri montun içindeki kazak ve metal parçalar derinin dokusunu almasın
const DERI_IC = [
  [/^sabit-ic/, 'dokuma', { tuy: 0.6, puruz: 0.95, kare: 0.014, kabarti: 0.7 }],
  [/^sabit-metal/, 'deri', { tuy: 0, puruz: 0.3, kare: 0.05, kabarti: 0.02 }],
  [/^deri$/, 'deri', { tuy: 0, puruz: 0.46, kare: 0.035, kabarti: 0.3 }],
];
function isiklandir(obj, kat) {
  for (const m of meshesOf(obj)) {
    const kumas = !['beden', 'goz', 'sac', 'sakal', 'biyik', 'kas', 'kirpik', 'gozluk', 'kabuk'].includes(kat);
    m.castShadow = kat !== 'goz' && kat !== 'kabuk' && kat !== 'kas' && kat !== 'kirpik';
    m.receiveShadow = kat !== 'goz' && kat !== 'kirpik';
    for (const mt of [].concat(m.material)) {
      if (!mt.isMeshStandardMaterial) continue;
      if (kat === 'beden') {
        mt.roughness = 0.56;
        const met = uvMetre(m.geometry);
        mt.normalMap = desen('ten', Math.max(4, Math.round(met / 0.03)));
        mt.normalScale.set(0.11, 0.11);
        gorsel.malzeme(mt, 'ten', { yansima: 0.62 });
      } else if (kat === 'goz') {
        mt.roughness = 0.16;
        gorsel.malzeme(mt, 'goz', { yansima: 0.5 });
      } else if (kat === 'sac' || kat === 'sakal' || kat === 'biyik') {
        mt.roughness = 0.62;
        gorsel.malzeme(mt, 'sac', { yansima: 0.35 });
        if (m.userData.soft) gorsel.malzeme(m.userData.soft, 'sac', { yansima: 0.35 });
      } else if (kumas) {
        const ad = obj.name.split('__')[1] ?? obj.name;
        const [, tur, k] = (kat === 'sapka' ? SAPKA_TUR : AYAK_TUR).find(([r]) => (kat === 'ayakkabi' || kat === 'sapka') && r.test(mt.name)) ?? DERI_IC.find(([r]) => /^(derimont|fermuarkazak)$/.test(ad) && r.test(mt.name)) ?? KUMAS_TUR.find(([r]) => r.test(ad)) ?? [0, kat === 'ayakkabi' ? 'deri' : 'dokuma', kat === 'ayakkabi' ? { tuy: 0, puruz: 0.5, kare: 0.05 } : { tuy: 0.35, puruz: 0.86, kare: 0.02 }];
        mt.roughness = k.puruz;
        if (ad === 'kasekaban' && mt.name === 'yun') mt.map = kase();
        if (mt.name === 'kot') mt.map = kotRenk();
        mt.normalMap = desen(tur, Math.max(2, Math.round(uvMetre(m.geometry) / k.kare)));
        mt.normalScale.setScalar(k.kabarti ?? (tur === 'yun' ? 0.95 : 0.55));
        const ay = kat === 'ayakkabi' && AYAK_MALZEME[mt.name.replace('sabit-', '')]; // yeni ayakkabılar: rugan, deri, taban...
        if (ay) (mt.roughness = ay[0]), mt.normalScale.set(ay[2], ay[2]);
        gorsel.malzeme(mt, 'kumas', { yansima: ay ? ay[1] : 0.6, tuy: ay ? 0 : k.tuy, kabart: ay ? 0.0035 * Math.min(1, ay[2] * 2) : 0.0035 });
      } else if (kat === 'kabuk') {
        gorsel.malzeme(mt, 'kumas', { yansima: 0.2 });
      } else if (kat === 'gozluk') {
        gorsel.malzeme(mt, 'kumas', { yansima: 1.2 });
        if (m.userData.soft) gorsel.malzeme(m.userData.soft, 'kumas', { yansima: 1.2 });
      }
    }
  }
}

// Malzeme yaması (ekran kartında):
//  - içe çekme: giyilen kıyafetin altında kalan köşeler normal boyunca birkaç mm içe (taşan ten/kumaş görünmesin)
//  - kumaşın içi: arka yüz gölgede kalır (etek ucu ve kol ağzından içi parlak görünüyordu)
function yamala(mt, { derinlik = 0, ic = false } = {}) {
  const u = { uIcMask: { value: 0 }, uIcMaskV: { value: 0 }, uIcMaskW: { value: 0 }, uIcMaskX: { value: 0 }, uInset: { value: derinlik } };
  const icVar = derinlik > 0;
  mt.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    if (icVar) {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
attribute float _ic;
attribute float _icv;
attribute float _icw;
attribute float _icx;
uniform int uIcMask;
uniform int uIcMaskV;
uniform int uIcMaskW;
uniform int uIcMaskX;
uniform float uInset;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
if (((int(_ic + 0.5) & uIcMask) | (int(_icv + 0.5) & uIcMaskV) | (int(_icw + 0.5) & uIcMaskW) | (int(_icx + 0.5) & uIcMaskX)) != 0) transformed -= normalize(objectNormal) * uInset;`);
    }
    if (ic) sh.vertexShader = sarkYama(sh.vertexShader); // etek ucu sarkar (ortu.js)
    if (ic) sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
if (!gl_FrontFacing) gl_FragColor.rgb *= mix(1.0, 0.42, smoothstep(0.15, 0.5, abs(dot(normalize(normal), normalize(vViewPosition))))); // siluetteki ince arka yüzler koyu nokta bırakmasın`);
  };
  mt.customProgramCacheKey = () => `hohla-${icVar ? 1 : 0}${ic ? 1 : 0}`;
  return u;
}

// Saçta kökten uca renk geçişi (ombre: belirgin, sombre: yumuşak). Yükseklik saçın kendi kemik-öncesi
// konumundan ölçülür: 0 = en üst (kök), 1 = en alt uç. Kapalıyken saç tek renk.
// Fade kesimlerde (manifest kabukFade [h, eğim, uzunluk]) yan ve ensede, saçın kesildiği eğik çizgiden
// aşağı kabuk kısa saç gibi görünür ve uzunluk boyunca deriye solar.
// sakal=true: kendi sakallarımız; yoğunluk 1 iken dolu ve koyu, düşük yoğunlukta seyrek tüy
function kabukYamala(mt, m, sakal = false) {
  const u = { uFade: { value: 0 }, uFadeH: { value: 0 }, uFadeE: { value: 0.3 }, uFadeU: { value: 0.04 } };
  m.userData.kabukFade = u;
  mt.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float _kenar;
attribute float _kok;
attribute float _yan;
attribute float _arka;
varying float vKenar;
varying float vKok;
varying float vYan;
varying float vArka;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vKenar = _kenar;
vKok = _kok;
vYan = _yan;
vArka = _arka;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uFade;
uniform float uFadeH;
uniform float uFadeE;
uniform float uFadeU;
varying float vKenar;
varying float vKok;
varying float vYan;
varying float vArka;`)
      .replace('#include <alphatest_fragment>', `${sakal
  ? 'diffuseColor.rgb *= 0.62; diffuseColor.a = clamp(diffuseColor.a * (0.45 + 1.7 * vKenar), 0.0, 1.0) * smoothstep(0.0, 0.3, vKenar);'
  : 'diffuseColor.a *= smoothstep(0.0, 1.0, vKenar) * 0.92;'}
float fCiz = vKok - (uFadeH - uFadeE * vArka);
diffuseColor.a *= mix(1.0, smoothstep(-uFadeU, -0.002, fCiz), uFade * clamp(vYan, 0.0, 1.0));
#include <alphatest_fragment>`);
  };
  mt.customProgramCacheKey = () => (sakal ? 'hohla-sakal' : 'hohla-kabuk');
}

// Sakal tüyü: doku A = telin yükseklik profili, RGB = tele özgü değer. Her katman profili kendi yüksekliğinde
// eşikler (kök kalın, uç ince); _kenar yoğunluğu hangi tellerin var olduğunu seçer (kenarda seyrelerek biter).
// En alttaki katman deriye hafif bir sakal gölgesi verir.
function sakalYamala(mt) {
  mt.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float _kat;
attribute float _kenar;
varying float vKat;
varying float vYog;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vKat = _kat;
vYog = _kenar;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying float vKat;
varying float vYog;`)
      .replace('#include <alphatest_fragment>', `{
  vec3 doku = diffuseColor.rgb / max(diffuse, vec3(0.001));
  float kim = clamp(doku.r, 0.0, 1.0);
  float boy = diffuseColor.a;
  float var1 = smoothstep(kim - 0.04, kim + 0.04, vYog) * step(0.01, boy);
  // dipte sakal gölgesi: kıl aralarından çıplak deri görünmesin (seyrek sakalda hafif)
  float a = vKat < 0.01 ? 0.42 * vYog * vYog : smoothstep(vKat * 0.9 - 0.07, vKat * 0.9 + 0.07, boy) * var1;
  diffuseColor.a = a;
  // kökte koyu, uca doğru açılan kıllar; tel başına ton farkı (düz siyah maske gibi durmasın)
  diffuseColor.rgb = min(diffuse * (vKat < 0.01 ? 0.9 : mix(0.8, 1.7, vKat) * (0.7 + 0.65 * kim)) + vec3(0.025, 0.018, 0.012) * vKat, vec3(1.0));
}
#include <alphatest_fragment>`);
  };
  mt.customProgramCacheKey = () => 'hohla-sakal-tuy';
}

function ombreYamala(mt, u, katmanli = false) {
  mt.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
varying float vOmbreY;`)
      .replace('#include <morphtarget_vertex>', `#include <morphtarget_vertex>
vOmbreY = transformed.y;`);
    if (katmanli) {
      // Katmanlı kabuk saç: her katman dokudaki tel yoğunluğunu kendi yüksekliğine göre eşikler
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
attribute float _kat;
attribute float _kenar;
varying float vKat;
varying float vYog;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
vKat = _kat;
vYog = _kenar;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
varying float vKat;
varying float vYog;`)
        .replace('#include <alphatest_fragment>', `{
  float yog = diffuseColor.a;
  // Saç çizgisi ve fade: yoğunluk tel deseniyle karşılaştırılır, kenarda teller seyrelerek biter (cetvel çizgisi olmaz)
  float kenar = smoothstep(yog * 0.85 - 0.08, yog * 0.85 + 0.08, vYog);
  float a = vKat < 0.01 ? kenar : smoothstep(vKat * 0.92 - 0.06, vKat * 0.92 + 0.06, yog) * kenar;
  diffuseColor.a = a;
  // dipte gölge, uçta ışık; tel yoğunluğu rengi de oynatır (doku seçilsin, plastik görünmesin)
  diffuseColor.rgb *= mix(0.42, 1.08, vKat) * (0.72 + 0.55 * yog);
}
#include <alphatest_fragment>`);
    }
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying float vOmbreY;
uniform vec3 uUcRenk;
uniform float uOmbre;
uniform float uKonum;
uniform float uYumusak;
uniform float uUst;
uniform float uAlt;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
if (uOmbre > 0.5) {
  float t = clamp((uUst - vOmbreY) / max(uUst - uAlt, 0.001), 0.0, 1.0);
  float f = smoothstep(uKonum - uYumusak * 0.5, uKonum + uYumusak * 0.5, t);
  // Uçta dokunun yalnızca parlaklığı (telleri) kullanılır, renk seçilen tondan gelir (doku kahverengi tonlu)
  vec3 doku = diffuseColor.rgb / max(diffuse, vec3(0.02));
  float l = dot(doku, vec3(0.299, 0.587, 0.114));
  vec3 uc = uUcRenk * clamp(0.22 + l * 1.5, 0.0, 1.35);
  diffuseColor.rgb = mix(diffuseColor.rgb, uc, f);
}`);
  };
  mt.customProgramCacheKey = () => (katmanli ? 'hohla-ombre-katman' : 'hohla-ombre');
}

// ---------------- dinlenme duruşu ----------------
// Kemikler model uzayında (yüz +z, karakterin solu +x) döndürülür. s: ağırlığın bindiği bacak (+1 sol, -1 sağ, 0 ikisi).
// Kollarda x "dışarı" demektir (sol kolda +x, sağda -x olarak çevrilir). el: elin gideceği nokta (kalça kemiğine göre).
const DURUSLAR = {
  kadin: {
    // zarafet (varsayılan): katalog duruşu. Ağırlık sağ bacakta, sol diz yumuşak ve hafif önde, ayaklar birbirine yakın;
    // omuzlar düşük, boyun uzun. Kollar eş değil: dirsekler belden hafif açık, sol el kalçanın önünde, sağ el yanda yumuşak
    zarafet: {
      s: -1, kalca: 0.05, egim: 0.076, don: 0.16, bel: [0.056, 0.06], gogus: -0.035, omuzGeri: 0.09, omuzDus: 0.1, boyun: 0.1, dik: 0.998, bas: [0.045, 0.13],
      ayak: { genis: -0.08, agirlik: [0.012, 0], serbest: [0.103, 0.135], ac: 0.2, topuk: 0.28, diz: 0.3 },
      kol: { ag: { ust: [0.25, -1, -0.17], alt: [-0.27, -1, 0.44], bilek: [0.02, -1, 0.26], avuc: [0.45, 0, -1] }, sb: { ust: [0.25, -1, -0.13], alt: [-0.7, -0.85, 0.95], bilek: [-0.62, -0.85, 0.42], avuc: [0.6, -0.5, -1] } },
      parmak: 1,
      el: 'kadin',
      avuc: [0.2, 0, -1],
    },
    // zarif: ağırlık sağ bacakta, sol diz içe bükük, sol ayak önde ve topuk kalkık; omuzlar gevşek
    zarif: {
      s: -1, kalca: 0.05, egim: 0.085, don: 0.14, bel: [0.065, 0.065], gogus: -0.055, omuzGeri: 0.1, omuzDus: 0.07, boyun: 0.09, dik: 0.997, bas: [0.08, 0.1],
      ayak: { genis: -0.072, agirlik: [0.02, 0], serbest: [0.02, 0.055], ac: 0.2, topuk: 0.12, diz: 0.0 },
      kol: { ag: { ust: [0.22, -1, -0.16], alt: [-0.16, -1, 0.34], bilek: [0.06, -1, 0.22], avuc: [0.4, 0, -1] }, sb: { ust: [0.22, -1, -0.08], alt: [-0.42, -1, 0.72], bilek: [-0.3, -1, 0.34], avuc: [0.55, -0.2, -1] } },
      parmak: 1,
      el: 'kadin',
      avuc: [0.08, 0, -1],
    },
    // rahat: ağırlık sol bacakta, daha hafif; kollar yanda serbest
    rahat: {
      s: 1, kalca: 0.05, egim: 0.08, don: 0.08, bel: [0.055, 0.055], gogus: -0.055, omuzGeri: 0.1, omuzDus: 0.07, boyun: 0.09, dik: 0.997, bas: [-0.06, -0.08],
      ayak: { genis: -0.066, agirlik: [0.01, 0], serbest: [0.02, 0.05], ac: 0.2, topuk: 0.12, diz: 0.0 },
      kol: { ag: { ust: [0.15, -1, -0.04], alt: [0.03, -1, 0.14], bilek: [0.0, -1, 0.13] }, sb: { ust: [0.15, -1, -0.01], alt: [0.03, -1, 0.22], bilek: [0.0, -1, 0.19] } },
      parmak: 1,
      el: 'kadin',
      avuc: [0.08, 0, -1],
    },
    // belde: ağırlık sağda, sağ el kalçada (dirsek dışarı), sol kol serbest
    belde: {
      s: -1, kalca: 0.05, egim: 0.085, don: 0.14, bel: [0.065, 0.065], gogus: -0.055, omuzGeri: 0.1, omuzDus: 0.07, boyun: 0.09, dik: 0.997, bas: [0.09, -0.1],
      ayak: { genis: -0.072, agirlik: [0.02, 0], serbest: [0.02, 0.055], ac: 0.2, topuk: 0.12, diz: 0.0 },
      kol: { ag: { el: [0.06, 0.12, 0.0], dirsek: [1, 0, -0.55], bilek: [0.1, -1, 0.6] }, sb: { ust: [0.15, -1, 0.0], alt: [0.03, -1, 0.23], bilek: [0.0, -1, 0.2] } },
      parmak: 1,
      el: 'kadin',
      avuc: [0.08, 0, -1],
    },
  },
  erkek: {
    // dik: ayaklar omuz genişliğinde, göğüs açık, omuzlar geride ama gevşek; kollar kendi ağırlığıyla sarkar,
    // dirsekler hafif kırık, avuç içleri bacağa dönük. İki yan bilerek birebir eş değil (ayna duruşu cansız durur).
    dik: {
      s: 1, kalca: 0.02, egim: 0.024, don: 0.06, bel: [0.015, 0.016], gogus: -0.05, omuzGeri: 0.07, omuzDus: 0.035, bas: [-0.01, -0.03],
      ayak: { genis: -0.066, agirlik: [0, 0], serbest: [-0.03, 0.045], ac: 0.26, topuk: 0.02, diz: 0.06 },
      kol: { ag: { ust: [0.12, -1, -0.09], alt: [0.0, -1, 0.26], bilek: [0.02, -1, 0.15] }, sb: { ust: [0.13, -1, -0.05], alt: [-0.03, -1, 0.36], bilek: [0.0, -1, 0.24], avuc: [0.2, 0, -1] } },
      parmak: 1,
      avuc: [0.05, 0, -1],
    },
    // rahat: ağırlık hafif sol bacakta, sağ ayak dışa açık, kollar serbest
    rahat: {
      s: 1, kalca: 0.035, egim: 0.04, don: 0.08, bel: [0.025, 0.025], gogus: -0.04, omuzGeri: 0.08, omuzDus: 0.03, bas: [-0.03, -0.1],
      ayak: { genis: -0.06, agirlik: [0, 0], serbest: [-0.04, 0.07], ac: 0.35, topuk: 0.06, diz: 0.1 },
      kol: { ag: { ust: [0.12, -1, -0.03], alt: [0.06, -1, 0.17], bilek: [0.01, -1, 0.16] }, sb: { ust: [0.12, -1, 0.03], alt: [0.06, -1, 0.26], bilek: [0.01, -1, 0.24] } },
      parmak: 1,
      avuc: [0.05, 0, -1],
    },
    // önde: eller kasığın önünde gevşekçe birleşir
    onde: {
      s: 0, kalca: 0, egim: 0, don: 0, bel: [0, 0], gogus: -0.06, omuzGeri: 0.08, omuzDus: 0.03, bas: [0, 0],
      ayak: { genis: -0.06, ac: 0.22 },
      kol: { ag: { el: [-0.11, -0.12, 0.19], dirsek: [1, 0, -0.15], bilek: [-0.35, -1, 0.25] }, sb: { el: [-0.07, -0.17, 0.17], dirsek: [1, 0, -0.15], bilek: [-0.35, -1, 0.25] } },
      parmak: 1,
    },
  },
};
// Kadında zarafet (22 Ara 2026: "kadın duruşu zarif olsun"; eski zarif seçenek olarak durur), erkekte dik. ?durus=eski eski kol duruşunu verir.
const DURUS_VARSAYILAN = { kadin: 'zarafet', erkek: 'dik' };
function durusSec(beden, ad) {
  const t = DURUSLAR[beden] || {};
  const a = ad && (ad === 'eski' || t[ad]) ? ad : DURUS_VARSAYILAN[beden] || 'eski';
  return a === 'eski' ? 'eski' : t[a];
}
// Seçilen duruş (bedene göre); yanındaki sevgili kendi varsayılanıyla durur
const durusIstek = { kadin: null, erkek: null };
/** Avatarın duruşunu değiştirir; eski duruştan yenisine yarım saniyede geçer (kareCanlandir set.gecis) */
function durusDegis(set, ad, tohum = Math.random()) {
  const b = set.man.beden;
  const id = ad && DURUSLAR[b]?.[ad] ? ad : DURUS_VARSAYILAN[b];
  if (set.durusAd === id || q.has('ham')) return;
  set.gecis = { t: 0, k: set.ham.map((h) => ({ o: h.o, q: h.o.quaternion.clone(), p: h.o.position.clone() })) };
  const m = set.model;
  const yaw = m.rotation.y;
  const x = m.position.x;
  m.rotation.y = 0;
  m.position.x = 0;
  for (const h of set.ham) {
    h.o.quaternion.copy(h.q);
    h.o.position.copy(h.p);
  }
  m.updateMatrixWorld(true);
  durusUygula(set.root, set.B, DURUSLAR[b][id]);
  for (const [n, r] of set.rest) {
    r.q.copy(set.B[n].quaternion);
    r.p.copy(set.B[n].position);
  }
  set.canli = canliKur(set, tohum);
  set.durusAd = id;
  set.el_l = set.el_r = set.cd = null;
  set.parmak = null;
  m.rotation.y = yaw;
  m.position.x = x;
  m.updateMatrixWorld(true);
}
function durusUygula(root, B, d) {
  const wp = (b) => new V3().setFromMatrixPosition(b.matrixWorld);
  const wq = (b) => b.getWorldQuaternion(new Q());
  const don = (b, eks, ang) => b && ang && rotWorld(b, new Q().setFromAxisAngle(eks, ang));
  const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
  const hedefe = (b, child, nokta) => {
    const a = wp(b);
    rotWorld(b, new Q().setFromUnitVectors(wp(child).sub(a).normalize(), nokta.clone().sub(a).normalize()));
  };
  const dogrult = (b, child, dir) => hedefe(b, child, wp(b).add(dir));
  const dunyaQ = (b, w) => {
    b.quaternion.copy(wq(b.parent).invert().multiply(w));
    b.updateMatrixWorld(true);
  };
  // iki kemikli zincir: üst kemik, alt kemik, uç; uç hedef noktaya, diz/dirsek "kutup" yönüne bakar
  const zincir = (u, a, uc, T, kutup) => {
    const H = wp(u);
    const la = H.distanceTo(wp(a));
    const lb = wp(a).distanceTo(wp(uc));
    const dir = T.clone().sub(H);
    const dd = Math.min(dir.length(), (la + lb) * 0.999);
    dir.normalize();
    const cos = Math.max(-1, Math.min(1, (la * la + dd * dd - lb * lb) / (2 * la * dd)));
    const sin = Math.sqrt(1 - cos * cos);
    const p = kutup.clone().sub(dir.clone().multiplyScalar(kutup.dot(dir))).normalize();
    const K = H.clone().add(dir.clone().multiplyScalar(la * cos)).add(p.multiplyScalar(la * sin));
    hedefe(u, a, K);
    hedefe(a, uc, H.clone().add(dir.multiplyScalar(dd)));
  };
  root.updateMatrixWorld(true);
  const s = d.s;
  // ayakların ilk yeri ve yönü (yere basan nokta korunur)
  const ayak = {};
  for (const y of ['l', 'r']) {
    const f = B['foot_' + y];
    const top = root.getObjectByName('ball_' + y);
    ayak[y] = { p: wp(f), q: wq(f), top, topY: top ? wp(top).y : null };
  }
  // kalça: ağırlık bacağına kayar, o taraf yükselir, serbest kalça öne döner
  const pel = B.pelvis;
  const pw = wp(pel).add(new V3(s * d.kalca, 0, 0));
  pel.position.copy(pel.parent.worldToLocal(pw));
  pel.updateMatrixWorld(true);
  don(pel, Z, s * d.egim);
  don(pel, Y, s * d.don);
  // bel ters yöne: omuzlar kalçanın tersine eğilir, göğüs öne bakar
  don(B.spine_01, Z, -s * d.bel[0]);
  don(B.spine_02, Z, -s * d.bel[1]);
  don(B.spine_02, Y, -s * d.don * 0.8);
  don(B.spine_03, X, d.gogus);
  // omuzlar geride ve gevşek
  don(B.clavicle_l, Y, d.omuzGeri);
  don(B.clavicle_r, Y, -d.omuzGeri);
  don(B.clavicle_l, Z, -d.omuzDus);
  don(B.clavicle_r, Z, d.omuzDus);
  // baş: kalça/omuz eğiminin bir kısmını toplar, üstüne hafif yana yatma ve dönüş
  don(B.neck_01, Z, s * (d.bel[0] + d.bel[1] - d.egim) * 0.6);
  // baş gövdenin üstüne gelir (öne uzamaz), bakış düz kalır
  don(B.neck_01, X, -(d.boyun || 0));
  don(B.head, X, (d.boyun || 0) - (d.boyun ? d.gogus : 0));
  don(B.head, Z, d.bas[0]);
  don(B.head, Y, d.bas[1]);
  // bacaklar: ayak hedefleri, sonra iki kemikli çözüm (yetişmezse kalça biraz iner)
  const A = d.ayak || {};
  const yanS = { l: 1, r: -1 };
  const hedef = {};
  for (const y of ['l', 'r']) {
    const agirlik = s ? yanS[y] === s : false;
    const serbest = s ? !agirlik : false;
    const o = (agirlik ? A.agirlik : serbest ? A.serbest : null) || [0, 0];
    hedef[y] = { T: ayak[y].p.clone().add(new V3(yanS[y] * ((A.genis || 0) - o[0]), 0, o[1])), serbest, agirlik };
  }
  // dik: bacaklar yetiştiği kadar doğrulur, dizler kırık durmaz
  let in_ = d.dik ? -0.05 : 0;
  for (const y of ['l', 'r']) {
    const H = wp(B['thigh_' + y]);
    const L = wp(B['thigh_' + y]).distanceTo(wp(B['calf_' + y])) + wp(B['calf_' + y]).distanceTo(wp(B['foot_' + y]));
    const fazla = H.distanceTo(hedef[y].T) - L * (d.dik || 0.997);
    if (fazla > in_) in_ = fazla;
  }
  if (in_) {
    pel.position.copy(pel.parent.worldToLocal(wp(pel).add(new V3(0, -in_, 0))));
    pel.updateMatrixWorld(true);
  }
  for (const y of ['l', 'r']) {
    const h = hedef[y];
    const th = B['thigh_' + y], ca = B['calf_' + y], ft = B['foot_' + y];
    const kutup = new V3(h.serbest ? -yanS[y] * (A.diz || 0) : 0, 0, 1);
    const yon = new Q().setFromAxisAngle(Y, yanS[y] * (A.ac || 0) * (h.agirlik ? 0.5 : 1));
    const topuk = h.serbest ? A.topuk || 0 : 0;
    const coz = () => {
      zincir(th, ca, ft, h.T, kutup);
      const w = yon.clone().multiply(ayak[y].q);
      dunyaQ(ft, topuk ? new Q().setFromAxisAngle(X, topuk).multiply(w) : w);
    };
    coz();
    // topuk kalkınca ayak ucu yere değsin
    if (ayak[y].top && topuk) {
      h.T.y += ayak[y].topY - wp(ayak[y].top).y;
      coz();
    }
  }
  // kollar
  for (const [y, k] of [['l', s === -1 ? 'sb' : 'ag'], ['r', s === -1 ? 'ag' : 'sb']]) {
    const kd = d.kol[k];
    const x = yanS[y];
    const ua = B['upperarm_' + y], la = B['lowerarm_' + y], el = B['hand_' + y];
    if (kd.el) {
      const T = wp(B['thigh_' + y]).add(new V3(x * kd.el[0], kd.el[1], kd.el[2]));
      zincir(ua, la, el, T, new V3(x * kd.dirsek[0], kd.dirsek[1], kd.dirsek[2]));
    } else {
      dogrult(ua, la, new V3(x * kd.ust[0], kd.ust[1], kd.ust[2]));
      dogrult(la, el, new V3(x * kd.alt[0], kd.alt[1], kd.alt[2]));
    }
    // bilek: el parmak yönüne (orta parmak kökü) çevrilir; kol açısından gelen yamukluk gider
    const orta = root.getObjectByName('middle_01_' + y);
    const bk = kd.bilek || [0, -1, 0.12];
    if (orta) dogrult(el, orta, new V3(x * bk[0], bk[1], bk[2]));
    // avuç: işaret→serçe kökü bu yöne bakacak kadar el kendi ekseninde döner (avuç içi bacağa dönük)
    const ib = root.getObjectByName('index_01_' + y);
    const pb = root.getObjectByName('pinky_01_' + y);
    if (orta && ib && pb && kd.avuc !== null && !kd.el) {
      // işaret parmağı önde, serçe arkada: avuç içi bacağa bakar. (2026-12-22'ye kadar erkekte bu yön tersti:
      // el bilekten 180° dönüyor, avuç içleri dışa bakıyordu.)
      const av = kd.avuc || d.avuc || [0.4, 0, -1];
      const fa = wp(orta).sub(wp(el)).normalize();
      const v = wp(pb).sub(wp(ib));
      const h = new V3(x * av[0], av[1], av[2]);
      v.sub(fa.clone().multiplyScalar(v.dot(fa))).normalize();
      h.sub(fa.clone().multiplyScalar(h.dot(fa))).normalize();
      const tam = new Q().setFromUnitVectors(v, h);
      // Dönmenin yarısı ön koldan (dirsek-bilek ekseninde): bilekte burulmuş bez gibi durmasın
      const on = wp(el).sub(wp(la)).normalize();
      const aci = 2 * Math.atan2(tam.x * on.x + tam.y * on.y + tam.z * on.z, tam.w);
      const w = wq(el);
      rotWorld(la, new Q().setFromAxisAngle(on, (aci > Math.PI ? aci - 2 * Math.PI : aci < -Math.PI ? aci + 2 * Math.PI : aci) * 0.5));
      dunyaQ(el, tam.multiply(w));
    }
  }
  // parmaklar gevşek: yan yana, serçeye doğru artan kıvrım, başparmak işaretin yanında (parmak.js)
  if (d.parmak) for (const y of ['l', 'r']) gevsekEl(root, y, GEVSEK[d.el || 'erkek'], d.parmak);
}

function rotWorld(b, q) {
  const pq = new Q();
  b.parent.getWorldQuaternion(pq);
  const wq = new Q();
  b.getWorldQuaternion(wq);
  b.quaternion.copy(pq.invert().multiply(q.multiply(wq)));
  b.updateMatrixWorld(true);
}

// ---------------- atkı (boyna takılan, örgü dokulu) ----------------
// Atkı (atki__*): uçları ve boyun turu, altındaki üstün GERÇEK yüzeyine oturur; kalın kabanda öne çıkar, ince
// tişörtte bedene yaklaşır. Hepsi bağlama duruşunda ölçülür, hareketi iskelet taşır.
function atkiOturt(set, obj, giyilen) {
  const imza = giyilen.join();
  if (obj.userData.atkiImza === imza) return;
  obj.userData.atkiImza = imza;
  const m = meshesOf(obj)[0], p = m.geometry.attributes.position, er = set.man.beden === 'erkek', ny = er ? 1.618 : 1.317, nz = er ? 0.018 : 0.004;
  const a = (m.userData.ham ??= p.array.slice()), YN = 90, y0 = ny - 0.86, DN = 24;
  const on = [new Float32Array(YN).fill(-1), new Float32Array(YN).fill(-1)], tur = new Float32Array(DN), ic = new Float32Array(DN).fill(9);
  const yb = (y) => Math.max(0, Math.min(YN - 1, Math.floor((y - y0) * 100))), ab = (x, z) => Math.floor(((Math.atan2(x, z) / (2 * Math.PI) + 1) % 1) * DN) % DN;
  const uc = (y) => y < ny - (er ? 0.105 : 0.09); // boyun turunun altı: yalnız uçlar
  const v = new V3();
  for (const o of [...giyilen.map((n) => set.parts[n].obj), set.body]) for (const g of meshesOf(o)) {
    const q = g.geometry.attributes.position, w = g.geometry.attributes.skinIndex, b = g.skeleton?.bones, bd = o === set.body;
    for (let i = 0; i < q.count; i++) {
      v.fromBufferAttribute(q, i);
      if (v.y > ny + 0.03 || (w && /arm|hand|thumb|index|middle|ring|pinky/.test(b[w.getX(i)]?.name ?? ''))) continue;
      if (v.z > 0.02 && Math.abs(v.x) < 0.14) {
        const t = v.z + 1.1 * v.x * v.x, k = yb(v.y);
        for (const s of [0, 1]) if ((s ? -v.x : v.x) > -0.02 && t > on[s][k]) on[s][k] = t;
      }
      if (!bd && v.y > ny - 0.045) tur[ab(v.x, v.z - nz)] = Math.max(tur[ab(v.x, v.z - nz)], Math.hypot(v.x, v.z - nz));
    }
  }
  const alt = [new Float32Array(YN).fill(9), new Float32Array(YN).fill(9)], X = (i) => a[i * 3], Y = (i) => a[i * 3 + 1], Z = (i) => a[i * 3 + 2];
  // glb'de boyun turu önce gelir ama sıkıştırma sırayı bozar: uç köşesi, uv.x'in değil yerin sonucudur
  for (let i = 0; i < p.count; i++) if (uc(Y(i))) { const s = X(i) > 0 ? 0 : 1, k = yb(Y(i)); alt[s][k] = Math.min(alt[s][k], Z(i) + 1.1 * X(i) * X(i)); } else { const k = ab(X(i), Z(i) - nz); ic[k] = Math.min(ic[k], Math.hypot(X(i), Z(i) - nz)); }
  const kay = [0, 1].map((s) => {
    const d = new Float32Array(YN); let z = -1, ilk = -1;
    for (let k = YN - 1; k >= 0; k--) { if (alt[s][k] > 8) continue; z = Math.max(on[s][k], z - 0.001); d[k] = z + 0.003 - alt[s][k]; if (ilk < 0) ilk = k; }
    for (let k = ilk + 1; k < YN; k++) d[k] = d[ilk];
    for (let k = 0, son = 0; k < YN; k++) if (alt[s][k] < 8) son = d[k]; else if (k < ilk) d[k] = son || d[yb(ny - 0.4)];
    return d.map((_, k) => { let t = 0, n = 0; for (let e = -4; e <= 4; e++) if (d[k + e] !== undefined) (t += d[k + e]), n++; return t / n; });
  });
  const it = tur.map((r, k) => Math.max(0, Math.min(0.03, r + 0.002 - ic[k]))), yum = it.map((_, k) => Math.max(it[k] * 0.8, (it[(k + DN - 1) % DN] + it[k] * 2 + it[(k + 1) % DN]) / 4));
  for (let i = 0; i < p.count; i++) {
    let x = X(i), y = Y(i), z = Z(i);
    const f = (y - y0) * 100 - 0.5, k = Math.max(0, Math.min(YN - 2, Math.floor(f))), t = Math.max(0, Math.min(1, f - k)), s = x > 0 ? 0 : 1;
    const h = kay[s][k] * (1 - t) + kay[s][k + 1] * t, aci = (((Math.atan2(x, z - nz) / (2 * Math.PI)) + 1) % 1) * DN - 0.5, k0 = Math.floor(aci + DN) % DN, u = aci - Math.floor(aci), g = yum[k0] * (1 - u) + yum[(k0 + 1) % DN] * u, r = Math.hypot(x, z - nz) || 1;
    const c = THREE.MathUtils.smoothstep(y, ny - (er ? 0.125 : 0.108), ny - (er ? 0.085 : 0.072)); // 1 = boyun turu
    if (er) p.setXYZ(i, x + (x / r) * g * c, y, z + h * (1 - c) + ((z - nz) / r) * g * c);
    else { // boyun turu alçak ve toplu durur: çene ve saç rahat kalır, uzun saç üstünden ya da içinden doğal iner
      const u2 = Math.max(0, y - ny + 0.02), i0 = Math.min(r, ic[k0] + 0.01), R2 = r + g * c, R3 = R2 - 0.3 * Math.max(0, R2 - i0 - g - 0.02) * c, y2 = u2 ? ny - 0.02 + u2 * (1 - 0.38 * Math.min(1, u2 / 0.05)) : y;
      p.setXYZ(i, (x / r) * R3, y2, z + h * (1 - c) + ((z - nz) / r) * (R3 - r));
    }
  }
  p.needsUpdate = true;
}

// ---------------- saçlar: ayrı dosyalardan, istendiğinde ----------------
// Her saç kendi küçük dosyasında (iskeletiyle). Yüklenince ana iskelete bağlanır: dans ve yüz ayarlarını izler.
// Giysi ilk inince bir kez: etek ucu tek parça olur, yeni parçaların yakası boyna oturur (ortu.js)
// Dolaptan kalkan parça yerine geçenin dosyasını yükler (kaldirilan.json) ama kendi kimliğini taşır: işlem dosyanın kimliğine göre yapılır
const asilId = (p) => p.mesh.split('__')[1];
function giysiOturt(set, p, o) {
  const er = set.man.beden === 'erkek', ms = meshesOf(o).filter((m) => m.isSkinnedMesh), id = asilId(p), pac = p.kat === 'takim' || id === 'kruvaze';
  for (const m of ms) if (!pac) etekBirles(m, er ? 0.86 : 0.74, p.kat === 'ust' && etekUcu(o) > (er ? 0.7 : 0.6) ? 0.3 : 0.18, p.kat === 'elbise' ? 0.35 : 0, p.kat === 'ust'); // kısa cekette uç neredeyse yatay kalır
  if (p.kat === 'elbise') for (const m of ms) m.userData.icPay = 0.05;
  if (p.ten && id !== 'krepmidi') yakaOturt(ms, meshesOf(set.body)[0], er ? 1.618 : 1.317); // krep elbisenin yakası dosyasında oturtuldu
  // ceketin içindeki kazak yakanın açığında yerinde durur, ceketin altında 1 cm içeri çekilir: göğüste koyu nokta olarak dışarı çıkmasın
  if (p.ten && id !== 'derimont') for (const m of ms) if (/^sabit-ic/.test(m.material?.name ?? '')) {
    const q = m.geometry.attributes.position, n = m.geometry.attributes.normal, ny = er ? 1.618 : 1.317, y1 = THREE.MathUtils.smoothstep;
    for (let i = 0; i < q.count; i++) {
      const k = 0.01 * y1(Math.abs(q.getX(i)), er ? 0.065 : 0.05, er ? 0.1 : 0.085) * (1 - y1(q.getY(i), ny - 0.13, ny - 0.07));
      if (k) q.setXYZ(i, q.getX(i) - n.getX(i) * k, q.getY(i) - n.getY(i) * k, q.getZ(i) - n.getZ(i) * k);
    }
    q.needsUpdate = true;
    // ceketin tamamen örttüğü sırt ve yanlar hiç çizilmez: dikişlerin arasından koyu nokta nokta görünüyordu
    const ix = m.geometry.index.array, K = [], gizli = (i) => q.getY(i) < ny - 0.07 && (Math.abs(q.getX(i)) > 0.125 || q.getZ(i) < (er ? -0.03 : -0.02));
    for (let t = 0; t < ix.length; t += 3) if (!(gizli(ix[t]) && gizli(ix[t + 1]) && gizli(ix[t + 2]))) K.push(ix[t], ix[t + 1], ix[t + 2]);
    m.geometry.setIndex(K);
  }
}
function sacYukle(set, mesh) {
  if (mesh) (set.kullanim ??= {})[mesh] = performance.now();
  if (!mesh || set.parts[mesh]) return Promise.resolve();
  if (set.sacYuk[mesh]) return set.sacYuk[mesh];
  const p = set.man.parcalar.find((x) => x.mesh === mesh);
  if (!p) return Promise.resolve();
  // Saç, sakal ve bıyık cihazda kurulur, dosyası inmez
  if (bakimliSac(set.man.beden, mesh)) {
    const kab = meshesOf(Object.values(set.parts).find((x) => x.kat === 'kabuk').obj)[0];
    const o = new THREE.Group();
    o.name = mesh;
    kab.geometry.computeBoundingBox();
    const ombre = { uUcRenk: { value: new THREE.Color() }, uOmbre: { value: 0 }, uKonum: { value: 0.5 }, uYumusak: { value: 0.3 }, uUst: { value: kab.geometry.boundingBox.max.y + 0.02 }, uAlt: { value: kab.geometry.boundingBox.max.y - (set.man.beden === 'erkek' ? 0.13 : 0.42) } };
    const kilMt = (mt) => gorsel.malzeme(mt, 'kil', { yansima: 0.12 });
    const er = set.man.beden === 'erkek', kb = er ? null : KADIN[mesh], bd = meshesOf(set.body)[0], sayi = er ? [6500, 9000, 13000] : [1700, 2600, 3600];
    ombre.uOran = { value: set.yeniYuz ?? 0 }; // yeni yüzün dolgun kafatası (yuz.js ORAN)
    ombre.uOranB = { value: oranVek(set.man.beden) };
    const h = hazirla(kab, bd, sayi[gorsel.durum.kalite], 5 + mesh.length * 17, null, er, kb?.percem, kb?.ayrim ?? null);
    o.add(er ? bakimliSacKur(mesh, kab, h, { ombre, isiklandir: kilMt }) : bakimliKadinKur(mesh, bd, kab, h, { ombre, isiklandir: kilMt }));
    o.visible = false;
    kab.parent.add(o);
    set.parts[mesh] = { ...p, obj: o, ayri: true };
    bellekTemizle(set);
    const c = ayariOf(set);
    if (c) gorunum(set, c);
    return Promise.resolve();
  }
  if (bakimliSakal(mesh)) {
    const b = meshesOf(set.body)[0];
    const o = new THREE.Group();
    o.name = mesh;
    const k = bakimliSakalKur(b, mesh, (mt) => gorsel.malzeme(mt, 'kil', { yansima: 0.12 }));
    o.add(k);
    o.visible = false;
    b.parent.add(o);
    set.parts[mesh] = { ...p, obj: o, ayri: true };
    bellekTemizle(set);
    const c = ayariOf(set);
    if (c) gorunum(set, c);
    return Promise.resolve();
  }
  if (p.kat === 'canta') {
    // çanta dosyasızdır: seçilince kodla kurulur (canta.js)
    const o = cantaKur(p.id, p.renk, gorsel.malzeme);
    if (!o) return Promise.resolve();
    o.visible = false;
    set.model.add(o);
    return (set.sacYuk[mesh] = onDerle(o).catch(() => {}).then(() => {
      set.parts[mesh] = { ...p, obj: o, ayri: true };
      const c = ayariOf(set);
      if (c) gorunum(set, c);
    }));
  }
  if (!p.dosya) return Promise.resolve();
  const url = p.dosya + '?v=' + SURUM;
  // bağlantı yarıda kesilirse bir kez daha dene
  set.sacYuk[mesh] = loader
    .loadAsync(url)
    .catch(() => new Promise((r) => setTimeout(r, 600)).then(() => loader.loadAsync(url)))
    .then((gltf) => {
      const o = gltf.scene.getObjectByName(cizimGozluk(mesh) ? GOZLUK_TASIYICI : mesh);
      if (!o) throw new Error('saç bulunamadı: ' + mesh);
      const kok = set.root.getObjectByName('iskelet') || set.root;
      for (const m of meshesOf(o)) {
        if (!m.isSkinnedMesh) continue;
        const sk = m.skeleton;
        const kemik = sk.bones.map((b) => set.root.getObjectByName(b.name) || b);
        m.bind(new THREE.Skeleton(kemik, sk.boneInverses), m.bindMatrix);
      }
      const cam = cizimGozluk(mesh) && gozlukKur(o, mesh, set.man.beden); // çerçevesi burada çizilen gözlük
      if (p.ten) for (const m of meshesOf(o)) m.userData.yakaKendi = 1;
      parcaUydur(set.man.beden, o);
      // yere değen bol paça: ayakkabının burnu kumaşı deliyordu, paçanın önü ayak sırtına kalkar
      if (asilId(p) === 'kumasbolpaca') for (const m of meshesOf(o)) {
        const q = m.geometry.attributes.position;
        for (let i = 0; i < q.count; i++) { const y = q.getY(i), k = THREE.MathUtils.smoothstep(0.42 - y, 0, 0.4), z = THREE.MathUtils.smoothstep(q.getZ(i), -0.06, 0.09); if (k) q.setY(i, y + k * (0.01 + 0.032 * z)); }
      }
      // dar paçanın arkası topuklunun arkasına 1,6 cm pay bırakır: ayakkabı paçayı arkadan deliyordu
      if (/^(kotyuksek|deripantolon)$/.test(asilId(p))) for (const m of meshesOf(o)) {
        const q = m.geometry.attributes.position;
        let zo = 0, zn = 0;
        for (let i = 0; i < q.count; i++) if (q.getY(i) < 0.14) (zo += q.getZ(i)), zn++;
        for (let i = 0; i < q.count; i++) { const k = THREE.MathUtils.smoothstep(-q.getY(i), -0.24, -0.09) * THREE.MathUtils.smoothstep(zo / (zn || 1) - q.getZ(i), -0.01, 0.035); if (k) q.setZ(i, q.getZ(i) - 0.016 * k); }
      }
      // pileli kısa eteğin iç şortu: bacak kalkınca kumaşı deliyordu; eteğin içindeki beden zaten çizilmez (etekIci)
      if (asilId(p) === 'pilimini') for (const m of meshesOf(o)) {
        const u = parcacik(m).ust, ix = m.geometry.index.array, K = [];
        for (let t = 0; t < ix.length; t += 3) if (!(u[ix[t]] > 0.7 && u[ix[t]] < 0.8)) K.push(ix[t], ix[t + 1], ix[t + 2]);
        m.geometry.setIndex(K);
      }
      if (['ust', 'elbise', 'takim'].includes(p.kat) || (p.kat === 'alt' && /etek|puantiye|klos|desenliuzun|pili|satenmidi/.test(asilId(p)))) giysiOturt(set, p, o);
      kok.add(o);
      if (p.kat === 'sapka' || p.kat === 'gozluk') for (const m of meshesOf(o)) basEkle(m, set.man.beden); // yeni yüzün dolgun kafatasına otursun
      set.setup(o, p.kat);
      if (cam) cam(o);
      o.visible = false;
      for (const m of meshesOf(o)) if (m.userData.softMesh) m.userData.softMesh.visible = false;
      return onDerle(o).then(() => o);
    })
    .then((o) => {
      set.parts[mesh] = { ...p, obj: o, ayri: true };
      bellekTemizle(set);
      // yüz ayarları ve şapka bastırması bu saça da işlesin
      const c = ayariOf(set);
      if (c) {
        gorunum(set, c);
        applyMorphs(c, set);
      }
    })
    .catch((e) => {
      delete set.sacYuk[mesh];
      post('hata', { mesaj: String(e) });
    });
  return set.sacYuk[mesh];
}
// Bellek: ayrı dosyadan inen ve şu an giyilmeyen parçalardan en çok AYRI_SINIR tanesi tutulur; en eski
// kullanılanlar atılır (geometri, malzeme, doku). Telefonda gardırobu uzun gezince bellek dolup kasmasın/çökmesin.
const AYRI_SINIR = 24;
/** Kaş da kıllardan kurulur (ilk seçilişinde); dosyadaki şerit gizli kalır */
function kasTelli(set, mesh) {
  const p = set.parts[mesh];
  if (!p || p.telli || !(telliKas(set.man.beden, mesh) || telliKirpik(mesh))) return;
  const b = meshesOf(set.body)[0], o = new THREE.Group();
  o.name = mesh;
  o.add((telliKirpik(mesh) ? telliKirpikKur : telliKasKur)(b, set.man.beden, mesh, (mt) => gorsel.malzeme(mt, 'kil', { yansima: 0.12 })));
  p.obj.visible = false;
  for (const m of meshesOf(p.obj)) if (m.userData.softMesh) m.userData.softMesh.visible = false;
  b.parent.add(o);
  set.parts[mesh] = { ...p, obj: o, telli: true };
}
function bellekTemizle(set) {
  const c = ayariOf(set);
  const giyili = new Set(c ? seciliMeshler(set, c) : []);
  // önizleme sırasında bekleyenler de korunur (çekilmeden atılmasın); üst/alt önizlemesindeki ilk eş parça da
  for (const q of onizKuyruk) {
    if (q.kat === 'kombin') for (const m of seciliMeshler(set, { giysi: q.veri })) giyili.add(m);
    else if (c && set === cur && ['ust', 'alt', 'tam'].includes(q.kat)) for (const m of seciliMeshler(set, varyant(c, q.kat, q.id))) giyili.add(m);
    else giyili.add(sacMesh(set, q.id, q.kat));
  }
  const adaylar = Object.entries(set.parts)
    .filter(([n, p]) => p.ayri && !giyili.has(n) && !p.obj.visible)
    .sort((a, b) => (set.kullanim?.[a[0]] ?? 0) - (set.kullanim?.[b[0]] ?? 0));
  for (let i = 0; i < adaylar.length - AYRI_SINIR; i++) bosalt(set, adaylar[i][0]);
}
function bosalt(set, mesh) {
  const p = set.parts[mesh];
  if (!p) return;
  const ms = meshesOf(p.obj);
  const disla = (arr, f) => {
    for (let i = arr.length - 1; i >= 0; i--) if (f(arr[i])) arr.splice(i, 1);
  };
  disla(set.morphers, (m) => ms.includes(m));
  disla(set.hatCoverables, (m) => ms.includes(m));
  disla(set.coverables, (m) => ms.includes(m));
  const uler = new Set(ms.flatMap((m) => m.userData.icU ?? []));
  disla(set.icMats, (u) => uler.has(u));
  const dokular = new Set();
  for (const m of ms) {
    const ekler = [m, m.userData.softMesh].filter(Boolean);
    for (const x of ekler) {
      for (const mt of [].concat(x.material)) {
        for (const v of Object.values(mt)) if (v && v.isTexture) dokular.add(v);
        mt.dispose();
      }
    }
    m.userData.softMesh?.parent?.remove(m.userData.softMesh);
    m.geometry.dispose();
  }
  for (const t of dokular) t.dispose();
  p.obj.parent?.remove(p.obj);
  delete set.parts[mesh];
  delete set.sacYuk[mesh];
}
const sacMesh = (set, id, kat = 'sac') => {
  const k = kat === 'tam' ? (set.man.beden === 'kadin' ? 'elbise' : 'takim') : kat;
  return set.man.parcalar.find((x) => x.kat === k && x.id === id)?.mesh;
};
/** Takım tek parça gibi seçilir ama üst ve alttan kurulur (manifestte `cift`: [kimlik, renk]; renk yoksa seçilen renk) */
const takimAc = (man, g) => {
  const t = g?.tam && man.parcalar.find((p) => p.cift && p.id === (g.tam.id ?? g.tam));
  if (!t) return g;
  const renk = g.tam.renk ?? t.renk, sec = ([id, r]) => ({ id, renk: r ?? renk });
  return { ...g, tam: null, ust: sec(t.cift.ust), alt: sec(t.cift.alt) };
};
/** Bu ayarda giyilen ve dosyası ayrı olan her parça (saç, sakal, bıyık, kıyafetler) */
function seciliMeshler(set, c) {
  const out = [];
  for (const k of ['sac', 'sakal', 'biyik']) if (c[k]) out.push(sacMesh(set, c[k], k));
  const g = takimAc(set.man, c.giysi ?? {});
  const kats = g.tam ? ['tam', 'ayakkabi', 'sapka', 'gozluk', 'canta', 'atki'] : ['ust', 'alt', 'ayakkabi', 'sapka', 'gozluk', 'canta', 'atki'];
  for (const k of kats) if (g[k]) out.push(sacMesh(set, g[k].id ?? g[k], k));
  return out.filter(Boolean);
}

// ---------------- ayarları uygula ----------------
let cur = null; // etkin set
let cfg = null;
let expr = { mouthSmileLeft: 0.22, mouthSmileRight: 0.22 };
let dokuHazir = Promise.resolve();
let gorundu = false; // ilk ayar uygulanıp avatar belirdi mi
let ilkIstek = false; // uygulamadan ayar geldi mi
// Ayarlar sırayla: arka arkaya iki ayar gelince (açılışta taslak geri yüklenirken olur) geç biten eskisi
// yenisinin üstüne yazmasın; önizlemeler de son ayar oturmadan çekilmesin
let applyNo = 0;
let applySoz = Promise.resolve();
async function ayarOtursun() {
  let s;
  do {
    s = applySoz;
    await s;
  } while (s !== applySoz);
}
// Sevgilinin avatarı ("İkimiz"): kendi seti ve ayarıyla sahnede yan yana durur
let es = null;
let esCfg = null;
let esNo = 0;
const ayariOf = (set) => (set === cur ? cfg : set === es ? esCfg : null);

function defaults(man) {
  const P = (k) => man.parcalar.filter((p) => p.kat === k);
  const kadin = man.beden === 'kadin';
  const first = (k, id) => {
    const p = P(k).find((x) => x.id === id) ?? P(k)[0];
    return p ? { id: p.id, renk: p.renk } : null;
  };
  return {
    surum: 2,
    beden: man.beden,
    ten: man.tenler[0].id,
    tenTonu: 0,
    goz: (man.gozler.find((g) => g.id === 'brown') ?? man.gozler[0]).id,
    sac: P('sac')[0].id,
    sacRengi: kadin ? '#3B2418' : '#1E1612',
    kas: P('kas')[0].id,
    kasRengi: kadin ? '#3B2418' : '#1E1612',
    kirpik: P('kirpik')[0].id,
    yuz: {},
    giysi: kadin
      ? { tam: first('elbise', 'duz'), ayakkabi: first('ayakkabi', 'stiletto'), ust: null, alt: null, sapka: null, gozluk: null, atki: null }
      : { tam: first('takim', 'gomlekkot'), ayakkabi: first('ayakkabi', 'derby'), ust: null, alt: null, sapka: null, gozluk: null, atki: null },
  };
}

function texture(set, cache, file) {
  if (!cache[file]) {
    cache[file] = texLoader.loadAsync(file + '?v=' + SURUM).then((t) => {
      t.flipY = false;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    });
  }
  return cache[file];
}

async function apply(next) {
  const no = ++applyNo;
  const set = await loadSet(next.beden);
  if (no !== applyNo) return;
  const man = set.man;
  const base = defaults(man);
  const c = { ...base, ...next, yuz: { ...(next.yuz ?? {}) }, giysi: { ...base.giysi, ...(next.giysi ?? {}) } };
  // Seçili saç ayrı dosyada: önce o insin (gelmezse saçsız gösterilmez, eski saç kalır)
  await Promise.all(seciliMeshler(set, c).map((mesh) => sacYukle(set, mesh)));
  if (no !== applyNo) return;
  if (cur !== set) {
    if (!set.derlendi) {
      set.derlendi = true;
      await onDerle(set.model);
      if (no !== applyNo) return;
    }
    if (cur) {
      scene.remove(cur.model);
      if (cur.dansAkt) dansBaslat(cur, null);
    }
    scene.add(set.model);
    cur = set;
    durusDegis(set, durusIstek[set.man.beden]);
    set.gecis = null;
    if (mekan.ad === 'oda') mekan.sec('oda', set.man.beden);
    fitCamera(true);
    dansDagit(); // beden değişince aynı dans o bedenin kaydıyla sürer
  }
  // Kıyafet değişti: üstüne bakar (ilk açılışta ve yalnız renk ayarı sürüklenirken değil)
  const yeniGiysi = gorundu && cfg && cfg.beden === c.beden && Object.keys({ ...cfg.giysi, ...c.giysi }).some((k) => (cfg.giysi?.[k]?.id ?? cfg.giysi?.[k]) !== (c.giysi?.[k]?.id ?? c.giysi?.[k]));
  if (yeniGiysi) set.canli.tepki('kiyafet');
  cfg = c;
  gorunum(set, c);
  // Portre dokular yerine oturmadan çekilmesin
  dokuHazir = tenGoz(set, c, () => cfg === c);
  applyMorphs();
  if (!gorundu) {
    // ilk görünüş: ten dokusu oturmadan gösterme (gri ten "pat" diye değişmesin), en çok 1.5 sn bekle
    await Promise.race([dokuHazir, new Promise((r) => setTimeout(r, 1500))]);
    gorundu = true;
    set.canli.tepki('selam');
    renderer.domElement.classList.add('hazir');
    yuk.classList.add('gitti');
    setTimeout(() => (yuk.style.display = 'none'), 400);
  }
  post('uygulandi');
}

/** Ten ve göz dokuları; gecerli(): bu arada başka ayar geldiyse yazma */
function tenGoz(set, c, gecerli) {
  const man = set.man;
  const skin = man.tenler.find((t) => t.id === c.ten) ?? man.tenler[0];
  const eye = man.gozler.find((t) => t.id === c.goz) ?? man.gozler[0];
  const bodyMat = meshesOf(set.body)[0].material;
  const tone = Math.max(-1, Math.min(1, c.tenTonu ?? 0));
  bodyMat.color.setRGB(1, 1, 1);
  if (tone > 0) bodyMat.color.lerp(new THREE.Color('#C98E66'), tone * 0.55);
  if (tone < 0) bodyMat.color.lerp(new THREE.Color('#FFF6F0'), -tone * 0.5);
  const tenP = texture(set, set.skinCache, skin.dosya).then((t) => {
    if (!gecerli()) return;
    bodyMat.map = t;
    bodyMat.needsUpdate = true;
  });
  for (const m of meshesOf(set.eyes)) gozRengi(m.material, eye.id);
  yuzBoya(bodyMat, man.beden);
  return Promise.all([tenP]).catch(() => {});
}

// ---------------- İkimiz: sevgilinin avatarı yanında ----------------
// Ben dünya merkezinde kalırım (yürüyüş, dans, önizleme hep merkeze göre); o solumda durur, kamera ikinizin
// ortasına kayar. Gardıroba yürürken o odada kalır.
const ES_X = -0.68;
const cift = { w: 0, golge: null };
// Birlikte dans: yerleri, tutuşları ve kolların birbirine girmemesi (ciftdans.js)
const ciftDans = ciftDansKur({ elOlc, elYonu, merkez: ES_X / 2 });
/** Dansı ikisine de dağıtır; bazı danslarda eşlerin kaydı ayrıdır (salsa) */
function dansDagit() {
  const yan = es && esCfg ? es : null;
  for (const s of [cur, yan]) {
    if (!s) continue;
    const id = dans ? ciftDans.klip(dans, s, cur, yan) : null;
    if ((s.dansAd ?? null) !== id) dansBaslat(s, id);
  }
}
async function esKur(next) {
  const no = ++esNo;
  if (!next) {
    esCfg = null;
    if (es) {
      es.model.visible = false;
      if (es.dansAkt) dansBaslat(es, null);
      es.dansK = 0; // geri gelirse ayakta durur hâlden başlar
    }
    dansDagit();
    post('es', { durum: 'yok' });
    return;
  }
  try {
    const set = await loadSet(next.beden, '_es');
    if (no !== esNo) return;
    const base = defaults(set.man);
    const c = { ...base, ...next, yuz: { ...(next.yuz ?? {}) }, giysi: { ...base.giysi, ...(next.giysi ?? {}) } };
    await Promise.all(seciliMeshler(set, c).map((mesh) => sacYukle(set, mesh)));
    if (no !== esNo) return;
    if (!set.derlendi) {
      set.derlendi = true;
      await onDerle(set.model);
      if (no !== esNo) return;
    }
    if (es && es !== set) scene.remove(es.model);
    es = set;
    esCfg = c;
    gorunum(set, c);
    applyMorphs(c, set);
    // ten oturmadan görünmesin (gri ten "pat" diye değişmesin)
    await Promise.race([tenGoz(set, c, () => esCfg === c), new Promise((r) => setTimeout(r, 1500))]);
    if (no !== esNo) return;
    cift.golge ??= yerGolgesi();
    if (!set.model.visible || !set.model.parent) {
      set.canli.tepki('selam');
      cur?.canli.tepki('selam');
    }
    set.model.visible = true;
    scene.add(set.model);
    dansDagit();
    post('es', { durum: 'var' });
  } catch (e) {
    if (no === esNo) post('es', { durum: 'hata', mesaj: String(e) });
  }
}

/** Eşzamanlı görünüm: hangi parçalar giyili, renkleri, örtülen yüzeyler, şapka altı saç */
/** Saçın şapka altı: kenar = [y, eğim, z0, yan, ön, arka] (metre, scripts/dolap/sapka.py). Kenar düzleminin üstü çizilmez, hemen altı şapkanın içine sığar */
function sapkaKes(u, k) {
  u.sapka.value = k ? k[0] : 9;
  if (k) (u.sapkaE.value = k[1]), u.sapkaM.value.set(...k.slice(2));
}
function gorunum(set, c) {
  const man = set.man;
  const tamKat = man.beden === 'kadin' ? 'elbise' : 'takim';

  // Görünürlük
  const worn = new Set();
  const want = new Map();
  const killar = [];
  const pick = (kat, sel) => {
    if (!sel) return;
    const p = man.parcalar.find((x) => x.kat === kat && x.id === (sel.id ?? sel));
    if (p) want.set(p.mesh, sel.renk ?? null);
  };
  pick('sac', c.sac);
  // bakımlı kesimlerde saç dibi derinin kendi boyasıdır, ayrı kabuk çizilmez
  if (c.sac && !man.parcalar.some((p) => p.kat === 'sac' && p.id === c.sac && bakimliSac(man.beden, p.mesh))) for (const p of man.parcalar) if (p.kat === 'kabuk') want.set(p.mesh, null);
  pick('kas', c.kas);
  const kasAd = man.parcalar.find((x) => x.kat === 'kas' && x.id === c.kas)?.mesh, telKas = kasAd && telliKas(man.beden, kasAd);
  if (telKas) kasTelli(set, kasAd);
  pick('sakal', c.sakal);
  pick('biyik', c.biyik);
  pick('kirpik', c.kirpik);
  const kirAd = man.parcalar.find((x) => x.kat === 'kirpik' && x.id === c.kirpik)?.mesh;
  if (kirAd) kasTelli(set, kirAd);
  const g = takimAc(man, c.giysi);
  if (g.tam) pick(tamKat, g.tam);
  else {
    pick('ust', g.ust);
    pick('alt', g.alt);
  }
  pick('ayakkabi', g.ayakkabi);
  pick('sapka', g.sapka);
  pick('gozluk', g.gozluk);
  pick('canta', g.canta);
  pick('atki', g.atki);
  for (const [name, p] of Object.entries(set.parts)) {
    const on = want.has(name);
    p.obj.visible = on;
    for (const m of meshesOf(p.obj)) if (m.userData.softMesh) m.userData.softMesh.visible = on;
    if (!on) continue;
    if (['ust', 'alt', 'elbise', 'takim', 'ayakkabi'].includes(p.kat)) worn.add(name);
    let color = want.get(name) ?? p.renk;
    if (p.kat === 'sac') {
      color = c.sacRengi;
      const o = c.sacUc;
      for (const m of meshesOf(p.obj)) {
        const u = m.userData.ombre;
        if (!u) continue;
        u.uOmbre.value = o ? 1 : 0;
        if (o) {
          u.uUcRenk.value.set(o.renk);
          u.uKonum.value = o.konum ?? 0.5;
          u.uYumusak.value = o.tur === 'sombre' ? 0.75 : 0.28;
        }
      }
    }
    if (p.kat === 'kas') color = c.kasRengi;
    if (p.kat === 'sakal' || p.kat === 'biyik') {
      color = c.sakalRengi ?? c.sacRengi;
      killar.push(name);
    }
    if (p.kat === 'kirpik') color = '#1A1412';
    if (p.kat === 'kabuk') {
      color = c.sacRengi;
      const f = man.parcalar.find((x) => x.kat === 'sac' && x.id === c.sac)?.kabukFade;
      for (const m of meshesOf(p.obj)) {
        const u = m.userData.kabukFade;
        if (!u) continue;
        u.uFade.value = f ? 1 : 0;
        if (f) {
          u.uFadeH.value = f[0];
          u.uFadeE.value = f[1];
          u.uFadeU.value = f[2];
        }
      }
    }
    for (const m of meshesOf(p.obj)) {
      for (const mt of [].concat(m.material)) if (color && p.renk !== null && !/^sabit/.test(mt.name)) mt.color.set(color); // sabit-*: parçanın kendi rengi (kabanın içindeki kazak)
      if (m.userData.soft && color && p.renk !== null) m.userData.soft.color.set(color);
    }
  }
  // Sakalın dibindeki deri gölgesi
  const sacP = c.sac && Object.entries(set.parts).find(([n, p]) => p.kat === 'sac' && want.has(n));
  for (const p of Object.values(set.parts)) if (p.kat === 'atki' && p.obj.visible) atkiOturt(set, p.obj, [...worn].filter((n) => ['ust', 'elbise', 'takim'].includes(set.parts[n].kat))); // saçtan önce: saç payı atkının oturmuş hâlinden ölçülür
  // uzun saç giysinin üstüne yatar (sac3d.js giysiPayi)
  const sacG = sacP && meshesOf(sacP[1].obj)[0]?.userData;
  if (sacG?.giysi) {
    const ustte = Object.entries(set.parts).filter(([, p]) => p.obj.visible && ['ust', 'elbise', 'takim', 'atki'].includes(p.kat)), ad = ustte.map(([n]) => n).join();
    if (sacG.giysiAd !== ad) {
      sacG.giysiAd = ad;
      giysiPayi(sacG.giysi.image.data, meshesOf(set.body)[0], sacG.merkez, ustte.flatMap(([, p]) => meshesOf(p.obj)).filter((m) => m.geometry.index && m.geometry.attributes.position), ustte.some(([, p]) => p.kat === 'atki'));
      sacG.giysi.needsUpdate = true;
    }
  }
  const kilAd = killar.sort().join() + '|' + (sacP?.[0] ?? '') + '|' + (telKas ? kasAd : '');
  if (set.kilAd !== kilAd) {
    set.kilAd = kilAd;
    const bd = meshesOf(set.body)[0], sacK = sacP && meshesOf(sacP[1].obj)[0]?.userData;
    const gu = bd.material.userData.gorsel;
    if (gu && (gu.uBoyaVar.value = +!!(killar.length || sacK?.boya || telKas))) {
      const f = killar.map(sakalBoya), bos = () => 0;
      deriBoya(bd, gu.uBoya, f.length ? (x, y, z) => Math.max(...f.map((g) => g(x, y, z))) : bos, sacK?.boya ?? bos, telKas ? kasBoya(man.beden, kasAd) : bos, man.beden === 'erkek' ? [168.7, 11] : [139.6, 8.5]);
    }
  }
  const kg = meshesOf(set.body)[0].material.userData.gorsel?.uSakal;
  if (kg) kg.value.set(c.sakalRengi ?? c.sacRengi ?? '#2a1d14');
  meshesOf(set.body)[0].material.userData.gorsel?.uSacRengi.value.set(c.sacRengi ?? '#2a1d14');
  meshesOf(set.body)[0].material.userData.gorsel?.uKasRengi.value.set(c.kasRengi ?? c.sacRengi ?? '#2a1d14');
  // Atkı: giyilen üstün yüzeyine oturur
  // Örtülen yüzeyler: giyilen kıyafetlerin bitleri (üç grup, her biri 24 bit)
  const altAd = [...worn].find((n) => set.parts[n].kat === 'alt');
  const orter = Math.min(...[...worn].map((n) => (set.parts[n].orter ? etekUcu(set.parts[n].obj) + 0.002 : Infinity)));
  const orterK = altAd && orter < 9 && /etek|puantiye|klos|pili|sort|satenmidi/.test(altAd) && etekUcu(set.parts[altAd].obj) > orter - 0.12 ? -9 : orter;
  const cizilen = orterK < 0 ? [...worn].filter((n) => n !== altAd) : [...worn]; // çizilmeyen eteğin örttüğü bacak yine çizilir (kaban ucunun altında kesik duruyordu)
  const maske = [0, 0, 0, 0];
  for (const n of cizilen) {
    const b = man.bitler[n];
    if (b !== undefined) maske[Math.floor(b / 24)] |= 1 << b % 24;
  }
  // Yeni gardırop (v2): örttüğü ten köşeleri manifestte bit dizisi (ten); üst üste gelenler birleşir
  const tenler = cizilen.map((n) => tenBit(set.parts[n])).filter(Boolean);
  const distaMi = !!altAd && [...worn].some((n) => set.parts[n].kat === 'ust' && !set.parts[n].sok), ayakT = altAd && /^(kumasbolpaca|kotyuksek|deripantolon)$/.test(asilId(set.parts[altAd])) && [...worn].filter((n) => set.parts[n].kat === 'ayakkabi').map((n) => tenBit(set.parts[n]))[0]; // kalkan paçanın altında ayak bileği görünür
  for (const m of set.coverables) {
    const bd = meshesOf(set.body).includes(m);
    const serit = altAd && bd ? belSeridi(m, set.parts[altAd].obj, set.parts[altAd].bel, distaMi) : null;
    const ort = bd ? ortuBirles(m, man.ortu, [...worn]) : null;
    const etekler = cizilen.filter((n) => meshesOf(set.parts[n].obj).some((x) => x.userData.sark));
    if (bd && m.material.userData.gorsel?.uGeri) m.material.userData.gorsel.uGeri.value = etekler.length ? Math.min(...etekler.map((n) => etekUcu(set.parts[n].obj))) : 9;
    const ei = bd ? etekIci(m, cizilen.flatMap((n) => (['alt', 'elbise', 'ust'].includes(set.parts[n].kat) ? meshesOf(set.parts[n].obj) : [])), man.ortu?._z ?? 0) : null;
    const hirka = bd && man.beden === 'kadin' && [...worn].some((n) => set.parts[n].kat === 'ust' && asilId(set.parts[n]) === 'hirka'), bp = m.geometry.attributes.position; // ilk düğmenin altındaki aralıktan ten görünmesin
    gizleOrtu(m, maske, bd && (hirka || ort || ei || tenler.length) ? (v) => (ayakT && m.geometry.attributes.position.getY(v) < 0.13 ? !!((ayakT[v >> 3] >> (v & 7)) & 1) : (hirka && Math.abs(bp.getX(v)) < 0.04 && bp.getZ(v) > 0.05 && bp.getY(v) > 1.05 && bp.getY(v) < 1.249) || !!ort?.[v] || !!ei?.(v) || tenler.some((t) => (t[v >> 3] >> (v & 7)) & 1) || !!serit?.(v)) : serit);
  }
  // İçe sokulan üst (manifest sok): alt parçanın kemer boyunun (bel) altında kalan gövde kumaşı çizilmez
  // bel eski boydaki ölçüdür; beden uzatılınca (beden.js) kemerin gerçek üstü esas alınır, yoksa belde boşluk kalıyordu
  const altBel = altAd && set.parts[altAd].bel ? Math.min(set.parts[altAd].bel, kemerUstu(set.parts[altAd].obj) - 0.008) : undefined;
  // Uzun kaban (manifest orter): eteğinin altında kalan pantolon/etek çizilmez, yürürken dizden taşmaz
  // eteğin ucu kabanın ucuna yakınsa altından şerit gibi sarkmasın: etek hiç çizilmez
  const etek = etekAlti(man.ortu, [...worn].find((n) => set.parts[n].kat === 'ust'), altAd); // kemer üstün altından taşmasın
  // Dıştaki üstün ucu altı içine alır (ortu.js): aynı ikili yeniden ölçülmez
  const ustAd = [...worn].find((n) => set.parts[n].kat === 'ust'), altM = altAd ? meshesOf(set.parts[altAd].obj) : [];
  let alti = null;
  if (altAd) {
    const o = set.parts[altAd], im = ustAd && !set.parts[ustAd].sok ? ustAd + (man.ortu?._z ?? '') : '';
    if (o.oturan !== im) (o.oturan = im), altiBirak(altM), (o.alti = im ? altiOturt(altM, meshesOf(set.parts[ustAd].obj), man.ortu?._z ?? 0) : null);
    alti = o.alti;
  }
  // İçe sokulan üst kemerin içine daralır (ortu.js ustuSok)
  let sokF = null;
  if (altAd && ustAd && set.parts[ustAd].sok) {
    const o = set.parts[ustAd], um = meshesOf(o.obj), ie = altAd + (man.ortu?._z ?? '');
    if (o.sokulan !== ie) (o.sokulan = ie), altiBirak(um), (o.sokF = ustuSok(um, altM, man.ortu?._z ?? 0));
    sokF = o.sokF;
  }
  // Botun koncu dar paçadan dışarı taşmasın: paçanın içinde kalan kısmı çizilmez (şortta konç görünür)
  const pacali = [...worn].find((n) => ['alt', 'takim'].includes(set.parts[n].kat)), paca = pacali ? etekUcu(set.parts[pacali].obj) + 0.008 : 9, pacaOn = paca < 0.16 ? pacaOnu(set.parts[pacali].obj, paca) : 0, pacaUst = paca < 0.16 ? pacaOnUst(set.parts[pacali].obj, paca) : 9;
  for (const n of worn) {
    const p = set.parts[n];
    const konc = /^ayakkabi__((suet)?chelsea|biker|sikbot|incecizme|stiletto|bantli)/.test(n) && paca < 0.16; // topuklunun arkası da paçayı delmesin
    const sok = p.sok && altBel;
    const bagcik = !konc && p.kat === 'ayakkabi' && paca < 0.16 && man.beden === 'erkek'; // bağcık ucu ve dil paçanın önünden çıkmasın
    const kap = p.kat === 'alt' && (orter < 9 || etek || alti);
    for (const m of meshesOf(p.obj)) {
      if (p.kat === 'alt') for (const mt of [].concat(m.material)) if (mt.userData.gorsel?.uGeri) mt.userData.gorsel.uGeri.value = orter;
      if (!sok && !kap && !konc && !bagcik && !m.userData.yKes) continue;
      m.userData.idx0 ??= m.geometry.index.array.slice();
      m.userData.yKes = sok || kap || konc || bagcik;
      const y = m.geometry.attributes.position;
      const serit = sok ? (v) => (sokF ? sokF(y.getX(v), y.getY(v), y.getZ(v)) : y.getY(v) < altBel && Math.abs(y.getX(v)) < 0.24) : kap && alti ? (v) => orterK < 0 || alti(y.getX(v), y.getY(v), y.getZ(v)) : kap ? (v) => y.getY(v) > orterK || !!etek?.(y.getX(v), y.getY(v), y.getZ(v)) : konc ? (v) => y.getY(v) > paca && y.getZ(v) < pacaOn : bagcik ? (/bag$/.test([].concat(m.material)[0].name) ? (v) => parcacik(m).ust[v] > pacaUst - 0.02 : (v) => y.getY(v) > pacaUst) : null;
      gizleOrtu(m, maske, serit);
    }
  }
  for (const u of set.icMats) {
    u.uIcMask.value = maske[0];
    u.uIcMaskV.value = maske[1];
    u.uIcMaskW.value = maske[2];
    u.uIcMaskX.value = maske[3];
  }
  // Şapka takılıysa altında kalan saç kafa derisine bastırılır (h_<bit> şekil anahtarı)
  set.sapkaMask = 0;
  for (const [name, p] of Object.entries(set.parts)) if (p.kat === 'sapka' && p.obj.visible && man.sapkaBitler?.[name] !== undefined) set.sapkaMask |= 1 << man.sapkaBitler[name];
  for (const m of set.hatCoverables) gizle(m, '_sapka', 0);
  // tel tel saçta şapkanın içinde kalan teller çizilmez; atkı takılıysa saç atkının içine girer (altından taşmaz)
  // kadında saç atkının üstüne yatar (payı giysiPayi'da), erkekte ensedeki uçlar atkının altında kalır
  const atkiVar = Object.values(set.parts).some((p) => p.kat === 'atki' && p.obj.visible);
  for (const p of Object.values(set.parts)) for (const m of p.kat === 'sac' && p.obj.visible ? meshesOf(p.obj) : []) if (m.userData.atki) m.userData.atki.value = atkiVar && man.beden === 'erkek' ? 1.63 : -9;
  const sapka = Object.values(set.parts).find((p) => p.kat === 'sapka' && p.obj.visible);
  for (const p of Object.values(set.parts)) for (const m of p.kat === 'sac' && p.obj.visible ? meshesOf(p.obj) : []) if (m.userData.sapka) sapkaKes(m.userData, sapka?.kenar);
}

// Bedende giyilen kıyafetlerin altında kalan üçgenler: üç maske grubundan herhangi biri köşeyi örtüyorsa örtülü
// Kemerin hemen altındaki ten şeridi: maskede bazı üst/alt eşleşmelerinde boşluk kalıyor, kalçada kumaştan ten
// taşıyordu (bol kazakla düz kot). Pantolon ve etek orayı her zaman örter; eller aynı boyda durduğu için kemiğe bakılır.
function belSeridi(m, alt, bel = 9, dista = false) {
  const u = m.userData;
  if (!u.govde) {
    const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight;
    const b = m.skeleton?.bones ?? [];
    u.govde = new Uint8Array(si?.count ?? 0);
    for (let i = 0; i < u.govde.length; i++) {
      let en = 0;
      for (let k = 1; k < 4; k++) if (sw.getComponent(i, k) > sw.getComponent(i, en)) en = k;
      u.govde[i] = /^(pelvis|spine|thigh)/.test(b[si.getComponent(i, en)]?.name ?? '') ? 1 : 0;
    }
  }
  let ust = -Infinity;
  for (const a of meshesOf(alt)) {
    a.geometry.boundingBox ?? a.geometry.computeBoundingBox();
    ust = Math.max(ust, a.geometry.boundingBox.max.y);
  }
  ust = Math.min(ust, bel + 0.02); // kemerin önü alçaksa ten oraya kadar durur
  const y = m.geometry.attributes.position;
  return (v) => u.govde[v] && y.getY(v) < ust + (dista ? 0.01 : -0.03) && y.getY(v) > ust - 0.2;
}
const kemerUstu = (o) => Math.max(...meshesOf(o).map((a) => (a.geometry.boundingBox ?? (a.geometry.computeBoundingBox(), a.geometry.boundingBox)).max.y));
// Kabanın gerçek etek ucu: pantolon neredeyse uca kadar gizlenir, diz kumaşı delmez
function etekUcu(o) {
  return Math.min(...meshesOf(o).map((a) => (a.geometry.boundingBox ?? (a.geometry.computeBoundingBox(), a.geometry.boundingBox)).min.y));
}
// Dar paçanın öndeki sınırı (z): botun ayak sırtı bunun önünde kalır, çizilir. Bol paça botun üstüne düşer, kesmek gerekmez
function pacaOnu(o, y) {
  let z = -9, a = 9;
  for (const { geometry: { attributes: { position: p } } } of meshesOf(o)) for (let i = 0; i < p.count; i++) if (p.getY(i) < y + 0.02) {
    z = Math.max(z, p.getZ(i));
    a = Math.min(a, p.getZ(i));
  }
  return z - a > 0.15 ? -9 : z - 0.014;
}
// Ağın birbirine değmeyen parçaları: her köşeye parçasının üst boyu ve üçgen sayısı (bağcık fiyongu, şortun zinciri)
function parcacik(m) {
  if (m.userData.parcacik) return m.userData.parcacik;
  const p = m.geometry.attributes.position, ix = m.userData.idx0 ?? m.geometry.index.array, yer = new Map(), ana = [], kim = new Int32Array(p.count), kok = (a) => { while (ana[a] !== a) a = ana[a] = ana[ana[a]]; return a; };
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`;
    if (!yer.has(k)) yer.set(k, ana.push(ana.length) - 1);
    kim[i] = yer.get(k);
  }
  for (let i = 0; i < ix.length; i += 3) (ana[kok(kim[ix[i + 1]])] = kok(kim[ix[i]])), (ana[kok(kim[ix[i + 2]])] = kok(kim[ix[i]]));
  const u = new Float32Array(ana.length).fill(-9), n = new Uint32Array(ana.length);
  for (let i = 0; i < p.count; i++) u[kok(kim[i])] = Math.max(u[kok(kim[i])], p.getY(i));
  for (let i = 0; i < ix.length; i += 3) n[kok(kim[ix[i]])]++;
  return (m.userData.parcacik = { ust: Float32Array.from(kim, (k) => u[kok(k)]), say: Uint32Array.from(kim, (k) => n[kok(k)]) });
}
// Paçanın önünün boyu: ayak sırtına oturan paça önde yüksektir
function pacaOnUst(o, y) {
  let z = -9, u = 9;
  const ms = meshesOf(o).map((m) => m.geometry.attributes.position);
  for (const p of ms) for (let i = 0; i < p.count; i++) if (p.getY(i) < y + 0.07) z = Math.max(z, p.getZ(i));
  for (const p of ms) for (let i = 0; i < p.count; i++) if (p.getY(i) < y + 0.07 && p.getZ(i) > z - 0.02) u = Math.min(u, p.getY(i));
  return u + 0.016;
}
function tenBit(p) {
  if (!p?.ten) return null;
  return (p.tenB ??= Uint8Array.from(atob(p.ten), (c) => c.charCodeAt(0)));
}
function gizleOrtu(m, maske, serit) {
  const idx0 = m.userData.idx0;
  if (!maske[0] && !maske[1] && !maske[2] && !maske[3] && !serit) {
    m.geometry.setIndex(new THREE.BufferAttribute(idx0, 1));
    return;
  }
  const at = m.geometry.attributes;
  const gruplar = [
    [at._ortu?.array, maske[0]],
    [at._ortuv?.array, maske[1]],
    [at._ortuw?.array, maske[2]],
    [at._ortux?.array, maske[3]],
  ].filter(([a, mk]) => a && mk);
  const ortulu = (v) => gruplar.some(([a, mk]) => Math.round(a[v]) & mk) || !!serit?.(v);
  const out = new Uint32Array(idx0.length);
  let n = 0;
  for (let i = 0; i < idx0.length; i += 3) {
    const a = idx0[i];
    const b = idx0[i + 1];
    const d = idx0[i + 2];
    if (ortulu(a) && ortulu(b) && ortulu(d)) continue;
    out[n++] = a;
    out[n++] = b;
    out[n++] = d;
  }
  m.geometry.setIndex(new THREE.BufferAttribute(out.slice(0, n), 1));
}

// Üç köşesi de maskeye düşen üçgenleri çizimden çıkar (bitler kayıpsız gelir; yine de en yakın tam sayıya yuvarla)
function gizle(m, ad, mask) {
  const idx0 = m.userData.idx0;
  if (!mask) {
    m.geometry.setIndex(new THREE.BufferAttribute(idx0, 1));
    return;
  }
  const o = m.geometry.attributes[ad].array;
  const out = new Uint32Array(idx0.length);
  let n = 0;
  for (let i = 0; i < idx0.length; i += 3) {
    const a = idx0[i];
    const b = idx0[i + 1];
    const d = idx0[i + 2];
    if (Math.round(o[a]) & mask && Math.round(o[b]) & mask && Math.round(o[d]) & mask) continue;
    out[n++] = a;
    out[n++] = b;
    out[n++] = d;
  }
  m.geometry.setIndex(new THREE.BufferAttribute(out.slice(0, n), 1));
}

function applyMorphs(c = cfg, set = cur) {
  if (!set || !c) return;
  set.yeniYuz = Math.min(1, Math.max(0, Number(c.yuz.yeni ?? 0)));
  for (const k in set.parts) if (set.parts[k].kat === 'sac') set.parts[k].obj.traverse((m) => m.userData.ombre?.uOran && (m.userData.ombre.uOran.value = set.yeniYuz));
  // iri ya da açık ayarlı göz kırparken de tam kapansın
  const goz = (k) => Math.max(0, uclar(`s_${k}+`, Number(c.yuz[k] ?? 0), set.man.beden, c.yuz));
  set.kapakEk = (set.man.beden === 'kadin' ? 0.77 + 0.23 * set.yeniYuz : 1) + 0.5 * goz('gozBoyu') + 0.4 * goz('gozAciklik');
  for (const m of set.morphers) {
    const d = m.morphTargetDictionary;
    const inf = m.morphTargetInfluences;
    for (const k in d) {
      if (k.startsWith('s_')) {
        const sign = k[k.length - 1];
        const ham = Number(c.yuz[k.slice(2, -1)] ?? 0), v = uclar(sign === '*' ? k.slice(0, -1) + (ham < 0 ? '-' : '+') : k, ham, set.man.beden, c.yuz); // uçlarda yüz yetişkin ve doğal kalır (yuz.js UC)
        inf[d[k]] = sign === '*' ? v : sign === '+' ? Math.max(0, v) : Math.max(0, -v); // '*': iki yöne de işleyen tek anahtar
      } else if (k.startsWith('x_')) {
        inf[d[k]] = (expr[k.slice(2)] ?? 0) * (d['y_' + k.slice(2)] === undefined ? 1 : 1 - set.yeniYuz);
      } else if (k.startsWith('y_')) {
        inf[d[k]] = (expr[k.slice(2)] ?? 0) * set.yeniYuz;
      } else if (k.startsWith('h_')) {
        inf[d[k]] = ((set.sapkaMask ?? 0) >> Number(k.slice(2))) & 1;
      }
    }
  }
}

// ---------------- kamera ----------------
let focus = q.get('odak') || 'tum';
let ustBos = Number(q.get('ust') || 0); // üstteki düğmelerin kapladığı yükseklik (px)
let altBos = Number(q.get('alt') || 0); // alttaki panelin kapladığı yükseklik (px)
let sagBos = Number(q.get('sag') || 0); // sağdaki düğme sütunu (px): yan yana dururken kadraj ona göre kayar
let ortuPx = 0; // altta tamamen örtülü kalan şerit (px): orası çizilmez (panel açıkken pil)
// Boşluklar yumuşakça yerine gelir: panel açılırken avatar sıçramadan yukarı süzülür
const bos = { ust: ustBos, alt: altBos, sag: 0 };
// Odaklar: tüm beden / üst / alt ya da bir yüz noktası. Yüz noktalarında kamera o noktaya yaklaşır ve
// avatar uygun açıya döner (burun ve kulak yandan); kullanıcı yine istediği gibi sağa sola çevirebilir.
const ODAK = {
  yuz: { uzak: 0.56, yaw: -0.18, dy: 0.01 },
  goz: { uzak: 0.19, yaw: -0.08, dy: 0.002 },
  kas: { uzak: 0.21, yaw: -0.3, dy: 0.004 },
  burun: { uzak: 0.26, yaw: 1.2, dy: 0.008 },
  agiz: { uzak: 0.2, yaw: -0.32, dy: 0 },
  cene: { uzak: 0.34, yaw: 0.62, dy: -0.01 },
  kulak: { uzak: 0.24, yaw: 1.5, dy: 0.004 },
  sac: { uzak: 0.62, yaw: -0.75, dy: 0.03, bak: -0.045 },
  // Önizleme kartı: kafa ortada, saçın tamamı karede
  kafa: { uzak: 0.62, yaw: -0.6, dy: 0.01 },
};
const Y = new V3(0, 1, 0);
const camNow = { pos: new V3(0, 1, 4), look: new V3(0, 1, 0) };
function camTarget() {
  if (!cur) return { pos: new V3(0, 1, 4), look: new V3(0, 1, 0) };
  // yürürken tüm beden görünsün
  const t = hedefKamera(gez.hareket ? 'tum' : focus, spin.yaw, bosOran(), !!dans);
  return ciftKamera(t);
}
// Yakın planda görünmesi gereken en az genişlik (m)
const YAKIN_EN = { yuz: 0.3, goz: 0.145, kas: 0.15, burun: 0.15, agiz: 0.12, cene: 0.25, kulak: 0.2, sac: 0.36 };
// Yan yana: kamera ikinizin ortasına kayar ve ikiniz de sığacak kadar geri çekilir (yalnız boydan bakışta)
function ciftMi() {
  return !!(es && esCfg && es.model.visible && focus === 'tum' && !dolapIstek && !gez.hareket);
}
function ciftKamera(t) {
  if (!ciftMi()) {
    // Yakın plan dar ekranda da bütün sığsın: gözler ya da çene kenardan kesilmesin
    const en = gez.hareket ? 0 : YAKIN_EN[focus];
    if (en) {
      const z = (en * (window.innerHeight || 1)) / (Math.max(1, window.innerWidth - bos.sag) * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      t.pos.z = Math.max(t.pos.z, t.look.z + z);
    }
    return t;
  }
  const w = Math.max(1, window.innerWidth - bos.sag);
  const h = window.innerHeight || 1;
  // yandan taşan çanta (kolda, omuzda, yanda) da kareye girsin: kadraj o yana 10 cm kayar
  const tasan = (set) => !dans && Object.entries(set.parts).some(([ad, p]) => /^canta__(el|omuz|tote)$/.test(ad) && p.obj.visible);
  const cy = Math.sign(ES_X) * (+tasan(es) - +tasan(cur)) * 0.1;
  const en = dans ? ciftDans.en(dans) : 1.42 + Math.abs(cy) * 2; // ikisinin kolları dahil genişliği (m); dansta kollar açılır
  const zEn = (en * h) / (w * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  const boy = Math.max(1, (es.H || 0) / (cur.H || 1));
  const z = Math.max(t.pos.z * boy, zEn);
  t.pos.set(ES_X / 2 + cy, t.pos.y * boy, z);
  t.look.set(ES_X / 2 + cy, t.look.y * boy, 0);
  return t;
}
function hedefKamera(f, yaw, oran, dansta = false) {
  const H = cur.H;
  const o = ODAK[f];
  if (o && cur.nok[f]) {
    // Nokta modelle birlikte döner: kamera onu takip eder (döndürürken de yakın plan kalır)
    const look = cur.nok[f].clone().applyAxisAngle(Y, yaw);
    look.y += o.bak ?? 0;
    return { pos: look.clone().add(new V3(0, o.dy, o.uzak / oran)), look };
  }
  const t =
    f === 'ust' ? { y: H * 0.78, z: 1.9, look: H * 0.74 }
    : f === 'alt' ? { y: H * 0.35, z: 2.2, look: H * 0.3 }
    : f === 'canta' ? { y: H * 0.68, z: H * 1.66, look: H * 0.61 } // yalnız önizleme kartı: dizden başa, çanta büyük
    : f === 'ayak' ? { y: H * 0.16, z: 1.05, look: H * 0.07 }
    : f === 'canta' ? { y: H * 0.6, z: H * 1.55, look: H * 0.57 } // önizleme kartı: çanta seçilir boyda görünsün
    : dansta ? { y: H * 0.62, z: H * 2.9, look: H * 0.56 }
    : { y: H * 0.55, z: H * 2.45, look: H * 0.49 };
  return { pos: new V3(0, t.y, t.z / oran), look: new V3(0, t.look, 0) };
}
function fitCamera(jump) {
  const t = camTarget();
  if (jump) {
    camNow.pos.copy(t.pos);
    camNow.look.copy(t.look);
  }
}
function odakla(f) {
  if (f === focus) return;
  focus = f;
  // Boydan bakışa dönünce de öne döner (çene ya da burun açısında yan kalmasın)
  const yaw = ODAK[f]?.yaw ?? -0.3;
  // En kısa yoldan dön (tam turlar atmasın)
  const tam = Math.PI * 2;
  spin.target = yaw + tam * Math.round((spin.target - yaw) / tam);
  spin.vel = 0;
}
// Görünür alan: üst düğmeler ile alt şerit arası. Avatar bu alana ortalanır ve sığdırılır.
function bosOran() {
  const h = window.innerHeight || 1;
  return Math.max(0.28, (h - bos.ust - bos.alt) / h);
}
/** Boşlukları hedefe yaklaştırır; hâlâ oynuyorsa true */
function bosGuncelle(dt) {
  const k = Math.min(1, dt * 7);
  const sag = ciftMi() || ODAK[focus] ? sagBos : 0;
  const f = Math.abs(ustBos - bos.ust) + Math.abs(altBos - bos.alt) + Math.abs(sag - bos.sag);
  if (f < 0.4) {
    if (f === 0) return false;
    bos.ust = ustBos;
    bos.alt = altBos;
    bos.sag = sag;
  } else {
    bos.ust += (ustBos - bos.ust) * k;
    bos.alt += (altBos - bos.alt) * k;
    bos.sag += (sag - bos.sag) * k;
  }
  applyOffset();
  return true;
}
function applyOffset() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.setViewOffset(w, h, bos.sag / 2, -(bos.ust - bos.alt) / 2, w, h);
  camera.updateProjectionMatrix();
}
function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  applyOffset();
}

// Portre: haritadaki iğne için yüzden kare bir fotoğraf (aynı karede çekilir, ekranda görünmez)
let portreReq = null;
// Portre ve önizlemeler arka plansız (saydam) çizilir; mekân ve mendil o an gizlenir
function temizCiz() {
  const ev = es?.model.visible;
  if (ev) es.model.visible = false;
  mekan.gizle(true);
  const mv = mendil?.mesh.visible;
  if (mendil) mendil.mesh.visible = false;
  renderer.render(scene, camera);
  mekan.gizle(false);
  if (ev) es.model.visible = true;
  if (mendil) mendil.mesh.visible = !!mv;
}
// Mekân önizlemesi: o mekânı avatar yerindeyken (oda kaymamış, kapaklar kapalı) çizer, sonra geri döner
function mekanCiz(ad) {
  const eski = mekan.ad;
  const kx = mekan.kok.position.x;
  const mv = mendil?.mesh.visible;
  if (mendil) mendil.mesh.visible = false;
  const ev = es?.model.visible;
  if (ev) es.model.visible = false;
  if (ad !== eski) mekan.sec(ad, cur.man.beden, true);
  mekan.kok.position.x = 0;
  mekan.guncelle(clock.elapsedTime, 0, { dans: false });
  renderer.render(scene, camera);
  if (ad !== eski) mekan.sec(eski, cur.man.beden, true);
  mekan.kok.position.x = kx;
  if (ev) es.model.visible = true;
  if (mendil) mendil.mesh.visible = !!mv;
}
function shootPortrait() {
  const res = portreReq;
  portreReq = null;
  try {
    const cv = renderer.domElement;
    const w = cv.width;
    const h = cv.height;
    const s = Math.min(w, h);
    const yaw = cur.model.rotation.y;
    cur.model.rotation.y = 0;
    // Nötr duruş ve açık gözler: dans ya da göz kırpma anında çekilse de yüz düzgün çıksın
    cur.canli.sifirla();
    for (const m of cur.morphers) {
      const d = m.morphTargetDictionary;
      for (const k of ['x_eyeBlinkLeft', 'x_eyeBlinkRight', 'y_eyeBlinkLeft', 'y_eyeBlinkRight']) if (d[k] !== undefined) m.morphTargetInfluences[d[k]] = 0; // y_: yeni yüzün kapağı
      for (const k of ['mouthSmileLeft', 'mouthSmileRight']) if (d['x_' + k] !== undefined) m.morphTargetInfluences[d['x_' + k]] = 0.3;
    }
    cur.model.updateMatrixWorld(true);
    const worldH = (0.34 * h) / s;
    const d = worldH / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const keep = camera.position.clone();
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    // Yüz karenin tam ortasında: duruş başı yana ve aşağı kaçırıyordu
    const y = cur.B.head.localToWorld(cur.portreYer.nokta.clone());
    camera.position.set(y.x, y.y + 0.01, y.z - cur.portreYer.z + d);
    camera.lookAt(y.x, y.y, y.z);
    temizCiz();
    const out = document.createElement('canvas');
    // Kenarı 256 değil 288: uygulama yüzü ortalı çekilmiş portreyi eskilerden böyle ayırır (src/lib/avatar/yuz-yeri.ts)
    out.width = out.height = 288;
    out.getContext('2d').drawImage(cv, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 288, 288);
    let url = out.toDataURL('image/webp', 0.86);
    // webp yazamayan tarayıcıda (iPhone) PNG: JPEG saydamlığı siyaha çeviriyordu
    if (!url.startsWith('data:image/webp')) {
      // Kaydın sınırı 100 KB: sığana kadar küçülür
      for (const n of [288, 240, 200, 144]) {
        const k = document.createElement('canvas');
        k.width = k.height = n;
        k.getContext('2d').drawImage(out, 0, 0, n, n);
        url = k.toDataURL('image/png');
        if (url.length < 80000) break;
      }
    }
    cur.model.rotation.y = yaw;
    camera.position.copy(keep);
    applyOffset();
    res(url);
  } catch (e) {
    res(null);
  }
}
window.addEventListener('resize', resize);

// ---------------- seçenek önizlemeleri ----------------
// Her seçenek senin avatarınla çekilir: aynı karede görünüm o seçeneğe geçer, çekilir, geri döner (titreme yok).
const ONIZ_ODAK = { mekan: 'tum', kombin: 'tum', sac: 'kafa', sakal: 'cene', biyik: 'agiz', kas: 'kas', kirpik: 'goz', sapka: 'kafa', gozluk: 'yuz', canta: 'canta', ust: 'ust', alt: 'alt', tam: 'tum', ayakkabi: 'ayak' };
const ONIZ_YAW = { mekan: -0.15, kombin: -0.3, sac: -0.6, sakal: -0.55, biyik: -0.4, kas: -0.25, kirpik: -0.12, sapka: -0.55, gozluk: -0.3, canta: -0.45, ust: -0.35, alt: -0.35, tam: -0.35, ayakkabi: -0.6 };
const onizKuyruk = [];
const onizNo = {}; // bölüm başına son istek numarası
let kareNo = 0;
/** Elbiseden tek parçaya geçince eksik kalan yarı (secenek.ts ILK_ES ile aynı) */
const ILK_ES = { kadin: { ust: 'tisort', alt: 'kotyuksek' }, erkek: { ust: 'tisort', alt: 'kotduz' } };
function varyant(base, kat, id, veri) {
  const c = { ...base, yuz: { ...base.yuz }, giysi: { ...base.giysi } };
  if (kat === 'mekan') return c; // mekân önizlemesinde avatar olduğu gibi
  if (kat === 'kombin') {
    if (veri) c.giysi = { ...veri };
    return c;
  }
  if (['sac', 'sakal', 'biyik', 'kas', 'kirpik'].includes(kat)) {
    c[kat] = id;
    return c;
  }
  const g = c.giysi;
  const man = cur.man, ta = takimAc(man, g); // takımdan tek parçaya geçince takımın öbür yarısı üstünde kalır
  const mk = kat === 'tam' ? (man.beden === 'kadin' ? 'elbise' : 'takim') : kat;
  const p = man.parcalar.find((x) => x.kat === mk && x.id === id);
  const ayni = g[kat] && (g[kat].id ?? g[kat]) === id;
  g[kat] = id ? { id, renk: ayni ? (g[kat].renk ?? p?.renk ?? null) : (p?.renk ?? null) } : null;
  if (kat === 'tam' && id) g.ust = g.alt = null;
  if ((kat === 'ust' || kat === 'alt') && id) {
    g.tam = null;
    const diger = kat === 'ust' ? 'alt' : 'ust';
    if (!g[diger]) {
      const ilk = man.parcalar.find((x) => x.kat === diger && x.id === ILK_ES[man.beden][diger]);
      g[diger] = ta[diger] ?? (ilk ? { id: ilk.id, renk: ilk.renk } : null);
    }
  }
  return c;
}
function onizCek(is) {
  const set = cur;
  if (!set || !cfg || cfg.beden !== set.man.beden || is.beden !== set.man.beden) {
    is.res(null);
    return;
  }
  try {
    const c = varyant(cfg, is.kat, is.id, is.veri);
    gorunum(set, c);
    applyMorphs(c);
    // Nötr duruş, açık gözler
    set.canli.sifirla();
    const canta = cantaVar(set);
    if (canta) cantaHazirla(set, 'l');
    for (const m of set.morphers) {
      const d = m.morphTargetDictionary;
      for (const k of ['x_eyeBlinkLeft', 'x_eyeBlinkRight', 'y_eyeBlinkLeft', 'y_eyeBlinkRight']) if (d[k] !== undefined) m.morphTargetInfluences[d[k]] = 0; // y_: yeni yüzün kapağı
    }
    const f = ONIZ_ODAK[is.kat] ?? 'yuz';
    const yaw = ONIZ_YAW[is.kat] ?? -0.3;
    set.model.rotation.y = yaw;
    set.model.updateMatrixWorld(true);
    if (canta) cantaKare(set, 0, { yan: 'l', hemen: true });
    const cv = renderer.domElement;
    // Kart 3:4. Sahne telefonda uzun ve dar olabilir: kart, genişliğe sığan orta parçadan kesilir ve kadraj
    // o parçaya göre kurulur (yoksa önizleme yassılaşırdı). Yalnız o parça çizilir.
    const ch = Math.min(cv.height, Math.round(cv.width / 0.75));
    const cw = Math.min(cv.width, Math.round(ch * 0.75));
    const pr = renderer.getPixelRatio();
    const t = hedefKamera(f, yaw, ch / cv.height);
    renderer.setScissor((cv.width - cw) / 2 / pr, (cv.height - ch) / 2 / pr, cw / pr, ch / pr);
    renderer.setScissorTest(true);
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.position.copy(t.pos);
    camera.lookAt(t.look);
    if (is.kat === 'mekan') mekanCiz(is.id);
    else temizCiz();
    // Kart ekranda ~2 kat yoğunlukla gösterilir: önizleme o boyutta çekilsin ki pikselleşmesin
    // (mekân kartları iki sütun, daha geniş; diğerleri üç sütun)
    const [ow, oh] = is.kat === 'mekan' ? [330, 440] : [210, 280];
    const out = document.createElement('canvas');
    out.width = ow;
    out.height = oh;
    const c2 = out.getContext('2d');
    c2.imageSmoothingEnabled = true;
    c2.imageSmoothingQuality = 'high';
    c2.drawImage(cv, (cv.width - cw) / 2, (cv.height - ch) / 2, cw, ch, 0, 0, ow, oh);
    // Safari webp yazamaz: jpeg'e düşer
    let url = out.toDataURL('image/webp', 0.84);
    if (!url.startsWith('data:image/webp')) url = out.toDataURL('image/jpeg', 0.86);
    is.res(url);
  } catch (e) {
    is.res(null);
  } finally {
    renderer.setScissorTest(false);
    gorunum(set, cfg);
    applyMorphs(cfg);
    applyOffset();
  }
}

// ---------------- döndürme ----------------
const spin = { yaw: Number(q.get('yaw') || -0.3), target: Number(q.get('yaw') || -0.3), vel: 0, drag: false, lx: 0 };
// Avatara dokunma: neresine dokunulduysa uygulama o bölümü açar (saç, yüz ayrıntısı, üst, alt, ayakkabı)
let dokun = null;
const _isin = new THREE.Raycaster();
function dokunulan(x, y) {
  if (!cur || !cfg) return 'bos';
  camera.updateMatrixWorld(true);
  _isin.setFromCamera(new THREE.Vector2((x / window.innerWidth) * 2 - 1, 1 - (y / window.innerHeight) * 2), camera);
  const duzlem = new THREE.Plane(new V3(0, 0, 1), 0);
  const p = _isin.ray.intersectPlane(duzlem, new V3());
  if (!p) return 'bos';
  if (es && esCfg && es.model.visible && Math.abs(p.x - es.model.position.x) < 0.27 && p.y < es.H * 1.02 && Math.abs(p.x - cur.model.position.x) > 0.3) return 'es';
  p.x -= cur.model.position.x; // birlikte dansta yerinden kayar
  if (Math.abs(p.x) > (p.y > cur.H * 0.84 ? 0.2 : 0.36) || p.y > cur.H * 1.06 || p.y < -0.12) return 'bos';
  const n = (ad) => cur.nok[ad].clone().applyAxisAngle(Y, cur.model.rotation.y);
  const kas = n('kas').y;
  if (p.y > kas + 0.032) return 'sac';
  if (p.y > n('cene').y - 0.05) {
    // Yakın planda yüzün hangi parçası: ışına en yakın nokta
    if (!ODAK[focus]) return 'yuz';
    let iyi = 'yuz', en = 0.035;
    for (const ad of ['goz', 'kas', 'burun', 'agiz', 'cene']) {
      const c = n(ad);
      const uz = Math.abs(c.y - _isin.ray.closestPointToPoint(c, new V3()).y);
      if (uz < en) (en = uz), (iyi = ad);
    }
    return iyi;
  }
  return p.y > cur.H * 0.53 ? 'ust' : p.y > cur.H * 0.07 ? 'alt' : 'ayakkabi';
}
renderer.domElement.addEventListener('pointerup', (e) => {
  const b = dokun;
  dokun = null;
  if (!b || performance.now() - b.t > 380 || Math.hypot(e.clientX - b.x, e.clientY - b.y) > 9) return;
  post('dokunus', { bolge: dokunulan(e.clientX, e.clientY) });
});
renderer.domElement.addEventListener('pointerdown', (e) => {
  spin.drag = true;
  spin.lx = e.clientX;
  dokun = { x: e.clientX, y: e.clientY, t: performance.now() };
  renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener('pointermove', (e) => {
  if (!spin.drag) return;
  const dx = e.clientX - spin.lx;
  spin.lx = e.clientX;
  spin.target += dx * 0.012;
  // Bırakınca savrulma: tek bir sert hareket avatarı tur attırmasın
  spin.vel = Math.max(-0.12, Math.min(0.12, dx * 0.012));
});
// Bırakıldıktan sonra avatar bir süre o açıda kalır, sonra yumuşakça öne (bölümün açısına) döner.
// Önceden bırakıldığı açıda kalıyordu; hızlı bir kaydırmadan sonra yan dönük "yaslanmış" duruyordu (2026-11-14).
let birakAn = 0;
let doneBekliyor = false;
const endDrag = () => {
  if (!spin.drag) return;
  spin.drag = false;
  birakAn = performance.now();
  doneBekliyor = true;
};
renderer.domElement.addEventListener('pointerup', endDrag);
renderer.domElement.addEventListener('pointercancel', endDrag);

// ---------------- hareket: nefes, göz kırpma, danslar ----------------
let dans = null;
let dansW = 0;
let blinkAt = performance.now() + 2500;

const AX = { x: new V3(1, 0, 0), y: new V3(0, 1, 0), z: new V3(0, 0, 1) };
function rot(name, axis, ang, set = cur) {
  const b = set.B[name];
  if (!b || !ang) return;
  const a = AX[axis].clone().applyQuaternion(set.model.quaternion);
  rotWorld(b, new Q().setFromAxisAngle(a, ang));
}
function shift(name, dx, dy, dz) {
  const b = cur.B[name];
  if (!b) return;
  const p = new V3().setFromMatrixPosition(b.matrixWorld);
  p.add(new V3(dx, dy, dz).applyQuaternion(cur.model.quaternion));
  b.position.copy(b.parent.worldToLocal(p));
  b.updateMatrixWorld(true);
}
// ---------------- dans: gerçek hareket kaydı (CMU mocap, avatar iskeletine aktarılmış) ----------------
// Her dans kendi küçük dosyasında (dans/<beden>_<klip>.glb), seçilince iner. Geçişler yumuşak (0.5 sn);
// kayıt sonunda başa dönerken iki kopya üst üste bindirilir, kesik görünmez.
const dansKlip = {};
function dansYukle(beden, id) {
  const k = `${beden}_${id}`;
  if (ciftDans.esliMi(id)) return (dansKlip[k] ??= Promise.resolve(new THREE.AnimationClip(id, 1e6, []))); // hesaplanan dans (esdans.js)
  if (!dansKlip[k]) {
    dansKlip[k] = loader
      .loadAsync(`dans/${k.replace('~', '')}.glb?v=${SURUM}`) // ~: aynı kaydın birlikte dansa uyarlanmışı
      .then((g) => {
        const c = g.animations[0];
        // yalnızca dönüşler ve kalça konumu (öbür kemiklerin sabit konum/ölçek izleri gereksiz yük)
        // parmaklar kayıtta yok (dümdüz, sabit): canlı duruşun gevşek parmakları kalır
        c.tracks = c.tracks.filter((t) => (t.name.endsWith('.quaternion') || t.name === 'pelvis.position') && !/^(index|middle|ring|pinky|thumb)_/.test(t.name));
        kaydiOnar(c);
        klipUydur(beden, c);
        if (id.endsWith('~') || id === '05_11') donguyuDondur(c); // Arabesk tek başına da: başa dönerken 3 sn'de bir sıçrıyordu
        return c;
      })
      .catch((e) => {
        delete dansKlip[k];
        throw e;
      });
  }
  return dansKlip[k];
}
const GECIS = 0.5;
// Kayıtlar kendi aralarında karıştırıcıda, duruşla kayıt arasındaki geçiş ise set.dansK ile (canli.js karistir):
// böylece dansa giriş ve çıkış, avatarın o anki canlı duruşundan başlar ve ona döner (sıçrama olmaz).
function dansBaslat(set, id) {
  const no = (set.dansIstek = (set.dansIstek ?? 0) + 1);
  set.dansAd = id || null;
  if (!id) {
    if (set.dansAkt) set.dansBiten = set.dansAkt;
    set.dansAkt = null;
    return;
  }
  dansYukle(set.man.beden, id)
    .then((clip) => {
      if (no !== set.dansIstek || (cur !== set && es !== set)) return;
      set.canli.omuzGevset(clip);
      const eski = set.dansAkt ?? set.dansBiten;
      set.dansBiten = null;
      const mixer = (set.mixer ??= new THREE.AnimationMixer(set.model));
      const a1 = mixer.clipAction(clip);
      const a2 = mixer.clipAction(clip.clone());
      for (const a of [a1, a2]) {
        a.setLoop(THREE.LoopOnce, 1);
        a.clampWhenFinished = true;
      }
      a1.reset().play();
      if (eski && ((es && esCfg) || ciftDans.esliMi(id) || ciftDans.esliMi(eski.id))) {
        // birlikteyken: o anki duruştan (tutuşlar dahil) yeni dansa geçilir; iki kayıt ters yöne bakıyorsa gövde fırlamaz
        set.gecis = ciftDans.pozAl(set);
        for (const a of eski.a) if (a !== a1) a.stop();
      } else if (eski) {
        for (const a of eski.a) a.fadeOut(GECIS);
        a1.fadeIn(GECIS);
      }
      set.dansAkt = { id, a: [a1, a2], i: 0, sure: clip.duration };
    })
    .catch((e) => {
      if (no === set.dansIstek) set.dansAd = null; // yeniden seçilince tekrar denensin
      post('hata', { mesaj: 'dans: ' + String(e) });
    });
}
/** Kaydın payı (0 duruş, 1 dans): 0.85 sn'de yumuşak gider gelir; çıkış bitince kayıtlar durur */
function dansPayi(set, dt) {
  set.dansK = Math.max(0, Math.min(1, set.dansK + (set.dansAkt ? dt : -dt) / 0.85));
  if (!set.dansK && set.dansBiten) {
    for (const a of set.dansBiten.a) a.stop();
    set.dansBiten = null;
  }
  return set.dansK * set.dansK * (3 - 2 * set.dansK);
}
// kayıt sonuna yaklaşınca öbür kopyaya yumuşak geç (sonsuz, kesiksiz döngü)
function dansDongu(set) {
  const d = set.dansAkt ?? set.dansBiten;
  if (!d) return;
  const a = d.a[d.i];
  if (a.time > d.sure - GECIS - 0.05) {
    const b = d.a[1 - d.i];
    b.reset().play();
    a.crossFadeTo(b, GECIS, false);
    d.i = 1 - d.i;
  }
}

// ---------------- gardıroba yürüyüş ----------------
// Gardırop açılınca avatar dolaba döner, yürür (kayıt yerinde oynar, oda kayar: kamera onu izliyormuş gibi),
// varınca kameraya döner ve kapaklar açılır. Gardıroptan çıkınca kapaklar kapanır, yerine geri yürür.
const YURU = { id: 'yuru_35_01', hiz: { erkek: 1.34, kadin: 1.07 } }; // kayıttaki yürüme hızı (m/sn)
let dolapIstek = false;
const gez = { x: 0, v: 0, yaw: 0, w: 0, hareket: false };
function yuruHazirla(set) {
  if (set.yuruAkt || set.yuruYuk) return;
  set.yuruYuk = true;
  dansYukle(set.man.beden, YURU.id)
    .then((clip) => {
      const mixer = (set.mixer ??= new THREE.AnimationMixer(set.model));
      set.canli.omuzGevset(clip);
      const a = mixer.clipAction(clip);
      a.setLoop(THREE.LoopRepeat, Infinity);
      a.setEffectiveWeight(0);
      a.play();
      set.yuruAkt = a;
    })
    .catch(() => (set.yuruYuk = false));
}
function gezGuncelle(set, dt) {
  if (!mekan.dolapVar) {
    gez.x = gez.v = gez.yaw = gez.w = 0;
    gez.hareket = false;
    mekan.kok.position.x = 0;
    if (set.yuruAkt) set.yuruAkt.setEffectiveWeight(0);
    return;
  }
  yuruHazirla(set);
  const hazir = !!set.yuruAkt;
  const varis = dolapIstek ? DOLAP_X : 0;
  // dansta yürünmez: bulunduğu yere geçer (dans yarıda kesilmesin); yürüme kaydı gecikirse 1.5 sn sonra beklemez
  gez.bekle = hazir ? 0 : (gez.bekle || 0) + dt;
  if (dans || gez.bekle > 1.5) gez.x = varis;
  if (dans || !hazir) gez.v = 0;
  const fark = varis - gez.x;
  // dolaptan ayrılırken önce kapaklar kapansın
  const bekle = varis !== DOLAP_X && mekan.kapak > 0.03;
  mekan.kapakAc(varis === DOLAP_X && Math.abs(fark) < 0.35);
  const yurumeli = hazir && !dans && !bekle && Math.abs(fark) > 0.004;
  const yon = Math.sign(fark) || 1;
  const hedefYaw = yurumeli ? (yon * Math.PI) / 2 : 0;
  gez.yaw += (hedefYaw - gez.yaw) * Math.min(1, dt * 6);
  const hiz = (YURU.hiz[set.man.beden] || 1.1) * adimOrani(set.man.beden);
  if (yurumeli) {
    // yürümeden önce gövde dönsün; varırken yavaşlasın
    const dondu = Math.abs(hedefYaw - gez.yaw) < 0.6;
    const hv = dondu ? Math.min(hiz, Math.sqrt(2 * 1.4 * Math.abs(fark)) + 0.05) : 0;
    gez.v += (hv - gez.v) * Math.min(1, dt * 4);
    gez.x += yon * Math.min(Math.abs(fark), gez.v * dt);
    const tam = Math.PI * 2;
    spin.target = tam * Math.round(spin.target / tam);
    spin.vel = 0;
  } else {
    if (Math.abs(fark) <= 0.004) gez.x = varis;
    gez.v = 0;
  }
  gez.w += ((yurumeli ? 1 : 0) - gez.w) * Math.min(1, dt * 5);
  gez.hareket = yurumeli || Math.abs(gez.yaw) > 0.08;
  if (set.yuruAkt) {
    set.yuruAkt.setEffectiveWeight(gez.w > 0.001 && dansW < 0.5 ? 1 : 0); // duruşla arası canli.js'te alınır
    set.yuruAkt.timeScale = Math.max(0.45, gez.v / hiz);
  }
  mekan.kok.position.x = -gez.x;
}

// ---------------- halay mendili ----------------
// Halayda sağ elde, köşesinden tutulan mendil. Kumaş gibi davranır (Verlet parçacık ağı): el savruldukça
// arkasından dalgalanır, durunca sarkar. Kırmızı, kenarı beyaz oyalı ve pullu.
const MN = 10; // kenar başına parçacık
const MENDIL_BOY = 0.42;
let mendil = null;
function mendilDoku() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const k = 18; // oya payı
  const gr = g.createLinearGradient(0, 0, 256, 256);
  gr.addColorStop(0, '#C8102E');
  gr.addColorStop(0.5, '#A50D27');
  gr.addColorStop(1, '#C41530');
  g.fillStyle = gr;
  g.fillRect(k, k, 256 - 2 * k, 256 - 2 * k);
  // ince altın sırma çerçeve ve köşe motifleri
  g.strokeStyle = '#E8C46A';
  g.lineWidth = 3;
  g.strokeRect(k + 8, k + 8, 256 - 2 * k - 16, 256 - 2 * k - 16);
  g.fillStyle = '#F2D27E';
  for (const [x, y] of [[k + 26, k + 26], [256 - k - 26, k + 26], [k + 26, 256 - k - 26], [256 - k - 26, 256 - k - 26], [128, 128]]) {
    for (let a = 0; a < 6; a++) {
      g.beginPath();
      g.ellipse(x + Math.cos((a * Math.PI) / 3) * 7, y + Math.sin((a * Math.PI) / 3) * 7, 5, 2.6, (a * Math.PI) / 3, 0, Math.PI * 2);
      g.fill();
    }
  }
  // kenarda beyaz oya: dişli fistolar ve delikler
  g.fillStyle = '#FFFFFF';
  const fis = (x, y) => {
    g.beginPath();
    g.arc(x, y, 8, 0, Math.PI * 2);
    g.fill();
  };
  for (let i = k / 2; i <= 256 - k / 2; i += 14) {
    fis(i, k - 4);
    fis(i, 256 - k + 4);
    fis(k - 4, i);
    fis(256 - k + 4, i);
  }
  g.globalCompositeOperation = 'destination-out';
  for (let i = k / 2 + 7; i <= 256 - k / 2; i += 14) {
    for (const [x, y] of [[i, k - 6], [i, 256 - k + 6], [k - 6, i], [256 - k + 6, i]]) {
      g.beginPath();
      g.arc(x, y, 2.4, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.globalCompositeOperation = 'source-over';
  // pul
  g.fillStyle = '#FFF4C8';
  for (let i = 0; i < 26; i++) {
    g.beginPath();
    g.arc(k + 20 + Math.random() * (256 - 2 * k - 40), k + 20 + Math.random() * (256 - 2 * k - 40), 1.6, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function mendilKur() {
  const n = MN * MN;
  const geo = new THREE.BufferGeometry();
  const uv = new Float32Array(n * 2);
  const idx = [];
  for (let j = 0; j < MN; j++)
    for (let i = 0; i < MN; i++) {
      uv[(j * MN + i) * 2] = i / (MN - 1);
      uv[(j * MN + i) * 2 + 1] = 1 - j / (MN - 1);
      if (i < MN - 1 && j < MN - 1) {
        const a = j * MN + i;
        idx.push(a, a + MN, a + 1, a + 1, a + MN, a + MN + 1);
      }
    }
  geo.setIndex(idx);
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const mat = new THREE.MeshStandardMaterial({ map: mendilDoku(), side: THREE.DoubleSide, roughness: 0.62, metalness: 0, alphaTest: 0.5 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  // kısıtlar: yapı, çapraz ve bükülme (iki adım öte)
  const ara = MENDIL_BOY / (MN - 1);
  const kis = [];
  const ekle = (a, b, d) => kis.push(a, b, d);
  for (let j = 0; j < MN; j++)
    for (let i = 0; i < MN; i++) {
      const a = j * MN + i;
      if (i < MN - 1) ekle(a, a + 1, ara);
      if (j < MN - 1) ekle(a, a + MN, ara);
      if (i < MN - 1 && j < MN - 1) {
        ekle(a, a + MN + 1, ara * Math.SQRT2);
        ekle(a + 1, a + MN, ara * Math.SQRT2);
      }
      if (i < MN - 3) ekle(a, a + 3, ara * 3 * 0.92);
      if (j < MN - 3) ekle(a, a + 3 * MN, ara * 3 * 0.92);
    }
  return { mesh, p: new Float32Array(n * 3), o: new Float32Array(n * 3), kis: new Float32Array(kis), olcek: 0, set: null, tut: new V3(), el: new V3() };
}
const _v1 = new V3();
const _v2 = new V3();
// Mendili tutan sağ el: parmaklar avuca kıvrılır (dinlenme açıları saklanır, her karede baştan uygulanır)
const PARMAK = ['index', 'middle', 'ring', 'pinky'];
const KAVRA = -1; // bu iskelette avuç içine bükme yönü (ölçüldü: başparmak tarafı)
function parmakKavra(set, w) {
  if (!set.parmak) {
    set.parmak = [];
    for (const f of [...PARMAK, 'thumb'])
      for (const k of ['01', '02', '03']) {
        const b = set.root.getObjectByName(`${f}_${k}_r`);
        if (b) set.parmak.push({ b, q0: b.quaternion.clone(), f, k }); // ilk çağrı yüklenirken: dinlenme açısı
      }
  }
  if (w < 0.01 || !set.parmak.length) return;
  for (const p of set.parmak) p.b.quaternion.copy(p.q0);
  set.B.hand_r.updateMatrixWorld(true);
  const bul = (n) => set.parmak.find((p) => p.b.name === n)?.b;
  const ib = bul('index_01_r');
  const pb = bul('pinky_01_r');
  if (!ib || !pb) return;
  // bükme ekseni: avuç boyunca (işaret kökünden serçe köküne)
  const eks = new V3().setFromMatrixPosition(pb.matrixWorld).sub(new V3().setFromMatrixPosition(ib.matrixWorld)).normalize();
  for (const p of set.parmak) {
    if (p.f === 'thumb') continue;
    p.b.updateMatrixWorld(true);
    rotWorld(p.b, new Q().setFromAxisAngle(eks, (p.k === '01' ? 1.1 : 1.3) * w * KAVRA));
  }
  for (const p of set.parmak) if (p.f === 'thumb' && p.k !== '01') rotWorld(p.b, new Q().setFromAxisAngle(eks, 0.5 * w * KAVRA));
}
function mendilGuncelle(set, dt, t) {
  const ister = dans === 'halay' && set.dansAkt?.id === 'halay';
  parmakKavra(set, mendil?.mesh.visible ? mendil.olcek : 0);
  if (!ister && !mendil?.mesh.visible) return;
  mendil ??= mendilKur();
  const m = mendil;
  const el = set.B.hand_r;
  if (!el) return;
  set.parmakR ??= set.root.getObjectByName('middle_01_r') || null;
  // tutma noktası: avuç (bilek ile orta parmak kökü arası, biraz parmağa doğru)
  const bilek = _v1.setFromMatrixPosition(el.matrixWorld);
  const parmak = set.parmakR ? _v2.setFromMatrixPosition(set.parmakR.matrixWorld) : _v2.copy(bilek).add(new V3(0, -0.08, 0));
  m.tut.copy(bilek).lerp(parmak, 1.25);
  // görünme/kaybolma: el içinden açılır gibi büyüsün
  m.olcek += ((ister ? 1 : 0) - m.olcek) * Math.min(1, dt * 5);
  if (!ister && m.olcek < 0.02) {
    m.mesh.visible = false;
    m.set = null;
    return;
  }
  const P = m.p;
  const O = m.o;
  const n = MN * MN;
  const ara = (MENDIL_BOY / (MN - 1)) * Math.max(0.05, m.olcek);
  if (m.set !== set || !m.mesh.visible) {
    // ilk kare: köşeden aşağı, hafif çapraz sarkık başlasın
    for (let j = 0; j < MN; j++)
      for (let i = 0; i < MN; i++) {
        const k = (j * MN + i) * 3;
        P[k] = O[k] = m.tut.x + (i - j) * ara * 0.35;
        P[k + 1] = O[k + 1] = m.tut.y - (i + j) * ara * 0.7;
        P[k + 2] = O[k + 2] = m.tut.z + (i + j) * ara * 0.1;
      }
    m.set = set;
    m.mesh.visible = true;
  }
  // Verlet: 3 alt adım
  const AD = 3;
  const h = Math.min(dt, 0.05) / AD;
  const yer = 0.01;
  // çarpışma küreleri: baş, göğüs, kalça (kumaş vücudun içinden geçmesin)
  const kure = [];
  for (const [b, r] of [['head', 0.11], ['spine_03', 0.16], ['spine_01', 0.15]]) {
    const kb = set.B[b];
    if (kb) kure.push(new V3().setFromMatrixPosition(kb.matrixWorld), r);
  }
  const ruzgar = Math.sin(t * 1.3) * 0.6 + Math.sin(t * 3.1) * 0.3;
  for (let s = 0; s < AD; s++) {
    for (let i = 0; i < n; i++) {
      const k = i * 3;
      for (let a = 0; a < 3; a++) {
        const v = (P[k + a] - O[k + a]) * 0.975; // hava sürtünmesi
        O[k + a] = P[k + a];
        const ivme = a === 1 ? -9.8 : a === 0 ? ruzgar * 0.4 : ruzgar * 0.25;
        P[k + a] += v + ivme * h * h;
      }
    }
    for (let it = 0; it < 6; it++) {
      const K = m.kis;
      for (let c = 0; c < K.length; c += 3) {
        const a = K[c] * 3;
        const b = K[c + 1] * 3;
        const d0 = K[c + 2] * Math.max(0.05, m.olcek);
        const dx = P[b] - P[a];
        const dy = P[b + 1] - P[a + 1];
        const dz = P[b + 2] - P[a + 2];
        const d = Math.hypot(dx, dy, dz) || 1e-6;
        const f = ((d - d0) / d) * 0.5;
        P[a] += dx * f;
        P[a + 1] += dy * f;
        P[a + 2] += dz * f;
        P[b] -= dx * f;
        P[b + 1] -= dy * f;
        P[b + 2] -= dz * f;
      }
      // köşe elde
      P[0] = m.tut.x;
      P[1] = m.tut.y;
      P[2] = m.tut.z;
    }
    for (let i = 1; i < n; i++) {
      const k = i * 3;
      if (P[k + 1] < yer) P[k + 1] = yer;
      for (let c = 0; c < kure.length; c += 2) {
        const o = kure[c];
        const r = kure[c + 1];
        const dx = P[k] - o.x;
        const dy = P[k + 1] - o.y;
        const dz = P[k + 2] - o.z;
        const d = Math.hypot(dx, dy, dz);
        if (d < r && d > 1e-6) {
          const f = r / d;
          P[k] = o.x + dx * f;
          P[k + 1] = o.y + dy * f;
          P[k + 2] = o.z + dz * f;
        }
      }
    }
  }
  const pos = m.mesh.geometry.attributes.position;
  pos.array.set(P);
  pos.needsUpdate = true;
  m.mesh.geometry.computeVertexNormals();
}

/** Yüz: göz kırpma, gülümseme, yanak; dansta yüz daha açık */
function yuzUygula(set, y, dansta) {
  // dinlenirken de dudak uçları belli belirsiz yukarıda
  const dinlen = set.man.beden === 'erkek' ? 0.38 : 0.26;
  const g = Math.max(y.gul, dansta * 0.45, dinlen);
  const oran = y.gul > dinlen ? g / y.gul : 1;
  // dinlenirken yüz gevşek ve sıcak: göz kapağı hafif inik, yanak az kalkık
  const kapak = (set.kapakEk ?? 1) * Math.max(y.kapak, (set.man.beden === 'erkek' ? 0.13 : 0.08) * (set.yeniYuz ?? 0) + 0.03);
  const ek = Math.max(0, g - dinlen);
  const e = {
    mouthSmileLeft: y.gul > dinlen ? Math.max(dinlen, y.sol * oran) : g,
    mouthSmileRight: y.gul > dinlen ? Math.max(dinlen, y.sag * oran) : g,
    cheekSquintLeft: 0.14 + ek * 0.45,
    cheekSquintRight: 0.14 + ek * 0.45,
    browInnerUp: 0.2 + Math.max(0, g - 0.2) * 0.25,
    eyeBlinkLeft: kapak,
    eyeBlinkRight: kapak,
  };
  for (const m of set.morphers) {
    const d = m.morphTargetDictionary;
    for (const k in e) {
      const i = d['x_' + k], j = d['y_' + k], w = set.yeniYuz ?? 0;
      if (i !== undefined) m.morphTargetInfluences[i] = e[k] * (j === undefined ? 1 : 1 - w);
      if (j !== undefined) m.morphTargetInfluences[j] = e[k] * w;
    }
  }
  return e;
}
const azHareket = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** Giysi değişince (yarım saniyede bir bakılır) kollar kalçanın, eteğin, ceketin enine göre açılır; dinlenme duruşundayken çağrılır */
const KOL_GIYSI = /^(ust|alt|tam|takim|elbise|kisim)__/;
function kolAyarla(set, c) {
  const olc = !set.kesit && (set.dansAkt || c.jestKolu()); // gövde kesitleri yalnız dansta ve jestte gerekir
  if ((set.kolSay = (set.kolSay ?? 0) + 1) % 30 !== 1 && set.kolCanli === c && !olc) return;
  let an = set.H.toFixed(3);
  const ag = [];
  const topla = (o) => o?.traverse?.((m) => m.isSkinnedMesh && m.visible && ag.push(m));
  for (const ad in set.parts) if (set.parts[ad].obj.visible && KOL_GIYSI.test(ad)) (an += ad), topla(set.parts[ad].obj);
  if (set.kolAn === an && set.kolCanli === c) {
    if (olc) topla(set.body), set.root.updateMatrixWorld(true), (set.kesit = govdeOlc(set, ag));
    return;
  }
  set.kolAn = an;
  topla(set.body);
  set.root.updateMatrixWorld(true);
  const h = kolBosluk(set, ag), d = DURUSLAR[set.man.beden]?.[set.durusAd ?? DURUS_VARSAYILAN[set.man.beden]];
  // eli belde ya da önde duran kol açılmaz (yeri bellidir)
  if (d) for (const y of ['l', 'r']) if (d.kol[(y === 'l') === (d.s === -1) ? 'sb' : 'ag'].el) h[y] = 0;
  c.kolAc(h, set.kolCanli !== c);
  set.kesit = null;
  set.kolCanli = c;
}
// ---------------- çanta (canta.js) ----------------
const cantaVar = (set) => Object.values(set.parts).some((p) => p.kat === 'canta' && p.obj.visible);
/** El ele tutuşmayan kol: tek başına ve bende sol, yanımdakinde sağ */
const cantaYani = (set) => (set === es ? 'r' : 'l');
/** Dinlenme duruşunda askı ve kol ölçüsü (giysi, duruş ya da çanta değişince bir kez) */
function cantaHazirla(set, yan) {
  let an = `${set.durusAd}|${set.H.toFixed(3)}`;
  for (const ad in set.parts) if (set.parts[ad].obj.visible && KOL_GIYSI.test(ad)) an += ad;
  cantaOlc(set, () => {
    const ag = [];
    for (const o of [set.body, ...Object.keys(set.parts).filter((ad) => set.parts[ad].obj.visible && KOL_GIYSI.test(ad)).map((ad) => set.parts[ad].obj)]) o.traverse((m) => m.isSkinnedMesh && m.visible && ag.push(m));
    return ag;
  }, an, yan);
}
/** Yakayı düzeltme yalnız yakası olan ceket ve montla, saça ve enseye dokunma şapkasızken yapılır */
const YAKALI = /blazer|ceket|kaban|mont|bomber|takim__(takim|is|kruvaze|lacivert|kravatlitakim|smokin|papyon)/;
const jestYok = (set, a) => {
  const giyili = (f) => Object.entries(set.parts).some(([ad, p]) => p.obj.visible && f(ad, p));
  return a === 'yaka' ? !giyili((ad, p) => ['ust', 'takim'].includes(p.kat) && YAKALI.test(ad)) : a === 'sac' || a === 'ense' ? giyili((_, p) => p.kat === 'sapka') : false;
};
/** Bir avatarın karesi: canlı duruş, üstüne kayıt (dans ya da yürüyüş), yumuşak karışım */
function kareCanlandir(set, dt, kayitPay, secenek) {
  const c = set.canli;
  topukGeri(set);
  c.sifirla();
  kolAyarla(set, c);
  const canta = cantaVar(set), yan = cantaYani(set);
  if (canta) cantaHazirla(set, yan);
  // Kayıt tam açıkken gövde hesaplanmaz, yalnız yüz
  const y = c.adim(dt, { ...secenek, w: kayitPay < 0.999 ? 1 : 0, azHareket, jestYok: (a) => jestYok(set, a), jestKol: kayitPay > 0.001 || set.gecis || set.dansAkt ? null : { l: !canta || yan !== 'l', r: !canta || yan !== 'r' } });
  // jest yapan el gövdeye, giysiye ve başa girmez; jest bitince itiş yumuşakça söner
  const jk = c.jestKolu(), jd = set.elDis3;
  if (set.kesit && kayitPay <= 0.001 && (jk || (jd && jd.l.lengthSq() + jd.r.lengthSq() > 1e-7))) elDisari(set, set.kesit, dt, c.elIt, 'elDis3', (k) => k !== jk);
  if (kayitPay > 0.001 && set.mixer) {
    c.sakla();
    dansDongu(set);
    set.mixer.update(dt);
    c.hamSakla();
    ciftDans.poz(set);
    if (set.kesit && (set.dansAkt ?? set.dansBiten) && !ciftDans.esliMi((set.dansAkt ?? set.dansBiten).id)) {
      set.root.updateMatrixWorld(true);
      elDisari(set, set.kesit, dt, c.elIt);
    }
    c.karistir(kayitPay);
  }
  // Duruş yeni değiştiyse eskisinden yumuşak geçiş
  if (set.gecis) {
    set.gecis.t += dt / 0.55;
    const u = 1 - Math.min(1, set.gecis.t);
    if (u <= 0) set.gecis = null;
    else if (set.gecis.dans) ciftDans.pozGec(set.gecis.k, u * u * (3 - 2 * u));
    else for (const k of set.gecis.k) {
      k.o.quaternion.slerp(k.q, u * u * (3 - 2 * u));
      k.o.position.lerp(k.p, u * u * (3 - 2 * u));
    }
  }
  topukUygula(set);
  { const d = (set.dansAkt ?? set.dansBiten)?.id; yereBas(set, dt, d && !ciftDans.esliMi(d) ? kayitPay : 0, d); } // kayıtlı dansta ayaklar yere basar
  set.root.updateMatrixWorld(true);
  if (canta) cantaKare(set, dt, { yan, yuru: set === cur ? gez.w : 0, gizle: !!set.dansAkt || (set === cur ? dansW : set.dansK) > 0.02, el: !!secenek?.tut && secenek.tut.w > 0.02 });
  yuzUygula(set, y, set === cur ? dansW : set.dansK);
  return y;
}
/** b'den bakınca a'nın yönü (gövdeye göre açı) ve boy farkına göre baş eğimi */
function bakisYonu(b, a) {
  let y = Math.atan2(a.model.position.x - b.model.position.x, a.model.position.z - b.model.position.z) - b.model.rotation.y;
  y = Math.atan2(Math.sin(y), Math.cos(y));
  if (Math.abs(y) > 2.1) return null; // sırtı dönük: bakmaz
  return { yaw: Math.max(-0.78, Math.min(0.78, y * 0.72)), egim: Math.max(-0.16, Math.min(0.2, (b.H - a.H) * 0.9)) };
}

/** Yanındaki: kendi nefesi, kendi bakışı; dans açıksa seninle aynı dans */
function esCanlandir(t, dt) {
  const set = es;
  if (!set || !esCfg || !set.model.visible) return;
  // İkisi hafifçe birbirine döner; parmakla çevirince birlikte dönerler
  set.model.rotation.y = spin.yaw + 0.62;
  set.model.position.x = ES_X - gez.x;
  if (ciftDans.durum.w) ciftDans.yaz(set, 1, set.model.position.x, 0, set.model.rotation.y);
  kareCanlandir(set, dt, dansPayi(set, dt), { es: cur ? bakisYonu(set, cur) : null, tut: elEle.es });
  if (!cur) return;
  ciftDans.coz(cur, set, dt);
  // kollar eşe göre yer değiştirdikten sonra boştaki el kendi gövdesine girmişse yeniden dışarı alınır (salsa, macarena)
  if (ciftDans.durum.w > 0.3 && dans && !ciftDans.esliMi(dans))
    for (const s of [cur, set]) if (s.kesit && s.cd) s.root.updateMatrixWorld(true), elDisari(s, s.kesit, dt, s.canli.elIt, 'elDis2', (y) => s.cd.kol[y].tut > 0.3);
  mendilGuncelle(mendilci(true), dt, t);
}
/** Mendil halaybaşının elinde: dizinin sağ ucunda duran (birlikteyken yanındaki, tek başına sen) */
const mendilci = (yanda) => (dans === 'halay' || !mendil?.set ? (yanda ? es : cur) : mendil.set);

function animate(t, dt) {
  const set = cur;
  dansW = dansPayi(set, dt);
  gezGuncelle(set, dt);
  elEleGuncelle(dt);
  const yanda = es && esCfg && es.model.visible;
  if (ciftDans.yer(set, yanda ? es : null, dt, { dans, uygun: !!yanda && !dolapIstek && focus === 'tum', spin: spin.yaw, pay: yanda ? Math.min(dansW, yum3(es.dansK)) : 1 })) ciftDans.yaz(set, 0, 0, 0, set.model.rotation.y);
  const y = kareCanlandir(set, dt, Math.max(dansW, gez.w), { es: yanda ? bakisYonu(set, es) : null, tut: elEle.ben });
  expr = yuzUygula(set, y, dansW);
  if (!yanda) mendilGuncelle(mendilci(false), dt, t);
}
const yum3 = (u) => u * u * (3 - 2 * u);

// ---------------- el ele ----------------
// İkimiz açıkken, ikisi de dururken: iç taraftaki eller ortada buluşur (seninki önde, onunki arkada, avuçlar birbirine
// dönük). Döndürünce ya da dansta eller yumuşakça bırakılır.
const _elN = new V3(), _elK = new V3(), _elS = new V3(), _elY = kenetBos();
const elEle = { k: 0, ben: null, es: null };
function elEleGuncelle(dt) {
  const yanda = es && esCfg && es.model.visible && cur;
  const uygun = yanda && !dans && !dolapIstek && !gez.hareket && gez.w < 0.01 && Math.abs(Math.atan2(Math.sin(spin.yaw + 0.3), Math.cos(spin.yaw + 0.3))) < 0.5;
  elEle.k = Math.max(0, Math.min(1, elEle.k + (uygun ? dt : -dt) / 1.1));
  if (!yanda || elEle.k < 0.001) {
    elEle.ben = elEle.es = null;
    return;
  }
  const w = elEle.k * elEle.k * (3 - 2 * elEle.k);
  const kur = (set, y) => (set['el_' + y] ??= elOlc(set, y));
  const a = kur(cur, 'r');
  const b = kur(es, 'l');
  const pa = cur.model.localToWorld(a.yer.clone());
  const pb = es.model.localToWorld(b.yer.clone());
  const o = pa.clone().add(pb).multiplyScalar(0.5);
  // kollar aşağı sarkar, eller arada kenetlenir; kısa boylu olan dirseğini az büker (uzun olanın kolu aşağı uzanamaz)
  o.y = Math.max(pa.y, pb.y) - 0.04;
  o.z = Math.max(pa.z, pb.z) * 0.5 + 0.03;
  // saran el büyük olanındır; avucu arkaya bakar, öbürününki öne
  const ters = cur.man.beden !== 'erkek' && es.man.beden === 'erkek';
  const K = ters ? kenetKur(es, b, cur, a) : kenetKur(cur, a, es, b);
  if (!K) return void (elEle.ben = elEle.es = null);
  const yerles = () => kenetYeri(K, o, _elK.set(0, -1, 0.12), _elN.set(-0.15, 0, -1), _elY);
  let y = yerles();
  // iki kol da yetişsin: eller gerekirse omuzlara yaklaşır (kenet ayrılmaz)
  for (let i = 0; i < 4; i++) {
    for (const [s, c, W] of [[cur, 'r', ters ? y.wb : y.wa], [es, 'l', ters ? y.wa : y.wb]]) {
      const S = _elS.setFromMatrixPosition(s.B['upperarm_' + c].matrixWorld), A = _elK.setFromMatrixPosition(s.B['lowerarm_' + c].matrixWorld);
      const en = (S.distanceTo(A) + A.distanceTo(_elN.setFromMatrixPosition(s.B['hand_' + c].matrixWorld))) * 0.975, d = W.distanceTo(S);
      if (d > en) o.addScaledVector(S.sub(W), (d - en) / d);
    }
    y = yerles();
  }
  const [ka, kb] = [{ y: ters ? 'l' : 'r', w, p: y.wa, q: y.qa, par: K.pa }, { y: ters ? 'r' : 'l', w, p: y.wb, q: y.qb, par: K.pb }];
  elEle.ben = ters ? kb : ka;
  elEle.es = ters ? ka : kb;
}
/** Elin dinlenmedeki yeri, parmak yönü ve avuç yönü (model uzayında) */
function elOlc(set, y) {
  const c = set.canli;
  c.sakla();
  c.sifirla();
  set.root.updateMatrixWorld(true);
  const n = (ad) => set.model.worldToLocal(new V3().setFromMatrixPosition(set.root.getObjectByName(ad + '_' + y).matrixWorld));
  const el = n('hand'), orta = n('middle_01'), is = n('index_01'), se = n('pinky_01');
  const f = orta.clone().sub(el).normalize();
  const yan = se.sub(is);
  yan.sub(f.clone().multiplyScalar(yan.dot(f))).normalize();
  // avuç yönü: solda yan × parmak, sağ elde tersi
  const avuc = new V3().crossVectors(yan, f).multiplyScalar(y === 'r' ? -1 : 1);
  const q = set.root.getObjectByName('hand_' + y).getWorldQuaternion(new Q()).premultiply(set.model.getWorldQuaternion(new Q()).invert());
  return { yer: el, f, avuc, q, y };
}
/** Eli, parmakları f, avucu n yönüne (dünya) bakacak hâle getiren dünya dönüşü */
function elYonu(o, f, n) {
  const kur = (f, n) => {
    const F = f.clone().normalize();
    const N = n.clone().sub(F.clone().multiplyScalar(n.dot(F))).normalize();
    return new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3().crossVectors(F, N), F, N));
  };
  return kur(f, n).multiply(kur(o.f, o.avuc).invert()).multiply(o.q);
}

// ---------------- döngü ----------------
const clock = new THREE.Clock();
// Test sayfası (?cek): pencere gizliyken de çizsin diye zamanlayıcıyla döner (uygulamada her zaman rAF)
const kare = q.has('cek') ? (f) => setTimeout(f, 16) : requestAnimationFrame;
// Duraklatma: sekme odakta değilken ya da uygulama arka plandayken uygulama "duraklat" yollar; çizim durur.
// Bekleyen portre/önizleme isteği varsa döngü o iş bitene kadar çalışır, sonra yeniden durur.
let durakli = false;
let donuyor = false; // sıraya konmuş bir kare var mı (iki döngü aynı anda koşmasın)
const bekleyenIs = () => !!portreReq || onizKuyruk.length > 0;
function donguBaslat() {
  if (donuyor) return;
  donuyor = true;
  // Dururken biriken süre atılır: ne adım (dt) ne de canlandırma saati (elapsedTime) sıçrasın
  const gecen = clock.elapsedTime;
  clock.getDelta();
  clock.elapsedTime = gecen;
  kare(loop);
}
// Isınma (2026-11-14): telefonun ekranı 120 Hz; sahne saniyede 120 kez tam çözünürlükte çiziliyordu ve
// telefon ısınıyordu. Görüntü aynı kalır, yalnız kare sayısı sınırlanır: hareket varken (dans, döndürme,
// yürüyüş, kamera geçişi, yükleme) 60, avatar sakin dururken (yalnız nefes ve göz kırpma) 30 kare/sn.
let sonCizim = 0;
let kamOynuyor = true;
let sakinSay = 0;
const hareketVar = () =>
  !!dans ||
  spin.drag ||
  Math.abs(spin.vel) > 1e-4 ||
  Math.abs(spin.target - spin.yaw) > 1e-3 ||
  gez.hareket ||
  gez.v > 1e-3 ||
  Math.abs(gez.w) > 1e-3 ||
  kamOynuyor ||
  dansW > 1e-3 ||
  bekleyenIs() ||
  !cur;
function loop() {
  if (durakli && !bekleyenIs()) {
    donuyor = false;
    return;
  }
  kare(loop);
  const simdi = performance.now();
  // Hareket bittikten sonra 1 sn daha 60 karede kalır (yavaşlarken takılma hissi olmasın)
  sakinSay = hareketVar() ? 0 : sakinSay + 1;
  const aralik = sakinSay > 60 ? 1000 / 30 : 1000 / 60;
  if (simdi - sonCizim < aralik - 3) return;
  sonCizim = simdi;
  const ham = clock.getDelta();
  gorsel.olc(ham * 1000);
  const dt = Math.min(0.05, ham);
  const t = clock.elapsedTime;
  if (!spin.drag) {
    // Savrulma zamana bağlı (60 kare/sn'ye göre): 120 Hz ekranda iki kat savrulmasın
    spin.target += spin.vel * dt * 60;
    spin.vel *= Math.pow(0.04, dt);
    if (Math.abs(spin.vel) < 0.002) spin.vel = 0;
    if (doneBekliyor && !spin.vel && performance.now() - birakAn > 1800) {
      doneBekliyor = false;
      const ev = ODAK[focus]?.yaw ?? -0.3;
      const tam = Math.PI * 2;
      spin.target = ev + tam * Math.round((spin.target - ev) / tam);
    }
  }
  spin.yaw += (spin.target - spin.yaw) * Math.min(1, dt * 12);
  if (cur) {
    // Bekleyen önizleme varsa karede bir tane (ekranda görünmez: aynı karede normal çizim üstüne gelir)
    if (onizKuyruk.length && cfg && !portreReq && kareNo++ % 2 === 0) onizCek(onizKuyruk.shift());
    cur.model.rotation.y = spin.yaw + gez.yaw;
    if (!q.has('ham')) animate(t, dt);
    esCanlandir(t, dt);
    golge.visible = true;
    const esVar = !!(es && esCfg && es.model.visible);
    if (ciftDans.durum.w) gorsel.kutu(ES_X / 2 - 0.7, ES_X / 2 + 0.7, Math.max(cur.H, es?.H ?? 0));
    else gorsel.kutu(esVar ? ES_X : 0, 0, Math.max(cur.H, esVar ? es.H : 0));
    golge.position.set(cur.model.position.x, golge.position.y, cur.model.position.z);
    if (cift.golge) {
      cift.golge.visible = !!(es && esCfg && es.model.visible);
      cift.golge.position.x = ciftDans.durum.w ? es.model.position.x : ES_X - gez.x;
      cift.golge.position.z = ciftDans.durum.w ? es.model.position.z : 0;
    }
    // yan yanayken oda da ortaya kayar (pencere ikinizin arkasında kalsın)
    cift.w += ((ciftMi() ? 1 : 0) - cift.w) * Math.min(1, dt * 4.5);
    mekan.kok.position.x += (cift.w * ES_X) / 2;
    const bosOynuyor = bosGuncelle(dt);
    const c = camTarget();
    const k = Math.min(1, dt * 4.5);
    kamOynuyor = bosOynuyor || camNow.pos.distanceToSquared(c.pos) > 1e-6 || camNow.look.distanceToSquared(c.look) > 1e-6;
    camNow.pos.lerp(c.pos, k);
    camNow.look.lerp(c.look, k);
    camera.position.copy(camNow.pos);
    camera.lookAt(camNow.look);
    if (portreReq && !yuk.style.display.includes('flex') && cfg) shootPortrait();
  }
  mekan.guncelle(t, dt, { dans: !!dans });
  ortamGuncelle();
  // Panelin tamamen örttüğü alt şerit çizilmez (panel yerine oturduktan sonra)
  const ortu = ortuPx > 0 && Math.abs(bos.alt - altBos) < 0.5 ? ortuPx : 0;
  if (ortu) {
    renderer.setScissor(0, ortu, window.innerWidth, window.innerHeight - ortu);
    renderer.setScissorTest(true);
  }
  renderer.render(scene, camera);
  if (ortu) renderer.setScissorTest(false);
}

// ---------------- hikâye kareleri ----------------
// Hikâye sayfası çifti kendi avatarlarıyla, küçük saydam karelerle gösterir. Kareler burada çekilir ama bütün iş
// hikaye-poz.js'te: dosya yalnız istenince yüklenir, avatar ekranları bu yola hiç girmez.
const pozOrtam = () => ({
  THREE, renderer, scene, camera, gorsel, golge, cift, mekan, rot, orta: ES_X / 2,
  duraklat: api.duraklat,
  geriBoyutla: resize,
  /** Kişiyi giydirir; eksik inen parça varsa hata (yarım giyinik kare saklanmasın). yanda: eş olarak (ikinci iskelet) */
  async giydir(c, yanda = false) {
    if (yanda) await esKur(c);
    else {
      ilkIstek = true;
      await (applySoz = apply(c));
    }
    const set = yanda ? es : cur, ayar = yanda ? esCfg : cfg;
    if (!set || !ayar || ayar.beden !== c.beden) throw new Error('avatar yüklenemedi');
    const eksik = seciliMeshler(set, ayar).filter((m) => !set.parts[m]);
    if (eksik.length) throw new Error('parça inmedi: ' + eksik.join(', '));
    await Promise.all(Object.values(set.skinCache));
    return { set, ayar };
  },
  /** Sahnede kim var: a ortada, b yanında (null: tek başına) */
  kadro(a, b = null) {
    for (const s of [cur, es]) if (s) s.model.visible = false;
    cur = a.set;
    cfg = a.ayar;
    es = b?.set ?? null;
    esCfg = b?.ayar ?? null;
    for (const s of [cur, es]) if (s) scene.add(s.model), (s.model.visible = true), s.model.position.set(0, 0, 0);
  },
  /** Duruş baştan ve hep aynı tohumla kurulur: aynı avatar her seferinde aynı kareleri verir */
  durus(set, ad, tohum) {
    set.durusAd = null;
    durusDegis(set, ad, tohum);
    set.gecis = null;
  },
  /** Kayıt inip başlayana kadar bekler; null: dansı anında bırakır */
  async dans(id) {
    dans = id || null;
    if (!dans) {
      for (const s of [cur, es]) if (s) {
        dansBaslat(s, null);
        for (const a of s.dansBiten?.a ?? []) a.stop();
        s.dansBiten = s.gecis = null;
        s.dansK = 0;
      }
      dansW = 0;
      return;
    }
    for (const s of [cur, es]) if (s) await dansYukle(s.man.beden, ciftDans.klip(dans, s, cur, es));
    dansDagit();
    await new Promise((r) => setTimeout(r));
    if ([cur, es].some((s) => s && !s.dansAkt)) throw new Error('dans başlamadı: ' + id);
  },
  /** Bir adım (çizmeden): loop() ile aynı sıra, saat yerine verilen süreyle */
  adim(t, dt, yaw) {
    spin.yaw = spin.target = yaw;
    spin.vel = 0;
    cur.model.rotation.y = yaw;
    animate(t, dt);
    esCanlandir(t, dt);
    if (es) gorsel.kutu(ES_X / 2 - 0.7, ES_X / 2 + 0.7, Math.max(cur.H, es.H));
    else gorsel.kutu(0, 0, cur.H);
  },
  mendil: () => mendil?.mesh ?? null,
});

// ---------------- dış arayüz ----------------
const api = {
  set: (c) => {
    ilkIstek = true;
    applySoz = apply(c).catch((e) => post('hata', { mesaj: String(e) }));
    return applySoz;
  },
  focus: (f) => odakla(f),
  inset: (v) => {
    ustBos = Number(v?.ust ?? 0);
    altBos = Number(v?.alt ?? 0);
    sagBos = Number(v?.sag ?? 0);
    ortuPx = Number(v?.ortu ?? 0);
    // Avatar daha görünmediyse beklemeden yerine geçsin (ilk karede kaymasın)
    if (!gorundu) Object.assign(bos, { ust: ustBos, alt: altBos });
    applyOffset();
    yukYeri();
  },
  // Yanında sevgilin: onun avatar ayarı ya da null
  es: (c) => esKur(c),
  // Pencerenin ardındaki vakit: 'safak' | 'gunduz' | 'aksam' | 'gece'
  vakit: (v) => v && mekan.vakit?.(v), // önbellekten eski mekan.js gelirse sessizce geçilir
  // mekân: { ad: 'oda'|'teras'|'sahne'|'sade', dolap: gardırop açık mı }
  sahne: (v) => {
    if (!v) return;
    if (v.ad && v.ad !== mekan.ad) {
      mekan.sec(v.ad, cur?.man.beden || (q.get('b') === 'erkek' ? 'erkek' : 'kadin'));
      gez.x = gez.v = gez.yaw = 0;
      mekan.kok.position.x = 0;
    }
    dolapIstek = !!v.dolap;
  },
  dance: (id) => {
    id = id || null;
    if (id === dans) return;
    dans = id;
    dansDagit();
  },
  // Duruş: { kadin, erkek } → DURUSLAR adı (null: varsayılan)
  durus: (v) => {
    Object.assign(durusIstek, v || {});
    if (cur) durusDegis(cur, durusIstek[cur.man.beden]);
  },
  yaw: (y) => (spin.target = y),
  portrait: async () => {
    await dokuHazir;
    return new Promise((res) => {
      portreReq = res;
      donguBaslat(); // duraklamışken de çekilsin
    });
  },
  // Görünmüyorken çizimi durdur (true) / sürdür (false)
  duraklat: (v) => {
    durakli = !!v;
    if (!durakli) donguBaslat();
  },
  defaults: async (beden) => defaults((await loadSet(beden)).man),
  onizle: async ({ kat, ids, veri }) => {
    await ayarOtursun();
    await dokuHazir;
    // görüntüleyici başka bedendeyse (ayar daha gelmediyse) yanlış önizleme çekme
    const bos = () => Object.fromEntries(ids.map((id) => [id ?? '__yok', null]));
    if (!cur || !cfg || cfg.beden !== cur.man.beden) return bos();
    const no = (onizNo[kat] = (onizNo[kat] ?? 0) + 1);
    // aynı bölüm için daha yeni bir istek geldiyse kuyruktaki eskiler çekilmeden düşer
    for (let i = onizKuyruk.length - 1; i >= 0; i--) {
      if (onizKuyruk[i].kat === kat && onizKuyruk[i].no !== no) onizKuyruk.splice(i, 1)[0].res(null);
    }
    const ayri = true; // dosyası olmayan parçada sacYukle hemen döner
    const sozler = [];
    for (const id of ids) {
      // dosyası ayrı olanlar sırayla iner ve iner inmez çekilir (hepsi birden inip ekranı dondurmasın)
      if (kat === 'kombin' && cur && veri?.[id]) {
        for (const mesh of seciliMeshler(cur, { giysi: veri[id] })) await sacYukle(cur, mesh);
      } else if (ayri && cur) {
        // üst ya da alt önizlenirken öbür yarı da, takımda iki parçası birden insin (çıplak kalmasın)
        const gerek = ['ust', 'alt', 'tam'].includes(kat) ? seciliMeshler(cur, varyant(cfg, kat, id)) : [sacMesh(cur, id, kat)];
        const yeni = gerek.some((m) => m && !cur.parts[m]);
        for (const mesh of gerek) await sacYukle(cur, mesh);
        // yeni inen dosyalar arasında kısa nefes: hazırlık işleri art arda binip arayüzü dondurmasın
        if (yeni) await new Promise((r) => setTimeout(r, 70));
      }
      if (onizNo[kat] !== no) {
        sozler.push(Promise.resolve(null));
        continue;
      }
      sozler.push(new Promise((res) => onizKuyruk.push({ kat, id, res, no, veri: veri?.[id], beden: cur.man.beden })));
      donguBaslat(); // duraklamışken de çekilsin
    }
    const list = await Promise.all(sozler);
    return Object.fromEntries(ids.map((id, i) => [id ?? '__yok', list[i]]));
  },
  manifest: async (beden) => (await loadSet(beden)).man,
  // Hikâye kareleri (hikaye-poz.js): { ben, es, istenen?, kapat? } → PozSeti (src/lib/hikaye/tur.ts)
  pozlar: async (istek) => {
    const { pozlariCek } = await import('./hikaye-poz.js');
    return pozlariCek(pozOrtam(), istek);
  },
};
window.hohlaAvatar = api;
// Geliştirme kancaları yalnızca yerel sunucuda (yayındaki sitede açık kalmasın)
const yerelGelistirme = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
if (yerelGelistirme) window.hohlaGelistir = (fn) => fn({ cur, es, cfg, THREE, renderer, scene, camera, gez, spin, mekan, dolapIstek, animate, esCanlandir, ciftDans, golge, gorsel, ortam: ortamGuncelle }); // GEÇİCİ
// Tanı: görünen parçalar ve malzeme renkleri (geliştirme sırasında kontrol için)
if (yerelGelistirme) window.hohlaTani = () => cur && Object.entries(cur.parts).filter(([, p]) => p.obj.visible).map(([n, p]) => { const ms = meshesOf(p.obj); const g = ms[0]?.geometry; const at = {}; for (const [k, v] of Object.entries(g?.attributes || {})) if (k.startsWith('_')) { let lo = 1e9, hi = -1e9; for (let i = 0; i < v.count; i++) { const x = v.getX(i); lo = Math.min(lo, x); hi = Math.max(hi, x); } at[k] = [+lo.toFixed(3), +hi.toFixed(3)]; } return { at, n, renk: '#' + [].concat(ms[0].material)[0].color.getHexString(), kose: g?.attributes.position.count, kat: !!g?.attributes._kat, bb: g && (g.computeBoundingBox(), [g.boundingBox.min.y.toFixed(3), g.boundingBox.max.y.toFixed(3)]) }; });
window.addEventListener('message', async (e) => {
  // Yalnızca aynı sitedeki uygulama (web iframe) komut verebilir; telefonda veri injectJavaScript ile gelir
  if (e.origin !== location.origin) return;
  let m = e.data;
  if (typeof m === 'string') {
    try {
      m = JSON.parse(m);
    } catch {
      return;
    }
  }
  if (!m || m.target !== 'hohla-avatar') return;
  if (m.type === 'set') api.set(m.data);
  if (m.type === 'focus') api.focus(m.data);
  if (m.type === 'inset') api.inset(m.data);
  if (m.type === 'dance') api.dance(m.data);
  if (m.type === 'sahne') api.sahne(m.data);
  if (m.type === 'durus') api.durus(m.data);
  if (m.type === 'yaw') api.yaw(m.data);
  if (m.type === 'es') api.es(m.data);
  if (m.type === 'vakit') api.vakit(m.data);
  if (m.type === 'duraklat') api.duraklat(m.data);
  if (m.type === 'portre') post('portre', { data: await api.portrait() });
  if (m.type === 'manifest') post('manifest', { data: await api.manifest(m.data) });
  if (m.type === 'pozlar') pozGonder(m.data);
  if (m.type === 'onizle') post('onizleme', { istek: m.data.istek, data: await api.onizle(m.data) });
});

/** Pozlar büyük (~0,7 MB): her poz bitince ayrı ileti gider, sonda 'pozlar' */
async function pozGonder({ istek = 0, ...v }) {
  try {
    await api.pozlar({ ...v, her: (ad, poz) => post('poz', { istek, ad, poz }) });
    post('pozlar', { istek, tamam: true });
  } catch (e) {
    post('pozlar', { istek, tamam: false, mesaj: String(e) });
  }
}
api.pozGonder = pozGonder; // telefonda injectJavaScript buradan çağırır

// Yükleniyor yazısı da avatarın duracağı alanın ortasında dursun
function yukYeri() {
  yuk.style.paddingTop = `${ustBos}px`;
  yuk.style.paddingBottom = `${altBos}px`;
}
yukYeri();
resize();
donguBaslat();
const first = q.get('cfg');
const ilkBeden = q.get('b') === 'erkek' ? 'erkek' : 'kadin';
if (first) api.set(JSON.parse(first));
else {
  loadSet(ilkBeden).catch(() => {});
  // Uygulama ayarını hemen gönderir; tek başına açıldıysa (test sayfası) varsayılan gösterilir
  setTimeout(() => {
    if (!ilkIstek) api.set({ beden: ilkBeden });
  }, 2500);
}
if (q.get('dans')) api.dance(q.get('dans'));
post('hazir');

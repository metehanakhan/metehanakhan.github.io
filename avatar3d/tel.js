// Saç ve sakal teli çizimi: her örnek, içinde onlarca ince kıl bulunan bir tutamdır. Kökte dolu ve kapatıcı,
// uca doğru kıl kıl açılır; yüzeye yatık durur, bu yüzden saç kütle gibi, ucu saç gibi görünür.
import * as THREE from 'three';
import { rastgele, tamOrtu } from './kil.js';
import { GIYSI } from './sac3d.js';

const KOL = 16, W_KOK = 64;
const G = new THREE.Vector3();
/**
 * nok: Float32Array n*K*4 (metre, w: gövdeye bağlılık) · tutamlar: [{kose, en (yarı en m), kil (kıl sayısı), don (burulma), uc (uç dağınıklığı), kat (0 dip 1 üst), r, n?: yüzey normali}]
 * yumru: {mer, yari} verilirse normal kafanın yumuşak biçiminden, verilmezse tutamın kendi normalinden gelir
 */
export function telCiz(kaynak, nok, K, tutamlar, { bol = 2, yumru, ombre, govdeKemik = 0, golgeKat = 0.6, dip = 0.5, kokDagin = 0.4, kadin = false, acik = false, sivri = false, adim, isiklandir }) {
  // adim: ana tutamın boyuna bölünüşü. Kısa ve ince kıllar (k.az: kendi bölünüşü) ayrı, çok daha hafif ağlarda çizilir; doku ve malzeme ortaktır.
  // Örnekler karışık sıralanır: uzakta yalnız ilk bölümü çizilir, kalanı biraz genişler (uKalin), saç seyrelmiş durmaz.
  const GK = kaynak.geometry, n = tutamlar.length, SI = GK.attributes.skinIndex, SW = GK.attributes.skinWeight;
  const agKur = (ince) => {
    const g = new THREE.InstancedBufferGeometry(), t = [], ix = [], kaba = ince > 3 && ince % 2 === 0;
    for (let i = 0; i <= ince; i++) { const y = (i * (K - 1)) / ince; t.push(-1, y, 0, 1, y, 0); }
    const serit = (ad) => { for (let i = 0; i < ince; i += ad) { const a = i * 2, b = (i + ad) * 2; ix.push(a, a + 1, b, a + 1, b + 1, b); } };
    serit(1);
    const INCE = [0, ix.length];
    if (kaba) serit(2);
    g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(t.length).fill(1), 3));
    g.setIndex(ix);
    return { g, INCE, KABA: kaba ? [INCE[1], ince * 3] : INCE };
  };
  const at = new Float32Array(n * 4), ek = new Float32Array(n * 4), nr = new Float32Array(n * 4), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), no = new Map();
  tutamlar.forEach((k, i) => {
    const ka = k.kar ? i : 'k' + k.kose;
    if (!no.has(ka)) no.set(ka, { s: no.size, kar: k.kar ?? [[k.kose, 1]] });
    at.set([i, k.r, k.en, 1 - k.kat], i * 4);
    ek.set([k.kil, k.don ?? 0, k.uc ?? 0.35, k.dip ?? dip], i * 4);
    nr.set([k.n?.x ?? 0, k.n?.y ?? 0, k.n?.z ?? 0, no.get(ka).s], i * 4);
    for (let e = 0; e < 4; e++) (si[i * 4 + e] = SI.getComponent(k.kose, e)), (sw[i * 4 + e] = SW.getComponent(k.kose, e));
  });
  const oncelik = rastgele(4271), obek = new Map();
  tutamlar.forEach((k, i) => { if (k.en <= 0) return; const a = k.az ?? adim ?? (K - 1) * bol; (obek.get(a) ?? obek.set(a, []).get(a)).push([oncelik(), i]); });
  const ana = adim ?? (K - 1) * bol, aglar = [...(obek.has(ana) ? [] : [[ana, []]]), ...obek].map(([a, l]) => {
    const e = { ...agKur(a), az: a !== ana ? a : 0, n: l.length };
    l.sort((p, q) => p[0] - q[0]);
    for (const [ad, x] of [['aTel', at], ['aEk', ek], ['aN', nr], ['skinIndex', si], ['skinWeight', sw]]) {
      const y = new x.constructor(l.length * 4);
      l.forEach(([, i], j) => { for (let e2 = 0; e2 < 4; e2++) y[j * 4 + e2] = x[i * 4 + e2]; });
      e.g.setAttribute(ad, new THREE.InstancedBufferAttribute(y, 4));
    }
    e.g.instanceCount = l.length;
    return e;
  }).sort((p, q) => p.az - q.az);
  const W = K * KOL, H = Math.ceil(n / KOL), veri = new Float32Array(W * H * 4);
  veri.set(nok);
  const doku = new THREE.DataTexture(veri, W, H, THREE.RGBAFormat, THREE.FloatType);
  doku.needsUpdate = true;
  const HK = Math.max(1, Math.ceil(no.size / W_KOK)), kay = new Float32Array(W_KOK * HK * 4), kayDoku = new THREE.DataTexture(kay, W_KOK, HK, THREE.RGBAFormat, THREE.FloatType);
  kayDoku.needsUpdate = true;
  const u = {
    uNok: { value: doku }, uKay: { value: kayDoku }, uPik: { value: 0.0005 }, uKalin: { value: 1 }, uGovde: { value: govdeKemik }, uSapka: { value: 9 }, uSapkaE: { value: 0.12 }, uAtki: { value: -9 }, uSapkaM: { value: new THREE.Vector4(0, 0, 0, 0) }, uKok: { value: kokDagin },
    uMer: { value: yumru?.mer ?? new THREE.Vector3() }, uYari: { value: yumru?.yari ?? new THREE.Vector3(1, 1, 1) }, uBas: { value: yumru?.bas ?? new THREE.Vector3(1, 1, 1) }, ...ombre,
  };
  let giysi = null;
  if (kadin) {
    giysi = new THREE.DataTexture(new Float32Array(GIYSI.en * GIYSI.boy * 4), GIYSI.en, GIYSI.boy, THREE.RGBAFormat, THREE.FloatType);
    giysi.needsUpdate = true;
    u.uGiysi = { value: giysi };
  }
  const NOKTA = `int nI = min(int(position.y + 0.001), ${K - 2});
float nF = position.y - float(nI);
vec4 n0 = nokta(max(nI - 1, 0)), n1 = nokta(nI), n2 = nokta(nI + 1), n3 = nokta(min(nI + 2, ${K - 1}));
vec4 nW = 0.5 * (2.0 * n1 + (n2 - n0) * nF + (2.0 * n0 - 5.0 * n1 + 4.0 * n2 - n3) * nF * nF + (3.0 * n1 - n0 - 3.0 * n2 + n3) * nF * nF * nF);
nW.w = clamp(nW.w, 0.0, 1.0);
vec3 nP = nW.xyz;
float atkiIc = 0.0;
${kadin ? `{ // omuzda giysinin kalınlığı kadar dışarı
  vec2 gp = clamp(vec2(nP.x * 100.0 + 16.0, (uMer.y - 0.09 - nP.y) * 50.0), vec2(0.0), vec2(${GIYSI.en - 1}.0, ${GIYSI.boy - 1}.0) - 0.001);
  ivec2 gi = ivec2(gp);
  vec2 gf = fract(gp);
  vec3 gd = mix(mix(texelFetch(uGiysi, gi, 0).xyz, texelFetch(uGiysi, gi + ivec2(1, 0), 0).xyz, gf.x), mix(texelFetch(uGiysi, gi + ivec2(0, 1), 0).xyz, texelFetch(uGiysi, gi + ivec2(1, 1), 0).xyz, gf.x), gf.y);
  float gu = texelFetch(uGiysi, ivec2(0), 0).w, gw = smoothstep(uMer.y - 0.09 + 0.005 * gu, uMer.y - 0.14 + 0.02 * gu, nP.y); // gu: atkı var, pay halkanın tepesinde tamdır
  if (gu > 0.5) { // atkı: öndeki teller halkanın üstüne açılarak iner, arkadakiler halkanın içine girer (altından çıkmaz)
    gw = smoothstep(uMer.y - 0.075, uMer.y - 0.13, nP.y);
    float gy = nP.z - gd.z;
    atkiIc = step(nP.y, uMer.y - 0.125) * step(gy, 0.014);
    nP.x *= 1.0 + 0.07 * gw * smoothstep(0.0, 0.03, gy);
    gd.y = -0.022; // ensede hafif içeri toplanır
    gd.x = min(gd.x, 0.056);
  }
  float gz = nP.z - gd.z; // önle arka arasında pay sıfırdan geçer: ensede teller kırılıp zikzak yapmaz
  nP.z += gw * (gz > 0.0 ? gd.x : -gd.y) * smoothstep(0.0, 0.025, abs(gz));
}` : ''}
${yumru && ombre?.uOran ? `{ // kafatası dolgunluğu: yuz.js oranla() ile aynı
  float oy = (nP.y - uOranB[0].x) / uOranB[0].z * 100.0, oz = (nP.z - uOranB[0].y) / uOranB[0].z * 100.0;
  nP.x *= 1.0 + uOran * uOranB[1].x * smoothstep(-1.0, 6.0, oy);
  nP.y += uOran * uOranB[1].y * uOranB[0].z * smoothstep(3.0, 11.5, oy);
  nP.z -= uOran * uOranB[1].z * uOranB[0].z * (1.0 - smoothstep(-8.0, 1.0, oz)) * smoothstep(-4.0, 4.0, oy);
}` : ''}
${yumru ? `float sH = uSapka - nP.y - (nP.z - uSapkaM.x) * uSapkaE, sp = uSapka > 5.0 ? 0.0 : 1.0 - smoothstep(0.04, 0.1, sH); // sH: şapka kenarının altında kalan yükseklik
if (sp > 0.0) { vec2 sq = vec2(nP.x, nP.z - uSapkaM.x) / vec2(uSapkaM.y, nP.z > uSapkaM.x ? uSapkaM.z : uSapkaM.w); float sl = length(sq); nP.xz = vec2(0.0, uSapkaM.x) + (nP.xz - vec2(0.0, uSapkaM.x)) * mix(1.0, min(1.0, (1.0 + 3.5 * max(0.0, sH - 0.004)) / max(0.01, sl)), sp); }` : 'nP += texelFetch(uKay, ivec2(int(aN.w + 0.5) % ' + W_KOK + ', int(aN.w + 0.5) / ' + W_KOK + '), 0).xyz;'}
vec3 telD = mix(n2.xyz - n0.xyz, n3.xyz - n1.xyz, nF) + vec3(0.0, 1e-6, 0.0);
${yumru ? 'vec3 nR = nP - uMer; nR.y = max(nR.y, -0.35 * length(nR.xz)); vec3 telN = normalize(nR / (uYari * uYari));' : 'vec3 telN = aN.xyz;'}`;
  const kose = (sh, golge) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 aTel, aEk, aN;
uniform highp sampler2D uNok, uKay${kadin ? ', uGiysi' : ''};
uniform float uPik, uKalin, uAtki, uSapka, uSapkaE, uGovde;
uniform vec4 uSapkaM;
uniform vec3 uMer, uYari;
uniform vec3 uBas;
${ombre?.uOran ? 'uniform float uOran;\nuniform mat3 uOranB;' : ''}
varying vec3 vTel, vYan;
varying vec4 vKil, vEk;
varying float vOmbreY, vSapka;
varying vec3 vSac;
vec4 nokta(int i) { int n = int(aTel.x + 0.5); return texelFetch(uNok, ivec2((n % ${KOL}) * ${K} + i, n / ${KOL}), 0); }`)
      .replace('#include <skinning_vertex>', `mat4 telMat = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW;
if (nW.w > 0.0) telMat = telMat * (1.0 - nW.w) + getBoneMatrix(uGovde) * nW.w;
telMat = bindMatrixInverse * telMat * bindMatrix;
transformed = (telMat * vec4(transformed, 1.0)).xyz;`)
      .replace('#include <begin_vertex>', `${golge ? NOKTA : ''}
vec3 transformed = nP;
vOmbreY = nP.y;
vSac = aN.xyz;`)
      .replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
mat3 telM3 = mat3(modelViewMatrix * telMat);
vTel = normalize(telM3 * telD);
vec3 gN = normalize(telM3 * telN);
float kt = position.y / ${(K - 1).toFixed(1)};
float yar = aTel.z * (aTel.z > 0.001 ? uKalin : 1.0) * (${kadin ? (sivri ? '0.16 + 0.84 * smoothstep(0.0, 0.17, kt)' : acik ? 'mix(mix(0.1, 0.55, smoothstep(0.55, 0.25, aTel.w)), 1.0, smoothstep(0.0, mix(0.2, 0.1, smoothstep(0.55, 0.25, aTel.w)), kt))' : '0.55 + 0.45 * smoothstep(0.0, 0.1, kt)') : '0.7 + 0.3 * smoothstep(0.0, 0.12, kt)'}) * (1.0 - ${kadin ? "0.12" : "0.45"} * kt * kt)${golge && yumru ? ' * step(0.0, sH)' : ''} * step(uAtki, nP.y + nP.z * 0.32) * (1.0 - atkiIc), pik = -mvPosition.z * uPik;
vec3 yuzYan = normalize(cross(vTel, gN) + vec3(1e-5));
yuzYan = normalize(yuzYan * cos(aEk.y) + cross(vTel, yuzYan) * sin(aEk.y));
${golge ? 'vec3 yanD = yuzYan;' : `// yandan bakınca tutam incelip kaybolmasın: biraz göze döner
vec3 gozYan = normalize(cross(vTel, normalize(mvPosition.xyz)) + vec3(1e-5));
gozYan *= dot(gozYan, yuzYan) < 0.0 ? -1.0 : 1.0;
vec3 yanD = normalize(mix(yuzYan, gozYan, 0.35));`}
vYan = yanD;
float gen = yar <= 0.0 ? 0.0 : max(yar, pik);
vSapka = ${yumru ? 'sH' : '1.0'};
vKil = vec4(kt, aTel.y, yar <= 0.0 ? 0.0 : clamp(yar / gen, 0.0, 1.0), aTel.w);
vEk = vec4(position.x, aEk.x, aEk.z, aEk.w);
mvPosition.xyz += yanD * gen * position.x;
gl_Position = projectionMatrix * mvPosition;`);
  };
  const DESEN = `float karma(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
// x: örtme, y: kılın tonu, z: kılın yuvarlaklığı
vec3 kilDesen(float t) {
  float x = vEk.x * 0.5 + 0.5, s = vKil.y * 917.0, us = x * vEk.y, fw = max(fwidth(us), 1e-4);
  // uzaklaştıkça kıllar ikişer dörder birleşir: her zaman birkaç piksellik teller görünür, nokta nokta olmaz
  float kt2 = exp2(max(0.0, ceil(log2(fw * 2.4)))), nk = vEk.y / kt2;
  us /= kt2;
  fw /= kt2;
  float tek = step(1.5, nk);
  float id = floor(us) + kt2 * 13.0, f = fract(us), r = karma(vec2(id + 3.0, s)), r2 = karma(vec2(id + 71.0, s));
  float boy = 1.0 - vEk.z * r - 0.4 * vEk.z * vEk.x * vEk.x;
  float uc = clamp(t / max(boy, 0.05), 0.0, 2.0);
  float bosluk = 0.02 + min(0.9, 0.5 + vEk.z) * smoothstep(mix(0.8, 0.35, min(1.0, vEk.z * 2.5)), 1.0, uc);
  float prof = mix(1.0 - abs(vEk.x), 1.0 - abs(2.0 * f - 1.0), tek), ke = max(fw, 0.75 * fwidth(vEk.x) * (1.0 - tek)); // birkaç piksellik tutam nokta nokta kırılmaz
  float a = smoothstep(bosluk - ke - 0.04, bosluk + ke + 0.04, prof) * mix(1.0, 1.0 - bosluk, 0.35);
  // eni birkaç pikselin altına inen telde desen piksel ortasından okunur ve tel boyunca bir var bir yok olur (nokta nokta).
  // Orada desen yerine ortalama örtme kullanılır: kenarı geometri yumuşatır, tel incelirken kesilmez, soluklaşır
  a = mix(a, 1.0 - 0.55 * bosluk, smoothstep(0.45, 0.8, fwidth(vEk.x)));
  a *= 1.0 - smoothstep(0.85, 1.0, uc);
  float kk = min(1.0, uKok * 2.5);
  a *= smoothstep(0.02 * kk + 0.12 * r2 * uKok, 0.05 * kk + 0.3 * r2 * uKok, t);
  return vec3(a, r2, mix(0.55, 1.0, prof));
}`;
  const mt = new THREE.MeshStandardMaterial({ color: '#2a1d14', roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
  mt.alphaToCoverage = true;
  tamOrtu(mt);
  mt.onBeforeCompile = (sh) => {
    kose(sh, false);
    sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', `${NOKTA}\nvec3 objectNormal = telN;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vTel, vYan;
varying vec4 vKil, vEk;
varying float vOmbreY, vSapka;
varying vec3 vSac;
uniform vec3 uUcRenk;
uniform float uKok;
${ombre ? 'uniform float uOmbre, uKonum, uYumusak, uUst, uAlt;' : ''}
${DESEN}`)
      .replace('#include <map_fragment>', `if (vKil.z <= 0.001 || vSapka < 0.0) discard;
vec3 kd = kilDesen(vKil.x);
${kadin ? `// kökten uca: her tutam kendi yerinde açılır, araya erken açılan ince teller karışır (balyaj); düz bant olmaz
float sy = ${acik && ombre ? 'mix(vKil.x * vSac.x + vSac.y, (uUst - vOmbreY) * 2.7, 0.75)' : 'vKil.x * vSac.x + vSac.y'}, yum = smoothstep(0.3, 0.7, uYumusak), tn = (vSac.z - 0.5) * smoothstep(0.02, 0.3, sy);
if (uOmbre > 0.5) {
  float g = smoothstep(uKonum + 0.08 - uYumusak * 0.4, uKonum + 0.08 + uYumusak * 0.5, sy + tn * 0.12 + (kd.y - 0.5) * 0.12);
  g = max(g, smoothstep(0.62, 0.95, fract(vSac.z * 1.7 + vKil.y * 5.3)) * mix(0.06, 0.11, yum) * smoothstep(uKonum * 0.55, uKonum + 0.3, sy));
  g *= mix(1.0, 0.3, smoothstep(uUst - 0.115, uUst - 0.05, vOmbreY)) * smoothstep(0.06, 0.32, sy); // tepe hep kök renginde kalır
  diffuseColor.rgb = mix(diffuseColor.rgb, uUcRenk, g);
}
diffuseColor.rgb *= (1.0 + tn * 0.16) * vec3(1.0 + tn * 0.05, 1.0, 1.0 - tn * 0.07) * mix(0.9, 1.0, smoothstep(0.0, 0.2, sy));` : ombre ? 'if (uOmbre > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, uUcRenk, smoothstep(uKonum - uYumusak * 0.5, uKonum + uYumusak * 0.5, clamp((uUst - vOmbreY) / max(uUst - uAlt, 0.001), 0.0, 1.0)));' : ''}
diffuseColor.rgb *= ${kadin ? 'mix(1.0, 0.84 + 0.22 * kd.y + 0.1 * vKil.y, 0.35 + 0.65 * smoothstep(0.03, 0.3, sy))' : '(0.72 + 0.38 * kd.y + 0.22 * vKil.y)'} * (0.62 + 0.42 * kd.z) * mix(vEk.w, ${kadin ? '1.0' : '1.3'}, smoothstep(0.0, 0.55, vKil.x)) * (1.0 - ${golgeKat.toFixed(2)} * vKil.w);
diffuseColor.a = vKil.z * kd.x;
if (diffuseColor.a < 0.02) discard;`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize(normalize(vNormal) + normalize(vYan) * vEk.x * 0.22);\nvec3 nonPerturbedNormal = normal;');
  };
  mt.customProgramCacheKey = () => `hohla-tel${K}${kadin ? (acik ? 'ka' : sivri ? 'ks' : 'k') : ''}${yumru ? 'y' : ''}${ombre ? 'o' : ''}${ombre?.uOran ? 'r' : ''}${golgeKat}`;
  isiklandir(mt);
  const gm = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  gm.onBeforeCompile = (sh) => kose(sh, true);
  gm.customProgramCacheKey = () => `hohla-tel-golge${K}${kadin ? (acik ? 'ka' : sivri ? 'ks' : 'k') : ''}${yumru ? 'y' : ''}${ombre?.uOran ? 'r' : ''}`;
  const mesler = aglar.map((e) => {
    const m = new THREE.SkinnedMesh(e.g, mt);
    m.customDepthMaterial = gm;
    m.castShadow = !!yumru && !e.az; // kısa kılların gölgesi ana tutamınkinin içindedir
    m.onBeforeShadow = () => e.g.setDrawRange(...e.KABA);
    m.bind(kaynak.skeleton, kaynak.bindMatrix);
    m.frustumCulled = false;
    m.receiveShadow = true;
    // köşe sayısı örnek sayısından bağımsızdır: three.js küreyi/kutuyu köşelerden hesaplamaya kalkmasın (az telli ağda çöker)
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(...(at.length ? nok.slice(0, 3) : [0, 0, 0])), 0.4);
    m.raycast = () => {};
    return m;
  }), kil = mesler[0];
  kil.position.copy(kaynak.position);
  kil.quaternion.copy(kaynak.quaternion);
  kil.scale.copy(kaynak.scale);
  for (const m of mesler.slice(1)) { m.userData.kil = true; m.bind(kaynak.skeleton, kaynak.bindMatrix); kil.add(m); }
  Object.assign(kil.userData, { kil: true, ombre, giysi, sapka: u.uSapka, sapkaE: u.uSapkaE, sapkaM: u.uSapkaM, atki: u.uAtki });
  // Yüz şekli ve mimik: ağın o anki şekil ağırlıkları köklere işlenir (yalnız değişince)
  const etki = [], sonAg = [], koseler = [...no.values()].map((x) => x.kar);
  if (!yumru) (GK.morphAttributes.position ?? []).forEach((ma, k) => {
    let en = 0;
    const d = new Float32Array(koseler.length * 3);
    for (let i = 0; i < koseler.length; i++) for (let e = 0; e < 3; e++) (d[i * 3 + e] = koseler[i].reduce((t, [k, w]) => t + w * ma.getComponent(k, e), 0)), (en = Math.max(en, Math.abs(d[i * 3 + e])));
    if (en > 1e-4) etki.push([k, d]);
  });
  const boyut = new THREE.Vector2(), kafaKemik = kaynak.skeleton.bones.find((x) => x.name === 'head') ?? kaynak.skeleton.bones[0];
  kil.onBeforeRender = (r, _s, cam) => {
    r.getDrawingBufferSize(boyut);
    u.uPik.value = (0.62 * Math.tan(((cam.fov ?? 28) * Math.PI) / 360)) / Math.max(1, boyut.y);
    const uzak = cam.position.distanceTo(G.setFromMatrixPosition(kafaKemik.matrixWorld));
    // Boydan (telefonda ~0.00037, ikiniz varken 0.00044) seyrek ağ: tel bir piksel, fark görünmez, saçın üçgeni yarıya iner
    // daha uzakta (boydan ve ikinci avatarda) ince ön kılların çoğu, tutamların bir bölümü de çizilmez; kalanlar o kadar genişler
    const px = u.uPik.value * uzak, pay = px > 0.0003 ? (px > 0.0005 ? 0.5 : 0.62) : px > 0.0002 ? 0.8 : 1;
    u.uKalin.value = 1 / Math.sqrt(pay) ** 1.3;
    for (const e of aglar) {
      e.g.setDrawRange(...(px > 0.0003 ? e.KABA : e.INCE));
      e.g.instanceCount = Math.ceil(e.n * (e.az > 8 ? Math.sqrt(pay) : e.az && pay < 0.7 ? pay * 0.7 : pay));
    }
    const inf = kaynak.morphTargetInfluences;
    if (!etki.some(([k]) => Math.abs((inf[k] ?? 0) - (sonAg[k] ?? 0)) > 1e-4)) return;
    kay.fill(0);
    for (const [k, d] of etki) {
      const w = (sonAg[k] = inf[k] ?? 0);
      if (w) for (let i = 0; i < koseler.length; i++) for (let e = 0; e < 3; e++) kay[i * 4 + e] += d[i * 3 + e] * w;
    }
    kayDoku.needsUpdate = true;
  };
  mt.addEventListener('dispose', () => (doku.dispose(), giysi?.dispose(), kayDoku.dispose(), gm.dispose()));
  return kil;
}

// ---------------- deri boyası ----------------
// Kafanın deri dokusu üstüne ince bir boya: sakal gölgesi, fade geçişi, saç dibi. Köşe rengi değil doku olduğu için yumuşak ve düzgün biter.
const EN = 1024;
const konumlar = new WeakMap();
/** Dokunun kafaya düşen noktaları ve bağlama duruşundaki yerleri (cm) */
function konumHarita(beden) {
  if (konumlar.has(beden)) return konumlar.get(beden);
  const GG = beden.geometry, P = GG.attributes.position, UV = GG.attributes.uv, ix = beden.userData.idx0 ?? GG.index.array;
  let ust = 0;
  for (let i = 0; i < P.count; i++) ust = Math.max(ust, P.getY(i));
  const yer = new Int32Array(EN * EN).fill(-1), nokta = [], pos = [];
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]];
    if (P.getY(a) < ust - 0.32 || Math.abs(P.getX(a)) > 0.1) continue;
    const ax = UV.getX(a) * EN - 0.5, ay = UV.getY(a) * EN - 0.5, bx = UV.getX(b) * EN - 0.5, by = UV.getY(b) * EN - 0.5, cx = UV.getX(c) * EN - 0.5, cy = UV.getY(c) * EN - 0.5;
    const al = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(al) < 1e-9) continue;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy)) - 5); y <= Math.min(EN - 1, Math.max(ay, by, cy) + 5); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx)) - 5); x <= Math.min(EN - 1, Math.max(ax, bx, cx) + 5); x++) {
      const v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / al, w1 = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / al, w = 1 - w1 - v, o = y * EN + x, ic = Math.min(w1, v, w) >= 0;
      // kenardan birkaç nokta taşar (dikişte çizgi kalmasın); üçgenin içi hep kazanır
      if (Math.min(w1, v, w) * Math.sqrt(Math.abs(al)) < -5 || (!ic && yer[o] >= 0)) continue;
      let j = yer[o];
      if (j < 0) (j = yer[o] = nokta.length), nokta.push(o);
      for (let e = 0; e < 3; e++) pos[j * 3 + e] = (P.getComponent(a, e) * w + P.getComponent(b, e) * w1 + P.getComponent(c, e) * v) * 100;
    }
  }
  const h = { nokta, pos: Float32Array.from(pos) };
  konumlar.set(beden, h);
  return h;
}
// Derinin doğal renk oynaması: birkaç milimetrelik kan ve güneş öbekleri (0 = düz)
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s) - 0.5; };
const gur = (x, y, z) => {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z);
  let t = 0;
  for (let i = 0; i < 8; i++) t += h3(X + (i & 1), Y + ((i >> 1) & 1), Z + (i >> 2)) * (i & 1 ? a : 1 - a) * ((i >> 1) & 1 ? b : 1 - b) * (i >> 2 ? c : 1 - c);
  return t;
};
const kan = (x, y, z) => 0.42 * gur(x * 0.55 + 9, y * 0.55, z * 0.55) + 0.34 * gur(x * 1.9, y * 1.9 + 5, z * 1.9) + 0.3 * gur(x * 6.5, y * 6.5, z * 6.5 + 3);
/** sakal, sac, kas: (x,y,z cm) → 0..1 boya; dokunun ilk üç kanalı (dördüncüsü renk oynaması) */
export function deriBoya(beden, u, sakal, sac, kas, agiz) {
  const h = konumHarita(beden);
  const yeni = !u.value;
  u.value ??= Object.assign(new THREE.DataTexture(new Uint8Array(EN * EN * 4), EN, EN, THREE.RGBAFormat), { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
  const d = u.value.image.data;
  if (yeni) for (let i = 3; i < d.length; i += 4) d[i] = 128;
  if (yeni && agiz) {
    // dudağın doku üstündeki yeri (ince çizgiler yalnız orada)
    const kk = [1, 1, 0, 0], uv = (o) => [(o % EN) / EN, Math.floor(o / EN) / EN], bul = (X, Y) => {
      let e = 1e9, en = 0;
      h.nokta.forEach((o, j) => { const m = (h.pos[j * 3] - X) ** 2 + (h.pos[j * 3 + 1] - Y) ** 2 - 0.5 * h.pos[j * 3 + 2]; if (m < e) (e = m), (en = o); });
      return uv(en);
    };
    // ağzın iç yüzü dokuda başka yerdedir: yalnız dudağın çevresine bakılır
    const or = bul(0, agiz[0] - 1), sg = bul(1.5, agiz[0] - 1);
    u.agizYon.value = Math.abs(sg[0] - or[0]) > Math.abs(sg[1] - or[1]) ? 0 : 1;
    h.nokta.forEach((o, j) => {
      const x = Math.abs(h.pos[j * 3]), y = h.pos[j * 3 + 1], z = h.pos[j * 3 + 2];
      const [s, t] = uv(o);
      if (x > 3.2 || z < agiz[1] || Math.abs(y - agiz[0]) > 1.5 || Math.hypot(s - or[0], t - or[1]) > 0.075) return;
      (kk[0] = Math.min(kk[0], s)), (kk[1] = Math.min(kk[1], t)), (kk[2] = Math.max(kk[2], s)), (kk[3] = Math.max(kk[3], t));
    });
    u.agiz.value.set(...kk);
  }
  h.nokta.forEach((o, j) => {
    const x = h.pos[j * 3], y = h.pos[j * 3 + 1], z = h.pos[j * 3 + 2];
    d[o * 4] = 255 * Math.min(1, sakal(x, y, z));
    d[o * 4 + 1] = 255 * Math.min(1, sac(x, y, z));
    d[o * 4 + 2] = 255 * Math.min(1, kas(x, y, z));
    if (yeni) d[o * 4 + 3] = 255 * Math.min(1, Math.max(0, 0.5 + kan(x, y, z)));
  });
  u.value.needsUpdate = true;
}

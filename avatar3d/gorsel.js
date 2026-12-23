// Avatarın görünümü: yumuşak gölge, ortam yansıması, deri/saç/kumaş/göz ışıklandırması ve cihaza göre kalite.
// Mekânın kendi malzemelerine dokunmaz; buradaki her şey yalnız avatarların malzemelerine takılır.
import * as THREE from 'three';

const V3 = THREE.Vector3;

// Ortam yansıması: her mekân için birkaç ışıklı panelden kurulan küçük sanal stüdyo (bir kez, ön filtreli).
// p: [renk, güç, yön (x,y,z), en, boy]
const ORTAM = {
  oda: { zemin: '#2A1A18', ust: '#4A342C', p: [['#FFE2C0', 9, [-1.1, 1.0, 1.5], 1.5, 1.7], ['#FFC48A', 3.4, [1.7, 0.7, 0.9], 0.8, 1.6], ['#FF7A5A', 1.6, [-0.6, 0.9, -1.6], 1.6, 0.5], ['#9CC4FF', 2.6, [-1.9, 0.5, -0.3], 0.9, 1.6]] },
  teras: { zemin: '#2B1F2A', ust: '#5B4A66', p: [['#FFE0C2', 8, [-1.0, 1.0, 1.5], 1.6, 1.6], ['#FFC48A', 3, [1.6, 1.1, 0.7], 1.4, 0.5], ['#B99CFF', 3, [0.9, 0.7, -1.6], 1.6, 1]] },
  sahil: { zemin: '#4A2C30', ust: '#8A5468', p: [['#FFDDBC', 8, [-1.0, 1.0, 1.5], 1.6, 1.6], ['#FF9A50', 6, [1.5, 0.35, -1.0], 1.0, 1.4], ['#E87A8C', 3, [-1.6, 0.7, -0.7], 1.2, 1.4]] },
  kafe: { zemin: '#2A1A12', ust: '#4A3626', p: [['#FFE0BC', 9, [-1.1, 1.0, 1.5], 1.5, 1.7], ['#FFB870', 4, [1.5, 0.9, -0.8], 0.8, 1.5], ['#FFA860', 3, [-1.6, 0.9, -0.8], 0.8, 1.5]] },
  kar: { zemin: '#4A5078', ust: '#3A4470', p: [['#FFE6CC', 8, [-1.0, 1.0, 1.5], 1.6, 1.6], ['#FFB868', 4.5, [-1.6, 0.7, -0.8], 0.8, 1.5], ['#8FA8FF', 5, [1.6, 0.7, -0.8], 0.9, 1.6]] },
  bahce: { zemin: '#5E6B40', ust: '#A8AE92', p: [['#FFF0D4', 8, [-1.0, 1.1, 1.5], 1.7, 1.7], ['#FFDC98', 5, [1.4, 1.0, -0.9], 1.1, 1.5], ['#DCE8B8', 2, [-1.6, 0.5, -0.4], 1, 1.5]] },
  sahne: { zemin: '#1A1218', ust: '#33242E', p: [['#FFF0DC', 10, [-0.9, 1.5, 1.3], 1.0, 1.0], ['#FF9A62', 5, [1.7, 0.5, -0.6], 0.5, 1.9], ['#A884FF', 5, [-1.7, 0.5, -0.6], 0.5, 1.9]] },
  sade: { zemin: '#2B2730', ust: '#6A6270', p: [['#FFF1E0', 9, [-1.1, 1.1, 1.5], 1.6, 1.7], ['#FFD9B0', 3, [1.7, 0.6, 0.9], 0.8, 1.7], ['#CDB8FF', 3.2, [0.2, 0.8, -1.7], 2, 0.8]] },
};
const VAKIT_RENK = { gece: ['#8C86FF', 0.7], safak: ['#FFC7B0', 1.1], gunduz: ['#DDEBFF', 1.5], aksam: ['#FFA878', 1.15] };

function ortamKur(renderer, ad, vakit) {
  const o = ORTAM[ad] ?? ORTAM.sade;
  const s = new THREE.Scene();
  const kure = new THREE.SphereGeometry(6, 24, 12);
  const renk = new Float32Array(kure.attributes.position.count * 3);
  const a = new THREE.Color(o.zemin), b = new THREE.Color(o.ust), c = new THREE.Color();
  if (ad === 'teras' && VAKIT_RENK[vakit]) b.lerp(new THREE.Color(VAKIT_RENK[vakit][0]), 0.55).multiplyScalar(VAKIT_RENK[vakit][1]);
  for (let i = 0; i < renk.length / 3; i++) c.copy(a).lerp(b, Math.min(1, Math.max(0, kure.attributes.position.getY(i) / 9 + 0.5))).toArray(renk, i * 3);
  kure.setAttribute('color', new THREE.BufferAttribute(renk, 3));
  s.add(new THREE.Mesh(kure, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [r, g, yon, en, boy] of o.p) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(en * 1.6, boy * 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(r).multiplyScalar(g * 0.62), side: THREE.DoubleSide }));
    m.position.set(...yon).normalize().multiplyScalar(3.2);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  const p = new THREE.PMREMGenerator(renderer);
  const rt = p.fromScene(s, 0.035, 0.1, 20);
  p.dispose();
  s.traverse((x) => {
    x.geometry?.dispose();
    x.material?.dispose();
  });
  return rt;
}

// ---------- ince doku: gözenek ve kumaş örgüsü (tuvalde üretilir, dosya inmez) ----------
function normalDoku(yukseklik, n, guc) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  const im = g.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const h = (i, j) => yukseklik[((j + n) % n) * n + ((i + n) % n)];
      const dx = (h(x - 1, y) - h(x + 1, y)) * guc, dy = (h(x, y - 1) - h(x, y + 1)) * guc;
      const l = 1 / Math.hypot(dx, dy, 1), k = (y * n + x) * 4;
      im.data[k] = (dx * l * 0.5 + 0.5) * 255;
      im.data[k + 1] = (-dy * l * 0.5 + 0.5) * 255;
      im.data[k + 2] = (l * 0.5 + 0.5) * 255;
      im.data[k + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
const rast = (i, j) => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
// n x n, k hücreli döşenebilir gürültü
function gurultu(n, k, out, guc) {
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = (x / n) * k, v = (y / n) * k, i = Math.floor(u), j = Math.floor(v);
      const f = (t) => t * t * (3 - 2 * t), a = f(u - i), b = f(v - j);
      const r = (p, q) => rast(((p % k) + k) % k, ((q % k) + k) % k + k * 7);
      out[y * n + x] += guc * ((r(i, j) * (1 - a) + r(i + 1, j) * a) * (1 - b) + (r(i, j + 1) * (1 - a) + r(i + 1, j + 1) * a) * b);
    }
}
const DESEN = {
  // gözenek: küçük çukurlar + ince kırışıklık
  ten(n, h) {
    gurultu(n, 64, h, 0.3);
    gurultu(n, 16, h, 0.16);
    for (let q = 0; q < 1100; q++) {
      const x = rast(q, 3) * n, y = rast(q, 9) * n, r = 1.1 + rast(q, 5) * 1.3;
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) h[((Math.floor(y + j) + n) % n) * n + ((Math.floor(x + i) + n) % n)] -= 0.75 * Math.exp(-(i * i + j * j) / (r * r));
    }
  },
  // düz dokuma (gömlek, keten)
  dokuma(n, h) {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = Math.floor(x / 8) + Math.floor(y / 8); h[y * n + x] = a & 1 ? Math.sin(((x % 8) / 8) * Math.PI) : Math.sin(((y % 8) / 8) * Math.PI); }
    gurultu(n, 32, h, 0.4);
  },
  // kot: çapraz dimi
  dimi(n, h) {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = 0.7 * Math.abs(Math.sin(((x + y * 2) / 8) * Math.PI)) + 0.3 * Math.sin((x / 4) * Math.PI);
    gurultu(n, 64, h, 0.5);
  },
  // triko: V ilmekler
  orgu(n, h) {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x % 16) / 16, v = ((y + (u < 0.5 ? u : 1 - u) * 20) % 12) / 12; h[y * n + x] = Math.sin(u * Math.PI * 2 - (u > 0.5 ? Math.PI : 0)) * (0.55 + 0.45 * Math.sin(v * Math.PI)); }
    gurultu(n, 64, h, 0.35);
  },
  // yün, kaşe: karışık lif
  yun(n, h) {
    gurultu(n, 64, h, 0.7);
    gurultu(n, 32, h, 0.6);
    gurultu(n, 16, h, 0.4);
  },
  // deri: damarlı yüzey
  deri(n, h) {
    const b = new Float32Array(n * n);
    gurultu(n, 32, b, 1);
    gurultu(n, 16, b, 0.6);
    for (let i = 0; i < h.length; i++) h[i] = Math.pow(Math.abs(b[i] - 0.8) * 2, 0.5);
  },
};
const desenler = {};
/** Desenin normal dokusu; tekrar = doku karesinin 1 birimlik uv'de kaç kez döşendiği */
export function desen(ad, tekrar) {
  const anahtar = ad + '|' + tekrar;
  if (desenler[anahtar]) return desenler[anahtar];
  if (!desenler[ad]) {
    const n = 128, h = new Float32Array(n * n);
    DESEN[ad](n, h);
    desenler[ad] = normalDoku(h, n, 1.6);
  }
  const t = desenler[ad].clone();
  t.repeat.set(tekrar, tekrar);
  t.needsUpdate = true;
  return (desenler[anahtar] = t);
}

/** Ağın uv yoğunluğu: 1 birim uv kaç metre (kumaş örgüsü her parçada aynı irilikte görünsün) */
export function uvMetre(geo) {
  const p = geo.attributes.position, u = geo.attributes.uv, ix = geo.index?.array;
  if (!u || !ix) return 1;
  let a3 = 0, a2 = 0;
  const a = new V3(), b = new V3(), c = new V3();
  for (let i = 0; i < ix.length; i += 3 * Math.max(1, Math.floor(ix.length / 3 / 600))) {
    const [x, y, z] = [ix[i], ix[i + 1], ix[i + 2]];
    a.fromBufferAttribute(p, x);
    b.fromBufferAttribute(p, y).sub(a);
    c.fromBufferAttribute(p, z).sub(a);
    a3 += b.cross(c).length();
    a2 += Math.abs((u.getX(y) - u.getX(x)) * (u.getY(z) - u.getY(x)) - (u.getX(z) - u.getX(x)) * (u.getY(y) - u.getY(x)));
  }
  return a2 > 0 ? Math.sqrt(a3 / a2) : 1;
}

// ---------- malzeme yamaları ----------
// Arkadan gelen kenar ışığı yalnız siluetin kenarında kalır (eskiden burun yanına mor, yanağa turuncu leke düşüyordu)
const KENAR = `float kenarPay(const in vec3 l, const in vec3 n, const in vec3 v) {
  float f = 1.0 - saturate(dot(n, v));
  return mix(1.0, f * f * f * 1.2, smoothstep(0.05, -0.25, l.z));
}`;
const TEN = `${KENAR}
void RE_Direct_Ten(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  float ndl = dot(geometryNormal, directLight.direction);
  vec3 isik = directLight.color * kenarPay(directLight.direction, geometryNormal, geometryViewDir) * mix(1.0, 0.4, step(directLight.direction.z, -0.05));
  // arkadan ve yandan gelen renkli ışık tende boya gibi durmasın: rengi yumuşar, parlaklığı kalır
  isik = mix(isik, vec3(1.06, 0.97, 0.88) * dot(isik, vec3(0.3, 0.59, 0.11)), 0.8 * smoothstep(0.35, 0.0, directLight.direction.z));
  // Işık derinin içinde yayılır: gölgeye geçiş kırmızıya kayarak yumuşar
  vec3 w = vec3(0.25, 0.17, 0.135);
  vec3 dif = saturate((ndl + w) / (1.0 + w));
  dif = dif * dif * (3.0 - 2.0 * dif) * 0.35 + dif * 0.65;
  reflectedLight.directDiffuse += isik * dif * BRDF_Lambert(material.diffuseContribution) * 0.86;
  // İki katlı parlaklık: geniş yağ tabakası + ince nem
  PhysicalMaterial m2 = material;
  m2.roughness = max(0.22, material.roughness * 0.62);
  vec3 sp = BRDF_GGX(directLight.direction, geometryViewDir, geometryNormal, material) * 0.62 + BRDF_GGX(directLight.direction, geometryViewDir, geometryNormal, m2) * 0.38;
  reflectedLight.directSpecular += saturate(ndl) * isik * sp * 0.85;
}
#undef RE_Direct
#define RE_Direct RE_Direct_Ten`;
const SAC = `${KENAR}
vec3 telYon;
float telKay;
void RE_Direct_Sac(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  float ndl = dot(geometryNormal, directLight.direction);
  vec3 isik = directLight.color * kenarPay(directLight.direction, geometryNormal, geometryViewDir);
  float dif = saturate(ndl * 0.7 + 0.3);
  reflectedLight.directDiffuse += isik * dif * BRDF_Lambert(material.diffuseContribution);
  // Tel boyunca kayan iki parlama: ilki ışığın, ikincisi saçın renginde
  vec3 h = normalize(directLight.direction + geometryViewDir);
  vec3 t1 = normalize(telYon + geometryNormal * (telKay - 0.12)), t2 = normalize(telYon + geometryNormal * (telKay + 0.14));
  float d1 = dot(t1, h), d2 = dot(t2, h);
  float s1 = pow(sqrt(max(0.0, 1.0 - d1 * d1)), 90.0), s2 = pow(sqrt(max(0.0, 1.0 - d2 * d2)), 20.0);
  float on = saturate(ndl * 1.6 + 0.25);
  reflectedLight.directSpecular += isik * on * (vec3(0.026) * s1 + (material.diffuseContribution * 0.42 + 0.004) * s2);
}
#undef RE_Direct
#define RE_Direct RE_Direct_Sac`;
const KUMAS = `${KENAR}
void RE_Direct_Kumas(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  IncidentLight l = directLight;
  l.color *= kenarPay(directLight.direction, geometryNormal, geometryViewDir);
  RE_Direct_Physical(l, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
}
#undef RE_Direct
#define RE_Direct RE_Direct_Kumas`;

const KIL = SAC.replace('vec3 telYon;\nfloat telKay;', '#define telYon vTel\n#define telKay (0.18 * (vKil.y - 0.5))').replace('kenarPay(directLight.direction, geometryNormal, geometryViewDir);\n  float dif', 'mix(1.0, 0.16, step(directLight.direction.z, -0.05));\n  float dif').replace('mix(1.0, 0.16,', 'mix(1.0, 0.02,');

const TON = `#if defined( TONE_MAPPING )
gl_FragColor.rgb = mix(ACESFilmicToneMapping(gl_FragColor.rgb), NeutralToneMapping(gl_FragColor.rgb * 0.92), 0.8);
#endif`;

// Kadının dudağı ve hafif makyajı dokuda değil burada çizilir: yer, ağın bağlama durumundaki köşesinden gelir (cm, göz hizasına göre), bu yüzden
// iki yanı birebir eş, sınırı her yakınlıkta temizdir ve biçimdeki dudak kenarına oturur. Renk derinin kendi renginden türer: her tende doğal durur.
const KADIN_YUZ = `{
  float a = abs(vYuz.x), Y = vYuz.y;
  vec3 deri = diffuseColor.rgb;
  // yanakta sağlıklı pembe, burun ucunda belli belirsiz; göz kapağında sıcak yumuşak gölge
  float al = exp(-pow((a - 4.3) / 1.75, 2.0) - pow((Y + 3.5 + 0.35 * (4.3 - a)) / 1.5, 2.0)) + 0.35 * exp(-pow(a / 0.8, 2.0) - pow((Y + 3.7) / 0.7, 2.0));
  deri *= mix(vec3(1.0), vec3(1.03, 0.84, 0.87), al * 0.42);
  float kp = exp(-pow((a - 3.2) / 1.5, 2.0) - pow((Y - 0.95) / 0.42, 2.0));
  deri *= mix(vec3(1.0), vec3(0.90, 0.79, 0.78), kp * 0.5);
  float ds = smoothstep(2.62, 2.40, a) * step(0.866, vBoyaUv.x) * step(abs(vBoyaUv.y - 0.5167), 0.045);
  if (ds > 0.0) {
    float c = min(a / 2.5, 1.0), c2 = c * c;
    // üst sınır: ortada küçük çukur, iki yanda yumuşak tepe; alt sınır düzgün yay
    float ust = -6.66 + (1.0 - pow(c, 2.1)) * 0.92 - 0.15 * exp(-pow(a / 0.34, 2.0)) + 0.05 * exp(-pow((a - 0.62) / 0.4, 2.0));
    float alt = -6.74 - 1.02 * pow(max(0.0, 1.0 - c2), 0.78);
    float yum = max(0.045, fwidth(Y) * 0.8);
    dudakPay = ds * smoothstep(ust + yum, ust - yum, Y) * smoothstep(alt - yum * 1.5, alt + yum * 1.5, Y);
    float ic = exp(-pow((Y + 6.6) / 0.16, 2.0)), kon = 1.0 - smoothstep(0.0, 0.28, min(ust - Y, Y - alt));
    vec3 dr = deri * vec3(0.90, 0.55, 0.61);
    dr *= mix(vec3(1.0), vec3(0.94, 0.86, 0.87), 0.5 * kon);
    dr *= mix(vec3(1.0), vec3(0.72, 0.55, 0.57), ic);
    dr *= 1.0 + 0.10 * exp(-pow(a / 1.1, 2.0) - pow((Y + 7.2) / 0.25, 2.0));
    deri = mix(deri, dr, dudakPay * 0.92);
  }
  diffuseColor.rgb = deri;
}`;

const YAMA = {
  kil(sh) {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${KIL}`)
      // açık saç renkleri ışıkta turuncuya patlamasın: doygunluk ölçülü
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(vec3(1.0, 1.0, 0.86) * dot(outgoingLight, vec3(0.3, 0.59, 0.11)), outgoingLight, 0.7) * 0.94;\n#include <opaque_fragment>');
  },
  ten(sh) {
    // Etek ucunun hizasındaki diz derinlikte 4 cm geriye yazılır: dansta bükülen diz eteğin önünden taşıp kesik kenarını göstermesin
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uGeri;').replace('#include <project_vertex>', '#include <project_vertex>\nif (position.y < 0.8) gl_Position.z += smoothstep(uGeri - 0.16, uGeri - 0.1, position.y) * 0.0045 / gl_Position.w;');
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBoyaUv;\nvarying vec3 vYuz;\nuniform vec4 uKadin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBoyaUv = uv;\nvYuz = (position * 100.0 - vec3(0.0, uKadin.x, uKadin.y)) / uKadin.z;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBoyaUv;\nvarying vec3 vYuz;\nuniform vec4 uKadin;\nfloat dudakPay = 0.0;\nuniform vec3 uSakal, uSacRengi, uKasRengi;\nuniform sampler2D uBoya;\nuniform float uBoyaVar;\nuniform vec4 uAgiz;\nuniform float uAgizYon;').replace('#include <map_fragment>', `#include <map_fragment>
if (uBoyaVar > 0.5) {
  // kıl dibi: deri koyulaşır ve kılın rengine kayar, deri dokusu altından görünür
  vec4 by = texture2D(uBoya, vBoyaUv);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.35 + uKasRengi * 0.4, by.b);
  float kan = (by.a - 0.5) * 2.0;
  diffuseColor.rgb *= 1.0 + kan * vec3(0.05, -0.10, -0.12);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(0.2, 0.02, by.r) + uSakal * 0.36, by.r * (0.9 + 0.08 * by.r));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(0.2, 0.03, by.g) + uSacRengi * mix(0.42, 0.7, uKadin.w), by.g * 0.97); // kadında ayrım ve tepe kara çizgi olmaz
}
if (uKadin.w > 0.5 && vYuz.z > 3.0 && abs(vYuz.y + 3.0) < 8.0) ${KADIN_YUZ}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${TEN}`)
      .replace('#include <opaque_fragment>', `if (uBoyaVar > 0.5) { vec2 bo = texture2D(uBoya, vBoyaUv).rg; outgoingLight *= (1.0 - 0.2 * bo.g - mix(0.4, 0.12, uKadin.w) * smoothstep(0.55, 1.0, bo.g)) * (1.0 - 0.3 * bo.r * bo.r); }
#include <opaque_fragment>`)
      // Dudak dokuda kırmızıdır: orada deri nemli (pürüzsüz), geri kalanı hafif mat
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
float dudak = smoothstep(0.30, 0.52, (diffuseColor.r - diffuseColor.g) / max(diffuseColor.r, 0.02) - 0.12);
{
  vec2 ak = smoothstep(uAgiz.xy - 0.004, uAgiz.xy + 0.004, vBoyaUv) * (1.0 - smoothstep(uAgiz.zw - 0.004, uAgiz.zw + 0.004, vBoyaUv));
  dudak *= ak.x * ak.y;
  if (uKadin.w > 0.5) dudak = dudakPay;
}
roughnessFactor = mix(roughnessFactor, 0.95, uKadin.w * exp(-pow((abs(vYuz.x) - 1.5) / 0.55, 2.0) - pow((vYuz.y + 3.9) / 0.9, 2.0)) * step(3.0, vYuz.z)); // burun kanadının dibinde çizgi gibi parlama olmaz
roughnessFactor = mix(roughnessFactor, mix(0.42, 0.30, uKadin.w), dudak * 0.85);
if (uBoyaVar > 0.5) roughnessFactor = mix(roughnessFactor, 1.0, max(texture2D(uBoya, vBoyaUv).r, texture2D(uBoya, vBoyaUv).g) * 0.9);`)
      // dudakta ince dik çizgiler
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (dudak > 0.01) {
  float cz = mix(vBoyaUv.x, vBoyaUv.y, uAgizYon) * 430.0, ci = floor(cz), cf = fract(cz);
  float ch = mix(fract(sin(ci * 12.9898) * 43758.5453), fract(sin((ci + 1.0) * 12.9898) * 43758.5453), cf * cf * (3.0 - 2.0 * cf)) * 0.00032 * dudak * smoothstep(1.2, 0.35, fwidth(cz));
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
  float det = dot(sx, r1) * faceDirection;
  normal = normalize(abs(det) * normal - sign(det) * (dFdx(ch) * r1 + dFdy(ch) * r2));
}`);
  },
  sac(sh) {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${SAC}`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
{
  vec3 q1 = dFdx(-vViewPosition), q2 = dFdy(-vViewPosition);
  vec2 s1 = dFdx(vMapUv), s2 = dFdy(vMapUv);
  vec3 b = q2 * s1.x - q1 * s2.x;
  float bl = dot(b, b);
  vec3 yed = normalize(cross(cross(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), normal) + 1e-4);
  telYon = bl > 1e-18 ? normalize(b) : yed;
  if (dot(telYon, yed) < 0.0) telYon = -telYon;
  telYon = normalize(mix(yed, telYon, 0.45));
  telYon = normalize(telYon - normal * dot(telYon, normal));
  telKay = (dot(texture2D(map, vMapUv).rgb, vec3(0.333)) - 0.45) * 0.22;
}`);
  },
  kumas(sh) {
    // Uzun kabanın altındaki pantolonun üst ucu derinlikte 5 cm geriye yazılır: öne giden diz kabanın önünü delip kesik ucunu göstermesin
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uGeri;').replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z += smoothstep(uGeri - 0.12, uGeri - 0.04, position.y) * 0.006 / gl_Position.w;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTuy;\nuniform float uKabart;')
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${KUMAS}`)
      // Dokudaki çizili kırışık ve dikişler ışığa tepki versin: parlaklık yükseklik sayılır
      .replace('#include <normal_fragment_maps>', `vec3 nDuz = normal;
#include <normal_fragment_maps>
#ifdef USE_NORMALMAP
{ // ilmek ekranda birkaç noktaya sığınca kabartı söner: uzakta halka halka hare olmasın
  vec2 iz = fwidth(vNormalMapUv) * 8.0;
  normal = normalize(mix(normal, nDuz, smoothstep(0.12, 0.42, max(iz.x, iz.y))));
}
#endif
#ifdef USE_MAP
if (uKabart > 0.0) {
  vec2 dx = dFdx(vMapUv), dy = dFdy(vMapUv);
  vec3 lm = vec3(0.3, 0.59, 0.11);
  float h0 = dot(texture2D(map, vMapUv).rgb, lm);
  vec2 dh = vec2(dot(texture2D(map, vMapUv + dx).rgb, lm) - h0, dot(texture2D(map, vMapUv + dy).rgb, lm) - h0) * uKabart;
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float det = dot(sx, r1) * faceDirection;
  vec3 egim = dh.x * r1 + dh.y * r2; // uzakta ve ışığın sıyırdığı yerde kabartı kum gibi parazit yapmasın: eğim sınırlı
  vec2 olcu = vec2(textureSize(map, 0)); // doku noktası ekran noktasından küçükse kabartı söner
  egim *= min(1.0, abs(det) * 0.35 / max(length(egim), 1e-9)) * mix(1.0, 0.2, smoothstep(0.8, 2.2, max(length(dx * olcu), length(dy * olcu))));
  normal = normalize(abs(det) * normal - sign(det) * egim);
}
#endif`)
      .replace('#include <opaque_fragment>', `{
  float f = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
  outgoingLight += (diffuseColor.rgb * 0.7 + 0.03) * uTuy * f * f * f * reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(0.04));
  if (!gl_FrontFacing) { // kumaşın içi: arka ışık parlak ve başka renkte vuruyor, saydam gibi duruyordu
    vec3 lk = vec3(0.3, 0.59, 0.11);
    outgoingLight = diffuseColor.rgb * clamp(dot(outgoingLight, lk) / max(dot(diffuseColor.rgb, lk), 0.01), 0.1, 0.4);
  }
}
#include <opaque_fragment>`);
  },
  // Göz baştan çizilir: yumuşak ak, lifli iris, bebek, kapak gölgesi ve tek küçük parlama
  goz(sh) {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aYon;\nvarying vec3 vYon;\nvarying float vYan;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvYon = aYon;\nvYan = uv.x;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vYon;
varying float vYan;
uniform vec3 uIris1, uIris2, uIris3;
float gzR(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float gzG(float x) { float i = floor(x), f = fract(x); return mix(gzR(i), gzR(i + 1.0), f * f * (3.0 - 2.0 * f)); }
float gzIris;`)
      .replace('#include <map_fragment>', `{
  vec3 d = normalize(vYon);
  float ri = length(d.xy) / 0.445, ac = atan(d.y, d.x) * 3.8197; // 24 dilim
  gzIris = d.z > 0.0 ? 1.0 - smoothstep(0.95, 1.03, ri) : 0.0;
  // ak: kırık beyaz, köşelere doğru hafif pembe
  float kose = smoothstep(0.35, 0.95, abs(d.x)), burun = smoothstep(0.55, 0.9, -d.x * vYan);
  vec3 ak = mix(vec3(0.60, 0.555, 0.525), vec3(0.50, 0.37, 0.33), kose * 0.55 + burun * 0.35);
  // iris: ince lifler, dışta koyu halka
  float yari = ac + 24.0 * step(0.0, -ac);
  float lif = gzG(yari * 5.0 + 3.0 * gzG(ri * 5.0)) * 0.55 + gzG(yari * 11.0 + 40.0) * 0.45;
  vec3 ir = mix(uIris3, uIris2, smoothstep(0.34, 0.66, ri + (lif - 0.5) * 0.22));
  ir *= 0.72 + 0.62 * lif;
  ir = mix(ir, uIris1, smoothstep(0.72, 1.0, ri) * 0.85);
  // ışık irisin alt yarısında toplanır (kornea merceği)
  ir *= 1.0 + 0.7 * smoothstep(0.35, -0.9, d.y / 0.445) * (1.0 - smoothstep(0.7, 1.0, ri));
  ir = mix(vec3(0.008), ir, smoothstep(0.33, 0.40, ri));
  diffuseColor.rgb = mix(ak, ir * 0.85, gzIris);
  // üst kapağın ve kirpiklerin gölgesi, altta ince
  float ku = 0.27 - 0.30 * d.x * d.x, ka = -0.30 + 0.22 * d.x * d.x;
  float g = smoothstep(ku + 0.02, ku - 0.24, d.y);
  diffuseColor.rgb *= mix(vec3(0.24, 0.17, 0.15), vec3(1.0), g) * mix(0.72, 1.0, smoothstep(ka - 0.02, ka + 0.10, d.y));
}`)
      .replace('#include <opaque_fragment>', `{
  // gözün ışığı kendi yumuşak: akta sert parlama yok, korneada tek küçük yansıma
  vec3 d = normalize(vYon), nv = normalize(vNormal), vv = normalize(vViewPosition);
  outgoingLight = min(outgoingLight, diffuseColor.rgb * 1.25 + 0.03);
  vec3 h = normalize(vv + normalize(vec3(-0.34, 0.34, 0.86)));
  float p = dot(normalize(nv + (gzIris > 0.0 ? 0.0 : 0.0)), h);
  outgoingLight += vec3(1.0, 0.97, 0.93) * smoothstep(0.9925, 0.9975, p) * gzIris;
  outgoingLight += vec3(1.0, 0.95, 0.88) * 0.05 * smoothstep(0.985, 0.998, dot(nv, normalize(vv + normalize(vec3(0.42, -0.42, 0.80))))) * gzIris;
  outgoingLight += vec3(0.9, 0.95, 1.0) * 0.05 * smoothstep(0.90, 1.0, p);
}
#include <opaque_fragment>`);
  },
};

const MOBIL_AZ = () => {
  const n = globalThis.navigator ?? {};
  return (n.deviceMemory && n.deviceMemory <= 3) || (n.hardwareConcurrency && n.hardwareConcurrency <= 4);
};

/**
 * kalite: 2 tam (gölge 2048, tam çözünürlük) · 1 orta (gölge 1024, çözünürlük 1.5) · 0 hafif (gölge yok, düz ışık).
 * Zayıf cihaz 1'den başlar; kare süresi uzarsa kendiliğinden iner, bir daha çıkmaz (gidip gelme göze batar).
 */
export function gorselKur({ renderer, scene, key, sorgu }) {
  const u = { uOrtam: { value: 0.34 } };
  const malzemeler = new Set();
  const iz = Number(sorgu?.get('kalite') ?? NaN);
  const durum = { kalite: Number.isFinite(iz) ? iz : MOBIL_AZ() ? 1 : 2, sabit: Number.isFinite(iz), ort: 16, n: 0 };
  const rtler = {};
  let env = null;

  // Ana ışığın gölgesi: iki avatarı da içine alan dar bir kutu (çözünürlük boşa gitmesin)
  key.castShadow = true;
  key.shadow.camera.near = 2;
  key.shadow.camera.far = 14;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.018;
  key.shadow.radius = 3.2;
  key.shadow.intensity = 0.82;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const zemin = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.ShadowMaterial({ opacity: 0.4 }));
  zemin.rotation.x = -Math.PI / 2;
  zemin.position.y = 0.0105;
  zemin.receiveShadow = true;
  zemin.renderOrder = -1;
  scene.add(zemin);
  scene.add(key.target);

  function kaliteUygula() {
    const k = durum.kalite;
    renderer.shadowMap.enabled = k > 0;
    key.castShadow = k > 0;
    zemin.visible = k > 0;
    const n = k > 1 ? 2048 : 1024;
    if (key.shadow.mapSize.x !== n) {
      key.shadow.mapSize.set(n, n);
      key.shadow.map?.dispose();
      key.shadow.map = null;
    }
    renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, k > 1 ? 2 : 1.5));
    for (const m of malzemeler) m.needsUpdate = true;
  }

  const api = {
    durum,
    zemin,
    ortam(ad, vakit) {
      const a = ad === 'teras' ? `${ad}|${vakit}` : ad;
      env = (rtler[a] ??= ortamKur(renderer, ad, vakit)).texture;
      for (const m of malzemeler) {
        const ilk = !m.envMap;
        m.envMap = env;
        if (ilk) m.needsUpdate = true;
      }
    },
    /** Malzemeyi kendi türünde ışıklandırır. Önceki yamanın (içe çekme, ombre, sakal) üstüne eklenir. */
    malzeme(mt, tur, { yansima = 1, tuy = 0, kabart = 0 } = {}) {
      if (!mt.isMeshStandardMaterial || malzemeler.has(mt)) return;
      malzemeler.add(mt);
      const once = mt.onBeforeCompile, anahtar = mt.customProgramCacheKey;
      const ek = { uOrtam: u.uOrtam, uTuy: { value: tuy }, uGeri: { value: 9 }, uKabart: { value: kabart }, uSakal: { value: new THREE.Color('#2a1d14') }, uSacRengi: { value: new THREE.Color('#2a1d14') }, uKasRengi: { value: new THREE.Color('#2a1d14') }, uBoya: { value: null }, uAgiz: { value: new THREE.Vector4() }, uAgizYon: { value: 0 }, uKadin: { value: new THREE.Vector4(0, 0, 1, 0) }, uIris1: { value: new THREE.Color('#2A1509') }, uIris2: { value: new THREE.Color('#6B3F1F') }, uIris3: { value: new THREE.Color('#A06A35') }, uBoyaVar: { value: 0 } };
      (ek.uBoya.agiz = ek.uAgiz), (ek.uBoya.agizYon = ek.uAgizYon);
      mt.userData.gorsel = ek;
      mt.onBeforeCompile = (sh, r) => {
        once.call(mt, sh, r);
        Object.assign(sh.uniforms, ek);
        YAMA[tur]?.(sh);
        if (mt.userData.astar) sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', 'diffuseColor.rgb = mix(diffuseColor.rgb * 2.2 + 0.022, diffuseColor.rgb, smoothstep(0.3, 0.7, diffuseColor.a));\ndiffuseColor.a = 1.0;');
        // deri ve gözün rengi doğru kalsın: filmsi eğri teni turuncuya kaydırıyordu
        if (tur === 'ten' || tur === 'goz') sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', TON);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOrtam;').replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>\nirradiance *= uOrtam${tur === 'kil' ? ' * 2.6;\nirradiance = mix(vec3(dot(irradiance, vec3(0.3333))), irradiance, 0.3)' : ''};`);
      };
      mt.customProgramCacheKey = () => `${anahtar.call(mt)}|${tur}${mt.userData.astar ? 'a' : ''}`;
      mt.envMap = env;
      mt.envMapIntensity = yansima;
      mt.needsUpdate = true;
    },
    birak(mt) {
      malzemeler.delete(mt);
    },
    /** Gölge kutusu: x aralığı (yan yanayken ikisi birden sığsın) ve model yüksekliği */
    kutu(x0, x1, H) {
      const c = key.shadow.camera, x = (x0 + x1) / 2, en = Math.max(0.95, (x1 - x0) / 2 + 0.75);
      key.position.set(x - 3, 5, 6);
      key.target.position.set(x, H * 0.5, 0);
      key.target.updateMatrixWorld();
      if (Math.abs(c.right - en) > 0.02) {
        c.left = -en;
        c.right = en;
        c.top = H * 0.62;
        c.bottom = -H * 0.62;
        c.updateProjectionMatrix();
      }
    },
    /** Kare süresini izler; uzun süre yavaşsa bir kademe hafifler */
    olc(ms) {
      if (durum.sabit || durum.kalite === 0 || ms > 250) return false;
      durum.ort += (ms - durum.ort) * 0.03;
      durum.n = durum.ort > 27 ? durum.n + 1 : 0;
      if (durum.n < 120) return false;
      durum.kalite--;
      durum.n = 0;
      durum.ort = 16;
      kaliteUygula();
      return true;
    },
    kaliteUygula,
  };
  kaliteUygula();
  return api;
}

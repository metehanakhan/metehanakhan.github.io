/* Kadının kitabı: gül bahçesi. kitap.js'ten sonra yüklenir, erkeğin derisine dokunmaz.
 * Tek çizim, çok renk: kalıplar (kabartma, yaldız, gülün tonu, gül ve yaprak maskesi) kapak-resim.js'te hazır durur,
 * renk RENKLER'den gelir. Adlar ve kalp her çift için o anda çizilir. Pembe mum ışığında somona dönmesin diye ışığın
 * sarısı bu kapakta kısılır (wb). */
(function (g) {
  'use strict';
  const { motifCiz, dalCiz, isimDuzeni, TAM_VS, VS, ORTAK, SIRT_GLSL } = g.Kitap.arac, bezi = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; }, PI = Math.PI, W = 1024, H = 1392, F = g.Fizik;

  /* Renk tek değerdir: SECILEN'i değiştirmek kapağı, tüyü, kurdeleyi ve iç kâğıdı birlikte değiştirir.
   * ust/alt: derinin yukarıdan aşağıya rengi, gul: yaprağın dibi, ortası, ucu, dal: yeşilliğin koyusu ve açığı, yazi: adlar */
  const KREM = [[0.500, 0.265, 0.275], [0.860, 0.700, 0.640], [0.985, 0.920, 0.840]], YAZI = [0.990, 0.950, 0.905], ALTIN = [1.0, 0.68, 0.31];
  const RENKLER = {
    gulkurusu: { ad: 'Gül kurusu', ust: [0.664, 0.312, 0.446], alt: [0.560, 0.215, 0.350], gul: KREM, dal: [[0.330, 0.105, 0.190], [0.590, 0.255, 0.370]], yazi: YAZI, astar: [0.86, 0.70, 0.75], kurdele: ['#7a2546', '#cf7596', '#ab4a6f', '#6c1d3c'], tuy: { dip: [[255, 244, 247], [251, 220, 231], [232, 178, 199]], uc: [[243, 172, 206], [215, 110, 162], [168, 56, 108]], ipek: ['#ee9ab6', '#b84a74', '#dd7f9f', '#8c3055'] } },
    pudra: { ad: 'Pudra pembe', ust: [0.850, 0.655, 0.690], alt: [0.770, 0.510, 0.570], gul: [[0.660, 0.420, 0.420], [0.910, 0.790, 0.735], [1.0, 0.955, 0.885]], dal: [[0.500, 0.235, 0.300], [0.735, 0.440, 0.510]], yazi: [0.505, 0.140, 0.260], astar: [0.90, 0.78, 0.79], kurdele: ['#a85a74', '#edb2c1', '#d18ba0', '#944a64'], tuy: { dip: [[255, 248, 248], [253, 232, 236], [240, 205, 214]], uc: [[255, 214, 224], [243, 176, 194], [214, 126, 152]], ipek: ['#f8c3d0', '#d584a0', '#eeabbc', '#a95674'] } },
    leylak: { ad: 'Leylak', ust: [0.590, 0.455, 0.690], alt: [0.440, 0.310, 0.560], gul: KREM, dal: [[0.235, 0.145, 0.330], [0.475, 0.345, 0.590]], yazi: YAZI, astar: [0.80, 0.74, 0.86], kurdele: ['#5b3d7c', '#b79ad6', '#8b6bb0', '#4c306b'], tuy: { dip: [[252, 248, 255], [234, 224, 248], [204, 188, 230]], uc: [[214, 192, 244], [170, 138, 214], [116, 84, 168]], ipek: ['#cdb2ea', '#8a66b4', '#b596d8', '#5c3f86'] } },
    visne: { ad: 'Vişne', ust: [0.455, 0.070, 0.135], alt: [0.285, 0.030, 0.075], gul: KREM, dal: [[0.150, 0.018, 0.040], [0.400, 0.095, 0.145]], yazi: YAZI, astar: [0.80, 0.58, 0.60], kurdele: ['#5c0d1e', '#b2394f', '#8a1f35', '#4a0816'], tuy: { dip: [[255, 238, 238], [240, 186, 192], [214, 120, 134]], uc: [[206, 74, 96], [156, 26, 52], [96, 8, 28]], ipek: ['#c94a62', '#7c1429', '#a92c45', '#56091a'] } },
    seftali: { ad: 'Şeftali', ust: [0.880, 0.590, 0.470], alt: [0.780, 0.430, 0.335], gul: [[0.640, 0.345, 0.280], [0.900, 0.750, 0.650], [1.0, 0.945, 0.860]], dal: [[0.500, 0.195, 0.140], [0.735, 0.390, 0.300]], yazi: [0.480, 0.110, 0.115], astar: [0.90, 0.76, 0.68], kurdele: ['#a4523c', '#f0ab8e', '#d08066', '#8f4230'], tuy: { dip: [[255, 248, 242], [254, 230, 216], [242, 200, 178]], uc: [[255, 206, 180], [244, 160, 128], [208, 106, 78]], ipek: ['#fabda0', '#d47c5e', '#eea285', '#a14f38'] } },
    fildisi: { ad: 'Fildişi', ust: [0.900, 0.845, 0.770], alt: [0.820, 0.740, 0.660], gul: [[0.640, 0.270, 0.340], [0.880, 0.560, 0.610], [0.985, 0.780, 0.795]], dal: [[0.530, 0.390, 0.290], [0.760, 0.640, 0.520]], yazi: [0.560, 0.150, 0.270], astar: [0.92, 0.80, 0.79], kurdele: ['#a85a74', '#edb2c1', '#d18ba0', '#944a64'], tuy: { dip: [[255, 252, 246], [252, 242, 230], [238, 220, 204]], uc: [[255, 226, 226], [246, 192, 200], [220, 144, 160]], ipek: ['#f8c3d0', '#d584a0', '#eeabbc', '#a95674'] } },
  };
  const SECILEN = 'fildisi';

  const PIS_FS = ORTAK + `
in vec2 V; out vec4 o; uniform sampler2D K, Y, T, M, L, Z; uniform float hangi, puf; uniform vec2 pen; uniform vec3 ust, alt, gul0, gul1, gul2, dal0, dal1, yazi;
#define E vec2(1./(1024.*pen.x),1./1392.)
#define YER(u) vec2((u).x*pen.x+pen.y,(u).y*1.36)
float hucre(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 k=vec2(x,y),q=i+k;float d=length(k+.15+.7*vec2(has(q),has(q+31.7))-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}
float kab(vec2 u){ float s=0.; for(int i=0;i<4;i++)s+=texture(K,u+E*vec2(i==0||i==3?-.8:.8,i<2?-.8:.8)).r; return s*.25; }
float yaz(vec2 u){ return max(texture(Y,u).r,texture(Z,u).r); }
float mik(vec2 u){ vec2 p=YER(u); return .12*smoothstep(0.,.42,hucre(p*124.+gur(p*20.)*.3))*(1.-.72*texture(M,u).r)*(1.-.85*smoothstep(.3,.7,yaz(u))); }
void main(){ vec2 u=V, p=YER(u); float f=smoothstep(.30,.62,texture(Y,u).r), kz=smoothstep(.30,.62,texture(Z,u).r), gm=texture(M,u).r, ym=texture(L,u).r;
  if(hangi<.5){ float m=mik(u); vec2 s=vec2(mik(u+vec2(E.x,0.))-m,mik(u+vec2(0.,E.y))-m)*.9;
    vec2 k=vec2(0.); for(int i=1;i<=3;i++){ float r=float(i)*1.15; k+=vec2(kab(u+vec2(E.x*r,0.))-kab(u-vec2(E.x*r,0.)),kab(u+vec2(0.,E.y*r))-kab(u-vec2(0.,E.y*r)))/(2.*r); } k*=puf/3.;
    vec2 y=vec2(0.); for(int i=0;i<3;i++){ float r=.8+float(i)*1.0; y+=vec2(yaz(u+vec2(E.x*r,0.))-yaz(u-vec2(E.x*r,0.)),yaz(u+vec2(0.,E.y*r))-yaz(u-vec2(0.,E.y*r)))/(2.*r); } y*=.62;
    o=vec4(.5+clamp((s+k+y)*1.35,-.5,.5),f,max(gm*.8,kz)); return; }
  float ton=bul(p*2.6), h=kab(u), gen=textureLod(K,u,4.6).r, t=texture(T,u).r; vec3 c=mix(ust,alt,smoothstep(.05,.98,u.y+.06*(ton-.5))); c*=.94+.10*bul(p*9.);
  vec3 gr=t<.5?mix(gul0,gul1,t*2.):mix(gul1,gul2,t*2.-1.); gr*=.97+.06*bul(p*60.); c=mix(c,mix(dal0,dal1,t),ym); c=mix(c,gr,gm);
  float ao=clamp((gen-h)*1.5,0.,1.); c*=1.-mix(.62,.46,gm)*ao*mix(vec3(1.),vec3(.72,1.,.96),gm); c*=1.+.22*clamp((h-gen)*1.6,0.,1.)*(1.-gm);
  vec2 g2=u+E*vec2(-2.,-2.5); float yg=max(textureLod(Y,g2,2.4).r,textureLod(Z,g2,2.4).r*1.15); c*=1.-.58*yg*(1.-max(f,kz)); c=mix(c,yazi*(.965+.05*bul(p*30.)),kz);
  float ken=min(pen.y>0.?1.:min(u.x,1.-u.x),min(u.y,1.-u.y)*1.36); c*=.80+.20*smoothstep(0.,.016,ken);
  o=vec4(c,mix(mix(.60,.42,gm),.50,kz)); }`;

  const CIZ_FS = ORTAK + `
in vec3 N,P; in vec2 U; out vec4 o; uniform vec3 goz, isik, mum; uniform sampler2D egim, renk; uniform mat3 dn; uniform float parlak, alev, ic, dik, guz, gece, wb;
uniform vec3 yalR, astar, kenarR;
vec3 icKagit(vec2 p){ vec2 q=p*7.; q.x+=mod(floor(q.y),2.)*.5; vec2 i=floor(q), f=fract(q)-.5; float a=has(i)*6.28; f=mat2(cos(a),sin(a),-sin(a),cos(a))*f; f.y+=.03; float k=pow(dot(f*7.,f*7.)-.62,3.)-pow(f.x*7.,2.)*pow(-f.y*7.,3.); vec3 c=astar*(.95+.08*gur(p*180.)); return mix(c,astar*vec3(.93,.72,.79),smoothstep(.12,-.12,k)*.75); }
void main(){ vec3 n=normalize(N), v=normalize(goz-P); vec3 c; float f=0., pr=.4, sr=0.; bool on=true;
  if(ic>.5&&dot(n,dn[2])<-.6){ vec2 u=U; float k=min(min(u.x,1.-u.x),min(u.y,1.-u.y)*1.36); c=mix(kenarR,icKagit(u*vec2(3.,4.1)),smoothstep(.030,.034,k)); c*=mix(.66,1.,smoothstep(.034,.060,k)); pr=.12; on=false; }
` + SIRT_GLSL.replace('SIRTIP', 'vec3(.93,.62,.68)').replace('SIRTEK', 'sr=a.w; on=w>-.5;') + `
  else { vec2 u=U; vec4 a=texture(egim,u), b=texture(renk,u); vec2 e=(a.xy-.5)*2.2; if(dot(n,dn[2])>.6)n=normalize(n-dn[0]*e.x-dn[1]*e.y); else n=normalize(n+vec3(e.x,0.,e.y)*.35); c=b.rgb; pr=b.a; sr=a.w; f=a.z*step(.6,dot(normalize(N),dn[2])); }
  float nv=max(dot(n,v),0.), d=max(dot(n,isik),0.); vec3 m=mum-P; float mu=dot(m,m); m/=sqrt(mu); float dm=max(dot(n,m),0.)/(1.+1.1*mu); vec3 h=normalize(v+isik), hm=normalize(v+m); float hn=max(dot(n,h),0.), hk=max(dot(n,hm),0.);
  vec3 G=mix(vec3(1.,.87,.69)*1.02,vec3(1.,.935,.905)*.94,wb), O=mix(vec3(.36,.385,.39),vec3(.375,.36,.385),wb), Mk=mix(vec3(1.,.64,.34),vec3(1.,.76,.62),wb);
  float dy=on?mix(d,d*d*1.12,.35):d; vec3 l=mix(O,vec3(.205,.232,.280),gece)*(.62+.38*n.y)+mix(G,vec3(.40,.48,.62)*.58,gece)*dy+Mk*dm*1.05*alev; vec3 sg=mix(vec3(1.,.95,.92),vec3(.32,.46,.70),gece), sm=vec3(1.,.80,.66);
  vec3 s=vec3(0.); float kum=on?1.-sr:0.;
  if(on){ s+=(sg*(.10*pow(hn,9.)+.24*pow(hn,46.))+sm*alev*(.13*pow(hk,7.)+.42*pow(hk,38.))/(1.+.6*mu))*(pr/.6)*kum;
    s+=(sg*(.10*pow(hn,10.)+.16*pow(hn,40.))+sm*alev*(.10*pow(hk,8.)+.22*pow(hk,34.))/(1.+.6*mu))*sr; }
  // yaldız: koyu dipten beyaza yakın parlamaya
  float yk=pow(clamp(1.-abs(dot(reflect(-v,n),normalize(vec3(guz,.75,-.55)))-.93)*7.,0.,1.),2.); float y=.36+.46*pow(hn,5.)+1.25*pow(hk,5.)*alev/(1.+.35*mu)+.60*yk; vec3 yl=yalR*.88*y+mix(yalR,vec3(1.,.93,.78),.55)*(pow(hk,40.)*.95*alev+.35*pow(hn,60.)*(1.-gece)); yl*=mix(vec3(1.),vec3(.66,.62,.66),gece);
  vec3 dr=c*l+s; dr=mix(dr,dot(dr,vec3(.3,.55,.15))*vec3(.92,.92,1.24),.45*gece); c=mix(dr,yl,f); float pk=dot(c,vec3(.3,.55,.15)); if(pk>.80)c*=(.80+.16*(1.-exp(-(pk-.80)*3.)))/pk; o=vec4(c*parlak,1.); }`;


  /* ---------- kalıplar ---------- */
  const gri = (v) => { const k = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${k},${k},${k})`; };
  /** Yuvarlak kesitli şerit (biye, kordon, kurdele): yolu f çizer */
  function boru(x, f, en, taban, tepe, N = 9) { for (let i = 0; i < N; i++) { const t = i / (N - 1), r = Math.cos(t * PI / 2); x.lineWidth = Math.max(1, en * r); x.strokeStyle = gri(taban + (tepe - taban) * Math.sin(t * PI / 2)); x.beginPath(); f(x); x.stroke(); } }
  const kutuYol = (x0, y0, x1, y1, r) => (x) => x.roundRect(x0, y0, x1 - x0, y1 - y0, r);
  /** Katmerli gül/şakayık. boya(ctx, yol, derinlik 0-1, açı, sıra): yaprağı kabartır ya da işler */
  function gul(X, Y, R, r, boya, kat = [[1, 9], [0.82, 8], [0.64, 7], [0.47, 6], [0.31, 5], [0.17, 3]]) {
    kat.forEach(([o, n], s) => { const f0 = r() * 6.28; for (let i = 0; i < n; i++) { const a = f0 + (i + (r() - 0.5) * 0.28) / n * 2 * PI, L = R * o * (0.93 + r() * 0.13), e = PI / n * 1.32 * L, d1 = 0.9 + r() * 0.16, d2 = 0.9 + r() * 0.16;
      const yol = (x) => { const c = Math.cos(a), q = Math.sin(a), P = (u, v) => [X + c * u - q * v, Y + q * u + c * v]; x.beginPath(); x.moveTo(...P(L * 0.06, 0)); x.bezierCurveTo(...P(L * 0.30, -e * 0.62), ...P(L * 0.66, -e * 1.12), ...P(L * 0.90 * d1, -e * 0.62)); x.bezierCurveTo(...P(L * 1.02 * d1, -e * 0.36), ...P(L * 0.97, -e * 0.13), ...P(L * 0.95, 0)); x.bezierCurveTo(...P(L * 0.98, e * 0.15), ...P(L * 1.03 * d2, e * 0.40), ...P(L * 0.89 * d2, e * 0.64)); x.bezierCurveTo(...P(L * 0.64, e * 1.10), ...P(L * 0.28, e * 0.60), ...P(L * 0.06, 0)); x.closePath(); }; boya(yol, s / kat.length, a, L, e, X, Y); } });
  }
  function yaprak(X, Y, a, L, e, boya) { const c = Math.cos(a), q = Math.sin(a), P = (u, v) => [X + c * u - q * v, Y + q * u + c * v]; for (const k of [-1, 1]) boya((x) => { x.beginPath(); x.moveTo(...P(0, 0)); x.bezierCurveTo(...P(L * 0.25, k * e * 1.25), ...P(L * 0.70, k * e * 1.05), ...P(L, 0)); x.quadraticCurveTo(...P(L * 0.5, k * e * 0.10), ...P(0, 0)); x.closePath(); }, k, P, a); }

  /* Kompozisyon: asıl demet sağ altta, küçük bir uzantısı sol üstte; ortası adlara boş. [x, y, yarıçap] ve [x, y, açı, boy, en] */
  const GULLER = [[958, 968, 74], [560, 1326, 62], [968, 1316, 96], [702, 1296, 108], [866, 1158, 146], [236, 78, 58], [146, 232, 48], [156, 114, 82]], TOMUR = [[978, 800, -1.5, 34], [424, 1338, 3.1, 32], [372, 62, 0.05, 27], [130, 362, 1.55, 27]];
  const YAPRAK = [[950, 900, -1.95, 116, 33], [975, 880, -1.1, 78, 24], [792, 1106, -2.62, 74, 26], [912, 1000, -2.30, 92, 28], [600, 1262, -2.62, 116, 33], [722, 1196, -1.72, 100, 31], [520, 1290, -2.75, 112, 31], [500, 1350, 2.95, 118, 29], [262, 130, 0.55, 104, 30], [300, 78, 0.30, 92, 26], [184, 262, 1.05, 100, 29], [142, 290, 1.75, 84, 24], [224, 188, 0.95, 92, 27]];
  /** Beş gri bez: K kabartma, Y yaldız, T ton, M gül, L yaprak */
  function kalipCiz() {
    const T = {}, r = F.zar(41); for (const k of 'KYTML') { const [c, x] = bezi(W, H); x.fillStyle = k === 'K' ? gri(0.24) : '#000'; x.fillRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round'; T[k] = x; } const hep = (l, f) => { for (const k of l) f(T[k], k); };
    // altın çerçeve: yuvarlak kesitli kalın çıta, içinde boncuk sırası ve ince çizgi
    const cita = kutuYol(100, 15, W - 15, H - 15, 20), inceR = kutuYol(134, 49, W - 49, H - 49, 10); const cerceve = () => { T.K.save(); T.K.shadowColor = '#000'; T.K.shadowBlur = 16; T.K.strokeStyle = gri(0.3); T.K.lineWidth = 22; T.K.beginPath(); cita(T.K); T.K.stroke(); T.K.restore(); boru(T.K, cita, 25, 0.30, 0.98); T.Y.strokeStyle = '#fff'; T.Y.lineWidth = 22; T.Y.beginPath(); cita(T.Y); T.Y.stroke(); hep('TML', (x) => { x.strokeStyle = '#000'; x.lineWidth = 24; x.beginPath(); cita(x); x.stroke(); }); };
    cerceve(); T.Y.lineWidth = 3.6; T.Y.beginPath(); inceR(T.Y); T.Y.stroke();
    const sil = (yol) => hep('YTML', (x) => { x.fillStyle = '#000'; yol(x); x.fill(); });
    const yap = ([X, Q, a, L, e]) => { yaprak(X, Q, a, L, e, (yol, k, P) => { sil(yol); const [x0, y0] = P(0, 0), [x1, y1] = P(0, k * 46); hep('KTL', (x, n) => { x.save(); if (n === 'K') { x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 10; } if (n === 'L') x.fillStyle = '#fff'; else { const q = x.createLinearGradient(x0, y0, x1, y1), s = n === 'K' ? [0.24, 0.62, 0.36] : k > 0 ? [0.10, 0.62, 0.40] : [0.28, 1.0, 0.70]; [0, 0.45, 1].forEach((t, i) => q.addColorStop(t, gri(s[i]))); x.fillStyle = q; } yol(x); x.fill(); x.restore(); }); });
      const x = T.Y, c = Math.cos(a), s = Math.sin(a); x.strokeStyle = '#fff'; x.lineWidth = 2.8; x.beginPath(); x.moveTo(X, Q); x.lineTo(X + c * L * 0.96, Q + s * L * 0.96); x.stroke(); x.lineWidth = 1.9; for (const t of [0.28, 0.44, 0.6, 0.75]) for (const k of [-1, 1]) { x.beginPath(); x.moveTo(X + c * L * t, Q + s * L * t); x.lineTo(X + c * L * (t + 0.13) - s * k * e * 0.62, Q + s * L * (t + 0.13) + c * k * e * 0.62); x.stroke(); } };
    /** Gül: her yaprağın dibi gölgede, kenarı ışıkta; altındakine gölge düşürür */
    const cic = ([X, Q, R], kat) => { T.K.save(); T.K.shadowColor = '#000'; T.K.shadowBlur = R * 0.24; T.K.fillStyle = gri(0.4); T.K.beginPath(); T.K.arc(X, Q, R * 0.8, 0, 7); T.K.fill(); T.K.restore();
      gul(X, Q, R, r, (yol, s, a, L) => { hep('YL', (x) => { x.fillStyle = '#000'; yol(x); x.fill(); }); T.M.fillStyle = '#fff'; yol(T.M); T.M.fill(); const b = 0.42 + 0.31 * s, w = (r() - 0.5) * 0.10;
        const x = T.K; x.save(); x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = L * 0.10; let q = x.createRadialGradient(X, Q, L * 0.12, X, Q, L * 1.02); q.addColorStop(0, gri(b * 0.45)); q.addColorStop(0.55, gri(b * 0.8 + 0.10)); q.addColorStop(0.88, gri(b + 0.235)); q.addColorStop(1, gri(b + 0.165)); x.fillStyle = q; yol(x); x.fill(); x.restore();
        const t = T.T; t.save(); t.shadowColor = 'rgba(0,0,0,.80)'; t.shadowBlur = L * 0.16; q = t.createRadialGradient(X, Q, L * 0.10, X, Q, L * 1.0); const d = 0.20 * s; q.addColorStop(0, gri(0)); q.addColorStop(0.45, gri(0.20 + w * 0.5 - d * 0.5)); q.addColorStop(0.74, gri(0.52 + w - d * 0.6)); q.addColorStop(0.92, gri(0.86 + w * 0.5 - d * 0.5)); q.addColorStop(1, gri(0.98 - d * 0.4)); t.fillStyle = q; yol(t); t.fill(); t.restore(); t.save(); t.globalAlpha = 0.75; t.strokeStyle = '#fff'; t.lineWidth = 2.4; yol(t); t.stroke(); t.restore(); }, kat);
      if (R > 40) { const x = T.Y; x.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + r(), q = R * (0.04 + 0.07 * r()); x.beginPath(); x.arc(X + Math.cos(a) * q, Q + Math.sin(a) * q, R * 0.016 + 1.2, 0, 7); x.fill(); } } };
    const tom = ([X, Q, a, R]) => { const dx = Math.cos(a), dy = Math.sin(a); boru(T.K, (c) => { c.moveTo(X - dx * R * 3.4, Q - dy * R * 3.4); c.lineTo(X, Q); }, 9, 0.35, 0.75, 5); T.Y.strokeStyle = '#fff'; T.Y.lineWidth = 2.6; T.Y.beginPath(); T.Y.moveTo(X - dx * R * 3.4, Q - dy * R * 3.4); T.Y.lineTo(X, Q); T.Y.stroke(); for (const k of [-0.62, 0.62]) yap([X - dx * R * 0.6, Q - dy * R * 0.6, a + k, R * 1.75, R * 0.42]); cic([X + dx * R * 0.35, Q + dy * R * 0.35, R], [[1, 5], [0.7, 4], [0.4, 3]]); };
    TOMUR.forEach(tom); YAPRAK.forEach(yap); GULLER.forEach((q) => cic(q));
    // altın tozu: demetlerin çevresinde, ortaya doğru seyrelir
    T.Y.fillStyle = '#fff'; for (let i = 0; i < 120; i++) { const sg = r() < 0.68, a = r() * 6.28, d = 60 + Math.pow(r(), 0.7) * (sg ? 420 : 250), X = (sg ? 850 : 170) + Math.cos(a) * d, Q = (sg ? 1160 : 130) + Math.sin(a) * d * 0.9; if (X < 150 || X > 960 || Q < 64 || Q > 1326 || (Math.abs(X - ORT) < 300 && Q > 150 && Q < 1230) || T.M.getImageData(X, Q, 1, 1).data[0]) continue; T.Y.beginPath(); T.Y.arc(X, Q, 1.0 + r() * r() * 3.0, 0, 7); T.Y.fill(); }
    cerceve(); hep('KYTML', (x, k) => { x.fillStyle = k === 'K' ? gri(0.24) : '#000'; x.beginPath(); x.rect(-2, -2, W + 4, H + 4); x.roundRect(89, 4, W - 93, H - 8, 26); x.fill('evenodd'); }); return T;
  }

  /** Sırtın kalıbı: beş kabarık boğum, her birinin iki yanında boydan boya ince altın bant */
  function sirtCiz(k) {
    const [c, x] = bezi(320, H); x.fillStyle = k === 'K' ? gri(0.24) : '#000'; x.fillRect(0, 0, 320, H); if (k === 'Y') { x.fillStyle = '#fff'; for (const b of g.Kitap.arac.BOGUM) for (const s of [-1, 1]) x.fillRect(0, (b / 1.42 + 0.5) * H + s * 28 - 3, 320, 6); } return c;
  }

  /* ---------- adlar ---------- */
  const ORT = 556, YAZILAR = { kitap: { aile: 'Kapak Kitap', stil: 'italic', agirlik: 600, buyuk: 146 } };
  let yaziTuru = 'kitap';
  /* Adların yaklaşamayacağı yerler: kalbin sapı, yıl, güller ve yapraklar */
  const engel = () => [[ORT - 50, 622, 14], [ORT + 50, 622, 14], [ORT, 1112, 26], ...GULLER.map(([x, y, R]) => [x, y, R * 1.02]), ...TOMUR.map(([x, y, a, R]) => [x + Math.cos(a) * R, y + Math.sin(a) * R, R * 1.5]), ...YAPRAK.flatMap(([x, y, a, L, e]) => [0.35, 0.65, 0.92].map((t) => [x + Math.cos(a) * L * t, y + Math.sin(a) * L * t, e * (t > 0.9 ? 0.4 : 0.9)]))];
  const yaziFont = (p) => { const Y = YAZILAR[yaziTuru]; return `${Y.stil} ${Y.agirlik} ${p}px "${Y.aile}", serif`; }, duzen = () => ({ font: yaziFont, ort: ORT, en: 660, orta: 850, boy: 390, oyna: [0, -12, -24, -36, -48, 12], buyuk: YAZILAR[yaziTuru].buyuk, engel: engel(), pay: 24 });
  function yaziCiz(ad, yil) {
    const [c, x] = bezi(W, H); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = x.lineJoin = 'round'; motifCiz(x, ORT, 352, 12.6);
    isimDuzeni(x, ad, duzen()).ciz(x);
    x.font = yaziFont(60); x.textAlign = 'center'; x.fillText(String(yil), ORT, 1132); return c;
  }

  /* Ağır çizimler hazır gelir (kapak-resim.js); resim açılamazsa burada çizilir */
  const hazir = {}; for (const [k, u] of Object.entries(g.KAPAK_RESIM ?? {})) { const r = new Image(); r.onload = () => { hazir[k] = r; }; r.src = u; }
  let cizili = null; const kalip = (k) => hazir[k] ?? (cizili ??= kalipCiz())[k].canvas;

  const KP = g.Kitap.KAPAKLAR; for (const [k, R] of Object.entries(RENKLER)) KP['gul_' + k] = { ozel: true, sirt: null, bogum: true, cizgi: 0, puf: 6, yaldiz: ALTIN, kenar: [0.95, 0.70, 0.42, 0.55], renk: R.ust, koyu: R.alt, ...R };
  /** Kadının rengini seçer; tüy ve kurdele de ona uyar */
  function sec(k) { KP.gul = KP['gul_' + k]; g.Mekan.tuyRenk = RENKLER[k].tuy; }
  sec(SECILEN);

  g.Kitap.ozelKapak = { RENKLER, YAZILAR, kalipCiz, duzen, sec, yazi(k) { yaziTuru = k; },
    program: (sahne) => ({ pis: sahne.program(TAM_VS, PIS_FS), ciz: sahne.program(VS, CIZ_FS) }),
    /** kitap: Kitap. Kalıpları ve adları yükler, eğim ve renk resimlerini pişirmeye hazırlar */
    pisir(kitap, ad, yil, sirt) {
      const s = kitap.s, gl = kitap.gl, R = kitap.kapak, pr = (kitap.pr.ozel ??= this.program(s)).pis; gl.useProgram(pr.p); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      const t = [...'KYTML', 'Z'].map((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); const d = s.doku(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, sirt ? sirtCiz(k) : k === 'Z' ? yaziCiz(ad, yil) : kalip(k)); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.uniform1i(pr.u[k], i); return d; });
      gl.activeTexture(gl.TEXTURE0); gl.uniform1f(pr.u.puf, R.puf); gl.uniform2f(pr.u.pen, sirt ? 0.3125 : 1, sirt ? 0.313 : 0); for (const [k, v] of Object.entries({ ust: R.ust, alt: R.alt, gul0: R.gul[0], gul1: R.gul[1], gul2: R.gul[2], dal0: R.dal[0], dal1: R.dal[1], yazi: R.yazi })) gl.uniform3fv(pr.u[k], v); return { pr, t, bitir: () => t.forEach((d) => gl.deleteTexture(d)) };
    },
  };
})(globalThis);

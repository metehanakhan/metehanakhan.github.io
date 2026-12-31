/* Kâğıt uçak. Tek bir kâğıt vardır: üstüne yazılan sayfa, katlanan sayfa ve uçan uçak aynı yüzeydir, hiçbir yerde resim değişmez.
 * Kâğıt gerçek kat çizgilerinden bölünür; her parça sırayla kendi çizgisinde döner (köşeler, kenarlar, ortadan ikiye, kanatlar).
 * kat(t) bütün katlamayı tek bir zamana bağlar: ileri sarınca uçak olur, geri sarınca aynı yoldan açılır.
 * Birim: kâğıdın eni 1. Yazan yüz +z. Burun +y. */
(function (g) {
  'use strict';
  const A = 0.5,
    L = 1.38,
    W0 = 0.01,
    W1 = 0.124,
    PI = Math.PI,
    sik = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    kar = (a, b, k) => a + (b - a) * k;

  /* ---------- kâğıdı kat çizgilerinden böl ---------- */
  const N = [0, L],
    yon = (d) => [Math.sin((d * PI) / 180), -Math.cos((d * PI) / 180)]; // burundan aşağı, ortadan d derece dışa
  const CIZ = [
    { c: N, d: yon(45) },
    { c: N, d: yon(22.5) },
    (() => {
      const x = W1 - W0,
        y = -L,
        u = Math.hypot(x, y);
      return { c: [W0, L], d: [x / u, y / u] };
    })(),
  ];
  const dis = (k, p) => (p[0] - CIZ[k].c[0]) * -CIZ[k].d[1] + (p[1] - CIZ[k].c[1]) * CIZ[k].d[0]; // artı: dönen taraf
  const yansit = (k, p) => {
    const r = dis(k, p),
      d = CIZ[k].d;
    return [p[0] + 2 * r * d[1], p[1] - 2 * r * d[0]];
  };
  function bol() {
    let P = [
      {
        q: [
          [0, 0],
          [A, 0],
          [A, L],
          [0, L],
        ].map((p) => ({ s: p, f: p })),
        b: [0, 0, 0],
      },
    ];
    const iz = [];
    for (let k = 0; k < 3; k++) {
      const Y = [];
      for (const { q, b } of P) {
        const yan = [[], []],
          kes = [],
          n = q.length;
        for (let i = 0; i < n; i++) {
          const u = q[i],
            v = q[(i + 1) % n],
            a = dis(k, u.f),
            c = dis(k, v.f);
          if (a >= -1e-6) yan[1].push(u);
          if (a <= 1e-6) yan[0].push(u);
          if (a * c < -1e-12) {
            const t = a / (a - c),
              m = { s: [0, 1].map((j) => kar(u.s[j], v.s[j], t)), f: [0, 1].map((j) => kar(u.f[j], v.f[j], t)) };
            yan[0].push(m);
            yan[1].push(m);
            kes.push(m);
          } else if (Math.abs(a) <= 1e-6) kes.push(u);
        }
        if (kes.length > 1 && yan[0].length > 2 && yan[1].length > 2) iz.push([...kes[0].s, ...kes[1].s, k]);
        [0, 1].forEach((t) => {
          if (yan[t].length > 2 && Math.abs(alan(yan[t])) > 1e-5) {
            const b2 = b.slice();
            b2[k] = t;
            Y.push({ q: t ? yan[t].map((m) => ({ s: m.s, f: yansit(k, m.f) })) : yan[t], b: b2 });
          }
        });
      }
      P = Y;
    }
    const V = [],
      koy = (p, b) => V.push(p[0], p[1], b[0] + 2 * b[1] + 4 * b[2]); // köşe: kâğıttaki yer, hangi katlarda döndüğü
    const ucgen = (a, b, c, k, n) => {
      const u = [
          [a, b],
          [b, c],
          [c, a],
        ].map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1])),
        m = Math.max(...u);
      if (m < 0.1 || !n) {
        koy(a, k);
        koy(b, k);
        koy(c, k);
        return;
      }
      const i = u.indexOf(m),
        [p, q, r] = [
          [a, b, c],
          [b, c, a],
          [c, a, b],
        ][i],
        o = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      ucgen(p, o, r, k, n - 1);
      ucgen(o, q, r, k, n - 1);
    };
    for (const { q, b } of P) for (let i = 1; i < q.length - 1; i++) ucgen(q[0].s, q[i].s, q[i + 1].s, b, 12);
    // Üçgenlerin kenarı kıl payı dışa alınır: aralarından arka plan nokta nokta görünmez
    const E = 0.0003;
    for (let i = 0; i < V.length; i += 9) {
      const p = [0, 3, 6].map((j) => [V[i + j], V[i + j + 1]]),
        yon = Math.sign((p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0])) || 1,
        n = p.map((a, j) => {
          const b = p[(j + 1) % 3],
            u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          return [(yon * (b[1] - a[1])) / u, (-yon * (b[0] - a[0])) / u];
        });
      p.forEach((a, j) => {
        const m = n[(j + 2) % 3],
          q = n[j],
          c = E / Math.max(0.05, 1 + m[0] * q[0] + m[1] * q[1]);
        // orta kat: iki yarı birbirinin üstüne biraz taşar, araları açık kalmaz
        V[i + 3 * j] = Math.abs(a[0]) < 1e-6 ? -0.0016 : Math.min(0.5, a[0] + (m[0] + q[0]) * c);
        V[i + 3 * j + 1] = Math.min(L, Math.max(0, a[1] + (m[1] + q[1]) * c));
      });
    }
    return { ag: new Float32Array(V), iz };
  }
  const alan = (q) => {
    let t = 0;
    for (let i = 0; i < q.length; i++) {
      const a = q[i].s,
        b = q[(i + 1) % q.length].s;
      t += a[0] * b[1] - a[1] * b[0];
    }
    return t / 2;
  };

  /* ---------- katlamanın saati ---------- */
  // Her kat: ağırlığıyla kalkar, tepede yavaşlar, iner ve parmakla bastırılmış gibi yatar
  const egri = (p) => {
      p = sik(p);
      return p * p * p * (p * (p * 6 - 15) + 10);
    },
    pay = (t, a, s) => (t - a) / s;
  const KAT = {
      k1: [
        [0.12, 0.8],
        [0.36, 0.8],
      ],
      k2: [
        [0.98, 0.72],
        [1.22, 0.72],
      ],
      orta: [1.86, 0.8],
      kan: [
        [2.62, 0.66],
        [2.76, 0.66],
      ],
      ac: [3.42, 0.8],
    },
    SON = 4.22;
  const YATIK = { h: 1.475, w: 1.4 }; // uçuştaki açı: gövde ve kanat
  /** t: 0 düz kâğıt, SON uçak. Açılar [sol, sağ] ve kâğıdın duruşu */
  function kat(t) {
    const kis = (i) => (([a, s]) => egri(pay(t, a, s)))(i),
      basla = (q) => q.map(kis),
      k1 = basla(KAT.k1),
      k2 = basla(KAT.k2),
      o = kis(KAT.orta),
      kn = basla(KAT.kan),
      ac = kis(KAT.ac);
    const h = kar(o * (PI / 2 - 0.015), YATIK.h, ac),
      hiz = (q) => {
        const e = 0.012;
        return (egri(pay(t + e, ...q)) - egri(pay(t - e, ...q))) / (2 * e);
      };
    return {
      a: [0, 1].map((i) => [k1[i] * PI, k2[i] * PI, kar(kn[i] * (PI - 0.1), YATIK.w, ac), h]),
      hiz: [0, 1].map((i) => [hiz(KAT.k1[i]) * PI, hiz(KAT.k2[i]) * PI, hiz(KAT.kan[i]) * PI - hiz(KAT.ac) * 1.6, (hiz(KAT.orta) * PI) / 2]),
      egil: egri(pay(t, 0, 1.0)),
      don: egri(pay(t, 1.8, 0.95)),
      kalk: egri(pay(t, 3.3, 0.98)),
    };
  }

  /* ---------- duruş: dördey ---------- */
  const Qc = (x, y, z, a) => {
    const s = Math.sin(a / 2),
      u = Math.hypot(x, y, z) || 1;
    return [(x / u) * s, (y / u) * s, (z / u) * s, Math.cos(a / 2)];
  };
  const Qx = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
  const Qk = (a, b, k) => {
    let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3],
      s = 1;
    if (c < 0) {
      c = -c;
      s = -1;
    }
    let u = 1 - k,
      v = k;
    if (c < 0.9995) {
      const w = Math.acos(c),
        n = Math.sin(w);
      u = Math.sin((1 - k) * w) / n;
      v = Math.sin(k * w) / n;
    }
    const q = a.map((x, i) => u * x + v * s * b[i]),
      m = Math.hypot(...q);
    return q.map((x) => x / m);
  };
  const Qm = ([x, y, z, w]) => [
    1 - 2 * (y * y + z * z),
    2 * (x * y + z * w),
    2 * (x * z - y * w),
    2 * (x * y - z * w),
    1 - 2 * (x * x + z * z),
    2 * (y * z + x * w),
    2 * (x * z + y * w),
    2 * (y * z - x * w),
    1 - 2 * (x * x + y * y),
  ]; // sütun sütun
  /** Burnu d yönüne, sırtı yukarı bakan duruş; yat: kanat yatırma */
  const EL = (27 * PI) / 180,
    YUKARI = [0, Math.cos(EL), Math.sin(EL)];
  function bak(d, yat = 0, yuk = YUKARI) {
    const u = Math.hypot(...d) || 1;
    d = d.map((x) => x / u);
    let r = [d[1] * yuk[2] - d[2] * yuk[1], d[2] * yuk[0] - d[0] * yuk[2], d[0] * yuk[1] - d[1] * yuk[0]];
    const m = Math.hypot(...r) || 1;
    r = r.map((x) => x / m);
    let s = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]];
    const c = Math.cos(yat),
      n = Math.sin(yat),
      r2 = r.map((x, i) => x * c - s[i] * n),
      s2 = r.map((x, i) => x * n + s[i] * c),
      M = [r2[0], d[0], s2[0], r2[1], d[1], s2[1], r2[2], d[2], s2[2]]; // satır satır
    const t = M[0] + M[4] + M[8];
    let q;
    if (t > 0) {
      const k = Math.sqrt(t + 1) * 2;
      q = [(M[7] - M[5]) / k, (M[2] - M[6]) / k, (M[3] - M[1]) / k, k / 4];
    } else if (M[0] > M[4] && M[0] > M[8]) {
      const k = Math.sqrt(1 + M[0] - M[4] - M[8]) * 2;
      q = [k / 4, (M[1] + M[3]) / k, (M[2] + M[6]) / k, (M[7] - M[5]) / k];
    } else if (M[4] > M[8]) {
      const k = Math.sqrt(1 + M[4] - M[0] - M[8]) * 2;
      q = [(M[1] + M[3]) / k, k / 4, (M[5] + M[7]) / k, (M[2] - M[6]) / k];
    } else {
      const k = Math.sqrt(1 + M[8] - M[0] - M[4]) * 2;
      q = [(M[2] + M[6]) / k, (M[5] + M[7]) / k, k / 4, (M[3] - M[1]) / k];
    }
    return q;
  }

  /* ---------- çizim ---------- */
  const ORT = `#version 300 es
precision highp float; precision highp int;
uniform vec4 aci[2], esn[2]; // sol ve sağ yarının kat açıları (köşe, kenar, kanat, orta) ve esneme
uniform mat3 don; uniform vec4 yer; uniform float ince; uniform vec2 boy; // yer: x, y, z, ölçek (css px, ekranın ortası sıfır, y yukarı)
const vec2 N=vec2(0.,${L}); const float ODAK=1150.;
// c'den geçen, d yönündeki çizgide döndür. z0: kâğıdın kalınlığı için eksen payı. k: uca doğru geri kalan esneme
vec3 cevir(vec3 p,vec2 c,vec2 d,float z0,float t,float k,float yon){ vec2 n=vec2(-d.y,d.x); float r=dot(p.xy-c,n),s=dot(p.xy-c,d),z=(p.z-z0)*yon; float f=t-k*r; float a,b; if(abs(k)<1e-3){a=r*cos(t);b=r*sin(t);}else{a=(sin(t)-sin(f))/k;b=(cos(f)-cos(t))/k;} a-=z*sin(f); b+=z*cos(f); return vec3(c+d*s+n*a,z0+b*yon); }
vec3 katla(vec2 p,int b,vec4 a,vec4 e){ vec3 q=vec3(p,0.);
  if((b&1)>0)q=cevir(q,N,vec2(.70710678,-.70710678),.5*ince,a.x,e.x,1.);
  if((b&2)>0)q=cevir(q,N,vec2(.38268343,-.92387953),1.5*ince,a.y,e.y,1.);
  if((b&4)>0)q=cevir(q,vec2(${W0},${L}),vec2(${CIZ[2].d[0].toFixed(8)},${CIZ[2].d[1].toFixed(8)}),-.5*ince,a.z,e.z,-1.);
  return cevir(q,vec2(0.),vec2(0.,-1.),4.*ince,a.w,e.w,1.); }
`;
  const KVS =
    ORT +
    `layout(location=0) in vec3 k; uniform float yan; centroid out vec3 P,Nr; centroid out vec2 K; 
void main(){ int i=yan<0.?0:1; int b=int(k.z+.5); vec4 a=aci[i],e=esn[i]; const float h=.004; vec3 q=katla(k.xy,b,a,e),u=katla(k.xy+vec2(h,0.),b,a,e)-q,v=katla(k.xy+vec2(0.,h),b,a,e)-q; vec3 n=normalize(cross(u,v)); q.x*=yan; n.x*=yan; K=vec2(k.x*yan,k.y);
  P=don*(q-vec3(0.,${(L / 2).toFixed(3)},0.))*yer.w+yer.xyz; Nr=don*n; float w=1.-P.z/ODAK; gl_Position=vec4(P.xy/(boy*.5),-P.z/2600.*w,w); }`;
  // ışıktan bakış: kâğıdın kendi üstüne düşen gölgesi
  const GVS = KVS.replace('float w=1.-P.z/ODAK; gl_Position=vec4(P.xy/(boy*.5),-P.z/2600.*w,w);', 'vec3 d=(P-yer.xyz)/(yer.w*1.02); gl_Position=vec4(isx*d,1.);').replace(
    'uniform float yan;',
    'uniform float yan; uniform mat3 isx;',
  );
  // yere ya da duvara düşen gölge: düz: yüzeyin bir noktası ve ona dik yön, igk: ışığın geldiği yön, tit: yumuşatma kayması
  const DVS = KVS.replace(
    'float w=1.-P.z/ODAK; gl_Position=vec4(P.xy/(boy*.5),-P.z/2600.*w,w);',
    'vec3 l=normalize(igk+tit.xyz); float t=dot(P-duz,dik)/max(dot(l,dik),.05); P-=l*t; float w=1.-P.z/ODAK; gl_Position=vec4(P.xy/(boy*.5),tit.w*w,w);',
  ).replace('uniform float yan;', 'uniform float yan; uniform vec3 duz,dik,igk; uniform vec4 tit;');
  const BOS = `#version 300 es
precision highp float; out vec4 o; void main(){ o=vec4(1.); }`;
  const DFS = `#version 300 es
precision highp float; centroid in vec3 P; out vec4 o; uniform float koyu; uniform vec2 kes; void main(){ o=vec4(koyu*smoothstep(kes.x,kes.y,-P.y)); }`;
  // toplanan gölgeyi ekrana serer
  const SVS = '#version 300 es\nout vec2 u; void main(){ u=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(u*2.-1.,0.,1.); }';
  const SFS = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D top; uniform float koyu; void main(){ vec2 e=1.5/vec2(textureSize(top,0)); float c=texture(top,u).r*.28; for(int i=0;i<4;i++){ vec2 s=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.); c+=texture(top,u+s*e).r*.11+texture(top,u+(i<2?vec2(s.y,0.):vec2(0.,s.y))*e*1.9).r*.07; } o=vec4(0.,0.,0.,1.-pow(1.-koyu,min(c,1.))); }`;
  const KFS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; centroid in vec3 P,Nr; centroid in vec2 K; out vec4 o; uniform sampler2D golge,yazi,doku; uniform mat3 isx; uniform vec4 yer,isk,erit; uniform vec3 sic; uniform vec4 iz[12]; uniform float izg[12]; uniform float murek,gor,oda; const float ODAK=1150.;
// isk: ışığın geldiği yer (kapı) ve gücü. erit: ışığın içinde kaybolma rengi ve miktarı
vec3 L(vec3 c){ return c*c*(.70*c+.30); }
float duzen(vec2 p){ uvec2 q=uvec2(p); uint a=q.x^q.y; return float(((a&1u)<<3)|((q.y&1u)<<2)|(a&2u)|((q.y&2u)>>1))/16.; }
void main(){ vec3 n=normalize(Nr); vec3 v=normalize(vec3(0.,0.,ODAK)-P); float on=dot(n,v)>0.?1.:0.; vec3 y=on>.5?n:-n;
  // kat izleri: ince bir sırt, bir yanı ışık alır
  float ize=0.,izi=0.; vec2 kx=vec2(abs(K.x),K.y); for(int i=0;i<12;i++){ if(izg[i]<.01)continue; vec2 a=iz[i].xy,u=iz[i].zw-a; vec2 w=kx-a; float t=clamp(dot(w,u)/dot(u,u),0.,1.); vec2 r=w-u*t; float d=length(r); float s=sign(r.x*u.y-r.y*u.x); ize+=izg[i]*exp(-d*d/(.0030*.0030)); izi+=izg[i]*s*exp(-d/.012); }
  vec3 lk=normalize(vec3(-.42,.60,.68)); vec3 q=isx*((P-yer.xyz)/(yer.w*1.02)); // ışığın gözünden yer
  float tara=.0,say=0.,ac=0.; vec3 nl=isx*y; vec2 eg=clamp(-nl.xy/min(nl.z,-.12),-4.,4.); float pay=.0011+.0009*length(eg); float don2=duzen(gl_FragCoord.xy)*6.283; vec2 uv=q.xy*.5+.5; float z=q.z*.5+.5;
  for(int i=0;i<10;i++){ float f=float(i)+.5,a=f*2.39996+don2,r=sqrt(f/10.)*.050; vec2 k=vec2(cos(a),sin(a))*r; float s=texture(golge,uv+k).r,b=z+dot(eg,k)-pay; if(s<b){tara+=b-s;say+=1.;} } if(say>.5){ float en=clamp(tara/say*.62,.0035,.050); for(int i=0;i<32;i++){ float f=float(i)+.5,a=f*2.39996+don2,r=sqrt(f/32.)*en; vec2 k=vec2(cos(a),sin(a))*r; ac+=step(z+dot(eg,k)-pay,texture(golge,uv+k).r); } ac/=32.; } else ac=1.;
  float lif=texture(doku,K*vec2(1.6,1.3)).r-.5, lif2=texture(doku,K*5.3+.3).g-.5; vec3 yg=normalize(y+vec3(lif+izi*.30*(on*2.-1.),lif2,0.)*.10);
  vec3 kag=on>.5?vec3(.985,.95,.89):vec3(.955,.905,.83); kag*=1.+.05*lif2; if(on>.5){ float m=texture(yazi,vec2(K.x+.5,1.-K.y/${L})).r; kag=mix(kag,vec3(.022,.018,.045),m*murek*.93); } else { float m=texture(yazi,vec2(K.x+.5,1.-K.y/${L})).r; kag*=1.-.10*m*murek; }
  vec2 ke=vec2(.5-abs(K.x),min(K.y,${L}-K.y)); float kn=min(ke.x,ke.y);
  vec3 kapi=isk.xyz-P; float ku=length(kapi); kapi/=ku; float yak=isk.w/(1.+ku*ku/230000.); vec3 sc=L(sic);
  vec3 c=kag*oda*(vec3(1.,.90,.78)*1.08*max(dot(yg,lk),0.)*mix(.10,1.,ac)+vec3(.315,.280,.265)*(.75+.35*yg.y)*mix(.72,1.,ac)); c+=kag*sc*yak*(1.05*max(dot(yg,kapi),0.)+.34*max(dot(-y,kapi),0.));
  c+=sc*yak*.35*pow(1.-max(dot(y,v),0.),3.)*max(dot(-v,kapi)+.6,0.); c*=1.-.13*ize; c*=mix(vec3(1.08,.72,.48),vec3(1.),oda); c*=1.+.10*exp(-kn/.0045);
  c=mix(c,erit.rgb,erit.a); { vec3 k=c*(1.+.42*c)/(1.+.56*c+.10*c*c); c=mix(k,c,erit.a); } c=sqrt(clamp(c,0.,1.)); c=mix(c,pow(c,vec3(.93)),.6); o=vec4(c*gor,gor); }`;

  const ISX = (() => {
    const l = [-0.42, 0.6, 0.68],
      m = Math.hypot(...l),
      z = l.map((v) => v / m);
    let x = [z[2], 0, -z[0]];
    const u = Math.hypot(...x);
    x = x.map((v) => v / u);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    return [x[0], y[0], -z[0], x[1], y[1], -z[1], x[2], y[2], -z[2]];
  })();
  const TIT = Array.from({ length: 51 }, (_, i) => {
      const a = i * 2.39996,
        r = Math.sqrt((i + 0.5) / 51);
      return [Math.cos(a) * r, Math.sin(a) * r];
    }),
    GB = 1024,
    GT = [384, 768];

  /** Aynı çizim iki yerde kullanılır: tarayıcıda WebGL2, denetimde ham OpenGL. d: bir karenin bütün değerleri */
  class Ucak {
    constructor(tuval) {
      this.tuval = tuval;
      const b = (this.b = Ucak.B ||= bol());
      this.say = b.ag.length / 3;
      this.yaziYeni = null;
      try {
        this.kur();
      } catch (e) {
        this.x = null;
        g.console?.warn(e);
      }
      tuval.addEventListener?.('webglcontextlost', (e) => {
        e.preventDefault();
        this.x = null;
      });
      tuval.addEventListener?.('webglcontextrestored', () => {
        try {
          this.kur();
          this.yaziYeni = this.sonYazi;
        } catch {}
      });
    }
    kur() {
      const x = this.tuval.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, powerPreference: 'low-power' });
      if (!x) return;
      const pr = (v, f) => {
        const p = x.createProgram();
        for (const [t, s] of [
          [x.VERTEX_SHADER, v],
          [x.FRAGMENT_SHADER, f],
        ]) {
          const h = x.createShader(t);
          x.shaderSource(h, s);
          x.compileShader(h);
          if (!x.getShaderParameter(h, x.COMPILE_STATUS)) throw new Error(x.getShaderInfoLog(h));
          x.attachShader(p, h);
        }
        x.linkProgram(p);
        const u = {};
        for (let i = 0, n = x.getProgramParameter(p, x.ACTIVE_UNIFORMS); i < n; i++) {
          const a = x.getActiveUniform(p, i).name;
          u[a.replace('[0]', '')] = x.getUniformLocation(p, a);
        }
        return { p, u };
      };
      this.pk = pr(KVS, KFS);
      this.pg = pr(GVS, BOS);
      this.pd = pr(DVS, DFS);
      this.ps = pr(SVS, SFS);
      const v = (this.v = x.createVertexArray());
      x.bindVertexArray(v);
      x.bindBuffer(x.ARRAY_BUFFER, x.createBuffer());
      x.bufferData(x.ARRAY_BUFFER, this.b.ag, x.STATIC_DRAW);
      x.enableVertexAttribArray(0);
      x.vertexAttribPointer(0, 3, x.FLOAT, false, 0, 0);
      const dk = (f, sar) => {
        const t = x.createTexture();
        x.bindTexture(x.TEXTURE_2D, t);
        for (const k of [x.TEXTURE_MIN_FILTER, x.TEXTURE_MAG_FILTER]) x.texParameteri(x.TEXTURE_2D, k, f);
        for (const k of [x.TEXTURE_WRAP_S, x.TEXTURE_WRAP_T]) x.texParameteri(x.TEXTURE_2D, k, sar);
        return t;
      };
      this.gt = dk(x.NEAREST, x.CLAMP_TO_EDGE);
      x.texImage2D(x.TEXTURE_2D, 0, x.DEPTH_COMPONENT24, GB, GB, 0, x.DEPTH_COMPONENT, x.UNSIGNED_INT, null);
      this.gf = x.createFramebuffer();
      x.bindFramebuffer(x.FRAMEBUFFER, this.gf);
      x.framebufferTexture2D(x.FRAMEBUFFER, x.DEPTH_ATTACHMENT, x.TEXTURE_2D, this.gt, 0);
      x.drawBuffers([x.NONE]);
      x.readBuffer(x.NONE);
      x.bindFramebuffer(x.FRAMEBUFFER, null);
      this.tt = dk(x.LINEAR, x.CLAMP_TO_EDGE);
      x.texImage2D(x.TEXTURE_2D, 0, x.RGBA8, ...GT, 0, x.RGBA, x.UNSIGNED_BYTE, null);
      this.tf = x.createFramebuffer();
      x.bindFramebuffer(x.FRAMEBUFFER, this.tf);
      x.framebufferTexture2D(x.FRAMEBUFFER, x.COLOR_ATTACHMENT0, x.TEXTURE_2D, this.tt, 0);
      x.bindRenderbuffer(x.RENDERBUFFER, x.createRenderbuffer());
      x.renderbufferStorage(x.RENDERBUFFER, x.DEPTH_COMPONENT16, ...GT);
      x.framebufferRenderbuffer(x.FRAMEBUFFER, x.DEPTH_ATTACHMENT, x.RENDERBUFFER, x.getParameter(x.RENDERBUFFER_BINDING));
      x.bindFramebuffer(x.FRAMEBUFFER, null);
      this.dt = dk(x.LINEAR, x.REPEAT);
      x.texImage2D(x.TEXTURE_2D, 0, x.RGBA, 256, 256, 0, x.RGBA, x.UNSIGNED_BYTE, g.Arama.doku());
      x.generateMipmap(x.TEXTURE_2D);
      x.texParameteri(x.TEXTURE_2D, x.TEXTURE_MIN_FILTER, x.LINEAR_MIPMAP_LINEAR);
      this.yt = dk(x.LINEAR, x.CLAMP_TO_EDGE);
      x.texImage2D(x.TEXTURE_2D, 0, x.RGBA, 1, 1, 0, x.RGBA, x.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      x.texParameteri(x.TEXTURE_2D, x.TEXTURE_MIN_FILTER, x.LINEAR_MIPMAP_LINEAR);
      this.x = x;
    }
    boyutla(en, boy, ol) {
      this.en = en;
      this.boy = boy;
      const W = Math.round(en * ol),
        H = Math.round(boy * ol);
      if (this.tuval.width !== W || this.tuval.height !== H) {
        this.tuval.width = W;
        this.tuval.height = H;
      }
    }
    /** kanvas: siyah üstüne beyaz yazı */
    yaz(kanvas) {
      this.yaziYeni = this.sonYazi = kanvas;
    }
    temizle() {
      const x = this.x;
      if (!x) return;
      x.bindFramebuffer(x.FRAMEBUFFER, null);
      x.clearColor(0, 0, 0, 0);
      x.clear(x.COLOR_BUFFER_BIT);
    }
    /** d: { aci:[4,4], esn:[4,4], q, yer:[x,y,z,ölçek], ince, sic, isk:[x,y,z,güç], erit:[r,g,b,a], izg:[köşe,kenar,kanat,orta], murek, gor, zemin:{duz,dik,igk,koyu,yay,kes} } */
    ciz(d) {
      const x = this.x;
      if (!x) return;
      if (this.yaziYeni) {
        x.activeTexture(x.TEXTURE1);
        x.bindTexture(x.TEXTURE_2D, this.yt);
        x.texImage2D(x.TEXTURE_2D, 0, x.RGBA, x.RGBA, x.UNSIGNED_BYTE, this.yaziYeni);
        x.generateMipmap(x.TEXTURE_2D);
        this.yaziYeni = null;
      }
      const M = Qm(d.q),
        ortak = ({ p, u }) => {
          x.useProgram(p);
          x.uniform4fv(u.aci, d.aci.flat());
          x.uniform4fv(u.esn, d.esn.flat());
          x.uniformMatrix3fv(u.don, false, M);
          x.uniform4fv(u.yer, d.yer);
          x.uniform1f(u.ince, d.ince);
          if (u.boy) x.uniform2f(u.boy, this.en, this.boy);
          return u;
        },
        cift = (u) => {
          for (const s of [-1, 1]) {
            x.uniform1f(u.yan, s);
            x.drawArrays(x.TRIANGLES, 0, this.say);
          }
        };
      x.bindVertexArray(this.v);
      x.enable(x.DEPTH_TEST);
      x.depthMask(true);
      x.disable(x.BLEND);
      x.bindFramebuffer(x.FRAMEBUFFER, this.gf);
      x.viewport(0, 0, GB, GB);
      x.clear(x.DEPTH_BUFFER_BIT);
      let u = ortak(this.pg);
      x.uniformMatrix3fv(u.isx, false, ISX);
      cift(u);
      const z = d.zemin,
        yerde = z && z.koyu > 0.004;
      x.clearColor(0, 0, 0, 0);
      x.enable(x.BLEND);
      if (yerde) {
        x.bindFramebuffer(x.FRAMEBUFFER, this.tf);
        x.viewport(0, 0, ...GT);
        x.clear(x.COLOR_BUFFER_BIT | x.DEPTH_BUFFER_BIT);
        x.blendFunc(x.ONE, x.ONE);
        u = ortak(this.pd);
        x.uniform3fv(u.duz, z.duz);
        x.uniform3fv(u.dik, z.dik);
        x.uniform3fv(u.igk, z.igk);
        x.uniform2fv(u.kes, z.kes);
        x.uniform1f(u.koyu, 1 / TIT.length);
        TIT.forEach(([a, b], i) => {
          x.uniform4f(u.tit, a * z.yay, b * z.yay, 0, 0.99 - i * 0.002);
          cift(u);
        });
      }
      x.bindFramebuffer(x.FRAMEBUFFER, null);
      x.viewport(0, 0, this.tuval.width, this.tuval.height);
      x.clear(x.COLOR_BUFFER_BIT | x.DEPTH_BUFFER_BIT);
      x.blendFunc(x.ONE, x.ONE_MINUS_SRC_ALPHA);
      if (yerde) {
        x.useProgram(this.ps.p);
        x.activeTexture(x.TEXTURE0);
        x.bindTexture(x.TEXTURE_2D, this.tt);
        x.uniform1i(this.ps.u.top, 0);
        x.uniform1f(this.ps.u.koyu, z.koyu);
        x.depthMask(false);
        x.drawArrays(x.TRIANGLES, 0, 3);
        x.depthMask(true);
      }
      u = ortak(this.pk);
      [this.gt, this.yt, this.dt].forEach((t, i) => {
        x.activeTexture(x.TEXTURE0 + i);
        x.bindTexture(x.TEXTURE_2D, t);
      });
      x.uniform1i(u.golge, 0);
      x.uniform1i(u.yazi, 1);
      x.uniform1i(u.doku, 2);
      x.uniformMatrix3fv(u.isx, false, ISX);
      x.uniform4fv(u.isk, d.isk);
      x.uniform4fv(u.erit, d.erit);
      x.uniform3fv(u.sic, d.sic);
      x.uniform1f(u.murek, d.murek);
      x.uniform1f(u.gor, d.gor);
      x.uniform1f(u.oda, d.oda ?? 1);
      const { izd, izg } = Ucak.izler(d.izg);
      x.uniform4fv(u.iz, izd);
      x.uniform1fv(u.izg, izg);
      cift(u);
    }
    static izler(g4) {
      const I = (Ucak.B ||= bol()).iz,
        izd = new Float32Array(48),
        izg = new Float32Array(12);
      izd.set([0, 0, 0, L]);
      izg[0] = g4[3];
      I.slice(0, 11).forEach((q, i) => {
        izd.set(q.slice(0, 4), 4 + i * 4);
        izg[i + 1] = g4[q[4]];
      });
      return { izd, izg };
    }
  }
  Object.assign(Ucak, { bol, kat, SON, Qc, Qx, Qk, Qm, bak, YUKARI, EL, ORAN: L, ISX, TIT, GB, GT, KVS, GVS, DVS, KFS, DFS, SVS, SFS, BOS, YATIK });
  g.Ucak = Ucak;
})(globalThis);

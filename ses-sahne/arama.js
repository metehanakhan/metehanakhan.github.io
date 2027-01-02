/* Arama ekranı: aralanan kapı. Ararken kapı aralığından ışık sızar, açınca kapı ağırlığıyla açılır, konuşan ışığı parlatır, bitince kapı usulca kapanır.
 * Kaydederken, dinlerken ve mesaj yazarken aynı sahne kullanılır. İki tuşun yeri hiç değişmez, yalnız içleri değişir.
 * Çizim: duvar dokusu bir kez üretilir, her karede tek hafif gölgelendirici çalışır. Hareketin hepsi yay() ile, yarıda kesilince hızını koruyup döner. */
(function (g) {
  'use strict';
  const IK = {
    tel: '<path d="M6.62 10.79c1.440 2.830 3.760 5.140 6.590 6.590l2.200-2.200c.27-.27.67-.36 1.020-.24 1.120.37 2.330.57 3.570.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1C10.610 21 3 13.390 3 4c0-.55.45-1 1-1h3.500c.55 0 1 .45 1 1 0 1.250.2 2.450.57 3.570.11.35.03.74-.25 1.020z" fill="currentColor" stroke="none"/>',
    hop: '<path fill="currentColor" d="M4 9.500v5h3.400l4.600 4v-13l-4.600 4z"/><path d="M15.300 9.300c1.400 1.500 1.400 3.900 0 5.400M18 6.800c2.900 2.900 2.900 7.500 0 10.400"/>',
    cal: '<path fill="currentColor" d="M8.200 5.600v12.800c0 .8.9 1.300 1.600.8l9.300-6.400a1 1 0 0 0 0-1.600L9.800 4.800c-.7-.5-1.600 0-1.600.8z"/>',
    dur: '<rect x="6.500" y="6.500" width="11" height="11" rx="2.400" fill="currentColor"/>',
    ucak: '<path fill="currentColor" d="M20.800 3.200 2.900 10.300c-.6.2-.6 1 0 1.200l5.200 1.900z"/><path fill="currentColor" d="m20.800 3.200-9.600 12 .1 4.900c0 .6.8.9 1.100.4l1.900-2.900 3.500 1.800c.4.2.8 0 .9-.4z"/>',
    kalem: '<path d="m5 19 1-4.200L16.300 4.500a1.900 1.900 0 0 1 2.700 0l.5.5a1.900 1.900 0 0 1 0 2.700L9.200 18z"/><path d="m14.300 6.500 3.200 3.200"/>',
    gonder: '<path fill="currentColor" d="M4.200 5.200 20 12 4.200 18.800l2-6.800z"/><path d="M6.200 12h6"/>',
    yazi: '<path d="M4.500 7.500h15M4.500 12h15M4.500 16.500h9"/>',
    x: '<path d="m7 7 10 10M17 7 7 17"/>',
  };
  const R = { kirmizi: [[226, 52, 47], '#FFFFFF'], yesil: [[33, 158, 80], '#FFFFFF'], acik: [[255, 241, 223], '#3A2018'], koyu: [[86, 70, 63], '#FFFFFF'] };
  /** ad: [yazı, simge, renk, simge açısı] */
  const TUS = {
    reddet: ['Reddet', 'tel', 'kirmizi', 135],
    ac: ['Aç', 'tel', 'yesil', 0],
    kapat: ['Kapat', 'tel', 'kirmizi', 135],
    vazgec: ['Vazgeç', 'tel', 'kirmizi', 135],
    hop1: ['Hoparlör', 'hop', 'acik', 0],
    hop0: ['Hoparlör', 'hop', 'koyu', 0],
    mesaj: ['Mesaj bırak', 'kalem', 'koyu', 0],
    cevap: ['Mesaj gönder', 'kalem', 'acik', 0],
    duzelt: ['Düzelt', 'kalem', 'koyu', 0],
    firlat: ['Fırlat', 'ucak', 'acik', 0],
    ucakac: ['Aç', 'ucak', 'acik', 0],
    sonra: ['Sonra', 'x', 'koyu', 0],
    kapa: ['Kapat', 'x', 'koyu', 0],
    ara: ['Sen de ara', 'tel', 'yesil', 0],
    ipucu0: ['İpucu', 'yazi', 'koyu', 0],
    ipucu1: ['İpucu', 'yazi', 'acik', 0],
    dinle: ['Dinle', 'cal', 'koyu', 0],
    dur: ['Dur', 'dur', 'koyu', 0],
    gonder: ['Gönder', 'gonder', 'yesil', 0],
  };
  /** Kapı aralığından gelen ışığın rengi, arayanın siluetine göre bir tık değişir */
  const ISIK = { erkek: [1, 0.66, 0.34], kadin: [1, 0.6, 0.43], notr: [1, 0.63, 0.385] },
    kar = (a, b, k) => a + (b - a) * k,
    sik = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const RITIM = [
      // tuşlu telefon ezgisinin vurguları (assets/sesler/arama-zili.wav)
      [0, 0],
      [0.45, 1],
      [0.9, 2],
      [1.35, 3],
      [1.8, 4],
      [2.25, 5],
    ],
    TUR = 2.7,
    AD = ['ad', 'durum', 'sure', 'soz', 'not', 'bas', 'x', 'sol', 'sag'];
  const ACI = { caliyor: 0.4, acik: 1.72, bitti: 0.125, hazir: 0.125, red: 0, yaz: 0.3, firlat: 1.72, kondu: 1.25, oku: 0.3, gitti: 0.1 },
    GUC = { caliyor: 0.85, acik: 1, bitti: 0.36, hazir: 0.4, red: 0, yaz: 0.55, firlat: 1, kondu: 0.95, oku: 0.55, gitti: 0.34 };

  /** Eşikteki kişi: kenar çizgileri, milimetre. İlk nokta, sonra farklar. İki ayağın ortası sıfır, y yukarı */
  const SILUET = {
    erkek: [
      '-50 1914 20 3 24 0 32 -6 16 -8 20 -14 14 -15 7 -12 1 -16 -11 -32 -9 -56 -2 -28 -19 -68 0 -8 3 -8 12 -10 28 -15 52 -19 44 -21 33 -23 23 -32 10 -40 1 -52 4 -32 35 -168 17 -216 -4 -32 1 -44 -14 -88 -8 -32 -18 -38 -8 -8 -4 0 -5 6 -7 32 9 28 1 12 -5 8 -14 8 -4 8 1 8 13 20 5 16 4 36 -2 28 -5 16 -16 36 -9 32 -18 88 -7 52 -7 28 -18 40 -8 5 -5 -9 3 -40 11 -68 15 -120 -1 -16 -9 -16 -2 -12 22 -112 7 -96 -2 -56 -15 -120 2 -52 12 -80 2 -88 -6 -92 -19 -152 -1 -56 3 -24 7 -16 12 -13 36 -19 4 -7 0 -5 -8 -7 -32 -3 -56 9 -56 2 -12 6 -7 9 -5 28 -12 14 -2 10 16 124 0 136 -4 80 3 92 -3 36 -21 116 -22 96 -20 116 -5 16 -6 4 -4 -2 -4 -10 -9 -80 -6 -36 -41 -152 -24 -112 -7 -136 -17 -132 -1 -48 6 -64 -1 -36 -4 -11 -8 -9 -2 -8 11 -20 1 -16 -10 -12 -16 -3 -60 -3 -12 3 -5 7 -2 8 5 32 -13 28 5 44 1 44 -16 124 -6 80 5 68 31 156 2 40 -3 108 2 88 10 72 11 60 -7 16 -24 28 -20 27 -20 19 -11 14 -65 116 -14 32 -4 20 0 16 6 28 18 56 36 140 13 32 17 20 18 16 46 28 44 21 27 19 18 16 25 32 2 16 -4 24 -15 32 -13 40 -2 32 2 20 9 28 15 26 24 20',
      '-214 1359 -12 -15 -25 -50 -13 -32 -2 -12 22 -48 27 -80 7 -32 4 -5 8 -3 9 8 25 92 2 60 -4 28 -31 80 -9 10',
    ],
    kadin: [
      '-14 1713 36 0 32 -11 23 -17 15 -24 7 -20 4 -20 -7 -68 2 -20 10 -28 22 -36 7 -24 0 -24 -8 -28 1 -8 4 -6 36 -31 28 -39 8 -24 23 -96 29 -76 2 -20 -2 -19 -7 -13 -9 -8 -16 -6 -28 -7 -76 -8 -8 -4 -3 -7 43 -120 13 -44 12 -96 23 -112 32 -144 6 -56 1 -68 -3 -16 -8 -8 -12 -2 -32 0 -5 -2 -5 -8 -19 -132 -10 -88 2 -48 6 -28 0 -12 -2 -8 -7 -7 -20 -3 -68 5 -8 5 -3 8 4 12 27 26 9 14 4 16 7 48 0 24 -8 72 -20 120 -4 5 -8 4 -40 4 -52 1 -12 -1 -8 -4 -5 -9 -1 -20 -3 -132 15 -124 10 -40 1 -16 -4 -8 -5 -4 -76 -18 -16 -3 -12 1 -10 8 -1 8 7 10 28 23 16 24 8 31 -4 28 -40 156 -19 64 -5 5 -8 2 -32 -2 -9 7 -20 132 3 64 16 192 9 56 27 112 8 52 15 72 3 44 -2 72 -6 8 -9 -4 -16 -40 -17 -32 -13 -60 -47 -144 -2 -12 3 -12 24 -52 -3 -6 -16 -7 -4 -7 7 -32 -2 -24 -5 -5 -8 5 -12 30 -13 46 -5 40 -1 24 7 92 12 100 12 47 32 97 22 100 8 20 14 23 16 14 28 16 48 14 24 11 23 18 6 12 0 8 -19 24 -11 24 -8 20 -5 24 -17 16 -7 12 -3 28 7 40 17 28 21 19 33 17',
      '126 1221 -6 -8 -21 -52 -10 -36 -3 -24 4 -9 8 -5 40 8 36 10 8 8 0 8 -44 96 -4 5',
    ],
    notr: [
      '-47 1814 33 2 32 -6 28 -15 21 -21 11 -20 9 -28 3 -24 -2 -28 -5 -24 -8 -20 -9 -12 -16 -12 -5 -8 -4 -12 1 -11 10 -9 30 -17 16 -16 52 -18 24 -13 29 -32 9 -16 9 -32 7 -96 30 -156 6 -124 16 -128 -2 -32 -12 -32 -14 -72 -18 -39 -8 -4 -5 3 -8 32 9 36 -4 8 -12 9 -3 7 10 32 -9 24 0 24 -7 32 -2 28 -16 72 -9 96 -4 6 -8 1 -6 -7 -4 -8 2 -32 -4 -28 1 -12 12 -60 4 -64 15 -64 1 -28 12 -76 5 -60 8 -32 -7 -64 -1 -28 10 -72 -3 -40 2 -32 -7 -7 -16 -4 -4 -9 -2 -72 -4 -60 -18 -144 0 -52 3 -24 5 -14 16 -15 28 -15 4 -6 1 -6 -9 -8 -24 -3 -60 10 -44 2 -9 3 -9 8 -3 8 -3 20 -10 16 -2 8 13 100 2 36 1 68 -6 164 -10 9 -20 2 -96 -2 -15 -5 -6 -12 -5 -96 -15 -120 0 -56 5 -48 -1 -32 -10 -28 10 -20 1 -12 -8 -11 -12 -4 -60 -3 -8 2 -7 8 -1 8 3 28 -12 28 6 56 0 28 -14 108 -6 76 5 80 -3 8 -15 9 -5 7 -1 24 14 144 -6 64 5 48 8 60 28 104 5 32 -5 12 -23 29 -23 47 -29 48 -40 72 -9 20 -4 20 1 24 8 40 45 168 16 36 27 32 12 11 71 33 21 27 32 25 9 12 2 12 -2 12 -5 5 -16 6 -6 5 -7 12 -7 17 -5 31 3 40 10 32 20 30 24 16',
      '-202 1292 -7 -10 -13 -32 -16 -48 -1 -12 4 -12 15 -28 21 -32 12 -32 5 -8 8 -3 8 7 18 44 0 8 -7 28 2 36 -8 28 -25 60 -8 7',
    ],
  };
  const SE = 224,
    SB = 416;
  const SIL = {};
  /** Kenara uzaklık dokusu. Bir kişi için bir kez üretilir; kenarı istenildiği kadar yumuşatmak ve nefes aldırmak bundan ucuza gelir */
  function siluet(ad) {
    if (SIL[ad]) return SIL[ad];
    const K = [],
      P = SILUET[ad] || SILUET.notr,
      V = new Uint8Array(SE * SB);
    for (const m of P) {
      const v = m.split(' ').map(Number),
        n = v.length / 2;
      let x = 0,
        y = 0;
      const q = [];
      for (let i = 0; i < n; i++) {
        x += v[2 * i];
        y += v[2 * i + 1];
        q.push([x / 1000, y / 1000]);
      }
      for (let i = 0; i < n; i++) K.push([...q[i], ...q[(i + 1) % n]]);
    }
    const satir = (y) => K.filter((k) => Math.min(k[1], k[3]) < y + 0.13 && Math.max(k[1], k[3]) > y - 0.13);
    const uzak = (Y, x, y) => {
      let d = 0.0144,
        ic = false;
      for (const [a, b, c, e] of Y) {
        const u = c - a,
          v = e - b;
        if (b > y !== e > y && x < a + ((y - b) * u) / v) ic = !ic;
        if ((a < x - 0.13 && c < x - 0.13) || (a > x + 0.13 && c > x + 0.13)) continue;
        const px = x - a,
          py = y - b,
          t = sik((px * u + py * v) / (u * u + v * v || 1)),
          X = px - u * t,
          Z = py - v * t,
          D = X * X + Z * Z;
        if (D < d) d = D;
      }
      return (ic ? 1 : -1) * Math.sqrt(d);
    };
    // Önce dörtte bir sıklıkta, sonra yalnız kenara yakın yerde nokta nokta
    const GE = SE / 4 + 1,
      GB = SB / 4 + 1,
      G = new Float32Array(GE * GB),
      yx = (i) => ((i + 0.5) / SE) * 0.92 - 0.46,
      yy = (j) => ((j + 0.5) / SB) * 2.06 - 0.06;
    for (let j = 0; j < GB; j++) {
      const y = yy(j * 4),
        Y = satir(y);
      for (let i = 0; i < GE; i++) G[j * GE + i] = uzak(Y, yx(i * 4), y);
    }
    for (let j = 0; j < SB; j++) {
      const y = yy(j),
        Y = satir(y);
      for (let i = 0; i < SE; i++) {
        const o = (j >> 2) * GE + (i >> 2),
          u = (i & 3) / 4,
          v = (j & 3) / 4,
          q = (G[o] * (1 - u) + G[o + 1] * u) * (1 - v) + (G[o + GE] * (1 - u) + G[o + GE + 1] * u) * v;
        V[j * SE + i] = 127.5 + ((Math.abs(q) > 0.04 ? q : uzak(Y, yx(i), y)) / 0.12) * 127.5;
      }
    }
    return (SIL[ad] = V);
  }

  const FS = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D doku; uniform vec2 boy; uniform float ol, aci, isik, ses; uniform vec4 kapi, kisi; uniform vec3 sic, can; uniform sampler2D sil; // boy: css px, ol: tuval px / css px, kapi: cx, taban, yarım en, yükseklik; kisi: x kayması, ölçek, görünürlük, bulanıklık; can: nefes, ağırlık, baş
float tane(vec2 p){ uvec2 q=uvec2(p); uint n=q.x*1597334677u^q.y*3812015801u; n=(n^(n>>15))*2246822519u; n^=n>>13; return (float(n&65535u)-float(n>>16))/65535./255.; }
vec3 L(vec3 c){ return c*c*(.70*c+.30); }
float kemer(vec2 q,float b,float h){ q.x=abs(q.x); float u=h-b; if(q.y<0.) return length(vec2(max(q.x-b,0.),q.y)); return q.y<u?max(q.x-b,-q.y):length(vec2(q.x,q.y-u))-b; }
// eşikteki kişiye uzaklık (metre, içi eksi). f: ayaktan yukarı metre. Nefes göğsü, ağırlık kalçayı oynatır, ayak yerinde durur
float kisilik(vec2 f){ float g=exp(-pow((f.y-1.32)/.24,2.)); f.x-=can.y*sin(clamp(f.y/1.9,0.,1.)*3.1416*.62); f.x-=can.z*smoothstep(1.32,1.9,f.y); f.x/=1.+can.x*.020*g; f.y-=can.x*.006*smoothstep(.95,1.35,f.y); vec2 u=vec2((f.x+.46)/.92,(f.y+.06)/2.06); vec2 v=clamp(u,.004,.996); return (.5-texture(sil,v).r)*.24+length((u-v)*vec2(.92,2.06)); }
void main(){ vec2 p=vec2(gl_FragCoord.x/ol,boy.y-gl_FragCoord.y/ol); float b=kapi.z,h=kapi.w,ty=kapi.y,k=b/104.,aa=.75/ol; vec2 q=vec2(p.x-kapi.x,ty-p.y);
  float C=cos(aci),S=sin(aci),F=620.*k; float xe=clamp(F*(-b+2.*b*C)/(F+2.*b*S),-b,b); float ac=smoothstep(0.,.95,(b-xe)/(2.*b)); float gb=(b-xe)*.5,gx=(b+xe)*.5; float I=isik*(1.+ses*.17);
  vec3 alt=L(sic),koy=L(sic*vec3(.88,.55,.60)); float m=length((p/boy-vec2(.5,.55))*1.31); vec3 duv=mix(vec3(.0355,.0225,.0212),vec3(.0105,.0080,.0092),smoothstep(.2,1.05,m)); vec3 c;
  float dk=kemer(q,b,h); float d=max(dk,xe-q.x),dd=max(d,0.);
  if(p.y<ty){ vec3 isi=(alt*.385*exp(-dd/(k*(8.+8.5*ac)))+koy*.24*exp(-dd/(k*(31.+28.*ac)))+koy*(.076+.026*ses)*exp(-dd/(k*(100.+40.*ac))))*I*mix(.55,1.,ac);
    c=duv+isi; c*=1.-.45*smoothstep(2.4*k,0.,abs(dk));
  } else { float D=(p.y-ty)/k; float yay=gb*(1.+D/150.)+D*.10*k*min(1.,gb/6.); float yum=k*(1.6+D*.24); float x=abs(q.x-gx-gx*D/150.*.8); float is=smoothstep(yay+yum,yay-yum,x)*smoothstep(0.,1.5,gb); float az=exp(-D/(64.+12.*ac+8.*ses));
    float go=1.; { float M=104.*k*kisi.y; vec2 f=vec2((q.x-kisi.x-(kisi.x+gx)*D/150.*.5)/(M*(1.+D/190.)),D/112.); float bl=.012+D*.00060; go=1.-kisi.z*.86*smoothstep(bl,-bl,kisilik(f))*exp(-D/230.); } c=duv*mix(1.18,.62,smoothstep(0.,230.,D)); c+=alt*is*az*go*I*mix(.50,.64,ac)+koy*.20*exp(-max(x-yay,0.)/(60.*k))*az*I*mix(.5,1.,ac)*smoothstep(0.,2.,gb); c*=1.-.40*exp(-D/3.)*(1.-is); c*=mix(1.,.50,smoothstep(boy.y-130.*k,boy.y-20.*k,p.y)); }
  float ii=smoothstep(aa,-aa,dk)*step(p.y,ty); if(ii>0.){ // eşiğin ardı
    vec2 u=vec2(q.x/b,q.y/h); vec3 beyaz=mix(vec3(1.),sic,.41),orta=mix(vec3(1.),sic,.72); float lr=length((u-vec2(0.,.44))*vec2(.62,1.)); vec3 ic=mix(L(beyaz)*vec3(1.,.93,.80),L(orta)*vec3(.87,.83,.75),smoothstep(.08,.58,lr)); ic=mix(ic,alt*.62,smoothstep(.42,.86,lr)); float yk=.105+.004*u.x; ic*=mix(1.,.80-.16*smoothstep(yk,0.,u.y),smoothstep(yk+.004,yk-.004,u.y)); ic*=1.-.10*smoothstep(yk+.026,yk+.022,u.y)*step(yk,u.y); ic*=1.+.08*ses*exp(-dot(u-vec2(0.,.4),u-vec2(0.,.4))*2.);
    float kal=16.*k; float ds=kemer(q+vec2(kal,0.),b,h); vec3 yc=mix(alt*vec3(.52,.37,.34),koy*.36,smoothstep(0.,1.,u.y)); ic=mix(ic,yc,smoothstep(-aa,aa,ds)*smoothstep(.0,.35,ac)); ic*=mix(isik,1.,.45*step(.001,isik)); 
    if(kisi.z>.002){ float M=104.*k*kisi.y; float d2=kisilik(vec2(q.x-kisi.x,q.y-3.*k)/M)*M; float yb=kisi.w+aa; float a2=smoothstep(yb,-yb,d2); float yz=q.y/h; // kenarını arkadan gelen ışık yumuşatır, ayak ucunda yer ışığı
      vec3 govde=mix(koy*.085+vec3(.012,.006,.004),koy*.17+vec3(.014,.007,.004),smoothstep(.45,.0,yz)); float ken=exp(min(d2,0.)/(2.6*k)); govde=mix(govde,alt*vec3(.62,.40,.30),ken*.46*(1.+.35*ses)); govde=mix(koy*.50+alt*.06,govde,smoothstep(.35,1.,kisi.z)); ic*=1.-.16*kisi.z*exp(-max(d2,0.)/(20.*k)); ic=mix(ic,govde,a2*kisi.z); }
    // kapı kanadı: solda menteşe, içeri doğru döner
    float pay=F*C-q.x*S; float s=F*(q.x+b)/max(pay,1e-3); float yv=h*.46; float yl=yv+(q.y-yv)*(F+s*S)/F; float dl=max(kemer(vec2(s-b,yl),b,h),s-2.*b); dl*=F/(F+max(s,0.)*S)*max(C,.12); if(pay<=.5) dl=1e3;
    float kn=smoothstep(aa,-aa,dl); if(kn>0.){ float sn=(s-b)/b; vec3 kc=duv*mix(.62,.84,sn*.5+.5)*(.97+.06*texture(doku,vec2(s*.0022/k,yl*.0003/k)).a); float pv=abs(kemer(vec2(s-b,yl-16.*k),b-20.*k,h-34.*k)); kc*=1.-.30*smoothstep(1.5*k,.2,pv); kc+=duv*.26*smoothstep(1.2*k,.2,abs(pv-1.9*k));
      float don=smoothstep(.50,1.65,aci); kc=mix(kc,koy*(.16+.20*(1.-yl/h))+alt*.05,don*.9)*mix(1.,isik,don*.5); kc+=(alt*.42*exp(-max(2.*b-s,0.)/(5.*k))+koy*.22*exp(-max(2.*b-s,0.)/(34.*k)))*I*smoothstep(0.,.10,aci)*(1.-don*.6);
      vec2 t=vec2(s-2.*b+25.*k,yl-h*.40); float tk=length(t)-4.6*k; kc*=1.-.35*smoothstep(5.*k,0.,length(t-vec2(-1.5,-3.)*k)-4.6*k); vec3 pr=mix(vec3(.050,.026,.014),alt*.62,smoothstep(-4.*k,5.*k,t.x+t.y*.4)*I*.9)+vec3(.30)*smoothstep(1.7*k,0.,length(t-vec2(1.3,1.6)*k))*I; kc=mix(kc,pr,smoothstep(aa,-aa,tk)); ic=mix(ic,kc,kn); }
    ic+=0.; c=mix(c,ic,ii); }
  c+=koy*.10*I*smoothstep(3.*k,0.,abs(dk))*step(p.y,ty)*(1.-ac); c*=1.-.30*smoothstep(.62,1.1,length(p/boy-.5)); c=sqrt(clamp(c,0.,1.)); c=mix(c,pow(c,vec3(.93)),.6); o=vec4(c+tane(gl_FragCoord.xy),1.); }`;
  const VS = '#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}';

  /** Sıva: döşenebilir gürültü. r,g eğim, b leke, a ahşap damarı. Bir kez üretilir */
  function doku() {
    const n = 256,
      A = new Float32Array(n * n),
      B = new Float32Array(n * n),
      V = new Uint8Array(n * n * 4);
    let z = 77;
    const r = () => (z = (z * 16807) % 2147483647) / 2147483647;
    const kat = (H, hx, hy, g2) => {
      const w = n / hx,
        h = n / hy,
        t = Float32Array.from({ length: w * h }, r);
      for (let y = 0; y < n; y++) {
        const fy = y / hy,
          j = fy | 0;
        let v = fy - j;
        v = v * v * (3 - 2 * v);
        const a = (j % h) * w,
          b = ((j + 1) % h) * w;
        for (let x = 0; x < n; x++) {
          const fx = x / hx,
            i = fx | 0;
          let u = fx - i;
          u = u * u * (3 - 2 * u);
          const i2 = (i + 1) % w,
            P = t[a + i],
            Q = t[b + i];
          H[y * n + x] += g2 * ((P + (t[a + i2] - P) * u) * (1 - v) + (Q + (t[b + i2] - Q) * u) * v);
        }
      }
    };
    kat(A, 16, 16, 1.5);
    kat(A, 8, 8, 1.6);
    kat(A, 4, 4, 1.35);
    kat(A, 2, 2, 0.8);
    kat(B, 64, 64, 0.6);
    kat(B, 32, 32, 0.4);
    const D = new Float32Array(n * n);
    kat(D, 4, 128, 0.6);
    kat(D, 2, 64, 0.4);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x,
          X = y * n + ((x + 1) % n),
          Y = ((y + 1) % n) * n + x;
        V[i * 4] = sik(128 + 95 * (A[X] - A[i]), 0, 255);
        V[i * 4 + 1] = sik(128 + 95 * (A[Y] - A[i]), 0, 255);
        V[i * 4 + 2] = B[i] * 255;
        V[i * 4 + 3] = D[i] * 255;
      }
    return V;
  }

  class Arama {
    constructor(kap, { sakin, tin, bas }) {
      this.kap = kap;
      this.sakin = sakin;
      this.tin = tin;
      this.t = 0;
      this.hal = '';
      this.o = {};
      this.y = { kap: 0, aci: 0, isik: 0, duy: 0, ses: 0, ip: 0 };
      this.tuval = kap.querySelector('canvas');
      for (const k of AD) this.o[k] = { el: kap.querySelector(`[data-a=${k}]`), x: 0, y: 0, s: 1, a: 0 };
      for (const k of ['sol', 'sag']) {
        const e = this.o[k];
        e.yuv = e.el.querySelector('i');
        e.kat = [...e.el.querySelectorAll('.ic')].map((el) => ({ el, ad: '', a: 0, s: 1 }));
        e.ust = 0;
        e.renk = [78, 62, 57];
        e.ad = '';
      }
      let son = 0,
        sonB = '';
      kap.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b || !this.hal || this.hal === 'kapaniyor') return;
        const z = performance.now();
        if ((z - son < 350 && sonB === b.dataset.a) || z - this.degisti < 260) return;
        son = z;
        sonB = b.dataset.a;
        bas(b.dataset.a, this.o[b.dataset.a].ad || b.dataset.a);
      }); // çift dokunuş yeni tuşa basmasın
      try {
        this.gl = this.kur();
      } catch {
        this.gl = null;
      }
    }
    kur() {
      const x = this.tuval.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
      if (!x) return null;
      const p = x.createProgram();
      for (const [t, s] of [
        [x.VERTEX_SHADER, VS],
        [x.FRAGMENT_SHADER, FS],
      ]) {
        const h = x.createShader(t);
        x.shaderSource(h, s);
        x.compileShader(h);
        if (!x.getShaderParameter(h, x.COMPILE_STATUS)) throw new Error(x.getShaderInfoLog(h));
        x.attachShader(p, h);
      }
      x.linkProgram(p);
      x.useProgram(p);
      x.bindTexture(x.TEXTURE_2D, x.createTexture());
      x.texImage2D(x.TEXTURE_2D, 0, x.RGBA, 256, 256, 0, x.RGBA, x.UNSIGNED_BYTE, doku());
      for (const k of [x.TEXTURE_WRAP_S, x.TEXTURE_WRAP_T]) x.texParameteri(x.TEXTURE_2D, k, x.REPEAT);
      x.texParameteri(x.TEXTURE_2D, x.TEXTURE_MIN_FILTER, x.LINEAR);
      x.texParameteri(x.TEXTURE_2D, x.TEXTURE_MAG_FILTER, x.LINEAR);
      x.activeTexture(x.TEXTURE1);
      x.bindTexture(x.TEXTURE_2D, x.createTexture());
      x.pixelStorei(x.UNPACK_ALIGNMENT, 1);
      for (const k of [x.TEXTURE_WRAP_S, x.TEXTURE_WRAP_T]) x.texParameteri(x.TEXTURE_2D, k, x.CLAMP_TO_EDGE);
      x.texParameteri(x.TEXTURE_2D, x.TEXTURE_MIN_FILTER, x.LINEAR);
      x.texParameteri(x.TEXTURE_2D, x.TEXTURE_MAG_FILTER, x.LINEAR);
      this.silAd = '';
      this.u = {};
      for (const k of ['doku', 'sil', 'boy', 'ol', 'aci', 'isik', 'ses', 'kapi', 'kisi', 'can', 'sic']) this.u[k] = x.getUniformLocation(p, k);
      this.tuval.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.gl = null;
      });
      this.tuval.addEventListener('webglcontextrestored', () => {
        try {
          this.gl = this.kur();
        } catch {}
      });
      return x;
    }
    /** Yay: hedefe yumuşak kalkışla gider, `sure` sonunda oturur. sek>0 ise bir kez hafifçe taşar */
    yay(k, hedef, sure, dt, sek = 0) {
      const y = this.y,
        h = 'h_' + k;
      y[k] ??= 0;
      if (this.sakin && k === 'aci') {
        y[k] = hedef;
        y[h] = 0;
        return;
      }
      const w = 6.6 / sure,
        z = 1 - sek;
      let d = dt;
      while (d > 0) {
        const e = Math.min(d, 1 / 240);
        y[h] = (y[h] || 0) + (-2 * z * w * (y[h] || 0) - w * w * (y[k] - hedef)) * e;
        y[k] += y[h] * e;
        d -= e;
      }
    }
    /** o: { ad, beden: 'erkek' | 'kadin' | bilinmiyorsa 'notr' }. Ekran zaten açıksa sahne kesilmez, aynı kapıdan sürer */
    basla(hal, o, { durum = '', not = '', sol, sag }) {
      const ilk = !this.hal;
      if (ilk) {
        this.kap.hidden = false;
        Object.assign(this.y, { kap: 0, aci: hal === 'caliyor' ? 0.1 : 0.125, isik: 0, duy: 0, ip: 0 });
        for (const k in this.y) if (k.startsWith('h_')) this.y[k] = 0;
        for (const k of AD) this.y['a_' + k] = 0;
        this.saat = -0.55;
      } else this.saat = -0.7;
      this.yaziYok = this.tusYok = false;
      this.kisi = o;
      this.sic = ISIK[o.beden] || ISIK.notr;
      this.vurus = 0;
      this.tur = 0;
      this.sureYazi = '0:00';
      this.ipucu = false;
      this.basVar = this.xVar = false;
      this.ad = '';
      this.olc();
      this.koy(hal, { durum, not, sol, sag }, ilk);
    }
    /** Hâl değişimi: kapının açısı, ışık, yazılar ve tuş içleri buradan */
    koy(hal, { durum, not, sol, sag, bas, x } = {}, hemen) {
      if (hal !== this.hal) this.degisti = hemen ? -1e9 : performance.now();
      this.hal = hal;
      this.kap.dataset.hal = hal;
      if (durum != null) this.durum = durum;
      if (not != null) this.not = not;
      this.basVar = !!bas;
      this.xVar = !!x;
      if (sol) this.tus('sol', sol, hemen);
      if (sag) this.tus('sag', sag, hemen);
    }
    tus(k, ad, hemen) {
      const e = this.o[k];
      if (e.ad === ad && !hemen) return;
      const [yazi, ik, renk, don] = TUS[ad];
      e.ad = ad;
      e.ust = 1 - e.ust;
      const q = e.kat[e.ust];
      q.ad = ad;
      const s = q.el.firstElementChild;
      s.innerHTML = IK[ik];
      s.style.transform = don ? `rotate(${don}deg)` : '';
      q.el.lastElementChild.textContent = yazi;
      s.style.color = R[renk][1];
      e.hedef = R[renk][0];
      e.el.setAttribute('aria-label', yazi);
      /^(hop|ipucu)/.test(ad) ? e.el.setAttribute('aria-pressed', ad.endsWith('1')) : e.el.removeAttribute('aria-pressed');
      this.sigdir(k, q);
      if (hemen) {
        e.renk = e.hedef.slice();
        e.kat.forEach((z) => {
          z.a = z === q ? 1 : 0;
        });
      }
    }
    /** Yazı büyük ayarda bile öteki tuşa ya da kenara değmez */
    sigdir(k, q) {
      const w = q.el.lastElementChild.offsetWidth || 0;
      q.s = w ? Math.min(1, (this.en / 2 - 18) / w) : 1;
    }
    /** Kapanış: ekran kararmadan, altındaki ekrana yumuşak geçiş */
    kapat(bekle = 0) {
      if (!this.hal || this.hal === 'kapaniyor') return;
      this.onceki = this.hal;
      this.hal = 'kapaniyor';
      this.kap.dataset.hal = 'kapaniyor';
      this.bekle = Math.max(0.17, bekle);
    }
    get orter() {
      return !!this.hal && this.hal !== 'kapaniyor' && this.y.kap > 0.985;
    }
    olc() {
      const e = this.kap,
        en = e.clientWidth,
        boy = e.clientHeight;
      if (!en) return;
      const ol = Arama.ol(this.kis);
      if (en !== this.en || boy !== this.boy || ol !== this.ol || !this.ad) {
        this.en = en;
        this.boy = boy;
        this.ol = ol;
        this.tuval.width = Math.round(en * ol);
        this.tuval.height = Math.round(boy * ol);
        this.gl?.viewport(0, 0, this.tuval.width, this.tuval.height);
      }
      const k = (this.k = sik(boy / 750, 0.7, 1.14)),
        bicim = getComputedStyle(e),
        guv = parseFloat(bicim.paddingBottom) || 0;
      this.ustPay = parseFloat(bicim.paddingTop) || 0;
      this.b = 104 * k;
      this.h = 262 * k;
      this.taban = boy * 0.693;
      this.td = k < 0.8 ? 64 : 76;
      this.th = this.td + 30;
      this.tw = 116;
      this.dx = Math.min(en * 0.25, 118);
      this.yT = boy - Math.max(guv + 10, 30 * k) - this.th / 2;
      e.style.setProperty('--td', this.td + 'px');
      e.style.setProperty('--tw', this.tw + 'px');
      e.style.setProperty('--th', this.th + 'px');
      e.style.setProperty('--kw', 2 * this.b - 54 * k + 'px');
      e.style.setProperty('--ny', sik(20 * k, 15, 19).toFixed(1) + 'px');
      // ad: sığmazsa küçülür, çok küçülecekse yalnız ilk ad kalır
      const a = this.o.ad.el,
        dene = (s) => {
          a.textContent = s;
          a.style.fontSize = '100px';
          return Math.min(58 * k, ((en - 44) / (a.offsetWidth || 1)) * 100);
        };
      let ad = this.kisi.ad.trim(),
        px = dene(ad);
      if (px < 40 * k && ad.includes(' ')) {
        ad = ad.split(/\s+/)[0];
        px = dene(ad);
      }
      this.ad = ad;
      this.adPx = px;
      a.style.fontSize = px.toFixed(2) + 'px';
      for (const k2 of ['sol', 'sag']) this.o[k2].kat.forEach((q) => this.sigdir(k2, q));
    }
    /** v: 0..1 ses, sure: saniye, yazi: ipucundaki cümle */
    adim(dt, { v = 0, sure = 0, yazi = '', kalan = '' } = {}) {
      if (!this.hal) return;
      if (this.kap.clientWidth !== this.en || this.kap.clientHeight !== this.boy) this.olc();
      const y = this.y,
        h = this.hal,
        H = h === 'kapaniyor' ? this.onceki : h,
        k = this.k,
        o = this.o,
        cx = this.en / 2;
      this.t += dt;
      if (h === 'kapaniyor') {
        if ((this.bekle -= dt) <= 0) {
          this.yay('kap', 0, 0.55, dt);
          if (y.kap < 0.015) {
            this.hal = '';
            this.kap.hidden = true;
            return;
          }
        }
      } else this.yay('kap', 1, 0.5, dt);
      // zil: her vuruşta kapı bir nefes aralanır, melodi aynı saatten çalar
      if (h === 'caliyor') {
        const a = this.saat;
        this.saat += dt;
        for (const [z, n] of RITIM)
          if (a < z && this.saat >= z) {
            if (!this.sakin) y.h_vur = (y.h_vur || 0) + (n % 2 ? 1.75 : 1.35);
            if (this.tur < 9) this.tin?.(n);
          }
        if (this.saat >= TUR) {
          this.saat -= TUR;
          this.tur++;
        }
      }
      this.yay('vur', 0, 0.85, dt, 0.25);
      this.yay('ses', this.sakin ? 0 : h === 'acik' ? v : 0, y.ses < v ? 0.13 : 0.34, dt);
      const acilir = H === 'acik';
      this.yay('aci', ACI[H], acilir ? 1.8 : H === 'red' ? 0.8 : H === 'caliyor' ? 1.0 : 1.7, dt, acilir ? 0.16 : 0);
      this.yay('isik', GUC[H], H === 'red' ? 0.9 : acilir ? 0.9 : 1.5, dt);
      const aci = sik(y.aci + (H === 'caliyor' ? y.vur * 0.55 : 0), 0, 1.86),
        isik = sik(y.isik * (1 + (H === 'caliyor' ? y.vur * 1.0 : 0)) + (this.parla || 0), 0, 1.5);
      this.cizAci = aci;
      this.cizIsik = isik;
      // eşikteki kişi: ararken aralığın kenarında yalnız omzu sezilir, kapı açılınca ortada durur, kapanırken ışıkla solar
      const t = this.t,
        sk2 = this.sakin ? 0 : 1;
      this.yay('kisi', acilir ? 1 : 0, acilir ? 2.0 : 1.6, dt);
      this.yay('kgor', H === 'acik' ? 1 : H === 'caliyor' ? 0.58 : 0, H === 'caliyor' ? 1.2 : 0.95, dt);
      const yk = sik(y.kisi, 0, 1.1),
        kip = (1 - yk) * sk2;
      this.cizKisi = [k * (kar(63, 4, yk) + kip * (3.2 * Math.sin(t * 0.83) + 2.1 * Math.sin(t * 1.47 + 1.3))), kar(0.95, 1, yk), sik(y.kgor), k * kar(6, 0.2, yk)];
      this.cizCan = [
        sk2 * Math.sin(t * 1.62) * (1 + 0.5 * y.ses),
        sk2 * (0.013 * Math.sin(t * 0.47) + 0.006 * Math.sin(t * 0.81 + 2)),
        sk2 * (0.01 * Math.sin(t * 0.61 + 1) + 0.012 * y.ses * Math.sin(t * 2.3)),
      ];
      const var2 = h === 'kapaniyor' ? this.bekle > 0.17 : y.kap > 0.5; // yazılar sahneden önce çekilir, sahne yerleşince gelir: alttaki ekranın yazısıyla üst üste binmez
      const koy = (n, X, Y, s, a, hiz = 0.3) => {
          this.yay('a_' + n, var2 ? a : 0, var2 ? hiz : 0.17, dt);
          const q = o[n];
          q.x = X;
          q.y = Y;
          q.s = s;
          q.a = sik(y['a_' + n]);
        },
        degis = (n, m) => {
          const e = o[n].el,
            ayni = e.textContent === m;
          if (!ayni && (y['a_' + n] || 0) < 0.03) e.textContent = m;
          return ayni && m ? 1 : 0;
        };
      const giris = (1 - y.kap) * 10,
        Y = this.taban,
        sozVar = acilir ? kalan || (this.ipucu ? yazi : '') : '';
      this.yay('ip', sozVar ? 1 : 0, 0.6, dt);
      const yAd = this.boy * 0.187 - 10 * k * y.ip,
        ys = yAd + 27 * k + 23;
      koy('ad', cx, yAd - giris, 1, this.yaziYok ? 0 : 1, 0.4);
      // durum ile süre aynı satırda durur, biri çekilince öbürü gelir
      const sureli = acilir;
      koy('durum', cx, ys, 1, this.yaziYok || sureli || (y.a_sure || 0) > 0.05 ? 0 : degis('durum', this.durum), 0.22);
      if (h === 'acik') {
        const s = `${Math.floor(sure / 60)}:${String(Math.floor(sure % 60)).padStart(2, '0')}`;
        if (o.sure.el.textContent !== s) o.sure.el.textContent = s;
      }
      koy('sure', cx, ys + 1, 1, sureli && (y.a_durum || 0) < 0.05 ? 1 : 0, 0.3);
      koy('soz', cx, (ys + 17 + Y - this.h) / 2, 1, sozVar ? degis('soz', sozVar) : 0, 0.24);
      if (!sozVar) degis('soz', '');
      if (!acilir) {
        const F = 620 * k,
          b = this.b,
          q = aci;
        this.xNot = cx + (sik((F * (-b + 2 * b * Math.cos(q))) / (F + 2 * b * Math.sin(q)), -b, b) - b) / 2;
      } // kanadın ortası
      koy('not', this.xNot ?? cx, Y - this.h * 0.6, 1, !acilir && H !== 'red' && aci < 0.55 ? degis('not', this.not) : 0, acilir ? 0.14 : 0.45);
      const yb = (Y + this.yT - this.th / 2) / 2 + 1;
      koy('bas', cx, yb, 1, this.basVar && h !== 'kapaniyor' ? 1 : 0, 0.3);
      koy('x', this.en - 34, 34 + this.ustPay, 1, this.xVar ? 1 : 0, 0.3);
      const dx = this.dx;
      koy('sol', cx - dx, this.yT, 1, this.tusYok ? 0 : 1, 0.4);
      koy('sag', cx + dx, this.yT, 1, this.tusYok ? 0 : 1, 0.4);
      const hiz = 1 - Math.exp(-dt * 11);
      for (const n of ['sol', 'sag']) {
        const e = o[n];
        if (!e.hedef) continue;
        for (let i = 0; i < 3; i++) e.renk[i] += (e.hedef[i] - e.renk[i]) * hiz;
        const c = `rgb(${e.renk.map(Math.round).join(',')})`;
        if (c !== e.sonR) {
          e.sonR = c;
          e.yuv.style.backgroundColor = c;
        }
        e.kat.forEach((q, i) => {
          const he = i === e.ust ? 1 : 0;
          if (he && e.kat[1 - i].a > 0.22) return;
          /* eski yazı çekilmeden yenisi gelmez */ q.a += (he - q.a) * (1 - Math.exp(-dt * (he ? 9 : 20)));
          if (Math.abs(he - q.a) < 0.004) q.a = he;
          const s = q.a.toFixed(3) + '|' + q.s.toFixed(3);
          if (s !== q.son) {
            q.son = s;
            q.el.style.opacity = q.a.toFixed(3);
            q.el.style.transform = `scale(${(0.94 + 0.06 * q.a).toFixed(4)})`;
            q.el.lastElementChild.style.transform = `translateX(-50%) scale(${q.s.toFixed(3)})`;
          }
        });
      }
      for (const n of AD) {
        const q = o[n],
          s = `translate3d(${q.x.toFixed(2)}px,${q.y.toFixed(2)}px,0) translate(-50%,-50%) scale(${q.s.toFixed(4)})`;
        if (q.a > 0.01 && s !== q.son) {
          q.son = s;
          q.el.style.transform = s;
        }
        const a = q.a.toFixed(3);
        if (a !== q.sonA) {
          q.sonA = a;
          q.el.style.opacity = a;
          q.el.style.visibility = q.a > 0.01 ? 'visible' : 'hidden';
          q.el.style.pointerEvents = q.a > 0.5 ? 'auto' : 'none';
        }
      }
      const a = sik(y.kap).toFixed(3);
      if (a !== this.sonKap) {
        this.sonKap = a;
        this.kap.style.opacity = a;
      }
      this.ciz();
    }
    ciz() {
      const x = this.gl,
        u = this.u;
      if (!x) return;
      if (this.silAd !== this.kisi.beden) {
        this.silAd = this.kisi.beden;
        x.texImage2D(x.TEXTURE_2D, 0, x.R8, SE, SB, 0, x.RED, x.UNSIGNED_BYTE, siluet(this.silAd));
      }
      x.uniform1i(u.doku, 0);
      x.uniform1i(u.sil, 1);
      x.uniform4f(u.kisi, ...this.cizKisi);
      x.uniform3f(u.can, ...this.cizCan);
      x.uniform2f(u.boy, this.en, this.boy);
      x.uniform1f(u.ol, this.ol);
      x.uniform1f(u.aci, this.cizAci);
      x.uniform1f(u.isik, this.cizIsik);
      x.uniform1f(u.ses, sik(this.y.ses));
      x.uniform4f(u.kapi, this.en / 2, this.taban, this.b, this.h);
      x.uniform3f(u.sic, ...this.sic);
      x.drawArrays(x.TRIANGLES, 0, 3);
    }
  }
  Arama.IK = IK;
  Arama.VS = VS;
  Arama.ISIK = ISIK;
  /** Tuval noktası, css noktası başına: ekranın kendi yoğunluğu, en çok 3. Yavaş telefonda kis düşer */
  Arama.ol = (kis) => g.__r || Math.min(g.devicePixelRatio || 1, 3) * (kis || 1);
  Arama.doku = doku;
  Arama.siluet = siluet;
  Arama.SE = SE;
  Arama.SB = SB;
  Arama.FS = FS;
  g.Arama = Arama;
})(globalThis);

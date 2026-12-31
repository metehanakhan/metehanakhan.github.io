/* Işıklı pencereler: ses köşesinin iki listesi de aynı evin cephesi. Her an bir pencere.
 * bos: panjur kapalı. yeni: ışık yanar, sesin sahibi pencerede durur, ışık nefes alır. dinlendi: perde yarı kapalı, kısık lamba.
 * arama: pervazda telefon, ara ara titrer. caliyor: perde açılır, ışık sesle parlar. Kapıdaki silüet ve sıva burada da aynı (arama.js). */
(function (g) {
  'use strict';
  const EN_COK = 6,
    sik = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    A = g.Arama;
  /** Hâllerin hedefi: ışık, perde aralığı (0 kapalı, 1 açık), panjur, kişi, telefon, mercan */
  const HAL = {
      bos: [0, 0, 1, 0, 0, 0],
      istendi: [0.1, 0, 0.93, 0, 0, 0],
      dinlendi: [0.36, 0.13, 0, 0, 0, 0],
      yeni: [1, 0.95, 0, 1, 0, 0],
      dolu: [0.86, 0.95, 0, 1, 0, 0],
      caliyor: [1.04, 0.98, 0, 1, 0, 0],
      arama: [0.86, 0.76, 0, 0, 1, 0.25],
      cevapsiz: [0.9, 0.76, 0, 0, 1, 1],
    },
    OLC = ['isik', 'perde', 'panjur', 'kisi', 'tel', 'mercan'];
  /** Kişinin pencereye oturuşu: boyu (m), pervazın kestiği yükseklik (m), 1 metrenin pencere yarı enine oranı, altında bacak arasının kapandığı yükseklik. Omuz ve kolların yanında, başın üstünde ışık kalır */
  const OTUR = { erkek: [1.92, 0.78, 1.98, 0.99], kadin: [1.71, 0.62, 2.1, 0], notr: [1.82, 0.7, 2.04, 0] };
  const FS = `#version 300 es
precision highp float; precision highp int; out vec4 o; uniform sampler2D doku,sil,tel; uniform vec2 boy; uniform float ol,t; uniform int say; uniform vec4 yer[${EN_COK}],a1[${EN_COK}],a2[${EN_COK}]; uniform vec3 sic; uniform vec4 alt2; // yer: orta x, pervaz y, yarım en, boy; a1: ışık, perde, panjur, kişi; a2: telefon, mercan, telefon açısı, ses
float tane(vec2 p){ uvec2 q=uvec2(p); uint n=q.x*1597334677u^q.y*3812015801u; n=(n^(n>>15))*2246822519u; n^=n>>13; return (float(n&65535u)-float(n>>16))/65535./255.; }
vec3 L(vec3 c){ return c*c*(.70*c+.30); }
float kem(vec2 q,float b,float h){ q.x=abs(q.x); float u=h-b; if(q.y<0.) return length(vec2(max(q.x-b,0.),q.y)); return q.y<u?max(q.x-b,-q.y):length(vec2(q.x,q.y-u))-b; }
float kisilik(vec2 f,float f0){ f.x-=.014*sin(t*.47+f0)*clamp((f.y-.9),0.,1.); f.x/=1.+.020*sin(t*1.62+f0)*exp(-pow((f.y-1.32)/.24,2.)); vec2 u=vec2((f.x+.46)/.92,(f.y+.06)/2.06),v=clamp(u,.004,.996); return (.5-texture(sil,v).r)*.24+length((u-v)*vec2(.92,2.06)); }
void main(){ vec2 p=vec2(gl_FragCoord.x/ol,boy.y-gl_FragCoord.y/ol); float aa=.75/ol; vec3 alt=L(sic),koy=L(sic*vec3(.88,.55,.60)),mer=L(vec3(1.,.42,.32));
  float m=length((p/boy-vec2(.5,.5))*vec2(.95,1.05)); vec3 duv=mix(vec3(.0400,.0225,.0215),vec3(.0120,.0082,.0095),smoothstep(.12,.92,m)); vec3 c=duv; float en=1e3; int hangi=0;
  for(int i=0;i<say;i++){ vec4 w=yer[i],u=a1[i],v=a2[i]; vec2 q=vec2(p.x-w.x,w.y-p.y); float k=w.z/57.,d0=kem(q,w.z,w.w),d=max(d0,0.); if(d0<en){en=d0;hangi=i;} float I=u.x*(.30+.70*u.y)*(1.-u.z)*(1.+.16*v.w)+u.x*.10*u.z; if(I<.004)continue; vec3 a=mix(alt,mer,v.y*.62),b=mix(koy,mer*.62,v.y*.8); 
    c+=(a*.31*exp(-d/(8.5*k))+b*.225*exp(-d/(27.*k))+b*(.054+.022*v.w)*exp(-d/(88.*k)))*I*(1.+.30*smoothstep(0.,-60.*k,q.y)); }
  vec4 w=yer[hangi],u=a1[hangi],v=a2[hangi]; vec2 q=vec2(p.x-w.x,w.y-p.y); float B=w.z,Y=w.w,k=B/57.,d=en; float I=u.x*(1.+.10*v.w); vec3 a=mix(alt,mer,v.y*.62); float acik=u.y*(1.-u.z);
  // pervaz: üstü içeriden ışık alır, altına gölge düşer
  { float gd=max(abs(q.x)-B-5.*k,max(q.y+10.*k,-(q.y+24.*k))); c*=1.-.34*smoothstep(8.*k,-6.*k,gd)*step(q.y,-10.*k); vec2 dq=vec2(abs(q.x)-B-7.*k,abs(q.y+5.*k)-5.*k); float ds=max(dq.x,dq.y); if(ds<aa){ float ys=(q.y+10.*k)/k; vec3 dc=duv*1.5; dc+=a*I*(.20+.80*acik)*(1.-u.z*.9)*(.80*smoothstep(6.4,9.6,ys)+.09)*smoothstep(B+8.*k,B*.3,abs(q.x)*.75); dc*=.70+.30*smoothstep(0.,2.,ys); c=mix(c,dc,smoothstep(aa,-aa,ds)); } }
  c*=1.-.34*smoothstep(3.*k,0.,abs(d))*step(0.,d)*mix(.35,1.,u.z);
  if(d<aa){ vec2 n=vec2(q.x/B,q.y/Y); vec3 ic;
    { // içerisi
      vec3 i0=L(mix(mix(vec3(1.),sic,.36),vec3(1.,.73,.60),v.y*.8))*mix(vec3(1.02,.96,.84),vec3(.92,.88,.86),v.y),i1=mix(L(mix(vec3(1.),sic,.72))*vec3(.84,.80,.72),L(vec3(.96,.50,.37))*.88,v.y*.8),i2=mix(alt*.62,mer*.50,v.y*.8); float rr=length((n-vec2(0.,.42))*vec2(.62,1.)); ic=mix(i0,i1,smoothstep(.10,.56,rr)); ic=mix(ic,i2,smoothstep(.42,.90,rr)); ic*=1.+.09*v.w*exp(-rr*rr*4.);
      if(u.w>.004){ float M=B*alt2.z; vec2 f=vec2(q.x+1.2*k*sin(t*.31+float(hangi)),q.y)/M+vec2(0.,alt2.y); f.x=f.x/.95-.026; float ds=kisilik(f,float(hangi)*1.7); if(alt2.w>0.) ds=min(ds,3.*max(abs(f.x+.014)-.105,f.y-alt2.w)); ds*=M; float yb=.22*k+aa; float s=smoothstep(yb,-yb,ds)*u.w; vec3 go=mix(koy*.085+vec3(.012,.006,.004),koy*.17+vec3(.014,.007,.004),smoothstep(.45,0.,n.y)); go=mix(go,alt*vec3(.62,.40,.30),exp(min(ds,0.)/(2.5*k))*.46*(1.+.35*v.w)); ic*=1.-.10*u.w*exp(-max(ds,0.)/(12.*k)); ic=mix(ic,go,s); }
      if(v.x>.004){ float C=cos(v.z),S=sin(v.z); vec2 r=vec2(q.x*C-q.y*S,q.x*S+q.y*C); float G=B*1.62; vec2 e=vec2(r.x/G+.5,r.y/G); float s=0.; if(e.x>0.&&e.x<1.&&e.y>-.02&&e.y<1.) s=texture(tel,vec2(e.x,clamp(e.y,.002,1.))).r; ic=mix(ic,mix(koy,mer,.35)*.075+vec3(.012,.004,.004),s*v.x*.97); }
      float lo=smoothstep(.25,.80,u.x); ic=mix(ic*alt*.95+ic*.10,ic,lo)*mix(.62,1.,lo)*mix(1.,I,.55*lo); }
    { // perde: iki yana toplanan tül
      float ax=abs(q.x)/B,sinir=u.y*(.80+.20*pow(abs(n.y-.36)*1.5,2.))-.012; float x2=(ax-sinir)/max(1.-sinir,.05); if(x2>-.03){ float sikis=mix(1.,2.6,u.y); float kv=(1.-ax)*B/k*.36*sikis*(q.x<0.?1.:.93)+(q.x<0.?0.:1.7)+.30*sin(n.y*5.+float(hangi)); float f=.5+.5*sin(kv+.6*sin(kv*.41)); f=mix(f,texture(doku,vec2(kv*.035,.3)).a,.22); float lam=exp(-length((n-vec2(0.,.40))*vec2(.85,1.15))*1.35);
        vec3 pk=mix(alt,mer,v.y*.5)*vec3(.62,.40,.30)*(.20+.66*f)*(.26+1.25*lam)*(.42+.95*u.x)+alt*.10*u.x*u.y; float kn=smoothstep(-.03,.03,x2); pk+=alt*.35*exp(-max(x2,0.)*26.)*u.x*(.35+.65*lam); ic=mix(ic,pk,kn*mix(1.,.86,u.y)); } }
    { float yz=smoothstep(-aa,aa,kem(q,B-6.*k,Y-6.*k)); ic=mix(ic,mix(a*vec3(.80,.60,.54),mix(koy,mer,v.y*.5)*.58,smoothstep(0.,1.,n.y))*mix(.16,1.,smoothstep(0.,.9,u.x*(.3+.7*u.y))),yz); }
    if(u.z>.003){ // panjur: iki kanat, kenarlardan içeri kapanır, açılırken yana katlanır
      float x=abs(q.x),kp=B*(1.-u.z); float xs=(x-kp)/max(u.z,.02); if(x>kp){ float kb=kem(vec2(xs,q.y-8.*k),B-9.*k,Y-17.*k); float ly=fract(q.y/(9.2*k)); vec3 ah=duv*vec3(1.10,1.,.98)*(.90+.18*texture(doku,vec2(xs*.0045/k,p.y*.0004)).a); float icl=smoothstep(aa,-aa,kb)*smoothstep(4.6*k,5.6*k,xs); vec3 lv=ah*mix(.45,1.42,smoothstep(0.,.85,ly))*(1.-.75*smoothstep(.88,1.,ly)); lv+=alt*u.x*.55*smoothstep(.86,.97,ly); vec3 pj=mix(ah,lv,icl); pj*=1.-.45*smoothstep(1.6*k,.2,abs(kb)); pj*=1.-.80*smoothstep(1.2*k,.2,xs); pj+=alt*u.x*.9*smoothstep(1.4*k,0.,xs); pj+=duv*.5*smoothstep(1.*k,0.,abs(xs-1.9*k)); pj*=mix(.45,1.,u.z); pj*=1.-.35*smoothstep(-7.*k,0.,d); ic=mix(ic,pj,smoothstep(kp-aa,kp+aa,x)); } }
    c=mix(c,ic,smoothstep(aa,-aa,d)); }
  c*=mix(1.,.36,smoothstep(boy.y-alt2.x-30.,boy.y-20.,p.y)); c*=1.-.30*smoothstep(.62,1.1,length(p/boy-.5)); c=sqrt(clamp(c,0.,1.)); c=mix(c,pow(c,vec3(.93)),.6); o=vec4(c+tane(gl_FragCoord.xy),1.); }`;
  const TEL = 512;
  /** Masa telefonu: kenarı yumuşak tek renk doku */
  function telefon() {
    const c = document.createElement('canvas');
    c.width = c.height = TEL;
    const x = c.getContext('2d'),
      k = TEL / 100;
    x.fillStyle = '#000';
    x.fillRect(0, 0, TEL, TEL);
    x.setTransform(k, 0, 0, k, 0, 0);
    x.fillStyle = '#fff';
    Ev.telYol(
      x,
      () => {
        x.fillStyle = '#000';
      },
      () => {
        x.fillStyle = '#fff';
      },
    );
    return c;
  }
  class Ev {
    constructor(tuval, { sakin }) {
      this.tuval = tuval;
      this.sakin = sakin;
      this.alfa = 0;
      this.t = 0;
      this.P = [];
      this.D = {};
      this.kis = 1;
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
        } catch {}
      });
    }
    static telYol(x, oy, dol) {
      x.beginPath();
      x.moveTo(24, 100);
      x.bezierCurveTo(24, 90, 31, 74, 36, 66);
      x.bezierCurveTo(38, 62, 41, 61, 45, 61);
      x.lineTo(55, 61);
      x.bezierCurveTo(59, 61, 62, 62, 64, 66);
      x.bezierCurveTo(69, 74, 76, 90, 76, 100);
      x.closePath();
      x.fill();
      x.fillRect(35, 53, 6, 14);
      x.fillRect(59, 53, 6, 14);
      x.beginPath();
      x.moveTo(17, 60);
      x.bezierCurveTo(15, 47, 30, 40, 50, 40);
      x.bezierCurveTo(70, 40, 85, 47, 83, 60);
      x.bezierCurveTo(83, 64, 80, 65, 77, 65);
      x.lineTo(71, 65);
      x.bezierCurveTo(67, 65, 66, 62, 66, 58);
      x.bezierCurveTo(66, 53, 58, 52, 50, 52);
      x.bezierCurveTo(42, 52, 34, 53, 34, 58);
      x.bezierCurveTo(34, 62, 33, 65, 29, 65);
      x.lineTo(23, 65);
      x.bezierCurveTo(20, 65, 17, 64, 17, 60);
      x.closePath();
      x.fill();
      const d = (r) => {
        x.beginPath();
        x.arc(50, 81, r, 0, 6.2832);
        x.fill();
      };
      oy();
      d(11.5);
      dol();
      d(9.4);
      oy();
      d(3.4);
      dol();
    }
    kur() {
      const x = this.tuval.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
      if (!x) return;
      const p = x.createProgram();
      for (const [t, s] of [
        [x.VERTEX_SHADER, A.VS],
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
      x.bindVertexArray(x.createVertexArray());
      const dk = (i, sar) => {
        x.activeTexture(x.TEXTURE0 + i);
        x.bindTexture(x.TEXTURE_2D, x.createTexture());
        for (const k of [x.TEXTURE_MIN_FILTER, x.TEXTURE_MAG_FILTER]) x.texParameteri(x.TEXTURE_2D, k, x.LINEAR);
        for (const k of [x.TEXTURE_WRAP_S, x.TEXTURE_WRAP_T]) x.texParameteri(x.TEXTURE_2D, k, sar);
      };
      dk(0, x.REPEAT);
      x.texImage2D(x.TEXTURE_2D, 0, x.RGBA, 256, 256, 0, x.RGBA, x.UNSIGNED_BYTE, A.doku());
      dk(1, x.CLAMP_TO_EDGE);
      x.pixelStorei(x.UNPACK_ALIGNMENT, 1);
      this.silAd = '';
      dk(2, x.CLAMP_TO_EDGE);
      x.pixelStorei(x.UNPACK_FLIP_Y_WEBGL, true);
      x.texImage2D(x.TEXTURE_2D, 0, x.RGBA, x.RGBA, x.UNSIGNED_BYTE, telefon()); x.generateMipmap(x.TEXTURE_2D); x.texParameteri(x.TEXTURE_2D, x.TEXTURE_MIN_FILTER, x.LINEAR_MIPMAP_LINEAR);
      x.pixelStorei(x.UNPACK_FLIP_Y_WEBGL, false);
      this.u = {};
      for (const k of ['doku', 'sil', 'tel', 'boy', 'ol', 't', 'say', 'yer', 'a1', 'a2', 'sic', 'alt2']) this.u[k] = x.getUniformLocation(p, k);
      this.x = x;
    }
    /** Yerleşim: dört an 2+2, beş an 3+2. Etiket payı pencerenin altında */
    static yerles(n, en, ust, alt) {
      const uc = n > 4,
        sira = uc ? [3, n - 3] : n > 2 ? [2, n - 2] : [n],
        R = sira.length,
        H = (alt - ust) / R,
        et = 58,
        gen = Math.min(en, 520),
        hu = (en - gen) / 2,
        sut = uc ? 3 : 2,
        b = Math.min(uc ? 48 : 60, gen / sut / 2 - (uc ? 15 : 28)),
        h = Math.min(H - et - 12, b * (uc ? 3.5 : 2.9)),
        o = [];
      let i = 0;
      const pay = Math.max(0, (H - et - 4 - h) / 2);
      sira.forEach((k, r) => {
        const a = uc && k < 3 ? (gen / 3) * 1.16 : (gen / sut) * (uc ? 0.985 : 0.9);
        for (let j = 0; j < k; j++, i++) o.push({ x: hu + gen / 2 + (j - (k - 1) / 2) * a, y: ust + H * r + pay + h, b, h, gen: a });
      });
      return o;
    }
    /** Basık pencerede kişi küçülmez, pervaz onu daha yukarıdan keser: baş pencerenin üçte ikisini geçmez */
    static otur(beden, yer) {
      const [boyu, kes, m, duz] = OTUR[beden] || OTUR.notr;
      return [yer ? Math.max(kes, boyu - (0.66 * yer.h) / yer.b / m) : kes, m, duz];
    }
    /** q: [{ id, hal }], kim: silüet, sic: ışığın rengi. Yeri değişmeyen pencere eski hâlinden yenisine yumuşak geçer */
    koy(q, { beden, sic, ayak = 0 }) {
      this.P = q;
      this.beden = beden;
      this.sic = sic;
      this.ayak = ayak;
      for (const p of q)
        if (!this.D[p.id]) {
          const d = (this.D[p.id] = { ses: 0 });
          HAL[p.hal].forEach((v, i) => {
            d[OLC[i]] = v;
          });
        }
    }
    boyutla(en, boy) {
      const ol = A.ol(this.kis),
        W = Math.round(en * ol),
        H = Math.round(boy * ol);
      this.en = en;
      this.boy = boy;
      this.ol = ol;
      if (this.tuval.width !== W || this.tuval.height !== H) {
        this.tuval.width = W;
        this.tuval.height = H;
      }
    }
    /** Kapı ekranı örterken çizilmez, kapı kalkınca pencereler yerindedir */
    ortulu(acik) {
      this.alfa = acik ? 1 : 0;
    }
    /** acik: ekranda mı; v: çalan sesin gücü */
    adim(dt, acik, en, boy, { calan = '', v = 0 } = {}) {
      this.alfa += ((acik ? 1 : 0) - this.alfa) * (1 - Math.exp(-dt * (acik ? 9 : 12)));
      if (acik && this.alfa > 0.985) this.alfa = 1;
      if (!acik && this.alfa < 0.015) this.alfa = 0;
      const s = this.alfa.toFixed(3);
      if (s !== this.son) {
        this.son = s;
        this.tuval.style.opacity = s;
        this.tuval.style.visibility = this.alfa ? 'visible' : 'hidden';
      }
      if (!this.alfa) return;
      this.t += dt;
      this.boyutla(en, boy);
      const t = this.t,
        sk = this.sakin ? 0 : 1;
      for (const p of this.P) {
        const d = this.D[p.id],
          hd = HAL[p.id === calan ? 'caliyor' : p.hal],
          ac = d.panjur > 0.5 && hd[2] < 0.5;
        hd.forEach((h, i) => {
          const k = OLC[i],
            hiz = this.sakin ? 30 : k === 'panjur' ? 3.4 : k === 'perde' ? (ac && d.panjur > 0.35 ? 0 : 3.0) : k === 'isik' ? (h > d.isik ? 3.6 : 2.2) : 4.2;
          const w = hiz * 1.5;
          let q = dt;
          const vk = 'h_' + k;
          d[vk] ??= 0;
          while (q > 0) {
            const e = Math.min(q, 1 / 240);
            d[vk] += (-2 * w * d[vk] - w * w * (d[k] - h)) * e;
            if (!hiz) d[vk] = 0;
            d[k] += d[vk] * e;
            q -= e;
          }
        });
        const hs = p.id === calan ? v : 0;
        d.ses += (hs - d.ses) * (1 - Math.exp(-dt * (hs > d.ses ? 16 : 6)));
        const f = p.id.length * 1.3 + (p.id.charCodeAt(0) % 7);
        d.nefes = p.hal === 'yeni' && p.id !== calan ? sk * 0.075 * Math.sin(t * 1.35 + f) : 0;
        const z = (t + f * 0.6) % 4.6;
        d.aci = d.tel > 0.5 && z < 0.95 ? sk * Math.sin(z * 46) * 0.055 * Math.sin((Math.PI * z) / 0.95) * (p.hal === 'cevapsiz' || p.hal === 'arama' ? 1 : 0) : 0;
      }
      // Bir şey açılıp kapanmıyor, ses de çalmıyorsa saniyede 30 kare yeter: tam çözünürlük telefonu yormaz
      const kipir = !!calan || this.alfa < 1 || this.P.some((p) => Math.abs(this.D[p.id].aci) > 0.001 || OLC.some((k) => Math.abs(this.D[p.id]['h_' + k]) > 0.01));
      this.ara = (this.ara || 0) + dt;
      if (!kipir && this.ara < 0.03) return;
      this.ara = 0;
      this.ciz();
    }
    ciz() {
      const n = Math.min(EN_COK, this.P.length),
        yer = new Float32Array(EN_COK * 4),
        a1 = new Float32Array(EN_COK * 4),
        a2 = new Float32Array(EN_COK * 4);
      this.P.slice(0, n).forEach((p, i) => {
        const d = this.D[p.id],
          q = p.yer;
        yer.set([q.x, q.y, q.b, q.h], i * 4);
        a1.set([Math.max(0, d.isik + d.nefes), sik(d.perde), sik(d.panjur), sik(d.kisi)], i * 4);
        a2.set([sik(d.tel), sik(d.mercan), d.aci, d.ses], i * 4);
      });
      this.sonD = { yer, a1, a2, say: n, t: this.t % 3600, sic: this.sic, alt2: [this.ayak, ...Ev.otur(this.beden, this.P[0]?.yer)] };
      const x = this.x,
        u = this.u;
      if (!x) return;
      if (this.silAd !== this.beden) {
        this.silAd = this.beden;
        x.activeTexture(x.TEXTURE1);
        x.texImage2D(x.TEXTURE_2D, 0, x.R8, A.SE, A.SB, 0, x.RED, x.UNSIGNED_BYTE, A.siluet(this.beden));
      }
      x.viewport(0, 0, this.tuval.width, this.tuval.height);
      x.uniform1i(u.doku, 0);
      x.uniform1i(u.sil, 1);
      x.uniform1i(u.tel, 2);
      x.uniform2f(u.boy, this.en, this.boy);
      x.uniform1f(u.ol, this.ol);
      x.uniform1f(u.t, this.sonD.t);
      x.uniform1i(u.say, n);
      x.uniform4fv(u.yer, yer);
      x.uniform4fv(u.a1, a1);
      x.uniform4fv(u.a2, a2);
      x.uniform3fv(u.sic, this.sic);
      x.uniform4fv(u.alt2, this.sonD.alt2);
      x.drawArrays(x.TRIANGLES, 0, 3);
    }
  }
  Ev.FS = FS;
  Ev.HAL = HAL;
  Ev.TEL = TEL;
  Ev.SIC = [1, 0.67, 0.36];
  g.Ev = Ev;
})(globalThis);

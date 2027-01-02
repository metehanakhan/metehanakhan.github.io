/* Ateş böcekleri: kavanozda okunmamış her dilek için bir böcek (en çok 7). Koyu gövde, saydam kanat, yalnız karnının ucu ışır.
 * Dilek çekilince kâğıdının peşinden çıkar, kenarına konar; kâğıt açılınca uçup gider. sahne.js'ten sonra yüklenir. */
(function (g) {
  'use strict';
  const EN_COK = 7, BOY = 0.235, PI = Math.PI, sinir = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), yum = (v) => { v = sinir(v); return v * v * (3 - 2 * v); }, R = Math.random;
  const VS = `#version 300 es
uniform mat4 vp; uniform vec3 yer; uniform vec2 boy; uniform vec4 durus; uniform float px; out vec2 q; out float ince;
void main(){ vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec4 c=vp*vec4(yer,1.); float s=px*12./c.w; ince=1./s; vec2 p=k*1.55; q=p; c.xy+=p*s*2./boy*c.w; gl_Position=c; }`;
  const FS = `#version 300 es
precision highp float; in vec2 q; in float ince; out vec4 o; uniform vec4 durus; uniform vec4 hal; uniform float par;
// durus: yüz (-1..1), eğim (cos, sin), kanat açıklığı   hal: ışık, çırpma evresi, varlık, konmuş
float kap(vec2 p,vec2 a,vec2 b,float r1,float r2){ vec2 d=b-a; float t=clamp(dot(p-a,d)/dot(d,d),0.,1.); return length(p-a-d*t)-mix(r1,r2,t); }
float elp(vec2 p,vec2 m,vec2 r,float a){ p-=m; float c=cos(a), s=sin(a); p=vec2(c*p.x+s*p.y,-s*p.x+c*p.y); float k=length(p/r); return (k-1.)*min(r.x,r.y)*(k<1.?1.:.8); }
void ust(inout vec4 t,vec3 c,float a){ t=vec4(mix(t.rgb,c,a),t.a+(1.-t.a)*a); t.rgb=t.rgb; }
void kat(inout vec4 t,vec3 c,float a){ t.rgb=c*a+t.rgb*(1.-a); t.a=a+t.a*(1.-a); }
vec2 kanatYer(vec2 p,float a){ p-=vec2(.115,.095); float c=cos(a), s=sin(a); return vec2(c*p.x+s*p.y,-s*p.x+c*p.y); }
void kanat(inout vec4 t,vec2 p,float a,float en,float guc,vec3 isik){ vec2 w=kanatYer(p,a); float u=w.x/.80; if(u<-.02||u>1.02)return; float g=en*pow(max(u,0.),.55)*sqrt(max(1.-pow(u,5.),0.)); float d=(abs(w.y+.02*sin(u*3.))-g); float ic=smoothstep(ince*1.3,-ince*1.3,d); float ken=ic*smoothstep(-.035,-.004,d);
  float dmr=smoothstep(.55,1.,cos(w.y/max(g,.02)*7.))*.5+smoothstep(.93,1.,cos(u*26.+w.y*9.))*.35; vec3 c=mix(vec3(.60,.72,.80),isik,.35*(1.-u)); kat(t,c*(1.+.8*ken),ic*guc*(.30+.42*ken+.22*dmr)); }
void main(){
  float f=durus.x; f=sign(f+.0001)*max(abs(f),.42); vec2 p=vec2(durus.y*q.x+durus.z*q.y*sign(f),-durus.z*q.x*sign(f)+durus.y*q.y); p.x/=f; float aa=ince*1.25, ac=durus.w, kon=hal.w, I=hal.x; vec4 t=vec4(0.);
  vec3 MUMI=vec3(1.,.69,.31), OZ=vec3(1.,.90,.62); vec2 ucu=vec2(-.34,-.055-.02*kon);
  // arkadaki kanat ve kalkmış kabuk
  float cr=sin(hal.y); if(ac>.02){ kanat(t,p,1.95+cr*.42,.17*ac,.55*ac,MUMI*I); float d=elp(p,vec2(-.02,.27),vec2(.27,.085),2.05); kat(t,vec3(.055,.036,.026),smoothstep(aa,-aa,d)*ac); }
  // bacaklar
  for(int i=0;i<3;i++){ float x=.15-.13*float(i), e=(float(i)-1.)*-.07; vec2 a=vec2(x,-.03), b=vec2(x+e*.6+.02,-.15), c=vec2(x+e*1.4+mix(-.05,.01,kon),mix(-.18,-.225,kon)); float d=min(kap(p,a,b,.018,.013),kap(p,b,c,.013,.009)); kat(t,vec3(.05,.033,.024),smoothstep(aa,-aa,d)*.95); }
  // duyargalar
  { vec2 a=vec2(.36,.10), b=vec2(.46,.22), c=vec2(.60,.235), b2=vec2(.40,.25), c2=vec2(.50,.33); float d=min(min(kap(p,a,b,.013,.011),kap(p,b,c,.011,.015)),min(kap(p,a,b2,.012,.010),kap(p,b2,c2,.010,.014))); kat(t,vec3(.17,.11,.065),smoothstep(aa,-aa,d)*.95); }
  // karın: boğum boğum, ucu ışıklı
  float kr=kap(p,vec2(.10,.020),vec2(-.33,-.05),.128,.092), kx=p.x+.12*p.y, bo=(kx+.34)/.086, bog=smoothstep(.16,.0,abs(fract(bo)-.5)*-1.+.5), fener=smoothstep(-.125,-.165,kx), isin=smoothstep(.10,-.16,kx), yuv=clamp((p.y-.012-.16*p.x)/.12,-1.,1.);
  // koyu halkalar geceye karışmasın: üstten ay, arkadan fenerin sıcağı vurur; ışık halka halka gövdeye yürür
  vec3 kb=mix(vec3(.235,.150,.085),vec3(.105,.065,.040),bog)*(.95+.55*yuv)+vec3(.17,.19,.20)*smoothstep(.35,1.,yuv)*.55; kb+=MUMI*I*(.06+.62*isin*isin)*(1.-.45*bog); kb=mix(kb,vec3(.36,.27,.18),smoothstep(-.030,-.004,kr)*.45);
  vec3 kf=mix(MUMI,OZ,smoothstep(.13,.0,length((p-ucu)*vec2(.62,1.))))*mix(.26,1.30,I)*(1.-.30*bog)*(.90+.14*yuv); kat(t,mix(kb,kf,fener),smoothstep(aa,-aa,kr)); float fenerA=fener*smoothstep(aa,-aa,kr);
  // sırt kabuğu: konunca karnın üstünü örter
  float kp=1.-ac; if(kp>.02){ float d=max(elp(p,vec2(-.12,.055),vec2(.345,.125),.10),-(p.y-.012-.09*p.x)); vec3 c=vec3(.165,.108,.068)*(1.+1.5*smoothstep(.02,.16,p.y)); c=mix(c,vec3(.50,.37,.16),smoothstep(.028,.0,abs(d+.016))*.55); c+=MUMI*I*.30*smoothstep(-.05,-.42,p.x); kat(t,c,smoothstep(aa,-aa,d)*smoothstep(.0,.5,kp)); }
  // öndeki kanat: bir önceki anın izi de görünür, çırpıntı pürüzsüz akar
  if(ac>.02){ float d=elp(p,vec2(-.055,.235),vec2(.27,.088),2.34); vec3 c=vec3(.125,.082,.052)*(1.+.9*smoothstep(-.06,.05,p.x+.06)); c=mix(c,vec3(.50,.37,.16),smoothstep(.026,.0,abs(d+.014))*.6); kat(t,c,smoothstep(aa,-aa,d)*ac); kanat(t,p,2.35+cr*.52,.205*ac,.90*ac,MUMI*I); kanat(t,p,2.35+sin(hal.y-.9)*.52,.19*ac,.34*ac,MUMI*I); }
  // boyun: kızıl turuncu kalkan, ortasında koyu leke
  { float d=elp(p,vec2(.185,.065),vec2(.125,.128),-.15); vec3 c=mix(vec3(.80,.33,.13),vec3(.46,.15,.07),smoothstep(.08,-.07,p.y)); c=mix(c,vec3(.09,.05,.035),smoothstep(.052,.028,length((p-vec2(.175,.085))*vec2(1.,.8)))); c+=vec3(1.,.72,.45)*.35*smoothstep(.05,.0,length(p-vec2(.20,.155))); kat(t,c,smoothstep(aa,-aa,d)); }
  // baş ve göz
  { float d=length((p-vec2(.315,.045))*vec2(1.,1.05))-.094; kat(t,vec3(.075,.050,.036)*(1.+1.4*smoothstep(.0,.13,p.y)),smoothstep(aa,-aa,d)); float e=length(p-vec2(.342,.060))-.050; kat(t,mix(vec3(.02,.016,.014),vec3(.20,.12,.06),smoothstep(.0,-.05,p.y-.06)),smoothstep(aa,-aa,e)); kat(t,vec3(1.,.97,.90),smoothstep(aa,-aa,length(p-vec2(.358,.082))-.0165)); }
  // ışık: karnın ucundan taşan yumuşak hale
  float u=length(p-ucu), hl=exp(-u*u*26.)*.50+exp(-u*3.6)*.34*smoothstep(1.5,.5,length(q)); vec3 ek=(MUMI*hl+OZ*exp(-u*u*150.)*.35)*I;
  o=vec4(t.rgb*par+ek*(1.-.82*t.a*(1.-fenerA)),t.a)*hal.z; }`;

  const P = g.Sahne.prototype, GOVDE = { y0: 0.46, y1: 1.46, r: 0.56 };
  const nokta = () => { const a = R() * 6.283, r = Math.sqrt(R()) * GOVDE.r; return [Math.cos(a) * r, GOVDE.y0 + R() * (GOVDE.y1 - GOVDE.y0), Math.sin(a) * r * 0.8 + 0.08]; };
  /** Ötekilere en uzak düşen yer: kavanoza yayılırlar */
  const bosYer = (L, b) => { let en = null, e = -1; for (let i = 0; i < 5; i++) { const n = nokta(), u = Math.min(9, ...L.filter((x) => x !== b).map((x) => Math.hypot(x.c[0] - n[0], x.c[1] - n[1]))); if (u > e) { e = u; en = n; } } return en; };
  const tepe = (k) => { let y = -9; for (let i = 1; i < k.x.length; i += 3) y = Math.max(y, k.x[i]); return y; };

  /** Okunmamış dileklerin kimlikleri; böceği olmayan her dileğe biri gelir, okunanınki gider */
  P.bocekKur = function (idler) {
    const l = idler.slice(-EN_COK), once = this.bocekler ??= []; this.bocekPr ??= this.program(VS, FS);
    for (const b of once) if (!l.includes(b.id) && b.ruh !== 'git' && b.ruh !== 'takip') b.sol = true;
    for (const id of l) if (!once.some((b) => b.id === id && !b.sol)) { const c = bosYer(once), i = once.length; once.push({ id, c, v: [0, 0, 0], hedef: nokta(), sure: 0.4 + R(), ruh: 'uc', yuz: i % 2 ? 1 : -1, yon: i % 2 ? 1 : -1, egim: 0.3, kanat: 1, evre: R() * 6, faz: R() * 6.28, hiz: 0.85 + R() * 0.4, g: 0, isik: 0, otur: 3 + R() * 9 }); }
    if (this.sakinHareket) this.bocekKondur(); this.uyan();
  };
  const yerBul = (s, b) => { const Y = s.yigin.b.filter((k) => !s.bocekler.some((x) => x !== b && x.kagit === k)); if (!Y.length) return null; Y.sort((m, n) => tepe(n) - tepe(m)); return Y[(R() * Math.min(4, Y.length)) | 0]; };
  /** Hareketi azalt: uçmazlar, kâğıtların üstünde dururlar */
  P.bocekKondur = function () { for (const b of this.bocekler) { if (b.ruh !== 'uc') continue; b.kagit = yerBul(this, b); const k = b.kagit; b.c = k ? [k.c[0], tepe(k) + 0.045, k.c[2] + 0.04] : [(R() - 0.5) * 0.9, 0.24, (R() - 0.5) * 0.5]; Object.assign(b, { ruh: 'kon', kanat: 0, egim: 0, otur: 1e9 }); } };
  /** Kavanoza dokunuldu ya da kâğıtlar dönmeye başladı: irkilip dağılırlar */
  P.bocekUrk = function (x = 0, guc = 1) { if (this.sakinHareket) return; for (const b of this.bocekler ?? []) { if (b.ruh === 'takip' || b.ruh === 'git') continue; b.ruh = 'uc'; b.kagit = null; b.otur = 4 + R() * 8; b.sure = 0.5 + R() * 0.7; b.hedef = nokta(); b.v[0] += ((b.c[0] - x) * 0.9 + (R() - 0.5) * 1.6) * guc; b.v[1] += (0.5 + R() * 0.9) * guc; b.v[2] += (R() - 0.5) * 1.1 * guc; b.parla = 1; } };
  /** O dileğin böceği kâğıdının peşine düşer */
  P.bocekGit = function (id, kagit) { const b = this.bocekler?.find((x) => x.id === id && !x.sol); if (b && b.ruh !== 'takip' && b.ruh !== 'git') Object.assign(b, { ruh: 'takip', kagit, t: 0, bas: [...b.c], parla: 1 }); return !!b; };

  P.bocekIlerlet = function (dt) {
    const L = this.bocekler; if (!L?.length) return; const az = this.sakinHareket, dinlen = performance.now() - this.dokunuldu > 18000, don = (v, h, k) => v + (h - v) * (1 - Math.exp(-dt * k));
    for (const b of L) {
      b.evre += dt * 47; b.nefes = (b.nefes ?? b.faz) + dt * 1.25 * b.hiz; b.parla = Math.max(0, (b.parla ?? 0) - dt * 0.7); b.g = don(b.g, b.sol ? 0 : 1, b.sol ? 3 : 2);
      const u = this.ucan; let kanat = 1, egim = 0.34, n = 0.16 + 0.84 * Math.pow(0.5 + 0.5 * Math.sin(b.nefes), 1.7);
      if (b.ruh === 'takip') {
        n = 1; b.t += dt; const k = u ?? (this.yigin.b.includes(b.kagit) ? b.kagit : null);
        if (!k) { b.ruh = 'uc'; b.kagit = null; b.hedef = nokta(); b.sure = 1; b.c[1] = Math.min(b.c[1], 1.6); } else {
          if (u && !u.icerde && u.acilar && (u.acildi || u.acilar[3] < 0.86)) { b.ruh = 'git'; b.t = 0; b.v = [0.15, 0.7, 0.5]; b.kagit = null; continue; }
          const s = u ? u.s / g.PAKET_OLCEK : 1, e = yum(b.t / 0.9), kenar = !!u && !u.icerde, h = [k.c[0] + 0.17 * s, k.c[1] + 0.30 * s * (kenar ? 0.86 : 1), k.c[2] + 0.16 + 0.1 * (s - 1)]; b.konus = don(b.konus ?? 0, kenar ? 1 : 0, 2.2);
          const ss = 1 - b.konus; h[0] += Math.sin(this.t * 2.1 + b.faz) * 0.05 * ss; h[1] += Math.sin(this.t * 3.3) * 0.045 * ss; b.c = b.c.map((v, i) => b.bas && e < 1 ? b.bas[i] + (h[i] - b.bas[i]) * e : don(v, h[i], 16)); b.yon = -1; kanat = b.konus > 0.9 ? 0 : 1; egim = 0.34 * ss;
        }
      } else if (b.ruh === 'git') {
        n = 1; b.t += dt; b.v[0] += dt * (1.5 * Math.cos(b.t * 3.1)); b.v[1] += dt * 1.35; b.v[2] += dt * 0.9; b.c = b.c.map((v, i) => v + b.v[i] * dt); b.yon = b.v[0] > 0 ? 1 : -1; egim = 0.55; if (b.t > 1.15) b.sol = true;
      } else if (b.ruh === 'kon') {
        kanat = 0; egim = 0; b.otur -= dt; const k = b.kagit; if (k) { if (this.yigin.b.includes(k)) b.c = [k.c[0], don(b.c[1], tepe(k) + 0.045, 20), k.c[2] + 0.04]; } if (!az && ((b.otur < 0 && !dinlen) || (k && (!this.yigin.uyku || !this.yigin.b.includes(k))))) { b.ruh = 'uc'; b.kagit = null; b.otur = 5 + R() * 9; b.v = [(R() - 0.5) * 0.4, 0.75, (R() - 0.5) * 0.3]; b.hedef = nokta(); b.sure = 1.2; }
      } else {
        b.sure -= dt; b.otur -= dt; if (dinlen) b.otur = Math.min(b.otur, R() * 3);
        if (b.otur < 0 && this.yigin.uyku && !this.ucan && (dinlen || L.filter((x) => x.ruh === 'kon').length < L.length / 3)) { const k = b.kagit && this.yigin.b.includes(b.kagit) ? b.kagit : (b.kagit = yerBul(this, b)); if (k) { b.hedef = [k.c[0], tepe(k) + 0.045, k.c[2] + 0.04]; b.sure = 1; const m = Math.hypot(...b.hedef.map((v, i) => v - b.c[i])); if (m < 0.05) { Object.assign(b, { ruh: 'kon', otur: 4 + R() * 7, v: [0, 0, 0] }); } } else b.otur = 6; } else if (b.sure < 0) { b.hedef = bosYer(L, b); b.sure = 1.1 + R() * 1.9; }
        if (!b.kagit) for (const o of L) { if (o === b) continue; const x = b.c[0] - o.c[0], y = b.c[1] - o.c[1], m = Math.hypot(x, y) + 1e-3; if (m < 0.42) { const k = (0.42 - m) * 7 * dt / m; b.v[0] += x * k; b.v[1] += y * k; } }
        const in2 = b.kagit ? 0.25 : 1, t = this.t * b.hiz + b.faz, gur = [Math.sin(t * 2.3) + 0.6 * Math.sin(t * 5.1 + 1), Math.sin(t * 2.9 + 2) + 0.5 * Math.sin(t * 6.3), Math.sin(t * 1.9 + 4)];
        for (let i = 0; i < 3; i++) { b.v[i] += ((b.hedef[i] - b.c[i]) * (b.kagit ? 5.2 : 2.3) - b.v[i] * (b.kagit ? 3.6 : 2.0) + gur[i] * 0.34 * in2) * dt; b.c[i] += b.v[i] * dt; }
        const r = Math.hypot(b.c[0], b.c[2]); if (r > 0.60) { b.c[0] *= 0.60 / r; b.c[2] *= 0.60 / r; b.v[0] *= 0.5; b.v[2] *= 0.5; } b.c[1] = sinir(b.c[1], 0.2, 1.75); if (Math.abs(b.v[0]) > 0.07) b.yon = b.v[0] > 0 ? 1 : -1; egim = 0.30 + sinir(b.v[1] * 0.45, -0.25, 0.35);
      }
      b.yuz = don(b.yuz, b.yon, 7); b.egim = don(b.egim, egim, 6); b.kanat = don(b.kanat, kanat, kanat ? 16 : 7); b.isik = don(b.isik, az ? 0.75 : Math.max(n, b.parla), 7);
    }
    if (L.some((b) => b.sol && b.g < 0.02)) this.bocekler = L.filter((b) => !(b.sol && b.g < 0.02));
  };
  /** Yakındaki kâğıda düşen ışık (kavanoz içi konum) */
  P.bocekIsik = function (c) { let t = 0; for (const b of this.bocekler ?? []) { const d = (b.c[0] - c[0]) ** 2 + (b.c[1] - c[1]) ** 2 + (b.c[2] - c[2]) ** 2; t += b.isik * b.g * Math.exp(-d * 7); } return Math.min(0.42, t * 0.42); };
  /** dis: kavanozdan çıkmış olanlar. kayX: kavanozun kayması, par: ortamın aydınlığı */
  P.bocekCiz = function (dis, kayX, par) {
    const L = this.bocekler?.filter((b) => ((b.ruh === 'git' || (b.ruh === 'takip' && !!this.ucan && !this.ucan.icerde)) === dis) && b.g > 0.01); if (!L?.length) return; const gl = this.gl;
    if (!dis) { const n = []; for (const b of L) { const r = Math.hypot(b.c[0], b.c[2] + 0.25) || 1; n.push(b.c[0] / r * 0.9 + kayX, b.c[1], (b.c[2] + 0.25) / r * 0.9, 0.62, 1, 0.70, 0.34, 0.075 * b.isik * b.g * par); } this.noktalar(n); } // camda dağılan ışık
    const { p, u } = this.bocekPr; gl.useProgram(p); gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniform2f(u.boy, this.W, this.H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); if (dis) gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.bos); gl.uniform1f(u.par, dis ? 1 : 0.35 + 0.65 * par);
    for (const b of L.sort((m, n) => m.c[2] - n.c[2])) { gl.uniform3f(u.yer, b.c[0] + (dis && b.ruh !== 'uc' ? 0 : kayX), b.c[1] + 0.02, b.c[2] + 0.03); gl.uniform1f(u.px, this.ppu * this.r * BOY * (b.ruh === 'takip' || b.ruh === 'git' ? 1.15 : 1)); gl.uniform4f(u.durus, b.yuz, Math.cos(b.egim), Math.sin(b.egim), b.kanat); gl.uniform4f(u.hal, b.isik, b.evre, b.g, 1 - b.kanat); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  };
})(globalThis);

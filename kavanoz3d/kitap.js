/* Anı kitabı: kavanozun masasında duran dikişli deri kitap. Gerçek olan her dilek bir sayfa; fotoğraf sayfaya bantla tutturulur.
 * Aynı WebGL bağlamında, kavanoz sahnesinin yerine çizilir. Ağır dokular (deri, masa, sayfa) bir kez hazırlanır. */
(function (g) {
  'use strict';
  const F = g.Fizik, PI = Math.PI;
  const sinir = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), kar = (a, b, t) => a + (b - a) * t, yum = (t) => t * t * (3 - 2 * t), cik = (t) => 1 - Math.pow(1 - t, 3);
  const BOY = 1.36, EGIM = 0.40, UZAK = 10, KAPAK = 0.024, NX = 36, NY = 20;
  const NOTPAY = 268; // sayfanın altında iki kısa nota ayrılan pay
  const DOKU = [1024, 1392]; // bir sayfanın resmi
  /* donus(): an, açıklık, eğim */
  const DONUS = [[0.03, 0.33, 0.56, 0.70], [0, 0.5, 0.94, 1], [0.583, 1.781, 0.700, 0]];
  /* Kapak tek yerden değişir: SECILEN_KAPAK. renk/koyu: kumaşın iki tonu, sirt: sırt şeridi (yoksa kapakla aynı), bez: 1 keten 0 deri,
   * yaldiz: adların rengi, ip: dikiş, astar: kapağın iç kâğıdı, kurdele, cizgi: tek ince çerçeve */
  const PEMBE = { renk: [0.690, 0.487, 0.565], koyu: [0.595, 0.400, 0.475], bez: 1, sirt: null, yaldiz: [0.96, 0.665, 0.310], ip: [0.80, 0.555, 0.625], astar: [0.80, 0.655, 0.60], kurdele: ['#7d6a4a', '#b9a073', '#9c855b', '#6b5a3d'], cizgi: 3 }; // tozpembe keten
  const KAPAKLAR = {
    gul: { ...PEMBE, cizgi: 3 }, // krem dantel çerçeve
    gulince: { ...PEMBE, cizgi: 4 }, // krem ince işleme çerçeve
    krem: { renk: [0.72, 0.665, 0.585], koyu: [0.64, 0.585, 0.505], bez: 1, sirt: [0.45, 0.255, 0.100], yaldiz: [0.36, 0.175, 0.05], ip: [0.88, 0.76, 0.56], astar: [0.74, 0.60, 0.42], kurdele: ['#8a4f1c', '#c98a42', '#ac6f2e', '#7a4315'], cizgi: 0 },
    gece: { renk: [0.078, 0.128, 0.215], koyu: [0.044, 0.076, 0.138], bez: 0, sirt: null, yaldiz: [1.0, 0.66, 0.30], ip: [0.80, 0.60, 0.36], astar: [0.36, 0.43, 0.56], kurdele: ['#8f5a22', '#d99a4e', '#b9792f', '#7c4a18'], cizgi: 1 },
  };
  const SECILEN_KAPAK = 'gece';
  const ISIK = (() => { const v = [-0.52, 0.76, -0.38], n = Math.hypot(...v); return v.map((x) => x / n); })();
  const ORTAK = `#version 300 es
precision highp float;
float has(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gur(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(has(i),has(i+vec2(1,0)),f.x),mix(has(i+vec2(0,1)),has(i+vec2(1,1)),f.x),f.y);}
float bul(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*gur(p);p=p*2.03+17.;a*=.5;}return s;}
`;
  const TAM_VS = `#version 300 es
out vec2 V; void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));V=p;gl_Position=vec4(p*2.-1.,.99999,1.);}`;
  /* Sırt: kapağın arka kenarından dolanıp öbür kapağa bağlanan tek parça. U.x yay boyu (0 üst kapak, 1 alt kapak), -1 içi, -2 yaprakların sırtı */
  const SIRT_GLSL = `
  else if(dik>.5){ float w=U.x; if(w<-2.5){ c=textureLod(renk,vec2(.5,.41),5.).rgb*vec3(.92,.85,.78)*(1.-.24*smoothstep(0.,1.,U.y))*mix(1.,.94,gur(vec2(P.x*120.,P.y*120.))); pr=.12; if(dot(n,v)<0.) n=-n; } else if(w<-1.5){ float y=P.y*520.+gur(vec2(P.x*9.,P.y*90.))*2.6, q=gur(vec2(y,floor(P.x*3.)))*.6+.4*gur(vec2(y*2.3,P.x*34.)); c=mix(vec3(.62,.50,.36),vec3(1.05,.96,.80),q)*(.62+.38*smoothstep(-.02,.07,P.y)); float sb=smoothstep(.50,.46,U.y); vec3 ip=mix(SIRTIP,yalR*.85,step(.5,fract(P.x*58.+P.y*40.)))*(.55+.45*sin(3.1416*clamp(U.y*2.1,0.,1.))); c=mix(c*(.72+.28*smoothstep(.50,.72,U.y)),ip,sb); pr=.05; }
    else if(w<-.5){ c=kenarR*mix(vec3(1.),vec3(.9),gur(P.xz*90.))*.72; pr=.05; if(dot(n,v)<0.){ n=-n; c=kenarR*1.08; } }
    else { vec4 a=texture(egim,U), b=texture(renk,U); vec2 e=(a.xy-.5)*2.2; vec3 tu=normalize(cross(dn[1],n)); n=normalize(n-tu*e.x-dn[1]*e.y); float g=min(abs(w-YIV),abs(1.-w-YIV))/.034; c=b.rgb*(1.-.46*exp(-g*g)); pr=b.a*(1.-.6*exp(-g*g)); f=a.z*(1.-.35*exp(-g*g)); SIRTEK } }`.replaceAll('YIV', '.105');
  const VS = `#version 300 es
layout(location=0) in vec3 konum; layout(location=1) in vec3 normal; layout(location=2) in vec2 uv; uniform mat4 vp, model; out vec3 N,P; out vec2 U;
void main(){vec4 w=model*vec4(konum,1.);N=mat3(model)*normal;P=w.xyz;U=uv;gl_Position=vp*w;}`;

  /* Deri: çakıl çakıl gözenek, baskıyla çökmüş yaldız, sırt boyunca dikiş. Bir kez pişer: 0 eğim+yaldız+dikiş, 1 renk+parlaklık */
  const DERI_FS = ORTAK + `
in vec2 V; out vec4 o; uniform sampler2D kalip; uniform float hangi, bez, sirtli; uniform vec3 renk1, renk2, sirtR, ipR; uniform vec2 pen;
const float SR=.150, KO=.168;
// sırttan ya da köşeden uzaklık: eksi değer deri şeridin içi
float deriUz(vec2 u){ return min(u.x-SR,(1.-u.x)+min(u.y,1.-u.y)*1.36-KO); }
bool deriYer(vec2 u){ return sirtli>.5&&deriUz(u)<0.; }
vec2 h2(vec2 p){return vec2(has(p),has(p+31.7));}
float hucre(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 k=vec2(x,y);float d=length(k+.15+.7*h2(i+k)-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}
float kal(vec2 u){return texture(kalip,u).r;}
float dan(vec2 u){return texture(kalip,u).g;} // krem iplikle işlenmiş çerçeve
float cukur(vec2 u){float s=0.;for(int i=0;i<8;i++){float a=float(i)*.785;s+=kal(u+vec2(cos(a),sin(a)*.735)*.0042);}return s/8.;}
float dikis(vec2 u,out float ip){ float x=(u.x-.078)/.0105, k=u.y*31., f=fract(k); ip=0.; float ol=exp(-x*x*.55); float s=(f-.5); float e=x*.42+s*.34; float L=smoothstep(.40,.30,abs(s))*smoothstep(.62,.30,abs(x-s*.9)); ip=L*step(.012,u.y)*step(u.y,.988); float del=smoothstep(.16,.05,length(vec2(x*.34,abs(s)-.44))); return -ol*.30+ip*.62-del*.5; }
float keten(vec2 u){ vec2 p=u*vec2(1.,1.36); vec2 q=p*140.+vec2(gur(p*vec2(7.,60.)),gur(p*vec2(60.,7.)+9.))*.55; vec2 i=floor(q), f=fract(q)-.5; float over=mod(i.x+i.y,2.); float bx=.80+.20*gur(vec2(i.x*.9,p.y*9.)), by=.80+.20*gur(vec2(i.y*.9+40.,p.x*9.)); float a=(1.-4.*f.y*f.y)*(.55+.45*cos(f.x*3.1416))*by, b=(1.-4.*f.x*f.x)*(.55+.45*cos(f.y*3.1416))*bx; float t=mix(a*.95+b*.12,b*.95+a*.12,over); float bogum=smoothstep(.80,.97,gur(vec2(i.y*1.7,p.x*3.2)))*step(over,.5)+smoothstep(.82,.97,gur(vec2(i.x*1.7+80.,p.y*3.2)))*over; return t*(.62+.25*bogum); }
float boyut(vec2 u,out float ip){ bool kumas=bez>.5&&!deriYer(u); if(kumas){ float c0=cukur(u); float t0=keten(u); t0=mix(t0,.16+.22*t0,smoothstep(.15,.7,c0))-c0*.34; ip=0.; { float w=dan(u); vec2 q=u*vec2(1.,1.36); t0=mix(t0,.62+.16*sin((q.x+q.y)*1500.)*w,smoothstep(.15,.7,w)*.85)+w*.30; } if(sirtli>.5)return t0-.42*smoothstep(.013,.0,deriUz(u)); return t0+dikis(u,ip); } vec2 p=u*vec2(1.,1.36); vec2 e=vec2(bul(p*9.),bul(p*9.+7.))*.35; float a=hucre(p*46.+e*2.), b=hucre(p*104.+e*3.+5.); float t=smoothstep(.0,.42,a)*.62+smoothstep(.0,.40,b)*.26; t*=.72+.5*bul(p*5.+2.); float kv=1.-smoothstep(.0,.05,abs(bul(p*vec2(3.2,4.4)+11.)-.5)); t-=kv*.10; float c=cukur(u); t=mix(t,.18+.10*t,smoothstep(.15,.7,c)); t-=c*.62; if(sirtli>.5){ float du=deriUz(u), kose=(1.-u.x)+min(u.y,1.-u.y)*1.36; vec2 w=u.x<SR?vec2(u.x-(SR-.018)+.078,u.y):vec2(kose-(KO-.018)+.078,(u.x+min(u.y,1.-u.y)*1.36)*.735); return t*.8+.42*smoothstep(.0,-.006,du)+dikis(w,ip); } return t+dikis(u,ip); }
void main(){ vec2 u=vec2(V.x*pen.x+pen.y,V.y); float ip,j; float h=boyut(u,ip); vec2 e=vec2(1./1024.,0.); float hx=boyut(u+e,j)-h, hy=boyut(u+e.yx*.735,j)-h; float f=smoothstep(.35,.65,kal(u));
  // yaldız yer yer aşınmış
  vec2 p=u*vec2(1.,1.36); f*=1.-.55*smoothstep(.62,.80,bul(p*34.))*smoothstep(.35,.7,bul(p*4.+3.));
  if(hangi<.5){ o=vec4(.5+clamp(vec2(hx,hy)*1.35,-.5,.5),f,ip); return; }
  float ton=bul(p*3.), ken=min(min(u.x,1.-u.x),min(u.y,1.-u.y)*1.36); bool kumas=bez>.5&&!deriYer(u); vec3 c=mix(renk2,renk1,.25+.75*ton); if(deriYer(u))c=sirtR*(.72+.4*ton); if(kumas){ vec2 q=floor(p*140.); c*=.95+.10*mix(has(vec2(q.x,1.)),has(vec2(2.,q.y)),.5); c*=.74+.36*smoothstep(-.1,.62,h); c=mix(c,c*1.16+.02,.5*smoothstep(.014,.0,ken)); } else { c*=.62+.52*smoothstep(-.35,.75,h); c=mix(c,c*1.7+vec3(.05,.045,.035),.40*smoothstep(.022,.0,ken+.012*(bul(p*22.)-.5))); } if(sirtli<.5)c*=1.-.22*smoothstep(.10,.05,abs(u.x-.045))*step(u.x,.078);
  { float cu=cukur(u); c*=1.-.42*smoothstep(.05,.55,cu)*(1.-f)*(bez>.5?1.:0.); vec3 g=vec3(0.); for(int i=0;i<4;i++){ float a=float(i)*1.5708+.785; g.x+=dan(u+vec2(cos(a),sin(a)*.735)*.0045); } float w=smoothstep(.25,.62,dan(u)); c*=1.-.30*smoothstep(.0,.9,g.x*.25)*(1.-w); vec2 q=u*vec2(1.,1.36); c=mix(c,vec3(.975,.930,.855)*(.82+.16*sin((q.x+q.y)*1500.)+.10*gur(q*420.)),w); }
  c=mix(c,ipR*(.7+.5*has(floor(vec2(u.x*900.,u.y*420.)))),ip); o=vec4(c,kumas?.07:.38+.34*clamp(h,0.,1.)); }`;

  const DERI_CIZ = ORTAK + `
in vec3 N,P; in vec2 U; out vec4 o; uniform vec3 goz, isik, mum; uniform sampler2D egim, renk; uniform mat3 dn; uniform float parlak, alev, ic, dik, guz, gece;
uniform vec3 yalR, astar, kenarR; vec3 ebru(vec2 p){ vec2 q=p*7.; q.x+=mod(floor(q.y),2.)*.5; vec2 i=floor(q), f=fract(q)-.5; float a=has(i)*6.28; f=mat2(cos(a),sin(a),-sin(a),cos(a))*f; f.y+=.03; float k=pow(dot(f*7.,f*7.)-.62,3.)-pow(f.x*7.,2.)*pow(-f.y*7.,3.); vec3 c=astar*(.93+.10*gur(p*180.)+.05*bul(p*9.)); return mix(c,astar*.80,smoothstep(.12,-.12,k)*.55); } // iç kâğıt: düz renk, seyrek minik kalpler
void main(){ vec3 n=normalize(N), v=normalize(goz-P); vec3 c; float f=0., pr=.4;
  if(ic>.5&&dot(n,dn[2])<-.6){ vec2 u=U; float k=min(min(u.x,1.-u.x),min(u.y,1.-u.y)*1.36); c=mix(kenarR,ebru(u*vec2(3.,4.1)),smoothstep(.030,.034,k)); c*=mix(.62,1.,smoothstep(.034,.060,k)); pr=.12; }
` + SIRT_GLSL.replace('SIRTIP', 'vec3(.20,.29,.46)').replace('SIRTEK', '') + `
  else { vec2 u=U; vec4 a=texture(egim,u), b=texture(renk,u); vec2 e=(a.xy-.5)*2.2; if(dot(n,dn[2])>.6)n=normalize(n-dn[0]*e.x-dn[1]*e.y); else n=normalize(n+vec3(e.x,0.,e.y)*.35); c=b.rgb; pr=b.a; f=a.z*step(.6,dot(normalize(N),dn[2])); }
  float d=max(dot(n,isik),0.); vec3 m=mum-P; float mu=dot(m,m); m/=sqrt(mu); float dm=max(dot(n,m),0.)/(1.+1.1*mu); vec3 h=normalize(v+isik), hm=normalize(v+m);
  vec3 l=mix(vec3(.36,.385,.39),vec3(.205,.232,.280),gece)*(.72+.28*n.y)+mix(vec3(1.,.87,.69)*1.02,vec3(.40,.48,.62)*.58,gece)*d+vec3(1.,.64,.34)*dm*1.15*alev;
  vec3 s=mix(vec3(1.,.90,.76),vec3(.32,.46,.70),gece)*pow(max(dot(n,h),0.),26.)*pr*.34+vec3(1.,.64,.32)*pow(max(dot(n,hm),0.),30.)*pr*.9*alev/(1.+.6*mu);
  vec3 al=yalR*.86; float y=.26+.50*pow(max(dot(n,h),0.),7.)+1.25*pow(max(dot(n,hm),0.),5.)*alev/(1.+.35*mu)+.55*pow(clamp(1.-abs(dot(reflect(-v,n),normalize(vec3(guz,.75,-.55)))-.93)*7.,0.,1.),2.); vec3 yal=al*y+yalR*pow(max(dot(n,hm),0.),42.)*.9*alev; yal*=mix(vec3(1.),vec3(.66,.62,.66),gece);
  vec3 dr=c*l+s; dr=mix(dr,dot(dr,vec3(.3,.55,.15))*vec3(.82,1.,1.34),.55*gece); c=mix(dr,yal,f); float pk=dot(c,vec3(.3,.55,.15)); if(pk>.74)c*=(.74+.20*(1.-exp(-(pk-.74)*3.)))/pk; o=vec4(c*parlak,1.); }`;

  /* Sayfa bloğu: üst üste yüzlerce yaprağın kenarı */
  const BLOK_FS = ORTAK + `
in vec3 N,P; in vec2 U; out vec4 o; uniform vec3 goz, isik, mum; uniform float parlak, alev, kal, gece; uniform vec4 kenar;
void main(){ vec3 n=normalize(N); float y=P.y*620.+gur(vec2((P.x+P.z)*5.,P.y*90.))*3.2; float s=gur(vec2(y,floor((P.x-P.z)*3.)))*.6+.4*gur(vec2(y*2.3,(P.x+P.z)*34.)); vec3 c=mix(vec3(.50,.40,.27),vec3(.93,.86,.72),s); c=mix(c,kenar.rgb*(.62+.55*s),kenar.a); c*=.72+.28*smoothstep(0.,kal,P.y-.02);
  float d=max(dot(n,isik),0.); vec3 m=mum-P; float mu=dot(m,m); m/=sqrt(mu); vec3 l=mix(vec3(.30,.33,.35),vec3(.110,.155,.230),gece)+mix(vec3(1.,.87,.69)*.9,vec3(.16,.27,.48),gece)*d+vec3(1.,.58,.26)*max(dot(n,m),0.)/(1.+1.1*mu)*1.7*alev; o=vec4(c*l*parlak,1.); }`;

  /* Sayfa, fotoğraf ve bant. tur 0 sayfa, 1 fotoğraf/kâğıt, 2 bant. egri: çevrilen yaprağın orta kesiti (x,y), gölgesi alttakine düşer */
  const SAYFA_FS = ORTAK + `
in vec3 N,P; in vec2 U; out vec4 o; uniform vec3 goz, isik, mum; uniform sampler2D doku, grain; uniform float tur, gece, parlak, alev, sirtta, arkasi, taban, solma; uniform vec2 egri[18]; uniform float egriVar; uniform sampler2D notD; uniform vec4 notK; uniform vec3 notM; uniform vec2 notT; uniform vec4 kutu, kutu2, foto; uniform float fotoAci; uniform vec2 kutuB, kutuB2;
float kutuG(vec4 k,vec2 b,vec3 p){ if(b.x<=0.)return 0.; float h=k.w; vec2 q=p.xz-k.xy+isik.xz/isik.y*h*1.1; float c=cos(k.z),s=sin(k.z); q=mat2(c,-s,s,c)*q; float r=.006+h*.42; vec2 d=abs(q)-b+r*.4; float u=length(max(d,0.))+min(max(d.x,d.y),0.); return smoothstep(r,-r,u)*(.30/(1.+h*2.2)+.24*exp(-h*26.)); }
void main(){ bool on=!gl_FrontFacing; vec3 n=normalize(N), v=normalize(goz-P); if(dot(n,v)<0.)n=-n; vec2 u=U; vec4 t;
  if(tur<.5){
    // el kesimi kenar
    float yer=(U.x>.5?1.-U.x:9.); float alt=min(U.y,1.-U.y)*1.36; float kes=.0045*bul(vec2(U.y*46.,arkasi+3.))+.0035*gur(vec2(U.y*190.,arkasi)); float kes2=.004*bul(vec2(U.x*46.,U.y>.5?1.:7.))+.003*gur(vec2(U.x*180.,arkasi)); float A=min(smoothstep(kes-.0012,kes+.0012,yer),smoothstep(kes2-.0012,kes2+.0012,alt)); if(A<.02)discard;
    bool on2=on; t=on2?texture(doku,U):vec4(texture(doku,vec2(U.x,U.y)).rgb,1.); vec3 kg=vec3(.905,.852,.742); if(!on2)t.rgb=mix(kg,t.rgb,.055);
    vec2 fq=(U-foto.xy)*vec2(1.,1.36); float fc=cos(fotoAci), fs=sin(fotoAci); fq=abs(mat2(fc,-fs,fs,fc)*fq)-foto.zw; float duz=on?.88*smoothstep(.004,-.004,max(fq.x,fq.y)):0.; vec4 gr=texture(grain,U*vec2(3.1,4.2)); n=normalize(n+vec3((gr.y-.5)*.15,0.,(gr.z-.5)*.15)*(1.-duz)); t.rgb*=mix(.955+.075*gr.x,1.,duz); t.rgb=mix(t.rgb,vec3(.80,.70,.52),.34*smoothstep(.030,.0,min(yer-kes,alt-kes2)));
    // yazılmakta olan not: notT.x geçen süre (sn, eksi: yok). Taze mürekkep bir an koyudur, kururken kâğıda iner; ışıldamaz
    if(on&&notT.x>-.5){ vec2 q=(U-notK.xy)/(notK.zw-notK.xy); if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){ vec2 dx=dFdx(q)*.25, dy=dFdy(q)*.25; float a=0., taze=0.; for(int i=0;i<4;i++){ vec2 s=vec2(i==0||i==3?-1.:1.,i<2?-1.:1.); vec2 z=texture(notD,q+dx*s.x+dy*s.y).rg; float y=notT.x-z.g, v=z.r*smoothstep(-.004,.03,y); a+=v; taze+=v*exp(-max(y,0.)*.9); } a*=.25; taze*=.25; t.rgb=mix(t.rgb,mix(notM,notM*.74,a>.01?taze/a:0.),a*.90); } }
    t.rgb*=mix(1.,.50,exp(-U.x*17.))*mix(1.,.90,exp(-U.x*4.)); t.a=A; }
  else t=texture(doku,U);
  float d=max(dot(n,isik),0.); vec3 m=mum-P; float mu=dot(m,m); m/=sqrt(mu); float dm=max(dot(n,m),0.)/(1.+1.1*mu); float g=0., ao=0.;
  if(egriVar>.001){ float e=isik.x/isik.y; float hs=0., ha=0.; for(int i=0;i<17;i++){ vec2 a=egri[i], b=egri[i+1]; float ha0=max(a.y-taban,0.), hb0=max(b.y-taban,0.); float xa=a.x-e*ha0*.9, xb=b.x-e*hb0*.9; float lo=min(xa,xb), hi=max(xa,xb), h=max(ha0,hb0), r=.012+h*.30; hs=max(hs,smoothstep(lo-r,lo+r,P.x)*smoothstep(hi+r,hi-r,P.x)*(.50*exp(-h*.9))*smoothstep(.0,.012,h)); lo=min(a.x,b.x);hi=max(a.x,b.x); ha=max(ha,smoothstep(lo-.02,lo+.02,P.x)*smoothstep(hi+.02,hi-.02,P.x)*.55*exp(-h*7.)); } g=hs*egriVar; ao=ha*egriVar*.6; }
  float kg2=max(kutuG(kutu,kutuB,P),0.); kg2=max(kg2,kutuG(kutu2,kutuB2,P));
  vec3 l=mix(vec3(.41,.405,.39),vec3(.205,.232,.280),gece)*(.62+.38*n.y)*(1.-ao)+mix(vec3(1.,.92,.80)*.71,vec3(.32,.40,.54)*.62,gece)*d*(1.-g)+vec3(1.,.64,.34)*dm*.42*alev*(1.-ao*.6); l*=1.-kg2;
  if(tur<.5&&!on){ l+=vec3(1.,.80,.52)*.16*max(dot(-n,isik),0.); } // ışık yapraktan sızar
  vec3 c=t.rgb*l; if(tur>.5&&tur<1.5){ vec3 h=normalize(v+isik), hm=normalize(v+m); c+=t.a*(vec3(1.,.93,.82)*(1.-.7*gece)*pow(max(dot(n,h),0.),70.)*.10+vec3(1.,.70,.40)*pow(max(dot(n,hm),0.),50.)*.12*alev); }
  if(tur>1.5){ vec3 h=normalize(v+isik); c+=t.a*vec3(1.,.94,.84)*pow(max(dot(n,h),0.),24.)*.12; }
  float dm2=dot(c,vec3(.3,.55,.15)); if(dm2>.84)c*=(.84+.12*(1.-exp(-(dm2-.84)*4.)))/dm2;
  o=vec4(c*parlak*t.a,t.a)*solma; }`;

  /* Masa: kavanozunkiyle aynı ceviz, bu kez yukarıdan */
  const MASA_FS = ORTAK + `
out vec4 o; uniform vec2 boy, merkez; uniform vec3 goz, mum; uniform mat3 bakisT; uniform float odak, sonuk; uniform vec3 masa;
vec3 ahsap(vec2 p,out float cila){ float T=.74, s=(p.y+.33)/T, k=floor(s), v=fract(s); float of=has(vec2(k,3.1))*23.; vec2 q=vec2(p.x+of,p.y); float w=bul(vec2(q.x*.42,q.y*1.5)+k*3.1), dg=0.; vec2 bd=vec2(p.x-(k==1.?-.74:k==-1.?.9:9.),(v-.52)*T); dg=exp(-(bd.x*bd.x*9.+bd.y*bd.y*44.));
  float hal=q.y*13.+w*8.5+.35*bul(q*vec2(1.5,8.))+dg*3.4, r=fract(hal); float gec=smoothstep(.05,.80,r)*smoothstep(1.,.90,r); float lif=gur(vec2(q.x*4.,q.y*84.))*.40+gur(vec2(q.x*9.,q.y*230.))*.28+gur(vec2(q.x*1.6,q.y*30.))*.32; float gzn=smoothstep(.70,.86,gur(vec2(q.x*8.,q.y*240.)+7.))*smoothstep(.35,.7,gur(vec2(q.x*1.3,q.y*5.)));
  vec3 c=mix(vec3(.170,.102,.062),vec3(.430,.292,.182),clamp(gec*.36+w*.50,0.,1.)); c*=.80+.36*lif; c*=1.-.42*gzn; c=mix(c,vec3(.10,.052,.03),dg*.62); c*=.84+.32*has(vec2(k,8.8)); c=mix(c,c*vec3(1.06,.98,.88),has(vec2(k,1.2)));
  float d=min(v,1.-v)*T; c*=mix(.16,1.,smoothstep(.002,.012,d)); c*=1.+.16*smoothstep(.04,.014,d)*smoothstep(.01,.016,d); cila=(.62+.5*lif)*(1.-.5*gzn)*smoothstep(.003,.02,d); return c; }
void main(){ vec3 top=vec3(0.); for(int s=0;s<4;s++){ vec2 f=gl_FragCoord.xy+vec2(s==0||s==3?-.25:.25,s<2?-.25:.25); vec2 px=vec2(f.x,boy.y-f.y); vec3 r=normalize(bakisT*vec3((px.x-merkez.x)/odak,-(px.y-merkez.y)/odak,-1.)); float t=-goz.y/r.y; vec3 p=goz+r*t; float cila; vec3 w=ahsap(p.xz*1.55+vec2(.4,.62),cila)*masa;
    vec2 a=p.xz-vec2(-.95,-.25); vec3 l=mix(vec3(.115,.140,.155),vec3(.050,.082,.130),sonuk)+vec3(1.,.86,.68)*.56*(1.-.93*sonuk)*exp(-dot(a,a)*.34);
    if(sonuk>0.){ vec2 h=vec2(p.x*.92+p.z*.30+.18,p.z*.92-p.x*.22); float y=.05; l+=vec3(.26,.47,.86)*.62*sonuk*(smoothstep(.98+y,.98-y,abs(h.x))*smoothstep(1.62+y,1.62-y,abs(h.y))*smoothstep(.035-y*.6,.035+y*.6,abs(h.x-.06))*smoothstep(.035-y*.6,.035+y*.6,abs(h.y+.42))); } // ay, pencerenin çıtalarıyla masaya düşer
    vec2 b=p.xz-mum.xz; float B=dot(b,b); l+=vec3(1.,.60,.30)*(1.-sonuk)*.62/(1.+5.*B); vec3 c=w*l; c+=vec3(1.,.60,.28)*exp(-dot(b*vec2(2.6,1.1)-vec2(0.,.35),b*vec2(2.6,1.1)-vec2(0.,.35))*1.7)*cila*.10*(1.-sonuk); float gm=smoothstep(.23,.14,length(b-vec2(.03,.02))); c*=1.-.72*gm; top+=c; } o=vec4(top*.25+(has(gl_FragCoord.xy)-.5)/255.,1.); }`;
  /* Her karede: masa, kitabın gölgesi, mumun alevi ve titremesi */
  const FON_FS = ORTAK + `
in vec2 V; out vec4 o; uniform sampler2D fon; uniform vec2 boy, merkez; uniform vec3 goz, mum, isik; uniform mat3 bakisT; uniform float odak, parlak, t, sol, sag, yuk, yukSol; uniform vec4 alev; uniform float sonuk; uniform sampler2D fon2;
float golge(vec2 p,vec2 a,vec2 b,float h){ if(h<=.001)return 0.; vec2 m=(a+b)*.5, y=(b-a)*.5; vec2 k=-isik.xz/isik.y*h; vec2 q=p-m-k*.8; float r=.03+h*.55; vec2 d=abs(q)-y+r*.3; float u=length(max(d,0.))+min(max(d.x,d.y),0.); vec2 e=abs(p-m)-y; float v=length(max(e,0.))+min(max(e.x,e.y),0.); return max(.62*smoothstep(r,-r,u),.74*smoothstep(.055,-.02,v)); }
void main(){ vec2 px=vec2(gl_FragCoord.x,boy.y-gl_FragCoord.y); vec3 c=texture(fon,gl_FragCoord.xy/boy).rgb; if(sonuk>.001)c=mix(c,texture(fon2,gl_FragCoord.xy/boy).rgb,sonuk); vec3 r=normalize(bakisT*vec3((px.x-merkez.x)/odak,-(px.y-merkez.y)/odak,-1.)); vec3 p=goz-r*goz.y/r.y; vec2 b=p.xz-mum.xz; c*=1.+(alev.w-.92)*(1.-sonuk)*1.3/(1.+4.*dot(b,b));
  c*=1.-max(golge(p.xz,vec2(sag-1.04,-.70),vec2(sag,.70),yuk),golge(p.xz,vec2(sol,-.70),vec2(sol+1.04,.70),yukSol));
  o=vec4(c*parlak,1.); }`;
  /* Son: sahnenin hafif loşluğu, yakın bakışta arka yumuşar */
  const SON_FS = ORTAK + `
in vec2 V; out vec4 o; uniform sampler2D arka; uniform vec2 boy; uniform float bula, los, ust, alt; void main(){ vec2 uv=gl_FragCoord.xy/boy; vec3 c=textureLod(arka,uv,0.).rgb; if(bula>.01){ vec3 s=vec3(0.); float d=has(gl_FragCoord.xy)*6.28; for(int i=0;i<12;i++){ float a=float(i)*2.399+d*.2, r=sqrt((float(i)+.5)/12.); s+=textureLod(arka,uv+vec2(cos(a),sin(a))*r*.022*bula*vec2(1.,boy.x/boy.y),2.6*bula).rgb; } c=mix(c,s/12.,min(1.,bula*1.4)); }
  float y=boy.y-gl_FragCoord.y; c*=mix(.42,1.,smoothstep(0.,ust*1.15,y)); c*=mix(.46,1.,smoothstep(boy.y,boy.y-alt*1.25,y)); vec2 k=uv-.5; c*=1.-.30*smoothstep(.34,.76,length(k*vec2(1.05,.8))); c*=los; o=vec4(c+(has(gl_FragCoord.xy*1.3)-.5)/255.,1.); }`;

  const EL = () => g.EL_YAZISI || { aile: 'Patrick Hand', agirlik: 400 };
  const elFont = (p) => `${EL().agirlik} ${p}px "${EL().aile}", cursive`;
  const tohum = (id) => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 9973 + 3; };
  const bezi = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const satirla = (x, metin, en) => { const l = []; for (const p of metin.split('\n')) { let s = ''; for (let k of p.split(/(?<= )/)) { while (x.measureText(k.trimEnd()).width > en) { const h = [...k]; let n = h.length - 1; while (n > 1 && x.measureText(h.slice(0, n).join('')).width > en) n--; if (n < 1) break; if (s) { l.push(s); s = ''; } l.push(h.slice(0, n).join('')); k = h.slice(n).join(''); } if (s && x.measureText((s + k).trimEnd()).width > en) { l.push(s); s = k; } else s += k; } l.push(s); } return l.map((v) => v.trimEnd()); };

  /* Bantlar: yarı saydam washi, elle koparılmış uçlar */
  const BANT = [['#d9bf7d', '#b99a58', 0], ['#a9c4bd', '#6f9a92', 1], ['#d9a79c', '#b97f73', 2], ['#bdb4d6', '#9086b4', 3], ['#e0b877', '#b98a45', 1]];
  function bantCiz(no, s, en = 420, boy = 104) {
    const [c, x] = bezi(en, boy), [a, b, tip] = BANT[no % BANT.length], r = F.zar(s * 13 + 5); x.beginPath(); const D = 9; let k = [];
    for (let i = 0; i <= D; i++) k.push([4 + (i % 2 ? 13 : 0) * (0.5 + r()) + r() * 6, i / D * boy]); for (let i = D; i >= 0; i--) k.push([en - 4 - (i % 2 ? 13 : 0) * (0.5 + r()) - r() * 6, i / D * boy]); k.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.save(); x.clip();
    x.globalAlpha = 0.80; x.fillStyle = a; x.fillRect(0, 0, en, boy); x.globalAlpha = 0.34; x.fillStyle = b; x.strokeStyle = b;
    if (tip === 1) for (let i = -boy; i < en; i += 26) { x.beginPath(); x.moveTo(i, boy); x.lineTo(i + boy, 0); x.lineTo(i + boy + 9, 0); x.lineTo(i + 9, boy); x.fill(); } else if (tip === 2) for (let i = 14; i < boy; i += 25) x.fillRect(0, i, en, 5); else if (tip === 3) for (let i = 0; i < en; i += 30) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i + (j % 2) * 15, 14 + j * 26, 5, 0, 7); x.fill(); }
    x.globalAlpha = 1; for (let i = 0; i < 420; i++) { x.strokeStyle = r() > 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(90,64,34,.09)'; x.lineWidth = 0.7 + r(); const X = r() * en, Y = r() * boy, A = r() * 6.28, L = 6 + r() * 22; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(A) * L, Y + Math.sin(A) * L); x.stroke(); }
    for (let i = 0; i < 5; i++) { const X = r() * en, w = 10 + r() * 30, q = x.createLinearGradient(X, 0, X + w, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, `rgba(255,255,255,${0.10 + r() * 0.10})`); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(X, 0, w, boy); }
    x.restore(); return c;
  }
  /** Bir anının sayfadaki düzeni: fotoğrafın yeri ve eğimi, bantlar, yazının boyu. Numarası hep aynı olduğu için her açılışta aynı durur. */
  function duzen(d) {
    const r = F.zar(tohum(d.id)), [W, H] = DOKU, [, x] = bezi(4, 4); const kare = d.foto || d.pul, boylar = kare ? [[656, 62], [616, 58], [560, 54], [500, 50], [450, 46], [410, 40]] : [[0, 104], [0, 84], [0, 70], [0, 58], [0, 50]]; let foto, punto, satir;
    const en = kare ? 800 : 640; for (const [f, p] of boylar) { foto = f; punto = p; x.font = elFont(p); satir = satirla(x, d.metin, en); if (satir.length * p * 1.16 <= (kare ? H - 250 - NOTPAY - f : p > 80 ? 3.3 * p : 520)) break; }
    const yaziBoy = satir.length * punto * 1.16, egik = (r() - 0.5) * 0.085 || 0.02; let w, h, ust;
    if (kare) { w = h = foto; const tum = foto + 62 + yaziBoy + 20 + 48; ust = Math.max(112, (H - 60 - NOTPAY - tum) * 0.50); } else { w = 760; h = Math.max(400, yaziBoy + 170); ust = Math.max(118, (H - h - 170 - NOTPAY) * 0.50); }
    const cx = W / 2 + 14 + (r() - 0.5) * 26, cy = ust + h / 2, bantlar = []; const no = Math.floor(r() * 5);
    if (d.pul) /* pul kendinden yapışkanlıdır */; else if (r() > 0.45) for (const y of [-1, 1]) bantlar.push({ no: no + (r() > 0.6 ? 1 : 0), s: tohum(d.id) + y, x: y * (w / 2 - 22), y: -h / 2 + 18, aci: y * (0.72 + (r() - 0.5) * 0.24), en: 196 + r() * 46 }); else { bantlar.push({ no, s: tohum(d.id), x: (r() - 0.5) * w * 0.16, y: -h / 2 - 2, aci: (r() - 0.5) * 0.16, en: 236 + r() * 60 }); if (r() > 0.35) bantlar.push({ no: no + 2, s: tohum(d.id) + 5, x: (r() - 0.5) * w * 0.2, y: h / 2 + 2, aci: (r() - 0.5) * 0.14, en: 210 + r() * 40 }); }
    return { cx, cy, w, h, egik, bantlar, punto, satir, yaziUst: ust + h + (kare ? 62 : 58), notUst: ust + h + (kare ? 62 + yaziBoy + 14 : 58) + 46 + ((d.kimin?.length ?? 0) > 26 ? 66 : 30), foto: d.pul ? 0 : foto };
  }
  /** Fotoğrafın altındaki notların yeri. Her notun payı ayrıdır: ikinci not gelince ilkinin boyu değişmez. Kendi notu yoksa oraya davet yazılır */
  function notDuzen(d, z, ben) {
    const [W, H] = DOKU, [, x] = bezi(4, 4), l = d.notlar ?? [], pay = (H - 34 - z.notUst) / 2 - 8; let y = z.notUst, tasti = false;
    const notlar = l.map((n, i) => { let k; for (const p of [62, 58, 54, 50, 47, 44, 41, 38, 35, 32, 29]) {
      const L = p * 1.16, ip = p * 0.86, dar = i > 0 ? 100 : 0, en = 820 - dar; x.font = Not.el(p); const s = satirla(x, n.metin.trim(), en).map((v) => v.trimEnd()), w = s.map((v) => x.measureText(v).width); x.font = Not.el(ip); const iw = x.measureText(n.ad).width, yan = w.at(-1) + 34 + iw <= en, bw = Math.max(...w, yan ? w.at(-1) + 34 + iw : iw), bx = (W - bw - dar * 0.9) / 2, iy = y + L * (s.length - (yan ? 0.2 : -0.68)), aci = Not.egim(iw, ip), son = iy + ip * 0.46 + iw * 0.4 * Math.sin(aci);
      k = { not: n, satirlar: s.map((v, i) => ({ s: v, x: bx, y: y + L * (i + 0.8), p })), imza: { s: n.ad, x: yan ? bx + w.at(-1) + 34 : bx + bw - iw, y: iy, p: ip, en: iw, aci }, kutu: [Math.max(0, bx - 26), y - p * 0.14, Math.min(W, bx + bw + 40), son + 8] }; if (son - y <= pay) break; if (p === 29) tasti = true; } y = k.kutu[3] + 10; return k; });
    let davet = null; if (ben && !l.some((n) => n.kim === ben)) { const boy = Math.min(132, (H - 40 - y) * (l.length ? 0.92 : 0.80)), p = Math.min(56, boy * 0.46); x.font = elFont(p); const s = l.length ? 'Sen de bir not yaz' : 'Buraya bir not yaz', w = x.measureText(s).width, ik = p * 1.25, en2 = w + ik + 120, x0 = (W - en2) / 2; davet = { s, x: x0 + 56 + ik, y: y + 8 + boy * 0.5 + p * 0.32, p, en: w, ik, kagit: [x0, y + 8, en2, boy], kutu: [0, y - 14, W, H] }; }
    return { notlar, davet, tasti };
  }
  const MUREKKEP = { gece: '#1d2c62', gul: '#8c1f4b' };
  const TON = ['#eadfc8', '#e3bfb6', '#e6e0d3', '#e8cb9c', '#c8c4dd', '#c2d8d3'];
  /** Fotoğraf baskısı ya da (fotoğraf yoksa) dileğin kendi kâğıdı. Kenarlarda bantlar için pay bırakılır */
  const PAY = 90;
  function esyaCiz(d, z, resim, bantli) {
    const o = Math.min(2.2, 1500 / Math.max(z.w + PAY * 2, z.h + PAY * 2)), [c, x] = bezi(Math.round((z.w + PAY * 2) * o), Math.round((z.h + PAY * 2) * o)); x.scale(o, o); x.translate(PAY, PAY); const r = F.zar(tohum(d.id) + 1);
    if (d.pul) { g.Pul.ciz(x, z.w, resim, g.Pul.adi(d.pul)); if (bantli && d.gun) g.Pul.damgaCiz(x, z.w, d.gun, tohum(d.id)); }
    else if (d.foto) { x.fillStyle = '#efe9dc'; x.fillRect(0, 0, z.w, z.h); const k = z.w * 0.036; if (resim) { const s = Math.min(resim.width, resim.height); x.imageSmoothingQuality = 'high'; x.drawImage(resim, (resim.width - s) / 2, (resim.height - s) / 2, s, s, k, k, z.w - 2 * k, z.h - 2 * k); } else { x.fillStyle = '#b9ac95'; x.fillRect(k, k, z.w - 2 * k, z.h - 2 * k); } x.strokeStyle = 'rgba(60,44,26,.28)'; x.lineWidth = 1.5; x.strokeRect(k, k, z.w - 2 * k, z.h - 2 * k); x.strokeStyle = 'rgba(80,60,36,.35)'; x.strokeRect(0.7, 0.7, z.w - 1.4, z.h - 1.4); }
    else { x.fillStyle = TON[d.ton ?? 0]; x.fillRect(0, 0, z.w, z.h); for (let i = 0; i < 700; i++) { x.strokeStyle = r() > 0.5 ? 'rgba(96,70,38,.10)' : 'rgba(255,255,255,.16)'; x.lineWidth = 0.8; const X = r() * z.w, Y = r() * z.h, A = r() * 6.28, L = 4 + r() * 12; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(A) * L, Y + Math.sin(A) * L); x.stroke(); }
      for (const [dik, y] of [[1, 0.25], [1, 0.5], [0, 0.36], [0, 0.68]]) { const X = dik ? z.w * y : 0, Y = dik ? 0 : z.h * y, q = dik ? x.createLinearGradient(X - 7, 0, X + 7, 0) : x.createLinearGradient(0, Y - 7, 0, Y + 7); q.addColorStop(0, 'rgba(70,48,24,0)'); q.addColorStop(0.45, 'rgba(70,48,24,.20)'); q.addColorStop(0.55, 'rgba(255,255,255,.26)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(dik ? X - 7 : 0, dik ? 0 : Y - 7, dik ? 14 : z.w, dik ? z.h : 14); }
      x.fillStyle = '#33271d'; x.font = elFont(z.punto); const L = z.punto * 1.16, b = (z.h - z.satir.length * L) / 2; x.textAlign = z.satir.length < 4 ? 'center' : 'left'; z.satir.forEach((s, i) => x.fillText(s, z.satir.length < 4 ? z.w / 2 : 62, b + L * (i + 0.78))); }
    if (bantli) for (const b of z.bantlar) { x.save(); x.translate(z.w / 2 + b.x, z.h / 2 + b.y); x.rotate(b.aci); x.shadowColor = 'rgba(40,26,12,.35)'; x.shadowBlur = 5 * o; x.shadowOffsetY = 2 * o; x.drawImage(bantCiz(b.no, b.s), -b.en / 2, -30, b.en, 60); x.restore(); }
    return c;
  }
  /* Mum mührü: ikisi de notunu yazınca anı mühürlenir. Rengi kitabın sahibine göre, harfler çiftin baş harfleri */
  const MUHUR = [938, 1316, 57], muhurler = {};
  function muhurCiz(tur, harf) {
    const ad = tur + harf; if (muhurler[ad]) return muhurler[ad]; const N = 256, [c, x] = bezi(N, N), r = F.zar(29), [ac, or, ko] = tur === 'gul' ? ['#d9829a', '#a63f61', '#5e1631'] : ['#5a77c4', '#2b4189', '#111d4a'], R = 92, m = N / 2;
    const kenar = (k) => { x.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * 2 * PI, e = R * k + 6 * Math.sin(a * 3 + 1) + 4 * Math.sin(a * 5 + 2.4) + 2.4 * Math.sin(a * 9); x.lineTo(m + Math.cos(a) * e, m + Math.sin(a) * e); } x.closePath(); };
    x.save(); x.shadowColor = 'rgba(30,14,6,.55)'; x.shadowBlur = 12; x.shadowOffsetX = 5; x.shadowOffsetY = 8; x.fillStyle = or; kenar(1); x.fill(); x.restore(); kenar(1); let q = x.createLinearGradient(m - R, m - R, m + R, m + R); q.addColorStop(0, ac); q.addColorStop(0.42, or); q.addColorStop(1, ko); x.fillStyle = q; x.fill();
    q = x.createLinearGradient(m - 70, m - 70, m + 70, m + 70); q.addColorStop(0, ko); q.addColorStop(0.5, or); q.addColorStop(1, ac); x.fillStyle = q; x.beginPath(); x.arc(m, m, 71, 0, 7); x.fill(); q = x.createRadialGradient(m - 14, m - 16, 8, m, m, 68); q.addColorStop(0, or); q.addColorStop(1, tur === 'gul' ? '#8f3151' : '#223474'); x.fillStyle = q; x.beginPath(); x.arc(m, m, 66, 0, 7); x.fill();
    // kabartma: ışık sol üstten
    const kab = (f) => { for (const [o, s] of [[2.2, ko], [-1.8, ac], [0, tur === 'gul' ? '#bd5677' : '#3d56a6']]) { x.save(); x.translate(o, o); x.fillStyle = x.strokeStyle = s; f(); x.restore(); } }; kab(() => { x.lineWidth = 2.6; x.beginPath(); x.arc(m, m, 57, 0, 7); x.stroke(); for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI; x.beginPath(); x.arc(m + Math.cos(a) * 62, m + Math.sin(a) * 62, 1.6, 0, 7); x.fill(); } });
    kab(() => { x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = elFont(58); x.fillText(harf[0], m - 25, m + 24); x.fillText(harf[1], m + 25, m + 24); x.save(); x.translate(m, m - 24); x.scale(0.85, 0.85); x.beginPath(); x.moveTo(0, 12); x.bezierCurveTo(-19, 0, -11, -14, 0, -4); x.bezierCurveTo(11, -14, 19, 0, 0, 12); x.fill(); x.restore(); });
    x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.05})`; x.beginPath(); x.arc(r() * N, r() * N, r() * 9, 0, 7); x.fill(); } return (muhurler[ad] = c);
  }
  const KOSE = [946, 80]; // köşedeki küçük motif
  let kagitTaban;
  function kagit() { // krem, kalın, lifli sayfa; bir kez çizilir
    if (kagitTaban) return kagitTaban; const [W, H] = DOKU, [c, x] = bezi(W, H), r = F.zar(19); x.fillStyle = '#e8dcc1'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { const X = r() * W, Y = r() * H, R = 90 + r() * 260, q = x.createRadialGradient(X, Y, 0, X, Y, R); q.addColorStop(0, r() > 0.5 ? 'rgba(255,250,232,.16)' : 'rgba(150,116,66,.05)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(X - R, Y - R, R * 2, R * 2); }
    for (let i = 0; i < 1500; i++) { x.strokeStyle = r() > 0.55 ? `rgba(120,88,46,${0.05 + r() * 0.10})` : 'rgba(255,252,240,.22)'; x.lineWidth = 0.7 + r() * 0.9; const X = r() * W, Y = r() * H, A = r() * 6.28, L = 6 + r() * 26; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(A) * L * 0.5, Y + Math.sin(A) * L * 0.5, X + Math.cos(A + 0.6) * L, Y + Math.sin(A + 0.6) * L); x.stroke(); }
    return (kagitTaban = c);
  }
  /** Not yazılacak yer: fotoğrafın altına iliştirilmiş küçük boş kâğıt, üstünde tüy ve davet */
  function davetCiz(x, v, renk, id) {
    const [X, Y, w, h] = v.kagit; x.save(); x.translate(X + w / 2, Y + h / 2); x.rotate(tohum(id) % 2 ? 0.012 : -0.012); x.translate(-w / 2, -h / 2); x.globalAlpha = 1;
    x.save(); x.shadowColor = 'rgba(46,28,10,.34)'; x.shadowBlur = 16; x.shadowOffsetY = 8; x.shadowOffsetX = 4; x.fillStyle = '#fbf3df'; x.beginPath(); x.roundRect(0, 0, w, h, 5); x.fill(); x.restore();
    const g2 = x.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(255,255,255,.45)'); g2.addColorStop(1, 'rgba(150,112,60,.13)'); x.fillStyle = g2; x.fillRect(0, 0, w, h);
    x.strokeStyle = renk; x.lineCap = x.lineJoin = 'round'; x.globalAlpha = 0.34; x.lineWidth = 2.4; x.setLineDash([2, 10]); x.beginPath(); x.moveTo(54, v.y - Y + v.p * 0.34); x.lineTo(w - 54, v.y - Y + v.p * 0.34); x.stroke(); x.setLineDash([]);
    x.globalAlpha = 0.94; x.fillStyle = renk; x.font = elFont(v.p); x.textAlign = 'left'; x.fillText(v.s, v.x - X, v.y - Y);
    // tüy: düğmedekiyle aynı çizim
    const k = v.p * 1.02 / 24; x.translate(50, v.y - Y - v.p * 0.80); x.scale(k, k); x.lineWidth = 1.9; x.stroke(new Path2D('M4 20.5c2.2-6.8 6.200-12.900 15.800-16.800 1 6.900-3.400 12.300-11 12.700M4 20.500l1.900-4.200M8.300 13.900l5.600-4.600')); x.restore();
  }
  /* Boş sayfalar: kitap hiç bitmiş gibi durmaz, son anının ardında hep yeni yaprak vardır ve çevrilir. Her birinin kendi sözü, silik karesi
   * ve karenin içinde kurşun kalemle çizilmiş küçük bir resmi olur; en sonda kapanış sayfası. [söz, alt satır, çizim (24 birimlik)] */
  const ILKBOS = ['Gerçek olan ilk dileğiniz bu sayfaya yapışacak.', 'Altına ikiniz de birer not yazarsınız.'], SIRADAKI = ['Sıradaki anınızın yeri burası.', 'Altına ikiniz de birer not yazarsınız.'], EKLE = 'Dokun, bir fotoğraf ya da pul yapıştır.';
  const BOSLAR = [
    [null, null, 'M4 8.5h3.2l1.400-2.300h6.800l1.400 2.300H20a1 1 0 011 1v8.300a1 1 0 01-1 1H4a1 1 0 01-1-1V9.500a1 1 0 011-1zM12 10.200a3.400 3.400 0 100 6.800 3.400 3.400 0 000-6.800M17.700 11h.800'],
    ['Bir kahveye uzun uzun oturduğunuz gün buraya çok yakışır.', '', 'M5 10h11v4.500a4.500 4.500 0 01-4.500 4.500h-2A4.500 4.500 0 015 14.500zM16 11h1.500a2.300 2.300 0 010 4.600h-1.700M4 21h13.500M8.500 7.500c-1-1.200 1-2 0-3.500M12 7.500c-1-1.200 1-2 0-3.500'],
    ['Yolda çektiğiniz o kare var ya, yeri burası.', '', 'M3 19.500l6-9.500 3.500 5 2.500-3.500 6 8zM17.200 7.800a1.800 1.800 0 100-3.600 1.800 1.800 0 000 3.600M7.600 12.300l1.400 1 1.300-1.100'],
    ['Gülmekten bulanık çıkan fotoğrafı da saklayın.', '', 'M12 20.500a8.500 8.500 0 100-17 8.500 8.500 0 000 17M7.800 13.200c.700 3.500 7.700 3.500 8.400 0zM7.500 9.800c.600-.900 1.800-.900 2.400 0M14.100 9.800c.600-.900 1.800-.900 2.400 0'],
    ['Yağmura yakalandığınız günü unutmayın.', '', 'M3.500 12.500a8.500 8.500 0 0117 0c-1.400-1.300-3.100-1.300-4.300 0-1.200-1.300-3-1.300-4.200 0-1.200-1.300-3-1.300-4.200 0-1.200-1.300-2.900-1.300-4.300 0zM12 4V2.800M12 12.500v6a1.700 1.700 0 01-3.400 0'],
    ['Hiçbir şey yapmadığınız o güzel gün de anıdan sayılır.', '', 'M4.500 15.500V11a2 2 0 014 0v1.500h7V11a2 2 0 014 0v4.500a1.500 1.500 0 01-1.500 1.500H6a1.500 1.500 0 01-1.500-1.500zM6.500 9V7.500A1.500 1.500 0 018 6h8a1.500 1.500 0 011.500 1.500V9M7 17v1.800M17 17v1.800'],
    ['Buradan sonrasını daha yaşamadınız.', 'Yaşadıkça kitabınız kalınlaşacak.', null],
  ];
  /** Boş sayfadaki karenin yeri: anının yapışacağı kareyle aynı boyda */
  const bosKare = (b) => ({ cx: DOKU[0] / 2 + 14, cy: 432, w: 560, aci: [-0.028, 0.020, -0.014, 0.030, -0.022, 0.016][b] ?? 0 });
  function bosCiz(b, ilk, ekle) {
    const [W, H] = DOKU, [c, x] = bezi(W, H), [soz, alt, cizim] = b ? BOSLAR[b] : ekle ? [ilk ? 'İlk anınız bu sayfaya yapışacak.' : SIRADAKI[0], EKLE, BOSLAR[0][2]] : [...(ilk ? ILKBOS : SIRADAKI), BOSLAR[0][2]]; x.drawImage(kagit(), 0, 0); x.lineCap = x.lineJoin = 'round'; let y = 860;
    if (cizim) { const k = bosKare(b), h = k.w / 2; x.save(); x.translate(k.cx, k.cy); x.rotate(k.aci); x.fillStyle = 'rgba(255,252,240,.16)'; x.fillRect(-h, -h, k.w, k.w); x.strokeStyle = '#6b5334'; x.globalAlpha = 0.34; x.lineWidth = 4; x.setLineDash([18, 16]); x.strokeRect(-h, -h, k.w, k.w); x.setLineDash([]);
      // albüm köşeleri
      x.globalAlpha = 0.30; x.fillStyle = '#a98a5c'; for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * PI / 2); x.beginPath(); x.moveTo(-h - 9, -h - 9); x.lineTo(-h + 66, -h - 9); x.lineTo(-h - 9, -h + 66); x.closePath(); x.fill(); x.restore(); }
      x.globalAlpha = 0.30; x.scale(9.5, 9.5); x.translate(-12, -12); x.lineWidth = 0.62; x.stroke(new Path2D(cizim)); x.translate(0.14, 0.10); x.globalAlpha = 0.13; x.stroke(new Path2D(cizim)); x.restore(); }
    else { x.save(); x.translate(W / 2, 470); x.scale(1, 1); x.globalAlpha = 0.34; x.fillStyle = x.strokeStyle = '#6b4a28'; motifCiz(x, 0, 0, 13); x.restore(); y = 850; }
    x.fillStyle = '#33271d'; x.textAlign = 'center'; x.globalAlpha = 0.74; x.font = elFont(62); const l = satirla(x, soz, 700); l.forEach((s, i) => x.fillText(s, W / 2, y + i * 73)); if (alt) { x.globalAlpha = 0.64; x.font = elFont(46); satirla(x, alt, 720).forEach((s, i) => x.fillText(s, W / 2, y + l.length * 73 + 44 + i * 56)); }
    return c;
  }
  function sayfaCiz(d, z, resim, esyali, no, nd) {
    const [W, H] = DOKU, [c, x] = bezi(W, H); x.drawImage(kagit(), 0, 0); x.fillStyle = '#33271d'; x.textBaseline = 'alphabetic';
    const r = F.zar(tohum(d.id) + 2); x.save(); x.translate(z.cx, z.cy); x.rotate(z.egik);
    if (esyali && d.pul) { const e = esyaCiz(d, z, resim, true); for (const [b, y, a] of [[26, 11, 0.22], [6, 3, 0.34]]) { x.save(); x.shadowColor = `rgba(46,28,10,${a})`; x.shadowBlur = b; x.shadowOffsetY = y; x.shadowOffsetX = y * 0.7; x.translate(-z.w / 2, -z.h / 2); g.Pul.kenar(x, z.w); x.fillStyle = '#efe7d4'; x.fill(); x.restore(); } x.drawImage(e, -z.w / 2 - PAY, -z.h / 2 - PAY, z.w + PAY * 2, z.h + PAY * 2); }
    else if (esyali) { x.fillStyle = 'rgba(0,0,0,.01)'; for (const [b, y, a] of [[34, 15, 0.26], [9, 4, 0.34]]) { x.save(); x.shadowColor = `rgba(46,28,10,${a})`; x.shadowBlur = b; x.shadowOffsetY = y; x.shadowOffsetX = y * 0.7; x.fillStyle = '#d8ccb2'; x.fillRect(-z.w / 2 + 2, -z.h / 2 + 2, z.w - 4, z.h - 4); x.restore(); } const e = esyaCiz(d, z, resim, true); x.drawImage(e, -z.w / 2 - PAY, -z.h / 2 - PAY, z.w + PAY * 2, z.h + PAY * 2); }
    else { x.fillStyle = 'rgba(255,252,240,.20)'; x.fillRect(-z.w / 2, -z.h / 2, z.w, z.h); x.strokeStyle = 'rgba(110,82,44,.16)'; x.lineWidth = 3; x.strokeRect(-z.w / 2, -z.h / 2, z.w, z.h); }
    x.restore(); x.fillStyle = '#33271d'; x.save(); x.translate(W / 2, 0); x.rotate((r() - 0.5) * 0.012); let y = z.yaziUst;
    if (d.foto || d.pul) { x.font = elFont(z.punto); const L = z.punto * 1.16; x.textAlign = 'center'; z.satir.forEach((s, i) => x.fillText(s, 0, y + L * (i + 0.8))); y += L * z.satir.length + 14; }
    // kimin, ne zaman: tek satır, sığmazsa küçülür; çok uzun adda tarih kendi satırına iner
    x.textAlign = 'center'; x.globalAlpha = 0.68; const tek = `${d.kimin}, ${d.tarih}`; let p = 44; x.font = elFont(p); while (x.measureText(tek).width > 820 && p > 34) { p -= 2; x.font = elFont(p); } if (x.measureText(tek).width <= 820) x.fillText(tek, 0, y + 46); else { p = 40; x.font = elFont(p); while (x.measureText(d.kimin).width > 820 && p > 26) { p -= 2; x.font = elFont(p); } x.fillText(d.kimin, 0, y + 40); x.fillText(d.tarih, 0, y + 84); }
    x.restore();
    if (nd) { x.globalAlpha = 0.90; for (const n of nd.notlar) if (!n.not.yeni) Not.ciz(x, n, MUREKKEP[n.not.mur] ?? MUREKKEP.gece); if (nd.davet) davetCiz(x, nd.davet, MUREKKEP[nd.mur], d.id); }
    x.globalAlpha = 0.42; x.fillStyle = x.strokeStyle = '#6b4a28'; x.lineCap = x.lineJoin = 'round'; motifCiz(x, KOSE[0], KOSE[1], 2.8);
    if (nd?.muhur) { x.globalAlpha = 1; const [X, Y, R] = MUHUR; x.drawImage(muhurCiz(nd.mur, nd.harf), X - R * 1.39, Y - R * 1.39, R * 2.78, R * 2.78); return c; }
    x.fillStyle = '#33271d'; x.globalAlpha = 0.4; x.font = elFont(34); x.textAlign = 'right'; x.fillText(no, W - 62, H - 48); return c;
  }
  /** Damarlı yaprak: yarısı dolu, yarısı ince çizgi; yaldız baskıda ışığı iki türlü tutar */
  function yaprakciz(x, X, Y, aci, L, yan) {
    const e = L * 0.24, kenar = (k) => x.bezierCurveTo(L * 0.22, k * e * 1.35, L * 0.68, k * e * 1.15, L, 0);
    x.save(); x.translate(X, Y); x.rotate(aci); x.lineWidth = 3.4; x.beginPath(); x.moveTo(0, 0); kenar(yan); x.lineTo(0, 0); x.fill(); x.beginPath(); x.moveTo(0, 0); kenar(-yan); x.stroke();
    x.lineWidth = 2.6; for (const t of [0.34, 0.54, 0.72]) { x.beginPath(); x.moveTo(L * t, 0); x.lineTo(L * (t + 0.10), -yan * e * (0.92 - t * 0.62)); x.stroke(); } x.restore();
  }
  function cicekciz(x, X, Y, R, aci) {
    x.save(); x.translate(X, Y); x.rotate(aci); x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, R * 1.12, 0, 7); x.fill(); x.fillStyle = '#fff'; x.lineWidth = 3.6;
    for (let i = 0; i < 5; i++) { x.save(); x.rotate(i * PI * 0.4); x.beginPath(); x.moveTo(0, -R * 0.24); x.bezierCurveTo(-R * 0.62, -R * 0.50, -R * 0.50, -R * 1.06, -R * 0.07, -R * 0.95); x.lineTo(0, -R * 0.86); x.lineTo(R * 0.07, -R * 0.95); x.bezierCurveTo(R * 0.50, -R * 1.06, R * 0.62, -R * 0.50, 0, -R * 0.24); x.stroke(); x.lineWidth = 2.4; x.beginPath(); x.moveTo(0, -R * 0.36); x.lineTo(0, -R * 0.62); x.stroke(); x.lineWidth = 3.6; x.restore(); }
    x.beginPath(); x.arc(0, 0, R * 0.17, 0, 7); x.fill(); x.restore();
  }
  /** Kapak motifi: altta birbirine dolanan iki çiçekli dal yukarıda kalp olup buluşur */
  function motifCiz(x, ox, oy, o) {
    const kalp = (t) => { const a = t * PI; return [15.6 * Math.sin(a) ** 3 * o * 1.04, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * o]; }; // t: 0 üst çukur, 1 alt uç
    x.save(); x.translate(ox, oy);
    for (const k of [-1, 1]) {
      x.save(); x.scale(k, 1); const nk = []; for (let i = 0; i <= 90; i++) nk.push(kalp(0.985 - i / 90 * 0.90));
      // Sap: öteki yandan gelir, altta karşı dala dolanır
      const uc = nk[0]; x.lineWidth = 6; x.beginPath(); x.moveTo(-o * 4.3, uc[1] + o * 6.6); x.bezierCurveTo(-o * 3.4, uc[1] + o * 4.6, -o * 0.5, uc[1] + o * 3.4, o * 0.75, uc[1] + o * 1.9); x.bezierCurveTo(o * 1.5, uc[1] + o * 0.8, -o * 0.4, uc[1] + o * 0.2, ...nk[3]); for (const n of nk.slice(4)) x.lineTo(...n); x.stroke();
      // Dalın ucu kalbin çukurunda içe kıvrılır
      const s = nk[90]; x.lineWidth = 4.4; x.beginPath(); x.moveTo(...s); x.bezierCurveTo(s[0] - o * 0.3, s[1] + o * 1.6, s[0] + o * 1.5, s[1] + o * 2.6, s[0] + o * 1.9, s[1] + o * 1.5); x.stroke();
      const yon = (i) => { const a = nk[Math.max(0, i - 2)], b = nk[Math.min(90, i + 2)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
      [[8, 1, 3.6], [13, -1, 3.7], [19, 1, 4.9], [25, -1, 4.6], [30, 1, 4.6], [44, -1, 4.3], [48, 1, 4.9], [53, -1, 4.2], [57, 1, 4.8], [63, -1, 3.8], [66, 1, 4.2], [82, -1, 3.0]].forEach(([i, y, L]) => yaprakciz(x, ...nk[i], yon(i) + y * 0.80, L * o, y));
      // Tomurcuklar
      [[33, -1, 3.6], [80, 1, 1.9]].forEach(([i, y, L]) => { const a = yon(i) + y * 0.62, [X, Y] = nk[i], bx = X + Math.cos(a) * L * o, by = Y + Math.sin(a) * L * o; x.lineWidth = 3.4; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(a - y * 0.5) * L * o * 0.6, Y + Math.sin(a - y * 0.5) * L * o * 0.6, bx, by); x.stroke(); x.beginPath(); x.arc(bx, by, o * 0.42, 0, 7); x.fill(); });
      yaprakciz(x, -o * 2.2, uc[1] + o * 4.55, 3.2, o * 2.9, -1);
      cicekciz(x, ...nk[38], o * 2.7, 0.3); cicekciz(x, ...nk[74], o * 2.0, -0.5); x.restore();
    }
    x.beginPath(); x.moveTo(0, o * 3.0); x.bezierCurveTo(-o * 4.6, -o * 0.1, -o * 2.8, -o * 3.2, 0, -o * 0.9); x.bezierCurveTo(o * 2.8, -o * 3.2, o * 4.6, -o * 0.1, 0, o * 3.0); x.fill(); x.restore();
  }
  /** Kapağın yaldız kalıbı: dallı kalp, adlar, yıl; istenirse tek ince çizgi */
  /** Krem çerçeve (kalıbın yeşil kanalı). ince: dantel yerine tek sıra nakış */
  function cerceveCiz(x, ince) {
    x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = x.fillStyle = '#0f0'; x.lineCap = x.lineJoin = 'round'; const L = 128, S = 1000, U = 36, A = 1356, W = S - L, H = A - U;
    const kenarlar = [[L, U, 1, 0, W], [S, U, 0, 1, H], [S, A, -1, 0, W], [L, A, 0, -1, H]]; // başlangıç, yön; içeri doğru normal = (-dy, dx)
    const N = (k) => { const [ox, oy, dx, dy] = k; return (t, n) => [ox + dx * t - dy * n, oy + dy * t + dx * n]; }, cz = (f, w) => { x.lineWidth = w; x.beginPath(); f(); x.stroke(); }, yay = (P, t, n, r1, r2, a0 = 0, a1 = Math.PI) => { for (let i = 0; i <= 18; i++) { const a = a0 + (a1 - a0) * i / 18; x[i ? 'lineTo' : 'moveTo'](...P(t - Math.cos(a) * r1, n + Math.sin(a) * r2)); } }, nk = (P, t, n, r) => { x.beginPath(); x.arc(...P(t, n), r, 0, 7); x.fill(); }, hal = (P, t, n, r, w) => { x.lineWidth = w; x.beginPath(); x.arc(...P(t, n), r, 0, 7); x.stroke(); };
    const KO = ince ? 0 : 62;
    for (const k of kenarlar) { const P = N(k), en = k[4], ic = en - KO * 2, n = Math.round(ic / (ince ? 30 : 58)), b = ic / n;
      if (ince) { cz(() => { x.moveTo(...P(26, 30)); x.lineTo(...P(en - 26, 30)); }, 3.4); for (let i = 1; i < n; i++) { const t = b * i; if (t < 60 || t > en - 60) continue; for (const s of [-1, 1]) { x.save(); const [X, Y] = P(t + s * 5, 30 + s * 7); x.translate(X, Y); x.rotate(Math.atan2(k[3], k[2]) + s * 0.75); x.beginPath(); x.ellipse(0, 0, 8.4, 3.3, 0, 0, 7); x.fill(); x.restore(); } } continue; }
      cz(() => { x.moveTo(...P(4, 6)); x.lineTo(...P(en - 4, 6)); }, 6); cz(() => { x.moveTo(...P(KO * 0.4, 18)); x.lineTo(...P(en - KO * 0.4, 18)); }, 3); for (let t = 10; t < en - 6; t += 12) cz(() => { x.moveTo(...P(t, 6)); x.lineTo(...P(t + 6, 18)); x.lineTo(...P(t + 12, 6)); }, 2.2);
      for (let i = 0; i < n; i++) { const t = KO + b * (i + 0.5); cz(() => yay(P, t, 18, b * 0.49, 44), 5); cz(() => yay(P, t, 18, b * 0.33, 29), 2.8); for (let j = 1; j < 6; j++) { const a = Math.PI * j / 6; cz(() => { x.moveTo(...P(t - Math.cos(a) * 9, 18 + Math.sin(a) * 9)); x.lineTo(...P(t - Math.cos(a) * b * 0.33, 18 + Math.sin(a) * 29)); }, 2.4); } for (let j = 0; j < 7; j++) { const a = Math.PI * (j + 0.5) / 7; hal(P, t - Math.cos(a) * b * 0.41, 18 + Math.sin(a) * 37, 2.6, 2); } nk(P, t, 22, 6); for (let j = 1; j < 6; j++) { const a = Math.PI * j / 6; nk(P, t - Math.cos(a) * b * 0.53, 18 + Math.sin(a) * 49, 3); } nk(P, KO + b * i, 32, 3.6); }
    }
    for (const [cx, cy, sx, sy] of [[L, U, 1, 1], [S, U, -1, 1], [S, A, -1, -1], [L, A, 1, -1]]) { const X = (u) => cx + sx * u, Y = (v) => cy + sy * v;
      if (ince) { cz(() => { x.moveTo(X(26), Y(64)); x.quadraticCurveTo(X(28), Y(30), X(64), Y(30)); }, 3.4); const m = [X(42), Y(42)]; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.3; x.beginPath(); x.ellipse(m[0] + Math.cos(a) * 9, m[1] + Math.sin(a) * 9, 7.6, 5, a, 0, 7); x.fill(); } continue; }
      // köşede yelpaze gül
      const m = [X(40), Y(40)]; for (const [r, w, d] of [[41, 5, 0], [30, 2.6, 0], [10, 3, 0]]) cz(() => x.arc(m[0], m[1], r, 0, 7), w); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; x.lineWidth = 3; x.beginPath(); x.ellipse(m[0] + Math.cos(a) * 20, m[1] + Math.sin(a) * 20, 9.5, 5.6, a, 0, 7); x.stroke(); } for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * 6.283; x.lineWidth = 2; x.beginPath(); x.arc(m[0] + Math.cos(a) * 35.5, m[1] + Math.sin(a) * 35.5, 2.5, 0, 7); x.stroke(); x.beginPath(); x.arc(m[0] + Math.cos(a) * 46, m[1] + Math.sin(a) * 46, 3, 0, 7); x.fill(); } x.beginPath(); x.arc(m[0], m[1], 5.5, 0, 7); x.fill(); }
    x.restore();
  }
  /** "ile"nin iki yanındaki dallar; k: ölçek */
  function dalCiz(x, ort, Y, k) {
    x.save(); x.lineWidth = Math.max(2.6, 4 * k); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(ort + s * 70 * k, Y); x.quadraticCurveTo(ort + s * 130 * k, Y - 10 * k, ort + s * 190 * k, Y); x.stroke(); x.save(); x.translate(ort, 0); x.scale(s, 1); yaprakciz(x, 118 * k, Y - 6 * k, -0.62, 40 * k, -1); yaprakciz(x, 146 * k, Y - 5 * k, 0.62, 36 * k, 1); yaprakciz(x, 190 * k, Y, 0.1, 34 * k, 1); x.restore(); } x.restore();
  }
  /** Kapağa yazılacak ad: boşluklar toplanır, baştan sona küçük ya da büyük yazılmışsa baş harfler büyür. İçinde "I" olan, başka
   *  Türkçe harfi olmayan büyük yazı olduğu gibi kalır: ı mı i mi olduğu bilinemez, yanlış harf yazmaktansa kişinin yazdığı durur. */
  function isimTemiz(s) {
    s = String(s ?? '').normalize('NFC').replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u0000-\u001f]/gu, '').replace(/\s+/g, ' ').trim(); const k = s.toLocaleLowerCase('tr'), b = s.toLocaleUpperCase('tr');
    if (s === k || (s === b && [...s].length > 1 && (!/I/.test(s) || /[İŞĞÇÖÜ]/.test(s)))) return k.replace(/(^|[\s\-'’])(\p{L})/gu, (_, o, h) => o + h.toLocaleUpperCase('tr')); return s;
  }
  /** İki adı kapağa yerleştirir. Harfler hiç sıkışmaz, uzamaz: iki ad hep aynı boydadır ve birlikte küçülür. Uzun ad ancak boşluğundan,
   *  belirgin yer kazandırıyorsa iki satıra iner. engel: [x, y, yarıçap] daireleri, adlar bunlara pay kadar uzak durur.
   *  oyna: yer açmak için bütün öbeğin kayabileceği adımlar. orta: ilk adın büyük harf tepesiyle son adın tabanı arasının ortası. */
  function isimDuzeni(x, adlar, { font, ort, en, orta, boy, buyuk, engel = [], pay = 24, oyna = [0] }) {
    const ad = adlar.map(isimTemiz).filter(Boolean), olc = (s) => { x.font = font(200); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const m = x.measureText(s); return { s, sol: m.actualBoundingBoxLeft / 200, sag: m.actualBoundingBoxRight / 200, ust: m.actualBoundingBoxAscent / 200, alt: m.actualBoundingBoxDescent / 200 }; };
    const bas = olc('H').ust, ile = olc('ile'), bol = (s) => { const l = [[s]], k = s.split(' '); for (let i = 1; i < k.length; i++) l.push([k.slice(0, i).join(' '), k.slice(i).join(' ')]); return l.map((q) => q.map(olc)); };
    const kur = (parca, P, kd = 0) => { const Q = Math.max(P * 0.466, Math.min(P * 0.85, 42)), l = []; let y = 0; parca.forEach((sat, i) => {
        if (i) { const o = l.at(-1), yi = y + Math.max(0.60 * P, o.alt * P + 0.13 * P + ile.ust * Q); l.push({ ...ile, p: Q, y: yi, ara: true }); y = yi + Math.max(0.935 * P, ile.alt * Q + 0.13 * P + sat[0].ust * P); }
        sat.forEach((t, j) => { if (j) y += Math.max(0.98 * P, (l.at(-1).alt + 0.08 + t.ust) * P); l.push({ ...t, p: P, y }); }); });
      const tepe = -bas * P, kay = orta + kd - (tepe + y) / 2; for (const t of l) { t.y += kay; const w = (t.sol + t.sag) * t.p; t.x = ort - w / 2 + t.sol * t.p; t.k = [ort - w / 2, t.y - t.ust * t.p, ort + w / 2, t.y + t.alt * t.p]; } return { P, l, h: l.at(-1).k[3] - l[0].k[1] }; };
    const sigar = ({ l, h }) => h <= boy && l.every(({ k }) => k[2] - k[0] <= en && engel.every(([X, Y, R]) => Math.hypot(X - sinir(X, k[0], k[2]), Y - sinir(Y, k[1], k[3])) >= R + pay));
    const enBuyuk = (parca, kd) => { let a = 12, b = buyuk, d = kur(parca, b, kd); if (sigar(d)) return d; while (b - a > 0.5) { const m = (a + b) / 2; if (sigar(kur(parca, m, kd))) a = m; else b = m; } return kur(parca, a, kd); };
    let son = null; if (ad.length) { const [A, B = [null]] = ad.map(bol); for (const a of A) for (const b of B) for (const kd of oyna) { const d = enBuyuk(b ? [a, b] : [a], kd), n = a.length + (b?.length ?? 0) - ad.length; d.puan = d.P * 0.80 ** n * (1 - Math.abs(kd) * 0.002); if (!son || d.puan > son.puan) son = d; } }
    return { ...son, ciz(x) { if (!son) return; x.save(); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; for (const t of son.l) { x.font = font(t.p); x.fillText(t.s, t.x, t.y); } const i = son.l.find((t) => t.ara), k = sinir(son.P / 146, 0.62, 1); if (i) dalCiz(x, ort, i.y - 0.27 * i.p, k); else { const Y = son.l.at(-1).k[3] + 0.36 * son.P + 14; dalCiz(x, ort, Y, k); x.translate(ort, Y - 10 * k); x.scale(k * 1.5, k * 1.5); x.beginPath(); x.moveTo(0, 14); x.bezierCurveTo(-22, 0, -13, -16, 0, -5); x.bezierCurveTo(13, -16, 22, 0, 0, 14); x.fill(); } x.restore(); } };
  }
  function kalipCiz(adlar, yil, cizgi) {
    const [c, x] = bezi(1024, 1392); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1392); if (cizgi > 2) cerceveCiz(x, cizgi === 4); x.globalCompositeOperation = 'lighter'; x.strokeStyle = x.fillStyle = '#f00'; x.lineCap = x.lineJoin = 'round'; const sol = 150, sag = 960, ust = 66, alt = 1326, ort = (sol + sag) / 2;
    if (cizgi === 2) { x.lineWidth = 4; x.beginPath(); x.moveTo(184, 66); x.lineTo(892, 66); x.lineTo(960, 134); x.lineTo(960, 1258); x.lineTo(892, 1326); x.lineTo(184, 1326); x.closePath(); x.stroke(); } // çerçeve deri köşelerin çevresinden dolanır
    else if (cizgi === 1) { x.lineWidth = 3.5; x.beginPath(); x.roundRect(sol, ust, sag - sol, alt - ust, 20); x.stroke(); }
    motifCiz(x, ort, 340, 14.6);
    isimDuzeni(x, adlar, { font: elFont, ort, en: 700, orta: 887, boy: 470, buyuk: 146 }).ciz(x);
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; let p = 66; do { x.font = elFont(p); p -= 4; } while (x.measureText(String(yil)).width > 700 && p > 30); x.fillText(String(yil), ort, 1228); return c;
  }

  /** Kenarı yuvarlak kutu: küpün noktaları iç kutuya çekilir, yarıçap kadar dışa itilir */
  function kutu(w, h, t, r, bolme = 5) {
    const ek = (L) => { const l = []; for (let i = 0; i <= bolme; i++) l.push(-L / 2 + r * (1 - Math.cos(i / bolme * PI / 2))); return [...l, ...l.map((v) => -v).reverse()]; }; const v = [], ix = []; const X = ek(w), Y = ek(t), Z = ek(h);
    const yuz = (A, B, fn, ters) => { const b = v.length / 8; for (const a of A) for (const c of B) { const p = fn(a, c), i = [sinir(p[0], -w / 2 + r, w / 2 - r), sinir(p[1], -t / 2 + r, t / 2 - r), sinir(p[2], -h / 2 + r, h / 2 - r)]; let n = p.map((q, k) => q - i[k]); const m = Math.hypot(...n) || 1; n = n.map((q) => q / m); v.push(...i.map((q, k) => q + n[k] * r), ...n, p[0] / w + 0.5, p[2] / h + 0.5); } const M = B.length; for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < M - 1; j++) { const a = b + i * M + j, c = a + M; ters ? ix.push(a, c, a + 1, a + 1, c, c + 1) : ix.push(a, a + 1, c, a + 1, c + 1, c); } };
    yuz(X, Z, (a, b) => [a, t / 2, b]); yuz(X, Z, (a, b) => [a, -t / 2, b], 1); yuz(X, Y, (a, b) => [a, b, h / 2], 1); yuz(X, Y, (a, b) => [a, b, -h / 2]); yuz(Y, Z, (a, b) => [w / 2, a, b], 1); yuz(Y, Z, (a, b) => [-w / 2, a, b]); return [v, ix];
  }

  /* Sırtın ağı: SN+1 nokta yay boyunca, SZ boyunca satırlar (boğumların çevresinde sık) */
  const MENT = 0.057, SN = 34, BOGUM = [-0.52, -0.26, 0, 0.26, 0.52], SZ = [-0.71, -0.7085, -0.703, -0.695, ...BOGUM.flatMap((b) => [-0.026, -0.019, -0.012, 0, 0.012, 0.019, 0.026].map((k) => b + k)), 0.695, 0.703, 0.7085, 0.71].flatMap((z, i, l) => { const d = l[i + 1] - z, n = d > 0.06 ? Math.ceil(d / 0.045) : 1; return Array.from({ length: n }, (_, k) => z + (d || 0) * k / n); });
  const sirtIx = (() => { const ix = [], R = SZ.length, M = SN + 1; for (let y = 0; y < 2; y++) for (let j = 0; j < R - 1; j++) for (let i = 0; i < SN; i++) { const a = y * R * M + j * M + i, b = a + M; ix.push(a, b, a + 1, a + 1, b, b + 1); } const o = 2 * R * M; for (let y = 0; y < 2; y++) for (let k = 0; k < 2; k++) for (let i = 0; i < SN; i++) { const a = o + (y * 3 + k) * M + i, b = a + M; ix.push(a, b, a + 1, a + 1, b, b + 1); } const q = o + 6 * M; /* baş kıvrımı: ağzı kapatan deri */ for (let y = 0; y < 2; y++) for (let k = 0; k < 4; k++) for (let i = 0; i < SN; i++) { const a = q + (y * 5 + k) * M + i, b = a + M; ix.push(a, b, a + 1, a + 1, b, b + 1); } return ix; })();

  class Kitap {
    constructor(sahne) {
      this.s = sahne; const gl = this.gl = sahne.gl, P = (v, f) => sahne.program(v, f); this.pr = { deriPis: P(TAM_VS, DERI_FS), deri: P(VS, DERI_CIZ), blok: P(VS, BLOK_FS), sayfa: P(VS, SAYFA_FS), masa: P(TAM_VS, MASA_FS), fon: P(TAM_VS, FON_FS), son: P(TAM_VS, SON_FS) };
      const ag = ([v, ix], dinamik) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const t = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, t); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), dinamik ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, s, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 32, o); }); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, say: ix.length, t }; };
      { const [v, ix] = kutu(1.045 - MENT, 1.42, KAPAK, 0.0105); for (let i = 0; i < v.length; i += 8) { v[i] += MENT / 2; v[i + 6] = v[i] / 1.045 + 0.5; } this.kapakAg = ag([v, ix]); } this.sirtAg = ag([new Float32Array((SN + 1) * SZ.length * 16 + (SN + 1) * 128), sirtIx], true); this.blokAg = ag(kutu(1, 1.352, 1, 0.004, 2));
      const ix = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1; ix.push(a, b, c, b, c + 1, c); } this.d = new Float32Array((NX + 1) * (NY + 1) * 8); this.yaprakAg = ag([this.d, ix], true);
      this.egim = sahne.doku(); this.renk = sahne.doku(); this.sirtEgim = sahne.doku(); this.sirtRenk = sahne.doku(); this.dokular = new Map(); this.liste = []; this.adlar = ['', '']; this.acik = false; this.sayfa = -1; this.yaprak = null; this.los = 0; this.giris = 0; this.yakin = 0; this.esya = null; this.bantlar = []; this.basinc = 0; this.t = 0; this.kal = 0.06; this.gizli = -1; this.inis = 0;
    }
    /** liste: yaşandığı sırayla, en yeni sonda {id, metin, foto, ton, kimin, tarih}; resimGetir(d) → Promise<resim|null> */
    kur({ adlar, yil, liste, resimGetir, kapak, ben, benAd, ekle }) {
      this.ekle = !!ekle;
      this.ben = ben; this.benAd = benAd; this.harf = adlar.map((a) => ([...a.trim()][0] ?? '').toLocaleUpperCase('tr'));
      this.resimGetir = resimGetir; const kap = KAPAKLAR[g.__kapak ?? kapak] ? g.__kapak ?? kapak : SECILEN_KAPAK, tur = this.kapakTur = kap.startsWith('gul') ? 'gul' : kap; if (this.tema !== (g.Mekan.TEMA[tur] ?? g.Mekan.TEMA.gece)) { this.tema = g.Mekan.TEMA[tur] ?? g.Mekan.TEMA.gece; this.fonAd = null; } const K = this.kapak = KAPAKLAR[kap], ad = adlar.join('|') + yil + JSON.stringify(K); if (this.kapakAdi !== ad) { this.kapakAdi = ad; this.kurD = null; this.deriPisir(K.ozel ? null : kalipCiz(adlar, yil, K.cizgi), adlar, yil); }
      this.liste = liste; for (const v of this.dokular.values()) this.gl.deleteTexture(v.t); this.dokular.clear(); this.duzenler = new Map(); this.kalHedef = 0.052 + Math.min(0.105, liste.length * 0.0042); if (!this.acik) this.kal = this.kalHedef;
    }
    /** Çevrilebilen yaprak sayısı: anılar ve ardındaki boş sayfalar */
    get n() { return this.liste.length + BOSLAR.length; }
    /** k. yaprak boşsa kaçıncı boş (0 ilki), değilse -1 */
    bosNo(k) { return k >= this.liste.length ? k - this.liste.length : -1; }
    duzen(k) { const d = this.liste[k]; if (!d) return null; let z = this.duzenler.get(d.id); if (!z) this.duzenler.set(d.id, z = duzen(d)); return z; }
    sayfaDoku(k, esyali = true) {
      const d = this.liste[k], bos = this.bosNo(k), ad = `${d?.id ?? `bos${bos}${this.liste.length ? '' : 'ilk'}`}|${esyali ? 1 : 0}|${d ? this.notAdi(d) : ''}`; let v = this.dokular.get(ad); if (v) { v.son = ++this.sayac || (this.sayac = 1); return v.t; }
      if (this.dokular.size > 6) { const [a, e] = [...this.dokular].sort((x, y) => x[1].son - y[1].son)[0]; this.gl.deleteTexture(e.t); this.dokular.delete(a); }
      v = { t: this.s.doku(), son: this.sayac = (this.sayac || 0) + 1 }; this.dokular.set(ad, v); const z = this.duzen(k), ciz = (r) => { if (this.dokular.get(ad) !== v) return; this.s.dokuYukle(v.t, bos >= 0 ? bosCiz(bos, !this.liste.length, this.ekle) : sayfaCiz(d, z, r, esyali, d ? `${k + 1}` : '', d ? { ...this.notlar(k), mur: this.kapakTur, harf: this.harf, muhur: this.muhurlu(d) && !d.muhurYeni } : null), false, true); this.netlik(v.t); this.s.uyan(); };
      const soz = (d?.foto || d?.pul) && !this.resimler?.get(d.id) && esyali ? this.resim(d) : null, r = d?.foto || d?.pul ? this.resimler?.get(d.id) : null; ciz(r); if (soz && !r) soz.then((x) => x && ciz(x)); return v.t;
    }
    resim(d) { this.resimler ??= new Map(); const r = this.resimler.get(d.id); if (r) return Promise.resolve(r); const sakla = (x) => { if (x) { if (this.resimler.size > 8) this.resimler.delete(this.resimler.keys().next().value); this.resimler.set(d.id, x); } return x; }, y = d.pul && !d.foto ? g.Pul.resim(d.pul).catch(() => null) : this.resimGetir(d); return y?.then ? y.then(sakla) : Promise.resolve(sakla(y)); }
    netlik(t) { const gl = this.gl; this.anizo ??= gl.getExtension('EXT_texture_filter_anisotropic') || 0; if (this.anizo) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameterf(gl.TEXTURE_2D, this.anizo.TEXTURE_MAX_ANISOTROPY_EXT, 4); } }
    deriPisir(kalip, adlar, yil) {
      const gl = this.gl, K = this.kapak, OK = g.Kitap.ozelKapak; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(this.s.bos);
      const pis = (u, k, hedef, W) => { hedef.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, 1392, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, W, 1392); gl.bindTexture(gl.TEXTURE_2D, k); gl.uniform1f(u.hangi, i); gl.enable(gl.SCISSOR_TEST); for (let y = 0; y < 8; y++) { gl.scissor(0, y * 174, W, 174); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.SCISSOR_TEST); gl.deleteFramebuffer(f); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); this.netlik(t); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
      const on = [this.egim, this.renk], arka = [this.sirtEgim, this.sirtRenk]; this.sirtAdi = null;
      if (!kalip) for (const [h, sirt] of [[on, false], [arka, true]]) { const oz = OK.pisir(this, adlar, yil, sirt); pis(oz.pr.u, oz.t[0], h, sirt ? 320 : 1024); oz.bitir(); }
      else { const { p, u } = this.pr.deriPis, k = this.s.doku(); gl.useProgram(p); gl.uniform1i(u.kalip, 0); gl.uniform1f(u.bez, K.bez); gl.uniform1f(u.sirtli, K.sirt ? 1 : 0); gl.uniform3fv(u.renk1, K.renk); gl.uniform3fv(u.renk2, K.koyu); gl.uniform3fv(u.sirtR, K.sirt ?? K.renk); gl.uniform3fv(u.ipR, K.ip);
        gl.uniform2f(u.pen, 1, 0); this.s.dokuYukle(k, kalip, false, true); pis(u, k, on, 1024); const bos = document.createElement('canvas'); bos.width = bos.height = 4; const x = bos.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 4, 4); this.s.dokuYukle(k, bos, false, true); gl.uniform2f(u.pen, 0.3125, 0.313); pis(u, k, arka, 320); gl.deleteTexture(k); }
    }

    /** Sırtı o anki açıklığa göre kurar. Üst ucu ön kapağın dış kenarını izler, alt ucu arka kapakta durur; kapalıyken yuvarlak, açıkken masaya yatar */
    sirtKur(ac, sirt, kapY, th, kx, hy) {
      const ad = [ac, sirt, kapY, this.kapakAdi].join(); if (this.sirtAdi === ad) return; this.sirtAdi = ad; const M = SN + 1, R = SZ.length, B = this.kapak.bogum ? 0.0065 * (1 - 0.6 * ac) : 0, d = this.sirtD ??= new Float32Array(M * R * 16 + M * 128), c = Math.cos(th), s = Math.sin(th), w = yum(ac), GOM = 0.004;
      const A = [kx + c * (MENT + 0.010) - s * (KAPAK / 2 - GOM), hy + s * (MENT + 0.010) + c * (KAPAK / 2 - GOM)], Z = [sirt + 0.0595, GOM], m = kar(0.176, 0.045, w), H1 = [A[0] - c * m, A[1] - s * m], H2 = [Z[0] - m, Z[1]];
      const N = 90, ham = []; for (let i = 0; i <= N; i++) { const t = i / N, q = 1 - t, a = q * q * q, b = 3 * q * q * t, e = 3 * q * t * t, f = t * t * t; ham.push([a * A[0] + b * H1[0] + e * H2[0] + f * Z[0], a * A[1] + b * H1[1] + e * H2[1] + f * Z[1]]); }
      const boy = [0]; for (let i = 1; i <= N; i++) boy.push(boy[i - 1] + Math.hypot(ham[i][0] - ham[i - 1][0], ham[i][1] - ham[i - 1][1])); const L = boy[N]; const P = []; for (let i = 0, k = 0; i < M; i++) { const u = i / SN * L; while (k < N - 1 && boy[k + 1] < u) k++; const f = sinir((u - boy[k]) / (boy[k + 1] - boy[k] || 1)); P.push([kar(ham[k][0], ham[k + 1][0], f), kar(ham[k][1], ham[k + 1][1], f)]); }
      const dik = (l) => l.map((_, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(SN, i + 1)], x = b[0] - a[0], y = b[1] - a[1], h = Math.hypot(x, y) || 1; return [y / h, -x / h]; }), n0 = dik(P), yiv = 0.0125 * (1 - 0.75 * w); const Q = P.map((p, i) => { const u = i / SN, g = Math.exp(-(((Math.min(u, 1 - u) - 0.105) / 0.036) ** 2)) * yiv; return [p[0] - n0[i][0] * g, p[1] - n0[i][1] * g]; }), n1 = dik(Q);
      let o = 0; const yaz = (x, y, z, a, b, e, u, v) => { d[o++] = x; d[o++] = y; d[o++] = z; d[o++] = a; d[o++] = b; d[o++] = e; d[o++] = u; d[o++] = v; }; const KAL = 0.010;
      for (let y = 0; y < 2; y++) for (let j = 0; j < R; j++) { const z = SZ[j], uc = 0.71 - Math.abs(z), dz = yum(sinir((0.055 - uc) / 0.045)), yv = uc < 0.0149 ? 0.0075 * (1 - Math.sqrt(Math.max(0, 1 - (1 - uc / 0.0149) ** 2))) : 0, nz = uc < 0.0149 ? Math.sign(z) * (1 - uc / 0.0149) : 0; let bo = 0, eg = 0; if (B) { const b = BOGUM.reduce((a, q) => Math.abs(q - z) < Math.abs(a - z) ? q : a), k = (z - b) / 0.026; if (Math.abs(k) < 1) { bo = Math.cos(k * PI / 2) ** 2; eg = -Math.sin(k * PI) * PI / 2 / 0.026; } }
        for (let i = 0; i < M; i++) { const u = i / SN, k = yum(sinir((Math.min(u, 1 - u) - 0.115) / 0.07)), h = (y ? -KAL : B * bo * k) - yv, nx = kar(n1[i][0], n0[i][0], dz), ny = kar(n1[i][1], n0[i][1], dz), qx = kar(Q[i][0], P[i][0], dz), qy = kar(Q[i][1], P[i][1], dz); if (y) yaz(qx + nx * h, qy + ny * h, z * 0.98, -nx, -ny, 0, -1, z / 1.42 + 0.5); else { const e = -B * eg * k + nz * 1.4, b = Math.hypot(1, e); yaz(qx + nx * h, qy + ny * h, z, nx / b, ny / b, e / b, u, z / 1.42 + 0.5); } } }
      // iki uçta yaprakların sırtı: kapak açıldıkça alçalır
      const tepe = kar(kapY, 0.004, yum(sinir(ac * 1.5))); for (const z of [-0.694, 0.694]) for (let k = 0; k < 3; k++) for (let i = 0; i < M; i++) { const f = KAL + (k ? 0.0125 : 0.0005), x = Q[i][0] - n1[i][0] * f, y = sinir(Q[i][1] - n1[i][1] * f, 0.002, Math.max(0.002, tepe)); yaz(k > 1 ? Math.max(x, sirt + kar(0.055, 0.075, sinir(ac * 6))) : x, y, z, 0, 0.75, Math.sign(z) * 0.66, -2, k / 2); }
      // baş kıvrımı: kapalıyken deri ağzın üstüne kıvrılıp temiz bir kavisle kapanır, kapak kalktıkça geri çekilir
      const cek = 1 - yum(sinir(ac * 2.4)), KD = [0, 0, 0, 0.3, 1], KH = [0.0034, 0.0062, 0.0085, 0.0085, 0.0085], KZ = [0.7070, 0.7098, 0.7106, 0.7095, 0.7050], KN = [0.9, 0.6, 0.25, 0.08, 0.05];
      for (const yn of [-1, 1]) for (let k = 0; k < 5; k++) for (let i = 0; i < M; i++) { const t = yum(i / SN), h = KH[k], ix = P[i][0] - n0[i][0] * (KAL + 0.0005), iy = P[i][1] - n0[i][1] * (KAL + 0.0005), f = KD[k], hx = kar(ix, kar(A[0], Z[0], t), cek), hy2 = kar(iy, kar(A[1], Z[1], t), cek), nn = KN[k], b = Math.hypot(nn, 1); yaz(kar(P[i][0] - n0[i][0] * h, hx, f), kar(P[i][1] - n0[i][1] * h, hy2, f), yn * KZ[k], n0[i][0] * nn / b, (n0[i][1] * nn + 0.92 * (1 - nn)) / b, yn * 0.42 / b, -3, f); }
      const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.sirtAg.t); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d);
    }

    /* ---------- bakış ---------- */
    /** ust, alt: sahnenin sığacağı aralık (css px). Kitap, üstünde mum ve hokkaya, altında tüye yer bırakacak kadar büyür; çok kısa ekranda eşyalar iki yanına geçer */
    yerles(ust, alt) {
      const s = this.s, H = Math.max(80, alt - ust), W = s.en, c = Math.cos(EGIM), e = [Math.sin(EGIM), c], D = UZAK, n = 2, f = 20; this.ust = ust; this.alt = alt; this.cx = W / 2; this.goz = [0, D * e[1], D * e[0]]; this.bakT = [1, 0, 0, 0, e[0], -e[1], 0, e[1], e[0]]; const V = new Float32Array([1, 0, 0, 0, 0, e[0], e[1], 0, 0, -e[1], e[0], 0, 0, 0, -D, 1]);
      const kur = (S, cy) => { this.S = S; this.cy = cy; const o = this.odak = S * UZAK; this.vp = carp(new Float32Array([2 * o / W, 0, 0, 0, 0, 2 * o / s.boy, 0, 0, 1 - 2 * this.cx / W, 2 * cy / s.boy - 1, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]), V); return this.boylar(); };
      let [bu, ba] = kur(100, 0); const kb = (ba - bu) / 100, UST = 0.37, ALT = 0.235, tam = H / (UST + kb + ALT), yanS = Math.min(H / (kb + 0.10), W / 1.86); this.yanda = tam < yanS * 0.94;
      const S = Math.min(W * 0.845, 460, this.yanda ? yanS : tam), pay = H / S - kb; const tepe = this.yanda ? pay * 0.42 : UST + (pay - UST - ALT) * 0.45; this.cx = W / 2 + S * 0.0125; /* yuvarlak sırt soldan taşar, iki kenar eşit kalsın */ [bu] = kur(S, 0); [bu, ba] = kur(S, ust + tepe * S - bu);
      const yari = (W - this.cx) / S, yer = (alt - ba) / S / c;
      if (this.yanda) { // solda hokka ve boyuna uzanan tüy, sağda mum
        const x = 0.5 + Math.min(0.24, (yari - 0.5) / 2) + 0.015, h = Math.min(0.235, (yari - 0.54) * 0.62); this.mumBoy = Math.min(0.46, (yari - 0.53) * 1.16); this.mum = [x, 0.34 * this.mumBoy / 0.46, -0.10]; this.kurBoy = 0.055 + sinir(yer, 0, 0.10); this.takim = { tuy: { a: [-x + 0.05, -0.02], b: [-x - 0.03, 0.66] }, hokka: { yer: [-x, -0.40], olcek: h, aci: 0.30, kapak: [0.16, 0.92], damla: [9, 9] } };
      } else {
        this.mumBoy = 0.46; const ac = Math.min(0.10, Math.max(0, yari - 0.59)); this.mum = [Math.min(0.42 + ac, yari - 0.195), 0.34, -0.97]; const genis = yer > 0.44; this.kurBoy = 0.055 + sinir(yer, 0, genis ? 0.18 : 0.05); const z = genis ? 1.0 : 0.672 + yer * 0.5; this.takim = { tuy: { a: [0.47, z - 0.015], b: [-0.53, z + 0.03] }, hokka: { yer: [-0.36 - ac, -0.99], olcek: 0.23, aci: 0.30, kapak: [0.96, -0.02], damla: [-0.52, 0.66] } };
      }
      this.fonAd = null; if (g.Tuy) { this.tuy ??= new g.Tuy(this); this.tuy.yerles(); this.konuk?.yerles(); } s.uyan();
    }
    get ISIK() { return ISIK; }
    /** Tüyün altındaki yükseklik: kitabın üstü ya da masa */
    zemin(x, z) { const a = this.sirt, ac = this.acilma, sg = ac > 0.5 ? this.ustY(1) : KAPAK * 2 + this.kal; const kz = sinir((BOY / 2 - Math.abs(z)) / 0.12); if (kz <= 0) return 0; const e = (u) => yum(sinir(u / 0.12)) * yum(kz); if (x >= a) return sg * e(a + 1 - x); return ac > 0.9 ? this.ustY(0) * e(x - a + 1) : 0; }
    /** Dokunuş sayfaların altından sarkan kurdelede mi */
    kurdelede(x, y) { const a = this.ekran([this.sirt + 0.215, 0.02, 0.70]), b = this.ekran([this.sirt + 0.215, 0.006, 0.655 + this.kurBoy]); return Math.abs(x - a[0]) < 24 && y > a[1] - 4 && y < Math.max(b[1] + 16, a[1] + 34); }
    /** Dokunuş mumun üstünde mi (alev, gövde ve tabak) */
    mumda(x, y) { const a = this.ekran([this.mum[0], 0.10, this.mum[2]]), b = this.mumYer ?? a, r = Math.max(30, this.S * 0.42 * this.mumBoy); return Math.hypot(x - a[0], (y - a[1]) * 1.1) < r || (Math.abs(x - b[0]) < 26 && y > b[1] - this.S * 0.17 && y < a[1]); }
    dunya(px, py, d) { const x = (px - this.cx) * d / this.odak, y = -(py - this.cy) * d / this.odak, c = Math.cos(EGIM), s = Math.sin(EGIM); return [x, this.goz[1] + y * s - d * c, this.goz[2] - y * c - d * s]; }
    ekran(p) { const m = this.vp, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * 0.5 + 0.5) * this.s.en, (0.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * 0.5) * this.s.boy]; }
    get sirt() { return kar(-0.49, -0.462, this.acilma); }
    /** Kapağın açıklığı 0..1 */
    get acilma() { return this.yaprak?.k === -1 ? this.yaprak.t : this.sayfa < 0 ? 0 : 1; }
    get solOran() { const k = this.yaprak && this.yaprak.k >= 0 ? this.yaprak.k + this.yaprak.t : Math.max(0, this.sayfa); return sinir(k / Math.max(6, this.n)); }

    /* ---------- yaprak ---------- */
    /** Yaprağın kesiti: ucu önden gider, dibi arkadan gelir. s boyunca (x, y) */
    kesit(t, v, n, y0) { const T = sinir(t + (v - 0.5) * 0.15 * Math.sin(PI * sinir(t))), ae = PI * sinir(T * 1.28), as = PI * sinir(T * 1.28 - 0.28), l = [[0, y0]]; let x = 0, y = y0; for (let i = 0; i < n; i++) { const a = kar(as, ae, Math.pow((i + 0.5) / n, 0.85)); x += Math.cos(a) / n; y += Math.sin(a) / n; l.push([x, y]); } return l; }
    ucX(t) { return this.kesit(t, 0.62, 18, 0).at(-1)[0]; }
    /** Parmağın yerine denk gelen t */
    tBul(x) { let a = 0, b = 1; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (this.ucX(m) > x) a = m; else b = m; } return (a + b) / 2; }
    sagY(x) { const T = this.ustY(1); return T * (1 - Math.exp(-(x + 0.012) * 30)) + 0.012 * Math.exp(-Math.pow((x - 0.13) / 0.11, 2)); }
    solY(x) { const T = this.ustY(0); return T * (1 - Math.exp(-(x + 0.012) * 30)) + 0.012 * Math.exp(-Math.pow((x - 0.13) / 0.11, 2)); }
    /** Sağdaki (1) ya da soldaki (0) sayfa yığınının üstü */
    ustY(sag) { const o = this.solOran; return KAPAK + this.kal * (sag ? 1 - 0.72 * o : 0.10 + 0.62 * o) - this.basinc * 0.006; }
    /** Ağı doldurur: yer(u, v, P, o, i, j) noktayı P[o..o+2]'ye yazar; doku yönü uv. Kare başına yeni nesne oluşmaz */
    ag(yer) {
      const d = this.d, W = NX + 1, P = this.agP ??= new Float64Array(W * (NY + 1) * 3); for (let j = 0, o = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, o += 3) yer(i / NX, j / NY, P, o, i, j);
      for (let j = 0, o = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, o += 8) {
        const k = (j * W + i) * 3, a = i ? k - 3 : k, b = i < NX ? k + 3 : k, c = j ? k - W * 3 : k, e = j < NY ? k + W * 3 : k, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[e] - P[c], vy = P[e + 1] - P[c + 1], vz = P[e + 2] - P[c + 2], nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux, m = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        d[o] = P[k]; d[o + 1] = P[k + 1]; d[o + 2] = P[k + 2]; d[o + 3] = nx / m; d[o + 4] = ny / m; d[o + 5] = nz / m; d[o + 6] = i / NX; d[o + 7] = j / NY; }
      const gl = this.gl; gl.bindVertexArray(this.yaprakAg.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.yaprakAg.t); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); gl.drawElements(gl.TRIANGLES, this.yaprakAg.say, gl.UNSIGNED_SHORT, 0);
    }
    /** Yatan sayfanın her sütundaki yüksekliği: sag 1 sağ, 0 sol */
    sutun(sag) { const B = (this.sut ??= [new Float64Array(NX + 1), new Float64Array(NX + 1)])[sag]; for (let i = 0; i <= NX; i++) B[i] = sag ? this.sagY(i / NX) : this.solY(i / NX); return B; }

    /* ---------- sayfadaki notlar ---------- */
    muhurlu(d) { return (d.notlar?.length ?? 0) > 1 && !d.notlar.some((n) => n.yeni); }
    notAdi(d) { return `${this.ben}${d.muhurYeni ? '!' : ''}${(d.notlar ?? []).map((n) => `${n.kim}${n.yeni ? '*' : ''}${n.metin}`).join('~')}`; }
    notlar(k) { const d = this.liste[k]; if (!d) return null; const ad = this.notAdi(d); if (d.nd?.ad !== ad) { d.nd = notDuzen(d, this.duzen(k), this.ben); d.nd.ad = ad; } return d.nd; }
    /** Bu metin sayfaya sığar mı (kendi notu olarak) */
    notSigar(k, metin) { const d = this.liste[k]; return !notDuzen({ ...d, notlar: [...(d.notlar ?? []).filter((n) => n.kim !== this.ben), { kim: this.ben, ad: this.benAd ?? '', metin }] }, this.duzen(k), this.ben).tasti; }
    sayfaNokta(X, Y, c) { const x = X / DOKU[0]; c[0] = this.sirt + x; c[1] = this.sagY(x) + 0.004; c[2] = (Y / DOKU[1] - 0.5) * BOY; return c; }
    /** Ekrandaki nokta not alanında neye denk geliyor: 'davet', 'benim' ya da null */
    notta(px, py) { if (this.sayfa < 0 || this.yaprak || this.esya || !this.tuy) return null; const p = this.tuy.duzlem(px, py, this.ustY(1)), X = (p[0] - this.sirt) * DOKU[0], Y = (p[2] / BOY + 0.5) * DOKU[1], nd = this.notlar(this.sayfa), ic = (b, q) => X > b[0] - q && X < b[2] + q && Y > b[1] - q && Y < b[3] + q; if (!nd) return null; if (nd.davet && ic(nd.davet.kutu, 0)) return 'davet'; return nd.notlar.some((n) => n.not.kim === this.ben && ic(n.kutu, 14)) ? 'benim' : null; }
    /** Notu tüye yazdırır. konuk: ötekinin tüyü sayfanın dışından gelir */
    async notYazdir(k, kim, konuk) {
      const d = this.liste[k], n = d?.notlar.find((v) => v.kim === kim); if (!n) return; n.yeni = true; const yer = this.notlar(k).notlar.find((v) => v.not === n); const bitti = () => { n.yeni = false; };
      if (this.s.sakinHareket || !this.tuy) { bitti(); this.s.uyan(); return; }
      const nefes = Not.nefesler(); let t = this.tuy; if (konuk) { t = this.konuk ??= new g.Tuy(this, this.tuy.pr); t.tur = n.mur; t.yerles(); } const an = this.notAn = { k, n, T: -0.4, sure: 1, uv: [2, 2, 3, 3], renk: [1, 3, 5].map((i) => parseInt((MUREKKEP[n.mur] ?? MUREKKEP.gece).slice(i, i + 2), 16) / 255), tuy: t, bitti: null }; this.sus = this.sus ?? 0;
      const soz = t.yazdir(an, konuk); const plan = await Not.planla(yer, nefes); if (this.notAn !== an) return; const gl = this.gl; an.doku = this.s.doku(); gl.bindTexture(gl.TEXTURE_2D, an.doku); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, plan.w, plan.h, 0, gl.RG, gl.FLOAT, plan.veri); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      an.uv = [plan.x0 / DOKU[0], plan.y0 / DOKU[1], (plan.x0 + plan.w) / DOKU[0], (plan.y0 + plan.h) / DOKU[1]]; an.sure = plan.sure; plan.veri = null; an.plan = plan; this.s.uyan(); await soz; await new Promise((r) => { an.bitti = r; this.s.uyan(); }); if (this.notAn !== an) return; bitti(); if (this.muhurlu(d)) d.muhurYeni = true; this.sayfaDoku(k, true); this.notAn = null; gl.deleteTexture(an.doku); this.s.uyan(); if (d.muhurYeni) { await this.muhurBas(k); d.muhurYeni = false; this.sayfaDoku(k, true); this.muhur = null; this.s.uyan(); }
    }
    /** Mühür yukarıdan iner, basılır, bir an yaylanır */
    async muhurBas(k) { if (!this.muhurD) this.muhurD = {}; const ad = this.kapakTur + this.harf.join(''); if (!this.muhurD[ad]) { const t = this.muhurD[ad] = this.s.doku(); this.s.dokuYukle(t, muhurCiz(this.kapakTur, this.harf), false, true); } const m = this.muhur = { k, t: this.muhurD[ad], h: 1, o: 0 }; let deg = false; await this.s.oynat(0.62, (e) => { m.h = e < 0.62 ? Math.pow(1 - e / 0.62, 1.7) : 0; m.o = Math.min(1, e * 5); m.b = e > 0.62 ? 1 + 0.06 * Math.sin((e - 0.62) / 0.38 * PI) : 1 + 0.55 * m.h; if (!deg && e >= 0.62) { deg = true; this.titre?.('orta'); } }); }
    /** Kitap kapanırken yarım kalan yazıyı bırakır, not sayfada hazır durur */
    notBirak() { const a = this.notAn; this.muhur = null; for (const d of this.liste) d.muhurYeni = false; this.sus = 0; if (a) { a.n.yeni = false; this.notAn = null; if (a.doku) this.gl.deleteTexture(a.doku); const b = a.bitti; a.bitti = null; b?.(); } if (this.konuk) { this.konuk.y = null; this.konuk.mod = 'yok'; } if (this.tuy && this.tuy.mod !== 'dur') { this.tuy.y = null; this.tuy.otur(); } }
    /** Dokununca yazı hemen tamamlanır, tüy yerine döner */
    notBitir() { const a = this.notAn; if (!a || a.acele) return; a.acele = true; if (a.plan) a.T = Math.max(a.T, a.plan.sure); a.tuy.yazBitir(); this.s.uyan(); }
    notIlerle(dt) {
      const a = this.notAn; this.sus = this.sus ?? 0; const h = a && !a.bitti ? 1 : 0; this.sus += (h - this.sus) * (1 - Math.exp(-dt * (h ? 3.2 : 2.0))); if (!h && this.sus < 0.004) this.sus = 0;
      if (a) { if (a.yaziyor || a.bitti || a.acele) a.T += dt * (a.acele ? 2.2 : 1); if (a.bitti) { if (a.T > a.sure + (a.acele ? 0.5 : 0.8)) { const f = a.bitti; a.bitti = () => {}; f(); } } }
    }

    /* ---------- hareket ---------- */
    get hareketli() { return this.acik && (!!this.notAn || this.sus > 0 || !!this.tuy?.hareketli || !!this.yaprak || Math.abs(this.kal - this.kalHedef) > 1e-4); }
    /** Yaprağın dönüşü sayfa sesinin kaydını izler: parmak kenarı kavrar (0,03 sn), yaprak dikilir (0,33), yatar (0,56), oturur (0,70) */
    donus(u) {
      const [x, y, m] = DONUS; if (u <= x[0]) return 0; if (u >= x[3]) return 1;
      let i = 0; while (u >= x[i + 1]) i++; const D = x[i + 1] - x[i], s = (u - x[i]) / D, r = 1 - s;
      return y[i] * (1 + 2 * s) * r * r + m[i] * D * s * r * r + y[i + 1] * s * s * (3 - 2 * s) + m[i + 1] * D * s * s * (s - 1);
    }
    /** Yaprak kendi başına dönmeye başladı: yarıda bırakıldıysa kalan kısmı döner */
    donmeye(y) {
      const f = y.hedef ? y.t : 1 - y.t; let u = 0; while (u < 0.7 && this.donus(u) < f) u += 0.005; y.u = u;
      if (f < 0.12) this.s.ses?.(`sayfa-${(this.sesNo = ((this.sesNo ?? -1) + 1 + (Math.random() > 0.5 ? 1 : 0)) % 3) + 1}`); else if (f < 0.75) this.s.ses?.('sayfa-birak');
    }
    ilerlet(dt) {
      this.t += dt; this.tuy?.ilerlet(dt); if (this.konuk && this.konuk.mod !== 'yok') this.konuk.ilerlet(dt); if (this.notAn || this.sus > 0) this.notIlerle(dt); this.kal = kar(this.kal, this.kalHedef, 1 - Math.exp(-dt * 3)); const y = this.yaprak; if (!y || y.elde) return;
      if (y.u !== undefined) { y.u += dt; const f = this.donus(y.u); y.t = y.hedef ? f : 1 - f; if (f >= 1) this.otur(); return; }
      if (y.k < 0 && !y.hedef && !y.sesli && y.t < 0.52 && y.hiz < 0) { y.sesli = true; this.s.ses?.('kitap-kapandi'); }
      const g0 = ((y.k < 0 && !y.hedef ? -0.14 : y.hedef) - y.t) * (y.k < 0 ? 30 : 46) - y.hiz * (y.k < 0 ? 9.2 : 11.6); y.hiz += g0 * dt; y.t += y.hiz * dt;
      if ((Math.abs(y.t - y.hedef) < (y.k < 0 ? 0.004 : 0.002) && Math.abs(y.hiz) < 0.06) || (y.hedef ? y.t >= 1 : y.t <= 0)) this.otur();
    }
    otur() { const y = this.yaprak; if (!y) return; this.yaprak = null; this.sayfa = y.hedef ? y.k + 1 : y.k; y.bitti?.(); this.bildir?.(); this.hazirla(); this.s.uyan(); }
    hazirla() { clearTimeout(this.haz); const bos = g.requestIdleCallback ?? ((f) => setTimeout(f, 30)), sira = (l) => bos(() => { if (!this.acik || this.yaprak || this.tuy?.mod === 'el') return; const k = l.shift(); if (k >= 0 && k < this.n) this.sayfaDoku(k); if (l.length) sira(l); }, { timeout: 900 }); this.haz = setTimeout(() => sira([this.sayfa + 1, this.sayfa - 1]), 60); }
    /** Yaprağı tut. yon 1 ileri, -1 geri. Tutulacak yaprak yoksa false */
    tut(yon) { if (this.yaprak) this.otur(); const k = yon > 0 ? this.sayfa : this.sayfa - 1; if (k < -1 || k >= this.n) return false; this.yaprak = { k, t: yon > 0 ? 0 : 1, hedef: yon > 0 ? 0 : 1, hiz: 0, elde: true, yon, son: yon > 0 && k === this.n - 1 }; this.s.uyan(); return true; }
    /** dx: parmağın yana gidişi (sayfa eni cinsinden) */
    cek(dx, yon) { const y = this.yaprak; if (!y?.elde) return; const once = y.t; if (y.k < 0) y.t = sinir(yon > 0 ? -dx * 0.8 : 1 - dx * 0.8); else y.t = this.tBul(sinir((yon > 0 ? 1 : -1) + dx * 1.75, -1, 1)); if (y.son) y.t = 0.16 * (1 - Math.exp(-y.t * 3)); y.hiz = kar(y.hiz, (y.t - once) * 60, 0.3); this.s.uyan(); }
    /** hiz: parmağın bırakıştaki hızı (px/ms, sola eksi) */
    birak(hiz) { const y = this.yaprak; if (!y) return; y.elde = false; y.hedef = y.son ? 0 : Math.abs(hiz) > 0.35 ? (hiz < 0 ? 1 : 0) : y.t > (y.yon > 0 ? 0.40 : 0.60) ? 1 : 0; y.hiz = sinir(-hiz * 2.2, -5, 5); if (y.k >= 0 && !y.son && y.hedef === (y.yon > 0 ? 1 : 0)) this.donmeye(y); this.s.uyan(); }
    /** on, altta: uzağa atlarken çevrilen yaprağın yüzünde ve altında görünecek sayfa */
    cevir(yon, on, altta) { if (!this.tut(yon)) return Promise.resolve(false); const y = this.yaprak; y.elde = false; y.on = on; y.altta = altta; if (y.son) { y.hiz = 1.5; y.hedef = 0; } else { y.hedef = yon > 0 ? 1 : 0; y.hiz = yon * 1.1; if (y.k >= 0) this.donmeye(y); } return new Promise((r) => { y.bitti = r; }); }

    /** Kitap hangi sayfadaysa oradan kapanır: ön kapak döner, sayfanın üstüne oturur (kapak hedefin biraz ötesine çekilir, sürünmez) */
    kapan() { if (this.yaprak) this.otur(); if (this.sayfa < 0) return Promise.resolve(false); this.yaprak = { k: -1, t: 1, hedef: 0, hiz: -1.1, yon: -1, elde: false }; this.s.uyan(); return new Promise((r) => { this.yaprak.bitti = () => r(true); }); }

    /* ---------- fotoğraf ---------- */
    /** Sayfadaki eşyanın dünyadaki yeri: orta, yarı boylar, eğim */
    esyaYer(k) { const z = this.duzen(k); if (!z) return null; const x = z.cx / DOKU[0], v = z.cy / DOKU[1]; return { x: this.sirt + x, z: (v - 0.5) * BOY, y: this.sagY(x) + 0.002, w: (z.w + PAY * 2) / DOKU[0] / 2, h: (z.h + PAY * 2) / DOKU[1] * BOY / 2, b: [z.w / DOKU[0] / 2, z.h / DOKU[1] * BOY / 2], aci: -z.egik, z0: z }; }
    /** Kitabın ekrandaki üst ve alt kenarı */
    boylar() { return [this.ekran([0, 0.05, -0.70])[1], this.ekran([0, 0.05, 0.71])[1]]; }
    /** Boş sayfanın karesine dokunuldu mu */
    boskarede(px, py) { const b = this.bosNo(this.sayfa); if (b < 0 || b === BOSLAR.length - 1 || this.sayfa < 0) return false; const k = bosKare(b), a = this.ekran(this.sayfaNokta(k.cx - k.w / 2, k.cy - k.w / 2, [0, 0, 0])), c = this.ekran(this.sayfaNokta(k.cx + k.w / 2, k.cy + k.w / 2, [0, 0, 0])); return px > a[0] - 6 && px < c[0] + 6 && py > a[1] - 6 && py < c[1] + 6; }
    esyada(px, py) { const e = this.esyaYer(this.sayfa); if (!e || this.sayfa < 0) return false; const o = this.ekran([e.x, e.y, e.z]); return Math.abs(px - o[0]) < e.b[0] * this.S + 8 && Math.abs(py - o[1]) < e.b[1] * this.S * Math.cos(EGIM) + 8; }
    async esyaDoku(k, bantli) { const d = this.liste[k], r = d.foto || d.pul ? await this.resim(d) : null; const t = this.s.doku(); this.s.dokuYukle(t, esyaCiz(d, this.duzen(k), r, bantli), false, true); this.netlik(t); return t; }
    /** Yakından bakışta fotoğrafın eni ve ortası (css px). yaziPay: altındaki yazının boyu */
    yakinYer(k) { const y = this.esyaYer(k), b = (this.yakinSon || this.alt) - this.ust - (this.yaziPay || 0) - 40, en = Math.min(this.s.en * 0.88, 520, b * y.b[0] / y.b[1]), boy = en * y.b[1] / y.b[0], bosluk = Math.max(0, b - boy); const orta = this.ust + 24 + bosluk * 0.36 + boy / 2; return { en, orta, alt: orta + boy / 2 }; }
    /** Yaklaştır: fotoğraf bandıyla kalkar, ekranın ortasına büyür */
    async yaklas(k = this.sayfa) { const t = await this.esyaDoku(k, true); if (!this.acik) return; this.esya = { k, t, e: 0 }; await this.s.oynat(this.s.sakinHareket ? 0.01 : 0.52, (p) => { this.esya.e = cik(p); this.yakin = yum(p); }); }
    async uzaklas() { const o = this.esya; if (!o) return; const e0 = o.e, y0 = this.yakin; await this.s.oynat(this.s.sakinHareket ? 0.01 : 0.40, (p) => { o.e = e0 * (1 - yum(p)); this.yakin = y0 * (1 - p); }); this.esya = null; this.yakin = 0; this.gl.deleteTexture(o.t); this.s.uyan(); }
    /** Yeni anı: fotoğraf sayfaya süzülür, bantlar yatırılıp bastırılır */
    async yapistir(k = 0) {
      const t = await this.esyaDoku(k, false), z = this.duzen(k), sk = this.s.sakinHareket; this.sayfaDoku(k, true); const o = this.esya = { k, t, e: 1, kon: true }; this.yakin = 0.55; await this.s.oynat(sk ? 0.01 : 0.20, (p) => { o.gir = p; });
      await this.s.oynat(sk ? 0.01 : 0.95, (p) => { o.e = 1 - yum(p); this.yakin = 0.55 * (1 - p); }); o.e = 0; this.titre?.('hafif'); await this.s.oynat(0.16, (p) => { this.basinc = Math.sin(p * PI) * 0.7; });
      for (const b of z.bantlar) { const bt = this.s.doku(); this.s.dokuYukle(bt, bantCiz(b.no, b.s), false, true); const q = { b, t: bt, y: 0, in: 0 }; this.bantlar.push(q); await this.s.oynat(sk ? 0.01 : 0.26, (p) => { q.in = cik(p); }); await this.s.oynat(sk ? 0.01 : 0.52, (p) => { q.y = yum(p); this.basinc = 0.5 * Math.sin(PI * p); }); this.titre?.('orta'); await this.s.oynat(0.12, () => {}); }
      if (this.liste[k]?.pul && this.liste[k].gun) await this.damgaBas(k, o);
      this.basinc = 0; await this.s.oynat(0.05, () => {}); this.esya = null; this.gizli = -1; for (const q of this.bantlar) this.gl.deleteTexture(q.t); this.bantlar = []; this.gl.deleteTexture(o.t); this.s.uyan();
    }

    /** Posta damgası yukarıdan iner, pula ve sayfaya birlikte basılır */
    async damgaBas(k, o) {
      const d = this.liste[k], z = this.duzen(k), N = 512, [c, x] = bezi(N, N), yr = z.w * 0.34; x.scale(N / (2 * yr), N / (2 * yr)); x.translate(yr - z.w * 0.800, yr - z.w * 0.925); g.Pul.damgaCiz(x, z.w, d.gun, tohum(d.id)); const t = this.s.doku(); this.s.dokuYukle(t, c, false, true);
      const X = (0.300 * z.w) * Math.cos(z.egik) - (0.425 * z.w) * Math.sin(z.egik) + z.cx, Y = (0.300 * z.w) * Math.sin(z.egik) + (0.425 * z.w) * Math.cos(z.egik) + z.cy; const m = this.muhur = { k, t, h: 1, o: 0, b: 1, X, Y, R: yr / DOKU[0], aci: z.egik }; let vur = false;
      await this.s.oynat(this.s.sakinHareket ? 0.01 : 0.55, (e) => { m.h = e < 0.6 ? Math.pow(1 - e / 0.6, 1.6) : 0; m.o = Math.min(1, e * 4); m.b = 1 + 0.35 * m.h; if (!vur && e >= 0.6) { vur = true; this.titre?.('orta'); } this.basinc = e > 0.6 ? 0.8 * Math.sin((e - 0.6) / 0.4 * PI) : 0; }); const yeni = await this.esyaDoku(k, true); this.gl.deleteTexture(o.t); o.t = yeni; this.muhur = null; this.gl.deleteTexture(t);
    }

    /* ---------- çizim ---------- */
    /** Kitapsız masa: mum yanarken (0) ve sönükken (1) ayrı pişer */
    fon(sonuk = 0) {
      const s = this.s, ad = [s.en, s.boy, this.S, this.cy].map((v) => Math.round(v * 10)).join(), gl = this.gl; if (this.fonAd !== ad) { this.fonAd = ad; for (const t of this.fonlar ?? []) if (t) gl.deleteTexture(t); this.fonlar = []; clearTimeout(this.fonHaz); this.fonHaz = setTimeout(() => { if (this.acik && !this.yaprak && this.fonAd === ad) this.fon(1); }, 1400); }
      if (this.fonlar[sonuk]) return this.fonlar[sonuk]; const r = Math.min(2, s.r || 1), W = Math.round(s.en * r), H = Math.round(s.boy * r); const doku = this.fonlar[sonuk] = s.doku(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      const ms = gl.createFramebuffer(), rb = [gl.createRenderbuffer(), gl.createRenderbuffer()]; gl.bindFramebuffer(gl.FRAMEBUFFER, ms); [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(([f, a], i) => { gl.bindRenderbuffer(gl.RENDERBUFFER, rb[i]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, f, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, rb[i]); });
      gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); let { p, u } = this.pr.masa; gl.useProgram(p); this.ortak(u, W, H, r); gl.uniform1f(u.sonuk, sonuk); gl.uniform3fv(u.masa, this.tema.masa); gl.bindVertexArray(s.bos); gl.enable(gl.SCISSOR_TEST); for (let i = 0; i < 8; i++) { const a = Math.floor(H * i / 8), b = Math.floor(H * (i + 1) / 8); gl.scissor(0, a, W, b - a); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.SCISSOR_TEST);
      gl.enable(gl.DEPTH_TEST); const m = s.mekan; ({ p, u } = m.pr.esya); gl.useProgram(p); gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniform3fv(u.goz, this.goz); gl.uniform3fv(u.isik, ISIK); gl.uniform1f(u.sonuk, sonuk); const koy = (ag, tur, M) => { gl.uniform1f(u.tur, tur); gl.uniform1f(u.net, 1); gl.uniformMatrix4fv(u.model, false, M); gl.bindVertexArray(ag.vao); gl.drawElements(gl.TRIANGLES, ag.say, gl.UNSIGNED_SHORT, 0); }; const M = g.donusumMat, Q = F.qeksen; const mm = M([this.mum[0], 0, this.mum[2]], [0, 0, 0, 1], this.mumBoy); koy(m.tabak, 0, mm); const mk = new Float32Array(mm); mk[5] *= 0.62; koy(m.mum, 1, mk); const fk = new Float32Array(mm); fk[13] = -this.mumBoy * 0.855 * 0.38; koy(m.fitil, 2, fk);
      m.takimCiz((k) => this.ortak(k, W, H, r), (q) => this.ekran(q), W, H, r, { mum: this.mum, isik: ISIK, mumG: 1 - sonuk, sonuk, hokka: { ...this.takim.hokka, mur: this.tema.mur, sog: this.tema.sog } });
      const f2 = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, doku, 0); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, f2); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.deleteFramebuffer(ms); gl.deleteFramebuffer(f2); rb.forEach((x) => gl.deleteRenderbuffer(x)); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return doku;
    }
    ortak(u, W, H, r) { const gl = this.gl; gl.uniform2f(u.boy, W, H); gl.uniform2f(u.merkez, this.cx * r, this.cy * r); gl.uniform1f(u.odak, this.odak * r); gl.uniform3fv(u.goz, this.goz); gl.uniform3fv(u.mum, [this.mum[0], this.mum[1], this.mum[2]]); gl.uniformMatrix3fv(u.bakisT, false, this.bakT); if (u.isik) gl.uniform3fv(u.isik, ISIK); }
    ciz() {
      const mm = this.s.mekan.surpriz; mm?.zaman(); const gece = mm ? mm.sonuk : 0;
      const s = this.s, gl = this.gl, t = s.sakinHareket ? 0 : this.t, al = (mm ? mm.isik : 0.92) * (1 - gece), fon2 = gece > 0 ? this.fon(1) : null, fon = this.fon(), M = g.donusumMat, Q = F.qeksen; const ac = this.acilma, sirt = this.sirt, dus = (1 - cik(this.giris)); const kalk = dus * 0.55, don = dus * 0.16;
      gl.bindFramebuffer(gl.FRAMEBUFFER, s.fbo); gl.viewport(0, 0, s.W, s.H); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fon);
      let { p, u } = this.pr.fon; gl.useProgram(p); this.ortak(u, s.W, s.H, s.r); gl.uniform1i(u.fon, 0); gl.uniform1f(u.parlak, 1); const kapY = KAPAK * 2 + this.kal; gl.uniform1f(u.sag, sirt + 1.035); gl.uniform1f(u.sol, sirt - 1.035); gl.uniform1f(u.yuk, (ac > 0.5 ? this.ustY(1) : kapY) + kalk); gl.uniform1f(u.yukSol, ac > 0.55 ? kar(0.5, this.ustY(0), sinir((ac - 0.55) / 0.45)) : 0); const a = this.ekran([this.mum[0], 0.285 * this.mumBoy / 0.46, this.mum[2]]); gl.uniform4f(u.alev, a[0] * s.r, a[1] * s.r, 0, al); gl.uniform1f(u.sonuk, gece); gl.uniform1i(u.fon2, 2); if (fon2) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, fon2); gl.activeTexture(gl.TEXTURE0); } gl.bindVertexArray(s.bos); gl.drawArrays(gl.TRIANGLES, 0, 3); this.mumYer = a; mm?.kitapMumu(this, a);
      gl.enable(gl.DEPTH_TEST); const G = carp(tasi(0, kalk, -dus * 0.10 + (this.inis || 0)), donusumY(don));
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW); // kameraya sırtını dönen dik yüzler çizilmez
      // kapaklar ve sırt
      const isikU = (u2) => { gl.uniformMatrix4fv(u2.vp, false, this.vp); gl.uniform3fv(u2.goz, this.goz); gl.uniform3fv(u2.isik, ISIK); gl.uniform3fv(u2.mum, [this.mum[0], this.mum[1] + 0.05, this.mum[2]]); gl.uniform1f(u2.parlak, 1); gl.uniform1f(u2.alev, al); gl.uniform1f(u2.gece, gece); };
      const oz = this.kapak.ozel; ({ p, u } = oz ? this.pr.ozel.ciz : this.pr.deri); gl.useProgram(p); isikU(u); if (oz) gl.uniform1f(u.wb, 0.82); gl.uniform1i(u.egim, 0); gl.uniform1i(u.renk, 1); gl.uniform3fv(u.yalR, this.kapak.yaldiz); gl.uniform3fv(u.astar, this.kapak.astar); gl.uniform3fv(u.kenarR, this.kapak.koyu); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.renk); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.egim); gl.uniform1f(u.guz, Math.sin(t * 0.35) * 0.28 + dus * 1.4 - 0.1);
      const deri = (ag, m, dik, ic) => { const w = carp(G, m); gl.uniformMatrix4fv(u.model, false, w); gl.uniformMatrix3fv(u.dn, false, [w[0], w[1], w[2], w[8], w[9], w[10], w[4], w[5], w[6]]); gl.uniform1f(u.dik, dik); gl.uniform1f(u.ic, ic); gl.bindVertexArray(ag.vao); gl.drawElements(gl.TRIANGLES, ag.say, gl.UNSIGNED_SHORT, 0); };
      deri(this.kapakAg, tasi(sirt + 0.515, KAPAK / 2, 0), 0, 0); const th = PI * ac, hy = kar(kapY - KAPAK / 2, KAPAK / 2, yum(ac)), kx = sirt - 0.012; deri(this.kapakAg, carp(tasi(kx, hy, 0), carp(M([0, 0, 0], Q(0, 0, 1, th), 1), tasi(0.5225, 0, 0))), 0, 1);
      { this.sirtKur(ac, sirt, kapY, th, kx, hy); gl.disable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.sirtRenk); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sirtEgim); deri(this.sirtAg, tasi(0, 0, 0), 1, 0); gl.enable(gl.CULL_FACE); }
      // sayfa blokları
      ({ p, u } = this.pr.blok); gl.useProgram(p); isikU(u); gl.uniform4fv(u.kenar, this.kapak.kenar ?? [0, 0, 0, 0]); const blok = (x0, en, h) => { if (h < 0.004) return; const m = new Float32Array([en, 0, 0, 0, 0, h, 0, 0, 0, 0, 1, 0, x0 + en / 2, KAPAK + h / 2, 0, 1]); gl.uniform1f(u.kal, h); gl.uniformMatrix4fv(u.model, false, carp(G, m)); gl.bindVertexArray(this.blokAg.vao); gl.drawElements(gl.TRIANGLES, this.blokAg.say, gl.UNSIGNED_SHORT, 0); };
      const hs = this.ustY(1) - KAPAK - 0.008, hl = this.ustY(0) - KAPAK - 0.008; { const x0 = kar(0.055, 0.11, yum(sinir(ac * 6))); blok(sirt + x0, 0.99 - x0, ac < 0.02 ? this.kal : hs); } if (ac > 0.9) blok(sirt - 0.99, 0.880, hl);
      gl.disable(gl.CULL_FACE); gl.frontFace(gl.CCW); this.kurdele(G, sirt, ac);
      // sayfalar: alttan üste
      if (ac > 0.004) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); ({ p, u } = this.pr.sayfa); gl.useProgram(p); isikU(u); gl.uniformMatrix4fv(u.model, false, G); gl.uniform1i(u.doku, 0); gl.uniform1i(u.grain, 3); gl.uniform1i(u.notD, 4); gl.uniform2f(u.notT, -1, 0); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.notAn?.doku ?? s.grain); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, s.grain); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(u.tur, 0); gl.uniform1f(u.solma, 1); const Y = this.yaprak, cev = Y && Y.k >= 0 ? Y : null; const kes = cev ? this.kesit(cev.t, 0.5, 17, this.ustY(1) * 0.5) : null;
        const eg = new Float32Array(36); let gv = 0; if (cev) { kes.forEach((q, i) => eg.set([q[0] + sirt, q[1]], i * 2)); gv = Math.sin(PI * sinir(cev.t)) ** 0.5; } else if (Y) { for (let i = 0; i < 18; i++) { const q = i / 17 * 1.03; eg.set([kx + Math.cos(th) * q, hy + Math.sin(th) * q], i * 2); } gv = ac < 0.98 ? 1 : 0; } gl.uniform2fv(u['egri[0]'], eg); gl.uniform1f(u.egriVar, gv);
        const kb = (o) => { const e = o && this.esyaUcus(o); return e ? [e.c[0], e.c[2], e.don, Math.max(0, e.c[1] - this.ustY(1))].concat(e.b0) : null; }; const k1 = kb(this.esya?.e < 0.9 || this.esya?.kon ? this.esya : null), bk = this.bantlar.find((q) => q.y < 1), k2 = bk ? this.bantKutu(bk) : null; gl.uniform4fv(u.kutu, k1 ? k1.slice(0, 4) : [0, 0, 0, 0]); gl.uniform2fv(u.kutuB, k1 ? k1.slice(4) : [0, 0]); gl.uniform4fv(u.kutu2, k2 ? k2.slice(0, 4) : [0, 0, 0, 0]); gl.uniform2fv(u.kutuB2, k2 ? k2.slice(4) : [0, 0]);
        const alt = cev ? cev.altta ?? cev.k + 1 : Math.max(0, this.sayfa); gl.uniform1f(u.arkasi, alt % 7); gl.uniform1f(u.taban, this.ustY(1)); gl.bindTexture(gl.TEXTURE_2D, this.sayfaDoku(alt, this.esya?.k !== alt && this.gizli !== alt)); this.fotoYeri(u, alt); const Ys = this.sutun(1), na = this.notAn, notlu = na && na.k === alt && !cev; if (notlu) { gl.uniform4fv(u.notK, na.uv); gl.uniform3fv(u.notM, na.renk); gl.uniform2f(u.notT, na.T, na.sure); } this.ag((x, v, P, o, i) => { P[o] = sirt + x; P[o + 1] = Ys[i]; P[o + 2] = (v - 0.5) * BOY; }); if (notlu) { gl.uniform2f(u.notT, -1, 0); }
        if (ac > 0.9 && (cev ? cev.k > 0 : this.sayfa > 0)) { gl.uniform1f(u.taban, this.ustY(0)); gl.uniform1f(u.arkasi, 2); gl.bindTexture(gl.TEXTURE_2D, this.bosDoku()); const Yl = this.sutun(0); this.ag((x, v, P, o, i) => { P[o] = sirt - x; P[o + 1] = Yl[i]; P[o + 2] = (v - 0.5) * BOY; }); }
        if (cev) { gl.uniform1f(u.egriVar, 0); gl.uniform2f(u.kutuB, 0, 0); const on = cev.on ?? cev.k; gl.uniform1f(u.arkasi, on % 7); gl.bindTexture(gl.TEXTURE_2D, this.sayfaDoku(on)); this.fotoYeri(u, on); const dil = this.dil ??= new Float64Array((NX + 1) * (NY + 1) * 2), uz = this.usler ??= Float64Array.from({ length: NX }, (_, i) => Math.pow((i + 0.5) / NX, 0.85)), t = cev.t, sn = 0.15 * Math.sin(PI * sinir(t)), y0 = this.ustY(1) * 0.55; for (let j = 0, o = 0; j <= NY; j++) { const T = sinir(t + (j / NY - 0.5) * sn), ae = PI * sinir(T * 1.28), as = PI * sinir(T * 1.28 - 0.28); let x = 0, y = y0; dil[o++] = 0; dil[o++] = y0; for (let i = 0; i < NX; i++) { const a = as + (ae - as) * uz[i]; x += Math.cos(a) / NX; y += Math.sin(a) / NX; dil[o++] = x; dil[o++] = y; } } const w = yum(sinir(cev.t / 0.10)) * yum(sinir((1 - cev.t) / 0.10)); const Yd = this.sutun(t < 0.5 ? 1 : 0), yd = t < 0.5 ? 1 : -1; this.ag((x, v, P, o, i, j) => { const k = (j * (NX + 1) + i) * 2, qx = dil[k], qy = dil[k + 1]; P[o] = sirt + kar(yd * x, qx, w); P[o + 1] = yumMax(kar(Yd[i] + 0.003, qy, w), (qx < 0 ? this.solY(-qx) : this.sagY(qx)) + 0.007, 0.012); P[o + 2] = (v - 0.5) * BOY; }); }
        if (this.esya) this.esyaCiz3(u); for (const q of this.bantlar) this.bantCiz3(u, q);
        if (this.muhur && !cev && this.muhur.k === alt) { const m = this.muhur, R = (m.R ?? MUHUR[2] * 1.39 / DOKU[0]) * m.b, X = sirt + (m.X ?? MUHUR[0]) / DOKU[0], Z = ((m.Y ?? MUHUR[1]) / DOKU[1] - 0.5) * BOY, Y = this.ustY(1) + (m.X ? 0.008 : 0.004) + m.h * 0.42, mc = Math.cos(m.aci ?? 0), ms = Math.sin(m.aci ?? 0); gl.uniform1f(u.tur, 2); gl.uniform1f(u.egriVar, 0); gl.uniform1f(u.solma, m.o); gl.bindTexture(gl.TEXTURE_2D, m.t); this.ag((x, v, P, o) => { const a = (x * 2 - 1) * R, b = (v * 2 - 1) * R; P[o] = X + a * mc - b * ms; P[o + 1] = Y; P[o + 2] = Z + a * ms + b * mc; }); gl.uniform1f(u.solma, 1); }
        gl.disable(gl.BLEND);
      }
      if (this.tuy && !(this.esya?.kon)) { this.tuy.ciz(gece, al); if (this.konuk?.mod !== 'yok') this.konuk?.ciz(gece, al); }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.fbo2); gl.blitFramebuffer(0, 0, s.W, s.H, 0, 0, s.W, s.H, gl.COLOR_BUFFER_BIT, gl.NEAREST); const son = (bula, los) => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, s.W, s.H); gl.disable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.sahneDoku); if (bula > 0.01) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); const { p: P, u: v } = this.pr.son; gl.useProgram(P); gl.uniform1i(v.arka, 0); gl.uniform2f(v.boy, s.W, s.H); gl.uniform1f(v.bula, bula); gl.uniform1f(v.los, los); gl.uniform1f(v.ust, Math.max(1, this.ust) * s.r); gl.uniform1f(v.alt, Math.max(1, s.boy - this.alt) * s.r); gl.bindVertexArray(s.bos); gl.drawArrays(gl.TRIANGLES, 0, 3); };
      son(this.esya?.kon ? 0 : this.yakin, this.los * (1 - 0.10 * (this.sus ?? 0)) * (1 - 0.72 * this.yakin * (this.esya?.kon ? 0.25 : 1)));
      // öne gelen fotoğraf keskin kalır: arka yumuşadıktan sonra üstüne çizilir
      if (this.esya && this.yakin > 0) { gl.bindFramebuffer(gl.FRAMEBUFFER, s.fbo); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); ({ p, u } = this.pr.sayfa); gl.useProgram(p); this.esyaCiz3(u); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.fbo2); gl.blitFramebuffer(0, 0, s.W, s.H, 0, 0, s.W, s.H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindTexture(gl.TEXTURE_2D, s.sahneDoku); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); const h = s.pr.hava; gl.useProgram(h.p); gl.uniform1i(h.u.arka, 0); gl.uniform2f(h.u.boy, s.W, s.H); gl.uniform1f(h.u.olcek, this.S * 0.5 * s.r); gl.uniform1f(h.u.guc, 0.42 * sinir(this.yakin * 2)); gl.bindVertexArray(s.bos); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); }
      gl.enable(gl.DEPTH_TEST);
    }
    fotoYeri(u, k) { const z = this.duzen(k), gl = this.gl; if (!z?.foto) { gl.uniform4f(u.foto, 9, 9, 0, 0); return; } gl.uniform4f(u.foto, z.cx / DOKU[0], z.cy / DOKU[1], z.w / 2 / DOKU[0], z.h / 2 / DOKU[1] * BOY); gl.uniform1f(u.fotoAci, z.egik); }
    bosDoku() { if (!this.bosD) { this.bosD = this.s.doku(); this.s.dokuYukle(this.bosD, kagit(), false, true); this.netlik(this.bosD); } return this.bosD; }
    /** Eşyanın o anki dönüşümü: sayfada yatarken 0, ekranın ortasında 1 */
    esyaUcus(o) {
      const y = this.esyaYer(o.k), e = o.e, s = this.s; if (!y) return null; const { en: enPx, orta } = this.yakinYer(o.k), d = this.S * y.b[0] * 2 * UZAK / enPx, h = this.dunya(this.cx + (o.sx || 0), orta + (o.sy || 0), d);
      const c = [kar(y.x, h[0], e), kar(y.y, h[1], e) + 0.10 * Math.sin(PI * e), kar(y.z, h[2], e)]; const q = F.qcarp(F.qeksen(1, 0, 0, EGIM * e), F.qeksen(0, 1, 0, y.aci * (1 - e * 0.8) + (o.kon ? 0.10 * e : 0))); return { c, q, w: y.w, h: y.h, don: -y.aci * (1 - e * 0.8), b0: y.b, kiv: Math.sin(PI * e) * 0.05 };
    }
    esyaCiz3(u) { const e = this.esyaUcus(this.esya); if (!e) return; const gl = this.gl; gl.uniform1f(u.solma, this.esya.kon ? this.esya.gir ?? 0 : 1); gl.enable(gl.DEPTH_TEST); gl.uniform1f(u.tur, 1); gl.uniform1f(u.egriVar, 0); gl.uniform2f(u.kutuB, 0, 0); gl.uniform2f(u.kutuB2, 0, 0); gl.bindTexture(gl.TEXTURE_2D, this.esya.t); this.ag((x, v, P, o) => { const p = F.qdon(e.q, [(x - 0.5) * 2 * e.w, e.kiv * ((x - 0.5) ** 2 * 4 - 0.4), (v - 0.5) * 2 * e.h]); const X = e.c[0] + p[0], ic = X - this.sirt; P[o] = X; P[o + 1] = Math.max(e.c[1] + p[1], ic > 0 && ic < 1 ? this.sagY(ic) + 0.0025 : 0); P[o + 2] = e.c[2] + p[2]; }); gl.uniform1f(u.tur, 0); gl.uniform1f(u.solma, 1); }
    bantYer(q) { const e = this.esyaYer(this.esya?.k ?? 0), b = q.b, c = Math.cos(-e.aci), s = Math.sin(-e.aci), X = b.x / DOKU[0], Z = b.y / DOKU[1] * BOY; return { x: e.x + X * c - Z * s, z: e.z + X * s + Z * c, y: e.y + 0.004, aci: e.aci - b.aci, L: b.en / DOKU[0], G: 60 / DOKU[0] }; }
    bantKutu(q) { const y = this.bantYer(q); return [y.x, y.z, -y.aci, 0.05 * (1 - q.y) + 0.12 * (1 - q.in), y.L / 2 * (0.25 + 0.75 * q.in), y.G / 2]; }
    /** Bant bir ucundan yatar, kalanı kıvrık durur; y ilerledikçe düzleşir */
    bantCiz3(u, q) { const gl = this.gl, y = this.bantYer(q), c = Math.cos(y.aci), s = Math.sin(y.aci), l = [[0, 0]]; let X = 0, Y = 0; for (let i = 0; i < NX; i++) { const w = (i + 0.5) / NX, a = sinir((w - q.y * 1.25 + 0.12) * 2.4) * 1.15 * (1 - q.y); X += Math.cos(a) / NX * y.L; Y += Math.sin(a) / NX * y.L; l.push([X, Y]); } const kalk = (1 - q.in) * 0.16; gl.uniform1f(u.tur, 2); gl.uniform1f(u.solma, sinir(q.in * 3)); gl.uniform2f(u.kutuB, 0, 0); gl.uniform2f(u.kutuB2, 0, 0); gl.bindTexture(gl.TEXTURE_2D, q.t); this.ag((x, v, P, o) => { const p = l[Math.round(x * NX)], a = p[0] - y.L / 2, b = (v - 0.5) * y.G; const X = y.x + a * c + b * s; P[o] = X; P[o + 1] = Math.max(y.y, this.sagY(X - this.sirt) + 0.0045) + p[1] + kalk; P[o + 2] = y.z - a * s + b * c; }); gl.uniform1f(u.solma, 1); gl.uniform1f(u.tur, 0); }
    /** Saten kurdele: sayfaların arasından çıkar, alttan masaya sarkar */
    kurdele(G, sirt, ac) {
      const gl = this.gl, { p, u } = this.pr.sayfa; gl.useProgram(p); if (!this.kurD) { const [c, x] = bezi(32, 256); const q = x.createLinearGradient(0, 0, 32, 0); this.kapak.kurdele.forEach((k, i) => q.addColorStop([0, 0.3, 0.55, 1][i], k)); x.fillStyle = q; x.fillRect(0, 0, 32, 256); for (let i = 0; i < 256; i += 2) { x.fillStyle = `rgba(255,220,190,${0.03 + (i % 4 ? 0.05 : 0)})`; x.fillRect(0, i, 32, 1); } x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.beginPath(); x.moveTo(0, 256); x.lineTo(16, 236); x.lineTo(32, 256); x.fill(); this.kurD = this.s.doku(); this.s.dokuYukle(this.kurD, c, false, true); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniformMatrix4fv(u.model, false, G); gl.uniform3fv(u.goz, this.goz); gl.uniform3fv(u.isik, ISIK); gl.uniform3fv(u.mum, this.mum); gl.uniform1f(u.parlak, 1); gl.uniform1f(u.alev, 0.92); gl.uniform1f(u.tur, 2); gl.uniform1f(u.solma, 1); gl.uniform1f(u.egriVar, 0); gl.uniform2f(u.kutuB, 0, 0); gl.uniform2f(u.kutuB2, 0, 0); gl.uniform1i(u.doku, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.kurD); const x0 = sirt + 0.20, h0 = KAPAK + this.kal * 0.5;
      this.ag((x, v, P, o) => { const y = v * this.kurBoy, dus2 = sinir((v - 0.05) / 0.45); P[o] = x0 + (x - 0.5) * 0.034 + Math.sin(v * 2.6) * 0.020 + v * v * 0.020; P[o + 1] = kar(h0, 0.006, yum(dus2)) + 0.006 * Math.sin(v * 9) * v; P[o + 2] = 0.655 + y; }); gl.disable(gl.BLEND);
    }
  }
  const yumMax = (a, b, k) => 0.5 * (a + b + Math.sqrt((a - b) * (a - b) + k * k)); // köşesiz en büyük
  const carp = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
  const tasi = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const donusumY = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
  Kitap.arac = { motifCiz, dalCiz, isimDuzeni, isimTemiz, elFont, SIRT_GLSL, BOGUM, TAM_VS, VS, ORTAK }; Kitap.KAPAKLAR = KAPAKLAR; Kitap.SECILEN = SECILEN_KAPAK; g.Kitap = Kitap;
})(globalThis);

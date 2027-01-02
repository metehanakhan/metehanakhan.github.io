/* Kavanozun sahnesi: WebGL2. Kâğıt ağı (katlama), yığın, cam, mantar tıpa, ip ve etiket, buğu, ışık. Uygulama kodu yalnız Sahne'yi kullanır. */
(function (g) {
  'use strict';
  const F = g.Fizik, { kar, sinir, yumusak } = F;
  const PI = Math.PI;

  /* ---------- 4x4 (sütun sıralı) ---------- */
  const carp = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
  const tasi = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const donustur = (c, q, s) => {
    const [x, y, z, w] = q;
    return new Float32Array([
      (1 - 2 * (y * y + z * z)) * s, 2 * (x * y + z * w) * s, 2 * (x * z - y * w) * s, 0,
      2 * (x * y - z * w) * s, (1 - 2 * (x * x + z * z)) * s, 2 * (y * z + x * w) * s, 0,
      2 * (x * z + y * w) * s, 2 * (y * z - x * w) * s, (1 - 2 * (x * x + y * y)) * s, 0,
      c[0], c[1], c[2], 1]);
  };

  /* ---------- gölgelendiriciler ---------- */
  const ORTAK = `#version 300 es
precision highp float;
float has(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gur(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(has(i),has(i+vec2(1,0)),f.x),mix(has(i+vec2(0,1)),has(i+vec2(1,1)),f.x),f.y);}
float bul(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*gur(p);p=p*2.03+17.;a*=.5;}return s;}
`;
  const AG_VS = ORTAK + `
layout(location=0) in vec3 konum; layout(location=1) in vec3 normal; layout(location=2) in vec2 uv;
layout(location=3) in mat4 model; layout(location=7) in vec4 renk; layout(location=8) in vec2 ek;
uniform mat4 vp; uniform vec3 orta;
out vec3 N; out vec3 P; out vec2 U; out vec4 R; out vec2 E;
void main(){vec4 w=model*vec4(konum-orta,1.);N=mat3(model)*normal;P=w.xyz;U=uv;R=renk;E=ek;gl_Position=vp*w;}`;
  // Kâğıt: iki yüzü farklı, lifli, kat izli; ek.x örtülme, ek.y ışıma
  const KAGIT_FS = ORTAK + `
in vec3 N; in vec3 P; in vec2 U; in vec4 R; in vec2 E; out vec4 o;
uniform vec3 goz; uniform sampler2D yazi; uniform sampler2D grain; uniform float yaziVar, yanma, solma, ilik, kayik, yakin, kapanan, gecis; uniform sampler2D yazi2; uniform vec4 izler; uniform vec3 isik;
void main(){
  bool on=gl_FrontFacing; vec3 n=normalize(N); if(!on)n=-n;
  vec3 v=normalize(goz-P);
  // yırtık kenar: çizgi düz bitmez
  vec2 k=min(U,1.-U); float ucu=min(k.x,k.y*.74); vec4 d1=texture(grain,U*vec2(1.3,1.)), d2=texture(grain,U*vec2(5.1,3.9)+.37); float tirtik=yakin>.001?-1.:.004+.009*d2.r+.003*d1.a; if(ucu<tirtik)discard;
  float lif=d2.r, ince=d1.a;
  // hafif buruşma
  n=normalize(n+vec3(d1.gb-.5,0.)*mix(.3,.09,yakin));
  vec3 kagit=R.rgb*(.955+.05*lif+.03*ince);
  // elde yapılmış kâğıdın tek tük lifi
  if(yakin>.001){ vec2 q=U*vec2(26.,19.); vec2 h=floor(q); vec2 f=fract(q)-.5; float a=has(h)*6.28; f=mat2(cos(a),-sin(a),sin(a),cos(a))*f; f.y+=f.x*f.x*(has(h+3.)-.5)*1.6; float l=smoothstep(.035,.008,abs(f.y))*smoothstep(.34,.16,abs(f.x))*step(.72,has(h+7.)); kagit*=1.+l*mix(-.15,.07,step(.5,has(h+11.))); }
  if(yaziVar>.5){vec4 t=texture(yazi,U); if(gecis>0.)t=mix(t,texture(yazi2,U),gecis); float mur=t.a*(yakin>.001?.86+.14*smoothstep(.25,.6,lif):1.); kagit=mix(kagit,t.rgb,mur*(on?1.:.17));}
  // kat izleri: çizgi değil, yumuşak bir çöküntü
  vec4 q4=abs(vec4(U.y-.66667,U.y-.33333,U.x-.5,U.x-.25)); vec4 g4=exp(-pow(q4/vec4(.011,.011,.0085,.0085),vec4(2.)));
  vec4 y4=vec4(U.y-.66667,U.y-.33333,U.x-.5,U.x-.25)/vec4(.012,.012,.009,.009); vec4 r4=y4*exp(-y4*y4);
  kagit*=1.-.05*dot(g4,izler)+.13*dot(r4,izler);
  // katlanan parçanın alttaki yüze düşen gölgesi
  if(on)kagit*=1.-.34*kapanan*exp(-max(.3333-U.y,0.)*26.)*step(U.y,.3333);
  kagit*=mix(1.07,1.,smoothstep(.0,.008,ucu-tirtik))*mix(.86,1.,smoothstep(.0,.05,ucu));
  float d=max(dot(n,isik),0.), dolgu=.5+.5*n.y;
  float ters=max(dot(-n,isik),0.)*.22; // ışık kâğıdın içinden de geçer
  vec3 c=kagit*(vec3(.22,.24,.26)+vec3(.13,.15,.165)*dolgu+vec3(.99,.93,.845)*(d*.93+ters));
  float sicak=pow(max(dot(n,normalize(vec3(.85,.05,.35))),0.),2.);
  c+=kagit*vec3(1.,.6,.26)*sicak*.2;
  c+=vec3(.8,.9,.95)*pow(1.-max(dot(n,v),0.),4.)*.06;
  c*=mix(.93,.5,E.x);
  // kavanozun içindeki sıcak ışık: yüzeyden döner, ince kâğıttan geçer
  vec3 m=vec3(kayik,.78,0.)-P; float mu=dot(m,m); m/=sqrt(mu)+.001; float icte=ilik*smoothstep(0.,.22,mu)/(1.+2.1*mu)*step(P.y,2.2);
  c+=kagit*vec3(1.,.58,.25)*icte*(.5+.42*ilik)*(.16+.5*max(dot(n,m),0.)+.5*max(dot(-n,m),0.));
  c=mix(c,kagit*vec3(1.25,.93,.6),E.y*.62)+vec3(1.,.62,.24)*E.y*.2;
  // lambaya dönen yüz beyaza patlamasın, dokusu kalsın
  if(yakin>.001){ vec3 c2=c+kagit*vec3(.27,.20,.13)*(1.-d); c2*=1.07-.15*length((U-vec2(.18,.12))*vec2(1.,.74)); float L=dot(c2,vec3(.3,.55,.15)); c2*=(L>.76?.76+.17*(1.-exp(-(L-.76)*3.2)):L)/max(L,.001); c=mix(c2,c,gecis); }
  float a=R.a*solma;
  if(yanma>0.){
    float m=bul(U*vec2(7.,5.2))*.75+.25*gur(U*40.); vec2 q=abs(U-.5)*2.; m=m*.62+.42*(1.-max(q.x,q.y));
    float f=m-yanma*1.12; if(f<0.)discard;
    float kor=smoothstep(.13,.0,f);
    c=mix(c,vec3(.98,.63,.27),kor*.8); c+=vec3(.42,.27,.12)*smoothstep(.035,.0,f); a*=smoothstep(.0,.02,f);
  }
  o=vec4(c*a,a);
}`;
  const CEVRE = `
// Camın yansıttığı oda: solda pencerenin soğuk ışığı, sağda köprünün lambaları, yukarıda ay
vec3 cevre(vec3 r){
  float az=atan(r.x,r.z), el=asin(clamp(r.y,-1.,1.));
  vec3 c=mix(vec3(.012,.026,.034),vec3(.05,.1,.125),smoothstep(-.5,.9,el));
  float px=smoothstep(-1.6,-1.53,az)*smoothstep(-.88,-.95,az), py=smoothstep(-.42,-.36,el)*smoothstep(.66,.6,el);
  float kayit=1.-smoothstep(.028,.02,abs(az+1.235))*.85; kayit*=1.-smoothstep(.024,.016,abs(el-.14))*.85;
  c+=vec3(.68,.83,.91)*px*py*kayit*(.62+.5*el);
  c+=vec3(.5,.66,.74)*.22*smoothstep(.5,.0,abs(az+1.2))*smoothstep(.9,.0,abs(el-.1));
  c+=vec3(1.,.64,.3)*.5*smoothstep(.95,1.2,az)*smoothstep(1.75,1.35,az)*smoothstep(-.5,.05,el)*smoothstep(.6,.15,el);
  return c;
}`;
  const CAM_VS = ORTAK + `
layout(location=0) in vec3 konum; layout(location=1) in vec3 normal; layout(location=2) in vec2 uv;
uniform mat4 vp; uniform mat4 model; out vec3 N; out vec3 P; out vec3 L; out vec2 U;
void main(){vec4 w=model*vec4(konum,1.);N=mat3(model)*normal;P=w.xyz;L=konum;U=uv;gl_Position=vp*w;}`;
  // Mantar tıpa: açık bal rengi, ince damarlı, üstünde küçük gözenekler. Doku konumdan hesaplanır, dikiş yeri olmaz
  const MANTAR_FS = ORTAK + `
in vec3 N; in vec3 P; in vec3 L; out vec4 o; uniform vec3 goz, isik; uniform float parlak, ilik; uniform sampler2D grain;
// gözenekler: yatay, ince, düzensiz
float goze(vec2 p,float yog){ vec2 h=floor(p),f=fract(p); float s=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j); vec2 k=h+g; if(has(k+7.7)>yog)continue; vec2 m=g+vec2(has(k+1.1),has(k+5.3))-f; float b=has(k+3.9); float a=(b-.5)*1.1; m=mat2(cos(a),-sin(a),sin(a),cos(a))*m; float r=.10+.26*b*b; float d=length(m*vec2(1.,2.1+2.2*has(k+9.2)))+(gur((p+k)*7.)-.5)*.12; s=max(s,smoothstep(r,r*.45,d)*(.55+.45*b)); } return s; }
float mdoku(vec2 p,out float g){ float a=goze(p*vec2(9.,13.),.34), b=goze(p*vec2(24.,30.)+3.7,.42)*.6; g=max(a,b); return g; }
void main(){
  vec3 n=normalize(N), v=normalize(goz-P); float az=atan(L.x,L.z); float ust=smoothstep(.55,.9,n.y);
  vec2 p=ust>.5?L.xz*1.05+11.:vec2(az*.68,L.y);
  float g,gx,gy; mdoku(p,g); mdoku(p+vec2(.006,0.),gx); mdoku(p+vec2(0.,.006),gy);
  vec3 t=ust>.5?vec3(1.,0.,0.):vec3(cos(az),0.,-sin(az)), bt=ust>.5?vec3(0.,0.,1.):vec3(0.,1.,0.);
  vec4 d1=texture(grain,p*vec2(2.2,3.1)), d2=texture(grain,p*vec2(7.,9.)+.4);
  n=normalize(n+(t*(gx-g)+bt*(gy-g))*.75+(t*(d2.g-.5)+bt*(d2.b-.5))*.22);
  // büyüme damarları: hafif koyulaşan yatay bantlar
  float bant=bul(vec2(p.x*1.1,p.y*13.+bul(p*3.)*1.6));
  vec3 c=mix(vec3(.70,.515,.35),vec3(.87,.70,.505),d1.r*.65+bant*.45); c=mix(c,vec3(.60,.40,.245),smoothstep(.55,.8,bant)*.28);
  c*=.93+.14*d2.a*d2.r+.05*(d2.r-.5); c=mix(c,vec3(.33,.20,.115),g*.72);
  float d=max(dot(n,isik),0.), s=pow(max(dot(reflect(-v,n),isik),0.),10.);
  float kose=exp(-pow((length(L.xz)-.694)/.02,2.))*smoothstep(2.7,2.76,L.y);
  c=c*(vec3(.2,.225,.25)+vec3(.05,.06,.07)*n.y+vec3(1.,.92,.81)*d*.9)+c*vec3(1.,.6,.3)*(.24*pow(max(dot(n,normalize(vec3(.9,.1,.3))),0.),2.)+ilik*.5*max(-n.y,0.))+vec3(1.,.93,.82)*s*.035+c*kose*.16;
  c*=mix(.5,1.,smoothstep(2.36,2.47,L.y+.02*sin(az*3.))); // ağzın gölgesi
  o=vec4(c*parlak,1.);
}`;
  // Kenevir ip: bükümlü teller geometride, lifler burada
  const IP_FS = ORTAK + `
in vec3 N; in vec3 P; in vec3 L; in vec2 U; out vec4 o; uniform vec3 goz, isik; uniform float parlak, ilik; uniform sampler2D grain;
void main(){ vec3 n=normalize(N), v=normalize(goz-P); float cukur=U.y; vec4 l=texture(grain,vec2(U.x*3.,U.x*.7+cukur*1.7)), l2=texture(grain,vec2(U.x*13.+cukur*5.,cukur*.9+U.x*2.));
  n=normalize(n+(l2.rgb-.5)*.5); float d=max(dot(n,isik),0.);
  vec3 c=mix(vec3(.55,.42,.28),vec3(.90,.76,.55),clamp(l.r*.55+l2.r*.5,0.,1.)); c*=mix(.42,1.08,smoothstep(.0,.75,cukur));
  c=c*(vec3(.21,.23,.255)+vec3(1.,.92,.81)*d*.92+vec3(1.,.6,.3)*.2*pow(max(dot(n,normalize(vec3(.9,.1,.3))),0.),2.))+c*vec3(1.,.6,.3)*ilik*.12+vec3(.8,.85,.85)*pow(1.-max(dot(n,v),0.),3.)*.05;
  o=vec4(c*parlak,1.); }`;
  // Karton etiket: golge 1 iken camın üstüne düşen yumuşak gölge
  const ETIKET_FS = `#version 300 es
precision highp float; in vec3 N; in vec3 P; in vec3 L; in vec2 U; out vec4 o; uniform sampler2D doku; uniform vec3 isik; uniform float parlak, golge, koyu;
void main(){ if(golge>.5){float a=textureLod(doku,U,4.6).a*.5+textureLod(doku,U,5.6).a*.5; vec2 k=smoothstep(vec2(0.),vec2(.12),min(U,1.-U)); o=vec4(0.,0.,0.,a*k.x*k.y*.42); return;}
  vec4 t=texture(doku,U); float d=.4+.66*max(dot(normalize(N),isik),0.); o=vec4(t.rgb*d*parlak*koyu,t.a);}`;
  // Kavanozun iç tabanı: kâğıtların değdiği yerde gölge
  const TABAN_FS = ORTAK + `
in vec3 P; in vec3 L; out vec4 o; uniform vec4 golge[14]; uniform float ilik, parlak;
void main(){ float g=0.; for(int i=0;i<14;i++){vec2 d=L.xz-golge[i].xy; g+=golge[i].w*exp(-dot(d,d)*golge[i].z);} g=min(g,.7); float r=length(L.xz);
  float hare=.8+.35*gur(L.xz*vec2(3.,9.)); vec3 c=(vec3(.225,.165,.112)*hare+vec3(1.,.6,.27)*(.16+ilik*.62)*exp(-r*r*1.7))*(1.-g); float a=smoothstep(.93,.78,r); o=vec4(c*parlak*a*.62,a*(.10+.66*g)); }`;
  // Arka cam: içeriden görünen yüz
  const ARKA_FS = ORTAK + CEVRE + `
in vec3 N; in vec3 P; in vec3 L; out vec4 o; uniform vec3 goz; uniform float parlak, ilik; uniform vec3 ton;
void main(){
  bool ustArka=L.z<0.&&L.y>2.06; if(gl_FrontFacing&&!ustArka)discard;
  vec3 n=normalize(N); vec3 v=normalize(goz-P); if(dot(n,v)<0.)n=-n;
  float nv=dot(n,v), f=pow(1.-nv,3.);
  vec3 c=cevre(reflect(-v,n))*(.05+.5*f)+vec3(.42,.6,.66)*f*.22;
  c*=mix(vec3(1.),ton,.5); c+=vec3(1.,.55,.22)*ilik*.06*exp(-pow((L.y-.6)*2.,2.));
  if(L.y<.2)c=mix(c,vec3(.075,.048,.028),.75); // dipten ceviz görünür
  c*=parlak;
  o=vec4(c,.10+.35*f);
}`;
  // Ön cam: arkasındaki resmi kırar, kenarda karartır, odayı yansıtır, buğulanır
  const ON_FS = ORTAK + CEVRE + `
in vec3 N; in vec3 P; in vec3 L; out vec4 o; uniform vec3 goz; uniform sampler2D arka, bugu; uniform vec2 boy; uniform mat3 bakis; uniform float parlak, buguVar, ilik; uniform vec3 ton;
void main(){
  bool ustArka=L.z<0.&&L.y>2.06; if(!gl_FrontFacing||ustArka)discard;
  float az=atan(L.x,L.z);
  vec3 n=normalize(N), v=normalize(goz-P);
  // elde dökülmüş cam: yüzey belli belirsiz dalgalı
  vec3 yan=vec3(cos(az),0.,-sin(az));
  float dal=gur(vec2(az*1.6+3.,L.y*2.1))-.5, dal2=gur(vec2(az*2.3+9.,L.y*1.7+5.))-.5;
  n=normalize(n+yan*dal*.05+vec3(0.,dal2*.06,0.)); float nv=max(dot(n,v),0.);
  vec2 e=(bakis*n).xy; vec2 s=gl_FragCoord.xy/boy;
  float gucu=pow(1.-nv,1.7)*.075;
  float dudak=smoothstep(2.05,2.2,L.y), dip=smoothstep(.2,.1,L.y);
  gucu+=dudak*.012; vec2 kay=-e*gucu*vec2(boy.y/boy.x,1.); kay.y+=dip*.012*(.17-L.y)*8.;
  vec3 c; c.r=texture(arka,s+kay*.99).r; c.g=texture(arka,s+kay).g; c.b=texture(arka,s+kay*1.01).b;
  // buğu
  vec2 bu=vec2(.5+az/PI2,L.y/2.5); float b=texture(bugu,bu).r*buguVar;
  if(b>.003){
    vec3 fl=textureLod(arka,s+kay,4.2).rgb*.55+textureLod(arka,s+kay,5.4).rgb*.45;
    float t=bul(bu*vec2(60.,56.))*.18+gur(bu*420.)*.07;
    vec3 sis=mix(fl*1.05,vec3(.74,.82,.84),.52+t); 
    c=mix(c,sis,b*.93);
  }
  // camın kalınlığı: silüetin içinde koyu, en dışta parlak çizgi
  float kal=smoothstep(.52,.3,nv)*smoothstep(.1,.26,nv);
  c*=1.-.5*kal; c+=vec3(.62,.78,.84)*(exp(-pow((nv-.40)/.022,2.))*.10+exp(-pow((nv-.17)/.03,2.))*.09)*smoothstep(1.98,1.8,L.y)*parlak; c=mix(c,c*ton,.25+.75*pow(1.-nv,1.3)); c+=(ton-.62)*.05*pow(1.-nv,1.5);
  float f=.04+.96*pow(1.-nv,5.);
  vec3 yd=reflect(-v,n), y=cevre(yd); y=mix(y,vec3(.20,.125,.070),smoothstep(.0,-.45,yd.y)*.85*smoothstep(.7,.2,L.y));
  c+=y*(f*.9+.17)*(1.-b*.55)*parlak;
  c+=mix(vec3(.75,.88,.93),ton,.35)*(pow(1.-nv,4.)*.36+smoothstep(.2,.04,nv)*.16)*parlak;
  // içerideki ışığın camda yayılması
  c+=vec3(1.,.57,.23)*ilik*(.07*exp(-(pow((L.y-.6)*1.5,2.)+L.x*L.x*1.3))+.14*pow(1.-nv,2.5)*exp(-pow((L.y-.6)*1.8,2.)))*parlak;
  // boyun ağzında ve ayakta toplanan ışık
  c+=vec3(.75,.88,.93)*(exp(-pow((L.y-2.345)/.018,2.))*.16+exp(-pow((L.y-.155)/.016,2.))*.2*smoothstep(.08,.6,nv)+exp(-pow((L.y-.035)/.016,2.))*.16)*parlak;
  // camın içinde kalmış minik hava kabarcıkları
  { vec2 g=vec2(az*2.6,L.y*2.6), h=floor(g), y0=fract(g)-.5; float z=has(h+4.7); vec2 q=y0-(vec2(has(h+1.3),has(h+8.1))-.5)*.7; float rr=.012+.016*has(h+2.9), d=length(q*vec2(1.,.72)); float var=step(.84,z)*smoothstep(1.95,1.8,L.y);
    c+=vec3(.8,.92,.96)*var*(smoothstep(rr,rr*.8,d)*smoothstep(rr*.45,rr*.9,d)*.16+smoothstep(rr*.4,0.,length(q-vec2(-rr*.35,rr*.35)))*.4)*parlak; }
  c+=mix(vec3(.34,.50,.57),vec3(1.,.66,.36),.12+.5*ilik+.35*max(n.x,0.))*dip*(.2+.2*gur(vec2(az*3.,L.y*18.))+.34*pow(max(n.x,0.),2.))*parlak;
  o=vec4(c,1.);
}`.replace(/PI2/g, '3.14159265');
  const TAM_VS = `#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,.99999,1.);}`;
  const RESIM_FS = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D arka; uniform vec2 boy; void main(){o=vec4(texture(arka,gl_FragCoord.xy/boy).rgb,1.);}`;
  // Havadaki kâğıt: kenarı pürüzsüz, arkasına yumuşak gölgesi düşer
  const HAVA_FS = ORTAK + `
out vec4 o; uniform sampler2D arka; uniform vec2 boy; uniform float olcek, guc;
void main(){ vec2 uv=gl_FragCoord.xy/boy; vec4 c=textureLod(arka,uv,0.); float g=0.; float d=has(gl_FragCoord.xy)*6.283;
  if(c.a<.99)for(int i=0;i<16;i++){ float f=float(i)+.5, a=f*2.39996+d*.3; g+=textureLod(arka,uv+(vec2(-.075,.13)+vec2(cos(a),sin(a))*sqrt(f/16.)*.15)*olcek/boy,0.).a; }
  g=g/16.*guc; o=vec4(c.rgb,c.a+(1.-c.a)*g); }`;
  const NOKTA_VS = `#version 300 es
layout(location=0) in vec4 konum; layout(location=1) in vec4 renk; uniform mat4 vp; uniform float olcek; out vec4 R;
void main(){R=renk;gl_Position=vp*vec4(konum.xyz,1.);gl_PointSize=konum.w*olcek;}`;
  const NOKTA_FS = `#version 300 es
precision highp float; in vec4 R; out vec4 o; void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*5.)*.55+smoothstep(.26,.1,d);a*=smoothstep(1.,.7,d)*R.a;o=vec4(R.rgb*a,0.);}`;
  const TONLAR = [[0.965, 0.92, 0.84], [0.93, 0.755, 0.745], [0.955, 0.94, 0.9], [0.965, 0.835, 0.64], [0.80, 0.79, 0.93], [0.79, 0.885, 0.88]];
  const EGIM = 0.165, UZAKLIK = 12;
  const ISIK = (() => { const v = [-0.42, 0.62, 0.66], n = Math.hypot(...v); return v.map((x) => x / n); })();
  g.SAHNE_ISIK = ISIK; g.donusumMat = donustur;
  const PAKET_OLCEK = F.PAKET / 0.262;
  /** Katlarken üç hareketin bittiği anlar (0-1); ses dosyasında bastırma 0,33. sn'de, kat oturmadan 0,06 sn önce duyulur */
  const KAT_BITIS = [0.25, 0.575, 1], KAT_ONCE = 0.39;

  const KIVRIM = [0.36, -0.26, 0.48];

  class Sahne {
    constructor(tuval) {
      this.tuval = tuval;
      const gl = this.gl = tuval.getContext('webgl2', { antialias: true, preserveDrawingBuffer: !!g.__dene, alpha: false, powerPreference: 'high-performance' });
      if (!gl) throw new Error('webgl2 yok');
      this.pr = {
        kagit: this.program(AG_VS, KAGIT_FS), mantar: this.program(CAM_VS, MANTAR_FS), ip: this.program(CAM_VS, IP_FS), etiket: this.program(CAM_VS, ETIKET_FS), taban: this.program(CAM_VS, TABAN_FS), arka: this.program(CAM_VS, ARKA_FS), on: this.program(CAM_VS, ON_FS),
        resim: this.program(TAM_VS, RESIM_FS), nokta: this.program(NOKTA_VS, NOKTA_FS), hava: this.program(TAM_VS, HAVA_FS),
      };
      this.bos = gl.createVertexArray(); this.mekan = new g.Mekan(this); if (g.Surpriz) this.mekan.surpriz = new g.Surpriz(this);
      this.ornek = gl.createBuffer(); this.tek = gl.createBuffer();
      this.indis = this.kagitIndis(); this.uvTampon = this.kagitUv(); this.grainKur();
      this.paketler = F.HALLER.map((h, hi) => {
        const k = new Float32Array(F.NOKTA * 3), n = new Float32Array(F.NOKTA * 3); const o = F.katla(h, k, n, KIVRIM[hi]);
        return { vao: this.kagitVao(k, n, this.ornek), orta: o.orta };
      });
      this.kKonum = new Float32Array(F.NOKTA * 3); this.kNormal = new Float32Array(F.NOKTA * 3);
      this.kagitTampon = [gl.createBuffer(), gl.createBuffer()];
      this.kagitAg = this.kagitVao(null, null, this.tek);
      this.cam = this.torna(F.DIS, 96);
      this.mantarAg = this.torna([[0, 2.17], [0.4, 2.17], [0.54, 2.17], [0.58, 2.173], [0.6, 2.185], [0.615, 2.23], [0.662, 2.4], [0.7, 2.68], [0.706, 2.745], [0.698, 2.774], [0.674, 2.788], [0.648, 2.794], [0.608, 2.797], [0.555, 2.7985], [0.3, 2.8], [0, 2.802]], 96);
      this.tabanAg = this.torna([[0, F.TABAN + 0.02], [0.5, F.TABAN + 0.02], [0.93, F.TABAN + 0.022]], 32);
      this.ipAg = this.ipKur(); this.levha = this.etiketAg();
      this.noktaT = gl.createBuffer(); this.noktaV = gl.createVertexArray();
      gl.bindVertexArray(this.noktaV); gl.bindBuffer(gl.ARRAY_BUFFER, this.noktaT);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
      this.yaziDoku = this.doku(); this.etiketDoku = this.doku(); this.karaDoku = this.doku(); this.karalama(); this.buguDoku = this.doku();
      this.bugu = document.createElement('canvas'); this.bugu.width = this.bugu.height = 512; this.bctx = this.bugu.getContext('2d'); this.bctx.fillRect(0, 0, 512, 512); this.buguKirli = true;

      this.yigin = new F.Yigin();
      this.yigin.carpma = (v, b) => this.carpti(v, b);
      this.kay = 0; this.kayHiz = 0; this.kayHedef = 0;   // kavanozun yana kayması (sürükleme)
      this.kapak = 0; this.kapakHedef = 0; this.ilik = 0.3;                  // 0 kapalı, 1 açık
      this.karart = 1; this.karartHedef = 1;
      this.ucan = null; this.isiklar = []; this.kivilcim = []; this.etiketSal = 0; this.etiketHiz = 0;
      this.isler = []; this.t = 0; this.sakinHareket = false; this.gorunur = 1;
      try { const e = +localStorage.getItem('kavanoz.r'); this.enR = e ? Math.min(3, e + 0.5) : undefined; } catch { /* depo yok */ }
      for (const r of this.derlenen) r.denetle(); this.derlenen = []; // hata varsa açılışta söylenir
      this.boyutla();
      this.son = performance.now(); this.calisiyor = false; this.uyan();
    }

    /* ---------- kurulum ---------- */
    program(v, f) {
      const gl = this.gl, p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); p.golge ??= []; p.golge.push(h); }
      gl.linkProgram(p); const r = { p, denetle: () => r.u };
      // Durum ilk gerekince sorulur: sormak o programın derlenmesini bekletir, hepsi önce istenince sürücü yan yana derler
      Object.defineProperty(r, 'u', { configurable: true, enumerable: true, get: () => { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(p.golge.map((h) => gl.getShaderInfoLog(h)).filter(Boolean).join(' ') || gl.getProgramInfoLog(p) || 'program'); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } Object.defineProperty(r, 'u', { value: u, enumerable: true }); return u; } });
      (this.derlenen ??= []).push(r); return r;
    }
    doku() { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
    dokuYukle(t, tuval, ters = false, mip = false) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, ters); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tuval); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
    kagitIndis() {
      const { SUTUN: S, SATIR: R } = F, d = [];
      for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i, b = a + 1, c = a + S + 1, e = c + 1; d.push(a, c, b, b, c, e); }
      const gl = this.gl, t = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, t); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(d), gl.STATIC_DRAW); this.indisSay = d.length; return t;
    }
    kagitUv() { const { SUTUN: S, SATIR: R } = F, d = []; for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) d.push(F.UX[i], F.VY[j]); const gl = this.gl, t = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, t); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); return t; }
    kagitVao(k, n, ornek) {
      const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v);
      const [kt, nt] = k ? [gl.createBuffer(), gl.createBuffer()] : this.kagitTampon;
      [[kt, k], [nt, n]].forEach(([t, d], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, t); gl.bufferData(gl.ARRAY_BUFFER, d || F.NOKTA * 12, d ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); });
      gl.bindBuffer(gl.ARRAY_BUFFER, this.uvTampon); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
      this.ornekBagla(ornek);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indis); gl.bindVertexArray(null); return v;
    }
    // örnek başına 22 sayı: 16 dönüşüm, 4 renk, 2 ek
    ornekBagla(t, bas = 0) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, t); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 88, bas + i * 16); gl.vertexAttribDivisor(3 + i, 1); } gl.enableVertexAttribArray(7); gl.vertexAttribPointer(7, 4, gl.FLOAT, false, 88, bas + 64); gl.vertexAttribDivisor(7, 1); gl.enableVertexAttribArray(8); gl.vertexAttribPointer(8, 2, gl.FLOAT, false, 88, bas + 80); gl.vertexAttribDivisor(8, 1); }
    /** Çizgiyi eksen çevresinde döndürüp ağ kurar */
    torna(cizgi, dilim, kati) {
      // Köşeleri yumuşat: her aralığa Catmull-Rom ile ara nokta
      const l = []; const n = cizgi.length;
      const ara = kati ? 3 : 5;
      for (let i = 0; i < n - 1; i++) { const a = cizgi[Math.max(0, i - 1)], b = cizgi[i], c = cizgi[i + 1], d = cizgi[Math.min(n - 1, i + 2)]; for (let k = 0; k < ara; k++) { const t = k / ara, t2 = t * t, t3 = t2 * t; l.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t2 + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t3))); } }
      l.push(cizgi[n - 1]);
      const v = [], ix = [];
      l.forEach(([r, y], j) => {
        const a = l[Math.max(0, j - 1)], b = l[Math.min(l.length - 1, j + 1)]; let nr = b[1] - a[1], ny = -(b[0] - a[0]); const m = Math.hypot(nr, ny) || 1; nr /= m; ny /= m;
        for (let i = 0; i <= dilim; i++) { const o = i / dilim * 2 * PI, s = Math.sin(o), c = Math.cos(o); v.push(Math.max(0, r) * s, y, Math.max(0, r) * c, nr * s, ny, nr * c, i / dilim, r < 0.55 && kati ? y + r * 0.5 : y * 0.5); }
      });
      for (let j = 0; j < l.length - 1; j++) for (let i = 0; i < dilim; i++) { const a = j * (dilim + 1) + i, b = a + 1, c = a + dilim + 1; ix.push(a, b, c, b, c + 1, c); }
      const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      const t = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, t); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, s, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 32, o); });
      
      const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null);
      return { vao, say: ix.length };
    }
    /** Bükümlü ip: eğri boyunca üç telli boru. uv.x uzunluk, uv.y telin sırtı (1) ya da arası (0) */
    ipKur() {
      const v = [], ix = [], r = F.zar(23);
      const boru = (yer, n, m, kalin, tel, bukum) => {
        const bas = v.length / 8, P = []; for (let i = 0; i <= n; i++) P.push(yer(i / n)); let b0 = [0, 1, 0], uz = 0;
        for (let i = 0; i <= n; i++) {
          const a = P[Math.max(0, i - 1)], c = P[Math.min(n, i + 1)]; const t = F.qbirim([c[0] - a[0], c[1] - a[1], c[2] - a[2]]); if (i) uz += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]);
          const e = b0[0] * t[0] + b0[1] * t[1] + b0[2] * t[2]; b0 = F.qbirim(b0.map((x, k) => x - t[k] * e)); const w = [t[1] * b0[2] - t[2] * b0[1], t[2] * b0[0] - t[0] * b0[2], t[0] * b0[1] - t[1] * b0[0]];
          for (let j = 0; j <= m; j++) { const o = j / m * 2 * PI, f = tel * (o - uz * bukum) / 2, sirt = Math.abs(Math.cos(f)), k = kalin * (0.66 + 0.36 * Math.pow(sirt, 0.75)), eg = -Math.sin(f) * Math.sign(Math.cos(f)) * 0.75 * (0.35 + 0.65 * (1 - sirt)), C = Math.cos(o) , D = Math.sin(o);
            const N = b0.map((x, q) => (x * C + w[q] * D) - (-x * D + w[q] * C) * -eg * 0.9 + t[q] * eg * 0.45); v.push(...P[i].map((x, q) => x + (b0[q] * C + w[q] * D) * k), ...F.qbirim(N), uz, sirt); }
        }
        for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = bas + i * (m + 1) + j; ix.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); }
      };
      // iki tur, hafif eğri sarılmış
      for (const [y, f] of [[2.128, 0.4], [2.062, 2.2]]) boru((t) => { const a = t * 2 * PI + 2.6, R = F.disYaricap(Math.min(2.12, y - 0.01)) + 0.026 + 0.003 * Math.sin(a * 5 + f); return [Math.sin(a) * R, y + 0.008 * Math.sin(a * 2 + f), Math.cos(a) * R]; }, 420, 14, 0.036, 3, 34);
      // etiketi tutan ince ip: halkadan iner, delikten geçer, geri döner
      const h = this.delik = [0, 1.975, 0.925]; const ust = [0, 2.085, 0.785];
      boru((t) => { const a = t * 2 * PI, g = Math.sin(a / 2), yan = Math.sin(a) * 0.026; return [kar(ust[0], h[0], g * g) + yan, kar(ust[1], h[1] - 0.012, g) , kar(ust[2], h[2], g) + Math.sin(a) * 0.014 + 0.012]; }, 60, 8, 0.0105, 2, 90);
      // ipten ayrılan tek tük lif
      for (let i = 0; i < 46; i++) { const a = r() * 6.28, y = 2.095 + (r() - 0.5) * 0.12, R = F.disYaricap(Math.min(2.12, y)) + 0.05, l = 0.03 + r() * 0.06, d = (r() - 0.5) * 2.2, k = r() > 0.5 ? 1 : -1; boru((t) => [Math.sin(a + t * l * k) * (R + 0.018 * Math.sin(t * 2.6)), y + t * l * d * 0.6, Math.cos(a + t * l * k) * (R + 0.018 * Math.sin(t * 2.6))], 5, 3, 0.0016, 1, 0); }
      const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao); const t = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, t); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, s, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 32, o); }); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, say: ix.length };
    }
    etiketAg() { const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao); const v = [], ix = [], N = 12, M = 6; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const x = i / N - 0.5, y = j / M; v.push(x, (0.15 - y) * 0.62, -x * x * 0.2 - (y - 0.15) * (y - 0.15) * 0.05, x * 0.4, y * 0.1 - 0.02, 1, i / N, y); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; ix.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); } const t = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, t); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, s, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 32, o); }); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, say: ix.length }; }
    /** Kapalı kâğıtlardan sızan yazı: okunmaz, yalnız el yazısı olduğu belli */
    karalama() {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 760; const x = c.getContext('2d'), r = F.zar(11); x.scale(2, 2); x.strokeStyle = '#4a382a'; x.lineCap = x.lineJoin = 'round'; x.lineWidth = 2.1;
      // eğik, ince, sözcük sözcük: harf değil ama el yazısı ritmi
      for (let s = 0; s < 9; s++) { let X = 34 + r() * 12, Y = 46 + s * 37; const son = 300 + r() * 170; while (X < son) { const n = 2 + r() * 6 | 0; x.beginPath(); x.moveTo(X, Y); for (let i = 0; i < n; i++) { const z = r(), en = 5 + r() * 5; if (z > 0.8) { x.bezierCurveTo(X + 9, Y - 8, X + 11, Y - 25, X + 6, Y - 22); x.quadraticCurveTo(X + 2, Y - 8, X + en + 2, Y); } else if (z > 0.68) { x.quadraticCurveTo(X + 7, Y - 8, X + 5, Y + 5); x.bezierCurveTo(X + 2, Y + 15, X - 5, Y + 11, X + en, Y); } else if (z > 0.35) { x.bezierCurveTo(X + 6, Y - 13, X - 3, Y - 9, X + 1, Y - 2); x.quadraticCurveTo(X + 4, Y + 2, X + en, Y - 1 - r() * 2); } else { x.quadraticCurveTo(X + 3, Y - 12, X + 4, Y - 2); x.quadraticCurveTo(X + 5, Y - 11, X + en, Y); } X += en; } x.stroke(); X += 9 + r() * 6; } }
      this.dokuYukle(this.karaDoku, c, false, true);
    }

    /** Kâğıt dokusu: lif, buruşma eğimi, ince pütür. Tek resimde, telefonda her noktada hesaplanmasın */
    grainKur() {
      const N = 256, r = F.zar(42), kat = (B, sayi) => { const o = new Float32Array(N * N); let a = 0.5; for (let s = 0; s < sayi; s++, B *= 2, a /= 2) { const g0 = Float32Array.from({ length: B * B }, r); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * B, v = y / N * B, i = u | 0, j = v | 0, p = yumusak(u - i), q = yumusak(v - j), k = (m, n) => g0[(n % B) * B + m % B]; o[y * N + x] += a * kar(kar(k(i, j), k(i + 1, j), p), kar(k(i, j + 1), k(i + 1, j + 1), p), q); } } return o; };
      const lif = kat(16, 4), bur = kat(6, 4), d = new Uint8Array(N * N * 4);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, h = bur[i]; d.set([lif[i] * 255, 128 + sinir((h - bur[y * N + (x + 3) % N]) * 1500, -127, 127), 128 + sinir((bur[((y + 3) % N) * N + x] - h) * 1500, -127, 127), r() * 255], i * 4); }
      const gl = this.gl, t = this.grain = this.doku(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    }

    /* ---------- yerleşim ---------- */
    boyutla(sessiz) {
      const gl = this.gl, r = Math.min(this.tavan ?? 2.5, this.tam ? 3 : this.enR || 3, g.devicePixelRatio || 1), en = this.tuval.clientWidth || 360, boy = this.tuval.clientHeight || 640;
      this.r = r; this.en = en; this.boy = boy; const W = Math.round(en * r), H = Math.round(boy * r);
      if (this.W === W && this.H === H) return;
      this.W = this.tuval.width = W; this.H = this.tuval.height = H;
      for (const k of ['fbo', 'fbo2']) if (this[k]) gl.deleteFramebuffer(this[k]);
      if (this.rbo) this.rbo.forEach((x) => gl.deleteRenderbuffer(x)); if (this.sahneDoku) gl.deleteTexture(this.sahneDoku);
      const orn = Math.min(r > 2.4 ? 2 : 4, gl.getParameter(gl.MAX_SAMPLES));
      const a = gl.createRenderbuffer(), b = gl.createRenderbuffer(); this.rbo = [a, b];
      gl.bindRenderbuffer(gl.RENDERBUFFER, a); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, orn, gl.RGBA8, W, H);
      gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, orn, gl.DEPTH_COMPONENT24, W, H);
      this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, a); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, b);
      this.sahneDoku = this.doku(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      this.fbo2 = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.sahneDoku, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!sessiz) this.uyan();
    }
    /** ust, alt: kavanozun sığacağı aralık (css px). Kapağın açılacağı pay içinde bırakılır. */
    yerles(ust, alt) {
      const boy = alt - ust; this.ustPx = ust; this.altPx = alt;
      const ON = 0.36; // kavanozun önünde tüyle hokkanın yattığı pay
      this.ppu = Math.min((boy - 16) / (3.04 + ON), this.en * 0.37, 178);
      // taban yüzünün önü aralığın altına değsin
      const taban = alt - 14 - this.ppu * (0.17 + ON) - Math.max(0, (boy - 16 - this.ppu * (3.04 + ON)) * 0.4); // düğmenin üstünde boşluk kalsın
      this.odak = this.ppu * UZAKLIK; this.cx = this.en / 2; this.cy = taban - 1.2 * Math.cos(EGIM) * this.ppu;
      this.kamera(); this.uyan();
    }
    kamera() {
      const s = Math.sin(EGIM), c = Math.cos(EGIM), D = UZAKLIK;
      this.goz = [0, 1.2 + D * s, D * c];
      // satırları sağ, yukarı, geri olan dönüş
      this.bak = [1, 0, 0, 0, c, -s, 0, s, c];
      const V = new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, -(c * this.goz[1] - s * this.goz[2]), -(s * this.goz[1] + c * this.goz[2]), 1]);
      const n = 3, f = 30, o = this.odak, W = this.en, H = this.boy;
      const P = new Float32Array([2 * o / W, 0, 0, 0, 0, 2 * o / H, 0, 0, 1 - 2 * this.cx / W, 2 * this.cy / H - 1, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]);
      this.vp = carp(P, V);
    }
    /** Görüş uzayındaki noktayı (x sağ, y yukarı, d ileri) dünyaya çevirir */
    dunya(px, py, d) { const s = Math.sin(EGIM), c = Math.cos(EGIM), x = (px - this.cx) * d / this.odak, y = -(py - this.cy) * d / this.odak; return [x + this.goz[0], this.goz[1] + y * c - d * s, this.goz[2] - y * s - d * c]; }
    get gozQ() { return F.qeksen(1, 0, 0, -EGIM); }
    /** Dünyadaki noktanın ekrandaki yeri */
    ekran(p) { const m = this.vp, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * 0.5 + 0.5) * this.en, (0.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * 0.5) * this.boy]; }

    /* ---------- içerik ---------- */
    /** Kavanozu hazır yığından doldurur. kagitlar: {id, ton} */
    doldur(kagitlar, ad, isikSay, ters) {
      this.yigin.b = [];
      const y = g.YIGIN, a = ters ? 4.1 : 1.9, dq = F.qeksen(0, 1, 0, a);
      kagitlar.slice(0, y.length).forEach((k, i) => {
        const v = y[i], c = F.qdon(dq, v.slice(0, 3)), q = F.qcarp(dq, v.slice(3));
        this.yigin.ekle({ id: k.id, ton: k.ton ?? i % 6, hal: i % 3, isi: 0, isiHedef: 0, c, q });
      });
      this.yigin.uyan(); for (let i = 0; i < 110; i++) { this.yigin.sure = 2.4; this.yigin.adim(0, -14, 0); } // seçilen adet kendi dengesine otursun
      this.yigin.ortuler(1); this.yigin.uyku = true;
      this.etiketYaz(ad); this.isikKur(isikSay); this.ilikHedef = this.ilikHesap(); this.ilik = this.ilikHedef; this.uyan();
    }
    isikKur(n) { const r = F.zar(n * 7 + 3); this.isiklar = Array.from({ length: Math.min(n, 14) }, () => ({ a: r() * 6.28, u: 0.25 + r() * 0.5, y: 0.95 + r() * 0.75, f: r() * 6.28, h: 0.2 + r() * 0.3 })); }
    /** Kavanoza hafifçe vurunca üstteki kâğıtlar kıpırdar. x: dokunulan yan (-1..1) */
    kipirdat(x = 0) {
      this.bocekUrk?.(x, 1); if (this.sakinHareket || !this.yigin.b.length) return; this.yigin.uyan(); const r = Math.random, h = 1 / 120;
      for (const b of this.yigin.b) { if (b.dur) continue; const g = 0.45 + 0.55 * r(), vx = (-x * 0.5 + (r() - 0.5) * 0.5) * g, vy = (1.25 + r() * 0.6) * g, vz = (r() - 0.5) * 0.5 * g, d = (r() - 0.5) * 2.4; for (let i = 0; i < b.x.length; i += 3) { b.p[i] -= vx * h; b.p[i + 1] -= (vy + d * (b.x[i] - b.c[0])) * h; b.p[i + 2] -= vz * h; } }
      this.uyan();
    }
    /** İçerideki ışık dilek biriktikçe büyür */
    ilikHesap() { const n = this.yigin.b.length; return n ? 0.34 + 0.66 * (1 - Math.exp(-n / 17)) : 0.1; }
    etiketYaz(ad) {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 636; const x = c.getContext('2d'); x.scale(2, 2); const r = F.zar(5);
      const kenar = (p) => { x.beginPath(); x.moveTo(110 - p * 0.4, 14 + p); x.lineTo(402 + p * 0.4, 14 + p); x.lineTo(486 - p, 96 + p * 0.4); x.lineTo(486 - p, 284 - p); x.quadraticCurveTo(486 - p, 304 - p, 466 - p, 304 - p); x.lineTo(46 + p, 304 - p); x.quadraticCurveTo(26 + p, 304 - p, 26 + p, 284 - p); x.lineTo(26 + p, 96 + p * 0.4); x.closePath(); };
      kenar(0); x.fillStyle = '#ecdfc6'; x.fill(); x.save(); x.clip();
      const gr = x.createRadialGradient(236, 140, 60, 256, 160, 330); gr.addColorStop(0, 'rgba(255,250,236,.45)'); gr.addColorStop(1, 'rgba(150,110,62,.26)'); x.fillStyle = gr; x.fillRect(0, 0, 512, 318);
      for (let i = 0; i < 9000; i++) { x.fillStyle = r() > 0.5 ? 'rgba(104,74,38,.075)' : 'rgba(255,255,255,.12)'; x.fillRect(r() * 512, r() * 318, 0.6 + r() * 1.2, 0.6 + r() * 1.2); }
      for (let i = 0; i < 260; i++) { const X = r() * 512, Y = r() * 318, a = r() * 6.28, u = 3 + r() * 11; x.strokeStyle = r() > 0.55 ? 'rgba(116,82,44,.17)' : 'rgba(255,252,242,.36)'; x.lineWidth = 0.5 + r() * 0.6; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(a) * u, Y + Math.sin(a) * u, X + Math.cos(a + 0.7) * u * 1.6, Y + Math.sin(a + 0.7) * u * 1.6); x.stroke(); }
      kenar(1); x.strokeStyle = 'rgba(255,253,244,.8)'; x.lineWidth = 3; x.stroke(); kenar(0); x.strokeStyle = 'rgba(112,78,40,.55)'; x.lineWidth = 1.4; x.stroke(); x.restore();
      kenar(13); x.strokeStyle = 'rgba(120,84,44,.5)'; x.lineWidth = 1.7; x.stroke();
      x.beginPath(); x.arc(256, 52, 20, 0, 7); x.fillStyle = '#c9a877'; x.fill(); x.strokeStyle = 'rgba(96,66,32,.55)'; x.lineWidth = 1.4; x.stroke(); x.beginPath(); x.arc(255, 51, 16.5, 3.4, 5.6); x.strokeStyle = 'rgba(255,240,208,.7)'; x.lineWidth = 2; x.stroke();
      x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(256, 52, 10.5, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over';
      x.fillStyle = '#35271c'; x.textAlign = 'center'; x.textBaseline = 'middle'; const el = g.EL_YAZISI || { aile: 'Patrick Hand', agirlik: 400, etiket: 132 }; let b = el.etiket; do { x.font = `${el.agirlik} ${b}px "${el.aile}", cursive`; b -= 6; } while (x.measureText(ad).width > 364 && b > 40);
      x.globalAlpha = 0.93; { x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const p = x.measureText(ad); x.fillText(ad, 256 - (p.actualBoundingBoxRight - p.actualBoundingBoxLeft) / 2, 190 + (p.actualBoundingBoxAscent - p.actualBoundingBoxDescent) / 2); } // harflerin gerçek sınırına göre tam orta
      x.globalAlpha = 1; this.dokuYukle(this.etiketDoku, c, false, true);
    }
    isit(id, acik) { for (const b of this.yigin.b) b.isiHedef = b.id === id ? (acik ? 1 : 0) : b.isiHedef; this.uyan(); }
    /** En üstteki paket: kapalı kâğıtlar birbirinden ayırt edilmez, çıkarılacak olan hep erişilebilir olsun */
    ustteki() { return this.yigin.b.reduce((a, b) => (!a || b.c[1] + b.c[2] * 0.25 > a.c[1] + a.c[2] * 0.25 ? b : a), null); }
    kimlikVer(id) { const u = this.ustteki(), e = this.yigin.b.find((b) => b.id === id); if (u && e && u !== e) { e.id = u.id; u.id = id; } return u; }

    /* ---------- zaman ---------- */
    /** Ekran arkadayken çizim tamamen durur, dönünce kaldığı yerden sürer */
    durdur(v) { this.durdu = v; if (!v) { this.calisiyor = false; this.uyan(); } }
    uyan() { this.dokunuldu = performance.now(); if (this.durdu) return; if (this.tam) { this.tam = false; this.boyutla(true); } if (!this.calisiyor) { this.calisiyor = true; this.son = performance.now(); requestAnimationFrame(this.kare); } this.bekle = 0; }
    /** Süreli iş: fn(0..1). Söz bitince çözülür */
    oynat(sure, fn) { return new Promise((bitti) => { this.isler.push({ t: 0, sure, fn, bitti }); this.uyan(); }); }
    /** Çizimin gerçekten bitmesini bekler, süreyi ms döner (tarayıcı çizimi sıraya koyar, ciz() hemen döner) */
    sureli() { const a = performance.now(); this.ciz(); this.gl.readPixels(0, 0, 1, 1, this.gl.RGBA, this.gl.UNSIGNED_BYTE, this.birNokta ??= new Uint8Array(4)); return performance.now() - a; }
    /**
     * İlk karede bir kez, tuval görünmeden: beşte bir boyda çizip süreyi ölçer. Sıradan telefonda birkaç ms tutar. Orada bile
     * 70 ms'yi aşan cihazda tam boy tek kare saniyeler sürüyor, sistem uygulamayı "yanıt vermiyor" diye kapatıyordu.
     */
    tart() {
      this.tartildi = this.agir = true; const e = this.enR; this.enR = 0.5; this.boyutla(true); this.sureli(); const t = Math.min(this.sureli(), this.sureli()); // agir: arka plan da küçük pişsin
      this.enR = e; if (t > 70) return this.hafifle(); this.agir = false; this.mekan.unut(); this.boyutla(true);
    }
    /** Hafif kip: küçük boy çizim, boşta duran sahne, kareler arasında nefes */
    hafifle() { this.agir = true; this.enR = 0.8; this.tam = false; this.boyutla(true); }
    kare = (simdi) => {
      if (this.durdu) { this.calisiyor = false; return; }
      if (!this.tartildi && !g.__dene && this.vp) { this.tart(); this.son = simdi = performance.now(); }
      // Sıradaki karenin saati, uzun süren ölçümden önce alınmış olabilir: süre eksiye düşerse ışık ve konum bozulur, resim kararır
      const ham = Math.max(0, simdi - this.son) / 1000; let dt = Math.min(0.05, ham); this.son = simdi;
      if (this.agir) { // hareket saatin gerisinde kalmasın: geçen süre küçük adımlarla işlenir
        for (let k = Math.min(0.6, ham); k > 0.05; k -= 0.05) this.ilerlet(0.05);
      } else if (!g.__dene && !this.tam && this.bekle < 3) { // açılışta hızlı ölçülüp sonradan tıkanan cihaz: üç kare üst üste ağırsa bir kare ölçülür
        this.agirSay = ham > 0.4 && ham < 20 ? (this.agirSay || 0) + 1 : 0; if (this.agirSay >= 3) { this.agirSay = 0; if (this.sureli() > 350) this.hafifle(); this.son = performance.now(); }
      }
      // Yavaş telefonda çözünürlük düşer, hareket akıcı kalır
      if (!g.__dene && !this.agir && !this.tam && !this.mekan.firin && this.bekle < 2 && ham < 0.4) { this.ort = kar(this.ort || 0.016, ham, 0.06); if (this.ort > 0.03 && (this.enR || 3) > 1.2) { this.enR = Math.max(1.2, Math.min(this.enR || 3, this.r) - 0.5); try { localStorage.setItem('kavanoz.r', this.enR); } catch { /* depo yok */ } this.ort = 0.016; this.boyutla(true); } } if (g.__adim) dt = g.__adim; this.ilerlet(dt); if (this.agir) this.sureli(); else this.ciz();
      const hareketli = this.isler.length || (this.mekan.firin && !this.kitap?.acik) || this.mekan.surpriz?.hareketli || this.kitap?.hareketli || !this.yigin.uyku || this.kivilcim.length || Math.abs(this.kay - this.kayHedef) > 0.002 || Math.abs(this.kayHiz) > 0.01 || Math.abs(this.kapak - this.kapakHedef) > 0.002 || Math.abs(this.karart - this.karartHedef) > 0.004 || Math.abs(this.ilik - this.ilikHedef) > 0.004 || Math.abs(this.etiketHiz) > 0.01 || Math.abs(this.etiketSal) > 0.003 || this.yigin.b.some((b) => Math.abs(b.isi - b.isiHedef) > 0.01) || this.ucan || this.buguKirli;
      const nefes = !this.sakinHareket; // mum ve damla
      if (!hareketli) this.etiketSal = this.etiketHiz = 0; // sallanınca hafif eğik duruşuna (3,7 derece) döner
      this.bekle = hareketli ? 0 : this.bekle + 1;
      if (this.agir) { // durunca sahne de durur; sürerken her kare kadar ara verilir ki dokunuş ve geri tuşu işlensin
        if (this.bekle < 3) { const a = performance.now() - simdi; setTimeout(() => requestAnimationFrame(this.kare), Math.max(30, Math.min(500, a))); } else this.calisiyor = false;
        return;
      }
      if (this.bekle < 3) requestAnimationFrame(this.kare);
      // Hareket bitince yavaş telefonda da tek kare tam netlikte çizilir
      else if (this.enR) { this.calisiyor = false; this.tam = true; this.boyutla(true); this.ciz(); }
      // Mum, damla ve böcekler: ekran açık bırakılırsa böcekler konar, çizim önce seyrekleşir, iki dakika sonra durur (pil)
      else if (nefes && !document.hidden && simdi - this.dokunuldu < 120000) setTimeout(() => requestAnimationFrame(this.kare), simdi - this.dokunuldu > 20000 ? 110 : this.bocekler?.length ? 16 : 40);
      else this.calisiyor = false;
    };
    ilerlet(dt) {
      this.t += dt; if (this.kitap?.acik) this.kitap.ilerlet(dt);
      this.bocekIlerlet?.(dt); const bitmis = [];
      for (const i of this.isler) { i.t += dt; const k = Math.min(1, i.t / i.sure); i.fn(k, dt); if (k >= 1) bitmis.push(i); }
      this.isler = this.isler.filter((i) => !bitmis.includes(i)); bitmis.forEach((i) => i.bitti());
      const y = (v, h, k) => v + (h - v) * (1 - Math.exp(-dt * k));
      this.kapak = y(this.kapak, this.kapakHedef, 11);
      // mantarın sesi: çıkarken ve yerine otururken
      if (!this.kapakAcik && this.kapakHedef && this.kapak > 0.12) { this.kapakAcik = true; this.ses?.('kavanoz-mantar'); } else if (this.kapakAcik && !this.kapakHedef && this.kapak < 0.06) { this.kapakAcik = false; this.ses?.('kavanoz-kapandi'); }
      this.karart = y(this.karart, this.karartHedef, 7); this.ilikHedef = this.ilikHesap(); this.ilik = y(this.ilik, this.ilikHedef, 2.2);
      for (const b of this.yigin.b) b.isi = y(b.isi, b.isiHedef, 5);
      // kavanozun sürüklenmesi: yay
      const adim = Math.max(1, Math.min(this.yigin.b.length > 34 ? 2 : 4, Math.round(dt * 120)));
      for (let i = 0; i < adim; i++) {
        const h = 1 / 120, iv = (this.kayHedef - this.kay) * 170 - this.kayHiz * 17; this.kayHiz += iv * h; this.kay += this.kayHiz * h;
        const e = -this.etiketSal * 60 - this.etiketHiz * 3.4 - iv * 0.1; this.etiketHiz += e * h; this.etiketSal += this.etiketHiz * h; this.etiketSal = sinir(this.etiketSal, -0.7, 0.7);
        if (Math.abs(iv) > 1.2) this.yigin.uyan();
        if (!this.yigin.uyku) this.yigin.adim(-iv * 0.75 + this.kay * 6, -14, Math.sin(this.t * 40) * Math.min(1.5, Math.abs(iv) * 0.05));
      }
      for (const k of this.kivilcim) { k.t += dt; k.h[1] += k.kal * dt; for (let i = 0; i < 3; i++) { k.p[i] += k.h[i] * dt; k.h[i] *= 1 - dt * 1.4; } k.p[0] += Math.sin(k.t * 5 + k.f) * dt * 0.12; }
      this.kivilcim = this.kivilcim.filter((k) => k.t < k.omur);
    }
    carpti(v, b) { this.etiketHiz += Math.min(0.5, v * 0.04) * (b.c[0] > 0 ? 1 : -1); if (b.yeni && v > 1.4 && !b.degdi) { b.degdi = true; this.ses?.('kavanoz-cam'); this.degince?.(v); } }

    /* ---------- buğu ---------- */
    /** (x, y) kavanoz yüzünde: x -1..1, y dünya boyu; r yarıçap */
    hohla(x, y, r, guc) { const c = this.bctx, X = (0.5 + Math.asin(sinir(x, -0.98, 0.98)) / PI) * 512, Y = y / 2.5 * 512, R = r / 2.5 * 512; const gr = c.createRadialGradient(X, Y, 0, X, Y, R); gr.addColorStop(0, `rgba(255,255,255,${guc})`); gr.addColorStop(0.62, `rgba(255,255,255,${guc * 0.8})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.globalCompositeOperation = 'source-over'; c.fillStyle = gr; c.save(); c.translate(X, 0); c.scale(0.82, 1); c.translate(-X, 0); c.fillRect(0, 0, 512, 512); c.restore(); this.buguKirli = true; this.buguVar = 1; this.uyan(); }
    sil(x, y, x0, y0, kalin = 0.13) { const c = this.bctx, X = (v) => (0.5 + Math.asin(sinir(v, -0.98, 0.98)) / PI) * 512, Y = (v) => v / 2.5 * 512; c.globalCompositeOperation = 'source-over'; c.strokeStyle = 'rgba(0,0,0,.9)'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = kalin / 2.5 * 512; c.beginPath(); c.moveTo(X(x0), Y(y0)); c.lineTo(X(x), Y(y)); c.stroke(); this.buguKirli = true; this.uyan(); }
    buguAzalt(k) { const c = this.bctx; c.globalCompositeOperation = 'source-over'; c.fillStyle = `rgba(0,0,0,${k})`; c.fillRect(0, 0, 512, 512); this.buguKirli = true; }
    /** Buğu kendiliğinden çekilir */
    kurut(sure = 2.4) { const kimlik = this.kuruma = {}; return this.oynat(sure, (k, dt) => { if (this.kuruma === kimlik) this.buguAzalt(sinir((dt || 0.016) * (1.4 + k * 4))); }).then(() => { if (this.kuruma === kimlik) { this.bctx.fillStyle = '#000'; this.bctx.fillRect(0, 0, 512, 512); this.buguKirli = true; this.buguVar = 0; this.uyan(); } }); }
    buguOku(x, y) { if (!this.buguVar) return 0; const X = (0.5 + Math.asin(sinir(x, -0.98, 0.98)) / PI) * 512, Y = y / 2.5 * 512; return this.bctx.getImageData(X | 0, sinir(Y, 0, 511) | 0, 1, 1).data[0] / 255; }
    /** Ekrandaki nokta kavanozun neresinde; dışındaysa null */
    kavanozda(px, py) { const o = this.ekran([this.kay, 0, 0.98]), t = this.ekran([this.kay, 2, 0.85]); const y = (o[1] - py) / (o[1] - t[1]) * 2, x = (px - o[0]) / this.ppu, R = F.disYaricap(sinir(y, 0.05, 2.1)); return y > -0.05 && y < 2.9 && Math.abs(x) < R + 0.06 ? [sinir(x / R, -1, 1), sinir(y, 0, 2.45)] : null; }

    /* ---------- kâğıdın yolculuğu ---------- */
    /** Ekrandaki dikdörtgene oturan açık kâğıdın dönüşümü */
    kagitYeri(k) { const d = 8.4, s = k.width * d / this.odak; return { c: this.dunya(k.left + k.width / 2, k.top + k.height / 2, d), q: this.gozQ, s }; }
    kagitKoy(acilar, yer, o = {}) { this.ucan = { acilar, ...yer, ton: o.ton ?? 0, yazi: o.yazi !== false, yanma: 0, solma: 1, isi: 0, icerde: false, ...o }; this.uyan(); return this.ucan; }
    yaziVer(tuval) { this.dokuYukle(this.yaziDoku, tuval); }
    katAci(k) { // dört kat, uçları birbirine hafif biner
      const a = [[0, 0.3], [0.25, 0.54], [0.5, 0.78], [0.73, 1]].map(([b, s]) => { const t = sinir((k - b) / (s - b)); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; });
      return a;
    }
    /** Katlarken üç ayrı hareket: alt, üst, sonra iki yan tek harekette. Biri bitmeden öteki başlamaz */
    katlaAci(k) { return [[0, 0.25], [0.325, 0.575], [0.65, 0.9], [0.72, 1]].map(([b, s]) => { const t = sinir((k - b) / (s - b)); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }); }
    /** Kat sesleri hareketin kendi bitişlerinden (KAT_BITIS) çıkar: süre ya da katlar değişse de bastırma, kat otururken duyulur */
    katSesi(sure) { const an = KAT_BITIS.map((b) => b - KAT_ONCE / sure); let kat = 0; return (k) => { if (kat < an.length && k >= an[kat]) this.ses?.(`kavanoz-kat-${++kat}`); }; }
    /** Yaz, katla, kavanoza koy. Sıra kesin: kâğıt katlanıp biter, mantar açılır, kâğıt düşüp değer, mantar kapanır */
    async katlaVeAt(kutu, tuval, kagit) {
      this.yaziVer(tuval); const bas = this.kagitYeri(kutu); const hal = F.HALLER[kagit.hal ?? 0]; const u = this.kagitKoy([0, 0, 0, 0], bas, { ton: kagit.ton, hal: kagit.hal ?? 0 });
      const egik = F.qcarp(bas.q, F.qcarp(F.qeksen(1, 0, 0, -0.62), F.qeksen(0, 0, 1, 0.13)));
      const [ax, ay] = [kutu.left + kutu.width / 2, kutu.top + kutu.height / 2]; const orta = this.dunya(kar(ax, this.cx, 0.6), Math.max(ay, 150), 8.8);
      this.karartHedef = 0.62;
      const sure = 1.66, katSesi = this.katSesi(sure);
      await this.oynat(sure, (k) => {
        katSesi(k);
        const e = yumusak(sinir(k / 0.4)), z = yumusak(sinir((k - 0.35) / 0.65));
        u.acilar = this.katlaAci(k).map((v, i) => v * hal[i]);
        u.q = F.qara(bas.q, egik, e); u.c = bas.c.map((v, i) => kar(v, orta[i], z)); u.s = bas.s * kar(1, 0.9, e) * kar(1, 0.82, z);
        // her katın sonunda parmakla bastırılmış gibi kısa bir çökme
        const bas4 = KAT_BITIS.reduce((m, s) => Math.max(m, Math.exp(-Math.pow((k - s) * 26, 2))), 0); u.s *= 1 - 0.022 * bas4;
      });
      u.acilar = [...hal]; await this.oynat(0.26, () => {}); this.kapakHedef = 1; await this.oynat(0.3, () => {}); await this.icineAt(u, kagit);
    }
    async icineAt(u, kagit) {
      this.karartHedef = 1; this.kapakHedef = 1;
      const c0 = [...u.c], q0 = u.q, s0 = u.s, isi0 = u.isi; const tepe = [this.kay + 0.02, 2.96, 0.1]; const q1 = F.qcarp(F.qeksen(0, 0, 1, 0.5), F.qeksen(1, 0, 0, -0.55)); // yüzü ışıkta kalır
      await this.oynat(0.62, (k) => {
        const e = yumusak(k), y = k < 1 ? k : 1; u.gecis = Math.max(u.gecis || 0, yumusak(sinir(k * 1.3 - 0.3))); u.s = kar(s0, PAKET_OLCEK, e); u.isi = isi0 * (1 - e); u.q = F.qara(q0, q1, e);
        u.c = [kar(c0[0], tepe[0], e), kar(c0[1], tepe[1], e) + Math.sin(PI * y) * 0.34, kar(c0[2], tepe[2], y * y * (3 - 2 * y))];
      });
      this.ucan = null;
      const r = Math.random; const b = this.yigin.ekle({ id: kagit.id, ton: kagit.ton, hal: kagit.hal ?? 0, isi: 0, isiHedef: 0, yeni: true, c: tepe.map((v, i) => (i === 0 ? v - this.kay : v)), q: u.q, hiz: [(r() - 0.5) * 1.1, -0.5, (r() - 0.5) * 0.8], don: [2.2 + r() * 2, (r() - 0.5) * 3, -2 - r() * 2] });
      this.yigin.uyan(); this.uyan();
      setTimeout(() => { this.kapakHedef = 0; this.uyan(); }, 950); // önce dibe değsin
      await this.oynat(1.25, () => {}); b.yeni = false;
    }
    /** Karşı telefona gelen kâğıt: yukarıdan süzülür */
    async gelsin(kagit) {
      this.kapakHedef = 1; const hal = F.HALLER[kagit.hal ?? 0]; const bas = this.dunya(this.cx + this.en * 0.12, -50, 10.2);
      const u = this.kagitKoy([...hal], { c: bas, q: F.qeksen(1, 0.4, 0, 0.6), s: PAKET_OLCEK * 0.95 }, { ton: kagit.ton, hal: kagit.hal ?? 0, isi: 0.45, yazi: true, gecis: 1 });
      const varis = this.dunya(this.cx - this.en * 0.04, this.ekran([0, 3.05, 0.3])[1], 11);
      await this.oynat(1.35, (k) => { const e = yumusak(k); u.c = [kar(bas[0], varis[0], e) + Math.sin(k * 7) * 0.24 * (1 - k), kar(bas[1], varis[1], e), kar(bas[2], varis[2], e)]; u.q = F.qcarp(F.qeksen(0, 0, 1, Math.sin(k * 7 + 0.8) * 0.5), F.qeksen(1, 0.4, 0, 0.6 + k)); });
      await this.icineAt(u, kagit);
    }
    /** Kâğıdı kavanozdan çıkarır; acik ise ekrandaki kutuda açılır */
    async cikar(id, kutu, tuval) {
      const b = this.kimlikVer(id); if (!b) return; if (tuval) this.yaziVer(tuval); this.bocekGit?.(id, b);
      this.kapakHedef = 1; await this.oynat(0.3, () => {});
      this.yigin.cikar(b); const hal = F.HALLER[b.hal]; const m0 = [b.c[0] + this.kay, b.c[1], b.c[2]], q0 = b.q;
      const u = this.kagitKoy([...hal], { c: m0, q: q0, s: PAKET_OLCEK }, { ton: b.ton, hal: b.hal, isi: b.isi, icerde: true, yazi: !!tuval });
      const tepe = [this.kay, 3.0, 0.1], q1 = F.qcarp(F.qeksen(0, 1, 0, 0.4), F.qeksen(1, 0, 0, 0.2));
      await this.oynat(0.72, (k) => { const e = yumusak(k), yan = yumusak(sinir(k * 2)); u.c = [kar(m0[0], tepe[0], yan), kar(m0[1], tepe[1], e), kar(m0[2], tepe[2], yan)]; u.q = F.qara(q0, q1, e); });
      u.icerde = false; this.kapakHedef = 0;
      if (!kutu) { await this.oynat(0.5, (k) => { u.c[1] = 3 + k * 0.8; u.solma = 1 - k; }); this.ucan = null; return u; }
      this.karartHedef = 0.3; const son = this.kagitYeri(kutu), isi = u.isi, c1 = [...u.c];
      await this.oynat(0.6, (k) => { const e = yumusak(k); u.c = c1.map((v, i) => kar(v, son.c[i], e)); u.c[1] += Math.sin(PI * k) * 0.15; u.s = kar(PAKET_OLCEK, son.s * 0.85, e); u.q = F.qara(q1, son.q, e); });
      const egik = F.qcarp(son.q, F.qeksen(1, 0, 0, -0.5));
      await this.oynat(1.7, (k) => { u.acilar = this.katAci(1 - k).map((v, i) => v * hal[i]); u.isi = isi * (1 - k); u.s = son.s * kar(0.85, 1, yumusak(k)); u.q = F.qara(son.q, egik, Math.sin(PI * yumusak(k)) ** 1.0); u.c = [...son.c]; });
      Object.assign(u, son); return u;
    }
    /** Dilek gerçek oldu: kâğıt kenarlarından ışığa döner */
    async isigaDon(kutu, tuval, ton) {
      this.yaziVer(tuval); const yer = this.kagitYeri(kutu); const u = this.kagitKoy([0, 0, 0, 0], yer, { ton: this.ucan?.ton ?? ton, iz: 1 }); // açık duran kâğıdın kendi rengiyle
      await this.oynat(1.7, (k, dt) => {
        u.yanma = k; u.c = [yer.c[0], yer.c[1] + k * 0.1, yer.c[2]];
        if (this.sakinHareket) return;
        for (let i = 0; i < 3 + 90 * dt && this.kivilcim.length < 190; i++) { if (k > 0.93) break; const a = Math.random() * 6.28, e = kar(1, 0.12, k); this.kivilcimAt(this.dunya(kutu.left + kutu.width * (0.5 + Math.cos(a) * 0.5 * e), kutu.top + kutu.height * (0.5 + Math.sin(a) * 0.5 * e), 8.3), 0.5); }
      }); this.ucan = null;
    }
    kivilcimAt(p, h) { const r = Math.random; this.kivilcim.push({ p: [...p], h: [(r() - 0.5) * h, 0.15 + r() * h, (r() - 0.5) * h * 0.4], kal: 0.35 + r() * 0.5, t: 0, omur: 0.9 + r() * 1.5, b: 0.02 + r() * r() * 0.075, f: r() * 6 }); this.uyan(); }
    async degis(yon, kur) { // öteki kavanoza geçiş
      const ek = this.sakinHareket ? 0 : this.en / this.ppu * 0.5 + 1.2;
      if (!ek) { kur(); this.uyan(); return; }
      this.gecis = 0; await this.oynat(0.2, (k) => { this.gecis = -yon * ek * k * k; }); kur(); this.kayHiz = 0;
      await this.oynat(0.34, (k) => { this.gecis = yon * ek * Math.pow(1 - k, 3); }); this.gecis = 0; this.kayHiz -= yon * 1.6; this.uyan();
    }

    /* ---------- çizim ---------- */
    ornekYaz(m, renk, a, e0, e1) { const d = new Float32Array(22); d.set(m); d.set(renk, 16); d[19] = a; d[20] = e0; d[21] = e1; const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.tek); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); }
    ciz() {
      // Kavanozda 2,5 kat yeter (arka planı da o netlikte): 3 kat ekranda her karede üçte bir daha az nokta çizilir. Kitabın yazısı tam netlikte kalır
      const tavan = this.kitap?.acik ? 3 : 2.5; if (tavan !== (this.tavan ?? 2.5)) { this.tavan = tavan; this.boyutla(true); }
      if (this.kitap?.acik) return this.kitap.ciz(); const gl = this.gl, { pr } = this; if (!this.vp) return;
      const kayX = this.kay + (this.gecis || 0), yat = -this.kay * 0.1; const s = Math.sin(yat), c = Math.cos(yat);
      const J = new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, kayX, 0, 0, 1]);
      if (this.buguKirli) { this.bugu.getContext('2d'); this.dokuYukle(this.buguDoku, this.bugu); this.buguKirli = false; }
      const oda = this.mekan.surpriz?.oda ?? 0, dolu = sinir(this.yigin.b.length / 24), par = this.karart * (1 - 0.50 * oda), il = this.ilik * (1 + 1.7 * oda) * (this.sakinHareket ? 1 : 0.95 + 0.05 * Math.sin(this.t * 1.3)), TON = [0.9, 0.97, 1];
      const fon = this.mekan.al();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.W, this.H); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST);
      const nabiz = 0.72 + 0.28 * Math.sin(this.t * 2.2); let u;
      this.mekan.ciz(fon, { dolu, kay: kayX, karart: this.karart, ilik: il, parilti: Math.max(0, ...this.yigin.b.map((b) => b.isi)) * nabiz });
      // arka cam
      gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(pr.arka.p); u = pr.arka.u; gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniformMatrix4fv(u.model, false, J); gl.uniform3fv(u.goz, this.goz); gl.uniform1f(u.parlak, par); gl.uniform1f(u.ilik, il); gl.uniform3fv(u.ton, TON);
      gl.bindVertexArray(this.cam.vao); gl.drawElements(gl.TRIANGLES, this.cam.say, gl.UNSIGNED_SHORT, 0);
      // iç taban ve değme gölgeleri
      const gd = new Float32Array(56); [...this.yigin.b].sort((a, b) => a.c[1] - b.c[1]).slice(0, 14).forEach((b, i) => { const h = Math.max(0, b.c[1] - F.TABAN - 0.05); gd.set([b.c[0], b.c[2], 15 / (1 + h * 5), 0.62 * Math.exp(-h * 3.4)], i * 4); });
      gl.useProgram(pr.taban.p); u = pr.taban.u; gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniformMatrix4fv(u.model, false, J); gl.uniform4fv(u['golge[0]'], gd); gl.uniform1f(u.ilik, il); gl.uniform1f(u.parlak, par); gl.bindVertexArray(this.tabanAg.vao); gl.drawElements(gl.TRIANGLES, this.tabanAg.say, gl.UNSIGNED_SHORT, 0);
      gl.depthMask(true); gl.disable(gl.BLEND);
      // yığın
      gl.useProgram(pr.kagit.p); u = pr.kagit.u; gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniform3fv(u.goz, this.goz); gl.uniform3fv(u.isik, ISIK); gl.uniform1f(u.yaziVar, 1); gl.uniform1f(u.yanma, 0); gl.uniform1f(u.ilik, il * par); gl.uniform1f(u.kayik, kayX); gl.uniform1f(u.yakin, 0); gl.uniform1f(u.kapanan, 0); gl.uniform1f(u.gecis, 0); gl.uniform1i(u.yazi2, 0); gl.uniform1f(u.solma, 1); gl.uniform4f(u.izler, 1, 1, 1, 1); gl.uniform1i(u.yazi, 0); gl.uniform1i(u.grain, 3); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.grain); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.karaDoku);
      const gr = [[], [], []]; for (const b of this.yigin.b) gr[b.hal].push(b); const hepsi = new Float32Array(this.yigin.b.length * 22), isik = !!this.bocekler?.length; let o = 0; const bas = [];
      gr.forEach((l, h) => { bas[h] = o; for (const b of l) { hepsi.set(carp(J, donustur(b.c, b.q, PAKET_OLCEK)), o * 22); const t = TONLAR[b.ton]; hepsi.set([t[0] * par, t[1] * par, t[2] * par, 1, b.ortu, Math.max(b.isi * nabiz, isik ? this.bocekIsik(b.c) * par : 0, oda * (0.62 + 0.10 * Math.sin(this.t * 1.1 + o * 1.7)))], o * 22 + 16); o++; } });
      gl.bindBuffer(gl.ARRAY_BUFFER, this.ornek); gl.bufferData(gl.ARRAY_BUFFER, hepsi, gl.DYNAMIC_DRAW);
      gr.forEach((l, h) => { if (!l.length) return; const p = this.paketler[h]; gl.bindVertexArray(p.vao); this.ornekBagla(this.ornek, bas[h] * 88); gl.uniform3fv(u.orta, p.orta); gl.drawElementsInstanced(gl.TRIANGLES, this.indisSay, gl.UNSIGNED_SHORT, 0, l.length); });
      if (this.ucan?.icerde) this.ucanCiz();
      // mantar: önce hızla fırlar, sonra yana devrilip bekler
      const a = sinir(this.kapak), kalk = Math.sin(a * PI / 2), firla = Math.sin(sinir(a * 1.15) * PI) * 0.16; const M = carp(J, carp(tasi(kalk * kalk * 0.86, 2.2 + kalk * 0.52 + firla, -kalk * 0.35), carp(donustur([0, 0, 0], F.qeksen(0, 0, 1, -kalk * kalk * 0.6), 1), tasi(0, -2.2, 0))));
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.grain); gl.activeTexture(gl.TEXTURE0);
      gl.useProgram(pr.mantar.p); u = pr.mantar.u; gl.uniform1i(u.grain, 3); gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniformMatrix4fv(u.model, false, M); gl.uniform3fv(u.goz, this.goz); gl.uniform3fv(u.isik, ISIK); gl.uniform1f(u.parlak, par); gl.uniform1f(u.ilik, il); gl.bindVertexArray(this.mantarAg.vao); gl.drawElements(gl.TRIANGLES, this.mantarAg.say, gl.UNSIGNED_SHORT, 0);
      // içerideki ışıklar: gerçekleşen dilekler
      const n = []; for (const i of this.isiklar) { const w = this.t * i.h, y = i.y + Math.sin(w * 1.7 + i.f) * 0.1; n.push(kayX + Math.cos(i.a + w) * i.u, y, Math.sin(i.a + w) * i.u, 0.3, 1, 0.68, 0.32, (0.55 + 0.35 * Math.sin(this.t * 1.6 + i.f)) * par); } this.noktalar(n);
      this.bocekCiz?.(false, kayX, par);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fbo2); gl.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindTexture(gl.TEXTURE_2D, this.sahneDoku);
      if (this.buguVar) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      // ekrana
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.W, this.H); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(pr.resim.p); gl.uniform1i(pr.resim.u.arka, 0); gl.uniform2f(pr.resim.u.boy, this.W, this.H); gl.bindVertexArray(this.bos); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST); gl.useProgram(pr.on.p); u = pr.on.u; gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniformMatrix4fv(u.model, false, J); gl.uniform3fv(u.goz, this.goz); gl.uniform2f(u.boy, this.W, this.H); gl.uniformMatrix3fv(u.bakis, false, [1, 0, 0, 0, this.bak[4], this.bak[7], 0, this.bak[5], this.bak[8]]); gl.uniform1f(u.parlak, par); gl.uniform1f(u.buguVar, this.buguVar ? par : 0); gl.uniform1i(u.arka, 0); gl.uniform1i(u.bugu, 1); gl.uniform1f(u.ilik, il); gl.uniform3fv(u.ton, TON);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.buguDoku); gl.activeTexture(gl.TEXTURE0);
      gl.bindVertexArray(this.cam.vao); gl.drawElements(gl.TRIANGLES, this.cam.say, gl.UNSIGNED_SHORT, 0);
      // etiketin gölgesi, ip, etiket (kartonun kalınlığı için iki kat)
      const D0 = this.delik, etiket = (dx, dy, dz) => carp(J, carp(tasi(D0[0] + dx, D0[1] + dy, D0[2] + dz), donustur([0, 0, 0], F.qcarp(F.qeksen(0, 0, 1, this.etiketSal - 0.065), F.qeksen(1, 0, 0, -0.34)), 0.64)));
      const levha = (m, golge, koyu) => { gl.useProgram(pr.etiket.p); const w = pr.etiket.u; gl.uniformMatrix4fv(w.vp, false, this.vp); gl.uniformMatrix4fv(w.model, false, m); gl.uniform3fv(w.isik, ISIK); gl.uniform1f(w.parlak, par); gl.uniform1f(w.golge, golge); gl.uniform1f(w.koyu, koyu); gl.uniform1i(w.doku, 0); gl.bindTexture(gl.TEXTURE_2D, this.etiketDoku); gl.bindVertexArray(this.levha.vao); gl.drawElements(gl.TRIANGLES, this.levha.say, gl.UNSIGNED_SHORT, 0); };
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); levha(etiket(0.02, -0.055, 0), 1, 1); gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND); gl.useProgram(pr.ip.p); u = pr.ip.u; gl.uniform1i(u.grain, 3); gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniformMatrix4fv(u.model, false, J); gl.uniform3fv(u.goz, this.goz); gl.uniform3fv(u.isik, ISIK); gl.uniform1f(u.parlak, par); gl.uniform1f(u.ilik, il); gl.bindVertexArray(this.ipAg.vao); gl.drawElements(gl.TRIANGLES, this.ipAg.say, gl.UNSIGNED_SHORT, 0);
      gl.enable(gl.BLEND); gl.depthMask(false); levha(etiket(0, -0.007, -0.008), 0, 0.55); levha(etiket(0, 0, 0), 0, 1); gl.depthMask(true); gl.disable(gl.BLEND);
      if (this.ucan && !this.ucan.icerde) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.ucanCiz();
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fbo2); gl.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindTexture(gl.TEXTURE_2D, this.sahneDoku); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        const h = pr.hava; gl.useProgram(h.p); gl.uniform1i(h.u.arka, 0); gl.uniform2f(h.u.boy, this.W, this.H); gl.uniform1f(h.u.olcek, this.ppu * this.r); gl.uniform1f(h.u.guc, 0.5); gl.bindVertexArray(this.bos); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
      }
      const kv = []; for (const k of this.kivilcim) { const y = k.t / k.omur; kv.push(k.p[0], k.p[1], k.p[2], k.b * 1.6, 1, 0.7 - y * 0.2, 0.34 - y * 0.12, Math.sin(PI * Math.min(1, y * 1.15 + 0.12)) * 0.95); } this.noktalar(kv); this.bocekCiz?.(true, kayX, 1);
    }
    noktalar(d) { if (!d.length) return; const gl = this.gl, { p, u } = this.pr.nokta; gl.useProgram(p); gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniform1f(u.olcek, this.ppu * this.r); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindVertexArray(this.noktaV); gl.bindBuffer(gl.ARRAY_BUFFER, this.noktaT); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, d.length / 8); gl.depthMask(true); gl.disable(gl.BLEND); }
    ucanCiz() {
      const gl = this.gl, k = this.ucan, { p, u } = this.pr.kagit; const kiv = KIVRIM[k.hal ?? 0] * yumusak((k.acilar[3] - 0.5) * 2); const o = F.katla(k.acilar, this.kKonum, this.kNormal, kiv);
      [this.kKonum, this.kNormal].forEach((d, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.kagitTampon[i]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); });
      const par = k.icerde ? this.karart : 1, t = TONLAR[k.ton]; this.ornekYaz(donustur(k.c, k.q, k.s), t.map((v) => v * par), 1, 0, k.isi);
      gl.useProgram(p); gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniform3fv(u.goz, this.goz); gl.uniform3fv(u.isik, ISIK); gl.uniform3fv(u.orta, o.orta); gl.uniform1f(u.yaziVar, k.yazi ? 1 : 0); gl.uniform1f(u.ilik, k.icerde ? this.ilik * par : 0); gl.uniform1f(u.kayik, this.kay); gl.uniform1f(u.yakin, Math.max(0.002, 1 - k.acilar[3])); gl.uniform1f(u.kapanan, sinir(k.acilar[0] * 1.6 - 0.6) * (1 - sinir(k.acilar[1] * 1.2))); gl.uniform1f(u.yanma, k.yanma); gl.uniform1f(u.solma, k.solma); const z = k.iz ? [1, 1, 1, 1] : k.acilar.map((v) => sinir(v * 1.4)); gl.uniform4fv(u.izler, k.acildi ? [1, 1, 1, 1] : z); gl.uniform1i(u.yazi, 0); gl.uniform1f(u.gecis, k.gecis || 0); gl.uniform1i(u.yazi2, 2); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.karaDoku); gl.uniform1i(u.grain, 3); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.grain); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.yaziDoku);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(this.kagitAg); gl.drawElements(gl.TRIANGLES, this.indisSay, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND);
    }
  }
  g.PAKET_OLCEK = PAKET_OLCEK; g.Sahne = Sahne; g.TONLAR = TONLAR;
})(globalThis);

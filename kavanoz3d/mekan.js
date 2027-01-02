/* Kavanozun durduğu yer: akşam, buğulu pencere, ahşap masa, mum, lavanta, tüy kalem, hokka.
 * Ağır resim bir kez pişirilip dokuya yazılır; her karede yalnız mum alevi, süzülen damla, kavanozun gölgesi ve ışığı eklenir. */
(function (g) {
  'use strict';
  const PI = Math.PI;
  const YER = { masaArka: -3.5, masaOn: 7, pencere: -4.3, mum: [1.30, -1.75], sise: [-1.34, -1.95], alevY: 1.0 };
  const ORTAK = `#version 300 es
precision highp float;
float has(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gur(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(has(i),has(i+vec2(1,0)),f.x),mix(has(i+vec2(0,1)),has(i+vec2(1,1)),f.x),f.y);}
float bul(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*gur(p);p=p*2.03+17.;a*=.5;}return s;}
const float ARKA=-3.5, ON=7., CAMZ=-4.3; const vec2 MUM=vec2(1.30,-1.75), SISE=vec2(-1.34,-1.95);
`;
  const TAM_VS = `#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,.99999,1.);}`;

  const PISIR_FS = ORTAK + `
out vec4 o; uniform vec2 boy, merkez, AY; uniform vec3 goz; uniform mat3 bakisT; uniform float odak, sonuk;
// odak dışı bir ışık: kenarı hafif parlak, yumuşak daire
float bokeh(float d,float r){ float k=d/r; return (smoothstep(1.,.62,k)*(.70+.18*smoothstep(.30,.80,k))+exp(-k*k*.55)*.16*smoothstep(3.2,1.2,k))*1.12; }
// Odak dışı ağaç: yuvarlak dal kümeleri, kenarı yaprak yaprak. Dönen: örtü (x) ve ay gören kenar (y)
vec2 agac(vec2 E,vec2 m,vec2 r,float k){ vec2 d=(E-m)/r; float n=bul(E*5.2+k)*.60+bul(E*13.+k*3.)*.40; float s=1.-length(d)+(n-.5)*1.15; return vec2(smoothstep(-.06,.16,s),smoothstep(.42,.05,s)*smoothstep(-.10,.10,s)*clamp(.45-.55*d.x+.35*d.y,0.,1.)); }
// Pencerenin dışı: tepeden Boğaz, yaz gecesi. E: göz hizası 0 olan açı koordinatı, b: odak dışı büyüklük
vec3 sehir(vec2 E,float b){
  float y=E.y;
  float a=length(E-AY);
  vec3 c=mix(vec3(.120,.182,.252),vec3(.044,.096,.162),smoothstep(-.25,1.1,y)); c=mix(c,vec3(.012,.030,.060),smoothstep(.9,3.6,y));
  c+=vec3(.15,.080,.045)*exp(-pow((y+.14)*3.,2.))*(.45+.55*exp(-E.x*E.x*.25));
  // ince bulut, ayın çevresinde aydınlanır
  float bl=smoothstep(.42,.80,bul(vec2(E.x*1.3+2.,y*5.+.5*E.x))*.7+bul(vec2(E.x*3.7,y*12.)+4.)*.3)*smoothstep(-.05,.35,y)*smoothstep(2.6,1.2,y); c=mix(c,vec3(.10,.145,.19),bl*(.16+.55*exp(-a*a*3.)));
  // yıldızlar
  for(int k=0;k<2;k++){ float h=.13+.09*float(k); vec2 ic=floor(E/h); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=ic+vec2(i,j); if(has(g+41.+float(k)*7.)>.34)continue; vec2 m=(g+vec2(has(g+2.7),has(g+6.3)))*h; c+=vec3(.72,.84,1.)*bokeh(length(E-m),.008+.009*has(g+3.1))*(.06+.26*pow(has(g+9.2),3.))*smoothstep(.12,.55,m.y)*(1.-.8*bl); } }
  // ay: dolunaya yakın, yumuşak
  { vec2 q=(E-AY)/.112; float d=length(q), z=sqrt(max(1.-d*d,0.)); // denizler: birkaç yumuşak koyu leke, kenara doğru kararan küre, pürüzlü yüz
    vec2 w=q+.16*(vec2(bul(q*2.3+3.),bul(q*2.3+11.))-.5); float deniz=smoothstep(.10,1.55,exp(-dot(w-vec2(-.26,.20),w-vec2(-.26,.20))*4.6)+.80*exp(-dot(w-vec2(.20,.36),w-vec2(.20,.36))*7.)+.62*exp(-dot(w-vec2(-.46,-.24),w-vec2(-.46,-.24))*9.)+.45*exp(-dot(w-vec2(.44,.10),w-vec2(.44,.10))*11.)); deniz*=.35+1.35*bul(q*3.4+5.); float puruz=bul(q*6.+2.)*.6+bul(q*13.)*.4, krater=smoothstep(.17,.03,length(q-vec2(.06,-.56)));
    vec3 yuz=mix(vec3(1.02,.99,.89),vec3(.56,.62,.68),clamp(deniz,0.,1.)*.85)*(.90+.26*(puruz-.3)+.10*krater)*(.60+.40*pow(z,.5)); c=mix(c,yuz*1.06,smoothstep(1.10,.84,d)); float e=max(d-.96,0.); c+=vec3(.74,.84,.94)*(exp(-e*2.4)*.26+exp(-e*.7)*.10)*smoothstep(.80,1.06,d)+vec3(.60,.72,.86)*exp(-a*2.1)*.055; }
  float tepe=-.10+.13*gur(vec2(E.x*.9+4.,1.))+.05*gur(vec2(E.x*2.7,8.)); float kara=smoothstep(tepe+.10,tepe-.10,y);
  vec3 yer=mix(vec3(.013,.034,.048),vec3(.022,.038,.046),smoothstep(-.4,-2.4,y)); c=mix(c,yer,kara);
  // su: köprünün altında, ışıkların uzadığı koyu şerit
  float su=smoothstep(-.42,-.56,y)*smoothstep(-1.42,-1.2,y); c=mix(c,vec3(.022,.056,.082),su*.85); { float dx=E.x-AY.x; c+=vec3(.80,.86,.88)*su*(exp(-dx*dx*9.)*(.09+.34*smoothstep(.55,.85,gur(vec2(E.x*9.,y*62.))))); } // ayın sudaki yolu
  for(int k=0;k<3;k++){ float K=float(k), h=.27+.13*K; vec2 q=E/h+K*vec2(7.3,3.1), ic=floor(q);
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=ic+vec2(i,j); float z=has(g+K*11.3); vec2 m=(g+vec2(has(g+1.7),has(g+5.1))-K*vec2(7.3,3.1))*h;
      float yok=smoothstep(-.10,-.22,m.y)*(1.-smoothstep(-.44,-.54,m.y)*smoothstep(-1.4,-1.26,m.y)); if(yok<.02||z>.40*yok)continue;
      float r=b*(.42+.95*pow(has(g+9.9),1.6)); vec3 k2=mix(vec3(1.,.60,.25),vec3(1.,.80,.52),has(g+3.3)); if(has(g+6.1)>.86)k2=vec3(.55,.76,.86); if(has(g+2.2)>.955)k2=vec3(1.,.27,.17);
      c+=k2*bokeh(length(E-m),r)*(.12+.62*pow(has(g+8.8),2.6)); } }
  // köprü: iki kule, sarkan ışık dizisi, sudaki uzayan izleri
  for(int i=0;i<2;i++){ float X=i==0?-1.18:1.22; c*=1.-.62*smoothstep(.05+b*.7,.02,abs(E.x-X))*smoothstep(-.62,-.5,y)*smoothstep(.12,.04,y); c+=vec3(1.,.2,.13)*bokeh(length(E-vec2(X,.10)),b*.6)*.55; }
  for(int i=0;i<=14;i++){ float t=float(i)/14., X=mix(-1.18,1.22,t), u=t*2.-1.; vec2 m=vec2(X,-.31+.36*u*u); c+=vec3(1.,.78,.48)*bokeh(length(E-m),b*(.46+.10*has(vec2(float(i),3.))))*(.50+.28*has(vec2(float(i),7.))); }
  for(int i=0;i<=18;i++){ float X=-3.1+float(i)*.34; c+=vec3(1.,.70,.36)*bokeh(length(E-vec2(X,-.47)),b*.5)*.30; vec2 d=E-vec2(X,-.86); c+=vec3(1.,.62,.3)*exp(-(d.x*d.x*160.+d.y*d.y*7.))*.05; }
  // yakındaki ağaçlar: iki yanda koyu, ay gören yaprakları hafif gümüş
  { vec2 A=agac(E,vec2(1.40,-.52),vec2(.50,.60),3.), B=agac(E,vec2(1.10,-1.36),vec2(.46,.44),9.), C=agac(E,vec2(-1.36,-1.42),vec2(.52,.48),17.), D=agac(E,vec2(1.50,.04),vec2(.25,.30),23.); float yp=.55+.9*gur(E*vec2(30.,26.)+5.);
    vec3 koyu=vec3(.010,.030,.034), gumus=vec3(.24,.33,.32); c=mix(c,koyu*1.5+gumus*D.y*.55*yp,D.x*.94); c=mix(c,koyu+gumus*A.y*.80*yp,A.x*.97); c=mix(c,koyu*.8+gumus*B.y*.65*yp,B.x*.97); c=mix(c,koyu+gumus*C.y*.5*yp,C.x*.97); }
  return c;
}
vec3 dunyaE(vec3 h){vec3 d=h-goz;return vec3(d.x/-d.z*12.,d.y/-d.z*12.,0.);}
// Camdaki damlalar: mercek gibi dışarıyı ters gösterir
vec4 damlalar(vec2 p,float h,float s){ vec2 q=p/h, ic=floor(q); vec4 en=vec4(0.); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=ic+vec2(i,j); if(has(g+s)>.075)continue; vec2 m=(g+.2+.6*vec2(has(g+s+1.3),has(g+s+7.7)))*h; float r=h*(.07+.27*pow(has(g+s+4.4),2.5)); vec2 d=(p-m)/r; d.y*=mix(.95,.72,step(0.,d.y)); d.x+=.12*sin(d.y*2.+has(g)*6.); float u=length(d); if(u<1.)en=vec4(d,1.,smoothstep(1.,.8,u)); } return en; }
vec3 pencere(vec3 h,out float net){
  net=.93; vec2 E=dunyaE(h).xy; vec2 p=h.xy;
  // iz bırakarak inen damlalar buğuyu çizgi çizgi açmış
  float iz=0.; vec2 izd=vec2(0.); float bas=0.;
  for(int i=0;i<5;i++){ float I=float(i); float X=-2.3+I*1.05+.3*has(vec2(I,2.)), ust=2.6+3.6*has(vec2(I,5.)), alt=.9+2.6*has(vec2(I,9.)); float x=X+.035*sin(p.y*2.3+I)+.02*sin(p.y*7.+I*3.); float w=.020+.016*has(vec2(I,3.)); float d=abs(p.x-x)/w; iz=max(iz,smoothstep(1.4,.5,d)*smoothstep(alt,alt+.1,p.y)*smoothstep(ust,ust-1.2,p.y)); vec2 b=(p-vec2(X+.035*sin(alt*2.3+I)+.02*sin(alt*7.+I*3.),alt))/vec2(w*1.9,w*2.7); if(length(b)<1.){izd=b;bas=smoothstep(1.,.8,length(b));} }
  vec3 acik=sehir(E,.068), sisli=sehir(E,.086);
  float kenar=smoothstep(1.9,.62,p.y)*.36+smoothstep(1.2,2.3,abs(p.x))*.16;
  float m=clamp(.15+kenar+.34*(bul(p*vec2(1.1,.8)+3.)-.5)+.10*(bul(p*9.)-.5),0.,.93); m*=1.-.82*iz;
  float tane=gur(p*95.)*.55+gur(p*210.)*.45;
  vec3 c=mix(acik,sisli*.80+vec3(.070,.098,.110)*(.82+.36*tane),m);
  for(int k=0;k<2;k++){ vec4 d=damlalar(p,k==0?.26:.12,float(k)*19.+2.); if(d.z>0.){ vec3 ic=sehir(vec2(E.x-d.x*1.1,-.02-d.y*.75),.10)*1.5+.02; float u=length(d.xy); ic*=.62+.75*smoothstep(-1.,.9,-d.y)*(1.-.30*u*u); ic+=vec3(1.,.86,.66)*smoothstep(.34,.0,length(d.xy-vec2(-.38,.42)))*.42; ic+=vec3(.5,.68,.76)*smoothstep(.6,1.,u)*max(-d.y,0.)*.22; c=mix(c,ic,d.w*.86); } }
  if(bas>0.){ vec3 ic=sehir(vec2(E.x-izd.x,-.02-izd.y*.75),.10)*1.5+.02; ic*=.55+.6*smoothstep(-1.,.9,-izd.y); ic+=vec3(1.,.88,.7)*smoothstep(.36,.0,length(izd-vec2(-.35,.4)))*.5; c=mix(c,ic,bas*.9); }
  // çerçeve: boyası eskimiş koyu petrol ahşap
  float X=abs(p.x-1.12), Y=abs(p.y-5.02); float ray=.66; float cer=0.; vec3 bo=vec3(0.); float eg=0.;
  if(p.y<ray){cer=1.;eg=(ray-p.y)/ray;bo.y=smoothstep(.0,.10,ray-p.y)*(1.-.45*smoothstep(.16,.13,p.y));}
  else if(X<.115){cer=1.;eg=.5;bo.y=.45+.55*smoothstep(.115,.05,X)*(p.x<1.12?1.25:.6);}
  else if(Y<.10){cer=1.;eg=.5;bo.y=.42+.5*smoothstep(.10,.03,Y)*(p.y>5.02?1.2:.7);}
  if(cer>0.){ float l=bul(vec2(p.x*2.2,p.y*26.)), s=smoothstep(.62,.72,bul(p*vec2(7.,9.)+5.)); vec3 b=mix(vec3(.105,.155,.168),vec3(.135,.19,.20),l); b=mix(b,vec3(.20,.145,.10),s*.55*step(p.y,ray)); float lamba=exp(-pow((p.x+2.2)*.42,2.)); c=b*(.32+.55*bo.y)*(vec3(.72,.86,.95)*.95+vec3(1.,.72,.42)*lamba*.85*(1.-.85*sonuk)+vec3(1.,.55,.22)*(1.-sonuk)*.6*exp(-dot(p-vec2(1.7,1.),p-vec2(1.7,1.))*1.1)); net=.90; }
  // cama vuran çerçeve gölgesi
  else c*=mix(.55,1.,smoothstep(.0,.20,p.y-ray))*mix(.6,1.,smoothstep(.115,.24,X))*mix(.65,1.,smoothstep(.10,.2,Y));
  return c;
}
// Ceviz masa: tahtalar enine, damar, gözenek, çizik
vec3 ahsap(vec2 p,out float cila){
  float T=.98, s=(p.y+.33)/T, k=floor(s), v=fract(s); float of=has(vec2(k,3.1))*23.; vec2 q=vec2(p.x+of,p.y);
  float w=bul(vec2(q.x*.42,q.y*1.5)+k*3.1), dg=0.;
  // budak
  vec2 bd=vec2(p.x-(k==1.?-1.28:k==-1.?1.9:9.),(v-.52)*T); dg=exp(-(bd.x*bd.x*7.+bd.y*bd.y*34.));
  float hal=q.y*6.2+w*6.6+.35*bul(q*vec2(1.5,8.))+dg*3.4, r=fract(hal); float gec=smoothstep(.05,.80,r)*smoothstep(1.,.90,r);
  float lif=gur(vec2(q.x*4.,q.y*84.))*.40+gur(vec2(q.x*9.,q.y*230.))*.28+gur(vec2(q.x*1.6,q.y*30.))*.32;
  float gzn=smoothstep(.70,.86,gur(vec2(q.x*8.,q.y*240.)+7.))*smoothstep(.35,.7,gur(vec2(q.x*1.3,q.y*5.)));
  vec3 c=mix(vec3(.170,.102,.062),vec3(.430,.292,.182),clamp(gec*.62+w*.42,0.,1.)); c*=.80+.36*lif; c*=1.-.42*gzn; c=mix(c,vec3(.10,.052,.03),dg*.62);
  c*=.84+.32*has(vec2(k,8.8)); c=mix(c,c*vec3(1.06,.98,.88),has(vec2(k,1.2)));
  float ciz=0.; for(int i=0;i<6;i++){ float I=float(i); vec2 a=vec2(-1.8+3.6*has(vec2(I,1.)),-.6+3.*has(vec2(I,4.))); float ac=(has(vec2(I,6.))-.5)*1.1; vec2 d=p-a; d=mat2(cos(ac),-sin(ac),sin(ac),cos(ac))*d; ciz=max(ciz,smoothstep(.006,.001,abs(d.y+.03*d.x*d.x))*smoothstep(.55,.2,abs(d.x))*(.4+.6*gur(vec2(d.x*30.,I)))); } c=mix(c,c*1.35+.02,ciz*.5);
  float d=min(v,1.-v)*T; c*=mix(.16,1.,smoothstep(.003,.017,d)); c*=1.+.16*smoothstep(.05,.018,d)*smoothstep(.012,.02,d); 
  // ön kenar aşınmış, köşesi ışık alır
  float on=ON-p.y; float asin_=smoothstep(.34,.0,on+.16*(bul(vec2(p.x*3.,4.))-.5)); c=mix(c,c*1.28+vec3(.05,.032,.018),asin_*.55); 
  cila=(.62+.5*lif)*(1.-.5*gzn)*smoothstep(.003,.02,d)*(1.-.5*asin_); return c;
}
vec3 isikMasa(vec2 p){
  vec3 l=mix(vec3(.150,.182,.200),vec3(.060,.110,.185),sonuk); vec2 a=p-vec2(-1.75,.75); l+=vec3(1.,.86,.68)*mix(1.12,.10,sonuk)*exp(-(a.x*a.x*.13+a.y*a.y*.10)); 
  vec2 b=p-MUM; l+=vec3(1.,.55,.22)*(1.-sonuk)*.52/(1.+3.2*dot(b,b));
  if(sonuk>0.){ float t=p.y-CAMZ; vec2 h=vec2(p.x-.34*t,1.02*t); float y=.03+.045*t; l+=vec3(.26,.50,.92)*sonuk*1.25*smoothstep(.66-y,.66+y,h.y)*smoothstep(.115-y,.115+y,abs(h.x-1.12))*smoothstep(.10-y,.10+y,abs(h.y-5.02))*smoothstep(2.9,1.5,abs(h.x+.4)); }
  l*=mix(.34,1.,smoothstep(ARKA-.1,ARKA+1.5,p.y)); return l; }
float cisimGolge(vec2 p){
  float g=0.; vec2 y=normalize(vec2(.42,-.66));
  { vec2 d=p-MUM; float t=clamp(dot(d,y),0.,.95); g=max(g,.62*smoothstep(.34+t*.16,.20,length(d-y*t))*(1.-.6*t)); g=max(g,.55*smoothstep(.42,.24,length(d))); }
  { vec2 d=p-SISE; float t=clamp(dot(d,y),0.,1.3); g=max(g,.5*smoothstep(.24+t*.15,.10,length(d-y*t))*(1.-.5*t)); }
  { vec2 a=vec2(-.50,1.66), b=vec2(-1.88,1.27), e=b-a, d=p-a-vec2(.035,-.05); float t=clamp(dot(d,e)/dot(e,e),0.,1.); g=max(g,.72*smoothstep(.105,.02,length(d-e*t))); }
  return g; }
void main(){
  vec3 top=vec3(0.); float net=1., an=0.;
  for(int s=0;s<4;s++){
    vec2 f=gl_FragCoord.xy+vec2(s==0||s==3?-.25:.25,s<2?-.25:.25); vec2 px=vec2(f.x,boy.y-f.y);
    vec3 r=normalize(bakisT*vec3((px.x-merkez.x)/odak,-(px.y-merkez.y)/odak,-1.)); vec3 c; float nt=1.;
    float t=-goz.y/r.y; vec3 p=goz+r*t;
    if(r.y<0.&&p.z>ARKA){
      if(p.z<ON){
        float cila; vec3 w=ahsap(p.xz,cila); vec3 l=isikMasa(p.xz); float g=cisimGolge(p.xz); c=w*l*(1.-g*.85);
        // cilada pencerenin dağılmış yansıması ve lambanın ılık parlaması
        float nv=-r.y, F=.04+.75*pow(1.-nv,5.); vec3 y=vec3(r.x,-r.y,r.z); vec3 h=p+y*((CAMZ-p.z)/y.z); vec3 ys=sehir(dunyaE(h).xy*vec2(1.,.8)+vec2((gur(vec2(p.x*5.,p.z*60.))-.5)*.16,-.35),.42);
        c+=ys*F*cila*.62*(1.-g*.6); vec2 a=(p.xz-vec2(-1.15,-.55))*vec2(.62,.42); c+=vec3(1.,.74,.45)*exp(-dot(a,a)*2.4)*cila*.055*(1.-.9*sonuk);
        vec2 b=(p.xz-MUM-vec2(-.05,.75))*vec2(3.4,.8); c+=vec3(1.,.56,.22)*exp(-dot(b,b)*1.6)*cila*.16*(1.-sonuk);
        nt=1.-clamp((-.9-p.z)/2.6,0.,1.)*.20;
        // yuvarlatılmış ön köşe
        float on=ON-p.z; c+=vec3(1.,.80,.56)*exp(-pow((on-.035)/.022,2.))*.10*(.5+.5*bul(vec2(p.x*7.,2.)))*exp(-pow((p.x+.9)*.55,2.))*(1.-.7*sonuk);
      } else { // masanın alnı
        vec3 h=goz+r*((ON-goz.z)/r.z); float d=-h.y; float cl; vec3 w=ahsap(vec2(h.x,h.y*2.2+7.),cl); float L=.20-.06*sonuk+.5*(1.-.85*sonuk)*exp(-pow((h.x+1.4)*.6,2.)); c=w*vec3(.62,.60,.62)*L*mix(1.,.30,smoothstep(.0,.55,d)); c*=mix(1.4,1.,smoothstep(.0,.03,d)); c*=mix(.35,1.,smoothstep(.62,.50,d));
      }
    } else { vec3 h=goz+r*((CAMZ-goz.z)/r.z); c=pencere(h,nt); if(h.y<.12)c*=mix(.25,1.,smoothstep(-.25,.12,h.y)); }
    top+=c; an+=nt;
  }
  top*=.25; net=an*.25; top+=(has(gl_FragCoord.xy*1.7)-.5)/200.; o=vec4(top,net);
}`;

  // Alan derinliği: alfa 1 net, azaldıkça bulanık
  const DERIN_FS = ORTAK + `
out vec4 o; uniform sampler2D ham; uniform vec2 boy; uniform float olcek;
float N(float a){return a<.5?a/.48:a;}
void main(){ vec2 uv=gl_FragCoord.xy/boy; vec4 m=texture(ham,uv); float R=(1.-N(m.a))*olcek; vec3 s=m.rgb; float w=1., e=step(m.a,.499); float d0=has(gl_FragCoord.xy)*6.283;
  if(R>.6)for(int i=1;i<44;i++){ float f=float(i), a=f*2.39996+d0*.25, r=sqrt(f/44.)*R; vec4 t=texture(ham,uv+vec2(cos(a),sin(a))*r/boy); float k=smoothstep(r-2.,r+2.,(1.-N(t.a))*olcek*1.3+1.5); s+=t.rgb*k; w+=k; e+=k*step(t.a,.499); }
  o=vec4(s/w+(has(gl_FragCoord.xy+3.)-.5)/255.,1.-e/w); }`;

  // Masadaki ve penceredeki küçük eşyalar
  const ESYA_VS = `#version 300 es
layout(location=0) in vec3 konum; layout(location=1) in vec3 normal; layout(location=2) in vec2 uv; uniform mat4 vp, model; out vec3 N,P,L; out vec2 U;
void main(){vec4 w=model*vec4(konum,1.);N=mat3(model)*normal;P=w.xyz;L=konum;U=uv;gl_Position=vp*w;}`;
  const ESYA_FS = ORTAK + `
in vec3 N,P,L; in vec2 U; out vec4 o; uniform vec3 goz, isik; uniform float tur, net, sonuk;
void main(){ vec3 n=normalize(N), v=normalize(goz-P); if(dot(n,v)<0.)n=-n; vec3 c; float par=0., guc=20.; float az=atan(L.x,L.z);
  if(tur<.5){ c=mix(vec3(.50,.35,.19),vec3(.34,.23,.13),bul(L.xz*9.)); par=.55; guc=18.; }                       // pirinç tabak
  else if(tur<1.5){ c=vec3(.86,.78,.64)*(.95+.08*bul(vec2(az*3.,L.y*5.))); par=.10; }                              // mum
  else if(tur<2.5){ float a6=floor(az/1.0472+.5)*1.0472; vec3 t=normalize(N-dot(N,normalize(N))*0.); c=vec3(.055,.20,.235); par=.5; guc=36.;   // kalem
    if(L.y<.10)c=vec3(.66,.30,.27); else if(L.y<.17){c=vec3(.72,.55,.30);c*=.7+.3*step(.5,fract(L.y*60.));par=.8;} else if(L.y>.26&&L.y<.275)c=vec3(.80,.62,.34);
    float dis=.035*cos(az*6.); { float f=max(fwidth(L.y),.004), k=smoothstep(1.24+dis-f,1.24+dis+f,L.y); c=mix(c,mix(vec3(.72,.52,.34),vec3(.80,.62,.43),gur(vec2(az*5.,L.y*9.))),k); par=mix(par,.06,k); } if(L.y>1.385){c=vec3(.10,.10,.11);par=.35;} }
  else if(tur<3.5){ c=mix(vec3(.060,.190,.205),vec3(.10,.27,.28),smoothstep(.0,.42,L.y))*(.85+.15*smoothstep(.235,.245,L.y)); par=1.; guc=60.; }                                                        // küçük şişe
  else if(tur<4.5){ c=mix(vec3(.20,.24,.15),vec3(.30,.33,.21),gur(L.xy*20.)); }                                   // sap
  else { c=mix(vec3(.42,.34,.56),vec3(.62,.54,.74),has(floor(L.xy*30.)+floor(L.z*30.))); }                         // lavanta
  float d=max(dot(n,isik),0.), s=pow(max(dot(reflect(-v,n),isik),0.),guc);
  vec2 a=P.xz-vec2(-1.75,.75); float lam=(.62+.75*exp(-dot(a,a)*.07))*(1.-.88*sonuk);
  vec3 m=vec3(MUM.x,1.05,MUM.y)-P; float mu=dot(m,m); m/=sqrt(mu)+.001;
  vec3 l=vec3(.22,.265,.29)*(.75+.35*n.y)*(1.-.35*sonuk)+vec3(.34,.50,.70)*sonuk*pow(max(dot(n,normalize(vec3(-.45,.75,-.75))),0.),1.2)*.9+vec3(1.,.82,.58)*d*lam+vec3(1.,.55,.22)*(1.-sonuk)*max(dot(n,m)*.7+.3,0.)*.55/(1.+3.*mu);
  c=c*l+vec3(1.,.86,.66)*s*par*.55*lam;
  if(tur>.5&&tur<1.5)c+=vec3(1.,.50,.18)*(1.-sonuk)*.62*smoothstep(.30,.92,L.y)*(.55+.45*smoothstep(.02,.16,length(L.xz)));  // alevin mumun içine işleyen ışığı
  if(tur>2.5&&tur<3.5){ float k=pow(1.-max(dot(n,v),0.),2.4); c+=vec3(.42,.60,.68)*k*.42+vec3(1.,.62,.30)*(1.-sonuk)*(k*.5+pow(max(dot(reflect(-v,n),m),0.),14.)*.5)*.45; }
  o=vec4(c,net>.99?1.:net*.48); }`;

  /* Yazı takımı: fildişi kaz tüyü ve kalın camlı hokka. İkisi de yerleşim başına bir kez pişer, masadaki gölgeleri de burada. */
  const ODA = ORTAK + `
out vec4 o; uniform vec2 boy, merkez; uniform vec3 goz, yer, mum, isik; uniform mat3 bakisT; uniform vec2 yan; uniform float odak, olcek, mumG, sonuk;
vec3 isin(vec2 f){ vec2 px=vec2(f.x,boy.y-f.y); return normalize(bakisT*vec3((px.x-merkez.x)/odak,-(px.y-merkez.y)/odak,-1.)); }
vec3 yon(vec3 d){ return vec3(d.x*yan.x+d.z*yan.y,d.y,-d.x*yan.y+d.z*yan.x); }
vec3 geri(vec3 d){ return vec3(d.x*yan.x-d.z*yan.y,d.y,d.x*yan.y+d.z*yan.x); }
vec2 ornek(int i){ vec2 k=vec2(i==0||i==3?-.125:.125,i<2?-.375:.375); return i==1||i==2?vec2(k.x*3.,k.y*.334):k; }
vec3 oda(vec3 d,vec3 P,float cila){ vec3 m=normalize(mum+vec3(0.,.10,0.)-P); float a=max(dot(d,m),0.), b=max(dot(d,isik),0.); vec3 c=mix(vec3(.085,.048,.028),vec3(.050,.066,.088),smoothstep(-.18,.30,d.y)); c*=.75+.5*smoothstep(-.9,.9,d.y);
  c+=vec3(1.,.62,.30)*mumG*(pow(a,mix(26.,420.,cila))*mix(.9,5.,cila)+.32*pow(a,5.)); c+=vec3(1.,.90,.74)*(pow(b,mix(20.,130.,cila))*mix(.7,2.0,cila)+.16*pow(b,4.)); float pn=smoothstep(.12,.30,d.y)*smoothstep(.80,.52,d.y)*smoothstep(.15,-.35,d.z); c+=vec3(.20,.27,.36)*pn*.75; return c; }
`;
  /* Tüy: resmi bezde tel tel çizilir (tuyResmi); burada masaya hafif kabarık serilir, mum ince kenarından geçer */
  const TUY_FS = ODA + `
uniform sampler2D tuy; const float EN=.3125;
uniform float kab, dik; float yuk(vec2 u){ float t=clamp(u.x,0.,1.), v=clamp((u.y-.5)*2.,-1.,1.); return (.010+.046*pow(sin(3.14159*pow(t,.85)),1.2)*(1.-.75*v*v)+.016*smoothstep(.72,1.,t))*kab+dik*EN*clamp(u.y,0.,1.)*smoothstep(-.02,.30,t); }
vec4 al(vec2 u,float l){ if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec4(0.); return textureLod(tuy,u,l); }
vec4 renk(vec2 f){ vec3 d=yon(isin(f)), g=yon(goz-yer)/olcek; if(d.y>-.02)return vec4(0.); vec3 M=g-d*g.y/d.y; vec2 u=vec2(M.x,M.z/EN+.5); if(u.x<-.12||u.x>1.12||u.y<-.35||u.y>1.35+dik*length(d.xz)/-d.y)return vec4(0.);
  float px=mix(length(fwidth(M.xz)),fwidth(M.x),step(.01,dik))*2048., lod=max(0.,log2(max(px*.55,.001)));
  float t0=(.075*kab+dik*EN-g.y)/d.y, t1=-g.y/d.y, t=t0, on=1.; vec3 q=g+d*t0; const int AD=34; vec4 yz=vec4(0.); vec2 w; bool bulundu=false; vec3 qs=M; vec4 ks=vec4(0.);
  for(int i=1;i<=AD;i++){ float ty=mix(t0,t1,float(i)/float(AD)); vec3 a=g+d*ty; float f=a.y-yuk(vec2(a.x,a.z/EN+.5)); if(on*f<=0.){ float A=t,B=ty; for(int j=0;j<6;j++){ float m=(A+B)*.5; vec3 e=g+d*m; if((e.y-yuk(vec2(e.x,e.z/EN+.5)))*on>0.)A=m; else B=m; } vec3 e=g+d*B; vec4 kk=al(vec2(e.x,e.z/EN+.5),lod); if(kk.a>ks.a){ks=kk;qs=e;} if(ks.a>.5)break; on=-on; } t=ty; }
  vec4 k=ks; q=qs; u=vec2(q.x,q.z/EN+.5);
  // gölge: tüyün masaya uzaklığı kadar kayar ve yumuşar
  vec3 P=yer+geri(vec3(M.x,0.,M.z))*olcek, l1=yon(isik), lm=mum+vec3(0.,.12,0.)-P; float md=dot(lm,lm); vec3 l2=yon(lm/sqrt(md)); float hh=yuk(vec2(M.x,M.z/EN+.5)); float g1=0.,g2=0.; for(int i=0;i<5;i++){ float e=float(i-2)*.006; vec2 a=M.xz+l1.xz/l1.y*hh+vec2(e,-e*.6), b=M.xz+l2.xz/max(l2.y,.25)*hh+vec2(e*.8,e); g1+=al(vec2(a.x,a.y/EN+.5),4.2).a; g2+=al(vec2(b.x,b.y/EN+.5),4.8).a; } g1*=.2; g2*=.2; float dok=al(vec2(M.x,M.z/EN+.5),5.).a;
  float golge=1.-(1.-.52*g1)*(1.-.30*mumG*g2/(1.+.5*md))*(1.-.26*dok);
  // yüzey: kabarıklık ve tellerin kabartısı
  float e=.004; w=u; vec3 n=normalize(vec3(-(yuk(w+vec2(e,0.))-yuk(w-vec2(e,0.)))/(2.*e),1.,-(yuk(w+vec2(0.,e/EN))-yuk(w-vec2(0.,e/EN)))/(2.*e))); vec2 tx=vec2(1./2048.,1./640.)*exp2(lod); float lx=al(u+vec2(tx.x,0.),lod).g-al(u-vec2(tx.x,0.),lod).g, ly=al(u+vec2(0.,tx.y),lod).g-al(u-vec2(0.,tx.y),lod).g; n=normalize(n-vec3(lx,0.,ly)*1.1);
  vec3 N=geri(n), Q=yer+geri(q)*olcek, L=mum+vec3(0.,.10,0.)-Q; float mm=dot(L,L); L/=sqrt(mm); float dl=max(dot(N,isik),0.), dm=max(dot(N,L)*.75+.25,0.)*mumG/(1.+.9*mm); vec3 r=isin(f);
  vec3 c=k.rgb*(vec3(.27,.29,.32)*(.7+.35*N.y)+vec3(1.,.87,.70)*dl*.62+vec3(1.,.62,.32)*dm*.78)*mix(1.14,.86,step(.01,dik)); float ince=k.a*smoothstep(.95,.55,k.a)+.35; c+=k.rgb*vec3(1.,.66,.36)*mumG*ince*.20/(1.+1.2*mm); // ince yerinden ışık sızar
  float sap=smoothstep(.0,.10,k.r-k.b-.18); vec3 y=reflect(r,N); c+=oda(y,Q,.25)*(.045+.10*sap); 
  return vec4(c*k.a,k.a+golge*(1.-k.a)); }
void main(){ vec4 t=vec4(0.); for(int i=0;i<4;i++)t+=renk(gl_FragCoord.xy+ornek(i)); o=t*.25; o.rgb*=mix(vec3(1.),vec3(.30,.42,.60),sonuk); o.rgb+=(has(gl_FragCoord.xy)-.5)/255.*o.a; }`;
  /* Hokka: köşeleri yumuşak kare cam, içinde lacivert mürekkep, yanında pirinç kapağı ve masada kurumuş bir damla */
  const HOKKA_FS = ODA + `
uniform vec3 KAP; uniform vec2 damla; uniform vec3 mur, sog; const float SEV=.40; float mal; // 0 cam, 1 mürekkep, 2 pirinç
float kare(vec2 p,float h,float r){ p=abs(p)-h+r; return length(max(p,0.))+min(max(p.x,p.y),0.)-r; }
float yum(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float dis(vec3 q){ float a=kare(q.xz,.46,.17), b=abs(q.y-.27)-.27; vec2 w=vec2(a,b)+.085; float g=length(max(w,0.))+min(max(w.x,w.y),0.)-.085; float l=length(q.xz); float n=max(l-.245,abs(q.y-.58)-.10); g=yum(g,n,.12); float h=length(vec2(l-.245,(q.y-.685)*1.15))-.048; return yum(g,h,.03); }
float ic(vec3 q){ float a=kare(q.xz,.365,.13), b=abs(q.y-.30)-.185; vec2 w=vec2(a,b)+.07; float g=length(max(w,0.))+min(max(w.x,w.y),0.)-.07; float n=max(length(q.xz)-.185,abs(q.y-.62)-.20); return yum(g,n,.08); }
float murekkep(vec3 q){ return max(ic(q)-.002,q.y-SEV); }
float kapak(vec3 q){ q-=KAP; float l=length(q.xz), az=atan(q.x,q.z), R=.315+.0055*cos(az*46.)*smoothstep(.02,.05,q.y)*smoothstep(.150,.125,q.y); vec2 w=vec2(l-R,abs(q.y-.088)-.088)+.022; float g=length(max(w,0.))+min(max(w.x,w.y),0.)-.022; g-=.010*smoothstep(.30,.0,l); g+=.0075*(smoothstep(.215,.222,l)-smoothstep(.240,.247,l))*step(.1,q.y); return g*.85; }
float D(vec3 q){ float a=max(dis(q),-ic(q)), b=murekkep(q), c=kapak(q); mal=0.; float d=a; if(b<d){d=b;mal=1.;} if(c<d){d=c;mal=2.;} return d*.92; }
vec3 ner(vec3 q){ vec2 e=vec2(.0016,-.0016); return normalize(e.xyy*D(q+e.xyy)+e.yyx*D(q+e.yyx)+e.yxy*D(q+e.yxy)+e.xxx*D(q+e.xxx)); }
float golge(vec3 q,vec3 d,float k){ float s=1.,t=.02; for(int i=0;i<28;i++){ vec3 p=q+d*t; float h=min(dis(p),kapak(p)); s=min(s,k*h/t); if(s<.003||t>2.4)break; t+=clamp(h,.02,.16); } s=clamp(s,0.,1.); return s*s*(3.-2.*s); }
// mürekkebin içi: ışığın geçtiği yol kısaysa mavisi açılır
vec3 icRenk(vec3 q,vec3 d,vec3 lm){ float y=0.; vec3 p=q; for(int i=0;i<14;i++){ p+=d*.05; if(murekkep(p)>0.)break; y+=.05; } vec3 T=exp(-y*sog); float w=max(dot(normalize(vec3(d.x,0.,d.z)+1e-4),normalize(vec3(lm.x,0.,lm.z))),0.); return mur*.26+T*(mix(vec3(.24),mur*3.2,.75)*.55+vec3(.9,.75,.85)*mumG*pow(w,2.)*.55); }
vec4 renk(vec2 f){ vec3 r=isin(f), d=yon(r), g=yon(goz-yer)/olcek; float t=(.82-g.y)/d.y, son=(-.0-g.y)/d.y; if(d.y>-.02)return vec4(0.); t=max(t,0.); vec3 M=g+d*son; if(length(M.xz)>3.)return vec4(0.); bool vur=false; vec3 q=g+d*t; float m=0.;
  for(int i=0;i<90;i++){ q=g+d*t; float h=D(q); if(h<.0008){vur=true;m=mal;break;} t+=h; if(t>son)break; }
  if(vur){ vec3 n=ner(q), N=geri(n), P=yer+geri(q)*olcek; vec3 lm=mum+vec3(0.,.08,0.)-P; float md=dot(lm,lm); lm/=sqrt(md); vec3 y=reflect(r,N), lq=yon(lm); float nv=max(dot(-r,N),0.), F=.04+.96*pow(1.-nv,5.); vec3 en=oda(y,P,1.);
    if(m>1.5){ float s1=golge(q+n*.02,yon(isik),8.), s2=golge(q+n*.02,lq,6.); vec3 L=vec3(.20,.235,.27)*(.7+.4*N.y)+vec3(1.,.86,.68)*max(dot(N,isik),0.)*s1*.95+vec3(1.,.60,.30)*max(dot(N,lm)*.8+.2,0.)*s2*mumG*.75; float ao=clamp(q.y*7.+.35,0.,1.), lek=gur(q.xz*9.+3.); vec3 b=mix(vec3(.80,.56,.27),vec3(.62,.42,.21),lek*.7); en=oda(y,P,.45); return vec4((b*L*.62+b*en*1.15*mix(.5,1.,max(s1,s2)))*ao*(.86+.20*gur(vec2(length(q.xz-KAP.xz)*160.,2.))),1.); }
    if(m>.5){ vec3 c=icRenk(q,refract(d,n,.75),lq); float mn=smoothstep(.03,.0,-ic(q)); c+=en*F*1.6+mur*2.6*mn*.5; return vec4(c,1.); }
    // cam: kırılıp içeri girer, mürekkebe varırsa onu, varmazsa masayı gösterir
    vec3 k=refract(d,n,.68), p=q+k*.01; bool v2=false; float yol=0.; for(int i=0;i<40;i++){ float h=murekkep(p); if(h<.002){v2=true;break;} h=max(h*.9,.006); p+=k*h; yol+=h; if(p.y<0.||dis(p)>.01)break; }
    vec3 ek=min(en,vec3(1.1,1.,.92))*(min(F,.42)*1.1+.05)+(vec3(1.,.92,.80)*(smoothstep(.965,.995,dot(y,isik))*.75)+vec3(1.,.74,.45)*mumG*smoothstep(.955,.99,dot(y,lm))*.80)*(1.-.90*smoothstep(.93,.99,n.y)); ek*=1.-.45*smoothstep(.93,.99,n.y); float kenar=pow(1.-nv,2.5); float w=max(dot(normalize(vec3(q.x,0.,q.z)+1e-4),-normalize(vec3(lq.x,0.,lq.z))),0.); vec3 ic2=vec3(1.,.70,.40)*mumG*pow(w,3.)*.16/(.6+md)+vec3(.30,.38,.42)*.10*kenar; // karşı kenarda toplanan ışık
    if(v2){ vec3 c=icRenk(p,k,lq); return vec4(c*.92+ek+ic2+vec3(.20,.30,.44)*kenar*.55,1.); }
    vec3 u=k; float a=.26+.40*kenar; return vec4(ek+ic2*1.6+vec3(.040,.056,.062)+vec3(.24,.33,.38)*kenar*.6,a); }
  vec3 P=yer+geri(M)*olcek, lm=mum+vec3(0.,.10,0.)-P; float md=dot(lm,lm); lm/=sqrt(md); vec3 lq=yon(lm); M.y=.004; float s1=golge(M,yon(isik),6.), s2=mix(1.,golge(M,lq,5.),mumG); float ao=0.; for(int i=1;i<5;i++){ float h=float(i)*.05; vec3 p=M+vec3(0.,h,0.); ao+=max(h-min(dis(p),kapak(p)),0.)/h*.25; }
  float a=1.-(1.-.50*(1.-s1))*(1.-.34*(1.-s2)/(1.+.5*md))*(1.-.60*ao); vec3 c=vec3(0.);
  // camın topladığı ışık: gölgenin ortasında lacivert bir parıltı
  vec2 ld=-normalize(lq.xz); float s=dot(M.xz,ld), e=dot(M.xz,vec2(-ld.y,ld.x)); c+=mumG*(mur*4.6*.16*exp(-pow((s-.74)/.24,2.)-pow(e/.26,2.))+vec3(1.,.74,.46)*.10*exp(-pow((s-.70-.55*e*e)/.07,2.)-pow(e/.30,2.)))/(.8+md);
  // kurumuş damla
  vec2 dp=M.xz-damla; float da=atan(dp.x,dp.y), dr=length(dp*vec2(1.,1.12))/(.056+.003*sin(da*3.+1.)+.002*sin(da*5.)); float dm=smoothstep(1.22,.70,dr)*(.40+.14*smoothstep(.45,.90,dr)+.10*gur(M.xz*60.)); c=mix(c,mur*1.05,dm); a=mix(a,1.,dm); // tahtaya emilmiş, damarı görünür
  return vec4(c,a); }
void main(){ vec4 t=vec4(0.); for(int i=0;i<4;i++)t+=renk(gl_FragCoord.xy+ornek(i)); o=min(t*.25,vec4(1.)); o.rgb*=mix(vec3(1.),vec3(.34,.46,.64),sonuk); o.rgb+=(has(gl_FragCoord.xy)-.5)/255.*o.a; }`;

  /** Kaz tüyünün resmi: ucu solda, 2048 x 640. Teller tek tek; birkaç yerde doğal yarık, dipte hav */
  /* Kişinin masası: ahşabın tonu, mürekkep (ve ışığı süzüşü), tüyün rengi. İkisi aynı işçilik, iki ayrı oda */
  const TEMA = { gece: { masa: [1, 1, 1], mur: [0.030, 0.052, 0.130], sog: [22, 14, 7], tuy: [0.90, 0.82, 0.88], ipek: [0.030, 0.050, 0.19], ipek2: [0.012, 0.13, 0.19], tuyla: 0.25 }, gul: { masa: [1.50, 1.56, 1.62], mur: [0.165, 0.026, 0.074], sog: [5.5, 22, 13], tuy: [1.05, 1.03, 1.08], ipek: [0.10, 0.045, 0.06], ipek2: [0.12, 0.06, 0.08], tuyla: 1 } };
  /** Kişinin tüyü. gece: uzun, kıvrımlı lacivert kuyruk tüyü, pirinç uç. gul: kabarık, uçları kıvrılan pudra pembe tüy, pembe altın uç, inci.
   *  kalin: kavanozun önünde çok alçaktan bakılır, sap ve uç orada da seçilsin diye dolgun çizilir. Yazan uç hep (46, 400) */
  function tuyResmi(kim, kalin, hafif) { // hafif: yavaş telefonda yarı boy, seyrek tel
    const W = 2048, H = 640, c = document.createElement('canvas'), bo = hafif ? 0.5 : 1, sk = hafif ? 0.5 : 1; c.width = W * bo; c.height = H * bo; const x = c.getContext('2d'), z = g.Fizik.zar(41), gul = kim === 'gul'; x.scale(bo, bo); x.lineCap = 'round';
    const kar = (a, b, t) => a + (b - a) * t, yum = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const X0 = 46, X1 = gul ? 1740 : 1905, D0 = gul ? 0.25 : 0.27, sx = (t) => X0 + (X1 - X0) * t, sy = gul ? (t) => 400 - 150 * Math.sin(Math.PI * Math.pow(t, 0.95) * 0.78) + 62 * Math.pow(t, 5) : (t) => 400 - 262 * Math.sin(Math.PI * Math.pow(t, 0.96) * 0.80) + 60 * Math.pow(t, 6), sa = (t) => Math.atan2(sy(t + 0.004) - sy(t - 0.004), sx(t + 0.004) - sx(t - 0.004));
    const G = g.Mekan.tuyRenk ?? { dip: [[255, 244, 247], [251, 220, 231], [232, 178, 199]], uc: [[243, 172, 206], [215, 110, 162], [168, 56, 108]], ipek: ['#ee9ab6', '#b84a74', '#dd7f9f', '#8c3055'] }, R = gul ? G : { dip: [[186, 200, 228], [110, 134, 184], [58, 80, 136]], uc: [[74, 112, 196], [27, 48, 116], [12, 22, 64]] };
    const rk = (n, t) => { const v = yum(D0 - 0.02, gul ? 0.98 : 0.42, t); return R.dip[n].map((a, i) => kar(a, R.uc[n][i], v)); }, ton = (a, l) => { const k = (z() - 0.5) * 14; return `rgba(${Math.round(l[0] + k)},${Math.round(l[1] + k)},${Math.round(l[2] + k)},${a})`; };
    // hav: dipte yumuşak, kıvrık, yarı saydam; kalın olanların kendi tüycükleri var
    for (let i = 0; i < 780 * sk; i++) {
      const t = D0 - 0.055 + Math.pow(z() * 0.5 + z() * 0.5, 0.9) * 0.17, k = z() < 0.5 ? -1 : 1, on = i > 560 * sk, a = sa(t) + k * (0.75 + z() * 0.85), L = (30 + z() * 92) * (0.22 + yum(D0 - 0.055, D0 + 0.055, t) * 0.80) * (on ? 0.82 : 1), kv = (z() - 0.5) * 6.0 - k * 1.5; let px = sx(t), py = sy(t), A = a; const P = [[px, py, A]];
      for (let q = 1; q <= 9; q++) { A += kv * 0.11 * (q / 9) + (z() - 0.5) * 0.10; px += Math.cos(A) * L / 9; py += Math.sin(A) * L / 9; P.push([px, py, A]); }
      const r0 = rk(on ? 0 : z() < 0.6 ? 1 : 0, D0); x.strokeStyle = ton(on ? 0.62 : 0.26 + z() * 0.24, r0); x.lineWidth = on ? 1.5 : 1 + z() * 1.3; x.beginPath(); P.forEach((p, q) => (q ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke();
      if (on) { x.strokeStyle = ton(0.30, r0); x.lineWidth = 0.8; x.beginPath(); for (let q = 2; q < 9; q++) for (const m of [-1, 1]) { const p = P[q], l = 5 + z() * 9, B = p[2] + m * 0.8; x.moveTo(p[0], p[1]); x.lineTo(p[0] + Math.cos(B) * l, p[1] + Math.sin(B) * l); } x.stroke(); }
    }
    if (gul) { // gevşek, uzun teller: ucu kıvrılır, iki yanında ince tüycükler
      const en = (t, k) => { const u = (t - D0) / (1 - D0); return (k < 0 ? 205 : 188) * Math.pow(yum(-0.06, 0.34, u), 0.8) * (1 - 0.30 * Math.pow(Math.max(0, u), 4)); };
      // alttaki koyu gövde: üstündeki açık teller tek tek seçilir
      { const k2 = document.createElement('canvas'); k2.width = 256; k2.height = 80; const y = k2.getContext('2d'); y.scale(1 / 8, 1 / 8); y.lineCap = 'round'; y.lineWidth = 13; for (let i = 0; i < 210; i++) { const t = D0 + 0.03 + (0.965 - D0) * i / 210; for (const k of [-1, 1]) { const L = en(t, k) * 0.56, A = sa(t) + k * kar(1.10, 0.84, (t - D0) / (1 - D0)); y.strokeStyle = ton(0.20, rk(2, t)); y.beginPath(); y.moveTo(sx(t), sy(t)); y.lineTo(sx(t) + Math.cos(A) * L, sy(t) + Math.sin(A) * L); y.stroke(); } } x.imageSmoothingQuality = 'high'; x.drawImage(k2, 0, 0, W, H); }
      // teller öbek öbek durur: her öbeğin yönü, boyu ve tonu birbirine yakındır
      const obek = []; for (let q = 0; q < 2; q++) { const l = []; for (let t = D0; t < 1.02;) { const w = 0.009 + z() * 0.017; l.push({ t, w, a: (z() - 0.5) * 0.22, l: 0.86 + z() * 0.26, k: (z() - 0.5) * 0.9, r: z() }); t += w; } obek.push(l); } const obekte = (t, k) => { const l = obek[k < 0 ? 0 : 1]; let a = 0, b = l.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (l[m].t <= t) a = m; else b = m - 1; } return l[a]; };
      const N = Math.round(660 * sk); for (let kat = 0; kat < 3; kat++) for (let i = 0; i < N; i++) { const t = D0 + (1 - D0) * Math.min(1, (i + z() * 1.6) / N), k = z() < 0.5 ? -1 : 1, u = (t - D0) / (1 - D0), ob = obekte(t, k), L = en(t, k) * (0.66 + z() * 0.36) * ob.l * (kat ? 1 : 1.05) * (z() < 0.03 ? 0.45 : 1); if (L < 5) continue; const a = sa(t) + k * kar(kar(1.12, 0.86, u), 0.10 + z() * 0.75, yum(0.86, 1, u)) + (z() - 0.5) * 0.16 + ob.a, kv = k * (1.2 + z() * 1.2 + ob.k) * (z() < 0.80 ? -1 : 0.8), X = sx(t), Y = sy(t);
        const P = []; let px = X, py = Y, A = a; for (let j = 0; j <= 14; j++) { P.push([px, py, A]); const v = j / 14; A += kv * Math.pow(v, 2.4) * 0.40 + k * -0.012; px += Math.cos(A) * L / 14; py += Math.sin(A) * L / 14; }
        const kt = kat === 0 ? 2 : kat === 1 ? (ob.r < 0.30 ? 2 : 1) : ob.r < 0.62 ? 0 : 1; x.strokeStyle = ton(kat === 0 ? 0.66 : 0.70, rk(kt, t)); x.lineWidth = kat === 0 ? 3.4 : 1.7 + z() * 0.9; x.beginPath(); x.moveTo(P[0][0], P[0][1]); for (let j = 1; j < 14; j++) x.quadraticCurveTo(P[j][0], P[j][1], (P[j][0] + P[j + 1][0]) / 2, (P[j][1] + P[j + 1][1]) / 2); x.lineTo(P[14][0], P[14][1]); x.stroke();
        if (kat && hafif && i % 2) continue; x.strokeStyle = ton(kat === 0 ? 0.26 : 0.50, rk(kat === 0 ? 1 : kt ? 1 : 0, t)); x.lineWidth = 0.9; x.beginPath(); for (let j = 2; j <= 14; j++) for (const s of [-1, 1]) { const q = P[j], l = (6 + z() * 9) * Math.sin(Math.PI * Math.min(1, 0.22 + j / 19)), B = q[2] + s * (0.55 + z() * 0.35); x.moveTo(q[0], q[1]); x.quadraticCurveTo(q[0] + Math.cos(B) * l * 0.6, q[1] + Math.sin(B) * l * 0.6, q[0] + Math.cos(B - s * 0.5) * l, q[1] + Math.sin(B - s * 0.5) * l); } x.stroke(); }
      // birkaç kaçak tel
      for (let i = 0; i < 44; i++) { const t = D0 + 0.03 + z() * (0.93 - D0), k = z() < 0.5 ? -1 : 1, A = sa(t) + k * (0.8 + z() * 0.5), L = en(t, k) * (1.10 + z() * 0.22), X = sx(t), Y = sy(t), b = k * (0.5 + z() * 0.9); x.strokeStyle = ton(0.6, rk(z() < 0.5 ? 0 : 1, t)); x.lineWidth = 1.3; x.beginPath(); x.moveTo(X, Y); x.bezierCurveTo(X + Math.cos(A) * L * 0.5, Y + Math.sin(A) * L * 0.5, X + Math.cos(A - b * 0.3) * L * 0.9, Y + Math.sin(A - b * 0.3) * L * 0.9, X + Math.cos(A - b) * L * 0.98, Y + Math.sin(A - b) * L * 0.98); x.stroke(); }
    } else { // horoz kuyruğu gibi: dış yanı dar ve sıkı, iç yanı geniş, uca doğru uzayıp sivrilir
      const en = (t, k) => { const u = (t - D0) / (1 - D0); if (u < 0) return 0; return (k < 0 ? 98 : 212) * Math.pow(yum(-0.02, 0.26, u), 0.7) * Math.pow(Math.max(0, 1 - Math.pow(u, 3.2)), 0.62) * (k > 0 ? 1 - 0.16 * Math.sin(u * 5.2) : 1); }; const YARIK = { '-1': [[0.452, 0.004], [0.606, 0.010], [0.79, 0.005]], 1: [[0.405, 0.007], [0.476, 0.017], [0.592, 0.006], [0.694, 0.014], [0.838, 0.009]] };
      // teller kancalarıyla öbek öbek tutunur: öbek arası ince gölge, her öbeğin tonu ve açısı biraz ayrı
      const OB = {}; for (const k of [-1, 1]) { const l = []; for (let t = D0; t < 1.01;) { const w = 0.004 + z() * 0.013; l.push({ t, w, e: (z() - 0.5) * 0.030, o: 0.965 + z() * 0.05, r: z() }); t += w; } OB[k] = l; } const obek = (t, k) => { const l = OB[k]; let a = 0, b = l.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (l[m].t <= t) a = m; else b = m - 1; } return l[a]; };
      const tel = (t, k, w, renk, ek = 0, oran = 1) => { let kay = 0; for (const [y, g0] of YARIK[k]) { const d = t - y; kay += Math.sign(d || 1) * g0 * Math.exp(-Math.abs(d) / 0.030); } const L = en(t, k) * oran; if (L < 2) return; const a = sa(t), ac = kar(kar(0.66, 0.36, yum(D0, 1, t)), 0.16, yum(0.86, 1, t)) + ek, X = sx(t), Y = sy(t), u = (v, e) => { const A = a + k * (ac - v * 0.24), l = Math.min(L / Math.sin(ac), 330) * v; return [X + Math.cos(A) * l + kay * 1900 * v * v * e, Y + Math.sin(A) * l]; }; const p1 = u(0.55, 0.6), p2 = u(1, 1); x.strokeStyle = renk; x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); x.stroke(); };
      for (const k of [1, -1]) {
        const N1 = 1600, N2 = Math.round(1300 * sk); for (let i = 0; i < N1; i++) { const t = D0 + (1 - D0) * (i / N1) * 0.995, b = obek(t, k), p = (t - b.t) / b.w; tel(t, k, 2.7, ton(0.94, rk(p > 0.80 || b.r < 0.24 ? 2 : 1, t)), b.e + (z() - 0.5) * 0.008, b.o + z() * 0.022); }
        for (let i = 0; i < N2; i++) { const t = D0 + (1 - D0) * z() * 0.99, b = obek(t, k), p = (t - b.t) / b.w, acik = p < 0.34 && b.r > 0.30; tel(t, k, acik ? 1.5 : 1.1, ton(acik ? 0.74 : 0.36, rk(acik || z() < 0.30 ? 0 : 2, t)), b.e + (z() - 0.5) * 0.010, b.o * (0.90 + z() * 0.11)); }
        for (const b of OB[k]) tel(b.t, k, 2.0, ton(0.50, rk(2, b.t).map((v) => v * 0.55)), b.e, b.o); // öbek arası gölge
        for (let i = 0; i < 54; i++) { const t = D0 + 0.01 + (0.95 - D0) * z(); tel(t, k, 1.3, ton(0.80, rk(z() < 0.5 ? 0 : 1, t)), (z() - 0.5) * 0.16, 1.02 + z() * 0.09); } // kenardan kaçan teller
      }
      // yeşile çalan ipek pırıltı: tüyün geniş yanında uzun, yumuşak bir kuşak
      x.globalCompositeOperation = 'source-atop'; x.filter = 'blur(14px)'; for (const [o, w, r] of [[62, 54, 'rgba(22,82,128,.22)'], [104, 34, 'rgba(34,122,142,.13)'], [-34, 22, 'rgba(70,110,200,.20)'], [18, 20, 'rgba(8,14,48,.34)']]) { x.strokeStyle = r; x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 70; i++) { const t = kar(0.36, 0.93, i / 70), A = sa(t), q = o * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, (i + 6) / 76))); x.lineTo(sx(t) - Math.sin(A) * q, sy(t) + Math.cos(A) * q); } x.stroke(); } x.filter = 'none';
    }
    x.globalCompositeOperation = 'source-atop'; for (const [k, w, r] of [[1, 30, gul ? 'rgba(176,84,112,.10)' : 'rgba(4,8,34,.22)'], [1, 14, gul ? 'rgba(176,84,112,.14)' : 'rgba(4,8,34,.30)']]) { x.strokeStyle = r; x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 80; i++) { const t = D0 + (0.985 - D0) * i / 80; x.lineTo(sx(t), sy(t) + k * w * 0.35); } x.stroke(); } x.globalCompositeOperation = 'source-over';
    // sap: dipte boynuz gibi, uca doğru incelir
    const kal = (t) => (t < D0 ? 19 : kar(19, 2.2, Math.pow((t - D0) / (1 - D0), 0.62))) * (kalin ? kar(2.9, 1.25, yum(0.12, 0.50, t)) : 1), serit = (r, o0, o1, a, b) => { x.fillStyle = r; x.beginPath(); for (let i = 0; i <= 140; i++) { const t = kar(a, b, i / 140); x.lineTo(sx(t), sy(t) + kal(t) * o0); } for (let i = 140; i >= 0; i--) { const t = kar(a, b, i / 140); x.lineTo(sx(t), sy(t) + kal(t) * o1); } x.fill(); };
    const sg = x.createLinearGradient(sx(0), 0, sx(0.6), 0); (gul ? ['#efcfc6', '#fbe6e6', '#fff5f8'] : ['#d3b57c', '#e4dcc4', '#b9c8e4']).forEach((r, i) => sg.addColorStop(i / 2, r)); serit(sg, -0.5, 0.5, 0.09, 0.985); serit(gul ? 'rgba(150,84,84,.30)' : 'rgba(40,44,70,.36)', 0.20, 0.5, 0.09, 0.97); serit('rgba(255,252,246,.8)', -0.34, -0.16, 0.09, 0.95);
    { // boynuz: içi hafif saydam görünür, koyu öz çizgisi ve boğumlar
      serit(gul ? 'rgba(170,96,92,.20)' : 'rgba(120,74,26,.26)', -0.04, 0.16, 0.10, D0 + 0.03); x.lineWidth = 1.5; for (let i = 0; i < 7; i++) { const t = 0.118 + Math.pow((i + z() * 0.8) / 7, 1.3) * (D0 - 0.135), X = sx(t), Y = sy(t), q = kal(t) * 0.47; x.strokeStyle = `rgba(${gul ? '150,84,80' : '104,66,24'},${0.10 + z() * 0.16})`; x.beginPath(); x.moveTo(X + 2, Y - q); x.quadraticCurveTo(X + 5, Y, X, Y + q); x.stroke(); }
      x.strokeStyle = gul ? 'rgba(150,84,92,.34)' : 'rgba(18,24,58,.42)'; x.lineWidth = 1.2; x.beginPath(); for (let i = 0; i <= 90; i++) { const t = kar(D0 + 0.02, 0.90, i / 90); x.lineTo(sx(t), sy(t) + kal(t) * 0.04); } x.stroke(); // sırt oluğu
    }
    // maden uç ve bilezik: ortası yarık, üstü ince kazıma
    const M = gul ? ['#7a4a1c', '#fff0c8', '#dba24e', '#f2cf86', '#5e380f'] : ['#70450f', '#fff0be', '#d8a144', '#f1cd7c', '#573409'], maden = (y) => { const q = x.createLinearGradient(0, -y, 0, y); M.forEach((r, i) => q.addColorStop([0, 0.24, 0.50, 0.70, 1][i], r)); return q; }, kz = gul ? 'rgba(96,58,16,.75)' : 'rgba(82,48,8,.8)';
    x.save(); x.translate(sx(0), sy(0)); x.rotate(Math.atan2(sy(0.11) - sy(0), sx(0.11) - sx(0))); x.scale(1, kalin ? 2.3 : 1.15); x.lineJoin = 'round';
    x.fillStyle = maden(16); x.strokeStyle = kz; x.lineWidth = 1.3; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(22, -3, 40, -14, 66, -16); x.bezierCurveTo(82, -17, 92, -12, 104, -11); x.lineTo(104, 11); x.bezierCurveTo(92, 12, 82, 17, 66, 16); x.bezierCurveTo(40, 14, 22, 3, 0, 0); x.fill(); x.stroke(); { const mk = gul ? '92,14,44' : '16,24,66'; x.fillStyle = `rgba(${mk},.80)`; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(16, -2.4, 26, -7, 33, -9.5); x.quadraticCurveTo(38, -5, 35, -1.5); x.quadraticCurveTo(44, 0, 35, 2.5); x.quadraticCurveTo(39, 5, 32, 9); x.bezierCurveTo(26, 7, 16, 2.4, 0, 0); x.fill(); x.strokeStyle = 'rgba(255,248,222,.75)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(40, -9.5); x.bezierCurveTo(52, -12.5, 66, -13.5, 90, -9); x.stroke(); }
    x.strokeStyle = 'rgba(28,14,6,.95)'; x.lineWidth = 2.1; x.beginPath(); x.moveTo(3, 0); x.lineTo(58, 0); x.stroke(); x.fillStyle = 'rgba(24,12,6,.95)'; x.beginPath(); x.ellipse(62, 0, 5, 3.6, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,240,200,.6)'; x.lineWidth = 1; x.beginPath(); x.ellipse(62, 0, 6.4, 4.8, 0, 0.3, 2.6); x.stroke(); x.strokeStyle = kz; x.lineWidth = 1.3;
    x.fillStyle = maden(14); x.beginPath(); x.roundRect(98, -13, 108, 26, 5); x.fill(); x.stroke(); for (const X of [106, 112, 192, 198]) { x.beginPath(); x.moveTo(X, -12.5); x.quadraticCurveTo(X + 3, 0, X, 12.5); x.stroke(); }
    x.lineWidth = 1.1; if (gul) { for (let i = 0; i < 5; i++) { const X = 124 + i * 14.5; x.beginPath(); for (let j = 0; j <= 20; j++) { const a = j / 20 * 6.283, q = 3.8 * (0.6 + 0.4 * Math.abs(Math.cos(a * 2.5))); x.lineTo(X + Math.cos(a) * q, Math.sin(a) * q * 1.3); } x.stroke(); } } else { x.beginPath(); for (let i = 0; i <= 60; i++) { const X = 118 + i * 1.12; x.lineTo(X, Math.sin(i * 0.42) * 5); } x.stroke(); for (let i = 0; i < 8; i++) { const X = 121.7 + i * 8.4, k = i % 2 ? 1 : -1; x.beginPath(); x.ellipse(X, k * 6.5, 3.4, 1.7, k * 0.6, 0, 7); x.stroke(); } }
    x.fillStyle = kalin ? (gul ? 'rgba(66,8,30,.92)' : 'rgba(12,18,48,.94)') : 'rgba(0,0,0,0)'; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(22, -3, 34, -11, 46, -13); x.quadraticCurveTo(40, 0, 46, 13); x.bezierCurveTo(34, 11, 22, 3, 0, 0); x.fill(); x.restore();
    if (gul) { // ince ipek kurdele: iki sarım, küçük fiyonk, iki uç, ortasında inci
      const T = 0.205, a = sa(T), ipek = (y0, y1) => { const q = x.createLinearGradient(0, y0, 0, y1); [0, 0.35, 0.62, 1].forEach((t, i) => q.addColorStop(t, G.ipek[i])); return q; }, sekil = (f, y0, y1) => { x.fillStyle = ipek(y0, y1); x.beginPath(); f(); x.closePath(); x.fill(); x.stroke(); }; x.save(); x.translate(sx(T), sy(T)); x.rotate(a); x.strokeStyle = 'rgba(120,48,64,.55)'; x.lineWidth = 1.4;
      sekil(() => { x.moveTo(-2, 6); x.bezierCurveTo(-14, 44, -46, 58, -40, 104); x.lineTo(-26, 94); x.lineTo(-20, 108); x.bezierCurveTo(-22, 66, 8, 48, 8, 8); }, 6, 108); sekil(() => { x.moveTo(2, 6); x.bezierCurveTo(22, 36, 34, 62, 60, 84); x.lineTo(62, 68); x.lineTo(76, 70); x.bezierCurveTo(50, 50, 32, 30, 12, 4); }, 6, 84);
      for (const k of [-1, 1]) sekil(() => { x.moveTo(0, 0); x.bezierCurveTo(k * 16, -34, k * 58, -40, k * 60, -12); x.bezierCurveTo(k * 60, 12, k * 20, 12, 0, 2); }, -34, 12);
      const q = x.createRadialGradient(-4, -6, 1, 0, 0, 15); q.addColorStop(0, '#ffffff'); q.addColorStop(0.35, '#fbf1ea'); q.addColorStop(0.75, '#e3cfcb'); q.addColorStop(1, '#a98c8e'); x.fillStyle = q; x.beginPath(); x.arc(0, 0, 14, 0, 7); x.fill(); x.stroke(); x.restore(); }
    return c;
  }

  // Her karede: pişmiş resim, kavanozun gölgesi ve ışığı, alev, süzülen damla
  const FON_FS = ORTAK + `
out vec4 o; uniform sampler2D fon, fon2; uniform float sonuk; uniform vec4 lav; uniform vec2 boy, merkez; uniform vec3 goz; uniform mat3 bakisT; uniform float odak, dolu, kay, karart, parilti, ilik, t, ust, alt; uniform vec4 alev, damla; uniform vec3 isik;
void main(){
  vec2 uv=gl_FragCoord.xy/boy; vec2 px=vec2(gl_FragCoord.x,boy.y-gl_FragCoord.y); float bir=odak/12.;
  vec2 uy=uv; if(abs(lav.z)>.0005){ vec2 a=(px-lav.xy)/bir; float k=clamp(a.y/-1.5,0.,1.2); uy.x-=lav.z*k*k*(1.-smoothstep(.34,.66,abs(a.x)))*smoothstep(-2.,-1.7,a.y)*bir/boy.x; }
  vec4 pis=texture(fon,uy); if(sonuk>.001)pis.rgb=mix(pis.rgb,texture(fon2,uy).rgb,sonuk); vec3 c=pis.rgb; vec3 r=normalize(bakisT*vec3((px.x-merkez.x)/odak,-(px.y-merkez.y)/odak,-1.));
  float tt=-goz.y/r.y; vec3 p=goz+r*tt;
  if(r.y<0.&&p.z>ARKA&&p.z<ON){
    vec2 q=vec2(p.x-kay,p.z); float d=length(q); vec2 y=-isik.xz/isik.y; float Y=length(y); y/=Y;
    // camın gölgesi: ışığın geldiği yönün tersine uzar, uzaklaştıkça yumuşar
    float s=clamp(dot(q,y),0.,Y*2.45), u=length(q-y*s), yum=.05+.13*s; float ic=smoothstep(1.+yum,1.-yum,u);
    float cam=ic*(1.-.55*sonuk)*smoothstep(.55,1.,d)*(.30+.26*smoothstep(.62,.98,u))*mix(1.,.45,s/(Y*2.45)); float kagit=ic*dolu*.34*smoothstep(1.7,.2,s);
    float mantar=smoothstep(.72+yum,.72-yum,length(q-y*Y*2.55))*.30;
    float dokun=smoothstep(1.16,.80,d); dokun*=dokun; dokun*=mix(.20+.5*dolu,1.,smoothstep(.45,.93,d)); // camın dibinden masa seçilsin
   
    c*=1.-clamp(max(cam+kagit,mantar),0.,.72); c*=1.-.90*dokun;
    // gölgenin içinde camın topladığı ışık: eksende parlak bir çizgi, kenarda ince yay
    float ek=abs(dot(q,vec2(-y.y,y.x))); float odakl=exp(-pow(ek/(.13+.10*s),2.))*smoothstep(.95,1.35,s)*smoothstep(3.0,1.5,s); float yay=exp(-pow((u-.90)/.035,2.))*smoothstep(.75,1.2,s)*smoothstep(2.6,1.2,s);
    c+=vec3(1.,.78,.50)*(odakl*.27+yay*.10)*(1.-.55*dolu)*(1.-.85*sonuk);
    // kavanozun içindeki sıcaklık masaya yayılır
    float disi=smoothstep(.86,1.2,d); c+=c*vec3(1.45,1.2,.92)*ilik*(.62*exp(-pow(max(d-.95,0.)*1.9,2.))+.25*exp(-d*d*.22))*disi; c+=vec3(1.,.55,.2)*ilik*.035*exp(-pow(max(d-.95,0.)*1.6,2.))*disi;
    c+=vec3(1.,.62,.26)*parilti*.12*exp(-pow(max(d-.95,0.)*1.5,2.))*disi;
    // cilada kavanozun yumuşak yansıması
    float ya=exp(-pow(q.x/.86,4.))*smoothstep(2.35,1.0,q.y)*smoothstep(.86,1.05,q.y); c=mix(c,c*.72+mix(vec3(.05,.075,.085),vec3(.20,.165,.12),dolu*.8),ya*.42*(.7+.6*gur(vec2(p.x*26.,p.z*3.))));
    vec2 b=p.xz-MUM; c+=c*vec3(1.6,.9,.35)*(alev.w-.92)*1.1/(1.+2.4*dot(b,b));
    c=mix(pis.rgb,c,pis.a);
  }
  // alev: küçük, sakin; çevresinde buğunun tuttuğu hale
  if(alev.z<.5){ vec2 a=(px-alev.xy)/bir; float sal=(alev.w-.92)*.35; a.x+=sal*max(-a.y,0.)*1.6; float y0=-a.y; float en=.052*sqrt(max(y0+.03,0.)*7.)*smoothstep(.31,.02,y0); float f=smoothstep(en+.026,en-.022,abs(a.x))*smoothstep(-.05,.0,y0)*smoothstep(.33,.20,y0);
    vec3 k=mix(vec3(1.,.50,.13),vec3(1.,.86,.58),smoothstep(.0,.75,f)*smoothstep(.24,.05,y0)); k=mix(k,vec3(.42,.42,.62),smoothstep(.045,.0,y0)*.55); c=mix(c,k*1.02,f*.94);
    float D=length(a-vec2(0.,-.1)); c+=vec3(1.,.55,.22)*(.15*exp(-D*D*9.)+.055*exp(-D*1.7))*alev.w; }
  // ara sıra bir damla camdan süzülür
  if(damla.w>0.){ vec2 a=(px-damla.xy)/bir; float iz=smoothstep(.022,.008,abs(a.x+.008*sin(px.y*.05)))*smoothstep(.0,-.05,a.y)*smoothstep(-damla.z,-damla.z*.3,a.y); c=mix(c,c*.72+vec3(.006,.012,.015),iz*.6*damla.w); vec2 q=a/vec2(.030,.042); float u=length(q); float ic=smoothstep(1.15,.7,u); c=mix(c,c*(.62+.9*smoothstep(-.4,.9,q.y))+vec3(1.,.88,.7)*smoothstep(.45,.0,length(q+vec2(.3,.35)))*.28,ic*.85*damla.w); }
  // yazıların ve düğmelerin arkası sakin kalsın
  float yy=px.y; { float l=dot(c,vec3(.3,.55,.15)); c=mix(c,c/(1.+4.5*l),smoothstep(ust*1.04,ust*.90,yy)*mix(1.,.15,smoothstep(.29,.37,abs(uv.x-.5)))); } // kenarda ay görünür, ortadaki yazı sakin kalır
  c*=mix(.58,1.,smoothstep(ust*.35,ust*1.16,yy)); c*=mix(1.,.62,smoothstep(alt-bir*.10,alt+bir*.55,yy)); vec2 k=uv-.5; c*=1.-.24*smoothstep(.34,.76,length(k*vec2(1.05,.72)));
  c*=karart; c+=(has(gl_FragCoord.xy+fract(t)*61.)-.5)/255.; o=vec4(c,1.);
}`;

  class Mekan {
    constructor(sahne) {
      this.s = sahne; const gl = sahne.gl; this.pr = { pisir: sahne.program(TAM_VS, PISIR_FS), derin: sahne.program(TAM_VS, DERIN_FS), esya: sahne.program(ESYA_VS, ESYA_FS), fon: sahne.program(TAM_VS, FON_FS), tuy: sahne.program(TAM_VS, TUY_FS), hokka: sahne.program(TAM_VS, HOKKA_FS) };
      this.onbellek = [];
      const T = (l, d) => sahne.torna(l, d || 40);
      this.tabak = T([[0, 0.02], [0.24, 0.015], [0.33, 0.03], [0.40, 0.075], [0.415, 0.082], [0.40, 0.092], [0.32, 0.055], [0.24, 0.045], [0, 0.045]]); // kitabın masasında
      this.tabakDar = T([[0, 0.02], [0.18, 0.015], [0.225, 0.028], [0.258, 0.066], [0.268, 0.073], [0.256, 0.082], [0.215, 0.052], [0.18, 0.045], [0, 0.045]]); // kavanozun yanında, kadraja sığar
      this.mum = T([[0.185, 0.04], [0.19, 0.4], [0.188, 0.84], [0.182, 0.885], [0.165, 0.90], [0.145, 0.885], [0.10, 0.862], [0, 0.855]]);
      this.fitil = T([[0.012, 0.85], [0.011, 0.95], [0, 0.955]], 8);
      this.sise = T([[0, 0], [0.15, 0.0], [0.17, 0.02], [0.175, 0.2], [0.165, 0.33], [0.10, 0.42], [0.062, 0.47], [0.06, 0.56], [0.078, 0.575], [0.075, 0.595], [0.055, 0.59]]);
      this.lavanta();
    }
    lavanta() { // yedi sap, uçlarında tomurcuk tomurcuk başak
      const r = g.Fizik.zar(77), sap = [], bas = [], si = [], bi = []; const yaz = (v, ix, m, R, H) => { const b = v.length / 8, P = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1, 0]]; for (const p of P) v.push(m[0] + p[0] * R, m[1] + p[1] * H, m[2] + p[2] * R, p[0], p[1], p[2], 0, 0); for (const [a, c, d] of [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]]) ix.push(b + a, b + c, b + d); };
      for (let k = 0; k < 13; k++) { const a = r() * 6.28, e = 0.04 + r() * 0.17, h = 0.86 + r() * 0.72; const yer = (t) => [Math.cos(a) * (0.03 + e * t * t), 0.4 + h * t, Math.sin(a) * (0.03 + e * t * t) * 0.7];
        for (let i = 0; i < 26; i++) yaz(sap, si, yer(i / 26), 0.0085, h / 40); for (let i = 0; i < 16; i++) { const t = 0.60 + i / 16 * 0.42, p = yer(t), w = 0.036 * Math.sin(PI * (0.14 + 0.82 * i / 16)); for (let j = 0; j < 5; j++) { const o = j / 5 * 6.28 + i; yaz(bas, bi, [p[0] + Math.cos(o) * w, p[1] + (r() - 0.5) * 0.02, p[2] + Math.sin(o) * w], 0.018, 0.024); } } }
      const gl = this.s.gl; [['sap', sap, si], ['basak', bas, bi]].forEach(([ad, v, ix]) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const t = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, t); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, s, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 32, o); }); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null); this[ad] = { vao, say: ix.length }; });
    }
    /**
     * Yerleşim başına bir kez: resmi pişir. Son iki yerleşim saklanır (alttaki kart açılıp kapanınca beklenmesin).
     * Tam boyu tek seferde pişirmek zayıf telefonda ekranı saniyelerce donduruyordu: önce küçük boyu çizilir (bir an
     * yumuşak görünür), tam boyu kare kare dilimlerle arkadan pişer, bitince yerine geçer.
     */
    al(sonuk = 0) {
      const s = this.s, ad = [s.en, s.boy, s.cx, s.cy, s.ppu, sonuk, this.kisi === 'gul' ? 1 : 0].map((v) => Math.round(v * 10)).join(); let k = this.onbellek.find((x) => x.ad === ad); if (k) { k.son = s.t; return k.doku; }
      const gl = s.gl, r = Math.min(g.__dene ? s.r : s.agir ? 0.4 : 2.5, g.devicePixelRatio || 1); // hafif kipte arka plan da küçük pişer
      const koy = (doku) => { const ayni = this.onbellek.filter((x) => x.sonuk === sonuk).sort((a, b) => a.son - b.son); if (ayni.length > (sonuk ? 0 : 1)) { gl.deleteTexture(ayni[0].doku); this.onbellek.splice(this.onbellek.indexOf(ayni[0]), 1); } this.onbellek.push({ ad, sonuk, doku, son: s.t }); return doku; };
      const hepsi = (u) => { let a; do a = u.next(); while (!a.done); return a.value; };
      if (sonuk || (g.__dene && !g.__pisir)) return koy(hepsi(this.pisir(sonuk, r, 10)));
      if (this.firin?.ad !== ad) { this.firinSon(); this.firin = { ad, doku: hepsi(this.pisir(0, s.agir ? r : Math.max(0.6, r * 0.32), 1)), is: this.pisir(0, r, 24) }; if (!s.agir) return this.firin.doku; }
      if (s.agir) { const d = this.firin.doku; this.firin.is.return(); this.firin = null; return koy(d); } // küçük boyu yeter, tam boyu pişmez
      const a = this.firin.is.next(); if (!a.done) return this.firin.doku; this.firin.is = null; this.firinSon(); return koy(a.value);
    }
    firinSon() { const f = this.firin; if (!f) return; f.is?.return(); this.s.gl.deleteTexture(f.doku); this.firin = null; }
    /** Saklanan arka planları bırakır, sıradaki karede yeniden pişer */
    unut() { this.firinSon(); for (const k of this.onbellek) this.s.gl.deleteTexture(k.doku); this.onbellek = []; }
    *pisir(sonuk, r, dilim) {
      const s = this.s, gl = s.gl, W = Math.round(s.en * r), H = Math.round(s.boy * r), bag = (f) => gl.bindFramebuffer(gl.FRAMEBUFFER, f); let bitti = false;
      const tex = () => { const t = s.doku(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t; }, fb = (t) => { const f = gl.createFramebuffer(); bag(f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
      const ham = tex(), son = tex(), F1 = fb(ham), F2 = fb(son); const ms = gl.createFramebuffer(), rb = [gl.createRenderbuffer(), gl.createRenderbuffer()], orn = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
      try {
        bag(ms); [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(([f, a], i) => { gl.bindRenderbuffer(gl.RENDERBUFFER, rb[i]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, orn, f, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, rb[i]); });
        gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(true, true, true, true); let p, u;
        gl.enable(gl.SCISSOR_TEST);
        for (let i = 0; i < dilim; i++) {
          if (i) { yield; bag(ms); gl.viewport(0, 0, W, H); gl.enable(gl.SCISSOR_TEST); }
          gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(s.bos); ({ p, u } = this.pr.pisir); gl.useProgram(p); this.ortakU(u, W, H, r); gl.uniform1f(u.sonuk, sonuk); gl.uniform2f(u.AY, ...this.ayYeri());
          const y0 = Math.floor(H * i / dilim), y1 = Math.floor(H * (i + 1) / dilim); gl.scissor(0, y0, W, y1 - y0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
        }
        if (dilim > 1) { yield; bag(ms); gl.viewport(0, 0, W, H); }
        // eşyalar
        gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); ({ p, u } = this.pr.esya); gl.useProgram(p); gl.uniformMatrix4fv(u.vp, false, s.vp); gl.uniform3fv(u.goz, s.goz); gl.uniform3fv(u.isik, g.SAHNE_ISIK); gl.uniform1f(u.sonuk, sonuk);
        const koy = (ag, tur, net, m) => { gl.uniform1f(u.tur, tur); gl.uniform1f(u.net, net); gl.uniformMatrix4fv(u.model, false, m); gl.bindVertexArray(ag.vao); gl.drawElements(gl.TRIANGLES, ag.say, gl.UNSIGNED_SHORT, 0); }, M = g.donusumMat;
        const mm = M([YER.mum[0], 0, YER.mum[1]], [0, 0, 0, 1], 1), sm = M([YER.sise[0], 0, YER.sise[1]], [0, 0, 0, 1], 1); koy(this.tabakDar, 0, 0.9, mm); koy(this.mum, 1, 0.9, mm); koy(this.fitil, 2, 0.9, mm); koy(this.sise, 3, 0.87, sm); koy(this.sap, 4, 0.87, sm); koy(this.basak, 5, 0.87, sm);
        const yer = this.takimYeri(), ortak = { mum: [YER.mum[0], 0.98, YER.mum[1]], isik: g.SAHNE_ISIK, mumG: 0.8 * (1 - sonuk), sonuk };
        for (const t of [{ tuy: yer.tuy }, { hokka: yer.hokka }]) { if (dilim > 1) { yield; bag(ms); gl.viewport(0, 0, W, H); } this.takimCiz((u) => this.ortakU(u, W, H, r), (q) => s.ekran(q), W, H, r, { ...ortak, ...t }); }
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F1); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        const n = dilim > 1 ? 6 : 1; for (let i = 0; i < n; i++) { // alan derinliği
          if (dilim > 1) yield; bag(F2); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); ({ p, u } = this.pr.derin); gl.useProgram(p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ham); gl.uniform1i(u.ham, 0); gl.uniform2f(u.boy, W, H); gl.uniform1f(u.olcek, s.ppu * r * 0.20); gl.bindVertexArray(s.bos);
          gl.enable(gl.SCISSOR_TEST); const y0 = Math.floor(H * i / n), y1 = Math.floor(H * (i + 1) / n); gl.scissor(0, y0, W, y1 - y0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
        }
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, son); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); bitti = true; return son;
      } finally { gl.disable(gl.SCISSOR_TEST); [F1, F2, ms].forEach((f) => gl.deleteFramebuffer(f)); rb.forEach((x) => gl.deleteRenderbuffer(x)); gl.deleteTexture(ham); if (!bitti) gl.deleteTexture(son); bag(null); }
    }
    /** Ay her ekran boyunda yazının solundaki boşlukta durur (dışarının açı koordinatı, sehir ile aynı) */
    ayYeri() { const s = this.s, X = (s.en * 0.105 - s.cx) / s.odak, Y = -(s.ustPx * 0.735 - s.cy) / s.odak, y = s.bak[4] * Y - s.bak[7], z = s.bak[5] * Y - s.bak[8]; return [X / -z * 12, Math.max(0.15, y / -z * 12)]; }
    /** Tüyle hokka düğmenin üstünde, ekranın iki kenarının içinde kalır */
    takimYeri() {
      const s = this.s; let a = 1, b = 2.05; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (s.ekran([0, 0, m])[1] < s.altPx - 5) a = m; else b = m; }
      const z = Math.max(1.40, Math.min(1.56, a - 0.15)), kenar = s.en / 2 / (s.ekran([1, 0, z])[0] - s.cx), hx = Math.min(1.35, kenar - 0.27), sol = Math.max(-1.42, -kenar + 0.05); return { tuy: { a: [sol + 1.42, z + 0.01], b: [sol, z + 0.07], kab: 1.1, dik: 0.46 }, hokka: { ...(({ mur, sog }) => ({ mur, sog }))(TEMA[this.kisi] ?? TEMA.gece), yer: [hx, Math.min(1.42, a - 0.24)], olcek: 0.42, aci: 0.42, kapak: [-0.92, 0.10], damla: [-0.60, 0.70] } };
    }
    /** Tüyü, hokkayı ve gölgelerini açık olan tuvale işler. tuy.a: yazan uç, tuy.b: tepesi (masa üstünde x, z) */
    takimCiz(ortak, ekran, W, H, r, { mum, isik, mumG, sonuk = 0, tuy, hokka }) {
      const gl = this.s.gl; gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SCISSOR_TEST); gl.bindVertexArray(this.s.bos);
      const koy = ({ p, u }, yer, yan, olcek, kose, n) => {
        const k = kose.map(([X, Z, Y = 0]) => ekran([yer[0] + (X * yan[0] - Z * yan[1]) * olcek, Y * olcek, yer[1] + (X * yan[1] + Z * yan[0]) * olcek])), en = (f, i) => Math[f](...k.map((q) => q[i])) * r; const x0 = Math.max(0, Math.floor(en('min', 0))), x1 = Math.min(W, Math.ceil(en('max', 0))), y0 = Math.max(0, Math.floor(H - en('max', 1))), y1 = Math.min(H, Math.ceil(H - en('min', 1))); if (x1 <= x0 || y1 <= y0) return;
        gl.useProgram(p); ortak(u); gl.uniform3f(u.yer, yer[0], 0, yer[1]); gl.uniform2f(u.yan, ...yan); gl.uniform1f(u.olcek, olcek); gl.uniform1f(u.mumG, mumG); gl.uniform1f(u.sonuk, sonuk); gl.uniform3fv(u.mum, mum); gl.uniform3fv(u.isik, isik); if (u.KAP) { gl.uniform3f(u.KAP, hokka.kapak[0], 0, hokka.kapak[1]); gl.uniform2f(u.damla, ...hokka.damla); gl.uniform3fv(u.mur, hokka.mur ?? [0.030, 0.052, 0.130]); gl.uniform3fv(u.sog, hokka.sog ?? [22, 14, 7]); } if (u.tuy) { gl.uniform1i(u.tuy, 0); gl.uniform1f(u.kab, tuy.kab ?? 1); gl.uniform1f(u.dik, tuy.dik ?? 0); }
        for (let i = 0; i < n; i++) { const a = x0 + Math.floor((x1 - x0) * i / n), b = x0 + Math.floor((x1 - x0) * (i + 1) / n); gl.scissor(a, y0, b - a, y1 - y0); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
      if (tuy) { const dx = tuy.b[0] - tuy.a[0], dz = tuy.b[1] - tuy.a[1], L = Math.hypot(dx, dz); const kd = this.kisi === 'gul' ? 'gul' : 'gece'; this.tuyler ??= {}; if (!this.tuyler[kd]) { const t = this.tuyler[kd] = this.s.doku(); this.s.dokuYukle(t, tuyResmi(kd, true), false, true); this.s.netlik?.(t); } this.tuyDoku = this.tuyler[kd]; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tuyDoku); koy(this.pr.tuy, tuy.a, [dx / L, dz / L], L, [[-0.1, -0.24], [1.1, -0.24], [-0.1, 0.24], [1.1, 0.24], [0, 0.2, 0.35 * (tuy.dik ?? 0) + 0.06], [1, 0.2, 0.35 * (tuy.dik ?? 0) + 0.06]], 4); }
      if (hokka) koy(this.pr.hokka, hokka.yer, [Math.cos(hokka.aci), Math.sin(hokka.aci)], hokka.olcek, [[-1.7, -1.4], [1.7, -1.4], [-1.7, 1.4], [1.7, 1.4], [-0.7, -0.7, 1], [0.7, -0.7, 1], [-0.7, 0.7, 1], [0.7, 0.7, 1]], 6);
      gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
    }
    ortakU(u, W, H, r) { const gl = this.s.gl, s = this.s; gl.uniform2f(u.boy, W, H); gl.uniform3fv(u.goz, s.goz); gl.uniformMatrix3fv(u.bakisT, false, [1, 0, 0, 0, s.bak[4], s.bak[5], 0, s.bak[7], s.bak[8]]); gl.uniform2f(u.merkez, s.cx * r, s.cy * r); gl.uniform1f(u.odak, s.odak * r); }
    ciz(doku, o) {
      const S = this.surpriz, h = S?.kare(o);
      const s = this.s, gl = s.gl, { p, u } = this.pr.fon; gl.useProgram(p); this.ortakU(u, s.W, s.H, s.r); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, doku); gl.uniform1i(u.fon, 0); gl.uniform3fv(u.isik, g.SAHNE_ISIK);
      for (const k of ['dolu', 'kay', 'karart', 'parilti', 'ilik']) gl.uniform1f(u[k], o[k]); const t = s.sakinHareket ? 0 : s.t; gl.uniform1f(u.t, t); gl.uniform1f(u.ust, (h ? h.ust : s.ustPx) * s.r); gl.uniform1f(u.alt, s.altPx * s.r);
      const a = s.ekran([YER.mum[0], 0.955, YER.mum[1]]); const f = s.sakinHareket ? 0.92 : 0.92 + 0.045 * Math.sin(t * 2.3) + 0.03 * Math.sin(t * 5.1 + 1) + 0.02 * Math.sin(t * 9.7 + 2); gl.uniform4f(u.alev, a[0] * s.r, a[1] * s.r, h ? 1 : 0, h ? h.isik : f);
      gl.uniform1f(u.sonuk, h ? h.sonuk : 0); gl.uniform1i(u.fon2, 2); gl.uniform4f(u.lav, ...(h ? h.lav : [0, 0, 0, 0])); if (h?.sonuk > 0) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, h.fon2); gl.activeTexture(gl.TEXTURE0); }
      // damla: on altı saniyede bir, dura dura iner
      const D = 16, n = Math.floor(t / D), k = (t % D) / 7; let w = 0, dx = 0, dy = 0, iz = 0; if (!s.sakinHareket && k < 1 && t > 3) { const z = g.Fizik.zar(n + 5), X = (z() > 0.5 ? 1 : -1) * (1.35 + z() * 0.3), y0 = 3.9 - z() * 0.6, yol = k + 0.055 * Math.sin(k * 14); const e = s.ekran([X, y0 - yol * 2.3, YER.pencere]); dx = e[0]; dy = e[1]; iz = 0.15 + k * 1.1; w = Math.min(1, k * 8, (1 - k) * 5); }
      gl.uniform4f(u.damla, dx * s.r, dy * s.r, iz, w); gl.bindVertexArray(s.bos); gl.drawArrays(gl.TRIANGLES, 0, 3); S?.ciz(doku, o);
    }
  }
  /** Yavaş telefon: tüyün resmi yarı boyda ve seyrek telle çizilir */
  Mekan.hafif = (s) => (navigator.hardwareConcurrency || 8) <= 4 || (s?.enR ?? 3) < 1.8;
  Mekan.YER = YER; Mekan.ORTAK = ORTAK; Mekan.TAM_VS = TAM_VS; Mekan.tuyResmi = tuyResmi; Mekan.TEMA = TEMA; g.Mekan = Mekan;
})(globalThis);

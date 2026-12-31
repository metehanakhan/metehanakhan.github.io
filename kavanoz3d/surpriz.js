/* Kavanozun arkasındaki küçük sürprizler: canlı mum, parmakla silinen buğu, geçen vapur, kayan yıldız, sallanan lavanta.
 * mekan.js'ten sonra, sahne.js'ten önce yüklenir. Kendi çizimi kavanozdan ÖNCE yapılır, cam bunları da kırar.
 * Uzunluklar: "bir" = kavanoz birimi (odak/12 px). E = penceredeki dışarının açı koordinatı (mekan.js/sehir ile aynı). */
(function (g) {
  'use strict';
  const { YER, ORTAK, TAM_VS } = g.Mekan, PI = Math.PI;
  const sinir = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), yum = (v) => { v = sinir(v); return v * v * (3 - 2 * v); };
  const AY = [-0.74, 0.13], SU = -0.565, MASKE = { en: 320, boy: 240, x: 5, y: 7.5 }; // maske: pencere düzleminde x -5..5, y 0..7,5

  /* ---- buğu silinince görünen Boğaz: bir kez pişer ---- */
  const DIS_FS = ORTAK + `
out vec4 o; uniform vec2 boy; uniform vec4 alan;
float cz(float d,float w){float f=max(fwidth(d),.0006);return smoothstep(w+f,w-f,abs(d));}
float nok(float d,float r){float f=.0022;return smoothstep(r+f,r-f,d);}
float dol(float d){float f=.0014;return smoothstep(f,-f,d);}
void isiklar(inout vec3 c,vec2 E,float h,float s,float r0,float pay,float guc){ vec2 q=E/h, ic=floor(q); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=ic+vec2(i,j); float z=has(g+s); vec2 m=(g+vec2(has(g+s+1.7),has(g+s+5.1)))*h; float tp=-.10+.13*gur(vec2(m.x*.9+4.,1.))+.05*gur(vec2(m.x*2.7,8.)); float yok=smoothstep(tp-.02,tp-.06,m.y)*step(-.452,m.y)*(.25+.95*gur(m*vec2(5.,9.)+s))*mix(.28,1.25,smoothstep(tp-.03,-.40,m.y)); if(z>pay*yok)continue; float p=has(g+s+8.8); vec3 k=mix(vec3(1.,.62,.28),vec3(1.,.84,.60),has(g+s+3.3)); if(has(g+s+6.1)>.90)k=vec3(.62,.80,.92); float d=length(E-m), r=r0*(.6+.7*has(g+s+9.9)); c+=k*(nok(d,r)+.22*exp(-d*d/(r*r*9.)))*(.18+.75*p*p)*guc; } }
void main(){
  vec2 E=mix(alan.xy,alan.zw,gl_FragCoord.xy/boy); float y=E.y;
  vec3 c=mix(vec3(.150,.150,.160),vec3(.045,.098,.125),smoothstep(-.25,1.5,y)); c+=vec3(.20,.105,.05)*exp(-pow((y+.12)*2.6,2.))*(.55+.45*exp(-E.x*E.x*.25));
  // ince bulutlar, tek tük yıldız
  float bl=bul(vec2(E.x*1.5+2.,y*6.5)+.35*bul(E*3.)); c=mix(c,c*1.22+vec3(.030,.026,.026),smoothstep(.46,.78,bl)*smoothstep(-.05,.18,y)); 
  { vec2 q=E/.085, ic=floor(q); vec2 m=(ic+.2+.6*vec2(has(ic+2.),has(ic+9.)))*.085; if(has(ic+4.)>.70)c+=vec3(.85,.92,1.)*nok(length(E-m),.0022+.0016*has(ic))*smoothstep(.02,.25,y)*(.25+.5*has(ic+7.))*(1.-smoothstep(.5,.75,bl)); }
  // ay: kenarı net, denizleri belli
  { vec2 d=(E-vec2(-.74,.13))/.099; float a=length(d); vec3 n=vec3(d,sqrt(max(1.-a*a,0.))); float dz=smoothstep(.40,.66,bul(d*1.55+vec2(4.3,1.2))), kr=bul(d*7.+3.); float L=(.80+.20*n.z)*(.90+.16*kr)*(1.-.30*dz); float ic=smoothstep(1.014,.986,a); c=mix(c,vec3(.98,.93,.82)*L,ic); c+=vec3(1.,.90,.74)*(1.-ic)*(.17*exp(-(a-1.)*2.4)+.07*exp(-(a-1.)*.7)); }
  // karşı yaka: iki sıra tepe
  float t1=-.075+.13*gur(vec2(E.x*.9+4.,1.))+.05*gur(vec2(E.x*2.7,8.)), t2=t1-.10+.07*gur(vec2(E.x*2.1+9.,3.))+.018*gur(vec2(E.x*17.,2.))+.010*gur(vec2(E.x*46.,5.)); t1+=.010*gur(vec2(E.x*24.,6.))+.006*gur(vec2(E.x*60.,6.));
  c=mix(c,mix(vec3(.060,.082,.098),vec3(.095,.092,.094),smoothstep(-.1,-.35,y)),dol(y-t1)); c=mix(c,vec3(.030,.050,.062),dol(y-t2)*.92);
  isiklar(c,E,.036,3.,.0030,.44,.75); isiklar(c,E,.058,19.,.0046,.36,.95); isiklar(c,E,.21,41.,.0085,.30,1.05);
  // su
  float su=smoothstep(-.452,-.458,y); float dalga=gur(vec2(E.x*9.,y*120.))*.55+gur(vec2(E.x*26.,y*260.))*.45; { vec3 s=mix(vec3(.074,.104,.122),vec3(.036,.074,.094),smoothstep(-.46,-1.2,y)); s*=.80+.42*dalga; c=mix(c,s,su); }
  // kıyı lambaları ve sudaki izleri, ayın yakamozu
  for(int i=0;i<=34;i++){ float X=-3.1+float(i)*.17; float b=.45+.55*has(vec2(float(i),3.)); vec2 d=E-vec2(X,-.447); float r=length(d); vec3 k=mix(vec3(1.,.70,.36),vec3(1.,.84,.62),has(vec2(float(i),8.))); c+=k*(nok(r,.0052)*.85+.16*exp(-r*r*2600.))*b; float kay=(dalga-.5)*.030*(1.+(-.45-y)*5.); c+=k*su*b*.30*exp(-pow((d.x+kay)*(95.-55.*smoothstep(0.,.5,-.45-y)),2.))*exp((y+.45)*5.2)*(.35+.9*dalga); }
  { float w=.035+(-.45-y)*.20, d=(E.x+.74)/w; c+=vec3(.95,.90,.76)*su*exp(-d*d)*smoothstep(.56,.80,gur(vec2(E.x*34.,y*170.))+.12*exp(-d*d))*.62*exp((y+.45)*1.2); }
  // Ortaköy'deki cami: kubbe ve iki minare, aşağıdan aydınlık
  { vec2 q=E-vec2(-.965,-.452); vec3 tas=vec3(.92,.74,.50)*(.42+.50*smoothstep(.15,.0,q.y)); float kb=min(max(abs(q.x)-.040,max(q.y-.052,-q.y)),max(length((q-vec2(0.,.052))*vec2(1.,1.05))-.035,-(q.y-.05))); kb=min(kb,max(abs(q.x)-.056,max(q.y-.020,-q.y))); float mn=9.; for(int i=0;i<2;i++){ float X=i==0?-.066:.066; float w=.0042-.0016*step(.092,q.y); mn=min(mn,max(abs(q.x-X)-w,max(q.y-.122,-q.y))); mn=min(mn,max(abs(q.x-X)-.0068,abs(q.y-.092)-.0024)); mn=min(mn,max(abs(q.x-X)-.0040*(1.-(q.y-.122)/.022),max(.122-q.y,q.y-.144))); } float al=abs(q.x)<.0012&&q.y>.085&&q.y<.100?1.:0.; c=mix(c,tas,max(dol(min(kb,mn)),al*.8)); vec2 pn=vec2(mod(q.x+.009,.018)-.009,q.y-.030); c=mix(c,vec3(1.,.86,.56),dol(max(abs(pn.x)-.0034,abs(pn.y)-.0085))*step(abs(q.x),.036)); float e=exp(-dot(q*vec2(9.,13.),q*vec2(9.,13.))); c+=vec3(1.,.66,.32)*e*.07*(1.-su); c+=vec3(1.,.70,.38)*su*exp(-pow((q.x+(dalga-.5)*.05)*15.,2.))*exp(q.y*7.)*.24*(.3+dalga); }
  // köprü: ayaklar, taşıyıcı kablo, askılar, tabliye
  { float ax=abs(E.x-.02); vec3 cel=vec3(.40,.44,.50)*(.62+.45*smoothstep(-.45,.05,y)); float kb=y-(-.312+.362*pow(min(ax,1.2)/1.2,2.)); if(ax>1.2)kb=y-mix(.050,-.365,pow((ax-1.2)/1.35,.86));
    float tb=y-(-.374+.012*(1.-ax*ax*.5)); 
    float as_=cz(mod(E.x+.02,.040)-.020,.0010)*step(tb,1.)*step(0.,tb)*step(kb,0.)*step(ax,1.2); c=mix(c,vec3(.46,.44,.42),as_*.38);
    c=mix(c,vec3(.78,.66,.50),cz(kb,.0024)*step(0.,tb)*.85); { float k=mod(E.x+.02,.0305)-.01525; float r=length(vec2(k,kb*.9)); c+=vec3(1.,.80,.52)*(nok(r,.0042)*.75+.12*exp(-r*r*5200.))*step(ax,1.2); }
    c=mix(c,vec3(.120,.130,.142),dol(abs(tb)-.0085)*step(ax,3.4)); c=mix(c,vec3(1.,.78,.48),cz(tb-.0075,.0013)*.75);
    for(int i=0;i<2;i++){ float X=i==0?-1.18:1.22; float dx=abs(E.x-X); float ay=max(abs(dx-.022)-.0062,max(y-.088,-.500-y)); float ki=max(dx-.024,min(min(abs(y-.080)-.0085,abs(y+.075)-.0065),abs(y+.235)-.0065)); float d=min(ay,ki); c=mix(c,cel*(.75+.5*smoothstep(-.02,.02,E.x-X)),dol(d)); float r=length(E-vec2(X,.104)); c+=vec3(1.,.20,.13)*(nok(r,.0075)+.35*exp(-r*r*1500.)); c+=vec3(.8,.7,.6)*su*exp(-pow((E.x-X+(dalga-.5)*.05)*22.,2.))*exp((y+.45)*8.)*.12; } }
  // yakın kıyı: karanlık ağaçlar ve çatılar
  { float k=-1.28+.16*bul(vec2(E.x*2.6,3.))+.05*bul(vec2(E.x*13.,7.)); float ic=dol(y-k); c=mix(c,vec3(.044,.070,.082)*(.8+.4*bul(E*vec2(9.,14.))),ic); vec2 q=E/.11, g=floor(q); vec2 m=(g+.25+.5*vec2(has(g+3.),has(g+8.)))*.11; float d=length(E-m); c+=vec3(1.,.72,.40)*step(.72,has(g+5.))*ic*smoothstep(-1.30,-1.36,m.y)*(nok(d,.007)*.6+.15*exp(-d*d*2200.)); }
  o=vec4(c+(has(gl_FragCoord.xy)-.5)/220.,1.);
}`;

  const BAKIS = `uniform vec2 boy, merkez; uniform vec3 goz; uniform mat3 bakisT; uniform float odak, karart, ust, alt, t;
vec3 isin(vec2 px){return normalize(bakisT*vec3((px.x-merkez.x)/odak,-(px.y-merkez.y)/odak,-1.));}
// mekan.js'in son adımı: yazıların arkası sakin, kenarlar koyu
float sakinlik(float yy,vec2 uv){float bir=odak/12.; float k=mix(.58,1.,smoothstep(ust*.35,ust*1.16,yy))*mix(1.,.62,smoothstep(alt-bir*.10,alt+bir*.55,yy)); vec2 q=uv-.5; return k*(1.-.24*smoothstep(.34,.76,length(q*vec2(1.05,.72))))*karart;}
vec3 bitir(vec3 c,float yy,vec2 uv){float l=dot(c,vec3(.3,.55,.15)); c=mix(c,c/(1.+4.5*l),smoothstep(ust*1.04,ust*.90,yy)); return c*sakinlik(yy,uv);}
`;
  /* ---- her karede: silinen yer, vapur, yıldız ---- */
  const CAM_FS = ORTAK + BAKIS + `
out vec4 o; uniform sampler2D dis, maske, fon; uniform vec4 alan, vapur, yildiz; uniform float sonuk; uniform vec4 inen[4];
float dol(float d){float f=.0016;return smoothstep(f,-f,d);}
float kutu(vec2 p,vec2 b){vec2 q=abs(p)-b;return max(q.x,q.y);}
// Şehir hatları vapuru. q: gövde boyu 2 birim, burun +x
vec4 gemi(vec2 q){
  vec4 r=vec4(0.); float f=.018; 
  float al=q.y<.0?0.:1.; float bas=.98-.16*(1.-smoothstep(.0,.16,q.y)), kic=-.96+.05*(1.-smoothstep(.0,.16,q.y));
  float gv=max(max(q.x-bas,kic-q.x),max(q.y-(.15+.05*smoothstep(.55,1.,q.x)),-q.y));
  float k1=max(max(q.x-.72,-.86-q.x),max(q.y-.31,.14-q.y)), k2=max(max(q.x-.56,-.74-q.x),max(q.y-.45,.30-q.y)), kp=max(max(q.x-.50,.22-q.x),max(q.y-.565,.44-q.y)), ct=min(max(max(q.x-.76,-.90-q.x),abs(q.y-.315)-.012),max(max(q.x-.60,-.80-q.x),abs(q.y-.455)-.012));
  float bc=max(abs(q.x+.16+(q.y-.45)*.12)-.078,max(q.y-.70,.45-q.y)), dr=max(abs(q.x-.36)-.008,max(q.y-.86,.55-q.y));
  float A=0.; vec3 c=vec3(0.);
  #define KOY(d,k) {float a=smoothstep(f,-f,d); c=mix(c,k,a); A=max(A,a);}
  KOY(dr,vec3(.5)) KOY(bc,mix(vec3(.86,.62,.16),vec3(.07),step(.62,q.y))) KOY(k1,vec3(.66,.64,.60)) KOY(k2,vec3(.70,.68,.64)) KOY(kp,vec3(.72,.70,.66)) KOY(gv,mix(vec3(.055,.065,.075),vec3(.60,.58,.55),smoothstep(.105,.120,q.y))) KOY(ct,vec3(.80,.77,.72))
  // pencereler: içerisi ılık, biri ikisi karanlık
  { float p=.092, i=floor(q.x/p); float w=smoothstep(.040,.030,abs(q.x-(i+.5)*p)); float y1=smoothstep(.052,.040,abs(q.y-.228)), y2=smoothstep(.046,.036,abs(q.y-.378)); float on=step(-k1,.0)<.5?1.:0.; float g1=step(q.x,.66)*step(-.80,q.x)*y1, g2=step(q.x,.50)*step(-.68,q.x)*y2; float v=has(vec2(i,g2>g1?7.:3.)); c=mix(c,vec3(1.,.80,.47)*(.72+.38*v)*(v<.10?.35:1.),w*max(g1,g2)*A); float g3=smoothstep(.030,.022,abs(q.y-.510))*step(q.x,.47)*step(.26,q.x); c=mix(c,vec3(.60,.50,.34),g3*A); }
  return vec4(c*A,A);
}
void main(){
  vec2 uv=gl_FragCoord.xy/boy, px=vec2(gl_FragCoord.x,boy.y-gl_FragCoord.y); vec3 r=isin(px); if(r.z>-.01)discard; vec3 h=goz+r*((-4.3-goz.z)/r.z); vec2 p=h.xy;
  // çerçeve ve pervaz: arkasındayız, üstüne çizilmez
  float X=abs(p.x-1.12), Y=abs(p.y-5.02); float ac=smoothstep(.655,.680,p.y)*smoothstep(.112,.128,X)*smoothstep(.097,.113,Y); float onde=smoothstep(.93,1.,texture(fon,uv).a); ac*=onde; if(ac<.003)discard;
  vec2 mu=vec2(p.x/10.+.5,p.y/7.5), tx=1./vec2(320.,240.); float m=texture(maske,mu).r*.4+.15*(texture(maske,mu+vec2(tx.x,0.)).r+texture(maske,mu-vec2(tx.x,0.)).r+texture(maske,mu+vec2(0.,tx.y)).r+texture(maske,mu-vec2(0.,tx.y)).r);
  float n=.55*bul(p*vec2(7.,6.)+2.)+.45*gur(p*31.); float e=m-n*.42; float a=smoothstep(.02,.20,e); 
  vec2 gr=vec2(texture(maske,mu+vec2(2.*tx.x,0.)).r-texture(maske,mu-vec2(2.*tx.x,0.)).r,texture(maske,mu+vec2(0.,2.*tx.y)).r-texture(maske,mu-vec2(0.,2.*tx.y)).r);
  vec2 E=r.xy/-r.z*12.; float kenar=a*(1.-smoothstep(.20,.46,e));
  // silinen camda kalan ince su: kenarda ışığı büker, ortada belli belirsiz
  vec2 bk=-gr*.055*kenar+vec2(gur(p*vec2(9.,3.)+5.)-.5,gur(p*vec2(5.,4.)+1.)-.5)*.0045; vec2 B=E+bk;
  // kenarda biriken su taneleri
  float tn=0.; vec2 td=vec2(0.); { float H=.062; vec2 q=p/H, ic=floor(q); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=ic+vec2(i,j); vec2 mm=(g+.2+.6*vec2(has(g+1.),has(g+6.)))*H; float mv=texture(maske,vec2(mm.x/10.+.5,mm.y/7.5)).r; float R=H*(.10+.26*has(g+3.))*smoothstep(.02,.16,mv)*smoothstep(.62,.34,mv)*step(.35,has(g+8.)); if(R<.002)continue; vec2 d=(p-mm)/R; d.y*=.86; float u=length(d); if(u<1.&&1.-u>tn*.2){tn=smoothstep(1.,.70,u);td=d;} } }
  vec2 T=(B-alan.xy)/(alan.zw-alan.xy); vec3 net=texture(dis,T).rgb;
  // köprüden geçen arabalar
  { float tb=B.y-(-.374+.012*(1.-(B.x-.02)*(B.x-.02)*.5))-.0125; if(abs(tb)<.03){ for(int k=0;k<2;k++){ float yn=k==0?1.:-1., s=B.x*yn-t*(k==0?.050:.043), Hh=.155, i=floor(s/Hh); float v=has(vec2(i,float(k)*7.+1.)); vec2 d=vec2(s-(i+.25+.5*has(vec2(i,4.+float(k))))*Hh,tb+(k==0?-.0015:.0025)); float q=length(d*vec2(.8,1.)); vec3 kr=k==0?vec3(1.,.95,.84):vec3(1.,.24,.14); net+=kr*step(.34,v)*(smoothstep(.0052,.0030,q)*.95+.20*exp(-q*q*7000.)); } } }
  // vapur ve suda titreyen ışığı
  float yv=0.; if(vapur.w>.0){ float L=.150; vec2 q=(B-vapur.xy)/L; q.x*=vapur.z; q.y-=.014*sin(t*1.1); float su=(gur(vec2(B.x*16.,B.y*150.-t*1.6))-.5); 
    if(abs(q.x)<1.7&&q.y>-1.6&&q.y<1.2){ if(q.y<.02){ vec2 g=vec2(q.x+su*.36*(-q.y+.1),-q.y*1.05); vec4 w=gemi(vec2(g.x,g.y)); net=mix(net,net*.55+w.rgb*.62,w.a*exp(q.y*2.1)*(.45+.55*smoothstep(-.35,.3,su))); float iz=exp(-pow(q.y+.02,2.)*900.)*smoothstep(-1.7,-.9,q.x)*smoothstep(1.05,.7,q.x); net+=vec3(.42,.46,.48)*iz*.45*(.6+su); }
      vec4 w=gemi(q); net=net*(1.-w.a)+w.rgb*(.80+.0*yv); float d=length((q-vec2(.36,.87))*vec2(1.,1.)); net+=vec3(1.,.95,.85)*(smoothstep(.030,.012,d)+.16*exp(-d*d*90.)); net+=vec3(1.,.70,.36)*.075*exp(-dot((q-vec2(-.05,.3))*vec2(1.,2.1),(q-vec2(-.05,.3))*vec2(1.,2.1))*1.6); } }
  // kayan yıldız: başı parlak, kuyruğu incelerek söner
  float yz=0., yb=0.; if(yildiz.w>0.){ vec2 yn=normalize(vec2(1.,-.235)); vec2 d=B-yildiz.xy; float u=dot(d,-yn), v=abs(dot(d,vec2(yn.y,-yn.x))); float K=yildiz.z; float kd=clamp(u/K,0.,1.); float w=mix(.0036,.0006,kd); yz=smoothstep(w+.0016,w-.0008,v)*step(0.,u)*pow(1.-kd,1.7)+exp(-dot(d,d)*22000.)*1.1+.22*exp(-dot(d,d)*2200.); yz*=yildiz.w; yb=(exp(-v*v*900.)*smoothstep(-.03,.05,u)*pow(1.-kd,1.3)*.5+.5*exp(-dot(d,d)*380.))*yildiz.w; }
  net+=vec3(.92,.96,1.)*yz; net*=1.+.12*sonuk;
  net*=.965+.05*gur(p*vec2(3.,26.)); // parmağın bıraktığı belirsiz izler
  if(tn>0.){ vec3 ic=texture(dis,(vec2(E.x-td.x*.5,-.12-td.y*.42)-alan.xy)/(alan.zw-alan.xy)).rgb*1.25+.015; ic*=.55+.75*smoothstep(-1.,.9,-td.y); ic+=vec3(1.,.90,.74)*smoothstep(.42,.0,length(td-vec2(-.34,.38)))*.42; net=mix(net,ic,tn*.88); a=max(a,tn*.9); }
  // süzülen damlalar
  for(int i=0;i<4;i++){ if(inen[i].w<=0.)continue; vec2 d=(p-inen[i].xy)/vec2(inen[i].z,inen[i].z*1.35); if(d.y>0.)d.y*=.72; float u=length(d); if(u<1.){ vec3 ic=texture(dis,(vec2(E.x-d.x*.6,-.10-d.y*.45)-alan.xy)/(alan.zw-alan.xy)).rgb*1.35+.02; ic*=.50+.80*smoothstep(-1.,.9,-d.y); ic+=vec3(1.,.90,.74)*smoothstep(.40,.0,length(d-vec2(-.32,.36)))*.5; float k=smoothstep(1.,.78,u)*inen[i].w; net=mix(net,ic,k); a=max(a,k); } }
  // cama vuran çerçeve gölgesi mekan.js'teki gibi
  float cg=mix(.55,1.,smoothstep(.0,.20,p.y-.66))*mix(.6,1.,smoothstep(.115,.24,X))*mix(.65,1.,smoothstep(.10,.2,Y));
  // silinen yerin kenarında kalan buğu bir tık yoğun
  vec3 c=bitir(net*cg,px.y,uv)*a; 
  // buğunun ardından geçen vapur ve yıldız: yalnız yumuşak bir ışık
  vec3 sis=vec3(0.); if(vapur.w>0.){ vec2 q=(E-vapur.xy-vec2(0.,.045))*vec2(1.,1.9); sis+=vec3(1.,.66,.32)*.17*exp(-dot(q,q)*62.)*vapur.w; } sis+=vec3(.80,.86,.92)*yb*.34; c+=sis*cg*(1.-a)*sakinlik(px.y,uv)*(1.-.8*smoothstep(ust*1.04,ust*.9,px.y));
  o=vec4(c*ac,a*ac);
}`;

  /* ---- alev, kor ve duman ---- */
  const MUM_FS = ORTAK + BAKIS + `
out vec4 o; uniform vec2 yer; uniform vec4 alev; uniform vec3 duman; uniform float kor, sonuk;
// alev: x yatış, y boy, z güç, w ışık   duman: x geçen süre, y sürme, z yan esinti
float ip(float x,float w){return exp(-x*x/(w*w));}
void main(){
  vec2 uv=gl_FragCoord.xy/boy, px=vec2(gl_FragCoord.x,boy.y-gl_FragCoord.y); float bir=odak/12.; vec2 q=vec2(px.x-yer.x,yer.y-px.y)/bir; vec3 ek=vec3(0.); float ort=0.; vec3 ren=vec3(0.);
  // duman: önce fitilden düz bir iplik, yükseldikçe kıvrılıp açılır
  if(duman.y>0.){ float y=q.y-.01, V=.46; float yas=duman.x-y/V; float zarf=smoothstep(-.02,.10,yas)*smoothstep(duman.y,duman.y*.45,yas)*smoothstep(0.,.03,y)*smoothstep(1.95,1.0,y)*smoothstep(5.6,3.4,duman.x);
    if(zarf>.002){ float g=smoothstep(.10,1.1,y), s=y*3.1-duman.x*1.25; float mrk=-.16*y*y*.55+duman.z*y*.5+g*(.105*sin(s*1.55)+.055*sin(s*2.9+1.3)+.10*(gur(vec2(s*.9,2.))-.5)); 
      vec2 w=q+vec2((gur(q*vec2(5.,3.5)+vec2(0.,-duman.x*1.3))-.5)*.10*g,0.); float d=w.x-mrk; float en=.010+.050*g; 
      float a=ip(d,en)*.62+ip(d-.055*g*sin(s*2.3+.6),en*.55)*.55+ip(d+.062*g*sin(s*2.0+2.4),en*.45)*.42+ip(d,en*3.4)*.16; a*=.62+.65*gur(vec2(d*16.,s*3.2)); a*=mix(1.,.55,g); ort=clamp(a*zarf,0.,1.)*.40; ren=mix(vec3(.60,.64,.68),vec3(.52,.62,.72),g); } }
  // alev
  if(alev.z>.004){ float H=.315*alev.y*(.35+.65*alev.z); float s=q.y/H; float kiv=alev.x*.30*s*s+.012*s*s*sin(t*7.3-s*4.)+.007*s*sin(t*12.1-s*7.); float x=q.x-kiv*(.4+.6*alev.y); 
    float s1=clamp(s,0.,1.); float w=.0565*pow(s1+.045,.46)*pow(max(1.-s1,0.),.62)*1.62*(.55+.45*alev.z); float f=smoothstep(w+.013,w-.018,abs(x))*smoothstep(-.055,.015,s)*smoothstep(1.04,.93,s);
    float ic=smoothstep(w*.98,w*.10,abs(x)); float yuk=smoothstep(.05,.36,s);
    vec3 k=mix(vec3(.98,.44,.10),vec3(1.,.72,.34),ic); k=mix(k,vec3(1.,.90,.66),ic*yuk*smoothstep(.98,.50,s)); 
    float koyu=exp(-pow(x/.020,2.)-pow((s-.13)/.13,2.)); k=mix(k,vec3(.62,.30,.12),koyu*.55); k=mix(k,vec3(.24,.36,.78),smoothstep(.17,.0,s)*(.35+.45*(1.-ic))); 
    float a=f*mix(.80,.97,yuk)*smoothstep(0.,.25,alev.z); ren=mix(ren*ort,k,a); ort=max(ort*(1.-a),a); ren/=max(ort,.001);
    float D=length((q-vec2(kiv*.5,H*.42))*vec2(1.,.86)); ek+=vec3(1.,.55,.22)*(.150*exp(-D*D*9.)+.052*exp(-D*1.7))*alev.w*alev.z; }
  // kor: fitilin ucunda bir nokta
  if(kor>.004){ float d=length(q-vec2(0.,.005)); ek+=vec3(1.,.36,.10)*kor*(1.05*smoothstep(.017,.006,d)+.16*exp(-d*d*700.)); }
  float k=sakinlik(px.y,uv); o=vec4(ren*ort*k+ek*k,ort); if(o.a<.0015&&dot(ek,vec3(1.))<.0025)discard;
}`;

  class Surpriz {
    constructor(sahne) {
      this.s = sahne; const gl = sahne.gl; this.pr = { dis: sahne.program(TAM_VS, DIS_FS), cam: sahne.program(TAM_VS, CAM_FS), mum: sahne.program(TAM_VS, MUM_FS) };
      this.yanik = true; this.sonuk = 0; this.oda = 0; this.alev = { x: 0, vx: 0, boy: 1, vb: 0, guc: 1 }; this.ruzgar = 0; this.kor = 0; this.duman = -1; this.lav = 0; this.lavH = 0;
      const M = MASKE; this.m = new Float32Array(M.en * M.boy); this.mb = new Uint8Array(M.en * M.boy); this.silik = 0; this.kirli = true; this.inen = []; this.vapur = null; this.vapurBekle = 9; this.yildiz = -1; this.yildizBekle = 34 + Math.random() * 20; this.son = 0; this.parmak = 0; this.acik = 0; this.acikT = 0;
      this.maske = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.maske); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, M.en, M.boy, 0, gl.RED, gl.UNSIGNED_BYTE, this.mb); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      for (const [a, b] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + a], gl[b]);
      setTimeout(() => this.hazirla(), g.__dene ? 0 : 1600);
    }
    get hareketli() { return this.parmak > 0 || (this.acik > 0.01 && this.acik < 0.99) || this.inen.length > 0 || this.yildiz >= 0 || (this.duman >= 0 && this.duman < 5.6) || Math.abs(this.sonuk - (this.yanik ? 0 : 1)) > 0.004 || Math.abs(this.alev.vx) + Math.abs(this.alev.x) > 0.12 || (this.yanik && this.alev.guc < 0.99) || Math.abs(this.lav) + Math.abs(this.lavH) > 0.02 || this.kor > 0.02 && this.kor < 0.98 || (this.s.sakinHareket && this.silik > 0); }
    /** Ağır iki resim (dışarısı, mumsuz oda) boş bir anda bir kez hazırlanır; ilk dokunuşta takılma olmaz */
    hazirla() { const s = this.s; if (!s.vp || s.isler.length || s.kitap?.acik) return void setTimeout(() => this.hazirla(), 500); this.disAl(); setTimeout(() => { if (s.vp && !s.kitap?.acik) s.mekan.al(1); }, 260); }
    disAl() { // genişlik ekrana göre; telefon eğilip genişlerse yeniden pişer
      const s = this.s, gl = s.gl, yari = Math.max(1.55, s.en / 2 / s.ppu * 1.02 + 0.08); if (this.dis && this.dis.yari >= yari) return this.dis; if (this.dis) gl.deleteTexture(this.dis.doku);
      const A = [-yari, -1.75, yari, 1.25], k = Math.min(420, s.ppu * Math.min(3, g.devicePixelRatio || 1) * 1.02, 2560 / (2 * yari)), W = Math.round(2 * yari * k), H = Math.round((A[3] - A[1]) * k), t = s.doku(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); const { p, u } = this.pr.dis; gl.useProgram(p); gl.uniform2f(u.boy, W, H); gl.uniform4f(u.alan, ...A); gl.bindVertexArray(s.bos);
      gl.enable(gl.SCISSOR_TEST); for (let i = 0; i < 8; i++) { const a = Math.floor(H * i / 8), b = Math.floor(H * (i + 1) / 8); gl.scissor(0, a, W, b - a); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.SCISSOR_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return (this.dis = { doku: t, yari, alan: A });
    }

    /* ---------- dokunuş ---------- */
    /** Ekrandaki nokta pencere camının neresinde (dünya x, y); cam dışındaysa null */
    camda(px, py) { const s = this.s, d = this.isin(px, py); if (d[2] > -0.01) return null; const k = (YER.pencere - s.goz[2]) / d[2], x = s.goz[0] + d[0] * k, y = s.goz[1] + d[1] * k; return y > 0.66 ? [x, y] : null; }
    isin(px, py) { const s = this.s, a = s.dunya(px, py, 1), b = s.goz; return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    mumda(px, py) { const s = this.s, a = s.ekran([YER.mum[0], 0, YER.mum[1]]), b = s.ekran([YER.mum[0], 1.34, YER.mum[1]]), e = Math.max(30, s.ppu * 0.24); return Math.abs(px - a[0]) < e && py > b[1] - 6 && py < a[1] + 8; }
    ayda(px, py) { const s = this.s, c = this.Eyer(AY); return Math.hypot(px - c[0], py - c[1]) < Math.max(28, s.ppu * 0.17); }
    Eyer(E) { const s = this.s, k = -(YER.pencere - s.goz[2]); return s.ekran([s.goz[0] + E[0] * k / 12, s.goz[1] + E[1] * k / 12, YER.pencere]); }
    lavda(px, py) { const s = this.s, a = s.ekran([YER.sise[0], 0.4, YER.sise[1]]), b = s.ekran([YER.sise[0], 1.75, YER.sise[1]]); return Math.abs(px - a[0]) < s.ppu * 0.36 && py > b[1] && py < a[1] + s.ppu * 0.3; }
    bagla(ana, { mesgul, alt }) {
      const s = this.s; this.alt = alt; this.yazilar = [alt.parentElement.querySelector('h1'), alt]; ana.style.touchAction = 'none'; ana.style.userSelect = ana.style.webkitUserSelect = 'none'; let p = null; const yer = (e) => { const k = s.tuval.getBoundingClientRect(); return [e.clientX - k.left, e.clientY - k.top]; };
      ana.addEventListener('pointerdown', (e) => {
        if (p || mesgul() || e.button > 0 || s.ucan || s.kitap?.acik || e.target.closest('button,a,input,.secim,header')) return; const [x, y] = yer(e); if (s.kavanozda(x, y)) return;
        const c = this.camda(x, y), mum = this.mumda(x, y); if (!mum && !c && !this.lavda(x, y)) return;
        p = { no: e.pointerId, x, y, sx: x, sy: y, t: e.timeStamp, tur: mum ? 'mum' : 'cam', c }; this.parmak = 1; try { ana.setPointerCapture(e.pointerId); } catch { /* parmak kalkmış */ }
        if (p.tur === 'cam') { if (this.lavda(x, y)) this.lavH += (x < s.ekran([YER.sise[0], 1, YER.sise[1]])[0] ? 1 : -1) * 1.5; else if (c) { if (this.ayda(x, y)) this.yildizKay(); this.sil(c, c); this.vapurCagir(); } } s.uyan();
      });
      // esinti: parmak nereden başlarsa başlasın, alevin ya da lavantanın yanından geçince (kavanozu sallarken de) hissedilir
      let z = null; const esinti = (o) => { if (s.ucan || mesgul() || s.sakinHareket) { z = null; return; } const [x, y] = yer(o), q = z; z = { x, y, t: o.timeStamp }; if (!q || o.timeStamp - q.t > 250) return; const dt = Math.max(4, o.timeStamp - q.t) / 1000, hiz = (x - q.x) / s.ppu / dt;
        const f = s.ekran([YER.mum[0], 1.12, YER.mum[1]]), u = Math.hypot(x - f[0], (y - f[1]) * 0.8) / s.ppu; if (u < 0.75) { this.ruzgar += sinir(hiz, -6, 6) * dt * 26 * (1 - u / 0.75); s.uyan(); } if (this.lavda(x, y)) { this.lavH += sinir(hiz, -5, 5) * dt * 9; s.uyan(); } };
      ana.addEventListener('pointerdown', () => { z = null; }, true);
      ana.addEventListener('pointermove', (e) => {
        const l = e.getCoalescedEvents?.() ?? [], hepsi = l.length ? l : [e]; hepsi.forEach(esinti);
        if (!p || p.no !== e.pointerId) return; for (const o of hepsi) { const [x, y] = yer(o); if (p.tur === 'cam') { const c = this.camda(x, y); if (c && p.c) { this.sil(p.c, c); p.yol = (p.yol || 0) + Math.hypot(c[0] - p.c[0], c[1] - p.c[1]); if (p.yol > 0.35) this.acikT = 3.4; } p.c = c; } p.x = x; p.y = y; } s.uyan();
      });
      const son = (e) => { if (!p || p.no !== e.pointerId) return; const q = p; p = null; this.parmak = 0; if (e.type === 'pointerup' && q.tur === 'mum' && Math.hypot(q.x - q.sx, q.y - q.sy) < 12 && e.timeStamp - q.t < 700) this.mumDokun(); else if (q.tur === 'cam') this.damlat(); s.uyan(); };
      ana.addEventListener('pointerup', son); ana.addEventListener('pointercancel', son);
    }
    mumDokun() {
      const s = this.s; if (s.kitap?.acik) s.kitap.fon(1); else if (!s.mekan.onbellek.some((x) => x.sonuk)) s.mekan.al(1); this.yanik = !this.yanik; s.titre?.('hafif');
      if (this.yanik) { this.duman = this.duman >= 0 ? Math.max(this.duman, 3.2) : -1; this.alev.boy = 0.5; this.alev.vb = 5; this.alev.vx = 1.2; } else { this.duman = s.sakinHareket ? -1 : 0; this.kor = 1; this.alev.vx = 5; } s.uyan();
    }
    /** Buğuyu iki nokta arasında siler (pencere düzleminde) */
    sil(a, b, r = 0, guc = 1) {
      const M = MASKE, s = this.s; r = r || sinir(27 / (s.ppu * 0.735), 0.15, 0.38); const kx = M.en / (2 * M.x), ky = M.boy / M.y, X0 = (Math.min(a[0], b[0]) - r + M.x) * kx, X1 = (Math.max(a[0], b[0]) + r + M.x) * kx, Y0 = (Math.min(a[1], b[1]) - r) * ky, Y1 = (Math.max(a[1], b[1]) + r) * ky, dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
      for (let j = Math.max(0, Y0 | 0); j <= Math.min(M.boy - 1, Y1); j++) for (let i = Math.max(0, X0 | 0); i <= Math.min(M.en - 1, X1); i++) { const x = (i + 0.5) / kx - M.x, y = (j + 0.5) / ky, t = sinir(((x - a[0]) * dx + (y - a[1]) * dy) / L), u = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) / r; if (u < 1) { const v = guc * yum((1 - u) / 0.42), k = j * M.en + i; if (v > this.m[k]) this.m[k] = v; } }
      this.silik = 1; this.kirli = true; if (guc === 1 && (!this.dip || b[1] < this.dip[1])) this.dip = [b[0], b[1] - r * 0.8];
    }
    damlat() { const d = this.dip; this.dip = null; if (!d || this.s.sakinHareket || d[1] < 1.0) return; const n = 1 + (Math.random() > 0.45); for (let i = 0; i < n && this.inen.length < 4; i++) this.inen.push({ x: d[0] + (Math.random() - 0.5) * 0.16 + i * 0.12, y: d[1] + 0.05 + i * 0.09, v: 0, r: 0.030 + Math.random() * 0.012, t: -i * 0.7 - 0.25, f: Math.random() * 6 }); }
    /** İlk açılışta bir kez: camda görünmez bir parmak izi açılır, alev eğilip doğrulur */
    ipucu() { const s = this.s; if (s.sakinHareket || s.ucan || s.kitap?.acik) return; let o = null; const y0 = s.dunya ? 3.55 : 3.5; return s.oynat(1.0, (k) => { const e = yum(k), c = [-1.45 + e * 1.05, y0 + Math.sin(e * PI) * 0.22 - e * 0.12]; this.sil(o ?? c, c, 0, 0.9); o = c; if (k > 0.55 && !this.esti) { this.esti = true; this.alev.vx += 4.2; } }).then(() => this.damlat()); }
    vapurCagir() { if (!this.vapur && !this.s.sakinHareket) this.vapurBekle = Math.min(this.vapurBekle, 0.4); }
    yildizKay() { if (this.yildiz < 0 && !this.s.sakinHareket) { this.yildiz = 0; this.yildizBekle = 50 + Math.random() * 40; this.dilekYaz(); } }
    /** Yıldız kayarken altyazı bir an "Bir dilek tut" olur, sonra kendi yazısına döner */
    dilekYaz() { const a = this.alt; if (!a?.parentElement || a.offsetParent === null) return; let y = this.yazi; if (!y) { y = this.yazi = document.createElement('p'); y.textContent = 'Yıldız kaydı, bir dilek tut'; y.setAttribute('role', 'status'); y.style.cssText = 'position:absolute;left:0;right:0;opacity:0;transition:opacity .35s;pointer-events:none;color:#F3DDBB'; a.style.transition = 'opacity .25s'; }
      if (y.parentElement !== a.parentElement) { a.parentElement.style.position = 'relative'; a.parentElement.append(y); } y.style.top = a.offsetTop + 'px'; clearTimeout(this.yz); a.style.opacity = 0; this.altta = true; this.yz = setTimeout(() => { y.style.opacity = 1; this.yz = setTimeout(() => { y.style.opacity = 0; this.yz = setTimeout(() => { this.altta = false; a.style.opacity = this.yaziG ? 0 : ''; }, 340); }, 3000); }, 220); }

    /* ---------- zaman ---------- */
    ilerlet(dt) {
      const s = this.s, az = s.sakinHareket, y = (v, h, k) => v + (h - v) * (1 - Math.exp(-dt * k)), A = this.alev;
      A.guc = y(A.guc, this.yanik ? 1 : 0, this.yanik ? 6 : 13); if (!this.yanik && A.guc < 0.01) A.guc = 0; this.sonuk = y(this.sonuk, this.yanik ? 0 : 1, this.yanik ? 5.5 : 3.6); if (Math.abs(this.sonuk - (this.yanik ? 0 : 1)) < 0.003) this.sonuk = this.yanik ? 0 : 1; this.oda = this.sonuk * (s.ucan ? 0.35 : 1);
      if (az) { A.x = A.vx = 0; A.boy = 1; this.lav = this.lavH = this.ruzgar = 0; } else {
        A.vx += this.ruzgar; this.ruzgar = 0; for (let i = 0; i < 2; i++) { const h = dt / 2; A.vx += (-A.x * 62 - A.vx * 5.2) * h; A.x = sinir(A.x + A.vx * h, -1.35, 1.35); A.vb += ((1 - 0.30 * Math.abs(A.x) - A.boy) * 130 - A.vb * 11) * h; A.boy += A.vb * h; this.lavH += (-this.lav * 19 - this.lavH * 1.9) * h; this.lav = sinir(this.lav + this.lavH * h, -0.5, 0.5); } }
      // cam silinirken yazılar çekilir, manzara açılır; parmak kalkınca geri gelir
      this.acikT = Math.max(0, this.acikT - dt); const ah = this.acikT > 0 && !s.ucan ? 1 : 0; this.acik = y(this.acik, ah, ah ? 5 : 2.6); if (Math.abs(this.acik - ah) < 0.004) this.acik = ah; if (this.yaziG !== ah && this.yazilar) { this.yaziG = ah; for (const e of this.yazilar) { if (e === this.alt && this.altta) continue; e.style.transition = `opacity ${ah ? 0.3 : 0.7}s`; e.style.opacity = ah ? 0 : ''; } }
      this.kor = this.yanik ? 0 : y(this.kor, 0, 0.75); if (this.duman >= 0) { this.duman += dt; if (this.duman > 5.7) this.duman = -1; }
      // buğu geri gelir: 12 saniye kadar durur, sonra parça parça kapanır
      if (this.silik > 0) { let u = 0; const m = this.m, b = this.mb, d = dt / 24; for (let i = 0; i < m.length; i++) if (m[i] > 0) { m[i] = m[i] > d ? m[i] - d : 0; if (m[i] > u) u = m[i]; b[i] = m[i] * 255; } this.silik = u; this.kirli = true; }
      for (const d of this.inen) { d.t += dt; if (d.t < 0) continue; const hh = 0.10 + 0.55 * Math.max(0, Math.sin(d.t * 2.1 + d.f)) ** 2; d.v = y(d.v, hh, 4); const e = [d.x, d.y]; d.y -= d.v * dt; d.x += Math.sin(d.y * 9 + d.f) * 0.0011; this.sil(e, [d.x, d.y], d.r * 1.35, 0.62); d.r = Math.max(0.014, d.r - dt * 0.0032); }
      this.inen = this.inen.filter((d) => d.y > 0.72 && d.r > 0.0145);
      if (!az && !s.kitap?.acik) {
        const yari = s.en / 2 / s.ppu + 0.2; if (this.vapur) { this.vapur.x += this.vapur.yon * 0.092 * dt; if (Math.abs(this.vapur.x) > yari + 0.06 && this.vapur.x * this.vapur.yon > 0) { this.vapur = null; this.vapurBekle = 24 + Math.random() * 14; } } else if ((this.vapurBekle -= dt) < 0) { const yon = this.ilk ? (Math.random() > 0.5 ? 1 : -1) : 1; this.ilk = true; this.vapur = { x: -yon * yari, yon }; }
        if (this.yildiz >= 0) { this.yildiz += dt; if (this.yildiz > 1.25) this.yildiz = -1; } else if (!s.ucan && (this.yildizBekle -= dt) < 0) this.yildizKay();
      } else { this.vapur = null; this.yildiz = -1; }
    }
    /** Her karede bir kez: hangi ekran açıksa o çağırır, mumun hâli ikisinde ortaktır */
    zaman() { const s = this.s, dt = sinir(s.t - this.son, 0, 0.1); this.son = s.t; this.ilerlet(dt); const t = s.sakinHareket ? 0 : s.t; this.isik = 0.92 + (s.sakinHareket ? 0 : 0.045 * Math.sin(t * 2.3) + 0.03 * Math.sin(t * 5.1 + 1) + 0.02 * Math.sin(t * 9.7 + 2)) - 0.10 * Math.abs(this.alev.x); }
    /** f: fitilin ekrandaki yeri, P: ölçü (kavanozda ppu), kes: çizilecek kutu */
    mumCiz(f, P, kes, ortak) { const s = this.s, gl = s.gl, r = s.r, A = this.alev; if (!(A.guc > 0 || this.kor > 0.004 || this.duman >= 0) || !kes(f[0] - P * 1.9, f[1] - P * 2.1, f[0] + P * 1.9, f[1] + P * 1.6)) return; const { p, u } = this.pr.mum; gl.useProgram(p); ortak(u); gl.uniform2f(u.yer, f[0] * r, f[1] * r); gl.uniform4f(u.alev, A.x, A.boy, A.guc, this.isik); gl.uniform3f(u.duman, Math.max(0, this.duman), this.duman >= 0 ? 1.9 : 0, 0); gl.uniform1f(u.kor, this.kor); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    /** Anı kitabının masasındaki mum: aynı alev, aynı duman, kitabın ölçüsünde */
    kitapMumu(k, f) {
      const s = this.s, gl = s.gl, r = s.r, P = k.odak * 0.043 * k.mumBoy / 0.46; const kes = (x0, y0, x1, y1) => { x0 = Math.max(0, Math.floor(x0 * r)); x1 = Math.min(s.W, Math.ceil(x1 * r)); y0 = Math.max(0, Math.floor(y0 * r)); y1 = Math.min(s.H, Math.ceil(y1 * r)); if (x1 <= x0 || y1 <= y0) return false; gl.scissor(x0, s.H - y1, x1 - x0, y1 - y0); return true; };
      gl.enable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(s.bos); this.mumCiz(f, P, kes, (u) => { gl.uniform2f(u.boy, s.W, s.H); gl.uniform1f(u.odak, P * 12 * r); gl.uniform1f(u.karart, 1); gl.uniform1f(u.ust, 1); gl.uniform1f(u.alt, s.H * 2); gl.uniform1f(u.t, s.sakinHareket ? 0 : s.t); gl.uniform1f(u.sonuk, this.sonuk); }); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
    }
    /** mekan.ciz başında çağrılır */
    kare() {
      const s = this.s; this.zaman(); const t = s.sakinHareket ? 0 : s.t;
      const n = s.ekran([YER.sise[0], 0.56, YER.sise[1]]), nefes = s.sakinHareket ? 0 : 0.010 * Math.sin(t * 0.9) + 0.006 * Math.sin(t * 1.7 + 1); let fon2 = null; if (this.sonuk > 0) fon2 = s.mekan.al(1); if (fon2) { const gl = s.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, s.fbo); gl.viewport(0, 0, s.W, s.H); const { p } = s.mekan.pr.fon; gl.useProgram(p); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); }
      return { ust: this.ustK(), isik: this.yanik ? this.isik : 0.92, sonuk: this.sonuk, fon2, lav: [n[0] * s.r, n[1] * s.r, (this.lav * 0.62 + nefes), 0] };
    }
    ustK() { return this.s.ustPx * (1 - 0.72 * this.acik); }
    /** mekan.ciz sonunda: arka plan çizildi, kavanoz henüz çizilmedi */
    ciz(fon, o) {
      const s = this.s, gl = s.gl, r = s.r, t = s.sakinHareket ? 0 : s.t; const ortak = (u) => { s.mekan.ortakU(u, s.W, s.H, r); gl.uniform1f(u.karart, o.karart); gl.uniform1f(u.ust, this.ustK() * r); gl.uniform1f(u.alt, s.altPx * r); gl.uniform1f(u.t, t); gl.uniform1f(u.sonuk, this.sonuk); };
      const kes = (x0, y0, x1, y1) => { x0 = Math.max(0, Math.floor(x0 * r)); x1 = Math.min(s.W, Math.ceil(x1 * r)); y0 = Math.max(0, Math.floor(y0 * r)); y1 = Math.min(s.H, Math.ceil(y1 * r)); if (x1 <= x0 || y1 <= y0) return false; gl.scissor(x0, s.H - y1, x1 - x0, y1 - y0); return true; };
      gl.enable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(s.bos);
      const yil = this.yildiz >= 0, V = this.vapur; if (this.silik > 0 || yil || V || this.inen.length) {
        const dis = this.disAl(); gl.bindFramebuffer(gl.FRAMEBUFFER, s.fbo); gl.viewport(0, 0, s.W, s.H); gl.enable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.bindVertexArray(s.bos); const { p, u } = this.pr.cam; gl.useProgram(p); ortak(u);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.maske); if (this.kirli) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MASKE.en, MASKE.boy, gl.RED, gl.UNSIGNED_BYTE, this.mb); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); this.kirli = false; } gl.uniform1i(u.maske, 2);
        gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, dis.doku); gl.uniform1i(u.dis, 4); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fon); gl.uniform1i(u.fon, 0); gl.uniform4f(u.alan, ...dis.alan);
        if (V) gl.uniform4f(u.vapur, V.x, SU, V.yon, 1); else gl.uniform4f(u.vapur, 0, 0, 1, 0);
        if (yil) { const k = this.yildiz / 1.25, e = 1 - (1 - k) ** 1.6; gl.uniform4f(u.yildiz, -0.52 + e * 1.45, 0.335 - e * 1.45 * 0.235, 0.10 + 0.42 * Math.sin(PI * Math.min(1, k * 1.05)), Math.min(1, k * 9) * yum((1 - k) * 2.6)); } else gl.uniform4f(u.yildiz, 0, 0, 1, 0);
        const d = new Float32Array(16); this.inen.forEach((q, i) => d.set([q.x, q.y, q.r, q.t < 0 ? 0 : Math.min(1, q.t * 5)], i * 4)); gl.uniform4fv(u['inen[0]'], d);
        const alt = s.ekran([0, 0.66, YER.pencere])[1] + 2; let k; if (this.silik > 0 || this.inen.length) k = kes(0, 0, s.en, alt); else if (yil) { const a = this.Eyer([-0.9, 0.5]), b = this.Eyer([1.2, -0.15]); k = kes(a[0], a[1], b[0], b[1]); if (k) gl.drawArrays(gl.TRIANGLES, 0, 3); k = false; } if (!(this.silik > 0 || this.inen.length) && V && !yil) { const a = this.Eyer([V.x - 0.4, SU + 0.32]), b = this.Eyer([V.x + 0.4, SU - 0.24]); k = kes(a[0], a[1], b[0], b[1]); }
        if (k) gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      const f = s.ekran([YER.mum[0], 0.955, YER.mum[1]]); this.mumCiz(f, s.ppu, kes, ortak);
      gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
    }
  }
  g.Surpriz = Surpriz;
})(globalThis);

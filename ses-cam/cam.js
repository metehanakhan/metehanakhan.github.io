/* Buğulu cam: arkada gece ve köprü, önde buğu. Ses dalgası buğunun içinden silinerek çizilir.
 * Şehir, bulanık hâli ve damlacıklar bir kez pişirilir; her karede yalnız buğu, dalga ve su kıpırtısı hesaplanır. */
(function (g) {
  'use strict';
  /** Aynı anda tek dalga ve çubuk sayısı */
  const SATIR = 1;
  const CUBUK = 32;
  const VS = `#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`;
  const ORTAK = `#version 300 es
precision highp float; precision highp int; out vec4 o;
// tam sayıyla karıştırır: bazı telefon ekran kartları ondalıklı karmayı komşu karelerde farklı yuvarlayıp kare kare leke bırakıyordu
float has(vec2 p){uvec2 q=uvec2(ivec2(floor(p*10.+.5)));uint n=q.x*1597334677u^q.y*3812015801u;n=(n^(n>>15))*2246822519u;n=(n^(n>>13))*3266489917u;n^=n>>16;return float(n>>8)/16777216.;}
float gur(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(has(i),has(i+vec2(1,0)),f.x),mix(has(i+vec2(0,1)),has(i+vec2(1,1)),f.x),f.y);}
float bul(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*gur(p);p=p*2.03+17.;a*=.5;}return s;}
`;
  // p: x ortadan, y su çizgisinden yukarı; birim ekran genişliği. b: bir pikselin boyu
  const SEHIR = ORTAK + `
uniform vec2 boy; uniform float ufuk;
const float KX=.375, KT=.272, KD=.098;
float nokta(vec2 d,float r,float b){float u=length(d);return smoothstep(r+b,r-b,u)+.30*exp(-u*u/(r*r*9.));}
vec3 gok(vec2 p,float b){
  float y=p.y; vec3 c=mix(vec3(.128,.150,.158),vec3(.040,.094,.118),smoothstep(-.02,.42,y)); c=mix(c,vec3(.014,.040,.055),smoothstep(.35,1.25,y));
  c+=vec3(.155,.080,.036)*exp(-pow(max(y,0.)*7.5,1.25))*(.60+.40*exp(-pow(p.x-.08,2.)*9.));
  float bu=bul(vec2(p.x*2.2+3.,y*7.5)); c+=vec3(.040,.046,.048)*smoothstep(.42,.80,bu)*smoothstep(.10,.30,y)*smoothstep(1.0,.40,y);
  vec2 q=p/.052,i=floor(q); float z=has(i+3.); if(z>.70){vec2 m=(i+.15+.7*vec2(has(i+1.),has(i+2.)))*.052; float k=has(i+5.); c+=vec3(.78,.88,.95)*smoothstep(b*(.7+.7*k),0.,length(p-m))*(.16+.50*k*k)*smoothstep(.26,.55,y);}
  return c; }
vec3 sahne(vec2 p,float b){
  vec3 c=gok(p,b); float x=p.x,y=p.y;
  // uzak tepeler ve üstlerindeki evler
  float t1=.052+.040*gur(vec2(x*3.6+9.,1.))+.012*gur(vec2(x*14.,4.)), t2=.026+.022*gur(vec2(x*5.5+2.,7.))+.007*gur(vec2(x*31.,3.));
  c=mix(c,vec3(.034,.066,.080),smoothstep(b,-b,y-t1)); 
  for(int k=0;k<2;k++){ float K=float(k), h=k==0?.0125:.0088, T=k==0?t1:t2; if(k==1)c=mix(c,vec3(.018,.040,.050),smoothstep(b,-b,y-t2));
    vec2 q=p/h+K*31.,ic=floor(q); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 G=ic+vec2(i,j); vec2 m=(G+.5+.8*(vec2(has(G+1.7),has(G+5.1))-.5)-K*31.)*h; if(has(G+K*7.)>.47||m.y>T-.004||m.y<.003)continue; float P=pow(has(G+8.),2.6); vec3 k2=mix(vec3(1.,.60,.27),vec3(1.,.82,.57),has(G+3.)); if(has(G+6.)>.90)k2=vec3(.62,.80,.90); c+=k2*nokta(p-m,.0008+.0010*P,b*.8)*(.16+.80*P); } }
  // kıyı yolu
  { float s=.0215,i=floor(x/s); for(int j=-1;j<=1;j++){vec2 m=vec2((i+float(j)+.5)*s,.0055); c+=vec3(1.,.68,.34)*nokta(p-m,.0013,b)*.62;} }
  // köprü
  float ax=abs(x), ic=step(ax,KX), u=ax/KX;
  float kab=ax<KX?KD+.014+(KT-KD-.014)*u*u:mix(KT,KD+.006,clamp((ax-KX)/.235,0.,1.)); 
  float sil=0.; { float eg=ax<KX?2.*(KT-KD)*u/KX:.72; float dk=abs(y-kab)/sqrt(1.+eg*eg); sil=max(sil,smoothstep(.0012+b,.0012-b*.4,dk)); }
  { float s=.0156, ox=abs(fract(x/s)-.5)*s; float e=s*.5-ox; if(y>KD&&y<kab&&ax<KX)sil=max(sil,.42*smoothstep(b*1.1,0.,e)); }
  sil=max(sil,smoothstep(b,-b,abs(y-KD+.0035)-.0040));
  { float d=abs(ax-KX); float bac=abs(d-.0125)-.0036*(1.+.25*smoothstep(KT,0.,y)); float g2=smoothstep(b,-b,bac); float kr=smoothstep(b,-b,abs(y-KT+.006)-.0042)+smoothstep(b,-b,abs(y-.186)-.0036)+smoothstep(b,-b,abs(y-KD+.012)-.0040); g2=max(g2,min(kr,1.)*step(d,.0125)); sil=max(sil,g2*step(y,KT)*step(-.004,y)); }
  c=mix(c,vec3(.026,.046,.056),sil*.93);
  { float d=ax-KX; vec3 y2=vec3(.36,.22,.12)*smoothstep(.016,-.016,d)*smoothstep(.30,.02,abs(y-KD-.02)); c+=y2*sil*.50; }
  // köprünün ışıkları: kabloda inci dizisi, yolda sıcak çizgi
  { float s=.0156,i=floor(x/s); for(int j=-1;j<=1;j++){float X=(i+float(j)+.5)*s, a=abs(X); if(a<KX-.006){float v=a/KX; vec2 m=vec2(X,KD+.014+(KT-KD-.014)*v*v); c+=vec3(1.,.77,.47)*nokta(p-m,.0019,b)*.82;} else if(a<KX+.225&&a>KX+.010){vec2 m=vec2(X,mix(KT,KD+.006,(a-KX)/.235)); c+=vec3(1.,.77,.47)*nokta(p-m,.0015,b)*.40;}
      vec2 n=vec2(X+s*.5,KD+.0055); c+=vec3(1.,.72,.40)*nokta(p-n,.0011,b)*.52; } }
  { float i=floor(x/.0235+.3); float z=has(vec2(i,4.)); vec2 m=vec2((i+.2+.6*z)*.0235,KD+.0015); if(z>.3)c+=(z>.66?vec3(1.,.24,.14):vec3(1.,.93,.80))*nokta(p-m,.0009,b*.8)*.55; }
  for(int s=-1;s<=1;s+=2)c+=vec3(1.,.20,.13)*nokta(p-vec2(float(s)*KX,KT+.005),.0024,b)*.78;
  return c; }
`;
  const SEHIR_FS = SEHIR + `
void main(){
  float G=min(boy.x,boy.y*.62); vec2 p=vec2((gl_FragCoord.x-boy.x*.5)/G,(gl_FragCoord.y-boy.y*(1.-ufuk))/G); float b=1./G; vec3 c;
  if(p.y>0.)c=sahne(p,b);
  else { // su: ışıklar aşağı doğru uzar, dalga kırar
    float d=-p.y; vec3 s=vec3(0.); float w=0.; for(int i=0;i<12;i++){ float f=(float(i)+has(gl_FragCoord.xy+float(i)))/12.; float yy=mix(d*.30,d*1.05+.010,f); float kr=(gur(vec2(p.x*22.+3.,p.y*340./(1.+d*7.)))-.5)*(.004+d*.050)+(gur(vec2(p.x*90.,p.y*900./(1.+d*9.)+f*3.))-.5)*(.002+d*.012); float a=1.-.55*f; s+=sahne(vec2(p.x+kr,yy),b*2.2)*a; w+=a; }
    s/=w; float dal=gur(vec2(p.x*30.,p.y*420./(1.+d*8.))); c=s*mix(vec3(.62,.68,.70),vec3(.34,.42,.45),smoothstep(0.,.5,d))*(.72+.55*dal); c+=vec3(.008,.020,.026); c*=mix(1.,.42,smoothstep(.12,.75,d)); c*=1.-.35*exp(-d*260.);
  }
  c+=(has(gl_FragCoord.xy*1.7)-.5)/220.; o=vec4(c,1.); }`;
  // odak dışı: parlak noktalar yumuşak dairelere açılır
  const BULANIK_FS = ORTAK + `uniform sampler2D ham; uniform vec2 boy; uniform float R;
void main(){ vec2 uv=gl_FragCoord.xy/boy; vec3 s=vec3(0.); float w=0., d0=has(gl_FragCoord.xy)*.5; for(int i=0;i<144;i++){ float f=float(i)+.5, a=f*2.39996+d0, r=sqrt(f/144.); vec3 t=textureLod(ham,uv+vec2(cos(a),sin(a))*r*R/boy,2.5).rgb; float k=(.55+.6*r)*(1.+4.*dot(t,vec3(.4,.4,.2))); s+=t*k; w+=k; } o=vec4(s/w*1.10+(has(gl_FragCoord.xy+3.)-.5)/255.,1.); }`;
  // camdaki minik damlacıklar: rg eğim, b varlık, a buğunun yoğunluk farkı
  const TANE_FS = ORTAK + `uniform vec2 boy; uniform float r;
void main(){ vec2 p=vec2(gl_FragCoord.x,boy.y-gl_FragCoord.y)/r; vec2 n=vec2(0.); float v=0.;
  for(int k=0;k<4;k++){ float K=float(k), h=k==0?2.6:k==1?4.3:k==2?8.5:21.; vec2 q=p/h, ic=floor(q); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 G=ic+vec2(i,j); float z=has(G+K*13.); if(z>(k==0?.62:k==1?.46:k==2?.20:.085))continue; vec2 m=(G+.15+.7*vec2(has(G+1.3+K),has(G+7.7+K)))*h; float R=h*(k==3?.10+.16*has(G+4.):.22+.24*has(G+4.)); vec2 d=(p-m)/R; d.y*=d.y<0.?.86:1.06; float u=length(d); if(u<1.){ float a=smoothstep(1.,.72,u); n=mix(n,d*(k==3?1.:.8),a); v=mix(v,k==3?1.:.42+.18*K,a);} } }
  float y=.62*bul(p/vec2(95.,120.)+3.)+.38*bul(p/vec2(26.,34.)+9.); o=vec4(n*.5+.5,v,y); }`;
  const KARE_FS = ORTAK + `
uniform sampler2D net,sisli,tane,ses,yazi; uniform vec2 boy; uniform float r,t,sis,karart,ufuk,aciklik,ses0,renkli; uniform vec4 yer[${SATIR}],bic[${SATIR}]; uniform vec4 nefes; uniform vec4 perde; uniform float vapur,sade; uniform vec3 ton;
// bir çubuk: ucu yuvarlak parmak izi
float cubuk(vec2 d,float w,float h){ d.y=max(abs(d.y)-h,0.); return length(d)-w; }
void main(){
  vec2 px=vec2(gl_FragCoord.x,boy.y-gl_FragCoord.y)/r, uv=gl_FragCoord.xy/boy; vec4 T=texture(tane,uv); vec2 egim=T.rg*2.-1.;
  // silinen yerler: d<0 içerisi
  float d=1e3, gor=0., isik=0., hale=0.; float puruz=(gur(px*.55)-.5)*1.5+(gur(px*.17)-.5)*1.3;
  for(int s=0;s<${SATIR};s++){ vec4 Y=yer[s],B=bic[s]; if(B.w<.004||abs(px.y-Y.y)>Y.w+34.||px.x<Y.x-30.||px.x>Y.z+30.)continue; float ad=(Y.z-Y.x)/B.x; float q=(px.x-Y.x)/ad+B.z; float i0=floor(q);
    for(int j=-1;j<=1;j++){ float i=i0+float(j); if(i<0.||i>=${CUBUK}.)continue; vec4 v=texelFetch(ses,ivec2(int(i),s),0); if(v.g<.004)continue; float X=Y.x+(i+.5-B.z)*ad+(has(vec2(i,float(s)))-.5)*ad*.10; float e=cubuk(px-vec2(X,Y.y+(has(vec2(i,3.+float(s)))-.5)*Y.w*.10),B.y*(.90+.22*has(vec2(i,9.))),v.r*Y.w); float G=v.g*B.w; e+=puruz*min(B.y*.16,.8); hale+=v.b*G*exp(-max(e,0.)*max(e,0.)/(B.y*B.y*9.)); if(e<d||G>gor&&e<0.){ if(e<d+.01){d=e;gor=G;isik=v.b;} } } }
  float ic=smoothstep(.9,-.9,d)*gor;
  // parmakla yazılan (geri sayım, kalp)
  float ya=0.; if(perde.w>.003){ ya=texture(yazi,vec2(uv.x,1.-uv.y)).a*perde.w; ya=smoothstep(.28,.66,ya+(puruz*.05)); }
  float acik=max(ic,ya);
  // buğunun kendisi
  float nb=T.a; vec2 nd=(px-nefes.xy)/vec2(nefes.z,nefes.z*.82); float puf=nefes.w*smoothstep(1.15,.10,length(nd)+(nb-.5)*.95+(gur(px*.02+vec2(t*.05,-t*.09))-.5)*.32);
  float m=clamp(sis*(.62+.76*nb)+puf*(.72+.4*nb),0.,1.); m*=1.-smoothstep(.0,1.,aciklik*2.1-length((px-vec2(boy.x/r*.5,boy.y/r*.5))/(boy.y/r*.62))*1.0-(nb-.5)*.7)*step(.001,aciklik); float mb=m; m*=1.-acik*.97;
  // dışarısı; suda hafif kıpırtı
  float su=smoothstep(1.-ufuk,1.-ufuk-.02,uv.y); vec2 kp=vec2((gur(vec2(px.x*.05,px.y*.55+t*.9))-.5)*3.2,0.)*su/boy*r; vec2 kir=vec2(0.);
  float kenar=smoothstep(2.6,.2,abs(d))*gor; vec2 gd=vec2(dFdx(d),dFdy(d)); gd/=length(gd)+1e-4; kir+=gd*kenar*-7.;
  vec3 A=texture(net,uv+kp+kir*r/boy).rgb, S=texture(sisli,uv+kp+egim*vec2(-1.,1.)*T.b*m*10.*r/boy).rgb;
  A*=1.+.42*aciklik+.10*ic;
  // vapur: bulanıkta ışık kümesi, nette pencereleri seçilir
  { float G=min(boy.x,boy.y*.62)/r, us=boy.y/r*ufuk; vec2 q=(px-vec2(vapur,us+.020*G))/G; if(abs(q.x)<.09&&abs(q.y)<.06){ float a=smoothstep(.0012,-.0012,max(abs(q.x)-.040+max(q.y,0.)*.9,abs(q.y)-.0062)), k=smoothstep(.0012,-.0012,max(abs(q.x+.004)-.029,abs(q.y+.0105)-.0048)), ba=smoothstep(.0012,-.0012,max(abs(q.x+.002)-.0045,abs(q.y+.0215)-.0075)); A=mix(A,vec3(.020,.032,.038),max(a,max(k,ba))); float w=abs(fract(q.x/.0056)-.5); A+=vec3(1.,.76,.46)*k*smoothstep(.40,.22,w)*smoothstep(.0034,.0020,abs(q.y+.0105))*.62; A+=vec3(1.,.70,.40)*smoothstep(.40,.2,abs(fract(q.x/.0068)-.5))*a*smoothstep(.0022,.0008,abs(q.y+.001))*.34; float H=exp(-pow(q.x/.036,2.)-pow((q.y+.010)/.011,2.)); S+=vec3(.62,.40,.21)*H*.62; A+=vec3(.62,.40,.2)*H*.05; A+=vec3(1.,.68,.36)*exp(-pow(q.x/.026,2.))*smoothstep(.006,.012,q.y)*exp(-max(q.y-.010,0.)*70.)*.16*(.4+.9*gur(vec2(px.x*.2,px.y*1.3+t*1.4))); } }
  A=mix(A,S*.34+vec3(.012,.026,.032),sade);
  float isl=dot(S,vec3(.35,.45,.2)); vec3 bg=vec3(.152,.212,.226)*(.80+.36*nb)+S*.62; bg*=.95+.10*(gur(px*1.9)-.5)+.05*(gur(px*4.7)-.5);
  // damlacıkların ışık alan üst kenarı
  float ist=dot(egim,normalize(vec2(-.35,-.9))); bg+=(vec3(.30,.38,.40)*smoothstep(.15,.95,ist)*.17+S*.22*smoothstep(.1,.9,-ist)-vec3(.030)*smoothstep(.2,1.,-ist))*T.b;
  vec3 c=mix(A,bg,m*.93);
  // hiç silinmemiş açık camda da birkaç damla kalır
  { float k=smoothstep(.86,.99,T.b)*(1.-m)*(1.-ic)*.8; vec3 L=texture(net,uv+vec2(-egim.x,egim.y)*34.*r/boy).rgb; c=mix(c,L*.85+vec3(.5,.6,.62)*smoothstep(.55,.95,ist)*.22,k*.75); }
  // silinen yerin kenarında biriken su: üstte koyu, altta ince parlak çizgi
  { float al=gd.y*-1.; float cz=smoothstep(1.5,.2,abs(d-.35))*gor*mb; c+=vec3(.55,.66,.68)*cz*(.16+.34*smoothstep(-.1,1.,-al))*.70; c*=1.-.20*smoothstep(2.2,.0,abs(d+1.6))*gor*mb; }
  { float g1=texture(yazi,vec2(uv.x,1.-uv.y)+vec2(0.,1.3*r/boy.y)).a*perde.w; c+=vec3(.5,.6,.62)*clamp(ya-smoothstep(.28,.66,g1),0.,1.)*.30*mb; }
  // ses gelince iz ılık yanar
  c+=ton*isik*ic*(.50+.20*gur(px*.09+t*.3)); c=mix(c,mix(ton,vec3(1.),.20),isik*ic*.34); c+=ton*vec3(1.,.92,.88)*min(hale,1.6)*(1.-ic)*(.085+.10*mb)*(.7+.5*nb);
  c+=ton*vec3(1.,.95,.94)*renkli*exp(-dot(nd,nd)*2.2)*.075*(.6+.6*nb);
  // başlık ve düğmelerin arkası sakin
  c*=mix(1.,.72,smoothstep(perde.x+46.,perde.x-34.,px.y)); c*=mix(1.,.46,smoothstep(boy.y/r-perde.y-70.,boy.y/r-perde.y*.35,px.y)*step(.5,perde.y));
  vec2 k=uv-.5; c*=1.-.22*smoothstep(.40,.82,length(k*vec2(1.,.80))); c*=karart; c+=(has(gl_FragCoord.xy+fract(t)*61.)-.5)/255.; o=vec4(c,1.); }`;

  class Cam {
    constructor(tuval) {
      this.tuval = tuval;
      const gl = (this.gl = tuval.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }));
      if (!gl) throw new Error('webgl2');
      this.pr = {};
      for (const [k, f] of Object.entries({ sehir: SEHIR_FS, bulanik: BULANIK_FS, tane: TANE_FS, kare: KARE_FS })) this.pr[k] = this.program(f);
      this.bos = gl.createVertexArray();
      this.sesVeri = new Uint8Array(SATIR * CUBUK * 4);
      this.sesDoku = this.doku(gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, CUBUK, SATIR, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.sesVeri);
      // Parmakla yazılan: geri sayım
      this.yazi = document.createElement('canvas');
      this.yaziDoku = this.doku(gl.LINEAR);
      this.yaziYeni = true;
      this.d = { sis: 0.86, karart: 1, aciklik: 0, nefes: [0, 0, 1, 0], ust: 40, alt: 150, yaziAlfa: 0, renkli: 0, sade: 0, ton: [1, 0.655, 0.3] };
      this.t = 0;
    }
    program(fs) {
      const gl = this.gl;
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
        const h = gl.createShader(t);
        gl.shaderSource(h, s);
        gl.compileShader(h);
        if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h));
        gl.attachShader(p, h);
      }
      gl.linkProgram(p);
      const u = {};
      for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
        const a = gl.getActiveUniform(p, i).name;
        u[a.replace('[0]', '')] = gl.getUniformLocation(p, a);
      }
      return { p, u };
    }
    doku(f) {
      const gl = this.gl;
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      return t;
    }
    /** Tek sefer pişen katman; ekran donmasın diye dilim dilim çizilir */
    pisir(ad, dilim, kur) {
      const gl = this.gl;
      const { W, H } = this;
      const { p, u } = this.pr[ad];
      const t = this.doku(gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.viewport(0, 0, W, H);
      gl.useProgram(p);
      gl.uniform2f(u.boy, W, H);
      kur(u);
      gl.bindVertexArray(this.bos);
      gl.enable(gl.SCISSOR_TEST);
      for (let i = 0; i < dilim; i++) {
        const a = Math.floor((H * i) / dilim);
        gl.scissor(0, a, W, Math.floor((H * (i + 1)) / dilim) - a);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.flush();
      }
      gl.disable(gl.SCISSOR_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(f);
      return t;
    }
    /** `ufuk`: su çizgisi ekranın neresinde (0..1) */
    boyutla(en, boy, r, ufuk) {
      if (en === this.en && boy === this.boy && r === this.r && ufuk === this.ufuk) return;
      const gl = this.gl;
      Object.assign(this, { en, boy, r, ufuk, W: Math.round(en * r), H: Math.round(boy * r) });
      this.tuval.width = this.W;
      this.tuval.height = this.H;
      this.yazi.width = Math.round(en * 1.5);
      this.yazi.height = Math.round(boy * 1.5);
      this.yaziYeni = true;
      for (const k of ['net', 'sisli', 'tane']) if (this[k]) gl.deleteTexture(this[k]);
      this.net = this.pisir('sehir', 16, (u) => gl.uniform1f(u.ufuk, ufuk));
      gl.bindTexture(gl.TEXTURE_2D, this.net);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      this.sisli = this.pisir('bulanik', 6, (u) => {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.net);
        gl.uniform1i(u.ham, 0);
        gl.uniform1f(u.R, 13 * r);
      });
      gl.bindTexture(gl.TEXTURE_2D, this.net);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      this.tane = this.pisir('tane', 6, (u) => gl.uniform1f(u.r, r));
    }
    /** s: { x0, x1, y, h, w, kay, amp[], al[], is[] }; amp boy, al görünürlük, is ışık (0..1) */
    ciz(s, dt) {
      const gl = this.gl;
      const d = this.d;
      this.t += dt;
      const bayt = (v) => Math.max(0, Math.min(1, v)) * 255;
      for (let j = 0; j < CUBUK; j++) this.sesVeri.set([bayt(s.amp[j]), bayt(s.al[j]), bayt(s.is[j]), 0], j * 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.W, this.H);
      const { p, u } = this.pr.kare;
      gl.useProgram(p);
      [['net', this.net], ['sisli', this.sisli], ['tane', this.tane], ['ses', this.sesDoku], ['yazi', this.yaziDoku]].forEach(([k, t], i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.uniform1i(u[k], i);
      });
      gl.activeTexture(gl.TEXTURE3);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, CUBUK, SATIR, gl.RGBA, gl.UNSIGNED_BYTE, this.sesVeri);
      if (this.yaziYeni) {
        this.yaziYeni = false;
        gl.activeTexture(gl.TEXTURE4);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.yazi);
      }
      gl.uniform2f(u.boy, this.W, this.H);
      const vapur = ((this.t * 5 + this.en * 0.3) % (this.en + 160)) - 80;
      for (const [k, v] of [['r', this.r], ['t', this.t % 1000], ['ufuk', this.ufuk], ['vapur', vapur]]) gl.uniform1f(u[k], v);
      for (const k of ['sis', 'karart', 'aciklik', 'renkli', 'sade']) gl.uniform1f(u[k], d[k]);
      gl.uniform3fv(u.ton, d.ton);
      gl.uniform4fv(u.yer, [s.x0, s.y, s.x1, s.h]);
      gl.uniform4fv(u.bic, [CUBUK, s.w, s.kay, 1]);
      gl.uniform4fv(u.nefes, d.nefes);
      gl.uniform4f(u.perde, d.ust, d.alt, 0, d.yaziAlfa);
      gl.bindVertexArray(this.bos);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
  Cam.CUBUK = CUBUK;
  g.Cam = Cam;
})(globalThis);

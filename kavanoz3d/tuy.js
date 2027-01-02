/* Anı kitabının masasındaki tüy kalem: parmakla alınır, biraz geriden savrularak gelir, hokkaya banılır, bırakılınca yerine süzülür.
 * Aynı tüy, yazılan notu kâğıda kendisi yazar (yazdir). mekan.js'ten sonra, kitap.js'ten önce yüklenir.
 * Uç noktası her an bellidir: resimdeki uç (U0, V0) masadaki u noktasına oturur, yazarken harfin tam üstünde durur. */
(function (g) {
  'use strict';
  const { ORTAK, tuyResmi } = g.Mekan, PI = Math.PI, NX = 48, NY = 4, EN = 0.3125, U0 = 46 / 2048, V0 = 400 / 640;
  const sinir = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), yum = (v) => { v = sinir(v); return v * v * (3 - 2 * v); }, kar = (a, b, t) => a + (b - a) * t;
  const cap = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], birim = (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); }, nok = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const VS = `#version 300 es
layout(location=0) in vec3 konum; layout(location=1) in vec3 normal; layout(location=2) in vec2 uv; uniform mat4 vp; out vec3 P,N; out vec2 U,U_; void main(){P=konum;N=normal;U=uv;U_=uv;gl_Position=vp*vec4(konum,1.);}`;
  const FS = ORTAK + `
in vec3 P,N; in vec2 U_; out vec4 o; uniform sampler2D tuy; uniform vec3 goz, isik, mum, mur, ton, ipek, ipek2; uniform vec2 esinti; uniform vec4 hokka; uniform float gece, alev, islak, golge, seviye, elde;
void main(){
  // teller saptan uzaklaştıkça hareketle kıpırdar, durunca yatışır
  vec2 U=U_; { float b=smoothstep(.26,.45,U_.x), uz=min(abs(U_.y-.5)*2.,1.); U.x+=esinti.x*b*uz*(.0075*sin(U_.x*46.+U_.y*9.+esinti.y*7.)+.0045*sin(U_.x*113.-esinti.y*11.)); U.y+=esinti.x*b*uz*.006*sin(U_.x*71.+esinti.y*9.); }
  // hokkanın ağzından giren uç: cam ağzın dışından bakınca görünmez, mürekkebin altında kaybolur
  if(P.y<hokka.y&&distance(P.xz,hokka.xz)<hokka.w*2.4&&golge<.5){ vec3 r=normalize(goz-P); vec2 q=P.xz+r.xz*(hokka.y-P.y)/r.y; if(distance(q,hokka.xz)>hokka.w)discard; if(P.y<seviye)discard; }
  if(golge>.5){ float h=max(N.x,0.); vec4 t=textureLod(tuy,U,min(6.,2.6+h*13.)); o=vec4(0.,0.,0.,t.a*golge_(h)*(1.-.45*gece)*smoothstep(0.,.14,U_.y)*smoothstep(1.,.86,U_.y)); return; }
  vec4 k=texture(tuy,U,-.75); if(k.a<.012)discard; k.rgb/=k.a; { float y=smoothstep(.20,.30,U.x); vec4 g=textureLod(tuy,U,4.2); vec3 or=mix(k.rgb,g.rgb/max(g.a,.02),smoothstep(.04,.25,g.a)); float fk=dot(k.rgb-or,vec3(.3,.5,.2)); k.rgb=clamp(k.rgb+fk*.55*y,0.,1.); k.a=mix(k.a,smoothstep(0.,.80,k.a),y); } /* teller kucuk boyda da tek tek secilir */ vec3 n=normalize(N), v=normalize(goz-P); if(dot(n,v)<0.)n=-n; vec2 tx=vec2(1./2048.,1./640.)*1.5; float lx=texture(tuy,U+vec2(tx.x,0.)).g-texture(tuy,U-vec2(tx.x,0.)).g, ly=texture(tuy,U+vec2(0.,tx.y)).g-texture(tuy,U-vec2(0.,tx.y)).g; n=normalize(n+v*.75-vec3(lx,0.,ly)*1.1);
  float maden=step(U.x,.122); vec3 r=k.rgb*mix(ton,vec3(1.),maden); float murek=.80*smoothstep(.047,.038,U.x+.006*(gur(U*vec2(90.,220.))-.5)); r=mix(r,mur*.8,murek);
  float yas=islak*smoothstep(.058,.046,U.x+.008*(gur(U*vec2(90.,220.))-.5)); r=mix(r,mur*.62,yas*.94);
  vec3 L=mum+vec3(0.,.10,0.)-P; float mm=dot(L,L); L/=sqrt(mm); float dl=max(dot(n,isik),0.), dm=max(dot(n,L)*.75+.25,0.)*alev/(1.+.9*mm);
  vec3 c=r*(mix(vec3(.27,.29,.32),vec3(.165,.185,.220),gece)*(.7+.35*n.y)+mix(vec3(1.,.87,.70)*.70,vec3(.36,.42,.52)*.58,gece)*dl+vec3(1.,.62,.32)*dm*.80)*mix(1.12,1.55,elde);
  float ince=k.a*smoothstep(.95,.55,k.a)+.35; c+=r*vec3(1.,.66,.36)*alev*ince*.20/(1.+1.2*mm)*(1.-murek)*(1.-yas); vec3 h=normalize(v+isik), hm=normalize(v+L);
  float yelek=smoothstep(.27,.40,U.x), nh=max(dot(n,h),0.); c+=mix(ipek,ipek2,smoothstep(.45,.95,nh+.35*(U.y-.45)))*yelek*(pow(max(dot(n,h),0.),5.)*.75+pow(1.-abs(dot(n,v)),2.)*.55)*mix(1.,.62,gece)*(.55+.9*k.g);
  c+=(vec3(1.,.93,.82)*(1.-.7*gece)*pow(max(dot(n,h),0.),46.)+vec3(1.,.74,.44)*alev*pow(max(dot(n,hm),0.),60.)/(1.+.6*mm))*(.07+.75*yas+maden*(1.-yas)*(1.-murek)*(k.r*.9));
  float pk=max(c.r,max(c.g,c.b)); if(pk>.70)c*=(.70+.22*(1.-exp(-(pk-.70)*2.4)))/pk; o=vec4(c*k.a,k.a); }`.replace('golge_(h)', '(.50/(1.+h*3.2))');
  // Mürekkepte halkalar
  const HALKA_FS = ORTAK + `
in vec3 P,N; in vec2 U; out vec4 o; uniform vec4 hokka; uniform vec3 halka, mur, isik, goz; uniform float gece;
void main(){ vec2 q=(P.xz-hokka.xz)/hokka.w; vec3 r=normalize(goz-P); vec2 a=P.xz+r.xz*(hokka.y-P.y)/r.y; float R=length(q); if(R>.97||distance(a,hokka.xz)>hokka.w)discard; float e=0.; for(int i=0;i<3;i++){ float t=halka[i]; if(t<0.||t>2.6)continue; float c=t*.95; e+=cos((R-c)*26.)*exp(-pow((R-c)/.24,2.))*exp(-t*1.7)+.7*cos((R-(1.9-c))*26.)*exp(-pow((R-(1.9-c))/.24,2.))*exp(-t*1.7)*step(.95,c); } float y=dot(normalize(q+1e-4),normalize(vec2(.6,-.8))); vec3 c=(mur*2.6+vec3(.16,.17,.20))*max(e*(.55+.45*y),0.)*mix(1.,.55,gece); o=vec4(c,clamp(-e*.35,0.,.4)); }`;

  class Tuy {
    constructor(kitap, pr) {
      this.k = kitap; const s = this.s = kitap.s, gl = this.gl = s.gl; this.pr = pr ?? { tuy: s.program(VS, FS), halka: s.program(VS, HALKA_FS) }; if (pr) this.konuk = true; const n = (NX + 1) * (NY + 1), ix = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
      const ag = (say, ind) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const t = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, t); gl.bufferData(gl.ARRAY_BUFFER, say * 32, gl.DYNAMIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, k, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 32, o); }); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ind), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, t, say: ind.length, v: new Float32Array(say * 8) }; };
      this.ag = ag(n, ix); this.gg = ag(n, ix); this.hg = ag(4, [0, 1, 2, 2, 1, 3]); this.mod = 'dur'; this.poz = 0; this.pozH = 0; this.u = [0, 0, 0]; this.uH = [0, 0, 0]; this.uV = [0, 0, 0]; this.bk = [0, 0, 0]; this.bkV = [0, 0, 0]; this.b2 = [0, 0, 0]; this.b2V = [0, 0, 0]; this.yat = [0, 0, 0]; this.yatV = [0, 0, 0]; this.baski = 0; this.islak = 0; this.halka = [-1, -1, -1]; this.kalk = 0;
    }
    /** Kitabın yeni yerleşimi: tüyün masadaki yeri ve hokka */
    yerles() { const { tuy, hokka } = this.k.takim; this.yer = tuy; this.L = Math.hypot(tuy.b[0] - tuy.a[0], tuy.b[1] - tuy.a[1]); this.h = hokka; if (this.konuk) { if (this.mod !== 'yaz') this.mod = 'yok'; } else if (this.mod === 'dur') this.otur(); }
    get tema() { return this.tur ? g.Mekan.TEMA[this.tur] ?? this.k.tema : this.k.tema; }
    get duru() { return [this.yer.a[0], 0.012, this.yer.a[1]]; }
    otur() { if (this.mod !== 'dur') this.k.tuyde?.(false); this.mod = 'dur'; this.poz = this.pozH = 0; this.u = this.duru; this.uV = [0, 0, 0]; this.bk = [0, 0, 0]; this.bkV = [0, 0, 0]; }
    get hareketli() { return this.mod !== 'yok' && this.es > 0 || this.mod !== 'dur' || this.kalk > 0 || this.islak > 0.02 || this.halka.some((t) => t >= 0) || Math.hypot(...this.bk) + Math.hypot(...this.b2) + Math.hypot(...this.yat) > 0.006; }
    doku() { const ad = (this.tur ?? this.k.kapakTur) === 'gul' ? 'gul' : 'gece'; this.dokular ??= {}; if (!this.dokular[ad]) { const t = this.s.doku(); const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tuyResmi(ad, false, g.Mekan.hafif(this.s))); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); /* saydamla çarpılı: ince tellerin kenarı kararmaz */ this.s.netlik?.(t); this.dokular[ad] = t; } return this.dokular[ad]; }

    /* ---------- parmak ---------- */
    /** Dokunuş tüyün üstünde mi */
    uzerinde(x, y) { if (!this.yer) return false; const n = this.nokta(), E = (u) => this.k.ekran(n(u, u < 0.1 ? V0 : kar(0.40, 0.46, u))); let e = 1e9, a = E(U0); for (let i = 1; i <= 8; i++) { const b = E(U0 + (0.92 - U0) * i / 8), dx = b[0] - a[0], dy = b[1] - a[1], t = sinir(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)); e = Math.min(e, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); a = b; } return e < 26; }
    hokkada(x, y) { const h = this.h; if (!h) return false; const a = this.k.ekran([h.yer[0], h.olcek * 0.4, h.yer[1]]); return Math.hypot(x - a[0], y - a[1]) < Math.max(24, this.k.S * h.olcek * 0.62); }
    al(x, y) { this.mod = 'el'; this.k.tuyde?.(true); this.pozH = 1; this.px = [x, y]; this.ilk = [x, y]; this.ban = 0; const a = this.k.ekran(this.u); this.pay = [a[0] - x, a[1] - y]; this.payT = 0; this.s.uyan(); }
    gotur(x, y) { this.px = [x, y]; this.s.uyan(); }
    birak() { if (this.mod !== 'el') return; const uz = Math.hypot(this.px[0] - this.ilk[0], this.px[1] - this.ilk[1]); this.don(uz < 8); }
    /* ---------- kendi yazar ---------- */
    /** an: kitap.notAn. Kendi tüyü kalkar, hokkaya batar, yazar, yerine döner. Konuk tüy sayfanın dışından gelir, yazıp gider. Söz, uç kâğıttan kalkınca tutulur */
    yazdir(an, konuk) { this.mod = 'yaz'; if (!konuk) this.k.tuyde?.(true); const h = this.h, L = this.L; this.y = { an, konuk, f: konuk ? 2 : 0, t: 0, bas: konuk ? [1.35, 0.95, -1.35] : [...this.u], dis: [1.25, 0.85, -1.2], c: [0, 0, 0], d: [0, 0, 0], us: [h.yer[0], h.olcek * 1.02, h.yer[1]], bitti: null }; if (konuk) { this.u = [...this.y.bas]; this.poz = 1; this.islak = 1; this.uV = [0, 0, 0]; this.bk = [0, 0, 0]; this.bkV = [0, 0, 0]; } this.batis = 0; this.egim ??= [0, 0, 0]; this.s.uyan(); return new Promise((r) => { this.y.bitti = r; }); }
    yazBitir() { const y = this.y; if (this.mod === 'yaz' && y && y.f < 4) { y.f = 4; y.t = 0; y.bas = [...this.u]; const b = y.bitti; y.bitti = null; b?.(); } }
    faz(f) { const y = this.y; y.f = f; y.t = 0; for (let i = 0; i < 3; i++) y.bas[i] = this.u[i]; }
    yazAdim(dt) {
      const y = this.y, k = this.k, an = y.an, c = y.c, d = y.d, u = this.u, h = this.h; y.t += dt; const ara = (sure, kab) => { const p = Math.min(1, y.t / sure), e = p * p * p * (p * (p * 6 - 15) + 10); for (let i = 0; i < 3; i++) u[i] = kar(y.bas[i], d[i], e); u[1] += Math.sin(PI * e) * kab; return p; };
      if (y.f === 0) { d[0] = y.us[0]; d[1] = y.us[1]; d[2] = y.us[2]; const p = ara(0.85, 0.20); this.poz = Math.max(this.poz, p); this.batis = yum((p - 0.35) / 0.65); if (p >= 1) this.faz(1); }
      else if (y.f === 1) { const p = Math.min(1, y.t / 0.62), e = Math.sin(PI * p); u[0] = y.us[0]; u[2] = y.us[2]; u[1] = kar(y.us[1], h.olcek * 0.335, Math.pow(e, 0.8)); if (p > 0.32 && !y.dal) { y.dal = true; this.dalga(); k.titre?.('hafif'); } if (e > 0.6) this.islak = Math.min(1, this.islak + dt * 4); if (p >= 1) this.faz(2); }
      else if (y.f === 2) { if (an.plan) { k.sayfaNokta(an.plan.X[0], an.plan.Y[0], d); y.hz = true; } else k.sayfaNokta(300, 1100, d); d[1] += 0.03; const p = ara(y.konuk ? 1.15 : 0.75, y.konuk ? 0.02 : 0.14); this.batis = y.konuk ? 0 : 1 - yum(p * 1.6); if (p >= 1 && an.plan && y.hz) { an.yaziyor = true; an.T = -0.10; an.plan.i = 0; this.faz(3); } }
      else if (y.f === 3) { const T = Math.max(0, an.T); Not.uc(an.plan, T, c); const bas = c[2]; k.sayfaNokta(c[0], c[1], d); const in_ = Math.max(0, -an.T / 0.10); u[0] = d[0]; u[1] = d[1] + bas * 0.028 + in_ * 0.03; u[2] = d[2];
        // uzun notun ortasında yeniden mürekkep: hokkaya gider, batar, kaldığı yere döner (konuk tüy sayfanın dışındaki hokkasına)
        const dl = an.plan.dal, q = dl ? T - dl.t : -1; if (dl && q > 0 && q < dl.sure) { const g3 = y.us, a = 0.90, b = 1.55, yum5 = (p) => p * p * p * (p * (p * 6 - 15) + 10); if (q < a || y.konuk) { const p = y.konuk ? Math.sin(PI * q / dl.sure) : q / a, e = yum5(p); Not.uc(an.plan, y.konuk && q > dl.sure / 2 ? dl.t + dl.sure + 1e-3 : dl.t, c); k.sayfaNokta(c[0], c[1], d); const h2 = y.konuk ? y.dis : g3; for (let i = 0; i < 3; i++) u[i] = kar(d[i], h2[i], e); u[1] += Math.sin(PI * e) * (y.konuk ? 0.02 : 0.16); this.batis = y.konuk ? 0 : yum((p - 0.35) / 0.65); y.dal = false; }
          else if (q < b) { const p = (q - a) / (b - a), e = Math.sin(PI * p); u[0] = g3[0]; u[2] = g3[2]; u[1] = kar(g3[1], h.olcek * 0.335, Math.pow(e, 0.8)); this.batis = 1; if (p > 0.32 && !y.dal) { y.dal = true; this.dalga(); k.titre?.('hafif'); } if (e > 0.6) this.islak = Math.min(1, this.islak + dt * 4); }
          else { const p = (q - b) / (dl.sure - b), e = yum5(p); Not.uc(an.plan, dl.t + dl.sure + 1e-3, c); k.sayfaNokta(c[0], c[1], d); for (let i = 0; i < 3; i++) u[i] = kar(g3[i], d[i], e); u[1] += Math.sin(PI * e) * 0.14; this.batis = 1 - yum(p * 1.6); } } else if (dl) this.batis = 0;
        if (an.T >= an.plan.sure) { this.faz(4); const b = y.bitti; y.bitti = null; b?.(); } }
      else if (y.f === 4) { if (!y.konuk) { this.y = null; this.don(); return; } d[0] = 1.45; d[1] = 1.0; d[2] = -1.5; const p = ara(1.1, 0.06); if (p >= 1) { this.y = null; this.mod = 'yok'; this.s.uyan(); } }
      // el hafifçe salınır; satır boyunca tüy biraz döner
      const s = y.f === 3 ? 1 : 0.4, t = k.t; this.egim[0] = Math.sin(t * 2.3) * 0.016 * s; this.egim[1] = Math.sin(t * 1.7 + 1) * 0.010 * s; this.egim[2] = Math.sin(t * 2.9 + 2) * 0.014 * s;
    }

    don(kisa) { this.mod = 'don'; this.dt = 0; this.bas = [...this.u]; this.basPoz = this.poz; this.sure = this.s.sakinHareket ? 0.12 : kisa ? 0.55 : 0.80 + 0.35 * Math.min(1, Math.hypot(this.u[0] - this.yer.a[0], this.u[2] - this.yer.a[1])); this.s.uyan(); }
    /** İlk açılışta bir kez: tüy hafifçe kalkıp iner, dokunulabildiği anlaşılır */
    ipucu() { if (this.mod !== 'dur' || this.s.sakinHareket) return; return this.s.oynat(1.3, (k) => { this.kalk = this.mod === 'dur' ? Math.sin(PI * yum(k)) * 1.5 : 0; }).then(() => { this.kalk = 0; }); }
    dalga() { const i = this.halka.indexOf(Math.max(...this.halka)); const b = this.halka.findIndex((t) => t < 0); this.halka[b < 0 ? i : b] = 0; this.s.uyan(); }

    /* ---------- zaman ---------- */
    /** Yaylar kare atlansa da taşmasın: uzun kare küçük adımlara bölünür */
    ilerlet(dt) { const n = Math.max(1, Math.ceil(dt / 0.017)); for (let i = 0; i < n; i++) this.adim(dt / n); }
    adim(dt) {
      if (!this.yer || this.mod === 'yok') return; const k = this.k, az = this.s.sakinHareket, e = (h) => 1 - Math.exp(-dt * h); this.halka = this.halka.map((t) => (t < 0 ? t : t + dt > 2.6 ? -1 : t + dt));
      const agizda = this.mod === 'el' && this.banan; if (!agizda && this.islak > 0 && this.mod !== 'yaz') this.islak = Math.max(0, this.islak - dt / (this.mod === 'dur' ? 11 : 30));
      const once = [...this.u];
      if (this.mod === 'el') {
        this.payT = Math.min(1, this.payT + dt * 4); const t = yum(this.payT), px = this.px[0] + kar(this.pay[0], -30, t), py = this.px[1] + kar(this.pay[1], -6, t), h = this.h; let y = 0.15 * t + k.zemin(this.u[0], this.u[2]); const hedef = this.duzlem(px, py, y);
        // hokkanın ağzına yaklaşınca kendiliğinden girer, uzaklaşınca çıkar
        this.banan = false; if (h) { const m = [h.yer[0], h.yer[1]], agiz = k.ekran([m[0], h.olcek * 0.73, m[1]]), d = Math.hypot(px - agiz[0], py - agiz[1]) / (k.S * h.olcek), girdi = this.ban > 0.5; if (t > 0.9 && d < (girdi ? 0.62 : 0.42)) { this.ban = Math.min(1, this.ban + dt * 3.2); const b = yum(this.ban), sv = h.olcek * kar(0.95, 0.335, b); hedef[0] = kar(m[0], hedef[0], 0.08); hedef[2] = kar(m[1], hedef[2], 0.08); hedef[1] = sv; if (this.ban > 0.62) { if (!girdi || this.islakG !== true) { if (!this.islakG) { this.dalga(); k.titre?.('hafif'); } this.islakG = true; } this.banan = true; this.islak = Math.min(1, this.islak + dt * 3.4); } } else { if (this.islakG) { this.dalga(); this.islakG = false; } this.ban = 0; if (d < 0.9) hedef[1] = Math.max(hedef[1], h.olcek * 0.98); } }
        const w = 24; if (az) this.u = [...hedef]; else for (let i = 0; i < 3; i++) { this.uV[i] += ((hedef[i] - this.u[i]) * w * w - 2 * w * 0.92 * this.uV[i]) * dt; this.u[i] += this.uV[i] * dt; } this.poz += (1 - this.poz) * e(7);
      } else if (this.mod === 'don') {
        this.dt += dt / this.sure; const p = yum(this.dt), d = this.duru; for (let i = 0; i < 3; i++) this.u[i] = kar(this.bas[i], d[i], p); this.u[1] += Math.sin(PI * sinir(this.dt)) * 0.10; this.poz = this.basPoz * (1 - yum(this.dt * 1.05)); if (this.dt >= 1) { this.otur(); if (!az) { this.bkV = [0, 0.55, 0]; } this.bitti?.(); this.bitti = null; }
      } else if (this.mod === 'yaz') this.yazAdim(dt);
      { const h = az ? 0 : sinir(Math.hypot(this.u[0] - once[0], this.u[1] - once[1], this.u[2] - once[2]) / Math.max(dt, 1e-3) * 0.9 + (this.mod === 'yaz' ? 0.12 : 0)); this.es = (this.es ?? 0) + (h - (this.es ?? 0)) * e(h > (this.es ?? 0) ? 9 : 1.8); if (this.es < 0.004) this.es = 0; }
      // tüyün sırtı uçtan geç gelir
      if (az) { this.bk = [0, 0, 0]; this.b2 = [0, 0, 0]; this.yat = [0, 0, 0]; this.baski = 0; } else {
        const yz = this.mod === 'yaz', el = this.mod === 'el', dur = this.mod === 'dur', X = (i) => sinir((this.u[i] - once[i]) / Math.max(dt, 1e-3), -6, 6), hx = X(0), hy = X(1), hz = X(2), H = this.hiz ??= [0, 0, 0]; H[0] = hx; H[1] = hy; H[2] = hz;
        // bastırma: aşağı çekilen çizgide uç kâğıda yüklenir, kalkınca boşalır
        const yazi = yz && this.y?.f === 3; this.baski += ((yazi && Math.abs(hy) < 0.12 ? sinir(0.35 + hz * 1.5) : 0) - this.baski) * e(9);
        // bilek: gövde ucun gittiği yöne biraz geç yatar; satır boyunca el sağa kaydıkça açı azıcık açılır
        const ky = yz ? 0.15 : el ? 0.11 : this.mod === 'don' ? 0.05 : 0, sr = yazi ? (this.u[0] - this.k.sirt - 0.5) * -0.12 : 0;
        for (let i = 0; i < 3; i++) {
          const h = dur ? 0 : -H[i] * (yz ? 0.075 : 0.13) - (i === 1 ? this.baski * 0.045 : 0), y0 = sinir(-H[i] * ky * (i === 1 ? 0.4 : 1), -0.34, 0.34) + (i === 0 ? sr : i === 1 ? -this.baski * 0.085 : this.baski * 0.045);
          this.bkV[i] += ((h - this.bk[i]) * 130 - this.bkV[i] * 9.5) * dt; this.bk[i] = sinir(this.bk[i] + this.bkV[i] * dt, -0.55, 0.55);
          this.b2V[i] += ((this.bk[i] * 0.9 - this.b2[i]) * 62 - this.b2V[i] * 4.6) * dt; this.b2[i] = sinir(this.b2[i] + this.b2V[i] * dt, -0.5, 0.5); // en uç daha da geç gelir, bir iki kez salınır
          this.yatV[i] += ((y0 - this.yat[i]) * 78 - this.yatV[i] * 10.5) * dt; this.yat[i] += this.yatV[i] * dt;
        } }
    }
    duzlem(px, py, y) { const k = this.k, a = k.dunya(px, py, 1), b = k.goz, d = a.map((v, i) => v - b[i]), t = (y - b[1]) / d[1]; return [b[0] + d[0] * t, y, b[2] + d[2] * t]; }

    /* ---------- biçim ---------- */
    /** (u, v) resim noktası -> masadaki yeri */
    nokta() {
      const a = this.yer, p = yum(this.poz), dz = [(a.b[0] - a.a[0]) / this.L, 0, (a.b[1] - a.a[1]) / this.L], el = birim([0.50, 0.70, -0.46]); let D = dz; if (p > 0) { const ara = birim([-0.10, 0.74, -0.62]), q = p < 0.5 ? [dz, ara, p * 2] : [ara, el, p * 2 - 1]; D = birim([0, 1, 2].map((i) => kar(q[0][i], q[1][i], yum(q[2])))); D = birim([0, 1, 2].map((i) => kar(D[i], kar(dz[i], el[i], p) + (1 - Math.abs(2 * p - 1)) * ara[i] * 0.6, 0.35))); }
      if (this.ban > 0 && this.mod === 'el' || this.mod === 'yaz') { const b = this.mod === 'yaz' ? this.batis ?? 0 : yum(this.ban); if (b > 0) D = birim([D[0] + 0.10 * b, D[1] + 0.12 * b, D[2] + 0.86 * b]); }
      const D1 = D; if (p > 0) D = birim(D.map((v, i) => v + (this.yat[i] + (this.mod === 'yaz' && this.egim ? this.egim[i] : 0)) * p)); const C = birim([0, 1, 0].map((v, i) => kar(v, birim([0, this.k.goz[1], this.k.goz[2]])[i], p))), W = birim(cap(D, C)), M = cap(D, W).map((v) => -v);
const F = this.F ??= new Float64Array(24); for (let i = 0; i < 3; i++) { F[i] = this.u[i]; F[3 + i] = D[i]; F[6 + i] = W[i]; F[9 + i] = M[i]; F[12 + i] = this.bk[i]; F[17 + i] = this.b2[i] - this.bk[i] * 0.9; if (this.mod === 'el') F[i] += (D1[i] - D[i]) * this.L * 0.20 * (1 - Math.min(1, this.ban)); } F[15] = 0.55 + 0.45 * (1 - p); F[16] = this.kalk;
      return (x, y) => this.yaz3(x, y, [0, 0, 0], 0);
    }
    yaz3(x, y, C, o) { const F = this.F, L = this.L, s = (x - U0) * L, t = (y - V0) * EN * L, e = Math.max(0, x - 0.16) * L, e2 = e * e / L * 1.6, e3 = e2 * x * 1.3, v = (y - 0.5) * 2, h = (0.046 * Math.pow(Math.sin(PI * Math.pow(sinir(x), 0.85)), 1.2) * (1 - 0.75 * v * v) + 0.012 * yum((x - 0.72) / 0.28)) * L * F[15] + F[16] * 0.10 * x * x; for (let i = 0; i < 3; i++) C[o + i] = F[i] + F[3 + i] * s + F[6 + i] * t + F[9 + i] * h + F[12 + i] * e2 + F[17 + i] * e3; return C;
    }
    ciz(gece, al) {
      if (!this.yer || this.mod === 'yok') return; const { k, gl } = this, isik = k.ISIK, A = this.ag.v, G = this.gg.v, X = this.X ??= new Float32Array((NX + 1) * (NY + 1) * 3), sn = NX + 1; this.nokta(); let o = 0;
      for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, o += 3) this.yaz3(i / NX, j / NY, X, o);
      // kare başına yeni nesne yok: hepsi hazır dizilerde
      o = 0; const ex = isik[0] / isik[1] * 0.85, ez = isik[2] / isik[1] * 0.85;
      for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, o += 8) {
        const q = (j * sn + i) * 3, a = (j * sn + Math.min(NX, i + 1)) * 3, b = (j * sn + Math.max(0, i - 1)) * 3, c = (Math.min(NY, j + 1) * sn + i) * 3, d = (Math.max(0, j - 1) * sn + i) * 3; const ax = X[a] - X[b], ay = X[a + 1] - X[b + 1], az = X[a + 2] - X[b + 2], bx = X[c] - X[d], by = X[c + 1] - X[d + 1], bz = X[c + 2] - X[d + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const n = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, x = X[q], y = X[q + 1], z = X[q + 2], u = i / NX, v = j / NY, t = k.zemin(x, z), h = Math.max(0, y - t);
        A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = nx / n; A[o + 4] = ny / n; A[o + 5] = nz / n; A[o + 6] = u; A[o + 7] = v; G[o] = x - ex * h; G[o + 1] = t + 0.002; G[o + 2] = z - ez * h; G[o + 3] = h; G[o + 4] = 0; G[o + 5] = 0; G[o + 6] = u; G[o + 7] = v; }
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const h = this.h, ag = (a) => { gl.bindVertexArray(a.vao); gl.bindBuffer(gl.ARRAY_BUFFER, a.t); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a.v); gl.drawElements(gl.TRIANGLES, a.say, gl.UNSIGNED_SHORT, 0); }; const ortak = (u) => { gl.uniformMatrix4fv(u.vp, false, k.vp); gl.uniform3fv(u.goz, k.goz); gl.uniform3fv(u.isik, isik); gl.uniform1f(u.gece, gece); gl.uniform3fv(u.mur, this.tema.mur); gl.uniform4f(u.hokka, h.yer[0], h.olcek * 0.70, h.yer[1], h.olcek * 0.188); };
      if (this.halka.some((t) => t >= 0)) { const { p, u } = this.pr.halka; gl.useProgram(p); ortak(u); gl.uniform3fv(u.halka, this.halka); const R = h.olcek * 0.19, y = h.olcek * 0.40; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((q, i) => this.hg.v.set([h.yer[0] + q[0] * R, y, h.yer[1] + q[1] * R, 0, 1, 0, 0, 0], i * 8)); ag(this.hg); }
      const { p, u } = this.pr.tuy; gl.useProgram(p); ortak(u); gl.uniform3fv(u.mum, k.mum); gl.uniform1f(u.alev, al); gl.uniform1f(u.islak, this.islak); gl.uniform1f(u.seviye, h.olcek * 0.385); const te = this.tema; gl.uniform3fv(u.ton, te.tuy); gl.uniform3fv(u.ipek, te.ipek); gl.uniform3fv(u.ipek2, te.ipek2); gl.uniform2f(u.esinti, (this.es ?? 0) * te.tuyla, k.t); gl.uniform1i(u.tuy, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.doku());
      gl.uniform1f(u.elde, yum(this.poz)); gl.uniform1f(u.golge, 1); ag(this.gg); gl.uniform1f(u.golge, 0); ag(this.ag); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    }
  }
  g.Tuy = Tuy;
})(globalThis);

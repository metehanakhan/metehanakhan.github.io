// Hohla avatar mekânları: avatarın arkasındaki sahneler (kodla çizilir, dosya indirmez).
//  oda   — kadında evde giyinme odası, erkekte loft; yan tarafta gardırop (kapakları açılır)
//  teras — gece çatı terası, şehir ışıkları ve ampul zinciri
//  sahil — gün batımı, canlı deniz · kafe — sıcak ışıklı köşe · kar — karlı gece sokağı · bahce — çiçek bahçesi
//  sahne — dans sahnesi: ışık duvarı ve hareketli spotlar
//  sade  — arka plan yok (uygulamanın kendi zemini)
// Pencerenin ve terasın ardındaki şehir saate göre değişir: şafak, gündüz, akşam, gece (durum.vakit).
// Avatar hep dünya merkezinde durur; "yürürken" oda kayar (kamera avatarı izliyormuş gibi).
// Eksenler: avatar +Z'ye (kameraya) bakar, sağı (izleyicinin solu) -X... izleyiciye göre: +X sağ, yukarı +Y.

export const MEKANLAR = ['oda', 'teras', 'sahil', 'kafe', 'kar', 'bahce', 'sahne', 'sade'];
export const VAKITLER = ['safak', 'gunduz', 'aksam', 'gece'];
export const DOLAP_X = 1.9; // gardırobun odadaki yeri (avatar oraya yürür)

export function mekanKur(THREE, scene, renderer) {
  const kok = new THREE.Group();
  kok.name = 'mekan';
  scene.add(kok);
  const sahneler = {};
  let aktif = null;
  let aktifAd = 'sade';
  let beden = 'kadin';

  // ---------- yardımcılar ----------
  const tuvalCache = new Map();
  function tuval(ad, w, h, ciz, { tekrar = null, renkli = true } = {}) {
    const k = ad + w + 'x' + h + (tekrar ? tekrar.join(',') : '');
    if (tuvalCache.has(k)) return tuvalCache.get(k);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    ciz(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (renkli) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (tekrar) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(tekrar[0], tekrar[1]);
    }
    tuvalCache.set(k, t);
    return t;
  }
  // tekrarlanabilir rastgele (her açılışta aynı desen)
  let tohum = 7;
  const rnd = () => {
    tohum = (tohum * 16807) % 2147483647;
    return (tohum - 1) / 2147483646;
  };
  const mat = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o });
  const parla = (renk, guc = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(renk).multiplyScalar(guc), toneMapped: false });
  function kutu(w, h, d, m, x = 0, y = 0, z = 0, ebeveyn) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    k.position.set(x, y, z);
    if (ebeveyn) ebeveyn.add(k);
    return k;
  }
  function yuvarlakKutu(w, h, d, r, m) {
    const s = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    const b = Math.min(r, d / 2) * 0.9;
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 });
    g.translate(0, 0, -(d - 2 * b) / 2);
    return new THREE.Mesh(g, m);
  }
  // yumuşak ışık lekesi (ampul parıltısı, lamba hâlesi)
  const haleDoku = tuval('hale', 128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.18, 'rgba(255,255,255,0.55)');
    r.addColorStop(0.45, 'rgba(255,255,255,0.12)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, w, w);
  });
  function hale(renk, boy, opak = 1) {
    const m = new THREE.SpriteMaterial({ map: haleDoku, color: renk, transparent: true, opacity: opak, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const s = new THREE.Sprite(m);
    s.scale.set(boy, boy, 1);
    return s;
  }
  // ampul zinciri: iki nokta arasında sarkan kablo, üstünde sıcak ampuller
  function ampulZinciri(a, b, sarkma, aralik, renk = '#FFC98A', ebeveyn) {
    const g = new THREE.Group();
    const n = Math.max(2, Math.round(a.distanceTo(b) / aralik));
    const nok = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const p = a.clone().lerp(b, t);
      p.y -= sarkma * 4 * t * (1 - t);
      nok.push(p);
    }
    const kablo = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nok), 60, 0.004, 4), mat({ color: '#1a1410', roughness: 0.6 }));
    g.add(kablo);
    const ampulGeo = new THREE.SphereGeometry(0.018, 10, 8);
    const ampuller = [];
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const p = a.clone().lerp(b, t);
      p.y -= sarkma * 4 * t * (1 - t) + 0.035;
      const am = new THREE.Mesh(ampulGeo, parla(renk, 1.6));
      am.position.copy(p);
      g.add(am);
      const h = hale(renk, 0.32, 0.55);
      h.position.copy(p);
      g.add(h);
      ampuller.push({ h, faz: rnd() * 6.28 });
    }
    g.userData.ampuller = ampuller;
    if (ebeveyn) ebeveyn.add(g);
    return g;
  }
  function zincirTitret(g, t, guc = 0.12) {
    for (const a of g.userData.ampuller) a.h.material.opacity = 0.5 + guc * Math.sin(t * 1.7 + a.faz) + guc * 0.5 * Math.sin(t * 4.3 + a.faz * 2);
  }

  // ---------- dokular ----------
  const balikSirti = (koyu) =>
    tuval('parke' + koyu, 1024, 1024, (g, w) => {
      const tonlar = koyu ? ['#3a2618', '#43301f', '#33221a', '#4a3322', '#2e1f15'] : ['#8a6240', '#9a6f49', '#7d5739', '#a67a52', '#86603f'];
      g.fillStyle = koyu ? '#20150e' : '#5e4129';
      g.fillRect(0, 0, w, w);
      const L = 128;
      const E = 32;
      for (let y = -L; y < w + L; y += E) {
        for (let x = -L; x < w + L; x += L) {
          for (const yon of [0, 1]) {
            g.save();
            g.translate(x + (yon ? L / 2 : 0), y + (yon ? 0 : 0));
            g.rotate(yon ? -Math.PI / 4 : Math.PI / 4);
            g.fillStyle = tonlar[Math.floor(rnd() * tonlar.length)];
            g.fillRect(0, 0, L * 0.7, E * 0.68);
            g.globalAlpha = 0.18;
            for (let k = 0; k < 6; k++) {
              g.fillStyle = rnd() > 0.5 ? '#000' : '#fff';
              g.fillRect(0, rnd() * E * 0.68, L * 0.7, 0.8);
            }
            g.globalAlpha = 1;
            g.restore();
          }
        }
      }
    }, { tekrar: [3, 3] });
  const tahta = (renk1, renk2, ad) =>
    tuval('tahta' + ad, 512, 1024, (g, w, h) => {
      const n = 8;
      for (let i = 0; i < n; i++) {
        let y = 0;
        while (y < h) {
          const boy = 180 + rnd() * 380;
          const c = new THREE.Color(renk1).lerp(new THREE.Color(renk2), rnd());
          g.fillStyle = '#' + c.getHexString();
          g.fillRect((i * w) / n + 1, y + 1, w / n - 2, boy - 2);
          g.globalAlpha = 0.12;
          for (let k = 0; k < 9; k++) {
            g.fillStyle = rnd() > 0.5 ? '#000' : '#fff';
            g.fillRect((i * w) / n + rnd() * (w / n), y, 1, boy);
          }
          g.globalAlpha = 1;
          y += boy;
        }
      }
    }, { tekrar: [4, 2] });
  const beton = tuval('beton', 512, 512, (g, w) => {
    g.fillStyle = '#3b3a3c';
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 9000; i++) {
      const v = 40 + rnd() * 40;
      g.fillStyle = `rgba(${v},${v},${v + 3},${0.15 + rnd() * 0.2})`;
      g.fillRect(rnd() * w, rnd() * w, 1 + rnd() * 3, 1 + rnd() * 3);
    }
    g.strokeStyle = 'rgba(0,0,0,0.25)';
    g.lineWidth = 2;
    g.strokeRect(0, 0, w, w);
  }, { tekrar: [6, 2] });
  const tugla = tuval('tugla', 512, 512, (g, w) => {
    g.fillStyle = '#2a201d';
    g.fillRect(0, 0, w, w);
    const bh = 32;
    const bw = 96;
    for (let r = 0; r < w / bh; r++) {
      for (let c = -1; c < w / bw + 1; c++) {
        const x = c * bw + (r % 2 ? bw / 2 : 0);
        const ton = new THREE.Color('#6b3326').lerp(new THREE.Color('#8a4a34'), rnd()).multiplyScalar(0.7 + rnd() * 0.4);
        g.fillStyle = '#' + ton.getHexString();
        g.fillRect(x + 3, r * bh + 3, bw - 6, bh - 6);
        g.globalAlpha = 0.25;
        for (let k = 0; k < 14; k++) {
          g.fillStyle = rnd() > 0.5 ? '#000' : '#d9a080';
          g.fillRect(x + 3 + rnd() * (bw - 8), r * bh + 3 + rnd() * (bh - 8), 2, 2);
        }
        g.globalAlpha = 1;
      }
    }
  }, { tekrar: [3, 3] });
  // şehir manzarası: gökyüzü, ay ya da güneş, iki kat siluet ve yanan pencereler; vakte göre renklenir
  const VAKIT = {
    gece: { gok: ['#07091a', '#1b1736', '#3f2445', '#5e3346'], yildiz: 220, ay: true, siluet: ['#1a1426', '#0d0a14'], pencere: [0.12, 0.22], isik: '#B9A2FF', guc: 1 },
    safak: { gok: ['#33406f', '#7d6a97', '#dd9a8c', '#f8cda2'], yildiz: 14, gunes: [0.3, 0.6, '#FFE3BE', 0.75], siluet: ['#6f5d7b', '#463a56'], pencere: [0.04, 0.08], isik: '#FFC0A0', guc: 1.6 },
    gunduz: { gok: ['#4f86ba', '#86b2d3', '#bcd5e2', '#e4e8e2'], yildiz: 0, bulut: true, siluet: ['#93a6b8', '#6d8197'], pencere: [0, 0.03], isik: '#DCEBFF', guc: 2.4 },
    aksam: { gok: ['#241f4b', '#6b3a6c', '#cf6350', '#f7ab60'], yildiz: 30, gunes: [0.33, 0.56, '#FFD29A', 1], siluet: ['#4a2c48', '#24162a'], pencere: [0.08, 0.17], isik: '#FF9E6B', guc: 1.9 },
  };
  const sehir = (ad, vakit, ayX = 0.7) =>
    tuval('sehir' + ad + vakit, 1024, 768, (g, w, h) => {
      const v = VAKIT[vakit];
      const onceki = tohum;
      tohum = 4211 + ad.length * 97; // binalar her vakitte aynı yerde dursun
      const gr = g.createLinearGradient(0, 0, 0, h);
      [0, 0.55, 0.8, 1].forEach((k, i) => gr.addColorStop(vakit === 'gece' ? k : k * 0.86, v.gok[i]));
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < v.yildiz; i++) {
        g.fillStyle = `rgba(255,255,255,${0.2 + rnd() * 0.7})`;
        const r = rnd() * 1.3;
        g.beginPath();
        g.arc(rnd() * w, rnd() * h * 0.6, r, 0, 7);
        g.fill();
      }
      const kure = (x, y, r, hr, renk, parilti) => {
        const ag = g.createRadialGradient(x, y, 0, x, y, hr);
        ag.addColorStop(0, `rgba(255,232,200,${parilti})`);
        ag.addColorStop(0.35, `rgba(255,214,170,${parilti * 0.35})`);
        ag.addColorStop(1, 'rgba(255,214,170,0)');
        g.fillStyle = ag;
        g.fillRect(x - hr, y - hr, hr * 2, hr * 2);
        g.fillStyle = renk;
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      };
      if (v.ay) kure(w * ayX, h * 0.2, 22, 90, '#FFF1DA', 0.5);
      if (v.gunes) kure(w * v.gunes[0] + (ad === 'teras' ? 0 : w * 0.12), h * v.gunes[1], 26, 300, v.gunes[2], v.gunes[3]);
      if (v.bulut) {
        for (let i = 0; i < 26; i++) {
          const x = rnd() * w;
          const y = h * (0.08 + rnd() * 0.34);
          const r = 40 + rnd() * 90;
          const bg = g.createRadialGradient(x, y, 0, x, y, r);
          bg.addColorStop(0, 'rgba(255,255,255,0.22)');
          bg.addColorStop(1, 'rgba(255,255,255,0)');
          g.save();
          g.translate(0, y * 0.62);
          g.scale(1, 0.38);
          g.fillStyle = bg;
          g.fillRect(x - r, y - r, r * 2, r * 2);
          g.restore();
        }
      }
      tohum = 9173 + ad.length * 97;
      for (const [katman, alt, ust] of [[0, 0.62, 0.4], [1, 0.74, 0.55]]) {
        let x = 0;
        while (x < w) {
          const bw = 30 + rnd() * 70;
          const bh = h * (ust + rnd() * (1 - ust) * 0.5);
          const top = h * alt - (bh - h * (1 - alt)) * 0.4 - rnd() * 60 * (katman ? 1 : 0.6);
          g.fillStyle = v.siluet[katman];
          g.fillRect(x, top, bw, h - top);
          for (let yy = top + 8; yy < h - 6; yy += 11) {
            for (let xx = x + 5; xx < x + bw - 6; xx += 9) {
              const p = rnd();
              const t1 = rnd();
              const t2 = rnd();
              if (p < v.pencere[katman]) {
                g.fillStyle = t1 < 0.8 ? `rgba(255,${190 + t2 * 40},${110 + t2 * 50},${0.5 + t1 * 0.5})` : 'rgba(170,200,255,0.7)';
                g.fillRect(xx, yy, 4, 5);
              } else if (vakit === 'gunduz' && p < 0.5) {
                g.fillStyle = 'rgba(255,255,255,0.10)';
                g.fillRect(xx, yy, 4, 5);
              }
            }
          }
          x += bw + rnd() * 6;
        }
      }
      tohum = onceki;
    });
  let vakitAd = 'gece';
  const manzaralar = []; // { m: malzeme, ad, ayX }: vakit değişince dokuları değişir
  const manzaraMat = (ad, ayX) => {
    const m = new THREE.MeshBasicMaterial({ map: sehir(ad, vakitAd, ayX), toneMapped: false });
    manzaralar.push({ m, ad, ayX });
    return m;
  };
  // ---------- ışığın düştüğü yer: zemin kenara doğru kararır, avatarın arkasında yumuşak sıcak parıltı ----------
  const kenarDoku = tuval('kenar', 256, 256, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, w * 0.07, w / 2, w / 2, w * 0.5);
    r.addColorStop(0, 'rgba(8,5,10,0)');
    r.addColorStop(0.3, 'rgba(8,5,10,0.26)');
    r.addColorStop(0.62, 'rgba(8,5,10,0.62)');
    r.addColorStop(1, 'rgba(8,5,10,0.84)');
    g.fillStyle = r;
    g.fillRect(0, 0, w, w);
  });
  function isikOdagi(g, renk, guc = 0.2) {
    const z = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ map: kenarDoku, transparent: true, depthWrite: false }));
    z.rotation.x = -Math.PI / 2;
    z.position.set(0, 0.0085, 0.3);
    z.renderOrder = -2;
    g.add(z);
    const h = hale(renk, 3.1, guc);
    h.position.set(0, 1.05, -0.95);
    h.renderOrder = -1;
    g.add(h);
  }

  // duvar: koyu mürdüm, alt yarıda pervazlı panolar, köşelere doğru kararır
  const morDuvar = tuval('morduvar', 1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#24142a');
    gr.addColorStop(0.6, '#3a2140');
    gr.addColorStop(1, '#2f1a33');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    const ust = h * 0.62;
    g.fillStyle = 'rgba(255,220,240,0.10)';
    g.fillRect(0, ust, w, 4);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(0, ust + 4, w, 3);
    for (let x = 16; x < w; x += 128) {
      g.strokeStyle = 'rgba(255,220,240,0.08)';
      g.lineWidth = 3;
      g.strokeRect(x, ust + 26, 96, h - ust - 60);
      g.strokeStyle = 'rgba(0,0,0,0.22)';
      g.strokeRect(x + 3, ust + 29, 96, h - ust - 60);
    }
  }, { tekrar: [4, 1] });

  // neon yazı: uygulamanın el yazısıyla "hohla"
  const HOHLA = [[-0.25, 0.05], [0.15, 0.8], [0.45, 1.7], [0.42, 2.12], [0.26, 1.95], [0.21, 1.15], [0.19, 0.35], [0.2, 0.0], [0.27, 0.52], [0.44, 0.88], [0.63, 0.93], [0.77, 0.66], [0.8, 0.22], [0.92, 0.0], [1.1, 0.16], [1.36, 0.6], [1.62, 0.95], [1.4, 0.82], [1.27, 0.42], [1.41, 0.04], [1.68, 0.1], [1.81, 0.5], [1.67, 0.92], [1.61, 0.84], [1.8, 0.85], [2.05, 0.8], [2.3, 1.4], [2.48, 1.95], [2.4, 2.14], [2.24, 1.88], [2.21, 1.0], [2.2, 0.0], [2.26, 0.5], [2.43, 0.87], [2.62, 0.93], [2.77, 0.66], [2.8, 0.22], [2.91, 0.0], [3.08, 0.18], [3.3, 1.0], [3.47, 1.82], [3.38, 2.15], [3.21, 1.86], [3.2, 1.0], [3.24, 0.22], [3.38, 0.0], [3.56, 0.16], [3.96, 0.86], [3.74, 0.96], [3.53, 0.7], [3.49, 0.3], [3.64, 0.02], [3.88, 0.2], [3.98, 0.62], [4.0, 0.96], [3.98, 0.42], [4.03, 0.05], [4.2, 0.08], [4.38, 0.32]];
  function egri(ps, n = 9) {
    const o = [];
    for (let i = 0; i < ps.length - 1; i++) {
      const p0 = ps[Math.max(0, i - 1)];
      const p1 = ps[i];
      const p2 = ps[i + 1];
      const p3 = ps[Math.min(ps.length - 1, i + 2)];
      for (let k = 0; k < n; k++) {
        const t = k / n;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
        o.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    o.push(ps[ps.length - 1]);
    return o;
  }
  const neonDoku = (ad, yol, kapali = false) =>
    tuval('neon' + ad, 1024, 512, (g, w, h) => {
      const xs = yol.map((p) => p[0]);
      const ys = yol.map((p) => p[1]);
      const x0 = Math.min(...xs);
      const x1 = Math.max(...xs);
      const y0 = Math.min(...ys);
      const y1 = Math.max(...ys);
      const s = Math.min((w * 0.82) / (x1 - x0), (h * 0.7) / (y1 - y0));
      const ox = (w - (x1 - x0) * s) / 2;
      const oy = (h + (y1 - y0) * s) / 2;
      const gr = g.createLinearGradient(ox, 0, w - ox, 0);
      gr.addColorStop(0, '#FFB25E');
      gr.addColorStop(1, '#FF5FA8');
      const ciz = (lw, alfa, blur, renk) => {
        g.save();
        g.globalAlpha = alfa;
        g.shadowColor = '#FF7A8A';
        g.shadowBlur = blur;
        g.strokeStyle = renk;
        g.lineWidth = lw;
        g.lineCap = g.lineJoin = 'round';
        g.beginPath();
        yol.forEach(([x, y], i) => (i ? g.lineTo : g.moveTo).call(g, ox + (x - x0) * s, oy - (y - y0) * s));
        if (kapali) g.closePath();
        g.stroke();
        g.restore();
      };
      ciz(26, 0.35, 40, gr);
      ciz(13, 0.8, 18, gr);
      ciz(6, 1, 6, '#FFF3E6');
    });
  function neon(ad, yol, gen, kapali) {
    const m = new THREE.MeshBasicMaterial({ map: neonDoku(ad, yol, kapali), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    return new THREE.Mesh(new THREE.PlaneGeometry(gen, gen / 2), m);
  }
  const kalpYolu = (() => {
    const o = [];
    for (let i = 0; i <= 64; i++) {
      const t = (i / 64) * Math.PI * 2;
      o.push([16 * Math.pow(Math.sin(t), 3), 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]);
    }
    return o;
  })();

  // ---------- giysiler (dolabın içinde yandan görünen askılar) ----------
  function askidaGiysi(renk, boy, gen, elbise) {
    const s = new THREE.Shape();
    const alt = elbise ? gen * 1.25 : gen * 0.95;
    s.moveTo(-gen * 0.42, 0);
    s.lineTo(gen * 0.42, 0);
    s.quadraticCurveTo(gen * 0.52, -0.06, gen * 0.5, -0.12);
    s.lineTo(alt / 2, -boy);
    s.lineTo(-alt / 2, -boy);
    s.lineTo(-gen * 0.5, -0.12);
    s.quadraticCurveTo(-gen * 0.52, -0.06, -gen * 0.42, 0);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
    geo.rotateY(Math.PI / 2);
    const m = new THREE.Mesh(geo, mat({ color: renk, roughness: 0.85 }));
    const askı = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.004, 4, 12, Math.PI * 1.3), mat({ color: '#C9A15A', metalness: 0.8, roughness: 0.35 }));
    askı.rotation.y = Math.PI / 2;
    askı.position.y = 0.035;
    const g = new THREE.Group();
    g.add(m, askı);
    return g;
  }
  function katliYigin(renkler, gen, d) {
    const g = new THREE.Group();
    let y = 0;
    for (const r of renkler) {
      const k = yuvarlakKutu(gen * (0.9 + rnd() * 0.1), 0.07, d, 0.02, mat({ color: r, roughness: 0.95 }));
      k.position.set((rnd() - 0.5) * 0.02, y + 0.035, 0);
      g.add(k);
      y += 0.072;
    }
    return g;
  }

  // ---------- gardırop ----------
  // tur: 'klasik' (kadın: krem lake, menteşeli kapaklar, içi aynalı) | 'cam' (erkek: siyah çerçeve, sürgülü füme cam)
  function gardirop(tur) {
    const W = 1.7;
    const H = 2.25;
    const D = 0.6;
    const g = new THREE.Group();
    const govdeM = tur === 'klasik' ? mat({ color: '#EADFD2', roughness: 0.42 }) : mat({ color: '#141416', roughness: 0.5, metalness: 0.4 });
    const icM = tur === 'klasik' ? mat({ color: '#9c7f86', roughness: 0.8 }) : mat({ color: '#2e2119', roughness: 0.7 });
    const altin = mat({ color: tur === 'klasik' ? '#D4AC63' : '#B88A4A', metalness: 0.85, roughness: 0.3 });
    const t = 0.03;
    kutu(t, H, D, govdeM, -W / 2 + t / 2, H / 2, 0, g);
    kutu(t, H, D, govdeM, W / 2 - t / 2, H / 2, 0, g);
    kutu(W, t, D, govdeM, 0, H - t / 2, 0, g);
    kutu(W, 0.09, D, govdeM, 0, 0.045, 0, g);
    kutu(W - 2 * t, H - 0.1, 0.02, icM, 0, H / 2, -D / 2 + 0.01, g);
    kutu(0.022, H - 0.12, D - 0.04, govdeM, 0.12, H / 2, -0.01, g); // orta bölme
    if (tur === 'klasik') {
      kutu(W + 0.08, 0.06, D + 0.06, govdeM, 0, H + 0.03, 0.0, g); // korniş
      kutu(W + 0.12, 0.025, D + 0.09, altin, 0, H + 0.07, 0.0, g);
    }
    // iç ışık şeridi (kapak açılınca yanar)
    const led = kutu(W - 0.1, 0.012, 0.02, parla(tur === 'klasik' ? '#FFE3BF' : '#FFD39A', 0), 0, H - 0.05, D / 2 - 0.06, g);
    const ledYan = [];
    if (tur === 'cam') {
      for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) ledYan.push(kutu(0.012, H - 0.25, 0.02, parla('#FFD39A', 0), x, H / 2, D / 2 - 0.07, g));
    }
    // askı borusu ve giysiler (sol bölme)
    const boru = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, W / 2 + 0.05, 10), altin);
    boru.rotation.z = Math.PI / 2;
    boru.position.set(-W / 4 + 0.05, H - 0.32, 0);
    g.add(boru);
    const renkler =
      tur === 'klasik'
        ? ['#7a1f3d', '#e7c6cf', '#1f3a5f', '#c9a227', '#f2ede6', '#5b2a6e', '#d96c75', '#2d5a4a', '#e8b4a0', '#101014']
        : ['#1d2a44', '#f1efe9', '#5b5f66', '#b48a5b', '#141416', '#3e4b33', '#8f9aa6', '#e5dfd3', '#2f2a26'];
    const x0 = -W / 2 + 0.1;
    const x1 = 0.06;
    renkler.forEach((r, i) => {
      const elbise = tur === 'klasik' && i % 3 !== 1;
      const gg = askidaGiysi(r, elbise ? 1.15 + rnd() * 0.35 : 0.72 + rnd() * 0.15, 0.42, elbise);
      gg.position.set(x0 + ((x1 - x0) * i) / (renkler.length - 1), H - 0.32, (rnd() - 0.5) * 0.04);
      gg.rotation.y = (rnd() - 0.5) * 0.25;
      g.add(gg);
    });
    // sağ bölme: raflar, katlı giysiler, çanta/ayakkabı
    const rafX = (0.12 + W / 2) / 2;
    const rafW = W / 2 - 0.12 - 0.05;
    for (const y of [0.42, 0.9, 1.38, 1.82]) kutu(rafW, 0.02, D - 0.06, govdeM, rafX, y, -0.01, g);
    const pastel =
      tur === 'klasik'
        ? [['#f3d1dc', '#e9e4dc', '#c7d7e8', '#f1e2c4'], ['#d8a7b1', '#efe9e1', '#b9a3c9'], ['#f6efe6', '#e5c3b0', '#cdb4db', '#f3d1dc']]
        : [['#2b3a55', '#d9d4c7', '#6c7a89', '#1a1a1c'], ['#7a5c43', '#e8e3d9', '#3f4b3a'], ['#9aa5b1', '#262a30', '#c8b79a', '#4b5563']];
    [0.92, 1.4].forEach((y, i) => {
      const a = katliYigin(pastel[i], 0.3, 0.32);
      a.position.set(rafX - 0.1, y + 0.01, 0.02);
      g.add(a);
      const b = katliYigin(pastel[(i + 1) % 3], 0.28, 0.32);
      b.position.set(rafX + 0.2, y + 0.01, 0.02);
      g.add(b);
    });
    if (tur === 'klasik') {
      // çanta
      const canta = yuvarlakKutu(0.3, 0.2, 0.12, 0.03, mat({ color: '#a8324a', roughness: 0.55 }));
      canta.position.set(rafX, 1.94, 0.02);
      g.add(canta);
      const sap = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 6, 16, Math.PI), altin);
      sap.position.set(rafX, 2.04, 0.02);
      g.add(sap);
    } else {
      const kutuS = yuvarlakKutu(0.34, 0.12, 0.22, 0.015, mat({ color: '#2a1d14', roughness: 0.5 }));
      kutuS.position.set(rafX, 1.89, 0.0);
      g.add(kutuS);
    }
    // alt raf: ayakkabılar
    for (let i = 0; i < 3; i++) {
      const renk = tur === 'klasik' ? ['#b0123b', '#e9d9c8', '#141414'][i] : ['#f2f2f2', '#3a2618', '#141414'][i];
      for (const dx of [-0.04, 0.04]) {
        const ay = yuvarlakKutu(0.07, tur === 'klasik' ? 0.07 : 0.08, 0.24, 0.03, mat({ color: renk, roughness: 0.4 }));
        ay.position.set(rafX - 0.22 + i * 0.22 + dx, 0.47, 0.02);
        if (tur === 'klasik') ay.rotation.x = -0.18;
        g.add(ay);
      }
    }
    // kapaklar
    const kapaklar = [];
    if (tur === 'klasik') {
      const kapakM = mat({ color: '#EFE6DA', roughness: 0.38 });
      const ayna = new THREE.MeshStandardMaterial({ color: '#b9c2cc', metalness: 0.25, roughness: 0.12, emissive: '#2a2f38', emissiveIntensity: 0.6 });
      for (const yon of [-1, 1]) {
        const mentese = new THREE.Group();
        mentese.position.set((yon * W) / 2, 0.09, D / 2 + 0.012);
        const kw = W / 2 - 0.004;
        const kp = new THREE.Group();
        kp.position.x = (-yon * kw) / 2;
        kutu(kw, H - 0.12, 0.022, kapakM, 0, (H - 0.12) / 2, 0, kp);
        // pervazlı iki pano
        for (const [py, ph] of [[0.62, 1.02], [1.62, 0.76]]) {
          kutu(kw - 0.16, ph, 0.006, kapakM, 0, py, 0.014, kp);
          const cer = kutu(kw - 0.13, ph + 0.03, 0.004, altin, 0, py, 0.012, kp);
          cer.scale.set(1, 1, 1);
        }
        // kulp
        const kulp = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 8), altin);
        kulp.position.set((yon * (kw / 2 - 0.06)), 1.08, 0.04);
        kp.add(kulp);
        // iç yüz ayna
        kutu(kw - 0.12, H - 0.3, 0.004, ayna, 0, (H - 0.12) / 2, -0.014, kp);
        mentese.add(kp);
        g.add(mentese);
        kapaklar.push({ tur: 'mentese', o: mentese, yon });
      }
    } else {
      const cam = new THREE.MeshPhysicalMaterial({ color: '#2b2a2e', metalness: 0.1, roughness: 0.12, transparent: true, opacity: 0.72 });
      const cerM = mat({ color: '#0d0d0f', metalness: 0.6, roughness: 0.4 });
      // üst ray
      kutu(W * 2, 0.03, 0.05, cerM, 0, H + 0.03, D / 2 + 0.04, g);
      for (const yon of [-1, 1]) {
        const kp = new THREE.Group();
        const kw = W / 2 + 0.02;
        kp.position.set((yon * kw) / 2, 0.09, D / 2 + 0.03 + (yon > 0 ? 0.025 : 0));
        kutu(kw, H - 0.1, 0.012, cam, 0, (H - 0.1) / 2, 0, kp);
        for (const [x, y, w, h] of [[0, H - 0.115, kw, 0.03], [0, 0.015, kw, 0.03], [-kw / 2 + 0.015, (H - 0.1) / 2, 0.03, H - 0.1], [kw / 2 - 0.015, (H - 0.1) / 2, 0.03, H - 0.1], [0, (H - 0.1) * 0.55, kw, 0.02]]) kutu(w, h, 0.02, cerM, x, y, 0, kp);
        const kulp = kutu(0.02, 0.5, 0.03, altin, -yon * (kw / 2 - 0.06), 1.1, 0.025, kp);
        void kulp;
        g.add(kp);
        kapaklar.push({ tur: 'surgu', o: kp, yon, x0: kp.position.x, kw });
      }
    }
    g.userData = { kapaklar, led, ledYan, W, H, D };
    return g;
  }
  function kapakAyarla(dolap, a) {
    const e = a < 0.5 ? 4 * a * a * a : 1 - Math.pow(-2 * a + 2, 3) / 2;
    const u = dolap.userData;
    for (const k of u.kapaklar) {
      // sol kapak (menteşe solda) -Y yönünde, sağ kapak +Y yönünde döner: ikisi de kameraya doğru açılır
      if (k.tur === 'mentese') k.o.rotation.y = k.yon * e * 1.85;
      else k.o.position.x = k.x0 + k.yon * e * (k.kw * 0.92);
    }
    const isik = Math.min(1, e * 1.4);
    u.led.material.color.setRGB(1, 0.89, 0.75).multiplyScalar(0.15 + isik * 2.2);
    for (const l of u.ledYan) l.material.color.setRGB(1, 0.83, 0.6).multiplyScalar(0.2 + isik * 2.4);
  }

  // ---------- ortak ışık havuzu (sayı sabit kalsın: ışık sayısı değişirse gölgelendiriciler yeniden derlenir) ----------
  const isiklar = [0, 1, 2].map(() => {
    const l = new THREE.PointLight('#ffffff', 0, 4, 1.6);
    scene.add(l);
    return l;
  });
  function isikKur(liste) {
    isiklar.forEach((l, i) => {
      const o = liste[i];
      l.intensity = o ? o.g : 0;
      l.userData.taban = o ? o.g : 0;
      if (o) {
        l.color.set(o.renk);
        l.position.set(o.x, o.y, o.z);
        l.userData.x = o.x;
        l.distance = o.mesafe ?? 4;
      }
      l.userData.bagli = o?.bagli ?? null;
    });
  }

  // ---------- arka levha: duvar/manzara metre ölçüsünde tuvale boyanır, ışığı içine işlenir (tek çizim) ----------
  // Fotoğraftaki alan derinliği gibi hafif yumuşaktır; zemin gölgelendiricisi aynı levhayı yerde yansıtır.
  const HAFIF = (() => {
    const k = Number(new URLSearchParams(globalThis.location?.search ?? '').get('kalite') ?? NaN);
    const n = globalThis.navigator ?? {};
    return Number.isFinite(k) ? k < 2 : !!((n.deviceMemory && n.deviceMemory <= 3) || (n.hardwareConcurrency && n.hardwareConcurrency <= 4));
  })();
  const yeniTuval = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const TAU = Math.PI * 2;
  const rgba = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  };
  const karis = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
  const arasi = (a, b) => a + rnd() * (b - a);
  function levhaCiz(o, boya) {
    const w = levhaCiz.genislik ?? (HAFIF ? 1024 : 2048), h = Math.round((w * o.H) / o.W), s = w / o.W;
    const c = yeniTuval(w, h), g = c.getContext('2d');
    const metre = (gg, k = 1) => gg.setTransform(s * k, 0, 0, -s * k, -o.X * s * k, o.H * s * k);
    metre(g);
    const y = {
      g, s,
      // ışık haritası: karanlık zemine lambalar eklenir, resimle çarpılır
      carp(temel, lambalar) {
        const lc = yeniTuval(w >> 3, h >> 3), lg = lc.getContext('2d');
        lg.fillStyle = temel;
        lg.fillRect(0, 0, w, h);
        metre(lg, 1 / 8);
        lg.globalCompositeOperation = 'lighter';
        for (const [x, yy, r, renk, a, basik = 1] of lambalar) y.leke(lg, x, yy, r, renk, a, basik);
        y.ust(lc, 'multiply');
      },
      ust(kaynak, kip = 'source-over', alfa = 1) {
        g.save();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = kip;
        g.globalAlpha = alfa;
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = 'high';
        g.drawImage(kaynak, 0, 0, w, h);
        g.restore();
      },
      leke(gg, x, yy, r, renk, a, basik = 1) {
        gg.save();
        gg.translate(x, yy);
        gg.scale(1, basik);
        const gr = gg.createRadialGradient(0, 0, 0, 0, 0, r);
        for (const [k, v] of [[0, 1], [0.15, 0.82], [0.35, 0.46], [0.6, 0.16], [0.8, 0.045], [1, 0]]) gr.addColorStop(k, rgba(renk, a * v));
        gg.fillStyle = gr;
        gg.fillRect(-r, -r, 2 * r, 2 * r);
        gg.restore();
      },
      isik(x, yy, r, renk, a, basik) {
        g.save();
        g.globalCompositeOperation = 'lighter';
        y.leke(g, x, yy, r, renk, a, basik);
        g.restore();
      },
      golge(x, yy, r, a, basik) {
        y.leke(g, x, yy, r, '#050308', a, basik);
      },
      // odak dışı: küçültüp büyütmek (ctx.filter her telefonda yok)
      yumusat(k) {
        let on = c;
        for (const b of [Math.sqrt(k), k]) {
          const kc = yeniTuval(Math.max(8, Math.round(w * b)), Math.max(8, Math.round(h * b))), kg = kc.getContext('2d');
          kg.imageSmoothingQuality = 'high';
          kg.drawImage(on, 0, 0, kc.width, kc.height);
          on = kc;
        }
        y.ust(on);
      },
      kut(x, yy, ww, hh, renk) {
        g.fillStyle = renk;
        g.fillRect(x, yy, ww, hh);
      },
      dikey(x, yy, ww, hh, duraklar) {
        const gr = g.createLinearGradient(0, yy, 0, yy + hh);
        duraklar.forEach(([k, r]) => gr.addColorStop(k, r));
        g.fillStyle = gr;
        g.fillRect(x, yy, ww, hh);
      },
      yatay(x, yy, ww, hh, duraklar) {
        const gr = g.createLinearGradient(x, 0, x + ww, 0);
        duraklar.forEach(([k, r]) => gr.addColorStop(k, r));
        g.fillStyle = gr;
        g.fillRect(x, yy, ww, hh);
      },
      benek(x, yy, r, renk, a) {
        g.fillStyle = rgba(renk, a);
        g.beginPath();
        g.arc(x, yy, r, 0, TAU);
        g.fill();
      },
      yaprak(x, yy, boy, en, aci, renk, parlak) {
        g.save();
        g.translate(x, yy);
        g.rotate(aci);
        g.fillStyle = renk;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(en, boy * 0.45, 0, boy);
        g.quadraticCurveTo(-en, boy * 0.45, 0, 0);
        g.fill();
        g.fillStyle = parlak;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(en, boy * 0.45, 0, boy);
        g.quadraticCurveTo(en * 0.1, boy * 0.5, 0, 0);
        g.fill();
        g.restore();
      },
      // saksıda dallı bitki: arkadaki yapraklar koyu, öndekiler ışık alır
      bitki(x, yy, boy, yay, koyu, acik, adet = 90, ybo = 0.17) {
        for (let k = 0; k < 7; k++) {
          const a = arasi(-1, 1);
          g.strokeStyle = karis(koyu, '#2a1c12', 0.6);
          g.lineWidth = 0.008;
          g.beginPath();
          g.moveTo(x, yy);
          g.quadraticCurveTo(x + a * yay * 0.2, yy + boy * 0.5, x + a * yay * 0.8, yy + boy * arasi(0.7, 0.95));
          g.stroke();
        }
        for (let k = 0; k < adet; k++) {
          const t = k / adet, q = Math.pow(rnd(), 0.7), a = arasi(-1, 1);
          const r = karis(koyu, acik, t * 0.75 + rnd() * 0.25);
          y.yaprak(x + a * yay * (0.25 + 0.75 * q), yy + boy * (0.18 + 0.75 * q) - Math.abs(a) * boy * 0.1, ybo * arasi(0.7, 1.2), ybo * 0.36, -a * 1.5 + arasi(-0.6, 0.6), r, rgba('#FFF2C8', 0.1 + 0.12 * t));
        }
      },
    };
    boya(y);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.wrapT = THREE.MirroredRepeatWrapping;
    return t;
  }
  // Zemin: kaplama + ışık havuzu + levhanın yerdeki bulanık yansıması (yatık bakışta artar)
  function parlakZemin(o) {
    const u = {
      uK: { value: o.kaplama }, uL: { value: o.levha }, uKat: { value: new THREE.Vector2(1 / o.olcek, 1 / (o.olcekZ ?? o.olcek)) },
      uL4: { value: new THREE.Vector4(o.X, o.W, o.H, o.z) }, uTemel: { value: new THREE.Color(o.temel) }, uHavuz: { value: new THREE.Color(o.havuz).multiplyScalar(o.havuzGuc ?? 1) },
      uYer: { value: new THREE.Vector3(o.hx ?? 0, o.hz ?? 0.1, o.hr ?? 1.6) }, uYan: { value: o.yansima ?? 0.6 }, uPus: { value: o.pus ?? 3 }, uUzak: { value: o.uzak ?? 0 }, uDalga: { value: o.dalga ?? 0 }, uT: { value: 0 }, uKenar: { value: o.kenar ?? 0 },
    };
    const m = new THREE.ShaderMaterial({
      uniforms: u, transparent: !!o.dalga, depthWrite: !o.dalga, toneMapped: false,
      vertexShader: 'varying vec3 vP;varying vec3 vC;void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 k=vec3(modelMatrix[3].x,0.,0.);vP=w.xyz-k;vC=cameraPosition-k;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec3 vP;varying vec3 vC;uniform sampler2D uK,uL;uniform vec2 uKat;uniform vec4 uL4;uniform vec3 uTemel,uHavuz,uYer;uniform float uYan,uPus,uUzak,uDalga,uT,uKenar;
void main(){
  vec3 k=texture2D(uK,vP.xz*uKat).rgb;
  vec2 d=(vP.xz-uYer.xy)/uYer.z;
  vec3 isik=uTemel+uHavuz*exp(-dot(d,d));
  float dip=1.-.55*exp(-(vP.z-uL4.w)*4.)*(1.-uUzak);
  vec3 r=normalize(vP-vC);float c=abs(r.y);r.y=-r.y;
  float dl=0.;
  if(uDalga>0.){float f=smoothstep(-1.,-9.,vP.z);dl=sin(vP.x*3.1+vP.z*7.+uT*1.3)+sin(vP.x*-4.3+vP.z*11.-uT*1.7)*.7+sin(vP.x*9.+vP.z*23.+uT*2.6)*.5;r.y+=uDalga*dl*(1.-.6*f);r.x+=uDalga*.5*sin(vP.x*6.+vP.z*17.-uT);}
  else r.xy+=(k.rg-.35)*.02;
  float t=(uL4.w-vP.z)/min(r.z,-.05);vec3 h=vP+r*t;
  vec2 uv=vec2((h.x-uL4.x)/uL4.y,clamp(h.y,.02,uL4.z-.05)/uL4.z);
  vec3 y=texture2D(uL,uv,uPus+min(2.,t*.35)).rgb;
  float fr=.10+.90*pow(1.-c,3.2);
  vec3 s=k*isik*dip+y*uYan*fr*(.75+.7*k.g)*(1.-.9*smoothstep(-.3,1.3,vP.z)*step(uDalga,0.));
  float a=1.;
  if(uUzak>0.){float f=smoothstep(uUzak*.5,uUzak,-vP.z);vec3 q=vC+(vP-vC)*((vC.z-uL4.w)/(vC.z-vP.z));s=mix(s,texture2D(uL,vec2((q.x-uL4.x)/uL4.y,max(q.y,.03)/uL4.z),2.).rgb,f);}
  if(uDalga>0.){float e=uKenar+.10*sin(vP.x*1.7+uT*.35)+.05*sin(vP.x*4.1-uT*.5)+.10*sin(uT*.55);float q=e-vP.z;a=smoothstep(0.,.05,q);float kp=smoothstep(.22,.0,q)*(.55+.45*sin(vP.x*37.+sin(vP.z*41.)*2.))+.35*smoothstep(.1,.0,abs(q-.55-.08*sin(vP.x*2.6)))*(.5+.5*sin(vP.x*29.+vP.z*31.));s=mix(s,uHavuz*1.1+.12,clamp(kp,0.,.8));}
  gl_FragColor=vec4(s,a);
  #include <colorspace_fragment>
}`,
    });
    const [gx, z0, z1] = o.boy ?? [10, o.z, 4.6];
    const p = new THREE.Mesh(new THREE.PlaneGeometry(gx, z1 - z0), m);
    p.rotation.x = -Math.PI / 2;
    p.position.set(o.orta ?? 0.8, o.y ?? 0, (z0 + z1) / 2);
    p.renderOrder = -6;
    p.userData.u = u;
    return p;
  }
  /** Levhalı mekân: arka levha + yansıtan zemin; vakit değişince levha yeniden boyanır */
  const levhalar = [];
  function levhaKur(g, ad, o, boya, zemin) {
    const hafiza = new Map();
    const al = (v) => {
      if (!hafiza.has(v)) {
        const once = tohum;
        tohum = 991 + ad.length * 53;
        hafiza.set(v, levhaCiz(o, (y) => boya(y, v)));
        tohum = once;
      }
      return hafiza.get(v);
    };
    const doku = al(o.vakitli ? vakitAd : 'tek');
    const m = new THREE.MeshBasicMaterial({ map: doku, toneMapped: false });
    // aşağı: korkuluğun altından da manzara görünür (levha aşağı doğru aynalanır)
    const as = o.asagi ?? 0, pg = new THREE.PlaneGeometry(o.W, o.H + as);
    if (as) for (let i = 0; i < 4; i++) if (pg.attributes.uv.getY(i) === 0) pg.attributes.uv.setY(i, -as / o.H);
    const p = new THREE.Mesh(pg, m);
    p.position.set(o.X + o.W / 2, (o.H - as) / 2, o.z);
    g.add(p);
    const zm = zemin ? parlakZemin({ ...o, levha: doku, ...zemin }) : null;
    if (zm) g.add(zm);
    const kayit = { m, zeminler: zm ? [zm] : [] };
    if (o.vakitli)
      levhalar.push((v) => {
        m.map = al(v);
        for (const z of kayit.zeminler) z.userData.u.uL.value = m.map;
      });
    return kayit;
  }
  // geniş tahta zemin (döşenebilir): damar, ton farkı, ince derz
  const tahtaDoku = (ad, k1, k2, n = 9) =>
    tuval('genistahta' + ad, 1024, 1024, (g, w, h) => {
      const pw = w / n;
      for (let i = 0; i < n; i++) {
        const kay = rnd() * h, L = h / 2;
        for (let j = 0; j < 2; j++) {
          const ton = karis(k1, k2, rnd());
          for (const ek of [-h, 0]) {
            g.save();
            g.beginPath();
            const y0 = ((kay + j * L) % h) + ek;
            g.rect(i * pw, y0, pw, L);
            g.clip();
            g.fillStyle = ton;
            g.fillRect(i * pw, y0, pw, L);
            const t0 = tohum;
            tohum = 77 + i * 131 + j * 17;
            for (let q = 0; q < 46; q++) {
              g.strokeStyle = rnd() > 0.45 ? `rgba(18,8,2,${0.05 + rnd() * 0.16})` : `rgba(255,220,175,${0.03 + rnd() * 0.07})`;
              g.lineWidth = 0.6 + rnd() * 2.4;
              const x = i * pw + rnd() * pw, e = (rnd() - 0.5) * 16;
              g.beginPath();
              g.moveTo(x, y0);
              g.bezierCurveTo(x + e, y0 + L * 0.3, x - e, y0 + L * 0.7, x + e * 0.4, y0 + L);
              g.stroke();
            }
            tohum = t0;
            g.fillStyle = 'rgba(0,0,0,0.55)';
            g.fillRect(i * pw, y0, 1.6, L);
            g.fillRect(i * pw, y0, pw, 1.8);
            g.fillStyle = 'rgba(255,225,185,0.09)';
            g.fillRect(i * pw + 2, y0, 2, L);
            g.restore();
          }
        }
      }
    }, { tekrar: [1, 1] });
  // pencereden şehir: gökyüzü, sisli iki kat siluet, odak dışı ışık yuvarlakları (vakte göre)
  function sehirBoya(y, x, yy, w, h, v, ufuk = 0.42, olcek = 1) {
    const g = y.g, V = VAKIT[v], gece = v === 'gece';
    y.dikey(x, yy, w, h, [[0, karis(V.gok[3], V.siluet[0], 0.3)], [ufuk * 0.9, V.gok[3]], [ufuk + (1 - ufuk) * 0.3, V.gok[2]], [ufuk + (1 - ufuk) * 0.65, V.gok[1]], [1, V.gok[0]]]);
    if (V.gunes) y.isik(x + w * 0.62, yy + h * (ufuk + 0.1), h * 0.55, V.gunes[2], 0.5 * V.gunes[3]);
    if (gece) {
      for (let i = 0; i < 60; i++) y.benek(x + rnd() * w, yy + h * arasi(ufuk + 0.15, 1), 0.0022 * olcek * arasi(0.5, 1.6), '#FFFFFF', arasi(0.15, 0.6));
      y.isik(x + w * 0.5, yy + h * ufuk, w * 0.75, '#E0785A', 0.22, 0.5);
    }
    for (let i = 0; i < 9; i++) y.leke(g, x + rnd() * w, yy + h * arasi(ufuk + 0.15, 0.95), w * arasi(0.2, 0.5), gece ? '#4a3a66' : '#FFF1E4', gece ? 0.13 : 0.2, 0.16);
    for (const [kt, alt] of [[0, 1], [1, 0.62]]) {
      let q = x - 0.1;
      while (q < x + w) {
        const bw = olcek * arasi(0.07, 0.2), bh = h * ufuk * alt + h * arasi(-0.04, kt ? 0.1 : 0.2);
        const r = karis(V.siluet[kt], V.gok[3], kt ? 0.1 : 0.42);
        y.yatay(q, yy, bw * 0.97, bh, [[0, karis(r, '#000000', 0.12)], [1, karis(r, V.gok[2], 0.18)]]);
        const ad = V.pencere[kt] * 2.2;
        for (let a = yy + 0.02; a < yy + bh - 0.02; a += 0.034 * olcek) for (let b = q + 0.012; b < q + bw - 0.016; b += 0.026 * olcek) if (rnd() < ad) y.kut(b, a, 0.011 * olcek, 0.016 * olcek, rgba(rnd() < 0.8 ? '#FFC77E' : '#CFE0FF', arasi(0.25, 0.9)));
        q += bw + olcek * rnd() * 0.02;
      }
    }
    // odak dışı ışıklar
    const n = Math.round((gece ? 46 : v === 'gunduz' ? 0 : 20) * (w / olcek));
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const r = olcek * arasi(0.012, 0.034), rk = ['#FFB463', '#FFD9A0', '#FF7E5E', '#9FC2FF', '#FF9FBE'][Math.floor(rnd() * 5)], a = arasi(0.08, 0.34), px = x + rnd() * w, py = yy + h * ufuk * Math.pow(rnd(), 0.8) * 1.02;
      y.benek(px, py, r, rk, a);
      y.benek(px, py, r * 0.86, rk, a * 0.35);
    }
    g.restore();
  }
  // saydam küçük levha (saksı, çiçek kümesi): x ortada, y=0 yerde
  const kucukler = new Map();
  function levhaCizKucuk(ad, W, H, boya) {
    if (!kucukler.has(ad)) {
      const px = HAFIF ? 256 : 512, once = levhaCiz.genislik;
      levhaCiz.genislik = px;
      kucukler.set(ad, levhaCiz({ X: -W / 2, W, H }, boya));
      levhaCiz.genislik = once;
    }
    return kucukler.get(ad);
  }
  const ODA_L = { X: -2.9, W: 7.4, H: 3.7, z: -1.5, vakitli: true };
  function yazTuyluHali(ad, k1, k2, cizgi) {
    return tuval('halı' + ad, 512, 512, (g, w) => {
      const c = w / 2;
      const r = g.createRadialGradient(c, c, 0, c, c, c);
      r.addColorStop(0, k1);
      r.addColorStop(0.7, karis(k1, k2, 0.45));
      r.addColorStop(1, k2);
      g.fillStyle = r;
      g.beginPath();
      g.arc(c, c, c - 3, 0, 7);
      g.fill();
      g.strokeStyle = cizgi;
      g.lineWidth = 3;
      for (const q of [0.88, 0.84]) {
        g.beginPath();
        g.arc(c, c, c * q, 0, 7);
        g.stroke();
      }
      for (let i = 0; i < 15000; i++) {
        const a = rnd() * TAU, q = Math.sqrt(rnd()) * (c - 2), x = c + Math.cos(a) * q, y = c + Math.sin(a) * q;
        g.strokeStyle = rnd() > 0.5 ? 'rgba(255,240,230,0.12)' : 'rgba(20,6,10,0.16)';
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (rnd() - 0.5) * 7, y + rnd() * 7);
        g.stroke();
      }
    });
  }
  function yuvarlakHali(g, doku, r, z = 0.05) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 56), new THREE.MeshBasicMaterial({ map: doku, transparent: true, toneMapped: false, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, 0.007, z);
    m.renderOrder = -4;
    g.add(m);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(r * 1.12, 40), new THREE.MeshBasicMaterial({ map: haleDoku, color: '#000', transparent: true, opacity: 0.5, depthWrite: false }));
    gl.rotation.x = -Math.PI / 2;
    gl.position.set(0, 0.004, z);
    gl.renderOrder = -5;
    g.add(gl);
  }
  // ---------- ODA: kadın giyinme odası ----------
  function kadinOda() {
    const g = new THREE.Group();
    const PW = 1.32, PA = 0.5, PU = 2.12; // kemerli pencere: genişlik, denizlik, kemerin başladığı yer
    levhaKur(g, 'kadinoda', ODA_L, (y, v) => {
      const c = y.g;
      // sıva duvar: gül kurusu, üstünde geniş fırça izleri
      y.kut(-3, 0, 8, 4, '#8d6874');
      for (let i = 0; i < 260; i++) y.leke(c, arasi(-2.9, 4.5), arasi(0, 3.7), arasi(0.15, 0.6), rnd() > 0.5 ? '#a98290' : '#6f4c5b', 0.12, arasi(0.4, 1));
      // lambri: profilli panolar
      const pano = (x, a, w, h) => {
        y.kut(x, a, w, h, 'rgba(255,225,225,0.05)');
        for (const [d, ust, alt] of [[0, 'rgba(255,232,226,0.42)', 'rgba(30,10,20,0.40)'], [0.028, 'rgba(30,10,20,0.34)', 'rgba(255,232,226,0.30)']]) {
          y.kut(x + d, a + h - d - 0.011, w - 2 * d, 0.011, ust);
          y.kut(x + d, a + d, 0.009, h - 2 * d, ust);
          y.kut(x + d, a + d, w - 2 * d, 0.011, alt);
          y.kut(x + w - d - 0.009, a + d, 0.009, h - 2 * d, alt);
        }
      };
      for (let x = -2.86; x < 4.4; x += 0.62) if (Math.abs(x + 0.28) > PW / 2 + 0.2) pano(x, 0.2, 0.54, 0.62), pano(x, 1.0, 0.54, 1.95);
      y.dikey(-3, 0.86, 8, 0.055, [[0, 'rgba(30,10,20,0.5)'], [0.25, '#a98490'], [1, '#c9a4ac']]);
      y.dikey(-3, 0, 8, 0.13, [[0, '#6d4c58'], [0.85, '#a98490'], [1, '#cfadb3']]);
      // kemerli pencere
      const kemer = (d) => {
        c.beginPath();
        c.moveTo(-PW / 2 - d, PA - d);
        c.lineTo(PW / 2 + d, PA - d);
        c.lineTo(PW / 2 + d, PU);
        c.arc(0, PU, PW / 2 + d, 0, Math.PI, false);
        c.closePath();
      };
      c.fillStyle = 'rgba(25,8,18,0.4)';
      kemer(0.14);
      c.fill();
      c.fillStyle = '#b995a0';
      kemer(0.1);
      c.fill();
      c.fillStyle = '#dcc0c2';
      kemer(0.075);
      c.fill();
      c.fillStyle = '#7d5a66';
      kemer(0.03);
      c.fill();
      c.save();
      kemer(0);
      c.clip();
      sehirBoya(y, -PW / 2, PA, PW, PU + PW / 2 - PA, v, 0.44, 1.5);
      if (v === 'gece') {
        y.isik(0.42, 2.36, 0.34, '#FFE9C8', 0.5);
        y.benek(0.42, 2.36, 0.05, '#FFF6E2', 1);
      }
      // kayıtlar
      const kr = karis('#e2c6c6', v === 'gece' ? '#4b3350' : '#fff', 0.45);
      for (const x of [-PW / 6, PW / 6]) y.kut(x - 0.011, PA, 0.022, PU - PA, kr);
      for (const h of [1.05, 1.6, PU]) y.kut(-PW / 2, h - 0.011, PW, 0.022, kr);
      c.strokeStyle = kr;
      c.lineWidth = 0.022;
      for (const a of [Math.PI / 3, (2 * Math.PI) / 3]) {
        c.beginPath();
        c.moveTo(Math.cos(a) * 0.24, PU + Math.sin(a) * 0.24);
        c.lineTo(Math.cos(a) * PW, PU + Math.sin(a) * PW);
        c.stroke();
      }
      c.beginPath();
      c.arc(0, PU, 0.24, 0, Math.PI);
      c.stroke();
      c.restore();
      // odanın ışığı: iki aplikten duvara vuran sıcak ışık, üst köşeler karanlık
      const disari = VAKIT[v].isik, gd = v === 'gunduz' ? 0.42 : v === 'gece' ? 0.12 : 0.26;
      y.g.save();
      const tm = v === 'gece' ? '#3d2f3c' : v === 'gunduz' ? '#8a7c80' : '#5e4a52';
      // pencere ışıkla çarpılmasın: maske dışını çarp
      c.beginPath();
      c.rect(-3, -0.1, 8, 4);
      c.moveTo(-PW / 2, PA);
      c.lineTo(-PW / 2, PU);
      c.arc(0, PU, PW / 2, Math.PI, 0, true);
      c.lineTo(PW / 2, PA);
      c.closePath();
      c.clip('evenodd');
      y.carp(tm, [[-0.98, 1.95, 1.35, '#FFB878', 0.95], [0.98, 1.95, 1.35, '#FFB878', 0.95], [0, 1.6, 1.8, disari, gd], [3.2, 2.0, 1.6, '#FFA98A', 0.5], [-2.3, 1.7, 1.5, '#FFB07A', 0.6]]);
      y.g.restore();
      // tül perdeler: dikey kıvrımlar, arkadan ışık geçer
      for (const yon of [-1, 1]) {
        const x0 = yon * 0.47, x1 = yon * 0.98, n = 26;
        for (let i = 0; i < n; i++) {
          const t = i / n, a = x0 + (x1 - x0) * t, p = 0.5 + 0.5 * Math.sin(t * 34 + yon), r = karis(v === 'gece' ? '#b98c93' : '#e3c6c4', '#ffeadb', p);
          c.fillStyle = rgba(r, 0.34 + 0.4 * t + 0.16 * p);
          c.beginPath();
          const w = ((x1 - x0) / n) * 1.5, ic = -yon * (1 - t) * 0.1;
          c.moveTo(a, 2.92);
          c.lineTo(a + w, 2.92);
          c.quadraticCurveTo(a + w - ic * 0.4, 1.4, a + w + ic, 0.02);
          c.lineTo(a + ic, 0.02);
          c.quadraticCurveTo(a - ic * 0.4, 1.4, a, 2.92);
          c.fill();
        }
        y.golge(yon * 0.75, 0.05, 0.5, 0.35, 0.35);
      }
      y.dikey(-1.12, 2.92, 2.24, 0.03, [[0, '#6b4a20'], [0.6, '#e8c27a'], [1, '#a87c3c']]);
      // ışık perdesi: tülün önünde ince peri ışıkları
      for (let s = 0; s < 9; s++) {
        const x = (s < 5 ? -0.94 + s * 0.1 : 0.54 + (s - 5) * 0.12);
        for (let q = 0; q < 13; q++) {
          const yy = 2.84 - q * 0.17 - rnd() * 0.08;
          if (yy < 0.9) continue;
          y.isik(x + arasi(-0.02, 0.02), yy, 0.034, '#FFB968', 0.4);
          y.benek(x, yy, 0.006, '#FFE9C4', 0.9);
        }
      }
      // denizlik: mum ve kuru çiçek vazosu
      y.dikey(-PW / 2 - 0.14, PA - 0.07, PW + 0.28, 0.06, [[0, '#7c5560'], [1, '#e6c8c4']]);
      for (const [x, h] of [[-0.5, 0.13], [-0.41, 0.08], [0.47, 0.1]]) {
        y.yatay(x - 0.026, PA - 0.01, 0.052, h, [[0, '#c9a08a'], [0.4, '#ffe9cf'], [1, '#b98a74']]);
        y.isik(x, PA + h + 0.02, 0.15, '#FFA24E', 0.4);
        y.benek(x, PA + h + 0.015, 0.01, '#FFF3D0', 1);
      }
      // sol: yüksek vazoda pampas; sağ: yuvarlak ayna ve konsol
      for (let i = 0; i < 46; i++) {
        const a = arasi(-0.55, 0.55), L = arasi(0.7, 1.15), x = -1.3, b = 0.62;
        c.strokeStyle = rgba(karis('#a57f66', '#f3d9b8', rnd()), 0.75);
        c.lineWidth = arasi(0.006, 0.03);
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(x + a * 0.08, b);
        c.quadraticCurveTo(x + a * 0.2, b + L * 0.6, x + a * 0.75, b + L);
        c.stroke();
      }
      y.yatay(-1.44, 0, 0.28, 0.68, [[0, '#4b2c34'], [0.35, '#b98a84'], [0.6, '#8b5f60'], [1, '#3c2229']]);
      const ax = -2.15, ay = 1.55;
      y.benek(ax, ay, 0.45, '#d9ad68', 1);
      y.benek(ax, ay, 0.425, '#3d2c3a', 1);
      y.isik(ax - 0.1, ay + 0.1, 0.42, '#c98f86', 0.6);
      y.isik(3.25, 1.7, 0.8, '#FF7FA6', 0.28);
      // alt kenar gölgesi
      y.dikey(-3, 0, 8, 0.4, [[0, 'rgba(12,4,10,0.55)'], [1, 'rgba(12,4,10,0)']]);
      y.dikey(-3, 2.6, 8, 1.1, [[0, 'rgba(14,5,14,0)'], [1, 'rgba(14,5,14,0.6)']]);
      y.yumusat(0.62);
    }, { kaplama: balikSirti(false), olcek: 1.5, temel: '#6d5560', havuz: '#FFD2A6', havuzGuc: 0.62, hr: 1.25, yansima: 0.62, pus: 2.6 });
    yuvarlakHali(g, yazTuyluHali('gul', '#cfa3a6', '#8d5f6c', 'rgba(255,232,220,0.5)'), 1.0);
    const kalp = neon('kalp', kalpYolu, 0.5, true);
    kalp.position.set(3.25, 1.7, -1.46);
    g.add(kalp);
    const mumlar = [[-0.5, 0.65], [0.47, 0.62]].map(([x, h]) => {
      const s = hale('#FFA04A', 0.26, 0.3);
      s.position.set(x, h, -1.42);
      g.add(s);
      return s;
    });
    const aplik = [-0.98, 0.98].map((x) => {
      const h = hale('#FFB36B', 0.8, 0.3);
      h.position.set(x, 2.05, -1.38);
      g.add(h);
      return h;
    });
    const dolap = gardirop('klasik');
    dolap.position.set(DOLAP_X + 0.06, 0, -1.12);
    g.add(dolap);
    return {
      g,
      dolap,
      isik: [
        { renk: '#FFB878', g: 2.4, x: 0.8, y: 1.9, z: -0.9, mesafe: 3.2 },
        { renk: '#FFD9AE', g: 0, x: DOLAP_X, y: 1.95, z: -0.75, mesafe: 2.0, bagli: 'dolap' },
        { renk: '#B9A2FF', g: 1.1, x: -0.7, y: 1.7, z: -1.0, mesafe: 2.6 },
      ],
      vakitIsik: 2, // pencereden gelen ışık vakte göre renklenir
      guncelle(t) {
        mumlar.forEach((m, i) => (m.material.opacity = 0.28 + 0.07 * Math.sin(t * 8 + i * 3) + 0.05 * Math.sin(t * 19 + i)));
        aplik.forEach((m, i) => (m.material.opacity = 0.28 + 0.03 * Math.sin(t * 0.9 + i)));
        kalp.material.opacity = 0.9 + 0.1 * Math.sin(t * 2.2);
      },
      zemin: '#120a14',
    };
  }

  // ---------- ODA: erkek loft ----------
  function erkekLoft() {
    const g = new THREE.Group();
    levhaKur(g, 'loft', ODA_L, (y, v) => {
      const c = y.g;
      // tuğla: gerçek ölçü (21 x 6,5 cm), her tuğlanın üstü ışık alır, altı gölgede kalır
      y.kut(-3, 0, 8, 4, '#6f635b');
      for (let i = 0; i < 300; i++) y.leke(c, arasi(-2.9, 4.5), arasi(0, 3.7), 0.3, rnd() > 0.5 ? '#8f8278' : '#4c423d', 0.2);
      const bw = 0.222, bh = 0.077;
      for (let r = 0; r * bh < 3.7; r++)
        for (let k = 0; k * bw < 7.8; k++) {
          const x = -3 + k * bw + (r % 2 ? bw / 2 : 0) + arasi(-0.002, 0.002), yy = r * bh + 0.005, w = bw - 0.013 + arasi(-0.003, 0.003), h = bh - 0.012 + arasi(-0.002, 0.002);
          const p = rnd();
          const ton = p < 0.1 ? karis('#3f3230', '#5a4640', rnd()) : p < 0.2 ? karis('#a07a66', '#b08c78', rnd()) : karis('#77493c', '#97644f', rnd());
          y.kut(x - 0.002, yy - 0.006, w + 0.004, h + 0.004, 'rgba(18,8,6,0.55)');
          y.kut(x, yy, w, h, ton);
          y.kut(x, yy + h - 0.008, w, 0.008, 'rgba(255,214,180,0.24)');
          y.kut(x, yy, w, 0.009, 'rgba(20,6,2,0.30)');
          y.kut(x + w - 0.006, yy, 0.006, h, 'rgba(20,6,2,0.20)');
          for (let q = 0; q < 5; q++) y.kut(x + rnd() * (w - 0.012), yy + rnd() * (h - 0.008), arasi(0.004, 0.018), arasi(0.003, 0.008), rnd() > 0.5 ? 'rgba(22,8,4,0.22)' : 'rgba(255,215,190,0.12)');
        }
      for (let i = 0; i < 60; i++) y.leke(c, arasi(-2.9, 4.5), arasi(0, 3.7), arasi(0.3, 0.8), rnd() > 0.4 ? '#2a1a16' : '#c2a090', 0.13);
      // çelik pencere (sağda, gardırobun solunda) ve soldaki büyük pencere
      const pencere = (x, a, w, h, nx, ny) => {
        y.kut(x - 0.07, a - 0.07, w + 0.14, h + 0.14, 'rgba(10,6,5,0.55)');
        y.kut(x - 0.03, a - 0.03, w + 0.06, h + 0.06, '#17161a');
      };
      const cam = (x, a, w, h, nx, ny) => {
        c.save();
        c.beginPath();
        c.rect(x, a, w, h);
        c.clip();
        sehirBoya(y, x, a, w, h, v, 0.4, 1.7);
        c.restore();
        for (let i = 0; i <= nx; i++) y.yatay(x + (w * i) / nx - 0.012, a, 0.024, h, [[0, '#08080a'], [0.6, '#1d1c21'], [1, '#3d3a42']]);
        for (let i = 0; i <= ny; i++) y.dikey(x, a + (h * i) / ny - 0.012, w, 0.024, [[0, '#08080a'], [1, '#34323a']]);
        y.dikey(x - 0.08, a - 0.09, w + 0.16, 0.055, [[0, '#0d0b0c'], [1, '#4a4038']]);
      };
      const P = [[0.3, 0.82, 0.68, 2.0, 2, 4], [-2.5, 0.82, 1.2, 2.0, 3, 4]];
      P.forEach((p) => pencere(...p));
      // duvarı yalayan ışık: yukarıdan üç aplik, neonun pembesi, konsoldaki lamba
      const gd = v === 'gunduz' ? '#86807e' : v === 'gece' ? '#43363a' : '#4e4040';
      y.carp(gd, [[-0.42, 3.05, 1.5, '#FFB070', 0.9, 1.35], [1.25, 3.05, 1.3, '#FFB070', 0.75, 1.3], [-0.62, 1.0, 0.95, '#FFA65C', 0.95], [-0.3, 2.28, 0.8, '#FF5F6E', 0.5], [2.6, 3.0, 1.6, '#FFB070', 0.7, 1.2], [0.64, 1.7, 1.1, VAKIT[v].isik, v === 'gece' ? 0.1 : 0.3]]);
      P.forEach((p) => cam(...p));
      for (const p of P) y.isik(p[0] + p[2] / 2, p[1] + 1, 0.9, VAKIT[v].isik, v === 'gece' ? 0.07 : 0.14);
      // ceviz konsol, plaklar, kitaplar, pikap, masa lambası
      const kx = -1.42, kw = 1.18, kh = 0.56;
      y.golge(kx + kw / 2, 0.02, 0.9, 0.7, 0.3);
      y.golge(kx + kw / 2, 0.35, 0.95, 0.45, 0.7);
      y.dikey(kx, 0.13, kw, kh - 0.13, [[0, '#2c1a10'], [0.8, '#5a3822'], [1, '#6e472c']]);
      for (let i = 0; i < 70; i++) y.kut(kx, 0.13 + rnd() * (kh - 0.14), kw, 0.0025, rnd() > 0.5 ? 'rgba(15,6,2,0.25)' : 'rgba(255,205,150,0.07)');
      y.kut(kx + 0.03, 0.17, kw * 0.46, kh - 0.23, '#150c08');
      for (let x = kx + 0.05; x < kx + kw * 0.46; ) {
        const w = arasi(0.006, 0.013);
        y.kut(x, 0.175, w, arasi(0.27, 0.3), karis(['#b5523a', '#d8c9b0', '#2f4a57', '#c08a3e', '#3b3a40', '#7f2f3a'][Math.floor(rnd() * 6)], '#1a1210', 0.35));
        x += w + 0.0015;
      }
      y.kut(kx + kw * 0.51, 0.17, 0.004, kh - 0.23, '#120a06');
      y.kut(kx + kw * 0.75, 0.17, 0.004, kh - 0.23, '#120a06');
      y.dikey(kx - 0.02, kh, kw + 0.04, 0.03, [[0, '#4a2d1a'], [1, '#b07d50']]);
      for (const x of [kx + 0.08, kx + kw - 0.11]) y.kut(x, 0, 0.03, 0.13, '#0e0908');
      // lamba
      const lx = -0.62;
      y.yatay(lx - 0.06, kh + 0.03, 0.12, 0.2, [[0, '#2a1d18'], [0.4, '#a9745a'], [1, '#231612']]);
      y.isik(lx, kh + 0.36, 0.75, '#FF9E4E', 0.62);
      c.fillStyle = '#ffdca4';
      c.beginPath();
      c.moveTo(lx - 0.1, kh + 0.48);
      c.lineTo(lx + 0.1, kh + 0.48);
      c.lineTo(lx + 0.15, kh + 0.24);
      c.lineTo(lx - 0.15, kh + 0.24);
      c.fill();
      y.isik(lx, kh + 0.33, 0.16, '#FFD08A', 0.8);
      // kitaplar ve küçük bitki
      let bx = -1.38;
      for (let i = 0; i < 8; i++) {
        const w = arasi(0.02, 0.045);
        y.kut(bx, kh + 0.03, w, arasi(0.17, 0.25), karis(['#7a3b2a', '#c9b592', '#2d3d42', '#8c6a3c', '#46342c'][i % 5], '#2a1a12', 0.25));
        bx += w + 0.002;
      }
      // sağ alt: pencere önünde yapraklı bitki
      y.golge(0.72, 0.03, 0.5, 0.6, 0.35);
      y.bitki(0.72, 0.42, 1.0, 0.36, '#10221a', '#5f7d48', 120, 0.2);
      y.yatay(0.58, 0, 0.28, 0.44, [[0, '#1b1716'], [0.35, '#6b5a50'], [1, '#15100f']]);
      y.isik(0.5, 0.95, 0.5, '#FFA65C', 0.12);
      y.dikey(-3, 0, 8, 0.1, [[0, '#0d0807'], [0.85, 'rgba(38,24,18,0.75)'], [1, 'rgba(120,80,55,0.5)']]);
      y.dikey(-3, 0, 8, 0.45, [[0, 'rgba(8,3,3,0.5)'], [1, 'rgba(8,3,3,0)']]);
      y.dikey(-3, 2.7, 8, 1, [[0, 'rgba(8,4,5,0)'], [1, 'rgba(8,4,5,0.55)']]);
      y.yumusat(0.66);
    }, { kaplama: tahtaDoku('ceviz', '#4d3322', '#6d4a31'), olcek: 1.5, olcekZ: 2.6, temel: '#675a5a', havuz: '#FFC792', havuzGuc: 0.75, hr: 1.3, yansima: 0.75, pus: 2.4 });
    const yazi = neon('hohla', egri(HOHLA), 0.62, false);
    yazi.position.set(-0.36, 2.3, -1.46); // tek dururken başın yanında, yan yanayken iki başın arasında ve üstünde
    g.add(yazi);
    const yaziHale = hale('#FF6F70', 1.3, 0.3);
    yaziHale.position.set(-0.36, 2.28, -1.44);
    g.add(yaziHale);
    yuvarlakHali(g, yazTuyluHali('antrasit', '#5a5254', '#322b2e', 'rgba(230,200,170,0.28)'), 1.0);
    const lamba = hale('#FFAE5E', 0.8, 0.45);
    lamba.position.set(-0.62, 0.92, -1.42);
    g.add(lamba);
    const dolap = gardirop('cam');
    dolap.position.set(DOLAP_X + 0.06, 0, -1.12);
    g.add(dolap);
    return {
      g,
      dolap,
      isik: [
        { renk: '#FFB15E', g: 2.6, x: -0.7, y: 1.9, z: -0.95, mesafe: 3.2 },
        { renk: '#FFD9A6', g: 0, x: DOLAP_X, y: 1.9, z: -0.55, mesafe: 2.4, bagli: 'dolap' },
        { renk: '#B9A2FF', g: 1.0, x: 0.75, y: 1.8, z: -1.0, mesafe: 2.6 },
      ],
      vakitIsik: 2,
      guncelle(t) {
        const n = Math.sin(t * 13) > 0.995 ? 0.55 : 0.95 + 0.05 * Math.sin(t * 3); // ara sıra neon kırpışması
        yazi.material.opacity = n;
        yaziHale.material.opacity = 0.3 * n;
        lamba.material.opacity = 0.44 + 0.02 * Math.sin(t * 1.3);
      },
      zemin: '#0d0b0c',
    };
  }

  // ---------- açık hava: ufuk göz hizasında (1.15 m), zemin levhaya eriyerek karışır ----------
  const UFUK = 1.15;
  const DIS = { X: -9, W: 18, H: 9, z: -9 };
  function bulutSeridi(y, n, a0, a1, renkler, guc = 0.3) {
    for (let i = 0; i < n; i++) {
      const x = arasi(-9, 9), yy = arasi(a0, a1), r = arasi(0.6, 2.2);
      for (let k = 0; k < 7; k++) y.leke(y.g, x + arasi(-r, r), yy + arasi(-0.12, 0.12), r * arasi(0.3, 0.8), renkler[Math.floor(rnd() * renkler.length)], guc * arasi(0.3, 1), 0.16);
    }
  }
  // ---------- TERAS ----------
  function teras() {
    const g = new THREE.Group();
    levhaKur(g, 'teras', { ...DIS, vakitli: true, asagi: 3 }, (y, v) => {
      y.kut(-9, 0, 18, 9, VAKIT[v].siluet[1]);
      sehirBoya(y, -9, 0, 18, 9, v, 0.27, 4.2);
      y.isik(0, UFUK, 7, VAKIT[v].gok[3], v === 'gece' ? 0.22 : 0.3, 0.25);
      y.yumusat(0.5);
    }, { kaplama: tahtaDoku('tik', '#5f4532', '#80604a'), olcek: 1.4, olcekZ: 2.6, temel: '#4f4650', havuz: '#FFC48C', havuzGuc: 0.8, hr: 1.5, yansima: 0.55, pus: 3, uzak: 60, boy: [12, -2.2, 4.6], orta: 0 });
    const metal = mat({ color: '#17171b', metalness: 0.7, roughness: 0.4 });
    kutu(12, 1.0, 0.012, new THREE.MeshBasicMaterial({ color: '#8fa0c0', transparent: true, opacity: 0.07, depthWrite: false }), 0, 0.55, -2.1, g);
    kutu(12, 0.035, 0.05, metal, 0, 1.06, -2.1, g);
    kutu(12, 0.07, 0.08, metal, 0, 0.035, -2.1, g);
    for (const x of [-3.3, -1.65, 0, 1.65, 3.3]) kutu(0.03, 1.02, 0.03, metal, x, 0.53, -2.1, g);
    const zincirler = [
      ampulZinciri(new THREE.Vector3(-2.6, 2.75, -2.0), new THREE.Vector3(2.4, 2.7, -2.0), 0.36, 0.27, '#FFC98A', g),
      ampulZinciri(new THREE.Vector3(-3, 3.2, -1.2), new THREE.Vector3(3, 2.75, -1.6), 0.3, 0.3, '#FFD29A', g),
    ];
    // iki yanda zeytin saksıları (tek levha, saydam) ve yerde fenerler
    const yan = (x, z, boy, ayna) => {
      const t = levhaCizKucuk('zeytin', 1.3, 2.2, (y) => {
        y.bitki(0, 0.62, 1.45, 0.52, '#1c2a22', '#8f9f72', 260, 0.13);
        y.yatay(-0.2, 0, 0.4, 0.64, [[0, '#17120f'], [0.35, '#8a7363'], [1, '#1d1613']]);
        y.isik(ayna ? 0.1 : -0.1, 0.4, 0.6, '#FFB266', 0.0);
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3 * boy, 2.2 * boy), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, color: '#b9a79c', toneMapped: false }));
      m.position.set(x, 1.1 * boy, z);
      if (ayna) m.scale.x = -1;
      g.add(m);
    };
    yan(-0.98, -1.7, 0.86, false);
    yan(1.08, -1.75, 0.98, true);
    const fenerler = [];
    for (const [x, z, h] of [[-0.62, -1.35, 0.34], [-0.44, -1.5, 0.22], [0.68, -1.4, 0.28]]) {
      const f = new THREE.Group();
      f.position.set(x, 0, z);
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kutu(0.012, h, 0.012, metal, dx * 0.07, h / 2, dz * 0.07, f);
      kutu(0.16, 0.015, 0.16, metal, 0, h, 0, f);
      kutu(0.16, 0.015, 0.16, metal, 0, 0.008, 0, f);
      const mum = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, h * 0.4, 12), parla('#FFCF96', 0.8));
      mum.position.y = h * 0.2 + 0.01;
      f.add(mum);
      const alev = hale('#FFB45E', 0.5, 0.8);
      alev.position.y = h * 0.52;
      f.add(alev);
      fenerler.push(alev);
      g.add(f);
      const yer = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: haleDoku, color: '#FF9A48', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      yer.rotation.x = -Math.PI / 2;
      yer.position.set(x, 0.006, z);
      yer.renderOrder = -4;
      g.add(yer);
    }
    return {
      g,
      dolap: null,
      isik: [
        { renk: '#FFC98A', g: 2.0, x: 0.2, y: 2.4, z: -1.2, mesafe: 3.5 },
        { renk: '#FFB45E', g: 1.2, x: -0.7, y: 0.5, z: -1.0, mesafe: 2 },
        { renk: '#B9A2FF', g: 1.2, x: 0.9, y: 1.6, z: -1.1, mesafe: 2.6 },
      ],
      vakitIsik: 2,
      guncelle(t) {
        zincirler.forEach((z) => zincirTitret(z, t));
        fenerler.forEach((f, i) => {
          const s = 0.42 + 0.04 * Math.sin(t * 9 + i * 3) + 0.025 * Math.sin(t * 23 + i);
          f.scale.set(s, s * 1.1, 1);
        });
      },
      zemin: '#07091a',
    };
  }

  // ---------- SAHNE (dans): sisli ışık duvarı, cilalı zeminde yansıma ----------
  function dansSahnesi() {
    const g = new THREE.Group();
    const ayna = new THREE.Group(); // cilalı zeminin altındaki yansıma
    ayna.scale.y = -1;
    g.add(ayna);
    const zemin = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshBasicMaterial({ map: tuval('sahnezemin', 512, 512, (c, w) => {
      const r = c.createRadialGradient(w / 2, w * 0.6, 0, w / 2, w * 0.6, w * 0.5);
      r.addColorStop(0, 'rgba(84,58,82,0.66)');
      r.addColorStop(0.25, 'rgba(40,26,46,0.66)');
      r.addColorStop(1, 'rgba(9,6,14,0.74)');
      c.fillStyle = r;
      c.fillRect(0, 0, w, w);
      c.fillStyle = 'rgba(0,0,0,0.25)';
      for (let i = 0; i < 14; i++) c.fillRect((i * w) / 14, 0, 1, w);
    }), transparent: true, toneMapped: false, depthWrite: false }));
    zemin.rotation.x = -Math.PI / 2;
    zemin.position.set(0, 0, 1.0);
    zemin.renderOrder = -3;
    g.add(zemin);
    const halkaDoku = tuval('halka2', 256, 256, (c, w) => {
      const r = c.createRadialGradient(w / 2, w / 2, w * 0.3, w / 2, w / 2, w / 2);
      for (const [k, a] of [[0, 0], [0.55, 0.12], [0.74, 0.85], [0.78, 0.85], [0.86, 0.2], [1, 0]]) r.addColorStop(k, `rgba(255,255,255,${a})`);
      c.fillStyle = r;
      c.fillRect(0, 0, w, w);
    });
    const halka = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ map: halkaDoku, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: '#ff9a6c' }));
    halka.rotation.x = -Math.PI / 2;
    halka.position.y = 0.008;
    halka.renderOrder = -2;
    g.add(halka);
    // arkada sis ve kadife karanlık
    const fon = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), new THREE.MeshBasicMaterial({ toneMapped: false, map: tuval('sahnefon', 512, 256, (c, w, h) => {
      const q = c.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#040309');
      q.addColorStop(0.55, '#130b1e');
      q.addColorStop(0.86, '#2c1730');
      q.addColorStop(1, '#120b1a');
      c.fillStyle = q;
      c.fillRect(0, 0, w, h);
      for (const [x, y, r, k] of [[0.5, 0.75, 0.34, 'rgba(255,140,120,0.35)'], [0.3, 0.6, 0.3, 'rgba(160,110,255,0.25)'], [0.7, 0.6, 0.3, 'rgba(255,110,170,0.22)']]) {
        const e = c.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w);
        e.addColorStop(0, k);
        e.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = e;
        c.fillRect(0, 0, w, h);
      }
    }) }));
    fon.position.set(0, 2.5, -2.9);
    g.add(fon);
    const fonA = fon.clone();
    ayna.add(fonA);
    fonA.material = fon.material.clone();
    fonA.material.side = THREE.DoubleSide;
    // ışık çubukları: ince çekirdek + yumuşak hâle tek dokuda
    const n = 19;
    const cubukDoku = tuval('cubuk', 128, 256, (c, w, h) => {
      const im = c.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const dx = Math.abs(x + 0.5 - w / 2) / (w / 2), uc = Math.min(1, Math.min(y, h - 1 - y) / 26), e = uc * uc * (3 - 2 * uc);
          const v = (Math.max(0, 1 - dx / 0.075) > 0 ? 1 : 0) * Math.min(1, (0.09 - dx) * 60) + 0.42 * Math.exp(-dx * dx * 22) * Math.pow(1 - dx, 1.5);
          const i = (y * w + x) * 4, q = Math.min(255, 255 * v * e);
          im.data[i] = im.data[i + 1] = im.data[i + 2] = q;
          im.data[i + 3] = 255;
        }
      c.putImageData(im, 0, 0);
    });
    const cm = new THREE.MeshBasicMaterial({ map: cubukDoku, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const cubuk = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.62, 3.1), cm, n);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1) - 0.5;
      m4.makeTranslation(u * 7.4, 1.72, -2.7 + Math.abs(u) * 1.2);
      cubuk.setMatrixAt(i, m4);
      cubuk.setColorAt(i, new THREE.Color('#000'));
    }
    cubuk.renderOrder = -5;
    g.add(cubuk);
    const cubukA = new THREE.InstancedMesh(cubuk.geometry, cm, n);
    cubukA.instanceMatrix = cubuk.instanceMatrix;
    cubukA.instanceColor = cubuk.instanceColor;
    cubukA.renderOrder = -5;
    ayna.add(cubukA);
    // tavan kafesi ve spot huzmeleri
    const kafes = mat({ color: '#2a2a30', metalness: 0.8, roughness: 0.3 });
    for (const y of [3.0, 3.16]) kutu(8, 0.03, 0.03, kafes, 0, y, -1.4, g);
    for (let x = -4; x < 4; x += 0.32) (kutu(0.36, 0.014, 0.014, kafes, x, 3.08, -1.4, g).rotation.z = (Math.round(x / 0.32) % 2 ? 1 : -1) * 0.45);
    const huzmeDoku = tuval('huzme2', 128, 256, (c, w, h) => {
      const im = c.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const t = y / h, yari = 0.05 + 0.42 * t, d = Math.abs((x + 0.5) / w - 0.5) / yari, i = (y * w + x) * 4;
          const v = 255 * Math.exp(-d * d * 3.2) * Math.max(0, 1 - d * 0.8) * Math.pow(1 - t, 1.1) * Math.min(1, t * 14);
          im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
          im.data[i + 3] = 255;
        }
      c.putImageData(im, 0, 0);
    });
    const huzmeler = [];
    const renkler = ['#FF9A4D', '#FF5FA8', '#9B7BFF', '#FFC27A'];
    [-1.7, -0.6, 0.6, 1.7].forEach((x, i) => {
      const pv = new THREE.Group();
      pv.position.set(x, 3.0, -1.4);
      const h = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 3.5), new THREE.MeshBasicMaterial({ map: huzmeDoku, color: renkler[i], transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      h.position.y = -1.72;
      pv.add(h);
      const bas = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 12), kafes);
      pv.add(bas);
      const p = hale(renkler[i], 0.5, 0.8);
      p.position.y = -0.08;
      pv.add(p);
      g.add(pv);
      huzmeler.push({ pv, koni: h, faz: i * 1.3 });
    });
    const renk = new THREE.Color();
    const PAL = [new THREE.Color('#F2A65A'), new THREE.Color('#E879A6'), new THREE.Color('#9B7BFF')];
    return {
      g,
      dolap: null,
      isik: [
        { renk: '#FF8A6C', g: 2.0, x: -1.1, y: 2.2, z: -0.9, mesafe: 4 },
        { renk: '#9B7BFF', g: 2.4, x: 1.1, y: 2.2, z: -0.9, mesafe: 4 },
        { renk: '#FFC27A', g: 0.6, x: 0, y: 0.3, z: 0.8, mesafe: 2.5 },
      ],
      guncelle(t, dt, ctx) {
        const hiz = ctx.dans ? 1 : 0.35;
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1);
          const dalga = 0.5 + 0.5 * Math.sin(t * 2.2 * hiz + u * 9);
          const nabiz = ctx.dans ? 0.75 + 0.25 * Math.sin(t * 5) : 0.75;
          // uygulamanın renkleri arasında gezinir: turuncu → pembe → mor
          const k = 0.5 + 0.5 * Math.sin(u * 4 + t * 0.4 * hiz);
          renk.copy(k < 0.5 ? PAL[0] : PAL[1]).lerp(k < 0.5 ? PAL[1] : PAL[2], k < 0.5 ? k * 2 : k * 2 - 1);
          renk.multiplyScalar(0.16 + 0.8 * dalga * dalga * nabiz);
          cubuk.setColorAt(i, renk);
        }
        cubuk.instanceColor.needsUpdate = true;
        for (const h of huzmeler) {
          h.pv.rotation.z = Math.sin(t * 0.9 * (0.6 + hiz) + h.faz) * 0.38;
          h.koni.material.opacity = ctx.dans ? 0.42 + 0.12 * Math.sin(t * 5 + h.faz) : 0.34;
        }
        halka.material.opacity = 0.5 + 0.18 * Math.sin(t * (ctx.dans ? 5 : 1.5));
      },
      zemin: '#050407',
    };
  }

  // ---------- SAHİL: gün batımı, canlı deniz, ıslak kum ----------
  const kumDoku = () =>
    tuval('kum', 512, 512, (g, w) => {
      g.fillStyle = '#a5805f';
      g.fillRect(0, 0, w, w);
      for (let i = 0; i < 22000; i++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(255,226,186,0.16)' : 'rgba(60,30,18,0.16)';
        g.fillRect(rnd() * w, rnd() * w, 1.6, 1.6);
      }
      for (let i = 0; i < 90; i++) {
        const x = rnd() * w, y = rnd() * w, r = 12 + rnd() * 34;
        for (const [ox, oy] of [-w, 0, w].flatMap((q) => [[q, -w], [q, 0], [q, w]])) {
          const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
          q.addColorStop(0, i % 2 ? 'rgba(50,24,14,0.2)' : 'rgba(255,222,180,0.16)');
          q.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = q;
          g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r);
        }
      }
    }, { tekrar: [1, 1] });
  const duzDoku = () => tuval('duz', 4, 4, (g) => ((g.fillStyle = '#7f7f7f'), g.fillRect(0, 0, 4, 4)), { tekrar: [1, 1] });
  function sahil() {
    const g = new THREE.Group();
    const L = { ...DIS };
    const gx = 1.02; // güneş başın sağında kalır
    const kayit = levhaKur(g, 'sahil', L, (y) => {
      y.dikey(-9, UFUK, 18, 8, [[0, '#ffc178'], [0.06, '#ff9d62'], [0.17, '#ee7565'], [0.33, '#b75c80'], [0.55, '#6d4f8c'], [1, '#2b2f66']]);
      y.isik(gx, UFUK + 0.35, 4.6, '#FFB35E', 0.5, 0.7);
      bulutSeridi(y, 20, 2.3, 7.4, ['#ff9a7c', '#ffc59a', '#8a4f7c', '#d9688a'], 0.34);
      bulutSeridi(y, 12, 1.5, 2.8, ['#ffd49a', '#e0685e'], 0.3);
      y.isik(gx, UFUK + 0.42, 1.5, '#FFE0A0', 0.75);
      y.benek(gx, UFUK + 0.42, 0.21, '#FFF6DC', 1);
      // uzak burunlar
      for (const [x0, w, h, r] of [[-9, 8.1, 0.62, '#a9627a'], [-9, 6.9, 0.42, '#6f4468'], [2.6, 7, 0.5, '#9d5d74']]) {
        y.g.fillStyle = r;
        y.g.beginPath();
        y.g.moveTo(x0, UFUK - 0.02);
        for (let i = 0; i <= 40; i++) {
          const t = i / 40;
          y.g.lineTo(x0 + w * t, UFUK + h * Math.sin(Math.PI * Math.min(1, x0 < 0 ? 0.35 + t * 0.65 : t * 0.7)) * (0.8 + 0.2 * Math.sin(t * 9 + w)) + 0.02 * Math.sin(t * 40));
        }
        y.g.lineTo(x0 + w, UFUK - 0.02);
        y.g.fill();
      }
      y.dikey(-9, 0, 18, UFUK, [[0, '#7a4a6a'], [0.8, '#c9706c'], [1, '#f0a070']]);
      y.isik(gx, UFUK, 2.2, '#FFC477', 0.5, 0.12);
      y.yumusat(0.6);
    }, { kaplama: kumDoku(), olcek: 1.3, temel: '#8a6a78', havuz: '#FFB987', havuzGuc: 0.55, hr: 2.2, yansima: 0.3, pus: 4, boy: [18, -4.5, 4.6], orta: 0 });
    // ıslak kum kuşağı ve deniz aynı gölgelendirici: dalga normali + köpük çizgisi
    const deniz = parlakZemin({ ...L, levha: kayit.m.map, kaplama: duzDoku(), olcek: 1, temel: '#1f2b46', havuz: '#FFD9BC', havuzGuc: 0.75, hz: -40, hr: 1, yansima: 1.15, pus: 0.8, dalga: 0.05, kenar: -1.55, boy: [20, -9, -0.9], orta: 0, y: 0.004 });
    g.add(deniz);
    const islak = new THREE.Mesh(new THREE.PlaneGeometry(18, 1.5), new THREE.MeshBasicMaterial({ map: tuval('islak', 8, 64, (c, w, h) => {
      const q = c.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, 'rgba(70,34,40,0.75)');
      q.addColorStop(0.6, 'rgba(80,40,42,0.5)');
      q.addColorStop(1, 'rgba(80,40,42,0)');
      c.fillStyle = q;
      c.fillRect(0, 0, w, h);
    }), transparent: true, depthWrite: false, toneMapped: false }));
    islak.rotation.x = -Math.PI / 2;
    islak.position.set(0, 0.003, -0.95);
    islak.renderOrder = -7 + 1.5;
    deniz.renderOrder = -5;
    g.add(islak);
    return {
      g, dolap: null, zemin: '#5a3550',
      isik: [{ renk: '#FFA45C', g: 3.0, x: 0.95, y: 1.6, z: -1.1, mesafe: 3.4 }, { renk: '#FF8F7A', g: 1.8, x: -0.95, y: 1.5, z: -1.0, mesafe: 3 }, { renk: '#FFB070', g: 0.8, x: 0.5, y: 0.3, z: -0.9, mesafe: 2 }],
      guncelle(t) {
        deniz.userData.u.uT.value = t;
      },
    };
  }

  // ---------- KAFE: sıcak ışıklı köşe, camın ardında akşam sokağı ----------
  function kafe() {
    const g = new THREE.Group();
    levhaKur(g, 'kafe', { X: -3.6, W: 7.2, H: 3.6, z: -2.0 }, (y) => {
      const c = y.g;
      y.kut(-4, 0, 9, 4, '#3f5a4d');
      for (let i = 0; i < 160; i++) y.leke(c, arasi(-3.6, 3.6), arasi(0, 3.6), arasi(0.2, 0.7), rnd() > 0.5 ? '#54705f' : '#2c4339', 0.14);
      // alt lambri: dikey ahşap çıtalar
      for (let x = -3.6; x < 3.6; x += 0.075) y.yatay(x, 0, 0.073, 1.02, [[0, '#2a160c'], [0.25, karis('#7a4c2e', '#8f5d3a', rnd())], [0.8, '#66402a'], [1, '#241209']]);
      y.dikey(-3.6, 1.0, 7.2, 0.05, [[0, '#3c2314'], [1, '#b98555']]);
      // büyük pencere (sol) : sokak ışıkları
      const X = -1.95, W = 1.75, A = 1.05, HH = 1.75;
      c.save();
      c.beginPath();
      c.rect(X, A, W, HH);
      c.clip();
      sehirBoya(y, X, A, W, HH, 'aksam', 0.55, 2);
      for (let i = 0; i < 34; i++) {
        const r = arasi(0.03, 0.09), rk = ['#FFC073', '#FF8A5A', '#FFE0A8', '#8FB6D9'][i % 4], a = arasi(0.14, 0.4);
        c.globalCompositeOperation = 'lighter';
        y.benek(X + rnd() * W, A + rnd() * 0.95, r, rk, a);
      }
      c.restore();
      // raflar (sağ): fincanlar, kavanozlar, küçük bitkiler
      for (const h of [1.38, 1.78, 2.18]) {
        y.golge(1.35, h - 0.06, 1.0, 0.5, 0.1);
        for (let x = 0.42; x < 2.5; ) {
          const t = rnd(), w = arasi(0.07, 0.12), hh = arasi(0.08, 0.24);
          if (t < 0.5) {
            const k = ['#e9dcc6', '#c9866a', '#8fa39a', '#d9b88a'][Math.floor(rnd() * 4)];
            y.yatay(x, h + 0.02, w, hh * 0.6, [[0, karis(k, '#1a100a', 0.55)], [0.35, k], [1, karis(k, '#1a100a', 0.65)]]);
          } else if (t < 0.75) {
            y.yatay(x, h + 0.02, w * 0.9, hh, [[0, 'rgba(220,200,160,0.25)'], [0.3, 'rgba(255,240,210,0.55)'], [1, 'rgba(80,50,30,0.5)']]);
            y.kut(x + 0.005, h + 0.02, w * 0.9 - 0.01, hh * 0.6, ['#6b3f22', '#b98a4a', '#3d2415'][Math.floor(rnd() * 3)]);
            y.kut(x, h + 0.02 + hh, w * 0.9, 0.02, '#c9a063');
          } else {
            y.yatay(x, h + 0.02, w, 0.08, [[0, '#5a3322'], [0.4, '#c98a66'], [1, '#4a281a']]);
            y.bitki(x + w / 2, h + 0.08, 0.2, 0.13, '#1c3324', '#87a866', 26, 0.07);
          }
          x += w + arasi(0.02, 0.09);
        }
        y.dikey(0.36, h - 0.015, 2.3, 0.035, [[0, '#2c180d'], [1, '#c08a58']]);
      }
      // sarkıt lambalar: duvarda ışık halkaları
      y.g.save();
      c.beginPath();
      c.rect(-4, -0.1, 9, 4);
      c.rect(X + W, A, -W, HH);
      c.clip('evenodd');
      y.carp('#8a766a', [[-0.15, 1.9, 1.3, '#FFB870', 0.7], [1.35, 1.95, 1.3, '#FFB46A', 0.9], [-2.6, 1.8, 1.2, '#FFB46A', 0.6], [1.4, 0.8, 1.2, '#FFA45C', 0.7], [-0.6, 0.7, 1.4, '#FFA45C', 0.5]]);
      y.g.restore();
      for (let i = 0; i <= 2; i++) y.kut(X + (W * i) / 2 - 0.022, A, 0.044, HH, '#1f1510');
      y.kut(X - 0.03, A + 1.22, W + 0.06, 0.04, '#1f1510');
      y.kut(X - 0.05, A + HH, W + 0.1, 0.06, '#1f1510');
      y.dikey(X - 0.08, A - 0.05, W + 0.16, 0.06, [[0, '#2a170d'], [1, '#a8764a']]);
      // arkada masa ve sandalye silueti, mumlu
      for (const mx of [-0.72, 0.92]) {
        y.golge(mx, 0.03, 0.6, 0.6, 0.2);
        y.yatay(mx - 0.02, 0.03, 0.04, 0.7, [[0, '#0e0a08'], [0.5, '#4a3a30'], [1, '#0e0a08']]);
        y.dikey(mx - 0.34, 0.72, 0.68, 0.035, [[0, '#4a2c1a'], [1, '#d09a66']]);
        y.kut(mx - 0.18, 0, 0.36, 0.03, '#120c09');
        y.yatay(mx + 0.06, 0.755, 0.1, 0.075, [[0, '#b7a58d'], [0.35, '#fff4e0'], [1, '#a08a70']]);
        y.isik(mx - 0.1, 0.84, 0.32, '#FFAE55', 0.65);
        y.benek(mx - 0.1, 0.82, 0.02, '#FFE9B8', 1);
      }
      y.dikey(-4, 0, 9, 0.4, [[0, 'rgba(10,5,3,0.6)'], [1, 'rgba(10,5,3,0)']]);
      y.dikey(-4, 2.7, 9, 0.9, [[0, 'rgba(8,6,5,0)'], [1, 'rgba(8,6,5,0.65)']]);
      y.yumusat(0.55);
    }, { kaplama: tahtaDoku('kafe', '#5b3d28', '#7d5839'), olcek: 1.4, olcekZ: 2.6, temel: '#6a5a50', havuz: '#FFC890', havuzGuc: 0.85, hr: 1.4, yansima: 0.3, pus: 2.2, orta: 0 });
    const haleler = [];
    for (const [x, h, z] of [[-0.56, 2.2, -1.3], [0.6, 2.32, -1.45], [-1.7, 2.35, -1.4], [1.6, 2.2, -1.3]]) {
      const kablo = kutu(0.006, 3.6 - h, 0.006, mat({ color: '#0d0907' }), x, h + (3.6 - h) / 2, z, g);
      void kablo;
      const ab = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 10, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b4783c', metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide, emissive: '#5a2a0c', emissiveIntensity: 0.6 }));
      ab.position.set(x, h - 0.02, z);
      g.add(ab);
      const am = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), parla('#FFD9A0', 1.5));
      am.position.set(x, h - 0.02, z);
      g.add(am);
      const s = hale('#FFB45E', 0.85, 0.5);
      s.position.set(x, h - 0.05, z + 0.02);
      g.add(s);
      haleler.push(s);
    }
    return {
      g, dolap: null, zemin: '#150d09',
      isik: [{ renk: '#FFB870', g: 2.8, x: 0.7, y: 2.0, z: -1.0, mesafe: 3.2 }, { renk: '#FFB060', g: 2.0, x: -0.8, y: 1.9, z: -1.0, mesafe: 3 }, { renk: '#FFC58A', g: 0.6, x: 0, y: 0.5, z: -1.0, mesafe: 2 }],
      guncelle(t) {
        haleler.forEach((h, i) => (h.material.opacity = 0.48 + 0.02 * Math.sin(t * 1.4 + i * 2)));
      },
    };
  }

  // ---------- KARLI SOKAK: gece, vitrin ışıkları, yağan kar ----------
  function karliSokak() {
    const g = new THREE.Group();
    levhaKur(g, 'kar', DIS, (y) => {
      const c = y.g;
      y.dikey(-9, 0, 18, 9, [[0, '#5a5f8c'], [0.13, '#8b7f9c'], [0.2, '#6a6c98'], [0.42, '#34406f'], [1, '#121a3d']]);
      y.isik(0, UFUK + 0.2, 3.4, '#FFC48A', 0.42, 0.7);
      bulutSeridi(y, 10, 4, 8, ['#4a5688', '#2a3462'], 0.3);
      y.dikey(-9, 0, 18, UFUK, [[0, '#7d84b0'], [1, '#c9b0b4']]); // karlı yol
      y.isik(0, 1.0, 2.4, '#FFC890', 0.4, 0.35);
      // iki yanda perspektifle uzaklaşan evler: kaçış noktası ortada
      const kac = [0.12, UFUK];
      for (const yon of [-1, 1])
        for (let i = 5; i >= 0; i--) {
          const d0 = [0.62, 0.95, 1.45, 2.25, 3.5, 5.6, 9.5][i], d1 = [0.62, 0.95, 1.45, 2.25, 3.5, 5.6, 9.5][i + 1], ort = (d0 + d1) / 2;
          void ort;
          const kat = arasi(1.5, 2.0), R = karis(['#7a4a44', '#8a6a52', '#52607a', '#7d5560', '#5f6f68', '#80604c'][(i * 2 + (yon > 0 ? 1 : 0)) % 6], '#20264a', 0.42 - i * 0.02), sis = Math.max(0, 0.6 - i * 0.16);
          const X = (d) => kac[0] + yon * d, U = (d, k) => kac[1] + d * k, renk = karis(R, '#a08aa0', sis);
          const dort = (a, b, k0, k1, r) => {
            c.fillStyle = r;
            c.beginPath();
            c.moveTo(X(a), U(a, k0));
            c.lineTo(X(b), U(b, k0));
            c.lineTo(X(b), U(b, k1));
            c.lineTo(X(a), U(a, k1));
            c.fill();
          };
          dort(d0, d1, -0.7, kat, renk);
          dort(d0, d1, kat, kat + 0.09, karis('#e9eefc', '#8f94c0', 0.35 + sis * 0.4)); // çatıda kar
          const w = d1 - d0;
          for (let k = 0; k < 4; k++)
            for (let q = 0; q < 3; q++) {
              const a = d0 + w * (0.12 + q * 0.29), b = a + w * 0.17, k0 = 0.28 + k * 0.4;
              if (k0 + 0.26 > kat) continue;
              const yanik = rnd() < 0.55;
              dort(a - w * 0.015, b + w * 0.015, k0 - 0.03, k0 + 0.27, karis(renk, '#0c1030', 0.4));
              dort(a, b, k0, k0 + 0.24, yanik ? karis('#FFC878', '#FF9A4A', rnd()) : '#2b345c');
              if (yanik) y.isik(X((a + b) / 2), U(a, k0 + 0.12), w * 0.3, '#FFB25E', 0.3);
              dort(a - w * 0.02, b + w * 0.02, k0 - 0.055, k0 - 0.02, '#cfd8f2');
            }
          // vitrin ve tente
          dort(d0 + w * 0.08, d0 + w * 0.9, -0.5, 0.05, karis('#FFC677', '#d98a4a', rnd()));
          for (const q of [0.08, 0.35, 0.62, 0.88]) dort(d0 + w * q, d0 + w * (q + 0.025), -0.6, 0.06, '#241a22');
          dort(d0 + w * 0.05, d0 + w * 0.94, 0.05, 0.17, ['#7c2f3c', '#2f5a52', '#8a5a2c'][i % 3]);
          dort(d0 + w * 0.05, d0 + w * 0.94, 0.15, 0.19, '#dfe6fa');
          y.isik(X(d0 + w * 0.5), U(d0 + w * 0.5, -0.25), w * 0.9, '#FFAE5E', 0.5);
        }
      // sokağın üstünde ışık dizileri
      for (const [k, d] of [[1.05, 1.0], [1.05, 1.9], [1.0, 3.2]])
        for (let i = 0; i <= 26; i++) {
          const t = i / 26, x = kac[0] - d + 2 * d * t, yy = kac[1] + d * k - 4 * t * (1 - t) * d * 0.22;
          y.isik(x, yy, 0.09 * d, '#FFC069', 0.6);
          y.benek(x, yy, 0.014 * d, '#FFF0CC', 1);
        }
      y.yumusat(0.5);
    }, { kaplama: tuval('karzemin', 512, 512, (c, w) => {
      c.fillStyle = '#c9cfe6';
      c.fillRect(0, 0, w, w);
      for (let i = 0; i < 160; i++) {
        const x = rnd() * w, yy = rnd() * w, r = 14 + rnd() * 46;
        for (const [ox, oy] of [-w, 0, w].flatMap((q) => [[q, -w], [q, 0], [q, w]])) {
          const q = c.createRadialGradient(x + ox, yy + oy, 0, x + ox, yy + oy, r);
          q.addColorStop(0, i % 2 ? 'rgba(130,140,190,0.22)' : 'rgba(255,255,255,0.3)');
          q.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = q;
          c.fillRect(x + ox - r, yy + oy - r, 2 * r, 2 * r);
        }
      }
      for (let i = 0; i < 5000; i++) {
        c.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.4)' : 'rgba(120,130,180,0.2)';
        c.fillRect(rnd() * w, rnd() * w, 1.5, 1.5);
      }
    }, { tekrar: [1, 1] }), olcek: 2.2, temel: '#5d6494', havuz: '#FFC99A', havuzGuc: 0.5, hr: 1.7, yansima: 0.0, pus: 5, uzak: 9, boy: [18, -9, 4.6], orta: 0 });
    // sokak lambası
    const demir = mat({ color: '#15171f', metalness: 0.6, roughness: 0.5 });
    const lambalar = [];
    for (const [x, z] of [[-1.05, -2.2], [1.7, -3.6]]) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.035, 2.35, 10), demir);
      d.position.set(x, 1.17, z);
      g.add(d);
      kutu(0.2, 0.03, 0.2, demir, x, 2.36, z, g);
      const cam = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 14), parla('#FFD596', 1.05));
      cam.position.set(x, 2.48, z);
      g.add(cam);
      const kep = new THREE.Mesh(new THREE.SphereGeometry(0.128, 20, 8, 0, TAU, 0, 1.0), new THREE.MeshBasicMaterial({ color: '#dfe6fb', toneMapped: false }));
      kep.position.set(x, 2.485, z);
      g.add(kep);
      const taban = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.085, 0.22, 12), demir);
      taban.position.set(x, 0.11, z);
      g.add(taban);
      const yigin = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 8, 0, TAU, 0, 1.2), new THREE.MeshBasicMaterial({ color: '#a7a6cd', toneMapped: false }));
      yigin.scale.y = 0.35;
      yigin.position.set(x, -0.02, z);
      g.add(yigin);
      const h = hale('#FFB65E', 2.2, 0.6);
      h.position.set(x, 2.5, z + 0.1);
      g.add(h);
      lambalar.push(h);
    }
    // yağan kar: tek çizim, konum gölgelendiricide akar
    const N = HAFIF ? 160 : 340, p = new Float32Array(N * 3), b = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      p.set([arasi(-3, 3), rnd() * 4, arasi(-5, 1.4)], i * 3);
      b[i] = arasi(0.5, 1);
    }
    const kg = new THREE.BufferGeometry();
    kg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    kg.setAttribute('b', new THREE.BufferAttribute(b, 1));
    const km = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uB: { value: 1 } }, vertexShader: 'attribute float b;uniform float uT,uB;varying float vA;void main(){vec3 p=position;p.y=mod(p.y-uT*(.28+.22*b),4.);p.x+=sin(uT*.6*b+position.z*7.)*.16;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(26.,uB*b*.034/-m.z);vA=(.45+.5*b)*smoothstep(0.,.3,p.y);}', fragmentShader: 'varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.98,.96,vA*smoothstep(1.,.25,d));}' });
    const kar = new THREE.Points(kg, km);
    kar.frustumCulled = false;
    const olcu = new THREE.Vector2();
    g.add(kar);
    const AZ = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    return {
      g, dolap: null, zemin: '#1a2148',
      isik: [{ renk: '#FFB868', g: 3.0, x: -0.95, y: 2.0, z: -1.1, mesafe: 3.4 }, { renk: '#8FA8FF', g: 2.6, x: 0.95, y: 1.6, z: -1.0, mesafe: 3 }, { renk: '#FFC58A', g: 0.6, x: 0, y: 0.4, z: -1, mesafe: 2 }],
      guncelle(t) {
        km.uniforms.uT.value = AZ ? 3 : t;
        km.uniforms.uB.value = renderer.getDrawingBufferSize(olcu).y * 2;
        lambalar.forEach((h, i) => (h.material.opacity = 0.58 + 0.02 * Math.sin(t * 1.1 + i)));
      },
    };
  }

  // ---------- ÇİÇEK BAHÇESİ: ikindi güneşi, gül kemeri, iki yanda çiçek kümeleri ----------
  function bahce() {
    const g = new THREE.Group();
    const CICEK = ['#f6b7c6', '#fbe3e4', '#ea7f9d', '#fff3e2', '#d9a2dc', '#ffcf9a'];
    const gul = (y, x, yy, r, k) => {
      y.benek(x, yy, r, karis(k, '#7a2a48', 0.35), 1);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, q = r * 0.62 * Math.sqrt(1 - i / 11);
        y.benek(x + Math.cos(a) * q * 0.7, yy + Math.sin(a) * q * 0.7, r * (0.55 - i * 0.035), karis(k, i % 2 ? '#ffffff' : '#b84a6e', i % 2 ? 0.28 : 0.16), 0.85);
      }
    };
    const cimBoya = (c, w) => {
      c.fillStyle = '#7d8a5a';
      c.fillRect(0, 0, w, w);
      for (let i = 0; i < 9000; i++) {
        c.strokeStyle = rnd() > 0.5 ? 'rgba(190,205,120,0.35)' : 'rgba(40,62,26,0.35)';
        c.lineWidth = 1.6;
        const x = rnd() * w, y = rnd() * w;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + arasi(-4, 4), y - arasi(4, 12));
        c.stroke();
      }
    };
    const cim = tuval('cim', 512, 512, cimBoya, { tekrar: [1, 1] });
    const kayit = levhaKur(g, 'bahce', DIS, (y) => {
      const c = y.g;
      y.dikey(-9, 0, 18, 9, [[0, '#6f8a4e'], [0.16, '#d2c98c'], [0.3, '#efcf98'], [0.6, '#c3c7bd'], [1, '#86a9c0']]);
      y.isik(1.5, 3.2, 3.6, '#FFD888', 0.45);
      // uzaktan yakına ağaç kümeleri
      for (const [n, a0, a1, r0, k1, k2, al] of [[90, 1.2, 3.1, 0.9, '#8fa86c', '#c3c684', 0.55], [150, 0.9, 2.3, 0.6, '#4f7344', '#93a95c', 0.6]])
        for (let i = 0; i < n; i++) y.leke(c, arasi(-9, 9), arasi(a0, a1) + Math.abs(rnd() - 0.5), r0 * arasi(0.5, 1.2), karis(k1, k2, rnd()), al);
      for (const yon of [-1, 1])
        for (let i = 0; i < 260; i++) {
          const d = arasi(1.7, 7), x = yon * d, yy = rnd() * (1.6 + d * 0.75);
          y.leke(c, x, yy, arasi(0.25, 0.6), karis('#2f5136', '#8dab5c', Math.pow(rnd(), 1.5)), 0.6);
        }
      for (let i = 0; i < 420; i++) {
        const yon = rnd() > 0.5 ? 1 : -1, d = arasi(1.4, 5);
        y.benek(yon * d, arasi(0.2, 1.4 + d * 0.5), arasi(0.03, 0.1), CICEK[Math.floor(rnd() * 6)], arasi(0.45, 0.95));
      }
      // çim ve yol
      y.dikey(-9, 0, 18, UFUK - 0.02, [[0, '#63803f'], [0.7, '#8fa458'], [1, '#c2bd78']]);
      {
        const q = c.createLinearGradient(0, 0, 0, UFUK);
        q.addColorStop(0, '#a8976f');
        q.addColorStop(0.75, '#b3a674');
        q.addColorStop(1, 'rgba(150,160,90,0.2)');
        c.fillStyle = q;
      }
      c.beginPath();
      c.moveTo(-1.0, 0);
      c.lineTo(1.0, 0);
      c.lineTo(0.05, UFUK - 0.03);
      c.lineTo(-0.05, UFUK - 0.03);
      c.fill();
      // yolun iki yanında ufka inen çiçek tarhları
      for (let i = 0; i < 900; i++) {
        const d = Math.pow(rnd(), 1.6) * 6 + 0.25, k = UFUK - 0.03 - d * 0.62, x = (rnd() > 0.5 ? 1 : -1) * d * arasi(0.85, 1.5);
        if (i % 3) y.leke(c, x, Math.max(0, k) + rnd() * 0.35 * d, 0.1 + 0.12 * d, karis('#34572f', '#8aa552', rnd()), 0.7);
        else y.benek(x, Math.max(0, k) + rnd() * 0.42 * d, 0.02 + 0.035 * d * rnd(), CICEK[i % 6], 0.9);
      }
      for (let i = 0; i < 40; i++) y.isik(arasi(-4, 4), arasi(1.6, 6), arasi(0.12, 0.34), '#FFF0BE', 0.16);
      y.yumusat(0.32);
    }, { kaplama: cim, olcek: 1.6, temel: '#a79c84', havuz: '#FFE0AC', havuzGuc: 0.35, hr: 2, yansima: 0, uzak: 9, boy: [18, -9, 4.6], orta: 0 });
    const yol = parlakZemin({ ...DIS, levha: kayit.m.map, kaplama: tuval('tasyol', 1024, 1024, (c, w) => {
      cimBoya(c, w);
      const n = 5, s = w / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const k = karis('#b9a58c', '#d8c8ae', rnd()), x = i * s + 9, y = j * s + 9, r = s - 18;
        for (const [d, f] of [[4, 'rgba(38,40,20,0.5)'], [0, k]]) {
          c.fillStyle = f;
          c.beginPath();
          c.roundRect ? c.roundRect(x, y + d, r, r, 26) : c.rect(x, y + d, r, r);
          c.fill();
        }
        for (let q = 0; q < 90; q++) {
          c.fillStyle = rnd() > 0.5 ? 'rgba(80,60,44,0.14)' : 'rgba(255,250,232,0.16)';
          c.fillRect(x + 10 + rnd() * (r - 20), y + 10 + rnd() * (r - 20), 2 + rnd() * 8, 2 + rnd() * 5);
        }
      }
    }, { tekrar: [1, 1] }), olcek: 2.6, temel: '#a79c84', havuz: '#FFE0AC', havuzGuc: 0.35, hr: 2, yansima: 0.0, pus: 5, uzak: 9, boy: [2.08, -9, 4.6], orta: 0, y: 0.003 });
    yol.renderOrder = -5;
    g.add(yol);
    // çiçekli kemer (yaprak ve gül dolu ince kafes) ve iki yanda çiçek kümeleri
    const saydam = (t, w, h, x, z, ayna) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false }));
      m.position.set(x, h / 2, z);
      if (ayna) m.scale.x = -1;
      m.renderOrder = -3;
      g.add(m);
    };
    levhaCiz.genislik = HAFIF ? 512 : 1024;
    const kemerT = levhaCiz({ X: -1.5, W: 3, H: 3.2 }, (y) => {
      const nok = [];
      for (let i = 0; i <= 150; i++) {
        const t = i / 150;
        nok.push(t < 0.3 ? [-1.02, (t / 0.3) * 1.75] : t > 0.7 ? [1.02, ((1 - t) / 0.3) * 1.75] : [-1.02 * Math.cos(((t - 0.3) / 0.4) * Math.PI), 1.75 + 0.95 * Math.sin(((t - 0.3) / 0.4) * Math.PI)]);
      }
      for (const [n, k1, k2] of [[900, '#1f3a24', '#3c5f34'], [900, '#3a5e34', '#93ad5e']])
        for (let i = 0; i < n; i++) {
          const [x, yy] = nok[Math.floor(rnd() * 151)], r = 0.2 * Math.sqrt(rnd()), a = rnd() * TAU;
          y.yaprak(x + Math.cos(a) * r, yy + Math.sin(a) * r, arasi(0.06, 0.1), 0.03, rnd() * TAU, karis(k1, k2, rnd()), 'rgba(255,246,190,0.18)');
        }
      for (let i = 0; i < 130; i++) {
        const [x, yy] = nok[Math.floor(rnd() * 151)], r = 0.19 * Math.sqrt(rnd()), a = rnd() * TAU;
        gul(y, x + Math.cos(a) * r, yy + Math.sin(a) * r, arasi(0.022, 0.05), CICEK[Math.floor(rnd() * 4)]);
      }
    });
    levhaCiz.genislik = undefined;
    saydam(kemerT, 3, 3.2, 0, -2.6);
    const kume = levhaCizKucuk('cicek', 1.4, 1.1, (y) => {
      for (let i = 0; i < 520; i++) {
        const x = arasi(-0.6, 0.6), t = i / 420, b = arasi(0.2, 0.75) * (1 - 0.7 * x * x);
        y.yaprak(x, b * rnd() * 0.8, arasi(0.1, 0.24), 0.035, -x * 0.5 + arasi(-0.9, 0.9), karis('#24432a', '#86a354', t * rnd()), 'rgba(255,246,190,0.12)');
      }
      for (let i = 0; i < 95; i++) {
        const x = arasi(-0.58, 0.58), yy = arasi(0.2, 0.92) * (1 - 0.6 * x * x);
        gul(y, x, yy, arasi(0.022, 0.05), CICEK[Math.floor(rnd() * 6)]);
      }
    });
    saydam(kume, 1.4, 1.1, -1.12, -1.7);
    saydam(kume, 1.5, 1.2, 1.2, -1.8, true);
    saydam(kume, 1.4, 1.0, -2.3, -1.3, true);
    saydam(kume, 1.4, 1.0, 2.3, -1.4);
    return {
      g, dolap: null, zemin: '#7f8f62',
      isik: [{ renk: '#FFDFA0', g: 2.6, x: 0.95, y: 2.0, z: -1.1, mesafe: 3.4 }, { renk: '#FFE9C8', g: 1.6, x: -0.95, y: 1.7, z: -1.0, mesafe: 3 }, { renk: '#CFE8A0', g: 0.5, x: 0, y: 0.3, z: -0.8, mesafe: 2 }],
      guncelle() {},
    };
  }

  // ---------- yönetim ----------
  function kur(ad) {
    const anahtar = ad === 'oda' ? 'oda_' + beden : ad;
    if (!sahneler[anahtar]) {
      tohum = 7 + anahtar.length * 31;
      const s = ad === 'oda' ? (beden === 'erkek' ? erkekLoft() : kadinOda()) : ad === 'teras' ? teras() : ad === 'sahne' ? dansSahnesi() : ({ sahil, kafe, kar: karliSokak, bahce }[ad]?.() ?? null);
      if (!s) return null;
      s.g.visible = false;
      kok.add(s.g);
      sahneler[anahtar] = s;
    }
    return sahneler[anahtar];
  }
  let kapak = 0;
  let kapakHedef = 0;
  // Pencere ışığının rengi ve gücü vakitten gelir
  function vakitIsigi(s) {
    if (s?.vakitIsik == null) return;
    const i = s.isik[s.vakitIsik];
    i.g0 ??= i.g;
    i.renk = VAKIT[vakitAd].isik;
    i.g = i.g0 * VAKIT[vakitAd].guc;
  }
  const durum = {
    get vakitAd() {
      return vakitAd;
    },
    vakit(v) {
      if (!VAKITLER.includes(v) || v === vakitAd) return;
            vakitAd = v;
      for (const f of levhalar) f(v);
      for (const x of manzaralar) {
        x.m.map = sehir(x.ad, v, x.ayX);
        x.m.needsUpdate = true;
      }
      vakitIsigi(aktif);
      if (aktif) isikKur(aktif.isik);
    },
    get ad() {
      return aktifAd;
    },
    get dolapVar() {
      return !!aktif?.dolap;
    },
    get kapak() {
      return kapak;
    },
    kok,
    sec(ad, b, gecici = false) {
      if (!MEKANLAR.includes(ad)) ad = 'oda';
      beden = b || beden;
      const s = ad === 'sade' ? null : kur(ad);
      if (aktif) aktif.g.visible = false;
      aktif = s;
      aktifAd = ad;
      if (s) {
        s.g.visible = true;
        vakitIsigi(s);
        isikKur(s.isik);
        renderer.setClearColor(s.zemin, 1);
      } else {
        isikKur([]);
        renderer.setClearColor(0x000000, 0);
      }
      if (!gecici) kapak = kapakHedef = 0;
      if (s?.dolap) kapakAyarla(s.dolap, gecici ? kapak : 0);
    },
    kapakAc(ac) {
      kapakHedef = ac ? 1 : 0;
    },
    // önizleme/portre çekerken arka plan görünmesin
    gizle(g) {
      kok.visible = !g;
      for (const l of isiklar) l.visible = !g;
      if (g) renderer.setClearColor(0x000000, 0);
      else if (aktif) renderer.setClearColor(aktif.zemin, 1);
    },
    guncelle(t, dt, ctx) {
      if (!aktif) return;
      if (aktif.dolap) {
        const hiz = kapakHedef > kapak ? 1 / 1.0 : 1 / 0.7;
        kapak = kapakHedef > kapak ? Math.min(kapakHedef, kapak + dt * hiz) : Math.max(kapakHedef, kapak - dt * hiz);
        kapakAyarla(aktif.dolap, kapak);
      }
      for (const l of isiklar) {
        if (l.userData.bagli === 'dolap') l.intensity = 1.3 * Math.min(1, kapak * 1.3);
        l.position.x = (l.userData.x ?? 0) + kok.position.x; // oda kayarken ışıklar da kaysın
      }
      aktif.guncelle(t, dt, ctx);
    },
  };
  return durum;
}

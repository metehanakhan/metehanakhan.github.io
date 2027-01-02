// Hohla harita: koyu 3D harita, ikinizin avatar iğneleri, aradaki parlayan bağ ve mesafe.
// Uygulama bu sayfayı web'de iframe, Android'de WebView olarak açar; veriler mesajla gelir.
/* global maplibregl */
(function () {
  const STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
  const BEN = '#F2A65A';
  const O = '#E879A6';
  // Altlığın renkleri: uygulama seçili temayı yollar (HaritaDurum.tema); yollamıyorsa (eski sürüm) gece penceresi renkleri
  let tema = { derin: '#0A161B', sis: '#D7E3E5', lamba: '#FFB45E' };
  const KALP = '<svg viewBox="0 0 24 24"><defs><linearGradient id="kalp-renk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFC27A"/><stop offset="1" stop-color="#F07FAE"/></linearGradient></defs><path fill="url(#kalp-renk)" d="M12 20.6C5.8 16 2.6 12.6 2.6 8.8 2.6 6 4.8 3.9 7.4 3.9c1.8 0 3.5 1 4.6 2.7 1.1-1.7 2.8-2.7 4.6-2.7 2.6 0 4.8 2.1 4.8 4.9 0 3.8-3.2 7.2-9.4 11.8z"/></svg>';
  const q = new URLSearchParams(location.search);
  let alt = Number(q.get('alt') || 260); // alttaki kartın yüksekliği (px)
  let ust = Number(q.get('ust') || 110);

  // Güvenlik: sevgilinin yazdığı yer adı, anı fotoğrafı gibi metinler HTML olarak çalışmasın
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"'`]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  // Arka plan resmi yalnızca resim verisi ya da https adresi olabilir (CSS/HTML kaçışı yok)
  const guvenliResim = (u) => (typeof u === 'string' && /^(data:image\/[a-z+.-]+;base64,[A-Za-z0-9+/=\s]+|https:\/\/[^'"()\s<>\\]+)$/i.test(u) ? u : null);

  // Hazır karakter çizimi uygulamanın kendi sabit listesinden gelir; yine de yalnızca betiksiz, olaysız ve dış bağlantısız
  // basit bir SVG kabul edilir (kayıttan ya da başka bir yerden gelen metin HTML olarak çalışamasın)
  const guvenliSvg = (s) =>
    typeof s === 'string' && s.length < 24000 && /^<svg[\s>]/.test(s) && !/<script|<foreignObject|<iframe|<image|\son[a-z]+\s*=|javascript:|(?:xlink:)?href\s*=/i.test(s) ? s : null;
  // Emoji zemini: yalnızca #RRGGBB renkler
  const renk = (c) => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : null);
  /** İğnenin yüzü: karakter, pastel zeminli emoji, portre ya da baş harf */
  function yuzDoldur(yuz, p) {
    const tur = p.ikon && p.ikon.tur;
    const svg = tur === 'karakter' ? guvenliSvg(p.ikon.svg) : null;
    const emoji = tur === 'emoji' && p.ikon.emoji ? String(p.ikon.emoji).slice(0, 16) : null;
    yuz.style.backgroundSize = yuz.style.backgroundPosition = '';
    yuz.classList.toggle('karakter', !!svg);
    yuz.classList.toggle('emoji', !svg && !!emoji);
    if (svg) {
      // Resmî logo resmi: yalnızca bu klasördeki "ad.png" dosyaları (adres kayıttan gelmez, burada kurulur)
      const resim = typeof p.ikon.resim === 'string' && /^[a-z0-9-]{1,40}\.png$/.test(p.ikon.resim) ? p.ikon.resim : '';
      const anahtar = svg + '|' + resim;
      if (yuz.dataset.svg !== anahtar) {
        yuz.innerHTML = svg;
        if (resim) {
          const img = document.createElement('img');
          img.className = 'rozet-resim';
          img.alt = '';
          img.src = './rozet/' + resim;
          yuz.appendChild(img);
        }
      }
      yuz.dataset.svg = anahtar;
      yuz.style.backgroundImage = 'none';
      return;
    }
    delete yuz.dataset.svg;
    if (emoji) {
      const z = p.ikon.zemin || [];
      const ic = renk(z[0]);
      const dis = renk(z[1]);
      yuz.style.backgroundImage = ic && dis ? `radial-gradient(circle at 50% 30%, ${ic}, ${dis})` : '';
      yuz.textContent = emoji;
    } else if (tur !== 'harf' && p.portre) {
      yuz.style.backgroundImage = `url("${p.portre}")`;
      // Yüz iğnenin ortasında: yerini uygulama bulur, yoksa biçemdeki eski yer kalır
      const { boy, sol, ust } = p.portreYer || {};
      if (boy > 1 && boy < 3 && Number.isFinite(sol) && Number.isFinite(ust)) {
        yuz.style.backgroundSize = `${boy * 100}%`;
        yuz.style.backgroundPosition = `${(sol / (1 - boy)) * 100}% ${(ust / (1 - boy)) * 100}%`;
      }
      yuz.textContent = '';
    } else {
      yuz.style.backgroundImage = '';
      yuz.textContent = (p.ad || '?').slice(0, 1).toLocaleUpperCase('tr');
    }
  }

  function post(type, extra) {
    const msg = Object.assign({ source: 'hohla-harita', type }, extra || {});
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg));
    else if (window.parent && window.parent !== window) window.parent.postMessage(msg, '*');
  }

  // WebGL yoksa (eski cihaz, kapalı donanım hızlandırma, düşük güç modu) MapLibre kurulurken hata atar:
  // eskiden bu sessizce yutuluyor, uygulama 45 sn "Harita hazırlanıyor" diyordu. Artık nedeniyle bildirilir.
  let map;
  try {
    map = new maplibregl.Map({
      container: 'map',
      style: STYLE,
      center: [29.0, 41.02],
      zoom: 11,
      pitch: 45,
      bearing: -12,
      attributionControl: false,
      dragRotate: true,
      pitchWithRotate: true,
      maxPitch: 70,
    });
  } catch (e) {
    post('hata', { neden: /webgl/i.test(String(e && e.message)) || !window.WebGLRenderingContext ? 'webgl' : 'ag', mesaj: String(e && e.message).slice(0, 200) });
    throw e;
  }
  // iPhone arka plandan dönünce ya da bellek sıkışınca çizim bağlamı kaybolabilir: harita siyah kalırdı.
  // Uygulama bunu duyunca haritayı yeniden kurar.
  map.getCanvas().addEventListener('webglcontextlost', () => post('hata', { neden: 'baglam' }), { once: true });
  // Stil (koyu harita) inmezse hazır olmadan hata: ağ sorunu
  map.on('error', (e) => {
    if (!ready && e && e.error && /style|Failed to fetch|NetworkError|Load failed/i.test(String(e.error.message))) post('hata', { neden: 'ag', mesaj: String(e.error.message).slice(0, 200) });
  });
  document.documentElement.style.setProperty('--alt', alt + 'px');

  let ready = false;
  let state = null;
  let mode = 'ikimiz';
  const markers = {};
  let midMarker = null;
  let bagGizli = false;
  let unionMarker = null;
  let araMarker = null;
  let rotaVeri = null;
  let bagCizgi = []; // aradaki kavis [[boylam, enlem], …]
  let rotaCizgi = []; // çizilen rotalar
  let rotaOdak = null; // sığdırılan rota çizgisi (önizleme açıkken)

  // Harita künyesi (OpenStreetMap lisansı gereği görünür kalır); dokununca uygulama dışında açılır
  const kunye = document.createElement('div');
  kunye.className = 'kunye';
  kunye.textContent = '© OpenStreetMap · © CARTO';
  kunye.addEventListener('click', (e) => {
    e.stopPropagation();
    post('baglanti', { url: 'https://www.openstreetmap.org/copyright' });
  });
  document.body.appendChild(kunye);
  let kunyeGitti = false;
  function kunyeSondur() {
    if (kunyeGitti) return;
    kunyeGitti = true;
    kunye.style.opacity = '0';
    setTimeout(() => (kunye.style.display = 'none'), 900);
  }
  setTimeout(kunyeSondur, 5000);

  // Etiketler: koyu haritada gri ve küçüktü; büyüt, aç, koyu hale ver. Boyut ayardan çarpanla gelir.
  const asilBoyut = {};
  let yaziKat = 1.25;
  function carp(v, k) {
    if (typeof v === 'number') return Math.round(v * k * 10) / 10;
    if (v && Array.isArray(v.stops)) return { ...v, stops: v.stops.map(([z, x]) => [z, typeof x === 'number' ? Math.round(x * k * 10) / 10 : x]) };
    if (Array.isArray(v) && (v[0] === 'interpolate' || v[0] === 'step')) {
      const c = v.slice();
      const bas = v[0] === 'interpolate' ? 3 : 2;
      for (let i = bas; i < c.length; i++) {
        const tekMi = v[0] === 'interpolate' ? (i - bas) % 2 === 1 : (i - bas) % 2 === 0;
        if (tekMi && typeof c[i] === 'number') c[i] = Math.round(c[i] * k * 10) / 10;
      }
      return c;
    }
    return v;
  }
  function okunur() {
    for (const l of map.getStyle().layers) {
      if (l.type !== 'symbol' || !l.layout || !l.layout['text-field']) continue;
      if (!(l.id in asilBoyut)) {
        asilBoyut[l.id] = map.getLayoutProperty(l.id, 'text-size') ?? 16;
      }
      map.setLayoutProperty(l.id, 'text-size', carp(asilBoyut[l.id], yaziKat));
    }
  }

  // Altlık uygulamanın gecesine bürünür: koyu cam gibi kara, derin su, sodyum lambalarıyla ışıyan ana yollar.
  // Karolar ve stil dosyası aynı (yeni istek yok), yalnızca katmanların boyası değişir. Stil değişirse
  // tanınmayan katman olduğu gibi kalır.
  const say = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const kar = (a, b, t) => {
    const A = say(a);
    const B = say(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };
  function boya() {
    const kara = kar(tema.derin, '#05080B', 0.35);
    const su = kar(kar(tema.derin, '#2A7388', 0.3), tema.sis, 0.02);
    const yaz = (id, k, v) => {
      try {
        map.setPaintProperty(id, k, v);
      } catch (e) {
        // bu katmanda o boya yok
      }
    };
    for (const l of map.getStyle().layers) {
      const id = l.id;
      if (/^(hohla|bag|rota|yer-|dogruluk|secim)/.test(id)) continue;
      if (l.type === 'background') yaz(id, 'background-color', kara);
      else if (l.type === 'fill') {
        if (/shadow/.test(id)) continue;
        if (/water|ocean|sea/.test(id)) yaz(id, 'fill-color', su);
        else if (/park|reserve|wood|grass|forest/.test(id)) yaz(id, 'fill-color', kar(kara, '#2F6B52', 0.24));
        else if (/building/.test(id)) yaz(id, 'fill-color', kar(kara, tema.sis, 0.05));
        else if (/land/.test(id)) yaz(id, 'fill-color', kara);
      } else if (l.type === 'line') {
        if (/waterway/.test(id)) yaz(id, 'line-color', su);
        else if (/case/.test(id)) yaz(id, 'line-color', kar(kara, '#000000', 0.35));
        else if (/mot|trunk/.test(id)) yaz(id, 'line-color', kar(kara, tema.lamba, 0.42));
        else if (/pri/.test(id)) yaz(id, 'line-color', kar(kara, tema.lamba, 0.27));
        else if (/sec/.test(id)) yaz(id, 'line-color', kar(kara, tema.lamba, 0.16));
        else if (/road|minor|service|path|bridge|tunnel|rail/.test(id)) yaz(id, 'line-color', kar(kara, tema.sis, 0.1));
      } else if (l.type === 'symbol' && l.layout && l.layout['text-field']) {
        const suAdi = /water|ocean|sea|lake/.test(id);
        const yerAdi = /place|city|town|village|suburb|country|state/.test(id);
        yaz(id, 'text-color', suAdi ? kar(su, tema.sis, 0.42) : yerAdi ? kar(tema.sis, kara, 0.12) : kar(tema.sis, kara, 0.38));
        yaz(id, 'text-halo-color', kara);
        yaz(id, 'text-halo-width', 1.6);
      }
    }
    if (map.getLayer('hohla-bina')) yaz('hohla-bina', 'fill-extrusion-color', ['interpolate', ['linear'], ['zoom'], 14, kar(kara, tema.sis, 0.07), 17, kar(kara, tema.sis, 0.15)]);
    document.body.style.background = kara;
    const kok = document.documentElement.style;
    kok.setProperty('--kara', kara);
    kok.setProperty('--semt', kar(tema.sis, kara, 0.12));
    kok.setProperty('--semt-kucuk', kar(tema.sis, kara, 0.3));
  }
  function temaUygula(t) {
    const y = { derin: renk(t && t.derin), sis: renk(t && t.sis), lamba: renk(t && t.lamba) };
    if (!y.derin || !y.sis || !y.lamba) return;
    if (y.derin === tema.derin && y.sis === tema.sis && y.lamba === tema.lamba) return;
    tema = y;
    if (ready) boya();
  }

  let ayar = { yazi: 1.25, bina: true, egim: true };
  function ayarUygula(a) {
    if (!a) return;
    const once = ayar;
    ayar = { ...ayar, ...a };
    if (!ready) return;
    if (ayar.yazi !== yaziKat) {
      yaziKat = ayar.yazi;
      okunur();
    }
    if (map.getLayer('hohla-bina')) map.setLayoutProperty('hohla-bina', 'visibility', ayar.bina ? 'visible' : 'none');
    if (once.egim !== ayar.egim) frame(true);
  }

  // Stil gelir gelmez kur (karoların hepsinin inmesini bekleme: harita akarak dolar)
  map.once('style.load', () => {
    try {
      okunur();
      boya();
    } catch (e) {
      // stil farklıysa varsayılan etiketlerle devam
    }
    semtKur();
    // 3D binalar: gecenin renginde (bkz. boya); yakınlaştıkça yükselir
    try {
      const src = Object.keys(map.getStyle().sources).find((k) => map.getStyle().sources[k].type === 'vector');
      if (src) {
        map.addLayer({
          id: 'hohla-bina',
          type: 'fill-extrusion',
          source: src,
          'source-layer': 'building',
          minzoom: 13.5,
          paint: {
            'fill-extrusion-color': ['interpolate', ['linear'], ['zoom'], 14, '#16232A', 17, '#1E2F37'],
            'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13.5, 0, 15, ['coalesce', ['get', 'render_height'], 10]],
            'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
            'fill-extrusion-opacity': 0.85,
          },
        });
      }
    } catch (e) {
      // binalar olmasa da harita çalışır
    }
    // Aradaki bağ: geniş yumuşak ışık + ince, kesintisiz ışık teli
    map.addSource('bag', { type: 'geojson', lineMetrics: true, data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({
      id: 'bag-isik',
      type: 'line',
      source: 'bag',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-width': 20, 'line-blur': 15, 'line-opacity': 0.5, 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, BEN, 1, O] },
    });
    map.addLayer({
      id: 'bag',
      type: 'line',
      source: 'bag',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-width': 2.6, 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, BEN, 1, O] },
    });
    // Rotalar: benim (turuncu) ve onun yolculuğu (pembe); geniş ışık + koyu kenar + parlak çekirdek
    map.addSource('rota', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    const RENK = ['match', ['get', 'kim'], 'o', O, BEN];
    map.addLayer({ id: 'rota-isik', type: 'line', source: 'rota', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': RENK, 'line-width': 16, 'line-blur': 10, 'line-opacity': 0.45 } });
    map.addLayer({ id: 'rota-kenar', type: 'line', source: 'rota', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#140F0A', 'line-width': 8.5, 'line-opacity': 0.9 } });
    map.addLayer({ id: 'rota', type: 'line', source: 'rota', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': RENK, 'line-width': 5 } });
    // Yerler: sahibine göre renkli, kesikli kenarlı bölgeler
    map.addSource('yerler', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'yer-dolgu', type: 'fill', source: 'yerler', paint: { 'fill-color': ['get', 'renk'], 'fill-opacity': ['case', ['get', 'icerde'], 0.22, 0.1] } });
    map.addLayer({ id: 'yer-kenar', type: 'line', source: 'yerler', paint: { 'line-color': ['get', 'renk'], 'line-width': 1.5, 'line-opacity': 0.8, 'line-dasharray': [2, 2] } });
    // Konum belirsizliği: ölçüm kabaysa (ya da sis perdesi açıksa) iğnenin çevresinde yumuşak çember
    map.addSource('dogruluk', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'dogruluk-dolgu', type: 'fill', source: 'dogruluk', paint: { 'fill-color': ['get', 'renk'], 'fill-opacity': 0.12 } });
    map.addLayer({ id: 'dogruluk-kenar', type: 'line', source: 'dogruluk', paint: { 'line-color': ['get', 'renk'], 'line-width': 1.2, 'line-opacity': 0.55 } });
    // Seçim önizlemesi
    map.addSource('secim', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'secim-dolgu', type: 'fill', source: 'secim', paint: { 'fill-color': '#F2A65A', 'fill-opacity': 0.18 } });
    map.addLayer({ id: 'secim-kenar', type: 'line', source: 'secim', paint: { 'line-color': '#F2A65A', 'line-width': 2 } });
    // Haritanın kendi yazıları (sokak, deniz…) iğnelerin, adların ve çizginin altında kalmasın: onların yerinde görünmez
    // birer simge durur, harita yazılarını onlara değmeyecek şekilde yerleştirir (en üst katman önce yer kapar)
    try {
      const engel = { 'icon-allow-overlap': true, 'icon-pitch-alignment': 'viewport', 'icon-rotation-alignment': 'viewport' };
      for (const id of ['bag', 'rota']) {
        map.addLayer({ id: 'hohla-engel-' + id, type: 'symbol', source: id, layout: { ...engel, 'symbol-placement': 'line', 'symbol-spacing': 14, 'icon-image': bosResim(12, 12) } });
      }
      map.addSource('engel', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'hohla-engel', type: 'symbol', source: 'engel', layout: { ...engel, 'icon-image': ['get', 'resim'], 'icon-offset': ['get', 'kay'] } });
    } catch (e) {
      // simge eklenemezse yalnız yazılar iğnenin altından geçer
    }
    ready = true;
    if (rotaVeri) window.hohlaHarita.rota({ ...rotaVeri, sigdir: false });
    ayarUygula({});
    if (state) draw(true);
    post('hazir');
  });

  // Büyük çember üstünde yumuşak kavis (iki nokta arasında hafif yay)
  function arc(a, b) {
    const pts = [];
    const n = 48;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    const nx = -dy / (len || 1);
    const ny = dx / (len || 1);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const h = Math.sin(Math.PI * t) * len * 0.12;
      pts.push([a[0] + dx * t + nx * h, a[1] + dy * t + ny * h]);
    }
    return pts;
  }

  function km(a, b) {
    const R = 6371;
    const dLat = ((b.lat - a.lat) * Math.PI) / 180;
    const dLng = ((b.lng - a.lng) * Math.PI) / 180;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }

  function pinEl(p, color, kim) {
    const el = document.createElement('div');
    el.className = 'pin';
    el.style.setProperty('--c', color);
    el.innerHTML = '<div class="hal"><span class="he"></span><span class="hy"></span></div><div class="halo"></div><div class="disk"><div class="yuz"></div></div><div class="sap"></div><div class="yere"></div><div class="ad"></div>';
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      post('dokun', { kim });
    });
    return el;
  }
  function fillPin(el, p) {
    yuzDoldur(el.querySelector('.yuz'), p);
    // Durum balonu: "😴 Uyuyorum"; türüne göre küçük bir canlandırma
    const hal = el.querySelector('.hal');
    const anahtar = p.hal ? p.hal.emoji + '|' + p.hal.yazi : '';
    if (hal.dataset.k !== anahtar) {
      hal.dataset.k = anahtar;
      el.classList.remove('halli');
      if (p.hal) {
        hal.className = 'hal ' + (p.hal.anim || '');
        hal.innerHTML = '<span class="he"></span><span class="hy"></span>' + (p.hal.anim === 'uyku' ? '<b class="z">z</b><b class="z">z</b><b class="z">Z</b>' : '');
        hal.querySelector('.he').textContent = p.hal.emoji;
        hal.querySelector('.hy').textContent = p.hal.yazi;
        void el.offsetWidth;
        el.classList.add('halli');
      }
    }
    const ad = String(p.etiket || p.ad || '');
    el.querySelector('.ad').textContent = p.yolda && p.eta ? `${ad.split(' · ')[0]} · yolda, ${p.eta}` : ad;
    el.classList.toggle('yolda', !!p.yolda);
    el.classList.toggle('sis', !!p.sis);
    el.classList.toggle('eski', !!p.eski);
  }

  // Metre yarıçaplı çember (çokgen)
  function circle(lng, lat, r) {
    const pts = [];
    const dLat = r / 111320;
    const dLng = r / (111320 * Math.cos((lat * Math.PI) / 180));
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      pts.push([lng + Math.cos(a) * dLng, lat + Math.sin(a) * dLat]);
    }
    return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [pts] }, properties: {} };
  }

  const yerMarkers = {};
  function drawYerler() {
    const list = (state && state.yerler) || [];
    const feats = list.map((y) => {
      const f = circle(y.lng, y.lat, y.r);
      f.properties = { renk: y.sahip === 'ben' ? BEN : O, icerde: !!y.icerde };
      return f;
    });
    map.getSource('yerler').setData({ type: 'FeatureCollection', features: feats });
    const seen = {};
    for (const y of list) {
      seen[y.id] = true;
      let mk = yerMarkers[y.id];
      if (!mk) {
        const el = document.createElement('div');
        el.className = 'yer';
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          post('yer', { id: y.id });
        });
        mk = yerMarkers[y.id] = new maplibregl.Marker({ element: el, anchor: 'center' });
      }
      const el = mk.getElement();
      el.style.setProperty('--c', y.sahip === 'ben' ? BEN : O);
      el.classList.toggle('icerde', !!y.icerde);
      el.innerHTML = `<span class="em">${esc(y.emoji)}</span><span class="yad">${esc(y.ad)}${y.durum ? `<small>${esc(y.durum)}</small>` : ''}</span>`;
      mk.setLngLat([y.lng, y.lat]).addTo(map);
    }
    for (const id of Object.keys(yerMarkers)) {
      if (!seen[id]) {
        yerMarkers[id].remove();
        delete yerMarkers[id];
      }
    }
  }

  // Haritadan yer seçimi: ortadaki nişangâh, kaydırdıkça önizleme çemberi
  let secim = null;
  const nisan = document.createElement('div');
  nisan.className = 'nisan';
  nisan.innerHTML = '<i></i>';
  document.body.appendChild(nisan);
  function secimCiz() {
    if (!ready) return;
    const c = map.getCenter();
    map.getSource('secim').setData(secim ? circle(c.lng, c.lat, secim.r) : { type: 'FeatureCollection', features: [] });
  }
  map.on('move', () => secim && secimCiz());
  map.on('moveend', () => {
    if (!secim) return;
    const c = map.getCenter();
    post('merkez', { lat: c.lat, lng: c.lng });
  });

  // Mekân önerileri (ortada buluşalım) ve anı iğneleri (fotoğraflı, altın çerçeve)
  const extra = { mekan: {}, ani: {} };
  function drawExtra(kind, list, make) {
    const seen = {};
    for (const x of list || []) {
      seen[x.id] = true;
      let mk = extra[kind][x.id];
      if (!mk) {
        mk = extra[kind][x.id] = new maplibregl.Marker({ element: make(x), anchor: kind === 'ani' ? 'bottom' : 'center' });
      } else if (kind === 'ani' && x.foto) {
        // Depodaki fotoğraf iğneden sonra indi
        aniFoto(mk.getElement(), x.foto);
      }
      mk.setLngLat([x.lng, x.lat]).addTo(map);
    }
    for (const id of Object.keys(extra[kind])) {
      if (!seen[id]) {
        extra[kind][id].remove();
        delete extra[kind][id];
      }
    }
  }
  function mekanEl(x) {
    const el = document.createElement('div');
    el.className = 'mekan';
    el.innerHTML = `<span>${esc(x.emoji)}</span><b></b>`;
    el.querySelector('b').textContent = x.ad;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      post('mekan', { id: x.id });
    });
    return el;
  }
  function aniFoto(el, uri) {
    const foto = guvenliResim(uri);
    if (!foto) return;
    const kutu = el.querySelector('.foto');
    kutu.textContent = '';
    kutu.style.backgroundImage = `url("${foto}")`;
  }
  function aniEl(x) {
    const el = document.createElement('div');
    el.className = 'ani';
    el.innerHTML = '<div class="foto">📸</div><div class="ucu"></div>';
    aniFoto(el, x.foto);
    el.title = x.baslik;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      post('ani', { id: x.id });
    });
    return el;
  }

  function draw(fit) {
    if (!ready || !state) return;
    drawYerler();
    drawExtra('mekan', state.mekanlar, mekanEl);
    drawExtra('ani', state.anilar, aniEl);
    const list = [['ben', BEN], ['o', O]];
    const shown = {};
    const ben = state.ben && state.ben.lat != null ? state.ben : null;
    const o = state.o && state.o.lat != null ? state.o : null;
    const together = ben && o && km(ben, o) < 0.15;
    document.body.classList.toggle('birlikte', !!together);
    // Belirsizlik çemberi: 30 m'den dar ölçümde çizilmez (iğnenin altında kalır), 5 km'den geniş çizilmez
    const belirsiz = [];
    for (const [p, renk] of [[ben, BEN], [o, O]]) {
      const r = p && Number(p.dogruluk);
      if (p && r > 30) {
        const f = circle(p.lng, p.lat, Math.min(r, 5000));
        f.properties = { renk };
        belirsiz.push(f);
      }
    }
    map.getSource('dogruluk').setData({ type: 'FeatureCollection', features: belirsiz });
    for (const [kim, color] of list) {
      const p = kim === 'ben' ? ben : o;
      if (!p || together) {
        if (markers[kim]) {
          markers[kim].remove();
          delete markers[kim];
        }
        continue;
      }
      shown[kim] = p;
      if (!markers[kim]) markers[kim] = new maplibregl.Marker({ element: pinEl(p, color, kim), anchor: 'bottom', offset: [0, 20] }).setLngLat([p.lng, p.lat]).addTo(map);
      else markers[kim].setLngLat([p.lng, p.lat]);
      fillPin(markers[kim].getElement(), p);
    }
    // Kavuşma iğnesi
    if (together) {
      if (!unionMarker) {
        const el = document.createElement('div');
        el.className = 'kavus';
        el.innerHTML = '<div class="isik"></div><div class="disk"><div class="yuz"></div></div><div class="disk"><div class="yuz"></div></div><div class="kalp">' + KALP + '</div><div class="yere"></div>';
        el.addEventListener('click', () => post('dokun', { kim: 'ikimiz' }));
        unionMarker = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, 8] });
      }
      const els = unionMarker.getElement().querySelectorAll('.yuz');
      [ben, o].forEach((p, i) => yuzDoldur(els[i], p));
      unionMarker.setLngLat([(ben.lng + o.lng) / 2, (ben.lat + o.lat) / 2]).addTo(map);
    } else if (unionMarker) {
      unionMarker.remove();
      unionMarker = null;
    }
    // Bağ ve ortadaki etiket
    const src = map.getSource('bag');
    bagCizgi = ben && o && !together ? arc([ben.lng, ben.lat], [o.lng, o.lat]) : [];
    if (bagCizgi.length) {
      src.setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: bagCizgi }, properties: {} });
      if (!midMarker) {
        const el = document.createElement('div');
        el.className = 'orta';
        el.addEventListener('click', () => post('dokun', { kim: 'orta' }));
        midMarker = new maplibregl.Marker({ element: el });
      }
      const mid = bagCizgi[24];
      // Yeni uygulama mesafeyi başlıkta büyük yazar: çizginin ortasında yalnız küçük bir kalp atar.
      // Eski sürümler başlıksızdır, onlarda etiket eskisi gibi mesafeyi gösterir.
      const el = midMarker.getElement();
      const icerik = state.kalp ? KALP : state.ortaYazi || '';
      if (el.dataset.k !== icerik) {
        el.dataset.k = icerik;
        el.classList.toggle('kalpli', !!state.kalp);
        el.innerHTML = icerik;
      }
      midMarker.setLngLat(mid).addTo(map);
      ortaGoster();
    } else {
      src.setData({ type: 'FeatureCollection', features: [] });
      if (midMarker) {
        midMarker.remove();
        midMarker = null;
      }
    }
    if (fit) frame(true);
    ayikla();
  }

  // ---------- üst üste binmesin (hesap: kadraj.js yerles) ----------
  const bosResimler = new Set();
  /** Görünmez, yalnız yer tutan simge (boylar 8'in katına yuvarlanır ki az sayıda resim yetsin) */
  function bosResim(w, h) {
    const [W, H] = [w, h].map((v) => Math.max(8, Math.ceil(v / 8) * 8));
    const ad = `hohla-bos-${W}x${H}`;
    if (!bosResimler.has(ad)) {
      map.addImage(ad, { width: W, height: H, data: new Uint8Array(W * H * 4) });
      bosResimler.add(ad);
    }
    return ad;
  }
  let engelIz = '';
  /** Dolu yerler { p: konum, k: [sol, ust, sag, alt] } haritaya bildirilir; değişmediyse harita boşuna yeniden dizilmez */
  function engelle(dolu) {
    const src = map.getSource('engel');
    if (!src) return;
    const f = dolu.map(({ p, k }) => ({
      type: 'Feature',
      properties: { resim: bosResim(k[2] - k[0], k[3] - k[1]), kay: [Math.round((k[0] + k[2]) / 2), Math.round((k[1] + k[3]) / 2)] },
      geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
    }));
    const iz = JSON.stringify(f);
    // Gezerken simgeler yerinde kalır (konumları coğrafi), durunca tazelenir
    if (iz === engelIz || (hareket && engelIz)) return;
    engelIz = iz;
    src.setData({ type: 'FeatureCollection', features: f });
  }
  const genislik = (yazi, punto) => String(yazi || '').length * punto * 0.56;
  /** Kişiler, aranan yer, bulunulan yer, öneriler, yerler, anılar, kalp: bu sırayla yer kapar */
  function ayikla() {
    if (!ready) return;
    const uzak = map.getZoom() < 13;
    const list = [];
    const ekle = (mk, id, haller, sabit) => {
      const p = map.project(mk.getLngLat());
      list.push({ id, x: p.x, y: p.y, haller, sabit, mk });
    };
    for (const kim of ['ben', 'o']) {
      const mk = markers[kim];
      if (!mk) continue;
      const el = mk.getElement();
      const ad = genislik(el.querySelector('.ad').textContent, 11.5) / 2 + 9;
      const k = [[-30, -76, 30, 6], [-ad, 9, ad, 31]];
      if (el.classList.contains('halli')) {
        const b = Math.min(80, genislik(el.querySelector('.hy').textContent, 12) / 2 + 22);
        k.push([-b, -116, b, -82]);
      }
      ekle(mk, kim, [{ ad: 'tam', k }], true);
    }
    if (unionMarker) ekle(unionMarker, 'kavus', [{ ad: 'tam', k: [[-60, -88, 60, 6]] }], true);
    if (araMarker) {
      // Hedef sevgilinin yanıysa iğnesi zaten orada: ikinci bir etiket okunmaz karışıklık yapar
      const ad = Math.min(90, genislik(araMarker.getElement().querySelector('.ad').textContent, 11.5) / 2 + 10);
      ekle(araMarker, 'ara', [{ ad: 'tam', k: [[-17, -40, 17, 2], [-ad, 4, ad, 26]] }, { ad: 'sade', k: [[-17, -40, 17, 2]] }]);
    }
    const yerler = ((state && state.yerler) || []).slice().sort((a, b) => !!b.icerde - !!a.icerde);
    for (const y of yerler) {
      const mk = yerMarkers[y.id];
      if (!mk) continue;
      const g = (Math.max(genislik(y.ad, 11.5), genislik(y.durum, 10.5)) + 48) / 2;
      const simge = { ad: 'simge', k: [[-15, -15, 15, 15]] };
      ekle(mk, 'yer:' + y.id, uzak ? [simge] : [{ ad: 'tam', k: [[-g, -17, g, 17]] }, simge]);
    }
    for (const x of (state && state.mekanlar) || []) {
      const mk = extra.mekan[x.id];
      const g = (Math.min(120, genislik(x.ad, 11.5)) + 40) / 2;
      if (mk) ekle(mk, 'mekan:' + x.id, [{ ad: 'tam', k: [[-g, -15, g, 15]] }, { ad: 'simge', k: [[-14, -14, 14, 14]] }]);
    }
    for (const x of (state && state.anilar) || []) {
      const mk = extra.ani[x.id];
      const kucuk = { ad: 'kucuk', k: [[-13, -34, 13, 0]] };
      if (mk) ekle(mk, 'ani:' + x.id, uzak ? [kucuk, { ad: 'nokta', k: [[-7, -10, 7, 4]] }] : [{ ad: 'tam', k: [[-26, -62, 26, 0]] }, kucuk, { ad: 'nokta', k: [[-7, -10, 7, 4]] }]);
    }
    if (midMarker && midMarker.getElement().style.visibility !== 'hidden') {
      const g = state && state.kalp ? 12 : genislik(midMarker.getElement().textContent, 12.5) / 2 + 13;
      ekle(midMarker, 'orta', [{ ad: 'tam', k: [[-g, state && state.kalp ? -11 : -15, g, state && state.kalp ? 11 : 15]] }]);
    }
    const s = KD.yerles(list);
    const dolu = [];
    for (const o of list) {
      if (!o.sabit) o.mk.getElement().dataset.hal = s[o.id];
      const h = o.haller.find((x) => x.ad === s[o.id]);
      if (h) for (const k of h.k) dolu.push({ id: o.id, x: o.x, y: o.y, p: o.mk.getLngLat(), k });
    }
    let adlar = [];
    try {
      adlar = semtYerlestir(dolu);
    } catch (e) {
      semtBirak(); // semt adları iğnelerin çizimini hiç durdurmasın
    }
    engelle([...dolu, ...adlar]);
  }

  // ---------- semt adları (hesap: kadraj.js adlariYerles) ----------
  // Harita kendi yer adlarını yerinden oynatmaz: iğneye değen ad ya altında kalıyor ya da siliniyordu. Yer adı katmanlarının
  // verisi (aynı karolar, aynı süzgeç, yeni istek yok) okunur, adları sayfa yazar: yeri doluysa ad yakındaki boşluğa kayar.
  let semtKatman = [];
  let semtler = []; // { id, ad, lng, lat, onem, punto, w, mk, yer }
  let semtNo = 0;
  let semtBakis = null; // yerlerin seçildiği ölçek ve yön
  let hareket = false;
  const ONEM = ['continent', 'country', 'state', 'province', 'city', 'town', 'borough', 'suburb', 'village', 'quarter', 'neighbourhood', 'hamlet', 'isolated_dwelling'];
  /** Stil değerini ölçekte oku: sayı ya da metin, { stops }, ['interpolate'…], ['step'…] */
  function olcekte(v, z) {
    if (v == null || typeof v !== 'object') return v;
    let d = null;
    if (Array.isArray(v.stops)) d = v.stops;
    else if (v[0] === 'interpolate' || v[0] === 'step') {
      const c = v[0] === 'step' ? [-1, ...v.slice(2)] : v.slice(3);
      d = c.flatMap((x, i) => (i % 2 ? [] : [[x, c[i + 1]]]));
    }
    if (!d || !d.length) return undefined;
    const i = d.findIndex(([a]) => a > z);
    if (i === 0) return d[0][1];
    if (i < 0) return d[d.length - 1][1];
    const [[a, x], [b, y]] = [d[i - 1], d[i]];
    return typeof x === 'number' && typeof y === 'number' && v[0] !== 'step' ? x + ((y - x) * (z - a)) / (b - a) : x;
  }
  function semtKur() {
    try {
      semtKatman = map
        .getStyle()
        .layers.filter((l) => l.type === 'symbol' && l.source && l.layout && l.layout['text-field'] && l.layout.visibility !== 'none' && (l['source-layer'] === 'place' || /^place/.test(l.id)));
      semtTopla();
      semtGoster(false);
    } catch (e) {
      semtBirak();
    }
  }
  const semtGoster = (v) => semtKatman.forEach((l) => map.setLayoutProperty(l.id, 'visibility', v ? 'visible' : 'none'));
  /** Bir şey ters giderse harita kendi yer adlarına geri döner */
  function semtBirak() {
    try {
      semtGoster(true);
    } catch (e) {
      // katman kalmadıysa gösterecek ad da yok
    }
    semtler.forEach((a) => a.mk && a.mk.remove());
    semtKatman = [];
    semtler = [];
  }
  let olcer;
  const enler = {};
  /** Yazının 1 px puntodaki eni */
  function yaziEni(ad) {
    if (enler[ad]) return enler[ad];
    if (olcer === undefined) {
      olcer = document.createElement('canvas').getContext('2d') || null;
      if (olcer) olcer.font = '600 20px system-ui, sans-serif';
    }
    return (enler[ad] = olcer ? (olcer.measureText(ad).width * 1.03) / 20 : genislik(ad, 1.08));
  }
  /** Görünen karolardaki yer adları. Karolar daha inerken eksik diye ad silinmez. */
  function semtTopla() {
    if (!semtKatman.length) return;
    const z = map.getZoom();
    const yeni = [];
    const pay = Math.max(0.02, (360 / (512 * 2 ** z)) * 12);
    for (const l of semtKatman) {
      if (z < (l.minzoom ?? 0) || z >= (l.maxzoom ?? 25)) continue;
      const alan = olcekte(l.layout['text-field'], z);
      const punto = (Number(olcekte(asilBoyut[l.id], z)) || 12) * yaziKat;
      for (const f of map.querySourceFeatures(l.source, { sourceLayer: l['source-layer'], filter: l.filter })) {
        if (!f.geometry || f.geometry.type !== 'Point') continue;
        const o = f.properties || {};
        const ad = String((typeof alan === 'string' ? alan.replace(/\{([^}]+)\}/g, (_, k) => o[k] ?? '') : o.name) || o.name || '').trim();
        if (!ad || ad.length > 40) continue;
        const [lng, lat] = f.geometry.coordinates;
        // Aynı yer komşu karoda ve başka ölçekte biraz kayık gelir: eldeki kayıt sürer, yazı titremez
        const ayni = (a) => a.ad === ad && Math.abs(a.lat - lat) < pay && Math.abs(a.lng - lng) < pay;
        if (yeni.some(ayni)) continue;
        const a = semtler.find(ayni) || { id: 'semt' + ++semtNo, ad, lng, lat, w: yaziEni(ad), mk: null, yer: null };
        const sinif = ONEM.indexOf(o.class);
        a.onem = (sinif < 0 ? ONEM.length : sinif) * 100 + Math.min(99, Number(o.rank) || 50);
        a.punto = Math.round(punto * 2) / 2;
        yeni.push(a);
      }
    }
    const tamam = map.areTilesLoaded();
    for (const a of semtler) {
      if (yeni.includes(a)) continue;
      if (!tamam) yeni.push(a);
      else if (a.mk) {
        a.mk.getElement().dataset.hal = 'gizli';
        setTimeout(() => a.mk.remove(), 400);
      }
    }
    semtler = yeni;
  }
  let semtSaat = 0;
  /** Karo indikçe adlar gelir: sık çağrılsa da en çok 250 ms'de bir bakılır */
  function semtTazele() {
    if (!semtKatman.length || semtSaat) return;
    semtSaat = setTimeout(() => {
      semtSaat = 0;
      try {
        semtTopla();
        ayikla();
      } catch (e) {
        semtBirak();
      }
    }, 250);
  }
  function semtYaz(a, yer) {
    const el0 = a.mk && a.mk.getElement();
    if (!yer) {
      // Olduğu yerde söner
      if (el0) el0.dataset.hal = 'gizli';
      return;
    }
    if (!a.mk) {
      const el = document.createElement('div');
      el.className = 'semt';
      el.dataset.hal = 'gizli';
      el.innerHTML = '<span></span>';
      el.firstChild.textContent = a.ad;
      a.mk = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([a.lng, a.lat]).addTo(map);
    }
    const el = a.mk.getElement();
    const yazi = el.firstChild;
    el.classList.toggle('kucuk', a.onem >= 800);
    yazi.style.fontSize = a.punto + 'px';
    yazi.style.transform = `translate(${Math.round(yer.dx)}px, ${Math.round(yer.dy)}px)`;
    if (el.dataset.hal !== 'tam') {
      void el.offsetWidth; // yeni yerinde belirsin, eski yerinden kayarak gelmesin
      el.dataset.hal = 'tam';
    }
  }
  /** Adları yerleştirir; dönen: adların kapladığı yerler (haritanın öteki yazıları onlara da değmesin) */
  function semtYerlestir(dolu) {
    if (!semtler.length) return [];
    const e = ekran();
    const z = map.getZoom();
    const yon = map.getBearing();
    // Ölçek ya da yön belirgin değiştiyse yerler baştan seçilir; yalnız gezdirince herkes yerinde kalır
    if (!hareket && (!semtBakis || Math.abs(semtBakis.z - z) > 0.5 || Math.abs(semtBakis.yon - yon) > 20)) {
      semtBakis = { z, yon };
      for (const a of semtler) a.yer = null;
    }
    const px = 360 / (512 * 2 ** z);
    const adlar = [];
    for (const a of semtler) {
      const p = map.project([a.lng, a.lat]);
      if (p.x < -200 || p.x > e.w + 200 || p.y < -100 || p.y > e.h + 100) continue;
      // Yatık haritada kameranın ardındaki yer ekrana ters düşer: geri çevrilince kendini vermez
      const g = map.unproject([p.x, p.y]);
      if (Math.abs(g.lng - a.lng) > px * 30 || Math.abs(g.lat - a.lat) > px * 30) continue;
      adlar.push({ id: a.id, x: p.x, y: p.y, w: a.w * a.punto, h: a.punto * 1.15, onem: a.onem, uzak: a.onem >= 800 ? 32 : 66 });
    }
    // İğnelerin ışığı için biraz fazladan boşluk; fotoğrafa daha da çok: dibindeki semt adı fotoğrafın adı sanılır
    const kutular = dolu.map(({ id, x, y, k }) => {
      const b = /^ani:/.test(id) ? 9 : 3;
      return [x + k[0] - b, y + k[1] - b, x + k[2] + b, y + k[3] + b];
    });
    if (!kunyeGitti) kutular.push([0, e.h - alt - 28, 170, e.h - alt]);
    if (secim) kutular.push([e.w / 2 - 22, e.h / 2 - 22, e.w / 2 + 22, e.h / 2 + 22]);
    const b = map.getBounds();
    const [gen, yuk] = [(b.getEast() - b.getWest()) * 0.05, (b.getNorth() - b.getSouth()) * 0.05];
    const sinir = [b.getWest() - gen, Math.max(-85, b.getSouth() - yuk), b.getEast() + gen, Math.min(85, b.getNorth() + yuk)];
    const cizgiler = [];
    for (const [noktalar, en] of [[bagGizli ? [] : bagCizgi, 5], ...rotaCizgi.map((c) => [c, 7])]) {
      for (const [u, v] of KD.gorunenCizgi(noktalar, sinir)) {
        const [p, q] = [map.project(u), map.project(v)];
        cizgiler.push([[p.x, p.y], [q.x, q.y], en]);
      }
    }
    const onceki = {};
    for (const a of semtler) if (a.yer) onceki[a.id] = a.yer;
    const s = KD.adlariYerles(adlar, { kutular, cizgiler }, { sol: 0, sag: e.w, ust, alt: e.h - alt }, onceki, hareket);
    const out = [];
    for (const a of semtler) {
      a.yer = s[a.id] || null;
      semtYaz(a, a.yer);
      if (!a.yer) continue;
      const [w, h] = [(a.w * a.punto) / 2, a.punto * 0.58];
      out.push({ p: a, k: [a.yer.dx - w, a.yer.dy - h, a.yer.dx + w, a.yer.dy + h] });
    }
    return out;
  }
  map.on('movestart', () => (hareket = true));
  map.on('moveend', () => {
    hareket = false;
    semtTazele();
  });
  map.on('idle', semtTazele);
  map.on('sourcedata', (e) => e.tile && semtKatman.some((l) => l.source === e.sourceId) && semtTazele());

  // ---------- kadraj (hesap: kadraj.js) ----------
  const KD = window.hohlaKadraj;
  const ekran = () => ({ w: map.getContainer().clientWidth, h: map.getContainer().clientHeight });
  /** Başlıkla kartın arasında kalan boşluk (px). Kartlar ekranı çok kaplıyorsa ortada en az 150 px bırakılır. */
  function bosluk(e, kenar) {
    let ustP = ust;
    let altP = e.h - alt;
    if (altP - ustP < 150) {
      const orta = (ustP + altP) / 2;
      ustP = Math.max(0, orta - 75);
      altP = Math.min(e.h, orta + 75);
    }
    return { sol: kenar, sag: e.w - kenar, ust: ustP, alt: altP };
  }
  function uc(k, sure) {
    // Eski uçuşlardan kalan dolgu yenisine eklenmesin: kadraj boşlukları kendisi hesaplar
    map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    semtBakis = null; // yeni kadrajda adlar yerlerini baştan seçer
    map.flyTo({ center: [k.lng, k.lat], zoom: k.zoom, pitch: k.pitch, bearing: k.bearing, duration: sure, essential: true });
  }
  /** Tek noktayı boşluğun ortasına getir */
  function noktaya(p, zoom, pitch, bearing, sure, tasma) {
    const e = ekran();
    uc(KD.sigdir([{ lat: p.lat, lng: p.lng, ...(tasma || {}) }], bosluk(e, 20), e, { zoom, pitch: ayar.egim ? pitch : 0, bearing: ayar.egim ? bearing : 0 }), sure);
  }
  // İğnenin ucundan taşanlar: üstte yüz (durum balonu varsa o da), altta ad etiketi
  const IGNE = (p) => ({ ust: p.hal ? 116 : 80, alt: 28, yan: 44 });

  function rotaSigdir(soft) {
    if (!ready || !rotaOdak) return;
    const e = ekran();
    // Uzun rotada her nokta gerekmez: en çok 60 örnek, uçlar mutlaka
    const adim = Math.max(1, Math.floor(rotaOdak.length / 60));
    const ornek = rotaOdak.filter((_, i) => i % adim === 0 || i === rotaOdak.length - 1).map(([lng, lat]) => ({ lat, lng, yan: 6 }));
    for (const i of [0, ornek.length - 1]) Object.assign(ornek[i], { ust: 80, alt: 28, yan: 40 });
    uc(KD.sigdir(ornek, bosluk(e, 14), e, { pitch: ayar.egim ? 30 : 0, bearing: 0, maxZoom: 16.5 }), soft ? 1200 : 400);
  }

  function frame(soft) {
    if (rotaOdak) return rotaSigdir(soft);
    if (!ready || !state) return;
    const ben = state.ben && state.ben.lat != null ? state.ben : null;
    const o = state.o && state.o.lat != null ? state.o : null;
    const sure = soft ? 1400 : 0;
    if (mode === 'ben' && ben) return noktaya(ben, 15.2, 48, -14, sure, IGNE(ben));
    if (mode === 'o' && o) return noktaya(o, 15.2, 48, 14, sure, IGNE(o));
    const pts = [ben, o].filter(Boolean);
    if (pts.length === 1) return noktaya(pts[0], 14, 45, 0, sure, IGNE(pts[0]));
    if (pts.length === 2) {
      // Yan yana: tek iğne (iki yüz iç içe), yakından
      if (km(ben, o) < 0.15) return noktaya({ lat: (ben.lat + o.lat) / 2, lng: (ben.lng + o.lng) / 2 }, 15.6, 50, -12, sure, { ust: 100, alt: 10, yan: 60 });
      const e = ekran();
      const k = KD.ikili({ ...ben, ...IGNE(ben) }, { ...o, ...IGNE(o) }, bosluk(e, 14), e, { pitch: ayar.egim ? 38 : 0, dondur: !!ayar.egim, maxZoom: 16.5 });
      uc(k, sure);
    }
  }

  // Duraklatma: sekme odakta değilken ya da uygulama arka plandayken uygulama "duraklat" yollar.
  // Sayfanın sürekli canlandırmaları (iğne nabzı, durum balonu, kavuşma kalpleri) CSS'tedir: hepsi dondurulur.
  // Veri güncellemeleri (set, rota, ara…) duraklamışken de işlenir; sürdürünce bir kare çizilir.
  let durakli = false;
  const durakStil = document.createElement('style');
  durakStil.textContent = 'body.durakli *, body.durakli *::before, body.durakli *::after { animation-play-state: paused !important; }';
  document.head.appendChild(durakStil);

  let elle = false;
  const acilis = Date.now();
  const api = {
    duraklat(v) {
      v = !!v;
      if (v === durakli) return;
      durakli = v;
      document.body.classList.toggle('durakli', durakli);
      if (!durakli) {
        try {
          map.triggerRepaint();
          ortaGoster();
        } catch (e) {
          // harita daha kurulmadıysa sorun değil
        }
      }
    },
    set(s) {
      if (s && s.tema) temaUygula(s.tema);
      if (s && s.ayar) ayarUygula(s.ayar);
      const first = !state;
      const moved =
        !state ||
        ['ben', 'o'].some((k) => {
          const a = state[k];
          const b = s[k];
          return !a !== !b || (a && b && (Math.abs(a.lat - b.lat) > 1e-4 || Math.abs(a.lng - b.lng) > 1e-4));
        });
      state = s;
      // Haritayı elle gezdiriyorsan konum tazelenince kamera seni geri çekmesin ("İkimiz"e basınca yeniden toplanır)
      draw(first || (moved && mode === 'ikimiz' && !elle));
    },
    mode(m) {
      mode = (m && m.mod) || m || 'ikimiz';
      rotaOdak = null;
      elle = false;
      frame(true);
    },
    fly(v) {
      if (!v) return;
      elle = true;
      noktaya(v, 15.6, 45, 0, 1200);
    },
    rota(v) {
      rotaVeri = v;
      const benVar = !!(v && v.ben && v.ben.length > 1);
      rotaOdak = benVar && v.sigdir ? v.ben : null;
      // Rota gösterilirken aradaki kuş uçuşu bağ ve mesafe etiketi karışıklık yaratmasın
      // O bana geliyorsa yolu zaten ikimizi bağlar
      bagGizli = benVar || !!(v && v.oBana && v.o && v.o.length > 1);
      if (ready) {
        ['bag', 'bag-isik', 'hohla-engel-bag'].forEach((id) => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', bagGizli ? 'none' : 'visible'));
        ortaGoster();
      }
      const feats = [];
      for (const kim of ['o', 'ben']) {
        const c = v && v[kim];
        if (c && c.length > 1) feats.push({ type: 'Feature', properties: { kim }, geometry: { type: 'LineString', coordinates: c } });
      }
      if (!ready) return;
      map.getSource('rota').setData({ type: 'FeatureCollection', features: feats });
      rotaCizgi = feats.map((f) => f.geometry.coordinates);
      if (rotaOdak) rotaSigdir(true);
      ayikla();
    },
    ara(v) {
      if (araMarker) {
        araMarker.remove();
        araMarker = null;
      }
      if (!v || v.lat == null) return;
      const el = document.createElement('div');
      el.className = 'ara';
      el.innerHTML = '<div class="kafa"><i></i></div><div class="ad"></div>';
      el.querySelector('.ad').textContent = v.ad || '';
      araMarker = new maplibregl.Marker({ element: el, anchor: 'top', offset: [0, -40] }).setLngLat([v.lng, v.lat]).addTo(map);
      ayikla();
      if (v.ucma) return;
      noktaya(v, 15.4, 40, 0, 1300);
    },
    secim(v) {
      secim = v && v.on ? { r: v.r || 200 } : null;
      nisan.style.display = secim ? 'block' : 'none';
      if (secim) {
        const c = v.lat != null ? [v.lng, v.lat] : map.getCenter().toArray();
        map.flyTo({ center: c, zoom: 16.2, pitch: 30, duration: 900, padding: { top: 0, bottom: 0, left: 0, right: 0 } });
        post('merkez', { lat: c[1], lng: c[0] });
      }
      secimCiz();
    },
    insets(v) {
      alt = v.alt ?? alt;
      ust = v.ust ?? ust;
      document.documentElement.style.setProperty('--alt', alt + 'px');
      // İlk yerleşmede sessizce, sonra (kart büyüyüp küçülünce) kayarak; elle gezilen harita yerinden oynatılmaz
      if (!elle || rotaOdak) frame(Date.now() - acilis > 2500);
    },
  };
  window.hohlaHarita = api;
  window.addEventListener('message', (e) => {
    // Yalnızca aynı sitedeki uygulama (web iframe) komut verebilir; başka bir site bu sayfayı
    // çerçeveye alıp veri yollayamasın. Telefonda veri injectJavaScript ile gelir, buradan değil.
    if (e.origin !== location.origin || e.source !== window.parent) return;
    let m = e.data;
    if (typeof m === 'string') {
      try {
        m = JSON.parse(m);
      } catch (err) {
        return;
      }
    }
    if (!m || m.target !== 'hohla-harita') return;
    if (m.type === 'set') api.set(m.data);
    if (m.type === 'mode') api.mode(m.data);
    if (m.type === 'insets') api.insets(m.data);
    if (m.type === 'secim') api.secim(m.data);
    if (m.type === 'fly') api.fly(m.data);
    if (m.type === 'ara') api.ara(m.data);
    if (m.type === 'rota') api.rota(m.data);
    if (m.type === 'duraklat') api.duraklat(m.data);
  });
  // İki iğne ekranda birbirine çok yakınsa ortadaki mesafe etiketi iğnelerin üstüne biner: gizle
  function ortaGoster() {
    if (!midMarker) return;
    if (bagGizli) {
      midMarker.getElement().style.visibility = 'hidden';
      return;
    }
    if (!markers.ben || !markers.o) return;
    const a = map.project(markers.ben.getLngLat());
    const b = map.project(markers.o.getLngLat());
    midMarker.getElement().style.visibility = Math.hypot(a.x - b.x, a.y - b.y) < (state && state.kalp ? 120 : 170) ? 'hidden' : 'visible';
  }
  const uzakMi = () => document.body.classList.toggle('uzak', map.getZoom() < 13);
  map.on('zoom', uzakMi);
  map.once('style.load', uzakMi);
  map.on('move', ortaGoster);
  map.on('moveend', ortaGoster);
  // Gezdirirken saniyede en çok sekiz kez, durunca bir kez daha
  let sonAyikla = 0;
  map.on('move', () => {
    const t = Date.now();
    if (t - sonAyikla < 125) return;
    sonAyikla = t;
    ayikla();
  });
  map.on('moveend', ayikla);
  map.on('dragstart', () => {
    elle = true;
    kunyeSondur();
    post('surukle');
  });
  post('acildi');
})();

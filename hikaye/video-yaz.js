/* Videoyu telefonun kendi kodlayıcısıyla yazar (WebCodecs). Hiçbir şey sunucuya gitmez. Yalnız kişi istediğinde yüklenir (oynat.js).
   Ses yeniden kodlanmaz: ayın hazır parçasının paketleri (ADTS AAC) olduğu gibi kutuya konur; AudioEncoder birçok telefonda yok */
/* exported VIDEOYAZ */
const VIDEOYAZ = (() => {
  /* ---- mp4 kutusu */
  const bayt = (...L) => { const n = L.reduce((t, x) => t + x.length, 0), b = new Uint8Array(n); let i = 0; for (const x of L) { b.set(x, i); i += x.length; } return b; };
  const u8 = (...a) => Uint8Array.from(a), u16 = (n) => u8(n >> 8, n), u32 = (n) => u8(n >>> 24, n >>> 16, n >>> 8, n), dizi = (L) => { const b = new Uint8Array(L.length * 4), g = new DataView(b.buffer); L.forEach((n, i) => g.setUint32(i * 4, n)); return b; };
  const yazi = (s) => Uint8Array.from(s, (h) => h.charCodeAt(0)), bos = (n) => new Uint8Array(n);
  const kutu = (ad, ...L) => { const i = bayt(...L); return bayt(u32(i.length + 8), yazi(ad), i); }, tam = (ad, sur, bay, ...L) => kutu(ad, u32((sur << 24) | bay), ...L);
  const MATRIS = dizi([65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000]);
  /** Aynı süreli ardışık parçalar tek satır */
  const stts = (L) => { const o = []; for (const s of L) { const z = o[o.length - 1]; if (z && z[1] === s) z[0]++; else o.push([1, s]); } return tam('stts', 0, 0, u32(o.length), dizi(o.flat())); };
  function iz(no, t, ofs) {
    const D = t.boylar, video = t.tur === 'video', sure = t.sureler.reduce((a, b) => a + b, 0), gor = Math.round((t.gorunen / t.olcek) * 1000), sb = t.obek, sc = []; sb.forEach((n, i) => { if (!i || n !== sb[i - 1]) sc.push(i + 1, n, 1); });
    return kutu('trak', tam('tkhd', 0, 3, dizi([0, 0, no, 0, gor, 0, 0]), u16(0), u16(0), u16(video ? 0 : 256), u16(0), MATRIS, dizi(video ? [t.en << 16, t.boy << 16] : [0, 0])),
      kutu('edts', tam('elst', 0, 0, dizi([1, gor, t.bas || 0, 65536]))),
      kutu('mdia', tam('mdhd', 0, 0, dizi([0, 0, t.olcek, sure]), u16(0x55c4), u16(0)), tam('hdlr', 0, 0, u32(0), yazi(video ? 'vide' : 'soun'), bos(12), yazi('hohla\0')),
        kutu('minf', video ? tam('vmhd', 0, 1, bos(8)) : tam('smhd', 0, 0, bos(4)), kutu('dinf', tam('dref', 0, 0, u32(1), tam('url ', 0, 1))),
          kutu('stbl', tam('stsd', 0, 0, u32(1), t.giris), stts(t.sureler), ...(t.anahtar ? [tam('stss', 0, 0, u32(t.anahtar.length), dizi(t.anahtar))] : []), tam('stsc', 0, 0, u32(sc.length / 3), dizi(sc)), tam('stsz', 0, 0, u32(0), u32(D.length), dizi(D)), tam('stco', 0, 0, u32(ofs.length), dizi(ofs))))));
  }
  const RENK_NO = { bt709: 1, smpte170m: 6, bt470bg: 5, 'iec61966-2-1': 13, rgb: 0 };
  function avc1(en, boy, tarif, r) {
    const q = (x) => RENK_NO[x] ?? 1, colr = r && r.matrix ? kutu('colr', yazi('nclx'), u16(q(r.primaries)), u16(q(r.transfer)), u16(q(r.matrix)), u8(r.fullRange ? 128 : 0)) : bos(0);
    return kutu('avc1', bos(6), u16(1), bos(16), u16(en), u16(boy), u32(0x480000), u32(0x480000), u32(0), u16(1), bos(32), u16(24), u16(0xffff), kutu('avcC', tarif), colr);
  }
  function mp4a(hz, kanal, asc, hiz) {
    const t = (no, ...L) => { const i = bayt(...L); return bayt(u8(no, 0x80, 0x80, 0x80, i.length), i); };
    return kutu('mp4a', bos(6), u16(1), bos(8), u16(kanal), u16(16), bos(4), u32(hz << 16), tam('esds', 0, 0, t(3, u16(0), u8(0), t(4, u8(0x40, 0x15, 0, 0, 0), u32(hiz), u32(hiz), t(5, asc)), t(6, u8(2)))));
  }
  /** ADTS dosyası → paketler. Kodlayıcının başa koyduğu sessizlik (bas) oynatılırken atlanır */
  function adts(b, bas = 1024) {
    const HZ = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000], P = []; let i = 0, pr = 0, hz = 0, kn = 0;
    while (i + 7 <= b.length) { if (b[i] !== 0xff || (b[i + 1] & 0xf0) !== 0xf0) throw new Error('ses dosyası bozuk'); const n = ((b[i + 3] & 3) << 11) | (b[i + 4] << 3) | (b[i + 5] >> 5); pr = (b[i + 2] >> 6) + 1; hz = (b[i + 2] >> 2) & 15; kn = ((b[i + 2] & 1) << 2) | (b[i + 3] >> 6); if (n < 8 || i + n > b.length) break; P.push(b.subarray(i + (b[i + 1] & 1 ? 7 : 9), i + n)); i += n; }
    if (!P.length || !HZ[hz]) throw new Error('ses dosyası boş');
    return { P, hz: HZ[hz], kanal: kn, asc: u8((pr << 3) | (hz >> 1), ((hz & 1) << 7) | (kn << 3)), bas };
  }
  /** V: { en, boy, fps, tarif, renk, K: [{ b, anahtar }] }, S: adts() ya da null. İkisi birer saniyelik öbeklerle iç içe yazılır */
  function kutula(V, S) {
    const sn = V.K.length / V.fps, O = 90000, v = { tur: 'video', en: V.en, boy: V.boy, olcek: O, gorunen: Math.round(sn * O), sureler: V.K.map(() => O / V.fps), boylar: V.K.map((k) => k.b.length), anahtar: V.K.flatMap((k, i) => (k.anahtar ? [i + 1] : [])), giris: avc1(V.en, V.boy, V.tarif, V.renk), obek: [] }, L = [v], veri = [], yer = [[], []]; let s = null;
    if (S) { const n = Math.min(S.P.length, Math.ceil((sn * S.hz + S.bas) / 1024)); S = { ...S, P: S.P.slice(0, n) }; s = { tur: 'ses', olcek: S.hz, bas: S.bas, gorunen: Math.min(n * 1024 - S.bas, Math.round(sn * S.hz)), sureler: S.P.map(() => 1024), boylar: S.P.map((p) => p.length), obek: [], giris: mp4a(S.hz, S.kanal, S.asc, Math.round((S.P.reduce((t, p) => t + p.length, 0) * 8) / (n * 1024 / S.hz))) }; L.push(s); }
    let ofs = 0, a = 0; const ekle = (j, P) => { if (!P.length) return; yer[j].push(ofs); L[j].obek.push(P.length); for (const p of P) { veri.push(p); ofs += p.length; } };
    for (let k = 0; k < V.K.length; k += V.fps) { ekle(0, V.K.slice(k, k + V.fps).map((x) => x.b)); if (s) { const son = k + V.fps >= V.K.length, b = son ? S.P.length : Math.min(S.P.length, Math.ceil(((k / V.fps + 1) * S.hz) / 1024)); ekle(1, S.P.slice(a, b)); a = b; } }
    const ftyp = kutu('ftyp', yazi('isom'), u32(512), yazi('isomiso2avc1mp41')), moov = (bas) => kutu('moov', tam('mvhd', 0, 0, dizi([0, 0, 1000, Math.round(sn * 1000), 65536]), u16(256), bos(10), MATRIS, bos(24), u32(L.length + 1)), ...L.map((t, j) => iz(j + 1, t, yer[j].map((o) => o + bas)))), n0 = ftyp.length + moov(0).length + 8;
    return new Blob([ftyp, moov(n0), u32(ofs + 8), yazi('mdat'), ...veri], { type: 'video/mp4' });
  }

  /* ---- kodlama */
  const ADAY = [[1080, 1920, 'avc1.640028', 9e6], [1080, 1920, 'avc1.4d0028', 9e6], [1080, 1920, 'avc1.42e028', 9e6], [720, 1280, 'avc1.64001f', 5e6], [720, 1280, 'avc1.42e01f', 5e6]];
  const ayar_ = ([width, height, codec, bitrate], fps) => ({ codec, width, height, bitrate, framerate: fps, avc: { format: 'avc' }, latencyMode: 'quality' });
  /** Bu telefonun yazabildiği ayarlar, iyiden sadeye; hiç yoksa boş */
  let liste = null;
  async function destek(fps = 30) { if (typeof VideoEncoder !== 'function' || typeof VideoFrame !== 'function') return []; if (liste) return liste; const L = []; for (const a of ADAY) { try { const o = await VideoEncoder.isConfigSupported(ayar_(a, fps)); if (o.supported) L.push(ayar_(a, fps)); } catch { /* sıradaki */ } } return (liste = L); }
  const nefes = (ms = 0) => new Promise((r) => setTimeout(r, ms));
  /** Kodlayıcı bu kadar sessiz kalırsa takılmıştır */
  const TAKILDI = 20000;
  /**
   * o: { tv, ayar, sure, fps, ses: Uint8Array | null, ciz(c, t), ilerle(0..1), iptal(): boolean, bekle(): boolean }. Blob döner; vazgeçilince null.
   * tv: karelerin çizildiği tuval (önizleme de odur). bekle: uygulama arkadayken true, üretim durur.
   * Her kareden sonra sayfaya nefes verilir: ilerleme akar, dokunuş gecikmez. Kodlayıcı geride kalırsa beklenir, bellek şişmez
   */
  async function yaz({ tv = document.createElement('canvas'), ayar, sure, fps, ses, ciz, ilerle, iptal, bekle }) {
    tv.width = ayar.width; tv.height = ayar.height; const c = tv.getContext('2d', { alpha: false }), n = Math.round(sure * fps), K = []; let tarif = null, renk = null, hata = null, son = -1, canli = performance.now();
    const kod = new VideoEncoder({ output: (p, m) => { canli = performance.now(); const b = new Uint8Array(p.byteLength); p.copyTo(b); if (p.timestamp < son) hata = new Error('kareler sırasız'); son = p.timestamp; K.push({ b, anahtar: p.type === 'key' }); if (m?.decoderConfig?.description) { const x = m.decoderConfig; tarif = new Uint8Array(x.description instanceof ArrayBuffer ? x.description.slice(0) : x.description.buffer.slice(x.description.byteOffset, x.description.byteOffset + x.description.byteLength)); renk = x.colorSpace; } }, error: (x) => { hata = x; } });
    try {
      kod.configure(ayar);
      for (let k = 0; k < n; k++) {
        while (bekle?.() && !iptal?.()) { await nefes(250); canli = performance.now(); } if (iptal?.()) return null; if (hata) throw hata;
        ciz(c, k / fps); const f = new VideoFrame(tv, { timestamp: Math.round((k * 1e6) / fps), duration: Math.round(1e6 / fps) }); kod.encode(f, { keyFrame: k % (fps * 2) === 0 }); f.close();
        ilerle?.((k + 1) / n); await nefes(); while (kod.encodeQueueSize > 3 && !hata && !iptal?.()) { if (performance.now() - canli > TAKILDI) throw new Error('kodlayıcı takıldı'); await nefes(4); }
      }
      await Promise.race([kod.flush(), nefes(TAKILDI).then(() => { throw new Error('kodlayıcı takıldı'); })]); if (hata) throw hata; if (!tarif || K.length !== n) throw new Error(`eksik kare ${K.length}/${n}`);
      return kutula({ en: ayar.width, boy: ayar.height, fps, tarif, renk, K }, ses ? adts(ses) : null);
    } finally { try { if (kod.state !== 'closed') kod.close(); } catch { /* kapalı */ } }
  }
  return { destek, yaz, kutula, adts };
})();

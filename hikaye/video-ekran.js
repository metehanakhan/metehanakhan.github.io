/* Paylaşma penceresinin "Video" seçeneği: hazırlama, ilerleme, vazgeçme, önizleme ve hazır dosyanın uygulamaya verilmesi.
   Hazırlık yalnız pencere açıkken çalışır (hikâye o sırada durur). Yazamayan telefonda ve müziği daha gelmemiş ayda seçenek hiç çıkmaz, pencere eskisi gibidir */
/* exported VIDEOEKRAN */
const VIDEOEKRAN = (o) => {
  // o (oynat.js): { ac, kare, kapat, yaz, olay, donus, uyku(), kartaDon(mesaj) }
  const $ = (s) => document.querySelector(s), PARCA = 384 * 1024;
  let is = null, hazir = null, bozuk = false, al = null, url = '';
  const sesler = new Map();
  /** Ayın kısa müziği; yoksa null. fetch APK içindeki dosyayı (file://) açmaz, XHR açar */
  const ses = (d) => { const ad = d.yilMi ? 'yil' : String(d.m + 1).padStart(2, '0'); if (!sesler.has(ad)) sesler.set(ad, new Promise((r) => { const x = new XMLHttpRequest(); x.open('GET', `muzik/kisa/${ad}.aac`); x.responseType = 'arraybuffer'; x.onload = () => { const b = new Uint8Array(x.response || 0); r((x.status === 200 || x.status === 0) && b.length > 1000 && b[0] === 0xff && (b[1] & 0xf0) === 0xf0 ? b : null); }; x.onerror = () => r(null); x.send(); }).then((b) => { if (!b) sesler.delete(ad); return b; })); return sesler.get(ad); };
  /** Bu hikâyenin videosu yapılabilir mi */
  async function varMi(d) { if (bozuk || typeof VideoEncoder !== 'function') return false; try { const [b, Z] = await Promise.all([ses(d), o.yaz()]); return !!b && (await Z.destek(VIDEO.KARE)).length > 0; } catch { return false; } }
  const yuzde = (v) => { $('#vilerle').style.transform = `scaleX(${v})`; const n = Math.floor(v * 100); if (is && is.n !== n) { is.n = n; $('#vyuzde').textContent = `Hazırlanıyor, %${n}`; } };
  function goster(ne) { for (const x of ['#vkare', '#vfilm', '#vbar']) $(x).hidden = true; for (const x of ne) $(x).hidden = false; $('#hedef').classList.toggle('bekle', ne.includes('#vbar')); }
  /** Hazır dosyayı uygulamaya verir. Web'de olduğu gibi; telefonda parça parça, her parçanın cevabı beklenerek */
  async function ver(blob, ad, j) {
    if (!window.ReactNativeWebView) { o.olay({ tur: 'video', ad, blob }); return true; } const kac = Math.ceil(blob.size / PARCA);
    for (let no = 0; no < kac; no++) { if (j.birak) return false; const veri = await new Promise((r, h) => { const f = new FileReader(); f.onload = () => r(String(f.result).split(',')[1]); f.onerror = () => h(f.error); f.readAsDataURL(blob.slice(no * PARCA, (no + 1) * PARCA)); }); const oldu = await new Promise((r) => { const z = setTimeout(() => r(false), 15000); al = (c) => { if (c.ad === ad && c.no === no) { clearTimeout(z); r(c.oldu); } }; o.olay({ tur: 'videoParca', ad, no, kac, veri }); }); if (!oldu) throw new Error('dosya yazılamadı'); }
    return true;
  }
  function birak() { if (is) { is.birak = true; is = null; o.kapat(); o.olay({ tur: 'videoIs', suruyor: false }); } const f = $('#vfilm'); f.pause(); f.removeAttribute('src'); f.load(); if (url) { URL.revokeObjectURL(url); url = ''; } goster([]); }
  function film() { url = URL.createObjectURL(hazir.blob); const f = $('#vfilm'); f.src = url; f.muted = true; f.play().catch(() => {}); goster(['#vfilm']); }
  /** anahtar değişmediyse hazır olan yeniden yapılmaz */
  async function basla(d, ad, anahtar) {
    birak(); if (hazir?.anahtar === anahtar) { film(); return; } hazir = null; const j = (is = { birak: false, n: -1 }), dosya = `hohla-${d.id}-video.mp4`, tv = $('#vkare'); goster(['#vkare', '#vbar']); yuzde(0); o.olay({ tur: 'videoIs', suruyor: true });
    try {
      const Z = await o.yaz(), b = await ses(d), ayarlar = (await Z.destek(VIDEO.KARE)).slice(0, 3); let blob = null, hata = null;
      for (const ayar of ayarlar) {
        if (j.birak) return; try { const v = o.ac(d, { ad }), t0 = performance.now(); let dedi = false;
          blob = await Z.yaz({ tv, ayar, sure: v.sure, fps: VIDEO.KARE, ses: b, ciz: (c, t) => o.kare(c, v, t), iptal: () => j.birak, bekle: o.uyku, ilerle: (x) => { if (j.birak) return; yuzde(x * 0.97); if (!dedi && x > 0.1) { dedi = true; if ((performance.now() - t0) / x > 120000) o.donus('Bu telefonda biraz uzun sürecek. Beklemezsen Kart hazır.'); } } });
          if (blob || j.birak) break;
        } catch (x) { hata = x; }
      }
      if (j.birak) return; if (!blob) throw hata || new Error('video boş'); o.kapat(); if (!(await ver(blob, dosya, j)) || j.birak) return;
      yuzde(1); hazir = { anahtar, blob }; is = null; o.olay({ tur: 'videoIs', suruyor: false }); film(); o.donus('Videon hazır. Nereye koyalım?', true);
    } catch (x) { if (j.birak) return; bozuk = true; birak(); o.hata(x); o.kartaDon('Bu telefon videoyu hazırlayamadı. Kartın hazır.'); }
  }
  // Önizlemeye dokununca tam ekran ve sesli; yeniden dokununca küçülür, susar. Ayarlar'daki "Sesler" kapalıysa hep sessiz
  const tam = (v) => { const f = $('#vfilm'); if (f.hidden) return; f.muted = !v || !o.sesli(); if (v) { f.currentTime = 0; f.play().catch(() => {}); } };
  return { varMi, basla, birak, tam, suruyor: () => !!is, hazirMi: () => !is && !!hazir, alindi: (c) => al?.(c) };
};

/* Zil ve kâğıt sesleri. Ses dosyası yok, ikisi de burada üretilir. Kaydın kendisi burada ÇALMAZ, onu uygulama çalar. */
(function (g) {
  'use strict';
  let ctx;
  const baglam = () => {
    ctx = ctx || new (g.AudioContext || g.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return ctx;
  };
  const kip = (k) => {
    try {
      navigator.audioSession.type = k;
    } catch {}
  };
  /** Buğu'nun kendi zili: kapı tıklatır gibi iki yumuşak nota. "ambient" iPhone'un sessiz tuşuna uyar, sistem zili kullanılmaz. Titreşim olan telefonda aynı vuruşta hafif titrer */
  const NOTA = [440, 554.4, 440, 659.3];
  function tin(n, gelen) {
    try {
      const c = baglam();
      if (c.state !== 'running') return;
      /* daha dokunulmadı: notalar birikip bir anda çalmasın */ const t = c.currentTime + 0.01,
        G = gelen ? 0.15 : 0.06;
      if (gelen) {
        kip('ambient');
        navigator.vibrate?.(n % 2 ? 45 : 28);
      }
      for (const [f, g2, s] of [
        [NOTA[n], 1, 1.1],
        [NOTA[n] * 2, 0.22, 0.5],
        [NOTA[n] / 4, 0.7, 0.1],
      ]) {
        const o = c.createOscillator(),
          z = c.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        z.gain.setValueAtTime(0, t);
        z.gain.linearRampToValueAtTime(G * g2, t + 0.008);
        z.gain.exponentialRampToValueAtTime(0.0001, t + s);
        o.connect(z);
        z.connect(c.destination);
        o.start(t);
        o.stop(t + s + 0.05);
      }
    } catch {}
  }
  /** Kâğıt sesleri: kat hışırtısı, süzülüş, konma. Ses dosyası yok, gürültüden üretilir */
  let gur;
  function kagit(ne, i = 0) {
    try {
      const c = baglam();
      if (c.state !== 'running') return;
      /* daha dokunulmadı: notalar birikip bir anda çalmasın */ const t = c.currentTime + 0.01;
      if (!gur) {
        gur = c.createBuffer(1, c.sampleRate * 1.5, c.sampleRate);
        const d = gur.getChannelData(0);
        for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
      }
      const vur = (z, sure, f0, f1, G, q) => {
        const s = c.createBufferSource(),
          b = c.createBiquadFilter(),
          a = c.createGain();
        s.buffer = gur;
        b.type = 'bandpass';
        b.Q.value = q;
        b.frequency.setValueAtTime(f0, z);
        b.frequency.exponentialRampToValueAtTime(f1, z + sure);
        a.gain.setValueAtTime(0, z);
        a.gain.linearRampToValueAtTime(G, z + sure * 0.3);
        a.gain.exponentialRampToValueAtTime(0.0001, z + sure);
        s.connect(b);
        b.connect(a);
        a.connect(c.destination);
        s.start(z, (i * 0.17) % 0.4);
        s.stop(z + sure + 0.02);
      };
      if (ne === 'kat') {
        vur(t, 0.34, 2400 + 300 * (i % 3), 4200, 0.04, 0.8);
        vur(t + 0.2, 0.12, 5200, 3000, 0.05, 1.1);
      }
      if (ne === 'ucus') vur(t, i ? 1.6 : 1.1, i ? 380 : 700, i ? 760 : 320, 0.075, 0.9);
      if (ne === 'kon') {
        vur(t, 0.1, 900, 420, 0.09, 0.8);
        vur(t + 0.05, 0.3, 2600, 1800, 0.025, 0.8);
      }
    } catch {}
  }
  g.Cinla = { tin, kagit, baglam };
})(globalThis);

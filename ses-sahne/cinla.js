/* Gelen aramanın titremesi. Zilin sesini uygulama çalar ('arama-zili'); burada ses üretilmez. */
(function (g) {
  'use strict';
  g.Cinla = {
    /** Titreşim olan telefonda kapının her aralanışında hafif titrer */
    titre: (n) => {
      try {
        navigator.vibrate?.(n % 2 ? 45 : 28);
      } catch {}
    },
  };
})(globalThis);

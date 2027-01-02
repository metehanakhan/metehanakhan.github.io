// ÜRETİLDİ: scripts/gel-uret.mjs, kaynağı src/lib/ana-ekran.ts. Elle değiştirme.
"use strict";
const BASKA = /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|OPX\/|GSA\/|DuckDuckGo|Ddg\/|YaBrowser|Brave/;
const GOMULU = /Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Snapchat|musical_ly|BytedanceWebview|TikTok|Twitter|LinkedInApp|Pinterest|Line\/|MicroMessenger/i;
function yerBul({ ua, platform = '', dokunma, kisaKenar, anaEkrandan }) {
    if (anaEkrandan)
        return 'ana';
    const macGibi = /Macintosh/.test(ua) || platform === 'MacIntel';
    let iphone = /iPhone|iPod/.test(ua);
    if (!iphone) {
        if (/Android|Windows|CrOS|X11|Tizen|SMART-TV|iPad/i.test(ua))
            return 'degil';
        if (dokunma < 2 || kisaKenar >= 700)
            return 'degil';
        if (!macGibi || kisaKenar > 480)
            return 'belirsiz';
        iphone = true;
    }
    if (GOMULU.test(ua))
        return 'gomulu';
    if (BASKA.test(ua))
        return 'baska';
    return /Safari\//.test(ua) && /Version\//.test(ua) ? 'safari' : 'gomulu';
}
const KARSILAMA_ANLATTI = 'hohla.gel.safari';

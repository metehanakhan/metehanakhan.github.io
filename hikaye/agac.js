// ÜRETİLDİ: scripts/hikaye-uret.mjs, kaynağı src/lib/agac.ts. Elle değiştirme.
const AGAC = (() => {
"use strict";
function rasgele(tohum) {
    let s = Math.abs(Math.floor(tohum)) % 2147483646 || 7;
    return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
    };
}
function tohumla(metin) {
    let h = 2166136261;
    for (let i = 0; i < metin.length; i++)
        h = Math.imul(h ^ metin.charCodeAt(i), 16777619);
    return (h >>> 0) % 2147483646 || 7;
}
const RAD = Math.PI / 180;
const sinir = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const yumusak = (v) => {
    const t = sinir(v);
    return t * t * (3 - 2 * t);
};
function iskelet(tohum) {
    const r = rasgele(tohum);
    const l = [];
    const ekle = (ata, aci, boy, dogum, derin) => {
        l.push({ ata, aci, boy, dogum, derin, kalin: 0 });
        return l.length - 1;
    };
    const dal = (ata, aci, boy, dogum, derin) => {
        const n = derin === 1 ? 5 : derin === 2 ? 3 : 2;
        let bu = ata;
        let a = aci;
        let yan = r() > 0.5 ? 1 : -1;
        for (let i = 0; i < n; i++) {
            a += (90 - a) * (0.07 + r() * 0.08) + (r() - 0.5) * 16;
            const d = dogum + i * (derin === 1 ? 0.055 : 0.04);
            bu = ekle(bu, a, (boy / n) * (1.12 - i * 0.07), d, derin);
            if (derin < 3 && i >= (derin === 1 ? 1 : 0) && (i < n - 1 || derin === 1)) {
                dal(bu, a + yan * (34 + r() * 22), boy * (derin === 1 ? 0.46 : 0.5) * (1 - i * 0.08), d + 0.09, derin + 1);
                yan = -yan;
                if (r() > 0.62)
                    dal(bu, a + yan * (40 + r() * 20), boy * 0.32, d + 0.16, derin + 1);
            }
        }
    };
    let bu = -1;
    let a = 90 + (r() - 0.5) * 8;
    const egri = (r() > 0.5 ? 1 : -1) * (2.5 + r() * 3);
    let yan = r() > 0.5 ? 1 : -1;
    for (let i = 0; i < 6; i++) {
        a += i < 3 ? egri : -egri * 0.9;
        bu = ekle(bu, a, 0.092 - i * 0.005, -0.9, 0);
        if (i >= 2) {
            const alt = i - 2;
            dal(bu, 90 + yan * (64 - alt * 9 + r() * 8), 0.37 - alt * 0.035, -0.42 + (3 - alt) * 0.13, 1);
            yan = -yan;
            if (i >= 3) {
                dal(bu, 90 + yan * (58 - alt * 8 + r() * 10), 0.33 - alt * 0.035, -0.3 + (3 - alt) * 0.16, 1);
                yan = -yan;
            }
        }
    }
    dal(bu, 90 + (r() - 0.5) * 14, 0.24, -0.5, 1);
    const top = l.map(() => 0);
    for (let i = l.length - 1; i >= 0; i--) {
        const w2 = Math.max(top[i], 0.0026 ** 2);
        l[i].kalin = Math.sqrt(w2);
        if (l[i].ata >= 0)
            top[l[i].ata] += w2 * 1.04;
    }
    return l;
}
function buyut(isk, olgun) {
    const m = Math.max(0, olgun);
    const kat = 0.34 + 0.66 * yumusak(m * 1.05);
    const out = [];
    for (const p of isk) {
        const e = p.derin === 0 ? 0.42 + 0.58 * yumusak(m / 0.85) : yumusak((m - p.dogum) / 0.62);
        const ust = p.ata >= 0 ? out[p.ata] : null;
        const x0 = ust ? ust.x1 : 0;
        const y0 = ust ? ust.y1 : 0;
        const b = p.boy * e;
        const w1 = p.kalin * kat * (p.derin === 0 ? 0.86 : 0.35 + 0.65 * e);
        out.push({ x0, y0, x1: x0 + Math.cos(p.aci * RAD) * b, y1: y0 + Math.sin(p.aci * RAD) * b, w0: ust ? Math.min(ust.w1, w1 * 1.5) : w1 * 1.35, w1, e, derin: p.derin, aci: p.aci });
    }
    return out;
}
function yapraklar(dugumler, tohum, olgun, doluluk = 1) {
    const r = rasgele(tohum + 91);
    const m = sinir(olgun);
    const boy = 0.0205 - 0.004 * m;
    const out = [];
    for (const d of dugumler) {
        const uygun = d.derin >= 2 || (d.derin === 1 && d.e > 0.05);
        const n = d.derin === 3 ? 7 : d.derin === 2 ? 7 : 4;
        for (let i = 0; i < n; i++) {
            const t = r();
            const u = Math.sqrt(r());
            const f = r() * Math.PI * 2;
            const zar = r();
            const dn = r();
            if (!uygun || d.e < 0.12 || zar > doluluk)
                continue;
            const c = (0.03 + 0.022 * m) * (0.45 + 0.55 * d.e);
            const x = d.x0 + (d.x1 - d.x0) * t + Math.cos(f) * u * c;
            const y = d.y0 + (d.y1 - d.y0) * t + Math.sin(f) * u * c * 0.8 + c * 0.15;
            const isik = Math.sin(f) * u + (dn - 0.5) * 0.7;
            out.push({ x, y, r: boy * (0.75 + dn * 0.5) * (0.55 + 0.45 * d.e), aci: f + (dn - 0.5), ton: isik > 0.28 ? 2 : isik > -0.3 ? 1 : 0, zar });
        }
    }
    return out;
}
function kapsam(d) {
    let boy = 0;
    let en = 0;
    for (const p of d) {
        boy = Math.max(boy, p.y1);
        en = Math.max(en, Math.abs(p.x1));
    }
    return { boy: boy + 0.05, en: en + 0.05 };
}
return { tohumla, rasgele, iskelet, buyut, kapsam, yapraklar };
})();

"use strict";
/* =====================================================================
   SEGMENTOS: perfil, tus tiempos y archivos para competir en el Edge
   ===================================================================== */
let esfuerzos = null;
const SG = (() => {
  const R = 6371008.8, rad = Math.PI / 180, cache = new Map();
  const hav = (a, b, c, d) => { const x = Math.sin((c - a) * rad / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin((d - b) * rad / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  /* ---- recorrido comprimido: latitud, longitud (×1e5) y altitud (×10) ---- */
  const junta = p => { let o = "", u = [0, 0, 0]; for (const a of p) [Math.round(a[0] * 1e5), Math.round(a[1] * 1e5), Math.round(a[2] * 10)].forEach((v, k) => { let n = v - u[k]; u[k] = v; n = n < 0 ? ~(n << 1) : n << 1; while (n >= 32) { o += String.fromCharCode((32 | n & 31) + 63); n >>= 5; } o += String.fromCharCode(n + 63); }); return o; };
  const separa = g => { const v = [], a = [0, 0, 0]; let i = 0; while (i < g.length) { for (let k = 0; k < 3; k++) { let n = 0, d = 0, b; do { b = g.charCodeAt(i++) - 63; n |= (b & 31) << d; d += 5; } while (b >= 32); a[k] += n & 1 ? ~(n >> 1) : n >> 1; } v.push([a[0] / 1e5, a[1] / 1e5, a[2] / 10]); } return v; };
  function geo(s) {
    if (cache.has(s.id)) return cache.get(s.id);
    const p = separa(s.g), n = p.length, d = [0]; for (let i = 1; i < n; i++) d.push(d[i - 1] + hav(p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]));
    const len = d[n - 1], raw = x => { let a = 0, b = n - 1; while (b - a > 1) { const m = a + b >> 1; d[m] <= x ? a = m : b = m; } const w = d[b] - d[a]; return p[a][2] + (w ? (x - d[a]) / w : 0) * (p[b][2] - p[a][2]); };
    /* rejilla regular y suavizado: el GPS mete ruido en la altitud */
    const N = Math.max(10, Math.min(2000, Math.round(len / 10))), st = len / N, g = [], k = Math.max(1, Math.round(30 / st));
    for (let i = 0; i <= N; i++) g.push(raw(i * st));
    const e = g.map((_, i) => { const r = Math.min(k, i, N - i); let t = 0; for (let j = i - r; j <= i + r; j++) t += g[j]; return t / (2 * r + 1); });
    let up = 0, down = 0, max = 0; const w = Math.max(1, Math.min(N, Math.round(100 / st)));
    for (let i = 1; i <= N; i++) { const v = e[i] - e[i - 1]; v > 0 ? up += v : down -= v; if (i >= w) max = Math.max(max, (e[i] - e[i - w]) / (w * st) * 100); }
    const cut = [100, 200, 250, 500, 1000, 2000, 5000, 10000, 20000].find(c => len / c <= 10) || len / 10, at = x => e[Math.min(N, Math.round(x / st))], ch = [];
    for (let x = 0; x < len - 1;) { let y = Math.min(len, x + cut); if (len - y < cut * .4) y = len; ch.push({ a: x, b: y, g: (at(y) - at(x)) / (y - x) * 100 }); x = y; }
    const o = { p, d, len, N, st, e, up, down, max, avg: (e[N] - e[0]) / len * 100, ch, at }; cache.set(s.id, o); return o;
  }
  /* ---- ritmo a potencia constante: pendiente, rodadura y aire ---- */
  const ritmos = new Map();
  function ritmo(s, time, kg) {
    const kk = [s.id, time, kg, s.mtb ? 1 : 0].join(); if (ritmos.has(kk)) return ritmos.get(kk);
    const g = geo(s), crr = s.mtb ? .014 : .005, cda = s.mtb ? .42 : .34;
    const run = P => { const t = [0]; for (let i = 0; i < g.N; i++) { const sl = (g.e[i + 1] - g.e[i]) / g.st, c = 1 / Math.hypot(1, sl), F = kg * 9.81 * c * (sl + crr); let a = .3, b = 22; for (let j = 0; j < 20; j++) { const v = (a + b) / 2; v * (F + .56 * cda * v * v) < P * .975 ? a = v : b = v; } t.push(t[i] + g.st / a); } return t; };
    let lo = 0, hi = 2500; for (let i = 0; i < 22; i++) { const P = (lo + hi) / 2; run(P)[g.N] > time ? lo = P : hi = P; }
    const t = run((lo + hi) / 2), k = time / t[g.N], real = Math.abs(k - 1) < .02 && lo < 2400;
    const o = { P: real ? (lo + hi) / 2 : null, at: x => { const f = Math.min(g.N, x / g.st), i = Math.min(g.N - 1, f | 0); return (t[i] + (t[i + 1] - t[i]) * (f - i)) * k; } }; ritmos.set(kk, o); return o;
  }
  /* ritmo real de una salida tuya, con los 21 tiempos de paso que saca el motor */
  const real = (s, e) => { const L = geo(s).len, n = e.p.length - 1, k = e.t / e.p[n]; return x => { const f = Math.min(n, x / L * n), i = Math.min(n - 1, f | 0); return (e.p[i] + (e.p[i + 1] - e.p[i]) * (f - i)) * k; }; };
  /* ---- archivos ---- */
  const TB = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
  const crc32 = b => { let c = ~0; for (const x of b) c = TB[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; };
  const u8 = s => new TextEncoder().encode(s), le = (v, n) => Array.from({ length: n }, (_, i) => Math.floor((v < 0 ? v + 2 ** 32 : v) / 2 ** (8 * i)) & 255);
  const fitCrc = b => { const t = [0, 0xCC01, 0xD801, 0x1400, 0xF001, 0x3C00, 0x2800, 0xE401, 0xA001, 0x6C00, 0x7800, 0xB401, 0x5000, 0x9C01, 0x8801, 0x4400]; let c = 0; for (const x of b) for (const n of [x & 15, x >> 4]) c = c >> 4 & 0xFFF ^ t[c & 15] ^ t[n]; return c; };
  const corta = (s, n) => { while (u8(s).length > n) s = [...s].slice(0, -1).join(""); return s; };
  /* L: rivales [{n, tipo, time, at(x)}]; def: el que sale elegido */
  function fit(s, L, def) {
    const g = geo(s), P = g.p, n = P.length, out = [], sc = x => Math.round(x * 2 ** 31 / 180), now = Math.floor(Date.now() / 1000) - 631065600, uuid = idStrava(s) || s.id;
    const E = v => [0, [v]], B = v => [2, [v]], H = v => [0x84, le(v, 2)], I = v => [0x85, le(v, 4)], U = v => [0x86, le(v, 4)], Z = v => [0x8C, le(v, 4)], X = v => [7, [...u8(v), 0]], A = v => [0x86, v.flatMap(x => le(x, 4))];
    let prev = ""; const msg = (id, f) => { const df = [0x40, 0, 0, ...le(id, 2), f.length, ...f.flatMap(([k, [t, b]]) => [k, b.length, t])], k = df.join(); if (k !== prev) { out.push(...df); prev = k; } out.push(0); for (const [, [, b]] of f) for (const x of b) out.push(x); };
    msg(0, [[0, E(34)], [1, H(1)], [2, H(65534)], [3, Z(parseInt(s.id, 16) || 1)], [4, U(now)]]);
    msg(49, [[0, H(100)]]);
    msg(148, [[0, X(corta(s.n, 40))], [1, X(uuid)], [4, U(0)], [5, U(0)], [2, E(2)], [3, E(1)], [6, B(def)], [7, E(0)], [8, E(0)]]);
    L.forEach((l, i) => msg(149, [[254, H(i)], [0, X(l.n)], [4, U(Math.round(l.time * 1000))], [2, U(0)], [3, U(0)], [1, E(l.tipo)]]));
    const la = P.map(a => a[0]), lo = P.map(a => a[1]), t0 = L[def]?.time || 0;
    msg(142, [[254, H(0)], [253, U(now)], [2, U(now)], [65, X(uuid)], [3, I(sc(la[0]))], [4, I(sc(lo[0]))], [5, I(sc(la[n - 1]))], [6, I(sc(lo[n - 1]))], [7, U(t0 * 1000)], [8, U(t0 * 1000)], [9, U(Math.round(g.len * 100))], [25, I(sc(Math.max(...la)))], [26, I(sc(Math.max(...lo)))], [27, I(sc(Math.min(...la)))], [28, I(sc(Math.min(...lo)))], [21, H(Math.round(g.up))], [22, H(Math.round(g.down))], [0, E(9)], [1, E(1)], [23, E(2)]]);
    for (let i = 0; i < n; i++) msg(150, [[1, I(sc(la[i]))], [2, I(sc(lo[i]))], [3, U(Math.round(g.d[i] * 100))], ...(L.length ? [[5, A(L.map(l => Math.round(l.at(g.d[i]) * 1000)))]] : []), [254, H(i)], [4, H(Math.max(0, Math.round((g.at(g.d[i]) + 500) * 5)))]]);
    const h = [14, 0x10, ...le(2100, 2), ...le(out.length, 4), ...u8(".FIT")]; h.push(...le(fitCrc(h), 2)); const all = h.concat(out); return new Uint8Array(all.concat(le(fitCrc(all), 2)));
  }
  function zip(files) {
    const parts = [], cen = []; let off = 0; const D = new Date(), dt = [...le(D.getHours() << 11 | D.getMinutes() << 5 | D.getSeconds() >> 1, 2), ...le(D.getFullYear() - 1980 << 9 | D.getMonth() + 1 << 5 | D.getDate(), 2)];
    for (const [n, b] of files) { const nm = u8(n), c = [20, 0, 0, 0, 0, 0, ...dt, ...le(crc32(b), 4), ...le(b.length, 4), ...le(b.length, 4), ...le(nm.length, 2), 0, 0], h = new Uint8Array([80, 75, 3, 4, ...c, ...nm]); parts.push(h, b); cen.push(...[80, 75, 1, 2, 20, 0, ...c, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...le(off, 4), ...nm]); off += h.length + b.length; }
    return new Blob([...parts, new Uint8Array(cen), new Uint8Array([80, 75, 5, 6, 0, 0, 0, 0, ...le(files.length, 2), ...le(files.length, 2), ...le(cen.length, 4), ...le(off, 4), 0, 0])]);
  }
  /* ---- GPX ---- */
  function gpx(texto, fichero) {
    const x = new DOMParser().parseFromString(texto, "text/xml"); let q = [...x.getElementsByTagNameNS("*", "trkpt")]; if (!q.length) q = [...x.getElementsByTagNameNS("*", "rtept")];
    let p = q.map(e => [+e.getAttribute("lat"), +e.getAttribute("lon"), parseFloat(e.getElementsByTagNameNS("*", "ele")[0]?.textContent)]).filter(a => Math.abs(a[0]) <= 90 && Math.abs(a[1]) <= 180);
    p = p.filter((a, i) => !i || a[0] !== p[i - 1][0] || a[1] !== p[i - 1][1]); if (p.length < 2) throw new Error("vacío");
    if (p.length > 600) { const k = (p.length - 1) / 599, o = p; p = Array.from({ length: 600 }, (_, i) => o[Math.round(i * k)]); }
    const plano = !p.some(a => Number.isFinite(a[2])); let u = p.find(a => Number.isFinite(a[2]))?.[2] || 0; p = p.map(a => [a[0], a[1], u = Number.isFinite(a[2]) ? a[2] : u]);
    const g = junta(p), nom = (["trk", "rte", "metadata"].map(t => x.getElementsByTagNameNS("*", t)[0]?.getElementsByTagNameNS("*", "name")[0]?.textContent).find(Boolean) || fichero.replace(/\.[^.]+$/, "")).trim();
    return { plano, s: { id: crc32(u8(g)).toString(16).padStart(8, "0"), n: nom.slice(0, 60) || "Segmento", g, at: Date.now(), kom: 0, obj: 0, pr: 0, rival: "obj", mtb: false, link: "" } };
  }
  const idStrava = s => (String(s.link || "").match(/(\d{3,})(?!.*\d{3,})/) || [])[1];
  return { junta, separa, geo, ritmo, real, fit, zip, gpx, idStrava, fmt: s => { s = Math.round(s); const h = s / 3600 | 0, m = s % 3600 / 60 | 0, p = x => String(x).padStart(2, "0"); return h ? `${h}:${p(m)}:${p(s % 60)}` : `${m}:${p(s % 60)}`; },
    /* 745 → 7:45 · 10320 → 1:03:20 · también vale 7:45 */
    secs: t => { const d = String(t).replace(/\D/g, "").slice(-6); return +d ? +d.slice(-2) + 60 * +d.slice(-4, -2) + 3600 * +d.slice(-6, -4) : 0; } };
})();

const SGU = { g: null, co: "a", q: "", km: 0, ver: 30, ab: null, av: false, sel: null, orden: "new", ayuda: false };
const sgDe = id => Segmentos.segmentos.find(s => s.id === id);
const sgInt = s => esfuerzos?.e?.[s.id] || [];
/* Tu récord: el mejor de tus salidas o el que escribas tú, si es más rápido */
const sgPr = s => { const m = sgInt(s)[0]; return s.pr && (!m || s.pr < m.t) ? { t: s.pr, e: null } : m ? { t: m.t, e: m } : null; };
const sgKg = () => (panel?.peso || 70) + (Segmentos.conf.bici || 9);
function sgRivales(s) {
  const L = [], pr = sgPr(s), k = sgKg();
  if (s.obj) L.push({ k: "obj", n: "Objetivo", tipo: 8, time: s.obj, at: SG.ritmo(s, s.obj, k).at });
  if (s.kom) L.push({ k: "kom", n: "KOM", tipo: 5, time: s.kom, at: SG.ritmo(s, s.kom, k).at });
  if (pr) L.push({ k: "pr", n: "Mi récord", tipo: 7, time: pr.t, at: pr.e ? SG.real(s, pr.e) : SG.ritmo(s, pr.t, k).at });
  return L;
}
const sgCol = g => g < 1 ? "#4a6fc7" : g < 4 ? "#199e70" : g < 7 ? "#c98500" : g < 10 ? "#d95926" : g < 13 ? "#d03b3b" : "#8f1f3f";
const sgMini = s => { const g = SG.geo(s), lo = Math.min(...g.e), sp = Math.max(Math.max(...g.e) - lo, g.len * .015, 1); let p = "M0,34"; for (let i = 0; i <= 32; i++) p += `L${i * 2},${(32 - (g.e[Math.min(g.N, Math.round(i * g.N / 32))] - lo) / sp * 28).toFixed(1)}`; return `<svg width="64" height="34" viewBox="0 0 64 34" aria-hidden="true"><path d="${p}L64,34Z" fill="${sgCol(g.avg)}"/></svg>`; };
function sgPerfil(s) {
  const g = SG.geo(s), W = 340, H = 190, b = H - 22, lo = Math.min(...g.e), hi = Math.max(...g.e), sp = Math.max(hi - lo, g.len * .02, 8), x = d => d / g.len * W, y = e => b - 24 - (e - lo) / sp * (b - 24 - 26); let h = "";
  for (const c of g.ch) {
    const i0 = Math.round(c.a / g.st), i1 = Math.min(g.N, Math.round(c.b / g.st)), w = x(c.b - c.a), pasoI = Math.max(1, Math.floor((i1 - i0) / 40)); let p = `M${x(c.a).toFixed(1)},${b}`;
    for (let i = i0; i < i1; i += pasoI) p += `L${x(i * g.st).toFixed(1)},${y(g.e[i]).toFixed(1)}`; p += `L${x(c.b).toFixed(1)},${y(g.e[i1]).toFixed(1)}L${x(c.b).toFixed(1)},${b}Z`;
    h += `<path d="${p}" fill="${sgCol(c.g)}" stroke="#1D1E20" stroke-width="1.500"/>`;
    if (w > 20) h += `<text x="${x((c.a + c.b) / 2)}" y="${b - 7}" text-anchor="middle" font-size="12" font-weight="600" fill="#fff">${num(c.g, w > 34 ? 1 : 0)}</text>`;
    if (c.b < g.len && w > 28) h += `<text x="${x(c.b)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="#A3A19C">${num(c.b / 1000, 2)}</text>`;
  }
  return `<svg class="sgp" viewBox="0 0 ${W} ${H}" role="img" aria-label="Perfil con la pendiente de cada tramo, de ${num(g.e[0])} a ${num(g.e[g.N])} metros">${h}<text x="0" y="${Math.max(12, y(Math.max(...g.e.slice(0, Math.ceil(g.N * .15)))) - 7)}" font-size="12" fill="#F2F0EC">${num(g.e[0])} m</text><text x="${W}" y="${Math.max(12, y(Math.max(...g.e.slice(-Math.ceil(g.N * .15)))) - 7)}" text-anchor="end" font-size="12" fill="#F2F0EC">${num(g.e[g.N])} m</text></svg>`;
}
const sgNota = () => (cfg?.lesiones || []).some(l => l.activa) ? `<div class="note" style="margin:0 0 12px">Con la lesión activa, usa los segmentos para mirar y planificar. Ir a tope, solo cuando tu médico o tu fisio te lo permita.</div>` : "";
const sgAnade = t => `<label class="b pri nfile" style="width:100%;color:#0D1530;background:var(--acc)">${t}<input type="file" multiple aria-label="Archivos GPX" onchange="sgCarga(this)"></label>`;

/* ---------- Lista de Doogal (CSV): KOM, tus marcas y lo que pide cada tiempo ---------- */
const CARA = { N: "norte", NE: "noreste", E: "este", SE: "sureste", S: "sur", SW: "suroeste", W: "oeste", NW: "noroeste" };
const sgCsv = t => { const F = []; let f = [], c = "", q = false; t = t.replace(/^\uFEFF/, "") + "\n"; for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x !== '"') c += x; else if (t[i + 1] === '"') { c += x; i++; } else q = false; } else if (x === '"') q = true; else if (x === ",") { f.push(c); c = ""; } else if (x === "\n") { f.push(c.replace(/\r$/, "")); if (f.some(Boolean)) F.push(f); f = []; c = ""; } else c += x; } return F; };
function sgLeeCsv(t) {
  const [cab, ...F] = sgCsv(t), i = re => (cab || []).findIndex(h => re.test(h.trim())), c = { id: i(/^id$/i), n: i(/^name/i), d: i(/^distance/i), p: i(/grade/i), kom: i(/^kom/i), pr: i(/^(pr|pb|your|my)\b/i), a: i(/^athletes/i), c: i(/^category/i), r: i(/^bearing/i) };
  if (c.id < 0 || c.n < 0 || c.d < 0 || c.kom < 0) throw new Error("no es de Doogal");
  const v = (f, k) => c[k] < 0 ? "" : (f[c[k]] || "").trim(), nu = (f, k) => { const x = parseFloat(v(f, k)); return Number.isFinite(x) ? x : 0; };
  return F.filter(f => /^\d+$/.test(v(f, "id")) && nu(f, "d") > 0).map(f => ({ id: v(f, "id"), n: v(f, "n").slice(0, 80) || "Segmento", d: Math.round(nu(f, "d")), p: Math.round(nu(f, "p") * 10) / 10, kom: nu(f, "kom"), a: nu(f, "a"), c: v(f, "c"), r: v(f, "r"), ...(nu(f, "pr") ? { pr: nu(f, "pr") } : {}) }));
}
/* Vatios a pendiente media constante, solo y sin viento; y el tiempo que saldría a unos vatios dados */
const cW = (c, t) => { const v = c.d / t, q = c.p / 100, k = 1 / Math.hypot(1, q); return Math.max(0, v * (sgKg() * 9.81 * k * (q + .005) + .56 * .34 * v * v) / .975); };
const cT = (c, w) => { let a = 1, b = 36000; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; cW(c, m) > w ? a = m : b = m; } return b; };
/* Más vatios por kilo de los que da un profesional en ese tiempo: suele ser coche, moto o GPS mal cortado */
const cRaro = c => { if (!c.kom) return false; const v = c.d / c.kom * 3.6; if (c.p < 2) return v > (c.p < -2 ? 90 : 62); const w = cW(c, c.kom) / sgKg(), P = [[10, 19], [30, 14], [60, 10], [180, 7.5], [300, 6.8], [1200, 5.9], [3600, 5.3], [36000, 4.6]]; let i = P.findIndex(q => c.kom <= q[0]); if (i < 1) i = 1; const [a, x] = P[i - 1], [b, y] = P[i], f = Math.max(0, Math.min(1, Math.log(c.kom / a) / Math.log(b / a))); return w > (x + (y - x) * f) * 1.08; };
const cGpx = c => Segmentos.segmentos.find(s => SG.idStrava(s) === c.id);
const cPr = c => { const g = cGpx(c), m = g && sgPr(g)?.t; return Math.min(c.pr || 1e9, m || 1e9) % 1e9; };
const cGrupo = c => !c.kom ? "sin" : c.p >= 2 ? "sub" : "res";
const cPon = (id, k, v) => { Segmentos.haz({ op: "cset", id, k, v }); pintar(); };
const cSube = t => `<label class="b nfile" style="width:100%">${t}<input type="file" aria-label="Archivo CSV de Doogal" onchange="cCarga(this)"></label>`;
async function cCarga(inp) {
  const f = inp.files[0]; inp.value = ""; if (!f) return;
  try { const l = sgLeeCsv(await f.text()), ya = new Set(Segmentos.cat.map(c => c.id)), n = l.filter(c => !ya.has(c.id)).length; if (!l.length) throw new Error("vacío"); Segmentos.haz({ op: "cat", l }); pintar(); toast(`${n} ${n === 1 ? "segmento nuevo" : "segmentos nuevos"} y ${l.length - n} al día. Tus marcas siguen igual.`, 5000); }
  catch (e) { console.warn(e); toast("No he podido leerlo. Tiene que ser el CSV de Doogal.", 5000); }
}
function cBorra(b, id) { if (b.textContent !== "¿Seguro?") { b.textContent = "¿Seguro?"; return; } Segmentos.haz({ op: "cdel", id }); pintar(); }
function vCat(c) {
  const ftp = panel?.ftp, kg = panel?.peso || 70, pr = cPr(c), g = cGpx(c), sub = c.kom && c.p >= 2, vel = t => num(c.d / t * 3.6, 1) + " km/h";
  const pide = t => { const w = cW(c, t); return `${vel(t)}${c.p >= 2 ? ` · unos ${num(Math.round(w / 5) * 5)} W${ftp ? ` · ${num(w / ftp * 100)} % de tu FTP` : ""}` : ""}`; }, fila = (n, t, x) => `<div class="fest"><div class="sp"><b>${n}</b><div class="mut sm">${x || pide(t)}</div></div><b>${SG.fmt(t)}</b></div>`;
  const campo = (k, n) => `<label>${n}<input inputmode="numeric" autocomplete="off" placeholder="0:00" value="${c[k] ? SG.fmt(c[k]) : ""}" onchange="cPon('${c.id}','${k}',SG.secs(this.value))"></label>`;
  const frase = pr && c.kom ? pr <= c.kom ? "Tu tiempo iguala o mejora este KOM." : `Estás a ${SG.fmt(pr - c.kom)} del KOM.${c.obj ? pr > c.obj ? ` Para tu objetivo te faltan ${SG.fmt(pr - c.obj)}.` : " Tu objetivo ya lo has cumplido." : ""}` : "";
  return `<details class="card sal" ${SGU.ab === c.id ? "open" : ""} ontoggle="if(this.open)SGU.ab='${c.id}';else if(SGU.ab==='${c.id}')SGU.ab=null"><summary><span class="cpen" style="background:${sgCol(c.p)}">${num(c.p, 1)} %</span><div class="sp"><b>${esc(c.n)}</b><div class="mut sm">${num(c.d / 1000, 2)} km${/^\d|HC/.test(c.c) ? ` · ${c.c === "HC" ? "categoría especial" : `${c.c}ª categoría`}` : ""}</div></div><div class="der"><b>${c.kom ? SG.fmt(c.kom) : "–"}</b><div class="mut sm">${pr ? `tú ${SG.fmt(pr)}` : cRaro(c) ? "KOM dudoso" : c.kom ? "KOM" : "sin KOM"}</div></div></summary>
    <div style="margin-top:12px"><button class="b" style="width:100%;margin-bottom:12px" aria-pressed="${!!c.fav}" onclick="cPon('${c.id}','fav',${!c.fav})">${c.fav ? "Quitar de mis segmentos" : "Guardar en mis segmentos"}</button>${cRaro(c) ? `<div class="note" style="margin:0 0 12px">Este KOM no es creíble: pide más vatios de los que da un profesional. Suele ser un coche, una moto o un fallo del GPS.</div>` : ""}${frase ? `<p class="res" style="margin-bottom:12px">${frase}</p>` : ""}<div class="sgt">${campo("pr", "Mi tiempo")}${campo("obj", "Mi objetivo")}</div>
    ${c.kom ? fila("KOM", c.kom) : ""}${c.obj ? fila("Mi objetivo", c.obj) : ""}${pr ? fila("Mi tiempo", pr) : ""}${sub && ftp ? fila("A ritmo de FTP", cT(c, ftp), `${vel(cT(c, ftp))} · ${num(ftp)} W: lo que tardarías, estimado`) : ""}
    <p class="ayuda">${[CARA[c.r] && `Va hacia el ${CARA[c.r]}`, c.a && `lo han hecho ${num(c.a)} ciclistas`].filter(Boolean).join(" y ")}${CARA[c.r] || c.a ? ". " : ""}${c.kom ? "" : "Doogal no trae su KOM: tócalo en su mapa y vuelve a descargar el CSV."}</p>
    ${g ? `<button class="b" style="width:100%;margin:4px 0 8px" onclick="sgAbre('${g.id}')">Ver en el mapa</button>` : `<label class="b nfile" style="width:100%;margin:4px 0 8px">Ver en el mapa: subir su GPX<input type="file" aria-label="GPX de ${esc(c.n)}" onchange="sgCarga(this,'${c.id}')"></label><p class="ayuda" style="margin-top:0">Descárgalo en Doogal, en la ficha del segmento. Así también busco tus tiempos en tus salidas.</p>`}
    <div class="row"><a class="lnk" href="https://www.strava.com/segments/${c.id}" target="_blank" rel="noopener">Ver en Strava</a><span class="sp"></span><button class="lnk" onclick="cBorra(this,'${c.id}')">Quitar</button></div></div></details>`;
}
function vSegmentos() {
  const s = SGU.sel && sgDe(SGU.sel); if (s) return vSegmento(s);
  const l = Segmentos.cat, G = { sub: [], res: [], sin: [] }; l.forEach(c => G[cGrupo(c)].push(c));
  const ay = `<ol class="sgay"><li><a href="https://www.doogal.co.uk/SegmentExplorer" target="_blank" rel="noopener">Abre Doogal</a> y mueve el mapa a tu zona.</li><li>Toca los segmentos en gris que te interesen: así carga su KOM.</li><li>Descarga el CSV y súbelo aquí.</li></ol>`;
  const av = `<details class="card" ${SGU.av ? "open" : ""} ontoggle="SGU.av=this.open"><summary style="margin:0">Avanzado: perfil con GPX y Garmin Edge</summary><div style="margin-top:12px">${vSegGpx()}</div></details>`, fin = `<p class="ayuda" id="sgest">${Segmentos.estado()}</p>`;
  if (!l.length) return `<div class="card"><p class="res">Sube la lista de segmentos de tu zona y verás el KOM y qué necesitas para acercarte.</p>${ay}${cSube("Subir CSV")}</div>${av}${fin}`;
  G.fav = l.filter(c => c.fav || c.pr || c.obj);
  if (SGU.g == null || (SGU.g !== "fav" && !G[SGU.g].length)) SGU.g = ["fav", "sub", "res", "sin"].find(k => G[k].length);
  const O = [["a", "Más populares"], ...(SGU.g === "sub" || SGU.g === "fav" ? [["facil", "KOM más asequible"]] : []), ["d", "Más largos"], ["p", "Más pendiente"], ["n", "Nombre"]].filter(q => SGU.g !== "sin" || q[0] !== "a");
  if (!O.some(q => q[0] === SGU.co)) SGU.co = O[0][0];
  return sgNota() + `<input id="cq" type="search" autocomplete="off" enterkeyhint="search" aria-label="Buscar segmento" placeholder="Buscar: Palomas, Siles, Tranco" value="${esc(SGU.q)}" oninput="SGU.q=this.value;SGU.ver=30;cPinta()">
    <div class="sems" style="margin-top:12px">${[["fav", "Mis segmentos"], ["sub", "Subidas"], ["res", "Llano y bajadas"], ["sin", "Sin KOM"]].filter(([k]) => k === "fav" || G[k].length).map(([k, n]) => `<button class="${SGU.g === k ? "on" : ""}" aria-pressed="${SGU.g === k}" onclick="SGU.g='${k}';SGU.ver=30;pintar()">${n} (${num(G[k].length)})</button>`).join("")}</div>
    <div class="cfil"><label>Ordenar<select onchange="SGU.co=this.value;SGU.ver=30;cPinta()">${O.map(([k, n]) => `<option value="${k}" ${SGU.co === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <label>Distancia<select onchange="SGU.km=+this.value;SGU.ver=30;cPinta()">${[["Todas", 0], ["Menos de 1 km", 1], ["De 1 a 3 km", 2], ["De 3 a 8 km", 3], ["Más de 8 km", 4]].map(([n, k]) => `<option value="${k}" ${SGU.km === k ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>
    <div id="clista">${cLista()}</div>
    <details class="card"><summary style="margin:0">Añadir segmentos o actualizar los KOM</summary>${ay}${cSube("Subir CSV")}<p class="ayuda">Se añaden los nuevos y se actualizan los que ya tienes. Tus tiempos y objetivos no se tocan.</p></details>${av}${fin}`;
}
const cPinta = () => { const e = document.querySelector("#clista"); if (e) e.innerHTML = cLista(); };
function cLista() {
  const q = llano(SGU.q).split(/\s+/).filter(Boolean), km = [null, [0, 1e3], [1e3, 3e3], [3e3, 8e3], [8e3, 1e9]][SGU.km], pop = (a, b) => (b.a || 0) - (a.a || 0), w = c => c.kom && !cRaro(c) ? cW(c, c.kom) : 1e9;
  let x = Segmentos.cat.filter(c => (SGU.g === "fav" ? c.fav || c.pr || c.obj : cGrupo(c) === SGU.g) && (!km || (c.d >= km[0] && c.d < km[1])) && (!q.length || q.every(p => llano(c.n).includes(p))));
  if (SGU.co === "facil") { const m = new Map(x.map(c => [c, w(c)])); x.sort((a, b) => m.get(a) - m.get(b)); } else x.sort({ a: pop, d: (a, b) => b.d - a.d, p: (a, b) => b.p - a.p, n: (a, b) => a.n.localeCompare(b.n, "es") }[SGU.co]);
  const pie = { sub: "Los vatios son aproximados: suponen que vas solo, por asfalto, sin viento y con la pendiente media. En pista o senda cuesta más.", res: "En bajada, el KOM es solo un dato: no merece la pena arriesgar en carretera abierta.", sin: "Para tener su KOM, tócalos en el mapa de Doogal y vuelve a descargar el CSV." }[SGU.g];
  if (!x.length) return `<div class="card empty">${SGU.g === "fav" && !q.length && !km ? "Aquí irán los que guardes. Busca una subida que hagas, ábrela y pulsa «Guardar en mis segmentos»." : "Ninguno coincide. Prueba con otra palabra o mira en las otras pestañas."}</div>`;
  return `<p class="ayuda" style="margin:0 0 10px">${num(x.length)} ${x.length === 1 ? "segmento" : "segmentos"}</p>${x.slice(0, SGU.ver).map(vCat).join("")}${x.length > SGU.ver ? `<button class="b" style="width:100%;margin-bottom:12px" onclick="SGU.ver+=30;cPinta()">Ver más</button>` : ""}${pie ? `<p class="ayuda" style="margin:0 0 14px">${pie}</p>` : ""}`;
}
function vSegGpx() {
  const l = [...Segmentos.segmentos], g = SG.geo, gap = s => { const p = sgPr(s); return s.kom && p ? p.t / s.kom : 99; };
  l.sort({ new: (a, b) => b.at - a.at, n: (a, b) => a.n.localeCompare(b.n, "es"), len: (a, b) => g(b).len - g(a).len, pend: (a, b) => g(b).avg - g(a).avg, kom: (a, b) => gap(a) - gap(b) }[SGU.orden]);
  const ay = `<ol class="sgay"><li><a href="https://www.doogal.co.uk/SegmentExplorer" target="_blank" rel="noopener">Abre Doogal</a> y conéctalo con tu Strava.</li><li>Busca el segmento en el mapa y descarga su GPX.</li><li>Vuelve aquí y pulsa «Añadir GPX».</li></ol>`;
  if (!l.length) return `<div><p class="sm" style="margin:0">Solo si quieres el perfil de un segmento, tus tiempos sacados del GPS o competir con él en el Edge.</p>${ay}${sgAnade("Añadir GPX")}</div>`;
  return `<div style="margin-bottom:12px">${sgAnade("Añadir GPX")}</div>
    <div class="sems">${[["new", "Recientes"], ["kom", "Más cerca del KOM"], ["pend", "Pendiente"], ["len", "Distancia"], ["n", "Nombre"]].map(([k, n]) => `<button class="${SGU.orden === k ? "on" : ""}" aria-pressed="${SGU.orden === k}" onclick="SGU.orden='${k}';pintar()">${n}</button>`).join("")}</div>
    ${l.map(s => { const q = g(s), p = sgPr(s); return `<button class="card sgit" onclick="sgAbre('${s.id}')">${sgMini(s)}<span><b>${esc(s.n)}</b><span class="mut sm">${num(q.len / 1000, 2)} km al ${num(q.avg, 1)} %${s.kom ? ` · KOM ${SG.fmt(s.kom)}` : ""}</span></span><span class="der"><b>${p ? SG.fmt(p.t) : "–"}</b><span class="mut sm">${p ? "tu récord" : "sin tiempo"}</span></span></button>`; }).join("")}
    ${sgPend()}<button class="b" style="width:100%" onclick="sgTodos()">Guardar todos para el Edge</button>
    <h2>Pasarlos al Edge</h2><div class="card">${sgPasos()}</div>
    <details class="card"><summary style="margin:0">Cómo añadir más segmentos</summary>${ay}<label for="sgb">Peso de tu bici y equipo (kg)</label><input id="sgb" type="number" inputmode="decimal" min="4" max="40" step="0.5" value="${Segmentos.conf.bici || 9}" onchange="const v=+this.value;if(v>=4&&v<=40){Segmentos.haz({op:'conf',k:'bici',v});pintar()}"><p class="ayuda">Sirve para calcular los vatios.</p></details>`;
}
const sgPend = () => { const n = Segmentos.segmentos.filter(s => !Object.values(esfuerzos?.vistas || {}).some(v => v.includes(s.id))).length, p = esfuerzos?.pendientes || 0;
  return n || p ? `<div class="note" style="margin:0 0 12px">${n ? "Busco tus tiempos en las salidas del último año. Pulsa «Actualizar ahora» en Hoy o espera a la próxima hora." : `Quedan ${p} salidas por revisar. Se completan solas cada hora.`}</div>` : ""; };
const sgPasos = () => `<ol class="sgay"><li>Pon un KOM o un objetivo a cada segmento.</li><li>Guarda los archivos${window.AppEntrenos?.guardar ? ": quedan en Descargas, carpeta Edge" : ""}.</li><li>Conecta el Edge por USB a un ordenador y copia los <b>.fit</b> en <b>Garmin/NewFiles</b>.</li><li>Desconéctalo y enciéndelo: aparecerán en sus segmentos.</li></ol><p class="ayuda">Si no salen, deja activados en Garmin Connect los segmentos de Garmin en lugar de los de Strava. Si cambias un tiempo, borra el segmento del Edge y copia el archivo nuevo.</p>`;

function vSegmento(s) {
  const g = SG.geo(s), pr = sgPr(s), I = sgInt(s), R = sgRivales(s), kg = panel?.peso || 70, ftp = panel?.ftp, W = t => SG.ritmo(s, t, sgKg()).P;
  const pide = [...R].sort((a, b) => a.time - b.time).map(r => { const w = r.k === "pr" && pr.e?.w ? pr.e.w : W(r.time); return `<div class="fest"><div class="sp"><b>${r.n}</b><div class="mut sm">${num(g.len / r.time * 3.6, 1)} km/h${w ? ` · ${r.k === "pr" && pr.e?.w ? "" : "unos "}${num(w)} W · ${num(w / kg, 1)} W/kg${ftp ? ` · ${num(w / ftp * 100)} % de tu FTP` : ""}` : ""}</div></div><b>${SG.fmt(r.time)}</b></div>`; }).join("");
  const dif = pr && s.obj ? (pr.t > s.obj ? `Te faltan ${SG.fmt(pr.t - s.obj)} para tu objetivo.` : "Tu objetivo ya lo has cumplido.") : pr && s.kom && pr.t > s.kom ? `Estás a ${SG.fmt(pr.t - s.kom)} del KOM.` : "";
  const col = R.slice(0, 3), id = SG.idStrava(s), campo = (k, n) => `<label>${n}<input inputmode="numeric" autocomplete="off" placeholder="0:00" value="${s[k] ? SG.fmt(s[k]) : ""}" onchange="sgPon('${s.id}','${k}',SG.secs(this.value))"></label>`;
  const ult = [...I].sort((a, b) => a.f < b.f ? 1 : -1);
  return `<button class="lnk" onclick="sgAbre(null)">Ver todos los segmentos</button>
    <input class="sgn" aria-label="Nombre del segmento" maxlength="60" value="${esc(s.n)}" onchange="sgPon('${s.id}','n',this.value.trim()||'Segmento')">
    <div class="chips c4">${[[num(g.len / 1000, 2), "km"], [num(g.up), "m subida"], [num(g.avg, 1) + " %", "Media"], [num(g.max, 1) + " %", "Máx. 100 m"]].map(([v, k]) => `<div class="chip"><b>${v}</b><span>${k}</span></div>`).join("")}</div>
    ${sgVisor(s)}<div class="card">${sgPerfil(s)}<p class="ayuda" style="margin-bottom:0">Los números son la pendiente media de cada tramo, en %.</p></div>${sgNota()}
    <div class="card"><div class="sgt">${campo("kom", "KOM")}${campo("obj", "Mi objetivo")}</div><p class="ayuda">Escribe solo los números: 745 es 7:45. El KOM lo ves en la ficha del segmento en Strava.</p>
      ${pide}${dif ? `<p class="res" style="margin:12px 0 0">${dif}</p>` : ""}${R.length ? `<p class="ayuda">Vatios calculados para ti, solo y sin viento. ${pr?.e?.w ? "Los de tu récord son los que mediste." : ""}</p>` : ""}</div>
    <h2>Tus pasos por aquí</h2><div class="card">${I.length ? `${I.length > 1 ? `<p class="res">${I.length} veces. La última, ${ult[0].t === I[0].t ? "tu mejor tiempo" : `a ${SG.fmt(ult[0].t - I[0].t)} de tu récord`}.</p>` : ""}${I.slice(0, 8).map((e, i) => `<div class="fest"><div class="sp"><b>${esc(e.n)}</b><div class="mut sm">${fechaBonita(e.f.slice(0, 10))}/${e.f.slice(0, 4)}${e.w ? ` · ${e.w} W` : ""}${e.fc ? ` · ${e.fc} ppm` : ""}</div></div><b ${i ? "" : 'style="color:var(--acc)"'}>${SG.fmt(e.t)}</b></div>`).join("")}<p class="ayuda">Sacados del GPS: pueden variar unos segundos respecto a Strava.</p>`
      : `<p class="sm" style="margin:0">${Object.values(esfuerzos?.vistas || {}).some(v => v.includes(s.id)) ? `Aún no hay ninguna salida tuya que lo haga entero${esfuerzos.pendientes ? `, y quedan ${esfuerzos.pendientes} por revisar` : ""}.` : "Busco tus tiempos en la próxima actualización. Para no esperar, pulsa «Actualizar ahora» en Hoy."}</p>`}
      <details style="margin-top:8px"><summary class="sm">Escribir mi récord a mano</summary><div class="sgt">${campo("pr", "Mi récord en Strava")}</div></details></div>
    ${col.length ? `<h2>Tiempos de paso</h2><div class="card"><table class="tt"><tr><th>Km</th><th>Pend.</th>${col.map(r => `<th>${r.n}</th>`).join("")}</tr>${g.ch.map(c => `<tr><td>${num(c.b / 1000, 2)}</td><td>${num(c.g, 1)} %</td>${col.map(r => `<td>${SG.fmt(r.at(c.b))}</td>`).join("")}</tr>`).join("")}</table></div>` : ""}
    <h2>Competir con el Edge</h2><div class="card"><div class="sub">Rival que saldrá elegido</div><div class="sems">${[["obj", "Mi objetivo"], ["kom", "KOM"], ["pr", "Mi récord"]].map(([k, n]) => `<button class="${s.rival === k ? "on" : ""}" aria-pressed="${s.rival === k}" ${R.some(r => r.k === k) ? "" : "disabled"} onclick="sgPon('${s.id}','rival','${k}')">${n}</button>`).join("")}</div>
      <div class="sub">Terreno</div><div class="sems"><button class="${s.mtb ? "" : "on"}" onclick="sgPon('${s.id}','mtb',false)">Carretera</button><button class="${s.mtb ? "on" : ""}" onclick="sgPon('${s.id}','mtb',true)">Pista o MTB</button></div>
      <button class="b pri" style="width:100%" ${R.length ? "" : "disabled"} onclick="sgBaja('${s.id}')">Guardar para el Edge</button>${R.length ? "" : `<p class="ayuda">Pon antes un KOM o un objetivo.</p>`}<details style="margin-top:12px"><summary class="sm">Cómo pasarlo al Edge</summary>${sgPasos()}</details></div>
    <details class="card"><summary style="margin:0">Enlace de Strava y borrar</summary><label for="sgl">Enlace o número del segmento</label><input id="sgl" inputmode="url" autocomplete="off" value="${esc(s.link)}" onchange="sgPon('${s.id}','link',this.value.trim().slice(0,200))">
      <div class="row" style="margin-top:12px">${id ? `<a class="lnk" href="https://www.strava.com/segments/${id}" target="_blank" rel="noopener">Ver en Strava</a>` : ""}<span class="sp"></span><button class="lnk" onclick="sgBorra(this,'${s.id}')">Borrar segmento</button></div></details><p class="ayuda" id="sgest">${Segmentos.estado()}</p>`;
}
/* Mapa animado: a tu ritmo real si ya hay un intento tuyo; si no, solo el recorrido */
function sgVisor(s) {
  const k = "seg-" + s.id, e = sgInt(s)[0], g = SG.geo(s), cl = e ? e.a + e.t : "", v = RC.datos.get(k);
  if (!v || v.cl !== cl) {
    const r = { g: s.g, d: g.d.map(Math.round), t: g.d.map(() => 0), sinT: !e, cl, nota: e ? `Así fue tu mejor intento, el ${fechaBonita(e.f.slice(0, 10))}/${e.f.slice(0, 4)}: ${SG.fmt(e.t)}.` : "Cuando encuentre un paso tuyo por aquí, lo verás a tu ritmo real." };
    if (e) { const at = SG.real(s, e), z = g.len / 24; r.t = g.d.map(at); r.v = g.d.map(x => { const a = Math.max(0, x - z), b = Math.min(g.len, x + z); return Math.round((b - a) / Math.max(.1, at(b) - at(a)) * 36) / 10; }); }
    RC.datos.set(k, rcPrepara(r));
  }
  return rcVisor(k);
}
/* ---------- Acciones ---------- */
function sgAbre(id) { SGU.sel = id; RC.p = 0; RC.anda = false; pintar(); scrollTo(0, 0); }
function sgPon(id, k, v) { if (sgDe(id)?.[k] === v) return; Segmentos.haz({ op: "set", id, k, v }); pintar(); }
function sgBorra(b, id) { if (b.textContent !== "¿Seguro?") { b.textContent = "¿Seguro?"; return; } Segmentos.haz({ op: "del", id }); sgAbre(null); toast("Segmento borrado"); }
async function sgCarga(inp, cid) {
  if (cid) {
    const f = inp.files[0], c = Segmentos.cat.find(x => x.id === cid); inp.value = ""; if (!f || !c) return; let r;
    try { r = SG.gpx(await f.text(), f.name); } catch { return toast("No he podido leerlo. Tiene que ser un GPX.", 4500); }
    const L = SG.geo(r.s).len; if (Math.abs(L - c.d) > c.d * .15 + 50) return toast(`Ese GPX mide ${num(L / 1000, 2)} km y este segmento ${num(c.d / 1000, 2)} km. Parece otro.`, 6000);
    const y = sgDe(r.s.id); if (y) Segmentos.haz({ op: "set", id: y.id, k: "link", v: cid }); else Segmentos.haz({ op: "add", s: { ...r.s, n: c.n.trim().slice(0, 60), link: cid, kom: c.kom, obj: c.obj || 0, pr: c.pr || 0 } });
    if (!c.fav) Segmentos.haz({ op: "cset", id: cid, k: "fav", v: true }); return sgAbre(r.s.id);
  }
  const ff = [...inp.files]; inp.value = ""; let n = 0, dup = 0, plano = false, uno = null; const mal = [];
  for (const f of ff) try { const r = SG.gpx(await f.text(), f.name); plano ||= r.plano; uno = r.s.id; const c = Segmentos.cat.find(c => c.n.trim() === r.s.n && Math.abs(c.d - SG.geo(r.s).len) < c.d * .05); if (c) Object.assign(r.s, { link: c.id, kom: c.kom, obj: c.obj || 0 }); if (sgDe(r.s.id)) dup++; else { Segmentos.haz({ op: "add", s: r.s }); n++; } } catch { mal.push(f.name); }
  if (ff.length === 1 && uno) SGU.sel = uno; pintar();
  toast([n && (n === 1 ? "Segmento añadido." : `${n} segmentos añadidos.`), dup && "Ya lo tenías: conservo tus tiempos.", plano && "El GPX no trae altitud: el perfil saldrá plano.", mal.length && `No he podido leer ${mal.join(", ")}. Tiene que ser un GPX.`].filter(Boolean).join(" ") || "No has elegido ningún archivo.", 5000);
}
const sgArchivo = s => { const R = sgRivales(s); return SG.fit(s, R, Math.max(0, R.findIndex(r => r.k === s.rival))); };
const sgNom = s => (s.n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "segmento") + "-" + s.id.slice(0, 4) + ".fit";
function sgGuarda(l) {
  const ap = window.AppEntrenos;
  if (ap?.guardar) { const ok = l.filter(([n, b]) => { let t = ""; for (const x of b) t += String.fromCharCode(x); return ap.guardar(n, btoa(t)); }).length; return toast(ok === l.length ? `${ok === 1 ? "Archivo guardado" : ok + " archivos guardados"} en Descargas, carpeta Edge.` : "No he podido guardar el archivo en este móvil.", 5000); }
  if (/; wv\)/.test(navigator.userAgent)) return toast("Para guardar archivos necesitas la última versión del APK.", 5000);
  const a = document.createElement("a"), u = URL.createObjectURL(l.length === 1 ? new Blob([l[0][1]]) : SG.zip(l)); a.href = u; a.download = l.length === 1 ? l[0][0] : "Segmentos-Edge.zip"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 9000);
  toast(l.length === 1 ? "Archivo listo. Cópialo en Garmin/NewFiles." : "Descomprime el ZIP y copia los .fit en Garmin/NewFiles.", 5000);
}
const sgBaja = id => { const s = sgDe(id); sgGuarda([[sgNom(s), sgArchivo(s)]]); };
function sgTodos() { const l = Segmentos.segmentos.filter(s => sgRivales(s).length); if (!l.length) return toast("Pon antes un KOM o un objetivo a algún segmento.", 4000); sgGuarda(l.map(s => [sgNom(s), sgArchivo(s)])); }
async function cargarEsfuerzos() { if (!demo()) try { esfuerzos = (await leerArchivo("esfuerzos.json")).json; } catch { /* aún no existe */ } }

"use strict";
/* =====================================================================
   EL TIEMPO: cuándo salir, hacia dónde y cómo te afectó en cada salida
   ===================================================================== */
let tiempo = null;
const TP = { sitio: 0, dep: "bici", h: 2, hora: "", frio: 0, dia: null, ver: 6, ...LS.get("p27-tiempo", {}), dia: null, ver: 6 };
const tpon = (k, v) => { TP[k] = v; if (k !== "dia" && k !== "ver") { if (!TP.hora || k === "sitio") TP.dia = null; LS.set("p27-tiempo", { sitio: TP.sitio, dep: TP.dep, h: TP.h, hora: TP.hora, frio: TP.frio }); } if (k === "sitio") traeSitio(); pintar(); };
const PUNTOS_C = ["norte", "noreste", "este", "sureste", "sur", "suroeste", "oeste", "noroeste"];
const cardinal = g => PUNTOS_C[Math.round(g / 45) % 8];
const del = g => "del " + cardinal(g);
const DIA_C = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const isoDe = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const sumaDias = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return isoDe(d); };
const hh = h => { const m = Math.round(h * 60) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };
const cielo = c => c == null ? ["", "cloud"] : c === 0 ? ["Despejado", "sol"] : c <= 2 ? ["Algo de nubes", "nubesol"] : c === 3 ? ["Nublado", "nube"] : c <= 48 ? ["Niebla", "niebla"]
  : c <= 67 || (c >= 80 && c <= 82) ? [c >= 63 && c !== 80 ? "Lluvia" : "Lluvia débil", "lluvia"] : c <= 77 || c <= 86 ? ["Nieve", "nieve"] : ["Tormenta", "tormenta"];
const NUBE = '<path d="M7 17a4 4 0 0 1-.5-8A5.500 5.500 0 0 1 17 8.500 4.300 4.300 0 0 1 17 17z"/>';
const ICO_T = {
  sol: '<circle cx="12" cy="12" r="4.200"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>',
  nubesol: '<path d="M8 6.500a3.500 3.500 0 0 1 6-.5M8.500 2.500v1.200M3.700 5l.9.8M13.500 3.400l-.8.9"/>' + NUBE, nube: NUBE, cloud: NUBE,
  niebla: '<path d="M4 8h16M6 12h14M4 16h12"/>', lluvia: '<g transform="translate(0,-2)">' + NUBE + '</g><path d="M8 18l-1 3M12.500 18l-1 3M17 18l-1 3"/>',
  luna: '<path d="M19 14.500A7.500 7.500 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z"/>',
  nieve: '<g transform="translate(0,-2)">' + NUBE + '</g><path d="M8 19.500h.01M12 21h.01M16 19.500h.01" stroke-width="2.600"/>', tormenta: '<g transform="translate(0,-2)">' + NUBE + '</g><path d="M13 14l-3 4h3.500l-2 4"/>' };
const ico = (c, t = 26, dia = true) => { let [n, k] = cielo(c); if (!dia && (k === "sol" || k === "nubesol")) k = "luna"; return `<svg class="tico" width="${t}" height="${t}" viewBox="0 0 24 24" role="img" aria-label="${n}">${ICO_T[k]}</svg>`; };
const flecha = g => `<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${(g + 180) % 360}deg);vertical-align:-2px"><path d="M12 3v18M6 9l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/* Municipios que añades tú: se guardan en el móvil y su pronóstico se pide a Open-Meteo al momento */
const MIOS = { l: LS.get("p27-sitios", []), datos: LS.get("p27-sitios-datos", {}), abierto: false, q: "", res: null, aviso: "", fallo: "", pide: "" };
const mio = () => typeof TP.sitio === "string" ? MIOS.l.find(x => x.id === TP.sitio) : null;
const sitioT = () => { if (typeof TP.sitio === "string") { if (mio()) return MIOS.datos[TP.sitio] || null; TP.sitio = 0; } return tiempo?.sitios?.[Math.min(TP.sitio, (tiempo?.sitios?.length || 1) - 1)]; };
const CAMPOS_T = { t: "temperature_2m", s: "apparent_temperature", ll: "precipitation", v: "wind_speed_10m", r: "wind_gusts_10m", d: "wind_direction_10m", c: "weather_code", p: "precipitation_probability", uv: "uv_index", l: "is_day" };
async function pideOM(url) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 20000);
  try { const x = await fetch(url, { signal: ac.signal }); if (!x.ok) throw new Error(x.status); return await x.json(); } finally { clearTimeout(t); }
}
async function traeSitio() {
  const x = mio(); if (!x || MIOS.pide === x.id) return;
  const D = MIOS.datos[x.id]; if (D && Date.now() - new Date(D.hecho) < 36e5) return;
  MIOS.pide = x.id; MIOS.fallo = "";
  try {
    const j = await pideOM(`https://api.open-meteo.com/v1/forecast?latitude=${x.lat}&longitude=${x.lon}&hourly=${Object.values(CAMPOS_T).join(",")}&daily=sunrise,sunset&timezone=auto&forecast_days=10`), H = j.hourly, horas = {};
    for (const k in CAMPOS_T) horas[k] = H[CAMPOS_T[k]].map(v => v == null ? null : k === "ll" ? Math.round(v * 10) / 10 : Math.round(v));
    MIOS.datos[x.id] = { n: x.n, desde: H.time[0].slice(0, 10), hecho: new Date().toISOString(), horas, sol: j.daily.sunrise.map((a, i) => [a.slice(11, 16), j.daily.sunset[i].slice(11, 16)]) };
    LS.set("p27-sitios-datos", MIOS.datos);
  } catch (e) { console.warn(e); if (TP.sitio === x.id) MIOS.fallo = navigator.onLine ? "No he podido traer el pronóstico. Prueba en un momento." : "Sin conexión: no puedo traer el pronóstico."; }
  MIOS.pide = ""; pintar(); if (TP.sitio !== x.id) traeSitio();
}
const provT = x => [...new Set([(x.admin2 || "").replace(/^Provincia (de |del )?/, ""), x.admin1, x.country_code === "ES" ? "" : x.country])].filter(v => v && v !== x.name).join(", ");
async function buscaSitio() {
  const [q, ...z] = MIOS.q.split(",").map(v => v.trim()), zona = z.join(" ").trim(), pl = v => (v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (q.length < 2) { MIOS.aviso = "Escribe el nombre del municipio."; return pintar(); }
  MIOS.aviso = "Buscando…"; MIOS.res = null; pintar();
  try {
    let l = (await pideOM(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=60&language=es`)).results || [];
    const pueblos = l.filter(x => /^PPL/.test(x.feature_code || "")); if (pueblos.length) l = pueblos;
    if (zona) l = l.filter(x => pl([x.admin1, x.admin2, x.admin3, x.country].join(" ")).includes(pl(zona)));
    const orden = x => (x.country_code === "ES" ? 0 : 2) + (pl(x.name) === pl(q) ? 0 : 1), vis = new Set();
    MIOS.res = l.sort((a, b) => orden(a) - orden(b) || (b.population || 0) - (a.population || 0)).filter(x => { const k = x.name + provT(x); return !vis.has(k) && vis.add(k); }).slice(0, 8);
    MIOS.aviso = MIOS.res.length ? "" : "No lo encuentro. Revisa el nombre o prueba con el municipio más cercano.";
  } catch (e) { console.warn(e); MIOS.aviso = navigator.onLine ? "El buscador no responde. Prueba en un momento." : "Necesitas conexión para buscar."; }
  pintar();
}
function eligeSitio(i) {
  const x = MIOS.res[i], id = `${x.latitude.toFixed(3)},${x.longitude.toFixed(3)}`;
  if (!MIOS.l.some(y => y.id === id)) { MIOS.l.unshift({ id, n: x.name, lat: x.latitude, lon: x.longitude }); for (const y of MIOS.l.splice(6)) delete MIOS.datos[y.id]; LS.set("p27-sitios", MIOS.l); }
  Object.assign(MIOS, { abierto: false, q: "", res: null, aviso: "" }); tpon("sitio", id);
}
function quitaSitio() { const id = TP.sitio; MIOS.l = MIOS.l.filter(x => x.id !== id); delete MIOS.datos[id]; LS.set("p27-sitios", MIOS.l); LS.set("p27-sitios-datos", MIOS.datos); tpon("sitio", 0); }
const abreBusca = () => { MIOS.abierto = !MIOS.abierto; pintar(); if (MIOS.abierto) document.querySelector("#tq")?.focus(); };
function vSitios() {
  const b = (v, n) => `<button class="${TP.sitio === v ? "on" : ""}" aria-pressed="${TP.sitio === v}" onclick='tpon("sitio",${JSON.stringify(v)})'>${esc(n)}</button>`, x = mio();
  return `<div class="sems tsit"><button class="tbus" aria-expanded="${MIOS.abierto}" onclick="abreBusca()"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/></svg>Buscar</button>${MIOS.l.map(y => b(y.id, y.n)).join("")}${(tiempo?.sitios || []).map((y, i) => b(i, y.n)).join("")}</div>
    ${MIOS.abierto ? `<form class="card" onsubmit="event.preventDefault();buscaSitio()"><div class="tform"><input id="tq" type="search" enterkeyhint="search" autocomplete="off" aria-label="Municipio" placeholder="Cazorla, Jaén" value="${esc(MIOS.q)}" oninput="MIOS.q=this.value"><button class="b pri">Buscar</button></div>
      ${MIOS.aviso ? `<p class="ayuda" role="status">${esc(MIOS.aviso)}</p>` : ""}${(MIOS.res || []).map((y, i) => `<button type="button" class="tres" onclick="eligeSitio(${i})"><b>${esc(y.name)}</b><span class="mut sm">${esc(provT(y))}${y.elevation != null ? ` · ${num(y.elevation)} m` : ""}</span></button>`).join("")}</form>` : ""}
    ${x && !MIOS.abierto ? `<button class="lnk tqui" onclick="quitaSitio()">Quitar ${esc(x.n)} de la lista</button>` : ""}`;
}

/* ---------- La hora a la que piensas salir ---------- */
const horaN = () => TP.hora ? enHoras(TP.hora) : null;
/* Tramo que empieza a la hora elegida, aunque sea de noche. Entre dos horas se calcula el valor intermedio. */
function elegida(S, dia, h, dur, dep) {
  const i0 = Math.round((new Date(dia + "T12:00:00") - new Date(S.desde + "T12:00:00")) / 864e5) * 24, ah = new Date(), v = [];
  if (i0 < 0 || (dia === isoDe(ah) && h <= ah.getHours() + ah.getMinutes() / 60 - .5)) return null;
  for (let k = 0; k <= dur; k++) {
    const x = i0 + h + k, a = Math.floor(x), f = x - a; if (S.horas.t[a] == null || (f && S.horas.t[a + 1] == null)) return null;
    const A = horaT(S, a), B = f ? horaT(S, a + 1) : A, m = { ...(f < .5 ? A : B) }; for (const q of ["t", "s", "v", "r", "uv"]) m[q] = A[q] + (B[q] - A[q]) * f;
    const s = S.sol[Math.floor(x / 24)], hd = x % 24; m.l = !s || (hd >= enHoras(s[0]) - .25 && hd <= enHoras(s[1]) + .25); v.push(m);
  }
  const w = resume(v, dep, { dia, h, nh: dur, fija: true }); w.noche = v.filter(m => !m.l).length;
  if (w.noche) { const q = dep === "bici" ? 30 : 12; w.r["poca luz"] = q; w.nota = Math.max(0, w.nota - q); }
  return w;
}
const enHoras = t => { const [a, b] = t.split(":").map(Number); return a + b / 60; };
/* La luz sale de la hora exacta del sol: se cuenta desde el amanecer hasta 10 minutos después de ponerse */
const horaT = (S, i) => { const o = {}, s = S.sol[Math.floor(i / 24)], h = i % 24; for (const k in S.horas) o[k] = S.horas[k][i];
  if (s) o.l = h + .5 >= enHoras(s[0]) && h + 1 <= enHoras(s[1]) + 1 / 6; return o; };

/* Nota de una hora, de 0 a 100. Devuelve también lo que resta, para poder explicarlo. */
function notaHora(m, dep) {
  const r = {}, pie = dep === "carrera", [lo, hi] = pie ? [5, 17] : [12, 26], s = m.s ?? m.t;
  if (s < lo) r.frío = (lo - s) * (pie ? 1.6 : 2.6);
  if (s > hi) r.calor = (s - hi) * (pie ? 3.5 : 3);
  if (m.p > 15 || m.ll > 0) r.lluvia = Math.max(0, (m.p ?? 0) - 15) * .45 + (m.ll || 0) * 22;
  if (m.r > 28) r.viento = (m.r - 28) * (pie ? .7 : 1.3);
  if (m.v > 18) r.viento = (r.viento || 0) + (m.v - 18) * (pie ? .6 : 1.2);
  if (m.t <= 1) r.hielo = 30;
  if (m.uv >= 7) r["sol fuerte"] = (m.uv - 6) * 5;
  if (m.c >= 95) r.tormenta = 70; else if (m.c === 45 || m.c === 48) r.niebla = pie ? 6 : 18; else if (m.c >= 71 && m.c <= 77) r.nieve = 45;
  return { n: Math.max(0, Math.min(100, 100 - Object.values(r).reduce((a, b) => a + b, 0))), r };
}
function resume(v, dep, base) {
  const N_ = v.length, n = v.map(m => notaHora(m, dep)), r = {};
  n.forEach(x => { for (const k in x.r) r[k] = (r[k] || 0) + x.r[k] / N_; });
  const med = k => v.reduce((a, m) => a + (m[k] ?? 0), 0) / N_, max = k => Math.max(...v.map(m => m[k] ?? 0)), sen = v.reduce((a, m) => a + Math.sin(m.d * Math.PI / 180) * m.v, 0), co = v.reduce((a, m) => a + Math.cos(m.d * Math.PI / 180) * m.v, 0), S_ = v.map(m => m.s ?? m.t);
  return { ...base, nota: Math.round(.6 * n.reduce((a, x) => a + x.n, 0) / N_ + .4 * Math.min(...n.map(x => x.n))), r, t: med("t"), s: med("s"), v: med("v"), racha: max("r"), p: max("p"), ll: v.reduce((a, m) => a + (m.ll || 0), 0), uv: max("uv"),
    d: (Math.atan2(sen, co) * 180 / Math.PI + 360) % 360, c: max("c"), tmin: Math.min(...v.map(m => m.t)), s0: S_[0], s1: S_[S_.length - 1], smin: Math.min(...S_), smax: Math.max(...S_) };
}
/* Mejores tramos de `dur` horas con luz, a partir de ahora */
function ventanas(S, dia, dur, dep) {
  const d0 = Math.round((new Date(dia + "T12:00:00") - new Date(S.desde + "T12:00:00")) / 864e5) * 24, ah = new Date(), out = [];
  if (d0 < 0 || d0 + 24 > S.horas.t.length) return out;
  const nh = Math.ceil(dur);
  for (let h = 6; h + nh <= 24; h++) {
    if (dia === isoDe(ah) && h <= ah.getHours()) continue;
    const v = []; for (let k = 0; k < nh; k++) v.push(horaT(S, d0 + h + k));
    if (v.some(m => !m.l || m.t == null)) continue;
    out.push(resume(v, dep, { dia, h, nh }));
  }
  return out.sort((a, b) => b.nota - a.nota || Math.abs(a.h - 11) - Math.abs(b.h - 11));
}
const estT = n => n >= 80 ? ["good", "Muy bueno"] : n >= 62 ? ["s3", "Bueno"] : n >= 42 ? ["warning", "Regular"] : ["critical", "Malo"];
const diasT = S => Array.from({ length: S.horas.t.length / 24 }, (_, i) => sumaDias(S.desde, i)).filter(d => d >= isoDe(new Date()));
const nomDia = iso => { const h = isoDe(new Date()); return iso === h ? "hoy" : iso === sumaDias(h, 1) ? "mañana" : fechaBonita(iso).toLowerCase(); };

/* Ropa por partes, según lo que notarás de principio a fin. Al correr se genera más calor y hay menos viento propio. */
function ropa(w, dep) {
  const bici = dep === "bici", x = (w.smin + w.s) / 2 + TP.frio, de = (v, ...t) => { for (const [lim, txt] of t) if (v < lim) return txt; return ""; }, L = [];
  if (bici) {
    L.push(["Arriba", de(x, [3, "camiseta térmica gruesa y chaqueta de invierno"], [8, "camiseta térmica y chaqueta cortavientos"], [13, "camiseta interior fina y maillot de manga larga"], [18, "maillot corto con manguitos y chaleco"], [23, "maillot corto y chaleco fino para las bajadas"], [99, "maillot corto ligero"]),]);
    L.push(["Piernas", de(x, [10, "culote largo"], [16, "culote corto con perneras"], [99, "culote corto"])]);
    L.push(["Manos", de(x, [5, "guantes de invierno"], [12, "guantes largos"], [16, "guantes largos finos"], [99, "guantes cortos"])]);
    L.push(["Cabeza y cuello", de(x, [6, "gorro fino bajo el casco y braga"], [12, "braga de cuello"])]);
    L.push(["Pies", de(x, [7, "cubrezapatillas y calcetín grueso"], [12, "punteras o calcetín grueso"])]);
  } else {
    L.push(["Arriba", de(x, [0, "camiseta térmica y chaqueta cortavientos"], [6, "camiseta térmica y cortavientos fino"], [11, "manga larga"], [16, "manga corta, con manguitos si sales con frío"], [99, "manga corta o tirantes"])]);
    L.push(["Piernas", de(x, [7, "mallas largas"], [12, "mallas piratas o pantalón corto"], [99, "pantalón corto"])]);
    L.push(["Manos", de(x, [4, "guantes"], [9, "guantes finos"])]);
    L.push(["Cabeza y cuello", de(x, [3, "gorro y braga"], [8, "cinta o braga"])]);
  }
  const lleva = [];
  if (w.p >= 40 || w.ll >= .5) lleva.push("impermeable puesto o muy a mano"); else if (w.p >= 20) lleva.push("impermeable plegado en el bolsillo");
  if (w.noche) lleva.push(bici ? "luces delante y detrás y algo reflectante" : "frontal y algo reflectante");
  if (w.uv >= 5) lleva.push("crema y gafas de sol");
  if (lleva.length) L.push(["Lleva", lleva.join(", ")]);
  return L.filter(q => q[1]);
}
function vRopa(w, dep) {
  const a = Math.round(w.s0), z = Math.round(w.s1), mx = Math.round(w.smax), fr = z - a >= 5 ? `Sales con ${a}° de sensación y acabas con ${z}°: usa capas que puedas quitarte y guardar.` : a - z >= 4 ? `Empiezas con ${a}° y acabas con ${z}°: guarda una capa para el final.` : mx - a >= 5 ? `Sales con ${a}° y llegarás a ${mx}°: usa capas que puedas quitarte.` : `Entre ${Math.round(w.smin)}° y ${mx}° de sensación todo el rato.`;
  return `<h2>Qué ponerte</h2><div class="card"><p class="res">${fr}</p>${ropa(w, dep).map(([k, v]) => `<div class="cons"><b>${k}</b><span>${esc(v[0].toUpperCase() + v.slice(1))}.</span></div>`).join("")}
    <div class="sub">¿Cómo llevas el frío?</div>${botones("frio", [[-3, "Friolero"], [0, "Normal"], [3, "Caluroso"]])}<p class="ayuda">${dep === "bici" ? "Al empezar deberías notar algo de fresco: a los 10 minutos ya habrás entrado en calor. En bajadas largas hará más frío." : "Al empezar deberías notar algo de fresco: a los 10 minutos ya habrás entrado en calor."}</p></div>`;
}
function consejos(w, dep, S) {
  const c = [], sol = S.sol[Math.round((new Date(w.dia + "T12:00:00") - new Date(S.desde + "T12:00:00")) / 864e5)];
  if (w.v >= 8 || w.racha >= 25) c.push(["Viento", `Sopla ${del(w.d)} a ${num(w.v)} km/h, con rachas de ${num(w.racha)}. Sal hacia el ${cardinal(w.d)} para tenerlo de cara a la ida y volver con él a favor.`
    + (w.racha >= 45 && dep === "bici" ? " Evita crestas y bajadas expuestas." : "")]);
  else c.push(["Viento", "Casi no habrá: puedes elegir la ruta que quieras."]);
  if (w.tmin <= 2) c.push(["Hielo", "Puede haber placas en umbrías y puentes. Mejor asfalto soleado, o sal más tarde."]);
  if (w.p >= 30 || w.ll > 0) c.push(["Lluvia", `Hasta un ${num(w.p)} % de probabilidad${w.ll >= .1 ? ` y unos ${num(w.ll, 1)} l/m²` : ""}. Con el suelo mojado, frena antes${dep === "bici" ? " y baja un poco la presión de las ruedas" : ""}.`]);
  if (w.s >= 27) c.push(["Calor", `Sensación de ${num(w.s)}°. Lleva al menos ${dep === "bici" ? "750 ml" : "500 ml"} por hora con sales y baja la intensidad.`]);
  if (w.uv >= 5) c.push(["Sol", `Índice UV ${num(w.uv)}: crema y gafas.`]);
  if (sol) { const fin = w.h + w.nh, p = enHoras(sol[1]); if (w.h < enHoras(sol[0]) - .25) c.push(["Luz", `Amanece a las ${sol[0]}: saldrás de noche.`]); if (w.h > p) c.push(["Luz", `El sol se pone a las ${sol[1]}: irás de noche.`]); else if (fin > p) c.push(["Luz", `El sol se pone a las ${sol[1]}: acabarás sin luz.`]); else if (p - fin < 1) c.push(["Luz", `El sol se pone a las ${sol[1]}. Lleva luces por si te retrasas.`]); }
  if (dep === "carrera" && (cfg?.lesiones || []).some(l => l.activa)) c.push(["Tu lesión", "Este consejo solo mira el tiempo. Con la lesión activa, corre solo si tu fisio o tu médico te lo ha permitido."]);
  return c;
}
const pegas = r => { const x = Object.entries(r).filter(([, v]) => v >= 5).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k); return x.length ? "En contra: " + x.join(" y ") : "Nada en contra"; };
const botones = (k, ops) => `<div class="sems">${ops.map(([v, n]) => `<button class="${TP[k] === v ? "on" : ""}" aria-pressed="${TP[k] === v}" onclick='tpon("${k}",${JSON.stringify(v)})'>${esc(n)}</button>`).join("")}</div>`;

function vTiempo() {
  const S = sitioT(), pie = vPasadas();
  if (mio()) traeSitio();
  if (!S && mio()) return vSitios() + `<div class="card empty">${MIOS.fallo ? `${esc(MIOS.fallo)}<br><button class="lnk" onclick="traeSitio();pintar()">Reintentar</button>` : "Trayendo el pronóstico…"}</div>` + pie;
  if (!S) return vSitios() + `<div class="card empty">Aún no hay pronóstico.<br>Busca tu municipio o pulsa «Actualizar ahora» en Hoy.</div>` + pie;
  const hf = horaN(), ds = diasT(S), opt = ds.map(d => ventanas(S, d, TP.h, TP.dep)[0]).filter(Boolean), mejor = hf == null ? opt : ds.map(d => elegida(S, d, hf, TP.h, TP.dep)).filter(Boolean);
  const top = hf == null ? mejor.filter(w => w.dia <= sumaDias(isoDe(new Date()), 6)).sort((a, b) => b.nota - a.nota)[0] : mejor[0];
  const sel = (TP.dia && mejor.find(w => w.dia === TP.dia)) || top, viejo = (Date.now() - new Date(S.hecho || tiempo.hecho)) / 36e5;
  let h = vSitios() + botones("dep", [["bici", "Bici"], ["carrera", "Carrera"]]) + botones("h", [[1, "1 h"], [2, "2 h"], [3, "3 h"], [4, "4 h"], [5, "5 h"]]);
  h += `<div class="card thora"><div class="row"><b class="sp">¿A qué hora sales?</b>${TP.hora ? `<button class="lnk" onclick="tpon('hora','')">Buscar la mejor</button>` : ""}</div><div class="tform"><select aria-label="Día" onchange="tpon('dia',this.value)" ${hf == null ? "disabled" : ""}>${(hf == null ? [sel?.dia || ds[0]] : mejor.map(w => w.dia)).map(d => `<option value="${d}" ${sel?.dia === d ? "selected" : ""}>${hf == null ? "El mejor día" : esc(nomDia(d).replace(/^./, c => c.toUpperCase()))}</option>`).join("")}</select><input type="time" aria-label="Hora de salida" value="${TP.hora}" onchange="tpon('hora',this.value)"></div>${hf == null ? `<p class="ayuda">Pon una hora y te digo qué tiempo tendrás y qué ponerte. Si la dejas vacía, busco el mejor momento.</p>` : ""}</div>`;
  if (viejo > 12) h += `<div class="note" style="margin:0 0 12px">Pronóstico de hace ${Math.round(viejo)} horas. ${S.hecho ? "Se actualizará cuando haya conexión." : "Pulsa «Actualizar ahora» en Hoy."}</div>`;
  if (!sel) return h + `<div class="card empty">${hf == null ? `No quedan ${TP.h} horas seguidas de luz en estos días.` : "No tengo pronóstico para esa hora."}</div>` + pie;
  const mj = hf == null ? null : opt.find(w => w.dia === sel.dia);
  const [e, t] = estT(sel.nota);
  h += `<div class="card"><div class="ses-date">${hf != null ? "Tu salida" : TP.dia && sel !== top ? "Mejor hora de ese día" : "Tu mejor momento de la semana"}</div>
    <div class="row" style="margin-top:4px"><div class="sp"><div class="ses-title">${esc(nomDia(sel.dia).replace(/^./, c => c.toUpperCase()))}, de ${hh(sel.h)} a ${hh(sel.h + sel.nh)}</div><div class="mut sm">${esc(cielo(sel.c)[0])} · ${pegas(sel.r)}</div></div>${anillo(sel.nota, t, e, 74)}</div>
    <div class="chips c4" style="margin:12px 0 0">${[["Temp.", num(sel.t) + "°"], ["Sensación", num(sel.s) + "°"], ["Lluvia", num(sel.p) + " %"], ["Rachas", num(sel.racha)]].map(([k, v]) => `<div class="chip"><b>${v}</b><span>${k}</span></div>`).join("")}</div>
    <div style="margin-top:12px">${consejos(sel, TP.dep, S).map(([k, v]) => `<div class="cons"><b>${k}</b><span>${esc(v)}</span></div>`).join("")}${mj && mj.nota >= sel.nota + 8 ? `<div class="cons"><b>Mejor hora</b><span>A las ${hh(mj.h)} lo tendrías mejor: ${num(mj.s)}° de sensación y nota ${mj.nota}.</span></div>` : ""}</div></div>`;
  h += vRopa(sel, TP.dep) + vPrevistas(S) + `<h2>Los próximos días</h2><div class="card">${ds.map(d => {
    const w = mejor.find(x => x.dia === d), i0 = Math.round((new Date(d + "T12:00:00") - new Date(S.desde + "T12:00:00")) / 864e5) * 24, T = S.horas.t.slice(i0, i0 + 24).filter(v => v != null), f = new Date(d + "T12:00:00");
    if (!w) return `<div class="dt"><b>${DIA_C[f.getDay()]} ${f.getDate()}</b><span class="mut sm" style="grid-column:2/-1">${hf == null ? `Sin tramo de ${TP.h} h con luz` : "Esa hora ya ha pasado o no hay datos"}</span></div>`;
    return `<button class="dt ${sel.dia === d ? "on" : ""}" aria-pressed="${sel.dia === d}" onclick='tpon("dia","${d}")'><b>${DIA_C[f.getDay()]} ${f.getDate()}</b>${ico(w.c)}<span>${hh(w.h)}–${hh(w.h + w.nh)}<small>${Math.min(...T)}° a ${Math.max(...T)}° · ${flecha(w.d)} ${num(w.racha)} km/h${w.p >= 20 ? ` · ${num(w.p)} % lluvia` : ""}</small></span><em style="color:${COL[estT(w.nota)[0]]}">${w.nota}</em></button>`; }).join("")}
    <p class="ayuda">${hf == null ? `Cada día muestra su mejor tramo de ${TP.h} h con luz.` : `Cada día, saliendo a las ${hh(hf)}.`} Toca uno para ver el detalle. A partir del quinto día, tómalo como orientación.</p></div>`;
  return h + vHoras(S, sel) + pie + `<p class="ayuda">Datos del tiempo: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a> (CC BY 4.0). Los avisos oficiales están en <a href="https://www.aemet.es/es/eltiempo/prediccion/avisos" target="_blank" rel="noopener">AEMET</a>.</p>`;
}
function vHoras(S, w) {
  const i0 = Math.round((new Date(w.dia + "T12:00:00") - new Date(S.desde + "T12:00:00")) / 864e5) * 24, hs = [];
  for (let h = 7; h <= 21; h++) if (S.horas.t[i0 + h] != null) hs.push([h, horaT(S, i0 + h)]);
  return `<h2>Hora a hora, ${esc(nomDia(w.dia))}</h2><div class="card"><table class="tt horas"><tr><th>Hora</th><th></th><th>Sens.</th><th>Lluvia</th><th>Viento</th><th>Nota</th></tr>
    ${hs.map(([h, m]) => { const n = Math.round(notaHora(m, TP.dep).n); return `<tr class="${h >= Math.floor(w.h) && h < w.h + w.nh ? "in" : ""} ${m.l ? "" : "noche"}"><td>${hh(h)}</td><td>${ico(m.c, 20, m.l)}</td><td>${num(m.s)}°</td><td>${num(m.p)} %</td><td>${flecha(m.d)} ${num(m.v)}–${num(m.r)}</td><td>${m.l ? `<b style="color:${COL[estT(n)[0]]}">${n}</b>` : "noche"}</td></tr>`; }).join("")}</table>
    <p class="ayuda">Viento medio y rachas en km/h. La flecha indica hacia dónde sopla.</p></div>`;
}
/* Tus sesiones previstas, con el tiempo que hará */
function vPrevistas(S) {
  const hoy = isoDe(new Date()), ses = (plan?.sesiones || []).filter(s => s.fecha >= hoy).slice(0, 3); if (!ses.length) return "";
  const hPlan = +(cfg?.planificacion?.hora || "18:00").split(":")[0];
  const fil = ses.map(s => {
    const dur = (s.duracion_s || 3600) / 3600, w = ventanas(S, s.fecha, dur, "bici")[0], i0 = Math.round((new Date(s.fecha + "T12:00:00") - new Date(S.desde + "T12:00:00")) / 864e5) * 24, m = S.horas.t[i0 + hPlan] != null ? horaT(S, i0 + hPlan) : null;
    if (!w && !m) return "";
    let t = "";
    if (!s.larga && m) t = !m.l ? `A las ${hh(hPlan)} ya será de noche (${num(m.s)}° de sensación): rodillo, o sal antes.` : `A las ${hh(hPlan)}: ${num(m.s)}° de sensación, ${num(m.p)} % de lluvia y rachas de ${num(m.r)} km/h.`;
    if (w) t += `${t ? " " : ""}Mejor hora para salir: ${hh(w.h)} (nota ${w.nota}).` + (w.nota < 42 ? " Yo lo haría en rodillo." : "");
    return `<div class="fest"><div class="sp"><b>${esc(s.titulo)}</b><div class="mut sm">${fechaBonita(s.fecha)}</div><div class="sm" style="margin-top:4px;line-height:1.5">${esc(t)}</div></div></div>`;
  }).join("");
  return fil ? `<h2>Tus próximas sesiones de bici</h2><div class="card">${fil}</div>` : "";
}

/* ---------- Cómo te afectó en cada salida ---------- */
function fraseT(x) {
  const p = [];
  if (x.r >= 35) p.push(`rachas de hasta ${x.r} km/h`);
  if (x.neto >= 2.5) p.push("más viento en contra que a favor"); else if (x.neto <= -2.5) p.push("el viento te ayudó en conjunto");
  if (x.s >= 28) p.push("calor que sube el pulso"); else if (x.s <= 5) p.push("frío de verdad");
  if (x.ll >= .3) p.push(`unos ${num(x.ll, 1)} l/m² de lluvia`);
  if (x.c === 45 || x.c === 48) p.push("niebla");
  return p.length ? p.join(", ").replace(/^./, c => c.toUpperCase()) + "." : "Condiciones tranquilas.";
}
function detalleT(x) {
  const l = Math.max(0, 100 - x.cara - x.favor);
  return `<div class="viento" role="img" aria-label="Viento de cara ${x.cara} %, de lado ${l} %, a favor ${x.favor} %"><i style="flex:${x.cara};background:${COL.s2}"></i><i style="flex:${l};background:#5b5f68"></i><i style="flex:${x.favor};background:${COL.s3}"></i></div>
    <div class="row sm mut"><span>De cara ${x.cara} %</span><span class="sp" style="text-align:center">De lado ${l} %</span><span>A favor ${x.favor} %</span></div>
    ${x.llano && x.llano[1] > x.llano[0] ? `<p class="sm" style="margin:8px 0 0">En llano fuiste a ${num(x.llano[0], 1)} km/h de cara y a ${num(x.llano[1], 1)} a favor.</p>` : ""}`;
}
function vPasadas() {
  const L = Object.values(tiempo?.salidas || {}).filter(x => !x.sin && (x.dep === "bici") === (TP.dep === "bici")).sort((a, b) => a.f < b.f ? 1 : -1);
  if (!L.length) return "";
  const de = k => L.map(x => x[k]), ext = (k, s) => [...L].sort((a, b) => s * (b[k] - a[k]))[0], q = x => `${esc(x.n)}, ${fCorta(x.f.slice(0, 10))}`, llu = L.filter(x => x.ll >= .3).length, vto = L.filter(x => x.r >= 35).length;
  const bandas = [["Menos de 5°", -99, 5], ["5–14°", 5, 15], ["15–24°", 15, 25], ["25° o más", 25, 99]].map(([n, a, b]) => [n, Math.round(L.filter(x => x.s >= a && x.s < b).length / L.length * 100)]);
  const c = ext("s", 1), f = ext("s", -1), v = ext("r", 1), n = ext("neto", 1);
  return `<h2>Tus salidas al aire libre</h2><div class="card"><p class="res">${L.length} ${L.length === 1 ? "salida" : "salidas"} ${TP.dep === "bici" ? "en bici" : "a pie (carrera y senderismo)"} con GPS ${tiempo.pendientes ? "analizadas hasta ahora" : "en el último año"}. ${vto ? `En ${vto} hubo rachas de 35 km/h o más` : "En ninguna hubo rachas fuertes"} y ${llu ? `en ${llu} te llovió` : "en ninguna te llovió de verdad"}.</p>
    <div class="sub">Sensación térmica</div>${bandas.map(([k, p]) => barraP(k, p, COL.s1)).join("")}
    <div style="margin-top:12px">${[["La más calurosa", c, num(c.s) + "°"], ["La más fría", f, num(f.s) + "°"], ["La más ventosa", v, num(v.r) + " km/h"], ...(n.neto >= 2 ? [["Más viento en contra", n, n.cara + " % de cara"]] : [])].map(([k, x, val]) => `<div class="fest"><div class="sp"><b>${k}</b><div class="mut sm">${q(x)}</div></div><div class="der"><b>${val}</b></div></div>`).join("")}</div></div>
    ${L.slice(0, TP.ver).map(x => `<details class="card sal"><summary><div class="sp"><div class="ses-date">${fechaBonita(x.f.slice(0, 10))} · ${x.f.slice(11)}</div><b>${esc(x.n)}</b><div class="mut sm">${num(x.km, 1)} km · ${hms(x.min * 60)}</div></div>${ico(x.c)}<div class="der"><b>${x.s}°</b><div class="mut sm">${flecha(x.d ?? 0)} ${x.v} km/h</div></div></summary>
      <p class="sm" style="margin:12px 0 10px">${fraseT(x)} De ${x.tmin}° a ${x.tmax}°, viento ${del(x.d ?? 0)}.</p>${detalleT(x)}</details>`).join("")}
    ${L.length > TP.ver ? `<button class="b" style="width:100%;margin-bottom:12px" onclick='tpon("ver",${TP.ver + 12})'>Ver más salidas</button>` : ""}
    <p class="ayuda">El viento es el de la zona según el modelo del tiempo. En valles, pinares o crestas pudo ser distinto.</p>`;
}
/* Bloque para el informe de una salida */
function bTiempo(id) {
  const x = tiempo?.salidas?.[id]; if (!x || x.sin) return "";
  return `<h2>El tiempo que tuviste</h2><div class="card"><div class="row">${ico(x.c, 34)}<div class="big">${x.s}°</div><div class="sp mut sm">de sensación (${x.tmin}° a ${x.tmax}° reales)<br>viento ${del(x.d ?? 0)}, ${x.v} km/h y rachas de ${x.r}</div></div><p class="sm" style="margin:10px 0">${fraseT(x)}</p>${detalleT(x)}</div>`;
}
/* Tarjeta para la pantalla Hoy */
/* Cómo está ahora mismo: paisaje con el cielo del momento, brújula del viento y las próximas horas */
const sitiosT = () => [...(tiempo?.sitios || []).map((s, i) => [i, s.n]), ...MIOS.l.map(x => [x.id, x.n])];
function otroSitio() { const l = sitiosT(), i = l.findIndex(([k]) => k === TP.sitio); tpon("sitio", l[(i + 1) % l.length][0]); }
function paisaje(m, k, fase, mini = false) {
  const id = mini ? "cielm" : "ciel";
  const N = fase === "noche", nub = k !== "sol" && k !== "luna" && !(k === "nubesol" && N && m.c <= 1), agua = k === "lluvia" || k === "tormenta", gris = nub && k !== "nubesol";
  const [a, b] = k === "tormenta" ? ["#1b2030", "#454a63"] : agua ? N ? ["#10161e", "#26313d"] : ["#2a3644", "#50647a"] : k === "nieve" ? ["#3f5064", "#8597ab"] : k === "niebla" ? ["#434b54", "#737d88"] : N ? gris ? ["#11161e", "#2a3441"] : ["#0b1230", "#2a3768"] : fase === "bajo" ? ["#33386e", "#c4694a"] : gris ? ["#384a60", "#6d8197"] : ["#1b5aa0", "#5698d6"];
  const vx = Math.sin((m.d + 180) * Math.PI / 180) >= 0 ? 1 : -1, dur = Math.max(1.6, 9 - m.v / 5), az = n => (n * 137) % 360;
  const nube = (x, y, e, o, s) => `<g class="nu" style="animation-duration:${s}s;animation-direction:${vx > 0 ? "normal" : "reverse"}"><g transform="translate(${x} ${y}) scale(${e})" fill="${gris ? "#c3ccd6" : "#fff"}" opacity="${o}"><circle cx="18" cy="20" r="13"/><circle cx="36" cy="13" r="17"/><circle cx="55" cy="21" r="12"/><rect x="6" y="19" width="61" height="14" rx="7"/></g></g>`;
  return `<svg class="pais" viewBox="0 0 360 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="360" height="200" fill="url(#${id})"/>
    ${N && !gris ? Array.from({ length: 22 }, (_, i) => `<circle class="es" cx="${az(i + 1)}" cy="${8 + (i * 53) % 105}" r="${i % 3 ? .8 : 1.300}" fill="#fff" style="animation-delay:-${i % 5}s"/>`).join("") : ""}
    ${mini || gris ? "" : N ? `<path transform="translate(-46 26)" d="M222 34a20 20 0 1 0 14 26 16 16 0 0 1-14-26z" fill="#f3ecd2"/>` : `<g transform="translate(${fase === "bajo" ? 172 : 178} ${fase === "bajo" ? 124 : 72})"><circle class="hal" r="34" fill="#ffd76a" opacity=".22"/><circle r="19" fill="${fase === "bajo" ? "#ffb25e" : "#ffd45c"}"/></g>`}
    ${nub && !mini ? nube(148, 46, .95, gris ? .5 : .85, 26) + nube(40, 62, .6, gris ? .32 : .4, 34) + (gris ? nube(250, 14, .8, .35, 30) + nube(110, 8, .7, .3, 38) : "") : ""}
    ${k === "niebla" ? [70, 95, 120].map((y, i) => `<rect class="nu" style="animation-duration:${18 + i * 5}s" x="-20" y="${y}" width="400" height="12" rx="6" fill="#fff" opacity=".16"/>`).join("") : ""}
    ${agua ? `<g stroke="#a9cdf5" stroke-width="1.500" stroke-linecap="round" opacity=".75">${Array.from({ length: 26 }, (_, i) => `<path class="go" style="animation-delay:-${(i * .37 % 1).toFixed(2)}s" d="M${az(i)} ${(i * 41) % 110}l${vx * 4} 13"/>`).join("")}</g>` : k === "nieve" ? Array.from({ length: 24 }, (_, i) => `<circle class="go nv" style="animation-delay:-${(i * .73 % 4).toFixed(2)}s" cx="${az(i)}" cy="${(i * 41) % 110}" r="1.800" fill="#fff"/>`).join("") : ""}
    <path d="M0 158 45 132 78 148 128 112 172 146 214 124 262 152 306 120 360 148V200H0z" fill="${N ? "#141b2b" : "#24384a"}" opacity=".75"/><path d="M0 178C50 158 92 170 140 162S236 180 286 166 340 166 360 170V200H0z" fill="${N ? "#0d1218" : "#17271f"}"/>
    <g fill="none" stroke="#fff" stroke-width="1.600" stroke-linecap="round" opacity="${Math.min(.75, .15 + m.v / 45).toFixed(2)}">${[[60, 88], [150, 112], [20, 128], [230, 98], [120, 72]].slice(0, m.v < 6 ? 0 : m.v < 15 ? 3 : 5).map(([x, y], i) => `<path class="vi" style="--v:${vx};animation-duration:${(dur + i * .5).toFixed(1)}s;animation-delay:-${i * 1.3}s" d="${i % 2 ? `M${x} ${y}h46` : vx > 0 ? `M${x} ${y}h52a7 7 0 1 0-7-7` : `M${x + 52} ${y}h-52a7 7 0 1 1 7-7`}"/>`).join("")}</g>
    ${mini ? "" : `<g class="cic" transform="translate(62 147)"><g transform="scale(1.050)" fill="none" stroke="#f2f0ec" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="17" r="4.200"/><circle cx="20" cy="17" r="4.200"/><path d="M5 17l5-7h7l3 7M10 10l2 7 5-7M12 17l-1-5-3-3 6-5 3 4h3"/><circle cx="16.500" cy="1.500" r="1.900" fill="#f2f0ec"/></g></g>`}</svg>`;
}
let climaAb = false;
function abreClima() { climaAb = !climaAb; refrescaClima(); }
/* mini: la miniatura junto al saludo. Al tocarla se abre la tarjeta entera */
function climaHoy(mini = false) {
  if (!mini && !climaAb) return "";
  try {
    const S = sitioT() || tiempo?.sitios?.[0]; if (!S || (Date.now() - new Date(S.hecho || tiempo.hecho)) / 36e5 > 30) return "";
    const ah = new Date(), i = Math.round((new Date(isoDe(ah) + "T12:00:00") - new Date(S.desde + "T12:00:00")) / 864e5) * 24 + ah.getHours(), m = i >= 0 && i < S.horas.t.length ? horaT(S, i) : null; if (!m || m.t == null) return "";
    const [sa, sp] = (S.sol[Math.floor(i / 24)] || ["07:30", "20:00"]).map(enHoras), h = ah.getHours() + ah.getMinutes() / 60, luz = h >= sa - .4 && h <= sp + .4, tarde = luz && h > sp - .75, fase = !luz ? "noche" : h < sa + .8 || h > sp - .8 ? "bajo" : "dia";
    let [n, k] = cielo(m.c); if (!luz && k === "sol") k = "luna";
    const q = notaHora(m, "bici"), [col, est] = estT(q.n), C = { good: "#3DBE5A", s3: "#8ccf5e", warning: "#F0B429", critical: "#F0605A" }[col], peg = Object.entries(q.r).filter(([, v]) => v >= 5).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([x]) => x).join(" y ");
    if (mini) return `<button class="clmini" onclick="abreClima()" aria-expanded="${climaAb}" aria-label="${esc(S.n)}: ${n}, ${num(m.t)} grados, viento ${del(m.d)} a ${num(m.v)} kilómetros por hora. ${climaAb ? "Cerrar" : "Ver más"}">${paisaje(m, k, fase, true)}<span class="cm1">${ico(m.c, 22, luz)}<b>${num(m.t)}°</b></span><span class="cm2">${flecha(m.d)}${num(m.v)}<i>km/h</i></span></button>`;
    const varios = sitiosT().length > 1, pin = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 21.500S5 15 5 9.800a7 7 0 0 1 14 0C19 15 12 21.500 12 21.500z"/><circle cx="12" cy="9.800" r="2.400"/></svg>`;
    const L = [["N", 50, 24], ["E", 78, 53.5], ["S", 50, 83], ["O", 22, 53.5]].map(([t, x, y]) => `<text x="${x}" y="${y}">${t}</text>`).join("");
    const hs = [1, 2, 3, 4, 5].map(d => i + d).filter(x => x < S.horas.t.length && S.horas.t[x] != null).map(x => { const o = horaT(S, x); return `<div${o.c > 50 ? ` class="moj"` : ""}><small>${x % 24}:00</small>${ico(o.c, 24, o.l)}<b>${num(o.t)}°</b><span>${flecha(o.d)}${num(o.v)}</span></div>`; }).join("");
    return `<section class="card s4 clima">${paisaje(m, k, fase)}<div class="clt"><button class="clp" onclick="otroSitio()" ${varios ? "" : "disabled"} aria-label="${esc(S.n)}${varios ? ". Cambiar de sitio" : ""}">${pin}${esc(S.n)}${varios ? icono("giro", 13) : ""}</button><span class="cle" style="--c:${luz && !tarde ? C : "#9aa7c7"}">${!luz ? "Es de noche" : tarde ? "Anochece pronto" : `Para la bici: ${est.toLowerCase()}`}</span></div>
      <a class="clm" href="#tiempo" aria-label="${n}, ${num(m.t)} grados, sensación ${num(m.s)}. Viento ${del(m.d)} a ${num(m.v)} kilómetros por hora, rachas de ${num(m.r)}. Ver el tiempo completo"><div><div class="clg">${num(m.t)}°</div><b>${n}</b><span>Sensación ${num(m.s)}°${m.p >= 15 ? ` · ${k === "nieve" ? "nieve" : "lluvia"} ${num(m.p)} %` : ""}</span></div>
      <div class="clv"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="rgba(10,14,20,.45)" stroke="rgba(255,255,255,.35)" stroke-width="1.500"/><g class="ros">${L}</g><g style="transform:rotate(${m.d}deg);transform-origin:50px 50px"><g class="agu"><path d="M50 21 41 4q9 5 18 0z" fill="#6B93FF" stroke="#fff" stroke-width="1.500" stroke-linejoin="round"/></g></g><text class="vel" x="50" y="55">${num(m.v)}</text><text class="uni" x="50" y="66">km/h</text></svg><b>${del(m.d)[0].toUpperCase() + del(m.d).slice(1)}</b><span>rachas ${num(m.r)}</span></div></a>
      <a class="clh" href="#tiempo" aria-label="Próximas horas">${hs}</a>${luz && !tarde && peg ? `<p class="cln">En contra ahora: ${peg}.</p>` : ""}</section>`;
  } catch (e) { console.error(e); return ""; }
}
/* Pone al día solo esta tarjeta, sin repintar la pantalla */
function refrescaClima() {
  const b = document.querySelector("#v .clmini"), c = document.querySelector("#v .clima"); if (!b) return;
  const t = climaHoy(true); if (t) b.outerHTML = t; c?.remove(); document.querySelector("#v .grid")?.insertAdjacentHTML("afterbegin", climaHoy());
}
function tiempoHoy() {
  try {
    const S = sitioT() || tiempo?.sitios?.[0]; if (!S || (Date.now() - new Date(S.hecho || tiempo.hecho)) / 36e5 > 30) return "";
    const w = diasT(S).slice(0, 4).map(d => ventanas(S, d, 2, "bici")[0]).filter(Boolean).sort((a, b) => b.nota - a.nota)[0]; if (!w) return "";
    const d = nomDia(w.dia).split(",")[0];
    return `<a class="card bal" href="#tiempo"><div class="bcab"><span class="tic" style="--c:#F0B429">${icono("tiempo", 17)}</span><span>Mejor rato</span></div><div class="bval">${hh(w.h)}<span class="bico">${ico(w.c, 30)}</span></div><div class="bsub">${d[0].toUpperCase() + d.slice(1)} · ${num(w.s)}° · viento ${num(w.racha)}</div></a>`;
  } catch (e) { console.error(e); return ""; }
}
async function cargarTiempo() {
  try {
    if (demo()) { tiempo = await fetch("demo_tiempo.json").then(r => r.json()); tiempo.hecho = new Date().toISOString(); tiempo.sitios.forEach(s => s.desde = isoDe(new Date())); }
    else tiempo = (await leerArchivo("tiempo.json")).json;
  } catch { /* sin fichero todavía: la pantalla lo explica */ }
}

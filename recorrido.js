"use strict";
/* =====================================================================
   ICONOS de los apartados
   ===================================================================== */
const DIB = {
  pesa: '<path d="M3 12h2.500M18.500 12H21M7.500 6.500v11M16.500 6.500v11M5.500 9v6M18.500 9v6M7.500 12h9"/>',
  comida: '<path d="M7 3v7a2.500 2.500 0 0 0 5 0V3M9.500 12.500V21M17 21v-7h-2.500V8c0-3 1.500-5 2.500-5z"/>',
  tiempo: '<circle cx="8.500" cy="8.500" r="3"/><path d="M8.500 2v1.500M2 8.500h1.500M4 4l1 1M13 4l-1 1"/><path d="M9 20h8.500a3.500 3.500 0 0 0 .4-7A5 5 0 0 0 8.600 14 3 3 0 0 0 9 20z"/>',
  monte: '<path d="M2 20 9 7l4 7 2.500-4L22 20z"/><path d="M9 7V2.500l4 1.500-4 1.500"/>',
  ruta: '<circle cx="6" cy="19" r="2.200"/><circle cx="18" cy="5" r="2.200"/><path d="M8.200 19H15a3.500 3.500 0 0 0 0-7H9a3.500 3.500 0 0 1 0-7h6.800"/>',
  plan: '<rect x="3.500" y="5" width="17" height="15.500" rx="3"/><path d="M3.500 10h17M8 3v4M16 3v4M8.500 15l2.500 2.200 4.500-4.200"/>',
  informe: '<path d="M6 3h8.500L19 7.500V21H6z"/><path d="M9.500 17v-3M12.500 17v-6M15.500 17v-4"/>',
  charla: '<path d="M4 5h16v11H11l-4.500 4v-4H4z"/><path d="M8 9h8M8 12.200h5"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
  diana: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r="1"/>',
  rayo: '<path d="M13 2.500 5 13.500h6l-1 8 8-11h-6z"/>', reloj: '<circle cx="12" cy="12.500" r="8.500"/><path d="M12 7.500v5l3.500 2"/>',
  pulso: '<path d="M2.500 12h4l2.500-7 5 14 2.500-7h5"/>', salud: '<path d="M12 20.500S3.500 15 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 6-8.500 11.500-8.500 11.500z"/>',
  barras: '<path d="M5 20v-7M12 20V5M19 20v-11"/>', sube: '<path d="M3 17l6-6 4 4 8-9M15 6h6v6"/>', camiseta: '<path d="M8 3 3 6l1.800 4.500L7 9.500V21h10V9.500l2.200 1L21 6l-5-3a4 4 0 0 1-8 0z"/>',
  lapiz: '<path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z"/><path d="M13.500 7l3.500 3.500"/>', lista: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.500" cy="6" r="1"/><circle cx="4.500" cy="12" r="1"/><circle cx="4.500" cy="18" r="1"/>',
  bici: '<circle cx="5.500" cy="16" r="3.800"/><circle cx="18.500" cy="16" r="3.800"/><path d="M5.500 16 9 8.500h6L18.500 16M9 8.500l3 7.500 3-7.500M7.500 8.500H10M15 8.500l-.8-2.500h2.300"/>', venda: '<rect x="2" y="8.500" width="20" height="7" rx="3.500" transform="rotate(-45 12 12)"/><path d="M12 10.500v3M10.500 12h3"/>',
  bandera: '<path d="M5 21V4h13l-3 4 3 4H5"/>', ojo: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 21 21"/>', bien: '<circle cx="12" cy="12" r="8.500"/><path d="M8 12.500l2.800 2.700L16 9.500"/>', aviso: '<path d="M12 4 2.500 20h19z"/><path d="M12 10v4.500M12 17.200v.1"/>', musculo: '<path d="M3 9v6M6 6.500v11M18 6.500v11M21 9v6M6 12h12"/>', nube: '<path d="M7 19h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 12a3.600 3.600 0 0 0 1 7z"/>', giro: '<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v4.500h-4.500"/>', correr: '<circle cx="15" cy="4.500" r="1.800"/><path d="M5 11l3.500-3.500 4.500.5-2.500 5 3.500 2.500-1 5.500M10.500 13 8.500 17H4M13 8l2 3h4"/>',
  nadar: '<circle cx="17.500" cy="8.500" r="1.900"/><path d="M4 13.500l5-2.500-2.500-3.500L11 5.500l5 8M2.500 17.500c1.600 0 1.600 1.200 3.200 1.200s1.600-1.200 3.200-1.200 1.600 1.200 3.200 1.200 1.600-1.200 3.200-1.200 1.600 1.200 3.200 1.200 1.600-1.200 3-1.200"/>',
  andar: '<circle cx="12.500" cy="4" r="1.800"/><path d="M12 8l-1 6 3 3 1 4.500M11 14l-1.500 3.500L7 21.500M12 8.500 8.500 10 8 13M12.500 9l2.500 3 2.500.5M18.500 11v10.500"/>',
  balon: '<circle cx="12" cy="12" r="8.800"/><path d="M12 8l3.800 2.800-1.500 4.400H9.700l-1.500-4.400zM12 8V3.200M15.800 10.800l4.600-1.500M14.300 15.200l2.800 4M9.700 15.200l-2.800 4M8.200 10.800 3.600 9.300"/>',
  remo: '<path d="M2.500 15.500c5 3 14 3 19 0-2 4-5 5-9.500 5s-7.500-1-9.500-5zM6 4l12 13M4.500 5.500 7.500 2.500M9.500 10.500l1 5"/>',
  raqueta: '<ellipse cx="14.500" cy="8.500" rx="5" ry="6" transform="rotate(40 14.500 8.500)"/><path d="M10.500 13 4 20.500M11.500 6l6 5.500M15 4.500l-4 5"/>',
  atras: '<path d="M15 5l-7 7 7 7"/>', play: '<path d="M8 5v14l11-7z" fill="currentColor"/>', pausa: '<path d="M8.500 5.500v13M15.500 5.500v13" stroke-width="3.500"/>',
  luna: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>',
  estrella: '<path d="M12 3l2.700 5.800 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3.100 1.200-6.200L3 9.600l6.300-.8z"/>' };
const RODANDO = document.querySelector("#v .rodando")?.outerHTML || "", rodando = t => RODANDO.replace("Cargando tus datos", t);
const RUEDA = `<svg class="rueda" width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true"><circle cx="13" cy="13" r="11.200" stroke-width="2.200"/><path d="M13 13L23.5 13.0M13 13L21.0 19.7M13 13L14.8 23.3M13 13L7.8 22.1M13 13L3.1 16.6M13 13L3.1 9.4M13 13L7.7 3.9M13 13L14.8 2.7M13 13L21.0 6.3" stroke-width=".9" opacity=".75"/><circle cx="13" cy="13" r="4.600" stroke-width="2.200" stroke-dasharray="1.500 1.390"/><circle cx="13" cy="13" r="1.600" fill="currentColor" stroke="none"/></svg>`;
const icono = (k, t = 20) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DIB[k]}</svg>`;
const DEP_I = { Carretera: "bici", Gravel: "bici", MTB: "bici", Rodillo: "bici", "Bici eléctrica": "bici", Correr: "correr", Nadar: "nadar", Fuerza: "musculo", HIIT: "rayo", Fútbol: "balon", Senderismo: "andar", Caminar: "andar", Kayak: "remo", Remo: "remo", Tenis: "raqueta", Pádel: "raqueta" };
const icoDep = (t, n = 15) => icono(DEP_I[t] || "pulso", n);
const MENU_I = { hierro: ["pesa", "#EC835A"], nutricion: ["comida", "#3DBE5A"], tiempo: ["tiempo", "#F0B429"], recorridos: ["ruta", "#6B93FF"], segmentos: ["monte", "#EC835A"], plan: ["plan", "#9085E9"], informes: ["informe", "#3987E5"], consulta: ["charla", "#D55181"], ajustes: ["ajustes", "#A3A19C"], metas: ["diana", "#F0605A"] };
const icoMenu = k => MENU_I[k] ? `<span class="icm" style="--c:${MENU_I[k][1]}">${icono(MENU_I[k][0], 24)}</span>` : "";
/* Cada título de apartado lleva el dibujo de su tema. Manda la primera coincidencia. */
const TEMAS = [[/^sue[nñ]o$/i, "luna"], [/^bater/i, "rayo"], [/[uú]ltimas salidas/i, "bici"], [/^sesi[oó]n de hoy/i, "bici"], [/cada d[ií]a del a/i, "plan"], [/nutrici|has comido/i, "comida"], [/apuntar|apunta tu|revisa antes/i, "lapiz"], [/ponerte/i, "camiseta"], [/hora a hora|tiempos de paso|tiempo en zonas|horas por|minutos/i, "reloj"], [/el tiempo|pr[oó]ximos d[ií]as/i, "tiempo"], [/aire libre|pasos por aqu[ií]|recorrido/i, "ruta"], [/pr[oó]xima(s)? sesi|cumplimiento|^sesiones|[uú]ltimos 7|(tu|esta) semana|plan\b/i, "plan"],
  [/objetivos|precisi[oó]n/i, "diana"], [/prueba|preparaci[oó]n|cuenta atr/i, "bandera"], [/lesion/i, "venda"], [/muscular|m[uú]sculo|fuerza|[uú]ltimas sesiones/i, "musculo"], [/potencia|ftp|vatios/i, "rayo"], [/pulso|variabilidad|vfc|hrv/i, "pulso"], [/bienestar|sue[nñ]o|salud|disposici|recuperaci|body|c[oó]mo llegabas/i, "salud"], [/lo mejor/i, "bien"], [/a mejorar/i, "aviso"], [/m[aá]s importante/i, "estrella"], [/90 d[ií]as|fitness|forma|eficiencia|resistencia|aguante|progres/i, "sube"],
  [/cadencia/i, "giro"], [/kil[oó]metros|carga/i, "barras"], [/cada salida|edge|entren|bici|dispositivos/i, "bici"], [/bloques|principio a fin|lista diaria/i, "lista"], [/conexi[oó]n/i, "nube"], [/ajustes/i, "ajustes"]];
function ponIconos() { document.querySelectorAll("#v h2,#vista h2").forEach(h => { if (h.dataset.i) return; h.dataset.i = 1; const t = TEMAS.find(([re]) => re.test(h.textContent)); if (t) { h.insertAdjacentHTML("afterbegin", icono(t[1], 18)); h.classList.add("conico"); } }); }
new MutationObserver(ponIconos).observe(document.querySelector("main"), { childList: true, subtree: true });

/* =====================================================================
   RECORRIDOS: el GPS de cada salida, animado sobre el mapa y el perfil
   ===================================================================== */
let recorridos = null;
const RC = { abierto: null, q: "", ver: 20, datos: new Map(), fallo: "", mapa: LS.get("p27-mapa", true), capa: "v", p: 0, vel: 1, anda: false, raf: 0, uso: "" };
async function cargarRecorridos() { if (!demo()) try { recorridos = (await leerArchivo("rutas/indice.json")).json; } catch { /* aún no existe */ } }
const CAPAS = { v: ["Velocidad", "km/h", "#6B93FF"], w: ["Vatios", "W", "#F0B429"], fc: ["Pulso", "ppm", "#F0605A"], ca: ["Cadencia", "rpm", "#9085E9"] };
/* Prepara los datos: reloj sin paradas, para que la animación no se quede quieta en un semáforo */
function rcPrepara(r) {
  if (r.p) return r;
  r.p = SG.separa(r.g); const n = r.p.length, dt = r.d.map((d, i) => i ? Math.max(0, r.t[i] - r.t[i - 1]) : 0), m = [...dt].sort((a, b) => a - b)[n >> 1] || 1;
  r.m = [0]; for (let i = 1; i < n; i++) r.m.push(r.m[i - 1] + (r.sinT ? r.d[i] - r.d[i - 1] : Math.min(dt[i], m * 4)));
  const e = r.p.map((_, i) => { let s = 0, k = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { s += r.p[j][2]; k++; } return s / k; }); r.e = e;
  r.pe = e.map((_, i) => { const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2), d = r.d[b] - r.d[a]; return d > 5 ? Math.max(-30, Math.min(30, (e[b] - e[a]) / d * 100)) : 0; });
  return r;
}
async function rcAbre(id) {
  Object.assign(RC, { abierto: id, p: 0, anda: false, fallo: "" }); pintar(); scrollTo(0, 0); if (id && await rcTrae(id) && RC.abierto === id && tab === "recorridos" && !matchMedia("(prefers-reduced-motion: reduce)").matches) rcAnda(true);
}
async function rcTrae(id) {
  if (RC.datos.has(id)) return true;
  try { RC.datos.set(id, rcPrepara((await leerArchivo(`rutas/${id}.json`)).json)); pintar(); return true; } catch (e) { console.warn(e); RC.fallo = navigator.onLine ? "No he podido traer este recorrido." : "Sin conexión: no puedo traer el recorrido."; pintar(); return false; }
}
const rcMini = m => { const p = SG.separa(m), la = p.map(a => a[0]), lo = p.map(a => a[1]), k = Math.cos((la[0] || 0) * Math.PI / 180), x0 = Math.min(...lo), y1 = Math.max(...la), w = (Math.max(...lo) - x0) * k, h = y1 - Math.min(...la), f = 40 / Math.max(w, h, 1e-6), ox = (48 - w * f) / 2, oy = (48 - h * f) / 2; return `<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><path d="${p.map((a, i) => (i ? "L" : "M") + (ox + (a[1] - x0) * k * f).toFixed(1) + "," + (oy + (y1 - a[0]) * f).toFixed(1)).join("")}" fill="none" stroke="var(--acc)" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/></svg>`; };
const rcTipo = t => /Virtual/.test(t) ? "Rodillo" : /Run/.test(t) ? "Carrera" : /Walk|Hike/.test(t) ? "A pie" : /Mountain/.test(t) ? "MTB" : /Gravel/.test(t) ? "Gravel" : "Bici";
function vRecorridos() {
  const id = RC.abierto, r = recorridos?.rutas?.find(x => x.id === id);
  if (id) return `<div class="rcv"><div class="rch"><button class="rcx" onclick="rcAbre(null)" aria-label="Ver todos los recorridos">${icono("atras", 22)}</button><div><b>${esc(r?.n || RC.datos.get(id)?.nombre || "Recorrido")}</b><span>${r ? `${fechaBonita(r.f.slice(0, 10)).replace(/^./, c => c.toUpperCase())} · ${num(r.km, 1)} km · ${hms(r.min * 60)}${r.up ? ` · ${num(r.up)} m+` : ""}` : "Archivo GPX abierto en este móvil"}</span></div></div>${rcVisor(id)}</div>`;
  const gpx = `<label class="b nfile" style="width:100%;margin-bottom:12px">Ver un archivo GPX<input type="file" aria-label="Archivo GPX para ver" onchange="rcGpx(this)"></label>`;
  const q = llano(RC.q), l = (recorridos?.rutas || []).filter(x => !q || llano(x.n + " " + rcTipo(x.tp)).includes(q));
  if (!recorridos?.rutas?.length) return `<div class="card empty">Aún no hay recorridos.<br>Se traen solos al abrir la app.</div>${gpx}`;
  return `<input type="search" autocomplete="off" aria-label="Buscar recorrido" placeholder="Buscar: Cazorla, carrera, rodillo" style="font-size:16px;min-height:48px;margin-bottom:12px" value="${esc(RC.q)}" onchange="RC.q=this.value;RC.ver=20;pintar()">${gpx}
    ${l.slice(0, RC.ver).map(x => `<button class="card sgit rcit" onclick="rcAbre('${esc(x.id)}')">${rcMini(x.m)}<span><b>${esc(x.n)}</b><span class="mut sm">${fechaBonita(x.f.slice(0, 10))}/${x.f.slice(2, 4)} · ${rcTipo(x.tp)}</span></span><span class="der"><b>${num(x.km, 1)} km</b><span class="mut sm">${x.up ? num(x.up) + " m+" : hms(x.min * 60)}</span></span></button>`).join("") || `<div class="card empty">Ninguno coincide.</div>`}
    ${l.length > RC.ver ? `<button class="b" style="width:100%" onclick="RC.ver+=20;pintar()">Ver más</button>` : ""}${recorridos.pendientes ? `<p class="ayuda">Quedan ${recorridos.pendientes} salidas por preparar. Se completan solas con cada actualización.</p>` : ""}`;
}
async function rcGpx(inp) {
  const f = inp.files[0]; inp.value = ""; if (!f) return;
  try {
    const x = new DOMParser().parseFromString(await f.text(), "text/xml"), T = k => [...x.getElementsByTagNameNS("*", k)]; let q = T("trkpt"); if (!q.length) q = T("rtept");
    const val = (e, ...k) => { for (const n of k) { const v = parseFloat(e.getElementsByTagNameNS("*", n)[0]?.textContent); if (Number.isFinite(v)) return v; } return null; };
    let p = q.map(e => ({ la: +e.getAttribute("lat"), lo: +e.getAttribute("lon"), e: val(e, "ele"), t: Date.parse(e.getElementsByTagNameNS("*", "time")[0]?.textContent) / 1000, w: val(e, "power", "PowerInWatts"), fc: val(e, "hr"), ca: val(e, "cad") })).filter(a => Math.abs(a.la) <= 90 && Math.abs(a.lo) <= 180 && (a.la || a.lo));
    if (p.length < 5) throw new Error("vacío"); let u = p.find(a => a.e != null)?.e || 0, d = 0; p.forEach((a, i) => { u = a.e = a.e ?? u; if (i) { const b = p[i - 1]; d += Math.hypot((a.la - b.la) * 111195, (a.lo - b.lo) * 111195 * Math.cos(a.la * Math.PI / 180)); } a.d = d; });
    if (d < 100) throw new Error("corto"); const N = Math.min(500, p.length), s = []; let k = 0; for (let j = 0; j < N; j++) { while (k < p.length - 1 && p[k].d < d * j / (N - 1)) k++; if (s.at(-1) !== p[k]) s.push(p[k]); }
    const con = s.every(a => Number.isFinite(a.t)) && s.at(-1).t > s[0].t, r = { g: SG.junta(s.map(a => [a.la, a.lo, a.e])), d: s.map(a => Math.round(a.d)), t: s.map(a => con ? a.t - s[0].t : 0), sinT: !con, nombre: T("name")[0]?.textContent.trim().slice(0, 80) || f.name.replace(/\.gpx$/i, "") };
    if (con) r.v = s.map((a, i) => { const A = s[Math.max(0, i - 2)], B = s[Math.min(s.length - 1, i + 2)]; return B.t > A.t ? Math.round((B.d - A.d) / (B.t - A.t) * 36) / 10 : 0; });
    for (const c of ["w", "fc", "ca"]) if (s.some(a => a[c])) r[c] = s.map(a => a[c]);
    RC.datos.set("gpx", rcPrepara(r)); rcAbre("gpx");
  } catch (e) { console.warn(e); toast("No he podido leerlo. Tiene que ser un GPX con recorrido.", 4500); }
}
/* ---- Visor: se puede poner en cualquier pantalla ---- */
function rcVisor(id) {
  const r = RC.datos.get(id); if (!r) return `<div class="card empty">${RC.fallo ? `${esc(RC.fallo)}<br><button class="lnk" onclick="RC.fallo='';rcTrae('${esc(id)}');pintar()">Reintentar</button>` : rodando("Trayendo el recorrido")}</div>`;
  const cs = Object.keys(CAPAS).filter(k => r[k]); if (!cs.includes(RC.capa)) RC.capa = cs[0] || "";
  return `<div class="card rc" id="rc" data-id="${esc(id)}"><div class="rcm"><div class="rct"></div><canvas class="rcc" role="img" aria-label="Recorrido sobre el mapa"></canvas><button class="rcq" onclick="rcMapa()">${RC.mapa ? "Quitar mapa" : "Ver mapa"}</button><div class="rcb"><button onclick="RC.vel=RC.vel===4?1:RC.vel*2;this.textContent='×'+RC.vel" aria-label="Velocidad de la animación">×${RC.vel}</button><button class="pri" id="rcplay" onclick="rcAnda(!RC.anda)" aria-label="${RC.anda ? "Pausa" : "Reproducir"}">${icono(RC.anda ? "pausa" : "play", 24)}</button></div>${RC.mapa ? `<a class="rca" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>` : ""}</div>
    <div class="rcd">${[["km", "Distancia"], ["t", r.sinT ? "Faltan" : "Tiempo"], ["e", "Altitud"], ["pe", "Pendiente"]].map(([k, n]) => `<div><span>${n}</span><b data-k="${k}">–</b></div>`).join("")}</div>
    <div class="rcd rcs">${cs.map(k => `<button style="--c:${CAPAS[k][2]}" data-capa="${k}" aria-pressed="${RC.capa === k}" onclick="rcCapa('${k}')"><span>${CAPAS[k][0]}</span><b data-k="${k}">–</b></button>`).join("")}</div>
    <div class="rcp"><canvas role="img" aria-label="Perfil de altitud"></canvas><input type="range" min="0" max="1000" step="1" value="${Math.round(RC.p * 1000)}" aria-label="Punto del recorrido" onpointerdown="RC.toca=true;RC.p0=RC.p" onpointercancel="RC.p=RC.p0;rcSuelta()" oninput="RC.p=this.value/1000;rcPinta()"></div>
    ${r.nota || r.sinT ? `<p class="ayuda">${r.nota ? esc(r.nota) : "Este GPX no trae tiempos, así que no hay velocidad."}</p>` : ""}</div>`;
}
function rcCapa(k) { RC.capa = k; document.querySelectorAll("#rc [data-capa]").forEach(b => b.setAttribute("aria-pressed", b.dataset.capa === k)); rcPinta(); }
/* Con el dedo en el perfil la animación espera, y al soltar sigue sola */
function rcSuelta() { if (RC.toca) { RC.toca = false; rcPinta(); } }
for (const n of ["pointerup", "pointercancel", "blur"]) addEventListener(n, rcSuelta);
function rcMapa() { RC.mapa = !RC.mapa; LS.set("p27-mapa", RC.mapa); pintar(); }
function rcAnda(si) {
  RC.anda = si; if (si && RC.p >= 1) RC.p = 0; const b = document.querySelector("#rcplay"); if (b) { b.innerHTML = icono(si ? "pausa" : "play", 24); b.setAttribute("aria-label", si ? "Pausa" : "Reproducir"); }
  cancelAnimationFrame(RC.raf); if (!si) return; let u = 0;
  const paso = h => { if (!RC.anda) return; if (!document.querySelector("#rc")) { RC.anda = false; return; } if (RC.toca) { u = h; RC.raf = requestAnimationFrame(paso); return; } if (u) RC.p = Math.min(1, RC.p + Math.min(100, h - u) / 45000 * RC.vel); u = h; rcPinta(); if (RC.p >= 1) return rcAnda(false); RC.raf = requestAnimationFrame(paso); };
  RC.raf = requestAnimationFrame(paso);
}
/* Mercator, como los mapas de internet */
const mX = (lo, z) => (lo + 180) / 360 * 256 * 2 ** z, mY = (la, z) => { const s = Math.sin(la * Math.PI / 180); return (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256 * 2 ** z; };
let rcG = null;
function montaRecorrido() {
  document.querySelector("#clasica").classList.toggle("rcfull", !!document.querySelector("#vista .rcv"));
  const el = document.querySelector("#rc"); if (!el) { rcG = null; return; }
  const r = RC.datos.get(el.dataset.id), M = el.querySelector(".rcm"), P = el.querySelector(".rcp"), W = M.clientWidth, H = M.clientHeight, dpr = Math.min(2.5, devicePixelRatio || 1); if (!W || !r) return;
  const la = r.p.map(a => a[0]), lo = r.p.map(a => a[1]), B = [Math.min(...lo), Math.min(...la), Math.max(...lo), Math.max(...la)], w0 = mX(B[2], 0) - mX(B[0], 0), h0 = mY(B[1], 0) - mY(B[3], 0);
  const z = Math.min(17, Math.log2(Math.min((W - 44) / Math.max(w0, 1e-9), (H - 96) / Math.max(h0, 1e-9)))), cx = (mX(B[0], z) + mX(B[2], z)) / 2 - W / 2, cy = (mY(B[1], z) + mY(B[3], z)) / 2 - H / 2 + 14;
  if (RC.mapa) { const zi = Math.max(0, Math.min(17, Math.round(z))), f = 2 ** (z - zi), s = 256 * f, n = 2 ** zi, T = []; for (let x = Math.floor(cx / s); x * s < cx + W; x++) for (let y = Math.max(0, Math.floor(cy / s)); y * s < cy + H && y < n; y++) T.push(`<img alt="" src="https://tile.openstreetmap.org/${zi}/${(x % n + n) % n}/${y}.png" style="left:${x * s - cx}px;top:${y * s - cy}px;width:${s + .6}px;height:${s + .6}px" onerror="this.remove()">`); el.querySelector(".rct").innerHTML = T.join(""); }
  const lien = (c, w, h) => { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); const x = c.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.lineJoin = x.lineCap = "round"; return x; };
  rcG = { r, W, H, pw: P.clientWidth, ph: P.clientHeight, xy: r.p.map(a => [mX(a[1], z) - cx, mY(a[0], z) - cy]), c: lien(el.querySelector(".rcc"), W, H), q: lien(P.querySelector("canvas"), P.clientWidth, P.clientHeight), rg: P.querySelector("input"), b: Object.fromEntries([...el.querySelectorAll("[data-k]")].map(e => [e.dataset.k, e])) };
  rcPinta(); if (RC.anda) rcAnda(true);
}
function rcPinta() {
  if (!rcG) return; const { r, W, H, pw, ph, xy, c, q, b, rg } = rcG, n = r.m.length, T = r.m[n - 1], x = RC.p * T; let i = 0, z = n - 1; while (z - i > 1) { const m = i + z >> 1; r.m[m] <= x ? i = m : z = m; }
  const f = r.m[z] > r.m[i] ? Math.min(1, (x - r.m[i]) / (r.m[z] - r.m[i])) : 0, en = a => a[i] == null || a[z] == null ? a[i] ?? a[z] : a[i] + (a[z] - a[i]) * f, px = xy[i][0] + (xy[z][0] - xy[i][0]) * f, py = xy[i][1] + (xy[z][1] - xy[i][1]) * f, col = CAPAS[RC.capa]?.[2] || "#6B93FF";
  /* mapa */
  c.clearRect(0, 0, W, H); const tra = (a, cl, w) => { c.beginPath(); a.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = cl; c.lineWidth = w; c.stroke(); };
  tra(xy, "rgba(10,11,12,.75)", 7); tra(xy, "rgba(242,240,236,.5)", 3); const he = xy.slice(0, i + 1).concat([[px, py]]); tra(he, col, 4.5);
  const pt = (p, cl, rr) => { c.beginPath(); c.arc(p[0], p[1], rr, 0, 7); c.fillStyle = cl; c.fill(); c.lineWidth = 2; c.strokeStyle = "#121314"; c.stroke(); };
  pt(xy[n - 1], "#F0605A", 5); pt(xy[0], "#3DBE5A", 5); c.beginPath(); c.arc(px, py, 13, 0, 7); c.fillStyle = col + "44"; c.fill(); pt([px, py], "#fff", 7);
  /* perfil: altitud de fondo y el dato elegido encima */
  const D = r.d[n - 1], d = en(r.d), X = v => v / D * pw, lo = Math.min(...r.e), sp = Math.max(Math.max(...r.e) - lo, 40), Y = v => ph - 18 - (v - lo) / sp * (ph - 34); q.clearRect(0, 0, pw, ph);
  const area = (h, cl) => { q.save(); q.beginPath(); q.rect(0, 0, h, ph); q.clip(); q.beginPath(); q.moveTo(0, ph - 16); r.e.forEach((e, k) => q.lineTo(X(r.d[k]), Y(e))); q.lineTo(pw, ph - 16); q.closePath(); q.fillStyle = cl; q.fill(); q.restore(); };
  area(pw, "#34363A"); area(X(d), "#5a6275");
  if (RC.capa) { const s = r[RC.capa], v = s.map((_, k) => { let t = 0, m = 0; for (let j = Math.max(0, k - 3); j <= Math.min(n - 1, k + 3); j++) if (s[j] != null) { t += s[j]; m++; } return m ? t / m : null; }), ok = v.filter(a => a != null), mi = RC.capa === "fc" ? Math.min(...ok) - 5 : 0, mx = Math.max(...ok) * 1.05 || 1; q.beginPath(); let on = false; v.forEach((a, k) => { if (a == null) { on = false; return; } const yy = ph - 18 - (a - mi) / (mx - mi) * (ph - 30); on ? q.lineTo(X(r.d[k]), yy) : q.moveTo(X(r.d[k]), yy); on = true; }); q.strokeStyle = col; q.globalAlpha = .85; q.lineWidth = 1.6; q.stroke(); q.globalAlpha = 1; }
  q.beginPath(); q.moveTo(X(d), 4); q.lineTo(X(d), ph - 16); q.strokeStyle = "#fff"; q.lineWidth = 1.5; q.stroke(); q.beginPath(); q.arc(X(d), Y(en(r.e)), 4.5, 0, 7); q.fillStyle = "#fff"; q.fill();
  q.font = "11px Manrope,system-ui,sans-serif"; q.fillStyle = "#A3A19C"; q.textAlign = "left"; q.fillText("0", 0, ph - 3); q.textAlign = "center"; q.fillText(num(D / 2000, 1), pw / 2, ph - 3); q.textAlign = "right"; q.fillText(num(D / 1000, 1) + " km", pw, ph - 3);
  /* datos */
  const pon = (k, t) => { if (b[k] && b[k].textContent !== t) b[k].textContent = t; };
  pon("km", num(d / 1000, 1) + " km"); pon("t", r.sinT ? num((D - d) / 1000, 1) + " km" : SG.fmt(en(r.t))); pon("e", num(en(r.e)) + " m"); pon("pe", num(en(r.pe), 1) + " %"); for (const k in CAPAS) if (r[k]) pon(k, en(r[k]) == null ? "–" : `${num(en(r[k]))} ${CAPAS[k][1]}`);
  if (!RC.toca) rg.value = Math.round(RC.p * 1000);
}
addEventListener("resize", () => { if (rcG) montaRecorrido(); });
/* En el informe de una salida: botón que abre su recorrido */
const bRecorrido = id => recorridos?.rutas?.some(r => r.id === id) ? `<button class="b" style="width:100%;margin-bottom:12px" onclick="location.hash='recorridos';rcAbre('${esc(id)}')">Ver el recorrido animado</button>` : "";

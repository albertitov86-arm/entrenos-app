"use strict";
/* Une las pantallas nuevas (panel.js) con las de siempre (clasico.js y graficos.js). */

/* Sesiones de fuerza: viven en fuerza.json, en el repositorio privado.
   Cada cambio se apunta primero en el móvil y se envía después; si no hay red, espera. */
const Fuerza = {
  archivo: "fuerza.json", clave: "p27-ops", mensaje: "Sesiones de fuerza", hueco: "#fest", vacio: { sesiones: [], musculos: {} }, sangria: 1,
  base: { sesiones: [], musculos: {} }, ops: LS.get("p27-ops", []), enviando: false, fallo: "",
  aplica(b, ops) {
    let s = [...(b.sesiones || [])]; const m = { ...(b.musculos || {}) };
    for (const o of ops) {
      if (o.op === "add" && !s.some(x => x.id === o.w.id)) s.push(o.w);
      if (o.op === "del") s = s.filter(x => x.id !== o.id);
      if (o.op === "mus") m[o.k] = o.v;
    }
    return { sesiones: s, musculos: m };
  },
  get sesiones() { return this.aplica(this.base, this.ops).sesiones; },
  get musculos() { return this.aplica(this.base, this.ops).musculos; },
  estado() {
    if (demo()) return "Modo demo: no se guarda";
    if (this.enviando) return "Guardando en tu repositorio privado";
    if (this.ops.length) return "Pendiente de enviar" + (this.fallo ? ": " + esc(this.fallo) : "");
    return "Guardado en tu repositorio privado";
  },
  avisa() { const e = $(this.hueco); if (e) e.innerHTML = this.estado(); },
  haz(op) { this.ops.push(op); if (demo()) return; LS.set(this.clave, this.ops); this.envia(); },
  async lee() {
    try { return await leerArchivo(this.archivo); }
    catch (e) { if (/^404/.test(e.message)) return { json: this.vacio, sha: undefined }; throw e; }
  },
  async envia() {
    if (this.enviando || demo() || !this.ops.length) return;
    this.enviando = true; this.fallo = ""; this.avisa();
    let choques = 0;
    try {
      while (this.ops.length) {
        const n = this.ops.length, r = await this.lee(), nuevo = this.aplica(r.json, this.ops.slice(0, n));
        try {
          await gh(`${repo()}/contents/${this.archivo}`, { method: "PUT", body: JSON.stringify({
            message: this.mensaje, content: b64enc(JSON.stringify(nuevo, null, this.sangria) + "\n"), ...(r.sha ? { sha: r.sha } : {}) }) });
        } catch (e) { if (/^(409|422)/.test(e.message) && ++choques < 4) continue; throw e; }
        this.base = nuevo; this.ops = this.ops.slice(n); LS.set(this.clave, this.ops);
      }
    } catch (e) { this.fallo = navigator.onLine ? e.message : "sin conexión"; }
    this.enviando = false; this.avisa();
  }
};
/* Comidas: igual que la fuerza, en comidas.json. Las fotos no se guardan. */
const Comidas = Object.assign(Object.create(Fuerza), {
  archivo: "comidas.json", clave: "p27-ops-comidas", mensaje: "Comidas", hueco: "#nest", vacio: { comidas: [], conf: {} }, sangria: 0,
  base: { comidas: [], conf: {} }, ops: LS.get("p27-ops-comidas", []), enviando: false, fallo: "",
  aplica(b, ops) {
    let l = [...(b.comidas || [])]; const conf = { ...(b.conf || {}) };
    for (const o of ops) {
      if (o.op === "add" && !l.some(x => x.id === o.c.id)) l.push(o.c);
      if (o.op === "del") l = l.filter(x => x.id !== o.id);
      if (o.op === "conf") conf[o.k] = o.v;
    }
    return { comidas: l, conf };
  }
});
Object.defineProperties(Comidas, { comidas: { get() { return this.aplica(this.base, this.ops).comidas; } }, conf: { get() { return this.aplica(this.base, this.ops).conf; } } });
/* Segmentos de bici, en segmentos.json. Tus tiempos los calcula el motor en esfuerzos.json. */
const Segmentos = Object.assign(Object.create(Fuerza), {
  archivo: "segmentos.json", clave: "p27-ops-seg", mensaje: "Segmentos", hueco: "#sgest", vacio: { segmentos: [], cat: [], conf: {} }, sangria: 0,
  base: { segmentos: [], conf: {} }, ops: LS.get("p27-ops-seg", []), enviando: false, fallo: "",
  aplica(b, ops) {
    let l = [...(b.segmentos || [])], cat = [...(b.cat || [])]; const conf = { ...(b.conf || {}) };
    for (const o of ops) {
      if (o.op === "add" && !l.some(x => x.id === o.s.id)) l.push(o.s);
      if (o.op === "del") l = l.filter(x => x.id !== o.id);
      if (o.op === "cat") { const M = new Map(cat.map((x, i) => [x.id, i])); for (const n of o.l) { const i = M.get(n.id); if (i == null) M.set(n.id, cat.push(n) - 1); else cat[i] = { ...cat[i], ...n, kom: n.kom || cat[i].kom, a: n.a || cat[i].a, r: n.r || cat[i].r }; } }
      if (o.op === "cset") cat = cat.map(x => x.id === o.id ? { ...x, [o.k]: o.v } : x);
      if (o.op === "cdel") cat = cat.filter(x => x.id !== o.id);
      if (o.op === "set") l = l.map(x => x.id === o.id ? { ...x, [o.k]: o.v } : x);
      if (o.op === "conf") conf[o.k] = o.v;
    }
    return { segmentos: l, cat, conf };
  }
});
Object.defineProperties(Segmentos, { cat: { get() { return this.aplica(this.base, this.ops).cat; } }, segmentos: { get() { return this.aplica(this.base, this.ops).segmentos; } }, conf: { get() { return this.aplica(this.base, this.ops).conf; } } });
addEventListener("online", () => { Fuerza.envia(); Comidas.envia(); Segmentos.envia(); });

/* Animación de la barra: el círculo se desliza hasta la pestaña y la pantalla entra por ese lado */
const Barra = {
  ant: null,
  quieto: () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  va(suave = true) {
    const r = $("#rail"), a = r?.querySelector("a.on"); if (!a) return;
    let p = r.querySelector(".ptt"); const nuevo = !p;
    if (nuevo) { p = document.createElement("i"); p.className = "ptt"; r.prepend(p); }
    const d = `translate(${a.offsetLeft}px,${a.offsetTop}px)`; if (p.dataset.d === d) return;
    if (nuevo || !suave) p.style.transition = "none";
    p.dataset.d = d; p.style.width = a.offsetWidth + "px"; p.style.height = a.offsetHeight + "px"; p.style.transform = d;
    if (nuevo || !suave) { p.offsetWidth; p.style.transition = ""; }
    else if (!this.quieto()) a.querySelector("svg").animate?.([{ transform: "scale(.7)" }, { transform: "scale(1.18)", offset: .6 }, { transform: "scale(1)" }], { duration: 380, easing: "ease-out" });
  },
  /* Más profundo (una herramienta de Más) también entra por la derecha */
  sitio(k) { const g = App.GRUPO.indexOf(k); if (g > 0) return 3 + g / 10; const i = [...document.querySelectorAll("#rail a")].findIndex(a => a.hash === "#" + k); return i < 0 ? 99 : i; },
  entra() {
    const n = this.sitio(App.ruta()), v = this.ant; this.ant = n; if (v == null || v === n || this.quieto()) return;
    const s = n > v ? 1 : -1, e = $("#v").hidden ? $("#clasica") : $("#v");
    e.animate?.([{ opacity: 0, transform: `translateX(${s * 36}px)` }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.7,.2,1)" });
  }
};
addEventListener("resize", () => Barra.va(false));

/* Esfuerzo percibido, en rpe.json. El motor lo lleva a intervals.icu. */
const Rpe = Object.assign(Object.create(Fuerza), {
  archivo: "rpe.json", clave: "p27-ops-rpe", mensaje: "Esfuerzo percibido", hueco: "#rpest", vacio: { rpe: {} }, sangria: 0,
  base: { rpe: {} }, ops: LS.get("p27-ops-rpe", []), enviando: false, fallo: "", espera: 0, abierto: null, nuevo: {},
  aplica(b, ops) { const rpe = { ...(b.rpe || {}) }; for (const o of ops) rpe[o.id] = o.v; return { rpe }; },
  /* Lo recién apuntado manda hasta que el motor lo pasa a intervals.icu; después manda intervals */
  de(f) { const op = [...this.ops].reverse().find(o => o.id === String(f.id)); return op ? op.v : this.nuevo[f.id] ?? f.rpe ?? this.base.rpe?.[f.id] ?? null; }
});
const App = {
  panel: null, datos: null, planes: [],
  CLASICAS: { nutricion: "Nutrición", tiempo: "El tiempo", recorridos: "Recorridos", segmentos: "Segmentos", plan: "Plan", informes: "Informes", consulta: "Consulta", ajustes: "Ajustes", metas: "Metas" },
  ruta() { return location.hash.slice(1) || "hoy"; },
  modo(m) { $("#v").hidden = m !== "nuevo"; $("#clasica").hidden = m === "nuevo"; },
  /* Fuerza, Análisis, Pruebas y Mi año viven dentro de Entrenos */
  GRUPO: ["entrenos", "analizador", "fuerza", "pruebas", "resumen"],
  refresca() { return `<div class="act"><button class="refr ${actualizando ? "gira" : ""}" onclick="lanzarInforme()" ${actualizando ? "disabled" : ""} aria-label="${actualizando ? "Actualizando" : "Actualizar ahora"}">${actualizando ? RUEDA : icono("giro", 20)}</button><small>${this.hora()}</small></div>`; },
  /* Cambia solo el botón y la hora: no repinta la pantalla ni corta lo que estés haciendo */
  estado() { document.querySelectorAll(".act").forEach(e => { e.outerHTML = this.refresca(); }); },
  hora() {
    if (actualizando) return "Cargando"; if (demo()) return "Ejemplo";
    if (!runInforme) return ""; const h = new Date(runInforme.updated_at || runInforme.created_at), d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(h).setHours(0, 0, 0, 0)) / 864e5), t = h.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    return d <= 0 ? t : d === 1 ? "Ayer " + t : h.toLocaleDateString("es-ES", { day: "numeric", month: "short" }) + " " + t;
  },
  marca(id) {
    if (this.GRUPO.includes(id)) id = "entrenos";
    document.querySelectorAll("#rail a").forEach(a => {
      const o = a.hash === "#" + id; a.classList.toggle("on", o);
      o ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    });
    Barra.va();
  },
  cuando() {
    if (demo()) return "datos de ejemplo";
    const h = runInforme && new Date(runInforme.updated_at || runInforme.created_at);
    return h ? "actualizado " + h.toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "datos del " + fCorta(panel.generado_dia);
  },
  boton() {
    return `<div class="barra" style="margin:-8px 0 18px"><button class="btn s" onclick="lanzarInforme()" ${actualizando ? "disabled" : ""}>${actualizando ? "Actualizando" : "Actualizar ahora"}</button>${demo() ? `<a class="volver" href="#ajustes">Conectar tus datos</a>` : ""}</div>`;
  },
  monta() {
    if (!panel) { this.panel = null; return; }
    const ses = {}; this.planes.concat(plan?.sesiones || []).forEach(s => { if (s.fecha) ses[s.fecha] = s; });
    this.panel = montarPanel({ panel, informes: informes || [], plan: { semana: plan?.semana, fase: plan?.fase }, planificados: Object.values(ses),
      metas: metas(), lesiones: cfg?.lesiones || [] });
  },
  menu() {
    this.modo("nuevo"); this.marca("mas");
    const t = { nutricion: "Apunta lo que comes, escrito o con foto, y mira cómo vas.", tiempo: "Cuándo salir, hacia dónde y cómo te afectó el viento en cada salida.", recorridos: "Tus salidas animadas en el mapa, con velocidad, vatios y pulso.", segmentos: "Los KOM de tu zona, tus tiempos y los vatios que piden.", plan: "Sesiones de la semana en vatios. Vista previa y envío a Garmin.", informes: "Análisis de cada salida: bloques, zonas y qué mejorar.", consulta: "Prepara una pregunta con tus datos y ábrela en Claude.", ajustes: "Pruebas, lesiones, días de entreno y conexión.", metas: "Kilómetros, horas e intensidad por semana, mes y año." };
    $("#v").innerHTML = `<div class="tope"><div><div class="fecha">Herramientas</div><h1>Más</h1></div></div><div class="menu"><a class="card" href="fuerza/" title="Plan de fuerza, WOD y pump en casa.">${icoMenu("hierro")}<span>Hierro</span></a>${Object.entries(this.CLASICAS).map(([k, n]) => `<a class="card" href="#${k}" title="${t[k]}">${icoMenu(k)}<span>${n}</span></a>`).join("")}</div>`;
  },
  clasica(k) {
    tab = k === "metas" ? "resumen" : k; this.modo("viejo"); this.marca("mas");
    $("#titulo").innerHTML = `${icoMenu(k)}<span>${this.CLASICAS[k]}</span>`; pintarSeguro();
  },
  pintar(an = false) {
    try {
      const k = this.ruta();
      if (this.CLASICAS[k]) return this.clasica(k);
      if (k === "mas") return this.menu();
      if (!cfg && !panel) { this.modo("nuevo"); if (!$("#v .rodando")) $("#v").innerHTML = RODANDO; return; }
      this.monta();
      if (!this.panel) { this.modo("nuevo"); $("#v").innerHTML = `<h1>Aún no hay datos.</h1><p class="hechos">Pulsa el botón para pedirlos.</p>${this.boton()}`; return; }
      this.panel.ver(an);
    } catch (e) {
      console.error(e); this.modo("nuevo");
      $("#v").innerHTML = `<h1>Esta pantalla no se pudo mostrar.</h1><p class="hechos">${esc(e.message)}</p><a class="volver" href="clasica/">Abrir la versión anterior</a>`;
    }
  }
};

/* Sesiones planificadas: se guardan en el móvil para descargar solo las nuevas. */
async function leerPlanes() {
  const lista = (await gh(`${repo()}/contents/planificados?t=${Date.now()}`)).filter(f => f.name.endsWith(".json")).sort((a, b) => a.name < b.name ? 1 : -1).slice(0, 60);
  const cache = LS.get("p27-planes", {}), nuevo = {};
  await Promise.all(lista.map(async f => {
    if (cache[f.sha]) { nuevo[f.sha] = cache[f.sha]; return; }
    try { const { fecha, titulo, duracion_s, tss, perfil } = (await leerArchivo("planificados/" + f.name)).json; nuevo[f.sha] = { fecha, titulo, duracion_s, tss, perfil }; } catch {}
  }));
  LS.set("p27-planes", nuevo);
  return Object.values(nuevo);
}

async function cargar() {
  if (demo()) {
    await cargarTiempo();
    [plan, cfg, informes, panel] = await Promise.all(["plan", "config", "informes", "panel"].map(f => fetch(`demo_${f}.json`).then(r => r.json())));
    App.pintar(true); return;
  }
  const intenta = async (f, def) => { try { return await f(); } catch (e) { return def; } };
  const [c, p, i, n, pl, fu, nu, sg, rp] = await Promise.all([
    leerArchivo("config.json").catch(e => { toast("No pude leer tus datos: " + e.message, 5000); return null; }),
    intenta(() => leerArchivo("ultimo_plan.json"), null), intenta(() => leerArchivo("informes.json"), null), intenta(() => leerArchivo("panel.json"), null),
    intenta(leerPlanes, Object.values(LS.get("p27-planes", {}))), intenta(() => Fuerza.lee(), null), intenta(() => Comidas.lee(), null), intenta(() => Segmentos.lee(), null), intenta(() => Rpe.lee(), null),
    intenta(estadoRun, null), intenta(ultimaRunInforme, null), cargarTiempo(), cargarEsfuerzos(), cargarRecorridos()]);
  if (c) { cfg = c.json; cfgSha = c.sha; }
  plan = p?.json ?? null; informes = i?.json ?? []; panel = n?.json ?? null; App.planes = pl;
  if (fu) Fuerza.base = fu.json;
  if (nu) Comidas.base = nu.json;
  if (sg) Segmentos.base = sg.json;
  if (rp) Rpe.base = rp.json;
  if (!c && !panel) { App.modo("nuevo"); $("#v").innerHTML = `<h1>No he podido leer tus datos.</h1><p class="hechos">Comprueba la conexión a internet y la clave guardada.</p><div class="barra"><button class="btn p" onclick="cargar()">Reintentar</button><a class="volver" href="clasica/">Abrir la versión anterior</a></div>`; return; }
  App.pintar(true); Fuerza.envia(); Comidas.envia(); Segmentos.envia(); Rpe.envia(); Avisos.repo();
  traeSitio(); lanzarInforme(true);
}

{
  const I = {
    hoy: ["Hoy", '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>'],
    salud: ["Salud", '<path d="M12 20S3 14.5 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.5C21 14.5 12 20 12 20z"/>'],
    calendario: ["Calendario", '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'],
    entrenos: ["Entrenos", '<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-8h5l3 8M10 8l3 8h-7M14 5h2l-1 3"/>'],
    mas: ["Más", '<circle cx="5" cy="12" r="1.500"/><circle cx="12" cy="12" r="1.500"/><circle cx="19" cy="12" r="1.500"/>']
  };
  $("#rail").innerHTML = '<div class="ini">A</div>' + Object.entries(I).map(([k, [n, d]]) => `<a href="#${k}" aria-label="${n}"><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg><span>${n}</span></a>`).join("");
  addEventListener("hashchange", () => { informeAbierto = null; scrollTo(0, 0); App.pintar(true); });
  let ancho = innerWidth, t;
  addEventListener("resize", () => {
    if (innerWidth === ancho) return; ancho = innerWidth; clearTimeout(t);
    t = setTimeout(() => $("#v").hidden ? pintarSeguro() : App.ruta() !== "mas" && App.panel?.redibuja(), 150);
  });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  cargar().catch(e => { console.error(e); toast("No se pudo cargar: " + e.message, 5000); });
}
/* Al volver a la app, trae lo último sin pulsar nada */
document.addEventListener("visibilitychange", () => { if (!document.hidden && panel && !demo()) lanzarInforme(true); });
Barra.ant = Barra.sitio(App.ruta());
addEventListener("hashchange", () => Barra.entra());

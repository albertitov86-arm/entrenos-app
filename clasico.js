"use strict";
/* ============ Estado y almacenamiento local ============ */
const LS = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
/* Usa la misma conexión que la app actual: comparten navegador y dirección. */
let conn = LS.get("conn", { owner: "", repo: "entrenos-auto", token: "" });
let cfg = null, cfgSha = null, plan = null, informes = [], panel = null, runInforme = null, actualizando = false, tab = "panel", ultimaRun = null, sondeo = null;
const demo = () => !conn.token;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[\u{1F000}-\u{1FAFF}\u2705\u26A0\uFE0F]\s?/gu, "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function toast(msg, ms = 2600) {
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), ms);
}

/* ============ GitHub API ============ */
const GH = "https://api.github.com";
async function gh(path, opt = {}) {
  const r = await fetch(GH + path, {
    ...opt, cache: "no-store",
    headers: { Authorization: "Bearer " + conn.token, Accept: "application/vnd.github+json",
               "X-GitHub-Api-Version": "2022-11-28", ...(opt.body ? { "Content-Type": "application/json" } : {}) }
  });
  if (!r.ok) {
    let m = r.status + ""; try { m += " · " + (await r.json()).message; } catch {}
    throw new Error(m);
  }
  return r.status === 204 ? null : r.json();
}
const b64dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, "")), c => c.charCodeAt(0)));
const b64enc = s => { const b = new TextEncoder().encode(s); let x = ""; b.forEach(c => x += String.fromCharCode(c)); return btoa(x); };
const repo = () => `/repos/${encodeURIComponent(conn.owner)}/${encodeURIComponent(conn.repo)}`;

async function leerArchivo(nombre) {
  const d = await gh(`${repo()}/contents/${nombre}?t=${Date.now()}`);
  return { json: JSON.parse(b64dec(d.content)), sha: d.sha };
}

async function ultimaRunInforme() {
  const d = await gh(`${repo()}/actions/workflows/informe.yml/runs?per_page=5`);
  runInforme = d.workflow_runs.find(r => r.status === "completed" && r.conclusion === "success") || null;
  return d.workflow_runs[0] || null;
}

async function guardarConfig(msg) {
  if (cfg.planificacion.dias.length !== 2) { toast("Elige exactamente 2 días en Ajustes"); return; }
  if (demo()) { toast("Modo demo: conecta tu repositorio en Ajustes para guardar"); return; }
  try {
    const r = await gh(`${repo()}/contents/config.json`, { method: "PUT", body: JSON.stringify({
      message: msg, content: b64enc(JSON.stringify(cfg, null, 2) + "\n"), sha: cfgSha }) });
    cfgSha = r.content.sha; toast("Guardado");
  } catch (e) { toast("Error al guardar: " + e.message, 4000); }
}

async function lanzar(prueba) {
  if (demo()) { toast("Modo demo: conecta tu repositorio en Ajustes"); return; }
  if (!prueba && !confirm("¿Generar el plan y enviarlo a intervals.icu y Garmin?")) return;
  try {
    const info = await gh(repo());
    await gh(`${repo()}/actions/workflows/semanal.yml/dispatches`, { method: "POST",
      body: JSON.stringify({ ref: info.default_branch, inputs: { prueba: prueba ? "true" : "false" } }) });
    toast(prueba ? "Calculando vista previa…" : "Generando y enviando…");
    ultimaRun = { status: "queued" }; pintar();
    setTimeout(sondear, 4000);
  } catch (e) { toast("No se pudo lanzar: " + e.message, 4500); }
}

let ramaGH = "";
/* auto: la app lo lanza sola al abrirla o al volver a ella, si lo último tiene más de 3 minutos */
async function lanzarInforme(auto = false) {
  if (demo()) { if (!auto) toast("Modo demo: conecta tu repositorio en Ajustes"); return; }
  if (actualizando) return;
  const avisa = () => { App.estado(); if (!auto && $("#v").hidden) pintar(); };
  const foto = () => JSON.stringify([{ ...panel, generado: 0 }, informes]);
  let cambio = false;
  actualizando = true; avisa();
  try {
    const prev = await ultimaRunInforme(), viva = prev && prev.status !== "completed", id0 = prev?.id || 0;
    if (auto === true && !viva && runInforme && Date.now() - new Date(runInforme.updated_at) < 3 * 60000) return;
    if (!viva) {
      ramaGH ||= (await gh(repo())).default_branch;
      await gh(`${repo()}/actions/workflows/informe.yml/dispatches`, { method: "POST", body: JSON.stringify({ ref: ramaGH }) });
    }
    const inicio = Date.now(); let fin = null;
    while (!fin && Date.now() - inicio < 3 * 60000) {
      await new Promise(r => setTimeout(r, 2500));
      const r = await ultimaRunInforme();
      if (r && (viva ? r.id >= id0 : r.id > id0) && r.status === "completed") fin = r;
    }
    if (!fin) throw new Error("GitHub está tardando más de lo normal");
    if (fin.conclusion !== "success") throw new Error("falló en GitHub");
    const antes = foto();
    const [i, p] = await Promise.all([leerArchivo("informes.json").catch(() => null), leerArchivo("panel.json").catch(() => null), cargarTiempo(), cargarEsfuerzos(), cargarRecorridos()]);
    if (i) informes = i.json; if (p) panel = p.json;
    cambio = foto() !== antes;
    if (!auto) toast(cambio ? "Datos actualizados" : "Ya lo tenías todo al día");
  } catch (e) { console.warn(e); if (!auto) toast("No se pudo actualizar: " + e.message, 4500); }
  finally {
    actualizando = false;
    const a = document.activeElement, ocupado = RC.anda || /^(INPUT|TEXTAREA|SELECT)$/.test(a?.tagName || "") || document.querySelector("#v .plg[open],#vista details[open]");
    if (!auto || (cambio && !ocupado)) pintar(); else { App.estado(); refrescaClima(); if (cambio) toast("Hay datos nuevos. Cambia de pantalla para verlos.", 4000); }
  }
}

async function estadoRun() {
  const d = await gh(`${repo()}/actions/workflows/semanal.yml/runs?per_page=1`);
  ultimaRun = d.workflow_runs[0] || null;
  return ultimaRun;
}

async function sondear() {
  clearTimeout(sondeo);
  try {
    const r = await estadoRun();
    if (r && r.status !== "completed") { pintarRun(); sondeo = setTimeout(sondear, 5000); return; }
    if (r && r.conclusion === "success") { toast("Plan listo"); plan = (await leerArchivo("ultimo_plan.json")).json; }
    else if (r) toast("La ejecución falló. Mira el registro en GitHub.", 4500);
  } catch (e) { toast(e.message); }
  pintar();
}

/* ============ Utilidades de entreno ============ */
const ZONAS = [[56, "--z1", "Z1"], [76, "--z2", "Z2"], [91, "--z3", "Z3"], [106, "--z4", "Z4"], [121, "--z5", "Z5"], [999, "--z6", "Z6+"]];
const zona = p => ZONAS.find(z => p < z[0]);
const DIAS = ["L", "M", "X", "J", "V", "S", "D"];
const DIAS_L = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

function fechaBonita(iso) {
  const d = new Date(iso + "T12:00:00");
  return `${DIAS_L[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
}

function aVatios(texto, ftp) {
  return texto.replace(/(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?%/g, (_, a, b) => {
    const w1 = Math.round(a * ftp / 100);
    return b ? `${w1}–${Math.round(b * ftp / 100)} W` : `${w1} W`;
  });
}

function svgPerfil(perfil) {
  const W = 600, H = 92, total = perfil.reduce((s, x) => s + x[0], 0);
  const max = Math.max(130, ...perfil.flatMap(x => [x[1], x[2]]));
  const y = p => H - (p / max) * (H - 6);
  let x = 0, out = "";
  for (const [s, a, b] of perfil) {
    const w = (s / total) * W, col = `var(${zona((a + b) / 2)[1]})`;
    out += `<path d="M${x},${H} L${x},${y(a)} L${x + w},${y(b)} L${x + w},${H}Z" fill="${col}"/>`;
    x += w;
  }
  const ftpY = y(100);
  return `<svg class="prof" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${out}
    <line x1="0" x2="${W}" y1="${ftpY}" y2="${ftpY}" stroke="#fff" stroke-opacity=".35" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/></svg>`;
}

function tiempoEnZonas(perfil) {
  const t = {};
  for (const [s, a, b] of perfil) { const z = zona((a + b) / 2)[2]; t[z] = (t[z] || 0) + s; }
  return ZONAS.filter(z => t[z[2]]).map(z => `<span><i style="background:var(${z[1]})"></i>${z[2]} ${Math.round(t[z[2]] / 60)}'</span>`).join("");
}

/* ============ Vistas ============ */
function pintarRun() {
  const el = $("#run"); if (!el) return;
  if (demo() || !ultimaRun) { el.innerHTML = ""; return; }
  const r = ultimaRun, cls = r.status !== "completed" ? "run" : r.conclusion === "success" ? "ok" : "bad";
  const txt = r.status !== "completed" ? "Ejecutando en GitHub…" :
    `Última ejecución: ${new Date(r.created_at).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })} · ${r.conclusion === "success" ? "correcta" : "con error"}`;
  el.innerHTML = `<span class="dot ${cls}"></span><span>${txt}</span>${r.html_url ? `<a class="sm" href="${r.html_url}" target="_blank" rel="noopener">registro</a>` : ""}`;
}

function vPlan() {
  const ocupado = ultimaRun && ultimaRun.status && ultimaRun.status !== "completed";
  let h = `<div class="btns">
      <button class="b" onclick="lanzar(true)" ${ocupado ? "disabled" : ""}>Vista previa</button>
      <button class="b pri" onclick="lanzar(false)" ${ocupado ? "disabled" : ""}>Generar y enviar</button>
    </div><div class="run" id="run"></div>`;
  if (!plan) return h + `<div class="card empty">Aún no hay plan.<br>Pulsa <b>Vista previa</b> para calcular el de esta semana.</div>`;
  const e = plan.estado, f = e.fatiga;
  const fat = f === 2 ? ["b-bad", "Fatiga alta"] : f === 1 ? ["b-warn", "Algo cargado"] : ["b-ok", "Fresco"];
  const n = (v, d = 0) => v == null ? "–" : (+v).toFixed(d);
  const modo = { subido: "Enviado a Garmin", prueba: "Vista previa (no enviado)", demo: "Datos de ejemplo" }[plan.modo] || plan.modo;
  h += `<div class="card">
    <div class="row"><span class="mut sm">Semana ${plan.semana} · ${esc(plan.fase)}</span><span class="sp"></span><span class="badge ${fat[0]}">${fat[1]}</span></div>
    ${plan.objetivo ? `<div class="big" style="margin-top:6px">${plan.objetivo.dias} días</div><div class="mut">para ${esc(plan.objetivo.nombre)}</div>` : `<div class="big">Sin objetivo próximo</div>`}
    <div class="chips">
      <div class="chip"><b>${n(e.ftp)} W</b><span>FTP</span></div>
      <div class="chip"><b>${n(e.ctl)}</b><span>Fitness (CTL)</span></div>
      <div class="chip"><b style="color:${e.tsb < -20 ? "var(--bad)" : e.tsb < -10 ? "var(--warn)" : "var(--ok)"}">${n(e.tsb)}</b><span>Forma (TSB)</span></div>
      <div class="chip"><b>${n(e.hrv_7)}</b><span>HRV 7d (${n(e.hrv_28)})</span></div>
      <div class="chip"><b>${n(e.fc_7)}</b><span>FC reposo</span></div>
      <div class="chip"><b>${n(e.sueno_7, 1)} h</b><span>Sueño 7d</span></div>
    </div>
    ${plan.notas.map(x => `<div class="note">${esc(x)}</div>`).join("")}
    <div class="mut sm" style="margin-top:10px">${esc(modo)} · ${new Date(plan.generado).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}</div>
  </div><h2>Sesiones</h2>`;
  if (!plan.sesiones.length) h += `<div class="card empty">Esta semana no se programan sesiones.</div>`;
  for (const s of plan.sesiones) {
    h += `<div class="card">
      <div class="ses-date">${fechaBonita(s.fecha)} · ${hms(s.duracion_s || 3600)}${s.tss ? ` · ≈ ${s.tss} TSS` : ""}</div>
      <div class="ses-title">${esc(s.titulo)}</div>
      <div class="mut sm">${esc(s.objetivo)}</div>
      ${s.perfil ? svgPerfil(s.perfil) + `<div class="legend">${tiempoEnZonas(s.perfil)}</div>` : ""}
      <details><summary>Ver pasos en vatios</summary><pre>${esc(aVatios(s.texto, e.ftp))}</pre></details>
    </div>`;
  }
  return h;
}

const ZONAS_LES = ["rodilla", "lumbar", "cadera", "tobillo", "general"];
function vLesiones() {
  const ls = cfg.lesiones = cfg.lesiones || [];
  let h = `<p class="mut sm" style="margin:2px 4px 12px">Leve: evita las sesiones que cargan esa zona · Moderada: solo Z2/tempo · Grave: no se programa nada.</p>`;
  if (!ls.length) h += `<div class="card empty">Sin lesiones registradas </div>`;
  ls.forEach((l, i) => {
    h += `<div class="card">
      <div class="row">
        <select style="flex:1" onchange="cfg.lesiones[${i}].zona=this.value">${ZONAS_LES.map(z => `<option ${z === l.zona ? "selected" : ""}>${z}</option>`).join("")}</select>
        <label class="sw" title="Activa"><input type="checkbox" ${l.activa ? "checked" : ""} onchange="cfg.lesiones[${i}].activa=this.checked"><i></i></label>
        <button class="del" onclick="cfg.lesiones.splice(${i},1);pintar()">✕</button>
      </div>
      <label>Gravedad</label>
      <div class="seg">${["leve", "moderada", "grave"].map(g => `<button class="${g} ${g === l.gravedad ? "on" : ""}" onclick="cfg.lesiones[${i}].gravedad='${g}';pintar()">${g}</button>`).join("")}</div>
      <label>Nota</label><input value="${esc(l.nota)}" oninput="cfg.lesiones[${i}].nota=this.value" placeholder="p. ej. molestia al subir de pie">
    </div>`;
  });
  h += `<button class="lnk" onclick="cfg.lesiones.push({zona:'rodilla',gravedad:'leve',activa:true,nota:''});pintar()">+ Añadir lesión</button>
    <div class="btns" style="grid-template-columns:1fr"><button class="b pri" onclick="guardarConfig('Lesiones actualizadas desde la app')">Guardar</button></div>`;
  return h;
}

function vPruebas() {
  const os = cfg.objetivos = cfg.objetivos || [];
  os.sort((a, b) => a.fecha.localeCompare(b.fecha));
  const hoy = new Date().toISOString().slice(0, 10);
  let h = `<p class="mut sm" style="margin:2px 4px 12px">También se leen las carreras RACE A/B/C que tengas en el calendario de intervals.icu.</p>`;
  os.forEach((o, i) => {
    const dias = Math.round((new Date(o.fecha) - new Date(hoy)) / 864e5);
    h += `<div class="card">
      <div class="row"><input style="flex:1;font-weight:700" value="${esc(o.nombre)}" oninput="cfg.objetivos[${i}].nombre=this.value"><button class="del" onclick="cfg.objetivos.splice(${i},1);pintar()">✕</button></div>
      <div class="grid2">
        <div><label>Fecha ${dias >= 0 ? `· faltan ${dias} d` : "· pasada"}</label><input type="date" value="${esc(o.fecha)}" onchange="cfg.objetivos[${i}].fecha=this.value;pintar()"></div>
        <div><label>Tipo</label><select onchange="cfg.objetivos[${i}].tipo=this.value">${["gravel", "mtb", "carretera"].map(t => `<option ${t === o.tipo ? "selected" : ""}>${t}</option>`).join("")}</select></div>
      </div>
      <label>Prioridad</label>
      <div class="seg">${["A", "B", "C"].map(p => `<button class="${p === o.prioridad ? "on moderada" : ""}" onclick="cfg.objetivos[${i}].prioridad='${p}';pintar()">${p}</button>`).join("")}</div>
    </div>`;
  });
  h += `<button class="lnk" onclick="cfg.objetivos.push({nombre:'Nueva prueba',fecha:'${hoy}',tipo:'gravel',prioridad:'B'});pintar()">+ Añadir prueba</button>
    <div class="btns" style="grid-template-columns:1fr"><button class="b pri" onclick="guardarConfig('Pruebas actualizadas desde la app')">Guardar</button></div>`;
  return h;
}

const larga = () => ({ activa: true, dia: 6, hora: "09:00", ...(cfg.larga || {}) });

function vObjetivos() {
  return `<h2 style="margin-top:4px">Pruebas</h2>` + vPruebas() + `<h2>Lesiones y molestias</h2>` + vLesiones();
}

function vAjustes() {
  const p = cfg.planificacion, a = cfg.atleta;
  return vObjetivos() + `<h2>Entrenamiento</h2><div class="card">
      <label>Días de las 2 sesiones</label>
      <div class="days">${DIAS.map((d, i) => `<button class="${p.dias.includes(i) ? "on" : ""}" onclick="toggleDia(${i})">${d}</button>`).join("")}</div>
      <div class="grid2">
        <div><label>Hora</label><input type="time" value="${esc(p.hora)}" onchange="cfg.planificacion.hora=this.value"></div>
        <div><label>FTP de reserva (W)</label><input type="number" inputmode="numeric" value="${a.ftp_reserva}" onchange="cfg.atleta.ftp_reserva=+this.value"></div>
      </div>
      <div class="row" style="margin-top:14px"><div class="sp"><b>Salida larga planificada</b><div class="mut sm">Duración y bloques según tus pruebas</div></div>
        <label class="sw"><input type="checkbox" ${larga().activa ? "checked" : ""} onchange="cfg.larga={...larga(),activa:this.checked};pintar()"><i></i></label></div>
      ${larga().activa ? `<div class="grid2">
        <div><label>Día</label><select onchange="cfg.larga={...larga(),dia:+this.value}">${DIAS.map((d, i) => `<option value="${i}" ${i === larga().dia ? "selected" : ""}>${["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"][i]}</option>`).join("")}</select></div>
        <div><label>Hora</label><input type="time" value="${esc(larga().hora)}" onchange="cfg.larga={...larga(),hora:this.value}"></div></div>` : ""}
      <label>Inicio de la preparación (bloques 3+1)</label><input type="date" value="${esc(a.inicio_preparacion)}" onchange="cfg.atleta.inicio_preparacion=this.value">
      <div class="btns" style="grid-template-columns:1fr;margin-top:14px"><button class="b pri" onclick="guardarConfig('Ajustes actualizados desde la app')">Guardar</button></div>
    </div>
    <h2>Avisos en el móvil</h2>${vAvisos()}
    <h2>Conexión con GitHub</h2><div class="card">
      <label>Usuario de GitHub</label><input id="c-owner" value="${esc(conn.owner)}" autocapitalize="off" autocomplete="off">
      <label>Repositorio privado del planificador</label><input id="c-repo" value="${esc(conn.repo)}" autocapitalize="off">
      <label>Token (fine-grained)</label><input id="c-token" type="password" value="${esc(conn.token)}" placeholder="github_pat_…" autocomplete="off">
      <p class="mut sm">Se guarda solo en este móvil. Permisos: <b>Contents</b> y <b>Actions</b> en lectura y escritura, únicamente para ese repositorio.</p>
      <div class="btns"><button class="b" onclick="desconectar()">Modo demo</button><button class="b pri" onclick="conectar()">Conectar</button></div>
    </div>
    <p class="mut sm" style="text-align:center">Herramienta orientativa: con dolor que va a más, para y consulta.</p>`;
}

function toggleDia(i) {
  let d = cfg.planificacion.dias;
  if (d.includes(i)) d = d.filter(x => x !== i);
  else { d = [...d, i]; if (d.length > 2) d.shift(); }
  cfg.planificacion.dias = d.sort((a, b) => a - b);
  if (d.length !== 2) toast("Elige exactamente 2 días");
  pintar();
}

async function conectar() {
  conn = { owner: $("#c-owner").value.trim(), repo: $("#c-repo").value.trim(), token: $("#c-token").value.trim() };
  if (!conn.owner || !conn.repo || !conn.token) { toast("Rellena los tres campos"); return; }
  try { await gh(repo()); LS.set("conn", conn); toast("Conectado"); await cargar(); location.hash = "#hoy"; }
  catch (e) { toast("No conecta: " + e.message, 4500); }
}
function desconectar() { conn = { ...conn, token: "" }; LS.set("conn", conn); cargar(); }

async function reparar() {
  try { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch {}
  try { for (const k of await caches.keys()) await caches.delete(k); } catch {}
  location.replace(location.pathname + "?r=" + Date.now());
}

function pintar() { App.pintar(); }

function pintarSeguro() {
  if (!cfg) { $("#vista").innerHTML = `<div class="card empty">${rodando("Cargando")}</div>`; return; }
  for (const k in GRAF) delete GRAF[k];
  $("#vista").innerHTML = ({ panel: vPanel, resumen: vResumen, plan: vPlan, informes: vInformes, consulta: vConsulta, ajustes: vAjustes, tiempo: vTiempo, nutricion: vNutricion, segmentos: vSegmentos, recorridos: vRecorridos })[tab]();
  pintarRun();
  activarGraficos(); montaRecorrido();
  if (demo() && tab === "plan") $("#vista").insertAdjacentHTML("afterbegin",
    `<div class="note" style="margin:0 0 12px">Modo demo con datos de ejemplo. Conecta tu repositorio en <b>Ajustes</b>.</div>`);
}

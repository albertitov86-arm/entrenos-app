"use strict";
/* Esfuerzo percibido, hora de llegada de los datos a intervals.icu y avisos del móvil. */

const RPE_N = ["", "Muy, muy fácil", "Muy fácil", "Fácil", "Cómodo", "Algo duro", "Duro", "Bastante duro", "Muy duro", "Casi al límite", "Máximo"];
const RPE_C = ["", "#3987e5", "#2f9fc4", "#2aa889", "#3DBE5A", "#8ccf5e", "#d9c53a", "#F0B429", "#ee8b3c", "#ec6a4c", "#e5484d"];
/* Compara lo que te costó con la intensidad real. La duración también pesa. */
function leeRpe(f, v) {
  if (!v || !f.if || f.duracion_min < 20) return "";
  const x = f.if, e = (x < .55 ? 2 : x < .65 ? 3 : x < .75 ? 4 : x < .83 ? 5.5 : x < .9 ? 6.5 : x < 1 ? 8 : 9) + (f.duracion_min > 180 ? 1.5 : f.duracion_min > 120 ? 1 : 0);
  return v - e >= 2 ? "Te costó más de lo normal para esa intensidad. Si se repite, puede ser cansancio." : e - v >= 2 ? "Te costó menos de lo normal para esa intensidad. Buena señal." : "Encaja con la intensidad que hiciste.";
}
function vRpe(f) {
  const v = Rpe.de(f), id = esc(f.id);
  if (v && Rpe.abierto !== String(f.id)) return `<div class="rpe" data-rpe="${id}"><button class="rpv" onclick="Rpe.abierto='${id}';pintaRpe('${id}')" aria-label="Esfuerzo ${v} de 10, ${RPE_N[v]}. Cambiar"><span class="rpn" style="--c:${RPE_C[v]}">${v}</span><span><b>${RPE_N[v]}</b><small>Esfuerzo percibido${leeRpe(f, v) ? ". " + leeRpe(f, v) : ""}</small></span><i>Cambiar</i></button></div>`;
  return `<div class="rpe" data-rpe="${id}"><b class="rpt">¿Cuánto te costó?</b><div class="rps">${RPE_N.slice(1).map((n, k) => `<button style="--c:${RPE_C[k + 1]}" aria-pressed="${v === k + 1}" aria-label="${k + 1}, ${n}" onclick="ponRpe('${id}',${k + 1})">${k + 1}</button>`).join("")}</div><div class="rpe2"><small>Muy fácil</small><small>Máximo</small></div></div>`;
}
function pintaRpe(id) { const f = informes.find(x => String(x.id) === id); if (f) document.querySelectorAll(`[data-rpe="${CSS.escape(id)}"]`).forEach(e => { e.outerHTML = vRpe(f); }); }
function ponRpe(id, v) {
  Rpe.abierto = null; Rpe.nuevo[id] = v; Rpe.haz({ id, v }); pintaRpe(id);
  if (demo()) return;
  clearTimeout(Rpe.espera);
  /* Unos segundos por si corriges, y el motor lo lleva a intervals.icu */
  Rpe.espera = setTimeout(async function manda() {
    await Rpe.envia();
    if (Rpe.ops.length) return toast("Esfuerzo guardado en el móvil. Se enviará cuando haya conexión.", 4000);
    if (actualizando) { Rpe.espera = setTimeout(manda, 6000); return; }
    lanzarInforme("ya");
  }, 4000);
}

/* ---- Cuándo recibió intervals.icu los datos ---- */
const horaCorta = t => { const h = new Date(t); if (isNaN(h)) return ""; const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(h).setHours(0, 0, 0, 0)) / 864e5), x = h.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  return d <= 0 ? "hoy a las " + x : d === 1 ? "ayer a las " + x : `el ${h.toLocaleDateString("es-ES", { day: "numeric", month: "short" })} a las ${x}`; };
function vVolcado() {
  const v = panel?.volcado; if (!v) return ""; const l = [["bici", "Entreno", v.entreno?.h], ["salud", "Salud", v.salud]].filter(x => x[2] && horaCorta(x[2]));
  return l.length ? `<div class="volc"><span>Intervals:</span>${l.map(([i, n, t]) => `<span>${icono(i, 14)}${n.toLowerCase()} ${horaCorta(t).replace(" a las", "").replace(/^el /, "")}</span>`).join("")}</div>` : "";
}

/* ---- Avisos del móvil: los da la app de Android, aunque esté cerrada ---- */
const Avisos = {
  hay: () => typeof window.AppEntrenos?.avisosEstado === "function", texto: "", probando: false,
  estado() { try { return JSON.parse(window.AppEntrenos.avisosEstado()); } catch { return {}; } },
  activa() {
    const k = $("#avk").value.trim(); if (!k) return toast("Pega antes tu clave de intervals.icu");
    if (demo()) return toast("Conecta antes la app con GitHub");
    this.probando = true; this.texto = ""; window.AppEntrenos.avisosActivar(k, `${conn.owner}/${conn.repo}`, conn.token); this.pinta();
  },
  quita() { window.AppEntrenos.avisosQuitar(); this.texto = ""; this.pinta(); },
  repo() { if (this.hay() && !demo() && this.estado().activo) window.AppEntrenos.avisosRepo(`${conn.owner}/${conn.repo}`, conn.token); },
  pinta() { const e = $("#avisos"); if (e) e.outerHTML = vAvisos(); }
};
/* La app de Android llama aquí al terminar */
window.avisosCambio = r => { Avisos.probando = false; Avisos.texto = { ok: "", clave: "Intervals.icu no acepta esa clave. Cópiala otra vez entera.", red: "No hay conexión con intervals.icu. Prueba en un momento.", permiso: "" }[r] ?? ""; Avisos.pinta(); };
function vAvisos() {
  let o;
  if (!window.AppEntrenos) o = `<p class="ayuda" style="margin:0">Los avisos solo funcionan en la app de Android.</p>`;
  else if (!Avisos.hay()) o = `<p class="ayuda" style="margin:0">Para recibir avisos, instala la versión 1.3 de la app encima de la que tienes. No pierdes nada.</p>`;
  else {
    const e = Avisos.estado(), mal = Avisos.texto || { clave: "Intervals.icu ha rechazado la clave. Quita los avisos y ponla otra vez.", github: "El último entreno llegó, pero GitHub no pudo preparar el informe. ¿Ha caducado el token?" }[e.error] || "";
    o = e.activo ? `<div class="row"><div class="sp"><b>Activados</b><div class="mut sm">${e.ultima ? "Última comprobación " + horaCorta(e.ultima) : "Primera comprobación en marcha"}</div></div><button class="b" style="width:auto" onclick="Avisos.quita()">Quitar</button></div>
      ${e.permiso ? "" : `<div class="note">Falta tu permiso para mostrar notificaciones.</div><button class="b pri" style="width:100%" onclick="window.AppEntrenos.avisosPermiso()">Permitir notificaciones</button>`}
      <div class="btns" style="grid-template-columns:1fr;margin-top:12px"><button class="b" onclick="window.AppEntrenos.avisosProbar()">Enviar un aviso de prueba</button></div>
      <p class="ayuda">El móvil mira intervals.icu cada 15 minutos, más o menos. Para que Huawei no lo duerma: Ajustes, Batería, Inicio de aplicaciones, Mis Entrenos, gestionar manualmente, y deja las tres opciones activadas.</p>`
      : `<p class="sm" style="line-height:1.55;margin-top:0">Te aviso cuando llegue un entreno con su informe listo, y por la mañana cuando estén tus datos de sueño.<br>1. Abre <a href="https://intervals.icu/settings" target="_blank" rel="noopener">los ajustes de intervals.icu</a>.<br>2. Abajo, en «Developer Settings», copia tu «API Key».<br>3. Pégala aquí. Se guarda solo en este móvil.</p>
      <input id="avk" type="password" autocomplete="off" placeholder="Pega aquí tu API Key" aria-label="API Key de intervals.icu"><button class="b pri" style="width:100%;margin-top:10px" onclick="Avisos.activa()" ${Avisos.probando ? "disabled" : ""}>${Avisos.probando ? "Comprobando la clave" : "Activar avisos"}</button>`;
    if (mal) o += `<div class="note">${mal}</div>`;
  }
  return `<div class="card" id="avisos">${o}</div>`;
}

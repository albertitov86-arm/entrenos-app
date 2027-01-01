"use strict";
/* =====================================================================
   Gráficos SVG (sin librerías) + vistas Panel e Informe detallado.
   Colores: series en orden fijo (azul, naranja, aqua); estados con
   icono + texto, nunca solo color. Un eje Y por gráfico.
   ===================================================================== */
const COL = { s1: "#3987e5", s2: "#d95926", s3: "#199e70", good: "#0ca30c", warning: "#fab219", serious: "#ec835a", critical: "#d03b3b",
  grid: "#2a313d", eje: "#8b95a5", band: "rgba(255,255,255,.045)" };
const ICONO = { good: "✓", warning: "!", serious: "!", critical: "✕" };
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const fCorta = iso => { const d = new Date(iso + "T12:00:00"); return `${d.getDate()} ${MES[d.getMonth()]}`; };
const hms = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h}h${String(m).padStart(2, "0")}` : `${m}'`; };
const GRAF = {};
// Ancho real disponible: así el SVG no se deforma y el texto se ve nítido
const anchoGraf = () => Math.max(260, Math.min(640, window.innerWidth) - 28 - 30);               // configuraciones de gráficos para el hover
let grafId = 0;

/* ---------- Gráfico de líneas con cruz y tooltip (sincronizable) ---------- */
function gLineas({ series, x, alto = 150, yMin, yMax, bandas = [], refs = [], marcas = [], grupo = null, fx = v => v, fy = v => v, unidad = "", relleno = false }) {
  const id = "g" + (++grafId), W = anchoGraf(), H = alto, PL = 34, PR = 8, PT = 8, PB = 20;
  const vals = series.flatMap(s => s.v).filter(v => v != null);
  if (!vals.length) return `<div class="empty sm">Sin datos todavía</div>`;
  let lo = yMin ?? Math.min(...vals, ...refs.map(r => r.y)), hi = yMax ?? Math.max(...vals, ...refs.map(r => r.y));
  if (hi === lo) { hi += 1; lo -= 1; }
  const pad = (hi - lo) * 0.08; if (yMin == null) lo -= pad; if (yMax == null) hi += pad;
  const n = x.length, X = i => PL + (n <= 1 ? 0 : i * (W - PL - PR) / (n - 1)), Y = v => PT + (hi - v) * (H - PT - PB) / (hi - lo);
  let s = "";
  for (const b of bandas) {
    const y1 = Y(Math.min(hi, b.hasta)), y2 = Y(Math.max(lo, b.desde)); if (y2 <= y1) continue;
    s += `<rect x="${PL}" y="${y1}" width="${W - PL - PR}" height="${y2 - y1}" fill="${b.color || COL.band}"/>`;
    if (b.label) s += `<text x="${W - PR - 4}" y="${y1 + 11}" text-anchor="end" class="gt">${b.label}</text>`;
  }
  const ticks = 4;
  for (let k = 0; k <= ticks; k++) {
    const v = lo + (hi - lo) * k / ticks, y = Y(v);
    s += `<line x1="${PL}" x2="${W - PR}" y1="${y}" y2="${y}" stroke="${COL.grid}" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
    s += `<text x="${PL - 5}" y="${y + 3.5}" text-anchor="end" class="gt">${fy(Math.round(v))}</text>`;
  }
  const nTicks = Math.min(5, n);
  for (let k = 0; k < nTicks; k++) {
    const i = Math.round(k * (n - 1) / Math.max(1, nTicks - 1));
    s += `<text x="${X(i)}" y="${H - 5}" text-anchor="${k === 0 ? "start" : k === nTicks - 1 ? "end" : "middle"}" class="gt">${fx(x[i])}</text>`;
  }
  for (const r of refs) s += `<line x1="${PL}" x2="${W - PR}" y1="${Y(r.y)}" y2="${Y(r.y)}" stroke="#fff" stroke-opacity=".45" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>` +
    `<text x="${PL + 4}" y="${Y(r.y) - 4}" class="gt">${r.label}</text>`;
  for (const mk of marcas) {
    const i = x.indexOf(mk.x); if (i < 0) continue;
    s += `<line x1="${X(i)}" x2="${X(i)}" y1="${PT}" y2="${H - PB}" stroke="${mk.color || "#fff"}" stroke-opacity="${mk.color ? 1 : .5}" stroke-width="1.5" ${mk.discontinua ? 'stroke-dasharray="3 3"' : ""} vector-effect="non-scaling-stroke"/>` +
      `<text x="${X(i) - 4}" y="${mk.abajo ? H - PB - 5 : PT + 10}" text-anchor="end" class="gt" style="fill:#e8ebf0">${mk.label}</text>`;
  }
  for (const se of series) {
    let d = "", abierto = false;
    se.v.forEach((v, i) => { if (v == null) { abierto = false; return; } d += `${abierto ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`; abierto = true; });
    if (relleno && series.length === 1) {
      const ini = se.v.findIndex(v => v != null), fin = se.v.length - 1 - [...se.v].reverse().findIndex(v => v != null);
      s += `<path d="${d}L${X(fin)},${Y(lo)}L${X(ini)},${Y(lo)}Z" fill="${se.color}" fill-opacity=".18"/>`;
    }
    s += `<path d="${d}" fill="none" stroke="${se.color}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke" ${se.discontinua ? 'stroke-dasharray="5 4"' : ""}/>`;
  }
  s += `<line class="cruz" x1="0" x2="0" y1="${PT}" y2="${H - PB}" stroke="#fff" stroke-opacity=".5" vector-effect="non-scaling-stroke" style="display:none"/>`;
  s += series.map((se, k) => `<circle class="pto p${k}" r="4" fill="${se.color}" stroke="#171b22" stroke-width="2" style="display:none"/>`).join("");
  GRAF[id] = { series, x, X, Y, W, PL, PR, n, grupo, fx, unidad };
  const leyenda = series.length > 1 ? `<div class="leyenda">${series.map(se => `<span><i style="background:${se.color}${se.discontinua ? ";height:2px" : ""}"></i>${se.nombre}</span>`).join("")}</div>` : "";
  return `${leyenda}<div class="graf" data-g="${id}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="height:${H}px">${s}</svg><div class="tip" style="display:none"></div></div>`;
}

/* ---------- Barras verticales con tooltip ---------- */
function gBarras({ etiquetas, valores, alto = 140, color = COL.s1, destacar = -1, unidad = "", detalle = [] }) {
  const id = "g" + (++grafId), W = anchoGraf(), H = alto, PL = 34, PR = 8, PT = 14, PB = 20;
  const max = Math.max(1, ...valores) * 1.1, n = valores.length, paso = (W - PL - PR) / n, bw = Math.min(46, Math.max(4, paso - 6));
  const Y = v => PT + (max - v) * (H - PT - PB) / max;
  let s = "";
  for (let k = 0; k <= 3; k++) { const v = max * k / 3, y = Y(v);
    s += `<line x1="${PL}" x2="${W - PR}" y1="${y}" y2="${y}" stroke="${COL.grid}" vector-effect="non-scaling-stroke"/><text x="${PL - 5}" y="${y + 3.5}" text-anchor="end" class="gt">${Math.round(v)}</text>`; }
  valores.forEach((v, i) => {
    const x = PL + i * paso + (paso - bw) / 2, y = Y(v), h = Math.max(0, H - PB - y), r = Math.min(4, bw / 2, h);
    const fill = i === destacar ? "none" : color, st = i === destacar ? `stroke="${color}" stroke-width="2" stroke-dasharray="4 3"` : "";
    s += h > 0 ? `<path d="M${x},${H - PB}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${H - PB}Z" fill="${fill}" ${st} vector-effect="non-scaling-stroke"/>` : "";
    if (i % Math.ceil(n / 6) === 0 || i === n - 1) s += `<text x="${x + bw / 2}" y="${H - 5}" text-anchor="middle" class="gt">${etiquetas[i]}</text>`;
  });
  GRAF[id] = { barras: true, valores, etiquetas, detalle, unidad, n, PL, PR, W };
  return `<div class="graf" data-g="${id}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="height:${H}px">${s}</svg><div class="tip" style="display:none"></div></div>`;
}

/* ---------- Barra apilada 100 % (zonas) ---------- */
const COL_Z = { Z1: "var(--z1)", Z2: "var(--z2)", Z3: "var(--z3)", Z4: "var(--z4)", Z5: "var(--z5)", "Z6+": "var(--z6)" };
const NOM_Z = { Z1: "Recuperación", Z2: "Resistencia", Z3: "Tempo", Z4: "Umbral", Z5: "VO2max", "Z6+": "Anaeróbico" };
function gZonas(zonas) {
  const orden = ["Z1", "Z2", "Z3", "Z4", "Z5", "Z6+"].filter(z => zonas && zonas[z]);
  const total = orden.reduce((a, z) => a + zonas[z], 0);
  if (!total) return `<div class="empty sm">Sin datos de potencia</div>`;
  const barra = orden.map(z => `<i style="flex:${zonas[z]};background:${COL_Z[z]}" title="${z} ${Math.round(zonas[z] / total * 100)} %"></i>`).join("");
  const filas = orden.map(z => { const p = zonas[z] / total * 100;
    return `<div class="zf"><span><i style="background:${COL_Z[z]}"></i>${z} · ${NOM_Z[z]}</span><b>${p < 1 ? "<1" : Math.round(p)} %</b><span class="mut">${hms(zonas[z])}</span></div>`; }).join("");
  return `<div class="zbar">${barra}</div><div class="zfilas">${filas}</div>`;
}

/* ---------- Anillo de puntuación (stat tile) ---------- */
function anillo(valor, etiqueta, estado, tam = 76, texto = null) {
  const r = 30, c = 2 * Math.PI * r, col = COL[estado] || COL.s1, v = Math.max(0, Math.min(100, valor ?? 0));
  return `<div class="anillo" style="min-width:${tam}px"><div class="ring" style="width:${tam}px;height:${tam}px"><svg viewBox="0 0 76 76" width="${tam}" height="${tam}">
    <circle cx="38" cy="38" r="${r}" fill="none" stroke="${COL.grid}" stroke-width="7"/>
    <circle cx="38" cy="38" r="${r}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round"
      stroke-dasharray="${c * v / 100} ${c}" transform="rotate(-90 38 38)"/></svg>
    <b style="font-size:${Math.round(tam / (texto && texto.length > 3 ? 4.6 : 4))}px">${texto ?? (valor == null ? "–" : valor)}</b></div>${etiqueta ? `<span>${etiqueta}</span>` : ""}</div>`;
}
const estadoDe = v => v == null ? "s1" : v >= 85 ? "good" : v >= 60 ? "warning" : "critical";
const chipEstado = (estado, texto) => `<span class="est est-${estado}"><b>${ICONO[estado] || "•"}</b>${texto}</span>`;

/* ---------- Interacción: cruz + tooltip, sincronizada por grupo ---------- */
function activarGraficos() {
  document.querySelectorAll(".graf").forEach(el => {
    const g = GRAF[el.dataset.g]; if (!g) return;
    const mover = ev => {
      const r = el.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * g.W;
      let i;
      if (g.barras) i = Math.floor((px - g.PL) / ((g.W - g.PL - g.PR) / g.n));
      else i = Math.round((px - g.PL) / ((g.W - g.PL - g.PR) / Math.max(1, g.n - 1)));
      i = Math.max(0, Math.min(g.n - 1, i));
      const objetivos = g.grupo ? [...document.querySelectorAll(".graf")].filter(e => GRAF[e.dataset.g]?.grupo === g.grupo) : [el];
      objetivos.forEach(e => mostrar(e, i, e === el ? (ev.clientX - r.left) / r.width : null));
    };
    const salir = () => { const objs = g.grupo ? [...document.querySelectorAll(".graf")].filter(e => GRAF[e.dataset.g]?.grupo === g.grupo) : [el];
      objs.forEach(e => { e.querySelector(".tip").style.display = "none"; e.querySelectorAll(".cruz,.pto").forEach(c => c.style.display = "none"); }); };
    el.addEventListener("pointermove", mover); el.addEventListener("pointerdown", mover); el.addEventListener("pointerleave", salir);
  });
}
function mostrar(el, i, frac) {
  const g = GRAF[el.dataset.g], tip = el.querySelector(".tip");
  let html;
  if (g.barras) html = `<b>${g.etiquetas[i]}</b><br>${g.valores[i]} ${g.unidad}${g.detalle[i] ? "<br>" + g.detalle[i] : ""}`;
  else {
    const cx = g.X(i);
    const cruz = el.querySelector(".cruz"); cruz.setAttribute("x1", cx); cruz.setAttribute("x2", cx); cruz.style.display = "";
    g.series.forEach((se, k) => { const c = el.querySelector(".p" + k), v = se.v[i];
      if (v == null) { c.style.display = "none"; return; } c.setAttribute("cx", cx); c.setAttribute("cy", g.Y(v)); c.style.display = ""; });
    html = `<b>${g.fx(g.x[i], true)}</b>` + g.series.map(se => `<br><i style="background:${se.color}"></i>${se.nombre}: <b>${se.v[i] ?? "–"}</b>${se.u ?? g.unidad}`).join("");
  }
  tip.innerHTML = html; tip.style.display = "";
  const f = frac ?? (g.barras ? (i + .5) / g.n : g.X(i) / g.W);
  tip.style.left = f > .6 ? "" : `calc(${f * 100}% + 10px)`; tip.style.right = f > .6 ? `calc(${(1 - f) * 100}% + 10px)` : "";
}

/* =====================================================================
   VISTA PANEL
   ===================================================================== */
function vPanel() {
  const p = panel;
  if (!p) return `<div class="card empty">El panel aparecerá tras la próxima ejecución automática (varias al día).<br><br>
    <button class="b pri" onclick="lanzarInforme()">Actualizar ahora</button></div>`;
  const d = p.disposicion, h = p.hoy, eh = d.entreno_hoy;
  const hora = runInforme ? new Date(runInforme.updated_at).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }) : null;
  const diaRun = runInforme ? new Date(runInforme.updated_at).toISOString().slice(0, 10) : null;
  const cuando = demo() ? `Datos de ejemplo · ${fCorta(p.generado_dia)}`
    : hora ? `Actualizado ${diaRun === new Date().toISOString().slice(0, 10) ? "hoy" : fCorta(diaRun)} a las ${hora}` : `Datos del ${fCorta(p.generado_dia)}`;
  let o = `<div class="actbar"><span class="dot ${actualizando ? "run" : "ok"}"></span><span>${actualizando ? "Actualizando…" : cuando}</span>
    <button onclick="lanzarInforme()" ${actualizando ? "disabled" : ""}>↻ ${actualizando ? "Espera" : "Actualizar ahora"}</button></div>`;
  o += `<div class="card hero">
    <div class="row" style="gap:14px">${anillo(d.puntos, eh ? "esta mañana" : "hoy", eh ? "good" : d.estado, 92)}
      <div class="sp"><div class="mut sm">${eh ? "Disposición con la que empezaste el día" : "Disposición para entrenar"}</div><div class="big">${esc(d.texto)}</div>
      <div class="mut sm">Según sueño, HRV, pulso y forma · orientativo</div></div></div>
    ${eh ? `<div class="hecho"><span style="font-size:22px"></span><div class="sp"><b>Hoy: ${esc(eh.nombre)}</b>${eh.n > 1 ? ` (+${eh.n - 1})` : ""}
        <div class="mut sm">${hms(eh.min * 60)} · ${eh.tss} TSS${eh.nota != null ? ` · nota ${eh.nota}/100` : ""}</div></div>
        ${eh.nota != null ? `<button class="lnk" onclick="tab='informes';marcarNav();abrirInforme(Math.max(0, informes.findIndex(i => String(i.id) === String('${eh.id}'))))">Ver informe ›</button>` : ""}</div>
      ${d.manana ? `<div class="manana"><b style="color:var(--tx)">Mañana:</b> forma ≈ ${d.manana.tsb > 0 ? "+" : ""}${d.manana.tsb}. ${esc(d.manana.texto)}</div>` : ""}` : ""}
    <div class="factores">${d.factores.map(f => `<div class="fac">${chipEstado(f.estado, esc(f.nombre))}<b>${esc(f.valor)}</b><span class="mut">${esc(f.texto)}</span></div>`).join("")}</div>
  </div>`;

  if (p.objetivos?.length) o += `<div class="cuenta">${p.objetivos.slice(0, 3).map(ob => `<div class="card cd"><b>${ob.dias}</b><span>días</span><div class="sm">${esc(ob.nombre)}</div><div class="mut sm">${ob.tipo} · ${fCorta(ob.fecha)}</div></div>`).join("")}</div>`;

  if (p.adaptacion?.length) o += `<div class="card">${p.adaptacion.map(t => `<div class="row" style="gap:8px;margin:3px 0">${chipEstado("good", "Plan")}<span class="sm">${esc(t)}</span></div>`).join("")}</div>`;

  if (p.proyeccion?.serie?.length) {
    const pr = p.proyeccion, hist = p.serie.slice(-42), xs2 = [...hist.map(s => s.d), ...pr.serie.map(s => s.d)];
    const nH = hist.length, nP = pr.serie.length, fx2 = (d, largo) => largo ? fCorta(d) : fCorta(d).replace(" ", "/");
    const marcas = [{ x: p.generado_dia, label: "hoy", discontinua: true }, ...pr.veredictos.map(v => ({ x: v.fecha, label: nombreCorto(v.nombre), color: COL.s2, abajo: true }))];
    o += `<h2>Camino a tus pruebas</h2>${pr.veredictos.map(v => `<div class="card">
        <div class="row"><b class="sp">${esc(v.nombre)}</b>${chipEstado(v.estado, v.estado === "good" ? "En buen camino" : "Revisar")}</div>
        <div class="chips c3"><div class="chip"><b>${v.ctl}</b><span>Fitness previsto</span></div><div class="chip"><b>${v.tsb > 0 ? "+" : ""}${v.tsb}</b><span>Forma el día</span></div><div class="chip"><b>${fCorta(v.fecha)}</b><span>${v.tipo}</span></div></div>
        <p class="ayuda">${esc(v.texto)}</p></div>`).join("")}
      <div class="card"><div class="sub">Fitness: real y previsto si cumples el plan</div>
      ${gLineas({ series: [{ nombre: "Fitness real", color: COL.s1, v: [...hist.map(s => s.ctl), ...Array(nP).fill(null)] },
                           { nombre: "Fitness previsto", color: COL.s1, discontinua: true, v: [...Array(nH - 1).fill(null), hist[nH - 1]?.ctl ?? null, ...pr.serie.map(s => s.ctl)] }],
          x: xs2, fx: fx2, alto: 150, marcas, grupo: "proy" })}
      <div class="sub">Forma prevista (TSB)</div>
      ${gLineas({ series: [{ nombre: "Forma", color: COL.s3, v: [...hist.map(s => s.tsb), ...pr.serie.map(s => s.tsb)] }], x: xs2, fx: fx2, alto: 120, marcas, grupo: "proy",
          bandas: [{ desde: 5, hasta: 25, label: "ideal para competir", color: "rgba(57,135,229,.10)" }, { desde: -99, hasta: -30, label: "riesgo", color: "rgba(208,59,59,.10)" }] })}
      ${pr.aviso ? `<p class="ayuda">${chipEstado("warning", "Ojo")} ${esc(pr.aviso)}</p>` : ""}
      <p class="ayuda">Supone que haces las sesiones planificadas y tu carga habitual el resto de días. Se recalcula al abrir la app.</p></div>`;
  }

  const ult = p.ftp_hist?.length ? p.ftp_hist[p.ftp_hist.length - 1].eftp : null;
  const wkg = p.peso ? (p.ftp / p.peso).toFixed(2) : null;
  o += `<div class="chips c4">
    <div class="chip"><b>${h.ctl ?? "–"}</b><span>Fitness</span></div>
    <div class="chip"><b>${h.atl ?? "–"}</b><span>Fatiga</span></div>
    <div class="chip"><b>${h.tsb ?? "–"}</b><span>Forma</span></div>
    <div class="chip"><b>${p.ftp}</b><span>FTP W${wkg ? " · " + wkg + " W/kg" : ""}</span></div></div>`;

  const S = p.serie, xs = S.map(s => s.d), fx = (d, largo) => largo ? fCorta(d) : fCorta(d).replace(" ", "/");
  o += `<h2>Fitness y fatiga · 90 días</h2><div class="card">${gLineas({ series: [
      { nombre: "Fitness (CTL)", color: COL.s1, v: S.map(s => s.ctl) }, { nombre: "Fatiga (ATL)", color: COL.s2, v: S.map(s => s.atl) }],
      x: xs, fx, alto: 160, grupo: "fit" })}
    <p class="ayuda">El <b>fitness</b> sube despacio con semanas constantes; la <b>fatiga</b> refleja los últimos 7 días.</p></div>`;
  o += `<h2>Forma (TSB)</h2><div class="card">${gLineas({ series: [{ nombre: "Forma", color: COL.s3, v: S.map(s => s.tsb) }], x: xs, fx, alto: 130, grupo: "fit",
      bandas: [{ desde: 5, hasta: 99, label: "fresco", color: "rgba(57,135,229,.08)" }, { desde: -30, hasta: -10, label: "zona productiva", color: "rgba(12,163,12,.09)" },
               { desde: -99, hasta: -30, label: "riesgo", color: "rgba(208,59,59,.10)" }] })}
    <p class="ayuda">Entre −10 y −30 estás asimilando carga; por debajo de −30, riesgo de pasarte. Para competir, llega entre +5 y +15.</p></div>`;

  const B = S.slice(-30), xb = B.map(s => s.d);
  o += `<h2>Bienestar · 30 días</h2><div class="card">
    <div class="sub">HRV (ms) <span class="mut">· línea discontinua = tu media 28 d</span></div>
    ${gLineas({ series: [{ nombre: "HRV", color: COL.s1, v: B.map(s => s.hrv), u: " ms" }], x: xb, fx, alto: 110, grupo: "bien", refs: h.hrv_base ? [{ y: h.hrv_base, label: "media" }] : [] })}
    <div class="sub">Pulso en reposo (ppm)</div>
    ${gLineas({ series: [{ nombre: "Pulso reposo", color: COL.s2, v: B.map(s => s.fc), u: " ppm" }], x: xb, fx, alto: 100, grupo: "bien", refs: h.fc_base ? [{ y: h.fc_base, label: "media" }] : [] })}
    <div class="sub">Sueño (h)</div>
    ${gLineas({ series: [{ nombre: "Sueño", color: COL.s3, v: B.map(s => s.sueno), u: " h" }], x: xb, fx, alto: 100, grupo: "bien", refs: [{ y: 7, label: "7 h" }] })}
  </div>`;

  const sem = p.semanas;
  o += `<h2>Carga semanal · 12 semanas</h2><div class="card">${gBarras({ etiquetas: sem.map(s => fCorta(s.inicio)), valores: sem.map(s => s.tss), unidad: "TSS",
      destacar: sem.length - 1, detalle: sem.map(s => `${s.horas} h · ${s.n} actividades${s.actual ? " · en curso" : ""}`) })}
    <p class="ayuda">La barra discontinua es la semana en curso. Sube la carga de forma gradual (≈ 5-10 % por semana).</p></div>`;

  const z = p.zonas_28d || {}, tot = Object.values(z).reduce((a, b) => a + b, 0);
  let pol = "";
  if (tot) { const baja = ((z.Z1 || 0) + (z.Z2 || 0)) / tot * 100, media = (z.Z3 || 0) / tot * 100, alta = 100 - baja - media;
    pol = `<p class="ayuda">${Math.round(baja)} % suave · ${Math.round(media)} % tempo · ${Math.round(alta)} % intenso. ${baja < 65 ? "Para pruebas largas conviene más volumen en Z1-Z2 (≈ 75-80 %)." : "Buen reparto: base amplia con calidad."}</p>`; }
  o += `<h2>Zonas de potencia · 4 semanas</h2><div class="card">${gZonas(z)}${pol}</div>`;

  if (p.ftp_hist?.length > 1) o += `<h2>FTP estimado</h2><div class="card">${gLineas({ series: [{ nombre: "eFTP", color: COL.s1, v: p.ftp_hist.map(f => f.eftp), u: " W" }],
      x: p.ftp_hist.map(f => f.d), fx, alto: 120, refs: [{ y: p.ftp, label: `FTP actual ${p.ftp} W` }] })}
    ${ult && ult > p.ftp * 1.03 ? `<p class="ayuda">${chipEstado("good", "Mejora")} El estimado (${ult} W) supera tu FTP: plantéate actualizarlo en intervals.icu.</p>` : ""}</div>`;

  if (p.cumplimiento?.length) o += `<h2>Cumplimiento del plan</h2><div class="card">${gBarras({ etiquetas: p.cumplimiento.map(c => fCorta(c.fecha)),
      valores: p.cumplimiento.map(c => c.nota), unidad: "/ 100", color: COL.s3, alto: 110, detalle: p.cumplimiento.map(c => esc(c.titulo)) })}</div>`;
  return o;
}

/* =====================================================================
   VISTA INFORMES: lista + detalle
   ===================================================================== */
const nombreCorto = n => (n.split(/\s+/).find(w => w.length > 2 && !/^(gran|fondo|marcha|carrera|ruta|desafío|the|la|el|los|las)$/i.test(w)) || n).slice(0, 12);
let informeAbierto = null;
function vInformes() {
  if (informeAbierto != null && informes[informeAbierto]) return vInformeDetalle(informes[informeAbierto]);
  let h = `<div class="btns"><button class="b" onclick="cargar()">↻ Recargar</button><button class="b pri" onclick="lanzarInforme()" ${actualizando ? "disabled" : ""}>${actualizando ? "Analizando…" : "Analizar ya"}</button></div>
    <p class="mut sm" style="margin:-2px 4px 12px">Se analizan solos varias veces al día, después de subir un entreno de bici.</p>`;
  h += vSemana();
  if (informes.length) h += `<h2>Cada salida</h2>`;
  if (!informes.length) return h + `<div class="card empty">Aún no hay informes.<br>Aparecerán tras tu próximo entreno.</div>`;
  informes.forEach((f, k) => {
    const est = estadoDe(f.nota);
    h += `<div class="card fila" onclick="abrirInforme(${k})">
      ${f.nota != null ? anillo(f.nota, "", est, 58) : `<div class="anillo"><div class="ring libre" style="width:58px;height:58px"><b style="font-size:12px;font-weight:600">${f.planificado ? "Sin nota" : "Libre"}</b></div></div>`}
      <div class="sp"><div class="ses-date">${f.fecha ? fechaBonita(f.fecha) : ""}</div>
        <div class="ses-title" style="font-size:16px">${esc(f.nombre)}</div>
        <div class="mut sm">${f.duracion_min}' · ${f.tss ? f.tss + " TSS · " : ""}${esc(f.veredicto)}</div>
        ${f.analisis?.claves?.[0] ? `<div class="sm" style="margin-top:3px">${esc(f.analisis.claves[0].titulo)}</div>` : ""}</div>
      <span class="mut" style="font-size:22px">›</span></div>`;
  });
  return h;
}
function abrirInforme(k) { informeAbierto = k; pintar(); window.scrollTo(0, 0); }
function cerrarInforme() { informeAbierto = null; pintar(); }

function vInformeDetalle(f) {
  const ftp = f.ftp || 200;
  let o = `<button class="lnk" onclick="cerrarInforme()">‹ Todos los informes</button>
  <div class="card">
    <div class="ses-date">${f.fecha ? fechaBonita(f.fecha) : ""} · ${hms(f.duracion_min * 60)}</div>
    <div class="ses-title">${esc(f.nombre)}</div>
    <div class="mut sm">${f.planificado ? "Plan: " + esc(f.planificado) : "Salida libre (no planificada)"}</div>
    <div class="veredicto">${esc(f.veredicto)}</div>
    <div class="anillos">${Object.entries(f.puntuaciones || {}).map(([k, v]) => anillo(v, k, estadoDe(v), 84)).join("")}</div>
  </div>
  <div class="chips c4">
    ${[["TSS", f.tss], ["NP", f.np && f.np + " W"], ["IF", f.if], ["FC media", f.fc_media]].map(([k, v]) => `<div class="chip"><b>${v ?? "–"}</b><span>${k}</span></div>`).join("")}
  </div>`;

  o += `<div class="card">${vRpe(f)}${panel?.volcado?.entrenos?.[f.id] ? `<p class="ayuda" style="margin-bottom:0">Llegó a intervals.icu ${horaCorta(panel.volcado.entrenos[f.id])}.</p>` : ""}</div>`;
  o += bRecorrido(f.id);
  const A = f.analisis;
  if (A) o += `<div class="card"><p class="res">${esc(A.resumen)}</p></div>` + bClaves(A.claves) + bPrevio(A.previo);

  if (f.comparacion) { const c = f.comparacion, est = c.dif > 0 ? "good" : c.dif < -3 ? "warning" : "s1";
    o += `<div class="card comp"><div class="mut sm">Comparado con la misma sesión del ${fCorta(c.fecha)}</div>
      <div class="row"><div class="big">${c.dif > 0 ? "+" : ""}${c.dif} W</div><div class="mut sm sp">media de los bloques de trabajo<br>${c.antes} W → <b style="color:var(--tx)">${c.ahora} W</b></div>
      ${c.dif !== 0 ? chipEstado(est === "s1" ? "good" : est, c.dif > 0 ? "Progresas" : "Algo por debajo") : ""}</div></div>`; }

  if (f.serie && f.serie.w) {
    const S = f.serie, t = S.w.map((_, i) => i * S.paso_s), fx = s => hms(s);
    const bandas = [[0, 55, "Z1"], [55, 75, "Z2"], [75, 90, "Z3"], [90, 105, "Z4"], [105, 120, "Z5"], [120, 400, "Z6+"]]
      .map(([a, b, z]) => ({ desde: a * ftp / 100, hasta: b * ftp / 100, label: z, color: ["Z2", "Z4", "Z6+"].includes(z) ? "rgba(255,255,255,.035)" : "rgba(0,0,0,0)" }));
    const maxW = Math.max(...S.w.filter(v => v != null));
    o += `<h2>Potencia, pulso y cadencia</h2><div class="card">
      <div class="sub">Potencia (W) <span class="mut">· franjas = zonas · línea = FTP ${ftp} W</span></div>
      ${gLineas({ series: [{ nombre: "Potencia", color: COL.s1, v: S.w, u: " W" }], x: t, fx, alto: 170, grupo: "act", yMin: 0, yMax: Math.max(maxW * 1.05, ftp * 1.2), bandas, refs: [{ y: ftp, label: "FTP" }], relleno: true })}
      ${S.hr ? `<div class="sub">Pulso (ppm)</div>${gLineas({ series: [{ nombre: "Pulso", color: COL.s2, v: S.hr, u: " ppm" }], x: t, fx, alto: 110, grupo: "act" })}` : ""}
      ${S.cad ? `<div class="sub">Cadencia (rpm)</div>${gLineas({ series: [{ nombre: "Cadencia", color: COL.s3, v: S.cad, u: " rpm" }], x: t, fx, alto: 90, grupo: "act" })}` : ""}
      <p class="ayuda">Desliza el dedo sobre cualquier gráfico: las tres líneas se sincronizan.</p></div>`;
  }

  if (f.intervalos?.length) {
    const nums = f.intervalos.flatMap(i => [parseInt(i.real) || 0, ...(i.obj.match(/\d+/g) || []).map(Number)]);
    const max = Math.max(...nums) * 1.08, min = Math.min(...nums.filter(Boolean)) * 0.85;
    const pct = v => ((v - min) / (max - min) * 100).toFixed(1);
    const EST = { ok: ["good", "En objetivo"], alto: ["serious", "Por encima"], bajo: ["warning", "Por debajo"], "no hecho": ["critical", "No hecho"] };
    o += `<h2>Bloques de trabajo</h2><div class="card">${f.intervalos.map(i => {
      const [lo, hi] = (i.obj.match(/\d+/g) || []).map(Number), real = parseInt(i.real) || null, [e, txt] = EST[i.estado];
      return `<div class="bul"><div class="row"><b>Bloque ${i.n}</b><span class="mut sm">${hms(i.dur_obj)} · obj. ${esc(i.obj)}</span><span class="sp"></span>${chipEstado(e, txt)}</div>
        <div class="pista"><i class="obj" style="left:${pct(lo)}%;width:${Math.max(1.5, pct(hi ?? lo) - pct(lo))}%"></i>
        ${real ? `<i class="real" style="width:${pct(real)}%;background:${COL[e]}"></i>` : ""}</div>
        <div class="row sm"><span><b>${real ? real + " W" : "—"}</b></span>${i.fc ? `<span class="mut">${i.fc} ppm</span>` : ""}${i.cad ? `<span class="mut">${Math.round(i.cad)} rpm</span>` : ""}</div></div>`;
    }).join("")}<p class="ayuda">La franja gris es el objetivo; la barra, lo que hiciste.</p></div>`;
  }

  if (f.mantenimiento != null) { const r = f.mantenimiento, e = r >= 95 ? "good" : r >= 88 ? "warning" : "critical";
    o += `<h2>Aguante en la 2ª mitad</h2><div class="card"><div class="row"><div class="big">${r} %</div><div class="sp mut sm">de la potencia de la 1ª mitad que mantuviste en la 2ª</div>${chipEstado(e, r >= 95 ? "Muy bien" : r >= 88 ? "Aceptable" : "Bajón")}</div></div>`; }

  if (f.zonas && Object.keys(f.zonas).length) o += `<h2>Tiempo en zonas</h2><div class="card">${gZonas(f.zonas)}</div>`;

  if (A) o += bTramos(A.tramos, !!f.intervalos?.length) + bAjuste(A.ajuste) + bCadencia(A.cadencia) + bEficiencia(A.eficiencia) + bPotencias(A.potencias) + bTiempo(f.id) + bContexto(A);

  if (f.decoupling != null && !(A && A.tramos?.deriva != null)) { const d = f.decoupling, e = d <= 5 ? "good" : d <= 8 ? "warning" : "critical";
    o += `<h2>Resistencia aeróbica</h2><div class="card"><div class="row"><div class="big">${d} %</div><div class="sp mut sm">deriva cardíaca (decoupling): cuánto sube el pulso respecto a la potencia de la 1ª a la 2ª mitad.</div>${chipEstado(e, d <= 5 ? "Buena" : d <= 8 ? "Mejorable" : "Alta")}</div>
      <div class="pista" style="margin-top:10px"><i class="obj" style="left:0;width:${5 / 12 * 100}%;background:rgba(12,163,12,.25)"></i><i class="real" style="width:${Math.min(100, d / 12 * 100)}%;background:${COL[e]}"></i></div>
      <div class="row mut sm"><span>0 %</span><span class="sp"></span><span>5 % · límite recomendado</span><span class="sp"></span><span>12 %</span></div></div>`; }

  if (f.logros?.length && !A) o += `<h2>Lo mejor</h2><div class="card"><ul class="lista ok">${f.logros.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
  if (f.mejoras?.length && !A) o += `<h2>A mejorar</h2><div class="card"><ul class="lista mej">${f.mejoras.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
  if (f.proxima) o += `<div class="card proxima"><b>Para la próxima</b><div>${esc(f.proxima)}</div></div>`;
  return o;
}

/* ---------- Análisis a fondo de una salida ---------- */
const num = (v, d = 0) => v == null ? "–" : (+v).toLocaleString("es-ES", { maximumFractionDigits: d });
const TIPO_C = { mejora: ["warning", "A mejorar"], ojo: ["serious", "Ojo"], logro: ["good", "Bien"], bien: ["good", "Bien"], info: ["s1", "Dato"] };
const punto = e => `<i class="pto" style="background:${COL[e] || COL.s1}"></i>`;

function bClaves(c) {
  if (!c?.length) return "";
  return `<h2>Lo más importante</h2>` + c.map(x => `<div class="card clave" style="border-left-color:${COL[TIPO_C[x.tipo][0]]}">
    <div class="row"><b class="sp">${esc(x.titulo)}</b><span class="mut sm">${TIPO_C[x.tipo][1]}</span></div>
    <p>${esc(x.texto)}</p>${x.hacer ? `<p class="hacer"><b>Qué hacer:</b> ${esc(x.hacer)}</p>` : ""}</div>`).join("");
}
function tablaEstado(filas) {
  return filas.map(x => `<div class="fest">${punto(x.e)}<div class="sp"><b>${esc(x.k)}</b><div class="mut sm">${esc(x.t)}</div></div>
    <div class="der"><b>${esc(x.v)}</b><div class="mut sm">${esc(x.ref)}</div></div></div>`).join("");
}
const bPrevio = p => p ? `<h2>Cómo llegabas</h2><div class="card"><p class="res">${esc(p.texto)}</p>${tablaEstado(p.filas)}</div>` : "";

function bTramos(t, bloques) {
  if (!t) return "";
  const w = t.filas.some(x => x.w), c = t.filas.some(x => x.cad);
  return `<h2>De principio a fin</h2><div class="card">
    <table class="tt"><tr><th>Minutos</th>${w ? "<th>W</th>" : ""}<th>ppm</th>${c ? "<th>rpm</th>" : ""}${w ? "<th>W/latido</th>" : ""}</tr>
    ${t.filas.map(x => `<tr><td>${x.desde}–${x.hasta}</td>${w ? `<td>${num(x.w)}</td>` : ""}<td>${num(x.hr)}</td>${c ? `<td>${num(x.cad)}</td>` : ""}${w ? `<td>${x.ef == null ? "–" : x.ef.toLocaleString("es-ES", { minimumFractionDigits: 2 })}</td>` : ""}</tr>`).join("")}</table>
    ${t.deriva != null && !bloques ? `<div class="row" style="margin-top:12px"><div class="big">${num(t.deriva, 1)} %</div><div class="sp mut sm">de deriva cardíaca sin contar calentamiento ni vuelta a la calma</div>${chipEstado(t.deriva <= 5 ? "good" : t.deriva <= 8 ? "warning" : "critical", t.deriva <= 5 ? "Buena" : t.deriva <= 8 ? "Mejorable" : "Alta")}</div><p class="sm">${esc(t.texto)}</p>` : ""}
    <p class="ayuda">${bloques ? "En una sesión por bloques las partes no son comparables entre sí: mira sobre todo cómo sube el pulso." : "Los vatios por latido dicen cuánto trabajo haces con cada pulsación. Si bajan mucho al final, falta fondo, frescura o hidratación."}</p></div>`;
}
const barraP = (n, p, col) => `<div class="bp"><span>${n}</span><i><b style="width:${p}%;background:${col}"></b></i><em>${p} %</em></div>`;
const bAjuste = a => a ? `<h2>Precisión con los vatios</h2><div class="card"><div class="mut sm" style="margin-bottom:8px">Objetivo: ${a.lo}–${a.hi} W</div>
  ${barraP("Por encima", a.alto, COL.serious)}${barraP("En objetivo", a.dentro, COL.good)}${barraP("Por debajo", a.bajo, COL.warning)}</div>` : "";
const bCadencia = c => c ? `<h2>Cadencia</h2><div class="card"><div class="row"><div class="big">${c.media} rpm</div><div class="sp mut sm">de media pedaleando${c.objetivo ? `<br>la sesión pedía ${c.objetivo} o más` : ""}</div></div>
  <div style="margin-top:10px">${c.reparto.map(x => barraP(x.n, x.p, COL.s3)).join("")}</div>
  ${c.par ? `<p class="ayuda">Fuerza media por pedalada: ${c.par} Nm. Con los mismos vatios a 85 rpm serían ${c.par_85} Nm.</p>` : ""}</div>` : "";
const bEficiencia = e => e ? `<h2>Eficiencia</h2><div class="card"><div class="row"><div class="big">${num(e.ahora, 2)}</div><div class="sp mut sm">vatios por latido<br>${num(e.antes, 2)} en ${e.n > 1 ? `tus ${e.n} salidas parecidas` : "tu salida parecida"}</div>${e.n > 1 && Math.abs(e.dif) >= 3 ? chipEstado(e.dif > 0 ? "good" : "warning", (e.dif > 0 ? "+" : "") + num(e.dif, 1) + " %") : ""}</div>
<div style="margin-top:10px">${(m => e.serie.map((x, k) => `<div class="bp"><span>${k === e.serie.length - 1 ? "Esta" : fCorta(x.d)}</span><i><b style="width:${(x.v / m * 100).toFixed(0)}%;background:${k === e.serie.length - 1 ? COL.s1 : COL.s3}"></b></i><em>${num(x.v, 2)}</em></div>`).join(""))(Math.max(...e.serie.map(x => x.v)))}</div>
  <p class="ayuda">Solo se compara con salidas del mismo tipo e intensidad parecida. Cuanto más alto, mejor.</p></div>` : "";
const bPotencias = p => p?.length ? `<h2>Mejores potencias</h2><div class="card"><table class="tt"><tr><th>Tiempo</th><th>Hoy</th><th>W/kg</th><th>Mejor en 90 días</th></tr>
  ${p.map(x => `<tr><td>${x.n}</td><td>${x.w} W</td><td>${num(x.wkg, 1)}</td><td>${x.ant == null ? "–" : x.w > x.ant ? `<b style="color:${COL.good}">Hoy</b>` : x.ant + " W"}</td></tr>`).join("")}</table>
  <p class="ayuda">En una sesión suave es normal quedar lejos de tu mejor marca.</p></div>` : "";
function bContexto(A) {
  const c = A.contexto, p = A.prueba;
  return `<h2>Dentro de tu preparación</h2><div class="card">
    <div class="fest"><div class="sp"><b>Carga de la semana hasta ese día</b>${c.parte ? `<div class="mut sm">esta salida fue el ${c.parte} %</div>` : ""}</div><div class="der"><b>${num(c.semana_tss)} TSS</b></div></div>
    <div class="fest"><div class="sp"><b>Salidas en los 28 días anteriores</b></div><div class="der"><b>${c.salidas_28}</b></div></div>
    <div class="fest"><div class="sp"><b>Salida más larga en ese tiempo</b></div><div class="der"><b>${hms(c.larga_28 * 3600)}</b></div></div>
    ${p ? `<div class="fest"><div class="sp"><b>${esc(p.nombre)}</b></div><div class="der"><b>${p.dias} días</b></div></div>` : ""}</div>`;
}

/* ---------- Informe de la semana y patrones ---------- */
let semSel = 0;
function vSemana() {
  const F = panel?.a_fondo; if (!F?.semanas?.length) return "";
  const s = F.semanas[Math.min(semSel, F.semanas.length - 1)];
  return `<h2>Tu semana a fondo</h2>
  <div class="sems">${F.semanas.map((x, i) => `<button class="${i === semSel ? "on" : ""}" aria-pressed="${i === semSel}" onclick="semSel=${i};pintar()">${i === 0 && x.en_curso ? "Esta" : fCorta(x.inicio)}</button>`).join("")}</div>
  <div class="card"><div class="mut sm" style="margin-bottom:8px">Del ${fCorta(s.inicio)} al ${fCorta(s.fin)}${s.en_curso ? " · en curso" : ""}</div>
    ${s.conclusiones.map(c => `<div class="con">${punto(TIPO_C[c.tipo][0])}<span>${esc(c.texto)}</span></div>`).join("")}</div>
  <div class="card"><div class="sub" style="margin-top:0">Frente a tus 4 semanas anteriores</div>
    ${s.filas.map(x => `<div class="fest">${punto(x.e)}<div class="sp"><b>${esc(x.k)}</b><div class="mut sm">${x.ref ? "antes " + esc(x.ref) : ""}</div></div><div class="der"><b>${esc(x.v)}</b><div class="mut sm">${x.dif == null ? "" : (x.dif > 0 ? "+" : "") + x.dif + " %"}</div></div></div>`).join("")}
    ${s.deportes.length ? `<p class="ayuda">${s.deportes.map(d => `${esc(d.n)} ${hms(d.h * 3600)}`).join(" · ")}</p>` : ""}
    ${s.en_curso ? `<p class="ayuda">Las semanas anteriores se cuentan hasta el mismo día, para que la comparación sea justa.</p>` : ""}</div>` + vPatrones(F.patrones);
}
function vPatrones(ps) {
  if (!ps?.length) return "";
  return `<h2>Lo que dicen tus últimos 90 días</h2><div class="card">${ps.map(p => { const mx = Math.max(p.a.v, p.b.v);
    return `<div class="pat"><b>${esc(p.texto)}</b>${[p.a, p.b].map((q, i) => `<div class="bp"><span>${esc(q.n)}</span><i><b style="width:${(q.v / mx * 100).toFixed(0)}%;background:${i ? COL.s3 : COL.s1}"></b></i><em>${num(q.v, 1)} ${p.u}</em></div>`).join("")}<div class="mut sm">${p.a.c} días frente a ${p.b.c}</div></div>`; }).join("")}
    <p class="ayuda">Son coincidencias en tus datos, no prueban que una cosa cause la otra. Solo salen las diferencias claras.</p></div>`;
}


/* =====================================================================
   VISTA CONSULTA: prepara tu pregunta con tus datos y la abre en Claude
   ===================================================================== */
let consulta = { texto: "", panel: true, plan: true, informes: true, objetivos: true };
const SUGERENCIAS = ["¿Hago la sesión de hoy tal cual o la suavizo?", "¿Cómo voy de cara a Jaén y a Guzmán?",
  "Analiza mi último entreno y dime qué mejorar", "¿Qué como y bebo en la salida larga del domingo?",
  "Tengo molestias en la rodilla, ¿qué cambio esta semana?", "¿Debería subir mi FTP?"];

function vConsulta() {
  return `<div class="card">
    <div class="sub" style="margin-top:0">¿Qué quieres preguntar?</div>
    <div class="sugs">${SUGERENCIAS.map((q, i) => `<button onclick="consulta.texto=SUGERENCIAS[${i}];pintar()">${esc(q)}</button>`).join("")}</div>
    <textarea id="preg" placeholder="Escribe tu pregunta…" oninput="consulta.texto=this.value;const pv=document.getElementById('prev');if(pv)pv.textContent=construirConsulta()">${esc(consulta.texto)}</textarea>
    <div class="sub">Datos que se incluyen</div>
    <div class="incl">
      ${[["panel", "Estado de hoy, forma, bienestar y proyección"], ["plan", "Plan de la semana con sus sesiones"],
         ["informes", "Últimos 3 informes de entreno"], ["objetivos", "Pruebas y lesiones"]].map(([k, t]) =>
        `<label><input type="checkbox" ${consulta[k] ? "checked" : ""} onchange="consulta.${k}=this.checked"> ${t}</label>`).join("")}
    </div>
    <div class="btns" style="grid-template-columns:1fr;margin:14px 0 4px"><button class="b pri" onclick="preguntarClaude()">Copiar y abrir Claude</button></div>
    <p class="ayuda">Se copia tu pregunta con tus datos y se abre Claude. Si no aparece ya escrita, mantén pulsado el cuadro de texto y elige <b>Pegar</b>.</p>
  </div>
  <details class="card"><summary>Ver el texto que se enviará</summary><pre id="prev">${esc(construirConsulta())}</pre></details>`;
}

function construirConsulta() {
  const L = [], n = (v, d = 0) => v == null ? "?" : (+v).toFixed(d);
  L.push("Actúa como mi entrenador de ciclismo. Responde en español, de forma concreta y práctica, basándote en mis datos.");
  L.push(`Fecha: ${new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}.`);
  const p = panel;
  if (consulta.panel && p) {
    const h = p.hoy, d = p.disposicion;
    L.push("", "## Estado actual");
    L.push(`- FTP ${p.ftp} W${p.peso ? `, peso ${p.peso} kg (${(p.ftp / p.peso).toFixed(2)} W/kg)` : ""}.`);
    L.push(`- Fitness (CTL) ${n(h.ctl)}, fatiga (ATL) ${n(h.atl)}, forma (TSB) ${n(h.tsb)}.`);
    L.push(`- HRV ${n(h.hrv)} ms (media 28 d ${n(h.hrv_base)}), pulso reposo ${n(h.fc)} ppm (media ${n(h.fc_base)}), sueño ${n(h.sueno, 1)} h (media 7 d ${n(h.sueno_7, 1)}).`);
    L.push(`- Disposición de la app: ${d.puntos}/100 (${d.texto}). ${d.factores.map(f => `${f.nombre}: ${f.texto}`).join("; ")}.`);
    if (d.entreno_hoy) L.push(`- Hoy ya entrené: ${d.entreno_hoy.nombre}, ${d.entreno_hoy.min} min, ${d.entreno_hoy.tss} TSS${d.entreno_hoy.nota != null ? `, nota ${d.entreno_hoy.nota}/100` : ""}.`);
    if (p.semanas?.length) L.push(`- Carga semanal (TSS, últimas 4): ${p.semanas.slice(-4).map(s => `${fCorta(s.inicio)} ${s.tss} (${s.horas} h)`).join(", ")}.`);
    const z = p.zonas_28d || {}, t = Object.values(z).reduce((a, b) => a + b, 0);
    if (t) L.push(`- Zonas 4 semanas: ${Object.entries(z).map(([k, v]) => `${k} ${Math.round(v / t * 100)}%`).join(", ")}.`);
    if (p.proyeccion?.veredictos?.length) L.push(`- Proyección: ${p.proyeccion.veredictos.map(v => `${v.nombre} (${v.fecha}): fitness ${v.ctl}, forma ${v.tsb}`).join("; ")}.`);
    if (p.adaptacion?.length) L.push(`- Ajustes del plan: ${p.adaptacion.join("; ")}.`);
  }
  if (consulta.objetivos && cfg) {
    L.push("", "## Objetivos y lesiones");
    (cfg.objetivos || []).forEach(o => L.push(`- Prueba ${o.prioridad}: ${o.nombre}, ${o.fecha}, ${o.tipo}.`));
    const les = (cfg.lesiones || []).filter(l => l.activa);
    L.push(les.length ? les.map(l => `- Lesión activa: ${l.zona}, ${l.gravedad}${l.nota ? ` (${l.nota})` : ""}.`).join("\n") : "- Sin lesiones activas.");
    L.push("- Entreno además fuerza: miércoles tren superior y viernes tren inferior (1 h).");
  }
  if (consulta.plan && plan) {
    L.push("", `## Plan de la semana (fase ${plan.fase}, semana ${plan.semana})`);
    (plan.notas || []).forEach(x => L.push(`- Nota: ${x}`));
    (plan.sesiones || []).forEach(s => L.push(`- ${fechaBonita(s.fecha)}: ${s.titulo} (${hms(s.duracion_s || 3600)}, ≈${s.tss ?? "?"} TSS). ${s.objetivo}`));
  }
  if (consulta.informes && informes?.length) {
    L.push("", "## Últimos entrenos");
    informes.slice(0, 3).forEach(f => {
      L.push(`- ${f.fecha} ${f.nombre}: ${f.veredicto}${f.nota != null ? ` (nota ${f.nota})` : ""}, ${f.duracion_min} min, TSS ${f.tss ?? "?"}, NP ${f.np ?? "?"} W, IF ${f.if ?? "?"}, deriva ${f.decoupling ?? "?"} %${f.mantenimiento ? `, aguante 2ª mitad ${f.mantenimiento} %` : ""}.`);
      if (f.intervalos?.length) L.push(`  Bloques: ${f.intervalos.map(i => `${i.real || "—"} (obj ${i.obj})`).join(", ")}.`);
      if (f.analisis) { L.push(`  Análisis: ${f.analisis.resumen}`); f.analisis.claves.forEach(c => L.push(`  - ${c.titulo}: ${c.texto}`)); }
      else if (f.mejoras?.length) L.push(`  A mejorar: ${f.mejoras.join(" ")}`);
    });
  }
  L.push("", "## Mi pregunta", consulta.texto.trim() || "(escribe aquí tu pregunta)");
  return L.join("\n");
}

async function preguntarClaude() {
  if (!consulta.texto.trim()) { toast("Escribe primero tu pregunta"); return; }
  const txt = construirConsulta();
  let copiado = false;
  try { await navigator.clipboard.writeText(txt); copiado = true; } catch {
    const t = document.createElement("textarea"); t.value = txt; document.body.appendChild(t); t.select();
    try { copiado = document.execCommand("copy"); } catch {} t.remove();
  }
  toast(copiado ? "Copiado. Abriendo Claude…" : "No se pudo copiar: copia el texto de abajo", 3000);
  const url = "https://claude.ai/new" + (txt.length < 6000 ? "?q=" + encodeURIComponent(txt) : "");
  setTimeout(() => window.open(url, "_blank", "noopener"), 400);
}


/* =====================================================================
   VISTA RESUMEN: km por disciplina, objetivos, intensidad
   ===================================================================== */
const DISC = [["Carretera", "#3987e5"], ["Gravel", "#d95926"], ["MTB", "#199e70"], ["Rodillo", "#c98500"],
              ["Correr", "#d55181"], ["Fuerza", "#9085e9"], ["Otros", "#e66767"]];
const COL_D = Object.fromEntries(DISC);
let periodo = "semana";
const metas = () => ({ km_semana: 150, km_anio: 6000, min_intensidad: 150, horas_semana: 6, ...(cfg?.metas || {}) });

function sumarRegs(regs) {
  const r = { km: {}, h: {}, n: 0, desnivel: 0, tss: 0, imod: 0, ivig: 0 };
  for (const x of regs) {
    for (const [k, v] of Object.entries(x.km || {})) r.km[k] = (r.km[k] || 0) + v;
    for (const [k, v] of Object.entries(x.h || {})) r.h[k] = (r.h[k] || 0) + v;
    for (const k of ["n", "desnivel", "tss", "imod", "ivig"]) r[k] += x[k] || 0;
  }
  return r;
}
const totKm = r => Object.values(r.km).reduce((a, b) => a + b, 0);
const totH = r => Object.values(r.h).reduce((a, b) => a + b, 0);
const intens = r => Math.round(r.imod + 2 * r.ivig);

function datosPeriodo(est) {
  const S = est.semanas, M = est.meses, anio = est.hoy.slice(0, 4), m = metas();
  if (periodo === "semana") return { act: S[S.length - 1], prev: S[S.length - 2], nombre: "esta semana", prevNombre: "semana pasada",
    metaKm: m.km_semana, metaInt: m.min_intensidad, metaH: m.horas_semana };
  if (periodo === "mes") return { act: M[M.length - 1], prev: M[M.length - 2], nombre: "este mes", prevNombre: "mes pasado",
    metaKm: Math.round(m.km_anio / 12), metaInt: Math.round(m.min_intensidad * 52 / 12), metaH: Math.round(m.horas_semana * 52 / 12) };
  const regs = M.filter(x => x.mes.startsWith(anio)), meses = regs.length;
  return { act: sumarRegs(regs), prev: null, nombre: `en ${anio}`, metaKm: m.km_anio,
    metaInt: m.min_intensidad * 52, metaH: m.horas_semana * 52, parcial: meses };
}

function gDonut(km) {
  const ent = DISC.filter(([d]) => km[d] > 0).map(([d, c]) => [d, c, km[d]]);
  const total = ent.reduce((a, e) => a + e[2], 0), R = 70, r = 48, C = 90;
  if (!total) return `<div class="empty sm">Sin kilómetros en este periodo</div>`;
  let ang = -Math.PI / 2, s = "";
  const hueco = ent.length > 1 ? 0.025 : 0;
  for (const [d, c, v] of ent) {
    const a = v / total * Math.PI * 2, a0 = ang + hueco / 2, a1 = ang + a - hueco / 2;
    const p = (rad, t) => `${C + rad * Math.cos(t)},${C + rad * Math.sin(t)}`, big = a1 - a0 > Math.PI ? 1 : 0;
    s += ent.length === 1 ? `<circle cx="${C}" cy="${C}" r="${(R + r) / 2}" fill="none" stroke="${c}" stroke-width="${R - r}"><title>${d}</title></circle>`
      : `<path d="M${p(R, a0)} A${R},${R} 0 ${big} 1 ${p(R, a1)} L${p(r, a1)} A${r},${r} 0 ${big} 0 ${p(r, a0)}Z" fill="${c}"><title>${d}: ${v.toFixed(0)} km</title></path>`;
    ang += a;
  }
  const filas = ent.map(([d, c, v]) => `<div class="lf"><span><i style="background:${c}"></i>${d}</span><b>${v.toFixed(0)} km</b><span class="mut">${Math.round(v / total * 100)} %</span></div>`).join("");
  return `<div class="donut"><svg viewBox="0 0 180 180" width="136" height="136">${s}
      <text x="90" y="88" text-anchor="middle" class="dn">${total.toFixed(0)}</text><text x="90" y="108" text-anchor="middle" class="dl">km</text></svg>
    <div class="lfs">${filas}</div></div>`;
}

function gApiladas({ etiquetas, capas, alto = 160, meta = null, metaLabel = "", unidad = "", destacar = -1 }) {
  // capas: [{nombre, color, v:[...]}] ; un único eje Y
  const id = "g" + (++grafId), W = anchoGraf(), H = alto, PL = 34, PR = 8, PT = 14, PB = 20, n = etiquetas.length;
  const tot = etiquetas.map((_, i) => capas.reduce((a, c) => a + (c.v[i] || 0), 0));
  const max = Math.max(1, ...tot, meta || 0) * 1.1, paso = (W - PL - PR) / n, bw = Math.min(30, Math.max(4, paso - 4));
  const Y = v => PT + (max - v) * (H - PT - PB) / max;
  let s = "";
  for (let k = 0; k <= 3; k++) { const v = max * k / 3, y = Y(v);
    s += `<line x1="${PL}" x2="${W - PR}" y1="${y}" y2="${y}" stroke="${COL.grid}" vector-effect="non-scaling-stroke"/><text x="${PL - 5}" y="${y + 3.5}" text-anchor="end" class="gt">${Math.round(v)}</text>`; }
  etiquetas.forEach((et, i) => {
    const x = PL + i * paso + (paso - bw) / 2; let base = 0;
    const segs = capas.filter(c => (c.v[i] || 0) > 0);
    segs.forEach((c, k) => {
      const v = c.v[i], y1 = Y(base + v), y0 = Y(base), h = Math.max(0, y0 - y1 - (k < segs.length - 1 ? 1.5 : 0));
      const top = k === segs.length - 1, rr = top ? Math.min(4, bw / 2, h) : 0;
      s += top ? `<path d="M${x},${y1 + h}V${y1 + rr}Q${x},${y1} ${x + rr},${y1}H${x + bw - rr}Q${x + bw},${y1} ${x + bw},${y1 + rr}V${y1 + h}Z" fill="${c.color}" ${i === destacar ? 'fill-opacity=".55"' : ""}/>`
        : `<rect x="${x}" y="${y1}" width="${bw}" height="${h}" fill="${c.color}" ${i === destacar ? 'fill-opacity=".55"' : ""}/>`;
      base += v;
    });
    if (i % Math.ceil(n / 6) === 0 || i === n - 1) s += `<text x="${x + bw / 2}" y="${H - 5}" text-anchor="middle" class="gt">${et}</text>`;
  });
  if (meta) s += `<line x1="${PL}" x2="${W - PR}" y1="${Y(meta)}" y2="${Y(meta)}" stroke="#fff" stroke-opacity=".55" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>
    <text x="${W - PR - 2}" y="${Y(meta) - 4}" text-anchor="end" class="gt" style="fill:#e8ebf0">${metaLabel}</text>`;
  const detalle = etiquetas.map((_, i) => capas.filter(c => c.v[i] > 0).map(c => `<i style="background:${c.color}"></i>${c.nombre}: ${Math.round(c.v[i])}`).join("<br>"));
  GRAF[id] = { barras: true, valores: tot.map(Math.round), etiquetas, detalle, unidad, n, PL, PR, W };
  const leyenda = `<div class="leyenda" style="flex-wrap:wrap">${capas.filter(c => c.v.some(v => v > 0)).map(c => `<span><i style="background:${c.color}"></i>${c.nombre}</span>`).join("")}</div>`;
  return `${leyenda}<div class="graf" data-g="${id}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="height:${H}px">${s}</svg><div class="tip" style="display:none"></div></div>`;
}

function delta(act, prev, unidad = "") {
  if (prev == null || !isFinite(prev)) return "";
  const d = act - prev; if (Math.abs(d) < 0.5) return `<span class="dl0">= que antes</span>`;
  return `<span class="${d > 0 ? "dlup" : "dldn"}">${d > 0 ? "▲" : "▼"} ${Math.abs(Math.round(d))}${unidad}</span>`;
}

function vResumen() {
  const est = panel?.estadisticas;
  if (!est) return `<div class="card empty">El resumen aparecerá tras la próxima actualización.<br><br><button class="b pri" onclick="lanzarInforme()">Actualizar ahora</button></div>`;
  const P = datosPeriodo(est), a = P.act, pv = P.prev, km = totKm(a), h = totH(a), it = intens(a);
  const pk = P.metaKm ? Math.round(km / P.metaKm * 100) : null, pi = Math.round(it / P.metaInt * 100), ph = Math.round(h / P.metaH * 100);
  const estado = v => v >= 100 ? "good" : v >= 60 ? "s1" : "warning";
  let o = `<div class="seg per">${[["semana", "Semana"], ["mes", "Mes"], ["anio", "Año"]].map(([k, t]) =>
      `<button class="${periodo === k ? "on" : ""}" onclick="periodo='${k}';pintar()">${t}</button>`).join("")}</div>`;
  o += `<div class="card"><div class="sub" style="margin-top:0">Kilómetros ${P.nombre}</div>${gDonut(a.km)}</div>`;
  o += `<h2>Objetivos ${P.nombre}</h2><div class="card"><div class="anillos">
      ${anillo(pk, `${Math.round(km)} / ${P.metaKm} km`, estado(pk), 84, pk + "%")}
      ${anillo(pi, `${it} / ${P.metaInt} min intens.`, estado(pi), 84, pi + "%")}
      ${anillo(ph, `${h >= 100 ? Math.round(h) : h.toFixed(1)} / ${P.metaH} h`, estado(ph), 84, ph + "%")}</div>
      <p class="ayuda">Porcentaje del objetivo. Minutos de intensidad: moderados (zonas 2-3) cuentan ×1 y vigorosos (zona 4 o más) ×2, como en Garmin.${P.parcial ? ` Año en curso: ${P.parcial} de 12 meses.` : ""}</p></div>`;
  o += `<div class="chips c4">
      <div class="chip"><b>${a.n}</b><span>Actividades ${delta(a.n, pv?.n)}</span></div>
      <div class="chip"><b>${h >= 100 ? Math.round(h) : h.toFixed(1)}</b><span>Horas ${pv ? delta(h, totH(pv), " h") : ""}</span></div>
      <div class="chip"><b>${Math.round(a.desnivel).toLocaleString("es-ES")}</b><span>m desnivel ${delta(a.desnivel, pv?.desnivel, " m")}</span></div>
      <div class="chip"><b>${Math.round(a.tss)}</b><span>TSS ${delta(a.tss, pv?.tss)}</span></div></div>
      ${pv ? `<p class="ayuda" style="margin:-4px 4px 12px">Flechas: diferencia con la ${P.prevNombre}.</p>` : ""}`;

  const S = est.semanas.slice(-16), conKm = DISC.filter(([d]) => d !== "Fuerza");
  o += `<h2>Kilómetros por semana</h2><div class="card">${gApiladas({ etiquetas: S.map(s => fCorta(s.inicio)),
      capas: conKm.map(([d, c]) => ({ nombre: d, color: c, v: S.map(s => s.km[d] || 0) })), meta: metas().km_semana,
      metaLabel: `objetivo ${metas().km_semana} km`, unidad: "km", destacar: S.length - 1 })}
    <p class="ayuda">La barra más clara es la semana en curso. Toca una barra para ver el detalle.</p></div>`;
  o += `<h2>Minutos de intensidad por semana</h2><div class="card">${gApiladas({ etiquetas: S.map(s => fCorta(s.inicio)),
      capas: [{ nombre: "Moderados", color: "#3987e5", v: S.map(s => s.imod) }, { nombre: "Vigorosos ×2", color: "#d95926", v: S.map(s => 2 * s.ivig) }],
      meta: metas().min_intensidad, metaLabel: `objetivo ${metas().min_intensidad}`, unidad: "min", destacar: S.length - 1, alto: 140 })}</div>`;
  const M = est.meses;
  o += `<h2>Kilómetros por mes</h2><div class="card">${gApiladas({ etiquetas: M.map(m => MES[+m.mes.slice(5) - 1]),
      capas: conKm.map(([d, c]) => ({ nombre: d, color: c, v: M.map(m => m.km[d] || 0) })), meta: Math.round(metas().km_anio / 12),
      metaLabel: `objetivo ${Math.round(metas().km_anio / 12)} km`, unidad: "km", destacar: M.length - 1 })}</div>`;
  const hs = DISC.filter(([d]) => a.h[d] > 0), maxh = Math.max(...hs.map(([d]) => a.h[d]), 0.1);
  o += `<h2>Horas por disciplina ${P.nombre}</h2><div class="card">${hs.length ? hs.map(([d, c]) =>
      `<div class="hb"><span>${d}</span><div class="pista"><i class="real" style="width:${a.h[d] / maxh * 100}%;background:${c}"></i></div><b>${hms(a.h[d] * 3600)}</b></div>`).join("") : `<div class="empty sm">Sin actividades</div>`}</div>`;
  const m = metas();
  o += `<h2>Mis objetivos</h2><div class="card"><div class="grid2">
      <div><label>Km por semana</label><input type="number" inputmode="numeric" value="${m.km_semana}" onchange="cfg.metas={...metas(),km_semana:+this.value}"></div>
      <div><label>Km al año</label><input type="number" inputmode="numeric" value="${m.km_anio}" onchange="cfg.metas={...metas(),km_anio:+this.value}"></div>
      <div><label>Min. intensidad / semana</label><input type="number" inputmode="numeric" value="${m.min_intensidad}" onchange="cfg.metas={...metas(),min_intensidad:+this.value}"></div>
      <div><label>Horas por semana</label><input type="number" inputmode="numeric" step="0.5" value="${m.horas_semana}" onchange="cfg.metas={...metas(),horas_semana:+this.value}"></div></div>
      <div class="btns" style="grid-template-columns:1fr;margin-top:14px"><button class="b pri" onclick="guardarConfig('Objetivos de volumen actualizados');pintar()">Guardar objetivos</button></div>
      <p class="ayuda">La OMS recomienda al menos 150 minutos de intensidad a la semana; para preparar tus pruebas lo normal es bastante más.</p></div>`;
  return o;
}

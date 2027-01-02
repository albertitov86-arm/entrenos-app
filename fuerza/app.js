"use strict";
const LS = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
/* La misma conexión que Mis Entrenos: comparten dirección y móvil */
let conn = LS.get("conn", { owner: "", repo: "entrenos-auto", token: "" });
const demo = () => !conn.token, $ = s => document.querySelector(s), esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const hoyF = () => isoDe(new Date()), fecha = (f, o = { weekday: "long", day: "numeric", month: "long" }) => aF(f).toLocaleDateString("es-ES", o).replace(/^./, c => c.toUpperCase()), mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
function toast(t, ms = 2800) { document.querySelectorAll(".toast").forEach(e => e.remove()); const e = document.createElement("div"); e.className = "toast"; e.setAttribute("role", "status"); e.textContent = t; document.body.appendChild(e); setTimeout(() => e.remove(), ms); }
const I = { hoy: '<path d="M3 12h2.500M18.500 12H21M7.500 6.500v11M16.500 6.500v11M5.500 9v6M18.500 9v6M7.500 12h9"/>', semana: '<rect x="3.500" y="5" width="17" height="15.500" rx="3"/><path d="M3.500 10h17M8 3v4M16 3v4"/>', wod: '<path d="M13 2.500 5 13.500h6l-1 8 8-11h-6z"/>', progreso: '<path d="M4 20V11M10 20V5M16 20v-7M21 20H3"/>', ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', atras: '<path d="M15 5l-7 7 7 7"/>', ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', casa: '<path d="M4 11l8-7 8 7v9H4z"/>', bici: '<circle cx="5.500" cy="16.500" r="3.700"/><circle cx="18.500" cy="16.500" r="3.700"/><path d="M5.500 16.500 9 9h6.500l3 7.500M9 9l3 7.500L15.500 9M8 7h2.500M15.500 9l-.7-3H17"/>' };
const ic = (k, n = 22) => `<svg class="ic" width="${n}" height="${n}" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const COL = { torso: "#6B93FF", pierna: "#EC835A", pump: "#3DBE5A", wod: "#F0B429", descanso: "#A3A19C" };
const CM = { Pecho: "#6B93FF", Espalda: "#3DBE5A", Hombro: "#F0B429", "Bíceps": "#9085E9", "Tríceps": "#D55181", "Cuádriceps": "#EC835A", "Glúteo": "#F0605A", Isquios: "#2AA889", Gemelo: "#3FB8D6", Abdomen: "#A3A19C" };

/* ---- GitHub ---- */
const repo = () => `/repos/${encodeURIComponent(conn.owner)}/${encodeURIComponent(conn.repo)}`;
async function gh(p, o = {}) {
  const r = await fetch("https://api.github.com" + p, { ...o, cache: "no-store", headers: { Authorization: "Bearer " + conn.token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(o.body ? { "Content-Type": "application/json" } : {}) } });
  if (!r.ok) throw Object.assign(new Error("GitHub " + r.status), { st: r.status }); return r.status === 204 ? null : r.json();
}
const dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, "")), c => c.charCodeAt(0))), enc = s => { let x = ""; new TextEncoder().encode(s).forEach(c => x += String.fromCharCode(c)); return btoa(x); };
const lee = async n => { const d = await gh(`${repo()}/contents/${n}?t=${Date.now()}`); return { json: JSON.parse(dec(d.content)), sha: d.sha }; };
/* Guarda primero en el móvil y luego en el repositorio. Sin conexión, espera. */
const Cola = (archivo, clave, vacio, aplica, sangria = 0) => ({
  base: vacio, ops: LS.get(clave, []), va: false, get d() { return aplica(this.base, this.ops); },
  async carga() { try { const r = await lee(archivo); this.base = r.json; return r.sha; } catch (e) { if (e.st === 404) { this.base = vacio; return undefined; } throw e; } },
  haz(...o) { this.ops.push(...o); LS.set(clave, this.ops); return this.envia(); },
  async envia() {
    if (this.va || demo() || !this.ops.length) return !this.ops.length; this.va = true; let c = 0;
    try {
      while (this.ops.length) {
        const n = this.ops.length, sha = await this.carga(), nuevo = aplica(this.base, this.ops.slice(0, n));
        try { await gh(`${repo()}/contents/${archivo}`, { method: "PUT", body: JSON.stringify({ message: "Hierro", content: enc(JSON.stringify(nuevo, null, sangria) + "\n"), ...(sha ? { sha } : {}) }) }); }
        catch (e) { if ((e.st === 409 || e.st === 422) && ++c < 4) continue; throw e; }
        this.base = nuevo; this.ops = this.ops.slice(n); LS.set(clave, this.ops);
      }
      return true;
    } catch (e) { console.warn(e); return false; } finally { this.va = false; }
  }
});
const H = Cola("hierro.json", "h-ops", {}, (b, ops) => {
  const r = { conf: { ...CONF0, ...b.conf, rm: { ...CONF0.rm, ...b.conf?.rm } }, ses: [...(b.ses || [])], pesos: { ...b.pesos }, tests: [...(b.tests || [])], plan: b.plan || {} };
  for (const o of ops) {
    if (o.op === "conf") r.conf = { ...r.conf, ...o.v }; if (o.op === "ses") r.ses = [...r.ses.filter(s => s.id !== o.s.id), o.s].sort((a, b) => a.id - b.id); if (o.op === "del") r.ses = r.ses.filter(s => s.id !== o.id);
    if (o.op === "pesos") r.pesos = { ...r.pesos, ...o.v }; if (o.op === "test") r.tests = [...r.tests.filter(t => t.fecha !== o.t.fecha), o.t]; if (o.op === "plan") r.plan = o.v;
  }
  return r;
});
/* El diario de fuerza de Mis Entrenos, para que la figura muscular se pinte sola */
const Diario = Cola("fuerza.json", "h-ops-diario", { sesiones: [], musculos: {} }, (b, ops) => { let s = [...(b.sesiones || [])]; for (const o of ops) { s = s.filter(x => x.id !== (o.w?.id ?? o.id)); if (o.w) s.push(o.w); } return { ...b, sesiones: s }; }, 1);

let panel = null, bici = null, pruebas = [], sel = null, completo = false, W = { tipo: "amrap", min: 12, sitio: "casa" }, R = null, S = null, cargado = false;
const ctx = () => ({ conf: H.d.conf, ses: H.d.ses, pesos: H.d.pesos, pruebas });
const tipoDe = f => planDia(f, ctx())?.tipo, hecha = f => H.d.ses.filter(s => s.fecha === f);
const deHoy = () => { const f = hoyF(), a = ajuste(f, panel, bici, tipoDe(f)); return { a, p: planDia(f, ctx(), completo ? null : a) }; };

async function carga() {
  if (!demo()) {
    const q = async (n, d) => { try { const j = (await lee(n)).json; LS.set("h-c-" + n, j); return j; } catch (e) { return LS.get("h-c-" + n, d); } };
    const [h, p, b, c] = await Promise.all([H.carga().then(() => { LS.set("h-base", H.base); return true; }).catch(() => { H.base = LS.get("h-base", {}); return false; }), q("panel.json", null), q("ultimo_plan.json", null), q("config.json", {}), Diario.carga().catch(() => 0)]);
    panel = p; bici = b; pruebas = (c.objetivos || []).filter(o => o.fecha); if (!h) toast("Sin conexión: uso lo último guardado");
    H.envia(); Diario.envia(); if (h) subePlan();
  }
  cargado = true; if (!S && !R) pinta();
}
/* Deja en el repositorio las próximas dos semanas; el motor las lleva al calendario de intervals.icu */
let tPlan = 0;
function subePlan() {
  clearTimeout(tPlan); if (demo()) return;
  tPlan = setTimeout(async () => {
    const h = hoyF(), n = planNube(h, ctx()); if (hecha(h).length) delete n[h];
    const viejo = Object.fromEntries(Object.entries(H.d.plan).filter(([f]) => f >= h)), orden = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k].t, o[k].x, o[k].min, o[k].h]));
    if (orden(viejo) === orden(n)) return;
    if (await H.haz({ op: "plan", v: n })) gh(`${repo()}/actions/workflows/informe.yml/dispatches`, { method: "POST", body: JSON.stringify({ ref: "main" }) }).catch(e => console.warn(e));
  }, 2500);
}

/* ---- Pantallas ---- */
const TAB = { hoy: "Hoy", semana: "Semana", wod: "WOD", progreso: "Progreso" };
const ruta = () => { const k = location.hash.slice(1); return TAB[k] || k === "ajustes" ? k : "hoy"; };
const top_ = (t, s, b = "") => `<div class="tope"><div><small>${s}</small><h1>${t}</h1></div>${b || `<a class="red" href="#ajustes" aria-label="Ajustes">${ic("ajustes")}</a>`}</div>`;
function aro(p, c, t, cl = "aro", r = 27, g = 6) { const L = 2 * Math.PI * r, z = (r + g) * 2; return `<div class="${cl}"><svg viewBox="0 0 ${z} ${z}" aria-hidden="true"><circle cx="${z / 2}" cy="${z / 2}" r="${r}" fill="none" stroke="var(--sub)" stroke-width="${g}"/><circle class="arc" cx="${z / 2}" cy="${z / 2}" r="${r}" fill="none" stroke="${c}" stroke-width="${g}" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L * (1 - Math.max(0, Math.min(1, p)))}"/></svg>${t}</div>`; }
function lista(p) {
  if (p.tipo === "pump") return `<ul class="ejs">${p.bloques.map(b => `<li><i style="--c:${CM[b.mu?.[0]] || "var(--bd)"}"></i><div><b>${b.n}</b><small>${b.ej || b.t}</small></div><em>${b.kg ? fmt(b.kg) + " kg" : ""}<small>${b.m} min</small></em></li>`).join("")}</ul>`;
  return `<ul class="ejs">${p.ej.map(e => `<li><i style="--c:${CM[EJ[e.k].m[0]]}"></i><div><b>${EJ[e.k].n}</b><small>${dosis(e)}${EJ[e.k].lado ? " por pierna o brazo".replace("pierna o brazo", ["remoman", "pallof"].includes(e.k) ? "lado" : "pierna") : ""}</small></div><em>${e.kg ? `${EJ[e.k].lastre ? "+" : ""}${fmt(e.kg)} kg` : ""}<small>${e.pct ? e.pct + " % de tu RM" : EJ[e.k].mano && e.kg ? "por mano" : e.kg ? "" : "sin peso"}</small></em></li>`).join("")}</ul>`;
}
const resumen = s => `<section class="card"><div class="cab"><h2>${esc(s.t)}</h2><span class="pill" style="color:var(--ok)">${ic("ok", 15)}Hecho</span></div><p class="mut">${s.min} min${s.ej ? ` · ${s.ej.reduce((a, e) => a + e.series.length, 0)} series · ${fmt(Math.round(s.ej.reduce((a, e) => a + e.series.reduce((x, [k, r]) => x + (EJ[e.k].seg ? 0 : k * r * (EJ[e.k].mano ? 2 : 1)), 0), 0)))} kg movidos` : ""}${s.res ? " · " + esc(s.res) : ""}</p><button class="b li" onclick="borra(${s.id})">Borrar</button></section>`;
function borra(id) { if (!confirm("¿Borrar esta sesión?")) return; H.haz({ op: "del", id }); Diario.haz({ id }); subePlan(); pinta(); }
function estado(a) {
  const p = a.puntos, d = panel?.disposicion;
  if (p == null) return `<section class="card est">${aro(0, "var(--mut)", "<b>–</b>")}<div><b>Sin datos de hoy</b><span class="mut sm">${demo() ? "Conecta la app en Ajustes para usar tu estado." : "Sincroniza el reloj. Mientras, sale el plan normal."}</span></div></section>`;
  return `<section class="card est">${aro(p / 100, p >= 70 ? "var(--ok)" : p >= 50 ? "var(--warn)" : "var(--bad)", `<b>${p}</b>`)}<div><b>${p >= 70 ? "Listo para entrenar" : p >= 50 ? "Algo cansado" : "Cansado"}</b><span class="mut sm">${(d.factores || []).filter(f => f.estado !== "good").map(f => `${esc(f.nombre.replace("HRV", "VFC"))}: ${esc(f.texto.toLowerCase())}`).join(". ") || "Sueño, pulso y VFC en orden"}</span></div></section>`;
}
function tarjeta(f, p, boton = "") {
  return `<section class="card"><div class="cab"><h2>${f === hoyF() ? "Tu sesión" : fecha(f)}</h2><span class="pill">${p.min} min · ${p.S.t}</span></div>${p.nota.map(n => `<p class="nota">${esc(n)}</p>`).join("")}${lista(p)}${boton}</section>`;
}
function rmAviso() {
  return sugiere(H.d.conf, H.d.ses, Diario.d.sesiones, hoyF()).filter(x => LS.get("h-no-" + x.k, 0) < x.v).map(x => `<section class="card"><h2>Tu ${LIFT[x.k].toLowerCase()} ha subido</h2><p class="mut" style="margin-bottom:14px">Hiciste ${esc(x.de)}. Tu máximo ronda los ${fmt(x.v)} kg y el plan usa ${fmt(H.d.conf.rm[x.k])}.</p><div class="dos"><button class="b" onclick="LS.set('h-no-${x.k}',${x.v});pinta()">Ahora no</button><button class="b pri" onclick="ponRm('${x.k}',${x.v})">Usar ${fmt(x.v)}</button></div></section>`).join("");
}
function ponRm(k, v) { if (!(v > 0)) return; H.haz({ op: "conf", v: { rm: { ...H.d.conf.rm, [k]: v } } }); subePlan(); pinta(); toast("Pesos recalculados"); }
const P = {
  hoy() {
    const f = hoyF(), { a, p } = deHoy(), h = hecha(f), bo = LS.get("h-borr", null), mia = bo?.fecha === f ? bo : null; let sig = null, sf = f;
    for (let i = 1; i < 15 && !sig; i++) { sf = mas(f, i); const q = planDia(sf, ctx()); if (q?.min) sig = q; }
    const hayB = (bici?.sesiones || []).find(s => s.fecha === f);
    let o = top_(h.length ? "Hecho por hoy" : p ? p.t : "Hoy sin fuerza", fecha(f)) + estado(a) + h.map(resumen).join("");
    if (!h.length && p?.min) o += tarjeta(f, p, `<button class="b pri" onclick="empieza()">${mia ? "Seguir donde lo dejaste" : "Empezar"}</button>${a.cambia && p.tipo !== "descanso" ? `<button class="b li" onclick="completo=!completo;pinta()">${completo ? "Ajustar a mi estado" : "Hacer la sesión completa"}</button>` : ""}`);
    else if (!h.length) o += `<section class="card"><h2>${p ? p.t : hayB ? "Día de bici" : "Descanso"}</h2><p class="mut">${p ? p.txt : hayB ? esc(hayB.titulo) : "Recuperar también es entrenar."}</p></section>`;
    o += rmAviso(); const ut = H.d.tests.at(-1);
    if (H.d.conf.aquiles && (!ut || dif(f, ut.fecha) > 28)) o += `<section class="card"><h2>Mide tu gemelo</h2><p class="mut" style="margin-bottom:14px">Compara las dos piernas una vez al mes. Así ves cómo avanza la operada.</p><a class="b" href="#progreso">Hacer la prueba</a></section>`;
    if (sig && (h.length || !p?.min)) o += tarjeta(sf, sig);
    return o + `<a class="b li" href="../index.html">Volver a Mis Entrenos</a>`;
  },
  semana() {
    const h = hoyF(); sel ??= h; const fila = l => `<div class="sem">${[0, 1, 2, 3, 4, 5, 6].map(i => { const f = mas(l, i), p = planDia(f, ctx()), d = hecha(f)[0], b = (bici?.sesiones || []).find(s => s.fecha === f), k = d?.tipo || p?.tipo; return `<button class="${k && k !== "descanso" ? "fu" : ""} ${d ? "ok" : ""} ${f === h ? "hoy" : ""} ${f === sel ? "sel" : ""}" style="--c:${COL[k] || "var(--mut)"}" onclick="sel='${f}';pinta()" aria-label="${fecha(f)}: ${d ? "hecho, " + esc(d.t) : p ? p.t : b ? "bici" : "libre"}">${"LMXJVSD"[i]}<span>${d ? ic("ok") : k && k !== "descanso" ? ic(k === "pump" ? "casa" : "hoy") : b ? ic("bici") : aF(f).getDate()}</span></button>`; }).join("")}</div>`;
    const p = planDia(sel, ctx()), d = hecha(sel), b = (bici?.sesiones || []).find(s => s.fecha === sel), sem = Array.from({ length: 11 }, (_, i) => mas(lunes(h), i * 7)).map(l => [l, semana(l, H.d.conf, pruebas)]);
    return top_("Semana", `${fecha(lunes(h), { day: "numeric", month: "short" })} en adelante`) + `<section class="card"><h2>Esta semana</h2>${fila(lunes(h))}<h2 style="margin-top:20px">La próxima</h2>${fila(mas(lunes(h), 7))}</section>` +
      (d.length ? d.map(resumen).join("") : p?.min ? tarjeta(sel, p) : `<section class="card"><h2>${fecha(sel)}</h2><p class="mut">${p ? p.txt : b ? "Bici: " + esc(b.titulo) : "Sin fuerza programada."}</p></section>`) +
      `<section class="card"><h2>Hacia tus pruebas</h2><div class="blo">${sem.map(([l, s]) => `<div class="${l === lunes(h) ? "on" : ""} ${s.k === "carrera" ? "ca" : ""}" style="height:${{ 1: 62, 2: 78, 3: 100, descarga: 42, carrera: 34 }[s.k]}%" title="${fecha(l, { day: "numeric", month: "short" })}: ${s.t}"></div>`).join("")}</div><div class="ley"><span style="--c:var(--acc)">Ahora</span><span style="--c:var(--sub)">Plan</span><span style="--c:var(--warn)">Semana de prueba</span></div>${pruebas.filter(o => o.fecha >= h).slice(0, 3).map(o => `<div class="fila"><span>${esc(o.nombre)}</span><b>${dif(o.fecha, h)} días</b></div>`).join("")}<p class="mut sm" style="margin-top:8px">Tres semanas subiendo y una de descarga. Cerca de una prueba se afloja la pierna.</p></section>`;
  },
  wod() {
    const g = (k, o) => `<div class="seg" role="group">${o.map(([v, n]) => `<button aria-pressed="${W[k] === v}" onclick="W['${k}']=${typeof v === "number" ? v : `'${v}'`};W.w=null;pinta()">${n}</button>`).join("")}</div>`, imp = H.d.conf.impacto, w = W.w;
    return top_("WOD", "CrossFit a tu medida") + `<section class="card">${g("tipo", Object.entries(TIPOS).map(([k, v]) => [k, v[0]]))}${W.tipo === "tabata" ? "" : g("min", [8, 12, 16, 20].map(n => [n, n + " min"]))}${g("sitio", [["casa", "En casa"], ["box", "En el box"]])}
      <p class="mut sm" style="margin-bottom:14px">${{ nada: "Sin saltos ni impacto.", bajo: "Sin saltos, para cuidar el Aquiles.", todo: "Con saltos." }[imp]} Se cambia en Ajustes.</p><button class="b ${w ? "" : "pri"}" onclick="W.w=wod({...W,impacto:H.d.conf.impacto,evita:(W.w?.l||[]).map(x=>x.n).slice(0,2)},H.d.conf);pinta()">${w ? "Otro distinto" : "Generar WOD"}</button></section>` +
      (w ? `<section class="card entra"><div class="cab"><h2>${TIPOS[w.tipo][0]} ${w.tipo === "tiempo" ? `· ${w.rondas} rondas` : `· ${w.min} min`}</h2>${w.tipo === "tiempo" ? `<span class="pill">Límite ${w.min} min</span>` : ""}</div><p class="mut sm">${TIPOS[w.tipo][1]}</p><ul class="wl">${w.l.map(m => `<li>${m.r ? m.r + (m.u ? " " + m.u : "") + " " : ""}${m.n}${m.kg ? ` <small>${fmt(m.kg)} kg</small>` : ""}</li>`).join("")}</ul><button class="b pri" onclick="abreWod()">Empezar</button></section>` : "") +
      H.d.ses.filter(s => s.tipo === "wod").slice(-3).reverse().map(s => `<section class="card"><div class="cab"><h2>${esc(s.t)}</h2><span class="mut sm">${fecha(s.fecha, { day: "numeric", month: "short" })}</span></div><p class="mut">${esc(s.res || s.min + " min")}</p></section>`).join("");
  },
  progreso() {
    const c = H.d.conf, ses = H.d.ses, h = hoyF(), t = H.d.tests, u = t.at(-1), l = lunes(h), v = volumen(ses, l, h), pl = {};
    for (let i = 0; i < 7; i++) { const p = planDia(mas(l, i), ctx()); if (p?.min) { const s = volumen([p.ej ? { fecha: h, ej: p.ej.map(e => ({ k: e.k, series: Array(e.s).fill([0, 0]) })) } : { fecha: h, bloques: p.bloques }], h, h); MUS.forEach(m => pl[m] = (pl[m] || 0) + s[m]); } }
    const linea = k => { const y = ses.flatMap(s => (s.ej || []).filter(e => e.k === k && e.series.length).map(e => k === "dominadas" ? Math.max(...e.series.map(x => x[1])) : Math.max(...e.series.map(([a, b]) => e1(a, b))))).slice(-12); if (y.length < 2) return ""; const a = Math.min(...y), b = Math.max(...y) - a || 1; return `<svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="${y.map((q, i) => `${i / (y.length - 1) * 98 + 1},${27 - (q - a) / b * 24}`).join(" ")}" fill="none" stroke="var(--acc)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`; };
    const sim = u ? Math.round(u.op / Math.max(1, u.sana) * 100) : 0, mx = Math.max(12, ...Object.values(pl), ...Object.values(v));
    return top_("Progreso", "Máximos, gemelo y volumen") + `<div class="rms">${Object.entries({ ...LIFT, dominadas: "Dominadas" }).map(([k, n]) => `<section class="card"><span class="mut sm">${n}</span><strong>${fmt(c.rm[k])} <small>${k === "dominadas" ? "rep" : "kg"}</small></strong>${linea(k)}</section>`).join("")}</div>${rmAviso()}` +
      (c.aquiles ? `<section class="card"><h2>Gemelo operado</h2>${u ? `<div class="est" style="margin-bottom:14px">${aro(sim / 100, sim >= 90 && u.op >= 25 ? "var(--ok)" : sim >= 70 ? "var(--warn)" : "var(--bad)", `<b>${sim}<small style="font-size:11px">%</small></b>`)}<div><b>${u.op} frente a ${u.sana} repeticiones</b><span class="mut sm">${fecha(u.fecha, { day: "numeric", month: "long" })}. ${u.op >= 25 && sim >= 90 ? "Muy buen nivel." : "Referencia: 25 repeticiones y las dos piernas parecidas."}</span></div></div>${t.length > 1 ? t.slice(-4).map(x => `<div class="bar"><span class="mut">${fecha(x.fecha, { day: "numeric", month: "short" })}</span><div><i style="--c:#3FB8D6;width:${Math.min(100, x.op / 25 * 100)}%"></i></div><b>${x.op}</b></div>`).join("") : ""}` : ""}<p class="mut sm" style="margin-bottom:12px">De pie, a una pierna y con la rodilla estirada. Sube lo más alto que puedas, una repetición cada 2 segundos. Para si pierdes altura o el dolor pasa de leve.</p><div class="pie2"><label>Operada<input id="to" type="number" inputmode="numeric" min="0" max="60"></label><label>Sana<input id="ts" type="number" inputmode="numeric" min="1" max="60"></label></div><button class="b" style="margin-top:12px" onclick="guardaTest()">Guardar prueba</button></section>` : "") +
      `<section class="card"><h2>Series por músculo esta semana</h2>${MUS.map(m => `<div class="bar"><span>${m}</span><div><i style="--c:color-mix(in srgb,${CM[m]} 30%,transparent);width:${(pl[m] || 0) / mx * 100}%"></i><i style="--c:${CM[m]};width:${v[m] / mx * 100}%"></i></div><b>${fmt(v[m])}</b></div>`).join("")}<p class="mut sm" style="margin-top:8px">Color fuerte, lo hecho. Suave, lo previsto.</p></section>`;
  },
  ajustes() {
    const c = H.d.conf, D = "LMXJVSD";
    return top_("Ajustes", "Tu plan", `<a class="red" href="#hoy" aria-label="Volver">${ic("atras")}</a>`) + `<section class="card"><h2>Tus máximos</h2>${Object.entries({ ...LIFT, dominadas: "Dominadas seguidas" }).map(([k, n]) => `<label class="fila"><span>${n}</span><input type="number" inputmode="decimal" step="${k === "dominadas" ? 1 : 2.5}" min="1" max="400" value="${c.rm[k]}" onchange="ponRm('${k}',+this.value)"></label>`).join("")}</section>
      <section class="card"><h2>Días</h2><div class="dias">${[0, 1, 2, 3, 4, 5, 6].map(i => `<button class="${c.dias.includes(i) ? "f" : c.casa === i ? "c" : ""}" onclick="ponDia(${i})" aria-label="${["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"][i]}: ${c.dias.includes(i) ? "fuerza" : c.casa === i ? "casa" : "libre"}">${D[i]}</button>`).join("")}</div><div class="ley" style="margin:10px 0 4px"><span style="--c:var(--acc)">Fuerza</span><span style="--c:#3DBE5A">Pump en casa</span></div><p class="mut sm">Toca un día para cambiarlo.</p>
      ${[["min", "Minutos de fuerza", 30, 120], ["minCasa", "Minutos en casa", 20, 60], ["maxCasa", "Peso máximo en casa (kg)", 10, 150]].map(([k, n, a, b]) => `<label class="fila"><span>${n}</span><input type="number" inputmode="numeric" min="${a}" max="${b}" value="${c[k]}" onchange="ponC('${k}',Math.max(${a},Math.min(${b},+this.value||${a})))"></label>`).join("")}<label class="fila"><span>Hora en el calendario</span><input type="time" style="width:120px" value="${c.hora}" onchange="this.value&&ponC('hora',this.value)"></label></section>
      <section class="card"><h2>Aquiles</h2><div class="seg">${[[true, "En recuperación"], [false, "Recuperado"]].map(([v, n]) => `<button aria-pressed="${c.aquiles === v}" onclick="ponC('aquiles',${v})">${n}</button>`).join("")}</div><span class="et">Saltos e impacto en los WOD</span><div class="seg">${[["nada", "Nada"], ["bajo", "Poco"], ["todo", "Todo"]].map(([v, n]) => `<button aria-pressed="${c.impacto === v}" onclick="ponC('impacto','${v}')">${n}</button>`).join("")}</div><p class="mut sm">Esto es orientativo. Si tu fisio te dice otra cosa, manda tu fisio.</p></section>
      <section class="card"><h2>Conexión</h2><p class="mut sm" style="margin-bottom:10px">${demo() ? "Usa los mismos datos que en Mis Entrenos. El token se queda en este móvil." : `Conectada a ${esc(conn.owner)}/${esc(conn.repo)}, igual que Mis Entrenos.`}</p>${demo() ? `<label class="mut sm">Usuario de GitHub<input id="cu" autocomplete="off" autocapitalize="off"></label><label class="mut sm" style="display:block;margin-top:10px">Token<input id="ct" type="password" autocomplete="off"></label><button class="b pri" style="margin-top:14px" onclick="conecta()">Conectar</button>` : ""}</section>`;
  }
};
function ponC(k, v) { H.haz({ op: "conf", v: { [k]: v } }); subePlan(); pinta(); }
/* Cada toque: libre, fuerza, casa, libre. Un solo día en casa. */
function ponDia(i) { const c = H.d.conf; let d = [...c.dias], casa = c.casa; if (d.includes(i)) { d = d.filter(x => x !== i); casa = i; } else if (casa === i) casa = -1; else d = [...d, i].sort(); if (!d.length && casa < 0) return toast("Deja al menos un día"); H.haz({ op: "conf", v: { dias: d, casa } }); subePlan(); pinta(); }
function guardaTest() { const o = +$("#to").value, s = +$("#ts").value; if (!(s > 0) || o < 0 || $("#to").value === "") return toast("Escribe las repeticiones de las dos piernas"); H.haz({ op: "test", t: { fecha: hoyF(), op: o, sana: s } }); pinta(); toast("Prueba guardada"); }
async function conecta() {
  const owner = $("#cu").value.trim(), token = $("#ct").value.trim(); if (!owner || !token) return toast("Rellena los dos campos"); const a = conn; conn = { ...conn, owner, token };
  try { await gh(repo()); LS.set("conn", conn); location.hash = "hoy"; $("#v").innerHTML = CARGA; carga(); } catch { conn = a; toast("No conecta. Revisa el usuario y el token."); }
}
const CARGA = $("#v").innerHTML;
function pinta(nueva) {
  const k = ruta(); document.body.classList.remove("full");
  $("#nav").innerHTML = Object.entries(TAB).map(([t, n]) => `<a href="#${t}" class="${t === k ? "on" : ""}" ${t === k ? 'aria-current="page"' : ""}>${ic(t)}${n}</a>`).join("");
  if (!cargado) return; $("#v").innerHTML = (nueva ? '<div class="entra">' : "<div>") + P[k]() + "</div>";
}

/* ---- Sonido, vibración y pantalla encendida ---- */
let au = null, luz = null;
function pita(f = 880, t = .15) { try { au ??= new (window.AudioContext || window.webkitAudioContext)(); au.resume(); const o = au.createOscillator(), g = au.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.25, au.currentTime); g.gain.exponentialRampToValueAtTime(.001, au.currentTime + t); o.connect(g).connect(au.destination); o.start(); o.stop(au.currentTime + t); } catch {} }
const fin_ = () => { pita(1200, .5); try { navigator.vibrate?.([200, 80, 200]); } catch {} };
async function despierta(si) { try { if (si) luz ??= await navigator.wakeLock?.request("screen"); else { await luz?.release(); luz = null; } } catch {} }
document.addEventListener("visibilitychange", () => { if (!document.hidden) { if (S || R) { luz = null; despierta(true); } else if (cargado && !demo()) carga(); } });

/* ---- Sesión de fuerza guiada ---- */
function empieza() {
  const f = hoyF(), b = LS.get("h-borr", null), { p } = deHoy(); pita(600, .05); despierta(true);
  if (p.tipo === "pump") return abreReloj("pump", p);
  S = b?.fecha === f ? b : { fecha: f, tipo: p.tipo, t: p.t, i: 0, ini: Date.now(), ej: p.ej.map(e => ({ ...e, kgs: e.kg || 0, rs: e.r, series: [], rir: null, dolor: null })) }; S.desc = 0; vSes();
}
const guardaB = () => LS.set("h-borr", S);
let tic = 0;
function vSes() {
  document.body.classList.add("full"); clearInterval(tic); guardaB(); const e = S.ej[S.i], E = EJ[e.k], n = e.series.length, fin = n >= e.s, ant = ultEj(H.d.ses, e.k);
  const bar = `<div class="sbar"><button class="red" onclick="salSes()" aria-label="Salir">${ic("x")}</button><div class="prog">${S.ej.map((x, i) => `<i class="${i === S.i ? "a" : x.series.length ? "h" : ""}"></i>`).join("")}</div><span class="mut sm">${S.i + 1} de ${S.ej.length}</span></div>`;
  if (S.desc > Date.now() && !fin) {
    const tot = S.dt, pon = () => { const q = (S.desc - Date.now()) / 1000; if (q <= 0) { fin_(); S.desc = 0; return vSes(); } const a = $(".gran .arc"); if (!a) return clearInterval(tic); a.style.strokeDashoffset = a.getAttribute("stroke-dasharray") * (1 - q / tot); $("#seg").textContent = mmss(Math.ceil(q)); };
    $("#v").innerHTML = bar + `<div class="desc">${aro(1, "var(--acc)", `<div><strong id="seg"></strong><span class="mut">Descanso</span></div>`, "gran", 90, 10)}<p class="mut">Después: serie ${n + 1} de ${e.s}, ${esc(E.n.toLowerCase())}</p></div><div class="abajo dos"><button class="b" onclick="S.desc+=3e4;S.dt+=30;vSes()">Otros 30 s</button><button class="b pri" onclick="S.desc=0;vSes()">Seguir</button></div>`; pon(); tic = setInterval(pon, 250); return;
  }
  const cal = e.pr && e.kg && !n ? [[.5, 8], [.7, 5], [.85, 2]].map(([a, r]) => `${r} con ${fmt(red(Math.max(20, e.kgs * a)))}`).filter((x, i, a) => a.findIndex(y => y.split("con ")[1] === x.split("con ")[1]) === i).join(", ") : "";
  let c;
  if (fin) c = E.cal ? `<h2 style="margin-top:8px">¿Cuánto te ha dolido el tendón o el gemelo?</h2><div class="esc" style="grid-template-columns:repeat(6,1fr)">${Array.from({ length: 11 }, (_, i) => `<button style="--c:${i <= 3 ? "var(--ok)" : i <= 5 ? "var(--warn)" : "var(--bad)"}" aria-pressed="${e.dolor === i}" onclick="S.ej[S.i].dolor=${i};vSes()">${i}</button>`).join("")}</div><p class="nota">${e.dolor == null ? "0 es nada y 10, lo peor. Cuenta también cómo te levantas mañana." : e.dolor <= 3 ? "Bien. La próxima vez puede subir." : e.dolor <= 5 ? "Lo dejamos igual la próxima vez." : "Demasiado. La próxima será más suave. Si sigue mañana, habla con tu fisio."}</p>` : E.seg ? `<p class="nota">Hecho.</p>` : `<h2 style="margin-top:8px">¿Cuántas más podías haber hecho?</h2><div class="esc" style="grid-template-columns:repeat(5,1fr)">${[0, 1, 2, 3, 4].map(i => `<button aria-pressed="${e.rir === i}" onclick="S.ej[S.i].rir=${i};vSes()">${i === 4 ? "4 o más" : i}</button>`).join("")}</div>`;
  else c = `${E.corporal && e.k !== "dominadas" && e.k !== "fondos" ? "" : paso("kgs", fmt(e.kgs), E.lastre || E.corporal ? "kg de lastre" : E.mano ? "kg por mano" : "kg", E.corporal || E.lastre ? 2.5 : E.inc)}${paso("rs", e.rs, E.seg ? "segundos" : E.lado ? "repeticiones por lado" : "repeticiones", E.seg ? 5 : 1)}`;
  $("#v").innerHTML = bar + `<div class="nom">${E.n}</div><p class="cons">${E.c}</p><p class="sm" style="color:var(--acc)">Objetivo: ${dosis(e)}, ${pesoTxt(e)}${ant ? `<br><span class="mut">La última vez: ${ant.series.map(([k, r]) => (k ? fmt(k) + " kg x " : "") + r).join(" · ")}</span>` : ""}${cal ? `<br><span class="mut">Calienta: ${cal} kg</span>` : ""}</p>
    <div class="sers">${Array.from({ length: Math.max(e.s, n) }, (_, i) => { const x = e.series[i]; return `<div class="${x ? "h" : i === n ? "a" : ""}">${x ? x[1] : i + 1}<small>${x ? (x[0] ? fmt(x[0]) + " kg" : "hecha") : "serie"}</small></div>`; }).join("")}</div>${c}
    <div class="abajo">${fin ? `<button class="b pri" onclick="sigue()" ${E.cal && e.dolor == null || !E.cal && !E.seg && e.rir == null ? "disabled" : ""}>${S.i === S.ej.length - 1 ? "Terminar" : "Siguiente"}</button>` : `<button class="b pri" onclick="serie()">Serie hecha</button>`}<div class="dos" style="margin-top:4px"><button class="b li" onclick="atras()" ${n || S.i ? "" : "disabled"}>${n ? "Deshacer serie" : "Anterior"}</button><button class="b li" onclick="salta()">${fin ? "Otra serie" : n ? "Dejarlo aquí" : "Saltar"}</button></div></div>`;
}
const paso = (k, v, u, p) => `<div class="step"><button onclick="mueve('${k}',${-p})" aria-label="Menos ${u}">−</button><div><strong>${v}</strong><small>${u}</small></div><button onclick="mueve('${k}',${p})" aria-label="Más ${u}">+</button></div>`;
function mueve(k, d) { const e = S.ej[S.i]; e[k] = Math.max(k === "kgs" ? 0 : 1, Math.round((e[k] + d) * 100) / 100); vSes(); }
function serie() { const e = S.ej[S.i], E = EJ[e.k]; e.series.push([e.kgs, e.rs]); pita(660, .08); S.dt = e.pr ? 150 : E.cal || E.seg ? 60 : 90; S.desc = e.series.length < e.s ? Date.now() + S.dt * 1000 : 0; vSes(); }
function atras() { const e = S.ej[S.i]; if (e.series.length) e.series.pop(); else if (S.i) S.i--; S.desc = 0; vSes(); }
function salta() { const e = S.ej[S.i], n = e.series.length; if (n >= e.s) { e.s++; return vSes(); } if (n) { e.s = n; return vSes(); } sigue(); }
function sigue() { S.desc = 0; if (S.i < S.ej.length - 1) { S.i++; scrollTo(0, 0); return vSes(); } acaba(); }
function salSes() { clearInterval(tic); guardaB(); S = null; despierta(false); pinta(); toast("Guardado. Puedes seguir luego."); }
function acaba() {
  clearInterval(tic); const ej = S.ej.filter(e => e.series.length).map(e => ({ k: e.k, series: e.series, ...(e.rir != null ? { rir: e.rir } : {}), ...(e.dolor != null ? { dolor: e.dolor } : {}) }));
  LS.set("h-borr", null); despierta(false); if (!ej.length) { S = null; pinta(); return toast("No se ha guardado: no hay series"); }
  const s = { id: Date.now(), fecha: S.fecha, tipo: S.tipo, t: S.t, min: Math.max(1, Math.min(180, Math.round((Date.now() - S.ini) / 60000))), ej }; S = null; guarda(s, nuevosPesos(s, H.d.pesos, H.d.conf));
}
function guarda(s, pesos) {
  H.haz({ op: "ses", s }, ...(pesos && Object.keys(pesos).length ? [{ op: "pesos", v: pesos }] : [])); const t = textoSes(s); if (t) Diario.haz({ w: { id: s.id, fecha: s.fecha, texto: t } });
  subePlan(); fin_(); if (ruta() !== "hoy") location.hash = "hoy"; pinta(true); scrollTo(0, 0); toast("Sesión guardada");
}

/* ---- Reloj del pump y de los WOD ---- */
function abreWod() { const w = W.w; pita(600, .05); despierta(true); abreReloj("wod", w); }
function abreReloj(modo, p) {
  const l = [];
  if (modo === "pump") for (const b of p.bloques) { const tot = b.m * 60; if (!b.ej || b.k === "cor") { l.push({ n: b.n, a: b.ej || "", t: b.t, s: tot, c: CM[b.mu?.[0]] || "var(--mut)" }); continue; } let q = tot - 15, i = 0; l.push({ n: b.n, a: b.ej, t: `Prepara ${fmt(b.kg)} kg. ${b.t}`, kg: b.kg, s: 15, c: "var(--mut)", pre: 1 }); while (q > 0) { const [n, t, s] = RITMOS[i++ % RITMOS.length], z = q - s < 15 ? q : Math.min(s, q); l.push({ n: b.n, a: n, t, kg: b.kg, s: z, c: CM[b.mu[0]] }); q -= z; } }
  else {
    l.push({ n: "Prepárate", a: TIPOS[p.tipo][0], t: TIPOS[p.tipo][1], s: 10, c: "var(--mut)", pre: 1 });
    if (p.tipo === "emom") for (let i = 0; i < p.min; i++) l.push({ n: lineaWod(p.l[i % p.l.length]), a: `Minuto ${i + 1} de ${p.min}`, t: "Lo que sobre, descansas", s: 60, c: "var(--warn)" });
    else if (p.tipo === "tabata") p.l.forEach((m, j) => { for (let i = 0; i < 8; i++) l.push({ n: m.n, a: `${i + 1} de 8${m.kg ? `, ${fmt(m.kg)} kg` : ""}`, t: "Fuerte", s: 20, c: "var(--warn)" }, { n: i < 7 ? "Descansa" : p.l[j + 1] ? "Ahora: " + p.l[j + 1].n : "Último descanso", a: "", t: "Respira", s: 10, c: "var(--ok)" }); });
    else l.push({ n: "", a: "", t: "", s: p.min * 60, c: "var(--warn)", todo: 1 });
  }
  R = { modo, p, l, i: 0, fin: Date.now() + l[0].s * 1000, pausa: 0, ini: Date.now(), rondas: 0, ult: 0 }; vReloj();
}
function vReloj() {
  document.body.classList.add("full"); clearInterval(tic); const x = R.l[R.i], sig = R.l.slice(R.i + 1).find(y => R.modo === "pump" ? y.pre || !y.kg : true), w = R.p;
  $("#v").innerHTML = `<div class="sbar"><button class="red" onclick="salReloj()" aria-label="Salir">${ic("x")}</button><div class="prog"><i class="a" id="pg" style="flex:0 0 0%"></i><i></i></div></div>
    <div class="desc">${x.todo ? `<ul class="wl" style="width:100%;text-align:left;margin:0">${w.l.map(m => `<li>${esc(lineaWod(m))}</li>`).join("")}</ul>` : `<div class="nom">${esc(x.n)}</div><p class="mut">${esc(x.a)}${x.kg && !x.pre ? ` · ${fmt(x.kg)} kg` : ""}</p>`}${aro(1, x.c, `<div><strong id="seg"></strong>${x.todo ? `<span class="mut">${w.tipo === "tiempo" ? "de " + mmss(x.s) : "quedan"}</span>` : ""}</div>`, "gran", 90, 10)}<p>${esc(x.t)}</p>${sig && !x.todo ? `<p class="mut sm">Después: ${esc(sig.n)}</p>` : ""}</div>
    <div class="abajo">${x.todo ? `<button class="b" style="margin-bottom:10px" onclick="R.rondas++;pita(660,.08);vReloj()">Ronda hecha (${R.rondas}${w.tipo === "tiempo" ? " de " + w.rondas : ""})</button>` : ""}<div class="dos"><button class="b" onclick="pausa()">${R.pausa ? "Seguir" : "Pausa"}</button><button class="b pri" onclick="${x.todo ? "finReloj()" : "pasa()"}">${x.todo ? "Terminar" : "Saltar"}</button></div></div>`;
  const tot = R.l.reduce((a, y) => a + y.s, 0), ant = R.l.slice(0, R.i).reduce((a, y) => a + y.s, 0);
  const pon = () => { if (!R) return clearInterval(tic); const q = Math.max(0, (R.pausa || R.fin) - (R.pausa ? 0 : Date.now())) / 1000; const a = $(".gran .arc"); if (!a) return clearInterval(tic); a.style.strokeDashoffset = a.getAttribute("stroke-dasharray") * (1 - q / x.s); $("#seg").textContent = mmss(x.todo && w.tipo === "tiempo" ? x.s - q : Math.ceil(q)); $("#pg").style.flex = `0 0 ${(ant + x.s - q) / tot * 100}%`;
    const c = Math.ceil(q); if (!R.pausa && c <= 3 && c > 0 && R.ult !== c) { R.ult = c; pita(700, .08); } if (q <= 0 && !R.pausa) { R.ult = 0; pasa(true); } };
  pon(); tic = setInterval(pon, 200);
}
function pausa() { if (R.pausa) { R.fin = Date.now() + R.pausa; R.pausa = 0; } else R.pausa = Math.max(1, R.fin - Date.now()); vReloj(); }
/* Si el móvil se durmió, recupera el tiempo pasado y cae en el bloque que toca */
function pasa(solo) { let f = solo ? R.fin : Date.now(); do { if (++R.i >= R.l.length) return finReloj(); f += R.l[R.i].s * 1000; } while (solo && f <= Date.now()); R.fin = f; R.pausa = 0; pita(1000, .2); vReloj(); }
function salReloj() { clearInterval(tic); if (confirm("¿Salir sin guardar?")) { R = null; despierta(false); pinta(); } else vReloj(); }
function finReloj() {
  clearInterval(tic); const r = R, p = r.p, x = r.l[Math.min(r.i, r.l.length - 1)], q = Math.max(0, r.pausa || r.fin - Date.now()) / 1000; R = null; despierta(false);
  if (r.modo === "pump") return guarda({ id: Date.now(), fecha: hoyF(), tipo: "pump", t: "Pump en casa", min: Math.max(1, Math.min(p.min + 30, Math.round((Date.now() - r.ini) / 60000))), bloques: p.bloques.filter(b => b.ej).map(({ k, ej, kg, mu }) => ({ k, ej, kg, mu })) });
  const res = p.tipo === "amrap" ? `${r.rondas} ${r.rondas === 1 ? "ronda" : "rondas"}` : p.tipo === "tiempo" ? `${r.rondas || p.rondas} ${r.rondas === 1 ? "ronda" : "rondas"} en ${mmss(x.s - q)}` : "Completado";
  guarda({ id: Date.now(), fecha: hoyF(), tipo: "wod", t: `${TIPOS[p.tipo][0]} ${p.tipo === "tiempo" ? "" : p.min + " min"}`.trim(), min: Math.max(1, Math.round(p.tipo === "tiempo" ? (x.s - q) / 60 : p.min)), res: `${res}: ${p.l.map(lineaWod).join(", ")}` });
}
addEventListener("hashchange", () => { if (S) { clearInterval(tic); guardaB(); S = null; despierta(false); } if (R) { clearInterval(tic); R = null; despierta(false); } sel = null; scrollTo(0, 0); pinta(true); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
pinta(); carga();

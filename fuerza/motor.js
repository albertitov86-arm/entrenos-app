"use strict";
/* Hierro: reglas del plan de fuerza. Sin pantalla, para poder probarlas aparte. */
const DIA = 864e5, aF = s => new Date(s + "T12:00:00"), isoDe = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const mas = (s, n) => { const d = aF(s); d.setDate(d.getDate() + n); return isoDe(d); }, dif = (a, b) => Math.round((aF(a) - aF(b)) / DIA), dsem = s => (aF(s).getDay() + 6) % 7, lunes = s => mas(s, -dsem(s));
const red = (x, p = 2.5) => Math.max(p, Math.round(x / p) * p);
const CONF0 = { rm: { sentadilla: 60, banca: 50, militar: 30, dominadas: 5 }, dias: [0, 2], casa: 4, min: 60, minCasa: 45, hora: "19:00", maxCasa: 40, impacto: "bajo", aquiles: true, inicio: "2027-01-04" };
const LIFT = { sentadilla: "Sentadilla", banca: "Press banca", militar: "Press militar" };

/* rm: de qué máximo sale el peso; f: fracción; inc: salto de peso; m/s: músculos principales y secundarios (media serie) */
const EJ = {
  banca: { n: "Press banca", m: ["Pecho"], s: ["Tríceps", "Hombro"], rm: "banca", inc: 2.5, c: "Escápulas juntas y pies firmes. Baja controlado hasta el pecho." },
  sentadilla: { n: "Sentadilla", m: ["Cuádriceps", "Glúteo"], s: ["Lumbar"], rm: "sentadilla", inc: 2.5, c: "Reparte el peso en los dos pies por igual. Vigila que no cargues de más la pierna sana." },
  militar: { n: "Press militar", m: ["Hombro"], s: ["Tríceps"], rm: "militar", inc: 2.5, c: "Glúteo y abdomen apretados. La barra sube pegada a la cara." },
  dominadas: { n: "Dominadas", m: ["Espalda"], s: ["Bíceps"], corporal: 1, inc: 1, c: "Desde brazos estirados. Para antes de que se rompa la técnica." },
  remo: { n: "Remo con barra", m: ["Espalda"], s: ["Bíceps", "Lumbar"], rm: "banca", f: .53, r: [8, 10], inc: 2.5, c: "Tronco fijo. Lleva la barra al ombligo." },
  inclinado: { n: "Press inclinado con mancuernas", m: ["Pecho"], s: ["Hombro", "Tríceps"], rm: "banca", f: .21, r: [8, 12], inc: 2, mano: 1, c: "Banco a 30 grados. Baja en 3 segundos." },
  fondos: { n: "Fondos en paralelas", m: ["Pecho", "Tríceps"], s: ["Hombro"], corporal: 1, r: [6, 10], inc: 1, c: "Tronco algo inclinado. Si molesta el hombro, hazlos en banco." },
  laterales: { n: "Elevaciones laterales", m: ["Hombro"], s: [], rm: "militar", f: .2, r: [12, 15], inc: 1, mano: 1, c: "Codo un poco flexionado. Sube hasta la altura del hombro." },
  facepull: { n: "Tirón a la cara", m: ["Hombro"], s: ["Espalda"], rm: "militar", f: .4, r: [12, 15], inc: 2.5, c: "Codos altos. Separa la cuerda al llegar a la cara." },
  rumano: { n: "Peso muerto rumano", m: ["Isquios", "Glúteo"], s: ["Lumbar"], rm: "sentadilla", f: .6, r: [8, 10], inc: 2.5, c: "Cadera atrás y barra pegada a las piernas." },
  bulgara: { n: "Sentadilla búlgara", m: ["Cuádriceps", "Glúteo"], s: [], rm: "sentadilla", f: .1, r: [8, 10], inc: 2, mano: 1, lado: 1, c: "Empieza por la pierna operada y haz las mismas repeticiones con la otra." },
  subida: { n: "Subida al cajón", m: ["Cuádriceps", "Glúteo"], s: ["Gemelo"], rm: "sentadilla", f: .1, r: [8, 10], inc: 2, mano: 1, lado: 1, c: "Sin impulso con el pie de abajo. Baja despacio, sin saltar." },
  remoman: { n: "Remo con mancuerna", m: ["Espalda"], s: ["Bíceps"], rm: "banca", f: .3, r: [10, 12], inc: 2, mano: 1, lado: 1, c: "Codo hacia la cadera, sin girar el tronco." },
  curl: { n: "Curl de bíceps", m: ["Bíceps"], s: [], rm: "banca", f: .28, r: [10, 12], inc: 2.5, c: "Codos quietos al lado del cuerpo." },
  frances: { n: "Press francés", m: ["Tríceps"], s: [], rm: "banca", f: .36, r: [10, 12], inc: 2.5, c: "Baja la barra hacia la frente, codos cerrados." },
  plancha: { n: "Plancha", m: ["Abdomen"], s: [], seg: 1, corporal: 1, r: [40, 60], inc: 5, c: "Glúteo apretado y espalda recta." },
  pallof: { n: "Press Pallof", m: ["Abdomen"], s: [], rm: "militar", f: .25, r: [10, 12], inc: 2.5, lado: 1, c: "Resiste el giro. Suelta el aire al estirar los brazos." },
  gemelo: { n: "Gemelo de pie a una pierna", m: ["Gemelo"], s: [], lastre: 1, r: [8, 12], inc: 2.5, lado: 1, cal: 1, c: "3 segundos para subir y 3 para bajar. Sube todo lo que puedas: la altura importa más que el peso." },
  soleo: { n: "Sóleo sentado", m: ["Gemelo"], s: [], rm: "sentadilla", f: .2, r: [12, 15], inc: 2.5, cal: 1, c: "Peso sobre las rodillas. Lento, con pausa de 1 segundo arriba." },
  gemelo2: { n: "Gemelo de pie a dos piernas", m: ["Gemelo"], s: [], lastre: 1, r: [12, 15], inc: 2.5, cal: 1, c: "Reparte el peso. Sube en 2 segundos y baja en 3." },
  isogemelo: { n: "Gemelo isométrico a dos piernas", m: ["Gemelo"], s: [], seg: 1, corporal: 1, r: [30, 45], inc: 5, cal: 1, c: "Sube a media altura y aguanta. Debe quedar en molestia leve o nada." }
};
/* p: prioridad para recortar si no hay tiempo (más alto, antes se quita) */
const DIAS_T = {
  torso: { t: "Torso y gemelo", l: [["banca", 0], ["dominadas", 0], ["remo|remoman", 1], ["gemelo", 0], ["inclinado|fondos", 2], ["laterales|facepull", 3], ["plancha", 4], ["curl", 5]] },
  pierna: { t: "Pierna y hombro", l: [["sentadilla", 0], ["militar", 0], ["rumano", 1], ["soleo", 0], ["bulgara|subida", 2], ["facepull|laterales", 3], ["pallof", 4], ["frances", 5]] }
};
const PUMP = [
  { k: "cal", n: "Calentamiento", m: 4, f: 0, t: "Barra sin discos. Sentadillas, remo y press suaves." },
  { k: "sen", n: "Piernas", ej: "Sentadilla", m: 5, rm: "sentadilla", f: .28, mu: ["Cuádriceps", "Glúteo"], t: "Talones siempre apoyados." },
  { k: "pec", n: "Pecho", ej: "Press en el suelo", m: 4, rm: "banca", f: .32, mu: ["Pecho"], t: "Tumbado en el suelo. El codo toca y sube." },
  { k: "esp", n: "Espalda", ej: "Remo y peso muerto", m: 5, rm: "banca", f: .36, mu: ["Espalda", "Isquios"], t: "Cuatro remos, cuatro pesos muertos." },
  { k: "tri", n: "Tríceps", ej: "Press francés y cerrado", m: 4, rm: "banca", f: .17, mu: ["Tríceps"], t: "Codos cerrados." },
  { k: "bic", n: "Bíceps", ej: "Curl con barra", m: 4, rm: "banca", f: .2, mu: ["Bíceps"], t: "Sin balancear." },
  { k: "zan", n: "Zancadas", ej: "Zancada atrás", m: 5, rm: "sentadilla", f: .15, mu: ["Cuádriceps", "Glúteo"], t: "Hacia atrás y sin salto. Mitad del tiempo con cada pierna." },
  { k: "hom", n: "Hombros", ej: "Press y elevación frontal", m: 4, rm: "militar", f: .38, mu: ["Hombro"], t: "Abdomen firme." },
  { k: "gem", n: "Gemelo", ej: "Elevación de talones", m: 4, rm: "sentadilla", f: .15, mu: ["Gemelo"], t: "A dos piernas, lento. Para si pasa de una molestia leve." },
  { k: "cor", n: "Abdomen", ej: "Plancha y elevación de piernas", m: 4, f: 0, mu: ["Abdomen"], t: "Alterna cada 30 segundos." },
  { k: "est", n: "Estirar", m: 2, f: 0, t: "Suave. El gemelo, sin forzar." }
];
const RITMOS = [["Lento", "3 segundos bajando, 1 subiendo", 60], ["Normal", "2 bajando, 2 subiendo", 45], ["Respira", "Suelta la barra si lo necesitas", 15], ["Corto", "Medio recorrido, sin llegar arriba", 45], ["Rápido", "1 bajando, 1 subiendo", 30], ["Aguanta", "Quieto en el punto difícil", 15]];

/* Tres semanas subiendo y una de descarga. La semana de una prueba y la siguiente mandan sobre eso. */
const SEM = { 1: { t: "Volumen", s: 4, r: 8, p: .7 }, 2: { t: "Volumen", s: 4, r: 8, p: .725 }, 3: { t: "Fuerza", s: 4, r: 6, p: .775 }, descarga: { t: "Descarga", s: 3, r: 6, p: .625, menos: 1 }, carrera: { t: "Semana de prueba", s: 3, r: 5, p: .65, menos: 1 } };
function semana(f, conf, pruebas = []) {
  const l = lunes(f), hay = w => pruebas.find(o => o.fecha >= w && o.fecha <= mas(w, 6)); let c = 0, b = 0, k = 1;
  for (let w = lunes(conf.inicio); w <= l; w = mas(w, 7)) {
    if (hay(w)) { k = "carrera"; c = 0; } else if (hay(mas(w, -7))) { k = "descarga"; c = 0; b++; } else if (++c === 4) { k = "descarga"; c = 0; b++; } else k = c;
  }
  return { k, bloque: b, ...SEM[k], prueba: hay(l) || null };
}
const ultEj = (ses, k) => { for (let i = ses.length - 1; i >= 0; i--) { const e = ses[i].ej?.find(e => e.k === k); if (e) return { ...e, fecha: ses[i].fecha }; } return null; };
/* Dolor del gemelo: 0-3 progresa, 4-5 se queda igual, más de 5 pasa a isométrico suave */
const dolorCal = ses => { for (let i = ses.length - 1; i >= 0; i--) { const e = ses[i].ej?.filter(e => EJ[e.k]?.cal && e.dolor != null); if (e?.length) return { d: Math.max(...e.map(x => x.dolor)), fecha: ses[i].fecha }; } return null; };
function pesoDe(k, conf, pesos) {
  const e = EJ[k]; if (pesos?.[k] != null) return pesos[k];
  if (e.corporal || e.lastre) return e.seg ? null : 0;
  return e.mano ? Math.max(2, Math.round(conf.rm[e.rm] * e.f / 2) * 2) : red(conf.rm[e.rm] * e.f);
}
const seriesMin = e => EJ[e.k].seg ? 1.5 : e.pr ? 3 : EJ[e.k].lado ? 2.3 : 1.8;
const minutos = ej => Math.round(7 + ej.reduce((a, e) => a + e.s * seriesMin(e), 0));

/* ctx: {conf, ses, pesos, pruebas}. aj: ajuste por el estado de hoy, o nada */
function planDia(f, ctx, aj = null) {
  const { conf, ses = [], pesos = {}, pruebas = [] } = ctx, d = dsem(f);
  if (f < conf.inicio) return null;
  const S = semana(f, conf, pruebas), sig = pruebas.map(o => dif(o.fecha, f)).filter(n => n >= 0).sort((a, b) => a - b)[0] ?? 99, ayerP = pruebas.some(o => { const n = dif(f, o.fecha); return n > 0 && n <= 2; });
  const i = conf.dias.indexOf(d), casa = d === conf.casa;
  if (i < 0 && !casa) return null;
  if (sig <= 1) return { tipo: "descanso", t: sig === 0 ? "Hoy compites" : "Descanso", txt: sig === 0 ? "Mucha suerte." : "Mañana tienes prueba. Hoy toca guardar piernas.", S };
  if (casa) return pump(conf, S, aj, sig);
  const tipo = i % 2 ? "pierna" : "torso", T = DIAS_T[tipo], dol = conf.aquiles ? dolorCal(ses) : null, suave = sig <= 3 || ayerP;
  let ej = T.l.map(([ks, pr]) => {
    const op = ks.split("|"); let k = op[S.bloque % op.length]; const e0 = EJ[k];
    if (e0.cal) { if (!conf.aquiles && k === "gemelo") k = "gemelo2"; if (dol?.d > 5) k = "isogemelo"; }
    const e = EJ[k]; let x = { k, pri: pr, s: 3, r: e.r?.[1], rmin: e.r?.[0] };
    if (["banca", "sentadilla", "militar"].includes(k)) x = { ...x, pr: 1, s: S.s, r: S.r, rmin: S.r, kg: red(conf.rm[k] * S.p), pct: Math.round(S.p * 100) };
    else if (k === "dominadas") { const q = Math.max(1, Math.round(conf.rm.dominadas * ({ 1: .6, 2: .65, 3: .75 }[S.k] || .5))); x = { ...x, pr: 1, s: S.s, r: q, rmin: q, kg: 0 }; }
    else { x.kg = pesoDe(k, conf, pesos); if (e.cal) x.s = k === "isogemelo" ? 4 : S.menos ? 3 : 4; else if (S.menos) x.s = 2; }
    return x;
  });
  const pq = [];
  if (S.k === "descarga") pq.push("Semana de descarga: menos series y menos peso para asimilar.");
  if (S.k === "carrera") pq.push(`${S.prueba.nombre} es esta semana: se entrena corto y sin agotar.`);
  if (suave) { ej = ej.filter(e => !["rumano", "bulgara", "subida", "gemelo", "gemelo2", "soleo", "sentadilla"].includes(e.k)); pq.push(ayerP ? "Acabas de competir: hoy sin pierna." : `Faltan ${sig} días para la prueba: hoy sin pierna ni gemelo.`); }
  if (dol?.d > 5) pq.push(`El gemelo te dolió ${dol.d} de 10 la última vez. Hoy, solo isométrico suave. Coméntaselo a tu fisio.`);
  else if (dol?.d >= 4) pq.push(`El gemelo te molestó ${dol.d} de 10 la última vez: mismo peso, sin subir.`);
  let nota = pq;
  if (aj?.cambia) {
    nota = [...aj.txt, ...pq];
    ej = ej.map(e => ({ ...e, s: e.pr ? Math.max(2, e.s - (aj.quitaPr || 0)) : Math.max(1, e.s - aj.quita), ...(e.pr && e.kg && aj.f < 1 ? { kg: red(e.kg * aj.f), pct: null } : {}) }));
    if (aj.sinPierna) ej = ej.filter(e => !["rumano", "bulgara", "subida"].includes(e.k));
    if (aj.minimo) ej = ej.filter(e => e.pri <= 1);
  }
  if (S.menos || aj?.cambia) ej = ej.filter(e => e.pri < 5);
  while (minutos(ej) > conf.min + 3 && ej.length > 3) { const p = Math.max(...ej.map(e => e.pri)); if (p === 0) break; ej.splice(ej.map(e => e.pri).lastIndexOf(p), 1); }
  return { tipo, t: suave && tipo === "pierna" ? "Hombro y tronco" : suave ? "Torso" : T.t, ej, min: minutos(ej), S, nota };
}
function pump(conf, S, aj, sig) {
  let b = PUMP.filter(x => conf.aquiles || x.k !== "gem"), f = (S.menos ? .85 : S.k === 2 ? 1.05 : S.k === 3 ? 1.1 : 1) * (aj?.cambia ? aj.f : 1); const nota = [...(aj?.cambia ? aj.txt : [])];
  if (S.menos) nota.push(S.k === "carrera" ? "Semana de prueba: peso ligero." : "Semana de descarga: peso ligero.");
  if (sig <= 3) { b = b.filter(x => !["sen", "zan", "gem"].includes(x.k)); nota.push("La prueba está cerca: hoy sin pierna."); }
  const q = ["zan", "bic", "tri", "cor"]; while (b.reduce((a, x) => a + x.m, 0) > conf.minCasa + 2 && q.length) { const k = q.shift(); b = b.filter(x => x.k !== k); }
  return { tipo: "pump", t: "Pump en casa", S, nota, min: b.reduce((a, x) => a + x.m, 0), bloques: b.map(x => ({ ...x, kg: x.rm ? Math.min(conf.maxCasa, red(conf.rm[x.rm] * x.f * f)) : 0 })) };
}

/* Lee tu estado en el panel de Mis Entrenos. Con datos viejos no toca nada. */
function ajuste(f, panel, plan, tipo) {
  const o = { cambia: false, f: 1, quita: 0, txt: [], puntos: null }; if (!panel) return o;
  const u = [...(panel.serie || [])].reverse().find(x => x.hrv != null || x.sueno != null), fresco = u && dif(f, u.d) <= 1;
  if (fresco && panel.disposicion?.puntos != null) {
    const p = o.puntos = panel.disposicion.puntos;
    if (p < 35) Object.assign(o, { cambia: true, f: .85, quita: 1, quitaPr: 1, minimo: true, txt: [`Tu disposición está en ${p}: sesión corta y ligera.`] });
    else if (p < 50) Object.assign(o, { cambia: true, f: .9, quita: 1, quitaPr: 1, txt: [`Tu disposición está en ${p}: un 10 % menos de peso y una serie menos.`] });
    else if (p < 70) Object.assign(o, { cambia: true, quita: 1, txt: [`Tu disposición está en ${p}: mismo peso, una serie menos en los complementarios.`] });
  } else o.viejo = u?.d || "";
  if (tipo === "pierna") {
    const ay = (panel.actividades || []).filter(a => a.fecha === mas(f, -1) || a.fecha === f).reduce((a, b) => a + (b.tss || 0), 0), man = (plan?.sesiones || []).find(s => s.fecha === mas(f, 1)), dura = man?.perfil?.some(x => Math.max(x[1], x[2]) >= 90 && x[0] >= 120);
    if (ay >= 110) Object.assign(o, { cambia: true, sinPierna: true, quitaPr: 1 }) && o.txt.push("Vienes de mucha bici: solo la sentadilla y el sóleo de pierna.");
    else if (dura) Object.assign(o, { cambia: true, sinPierna: true }) && o.txt.push(`Mañana tienes ${man.titulo}: hoy menos pierna.`);
  }
  return o;
}

/* Máximo estimado (Epley), contando las repeticiones que te guardaste */
const e1 = (kg, r, rir = 0) => r + rir <= 1 ? kg : kg * (1 + Math.min(12, r + rir) / 30);
function sugiere(conf, ses, textos = [], hoy = isoDe(new Date())) {
  const m = {}, pon = (k, v, de) => { if (v > (m[k]?.v || 0)) m[k] = { v, de }; };
  for (const s of ses) if (dif(hoy, s.fecha) <= 42 && s.fecha > (conf.rmDe || "")) for (const e of s.ej || []) if (LIFT[e.k]) for (const [i, [kg, r]] of e.series.entries()) { if (r >= 2 && r <= 12) pon(e.k, e1(kg, r, i === e.series.length - 1 ? Math.min(3, e.rir || 0) : 0), `${r} repeticiones con ${kg} kg`); }
  for (const t of textos) if (dif(hoy, t.fecha) <= 42 && t.fecha > (conf.rmDe || "")) for (const l of String(t.texto).split("\n")) {
    const x = l.match(/(\d+)\s*x\s*(\d+)\s+(.*)/i); if (!x) continue; const n = x[3].toLowerCase(), k = /banca/.test(n) ? "banca" : /militar/.test(n) ? "militar" : /sentadilla(?! b)/.test(n) ? "sentadilla" : null, kgs = [...x[3].matchAll(/(\d+(?:[.,]\d+)?)\s*kg/gi)].map(a => +a[1].replace(",", "."));
    if (k && kgs.length && +x[2] >= 2 && +x[2] <= 12) { const kg = Math.max(...kgs); pon(k, e1(kg, +x[2]), `${x[1]}x${x[2]} con ${kg} kg`); }
  }
  return Object.entries(m).map(([k, x]) => ({ k, v: Math.floor(x.v / 2.5) * 2.5, de: x.de })).filter(x => x.v >= conf.rm[x.k] + 2.5);
}
/* Doble progresión: primero repeticiones, luego peso */
function nuevosPesos(ses, pesos, conf) {
  const o = {};
  for (const e of ses.ej || []) {
    const E = EJ[e.k]; if (!E || LIFT[e.k] || e.k === "dominadas" || E.seg || (E.corporal && !E.lastre) || !e.series.length) continue;
    const base = Math.max(...e.series.map(s => s[0])), todas = e.series.every(s => s[1] >= E.r[1]), flojas = e.series.filter(s => s[1] < E.r[0]).length;
    if (E.cal && e.dolor > 5) { o[e.k] = Math.max(0, base - E.inc); continue; }
    if (E.cal && (e.dolor ?? 9) > 3) { o[e.k] = base; continue; }
    o[e.k] = todas && (e.rir ?? 1) >= 1 ? base + E.inc : flojas >= 2 ? Math.max(E.lastre ? 0 : E.inc, base - E.inc) : base;
  }
  return o;
}
const fmt = n => String(n).replace(".", ",");
const dosis = e => `${e.s} x ${e.rmin !== e.r && e.rmin ? `${e.rmin} a ${e.r}` : e.r}${EJ[e.k].seg ? " s" : ""}`, pesoTxt = e => { const E = EJ[e.k]; return e.kg ? `${E.lastre ? "+" : ""}${fmt(e.kg)} kg${E.mano ? " por mano" : ""}` : "peso corporal"; };
/* Lo que se manda al calendario de intervals.icu */
function textoPlan(p) {
  if (p.tipo === "pump") return p.bloques.map(b => `${b.n}: ${b.m} min${b.kg ? `, ${fmt(b.kg)} kg` : ""}`).join("\n");
  return p.ej.map(e => `${EJ[e.k].n}: ${dosis(e)}, ${pesoTxt(e)}${EJ[e.k].lado ? ", cada lado" : ""}`).join("\n");
}
function planNube(hoy, ctx) {
  const o = {};
  for (let i = 0; i < 14; i++) { const f = mas(hoy, i), p = planDia(f, ctx); if (p?.min) o[f] = { t: p.t, x: `${p.S.t}\n${textoPlan(p)}`, min: p.min, h: ctx.conf.hora }; }
  return o;
}
/* Sesión hecha, escrita como la entiende la figura muscular de Mis Entrenos */
function textoSes(s) {
  if (s.tipo === "pump") return (s.bloques || []).filter(b => b.mu?.length && b.ej).map(b => `3x15 ${b.ej.toLowerCase()}. ${fmt(b.kg || 0)}kg`).join("\n");
  return (s.ej || []).filter(e => e.series.length).map(e => `${e.series.length}x${Math.round(e.series.reduce((a, x) => a + x[1], 0) / e.series.length)} ${EJ[e.k].n.toLowerCase()}.${Math.max(...e.series.map(x => x[0])) ? " " + e.series.map(x => fmt(x[0]) + "kg").join(", ") : ""}`).join("\n");
}
const MUS = ["Pecho", "Espalda", "Hombro", "Bíceps", "Tríceps", "Cuádriceps", "Glúteo", "Isquios", "Gemelo", "Abdomen"];
function volumen(ses, desde, hasta) {
  const v = Object.fromEntries(MUS.map(m => [m, 0]));
  for (const s of ses) if (s.fecha >= desde && s.fecha <= hasta) {
    for (const e of s.ej || []) { for (const m of EJ[e.k]?.m || []) if (m in v) v[m] += e.series.length; for (const m of EJ[e.k]?.s || []) if (m in v) v[m] += e.series.length / 2; }
    for (const b of s.bloques || []) for (const m of b.mu || []) v[m] += 2;
  }
  return v;
}

/* ---- WOD ---- t: empuje, tiron, pierna, cardio, core. i: impacto 0-2. box: necesita gimnasio. r: repeticiones por ronda corta */
const MOV = [
  ["Thruster", "pierna", 0, 0, 8, ["militar", .6]], ["Press con empuje", "empuje", 0, 0, 8, ["militar", .7]], ["Flexiones", "empuje", 0, 0, 12], ["Press en el suelo", "empuje", 0, 0, 12, ["banca", .45]], ["Flexiones con manos cerradas", "empuje", 0, 0, 8],
  ["Remo con barra", "tiron", 0, 0, 12, ["banca", .45]], ["Peso muerto", "tiron", 0, 0, 10, ["sentadilla", .6]], ["Cargada desde las rodillas", "tiron", 0, 0, 8, ["militar", .75]], ["Dominadas", "tiron", 0, 1, 6], ["Balanceo con kettlebell", "tiron", 0, 1, 15, ["sentadilla", .2]],
  ["Sentadilla con barra", "pierna", 0, 0, 12, ["sentadilla", .4]], ["Zancadas atrás con barra", "pierna", 0, 0, 12, ["sentadilla", .25]], ["Subidas al cajón", "pierna", 0, 1, 12], ["Lanzamiento a la pared", "pierna", 1, 1, 12], ["Saltos al cajón", "pierna", 2, 1, 10], ["Sentadillas con salto", "pierna", 2, 0, 12],
  ["Remo", "cardio", 0, 1, 12, 0, "cal"], ["Bici estática", "cardio", 0, 1, 12, 0, "cal"], ["Burpees sin salto", "cardio", 1, 0, 8], ["Burpees sobre la barra", "cardio", 2, 0, 8], ["Comba", "cardio", 2, 0, 40], ["Escaladores", "cardio", 1, 0, 30], ["Golpes de boxeo al aire", "cardio", 0, 0, 40],
  ["Abdominales", "core", 0, 0, 15], ["Giros rusos", "core", 0, 0, 20], ["Elevaciones de piernas", "core", 0, 0, 12], ["Plancha tocando hombros", "core", 0, 0, 20], ["Hollow", "core", 0, 0, 25, 0, "s"]
].map(([n, t, i, box, r, rm, u]) => ({ n, t, i, box, r, rm, u: u || "" }));
const TIPOS = { amrap: ["AMRAP", "Todas las rondas que puedas"], emom: ["EMOM", "Empiezas al principio de cada minuto"], tiempo: ["Por tiempo", "Acaba cuanto antes, con buena técnica"], tabata: ["Tabata", "20 segundos fuerte y 10 de descanso"] };
function wod({ tipo = "amrap", min = 12, sitio = "casa", impacto = "bajo", evita = [] }, conf, az = Math.random) {
  const lim = { nada: 0, bajo: 1, todo: 2 }[impacto], hay = MOV.filter(m => m.i <= lim && (sitio === "box" || !m.box) && !evita.includes(m.n));
  const orden = az() < .5 ? ["pierna", "empuje", "cardio", "tiron"] : ["tiron", "pierna", "cardio", "empuje"], cuan = tipo === "tabata" ? 4 : tipo === "emom" ? (min % 4 ? 3 : 4) : min <= 8 ? 3 : min >= 20 ? 5 : az() < .5 ? 3 : 4, l = [];
  const grupos = cuan === 5 ? [...orden, "core"] : cuan === 3 ? orden.slice(0, 3) : orden;
  for (const t of grupos) { const c = hay.filter(m => m.t === t && !l.includes(m)); if (c.length) l.push(c[Math.floor(az() * c.length)]); }
  const rondas = tipo === "tiempo" ? Math.max(3, Math.round(min / (l.length * .9))) : 0;
  /* En casa se usa una sola barra con el mismo peso: el más bajo de todos */
  const con = l.filter(m => m.rm), pesos = con.map(m => Math.min(conf.rm[m.rm[0]] * m.rm[1], sitio === "casa" ? conf.maxCasa : 999)), uno = pesos.length ? red(Math.min(...pesos)) : 0;
  return { tipo, min: tipo === "tabata" ? l.length * 4 : tipo === "emom" ? Math.round(min / l.length) * l.length : min, sitio, impacto, rondas, l: l.map(m => ({ n: m.n, t: m.t, r: tipo === "tabata" ? 0 : m.r, u: m.u, kg: m.rm ? (sitio === "casa" ? uno : m.n.includes("kettlebell") ? Math.round(conf.rm.sentadilla * m.rm[1] / 4) * 4 : red(conf.rm[m.rm[0]] * m.rm[1])) : 0 })) };
}
const lineaWod = m => `${m.r ? m.r + (m.u ? " " + m.u : "") + " " : ""}${m.n}${m.kg ? `, ${fmt(m.kg)} kg` : ""}`;
if (typeof module !== "undefined") module.exports = { semana, planDia, ajuste, sugiere, nuevosPesos, planNube, textoSes, volumen, wod, lineaWod, CONF0, EJ, mas, dsem, minutos, dosis, pesoTxt, e1, MUS, MOV, dolorCal, RITMOS };

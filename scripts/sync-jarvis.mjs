// Genera public/jarvis-memory.json a partir de las fichas reales de Jarvis (solo lectura sobre E:\Projectos\Jarvis).
// Uso: node scripts/sync-jarvis.mjs [rutaJarvis]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

const J = process.argv[2] || "E:/Projectos/Jarvis";
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "jarvis-memory.json");
const rd = (p) => { try { return fs.readFileSync(path.join(J, p), "utf8").replace(/\r/g, ""); } catch { return ""; } };
const ls = (d) => { try { return fs.readdirSync(path.join(J, d)); } catch { return []; } };
const mtime = (p) => { try { return fs.statSync(path.join(J, p)).mtime; } catch { return new Date(0); } };
const ymd = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const clean = (s) => s.replace(/\*\*|__|`/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim();
const cut = (s, n = 240) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const h1 = (t) => clean((t.match(/^# (.+)$/m) || [, ""])[1]);
/** secciones "## titulo" → { titulo: texto } */
const sections = (t) => { const o = {}; let k = "_"; for (const l of t.split("\n")) { const m = l.match(/^##+ (.+)/); if (m) { k = clean(m[1]); o[k] = ""; } else o[k] = (o[k] || "") + l + "\n"; } return o; };
const bullets = (t) => t.split("\n").filter((l) => /^\s*(-|\d+\.) /.test(l) && !/^\s*- \[[ x]\]/.test(l)).map((l) => clean(l.replace(/^\s*(-|\d+\.) /, ""))).filter(Boolean);

const TAGS = { web: /web|sitio|landing|portafolio|github/i, facultad: /facultad|parcial|final|bedel|moodle|estad[ií]stica|an[aá]lisis|f[ií]sica/i, trabajo: /empleo|cv|postulaci|trabajo|ingresos/i, whatsapp: /whatsapp/i, videos: /tiktok|reel|video/i, cliente: /cliente|consultorio|carnicer|prospecto/i, stream: /stream|twitch|kick|wisar/i, finanzas: /wallet|finanza/i, jarvis: /jarvis|agente|orquestador/i, preferencias: /prefiere|le gusta|tono|rioplatense/i, correo: /gmail|correo|mail/i };
const tagsOf = (s, extra = []) => [...new Set([...extra, ...Object.entries(TAGS).filter(([, r]) => r.test(s)).map(([k]) => k)])].slice(0, 4);

const categories = [
  { id: "perfil", label: "Perfil y preferencias", icon: "user" },
  { id: "proyectos", label: "Proyectos activos", icon: "rocket" },
  { id: "estudio", label: "Estudio y trabajo", icon: "book" },
  { id: "ideas", label: "Ideas y notas", icon: "lightbulb" },
  { id: "personas", label: "Personas y contactos", icon: "users" },
];

/* ── Memorias ── */
const memories = [];
let n = 0;
const addMem = (category, title, content, tags, file) => { if (title && content) memories.push({ id: `m${++n}`, category, title: cut(title, 70), content: cut(content, 260), tags: tags.length ? tags : ["jarvis"], updated: ymd(mtime(file)) }); };

const perfil = rd("perfil.md");
for (const [sec, body] of Object.entries(sections(perfil))) {
  for (const b of bullets(body)) {
    const title = sec === "_" || sec.startsWith("Perfil") ? cut(b.split(/[.:;]/)[0], 50) : sec.replace(/\s*\(.*\)/, "");
    const cat = /formaci|trabajo|ingresos|experiencia|cursa/i.test(sec + b) ? "estudio" : "perfil";
    addMem(cat, title, b, tagsOf(b), "perfil.md");
  }
}
const ctx = rd("estado/contexto-activo.md");
for (const [sec, body] of Object.entries(sections(ctx))) {
  if (sec === "_" || /^Prioridades/.test(sec)) continue;
  const rows = body.split("\n").filter((l) => /^\|/.test(l) && !/^\|[-\s|]+\|?$/.test(l)).slice(1);
  const text = rows.length ? rows.map((r) => clean(r.split("|").slice(1, 3).join(": "))).join(" · ") : bullets(body).join(" · ");
  const cat = /facultad/i.test(sec) ? "estudio" : /cliente/i.test(sec) ? "personas" : "proyectos";
  addMem(cat, sec.replace(/\s*\(.*\)/, ""), text, tagsOf(sec + text), "estado/contexto-activo.md");
}
const PROJ_FILES = ls("proyectos").filter((f) => f.endsWith(".md"));
for (const f of PROJ_FILES) {
  const t = rd(`proyectos/${f}`);
  const firstLine = bullets(t.split(/^## /m)[0])[0] || clean((t.split("\n").find((l) => l.trim() && !l.startsWith("#") && !l.startsWith("*")) || ""));
  addMem("proyectos", h1(t), firstLine, tagsOf(t.slice(0, 600)), `proyectos/${f}`);
}
for (const f of ls("notas").filter((x) => x.endsWith(".md"))) {
  const t = rd(`notas/${f}`);
  const first = clean((t.split("\n").find((l) => l.trim() && !l.startsWith("#") && !l.startsWith("*") && !l.startsWith("|")) || ""));
  addMem("ideas", h1(t) || f, first, tagsOf(t.slice(0, 500), ["nota"]), `notas/${f}`);
}

/* ── Pendientes ── */
const pend = rd("estado/pendientes-consolidados.md");
const lineRe = /^- \[( |x)\] (\d{4}-\d{2}-\d{2}) · (alta|media|baja) · (.+?)(?: · vence: ([^·]+?))?(?: · fuente.*)?$/;
const items = pend.split("\n").map((l) => l.match(lineRe)).filter(Boolean).map((m) => ({ done: m[1] === "x", date: m[2], prio: m[3], text: clean(m[4]), due: (m[5] || "").trim() }));
const open = items.filter((i) => !i.done);
const rank = { alta: 0, media: 1, baja: 2 };
const topOpen = [...open].sort((a, b) => rank[a.prio] - rank[b.prio] || b.date.localeCompare(a.date)).slice(0, 5);
const recentDone = items.filter((i) => i.done).slice(-2);
const priorities = [...topOpen.map((i, k) => ({ id: `p${k}`, text: cut(i.text, 120), done: false })), ...recentDone.map((i, k) => ({ id: `pd${k}`, text: cut(i.text, 120), done: true }))];

const now = new Date();
const year = now.getFullYear();
const reminders = open.filter((i) => /^\d{1,2}\/\d{1,2}/.test(i.due)).map((i, k) => {
  const [d, m] = i.due.match(/^(\d{1,2})\/(\d{1,2})/).slice(1).map(Number);
  const hm = i.due.match(/(\d{1,2}):(\d{2})/);
  return { id: `r${k}`, text: cut(i.text, 120), when: `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}T${hm ? `${hm[1].padStart(2, "0")}:${hm[2]}` : "09:00"}:00-03:00` };
}).filter((r) => new Date(r.when) >= new Date(now.getTime() - 7 * 86400000)).sort((a, b) => a.when.localeCompare(b.when)).slice(0, 5);

/* ── Proyectos ── */
const ALIAS = { "agente-whatsapp": /jarvis por whatsapp|agente.?whatsapp/i, consultorio: /consultorio|supabase/i, "hiro-digital": /hiro|lote|prospecto/i, "hiro-video": /reel|tiktok/i, walletbot: /wallet/i, cv: /\bcv\b|postulaci|empleo/i, carniceria: /carnicer/i, portafolio: /portafolio/i, "wisar-overlays": /wisar|stream/i, "agente-investigador": /investigador/i, "app-comentarios": /comentarios/i, "tpi-alquiler-vehiculos": /tpi/i };
const BLOCK = /reactiv|bloque|ca[ií]d|no responde|pausado|sin enviar|sin responder|falta saber|a completar/i;
const projects = PROJ_FILES.map((f) => {
  const id = f.replace(/\.md$/, "");
  const t = rd(`proyectos/${f}`);
  const sec = sections(t);
  const alias = ALIAS[id];
  const linked = alias ? open.filter((i) => alias.test(i.text)) : [];
  const own = Object.entries(sec).filter(([k]) => /pendiente|a completar/i.test(k)).flatMap(([, v]) => bullets(v));
  const nextSteps = [...linked.map((i) => cut(i.text, 110)), ...own.map((x) => cut(x, 110))].slice(0, 4);
  const blockers = [...linked.filter((i) => BLOCK.test(i.text)).map((i) => cut(i.text, 110)), ...(/ca[ií]d|no responde|pausad/i.test(t.slice(0, 900)) ? ["Ver ficha: hay un bloqueo anotado"] : [])].slice(0, 2);
  const head = t.slice(0, 700);
  const status = /estado:?\*{0,2}\s*(cerrado|terminado)|cerrado\./i.test(head) || /terminado, sin pendientes/i.test(head) ? "completado" : blockers.length ? "bloqueado" : /pausad|sin novedades/i.test(head) ? "pausado" : "activo";
  const summary = (bullets(t.split(/^## /m)[0]).find((b) => !/^Carpeta|^Información|^Fuente/i.test(b)) || clean((t.split("\n").find((l) => l.trim() && !l.startsWith("#") && !l.startsWith("*")) || ""))).replace(/^Estado:\s*/i, "").replace(/^\d{1,2}\/\d{1,2}(, \d{1,2}:\d{2})?:\s*/, "");
  return { id, name: h1(t).replace(/\s*\(.*\)/, "").replace(/:.*$/, ""), status, summary: cut(summary, 150), nextSteps, blockers, updated: ymd(mtime(`proyectos/${f}`)) };
});

/* ── Timeline (chat WhatsApp con Jarvis) ── */
const timeline = [];
for (const f of ls("conversaciones").filter((x) => /^whatsapp-\d{4}-\d{2}-\d{2}\.md$/.test(x)).sort().slice(-6)) {
  const day = f.match(/(\d{4}-\d{2}-\d{2})/)[1];
  const t = rd(`conversaciones/${f}`);
  const parts = t.split(/\n(?=\*\*\d{1,2}:\d{2} (?:Ángel|Jarvis):\*\*)/);
  parts.forEach((p, k) => {
    const m = p.match(/^\*\*(\d{1,2}):(\d{2}) (Ángel|Jarvis):\*\*\s*([\s\S]*)/);
    if (!m) return;
    const text = cut(clean(m[4].replace(/^>\s?/gm, "")), 300);
    if (text) timeline.push({ id: `t${day}-${k}`, ts: `${day}T${m[1].padStart(2, "0")}:${m[2]}:00-03:00`, direction: m[3] === "Ángel" ? "in" : "out", text, tags: tagsOf(text).slice(0, 2) });
  });
}

/* ── Foco ── */
const prios = bullets(sections(ctx)[Object.keys(sections(ctx)).find((k) => /^Prioridades/.test(k)) || "_"] || "");
const focus = {
  title: topOpen[0] ? cut(topOpen[0].text, 90) : "Sin foco definido",
  summary: prios.length ? cut(prios.slice(0, 2).join(" · "), 240) : "Sin resumen todavía.",
  priorities,
};

const latest = [perfil, ctx, pend].length && Math.max(...["perfil.md", "agenda.md", "inbox.md", "estado/contexto-activo.md", "estado/pendientes-consolidados.md"].map((p) => mtime(p).getTime()));
const data = { meta: { owner: "Ángel", assistant: "Jarvis", lastSync: new Date().toISOString(), sourceUpdated: new Date(latest).toISOString(), schemaVersion: 1 }, focus, reminders, categories, memories, timeline, projects };
fs.writeFileSync(OUT, JSON.stringify(data, null, 2));
console.log(`OK → ${OUT}\n  recuerdos ${memories.length} · proyectos ${projects.length} · mensajes ${timeline.length} · pendientes abiertos ${open.length} · recordatorios ${reminders.length}`);

/* Copia cifrada para GitHub Pages (solo si hay contraseña en JARVIS_PASS o en .jarvis-pass) */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const passFile = path.join(root, ".jarvis-pass");
const pass = process.env.JARVIS_PASS || (fs.existsSync(passFile) ? fs.readFileSync(passFile, "utf8").trim() : "");
if (pass) {
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
  const key = crypto.pbkdf2Sync(pass, salt, 250000, 32, "sha256");
  const c = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([c.update(JSON.stringify(data), "utf8"), c.final(), c.getAuthTag()]);
  fs.writeFileSync(path.join(root, "public", "jarvis-memory.enc.json"), JSON.stringify({ v: 1, salt: salt.toString("base64"), iv: iv.toString("base64"), data: ct.toString("base64") }));
  console.log("  copia cifrada → public/jarvis-memory.enc.json");
}

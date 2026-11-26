"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Brain, ChevronLeft, ChevronRight, Cpu, FolderKanban, LayoutDashboard, MessageSquare, Plus, Search, X, type LucideIcon } from "lucide-react";
import { useJarvis } from "@/lib/useJarvis";
import type { JarvisData, Memory as MemoryT, ViewId } from "@/lib/types";
import { cx, relTime } from "@/lib/utils";
import Boot from "./Boot";
import { Home, Memory, Projects, Timeline } from "./Views";
import { Live } from "./ui";

const NAV: { id: ViewId; label: string; short: string; title: string; icon: LucideIcon }[] = [
  { id: "home", label: "Dashboard", short: "Inicio", title: "Dashboard", icon: LayoutDashboard },
  { id: "memory", label: "Mapa de memoria", short: "Memoria", title: "Mapa de memoria", icon: Brain },
  { id: "timeline", label: "Timeline", short: "Timeline", title: "Timeline de WhatsApp", icon: MessageSquare },
  { id: "projects", label: "Proyectos", short: "Proyectos", title: "Proyectos y objetivos", icon: FolderKanban },
];

const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} },
};

export default function Shell() {
  const { data: base, error, syncing, reload, locked, unlock } = useJarvis();
  const [booting, setBooting] = useState(true);
  const [view, setView] = useState<ViewId>("home");
  const [collapsed, setCollapsed] = useState(false);
  const [palette, setPalette] = useState(false);
  const [bell, setBell] = useState(false);
  const [composer, setComposer] = useState(false);
  const [memQuery, setMemQuery] = useState("");
  const [notes, setNotes] = useState<MemoryT[]>([]);

  useEffect(() => {
    try { if (sessionStorage.getItem("jarvis-booted")) setBooting(false); } catch {}
    setCollapsed(store.get("jarvis-collapsed") === "1");
    try { setNotes(JSON.parse(store.get("jarvis-local-notes") || "[]")); } catch {}
  }, []);
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  /* las notas locales se suman a la memoria que viene del JSON */
  const data = useMemo<JarvisData | null>(() => (base ? { ...base, memories: [...notes, ...base.memories] } : null), [base, notes]);

  const finishBoot = useCallback(() => { try { sessionStorage.setItem("jarvis-booted", "1"); } catch {} setBooting(false); }, []);
  const go = (v: ViewId, q = "") => { setMemQuery(q); setView(v); setPalette(false); setBell(false); };
  const addNote = (title: string, content: string) => {
    const n: MemoryT = { id: `local-${Date.now()}`, category: "ideas", title, content, tags: ["local"], updated: new Date().toISOString().slice(0, 10) };
    const next = [n, ...notes];
    setNotes(next); store.set("jarvis-local-notes", JSON.stringify(next));
    setComposer(false); go("memory");
  };
  const title = NAV.find((n) => n.id === view)?.title ?? "";
  const owner = data?.meta.owner ?? "Ángel";

  return (
    <>
      <AnimatePresence>{booting && <Boot key="boot" onDone={finishBoot} />}</AnimatePresence>
      {!booting && locked && <Lock error={error} onUnlock={unlock} />}
      {!booting && !locked && (
        <div className="flex min-h-screen">
          {/* Sidebar */}
          <motion.aside animate={{ width: collapsed ? 80 : 256 }} transition={{ duration: 0.22, ease: "easeOut" }} className="sticky top-0 z-30 hidden h-screen shrink-0 flex-col bg-side p-4 md:flex">
            <button onClick={() => { const c = !collapsed; setCollapsed(c); store.set("jarvis-collapsed", c ? "1" : "0"); }} aria-label={collapsed ? "Expandir menú" : "Colapsar menú"}
              className="absolute -right-3 top-9 z-40 flex h-6 w-6 items-center justify-center rounded-full bg-white text-black shadow-md transition hover:scale-110">
              {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
            </button>
            <div className="flex h-10 items-center gap-3 overflow-hidden px-1">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-white"><Cpu className="h-5 w-5" /></span>
              <AnimatePresence initial={false}>{!collapsed && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="text-lg font-semibold tracking-tight text-white">Jarvis</motion.span>}</AnimatePresence>
            </div>

            <motion.button whileTap={{ scale: 0.97 }} onClick={() => setComposer(true)} title="Nuevo recuerdo"
              className={cx("mt-8 flex h-12 items-center overflow-hidden rounded-full bg-white text-sm font-semibold text-black transition hover:bg-stone-100", collapsed ? "w-12 self-center justify-center" : "gap-3 pl-1.5 pr-5")}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-white"><Plus className="h-5 w-5" strokeWidth={2.5} /></span>
              {!collapsed && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="whitespace-nowrap">Nuevo recuerdo</motion.span>}
            </motion.button>

            <nav className="mt-8 space-y-2">
              {NAV.map((n) => (
                <button key={n.id} onClick={() => go(n.id)} title={n.label} className={cx("relative flex h-12 w-full items-center gap-3 rounded-full px-3.5 text-sm font-medium transition-colors", view === n.id ? "text-accent" : "text-white/60 hover:text-white", collapsed && "justify-center px-0")}>
                  {view === n.id && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-white" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                  <n.icon className="relative h-5 w-5 shrink-0" />
                  {!collapsed && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative whitespace-nowrap">{n.label}</motion.span>}
                </button>
              ))}
            </nav>

            <div className={cx("mt-auto flex items-center gap-2 overflow-hidden px-2 text-xs text-white/50", collapsed && "justify-center px-0")}>
              <Live />{!collapsed && <span className="whitespace-nowrap">Sync {base ? relTime(base.meta.lastSync) : "…"}</span>}
            </div>
          </motion.aside>

          <main className="min-w-0 flex-1 px-4 pb-28 pt-4 md:px-8 md:pb-10 md:pt-6">
            <div className="mx-auto max-w-[1400px]">
              {/* Header */}
              <header className="mb-6 flex items-center justify-between gap-3">
                <h1 className="truncate text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
                <div className="flex items-center gap-2 md:gap-3">
                  <button onClick={() => setPalette(true)} className="hidden h-10 w-64 items-center gap-2 rounded-full bg-white/80 px-4 text-sm text-stone-400 transition hover:bg-white lg:flex">
                    <Search className="h-4 w-4" /><span className="flex-1 text-left">Buscar en la memoria…</span><kbd className="rounded-md bg-black/5 px-1.5 py-0.5 text-[10px] text-stone-500">Ctrl K</kbd>
                  </button>
                  <button onClick={() => setPalette(true)} aria-label="Buscar" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/80 lg:hidden"><Search className="h-4 w-4" /></button>
                  <div className="relative">
                    <button onClick={() => setBell((b) => !b)} aria-label="Notificaciones" className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/80 transition hover:bg-white">
                      <Bell className="h-4 w-4" />{!!data?.reminders.length && <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-accent" />}
                    </button>
                    <AnimatePresence>
                      {bell && data && (
                        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.12 }} className="card absolute right-0 top-12 z-50 w-72 !bg-white p-4">
                          <p className="label mb-2">Recordatorios</p>
                          {data.reminders.length ? data.reminders.map((r) => <p key={r.id} className="border-t border-black/5 py-2 text-sm first:border-0">{r.text}<span className="block text-[11px] text-accent">{new Date(r.when).toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short" })}</span></p>) : <p className="text-sm text-stone-500">Sin recordatorios.</p>}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  <div className="flex h-10 items-center gap-2 rounded-full bg-white/80 pl-1 pr-1 sm:pr-4">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-semibold text-white">{owner.slice(0, 1)}</span>
                    <span className="hidden leading-tight sm:block"><span className="block text-xs font-semibold">{owner}</span><span className="block text-[10px] text-stone-500">Estudiante de informática</span></span>
                  </div>
                </div>
              </header>

              {error && !data && <p className="text-sm text-rose-700">No pude leer jarvis-memory.json ({error}).</p>}
              {!data && !error && <p className="label animate-pulse">Cargando memoria…</p>}
              {data && (
                <AnimatePresence mode="wait">
                  <motion.div key={view + memQuery} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }}>
                    {view === "home" && <Home data={data} syncing={syncing} reload={reload} go={(v) => go(v)} onNew={() => setComposer(true)} />}
                    {view === "memory" && <Memory data={data} initialQuery={memQuery} />}
                    {view === "timeline" && <Timeline data={data} />}
                    {view === "projects" && <Projects data={data} />}
                  </motion.div>
                </AnimatePresence>
              )}
            </div>
          </main>

          {/* Barra inferior (celular) */}
          <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 items-center bg-side px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 md:hidden">
            {NAV.slice(0, 2).map((n) => <MobileTab key={n.id} n={n} on={view === n.id} go={go} />)}
            <button onClick={() => setComposer(true)} aria-label="Nuevo recuerdo" className="mx-auto -mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white shadow-lg"><Plus className="h-6 w-6" strokeWidth={2.5} /></button>
            {NAV.slice(2).map((n) => <MobileTab key={n.id} n={n} on={view === n.id} go={go} />)}
          </nav>
        </div>
      )}
      <AnimatePresence>{palette && data && <Spotlight data={data} onClose={() => setPalette(false)} go={go} />}</AnimatePresence>
      <AnimatePresence>{composer && <Composer onClose={() => setComposer(false)} onSave={addNote} />}</AnimatePresence>
    </>
  );
}

function Lock({ error, onUnlock }: { error: string | null; onUnlock: (p: string) => void }) {
  const [p, setP] = useState("");
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <motion.form initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} onSubmit={(e) => { e.preventDefault(); if (p) onUnlock(p); }} className="card w-full max-w-sm p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-white"><Cpu className="h-6 w-6" /></span>
        <h1 className="mt-4 text-xl font-bold">Jarvis</h1>
        <p className="mt-1 text-sm text-stone-500">Ingresá la contraseña para ver tu memoria.</p>
        <input autoFocus type="password" value={p} onChange={(e) => setP(e.target.value)} placeholder="Contraseña" className="mt-6 h-11 w-full rounded-full bg-white px-5 text-center text-sm outline-none focus:ring-2 focus:ring-accent/30" />
        {error && <p className="mt-2 text-xs text-rose-700">{error}</p>}
        <button type="submit" disabled={!p} className="mt-4 h-11 w-full rounded-full bg-accent text-sm font-semibold text-white transition disabled:opacity-40">Abrir memoria</button>
      </motion.form>
    </div>
  );
}

function MobileTab({ n, on, go }: { n: (typeof NAV)[number]; on: boolean; go: (v: ViewId) => void }) {
  return (
    <button onClick={() => go(n.id)} className={cx("flex flex-col items-center gap-1 py-1.5 text-[10px] font-medium", on ? "text-accent" : "text-white/55")}>
      <n.icon className="h-5 w-5" />{n.short}
    </button>
  );
}

/* ───────── Nuevo recuerdo (se guarda solo en este navegador) ───────── */
function Composer({ onClose, onSave }: { onClose: () => void; onSave: (t: string, c: string) => void }) {
  const [t, setT] = useState("");
  const [c, setC] = useState("");
  return (
    <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/40 p-4 backdrop-blur-sm sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
      <motion.form onMouseDown={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); if (t.trim() && c.trim()) onSave(t.trim(), c.trim()); }}
        initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.18 }} className="w-full max-w-md rounded-2xl bg-[#F6F1EE] p-6 shadow-2xl">
        <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Nuevo recuerdo</h2><button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full p-1 text-stone-500 hover:bg-black/5"><X className="h-4 w-4" /></button></div>
        <input autoFocus value={t} onChange={(e) => setT(e.target.value)} placeholder="Título" className="mt-4 h-11 w-full rounded-xl bg-white px-4 text-sm outline-none focus:ring-2 focus:ring-accent/30" />
        <textarea value={c} onChange={(e) => setC(e.target.value)} placeholder="¿Qué querés recordar?" rows={4} className="mt-3 w-full resize-none rounded-xl bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-accent/30" />
        <p className="mt-2 text-[11px] text-stone-500">Se guarda solo en este navegador; Jarvis no la ve.</p>
        <button type="submit" disabled={!t.trim() || !c.trim()} className="mt-4 h-11 w-full rounded-full bg-accent text-sm font-semibold text-white transition disabled:opacity-40">Guardar recuerdo</button>
      </motion.form>
    </motion.div>
  );
}

/* ───────── Buscador Ctrl+K ───────── */
type Hit = { key: string; kind: string; title: string; sub: string; view: ViewId; hay: string };

function Spotlight({ data, onClose, go }: { data: JarvisData; onClose: () => void; go: (v: ViewId, q?: string) => void }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);

  const hits = useMemo<Hit[]>(() => {
    const all: Hit[] = [
      ...data.memories.map((m) => ({ key: m.id, kind: "Memoria", title: m.title, sub: m.content, view: "memory" as ViewId, hay: m.title + m.content + m.tags.join(" ") })),
      ...data.projects.map((p) => ({ key: p.id, kind: "Proyecto", title: p.name, sub: p.summary, view: "projects" as ViewId, hay: p.name + p.summary + p.nextSteps.join(" ") + p.blockers.join(" ") })),
      ...data.timeline.map((t) => ({ key: t.id, kind: "Chat", title: t.text, sub: t.ts.slice(0, 10), view: "timeline" as ViewId, hay: t.text + (t.tags ?? []).join(" ") })),
      ...data.reminders.map((r) => ({ key: r.id, kind: "Recordatorio", title: r.text, sub: r.when.slice(0, 10), view: "home" as ViewId, hay: r.text })),
    ];
    const n = q.trim().toLowerCase();
    return (n ? all.filter((h) => h.hay.toLowerCase().includes(n)) : all.slice(0, 6)).slice(0, 8);
  }, [q, data]);

  useEffect(() => setSel(0), [q]);
  const pick = (h?: Hit) => h && go(h.view, h.view === "memory" ? h.title : "");

  return (
    <motion.div className="fixed inset-0 z-[90] flex items-start justify-center bg-black/40 px-4 pt-[12vh] backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} onMouseDown={onClose}>
      <motion.div onMouseDown={(e) => e.stopPropagation()} initial={{ opacity: 0, y: -12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.98 }} transition={{ duration: 0.16 }} className="w-full max-w-xl overflow-hidden rounded-2xl bg-[#F6F1EE] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-black/5 px-4">
          <Search className="h-4 w-4 text-accent" />
          <input ref={ref} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar en la memoria…" className="h-14 flex-1 bg-transparent text-sm outline-none placeholder:text-stone-400"
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
              if (e.key === "Enter") pick(hits[sel]);
            }} />
          <kbd className="rounded-md bg-black/5 px-1.5 py-0.5 text-[10px] text-stone-500">ESC</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-auto p-2">
          {hits.map((h, i) => (
            <li key={h.key}>
              <button onMouseEnter={() => setSel(i)} onClick={() => pick(h)} className={cx("flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left", i === sel && "bg-white")}>
                <span className="mt-0.5 w-24 shrink-0 text-[10px] font-semibold uppercase tracking-wide text-accent">{h.kind}</span>
                <span className="min-w-0"><span className="block truncate text-sm">{h.title}</span><span className="block truncate text-xs text-stone-500">{h.sub}</span></span>
              </button>
            </li>
          ))}
          {!hits.length && <li className="px-3 py-6 text-center text-sm text-stone-500">Nada coincide con “{q}”.</li>}
        </ul>
      </motion.div>
    </motion.div>
  );
}

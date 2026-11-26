"use client";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, ArrowRight, Brain, FolderKanban, MessageSquare, RefreshCw, StickyNote, TrendingUp, Plus, ListChecks } from "lucide-react";
import type { JarvisData } from "@/lib/types";
import { cx, dayKey, dayLabel, relTime, timeOf } from "@/lib/utils";
import { Badge, Card, Check, Gauge, ICON_BG, ICONS, Pill, Ring, STATUS, Tag, container, item, type Tone } from "./ui";

/* ───────── helpers ───────── */
const DAY = 864e5;
const localKey = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const asTime = (iso: string) => new Date(iso.length <= 10 ? iso + "T12:00:00" : iso).getTime();

function useChecks() {
  const [m, setM] = useState<Record<string, boolean>>({});
  useEffect(() => { try { setM(JSON.parse(localStorage.getItem("jarvis-checks") || "{}")); } catch {} }, []);
  const toggle = (key: string, cur: boolean) => {
    const n = { ...m, [key]: !cur };
    setM(n);
    try { localStorage.setItem("jarvis-checks", JSON.stringify(n)); } catch {}
  };
  return { m, toggle };
}

type Task = { key: string; text: string; done: boolean; check: boolean; badge: { tone: Tone; label: string }; meta?: string };

/* ───────── Dashboard ───────── */
export function Home({ data, syncing, reload, go, onNew }: { data: JarvisData; syncing: boolean; reload: () => void; go: (v: "memory" | "timeline" | "projects") => void; onNew: () => void }) {
  const [days, setDays] = useState(30);
  const [filter, setFilter] = useState<"all" | "activo" | "bloqueado" | "completado">("all");
  const [tab, setTab] = useState<"todas" | "importantes" | "notas" | "whatsapp">("todas");
  const { m, toggle } = useChecks();
  const now = Date.now();
  const since = now - days * DAY;

  /* KPIs */
  const prio = data.focus.priorities;
  const prioDone = prio.filter((p) => m["t:" + p.text] ?? p.done).length;
  const newMem = data.memories.filter((x) => asTime(x.updated) >= since).length;
  const newMsg = data.timeline.filter((t) => asTime(t.ts) >= since).length;
  const activos = data.projects.filter((p) => p.status === "activo");
  const touched = data.projects.filter((p) => asTime(p.updated) >= since).length;
  const kpis = [
    { label: "Recuerdos indexados", value: data.memories.length, icon: Brain, tone: "lilac", trend: newMem ? `+${newMem} en ${days} días` : `Sin cambios en ${days} días`, up: newMem > 0 },
    { label: "Proyectos activos", value: activos.length, icon: FolderKanban, tone: "orange", trend: `${touched} con novedades en ${days} días`, up: touched > 0 },
    { label: "Tareas completadas", value: `${prioDone}/${prio.length}`, icon: ListChecks, tone: "blue", trend: `${prio.length - prioDone} pendientes hoy`, up: prioDone > 0 },
    { label: "Mensajes de WhatsApp", value: data.timeline.length, icon: MessageSquare, tone: "yellow", trend: newMsg ? `+${newMsg} en ${days} días` : `Sin mensajes en ${days} días`, up: newMsg > 0 },
  ] as const;

  /* tabla de proyectos */
  const rows = data.projects.filter((p) => filter === "all" || p.status === filter).slice(0, 7);
  const count = (s: string) => data.projects.filter((p) => p.status === s).length;

  /* gauge */
  const completedProj = count("completado");
  const total = prio.length + data.projects.length;
  const pct = total ? Math.round(((prioDone + completedProj) / total) * 100) : 0;

  /* tareas */
  const prioTasks: Task[] = prio.map((p) => { const key = "t:" + p.text; const done = m[key] ?? p.done; return { key, text: p.text, done, check: true, badge: done ? { tone: "mint", label: "Completado" } : { tone: "yellow", label: "Pendiente" } }; });
  const remTasks: Task[] = data.reminders.map((r) => {
    const key = "r:" + r.text; const done = m[key] ?? false;
    const urgent = new Date(r.when).getTime() - now < 48 * 36e5;
    return { key, text: r.text, done, check: true, badge: done ? { tone: "mint", label: "Completado" } : urgent ? { tone: "coral", label: "Urgente" } : { tone: "yellow", label: "Pendiente" }, meta: new Date(r.when).toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short" }) };
  });
  const noteTasks: Task[] = [...data.memories].filter((x) => x.category === "ideas").sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 8).map((x) => ({ key: "n:" + x.id, text: x.title, done: false, check: false, badge: { tone: "lilac", label: "Nota" }, meta: x.updated }));
  const waTasks: Task[] = [...data.timeline].filter((t) => t.direction === "in").sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, 8).map((t) => ({ key: "w:" + t.id, text: t.text, done: false, check: false, badge: { tone: "blue", label: relTime(t.ts) } }));
  const lists = { todas: [...remTasks, ...prioTasks], importantes: prioTasks, notas: noteTasks, whatsapp: waTasks };
  const tasks = lists[tab];

  /* actividad semanal */
  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now - (6 - i) * DAY); const k = localKey(d);
    const n = data.timeline.filter((t) => dayKey(t.ts) === k).length + data.memories.filter((x) => x.updated === k).length + data.projects.filter((p) => p.updated === k).length;
    return { k, n, label: d.toLocaleDateString("es-AR", { weekday: "short" }).replace(".", ""), today: i === 6 };
  }), [data, now]);
  const weekTotal = week.reduce((s, d) => s + d.n, 0);

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Fila 1 · Overview */}
      <section className="space-y-4">
        <motion.div variants={item} className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Overview</h2>
          <div className="flex items-center gap-2">
            <motion.button whileTap={{ scale: 0.95 }} onClick={reload} className="flex h-10 items-center gap-2 rounded-full bg-white/70 px-4 text-xs font-medium text-stone-700 hover:bg-white">
              <RefreshCw className={cx("h-3.5 w-3.5 text-accent", syncing && "animate-spin")} /> <span className="hidden sm:inline">Sincronizar memoria</span><span className="sm:hidden">Sincronizar</span>
            </motion.button>
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Período" className="h-10 cursor-pointer rounded-full border-0 bg-white/70 px-4 text-xs font-medium text-stone-700 outline-none hover:bg-white">
              {[7, 30, 90].map((d) => <option key={d} value={d}>Últimos {d} días</option>)}
            </select>
          </div>
        </motion.div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {kpis.map((k) => (
            <Card key={k.label} className="!p-4 sm:!p-6">
              <span className={cx("flex h-10 w-10 items-center justify-center rounded-full", ICON_BG[k.tone])}><k.icon className="h-5 w-5" /></span>
              <p className="mt-4 text-xs text-stone-500">{k.label}</p>
              <p className="mt-1 text-3xl font-bold tracking-tight">{k.value}</p>
              <p className={cx("mt-2 flex items-center gap-1 text-[11px]", k.up ? "text-emerald-700" : "text-stone-400")}>{k.up && <TrendingUp className="h-3 w-3 shrink-0" />}<span className="leading-tight">{k.trend}</span></p>
            </Card>
          ))}
        </div>
      </section>

      {/* Fila 2 · Proyectos + Progreso general */}
      <section className="grid gap-6 lg:grid-cols-[minmax(0,13fr)_minmax(0,7fr)]">
        <Card hover={false}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Resumen de proyectos</h2>
            <div className="flex flex-wrap gap-2">
              {([["all", "Todos"], ["activo", "Activos"], ["bloqueado", "Bloqueados"], ["completado", "Completados"]] as const).map(([k, l]) => <Pill key={k} active={filter === k} onClick={() => setFilter(k)}>{l}</Pill>)}
            </div>
          </div>
          <div className="mt-4 overflow-hidden">
            <div className="hidden gap-3 px-2 pb-2 text-[11px] uppercase tracking-wide text-stone-400 md:grid md:grid-cols-[minmax(0,1fr)_104px_56px] xl:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_88px_104px_56px]"><span>Nombre</span><span className="hidden xl:block">Contexto</span><span className="hidden xl:block">Actualizado</span><span>Estado</span><span>Progreso</span></div>
            <motion.ul key={filter} variants={container} initial="hidden" animate="show" className="divide-y divide-black/5">
              {rows.map((p) => {
                const st = STATUS[p.status];
                const prog = p.progress ?? (p.status === "completado" ? 100 : undefined);
                return (
                  <motion.li key={p.id} variants={item} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-white/60 md:grid-cols-[minmax(0,1fr)_104px_56px] xl:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_88px_104px_56px]">
                    <div className="min-w-0"><p className="truncate text-sm font-medium">{p.name}</p><p className="truncate text-xs text-stone-500 xl:hidden">{p.summary}</p></div>
                    <p className="hidden truncate text-xs text-stone-500 xl:block">{p.summary}</p>
                    <p className="hidden text-xs text-stone-500 xl:block">{relTime(p.updated + "T12:00:00")}</p>
                    <div className="hidden md:block"><Badge tone={st.tone}>{st.label}</Badge></div>
                    <div className="flex items-center justify-end gap-2"><span className="md:hidden"><Badge tone={st.tone}>{st.label}</Badge></span><span className="hidden md:block"><Ring value={prog} /></span></div>
                  </motion.li>
                );
              })}
              {!rows.length && <li className="py-6 text-center text-sm text-stone-500">No hay proyectos con ese estado.</li>}
            </motion.ul>
          </div>
          <button onClick={() => go("projects")} className="mt-3 flex items-center gap-1 text-xs font-medium text-accent hover:underline">Ver todos los proyectos <ArrowRight className="h-3.5 w-3.5" /></button>
        </Card>

        <Card hover={false}>
          <h2 className="text-lg font-semibold">Progreso general</h2>
          <div className="mt-6"><Gauge pct={pct} label="Completado" /></div>
          <div className="mt-6 grid grid-cols-4 gap-2 text-center">
            {[["Hechos", completedProj, "bg-emerald-200"], ["Activos", activos.length, "bg-amber-200"], ["En pausa", count("pausado"), "bg-stone-300"], ["Bloqueados", count("bloqueado"), "bg-rose-200"]].map(([l, n, c]) => (
              <div key={l as string} className="rounded-xl bg-white/60 py-3"><span className={cx("mx-auto mb-1 block h-1.5 w-6 rounded-full", c as string)} /><p className="text-xl font-bold">{n}</p><p className="text-[10px] text-stone-500">{l}</p></div>
            ))}
          </div>
          <p className="mt-4 text-center text-[11px] text-stone-400">Cuenta prioridades de hoy y proyectos completados</p>
        </Card>
      </section>

      {/* Fila 3 · Tareas + Actividad */}
      <section className="grid gap-6 lg:grid-cols-[minmax(0,13fr)_minmax(0,7fr)]">
        <Card hover={false}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Tareas y recordatorios de hoy</h2>
            <button onClick={onNew} aria-label="Agregar nota" className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-white transition hover:scale-105"><Plus className="h-4 w-4" /></button>
          </div>
          <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1">
            {([["todas", "Todas"], ["importantes", "Importantes"], ["notas", "Notas"], ["whatsapp", "WhatsApp"]] as const).map(([k, l]) => <Pill key={k} active={tab === k} onClick={() => setTab(k)} count={lists[k].length}>{l}</Pill>)}
          </div>
          <motion.ul key={tab} variants={container} initial="hidden" animate="show" className="mt-3 max-h-[360px] divide-y divide-black/5 overflow-y-auto pr-1">
            {tasks.map((t) => (
              <motion.li key={t.key} variants={item} className="flex items-center gap-3 py-3">
                {t.check ? <Check checked={t.done} onChange={() => toggle(t.key, t.done)} label={t.text} /> : <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/5 text-stone-400"><StickyNote className="h-3 w-3" /></span>}
                <div className="min-w-0 flex-1"><p className={cx("line-clamp-2 text-sm", t.done && "text-stone-400 line-through")}>{t.text}</p>{t.meta && <p className="text-[11px] capitalize text-stone-400">{t.meta}</p>}</div>
                <Badge tone={t.badge.tone}>{t.badge.label}</Badge>
              </motion.li>
            ))}
            {!tasks.length && <li className="py-8 text-center text-sm text-stone-500">Nada por acá todavía.</li>}
          </motion.ul>
        </Card>

        <Card hover={false}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Actividad semanal</h2>
            <span className="text-xs text-stone-500">{weekTotal} movimientos</span>
          </div>
          <div className="mt-6 flex h-[232px] items-end justify-between gap-2">
            {week.map((d, i) => {
              const bubbles = Math.min(d.n, 5);
              return (
                <div key={d.k} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex min-h-[184px] flex-col-reverse items-center justify-start gap-1.5">
                    {Array.from({ length: bubbles }, (_, b) => {
                      const top = b === bubbles - 1;
                      return (
                        <motion.span key={b} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3 + i * 0.05 + b * 0.04, type: "spring", stiffness: 500, damping: 26 }}
                          className={cx("flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-semibold", top ? (d.today ? "bg-accent text-white" : "bg-ink text-white") : "border-2 border-stone-300/80")}>
                          {top ? d.n : ""}
                        </motion.span>
                      );
                    })}
                    {!bubbles && <span className="h-2 w-2 rounded-full bg-stone-300" />}
                  </div>
                  <span className={cx("text-[11px] capitalize", d.today ? "font-semibold text-accent" : "text-stone-500")}>{d.label}</span>
                </div>
              );
            })}
          </div>
        </Card>
      </section>
    </motion.div>
  );
}

/* ───────── Mapa de Memoria ───────── */
export function Memory({ data, initialQuery = "" }: { data: JarvisData; initialQuery?: string }) {
  const [cat, setCat] = useState("all");
  const [tag, setTag] = useState<string | null>(null);
  const [q, setQ] = useState(initialQuery);
  const allTags = useMemo(() => [...new Set(data.memories.flatMap((m) => m.tags))].sort(), [data]);
  const list = data.memories
    .filter((m) => (cat === "all" || m.category === cat) && (!tag || m.tags.includes(tag)))
    .filter((m) => !q || (m.title + m.content + m.tags.join(" ")).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.updated.localeCompare(a.updated));
  return (
    <div>
      <p className="text-sm text-stone-600">Lo que Jarvis sabe de vos, organizado en cápsulas.</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Pill active={cat === "all"} onClick={() => setCat("all")} count={data.memories.length}>Todo</Pill>
        {data.categories.map((c) => <Pill key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</Pill>)}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {allTags.map((t) => <button key={t} onClick={() => setTag(tag === t ? null : t)} className={cx("rounded-full px-2.5 py-1 text-[11px] transition", tag === t ? "bg-accent text-white" : "bg-white/60 text-stone-600 hover:bg-white")}>#{t}</button>)}
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar recuerdos…" className="mt-4 h-10 w-full max-w-sm rounded-full bg-white/70 px-4 text-sm outline-none placeholder:text-stone-400 focus:bg-white focus:ring-2 focus:ring-accent/30" />
      <motion.div key={cat + tag + q} variants={container} initial="hidden" animate="show" className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((m) => {
          const c = data.categories.find((x) => x.id === m.category);
          const I = ICONS[c?.icon ?? "brain"] ?? ICONS.brain;
          return (
            <Card key={m.id} className="!p-5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[11px] text-stone-500"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent/10 text-accent"><I className="h-3.5 w-3.5" /></span>{c?.label}</span>
                <span className="text-[11px] text-stone-400">{m.updated}</span>
              </div>
              <p className="mt-3 font-semibold">{m.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-stone-600">{m.content}</p>
              <div className="mt-3 flex flex-wrap gap-1">{m.tags.map((t) => <Tag key={t}>{t}</Tag>)}</div>
            </Card>
          );
        })}
        {!list.length && <p className="text-sm text-stone-500">Sin resultados.</p>}
      </motion.div>
    </div>
  );
}

/* ───────── Timeline ───────── */
export function Timeline({ data }: { data: JarvisData }) {
  const groups = useMemo(() => {
    const m = new Map<string, typeof data.timeline>();
    [...data.timeline].sort((a, b) => b.ts.localeCompare(a.ts)).forEach((t) => { const k = dayKey(t.ts); m.set(k, [...(m.get(k) ?? []), t]); });
    return [...m.entries()];
  }, [data]);
  return (
    <div>
      <p className="text-sm text-stone-600">Lo que le fuiste contando y pidiendo a Jarvis, día por día.</p>
      <motion.div variants={container} initial="hidden" animate="show" className="mt-6 space-y-8">
        {groups.map(([k, items]) => (
          <section key={k}>
            <p className="mb-3 text-sm font-semibold capitalize text-accent">{dayLabel(k)}</p>
            <div className="space-y-3 border-l-2 border-black/5 pl-4">
              {items.map((t) => (
                <Card key={t.id} className="!p-4">
                  <div className="flex items-center justify-between text-[11px]">
                    <Badge tone={t.direction === "in" ? "blue" : "lilac"}>{t.direction === "in" ? "Vos" : "Jarvis"}</Badge>
                    <span className="text-stone-400">{timeOf(t.ts)}</span>
                  </div>
                  <p className="mt-2 text-sm">{t.text}</p>
                  {t.tags && <div className="mt-2 flex gap-1">{t.tags.map((x) => <Tag key={x}>{x}</Tag>)}</div>}
                </Card>
              ))}
            </div>
          </section>
        ))}
      </motion.div>
    </div>
  );
}

/* ───────── Proyectos ───────── */
export function Projects({ data }: { data: JarvisData }) {
  return (
    <div>
      <p className="text-sm text-stone-600">Estado, próximos pasos y bloqueos de cada proyecto.</p>
      <motion.div variants={container} initial="hidden" animate="show" className="mt-6 grid gap-4 lg:grid-cols-2">
        {data.projects.map((p) => {
          const st = STATUS[p.status];
          return (
            <Card key={p.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><p className="text-lg font-semibold">{p.name}</p><p className="text-sm text-stone-500">{p.summary}</p></div>
                <Badge tone={st.tone}>{st.label}</Badge>
              </div>
              {p.progress != null && (
                <div className="mt-4 flex items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/5"><motion.div className="h-full rounded-full bg-accent" initial={{ width: 0 }} animate={{ width: `${p.progress}%` }} transition={{ duration: 0.7, delay: 0.2, ease: "easeOut" }} /></div>
                  <span className="text-xs font-semibold text-accent">{p.progress}%</span>
                </div>
              )}
              {!!p.nextSteps.length && <ul className="mt-4 space-y-2 text-sm">{p.nextSteps.map((s) => <li key={s} className="flex gap-2"><ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-accent" />{s}</li>)}</ul>}
              {!!p.blockers.length && <ul className="mt-3 space-y-1 text-sm text-rose-700">{p.blockers.map((s) => <li key={s} className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{s}</li>)}</ul>}
              <p className="mt-4 text-[11px] text-stone-400">Actualizado {p.updated}</p>
            </Card>
          );
        })}
      </motion.div>
    </div>
  );
}

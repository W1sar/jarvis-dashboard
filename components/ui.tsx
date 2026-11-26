"use client";
import { motion } from "framer-motion";
import { Brain, Check as CheckIcon, Lightbulb, BookOpen, Rocket, User, Users, type LucideIcon } from "lucide-react";
import { cx } from "@/lib/utils";

export const ICONS: Record<string, LucideIcon> = { user: User, rocket: Rocket, book: BookOpen, lightbulb: Lightbulb, users: Users, brain: Brain };

export const container = { hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.03 } } };
export const item = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const } } };

export function Card({ className, children, hover = true }: { className?: string; children: React.ReactNode; hover?: boolean }) {
  return (
    <motion.div variants={item} whileHover={hover ? { y: -2 } : undefined} transition={{ type: "spring", stiffness: 500, damping: 30 }} className={cx("card p-6", hover && "card-hover", className)}>
      {children}
    </motion.div>
  );
}

export type Tone = "mint" | "yellow" | "coral" | "lilac" | "blue" | "gray";
const TONES: Record<Tone, string> = {
  mint: "bg-emerald-100 text-emerald-800", yellow: "bg-amber-100 text-amber-800", coral: "bg-rose-100 text-rose-700",
  lilac: "bg-violet-100 text-violet-800", blue: "bg-sky-100 text-sky-800", gray: "bg-stone-200/80 text-stone-600",
};
export const Badge = ({ tone, children }: { tone: Tone; children: React.ReactNode }) => (
  <span className={cx("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium", TONES[tone])}>{children}</span>
);
export const STATUS: Record<string, { tone: Tone; label: string }> = {
  activo: { tone: "yellow", label: "En curso" }, pausado: { tone: "gray", label: "En pausa" },
  bloqueado: { tone: "coral", label: "Bloqueado" }, completado: { tone: "mint", label: "Completado" },
};
export const ICON_BG: Record<string, string> = { lilac: "bg-violet-200 text-violet-700", orange: "bg-orange-200 text-orange-700", blue: "bg-sky-200 text-sky-700", yellow: "bg-amber-200 text-amber-700" };

export const Tag = ({ children }: { children: React.ReactNode }) => (
  <span className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] text-stone-600">#{children}</span>
);
export const Live = () => <span className="inline-block h-2 w-2 animate-pulseDot rounded-full bg-accent" />;

export function Pill({ active, onClick, children, count }: { active?: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <motion.button whileTap={{ scale: 0.94 }} onClick={onClick} className={cx("flex h-8 items-center gap-2 whitespace-nowrap rounded-full px-4 text-xs font-medium transition-colors", active ? "bg-ink text-white" : "bg-white/70 text-stone-600 hover:bg-white")}>
      {children}
      {count != null && <span className={cx("rounded-full px-1.5 text-[10px]", active ? "bg-accent text-white" : "bg-black/5")}>{count}</span>}
    </motion.button>
  );
}

export function Check({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <motion.button type="button" role="checkbox" aria-checked={checked} aria-label={label} whileTap={{ scale: 0.8 }} onClick={onChange}
      className={cx("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors", checked ? "border-accent bg-accent text-white" : "border-stone-300 bg-white/70 hover:border-accent")}>
      {checked && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 20 }}><CheckIcon className="h-3.5 w-3.5" strokeWidth={3} /></motion.span>}
    </motion.button>
  );
}

export function Ring({ value, size = 40 }: { value?: number; size?: number }) {
  const r = (size - 6) / 2, c = 2 * Math.PI * r, mid = size / 2;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={mid} cy={mid} r={r} fill="none" stroke="rgba(0,0,0,.08)" strokeWidth="4" strokeDasharray={value == null ? "3 4" : undefined} />
        {value != null && <motion.circle cx={mid} cy={mid} r={r} fill="none" stroke="rgb(230 95 43)" strokeWidth="4" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - value / 100) }} transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }} />}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold">{value != null ? `${value}%` : "—"}</span>
    </div>
  );
}

/** Semicírculo en 3 segmentos (verde, amarillo, naranja) que se llena hasta `pct`. */
export function Gauge({ pct, label }: { pct: number; label: string }) {
  const R = 80, cx0 = 100, cy0 = 100;
  const pt = (t: number) => { const a = Math.PI * (1 - t); return [cx0 + R * Math.cos(a), cy0 - R * Math.sin(a)]; };
  const arc = (t0: number, t1: number) => { const [x0, y0] = pt(t0), [x1, y1] = pt(t1); return `M ${x0} ${y0} A ${R} ${R} 0 0 1 ${x1} ${y1}`; };
  const segs = [[0, 1 / 3, "#7ccfa0"], [1 / 3, 2 / 3, "#f2c94c"], [2 / 3, 1, "#E65F2B"]] as const;
  const gap = 0.014;
  return (
    <div className="relative mx-auto w-full max-w-[280px]">
      <svg viewBox="0 0 200 112" className="w-full">
        {segs.map(([a, b], i) => <path key={"t" + i} d={arc(a + gap, b - gap)} fill="none" stroke="rgba(0,0,0,.07)" strokeWidth="16" strokeLinecap="round" />)}
        {segs.map(([a, b, col], i) => {
          const f = Math.max(0, Math.min(1, (pct / 100 - a) / (b - a)));
          const len = Math.PI * R * (b - a - 2 * gap);
          return f > 0.02 ? <motion.path key={"f" + i} d={arc(a + gap, b - gap)} fill="none" stroke={col} strokeWidth="16" strokeLinecap="round" strokeDasharray={len} initial={{ strokeDashoffset: len }} animate={{ strokeDashoffset: len * (1 - f) }} transition={{ duration: 0.6, delay: 0.25 + i * 0.35, ease: "easeOut" }} /> : null;
        })}
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <p className="text-4xl font-bold leading-none">{pct}%</p>
        <p className="mt-1 text-xs text-stone-500">{label}</p>
      </div>
    </div>
  );
}

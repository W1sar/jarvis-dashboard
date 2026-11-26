"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Cpu } from "lucide-react";

const STEPS = ["Núcleo", "Memoria neural", "Proyectos", "Timeline", "Enlace WhatsApp"];

/** Secuencia de arranque de ~1.8 s. Click o cualquier tecla = saltar. */
export default function Boot({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setN((v) => v + 1), 300);
    const end = setTimeout(onDone, 1800);
    const skip = () => onDone();
    window.addEventListener("keydown", skip);
    return () => { clearInterval(t); clearTimeout(end); window.removeEventListener("keydown", skip); };
  }, [onDone]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex cursor-pointer items-center justify-center bg-[#060606]"
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.3 }}
      onClick={onDone}
    >
      <div className="w-[min(380px,86vw)]">
        <div className="relative mx-auto mb-8 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-accent/40 bg-accent/5 scan">
          <Cpu className="h-9 w-9 text-accent" />
        </div>
        <p className="label mb-3 text-center">J.A.R.V.I.S · inicializando</p>
        <ul className="space-y-1.5 font-mono text-xs">
          {STEPS.map((s, i) => (
            <motion.li
              key={s}
              initial={{ opacity: 0, x: -8 }}
              animate={i <= n ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.15 }}
              className="flex justify-between text-zinc-400"
            >
              <span>{s}</span>
              <span className={i < n ? "text-accent" : "text-zinc-600"}>{i < n ? "OK" : i === n ? "···" : ""}</span>
            </motion.li>
          ))}
        </ul>
        <div className="mt-5 h-px w-full overflow-hidden bg-zinc-800">
          <motion.div className="h-full bg-accent" initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: 1.7, ease: "easeInOut" }} />
        </div>
        <p className="mt-4 text-center text-[10px] text-zinc-600">click o tecla para saltar</p>
      </div>
    </motion.div>
  );
}

"use client";
import { useCallback, useEffect, useState } from "react";
import type { JarvisData } from "./types";
import { decryptJson, type Sealed } from "./crypto";

const ENC = process.env.NEXT_PUBLIC_ENCRYPTED === "1"; // build de GitHub Pages: datos cifrados + contraseña
const BASE = process.env.NEXT_PUBLIC_BASE ?? "";
const KEY = "jarvis-pass";
const mem = { get: () => { try { return localStorage.getItem(KEY); } catch { return null; } }, set: (v: string) => { try { localStorage.setItem(KEY, v); } catch {} }, del: () => { try { localStorage.removeItem(KEY); } catch {} } };

/** Local: lee /jarvis-memory.json. Pages: lee jarvis-memory.enc.json y lo descifra con la contraseña. Se re-lee cada 30 s. */
export function useJarvis() {
  const [data, setData] = useState<JarvisData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [locked, setLocked] = useState(ENC);

  const load = useCallback(async (pass?: string) => {
    setSyncing(true);
    try {
      if (ENC) {
        const p = pass ?? mem.get();
        if (!p) { setLocked(true); return; }
        const r = await fetch(`${BASE}/jarvis-memory.enc.json?t=${Date.now()}`, { cache: "no-store" });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        let d: JarvisData;
        try { d = await decryptJson<JarvisData>((await r.json()) as Sealed, p); }
        catch { mem.del(); setLocked(true); setError(pass ? "Contraseña incorrecta" : null); return; }
        mem.set(p); setData(d); setLocked(false); setError(null);
      } else {
        const r = await fetch(`/jarvis-memory.json?t=${Date.now()}`, { cache: "no-store" });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        setData(await r.json()); setError(null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo leer la memoria");
    } finally {
      setTimeout(() => setSyncing(false), 500);
    }
  }, []);

  useEffect(() => { load(); const id = setInterval(() => load(), 30000); return () => clearInterval(id); }, [load]);
  const unlock = useCallback((p: string) => load(p), [load]);
  const lock = useCallback(() => { mem.del(); setData(null); setLocked(true); }, []);
  return { data, error, syncing, reload: () => load(), locked, unlock, lock };
}

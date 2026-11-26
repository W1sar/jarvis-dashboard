export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(" ");

export function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 6 ? "Buenas madrugadas" : h < 13 ? "Buen día" : h < 20 ? "Buenas tardes" : "Buenas noches";
}
export function relTime(iso: string, now = new Date()) {
  const s = Math.max(0, (now.getTime() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "recién";
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  return d === 1 ? "ayer" : `hace ${d} días`;
}
export const dayKey = (iso: string) => iso.slice(0, 10);
export function dayLabel(key: string, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  const y = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);
  if (key === today) return "Hoy";
  if (key === y) return "Ayer";
  return new Date(key + "T12:00:00").toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
}
export const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });

// Genera la carpeta lista para GitHub Pages: sitio estático + datos CIFRADOS (nunca el JSON en claro).
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const run = (c, env = {}) => execSync(c, { cwd: root, stdio: "inherit", env: { ...process.env, ...env } });

run("node scripts/sync-jarvis.mjs");
if (!fs.existsSync(path.join(root, "public", "jarvis-memory.enc.json"))) throw new Error("Falta la contraseña (.jarvis-pass): no se genera la copia cifrada.");
fs.rmSync(path.join(root, ".next-pages"), { recursive: true, force: true });
run("npx next build", { PAGES: "1", NEXT_PUBLIC_ENCRYPTED: "1", NEXT_PUBLIC_BASE: "/jarvis-dashboard" });

const out = fs.existsSync(path.join(root, ".next-pages", "index.html")) ? ".next-pages" : "out";
const dir = path.join(root, out);
for (const f of ["jarvis-memory.json", "jarvis-memory.example.json"]) fs.rmSync(path.join(dir, f), { force: true });
fs.writeFileSync(path.join(dir, ".nojekyll"), "");
// salvaguarda: el JSON en claro no puede estar en lo que se publica
const leak = fs.readdirSync(dir).filter((f) => f === "jarvis-memory.json");
if (leak.length) throw new Error("El JSON en claro quedó en la salida");
console.log("Listo →", dir);

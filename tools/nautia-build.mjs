// Arma la versión Nautia (solo los juegos) como sitio estático para nautia.space/feliznavidad.
//   npm run build:nautia   →   nautia/sitio/
// Copia componentes y lógica a una carpeta de trabajo, cambia los azules de USIL por los verdes de Nautia,
// usa las páginas de nautia/app y exporta con la carpeta base /feliznavidad. La versión USIL no se toca.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const RAIZ = resolve(import.meta.dirname, "..");
const OBRA = join(RAIZ, ".nautia-build");
const SITIO = join(RAIZ, "nautia", "sitio");
const BASE = "/feliznavidad";
const ORIGEN = "https://nautia.space";

/** Azul USIL → verde Nautia. Rojo, dorado y blanco se quedan: son los de la Navidad. */
const COLORES = {
  "#081540": "#002A23", "#0D2160": "#00382E", "#123086": "#00483B", "#1A3FA8": "#005C4B", "#1D50DB": "#007059",
  "#2B4FB0": "#0A6B58", "#2A5CE0": "#0B8A6E", "#3A63D8": "#1A8F74", "#4A73E6": "#2FA487", "#7FA0F0": "#7CCDB7",
  "#B3C8F8": "#9FD9CB", "#DCE6FC": "#DDF3EC", "#EAF1FF": "#F0FAF6", "#EEF3FE": "#EFF8F4", "#C9D8F5": "#C5E6DC", "#0B1E3F": "#00251F", "#203C8F": "#0A5C4B",
  // verdes de adorno que se perderían sobre el fondo verde: un tono más claro
  "#2A7048": "#3FA36C", "#174A2D": "#27724A", "#1E5A38": "#2F8457", "#143F27": "#1F5E3C",
};
const RGBA = { "8,21,64": "0,42,35", "18,48,134": "0,72,59", "179,200,248": "159,217,203", "234,241,255": "240,250,246" };

function recolorea(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) { recolorea(p); continue; }
    if (!/\.(tsx?|css)$/.test(n)) continue;
    let s = readFileSync(p, "utf8");
    const antes = s;
    for (const [a, b] of Object.entries(COLORES)) s = s.replace(new RegExp(a, "gi"), b);
    for (const [a, b] of Object.entries(RGBA)) s = s.replace(new RegExp(`rgba\\(\\s*${a.split(",").join("\\s*,\\s*")}\\s*,`, "g"), `rgba(${b},`);
    if (s !== antes) writeFileSync(p, s);
  }
}

function publicas() {
  const env = {};
  const f = join(RAIZ, ".env.local");
  if (existsSync(f)) for (const l of readFileSync(f, "utf8").split("\n")) { const m = l.match(/^(NEXT_PUBLIC_SUPABASE_[A-Z_]+)=(.*)$/); if (m) env[m[1]] = m[2].trim(); }
  for (const k of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]) {
    if (process.env[k]) env[k] = process.env[k];
    if (!env[k]) { console.error(`Falta ${k} (en .env.local o en el entorno).`); process.exit(1); }
  }
  return env;
}

rmSync(OBRA, { recursive: true, force: true });
mkdirSync(join(OBRA, "public"), { recursive: true });
for (const d of ["components", "lib"]) cpSync(join(RAIZ, d), join(OBRA, d), { recursive: true });
cpSync(join(RAIZ, "nautia", "app"), join(OBRA, "app"), { recursive: true });
cpSync(join(RAIZ, "app", "globals.css"), join(OBRA, "app", "globals.css"));
// Solo la música propia (tools/musica_arcade.py): la canción de la versión USIL no se publica aquí.
cpSync(join(RAIZ, "public", "arcade"), join(OBRA, "public", "arcade"), { recursive: true });
if (existsSync(join(RAIZ, "nautia", "public"))) cpSync(join(RAIZ, "nautia", "public"), join(OBRA, "public"), { recursive: true });
for (const f of ["tsconfig.json", "postcss.config.mjs", "package.json"]) cpSync(join(RAIZ, f), join(OBRA, f));
symlinkSync(join(RAIZ, "node_modules"), join(OBRA, "node_modules"), "dir");
writeFileSync(join(OBRA, "next.config.mjs"), `export default {
  output: "export",
  basePath: "${BASE}",
  trailingSlash: true,
  images: { unoptimized: true },
  eslint: { ignoreDuringBuilds: true },
  outputFileTracingRoot: ${JSON.stringify(OBRA)},
};
`);
recolorea(OBRA + "/components");
recolorea(OBRA + "/lib");
recolorea(OBRA + "/app");

const r = spawnSync(process.execPath, [join(RAIZ, "node_modules/next/dist/bin/next"), "build"], {
  cwd: OBRA,
  stdio: "inherit",
  env: { ...process.env, ...publicas(), NEXT_PUBLIC_MARCA: "nautia", NEXT_PUBLIC_BASE: BASE, NEXT_PUBLIC_SITE_URL: ORIGEN },
});
if (r.status !== 0) process.exit(r.status ?? 1);

rmSync(SITIO, { recursive: true, force: true });
cpSync(join(OBRA, "out"), SITIO, { recursive: true });
console.log(`\nListo: ${SITIO}  →  ${ORIGEN}${BASE}/`);

// Puente del servidor Next.js hacia Supabase con la service key (que vive solo aquí, en la Edge Function).
// Las rutas de servidor de Next envían x-proxy-secret; se compara su SHA-256 con private.app_config.
// Solo reenvía a /rest/v1/ y /storage/v1/. Nunca se llama desde el navegador.
const URL_BASE = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

let cachedHash: string | null = null;
async function expectedHash() {
  if (cachedHash) return cachedHash;
  const r = await fetch(`${URL_BASE}/rest/v1/rpc/service_proxy_secret_hash`, {
    method: "POST",
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "content-type": "application/json" },
    body: "{}",
  });
  cachedHash = (await r.json()) as string;
  return cachedHash;
}

async function sha256(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string) {
  if (!a || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

Deno.serve(async (req) => {
  const secret = req.headers.get("x-proxy-secret") ?? "";
  if (!secret || !safeEqual(await sha256(secret), (await expectedHash()) ?? "")) {
    return new Response(JSON.stringify({ error: "forbidden" }), { status: 403 });
  }
  const target = req.headers.get("x-target-path") ?? "";
  if (!/^\/(rest|storage)\/v1\//.test(target) || target.includes("..")) {
    return new Response(JSON.stringify({ error: "bad target" }), { status: 400 });
  }
  const headers = new Headers();
  for (const [k, v] of req.headers) {
    const lk = k.toLowerCase();
    if (["host", "authorization", "apikey", "x-proxy-secret", "x-target-path", "content-length", "connection"].includes(lk)) continue;
    if (lk.startsWith("x-forwarded") || lk.startsWith("cf-") || lk.startsWith("x-real")) continue;
    headers.set(k, v);
  }
  headers.set("apikey", SERVICE_KEY);
  headers.set("Authorization", `Bearer ${SERVICE_KEY}`);
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();
  const res = await fetch(`${URL_BASE}${target}`, { method: req.method, headers, body });
  const out = new Headers(res.headers);
  out.delete("content-encoding");
  out.delete("content-length");
  return new Response(res.body, { status: res.status, headers: out });
});

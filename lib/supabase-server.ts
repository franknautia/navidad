import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Cliente con permisos de servicio: SOLO en el servidor.
 * - Si existe SUPABASE_SERVICE_ROLE_KEY, se usa directo.
 * - Si no, cada petición pasa por la Edge Function `service-proxy` (que tiene la service key)
 *   autenticada con SERVICE_PROXY_SECRET. Así la service key nunca sale de Supabase.
 */
export function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (key) return createClient(url, key, { auth: { persistSession: false } });

  const secret = process.env.SERVICE_PROXY_SECRET;
  if (!secret) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY o SERVICE_PROXY_SECRET");
  const proxy = `${url}/functions/v1/service-proxy`;
  const proxyFetch: typeof fetch = async (input, init) => {
    const req = new Request(input, init);
    const u = new URL(req.url);
    const headers = new Headers(req.headers);
    headers.set("x-proxy-secret", secret);
    headers.set("x-target-path", u.pathname + u.search);
    headers.delete("authorization");
    const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();
    return fetch(proxy, { method: req.method, headers, body, cache: "no-store" });
  };
  return createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
    global: { fetch: proxyFetch },
  });
}

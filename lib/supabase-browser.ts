"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { MARCA } from "./marca";

let client: SupabaseClient | null = null;

// Cliente público (anon): solo lectura y Realtime. Las escrituras van por rutas de servidor.
export function supabaseBrowser() {
  if (!client) {
    client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false },
      // Una conexión puede quedarse muda sin cerrarse (cambio de red, celular en reposo). Con el latido de fábrica
      // (25 s) el juego tardaba unos 45 s en reconectar; con 4 s, menos de 10.
      ...(MARCA.nautia ? { realtime: { heartbeatIntervalMs: 4000 } } : {}),
    });
  }
  return client;
}

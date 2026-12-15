import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/**
 * Caras provisionales para el video: fotos guardadas en la carpeta `provisional/` del bucket privado `faces`.
 * Se devuelven con enlaces firmados de 1 hora, igual que las caras de los participantes.
 * Si la carpeta está vacía, la lista sale vacía y en los puestos libres baila Nachito.
 */
export async function GET() {
  try {
    const sb = supabaseAdmin();
    const { data: objs } = await sb.storage.from("faces").list("provisional", { limit: 20, sortBy: { column: "name", order: "asc" } });
    const paths = (objs ?? []).filter((o) => /\.(jpe?g|png|webp)$/i.test(o.name)).map((o) => `provisional/${o.name}`);
    if (!paths.length) return NextResponse.json({ caras: [] });
    const { data } = await sb.storage.from("faces").createSignedUrls(paths, 3600);
    return NextResponse.json({ caras: (data ?? []).filter((d) => d.signedUrl).map((d) => d.signedUrl) });
  } catch {
    return NextResponse.json({ caras: [] });
  }
}

import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

// Borrado automático: salas, participantes y caras con más de 7 días (Vercel Cron, diario).
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const sb = supabaseAdmin();
  const cutoff = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
  const { data: rooms } = await sb.from("rooms").select("id").lt("created_at", cutoff);
  let files = 0;
  for (const r of rooms ?? []) {
    const { data: objs } = await sb.storage.from("faces").list(r.id, { limit: 1000 });
    const paths = (objs ?? []).map((o) => `${r.id}/${o.name}`);
    if (paths.length) {
      await sb.storage.from("faces").remove(paths);
      files += paths.length;
    }
  }
  if (rooms?.length) await sb.from("rooms").delete().in("id", rooms.map((r) => r.id));
  return NextResponse.json({ rooms: rooms?.length ?? 0, files });
}

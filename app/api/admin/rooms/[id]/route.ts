import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { removeParticipants } from "@/lib/room";

// Acciones del anfitrión: lanzar, repetir, volver a la portada, nueva ronda, cerrar.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { action } = (await req.json().catch(() => ({}))) as { action?: string };
  const sb = supabaseAdmin();
  let patch: Record<string, unknown>;
  switch (action) {
    case "play": {
      const { count } = await sb.from("participants").select("id", { count: "exact", head: true }).eq("room_id", id).eq("status", "ready");
      if (!count) return NextResponse.json({ error: "Falta al menos 1 persona lista" }, { status: 400 });
      patch = { status: "playing", play_started_at: new Date().toISOString() };
      break;
    }
    case "cover":
      patch = { status: "open", play_started_at: null };
      break;
    case "reset": {
      const { data } = await sb.from("participants").select("id").eq("room_id", id);
      await removeParticipants((data ?? []).map((d) => d.id));
      patch = { status: "open", play_started_at: null };
      break;
    }
    case "close":
      patch = { status: "done" };
      break;
    default:
      return NextResponse.json({ error: "Acción desconocida" }, { status: 400 });
  }
  const { data, error } = await sb.from("rooms").update(patch).eq("id", id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ room: data });
}

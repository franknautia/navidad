import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { newRoomCode } from "@/lib/room";

// Abre una sala nueva. Las salas anteriores pasan a "done".
export async function POST(req: Request) {
  const { size } = (await req.json().catch(() => ({}))) as { size?: number };
  const sb = supabaseAdmin();
  await sb.from("rooms").update({ status: "done" }).neq("status", "done");
  for (let i = 0; i < 5; i++) {
    const { data, error } = await sb
      .from("rooms")
      .insert({ code: newRoomCode(), size: Math.min(5, Math.max(1, size ?? 5)), scene: "arbol", variant: 1, status: "open" })
      .select()
      .single();
    if (!error) return NextResponse.json({ room: data });
    if (error.code !== "23505") return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ error: "No se pudo crear la sala" }, { status: 500 });
}

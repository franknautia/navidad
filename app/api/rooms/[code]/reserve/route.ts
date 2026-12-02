import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { sha256 } from "@/lib/auth";
import { removeParticipants } from "@/lib/room";

// Reserva un puesto libre para un celular. Devuelve un token que solo ese celular guarda.
export async function POST(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const sb = supabaseAdmin();
  const { data: room } = await sb.from("rooms").select("*").eq("code", code.toUpperCase()).neq("status", "done").maybeSingle();
  if (!room) return NextResponse.json({ error: "Esta sala ya no está abierta" }, { status: 404 });

  // Libera puestos reservados hace más de 15 min que nunca subieron foto.
  const stale = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { data: old } = await sb.from("participants").select("id").eq("room_id", room.id).eq("status", "joined").lt("created_at", stale);
  if (old?.length) await removeParticipants(old.map((o) => o.id));

  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: taken } = await sb.from("participants").select("slot").eq("room_id", room.id);
    const used = new Set((taken ?? []).map((t) => t.slot));
    const free = Array.from({ length: room.size }, (_, i) => i).filter((i) => !used.has(i));
    if (!free.length) return NextResponse.json({ error: "La sala está llena. ¡Espera la próxima ronda!" }, { status: 409 });
    const { data: p, error } = await sb
      .from("participants")
      .insert({ room_id: room.id, slot: free[0], name: "Invitado", status: "joined" })
      .select()
      .single();
    if (error) {
      if (error.code === "23505") continue; // otro celular tomó el puesto al mismo tiempo
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    const token = crypto.randomUUID() + crypto.randomUUID();
    await sb.from("participant_tokens").insert({ participant_id: p.id, token_hash: await sha256(token) });
    return NextResponse.json({ participant: p, token });
  }
  return NextResponse.json({ error: "Intenta de nuevo" }, { status: 503 });
}

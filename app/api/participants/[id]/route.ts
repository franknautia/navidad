import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { safeEqual, sha256 } from "@/lib/auth";
import { removeParticipants } from "@/lib/room";

async function authorize(req: Request, id: string) {
  const token = req.headers.get("x-participant-token") ?? "";
  if (!token) return false;
  const { data } = await supabaseAdmin().from("participant_tokens").select("token_hash").eq("participant_id", id).maybeSingle();
  return !!data && safeEqual(data.token_hash, await sha256(token));
}

// El celular confirma su cara: sube el recorte PNG, la línea de boca y el nombre.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await authorize(req, id))) return NextResponse.json({ error: "Tu puesto ya no existe" }, { status: 403 });
  const form = await req.formData();
  const name = String(form.get("name") ?? "").trim().slice(0, 14);
  const mouth = Number(form.get("mouth_line"));
  const face = form.get("face");
  if (!name) return NextResponse.json({ error: "Escribe tu nombre" }, { status: 400 });
  if (!(mouth > 0 && mouth < 1)) return NextResponse.json({ error: "Marca la línea de la boca" }, { status: 400 });
  if (!(face instanceof Blob) || face.size > 2_000_000) return NextResponse.json({ error: "Foto no válida" }, { status: 400 });

  const sb = supabaseAdmin();
  const { data: p } = await sb.from("participants").select("room_id, face_path").eq("id", id).single();
  if (!p) return NextResponse.json({ error: "Tu puesto ya no existe" }, { status: 404 });
  const path = `${p.room_id}/${id}-${Date.now()}.png`;
  const up = await sb.storage.from("faces").upload(path, face, { contentType: "image/png", upsert: true });
  if (up.error) return NextResponse.json({ error: up.error.message }, { status: 500 });
  if (p.face_path) await sb.storage.from("faces").remove([p.face_path]);
  const { data: updated, error } = await sb
    .from("participants")
    .update({ name, mouth_line: mouth, face_path: path, status: "ready" })
    .eq("id", id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ participant: updated });
}

// El celular libera su puesto (por ejemplo, "salir de la sala").
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await authorize(req, id))) return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  await removeParticipants([id]);
  return NextResponse.json({ ok: true });
}

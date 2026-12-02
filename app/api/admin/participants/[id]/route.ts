import { NextResponse } from "next/server";
import { removeParticipants } from "@/lib/room";

// Sacar a una persona de la sala (por ejemplo, si subió una foto equivocada).
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await removeParticipants([id]);
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { getRoomState } from "@/lib/room";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const state = await getRoomState({ code });
  if (!state.room) return NextResponse.json({ error: "No encontramos esa sala" }, { status: 404 });
  return NextResponse.json(state);
}

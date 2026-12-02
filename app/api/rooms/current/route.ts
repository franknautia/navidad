import { NextResponse } from "next/server";
import { getRoomState } from "@/lib/room";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await getRoomState({ current: true }));
}

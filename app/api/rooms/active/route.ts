import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

// Público: solo devuelve el código de la sala abierta (para entrar desde "/" sin escribirlo).
export async function GET() {
  const { data } = await supabaseAdmin().from("rooms").select("code").neq("status", "done").order("created_at", { ascending: false }).limit(1);
  return NextResponse.json({ code: data?.[0]?.code ?? null });
}

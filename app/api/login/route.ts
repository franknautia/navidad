import { NextResponse } from "next/server";
import { ADMIN_COOKIE, ADMIN_TTL_S, DEMO_COOKIE, DEMO_TTL_S, makeToken, safeEqual } from "@/lib/auth";

export async function POST(req: Request) {
  const { password, kind } = (await req.json().catch(() => ({}))) as { password?: string; kind?: string };
  const isAdmin = kind === "admin";
  const expected = isAdmin ? process.env.ADMIN_PASSWORD : process.env.DEMO_PASSWORD;
  if (!expected || !password || !safeEqual(password, expected)) {
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: "Contraseña incorrecta" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  const ttl = isAdmin ? ADMIN_TTL_S : DEMO_TTL_S;
  res.cookies.set(isAdmin ? ADMIN_COOKIE : DEMO_COOKIE, await makeToken(isAdmin ? "admin" : "demo", ttl), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: ttl,
  });
  return res;
}

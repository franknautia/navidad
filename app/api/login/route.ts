import { NextResponse } from "next/server";
import { ADMIN_COOKIE, ADMIN_TTL_S, DEMO_COOKIE, DEMO_TTL_S, makeToken, safeEqual } from "@/lib/auth";

export async function POST(req: Request) {
  const { password, kind } = (await req.json().catch(() => ({}))) as { password?: string; kind?: string };
  const isAdmin = kind === "admin";
  const vale = (esperada?: string) => !!esperada && !!password && safeEqual(password, esperada);
  const okAdmin = vale(process.env.ADMIN_PASSWORD);
  const okDemo = vale(process.env.DEMO_PASSWORD);
  if (isAdmin ? !okAdmin : !okDemo) {
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: "Contraseña incorrecta" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  const opts = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };
  // Si la misma clave vale para la pantalla y para el panel, se entra a los dos de una vez
  // (desde el inicio, la tarjeta del video abre el panel del anfitrión).
  if (okAdmin) res.cookies.set(ADMIN_COOKIE, await makeToken("admin", ADMIN_TTL_S), { ...opts, maxAge: ADMIN_TTL_S });
  if (okDemo) res.cookies.set(DEMO_COOKIE, await makeToken("demo", DEMO_TTL_S), { ...opts, maxAge: DEMO_TTL_S });
  return res;
}

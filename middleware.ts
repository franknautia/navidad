import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, DEMO_COOKIE, verifyToken } from "@/lib/auth";

// Toda la app va detrás de DEMO_PASSWORD; /admin y /api/admin además piden ADMIN_PASSWORD.
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (pathname.startsWith("/api/cron/")) return NextResponse.next(); // protegido por CRON_SECRET

  const isAdminArea = (pathname.startsWith("/admin") && pathname !== "/admin/login") || pathname.startsWith("/api/admin");
  if (isAdminArea) {
    if (await verifyToken("admin", req.cookies.get(ADMIN_COOKIE)?.value)) return NextResponse.next();
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  if (pathname === "/login" || pathname === "/admin/login" || pathname === "/api/login") return NextResponse.next();

  const demoOk =
    (await verifyToken("demo", req.cookies.get(DEMO_COOKIE)?.value)) ||
    (await verifyToken("admin", req.cookies.get(ADMIN_COOKIE)?.value));
  if (demoOk) return NextResponse.next();

  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Todo menos los recursos internos de Next y el logo/ícono de la pantalla de acceso.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo-usil-white.png).*)"],
};

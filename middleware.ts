import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, verifyToken } from "@/lib/auth";

// Solo el panel del anfitrión (/admin y /api/admin) pide contraseña (ADMIN_PASSWORD).
// La pantalla grande y los celulares se abren sin clave.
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

  // Todo lo demás (pantalla grande, video, collage, juego y celulares) se abre sin clave: solo el panel la pide.
  return NextResponse.next();
}

export const config = {
  // Todo menos los recursos internos de Next y el logo/ícono de la pantalla de acceso.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo-usil-white.png).*)"],
};

/** URL pública para el QR: el dominio de producción, aunque la página se abra desde otra URL de Vercel. */
export function publicOrigin(): string {
  const fixed = process.env.NEXT_PUBLIC_SITE_URL;
  if (fixed) return fixed.replace(/\/$/, "");
  return typeof window === "undefined" ? "" : window.location.origin;
}

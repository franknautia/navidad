import { paginaCelular } from "./marca";

/** URL pública para el QR: el dominio de producción, aunque la página se abra desde otra URL de Vercel. */
export function publicOrigin(): string {
  const fixed = process.env.NEXT_PUBLIC_SITE_URL;
  if (fixed) return fixed.replace(/\/$/, "");
  return typeof window === "undefined" ? "" : window.location.origin;
}

/** Enlace que abre el celular (va en el QR) y la dirección corta que se muestra para escribirla a mano. */
export const enlaceCelular = (pagina: "jugar" | "mando", codigo: string) => `${publicOrigin()}${paginaCelular(pagina, codigo)}`;
export const direccionCelular = (pagina: "jugar" | "mando") => `${publicOrigin()}${paginaCelular(pagina)}`.replace(/^https?:\/\//, "").replace(/\/$/, "");

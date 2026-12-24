/**
 * Marca del sitio. La versión USIL es la de siempre; la versión Nautia (solo los juegos, sitio estático en
 * nautia.space/feliznavidad) se arma con `npm run build:nautia`, que define NEXT_PUBLIC_MARCA y NEXT_PUBLIC_BASE.
 */
const NAUTIA = process.env.NEXT_PUBLIC_MARCA === "nautia";
/** Carpeta donde vive el sitio («/feliznavidad»). Vacío en la versión USIL. */
const BASE = (process.env.NEXT_PUBLIC_BASE ?? "").replace(/\/$/, "");

export const MARCA = {
  nautia: NAUTIA,
  nombre: NAUTIA ? "Nautia" : "USIL",
  base: BASE,
  logo: { src: `${BASE}${NAUTIA ? "/nautia-blanco.png" : "/logo-usil.png"}`, alt: NAUTIA ? "Nautia" : "USIL", escala: NAUTIA ? 0.62 : 1 },
  /** Páginas de la pantalla grande. En Nautia el inicio y el menú de juegos son la misma página. */
  rutas: NAUTIA
    ? { inicio: "/", juegos: "/", vuelo: "/vuelo", reno: "/reno", atrapa: "/atrapa" }
    : { inicio: "/pantalla", juegos: "/arcade", vuelo: "/arcade/vuelo", reno: "/arcade/reno", atrapa: "/pantalla?ver=juego" },
} as const;

/** Archivo de `public` (audio, imagen): lleva delante la carpeta del sitio. */
export const archivo = (ruta: string) => `${BASE}${ruta}`;

/**
 * Página del celular con el código de la sesión. El sitio estático de Nautia no tiene rutas con parámetro,
 * así que el código viaja en `?c=`.
 */
export const paginaCelular = (pagina: "jugar" | "mando", codigo = "") =>
  NAUTIA ? `${BASE}/${pagina}/${codigo ? `?c=${codigo}` : ""}` : `/${pagina}${codigo ? `/${codigo}` : ""}`;

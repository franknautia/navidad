/**
 * Código de sesión: cada pantalla que abre un juego crea el suyo y los celulares entran con él (QR o a mano).
 * 5 caracteres de 31 posibles (sin 0, 1, I, L ni O, que se confunden): más de 28 millones de combinaciones,
 * para que dos pantallas abiertas a la vez no compartan sesión.
 */
export const LETRAS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const LARGO = 5;

function azar(): number {
  try {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] / 2 ** 32;
  } catch {
    return Math.random();
  }
}

export function nuevoCodigoDe(prefijo: string, rnd: () => number = azar): string {
  let s = "";
  for (let i = 0; i < LARGO; i++) s += LETRAS[Math.min(LETRAS.length - 1, Math.floor(rnd() * LETRAS.length))];
  return `${prefijo}-${s}`;
}

export const patronDe = (prefijo: string) => new RegExp(`^${prefijo}-[${LETRAS}]{${LARGO}}$`);

/** Ordena lo que se escribe a mano: mayúsculas, sin espacios ni signos, y con el prefijo delante. */
export function arreglaCodigoDe(prefijo: string, v: string): string {
  const s = v.toUpperCase().replace(new RegExp(`^${prefijo}-?`), "");
  return `${prefijo}-${[...s].filter((c) => LETRAS.includes(c)).join("").slice(0, LARGO)}`;
}

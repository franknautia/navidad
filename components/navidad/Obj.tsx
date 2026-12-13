import type { Tipo } from "@/lib/juego/config";

/** Objetos del juego (SVG de las maquetas). Se usan en la leyenda y como sprites del canvas. */
export const OBJ_SVG: Record<Tipo, string> = {
  regalo: '<rect x="16" y="38" width="68" height="54" rx="6" fill="#C93A3A"/><rect x="12" y="30" width="76" height="16" rx="4" fill="#E2493F"/><rect x="44" y="30" width="12" height="62" fill="#F5D27A"/><ellipse cx="38" cy="24" rx="13" ry="8" fill="#F5D27A" transform="rotate(-25 38 24)"/><ellipse cx="62" cy="24" rx="13" ry="8" fill="#F5D27A" transform="rotate(25 62 24)"/><circle cx="50" cy="29" r="6" fill="#E2BC6F"/>',
  esfera: '<rect x="42" y="8" width="16" height="14" rx="3" fill="#E2BC6F"/><circle cx="50" cy="58" r="36" fill="#1D50DB"/><path d="M16 56 Q50 70 84 56" stroke="#F5D27A" stroke-width="5" fill="none"/><circle cx="36" cy="44" r="8" fill="#FFFFFF" opacity="0.6"/>',
  baston: '<path d="M44 92 V34 Q44 12 62 12 Q80 12 80 30" stroke="#FFFFFF" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M44 92 V34 Q44 12 62 12 Q80 12 80 30" stroke="#C93A3A" stroke-width="16" fill="none" stroke-dasharray="9 9"/>',
  estrella: '<circle cx="50" cy="52" r="44" fill="#F5D27A" opacity="0.25"/><polygon points="50,8 61,38 93,38 67,57 77,88 50,69 23,88 33,57 7,38 39,38" fill="#E2BC6F" stroke="#FFFFFF" stroke-width="3"/>',
  carbon: '<polygon points="20,40 38,20 64,22 84,40 80,72 58,86 30,80 14,62" fill="#232838"/><polygon points="38,20 64,22 56,40 34,44" fill="#4D5468"/><polygon points="56,40 84,40 80,72 62,64" fill="#363C4E"/><circle cx="40" cy="56" r="4" fill="#C93A3A"/><circle cx="60" cy="56" r="4" fill="#C93A3A"/><path d="M40 70 Q50 62 60 70" stroke="#C93A3A" stroke-width="3" fill="none"/>',
  carambano: '<polygon points="18,10 82,10 66,26 58,96 50,30 42,80 34,24" fill="#B3E1F5" stroke="#FFFFFF" stroke-width="3"/><polygon points="26,12 44,12 40,40" fill="#FFFFFF" opacity="0.7"/>',
  petardo: '<rect x="30" y="34" width="40" height="58" rx="6" fill="#C93A3A"/><rect x="30" y="50" width="40" height="8" fill="#F5D27A"/><rect x="30" y="72" width="40" height="8" fill="#F5D27A"/><path d="M50 34 Q50 20 62 16" stroke="#6C7488" stroke-width="4" fill="none"/><circle cx="64" cy="14" r="9" fill="#F5A623"/><circle cx="64" cy="14" r="4" fill="#FFFFFF"/>',
};

export function Obj({ kind, size = 100 }: { kind: Tipo; size?: number }) {
  return <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" style={{ flexShrink: 0 }} dangerouslySetInnerHTML={{ __html: OBJ_SVG[kind] }} />;
}

/** Imagen lista para dibujar en canvas. */
export function cargarSprite(kind: Tipo, px = 192): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${px}" height="${px}">${OBJ_SVG[kind]}</svg>`);
  });
}

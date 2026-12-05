/**
 * Forma de la cara blanca del duende (promedio de las tomas de frente del video).
 * Coordenadas relativas a la caja de la cara: x de -0.5 a 0.5 (ancho), y de -0.5 a 0.5 (alto = ancho × ELF_RATIO).
 * Arriba es plana porque ahí empieza el ala del gorro; abajo, la barbilla redonda.
 */
export const ELF_RATIO = 1.08; // alto / ancho de la caja de la cara
export const ELF_TOP = -0.396; // ala del gorro (lo que está más arriba queda bajo el gorro)
export const ELF_BOTTOM = 0.486; // barbilla
export const ELF_SHAPE: [number, number][] = [
  [-0.029, -0.396], [-0.099, -0.39], [-0.171, -0.386], [-0.242, -0.389], [-0.311, -0.379], [-0.374, -0.354],
  [-0.432, -0.318], [-0.475, -0.264], [-0.486, -0.195], [-0.486, -0.125], [-0.482, -0.053], [-0.479, 0.018],
  [-0.469, 0.088], [-0.45, 0.153], [-0.424, 0.215], [-0.39, 0.275], [-0.348, 0.331], [-0.299, 0.383],
  [-0.244, 0.428], [-0.183, 0.457], [-0.117, 0.475], [-0.047, 0.482], [0.025, 0.486], [0.095, 0.479],
  [0.162, 0.463], [0.224, 0.436], [0.281, 0.397], [0.333, 0.345], [0.375, 0.29], [0.411, 0.231],
  [0.439, 0.17], [0.462, 0.106], [0.475, 0.038], [0.479, -0.034], [0.482, -0.105], [0.486, -0.177],
  [0.475, -0.246], [0.443, -0.306], [0.387, -0.346], [0.324, -0.372], [0.258, -0.389], [0.187, -0.386],
  [0.115, -0.389], [0.043, -0.393],
];

/** La forma del duende colocada en (cx, cy), con ancho w y giro rotDeg, en px. */
export function elfPoly(cx: number, cy: number, w: number, rotDeg = 0): number[][] {
  const h = w * ELF_RATIO;
  const r = (rotDeg * Math.PI) / 180, cs = Math.cos(r), sn = Math.sin(r);
  return ELF_SHAPE.map(([u, v]) => {
    const x = u * w, y = v * h;
    return [cx + x * cs - y * sn, cy + x * sn + y * cs];
  });
}

"""Un duende detrás de otro solo muestra la parte de su cara que se ve (corre después de extend_tracks.py).

Problema: el suavizado de la silueta (stabilize.py) puede volver a agrandar el recorte del duende de
atrás, y entonces su foto se pintaba encima del brazo o del gorro del de adelante ("se cruzan").

Para cada par de caras que se tocan, la de atrás (z menor) se recorta a su propio blanco visible
menos la cara de adelante. Si casi no queda nada, esa cara no se dibuja en ese cuadro.
Las caras que no se tocan con otra no cambian.
"""
import json

import cv2
import numpy as np

from elf_shape import elf_mask

DIR = "public/demo"
MIN_LEFT = 0.08  # fracción de la cara que debe quedar a la vista


def to_poly(m):
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not cs:
        return None
    c = max(cs, key=cv2.contourArea)
    poly = cv2.approxPolyDP(c, 0.8, True).reshape(-1, 2).tolist()
    return poly if len(poly) >= 3 else None


def main():
    pos = json.load(open(f"{DIR}/positions.json"))
    F = pos["frames"]
    H, W = pos["height"], pos["width"]
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    cap = cv2.VideoCapture(f"{DIR}/arbol_christmas.mp4")
    clipped = hidden = freed = 0
    for fi in range(len(F)):
        ok, fr = cap.read()
        if not ok:
            break
        v = [e for e in F[fi] if not e.get("hidden") and e.get("poly")]
        if len(v) < 2:
            continue
        masks = {}
        for e in v:
            m = np.zeros((H, W), np.uint8)
            cv2.fillPoly(m, [np.array(e["poly"], np.int32)], 255)
            masks[id(e)] = m
        # la cara de adelante no se pinta sobre la silueta de una de atrás (antes se "comía" la cara
        # del duende que asoma por detrás y las fotos se veían cruzadas)
        for e in v:
            mine = masks[id(e)]
            cut = np.zeros((H, W), np.uint8)
            for o in v:
                if o is not e and o.get("z", 0) < e.get("z", 0) and not o.get("peek"):
                    cut = cv2.bitwise_or(cut, cv2.bitwise_and(elf_mask(H, W, o, 1.0), cv2.bitwise_not(elf_mask(H, W, e, 1.08))))
            if cv2.countNonZero(cv2.bitwise_and(mine, cut)) < 12:
                continue
            poly = to_poly(cv2.bitwise_and(mine, cv2.bitwise_not(cut)))
            if poly:
                gave = cv2.bitwise_and(mine, cut)
                e["poly"] = poly
                masks[id(e)] = np.zeros((H, W), np.uint8)
                cv2.fillPoly(masks[id(e)], [np.array(poly, np.int32)], 255)
                freed += 1
                # lo que soltó pasa a la cara de atrás a la que pertenece (si no, ahí no pintaba nadie
                # y quedaba una franja de sombra entre las dos fotos)
                for o in v:
                    if o is e or o.get("z", 0) >= e.get("z", 0) or o.get("peek"):
                        continue
                    add = cv2.bitwise_and(gave, elf_mask(H, W, o, 1.0))
                    if cv2.countNonZero(add) < 6:
                        continue
                    joined = cv2.morphologyEx(cv2.bitwise_or(masks[id(o)], add), cv2.MORPH_CLOSE, k3, iterations=2)
                    joined = cv2.bitwise_and(joined, cv2.bitwise_not(masks[id(e)]))
                    p2 = to_poly(joined)
                    if p2:
                        o["poly"] = p2
                        masks[id(o)] = np.zeros((H, W), np.uint8)
                        cv2.fillPoly(masks[id(o)], [np.array(p2, np.int32)], 255)
        white = None
        for e in sorted(v, key=lambda e: e.get("z", 0)):
            front = [o for o in v if o is not e and o.get("z", 0) > e.get("z", 0) and not o.get("hidden")]
            mine = masks[id(e)]
            over = np.zeros((H, W), np.uint8)
            for o in front:
                over = cv2.bitwise_or(over, masks[id(o)])
            if cv2.countNonZero(cv2.bitwise_and(mine, over)) < 20:
                continue
            if white is None:
                hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)
                # blanco del óvalo y el "?" gris del dibujo
                white = cv2.inRange(hsv, (0, 0, 95), (180, 60, 255))
                white = cv2.morphologyEx(white, cv2.MORPH_CLOSE, k3, iterations=2)
            keep = cv2.bitwise_and(cv2.dilate(mine, k3, iterations=1), white)
            keep = cv2.bitwise_and(keep, cv2.bitwise_not(cv2.dilate(over, k3, iterations=2)))
            ell = np.pi * e["w"] * e["h"] / 4
            if cv2.countNonZero(keep) < MIN_LEFT * ell:
                e["hidden"] = True
                hidden += 1
                continue
            poly = to_poly(cv2.dilate(keep, k3, iterations=2))
            if poly:
                e["poly"] = poly
                masks[id(e)] = np.zeros((H, W), np.uint8)
                cv2.fillPoly(masks[id(e)], [np.array(poly, np.int32)], 255)
                clipped += 1
    json.dump(pos, open(f"{DIR}/positions.json", "w"), separators=(",", ":"))
    print(f"caras de atrás recortadas a lo que se ve: {clipped} · ocultas detrás de otra: {hidden} · de adelante que soltaron la cara de atrás: {freed}")


if __name__ == "__main__":
    main()

"""Pedazos sueltos de cara (corre después de cover.py y antes de scene_light.py).

Problema: el recorte de cada cara es un solo polígono. Cuando una mano o un adorno cruza la cara
por el medio, el blanco queda partido en dos y el pedazo menor se quedaba sin foto: ahí se veía una
mancha de sombra con forma de cuña.

Aquí se busca, dentro de la silueta de cada cara, el blanco de cara que ningún recorte cubre y que
no pertenece a otro duende. Cada pedazo de buen tamaño se agrega como otra entrada del mismo puesto
(misma caja, mismo giro): la pantalla dibuja la misma foto en el mismo lugar, recortada a ese pedazo.
"""
import json

import cv2
import numpy as np

from elf_shape import elf_mask

DIR = "public/demo"
MIN_PART = 0.035  # tamaño mínimo del pedazo, como fracción de la silueta
DEBUG = __import__("os").environ.get("DEBUG")
MIN_MAIN = 0.2  # la cara debe estar bien ubicada: su recorte principal cubre al menos esto de la silueta


def to_poly(m):
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not cs:
        return None
    poly = cv2.approxPolyDP(max(cs, key=cv2.contourArea), 0.8, True).reshape(-1, 2).tolist()
    return poly if len(poly) >= 3 else None


def main():
    pos = json.load(open(f"{DIR}/positions.json"))
    F = pos["frames"]
    H, W = pos["height"], pos["width"]
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    k5 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    cap = cv2.VideoCapture(f"{DIR}/arbol_christmas.mp4")
    added, frames = 0, set()
    for fi in range(len(F)):
        ok, fr = cap.read()
        if not ok:
            break
        v = [e for e in F[fi] if not e.get("hidden") and e.get("poly") and len(e["poly"]) >= 3]
        if not v:
            continue
        hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)
        sat = hsv[..., 1]
        polys, shapes = {}, {}
        covered = np.zeros((H, W), np.uint8)
        for e in v:
            m = np.zeros((H, W), np.uint8)
            cv2.fillPoly(m, [np.array(e["poly"], np.int32)], 255)
            polys[id(e)] = m
            shapes[id(e)] = elf_mask(H, W, e, 1.0)
            covered = cv2.bitwise_or(covered, m)
        covered = cv2.dilate(covered, k3, iterations=2)
        new = []
        for e in v:
            if e.get("a", 1) < 1:
                continue
            S = shapes[id(e)]
            area = cv2.countNonZero(S)
            main_in = cv2.bitwise_and(polys[id(e)], S)
            if area < 200 or cv2.countNonZero(main_in) < MIN_MAIN * area:
                continue
            # blanco con el mismo tono que el de su cara (un fondo claro o un guante sombreado no cuentan)
            core = sat[cv2.bitwise_and(main_in, cv2.inRange(hsv, (0, 0, 140), (180, 55, 255))) > 0]
            smax = int(min(55, np.percentile(core, 75) + 12)) if len(core) > 20 else 40
            white = cv2.inRange(hsv, (0, 0, 140), (180, smax, 255))
            white = cv2.morphologyEx(white, cv2.MORPH_CLOSE, k5, iterations=2)  # el "?" gris
            others = np.zeros((H, W), np.uint8)
            for o in v:
                if o is not e:
                    others = cv2.bitwise_or(others, shapes[id(o)])
            cand = cv2.bitwise_and(cv2.bitwise_and(white, S), cv2.bitwise_not(cv2.bitwise_or(covered, others)))
            cand = cv2.morphologyEx(cand, cv2.MORPH_OPEN, k3, iterations=1)
            n, lab, st, _ = cv2.connectedComponentsWithStats(cand)
            for i in range(1, n):
                if st[i, cv2.CC_STAT_AREA] < max(30, MIN_PART * area):
                    continue
                comp = (lab == i).astype(np.uint8) * 255
                if not cv2.countNonZero(cv2.erode(comp, k3, iterations=2)):
                    continue  # una tira fina: el borde difuminado la dejaría invisible igual
                poly = to_poly(cv2.dilate(comp, k3, iterations=1))
                if poly:
                    part = dict(e)
                    part["poly"] = poly
                    new.append(part)
        if new:
            F[fi].extend(new)
            added += len(new)
            frames.add(fi)
            if DEBUG:
                print(fi, [(p["slot"], len(p["poly"])) for p in new])
    json.dump(pos, open(f"{DIR}/positions.json", "w"), separators=(",", ":"))
    print(f"pedazos sueltos de cara con foto: {added} en {len(frames)} cuadros")


if __name__ == "__main__":
    main()

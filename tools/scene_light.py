"""Luz de cada toma para las caras (corre al final de `npm run positions`).

El espacio blanco del video es un blanco plano (no cambia con la luz), así que la luz se mide en
lo que rodea a cada duende: las zonas claras (percentil 90 de luminosidad, en un cuadro de 3 caras
de ancho alrededor de la cara). Esas zonas son las que reciben la luz; el fondo oscuro del árbol
no cuenta. Por toma se compara con la toma típica del video y, si la escena es más oscura, la cara
se oscurece un poco (campo "k", entre 0.85 y 1). Nunca se aclara: un aclarado se ve lavado.
"""
import json

import cv2
import numpy as np

DIR = "public/demo"
K_MIN = 0.85


def main():
    pos = json.load(open(f"{DIR}/positions.json"))
    cuts = json.load(open(f"{DIR}/marks.json")).get("cuts", [])
    shot_of = lambda fi: sum(1 for c in cuts if c <= fi)
    H, W = pos["height"], pos["width"]
    cap = cv2.VideoCapture(f"{DIR}/arbol_christmas.mp4")
    per_shot = {}
    fi = -1
    while True:
        ok, fr = cap.read()
        fi += 1
        if not ok or fi >= pos["frameCount"]:
            break
        L = None
        for e in pos["frames"][fi]:
            if e.get("hidden") or not e.get("poly"):
                continue
            if L is None:
                L = cv2.cvtColor(fr, cv2.COLOR_BGR2LAB)[..., 0]
            r = int(e["w"] * 1.5)
            x0, x1 = max(0, int(e["x"] - r)), min(W, int(e["x"] + r))
            y0, y1 = max(0, int(e["y"] - r)), min(H, int(e["y"] + r))
            if x1 - x0 < 8 or y1 - y0 < 8:
                continue
            m = np.ones((y1 - y0, x1 - x0), np.uint8)
            cv2.fillPoly(m, [np.array(e["poly"], np.int32) - [x0, y0]], 0)
            px = L[y0:y1, x0:x1][m > 0]
            if len(px) >= 50:
                per_shot.setdefault(shot_of(fi), []).append(float(np.percentile(px, 90)))
    med = {s: float(np.median(v)) for s, v in per_shot.items()}
    ref = float(np.median([x for v in per_shot.values() for x in v]))
    kk = {s: float(np.clip((m / ref) ** 0.5, K_MIN, 1.0)) for s, m in med.items()}
    n = 0
    for fi, fr in enumerate(pos["frames"]):
        k = kk.get(shot_of(fi), 1.0)
        for e in fr:
            if k < 0.995:
                e["k"] = round(k, 2)
                n += 1
            else:
                e.pop("k", None)
    json.dump(pos, open(f"{DIR}/positions.json", "w"), separators=(",", ":"))
    print("luz por toma:", {s: round(k, 2) for s, k in sorted(kk.items())}, f"· caras oscurecidas: {n}")


if __name__ == "__main__":
    main()

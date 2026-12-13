"""Destello final: la foto se desvanece con el duende (corre después de scene_light.py, antes de bake_video.py).

Problema: justo antes de encenderse el árbol el duende se vuelve un resplandor y la pantalla queda
toda blanca unos cuadros; la foto seguía dibujada entera en el centro, "pegada" sobre el blanco.

Aquí se busca ese destello (cuadros casi totalmente blancos) y la subida de brillo que lo antecede:
- en la subida, la foto conserva el lugar y el recorte del último cuadro normal y se va
  transparentando (campo "a") a medida que el duende se vuelve luz;
- con la pantalla ya blanca, no se dibuja ninguna foto.
Los cuadros del destello quedan en pos["flash"] para que bake_video.py no pinte sombra ahí.
"""
import copy
import json

import cv2
import numpy as np

DIR = "public/demo"
WHITE_OUT = 0.9  # fracción del cuadro casi blanca para considerarlo destello
RISE = 8  # subida mínima de brillo medio por cuadro para contar como parte del destello


def main():
    pos = json.load(open(f"{DIR}/positions.json"))
    F = pos["frames"]
    cap = cv2.VideoCapture(f"{DIR}/arbol_christmas.mp4")
    wp, mv = [], []
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)
        wp.append(float(((hsv[..., 2] > 200) & (hsv[..., 1] < 40)).mean()))
        mv.append(float(hsv[..., 2].mean()))
    n = min(len(F), len(wp))
    flash, faded, removed = [], 0, 0
    fi = 0
    while fi < n:
        if not (wp[fi] >= WHITE_OUT and F[fi]):
            fi += 1
            continue
        w0 = fi
        r0 = w0  # primer cuadro de la subida de brillo
        while r0 - 1 > 0 and mv[r0 - 1] > mv[r0 - 2] + RISE and F[r0 - 1]:
            r0 -= 1
        base = F[r0 - 1] if r0 >= 1 else []
        ramp = list(range(r0, w0))
        for i, f in enumerate(ramp):
            a = round(1 - (i + 1) / (len(ramp) + 1), 2)
            F[f] = []
            for e in base:
                if e.get("hidden"):
                    continue
                c = copy.deepcopy(e)
                c["a"] = a
                F[f].append(c)
                faded += 1
        w1 = w0
        while w1 < n and F[w1] and wp[w1] >= 0.5:
            removed += len(F[w1])
            F[w1] = []
            w1 += 1
        flash.append([r0, w1 - 1])
        fi = w1
    pos["flash"] = flash
    json.dump(pos, open(f"{DIR}/positions.json", "w"), separators=(",", ":"))
    print(f"destello final: {flash} · fotos desvaneciéndose: {faded} · fotos quitadas del blanco: {removed}")


if __name__ == "__main__":
    main()

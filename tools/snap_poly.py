"""Vuelve a calzar el recorte de cada cara sobre el blanco de su cuadro (corre después de stabilize.py).

stabilize.py suaviza el recorte en el tiempo; en caídas y saltos rápidos ese promedio lo deja
atrasado y asoma el blanco de la cara. Aquí se repite el recorte de fit_face_box.py con la caja ya
estable: el blanco de cara de ese cuadro dentro de la silueta (y hasta donde termina el blanco),
sin guantes, sin fondo claro y sin la cara del vecino. La caja no se toca.
"""
import json

import cv2

import fit_face_box as ffb
from elf_shape import face_white

DIR = "public/demo"


def main():
    pos = json.load(open(f"{DIR}/positions.json"))
    cap = cv2.VideoCapture(f"{DIR}/arbol_christmas.mp4")
    whites = {}
    for fi, fr in enumerate(pos["frames"]):
        ok, img = cap.read()
        if not ok:
            break
        if any(e.get("tf") and not e.get("hidden") for e in fr):
            whites[fi] = face_white(img)
            ffb.SAT[fi] = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)[..., 1]
    n, _ = ffb.snap_polys(pos, whites, widen=False)
    for fr in pos["frames"]:
        for e in fr:
            e.pop("tf", None)
    json.dump(pos, open(f"{DIR}/positions.json", "w"), separators=(",", ":"))
    print(f"recortes vueltos a calzar sobre el blanco de su cuadro: {n}")


if __name__ == "__main__":
    main()

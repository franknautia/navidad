"""Reemplaza el polígono de recorte de cada cara por la forma real del espacio blanco del video
(no es un óvalo: el gorro y las manos lo cortan). Escribe el campo "poly" en positions.json."""
import json
import cv2
import numpy as np

DIR = "public/demo"


def main():
    pos = json.load(open(f"{DIR}/positions.json"))
    cap = cv2.VideoCapture(f"{DIR}/arbol_christmas.mp4")
    H, W = pos["height"], pos["width"]
    ok_n = tot = 0
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    for fi in range(pos["frameCount"]):
        ok, fr = cap.read()
        if not ok:
            break
        entries = pos["frames"][fi]
        if not entries:
            continue
        hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)
        # blanco y grises claros (el "?" es gris)
        white = cv2.inRange(hsv, (0, 0, 105), (180, 70, 255))
        for e in entries:
            tot += 1
            cx, cy, w, h = e["x"], e["y"], e["w"], e["h"]
            # zona de búsqueda: el óvalo detectado, un poco más grande
            zone = np.zeros((H, W), np.uint8)
            cv2.ellipse(zone, (int(cx), int(cy)), (int(w * 0.62), int(h * 0.62)), e["rot"], 0, 360, 255, -1)
            m = cv2.bitwise_and(white, zone)
            m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
            n, lab, st, cen = cv2.connectedComponentsWithStats(m)
            if n < 2:
                continue
            # la mancha que contiene (o queda más cerca de) el centro de la cara
            best = max(range(1, n), key=lambda i: st[i, cv2.CC_STAT_AREA] - 3 * np.hypot(cen[i][0] - cx, cen[i][1] - cy))
            comp = (lab == best).astype(np.uint8) * 255
            area = st[best, cv2.CC_STAT_AREA]
            ell_area = np.pi * w * h / 4
            if area < 0.35 * ell_area:
                continue  # no se ve bien: se queda el óvalo
            cs, _ = cv2.findContours(comp, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            filled = np.zeros_like(comp)
            cv2.drawContours(filled, cs, -1, 255, -1)  # rellena el "?" y los ojos
            filled = cv2.dilate(filled, k3, iterations=2)  # cubre el borde suavizado
            cs, _ = cv2.findContours(filled, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            c = max(cs, key=cv2.contourArea)
            poly = cv2.approxPolyDP(c, 0.8, True).reshape(-1, 2).tolist()
            if len(poly) >= 3:
                e["poly"] = poly
                # óvalo demasiado alto (se pegó a la manga o al guante): se rehace desde la mancha blanca
                bx, by, bw, bh = cv2.boundingRect(c)
                if e["h"] / e["w"] > 1.45 and by + bh < H - 2:
                    e["h"] = round(e["w"] * 1.2, 1)
                    e["y"] = round(by + bh - e["h"] / 2, 1)
                    e["x"] = round(bx + bw / 2, 1)
                ok_n += 1
    json.dump(pos, open(f"{DIR}/positions.json", "w"), separators=(",", ":"))
    print(f"forma real del espacio blanco en {ok_n}/{tot} caras")


if __name__ == "__main__":
    main()

"""Ajusta el óvalo de cada cara a la cara blanca real del duende (sin guantes).

El óvalo que viene del seguimiento a veces queda corrido o más grande que la cara blanca
(p. ej. cuando el duende levanta las manos y los guantes blancos se pegan a la cara).
Aquí se mide la cara blanca en el polígono real (se quitan los guantes con una apertura
morfológica), se calcula cuánto hay que mover/escalar el óvalo y ese ajuste se suaviza en el
tiempo por duende dentro de cada toma, para que la cara no tiemble.

Corre después de refine_shape.py y antes de hat_angle.py.
"""
import json
import cv2
import numpy as np

DIR = "public/demo"
WIN = 1  # suavizado: mediana de ± cuadros


def blob_of(e, H, W):
    P = np.array(e["poly"], np.int32)
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [P], 255)
    full = cv2.countNonZero(m)
    if full < 40:
        return None
    k = max(3, int(e["w"] * 0.32)) | 1
    op = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(op)
    if n < 2:
        return None
    i = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    if st[i, cv2.CC_STAT_AREA] < 0.45 * full:
        return None
    x, y, w, h = st[i, :4]
    face = (lab == i).astype(np.uint8) * 255
    return m, face, (x + w / 2, x + w, w, y + h)


def main():
    pos = json.load(open(f"{DIR}/positions.json"))
    cuts = json.load(open(f"{DIR}/marks.json")).get("cuts", [])
    H, W = pos["height"], pos["width"]
    shot_of = lambda fi: sum(1 for c in cuts if c <= fi)
    raw = {}  # (slot, fi) -> (dx, dw, db)
    fixed_poly = 0
    for fi, fr in enumerate(pos["frames"]):
        for e in fr:
            if e.get("hidden") or not e.get("poly") or len(e["poly"]) < 3:
                continue
            r = blob_of(e, H, W)
            if r is None:
                continue
            m, face, (cx, _x1, bw, bottom) = r
            # sin guantes: el polígono se limita a la cara (con un borde para no comerse la orilla)
            d = max(3, int(e["w"] * 0.08))
            keep = cv2.bitwise_and(m, cv2.dilate(face, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (d, d))))
            if cv2.countNonZero(keep) < 0.97 * cv2.countNonZero(m):
                cs, _ = cv2.findContours(keep, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
                c = max(cs, key=cv2.contourArea)
                poly = cv2.approxPolyDP(c, 0.8, True).reshape(-1, 2).tolist()
                if len(poly) >= 3:
                    e["poly"] = poly
                    fixed_poly += 1
            if e.get("interp"):
                continue  # el ajuste se mide solo en cuadros detectados
            raw[(e["slot"], fi)] = ((cx - e["x"]) / e["w"], bw / e["w"], (bottom - (e["y"] + e["h"] / 2)) / e["h"])

    # suavizado por duende y toma; los cuadros sin medida toman el valor más cercano
    moved = 0
    for fi, fr in enumerate(pos["frames"]):
        for e in fr:
            if e.get("hidden"):
                continue
            s, sh = e["slot"], shot_of(fi)
            vals = []
            for d in range(-WIN * 3, WIN * 3 + 1):
                f2 = fi + d
                if (s, f2) in raw and shot_of(f2) == sh:
                    vals.append((abs(d), raw[(s, f2)]))
            if not vals:
                continue
            vals.sort(key=lambda t: t[0])
            near = [v for dd, v in vals if dd <= max(WIN, vals[0][0])]
            dx, dw, db = np.median(np.array(near), axis=0)
            dw = float(np.clip(dw, 0.75, 1.15))
            dx = float(np.clip(dx, -0.25, 0.25))
            db = float(np.clip(db, -0.3, 0.15))
            bottom = e["y"] + e["h"] / 2 + db * e["h"]
            nw, nh = e["w"] * dw, e["h"] * dw
            e["x"] = round(e["x"] + dx * e["w"], 1)
            e["w"], e["h"] = round(nw, 1), round(nh, 1)
            e["y"] = round(bottom - nh / 2, 1)
            moved += 1
    json.dump(pos, open(f"{DIR}/positions.json", "w"), separators=(",", ":"))
    print(f"óvalos ajustados a la cara blanca: {moved} · polígonos sin guantes: {fixed_poly}")


if __name__ == "__main__":
    main()

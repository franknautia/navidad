"""Ajusta el óvalo de cada cara a la cara blanca real del duende (sin guantes).

El óvalo que viene del seguimiento a veces queda corrido o más grande que la cara blanca
(p. ej. cuando el duende levanta las manos y los guantes blancos se pegan a la cara).
La caja final tiene la forma de la cara del duende y su borde de "cejas" queda en el ala del
gorro de cada cuadro, así los ojos nunca quedan tapados por el gorro.
Aquí se mide la cara blanca en el polígono real (se quitan los guantes con una apertura
morfológica), se calcula cuánto hay que mover/escalar el óvalo y ese ajuste se suaviza en el
tiempo por duende dentro de cada toma, para que la cara no tiemble.

Corre después de refine_shape.py y antes de hat_angle.py.
"""
import json
import cv2
import numpy as np

DIR = "public/demo"
ELF_RATIO = 1.08  # igual que lib/elf-shape.ts
ELF_TOP = -0.396  # ala del gorro dentro de la caja (lib/elf-shape.ts)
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
    # ala del gorro: el borde de arriba de la cara blanca en la franja central
    cx = x + w / 2
    band = face[:, max(0, int(cx - 0.2 * w)):int(cx + 0.2 * w) + 1]
    rows = np.where(band.any(axis=1))[0]
    brim = float(rows.min()) if len(rows) else float(y)
    return m, face, (cx, brim, w, y + h)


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
            m, face, (cx, brim, bw, bottom) = r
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
            raw[(e["slot"], fi)] = ((cx - e["x"]) / e["w"], bw / e["w"], (brim - e["y"]) / e["h"])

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
            dx, dw, dt = np.median(np.array(near), axis=0)
            dw = float(np.clip(dw, 0.75, 1.15))
            dx = float(np.clip(dx, -0.25, 0.25))
            dt = float(np.clip(dt, -0.6, 0.1))
            brim = e["y"] + dt * e["h"]
            # caja con la forma de la cara del duende (alto = ancho × ELF_RATIO), con las cejas en el ala del gorro
            nw = e["w"] * dw
            nh = nw * ELF_RATIO
            e["x"] = round(e["x"] + dx * e["w"], 1)
            e["w"], e["h"] = round(nw, 1), round(nh, 1)
            e["y"] = round(brim - ELF_TOP * nh, 1)
            moved += 1
    json.dump(pos, open(f"{DIR}/positions.json", "w"), separators=(",", ":"))
    print(f"óvalos ajustados a la cara blanca: {moved} · polígonos sin guantes: {fixed_poly}")


if __name__ == "__main__":
    main()

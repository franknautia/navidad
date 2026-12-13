"""Recorte real de cada cara, cuadro a cuadro.

- El espacio blanco no es un óvalo (el gorro y las manos lo cortan): se usa su forma real.
- Si dos duendes se tapan, el de adelante conserva su cara completa y al de atrás solo se le
  dibuja la parte que se ve; si casi no se ve, su cara no se dibuja en ese cuadro ("hidden").
- "z": orden de dibujo (más alto = más adelante).
Escribe poly, z y hidden en positions.json.
"""
import json
import cv2
import numpy as np

DIR = "public/demo"


# (slot, desde, hasta): cuadros revisados a mano donde el duende queda detrás de otro
# y la detección tomó el guante del de adelante.
MANUAL_HIDDEN = [(2, 668, 674)]
# (slot, desde, hasta): revisados a mano: el duende asoma detrás de un adorno; se dibuja solo la
# parte de su cara que se ve, aunque sea poca (si no, se veía el blanco sin foto).
MANUAL_PEEK = [(1, 151, 157)]
# (slot, desde, hasta): la detección saltó a la cara del vecino; se rellena en línea recta
# entre el cuadro anterior y el siguiente.
MANUAL_INTERP = [(3, 128, 134), (0, 388, 389)]


# (desde, hasta, {puesto: puesto correcto}): revisado a mano. En la toma 301–338 un duende pasa
# por detrás del otro; el detector unió las dos caras y a partir del 303 le dio al de adelante el
# puesto del de atrás. Aquí cada duende conserva un solo puesto en toda la toma.
MANUAL_RESLOT = [(301, 302, {3: 4, 2: 3})]


def fix_jumps(pos):
    def find(fi, slot):
        return next((e for e in pos["frames"][fi] if e["slot"] == slot), None)

    for a, b, m in MANUAL_RESLOT:
        for fi in range(a, b + 1):
            for e in pos["frames"][fi]:
                e["slot"] = m.get(e["slot"], e["slot"])

    for slot, a, b in MANUAL_INTERP:
        e0, e1 = find(a - 1, slot), find(b + 1, slot)
        for fi in range(a, b + 1):
            e = find(fi, slot)
            if not (e and e0 and e1):
                continue
            t = (fi - a + 1) / (b - a + 2)
            for k in ("x", "y", "w", "h", "rot"):
                e[k] = round(e0[k] + (e1[k] - e0[k]) * t, 1)
            e["interp"] = True


def shape_mask(white, e, H, W):
    zone = np.zeros((H, W), np.uint8)
    cv2.ellipse(zone, (int(e["x"]), int(e["y"])), (int(e["w"] * 0.62), int(e["h"] * 0.62)), e["rot"], 0, 360, 255, -1)
    m = cv2.bitwise_and(white, zone)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    n, lab, st, cen = cv2.connectedComponentsWithStats(m)
    if n < 2:
        return None
    best = max(range(1, n), key=lambda i: st[i, cv2.CC_STAT_AREA] - 3 * np.hypot(cen[i][0] - e["x"], cen[i][1] - e["y"]))
    comp = (lab == best).astype(np.uint8) * 255
    cs, _ = cv2.findContours(comp, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    filled = np.zeros_like(comp)
    cv2.drawContours(filled, cs, -1, 255, -1)  # rellena el "?" y los ojos
    return filled


def to_poly(mask):
    cs, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not cs:
        return None
    c = max(cs, key=cv2.contourArea)
    poly = cv2.approxPolyDP(c, 0.8, True).reshape(-1, 2).tolist()
    return poly if len(poly) >= 3 else None


def main():
    pos = json.load(open(f"{DIR}/positions.json"))
    cap = cv2.VideoCapture(f"{DIR}/arbol_christmas.mp4")
    H, W = pos["height"], pos["width"]
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    fix_jumps(pos)
    stats = {"forma": 0, "tapadas": 0, "ocultas": 0, "total": 0}
    for fi in range(pos["frameCount"]):
        ok, fr = cap.read()
        if not ok:
            break
        entries = pos["frames"][fi]
        if not entries:
            continue
        hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)
        white = cv2.inRange(hsv, (0, 0, 140), (180, 55, 255))  # blanco del óvalo (el "?" gris se rellena después)
        masks = []
        for e in entries:
            stats["total"] += 1
            e.pop("hidden", None)
            m = shape_mask(white, e, H, W)
            ell = np.pi * e["w"] * e["h"] / 4
            area = 0 if m is None else int(cv2.countNonZero(m))
            # óvalo demasiado alto (se pegó a la manga o al guante): se rehace desde la mancha blanca
            if m is not None and area >= 0.35 * ell and e["h"] / e["w"] > 1.45:
                bx, by, bw, bh = cv2.boundingRect(m)
                if by + bh < H - 2:
                    e["h"] = round(e["w"] * 1.2, 1)
                    e["y"] = round(by + bh - e["h"] / 2, 1)
                    e["x"] = round(bx + bw / 2, 1)
            # qué tan "de frente" se ve: detectado de verdad y con mucho blanco = adelante
            e["_vis"] = (0 if e.get("interp") else 1) + area / max(ell, 1)
            masks.append(m)
        # el de adelante se queda con el blanco que comparten
        for e in entries:
            if any(e["slot"] == sl and a <= fi <= b for sl, a, b in MANUAL_HIDDEN):
                e["_vis"] = -1
        order = sorted(range(len(entries)), key=lambda i: -entries[i]["_vis"])
        taken = np.zeros((H, W), np.uint8)
        front = np.zeros((H, W), np.uint8)  # óvalos de las caras ya dibujadas (más adelante)
        for rank, i in enumerate(order):
            e, m = entries[i], masks[i]
            e["z"] = len(order) - rank
            ell = np.pi * e["w"] * e["h"] / 4
            if m is None:
                # sin blanco a la vista: si otro duende ocupa su lugar, está tapado
                zone = np.zeros((H, W), np.uint8)
                cv2.ellipse(zone, (int(e["x"]), int(e["y"])), (int(e["w"] / 2), int(e["h"] / 2)), e["rot"], 0, 360, 255, -1)
                # (o es un cuadro rellenado sin blanco visible: no hay nada que cubrir)
                if e.get("interp") or cv2.countNonZero(cv2.bitwise_and(zone, taken)) > 0.3 * ell:
                    e["hidden"] = True
                    stats["ocultas"] += 1
                del e["_vis"]
                continue
            zone = np.zeros((H, W), np.uint8)
            cv2.ellipse(zone, (int(e["x"]), int(e["y"])), (int(e["w"] / 2), int(e["h"] / 2)), e["rot"], 0, 360, 255, -1)
            if e["_vis"] < 0:  # revisado a mano: va detrás y no se ve
                e["hidden"] = True
                stats["ocultas"] += 1
                del e["_vis"]
                continue
            # cuadro rellenado que quedó detrás de otra cara: no se dibuja (no se cruza con el de adelante)
            if e.get("interp") and cv2.countNonZero(cv2.bitwise_and(zone, front)) > 0.2 * ell:
                e["hidden"] = True
                stats["ocultas"] += 1
                del e["_vis"]
                continue
            before = cv2.countNonZero(m)
            mine = cv2.bitwise_and(m, cv2.bitwise_not(taken))
            left = cv2.countNonZero(mine)
            if left < before * 0.97:
                stats["tapadas"] += 1
            # un cuadro rellenado (sin detección) solo se dibuja si su cara se ve bien;
            # si no, lo que queda suele ser un guante o un brillo del de adelante
            peek = any(e["slot"] == sl and a <= fi <= b for sl, a, b in MANUAL_PEEK)
            if peek and left >= 30:
                poly = to_poly(cv2.dilate(mine, k3, iterations=2))
                if poly:
                    e["poly"] = poly
                    e["peek"] = True
                    stats["forma"] += 1
            elif left < (0.45 if e.get("interp") else 0.08) * ell:
                e["hidden"] = True
                stats["ocultas"] += 1
            elif left >= 0.35 * ell or e.get("interp") or left < before:
                poly = to_poly(cv2.dilate(mine, k3, iterations=2))  # cubre el borde suavizado
                if poly:
                    e["poly"] = poly
                    stats["forma"] += 1
            taken = cv2.bitwise_or(taken, cv2.dilate(m, k3, iterations=2))
            if not e.get("hidden"):
                front = cv2.bitwise_or(front, zone)
            del e["_vis"]
    json.dump(pos, open(f"{DIR}/positions.json", "w"), separators=(",", ":"))
    print(f"caras: {stats['total']} · con forma real: {stats['forma']} · tapadas en parte: {stats['tapadas']} · ocultas: {stats['ocultas']}")


if __name__ == "__main__":
    main()

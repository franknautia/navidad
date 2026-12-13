"""Sigue a los duendes que el detector pierde cuando pasan detrás de otro o salen por un borde
(corre después de fill_gaps.py y antes de extend_tracks.py).

Problema: el detector busca manchas blancas sueltas. Cuando dos caras se tocan ve una sola mancha y
el duende de atrás se queda sin foto (se ve su cara vacía) hasta que se separan.

Aquí, cada tramo de un duende que empieza o termina a mitad de una toma se continúa cuadro a cuadro
con la silueta de la cara (tools/elf_shape.py): mismo tamaño, cerca de donde estaba, sobre el blanco
que no pertenece a las otras caras. Se detiene cuando ahí ya no hay una cara (no hay blanco con esa
forma). La cara seguida va detrás de las demás y solo se pinta su parte visible.
"""
import json
import os

import cv2
import numpy as np

from elf_shape import RATIO, elf_mask, fit

DIR = "public/demo"
MAX_STEPS = 40
MIN_COV = 0.35  # de la parte de la silueta que no tapan otras caras, cuánto debe ser blanco
# (no 1: el gorro o el brazo del duende de adelante también la tapan)
MIN_VIS = 0.08  # y al menos esta fracción de la cara debe verse blanca
MIN_OPEN = 0.08  # fracción de la silueta que debe quedar sin tapar para medir
# (puesto, cuadro, x, y, ancho, margen de búsqueda en anchos de cara): revisado a mano. En 577–581 el duende de atrás asoma tras el de
# adelante moviendo la mano delante de su cara; el seguimiento automático se iba al guante.
# Se da dónde está la cara y aquí solo se afina sobre el blanco.
# En 87–91 el primer duende sube detrás de una rama: se ve su cara entre las agujas antes de que el
# detector lo encuentre (posición medida con la cinta amarilla de su gorro).
MANUAL_KEYS = [(3, 577, 352, 148, 57, 0.15), (3, 578, 350, 148, 57, 0.05), (3, 579, 338, 160, 57, 0.15),
               (3, 580, 320, 167, 60, 0.05), (3, 581, 302, 166, 60, 0.1),
               (1, 87, 206, 258, 76, 0.15), (1, 88, 205, 234, 76, 0.15), (1, 89, 205, 212, 76, 0.15),
               (1, 90, 205, 210, 76, 0.15), (1, 91, 206, 186, 76, 0.15)]
DEBUG = os.environ.get("DEBUG")
STRONG = 0.35  # un solo cuadro recuperado vale si se ve al menos esta parte de la cara
MAX_BLIND = 5  # cuadros seguidos totalmente tapado antes de soltarlo


def to_poly(m):
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not cs:
        return None
    poly = cv2.approxPolyDP(max(cs, key=cv2.contourArea), 0.8, True).reshape(-1, 2).tolist()
    return poly if len(poly) >= 3 else None


def main():
    pos = json.load(open(f"{DIR}/positions.json"))
    cuts = json.load(open(f"{DIR}/marks.json")).get("cuts", [])
    F = pos["frames"]
    H, W = pos["height"], pos["width"]
    shot_of = lambda fi: sum(1 for c in cuts if c <= fi)
    cap = cv2.VideoCapture(f"{DIR}/arbol_christmas.mp4")
    hsvs = []
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        hsvs.append(cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)[..., 1:].copy())
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    k5 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))

    def white_at(f, smax):
        """Blanco de cara con el mismo tono que la cara que se sigue (una luz clara del fondo no cuenta)."""
        w = cv2.inRange(hsvs[f], (0, 140), (smax, 255))
        return cv2.morphologyEx(w, cv2.MORPH_CLOSE, k5, iterations=2)

    def sat_of(f, e):
        m = np.zeros((H, W), np.uint8)
        cv2.fillPoly(m, [np.array(e["poly"], np.int32)], 255)
        m = cv2.bitwise_and(m, cv2.inRange(hsvs[f], (0, 140), (55, 255)))
        v = hsvs[f][..., 0][m > 0]
        return int(min(55, np.percentile(v, 75) + 12)) if len(v) > 20 else 55

    def find(fi, slot):
        return next((e for e in F[fi] if e["slot"] == slot), None) if 0 <= fi < len(F) else None

    def shown(fi, slot):
        """Entrada con foto a la vista. Una entrada oculta cuenta como que falta: si la cara blanca
        sí se ve en ese cuadro (el detector la dio por tapada), se recupera igual."""
        e = find(fi, slot)
        return e if e is not None and not e.get("hidden") else None

    def others_mask(f, slot):
        m = np.zeros((H, W), np.uint8)
        for o in F[f]:
            if o.get("hidden") or o["slot"] == slot:
                continue
            m = cv2.bitwise_or(m, elf_mask(H, W, o, 1.06))
            if o.get("poly"):
                cv2.fillPoly(m, [np.array(o["poly"], np.int32)], 255)
        return m

    keyed = 0
    for slot, f, x, y, w, reach in MANUAL_KEYS:
        if find(f, slot) is not None:
            continue
        neutral = others_mask(f, slot)
        wf = white_at(f, 30)
        w2 = wf.copy()
        w2[neutral > 0] = 128
        guess = {"x": x, "y": y, "w": w, "rot": 0}
        r = fit(w2, guess, scales=[1.0], rots=[0], reach=reach)
        cand = {"slot": slot, "x": round(r[0], 1) if r else x, "y": round(r[1], 1) if r else y,
                "w": w, "h": round(w * RATIO, 1), "rot": 0}
        own = cv2.bitwise_and(cv2.dilate(wf, k3, iterations=2), elf_mask(H, W, cand, 1.06))
        own = cv2.bitwise_and(own, cv2.bitwise_not(cv2.dilate(neutral, k3, iterations=1)))
        poly = to_poly(own)
        if not poly:
            continue
        cand["poly"] = poly
        cand["z"] = min([o.get("z", 0) for o in F[f]] + [1]) - 1
        cand["trk"] = 2
        F[f].append(cand)
        keyed += 1

    # extremos de tramo a mitad de toma
    ends = []
    for fi in range(len(F)):
        for e in F[fi]:
            if e.get("hidden") or e.get("peek") or not e.get("poly") or e.get("trk"):
                continue
            for d in (-1, 1):
                f2 = fi + d
                if 0 <= f2 < len(hsvs) and shot_of(f2) == shot_of(fi) and shown(f2, e["slot"]) is None:
                    ends.append((fi, e["slot"], d))
    added, report = 0, []
    for f0, slot, d in ends:
        prev = find(f0, slot)
        smax = sat_of(f0, prev)
        vel = (0.0, 0.0)
        new, blind, strong = [], 0, False
        for step in range(1, MAX_STEPS + 1):
            f = f0 + d * step
            if not (0 <= f < len(hsvs)) or shot_of(f) != shot_of(f0) or shown(f, slot) is not None:
                break
            neutral = np.zeros((H, W), np.uint8)
            for o in F[f]:
                if o.get("hidden") or o["slot"] == slot:
                    continue
                neutral = cv2.bitwise_or(neutral, elf_mask(H, W, o, 1.06))
                if o.get("poly"):
                    # su recorte, pero solo cerca de su silueta: si se "comió" la cara del perdido, esa parte no cuenta
                    pm = np.zeros((H, W), np.uint8)
                    cv2.fillPoly(pm, [np.array(o["poly"], np.int32)], 255)
                    neutral = cv2.bitwise_or(neutral, cv2.bitwise_and(pm, elf_mask(H, W, o, 1.25)))
            wf = white_at(f, smax)
            w2 = wf.copy()
            w2[neutral > 0] = 128  # las otras caras ni suman ni restan
            guess = dict(prev, x=prev["x"] + vel[0], y=prev["y"] + vel[1])
            r = fit(w2, guess, scales=[0.97, 1.0, 1.03], rots=[prev.get("rot", 0)], reach=0.3)
            if r is None:
                break
            cand = {"slot": slot, "x": round(r[0], 1), "y": round(r[1], 1), "w": round(r[2], 1),
                    "h": round(r[2] * RATIO, 1), "rot": prev.get("rot", 0)}
            S = elf_mask(H, W, cand)
            area = cv2.countNonZero(S)
            free = cv2.bitwise_and(S, cv2.bitwise_not(neutral))
            n_free = cv2.countNonZero(free)
            if area < 30 or cv2.countNonZero(S) < 0.35 * np.pi * cand["w"] * cand["h"] / 4:
                break  # casi toda fuera del cuadro
            if n_free < MIN_OPEN * area:
                # totalmente tapado por otra cara: se mantiene donde iba, sin pintarse
                blind += 1
                if blind > MAX_BLIND:
                    break
                cand.update(x=round(guess["x"], 1), y=round(guess["y"], 1), w=prev["w"], h=prev["h"], hidden=True)
                cand["poly"] = prev["poly"]
            else:
                vis = cv2.countNonZero(cv2.bitwise_and(free, wf))
                if DEBUG:
                    print(f"  puesto {slot} cuadro {f}: libre {n_free / area:.2f} blanco {vis / n_free:.2f}")
                if vis < MIN_COV * n_free or vis < MIN_VIS * area:
                    break  # ahí no hay una cara
                blind = 0
                strong = strong or vis >= STRONG * area
                own = cv2.bitwise_and(cv2.dilate(wf, k3, iterations=2), elf_mask(H, W, cand, 1.06))
                own = cv2.bitwise_and(own, cv2.bitwise_not(cv2.dilate(neutral, k3, iterations=1)))
                poly = to_poly(own)
                if not poly:
                    break
                cand["poly"] = poly
            cand["z"] = min([o.get("z", 0) for o in F[f]] + [1]) - 1
            cand["trk"] = 1
            vel = (float(np.clip(cand["x"] - prev["x"], -0.25 * prev["w"], 0.25 * prev["w"])),
                   float(np.clip(cand["y"] - prev["y"], -0.25 * prev["w"], 0.25 * prev["w"])))
            new.append((f, cand))
            prev = cand
        while new and new[-1][1].get("hidden"):
            new.pop()  # no termina en un tramo tapado
        if len(new) >= 2 or (new and strong):
            for f, c in new:
                F[f][:] = [o for o in F[f] if o["slot"] != slot]  # reemplaza a la entrada oculta, si había
                F[f].append(c)
            added += len(new)
            report.append(f"puesto {slot + 1}: {min(f for f, _ in new)}–{max(f for f, _ in new)}")
    json.dump(pos, open(f"{DIR}/positions.json", "w"), separators=(",", ":"))
    print(f"cuadros recuperados siguiendo al duende perdido: {added} (+{keyed} marcados a mano) · " + ", ".join(report))


if __name__ == "__main__":
    main()

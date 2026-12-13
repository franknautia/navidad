"""La foto aparece desde que asoma el duende, no cuando el detector lo encuentra (corre después de fill_gaps.py).

Problema: cuando un duende sube desde detrás de las ramas (o se va), su cara blanca se ve 4–8 cuadros
antes (o después) de que el detector lo encuentre, y en esos cuadros se veía el blanco sin foto.

Para cada tramo de un duende, hacia atrás desde su primer cuadro (y hacia adelante desde el último),
dentro de la misma toma: se busca su gorro y la parte de arriba de su cara (correlación con el
primer cuadro bueno). Mientras se encuentre y quede blanco de su cara a la vista, la foto se dibuja
recortada a ese blanco. Se detiene en cuanto el gorro no se reconoce o ya no queda blanco.
"""
import json
import os

import cv2
import numpy as np

DIR = "public/demo"
MAX_STEPS = 12  # cuadros como máximo hacia cada lado
MIN_MATCH = 0.62
MAX_JUMP_X, MAX_JUMP_Y = 0.35, 0.8  # salto máximo por cuadro (en anchos de cara); suben/bajan rápido
MIN_MATCH_HAT = 0.68  # solo el gorro (la cara aún tapada por las ramas)
MIN_WHITE = 0.03
DEBUG = os.environ.get("DEBUG")  # fracción de la cara que debe verse de blanco para dibujarla


def load_frames(n):
    cap = cv2.VideoCapture(f"{DIR}/arbol_christmas.mp4")
    out = []
    while len(out) < n:
        ok, fr = cap.read()
        if not ok:
            break
        out.append(fr)
    return out


def white_of(fr):
    hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)
    return cv2.inRange(hsv, (0, 0, 140), (180, 55, 255))  # mismo blanco que refine_shape.py


def to_poly(m):
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not cs:
        return None
    c = max(cs, key=cv2.contourArea)
    poly = cv2.approxPolyDP(c, 0.8, True).reshape(-1, 2).tolist()
    return poly if len(poly) >= 3 else None


def template_box(e, W, H, bottom=0.05):
    # gorro + parte de arriba de la cara: lo primero que asoma y lo último que se va
    x0, x1 = int(e["x"] - 0.65 * e["w"]), int(e["x"] + 0.65 * e["w"])
    y0, y1 = int(e["y"] - 1.05 * e["h"]), int(e["y"] + bottom * e["h"])
    x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W, x1), min(H, y1)
    return x0, y0, x1, y1


def main():
    pos = json.load(open(f"{DIR}/positions.json"))
    cuts = json.load(open(f"{DIR}/marks.json")).get("cuts", [])
    shot_of = lambda fi: sum(1 for c in cuts if c <= fi)  # noqa: E731
    F = pos["frames"]
    H, W = pos["height"], pos["width"]
    last = max((i for i, f in enumerate(F) if f), default=0)
    frames = load_frames(min(len(F), last + MAX_STEPS + 2))
    gray = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in frames]
    whites = [white_of(f) for f in frames]
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))

    def vis(fi, s):
        return next((e for e in F[fi] if e["slot"] == s and not e.get("hidden")), None)

    added = []
    for s in range(pos["slots"]):
        on = [vis(fi, s) is not None for fi in range(len(F))]
        runs, a = [], None
        for fi, v in enumerate(on + [False]):
            if v and a is None:
                a = fi
            if not v and a is not None:
                runs.append((a, fi - 1))
                a = None
        for a, b in runs:
            for start, step in ((a, -1), (b, 1)):
                if vis(start, s).get("trk") == 2:
                    continue  # cuadro marcado a mano (track_missing.py): ahí termina de verdad
                ref = vis(start, s)
                tpls = []
                for bottom, need in ((0.05, MIN_MATCH), (-0.4, MIN_MATCH_HAT)):
                    x0, y0, x1, y1 = template_box(ref, W, H, bottom)
                    if x1 - x0 >= 12 and y1 - y0 >= 8 and start < len(gray):
                        tpls.append((gray[start][y0:y1, x0:x1], ref["x"] - x0, ref["y"] - y0, need))
                if not tpls:
                    continue
                cx, cy = ref["x"], ref["y"]
                f = start
                for _ in range(MAX_STEPS):
                    f += step
                    if f < 0 or f >= len(gray) or shot_of(f) != shot_of(start) or on[f]:
                        break
                    # búsqueda alrededor de la última posición: primero gorro + cara, si no, solo el gorro
                    found = None
                    for tpl, ox, oy, need in tpls:
                        mx, my = int(0.6 * ref["w"]), int(0.9 * ref["h"])
                        sx0 = max(0, int(cx - ox) - mx)
                        sy0 = max(0, int(cy - oy) - my)
                        sx1 = min(W, int(cx - ox) + tpl.shape[1] + mx)
                        sy1 = min(H, int(cy - oy) + tpl.shape[0] + my)
                        win = gray[f][sy0:sy1, sx0:sx1]
                        if win.shape[0] < tpl.shape[0] or win.shape[1] < tpl.shape[1]:
                            continue
                        r = cv2.matchTemplate(win, tpl, cv2.TM_CCOEFF_NORMED)
                        _, score, _, loc = cv2.minMaxLoc(r)
                        if score >= need:
                            found = (sx0 + loc[0] + ox, sy0 + loc[1] + oy, score)
                            break
                    if not found:
                        break
                    px, py = cx, cy
                    cx, cy, score = found
                    # blanco de su cara que se ve en este cuadro (sin el de otros duendes)
                    zone = np.zeros((H, W), np.uint8)
                    cv2.ellipse(zone, (int(cx), int(cy)), (int(ref["w"] / 2), int(ref["h"] / 2)), ref.get("rot", 0), 0, 360, 255, -1)
                    m = cv2.bitwise_and(whites[f], zone)
                    for o in F[f]:
                        if o["slot"] != s and not o.get("hidden") and o.get("poly"):
                            om = np.zeros((H, W), np.uint8)
                            cv2.fillPoly(om, [np.array(o["poly"], np.int32)], 255)
                            m = cv2.bitwise_and(m, cv2.bitwise_not(cv2.dilate(om, k3, iterations=3)))
                    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k3, iterations=2)
                    ell = np.pi * ref["w"] * ref["h"] / 4
                    if cv2.countNonZero(m) < max(15, MIN_WHITE * ell):
                        break
                    if abs(cx - px) > MAX_JUMP_X * ref["w"] or abs(cy - py) > MAX_JUMP_Y * ref["w"]:
                        break
                    if DEBUG:
                        print(f, s, round(score, 2), round(cv2.countNonZero(m) / ell, 2), round(abs(cx - px) / ref["w"], 2), round(abs(cy - py) / ref["w"], 2))
                    poly = to_poly(cv2.dilate(m, k3, iterations=2))
                    if not poly:
                        break
                    n = dict(ref)
                    for key in ("a", "hidden", "peek", "interp", "trk"):
                        n.pop(key, None)
                    n["x"], n["y"] = round(float(cx), 1), round(float(cy), 1)
                    n["poly"] = poly
                    F[f] = [o for o in F[f] if o["slot"] != s] + [n]
                    added.append((f, s))
    for fr in F:
        for e in fr:
            e.pop("trk", None)
    json.dump(pos, open(f"{DIR}/positions.json", "w"), separators=(",", ":"))
    print(f"cuadros con la foto desde que asoma el duende: {len(added)}")


if __name__ == "__main__":
    main()

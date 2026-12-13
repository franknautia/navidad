"""Forma de la cara blanca del duende (la misma de lib/elf-shape.ts) y su ajuste sobre el blanco del video."""
import re

import cv2
import numpy as np

_src = open("lib/elf-shape.ts").read()
SHAPE = np.array([[float(a), float(b)] for a, b in re.findall(r"\[(-?[\d.]+), (-?[\d.]+)\]", _src)], np.float32)
RATIO = float(re.search(r"ELF_RATIO = ([\d.]+)", _src).group(1))
TOP = float(re.search(r"ELF_TOP = (-?[\d.]+)", _src).group(1))
ALPHA = 1.6  # cuánto resta cada pixel no blanco dentro de la forma
BETA = 1.0  # cuánto resta cada pixel blanco pegado por fuera (la forma quedó chica para esa cara)
RING = 1.22  # ancho de esa franja de afuera, en veces la forma
PRIOR = 0.6  # cuánto resta alejarse del lugar de partida (× distancia²/ancho², en veces el área)
SPLIT = 0.10  # la parte de abajo de la cara (desde aquí, en veces el alto) suele estar tapada por ramas o manos
ALPHA_LOW = 0.3  # ahí lo no blanco casi no resta: la forma no se achica por una cara tapada abajo


def elf_poly(cx, cy, w, rot=0.0, grow=1.0):
    h = w * RATIO
    r = np.deg2rad(rot)
    cs, sn = np.cos(r), np.sin(r)
    x, y = SHAPE[:, 0] * w * grow, SHAPE[:, 1] * h * grow
    return np.stack([cx + x * cs - y * sn, cy + x * sn + y * cs], 1)


def elf_mask(H, W, e, grow=1.0):
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.round(elf_poly(e["x"], e["y"], e["w"], e.get("rot", 0), grow)).astype(np.int32)], 255)
    return m


def face_white(fr):
    """Blanco de las caras con el "?" gris ya rellenado."""
    hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)
    w = cv2.inRange(hsv, (0, 0, 140), (180, 55, 255))
    return cv2.morphologyEx(w, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)), iterations=2)


def _best(sig, siglow, wht, cx, cy, x0, y0, w, rot, reach, R, f):
    """Mejor corrimiento de la forma (ancho w, giro rot) dentro de ±reach px. sig y wht están a escala f."""
    ws = w * f
    th, tw = int(ws * RATIO * 0.7) + 3, int(ws * 0.7) + 3
    t = np.zeros((2 * th + 1, 2 * tw + 1), np.float32)
    P = elf_poly(tw + (x0 - cx) * f, th + (y0 - cy) * f, ws, rot)
    cv2.fillPoly(t, [np.round(P).astype(np.int32)], 1)
    area = float(t.sum())
    ring = np.zeros_like(t)
    cv2.fillPoly(ring, [np.round(elf_poly(tw + (x0 - cx) * f, th + (y0 - cy) * f, ws, rot, RING)).astype(np.int32)], 1)
    cv2.fillPoly(ring, [np.round(elf_poly(tw + (x0 - cx) * f, th + (y0 - cy) * f, ws, rot, 1.05)).astype(np.int32)], 0)
    # mitad de abajo de la forma (en su propio giro)
    rr = np.deg2rad(rot)
    ux, uy = -np.sin(rr), np.cos(rr)  # "abajo" de la cara
    ox, oy = tw + (x0 - cx) * f + ux * SPLIT * ws * RATIO, th + (y0 - cy) * f + uy * SPLIT * ws * RATIO
    L = 4 * (th + tw)
    half = np.array([[ox - uy * L, oy + ux * L], [ox + uy * L, oy - ux * L],
                     [ox + uy * L + ux * L, oy - ux * L + uy * L], [ox - uy * L + ux * L, oy + ux * L + uy * L]])
    low = np.zeros_like(t)
    cv2.fillPoly(low, [np.round(half).astype(np.int32)], 1)
    low *= t
    top = t - low
    atop = float(top.sum())
    r = int(reach * f)
    a, b = R - th - r, R - tw - r
    if a < 0 or b < 0 or area < 12 or atop < 6:
        return None
    sl = (slice(a, a + 2 * th + 1 + 2 * r), slice(b, b + 2 * tw + 1 + 2 * r))
    res = (cv2.matchTemplate(sig[sl], top, cv2.TM_CCORR) + cv2.matchTemplate(siglow[sl], low, cv2.TM_CCORR)
           - BETA * cv2.matchTemplate(wht[sl], ring, cv2.TM_CCORR))
    # a igual ajuste se prefiere el lugar de partida: un guante o un brazo blanco cerca no se la llevan
    yy, xx = np.mgrid[0:res.shape[0], 0:res.shape[1]].astype(np.float32)
    res = res - PRIOR * area * ((xx - r) ** 2 + (yy - r) ** 2) / (ws * ws)
    _, mx, _, loc = cv2.minMaxLoc(res)
    # cobertura: cuánto de la parte de arriba de la forma es blanco
    cov = float(cv2.matchTemplate(wht[sl], top, cv2.TM_CCORR)[loc[1], loc[0]]) / atop
    # pico con fracción de pixel (parábola por los vecinos): menos temblor cuadro a cuadro
    lx, ly = float(loc[0]), float(loc[1])
    if 0 < loc[0] < res.shape[1] - 1:
        a, b, c = res[loc[1], loc[0] - 1], mx, res[loc[1], loc[0] + 1]
        if a + c - 2 * b < 0:
            lx += float(np.clip(0.5 * (a - c) / (a + c - 2 * b), -0.5, 0.5))
    if 0 < loc[1] < res.shape[0] - 1:
        a, b, c = res[loc[1] - 1, loc[0]], mx, res[loc[1] + 1, loc[0]]
        if a + c - 2 * b < 0:
            ly += float(np.clip(0.5 * (a - c) / (a + c - 2 * b), -0.5, 0.5))
    # puntaje por pixel a escala real, para comparar tamaños
    return mx / (f * f), x0 + (lx - r) / f, y0 + (ly - r) / f, cov


def fit(white, e, scales=None, rots=None, reach=0.4):
    """Coloca la forma del duende sobre el blanco: máximo de (blanco dentro − ALPHA × no blanco dentro
    − BETA × blanco pegado por fuera).

    El blanco lejos de la forma (guantes, otra cara, fondo claro) no la agranda ni la corre; el blanco
    pegado a su borde sí cuenta en contra, así la forma no queda chica dentro de una cara más grande. Devuelve x, y, w, rot, cobertura (fracción de la forma que es blanca).
    """
    w0 = e["w"]
    f = 1.0 if w0 <= 70 else 70.0 / w0  # las caras grandes se miden a menor escala (más rápido)
    R = int(w0 * f * 2.1) + 8
    cx, cy = int(round(e["x"])), int(round(e["y"]))
    H, W = white.shape
    r0 = int(R / f) + 2
    if not (-w0 < cx < W + w0 and -w0 < cy < H + w0):
        return None
    m = r0 + int(w0) + 2  # margen: el centro puede quedar fuera del cuadro
    pad = cv2.copyMakeBorder(white, m, m, m, m, cv2.BORDER_CONSTANT, value=128)
    crop = pad[cy + m - r0:cy + m + r0 + 1, cx + m - r0:cx + m + r0 + 1]
    if f != 1.0:
        crop = cv2.resize(crop, (2 * R + 1, 2 * R + 1), interpolation=cv2.INTER_AREA)
    else:
        R = r0
    c = crop.astype(np.float32)
    # fuera del cuadro (128): ni suma ni resta
    sig = np.where(np.abs(c - 128) < 40, 0, np.where(c > 128, 1.0, -ALPHA)).astype(np.float32)
    siglow = np.where(sig < 0, -ALPHA_LOW, sig).astype(np.float32)
    wht = (c > 168).astype(np.float32)
    scales = np.arange(0.72, 1.25, 0.04) if scales is None else scales
    rots = np.arange(-30, 31, 6) if rots is None else rots
    best = None

    def tryit(s, rot):
        nonlocal best
        r = _best(sig, siglow, wht, cx, cy, e["x"], e["y"], w0 * s, rot, reach * w0, R, f)
        if r is not None:
            sc = r[0] - 0.002 * abs(rot) * w0 * w0 * s * s  # a igual ajuste, se prefiere derecha
            if best is None or sc > best[0]:
                best = (sc, r[1], r[2], w0 * s, float(rot), r[3], s)

    for s in scales:
        tryit(s, 0)
    if best is None:
        return None
    s0 = best[6]
    if len(rots) > 1:
        for rot in rots:
            if rot != 0:
                tryit(s0, rot)
        if best[4] != 0 and len(scales) > 1:
            for s in (s0 - 0.04, s0 - 0.02, s0 + 0.02, s0 + 0.04):
                tryit(s, best[4])
        elif len(scales) > 1:
            for s in (s0 - 0.02, s0 + 0.02):
                tryit(s, 0)
    return best[1:6]

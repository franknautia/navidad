"""La foto cubre todo su recorte (corre después de hat_angle.py y antes de scene_light.py).

Problema: la foto se dibuja como un rectángulo alrededor de la caja de la cara. Cuando la cara
blanca se sale de esa caja (el duende mira hacia arriba o de perfil, o una mano tapó parte de la cara
y la silueta quedó corrida), el recorte llega más lejos que el rectángulo: la foto termina en un
borde recto y al lado se ve el blanco o la sombra.

Aquí, cuadro a cuadro, se mide cuánto se sale el recorte del rectángulo de la foto (igual que lo
dibuja la pantalla) y la caja se corre y, si hace falta, se agranda lo mínimo para cubrirlo. El
ajuste se suaviza en el tiempo por duende y toma para que la foto no tiemble, y tiene tope: un
recorte que se fue sobre un guante no arrastra la cara.
"""
import json
import math

import numpy as np

DIR = "public/demo"
HALF = 1.18 * 1.06 / 2  # FACE_MARGIN × FACE_ZOOM (lib/types.ts, lib/face-draw.ts)
MAX_SHIFT = 0.14  # corrimiento máximo, en anchos de cara
MAX_SCALE = 1.16
SIGMA = 2.0  # suavizado en cuadros


def deadband(v, d=10.0, knee=6.0):
    """Igual que softDeadband de app/pantalla/page.tsx."""
    t = abs(v) - d
    if t <= 0:
        return 0.0
    return math.copysign(t * t / (2 * knee) if t < knee else t - knee / 2, v)


def clip_poly(e):
    fw = e["w"] * 2
    feather = min(8, max(2, fw * 0.025))
    k = 1.02 + (feather * 0.8) / (fw / 2)
    P = np.array(e["poly"], np.float64)
    return np.array([e["x"], e["y"]]) + (P - [e["x"], e["y"]]) * k


def extents(e):
    """Recorte en el sistema de la foto (girado con el gorro): (umin, umax, vmin, vmax)."""
    a = math.radians(deadband(e.get("hat", 0) or 0))
    P = clip_poly(e) - [e["x"], e["y"]]
    u = P[:, 0] * math.cos(a) + P[:, 1] * math.sin(a)
    v = -P[:, 0] * math.sin(a) + P[:, 1] * math.cos(a)
    return float(u.min()), float(u.max()), float(v.min()), float(v.max())


def shift_for(lo, hi, half):
    """Corrimiento mínimo del centro para que [lo, hi] quepa en [-half, half] (o lo más posible)."""
    if hi - lo >= 2 * half:
        return (lo + hi) / 2
    if hi > half:
        return hi - half
    if lo < -half:
        return lo + half
    return 0.0


def smooth(v, sigma=SIGMA):
    n = len(v)
    if n < 3:
        return list(v)
    r = int(3 * sigma)
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    pad = np.pad(np.array(v, np.float64), r, mode="edge")
    return list(np.convolve(pad, k / k.sum(), mode="valid"))


def main():
    pos = json.load(open(f"{DIR}/positions.json"))
    cuts = json.load(open(f"{DIR}/marks.json")).get("cuts", [])
    F = pos["frames"]
    shot_of = lambda fi: sum(1 for c in cuts if c <= fi)  # noqa: E731

    def vis(fi, s):
        return next((e for e in F[fi] if e["slot"] == s and not e.get("hidden") and e.get("poly") and len(e["poly"]) >= 3), None)

    moved = grown = 0
    for s in range(pos["slots"]):
        runs, cur = [], []
        for fi in range(len(F)):
            e = vis(fi, s)
            if e is not None and (not cur or (cur[-1] == fi - 1 and shot_of(cur[-1]) == shot_of(fi))):
                cur.append(fi)
            else:
                if cur:
                    runs.append(cur)
                cur = [fi] if e is not None else []
        if cur:
            runs.append(cur)
        for run in runs:
            ents = [vis(fi, s) for fi in run]
            du, dv = [], []
            for e in ents:
                u0, u1, v0, v1 = extents(e)
                lim = MAX_SHIFT * e["w"]
                du.append(float(np.clip(shift_for(u0, u1, HALF * e["w"]), -lim, lim)))
                dv.append(float(np.clip(shift_for(v0, v1, HALF * e["h"]), -lim, lim)))
            du, dv = smooth(du), smooth(dv)
            need = []
            for e, a, b in zip(ents, du, dv):
                u0, u1, v0, v1 = extents(e)
                need.append(max(1.0, max(u1 - a, a - u0) / (HALF * e["w"]), max(v1 - b, b - v0) / (HALF * e["h"])))
            need = [min(MAX_SCALE, n) for n in need]
            # el tamaño no baja de golpe: máximo de los cuadros vecinos, suavizado, y nunca menos de lo que hace falta
            wide = [max(need[max(0, i - 2):i + 3]) for i in range(len(need))]
            sc = [max(n, w) for n, w in zip(need, smooth(wide))]
            for e, a, b, k in zip(ents, du, dv, sc):
                if abs(a) < 0.3 and abs(b) < 0.3 and k < 1.004:
                    continue
                ang = math.radians(deadband(e.get("hat", 0) or 0))
                e["x"] = round(e["x"] + a * math.cos(ang) - b * math.sin(ang), 1)
                e["y"] = round(e["y"] + a * math.sin(ang) + b * math.cos(ang), 1)
                moved += 1
                if k >= 1.004:
                    e["w"], e["h"] = round(e["w"] * k, 1), round(e["h"] * k, 1)
                    grown += 1
    json.dump(pos, open(f"{DIR}/positions.json", "w"), separators=(",", ":"))
    print(f"fotos corridas para cubrir su recorte: {moved} · agrandadas: {grown}")


if __name__ == "__main__":
    main()

"""Mide la inclinación del gorro (franja amarilla) de cada duende en positions.json.

Uso: python3 tools/hat_angle.py [--debug carpeta frame1,frame2]
Escribe el campo "hat" (grados, + = horario) en cada entrada de public/demo/positions.json.
"""
import json, math, sys
import cv2
import numpy as np

POS = "public/demo/positions.json"
VIDEO = "public/demo/arbol_christmas.mp4"


def band_angle(hsv, e):
    H, W = hsv.shape[:2]
    cx, cy, w, h = e["x"], e["y"], e["w"], e["h"]
    r = max(w, h)
    x0, x1 = int(max(0, cx - 1.1 * r)), int(min(W, cx + 1.1 * r))
    y0, y1 = int(max(0, cy - 1.3 * r)), int(min(H, cy + 0.05 * h))
    if x1 - x0 < 5 or y1 - y0 < 5:
        return None
    roi = hsv[y0:y1, x0:x1]
    # franja dorada del gorro
    m = cv2.inRange(roi, (15, 110, 140), (35, 255, 255))
    # fuera del óvalo blanco (la franja rodea la parte de arriba)
    poly = np.array([[px - x0, py - y0] for px, py in e["poly"]], np.int32)
    face = np.zeros_like(m)
    cv2.fillPoly(face, [poly], 255)
    face = cv2.dilate(face, np.ones((3, 3), np.uint8))
    m[face > 0] = 0
    n, lab, st, cen = cv2.connectedComponentsWithStats(m)
    best, bd = None, 1e9
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < max(12, 0.01 * w * h):
            continue
        ccx, ccy = cen[i][0] + x0, cen[i][1] + y0
        if ccy > cy:  # la franja va arriba del centro de la cara
            continue
        d = math.hypot(ccx - cx, ccy - (cy - 0.55 * h))
        if d < bd:
            best, bd = i, d
    if best is None or bd > 1.0 * r:
        return None
    ys, xs = np.nonzero(lab == best)
    if len(xs) < 12:
        return None
    pts = np.stack([xs, ys], 1).astype(np.float32)
    pts -= pts.mean(0)
    cov = pts.T @ pts / len(pts)
    ev, evec = np.linalg.eigh(cov)
    if ev[1] < 3 * ev[0]:  # mancha redonda: no es la franja
        return None
    vx, vy = evec[:, 1]
    ang = math.degrees(math.atan2(vy, vx))
    if ang > 90:
        ang -= 180
    if ang < -90:
        ang += 180
    if abs(ang) > 50:
        return None
    return ang, (best, lab, x0, y0)


def main():
    pos = json.load(open(POS))
    debug = "--debug" in sys.argv
    dbg_frames = set()
    if debug:
        out = sys.argv[sys.argv.index("--debug") + 1]
        dbg_frames = {int(x) for x in sys.argv[sys.argv.index("--debug") + 2].split(",")}
    cap = cv2.VideoCapture(VIDEO)
    raw = {}  # slot -> {frame: angle}
    fi = 0
    while True:
        ok, fr = cap.read()
        if not ok or fi >= pos["frameCount"]:
            break
        hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)
        vis = fr.copy() if fi in dbg_frames else None
        for e in pos["frames"][fi]:
            res = band_angle(hsv, e)
            if res is None:
                continue
            ang, (best, lab, x0, y0) = res
            raw.setdefault(e["slot"], {})[fi] = ang
            if vis is not None:
                ys, xs = np.nonzero(lab == best)
                vis[ys + y0, xs + x0] = (255, 0, 255)
                c, s = math.cos(math.radians(ang)), math.sin(math.radians(ang))
                p = (int(e["x"]), int(e["y"]))
                cv2.line(vis, p, (int(p[0] + s * 60), int(p[1] - c * 60)), (0, 0, 255), 2)
        if vis is not None:
            cv2.imwrite(f"{out}/hat{fi}.png", cv2.resize(vis, None, fx=2, fy=2))
        fi += 1
    # rellenar huecos y suavizar por puesto
    total = found = 0
    for f, entries in enumerate(pos["frames"]):
        for e in entries:
            total += 1
            s = raw.get(e["slot"], {})
            num = den = 0.0
            for d in range(-8, 9):
                if f + d in s:
                    k = 9 - abs(d)
                    num += s[f + d] * k
                    den += k
            if den == 0:
                # buscar el valor más cercano en el tiempo (hasta 12 cuadros)
                for d in range(1, 13):
                    v = s.get(f - d, s.get(f + d))
                    if v is not None:
                        num, den = v, 1
                        break
            if den:
                found += 1
                e["hat"] = round(num / den, 1)
            else:
                e.pop("hat", None)
    json.dump(pos, open(POS, "w"), separators=(",", ":"))
    print(f"inclinación del gorro en {found}/{total} caras")


if __name__ == "__main__":
    main()

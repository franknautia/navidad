"""Estabiliza las caras en el tiempo (corre después de fit_face_box.py y antes de hat_angle.py).

Problema: cada cuadro se medía por separado, y el ruido de esa medida (2–8 % del ancho de la
cara) se veía como la foto "resbalando" sobre el duende.

1. Trayectoria: el movimiento cuadro a cuadro sale del flujo óptico (correlación de fase del
   parche cara+gorro), que sigue al dibujo sin retraso. La diferencia entre la medida y ese
   movimiento se suaviza hacia ambos lados en el tiempo, así la cara no se aleja del hueco
   blanco pero tampoco tiembla. El tamaño se suaviza igual.
2. Silueta: el recorte se describe como un radio por ángulo desde el centro estable; cada radio
   pasa por una mediana de 5 cuadros (quita saltos sueltos, respeta oclusiones reales) y un
   suavizado corto.
3. Visible/oculto: se quitan los parpadeos de 1–3 cuadros.
4. Sin fundido: mientras el duende está a la vista su foto va siempre opaca (un fundido dejaba
   ver la cara blanca del duende debajo).

Todo se procesa por tramo: mismo duende, misma toma, cuadros seguidos.
"""
import json
import math

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d, median_filter

DIR = "public/demo"
SIG = 3.0  # suavizado de la corrección (cuadros)
SIG_TF = 1.0  # ídem cuando la medida viene de la silueta (fit_face_box.py)
SIG_W = 2.4  # suavizado del tamaño
TF_SLACK = 0.035  # cuánto puede alejarse el suavizado de la medida con silueta (en veces el ancho)
K = 72  # radios de la silueta
MIN_RUN = 4  # tramos visibles/ocultos más cortos se consideran parpadeo


def load_gray():
    cap = cv2.VideoCapture(f"{DIR}/arbol_christmas.mp4")
    out = []
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        out.append(cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY).astype(np.float32))
    return out


WIN = cv2.createHanningWindow((64, 64), cv2.CV_32F)


def patch(g, cx, cy, s):
    M = np.float32([[64 / s, 0, 32 - cx * 64 / s], [0, 64 / s, 32 - cy * 64 / s]])
    return cv2.warpAffine(g, M, (64, 64), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def runs_of(pos, shot_of):
    seg = {}
    for fi, fr in enumerate(pos["frames"]):
        for e in fr:
            seg.setdefault((e["slot"], shot_of(fi)), []).append((fi, e))
    out = []
    for s in seg.values():
        s.sort(key=lambda t: t[0])
        cur = [s[0]]
        for t in s[1:]:
            if t[0] == cur[-1][0] + 1:
                cur.append(t)
            else:
                out.append(cur)
                cur = [t]
        out.append(cur)
    return out


def track(run, G):
    """Trayectoria = flujo óptico + corrección lenta hacia la medida."""
    n = len(run)
    mx = np.array([e["x"] for _, e in run], float)
    my = np.array([e["y"] for _, e in run], float)
    mw = np.array([e["w"] for _, e in run], float)
    ratio = np.array([e["h"] / e["w"] for _, e in run], float)
    tx, ty = np.zeros(n), np.zeros(n)
    for i in range(1, n):
        (f0, a), (f1, _) = run[i - 1], run[i]
        sc = a["w"] * 1.3
        c = (mx[i - 1], my[i - 1] - 0.15 * a["h"])
        (dx, dy), resp = cv2.phaseCorrelate(patch(G[f0], *c, sc), patch(G[f1], *c, sc), WIN)
        dx, dy = dx * sc / 64, dy * sc / 64
        if resp < 0.15 or math.hypot(dx, dy) > 0.6 * a["w"]:
            dx, dy = mx[i] - mx[i - 1], my[i] - my[i - 1]  # flujo dudoso: se usa la medida
        tx[i], ty[i] = tx[i - 1] + dx, ty[i - 1] + dy
    # medida con la silueta del duende (precisa en cada cuadro): suavizado corto, así un tramo de
    # flujo óptico dudoso (saltos rápidos, desenfoque) no corre la foto de la cara
    sig = SIG_TF if np.mean([1 if e.get("tf") else 0 for _, e in run]) >= 0.8 else SIG
    fx = tx + gaussian_filter1d(mx - tx, sig, mode="nearest")
    fy = ty + gaussian_filter1d(my - ty, sig, mode="nearest")
    fw = gaussian_filter1d(mw, SIG_W, mode="nearest")
    fr = gaussian_filter1d(ratio, SIG_W, mode="nearest")
    # la medida con la silueta manda: el suavizado solo quita el temblor, nunca despega la foto de
    # la cara (en caídas y saltos rápidos el promedio en el tiempo la dejaba atrás)
    tf = np.array([1 if e.get("tf") else 0 for _, e in run], bool)
    lim = np.maximum(1.0, TF_SLACK * mw)
    fx = np.where(tf, np.clip(fx, mx - lim, mx + lim), fx)
    fy = np.where(tf, np.clip(fy, my - lim, my + lim), fy)
    fw = np.where(tf, np.clip(fw, mw * (1 - TF_SLACK), mw * (1 + TF_SLACK)), fw)
    for i, (_, e) in enumerate(run):
        e["x"], e["y"] = round(float(fx[i]), 1), round(float(fy[i]), 1)
        e["w"] = round(float(fw[i]), 1)
        e["h"] = round(float(fw[i] * fr[i]), 1)


ANG = np.linspace(0, 2 * math.pi, K, endpoint=False)


def radii(e):
    """Distancia del centro al borde del recorte en K direcciones (primera salida del polígono)."""
    P = np.array(e["poly"], np.float32)
    x0, y0 = np.floor(P.min(0)) - 2
    x1, y1 = np.ceil(P.max(0)) + 2
    w, h = int(x1 - x0), int(y1 - y0)
    if w < 4 or h < 4:
        return None
    m = np.zeros((h, w), np.uint8)
    cv2.fillPoly(m, [np.round(P - (x0, y0)).astype(np.int32)], 1)
    cx, cy = e["x"] - x0, e["y"] - y0
    if not (0 <= int(cx) < w and 0 <= int(cy) < h) or not m[int(cy), int(cx)]:
        return None
    rmax = math.hypot(w, h)
    t = np.arange(0, rmax, 0.5)
    xs = cx + np.outer(np.cos(ANG), t)
    ys = cy + np.outer(np.sin(ANG), t)
    inside = np.zeros_like(xs, bool)
    ok = (xs >= 0) & (xs < w) & (ys >= 0) & (ys < h)
    inside[ok] = m[ys[ok].astype(int), xs[ok].astype(int)] > 0
    out = np.argmax(~inside, axis=1)  # primer punto afuera
    return t[np.maximum(out - 1, 0)] + 0.5


def smooth_shape(run):
    R = [radii(e) for _, e in run]
    idx = [i for i, r in enumerate(R) if r is not None]
    if len(idx) < 3:
        return 0
    A = np.array([R[i] / run[i][1]["w"] for i in idx])  # en unidades del ancho: el zoom no cuenta como cambio
    A = median_filter(A, size=(5, 1), mode="nearest")
    A = gaussian_filter1d(A, 0.8, axis=0, mode="nearest")
    A = gaussian_filter1d(A, 0.7, axis=1, mode="wrap")  # borde sin dientes
    for k, i in enumerate(idx):
        e = run[i][1]
        r = A[k] * e["w"]
        e["poly"] = [[round(e["x"] + float(rr * math.cos(a)), 1), round(e["y"] + float(rr * math.sin(a)), 1)] for rr, a in zip(r, ANG)]
    return len(idx)


def state_runs(st, shot_of):
    runs, i = [], 0
    while i < len(st):
        j = i
        while j + 1 < len(st) and st[j + 1] == st[i] and shot_of(j + 1) == shot_of(i):
            j += 1
        runs.append([st[i], i, j])
        i = j + 1
    return runs


def deflicker(pos, shot_of):
    F = pos["frames"]
    changed = 0
    for s in range(pos["slots"]):
        ent = [next((e for e in fr if e["slot"] == s), None) for fr in F]
        st = [None if e is None else ("H" if e.get("hidden") else "V") for e in ent]
        # 1) visible un instante junto a un tramo oculto (y sin otro visible al lado) → oculto
        R = state_runs(st, shot_of)
        for k, (v, a, b) in enumerate(R):
            if v != "V" or b - a + 1 >= MIN_RUN:
                continue
            nb = [R[k - 1] if k and shot_of(R[k - 1][2]) == shot_of(a) else None,
                  R[k + 1] if k + 1 < len(R) and shot_of(R[k + 1][1]) == shot_of(b) else None]
            states = [r[0] if r else None for r in nb]
            if "H" in states and "V" not in states:
                for f in range(a, b + 1):
                    st[f] = "H"
        # 2) oculto un instante entre dos tramos visibles de la misma toma → visible
        R = state_runs(st, shot_of)
        for k, (v, a, b) in enumerate(R):
            if v != "H" or b - a + 1 >= MIN_RUN or k == 0 or k + 1 >= len(R):
                continue
            if R[k - 1][0] == "V" and R[k + 1][0] == "V" and shot_of(R[k - 1][2]) == shot_of(a) == shot_of(R[k + 1][1]):
                for f in range(a, b + 1):
                    st[f] = "V"
        for f, e in enumerate(ent):
            if e is None:
                continue
            want = st[f] == "H"
            if bool(e.get("hidden")) != want:
                changed += 1
                if want:
                    e["hidden"] = True
                else:
                    e.pop("hidden", None)
        # 3) sin fundido: una cara a medio fundir deja ver el hueco blanco del duende, que sigue
        #    en pantalla. La foto queda opaca mientras su duende está visible.
        for e in ent:
            if e is not None:
                e.pop("a", None)
    return changed


def main():
    pos = json.load(open(f"{DIR}/positions.json"))
    cuts = json.load(open(f"{DIR}/marks.json")).get("cuts", [])
    shot_of = lambda fi: sum(1 for c in cuts if c <= fi)
    G = load_gray()
    nt = ns = 0
    for run in runs_of(pos, shot_of):
        if len(run) >= 4:
            track(run, G)
            nt += 1
        ns += smooth_shape(run)
    nf = deflicker(pos, shot_of)
    json.dump(pos, open(f"{DIR}/positions.json", "w"), separators=(",", ":"))
    print(f"tramos estabilizados: {nt} · siluetas suavizadas: {ns} · parpadeos corregidos: {nf}")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Detecta los óvalos blancos de las caras en el video base, cuadro por cuadro.

Uso: python3 tools/detect_faces.py public/demo/arbol_christmas.mp4 public/demo/detections.json

Busca zonas blancas de baja saturación (HSV: S<55, V>140) con forma de óvalo,
filtra por área, proporción y solidez, y agrupa las detecciones en "tramos"
(tracks) que se siguen de un cuadro al siguiente. La revisión final y la
asignación de puestos se hace en /admin/marcar.
"""
import json, sys, math
import cv2
import numpy as np

import os
S_MAX = int(os.environ.get("S_MAX", 55))
V_MIN = int(os.environ.get("V_MIN", 140))
OPEN_FRAC = float(os.environ.get("OPEN_FRAC", 0.02))


def detect(frame):
    h, w = frame.shape[:2]
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    # OpenCV: S y V en 0..255
    mask = ((hsv[..., 1] < S_MAX) & (hsv[..., 2] > V_MIN)).astype(np.uint8) * 255
    # apertura: separa la cara de guantes o cuellos blancos que la tocan por un puente fino
    k = max(3, int(round(h * OPEN_FRAC)) | 1)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    out = []
    for c in contours:
        area = cv2.contourArea(c)
        if area < 0.0008 * w * h or area > 0.25 * w * h or len(c) < 8:
            continue
        hull = cv2.convexHull(c)
        if len(hull) < 5:
            continue
        hull_area = cv2.contourArea(hull)
        solidity = area / max(hull_area, 1)
        pts = hull.reshape(-1, 2)
        # óvalo cortado por el borde del cuadro: se ajusta la elipse solo con los puntos interiores
        inner = pts[(pts[:, 0] > 2) & (pts[:, 0] < w - 3) & (pts[:, 1] > 2) & (pts[:, 1] < h - 3)]
        at_border = len(inner) < len(pts)
        fit_pts = inner if at_border and len(inner) >= 6 else pts
        (cx, cy), (ew, eh), ang = cv2.fitEllipse(fit_pts.reshape(-1, 1, 2).astype(np.float32))
        minor, major = sorted((ew, eh))
        ratio = minor / max(major, 1)
        ell_area = math.pi * ew * eh / 4
        fill = hull_area / max(ell_area, 1)  # cuán "óvalo" es el casco convexo
        if at_border:
            if ratio < 0.45 or solidity < 0.75 or not (0.25 < fill < 1.15) or minor < 0.12 * h or major > 1.2 * h:
                continue
        elif ratio < 0.45 or solidity < 0.65 or not (0.75 < fill < 1.15):
            continue
        # giro normalizado a [-45, 45]: la cara se asume casi vertical
        rot = ang if ew <= eh else ang - 90
        while rot > 45:
            rot -= 90
        while rot < -45:
            rot += 90
        if abs(rot) > 30 and ratio < 0.8:
            continue
        poly = cv2.approxPolyDP(hull, 1.0, True).reshape(-1, 2)
        out.append({
            "x": round(cx, 1), "y": round(cy, 1),
            "w": round(minor, 1), "h": round(major, 1),
            "rot": round(rot, 1),
            "score": round(solidity * ratio, 3),
            "poly": poly.astype(int).tolist(),
        })
    return out


def main():
    src, dst = sys.argv[1], sys.argv[2]
    cap = cv2.VideoCapture(src)
    fps = cap.get(cv2.CAP_PROP_FPS)
    W = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)); H = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    frames = []
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        frames.append(detect(fr))

    # Seguimiento simple: cada detección se une al tramo activo más cercano.
    tracks, active, next_id = {}, {}, 0
    for fi, dets in enumerate(frames):
        used = set()
        new_active = {}
        pairs = []
        for di, d in enumerate(dets):
            for tid, (lf, ld) in active.items():
                dist = math.hypot(d["x"] - ld["x"], d["y"] - ld["y"])
                gap = fi - lf
                lim = max(ld["w"], d["w"]) * (0.9 + 0.3 * gap)
                size_ok = 0.6 < d["w"] / max(ld["w"], 1) < 1.6
                if dist < lim and size_ok:
                    pairs.append((dist, di, tid))
        pairs.sort()
        taken_t = set()
        for dist, di, tid in pairs:
            if di in used or tid in taken_t:
                continue
            used.add(di); taken_t.add(tid)
            dets[di]["track"] = tid
            new_active[tid] = (fi, dets[di])
        for di, d in enumerate(dets):
            if di not in used:
                d["track"] = next_id
                new_active[next_id] = (fi, d)
                next_id += 1
        # mantener tramos hasta 3 cuadros sin ver
        for tid, (lf, ld) in active.items():
            if tid not in new_active and fi - lf <= 3:
                new_active[tid] = (lf, ld)
        active = new_active

    # resumen de tramos
    summary = {}
    for fi, dets in enumerate(frames):
        for d in dets:
            t = summary.setdefault(d["track"], {"id": d["track"], "start": fi, "end": fi, "count": 0})
            t["end"] = fi; t["count"] += 1
    track_list = sorted(summary.values(), key=lambda t: t["start"])

    json.dump({"fps": fps, "width": W, "height": H, "frameCount": len(frames),
               "frames": frames, "tracks": track_list}, open(dst, "w"), separators=(",", ":"))
    maxc = max((len(f) for f in frames), default=0)
    print(f"{len(frames)} cuadros, {fps} fps, {W}x{H}; tramos: {len(track_list)}; "
          f"máx. caras en un cuadro: {maxc}")
    long = [t for t in track_list if t["count"] >= 6]
    print(f"tramos de 6+ cuadros: {len(long)}")


if __name__ == "__main__":
    main()

"""Detecta los cortes de escena (tomas) del video: cambios bruscos de imagen o de colores."""
import cv2
import numpy as np


def find_shots(video):
    cap = cv2.VideoCapture(video)
    prev_g = prev_h = None
    diffs, corr = [], []
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        small = cv2.resize(fr, (64, 36))
        g = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY).astype(np.float32)
        hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)
        h = cv2.calcHist([hsv], [0, 1], None, [30, 16], [0, 180, 0, 256])
        cv2.normalize(h, h)
        diffs.append(0.0 if prev_g is None else float(np.abs(g - prev_g).mean()))
        corr.append(1.0 if prev_h is None else cv2.compareHist(prev_h, h, cv2.HISTCMP_CORREL))
        prev_g, prev_h = g, h
    d = np.array(diffs)
    n = len(d)
    cand = [i for i in range(2, n - 2) if d[i] > 18 and d[i] > 2.5 * np.median(d[max(0, i - 6):i + 7])]
    cand += [i for i in range(1, n) if corr[i] < 0.55]
    cuts = [0]
    for c in sorted(cand):
        if c - cuts[-1] > 6:
            cuts.append(c)
    return cuts, n


if __name__ == "__main__":
    cuts, n = find_shots("public/demo/arbol_christmas.mp4")
    print("tomas:", len(cuts), cuts, "cuadros:", n)

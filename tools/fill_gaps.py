"""Mantiene cada foto pegada a su duende cuando el seguimiento se corta (corre después de stabilize.py).

Problema: al empezar un barrido de cámara los duendes saltan de lugar en un solo cuadro. El
detector los ve, pero como "duendes nuevos" sin puesto, y en ese cuadro se veían las caras
blancas. Aquí, si en el cuadro f desaparecen caras que estaban en f-1 y en f hay el mismo número
de detecciones sin puesto, se emparejan de izquierda a derecha (el grupo se movió junto) y cada
foto sigue en su duende: misma silueta, movida y escalada según su detección.
"""
import json

DIR = "public/demo"
MIN_SCORE = 0.7
MIN_W = 40  # px en el video de 640


def center(q):
    return q["x"], q["y"]


def nearest(dets, x, y):
    return min(dets, key=lambda q: (q["x"] - x) ** 2 + (q["y"] - y) ** 2) if dets else None


def main():
    pos = json.load(open(f"{DIR}/positions.json"))
    det = json.load(open(f"{DIR}/detections.json"))
    slots = json.load(open(f"{DIR}/marks.json"))["slots"]
    F = pos["frames"]
    filled = []
    for f in range(1, len(F)):
        here = {e["slot"] for e in F[f]}
        # duendes que estaban en f-1 (a la vista o tapados un momento) y en f ya no tienen cara
        lost_slots = sorted({e["slot"] for e in F[f - 1]} - here)
        if not lost_slots:
            continue
        free = [q for q in det["frames"][f]
                if slots.get(str(q.get("track")), -1) < 0 and q["score"] >= MIN_SCORE and q["w"] >= MIN_W]
        if len(free) != len(lost_slots):
            continue
        # última vez que se vio cada cara entera (no asomando), con su detección (para saber cuánto se movió y creció)
        lost, before = [], []
        for s_ in lost_slots:
            for g in range(f - 1, max(-1, f - 13), -1):
                e = next((x for x in F[g] if x["slot"] == s_ and not x.get("hidden") and not x.get("peek")), None)
                own = [q for q in det["frames"][g] if slots.get(str(q.get("track")), -1) == s_]
                if e and own:
                    lost.append(e)
                    before.append(nearest(own, e["x"], e["y"]))
                    break
        if len(lost) != len(lost_slots):
            continue
        pairs = list(zip(sorted(zip(lost, before), key=lambda t: t[0]["x"]), sorted(free, key=lambda q: q["x"])))
        # el grupo debe conservar su orden y separación (no es otro grupo de duendes)
        ok = all(0.5 < q["w"] / b["w"] < 2 for (e, b), q in pairs)
        if not ok:
            continue
        for (e, b), q in pairs:
            k = q["w"] / b["w"]
            ox, oy = e["x"] - b["x"], e["y"] - b["y"]  # la silueta no está centrada en la detección
            nx, ny = q["x"] + ox * k, q["y"] + oy * k
            n = dict(e)
            n["x"], n["y"] = round(nx, 1), round(ny, 1)
            n["w"], n["h"] = round(e["w"] * k, 1), round(e["h"] * k, 1)
            n["poly"] = [[round(nx + (px - e["x"]) * k, 1), round(ny + (py - e["y"]) * k, 1)] for px, py in e["poly"]]
            n.pop("a", None)
            n.pop("hidden", None)
            n.pop("peek", None)
            F[f] = [x for x in F[f] if x["slot"] != e["slot"]] + [n]
            filled.append((f, e["slot"]))
    json.dump(pos, open(f"{DIR}/positions.json", "w"), separators=(",", ":"))
    print(f"caras mantenidas en su duende: {len(filled)} ·", sorted({f for f, _ in filled}))


if __name__ == "__main__":
    main()

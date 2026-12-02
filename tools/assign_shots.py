"""Asigna un puesto (persona) a cada duende, toma por toma.

Reglas:
- En una toma, cada duende tiene una sola persona: si se pierde y reaparece cerca, sigue siendo el mismo.
- En una toma, duendes distintos tienen personas distintas (si salen 4, se usan 4).
- Se reparte para que todos salgan lo mismo: cada duende toma el puesto con menos pantalla acumulada.
Usa marks.json actual para saber qué tramos son caras reales (puesto >= 0) y lo reescribe.
"""
import json
import math
import sys

sys.path.insert(0, "tools")
from shots import find_shots  # noqa: E402

DIR = "public/demo"
SLOTS = 5
MIN_W = 24  # px en el video de 640
# revisados a mano: guantes y nieve que el detector confundió con caras
FALSE_TRACKS = {177, 196, 242, 249}


def main():
    det = json.load(open(f"{DIR}/detections.json"))
    marks = json.load(open(f"{DIR}/marks.json"))
    real = {int(k) for k, v in marks["slots"].items() if v >= 0}
    # caras muy chicas en promedio = luces o reflejos, no duendes
    widths = {}
    for dets in det["frames"]:
        for d in dets:
            widths.setdefault(d.get("track"), []).append(d["w"])
    real = {t for t in real if sum(widths[t]) / len(widths[t]) >= MIN_W and t not in FALSE_TRACKS}
    cuts, _ = find_shots(f"{DIR}/arbol_christmas.mp4")
    shot_of = lambda f: max(i for i, c in enumerate(cuts) if c <= f)  # noqa: E731

    tracks = {}
    for fi, dets in enumerate(det["frames"]):
        for d in dets:
            t = d.get("track")
            if t not in real:
                continue
            tr = tracks.setdefault(t, {"id": t, "frames": []})
            tr["frames"].append((fi, d))
    for tr in tracks.values():
        tr["start"], tr["end"] = tr["frames"][0][0], tr["frames"][-1][0]
        tr["first"], tr["last"] = tr["frames"][0][1], tr["frames"][-1][1]
        # la toma donde el tramo pasa más tiempo
        cnt = {}
        for fi, _ in tr["frames"]:
            cnt[shot_of(fi)] = cnt.get(shot_of(fi), 0) + 1
        tr["shot"] = max(cnt, key=cnt.get)
        tr["screen"] = sum(d["w"] * d["h"] for _, d in tr["frames"]) / (det["width"] * det["height"])

    exposure = [0.0] * SLOTS
    taken = {}  # puesto -> lista de (inicio, fin) ya ocupados, en todo el video
    out = {}
    report = []
    for si in range(len(cuts)):
        ts = sorted((t for t in tracks.values() if t["shot"] == si), key=lambda t: t["start"])
        if not ts:
            continue
        # unir tramos del mismo duende (se pierde y reaparece cerca)
        elves = []
        for t in ts:
            best, bs = None, 1e9
            for e in elves:
                last = e[-1]
                if last["end"] >= t["start"]:
                    continue  # se solapan en el tiempo: son duendes distintos
                gap = t["start"] - last["end"]
                p, q = last["last"], t["first"]
                dist = math.hypot(p["x"] - q["x"], p["y"] - q["y"]) / max(p["w"], q["w"])
                ratio = q["w"] / p["w"]
                if dist < 0.9 + 0.04 * gap and 0.5 < ratio < 2 and gap <= 36:
                    s = dist + gap * 0.02
                    if s < bs:
                        best, bs = e, s
            if best is not None:
                best.append(t)
            else:
                elves.append([t])
        # un puesto distinto por duende; el más visible elige primero el puesto menos usado
        info = []
        for e in elves:
            info.append({
                "tracks": e,
                "start": e[0]["start"], "end": e[-1]["end"],
                "x": e[0]["first"]["x"],
                "screen": sum(t["screen"] for t in e),
            })
        used = set()
        for el in sorted(info, key=lambda i: -i["screen"]):
            # primero puestos que no salieron en esta toma (que una cara no salte a otro duende)
            order = sorted(range(SLOTS), key=lambda s: (s in used, exposure[s]))
            free = [s for s in order if all(el["end"] < a or el["start"] > b for a, b in taken.get(s, []))]
            s = free[0] if free else order[0]
            el["slot"] = s
            used.add(s)
            taken.setdefault(s, []).append((el["start"], el["end"]))
            exposure[s] += el["screen"]
            for t in el["tracks"]:
                out[str(t["id"])] = s
        report.append(f"toma {si} (cuadros {cuts[si]}–{cuts[si+1]-1 if si+1 < len(cuts) else '…'}): "
                      + ", ".join(f"duende x={round(i['x'])}→puesto {i['slot']+1}" for i in sorted(info, key=lambda i: i['x'])))
    slots = {k: (out.get(k, -1)) for k in marks["slots"]}
    for k in out:
        slots[k] = out[k]
    marks["slots"] = slots
    marks["cuts"] = cuts
    json.dump(marks, open(f"{DIR}/marks.json", "w"), indent=1)
    print("\n".join(report))
    tot = sum(exposure)
    print("pantalla por puesto:", " · ".join(f"{i+1}: {100*e/tot:.0f}%" for i, e in enumerate(exposure)))


if __name__ == "__main__":
    main()

"""Ajusta el óvalo de cada cara a la cara blanca real del duende (sin guantes).

El óvalo que viene del seguimiento a veces queda corrido o más grande que la cara blanca
(p. ej. cuando el duende levanta las manos y los guantes blancos se pegan a la cara).
La caja final tiene la forma de la cara del duende y su borde de "cejas" queda en el ala del
gorro de cada cuadro, así los ojos nunca quedan tapados por el gorro.
Aquí se coloca la silueta conocida de la cara del duende (tools/elf_shape.py) sobre el blanco de
cada cuadro: el blanco que queda fuera de la silueta (guantes, la cara de otro duende, fondo claro)
no la agranda ni la corre. Si la cara está tapada en parte (un adorno, un brazo) el tamaño se toma
de los cuadros vecinos y solo se busca la posición. Donde no se puede (sin ningún cuadro bueno en
el tramo) se usa la medida anterior: la mancha blanca del polígono sin guantes.
El ajuste se suaviza en el tiempo por duende dentro de cada toma, para que la cara no tiemble, y
el recorte de la foto se limita a esa silueta: la foto no se pinta sobre guantes ni sobre el vecino.

Corre después de refine_shape.py y antes de stabilize.py.
"""
import json
import cv2
import numpy as np

from elf_shape import elf_mask, face_white, fit

DIR = "public/demo"
ELF_RATIO = 1.08  # igual que lib/elf-shape.ts
ELF_TOP = -0.396  # ala del gorro dentro de la caja (lib/elf-shape.ts)
WIN = 1  # suavizado: mediana de ± cuadros
GOOD = 0.9  # fracción de la silueta que debe ser blanca para creerle al tamaño medido
SAT = {}  # saturación de cada cuadro (para separar la cara blanca de un fondo claro)
GROW = 1.08  # el recorte puede pasar un poco de la silueta (borde suavizado de la cara)


def template_fits(pos, shot_of):
    """(slot, fi) -> (x, y, w, rot) de la silueta del duende sobre el blanco de ese cuadro."""
    cap = cv2.VideoCapture(f"{DIR}/arbol_christmas.mp4")
    first, whites = {}, {}
    for fi, fr in enumerate(pos["frames"]):
        ok, img = cap.read()
        if not ok:
            break
        ents = [e for e in fr if not e.get("hidden") and e.get("poly")]
        if not ents:
            continue
        whites[fi] = face_white(img)
        SAT[fi] = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)[..., 1]
        for e in ents:
            r = fit(whites[fi], e)
            if not r:
                continue
            if e.get("interp"):
                # cuadro rellenado (sin detección): solo si calza bien y no es la cara de otro duende
                other = any(o is not e and not o.get("interp") and np.hypot(o["x"] - r[0], o["y"] - r[1]) < 0.6 * o["w"] for o in fr)
                if other or r[4] < 0.95:
                    continue
            first[(e["slot"], fi)] = (e, r)
    # Una mano o un adorno delante de la cara hacen que la silueta calce "bien" en la parte libre y
    # quede chica. Si los cuadros cercanos del mismo duende la miden más grande, se prueba ese tamaño
    # y se acepta solo si cubre bastante más blanco (una cara realmente más chica no gana blanco).
    H, W = pos["height"], pos["width"]
    upsized = 0
    for _ in range(2):
        new = {}
        for (s, fi), (e, r) in first.items():
            ws = [first[(s, f)][1][2] for f in range(fi - 25, fi + 26)
                  if (s, f) in first and shot_of(f) == shot_of(fi) and first[(s, f)][1][4] >= GOOD]
            if len(ws) < 5:
                continue
            hi = float(np.percentile(ws, 80))
            if r[2] >= 0.87 * hi:
                continue
            w2 = whites[fi].copy()
            for o in pos["frames"][fi]:
                if o is not e and (o["slot"], fi) in first:
                    q = first[(o["slot"], fi)][1]
                    w2[elf_mask(H, W, {"x": q[0], "y": q[1], "w": q[2], "rot": q[3]}, 1.04) > 0] = 128
            rb = fit(w2, e, scales=[hi * k / e["w"] for k in (0.9, 1.0)], rots=[0], reach=0.5)
            if not rb or rb[4] < 0.55:
                continue
            cnt = lambda q: cv2.countNonZero(cv2.bitwise_and(
                (w2 == 255).astype(np.uint8), elf_mask(H, W, {"x": q[0], "y": q[1], "w": q[2], "rot": q[3]})))
            # bastante más blanco, o algo más de blanco con la silueta grande casi llena (una cara
            # realmente más chica dejaría la silueta grande medio vacía)
            gain = cnt(rb) / max(1, cnt(r))
            if gain >= 1.3 or (gain >= 1.1 and rb[4] >= 0.8):
                new[(s, fi)] = (e, (rb[0], rb[1], rb[2], rb[3], max(rb[4], GOOD)))
        first.update(new)
        upsized += len(new)
    print(f"siluetas agrandadas al tamaño de sus cuadros vecinos: {upsized}")
    # tamaño de referencia: mediana de los cuadros buenos cercanos del mismo duende en la misma toma
    out = {}
    for (s, fi), (e, r) in first.items():
        near = [first[(s, f)][1] for f in range(fi - 8, fi + 9)
                if (s, f) in first and shot_of(f) == shot_of(fi) and first[(s, f)][1][4] >= GOOD]
        if not near:
            continue
        wref = float(np.median([n[2] for n in near]))
        if r[4] >= GOOD and abs(r[2] / wref - 1) <= 0.08:
            out[(s, fi)] = r[:4]
            continue
        # tapada en parte: tamaño de los vecinos, solo se busca dónde va
        rot = float(np.median([n[3] for n in near]))
        r2 = fit(whites[fi], e, scales=[wref / e["w"]], rots=[rot])
        if r2 and r2[4] >= 0.5:
            out[(s, fi)] = r2[:4]
    return out, whites


def blob_of(e, H, W):
    P = np.array(e["poly"], np.int32)
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [P], 255)
    full = cv2.countNonZero(m)
    if full < 40:
        return None
    k = max(3, int(e["w"] * 0.32)) | 1
    op = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(op)
    if n < 2:
        return None
    i = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    if st[i, cv2.CC_STAT_AREA] < 0.45 * full:
        return None
    x, y, w, h = st[i, :4]
    face = (lab == i).astype(np.uint8) * 255
    # ala del gorro: el borde de arriba de la cara blanca en la franja central
    cx = x + w / 2
    band = face[:, max(0, int(cx - 0.2 * w)):int(cx + 0.2 * w) + 1]
    rows = np.where(band.any(axis=1))[0]
    brim = float(rows.min()) if len(rows) else float(y)
    return m, face, (cx, brim, w, y + h)


TRUST = 0.7  # fracción blanca de la silueta para confiar en ella como tope del recorte
WIDEN = 1.10  # cuánto puede crecer la caja cuando la cara se ve más ancha que la silueta
REACH = 1.6  # hasta dónde puede llegar el recorte fuera de la silueta, si ahí termina el blanco


def reach_limit(white, e, H, W):
    """Zona donde puede ir la foto: la silueta (× GROW) y, en las direcciones donde el blanco de la
    cara sigue un poco más allá de la silueta y termina antes de REACH, hasta ese borde. Donde el
    blanco sigue de largo (un guante, fondo claro) se queda en la silueta.
    Devuelve (máscara, cuánto sobresale la cara a la izquierda, a la derecha) en veces la silueta."""
    cx, cy, w = e["x"], e["y"], e["w"]
    maxr = int(w * ELF_RATIO * 0.75 * REACH) + 4
    NA = 120
    sil = elf_mask(H, W, e, 1.0)
    pad = maxr + 2
    silp = cv2.copyMakeBorder(sil, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=0)
    whp = cv2.copyMakeBorder(white, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=0)
    c = (cx + pad, cy + pad)
    ps = cv2.warpPolar(silp, (maxr, NA), c, maxr, cv2.WARP_POLAR_LINEAR | cv2.INTER_NEAREST) > 0
    pw = cv2.warpPolar(whp, (maxr, NA), c, maxr, cv2.WARP_POLAR_LINEAR | cv2.INTER_NEAREST) > 0
    rs = ps.sum(1).astype(np.float32)
    g = np.ones(NA, np.float32)  # dónde termina el blanco, en veces el radio de la silueta
    for i in range(NA):
        r0 = int(rs[i] * 0.75)
        r1 = min(maxr - 2, int(rs[i] * REACH))
        if rs[i] < 3 or not pw[i, r0]:
            continue
        for r in range(r0, r1 + 1):
            if not pw[i, r] and not pw[i, r + 1]:
                g[i] = max(1.0, r / rs[i])
                break
    # sin picos de un solo rayo
    gm = np.array([np.median(g[np.arange(i - 2, i + 3) % NA]) for i in range(NA)], np.float32)
    G = np.maximum(GROW, np.where(gm > 1.0, gm + 0.05, GROW))
    ang = np.arange(NA) * 2 * np.pi / NA
    R = rs * G
    P = np.stack([cx + R * np.cos(ang), cy + R * np.sin(ang)], 1)
    limit = np.zeros((H, W), np.uint8)
    cv2.fillPoly(limit, [np.round(P).astype(np.int32)], 255)
    limit = cv2.bitwise_or(limit, elf_mask(H, W, e, GROW))
    side = lambda a0: float(np.median(gm[[int(round((a0 + d) / 360 * NA)) % NA for d in range(-36, 37, 3)]]))
    return limit, side(180), side(0)


def snap_polys(pos, whites, widen):
    """Recorte de las caras medidas con la silueta, sobre el blanco de cada cuadro."""
    H, W = pos["height"], pos["width"]
    clamped = 0
    # recorte de las caras medidas con la silueta: el blanco de este cuadro dentro de la silueta
    # (sin guantes, sin fondo claro y sin la cara del vecino), aunque la caja vieja estuviera corrida.
    # Cuando el duende gira la cabeza su cara blanca se ve más ancha que la silueta: ahí el recorte
    # llega hasta donde termina el blanco (ver reach_limit) y la caja se agranda con él.
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    widened = 0
    for fi, fr in enumerate(pos["frames"]):
        vis = [e for e in fr if not e.get("hidden") and e.get("poly")]
        shapes = {id(e): elf_mask(H, W, e, 1.04) for e in vis if e.get("tf")}
        for e in vis:
            if not e.get("tf") or fi not in whites:
                continue
            pm = np.zeros((H, W), np.uint8)
            cv2.fillPoly(pm, [np.array(e["poly"], np.int32)], 255)
            front = np.zeros((H, W), np.uint8)  # caras medidas que van delante de esta
            others = np.zeros((H, W), np.uint8)
            for o in vis:
                if o is not e and id(o) in shapes:
                    others = cv2.bitwise_or(others, shapes[id(o)])
                    if o.get("z", 0) > e.get("z", 0):
                        front = cv2.bitwise_or(front, shapes[id(o)])
            # blanco de cara: mismo tono que el centro de la cara (una luz clara del fondo no cuenta)
            S1 = elf_mask(H, W, e, 1.0)
            core = cv2.bitwise_and(whites[fi], elf_mask(H, W, e, 0.8))
            v = SAT[fi][core > 0]
            smax = int(min(55, np.percentile(v, 75) + 12)) if len(v) > 20 else 55
            strict = cv2.bitwise_and(whites[fi], cv2.inRange(SAT[fi], 0, smax))
            limit, gl, gr = reach_limit(cv2.bitwise_and(strict, cv2.bitwise_not(others)), e, H, W)
            # la mancha blanca de siempre también vale donde es blanco de cara y no se aleja de la silueta
            sd = cv2.dilate(strict, k3, iterations=2)
            free = cv2.bitwise_and(S1, cv2.bitwise_not(front))
            cov = cv2.countNonZero(cv2.bitwise_and(free, whites[fi])) / max(1, cv2.countNonZero(free))
            # silueta poco blanca (cara casi tapada o mal medida): ahí manda la mancha, sin tope corto
            far = REACH if cov >= TRUST else 2.4
            limit = cv2.bitwise_or(limit, cv2.bitwise_and(cv2.bitwise_and(pm, sd), elf_mask(H, W, e, far)))
            # la cara de adelante no se pinta sobre la silueta de una de atrás
            for o in vis:
                if o is not e and id(o) in shapes and o.get("z", 0) < e.get("z", 0):
                    back = cv2.bitwise_and(elf_mask(H, W, o, 1.0), cv2.bitwise_not(elf_mask(H, W, e, GROW)))
                    limit = cv2.bitwise_and(limit, cv2.bitwise_not(back))
            own = cv2.bitwise_and(cv2.dilate(whites[fi], k3, iterations=2), limit)
            own = cv2.bitwise_and(own, cv2.bitwise_not(front))
            keep = cv2.bitwise_and(cv2.bitwise_or(pm, own), limit)
            keep = cv2.bitwise_and(keep, cv2.bitwise_not(front))
            if cv2.countNonZero(keep) < 40:
                continue
            cs, _ = cv2.findContours(keep, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            poly = cv2.approxPolyDP(max(cs, key=cv2.contourArea), 0.8, True).reshape(-1, 2).tolist()
            if len(poly) >= 3:
                e["poly"] = poly
                clamped += 1
            if widen and (gl + gr) / 2 > 1.04:
                # con tope: un vecino que asoma pegado a la cara no debe agrandar la foto
                w0 = e["w"]
                avg = (gl + gr) / 2
                q = (min(WIDEN, avg) - 1) / (avg - 1)
                gl, gr = 1 + (gl - 1) * q, 1 + (gr - 1) * q
                e["w"] = round(w0 * (gl + gr) / 2, 1)
                e["h"] = round(e["w"] * ELF_RATIO, 1)
                e["x"] = round(e["x"] + (gr - gl) / 2 * w0 / 2, 1)
                widened += 1
    return clamped, widened


def main():
    pos = json.load(open(f"{DIR}/positions.json"))
    cuts = json.load(open(f"{DIR}/marks.json")).get("cuts", [])
    H, W = pos["height"], pos["width"]
    shot_of = lambda fi: sum(1 for c in cuts if c <= fi)
    raw = {}  # (slot, fi) -> (dx, dw, db, rot)
    fixed_poly = 0
    tf, whites = template_fits(pos, shot_of)
    for fi, fr in enumerate(pos["frames"]):
        for e in fr:
            if e.get("hidden") or not e.get("poly") or len(e["poly"]) < 3:
                continue
            r = blob_of(e, H, W)
            if r is None:
                continue
            m, face, (cx, brim, bw, bottom) = r
            # sin guantes: el polígono se limita a la cara (con un borde para no comerse la orilla)
            d = max(3, int(e["w"] * 0.08))
            keep = cv2.bitwise_and(m, cv2.dilate(face, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (d, d))))
            if cv2.countNonZero(keep) < 0.97 * cv2.countNonZero(m):
                cs, _ = cv2.findContours(keep, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
                c = max(cs, key=cv2.contourArea)
                poly = cv2.approxPolyDP(c, 0.8, True).reshape(-1, 2).tolist()
                if len(poly) >= 3:
                    e["poly"] = poly
                    fixed_poly += 1
            if e.get("interp"):
                continue  # el ajuste se mide solo en cuadros detectados
            if (e["slot"], fi) not in tf:
                raw[(e["slot"], fi)] = ((cx - e["x"]) / e["w"], bw / e["w"], (brim - e["y"]) / e["h"], None)
    for (s, fi), (x, y, w, rot) in tf.items():
        e = next(q for q in pos["frames"][fi] if q["slot"] == s)
        brim = y + ELF_TOP * w * ELF_RATIO  # así la caja queda centrada donde se midió
        raw[(s, fi)] = ((x - e["x"]) / e["w"], w / e["w"], (brim - e["y"]) / e["h"], rot)

    # suavizado por duende y toma; los cuadros sin medida toman el valor más cercano
    moved = clamped = 0
    for fi, fr in enumerate(pos["frames"]):
        for e in fr:
            if e.get("hidden"):
                continue
            s, sh = e["slot"], shot_of(fi)
            vals = []
            for d in range(-WIN * 3, WIN * 3 + 1):
                f2 = fi + d
                if (s, f2) in raw and shot_of(f2) == sh:
                    vals.append((abs(d), raw[(s, f2)]))
            if not vals:
                continue
            vals.sort(key=lambda t: t[0])
            near = [v for dd, v in vals if dd <= max(WIN, vals[0][0])]
            if (s, fi) in tf:
                near = [raw[(s, fi)]]  # la silueta ya es precisa en su cuadro; el temblor lo quita stabilize.py
            dx, dw, dt = np.median(np.array([v[:3] for v in near]), axis=0)
            rots = [v[3] for v in near if v[3] is not None]
            if (s, fi) not in tf:
                # medida con la mancha blanca: se acota. La silueta ya trae sus propios límites, y cuando
                # el detector vio solo un pedazo de la cara (tapada por un gorro o una mano) la caja de
                # partida es mucho más chica que la cara: acotarla dejaba la foto chica y blanco al lado.
                dw = float(np.clip(dw, 0.7, 1.25))
                dx = float(np.clip(dx, -0.4, 0.4))
                dt = float(np.clip(dt, -0.6, 0.1))
            brim = e["y"] + dt * e["h"]
            # caja con la forma de la cara del duende (alto = ancho × ELF_RATIO), con las cejas en el ala del gorro
            nw = e["w"] * dw
            nh = nw * ELF_RATIO
            e["x"] = round(e["x"] + dx * e["w"], 1)
            e["w"], e["h"] = round(nw, 1), round(nh, 1)
            e["y"] = round(brim - ELF_TOP * nh, 1)
            moved += 1
            if rots and not e.get("peek"):
                e["rot"] = round(float(np.median(rots)), 1)
                e["tf"] = 1  # medido con la silueta (lo usa stabilize.py)

    clamped, widened = snap_polys(pos, whites, widen=True)
    json.dump(pos, open(f"{DIR}/positions.json", "w"), separators=(",", ":"))
    print(f"óvalos ajustados a la cara blanca: {moved} (con silueta: {len(tf)}) · polígonos sin guantes: {fixed_poly} · recortes limitados a la silueta: {clamped} · caras más anchas que la silueta: {widened}")


if __name__ == "__main__":
    main()

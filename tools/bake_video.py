"""Video de la pantalla sin contornos blancos (corre al final, después de scene_light.py).

Problema: aunque la foto siga al duende, en el borde de la cara (o donde la foto no alcanza: un
duende que asoma, uno detrás de otro) se veía el blanco del espacio de la cara.

Como el video completo se conoce de antemano, aquí se genera una copia para /pantalla en la que el
blanco de cada cara de duende (y el "?" gris) ya viene pintado con un tono de sombra cálido. La foto
se dibuja encima igual que antes; lo que quede fuera de ella se ve como sombra, nunca como blanco.
Solo se toca el blanco cerca de cada cara (óvalo un poco más grande + su recorte); el resto del video
queda igual. El original no se modifica (lo usan las demás herramientas para medir).

Salida: public/demo/arbol_pantalla.mp4 (mismo tamaño, cuadros y audio que el original).
"""
import json
import subprocess

import cv2
import numpy as np

DIR = "public/demo"
SRC = f"{DIR}/arbol_christmas.mp4"
OUT = f"{DIR}/arbol_pantalla.mp4"
GROW = 1.08  # el óvalo se agranda un poco para alcanzar el borde de la cara (sin tomar los guantes)
SHADOW = np.array([48, 62, 85], np.float32)  # BGR: sombra cálida (como bajo el ala del gorro)


def main():
    pos = json.load(open(f"{DIR}/positions.json"))
    det = json.load(open(f"{DIR}/detections.json"))
    slots = json.load(open(f"{DIR}/marks.json"))["slots"]
    W, H, fps = pos["width"], pos["height"], pos["fps"]
    cap = cv2.VideoCapture(SRC)
    enc = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error",
         "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(fps), "-i", "-",
         "-i", SRC, "-map", "0:v", "-map", "1:a",
         "-c:v", "libx264", "-profile:v", "baseline", "-pix_fmt", "yuv420p", "-crf", "17", "-preset", "slow",
         "-c:a", "copy", "-movflags", "+faststart", OUT],
        stdin=subprocess.PIPE,
    )
    k5 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    touched = 0
    fi = 0
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        zone = np.zeros((H, W), np.uint8)
        ents = pos["frames"][fi] if fi < len(pos["frames"]) else []
        for e in ents:
            if e.get("hidden"):
                continue  # sin foto en este cuadro: no se pinta nada (a veces ni siquiera es una cara)
            # una foto que se está desvaneciendo (destello final) lleva la sombra en la misma medida
            lvl = int(round(255 * e.get("a", 1)))
            z = np.zeros((H, W), np.uint8)
            cv2.ellipse(z, (int(e["x"]), int(e["y"])), (int(e["w"] / 2 * GROW), int(e["h"] / 2 * GROW)),
                        e.get("rot", 0), 0, 360, lvl, -1)
            if e.get("poly"):
                # el recorte también, pero sin salir de la caja de la cara (a veces incluye un guante)
                pm = np.zeros((H, W), np.uint8)
                cv2.fillPoly(pm, [np.array(e["poly"], np.int32)], lvl)
                box = np.zeros((H, W), np.uint8)
                cv2.ellipse(box, (int(e["x"]), int(e["y"])), (int(e["w"] / 2 * 1.2), int(e["h"] / 2 * 1.2)),
                            e.get("rot", 0), 0, 360, 255, -1)
                z = cv2.max(z, cv2.bitwise_and(cv2.dilate(pm, k5, iterations=2), box))
            zone = cv2.max(zone, z)
        # caras que el detector vio con un puesto pero que no llegaron a dibujarse en este cuadro
        # (en el destello final no: ahí el blanco es la luz, no una cara)
        in_flash = any(a <= fi <= b for a, b in pos.get("flash", []))
        for q in ([] if in_flash else det["frames"][fi] if fi < len(det["frames"]) else []):
            if slots.get(str(q.get("track")), -1) >= 0 and not any(abs(q["x"] - e["x"]) < e["w"] / 2 for e in ents):
                cv2.ellipse(zone, (int(q["x"]), int(q["y"])), (int(q["w"] / 2 * GROW), int(q["h"] / 2 * GROW)),
                            q.get("rot", 0), 0, 360, 255, -1)
        if cv2.countNonZero(zone):
            hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV).astype(np.float32)
            s, v = hsv[..., 1], hsv[..., 2]
            # cuánto "blanco de cara" tiene cada pixel (suave, para no dejar escalones)
            white = np.clip((v - 95) / 55, 0, 1) * np.clip((70 - s) / 25, 0, 1)
            a = white * cv2.GaussianBlur(zone, (0, 0), 1.2).astype(np.float32) / 255
            a = a[..., None]
            fr = (fr.astype(np.float32) * (1 - a) + SHADOW * a).clip(0, 255).astype(np.uint8)
            touched += 1
        enc.stdin.write(fr.tobytes())
        fi += 1
    enc.stdin.close()
    enc.wait()
    print(f"video de pantalla: {fi} cuadros, {touched} con caras sin blanco → {OUT}")


if __name__ == "__main__":
    main()

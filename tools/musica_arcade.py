"""Compone y sintetiza las canciones de los juegos arcade (estilo consola de 8 bits).

Melodías propias, escritas aquí nota por nota: onda cuadrada para la melodía y el arpegio,
triángulo para el bajo y ruido para la percusión. No usa muestras ni música de terceros.

Uso:  python3 tools/musica_arcade.py carpeta_de_salida
      (deja vuelo.wav, reno.wav y atrapa.wav; luego se pasan a .m4a con ffmpeg, ver README)
"""
import sys
import wave
import numpy as np

SR = 44100
NOTAS = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def hz(nombre: str) -> float:
    letra, resto = nombre[0], nombre[1:]
    semis = NOTAS[letra]
    if resto.startswith("#"):
        semis += 1
        resto = resto[1:]
    return 440.0 * 2 ** ((semis - 9 + (int(resto) - 4) * 12) / 12)


def cuadrada(f, n, ciclo=0.5):
    t = np.arange(n) / SR
    return np.where((t * f) % 1.0 < ciclo, 1.0, -1.0)


def triangulo(f, n):
    t = np.arange(n) / SR
    return 2.0 * np.abs(2.0 * ((t * f) % 1.0) - 1.0) - 1.0


def envolvente(n, ataque=0.004, caida=0.0, suelta=0.02, piso=1.0):
    e = np.ones(n)
    a, s = min(n, int(ataque * SR)), min(n, int(suelta * SR))
    if a:
        e[:a] = np.linspace(0, 1, a)
    if caida:
        e *= piso + (1 - piso) * np.exp(-np.arange(n) / (caida * SR))
    if s:
        e[-s:] *= np.linspace(1, 0, s)
    return e


ACORDES = {
    "C": ["C", "E", "G"], "G": ["G", "B", "D"], "Am": ["A", "C", "E"], "F": ["F", "A", "C"],
    "Dm": ["D", "F", "A"], "E": ["E", "G#", "B"], "D": ["D", "F#", "A"], "Em": ["E", "G", "B"],
}


def cancion(bpm, compases, semilla):
    """compases: lista de (acordes del compás, 8 corcheas de melodía). '-' alarga la nota, '.' es silencio."""
    rng = np.random.default_rng(semilla)
    corchea = 60.0 / bpm / 2
    paso = int(round(corchea * SR))
    total = paso * 8 * len(compases)
    mel, arp, bajo, perc = (np.zeros(total) for _ in range(4))

    for ci, (acordes, melodia) in enumerate(compases):
        base = ci * 8 * paso
        notas = melodia.split()
        assert len(notas) == 8, (ci, melodia)
        # melodía (cuadrada 25 %, con un vibrato leve en las notas largas)
        i = 0
        while i < 8:
            if notas[i] in ".-":
                i += 1
                continue
            largo = 1
            while i + largo < 8 and notas[i + largo] == "-":
                largo += 1
            n = int(paso * largo * 0.94)
            f = hz(notas[i])
            t = np.arange(n) / SR
            vib = 1 + 0.004 * np.sin(2 * np.pi * 6 * t) * np.clip((t - 0.18) * 6, 0, 1)
            fase = np.cumsum(f * vib) / SR
            onda = np.where(fase % 1.0 < 0.25, 1.0, -1.0)
            mel[base + i * paso: base + i * paso + n] += onda * envolvente(n, caida=0.25, piso=0.55)
            i += largo
        # arpegio (semicorcheas) y bajo (corcheas con octava) según el acorde de cada mitad del compás
        mitades = acordes if len(acordes) == 2 else [acordes[0], acordes[0]]
        for m, ac in enumerate(mitades):
            tonos = ACORDES[ac]
            sem = paso // 2
            for k in range(8):
                orden = [0, 1, 2, 1][k % 4]
                f = hz(tonos[orden] + "4")
                while f < hz("G3"):
                    f *= 2
                n = int(sem * 0.9)
                ini = base + m * 4 * paso + k * sem
                arp[ini: ini + n] += cuadrada(f, n, 0.5) * envolvente(n, caida=0.05, piso=0.3)
            for k in range(4):
                f = hz(tonos[0] + "2") * (2 if k % 2 else 1)
                n = int(paso * 0.85)
                ini = base + (m * 4 + k) * paso
                bajo[ini: ini + n] += triangulo(f, n) * envolvente(n, suelta=0.03)
        # percusión: bombo en 1 y 3, caja en 2 y 4, platillo en cada corchea
        for k in range(8):
            ini = base + k * paso
            n = int(0.03 * SR)
            perc[ini: ini + n] += rng.uniform(-1, 1, n) * np.exp(-np.arange(n) / (0.006 * SR)) * 0.35
            if k % 4 == 0:
                n = int(0.12 * SR)
                t = np.arange(n) / SR
                perc[ini: ini + n] += np.sin(2 * np.pi * (55 * t + 60 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * 22) * 1.2
            if k % 4 == 2:
                n = int(0.11 * SR)
                ruido = rng.uniform(-1, 1, n)
                ruido = np.repeat(ruido[::3], 3)[:n]  # ruido «de consola», más grueso
                perc[ini: ini + n] += ruido * np.exp(-np.arange(n) / (0.03 * SR)) * 0.8

    mezcla = 0.30 * mel + 0.10 * arp + 0.38 * bajo + 0.22 * perc
    # filtro suave (quita el filo de las ondas cuadradas) y normalización
    nucleo = np.ones(3) / 3
    mezcla = np.convolve(mezcla, nucleo, mode="same")
    mezcla /= np.max(np.abs(mezcla)) / 0.82
    return mezcla


# Canción 1 — «Trineo veloz» (do mayor, alegre). Para Vuelo de Papá Noel.
VUELO = [
    (["C"], "E5 - G5 E5 C6 - B5 A5"),
    (["G"], "G5 - D5 G5 B5 - A5 G5"),
    (["Am"], "A5 - C6 A5 E5 - G5 A5"),
    (["F"], "F5 A5 C6 A5 G5 - - ."),
    (["C"], "E5 - G5 E5 C6 - D6 E6"),
    (["G"], "D6 - B5 G5 B5 - A5 G5"),
    (["F", "G"], "A5 C6 F5 A5 B5 D6 G5 B5"),
    (["C"], "C6 - - G5 C6 - . ."),
    (["F"], "A5 A5 C6 A5 F5 - A5 C6"),
    (["C"], "G5 G5 C6 G5 E5 - G5 C6"),
    (["G"], "B5 B5 D6 B5 G5 - B5 D6"),
    (["Am"], "E6 - D6 C6 A5 - - ."),
    (["F"], "F5 G5 A5 C6 A5 G5 F5 -"),
    (["C"], "E5 F5 G5 C6 G5 F5 E5 -"),
    (["Dm", "G"], "D5 F5 A5 D6 B5 G5 D6 B5"),
    (["C"], "C6 E6 G6 E6 C6 - - ."),
]

# Canción 2 — «Galope en la nieve» (la menor, con más empuje). Para Reno saltarín.
RENO = [
    (["Am"], "A4 C5 E5 A5 . E5 A5 C6"),
    (["F"], "A5 - F5 A5 C6 - A5 F5"),
    (["C"], "G5 E5 C5 E5 G5 - C6 G5"),
    (["G"], "B5 - G5 D5 G5 B5 D6 -"),
    (["Am"], "E6 - C6 A5 E6 - C6 A5"),
    (["F"], "F6 E6 C6 A5 F5 - A5 C6"),
    (["C"], "E6 D6 C6 G5 E5 G5 C6 E6"),
    (["G"], "D6 - B5 - G5 A5 B5 ."),
    (["Dm"], "D5 F5 A5 D6 A5 F5 D5 -"),
    (["Am"], "C5 E5 A5 C6 A5 E5 C5 -"),
    (["E"], "B4 E5 G#5 B5 G#5 E5 B5 G#5"),
    (["Am"], "A5 - - E5 A5 - . ."),
    (["Dm"], "F5 - A5 D6 - A5 F5 A5"),
    (["F"], "A5 - C6 F6 - C6 A5 C6"),
    (["G"], "B5 D6 G6 D6 B5 D6 G5 B5"),
    (["E"], "E6 - G#5 B5 E6 - - ."),
]

# Canción 3 — «Duendes a la carrera» (sol mayor, juguetona). Para Atrapa la Navidad en la versión Nautia.
ATRAPA = [
    (["G"], "G5 B5 D6 B5 G5 - B5 D6"),
    (["C"], "E6 - C6 G5 E6 - C6 ."),
    (["G"], "D6 B5 G5 B5 D6 - G6 D6"),
    (["D"], "A5 - F#5 A5 D6 - - ."),
    (["Em"], "E5 G5 B5 E6 B5 G5 E6 -"),
    (["C"], "C6 E6 G6 E6 C6 - E6 C6"),
    (["Am", "D"], "A5 C6 E6 C6 D6 F#5 A5 D6"),
    (["G"], "G5 - B5 D6 G6 - . ."),
    (["C"], "E6 E6 G6 E6 C6 - G5 C6"),
    (["G"], "D6 D6 G6 D6 B5 - G5 B5"),
    (["Am"], "C6 C6 E6 C6 A5 - E5 A5"),
    (["D"], "F#5 A5 D6 F#6 D6 - - ."),
    (["Em"], "G5 B5 E6 - B5 G5 E5 -"),
    (["C"], "G5 C6 E6 - C6 G5 E5 -"),
    (["D"], "A5 D6 F#6 D6 A5 D6 F#5 A5"),
    (["G"], "G5 B5 D6 G6 G5 - - ."),
]


def guardar(ruta, x):
    with wave.open(ruta, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    salida = sys.argv[1]
    guardar(f"{salida}/vuelo.wav", cancion(150, VUELO, 1))
    guardar(f"{salida}/reno.wav", cancion(168, RENO, 2))
    guardar(f"{salida}/atrapa.wav", cancion(138, ATRAPA, 3))
    print("listo")

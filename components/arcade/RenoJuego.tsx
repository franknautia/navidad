"use client";
import { useCallback, useRef, useState } from "react";
import { POPPINS } from "@/components/navidad/Stage";
import { GameStage, Velo, Tarjeta, Sobre, Regla, Dato, BotonGrande, VolverJuegos, Pad, useVolverSolo } from "./GameStage";
import { ARCADE } from "@/lib/arcade/config";
import { nuevoReno, puntosReno, stepReno, type Reno } from "@/lib/arcade/reno";
import { dibujarReno } from "@/lib/arcade/draw/reno";
import { crearNieve, moverNieve, type Copo, type Ctx } from "@/lib/arcade/draw/comun";
import { enPasos } from "@/lib/arcade/useGameLoop";
import { useKeys } from "@/lib/arcade/useKeys";
import { guardarRecord } from "@/lib/arcade/record";
import { useMando } from "@/lib/arcade/useMando";
import { MandoQr, MandoAviso, BarraJuego, useMusicaArcade } from "./Extras";
import { useRanking } from "@/lib/arcade/useRanking";
import { ColumnaRanking, PasoNombre } from "./Ranking";
import { useCelular, pantallaCompleta, dejarPantallaCompleta } from "@/lib/arcade/useCelular";
import { PortadaCelular, FinCelular, CapaGestos } from "./Celular";
import { gestoReno } from "@/lib/arcade/gestos";
import { MARCA, archivo } from "@/lib/marca";

type Fase = "intro" | "juego" | "fin";

/** Reno saltarín: carrera sin fin con 3 vidas. El estado del juego vive en refs; React solo cambia de fase. */
export function RenoJuego() {
  const [fase, setFaseR] = useState<Fase>("intro");
  const faseRef = useRef<Fase>("intro");
  const setFase = (f: Fase) => { faseRef.current = f; setFaseR(f); };
  const [fin, setFin] = useState({ puntos: 0, metros: 0, bastones: 0, record: 0 });
  const g = useRef<Reno>(nuevoReno(false));
  const nieve = useRef<Copo[] | null>(null);
  const pausa = useRef(false);            // «¿Salir del juego?» a la vista: el juego no avanza
  const salto = useRef(false);          // pulsación pendiente de «saltar»
  const agachaTactil = useRef(false);   // botón «Agacharse» apretado

  const celular = useCelular();         // el juego está abierto en el propio celular: se maneja tocando
  const [gesto] = useState(gestoReno);

  const rk = useRanking("reno");
  const { cerrar: cerrarRanking, ocupado } = rk;

  const empezar = useCallback(() => {
    if (faseRef.current === "juego") return;
    cerrarRanking();
    if (celular) pantallaCompleta();
    gesto.limpia();
    g.current = nuevoReno(true);
    salto.current = false; agachaTactil.current = false;
    setFase("juego");
  }, [celular, gesto, cerrarRanking]);

  const teclas = useKeys((t) => {
    if (pausa.current) return;
    if (faseRef.current === "juego") { if (t === "arriba" || t === "espacio") salto.current = true; }
    else if ((t === "enter" || t === "espacio") && !ocupado()) empezar();
  }, () => faseRef.current === "juego" && !pausa.current);

  const mando = useMando("reno", (k) => {
    if (k === "empezar") { if (!ocupado()) empezar(); }
    else if (k === "saltar" && faseRef.current === "juego") salto.current = true;
  }, () => {
    const j = g.current, f = faseRef.current;
    return { fase: f, puntos: f === "intro" ? 0 : j.final?.puntos ?? puntosReno(j), dato: f === "juego" ? (j.vidas === 1 ? "1 vida" : `${j.vidas} vidas`) : "", ranking: f === "fin" ? rk.resumen() : undefined };
  }, celular === false, (n) => { if (n === null) rk.omitir(); else rk.guardar(n); });
  const musica = useMusicaArcade(archivo("/arcade/musica-reno.m4a"), fase === "juego", !!celular);

  const cuadro = (c: Ctx, dt: number, ahora: number) => {
    const copos = (nieve.current ??= crearNieve(120));
    if (!pausa.current) enPasos(dt, (h) => {
      const j = g.current, dedo = gesto.lee(performance.now() / 1000);
      stepReno(j, { saltar: salto.current || dedo.saltar, agachar: dedo.agachar || teclas.current.abajo || agachaTactil.current || mando.botones.current.abajo }, h);
      salto.current = false;
      moverNieve(copos, h * 60, j.speed * 0.2);
    });
    const j = g.current;
    if (faseRef.current === "juego" && j.final) {
      setFin({ ...j.final, record: guardarRecord("reno", j.final.puntos) });
      rk.abrir({ puntos: j.final.puntos, a: j.final.metros, b: j.final.bastones, segundos: Math.ceil(j.t) + 1 });
      if (celular) dejarPantallaCompleta(); // para escribir el nombre con el teclado derecho
      setFase("fin");
    }
    dibujarReno(c, j, copos, ahora);
  };

  const pide = rk.paso === "pide" || rk.paso === "guardando";
  useVolverSolo(fase === "fin", ARCADE.volverIntro * (pide ? 2 : 1), () => { cerrarRanking(); setFase("intro"); });

  const portada = celular && fase === "intro" ? (
    <PortadaCelular
      titulo="Reno saltarín" texto={`Esquiva todo y junta bastones. Tienes ${ARCADE.renoVidas === 1 ? "1 vida" : `${ARCADE.renoVidas} vidas`}.`}
      pasos={[{ icono: "toca", titulo: "Toca para saltar", texto: "Toca otra vez en el aire: doble salto." }, { icono: "baja", titulo: "Desliza hacia abajo", texto: "Para agacharte." }]}
      boton="¡A correr!" color="#2A7048" sombra="#174A2D" alEmpezar={empezar}
    />
  ) : celular && fase === "fin" ? (
    <FinCelular
      sobre="¡EL RENO NECESITA DESCANSAR!" puntos={fin.puntos} color="#2A7048" sombra="#174A2D" rk={rk} alEmpezar={empezar}
      datos={[{ nombre: "metros", valor: `${fin.metros} m`, etiqueta: "recorridos" }, { nombre: "bastones", valor: String(fin.bastones), etiqueta: "bastones" }]}
    />
  ) : null;

  return (
    <GameStage celular={!!celular} portada={portada} cuadro={cuadro} etiqueta="Juego Reno saltarín. Flecha arriba o espacio para saltar, dos veces para doble salto; flecha abajo para agacharte.">
      {fase === "intro" && !celular && (
        <Velo>
          <Tarjeta ancho={800} data-fase="intro">
            <Sobre>JUEGO NAVIDEÑO {MARCA.nombre.toUpperCase()}</Sobre>
            <h1 style={{ margin: "8px 0 0", fontFamily: POPPINS, fontSize: 64, lineHeight: 1.05, fontWeight: 800 }}>Reno saltarín</h1>
            <p style={{ margin: "14px 0 0", fontSize: 22, color: "#DCE6FC" }}>El reno corre cada vez más rápido. Salta los muñecos y regalos, agáchate ante los adornos que cuelgan y junta bastones de caramelo.</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 14, marginTop: 30, textAlign: "left" }}>
              <Regla titulo="Saltar" color="#F5D27A">Flecha arriba o espacio. Púlsala otra vez en el aire para el doble salto.</Regla>
              <Regla titulo="Agacharse" color="#9FE0B8">Flecha abajo. En el aire te hace bajar más rápido.</Regla>
              <Regla titulo={ARCADE.renoVidas === 1 ? "1 vida" : `${ARCADE.renoVidas} vidas`} color="#FFFFFF">Cada bastón suma 50 puntos. Cada choque quita una vida.</Regla>
            </div>
            <BotonGrande color="#2A7048" sombra="#174A2D" onClick={empezar} data-empezar aria-label="Empezar a correr">¡A correr!</BotonGrande>
            <VolverJuegos />
          </Tarjeta>
          <MandoQr mando={mando} />
        </Velo>
      )}

      {fase === "juego" && celular && (
        <div data-fase="juego">
          <CapaGestos
            pista="Toca para saltar · Desliza hacia abajo para agacharte"
            baja={(id, _x, y) => gesto.baja(id, y, performance.now() / 1000)}
            mueve={(id, _x, y) => gesto.mueve(id, y, performance.now() / 1000)}
            sube={(id, cancelado) => gesto.sube(id, cancelado)}
          />
        </div>
      )}

      {fase === "juego" && !celular && (
        <div data-fase="juego">
          <MandoAviso mando={mando} />
          <Pad
            aria-label="Agacharse" data-pad="agachar"
            alTocar={() => { agachaTactil.current = true; }} alSoltar={() => { agachaTactil.current = false; }}
            style={{ position: "absolute", left: 36, bottom: 32, minWidth: 220, minHeight: 96, borderRadius: 26, border: "4px solid #4A73E6", background: "rgba(18,48,134,0.88)" }}
          >Agacharse</Pad>
          <Pad
            aria-label="Saltar" data-pad="saltar"
            alTocar={() => { salto.current = true; }}
            style={{ position: "absolute", right: 36, bottom: 32, minWidth: 220, minHeight: 96, borderRadius: 26, border: "4px solid #F5D27A", background: "rgba(201,58,58,0.92)" }}
          >Saltar</Pad>
        </div>
      )}

      {fase === "fin" && !celular && (
        <Velo fuerte>
          <Tarjeta ancho={rk.activo ? 1130 : 760} data-fase="fin" style={rk.activo ? { marginRight: 352, padding: "36px 40px", display: "grid", gridTemplateColumns: "minmax(0, 1fr) 440px", gap: 40, alignItems: "center" } : undefined}>
            <div>
            <Sobre>¡EL RENO NECESITA DESCANSAR!</Sobre>
            <p data-dato="puntos" style={{ margin: "10px 0 0", fontFamily: POPPINS, fontSize: rk.activo ? 92 : 112, lineHeight: 1, fontWeight: 800 }}>{fin.puntos}</p>
            <p style={{ margin: "4px 0 0", fontSize: 22, color: "#DCE6FC" }}>puntos</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 14, marginTop: 28 }}>
              <Dato nombre="metros" valor={`${fin.metros} m`} etiqueta="recorridos" />
              <Dato nombre="bastones" valor={String(fin.bastones)} etiqueta="bastones" />
              <Dato nombre="record" valor={String(fin.record)} etiqueta={rk.activo ? "récord de este equipo" : "récord de hoy"} oro />
            </div>
            {rk.activo && <PasoNombre rk={rk} grande conectado={mando.conectado} />}
            {!pide && <BotonGrande color="#2A7048" sombra="#174A2D" onClick={empezar} data-empezar aria-label="Jugar otra vez">Jugar otra vez</BotonGrande>}
            {!pide && <VolverJuegos />}
            </div>
            {rk.activo && <ColumnaRanking rk={rk} />}
          </Tarjeta>
          <MandoQr mando={mando} />
        </Velo>
      )}
      <BarraJuego musica={musica} enPartida={fase === "juego"} celular={!!celular} alPausar={(v) => { pausa.current = v; if (v) gesto.limpia(); }} />
    </GameStage>
  );
}


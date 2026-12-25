"use client";
import { useCallback, useRef, useState } from "react";
import { POPPINS } from "@/components/navidad/Stage";
import { GameStage, Velo, Tarjeta, Sobre, Regla, Dato, BotonGrande, VolverJuegos, Pad, useVolverSolo } from "./GameStage";
import { ARCADE } from "@/lib/arcade/config";
import { VUELO, nuevoVuelo, stepVuelo, type Vuelo } from "@/lib/arcade/vuelo";
import { dibujarVuelo } from "@/lib/arcade/draw/vuelo";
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
import { gestoVuelo } from "@/lib/arcade/gestos";
import { MARCA, archivo } from "@/lib/marca";

type Fase = "intro" | "juego" | "fin";
type Dir = "arriba" | "abajo" | "izq" | "der";
const FLECHAS: { dir: Dir; nombre: string; d: string; col: number; fila: number }[] = [
  { dir: "arriba", nombre: "Subir", d: "m18 15-6-6-6 6", col: 2, fila: 1 },
  { dir: "izq", nombre: "Izquierda", d: "m15 18-6-6 6-6", col: 1, fila: 2 },
  { dir: "abajo", nombre: "Bajar", d: "m6 9 6 6 6-6", col: 2, fila: 2 },
  { dir: "der", nombre: "Derecha", d: "m9 18 6-6-6-6", col: 3, fila: 2 },
];

/** Vuelo de Papá Noel: 60 segundos contra reloj. El estado del juego vive en refs; React solo cambia de fase. */
export function VueloJuego() {
  const [fase, setFaseR] = useState<Fase>("intro");
  const faseRef = useRef<Fase>("intro");
  const setFase = (f: Fase) => { faseRef.current = f; setFaseR(f); };
  const [fin, setFin] = useState({ puntos: 0, regalos: 0, dulces: 0, record: 0 });
  const g = useRef<Vuelo | null>(null);   // se crea en el navegador: las casas salen al azar
  const nieve = useRef<Copo[] | null>(null);
  const pausa = useRef(false);            // «¿Salir del juego?» a la vista: el juego no avanza
  const tactil = useRef<Record<Dir, boolean>>({ arriba: false, abajo: false, izq: false, der: false });
  const soltar = useRef(false);           // pulsación pendiente de «soltar regalo»

  const celular = useCelular();           // el juego está abierto en el propio celular: se maneja tocando
  const [gesto] = useState(() => gestoVuelo(VUELO));

  const rk = useRanking("vuelo");
  const { cerrar: cerrarRanking, ocupado } = rk;

  const empezar = useCallback(() => {
    if (faseRef.current === "juego") return;
    cerrarRanking();
    if (celular) pantallaCompleta();
    gesto.limpia();
    g.current = nuevoVuelo(true);
    tactil.current = { arriba: false, abajo: false, izq: false, der: false };
    soltar.current = false;
    setFase("juego");
  }, [celular, gesto, cerrarRanking]);

  const teclas = useKeys((t) => {
    if (pausa.current) return;
    if (faseRef.current === "juego") { if (t === "espacio" || t === "enter") soltar.current = true; }
    else if ((t === "enter" || t === "espacio") && !ocupado()) empezar();
  }, () => faseRef.current === "juego" && !pausa.current);

  const mando = useMando("vuelo", (k) => {
    if (k === "empezar") { if (!ocupado()) empezar(); }
    else if (k === "soltar" && faseRef.current === "juego") soltar.current = true;
  }, () => {
    const j = g.current, f = faseRef.current;
    return { fase: f, puntos: f === "intro" || !j ? 0 : j.final?.puntos ?? Math.max(0, Math.round(j.score)), dato: f === "juego" && j ? `${Math.max(0, Math.ceil(j.time))} s` : "", ranking: f === "fin" ? rk.resumen() : undefined };
  }, celular === false, (n) => { if (n === null) rk.omitir(); else rk.guardar(n); });
  const musica = useMusicaArcade(archivo("/arcade/musica-vuelo.m4a"), fase === "juego", !!celular);

  const cuadro = (c: Ctx, dt: number, ahora: number) => {
    const j = (g.current ??= nuevoVuelo(false));
    const copos = (nieve.current ??= crearNieve(140));
    const k = teclas.current, m = tactil.current, r = mando.botones.current;
    if (!pausa.current) enPasos(dt, (h) => {
      const dedo = gesto.lee();
      stepVuelo(j, { meta: dedo.meta, arriba: k.arriba || m.arriba || r.arriba, abajo: k.abajo || m.abajo || r.abajo, izq: k.izq || m.izq || r.izq, der: k.der || m.der || r.der, soltar: soltar.current || dedo.soltar || k.espacio }, h);
      soltar.current = false;
      moverNieve(copos, h * 60, j.speed * 0.25);
    });
    if (faseRef.current === "juego" && j.final) {
      setFin({ ...j.final, record: guardarRecord("vuelo", j.final.puntos) });
      rk.abrir({ puntos: j.final.puntos, a: j.final.regalos, b: j.final.dulces, segundos: Math.ceil(j.t) + 1 });
      if (celular) dejarPantallaCompleta(); // para escribir el nombre con el teclado derecho
      setFase("fin");
    }
    dibujarVuelo(c, j, copos, ahora);
  };

  const pide = rk.paso === "pide" || rk.paso === "guardando";
  useVolverSolo(fase === "fin", ARCADE.volverIntro * (pide ? 2 : 1), () => { cerrarRanking(); setFase("intro"); });

  const portada = celular && fase === "intro" ? (
    <PortadaCelular
      titulo="Vuelo de Papá Noel" texto={`${ARCADE.vueloSegundos} segundos para dejar regalos en las chimeneas y juntar dulces y relojes.`}
      pasos={[{ icono: "arrastra", titulo: "Arrastra el dedo", texto: "El trineo sigue tu movimiento." }, { icono: "toca", titulo: "Toca para soltar", texto: "Un toque corto, otro dedo o el botón." }]}
      boton="¡A volar!" color="#C93A3A" sombra="#7E1F1F" alEmpezar={empezar}
    />
  ) : celular && fase === "fin" ? (
    <FinCelular
      sobre="¡SE ACABÓ EL TIEMPO!" puntos={fin.puntos} color="#C93A3A" sombra="#7E1F1F" rk={rk} alEmpezar={empezar}
      datos={[{ nombre: "regalos", valor: String(fin.regalos), etiqueta: "regalos" }, { nombre: "dulces", valor: String(fin.dulces), etiqueta: "dulces" }]}
    />
  ) : null;

  return (
    <GameStage celular={!!celular} portada={portada} cuadro={cuadro} etiqueta="Juego Vuelo de Papá Noel. Usa las flechas para volar y la barra espaciadora para soltar regalos.">
      {fase === "intro" && !celular && (
        <Velo>
          <Tarjeta ancho={820} data-fase="intro">
            <Sobre>JUEGO NAVIDEÑO {MARCA.nombre.toUpperCase()}</Sobre>
            <h1 style={{ margin: "8px 0 0", fontFamily: POPPINS, fontSize: 64, lineHeight: 1.05, fontWeight: 800 }}>Vuelo de Papá Noel</h1>
            <p style={{ margin: "14px 0 0", fontSize: 22, color: "#DCE6FC" }}>Vuela sobre los techos antes de que se acabe el tiempo y deja cada regalo justo en su chimenea.</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 14, marginTop: 30, textAlign: "left" }}>
              <Regla titulo="+100" color="#F5D27A">por cada dulce</Regla>
              <Regla titulo="+5 s" color="#9FE0B8">por cada reloj</Regla>
              <Regla titulo="+300" color="#FFFFFF">regalo en la chimenea</Regla>
              <Regla titulo="Cuidado" color="#FFB4B4" fondo="#5A1E1E">tormentas −5 s, cuervos −150</Regla>
            </div>
            <p style={{ margin: "26px 0 0", fontSize: 19, color: "#B3C8F8" }}>Flechas para volar · Barra espaciadora para soltar un regalo</p>
            <BotonGrande color="#C93A3A" sombra="#7E1F1F" onClick={empezar} data-empezar aria-label="Empezar a volar">¡A volar!</BotonGrande>
            <VolverJuegos />
          </Tarjeta>
          <MandoQr mando={mando} />
        </Velo>
      )}

      {fase === "juego" && celular && (
        <div data-fase="juego">
          <CapaGestos
            pista="Arrastra para volar · Toca para soltar un regalo"
            baja={(id, x, y) => { const j = g.current; if (j) gesto.baja(id, x, y, performance.now() / 1000, { x: j.px, y: j.py }); }}
            mueve={(id, x, y) => gesto.mueve(id, x, y)}
            sube={(id, cancelado) => gesto.sube(id, performance.now() / 1000, cancelado)}
          />
          <Pad
            aria-label="Soltar regalo" data-pad="soltar" alTocar={() => { soltar.current = true; }}
            style={{ position: "absolute", left: 34, bottom: 40, width: 190, height: 190, borderRadius: 999, border: "5px solid #F5D27A", background: "rgba(201,58,58,0.9)", fontSize: 34, lineHeight: 1.1 }}
          >Soltar regalo</Pad>
        </div>
      )}

      {fase === "juego" && !celular && (
        <div data-fase="juego">
          <MandoAviso mando={mando} />
          <Pad
            aria-label="Soltar regalo" data-pad="soltar"
            alTocar={() => { soltar.current = true; }}
            style={{ position: "absolute", left: 36, bottom: 32, minWidth: 210, minHeight: 92, borderRadius: 26, border: "4px solid #F5D27A", background: "rgba(201,58,58,0.92)" }}
          >Soltar regalo</Pad>
          <div style={{ position: "absolute", right: 36, bottom: 32, display: "grid", gridTemplateColumns: "repeat(3, 84px)", gridTemplateRows: "repeat(2, 84px)", gap: 10 }}>
            {FLECHAS.map((f) => (
              <Pad
                key={f.dir} aria-label={f.nombre} data-pad={f.dir}
                alTocar={() => { tactil.current[f.dir] = true; }} alSoltar={() => { tactil.current[f.dir] = false; }}
                style={{ gridColumn: f.col, gridRow: f.fila, borderRadius: 22, border: "3px solid #4A73E6", background: "rgba(18,48,134,0.85)" }}
              >
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={f.d} /></svg>
              </Pad>
            ))}
          </div>
        </div>
      )}

      {fase === "fin" && !celular && (
        <Velo fuerte>
          <Tarjeta ancho={rk.activo ? 1130 : 760} data-fase="fin" style={rk.activo ? { marginRight: 352, padding: "36px 40px", display: "grid", gridTemplateColumns: "minmax(0, 1fr) 440px", gap: 40, alignItems: "center" } : undefined}>
            <div>
            <Sobre>¡SE ACABÓ EL TIEMPO!</Sobre>
            <p data-dato="puntos" style={{ margin: "10px 0 0", fontFamily: POPPINS, fontSize: rk.activo ? 92 : 112, lineHeight: 1, fontWeight: 800 }}>{fin.puntos}</p>
            <p style={{ margin: "4px 0 0", fontSize: 22, color: "#DCE6FC" }}>puntos</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 14, marginTop: 28 }}>
              <Dato nombre="regalos" valor={String(fin.regalos)} etiqueta="regalos entregados" />
              <Dato nombre="dulces" valor={String(fin.dulces)} etiqueta="dulces" />
              <Dato nombre="record" valor={String(fin.record)} etiqueta={rk.activo ? "récord de este equipo" : "récord de hoy"} oro />
            </div>
            {rk.activo && <PasoNombre rk={rk} grande conectado={mando.conectado} />}
            {!pide && <BotonGrande color="#C93A3A" sombra="#7E1F1F" onClick={empezar} data-empezar aria-label="Jugar otra vez">Jugar otra vez</BotonGrande>}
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

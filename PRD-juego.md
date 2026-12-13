# PRD · Juego navideño USIL – Atrapa la Navidad

Dec 13, 2026 · @Frank

## Resumen y objetivo

«Atrapa la Navidad» es un juego para 2 personas en la pantalla gigante del decorado navideño de USIL: cada una escanea un QR, su celular se vuelve el control y mueve a su duende para atrapar objetos navideños y esquivar los peligrosos durante 60 segundos.

- **Para qué:** que el jurado y los visitantes jueguen en segundos, sin instalar nada, y vivan el decorado de forma divertida.
- **Dónde:** pantalla gigante del decorado y celulares de los jugadores, en navidad.nautia.space.
- **Cuándo:** visita del jurado, 14 de diciembre de 2026.
- **Incluye también:** la pantalla de inicio con 3 opciones y el collage vivo de «Así nació nuestra decoración».
- **Maquetas:** [lienzo, pestaña «Inicio y juego navideño»](https://claude.ai/artifact/KoGd1KmyY4aj3marS3bJRS).

## Decisiones y alcance

| Tema | Decisión |
| --- | --- |
| Jugadores | 2 por partida: Jugador 1 duende rojo, Jugador 2 duende verde |
| Control | El celular de cada jugador: flechas izquierda y derecha, sin instalar nada |
| Duración | 60 segundos por partida |
| Objetos buenos | Regalo +10, esfera +5, bastón de caramelo +5, estrella +25 (rara) |
| Objetos peligrosos | Carbón −15, petardo −25, carámbano congela 2 segundos |
| Escenario | Pueblo nevado de noche, con nieve que cae |
| Fotos de jugadores | No se piden: los duendes llevan una cara ilustrada |
| Cuentas | Ninguna; solo nombre y código de sala |
| Datos | No se guarda nada personal; los puntajes se borran al día siguiente |
| Dominio y hosting | navidad.nautia.space en Vercel, Supabase para el tiempo real |

**Fuera de alcance:** más de 2 jugadores, ranking histórico, sonido personalizado por jugador y modo sin internet.

## Pantalla gigante: inicio, collage, sala, partida y resultado

La pantalla gigante abre una sola página a pantalla completa (1920 × 1080, Chrome) en /pantalla. Se maneja tocando la pantalla, si es táctil, o con mouse.

1. **Inicio.** Título «¿Qué quieres vivir hoy?» con 3 tarjetas: «Así nació nuestra decoración», «Creemos el video navideño» y «Juego navideño». Si nadie toca nada en 90 s, pasa solo al collage como fondo.
2. **Collage de la decoración.** Ver sección propia. Botón «Volver al inicio».
3. **Sala de jugadores.**
   - Título «Atrapa la Navidad», QR grande y código de sala (por ejemplo, NAV-25).
   - Tarjeta del Jugador 1 y del Jugador 2: «Esperando…» hasta que alguien entra; luego su nombre, su duende saltando y «¡Listo!».
   - Leyenda de objetos con sus puntos.
   - Con los 2 listos, cuenta regresiva 3, 2, 1 y empieza la partida.
4. **Partida.**
   - Arriba: tarjeta de cada jugador con su puntaje y, al centro, el reloj con barra.
   - Los objetos caen desde arriba a distintas velocidades; los duendes se mueven abajo, sobre la nieve.
   - Al atrapar algo aparece «+10» sobre el duende; si lo golpea algo peligroso, «−15» en rojo o «¡CONGELADO!» en celeste.
   - En los últimos 10 s el reloj se pone rojo y caen más objetos.
5. **Resultado.** «¡\[Nombre\] gana!» con confeti, corona y podio con puntos y resumen (regalos, estrellas, carbones). Botones: «¡Revancha!» (mismos jugadores), «Nuevos jugadores» (vuelve a la sala) y «Volver al inicio». Si nadie elige en 30 s, vuelve a la sala.

Empate: gana quien atrapó más estrellas; si siguen iguales, se declara empate.

## Celular de cada jugador: unirse, control y fin

Cada jugador usa su propio celular en vertical, desde el navegador, en /jugar/\[codigo\]. Son 3 pantallas.

1. **Unirse.** El código de sala viene ya puesto desde el QR. La persona escribe su nombre (máximo 12 caracteres) y ve qué jugador le tocó («Eres el Jugador 2 · Duende verde») y contra quién juega. Una mini guía explica atrapar y esquivar. Botón «¡Estoy listo!».
2. **Control.**
   - Arriba: su nombre y color, el reloj y sus puntos en grande; debajo, el puntaje del rival.
   - Una barra muestra en qué parte de la pantalla está su duende.
   - Dos botones gigantes, izquierda y derecha: mientras se mantienen presionados, el duende se mueve.
   - Avisos: «+10» al atrapar, vibración corta al ser golpeado y «¡Te congelaron!» con los botones apagados durante 2 s.
   - La pantalla no se apaga mientras dura la partida (Wake Lock).
3. **Fin.** «¡Ganaste!» o «¡Buen juego!», su lugar, sus puntos y su resumen. Botones: «¡Pedir revancha!» y «Dejar el puesto a otra persona».

**Si la sala está llena:** «Ya hay 2 jugadores. Espera la siguiente partida», y la persona queda en espera para la siguiente.\
**Si se desconecta:** tiene 10 s para volver con el mismo enlace; si no, su duende se queda quieto y la partida sigue.

## Reglas y mecánica del juego

Gana quien tenga más puntos al terminar los 60 segundos. El puntaje nunca baja de 0.

| Objeto | Efecto | Frecuencia aproximada |
| --- | --- | --- |
| Regalo | +10 puntos | 30 % |
| Esfera | +5 puntos | 22 % |
| Bastón de caramelo | +5 puntos | 18 % |
| Estrella | +25 puntos | 5 % |
| Carbón | −15 puntos | 13 % |
| Petardo | −25 puntos | 6 % |
| Carámbano | Congela al duende 2 s (no se mueve) | 6 % |

**Mecánica**

- Campo de juego: el ancho completo de la pantalla; cada duende puede ir de lado a lado y pueden cruzarse.
- Velocidad del duende: cruza la pantalla en unos 2 s con el botón presionado.
- Caída: un objeto nuevo cada 0,7 s al inicio y cada 0,4 s en los últimos 10 s; cada objeto tarda entre 2,5 y 4 s en caer.
- Atrapar: cuenta cuando el objeto toca la zona de las manos y la cabeza del duende. Si dos duendes tocan el mismo objeto, se lo lleva el primero en tocarlo.
- Congelado: el duende se ve celeste y no responde 2 s; luego tiene 1 s de protección contra otro carámbano.
- Las frecuencias son ajustables en un archivo de configuración para probar en el ensayo.

## Arquitectura técnica y tiempo real

La pantalla gigante es la única que calcula el juego; los celulares solo envían botones y reciben su estado. Así no hay desacuerdos entre pantallas y el juego se siente fluido.

**Stack**

- Next.js 15 (App Router, TypeScript, Tailwind) en Vercel, en navidad.nautia.space.
- Supabase Realtime: canales de broadcast y presencia por sala. No se escribe en la base de datos durante la partida.
- Dibujo del juego: canvas 2D a 60 fps en la pantalla gigante (o PixiJS si hace falta más rendimiento).
- Gráficos: los duendes, objetos, guirnalda, nieve y pueblo nevado de las maquetas, exportados como SVG o sprites.

**Rutas**

| Ruta | Quién | Qué hace |
| --- | --- | --- |
| /pantalla | Pantalla gigante | Inicio, collage, sala, partida y resultado |
| /jugar/\[codigo\] | Celular | Unirse, control y fin |

**Mensajes por el canal `sala:[codigo]`**

| Mensaje | De | A | Contenido |
| --- | --- | --- | --- |
| join | Celular | Pantalla | nombre, id de sesión |
| assign | Pantalla | Celular | jugador 1 o 2, color, rival |
| ready | Celular | Pantalla | listo para empezar |
| input | Celular | Pantalla | izquierda, derecha o quieto (al presionar y al soltar) |
| state | Pantalla | Celulares | reloj, puntajes, posición, congelado (5 veces por segundo) |
| event | Pantalla | Celular | atrapó (+n), golpe (−n), congelado |
| end | Pantalla | Celulares | ganador, puntajes y resumen |

**Latencia:** objetivo menor a 150 ms entre presionar y ver moverse al duende. Los celulares envían solo cambios (presionar y soltar), no un flujo continuo.

**Datos guardados:** opcionalmente, una tabla `game_results` (sala, nombres, puntajes, fecha) para mostrar el récord del día; se borra a las 24 h. Sin fotos ni datos personales.

**Sala:** el código se genera al abrir /pantalla y se renueva en cada «Nuevos jugadores», para que nadie se cuele desde una sala vieja.

## Collage de la decoración

Una sola vista que avanza sola y sirve también de fondo: fotos y videos del armado del decorado flotan, aparecen y desaparecen, y cada 5 s uno se agranda al centro con su título.

- **Fondo:** 18 piezas estilo polaroid repartidas y giradas; cada una aparece, sube un poco y se desvanece a su propio ritmo. Los videos se reproducen en silencio y en bucle dentro de su polaroid.
- **Destacado:** cada 5 s una foto o video crece al centro (780 px de ancho) con título y etapa (La idea, Manos a la obra, Los detalles, Resultado final). Los videos destacados se reproducen hasta 8 s.
- **Encima:** nieve, guirnalda, el título «Así nació nuestra decoración» y el botón «Volver al inicio».
- **Contenido:** una carpeta `public/decoracion/` con las fotos (JPG, 1600 px de lado mayor) y videos cortos (MP4 H.264, 720p, sin audio, menos de 10 s) y un archivo `decoracion.json` con título y etapa de cada uno.
- **Pendiente:** Frank entrega las fotos, los videos y sus títulos.

## Criterios de aceptación

- [ ] Dos personas escanean el QR y en menos de 30 segundos están jugando, en Android y en iPhone.
- [ ] El duende responde al botón en menos de 150 ms y se mueve sin saltos en la pantalla gigante.
- [ ] Los puntos, el congelado y los avisos coinciden en la pantalla y en el celular de cada jugador.
- [ ] La partida dura 60 s exactos y en los últimos 10 s aumenta la caída de objetos.
- [ ] El resultado muestra al ganador correcto, y el empate se resuelve por estrellas.
- [ ] «¡Revancha!» arranca otra partida con los mismos jugadores sin volver a escanear.
- [ ] Un tercer celular que entra ve «Sala llena» y queda en espera.
- [ ] Si un jugador se desconecta, la partida sigue y puede volver en 10 s.
- [ ] La pantalla gigante mantiene 60 fps con nieve, objetos y 2 duendes.
- [ ] Sin nadie tocando, el inicio pasa solo al collage, y el collage corre sin cortes al menos 1 hora.

## Plan hasta el evento

El evento es mañana, así que va primero lo que el jurado verá jugar.

1. **Hoy en la mañana · Base.** Proyecto, despliegue en Vercel, dominio y canal de tiempo real funcionando entre un celular y la pantalla.
2. **Hoy al mediodía · Juego.** Sala, partida con objetos y duendes, puntajes y resultado en /pantalla; control y fin en /jugar.
3. **Hoy en la tarde · Inicio y collage.** Pantalla de inicio con 3 opciones y collage con el material que entregue Frank.
4. **Hoy en la noche · Ensayo.** Prueba con 2 celulares reales y la pantalla del evento; ajustar velocidades y frecuencias.
5. **14 dic · Evento.** Abrir /pantalla en Chrome a pantalla completa antes de que llegue el jurado.

**Si el tiempo aprieta:** se presenta el juego y el inicio; el collage puede usar menos fotos.

## Prompt para Claude Code

Deja en la carpeta del proyecto este PRD exportado como `PRD-juego.md` y el zip de maquetas descomprimido en `maquetas/` (incluye el logo y la cara de Nachito en `maquetas/assets/`). Luego pega este texto:

```markdown
Vas a construir «Atrapa la Navidad», un juego para 2 jugadores en la pantalla gigante del decorado navideño de USIL, más la pantalla de inicio y el collage de la decoración. Lee PRD-juego.md completo antes de escribir código: es la fuente de verdad. El evento es el 14 de diciembre de 2026, así que prioriza que el juego funcione bien.

Referencia visual exacta: la carpeta maquetas/ (archivos .dc.html del editor de diseño; no se ejecutan solos, úsalos para copiar diseño, textos, colores, tamaños, animaciones y SVG). Pantallas: maquetas/pantallas/ (Inicio, DecoCollage, JuegoSala, JuegoPartida, JuegoFinal) y maquetas/celular/ (CelUnirse, CelControl, CelFin). Componentes con los SVG del duende, objetos, nieve, guirnalda, árbol y pueblo nevado: maquetas/componentes/. Colores: #1D50DB, #0D2160, #E2BC6F, #F5D27A, #C93A3A, #2A7048. Tipografías: Poppins y Source Sans 3.

Stack: Next.js 15 (App Router, TypeScript, Tailwind) en Vercel, dominio navidad.nautia.space. Supabase Realtime (broadcast y presencia por sala) para comunicar celulares y pantalla; no escribas en la base de datos durante la partida. El juego se calcula solo en la pantalla gigante y se dibuja en canvas 2D a 60 fps; los celulares solo envían presionar y soltar, y reciben su estado.

Trabaja en este orden y no avances sin que lo anterior funcione:
1. Base: proyecto, despliegue en Vercel y un canal Realtime de prueba entre un celular y /pantalla. Dime el registro DNS que debo crear en Namecheap.
2. Juego: /pantalla con sala (QR + código), cuenta regresiva, partida y resultado; /jugar/[codigo] con unirse, control y fin. Reglas, puntos, frecuencias y mecánica exactas del PRD, con un archivo de configuración para ajustarlas. Vibración y Wake Lock en el celular.
3. Inicio y collage en /pantalla: 3 tarjetas, paso automático al collage tras 90 s sin uso, y collage leído desde public/decoracion/decoracion.json (deja datos de ejemplo hasta que entregue el material).
4. Pulido: rendimiento a 60 fps, reconexión de 10 s, sala llena y empate por estrellas.

Reglas:
- Pregunta antes de cambiar el alcance del PRD.
- No guardes claves de servicio en el cliente.
- Al terminar cada paso, dame un resumen corto, cómo probarlo con 2 celulares y la URL de Vercel.
- Al final, revisa los criterios de aceptación del PRD y dime cuáles verificaste y cómo.
```

# PRD · Juegos arcade USIL – Vuelo de Papá Noel y Reno saltarín

Dec 14, 2026 · @Frank

## Resumen

Agregamos dos juegos de un solo jugador a la experiencia navideña de USIL en navidad.nautia.space, para que el jurado y los visitantes jueguen en la pantalla gigante junto a la decoración. Se suman al juego de 2 jugadores con celular (Atrapa la Navidad) y se entra a ellos desde un menú propio, «Juegos arcade».

- **Vuelo de Papá Noel:** Papá Noel vuela en su trineo con renos sobre los techos, contra reloj. Junta dulces para sumar puntos y relojes para sumar tiempo, esquiva tormentas y cuervos, y suelta regalos en las chimeneas.
- **Reno saltarín:** carrera sin fin al estilo del dinosaurio de Chrome. El reno salta (también doble salto) y se agacha para esquivar obstáculos navideños mientras corre cada vez más rápido.

Los dos se juegan sin registrarse, sin celular y sin internet una vez cargada la página. Las maquetas jugables ya existen en el canvas de diseño (pestaña Juegos arcade) y son la referencia visual y de reglas para el desarrollo.

## Decisiones y alcance

| Tema | Decisión |
| --- | --- |
| Jugadores | Uno por partida, en la pantalla gigante. Sin celular ni código de sala. |
| Entrada | Menú «Juegos arcade» con dos tarjetas. Se agrega como cuarta opción en la pantalla de Inicio. |
| Control | Teclado (flechas y espacio) y botones táctiles grandes en pantalla. |
| Datos | No se guarda nada de los jugadores. El récord del día vive en el navegador de la pantalla. |
| Backend | No usan Supabase: todo corre en el navegador. |
| Arte | Dibujado con canvas 2D en código, con colores y fuentes de USIL. No se copia arte de terceros. |
| Resolución | Lienzo lógico de 1600 × 900 que se escala a cualquier pantalla 16:9. |

**Entra:** los dos juegos completos (intro, partida, resultado), el menú arcade, la opción en Inicio y el récord del día.

**No entra:** ranking con nombres, sonido y música, modo de 2 jugadores, control desde el celular ni guardar partidas en servidor. Quedan como mejoras posibles después del evento.

## Flujo de pantallas

Cada juego tiene tres estados en una sola página, y el fondo animado nunca se detiene: mientras nadie juega, la escena se mueve sola y sirve de vitrina.

1. **Inicio** (ya existe): se agrega la tarjeta «Juegos arcade» que lleva al menú.
2. **Menú arcade:** título «¿A qué jugamos hoy?», dos tarjetas con ilustración animada y botón Jugar, y el enlace «Volver al inicio».
3. **Intro del juego:** tarjeta centrada sobre la escena en movimiento, con el nombre, una frase de qué hacer, las reglas en recuadros y el botón grande para empezar («¡A volar!» o «¡A correr!»). Enter o espacio también empiezan.
4. **Partida:** cuenta regresiva 3-2-1, marcador arriba y botones táctiles en las esquinas inferiores.
5. **Resultado:** puntos grandes, tres datos de la partida y el récord del día, con los botones «Jugar otra vez» y «Volver a los juegos».

Si nadie toca la pantalla de resultado durante 45 segundos, vuelve sola a la intro para el siguiente visitante.

## Juego 1 · Vuelo de Papá Noel

La partida dura 60 segundos (configurable de 30 a 120) y termina cuando el tiempo llega a cero. Gana más puntos quien junta más dulces y acierta más chimeneas.

**La escena.** El mundo avanza de derecha a izquierda sobre una fila infinita de casas de colores con techo nevado, luces y una chimenea cada una. Detrás hay colinas y pinos en paralaje, cielo nocturno con luna y estrellas, y nieve que cae. El trineo lleva a Papá Noel, un saco de regalos, «USIL» en dorado y dos renos (el de adelante con nariz roja).

**Movimiento.** Las flechas aceleran el trineo en las cuatro direcciones con un poco de inercia. Se mueve dentro de la zona x 60–1180 e y 150–600, así que nunca choca con los techos. La velocidad del mundo empieza en 4,2 y sube 0,05 por segundo hasta 9.

| Objeto | Qué hace | Aparece cada |
| --- | --- | --- |
| Dulce | +100 puntos | 0,45–0,9 s |
| Reloj | +5 s (máximo 99 s) | 5–8 s |
| Regalo en la chimenea | +300 puntos la primera vez por casa; +50 si la casa ya tenía regalo | lo suelta el jugador |
| Regalo en el techo | +20 puntos («Casi») | lo suelta el jugador |
| Nube de tormenta | −5 s | 2,6–4 s, cada vez más seguido (mínimo 1,4 s) |
| Cuervo | −150 puntos (nunca baja de 0) | 3,5–5,5 s, cada vez más seguido (mínimo 1,6 s) |

**Soltar regalos.** Con espacio o el botón «Soltar regalo» cae un regalo con gravedad, girando, con una pausa de 0,45 s entre uno y otro. Las chimeneas que esperan regalo tienen un aro dorado que late; las que ya lo recibieron echan humo.

**Al recibir un golpe** el trineo parpadea, la pantalla tiembla y por 1,2 s no recibe otro daño. Cada punto ganado o perdido aparece como texto flotante en el lugar del choque.

**Marcador:** Tiempo (en rojo los últimos 10 s), Puntos y Regalos entregados. **Resultado:** puntos, regalos entregados, dulces y récord del día.

## Juego 2 · Reno saltarín

El reno corre sin parar y la partida termina al perder las 3 vidas (configurable de 1 a 5). El puntaje es la distancia (1 punto cada 10 px recorridos) más 50 por cada bastón de caramelo.

**La escena.** Suelo nevado a 760 px, pinos, dos capas de montañas en paralaje, luna, aurora suave y nieve. El cielo cambia cada 1000 puntos: noche azul, noche verde y noche morada, y vuelve a empezar. El reno tiene bufanda azul, cascabel y nariz roja; al agacharse se aplasta.

**Física** (valores por cuadro a 60 fps):

- Primer salto con impulso −20 y segundo salto en el aire con −17; el doble salto muestra «¡Doble!».
- Gravedad 1,05; agachado en el aire, 2,4 (baja más rápido).
- Altura del reno de pie: 118 px; agachado: 62 px.
- La velocidad empieza en 9 y sube 0,12 por segundo hasta 21. Los obstáculos salen cada vez más juntos.

| Obstáculo | Tamaño | Cómo se esquiva |
| --- | --- | --- |
| Muñeco de nieve | 70 × 120 px, en el suelo | Saltar |
| Pila de regalos | 110 × 70 px, en el suelo; a veces dos seguidas | Saltar (las dobles, con doble salto) |
| Esfera colgante | 70 px, su borde inferior a 82 px del suelo | Agacharse |
| Cuervo bajo | 80 × 44 px, a 96 px del suelo | Agacharse |
| Cuervo alto | a 96–136 px del suelo | Seguir corriendo sin saltar |

**Bastones de caramelo:** salen cada 0,8–1,6 s, solos o en fila de tres, a 0, 110, 220 o 330 px sobre el suelo. Los más altos solo se alcanzan con doble salto.

**Al chocar** se pierde una vida, aparece «¡Auch! −1 vida», la pantalla tiembla y el reno parpadea 1,3 s sin recibir otro daño.

**Marcador:** Puntos, Distancia en metros (1 m = 40 px) y Vidas como corazones. **Resultado:** puntos, metros, bastones y récord del día.

## Controles

Los dos juegos se manejan igual de bien con teclado que con la pantalla táctil; los botones en pantalla solo se ven durante la partida.

| Acción | Teclado | Pantalla táctil |
| --- | --- | --- |
| Empezar o jugar otra vez | Enter o espacio | Botón grande de la tarjeta |
| Vuelo: mover el trineo | Flechas o W A S D | Cruceta de 4 flechas, abajo a la derecha (84 px cada botón) |
| Vuelo: soltar regalo | Espacio | «Soltar regalo», abajo a la izquierda |
| Reno: saltar / doble salto | Flecha arriba, W o espacio (otra vez en el aire) | «Saltar», abajo a la derecha |
| Reno: agacharse | Flecha abajo o S, mantenida | «Agacharse» mantenido, abajo a la izquierda |

- Mantener presionada una flecha o un botón repite el movimiento; al soltar, se detiene. Al salir del juego se sueltan todas las teclas.
- La tecla repetida del sistema no cuenta como nuevo salto.
- Flechas y espacio no deben desplazar la página.
- El foco de teclado no se ve durante la partida (sin borde amarillo en la pantalla gigante).

## Arquitectura técnica

Los juegos viven en el mismo proyecto Next.js 15 de navidad.nautia.space (Vercel) como páginas de cliente, sin llamadas al servidor.

| Ruta | Pantalla |
| --- | --- |
| /arcade | Menú arcade |
| /arcade/vuelo | Vuelo de Papá Noel |
| /arcade/reno | Reno saltarín |

**Estructura sugerida**

- `app/arcade/page.tsx`, `app/arcade/vuelo/page.tsx`, `app/arcade/reno/page.tsx`.
- `components/arcade/GameStage.tsx`: lienzo 1600 × 900 que se escala para llenar la pantalla manteniendo 16:9, con las capas de intro, partida y resultado encima.
- `lib/arcade/vuelo.ts` y `lib/arcade/reno.ts`: estado y reglas puras (`step(state, input, dt)`), sin React, para poder probarlas.
- `lib/arcade/draw/`: funciones de dibujo del trineo, renos, casas, obstáculos y fondo.
- `lib/arcade/useGameLoop.ts`: bucle con `requestAnimationFrame` que limita el paso de tiempo entre 0 y 3 cuadros (evita saltos al volver a la pestaña y valores negativos en el primer cuadro).
- `lib/arcade/useKeys.ts`: teclas solo mientras la página del juego está activa, y se limpian al perder el foco.

**Detalles importantes**

- El estado del juego vive en refs, no en estado de React; React solo cambia al pasar de intro a partida y a resultado.
- El marcador se dibuja en el canvas; las tarjetas y los botones son HTML real (accesibles con teclado).
- Récord del día en `localStorage` con la fecha de Lima como clave (`arcade:vuelo:2026-12-14`), envuelto en try/catch.
- Configuración en `lib/arcade/config.ts`: duración del vuelo (60 s), vidas del reno (3) y tiempo de vuelta a la intro (45 s).
- Fuentes Poppins y Source Sans 3 con `next/font` y el logo USIL desde `public/`.

## Criterios de aceptación

- [ ] Inicio muestra la cuarta opción «Juegos arcade» y lleva a /arcade; desde ahí se entra a cada juego y se vuelve.
- [ ] Los dos juegos corren a 60 fps estables en la PC de la pantalla gigante (Chrome, 1920 × 1080) durante 30 minutos seguidos.
- [ ] Se ven completos y sin deformarse en 1920 × 1080, 1600 × 900 y 3840 × 2160.
- [ ] Vuelo: el tiempo baja de 60 a 0 y la partida termina; dulces, relojes, regalos, tormentas y cuervos suman o restan lo indicado en la tabla.
- [ ] Vuelo: un regalo que cae en la chimenea marca la casa como entregada (humo) y no vuelve a dar +300.
- [ ] Reno: el doble salto funciona solo una vez por salto; agachado pasa bajo esferas y cuervos bajos; de pie choca con ellos.
- [ ] Reno: tres choques terminan la partida; mientras parpadea no pierde otra vida.
- [ ] Teclado y botones táctiles hacen lo mismo; flechas y espacio no mueven la página.
- [ ] La cuenta 3-2-1 aparece al empezar y nada se mueve hacia el jugador durante ella.
- [ ] El récord del día se mantiene al recargar y se reinicia al día siguiente.
- [ ] El resultado vuelve solo a la intro tras 45 s sin uso.
- [ ] Funciona sin conexión una vez cargada la página; sin errores en la consola.

## Plan de trabajo

El trabajo cabe en un día de desarrollo con Claude Code, porque las maquetas ya traen las reglas y el dibujo resueltos.

1. **Base (1 h):** rutas, `GameStage` con escalado, bucle de juego, teclas y configuración.
2. **Reno saltarín (2 h):** reglas, dibujo, intro, partida y resultado. Va primero porque es el más simple.
3. **Vuelo de Papá Noel (3 h):** reglas, casas y chimeneas, regalos, intro, partida y resultado.
4. **Menú e Inicio (1 h):** menú arcade y la cuarta tarjeta en Inicio.
5. **Pruebas en la pantalla real (1 h):** tamaños, rendimiento de 30 minutos, pantalla táctil y modo sin conexión; ajustar dificultad con 3 o 4 personas que no conozcan el juego.
6. **Despliegue:** subir a Vercel y dejar la PC de la pantalla con Chrome en pantalla completa en /arcade o en Inicio.

## Prompt para Claude Code

Copia este texto en Claude Code dentro del proyecto de navidad.nautia.space. Antes, pon en la raíz este PRD como `PRD-arcade.md` y descomprime `navidad-usil-juegos-arcade.zip` en una carpeta `maquetas-arcade/`.

```markdown
Vamos a agregar dos juegos arcade de un jugador al proyecto Next.js 15 de navidad.nautia.space (USIL, Navidad 2026).

Lee primero PRD-arcade.md completo. Es la fuente de verdad de reglas, números, controles, rutas y criterios de aceptación.

Usa como referencia visual y de comportamiento las maquetas jugables en maquetas-arcade/:
- maquetas-arcade/jugar/index.html (menú), VueloNoel.html y RenoSalto.html se abren en el navegador y funcionan. Juega con ellas antes de escribir código.
- maquetas-arcade/canvas/*.dc.html tienen el mismo código de dibujo y reglas en la clase Component. Puedes portar esas funciones de dibujo (sleigh, reindeer, house, deer, obstacle, etc.) y los valores de física tal cual a TypeScript.
- maquetas-arcade/assets/logo-usil.png va a public/.

Qué construir:
1. Rutas /arcade, /arcade/vuelo y /arcade/reno como páginas de cliente, sin backend ni Supabase.
2. Un componente GameStage con lienzo lógico 1600x900 escalado a 16:9, y capas HTML para intro, partida (botones táctiles) y resultado.
3. Lógica de cada juego como funciones puras en lib/arcade/ (step(state, input, dt)), separada del dibujo y de React. Agrega pruebas unitarias para puntajes, tiempo, vidas, doble salto y agacharse.
4. Bucle con requestAnimationFrame que limite dt entre 0 y 3 cuadros.
5. Teclas solo mientras el juego está activo; preventDefault en flechas y espacio; ignorar la repetición automática para el salto; limpiar teclas al perder el foco.
6. Récord del día en localStorage con la fecha de Lima en la clave, dentro de try/catch.
7. Vuelta automática a la intro tras 45 s en la pantalla de resultado.
8. Una cuarta tarjeta «Juegos arcade» en la pantalla de Inicio existente que lleve a /arcade, con el mismo estilo de las otras tres.
9. Valores configurables en lib/arcade/config.ts: duración del vuelo 60 s, vidas del reno 3, regreso a la intro 45 s.

Reglas de estilo: colores y fuentes USIL (#0D2160, #1D50DB, dorado #F5D27A, rojo #C93A3A, verde #2A7048; Poppins y Source Sans 3 con next/font). Textos en español, tal como en las maquetas. Botones HTML reales con aria-label en los de solo ícono. Sin emojis.

Orden de trabajo: base y GameStage, luego Reno saltarín, luego Vuelo de Papá Noel, luego menú e Inicio. Al terminar cada juego, corre las pruebas, ábrelo en el navegador y comprueba los criterios de aceptación del PRD que le corresponden. Al final, repasa toda la lista de criterios y dime cuáles cumpliste y cuáles quedan pendientes.
```

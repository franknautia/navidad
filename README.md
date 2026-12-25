# Duendes USIL · Navidad 2026 (demo)

Cada persona sube su selfie desde el celular, su cara aparece en un duende y todos bailan en la pantalla grande.
Demo interna: un solo video (`public/demo/arbol_christmas.mp4`), sin descargas, todo detrás de contraseña.

## Rutas
| Ruta | Quién | Qué hace |
|---|---|---|
| `/` y `/s/[codigo]` | Participante | Consentimiento, foto, ajuste del óvalo y la boca, nombre, sala de espera |
| `/admin` | Anfitrión (ADMIN_PASSWORD) | Abrir sala, ver puestos, sacar gente, lanzar, volver a portada, nueva ronda |
| `/admin/marcar` | Anfitrión | Revisar el marcado de caras del video y asignar puestos |
| `/pantalla` | Laptop del evento | Portada con QR y, al lanzar, el video con las caras encima |
| `/arcade`, `/arcade/vuelo`, `/arcade/reno` | Pantalla grande | Juegos arcade de un jugador: teclado, botones táctiles o el celular como control (QR). Ver `PRD-arcade.md` |
| `/mando/[codigo]` | Celular | Control de los juegos arcade. Se entra con el QR de la pantalla, sin clave |

## Juegos arcade
- Reglas puras en `lib/arcade/vuelo.ts` y `lib/arcade/reno.ts`; dibujo en `lib/arcade/draw/`; pantallas en `components/arcade/`.
- Ajustes (duración del vuelo, vidas del reno, regreso a la intro) en `lib/arcade/config.ts`.
- Pruebas de las reglas: `npm test`.
- El récord del día se guarda en el navegador con la fecha de Lima (`arcade:vuelo:AAAA-MM-DD`).
- **Control desde el celular:** cada juego muestra un QR y un código `ARC-###`. El celular abre `/mando/[codigo]` y manda sus botones por un canal de Supabase Realtime (`mando:[codigo]`, sin base de datos); la pantalla sigue calculando todo. Juega un celular a la vez; si otro entra, espera y toma el control cuando el primero lo deja o pierde la señal (7 s). Protocolo en `lib/arcade/mando.ts`, lado pantalla en `lib/arcade/useMando.ts`.
- **Música:** dos canciones propias estilo consola de 8 bits (`public/arcade/musica-vuelo.m4a` y `musica-reno.m4a`), compuestas y sintetizadas con `tools/musica_arcade.py` (`python3 tools/musica_arcade.py carpeta` y luego `ffmpeg -i carpeta/vuelo.wav -c:a aac -b:a 96k public/arcade/musica-vuelo.m4a`). Suenan durante la partida; el botón «Música» de la pantalla las apaga.

## Caras provisionales del video
- Las fotos que estén en la carpeta `provisional/` del bucket privado `faces` (Supabase) ocupan los puestos libres del video, en lugar de Nachito. `GET /api/provisional` las entrega con enlaces firmados de 1 hora; `lib/provisional.ts` les busca la cara y las encuadra.
- No están en el repositorio. Para dejar de usarlas, se borra esa carpeta del bucket: los puestos libres vuelven a Nachito. La limpieza automática no toca esa carpeta.

## Variables de entorno
Ver `.env.example`. `SUPABASE_SERVICE_ROLE_KEY` es opcional: sin ella el servidor usa la Edge Function
`service-proxy` (que tiene la service key dentro de Supabase) autenticada con `SERVICE_PROXY_SECRET`.

## Marcado del video
```bash
pip install opencv-python-headless numpy
npm run detect        # detecta los óvalos blancos cuadro por cuadro → public/demo/detections.json
npm run positions -- --auto   # asignación automática de puestos → marks.json + positions.json
npm run dev           # luego revisar y corregir en /admin/marcar y Guardar
```

## Supabase
Proyecto `navidad` (yezqmovfcthqjpdmhhrd). Esquema en `supabase/migrations/`, función en `supabase/functions/service-proxy/`.
Borrado a los 7 días: Vercel Cron diario → `/api/cron/cleanup` (requiere `CRON_SECRET`).

## Versión Nautia (solo los juegos)

Los tres juegos (Atrapa la Navidad, Vuelo de Papá Noel y Reno saltarín) también se publican con la marca Nautia en
`https://nautia.space/feliznavidad/`, como sitio estático: no usa servidor propio ni base de datos; la pantalla y los
celulares se hablan por Supabase Realtime.

- `npm run build:nautia` arma el sitio en `nautia/sitio/` (ver `tools/nautia-build.mjs`): copia componentes y lógica,
  cambia los azules de USIL por los verdes de Nautia, usa las páginas de `nautia/app` y exporta con la carpeta base
  `/feliznavidad`. La versión USIL no cambia.
- Marca, rutas y enlaces del QR salen de `lib/marca.ts` (`NEXT_PUBLIC_MARCA=nautia`). En el sitio estático el código
  de la sesión viaja en `?c=`: `/feliznavidad/jugar/?c=NAV-7K3M9` y `/feliznavidad/mando/?c=ARC-7K3M9`.
- Publicar: subir el contenido de `nautia/sitio/` a `public_html/feliznavidad/` del hosting y dejar ahí
  `nautia-blanco.png` (logo) y `favicon.ico`, que ya están en el servidor y no se guardan en este repositorio.
- Vista previa al compartir el enlace: `compartir.jpg` (1200 × 630), también en el servidor. Es `nautia/compartir/base.jpg`
  con el logo encima: `convert base.jpg \( nautia-blanco.png -resize 230x \) -gravity north -geometry +0+28 -composite -quality 88 compartir.jpg`.
- La música de Atrapa en esta versión es propia (`public/arcade/musica-atrapa.m4a`, de `tools/musica_arcade.py`).

### Jugar en el propio celular

Si «Vuelo de Papá Noel» o «Reno saltarín» se abren en un celular (`lib/arcade/useCelular.ts`), se juegan ahí mismo, sin QR
ni sesión: se manejan tocando (`lib/arcade/gestos.ts`), llenan la pantalla y se pausan al cambiar de aplicación. En Android
piden pantalla completa y horizontal; en iPhone, que no lo permite, el juego se dibuja girado. En laptops, tabletas y
pantallas grandes no cambia nada: sigue el QR con una sesión por pantalla.

### Ranking del día

Al terminar el vuelo o el reno, si el puntaje entra entre los 10 mejores de hoy (día de Lima) se pide un nombre o apodo de
hasta 12 letras: en el propio celular, en el celular que hace de control o con el teclado. Reglas en `lib/arcade/ranking.ts`,
llamadas en `lib/arcade/useRanking.ts`. Los datos viven en `private.arcade_ranking` (nombre, puntaje y fecha), a la que el
navegador solo llega con las funciones `arcade_ranking` y `arcade_guardar`
(`supabase/migrations/20261225_ranking_arcade.sql`), que filtran groserías y puntajes imposibles. El puntaje se calcula en el
navegador, así que no es a prueba de trampas. Los rankings de más de 30 días se borran solos.

### Sesiones

Cada pantalla que abre un juego crea su propia sesión con un código de 5 letras y números (`lib/codigo.ts`, más de
28 millones de combinaciones, sin 0/1/I/L/O). Los celulares entran a esa sesión con el QR o escribiendo el código;
dos pantallas abiertas a la vez nunca comparten jugadores.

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
| `/arcade`, `/arcade/vuelo`, `/arcade/reno` | Pantalla grande | Juegos arcade de un jugador (teclado o botones táctiles). Sin celular ni servidor. Ver `PRD-arcade.md` |

## Juegos arcade
- Reglas puras en `lib/arcade/vuelo.ts` y `lib/arcade/reno.ts`; dibujo en `lib/arcade/draw/`; pantallas en `components/arcade/`.
- Ajustes (duración del vuelo, vidas del reno, regreso a la intro) en `lib/arcade/config.ts`.
- Pruebas de las reglas: `npm test`.
- El récord del día se guarda en el navegador con la fecha de Lima (`arcade:vuelo:AAAA-MM-DD`).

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

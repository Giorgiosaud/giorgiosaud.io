---
name: web-push-astro
description: Agrega Web Push notifications a un sitio Astro desplegado en Vercel (VAPID keys, service worker, almacenamiento de suscripciones, broadcast de admin). Úsalo cuando quieras notificaciones opt-in en el navegador, cuando el toggle de suscripción no guarda nada o el endpoint de la VAPID key devuelve 503, o cuando hay suscripciones pero los eventos push nunca llegan.
---

# Web Push notifications con Astro y Vercel

Basado en la nota "Web Push Notifications con Astro y Vercel". Guarda las
suscripciones en Postgres con Drizzle.

## Cuándo aplica

- Quieres avisar a tus usuarios (por ejemplo, de nuevos posts) aunque no estén en el sitio.
- El sitio es Astro en Vercel, servido por HTTPS, con una base de datos para las suscripciones.

## Pasos

1. **VAPID keys.** Genéralas una sola vez con `bunx web-push generate-vapid-keys`.
   La clave pública va al navegador; la privada se queda en el servidor.
2. **Env schema.** En `astro.config.mjs`, declara con `envField.string`, todas con
   `optional: true`:
   - `VAPID_PUBLIC_KEY`: `context: 'client'`, `access: 'public'` (el código del
     servidor también la importa desde `astro:env/client`, no desde `astro:env/server`)
   - `VAPID_PRIVATE_KEY`: `context: 'server'`, `access: 'secret'`
   - `VAPID_SUBJECT`: `context: 'server'`, `access: 'public'`, un valor `mailto:`
3. **Env vars en Vercel.** Agrega las claves pública y privada al entorno del proyecto.
4. **Tabla.** `push_subscriptions` con `endpoint` único, `p256dh`, `auth`, `lang`,
   `userId` nullable, `expirationTime`, `userAgent`, `isActive`, `failureCount`,
   `lastError` y timestamps.
5. **Endpoint de la clave pública.** `GET /api/push/vapid-key.json` devuelve
   `{ vapidKey }`, o status 503 si la clave no está configurada.
6. **Suscripción en el cliente.** Desde un click handler:
   - `Notification.requestPermission()`, detente si no es `granted`
   - pide la clave pública y espera `navigator.serviceWorker.ready`
   - suscribe, convirtiendo la clave base64url a `Uint8Array`:

   ```ts
   reg.pushManager.subscribe({
     userVisibleOnly: true,
     applicationServerKey: urlBase64ToUint8Array(vapidKey),
   })
   ```

   - envía por POST `endpoint` y `subscription.toJSON().keys` a `/api/push/subscribe.json`
7. **Endpoint de suscripción.** Busca por `endpoint`. Si existe, actualiza las
   claves y deja `isActive: true` y `failureCount: 0`. Si no, inserta y devuelve 201.
8. **Service worker** (`public/service-worker.js`). En `push`, retorna si no hay
   `event.data`, y llama a `showNotification` con title, body, icon, badge y
   `data: { url }` dentro de `event.waitUntil`. En `notificationclick`, cierra la
   notificación y usa `clients.openWindow(url)`.
9. **Endpoint de broadcast** (`POST /api/push/broadcast.json`). Rechaza a quien no
   sea admin con 401. Llama a `webpush.setVapidDetails(subject, publicKey, privateKey)`,
   envía a cada suscripción activa, captura errores por suscripción y devuelve
   `{ sent, failed }`.
10. **Página de admin** (`/admin/notifications`). Muestra cuántos suscriptores
    activos hay antes de enviar.

## Errores comunes

- **Las VAPID keys faltantes fallan en silencio.** El endpoint devuelve 503, el
  toggle parece funcionar y no se guarda nada. Revisa primero la pestaña Network.
- **Service worker sin registrar** (sin HTTPS, problema de scope, error de registro):
  los eventos push nunca llegan. Si `navigator.serviceWorker.ready` nunca resuelve,
  es por esto.
- **`userVisibleOnly: true` es obligatorio** en Chrome; sin él, `subscribe()` lanza
  una `DOMException`.
- **410 Gone significa suscripción muerta.** Marca `isActive: false` de inmediato
  y no reintentes (algunos push services te aplican rate limit). Conserva la fila
  para auditar.
- **Safari en iOS exige un gesto del usuario.** Llamar `requestPermission()` al
  cargar la página o después de un delay asíncrono falla en silencio.

## Verificar

- `/api/push/vapid-key.json` devuelve un `vapidKey`, no 503.
- Al hacer click en el toggle se guarda una fila en `push_subscriptions`.
- Un broadcast de prueba muestra la notificación, el click abre la URL y la
  respuesta informa `{ sent, failed }`.
- Un request sin admin al endpoint de broadcast recibe 401.

## Pregúntale al usuario antes de

- Enviar un broadcast: llega a dispositivos reales y no se puede deshacer.
- Agregar o cambiar env vars en Vercel, o hacer deploy.
- Crear o migrar la tabla en la base de datos.
- Reemplazar VAPID keys existentes (las suscripciones quedan atadas a la clave que las creó).
- Manipular la clave privada: nunca la muestres en el chat ni la commitees.

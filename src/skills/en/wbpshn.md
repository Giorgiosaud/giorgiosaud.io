---
name: web-push-astro
description: Add Web Push notifications to an Astro site deployed to Vercel (VAPID keys, service worker, subscription storage, admin broadcast). Use when adding opt-in browser notifications, when a subscribe toggle saves nothing or the VAPID key endpoint returns 503, or when subscriptions exist but push events never arrive.
---

# Web Push notifications with Astro and Vercel

Based on the note "Web Push Notifications with Astro and Vercel". It stores
subscriptions in Postgres with Drizzle.

## When this fits

- Users should get alerts (for example, new posts) even when they are not on the site.
- The site is Astro on Vercel, served over HTTPS, with a database for subscriptions.

## Steps

1. **VAPID keys.** Generate them once with `bunx web-push generate-vapid-keys`.
   The public key goes to the browser; the private key stays on the server.
2. **Env schema.** In `astro.config.mjs`, declare with `envField.string`, all
   `optional: true`:
   - `VAPID_PUBLIC_KEY`: `context: 'client'`, `access: 'public'` (server code
     imports it from `astro:env/client` too, not from `astro:env/server`)
   - `VAPID_PRIVATE_KEY`: `context: 'server'`, `access: 'secret'`
   - `VAPID_SUBJECT`: `context: 'server'`, `access: 'public'`, a `mailto:` value
3. **Vercel env vars.** Add the public and private keys to the project environment.
4. **Table.** `push_subscriptions` with a unique `endpoint`, `p256dh`, `auth`,
   `lang`, nullable `userId`, `expirationTime`, `userAgent`, `isActive`,
   `failureCount`, `lastError` and timestamps.
5. **Public key endpoint.** `GET /api/push/vapid-key.json` returns `{ vapidKey }`,
   or status 503 when the key is not configured.
6. **Client subscribe.** From a click handler:
   - `Notification.requestPermission()`, stop unless `granted`
   - fetch the public key and wait for `navigator.serviceWorker.ready`
   - subscribe, converting the base64url key to a `Uint8Array`:

   ```ts
   reg.pushManager.subscribe({
     userVisibleOnly: true,
     applicationServerKey: urlBase64ToUint8Array(vapidKey),
   })
   ```

   - POST `endpoint` and `subscription.toJSON().keys` to `/api/push/subscribe.json`
7. **Subscribe endpoint.** Look up by `endpoint`. If it exists, update the keys,
   set `isActive: true` and `failureCount: 0`. Otherwise insert and return 201.
8. **Service worker** (`public/service-worker.js`). On `push`, return if there is
   no `event.data`, then call `showNotification` with title, body, icon, badge and
   `data: { url }` inside `event.waitUntil`. On `notificationclick`, close the
   notification and `clients.openWindow(url)`.
9. **Broadcast endpoint** (`POST /api/push/broadcast.json`). Reject non-admins
   with 401. Call `webpush.setVapidDetails(subject, publicKey, privateKey)`, send
   to every active subscription, catch errors per subscription, and return
   `{ sent, failed }`.
10. **Admin page** (`/admin/notifications`). Show the active subscriber count
    before sending.

## Pitfalls

- **Missing VAPID keys fail silently.** The key endpoint returns 503, the toggle
  looks like it works and nothing is saved. Check the Network tab first.
- **Service worker not registered** (no HTTPS, scope issue, registration error):
  push events never arrive. If `navigator.serviceWorker.ready` never resolves,
  this is why.
- **`userVisibleOnly: true` is mandatory** in Chrome, or `subscribe()` throws a
  `DOMException`.
- **410 Gone means the subscription is dead.** Set `isActive: false` right away
  and do not retry (some push services rate-limit you). Keep the row for audit.
- **Safari on iOS needs a user gesture.** Calling `requestPermission()` on page
  load or after an async delay fails silently.

## Verify

- `/api/push/vapid-key.json` returns a `vapidKey`, not 503.
- Clicking the toggle saves a row in `push_subscriptions`.
- A test broadcast shows the notification, clicking it opens the URL, and the
  response reports `{ sent, failed }`.
- A non-admin request to the broadcast endpoint gets 401.

## Ask the user before

- Sending a broadcast: it reaches real devices and cannot be undone.
- Adding or changing env vars in Vercel, or deploying.
- Creating or migrating the database table.
- Replacing existing VAPID keys (subscriptions are tied to the key that created them).
- Handling the private key: never print it in chat or commit it.

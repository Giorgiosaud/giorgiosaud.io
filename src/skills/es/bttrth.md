---
name: better-auth-drizzle-neon
description: Conecta Better Auth con Drizzle y Neon Postgres en un proyecto Astro (email/contraseña, OAuth social, passkeys, username, admin) usando dos archivos de configuración. Úsalo cuando agregues auth a una app Astro, cuando la CLI de Better Auth falle por imports de astro:env, cuando el registro de passkeys falle en silencio, o cuando agregues un plugin de Better Auth.
---

# Better Auth con Drizzle y Neon en Astro

Basado en la nota "Better Auth con Drizzle y Neon en Astro".

## Cuándo aplica

- Un proyecto Astro necesita email/contraseña, OAuth social (GitHub, Google,
  Facebook) o passkeys (WebAuthn), con Drizzle ORM y Neon Postgres.
- Proyecto nuevo: primero crea el proyecto Astro (`bun create astro`) y luego
  agrega `drizzle-orm`, `drizzle-kit` y `@neondatabase/serverless`.

## Pasos

1. **Instala.** `bun add better-auth @better-auth/passkey drizzle-orm @neondatabase/serverless`
   y `bun add -d @better-auth/cli`.
2. **Variables de entorno.** Define `POSTGRES_URL` (con `?sslmode=require`),
   `BETTER_AUTH_SECRET` (genéralo con `openssl rand -base64 32`) y
   `BETTER_AUTH_URL` (`http://localhost:4321` en dev). Agrega
   `<PROVIDER>_CLIENT_ID` y `<PROVIDER>_CLIENT_SECRET` solo para los
   proveedores que uses.
3. **Config de la CLI, `auth.config.ts`** (raíz del proyecto). La usa solo la
   CLI de Better Auth: lee el env desde `process.env` vía `dotenv`, usa
   `drizzleAdapter` con `provider: "pg"` y declara los plugins (`admin`,
   `passkey`, `username`). La nota se conecta aquí con `postgres` y
   `drizzle-orm/postgres-js`.
4. **Config de runtime, `src/lib/auth.ts`.** Mismos plugins, env desde
   `astro:env`. Registra un proveedor social solo si existen su ID y su
   secret. Define `secret`, `baseURL`, `trustedOrigins` y
   `useSecureCookies` en producción.
5. **Mapea las tablas** en ambos adapters: `user: schema.users`,
   `session: schema.sessions`, `account: schema.accounts`,
   `verification: schema.verifications`, `passkey: schema.passkeys`.
6. **Crea el symlink del schema generado** una sola vez:
   `ln -s ../../auth-schema.ts src/db/auth-schema.generated.ts`. Re-expórtalo
   desde `src/db/schema/auth/index.ts`, renombrando a plural (`user as users`).
7. **Ruta de la API**, `src/pages/api/auth/[...all].ts`:

   ```ts
   export const ALL: APIRoute = ({ request }) => auth.handler(request);
   ```

8. **Callbacks de OAuth.** En la consola de cada proveedor registra
   `<origin>/api/auth/callback/<provider>`, para local y producción.
9. **Passkeys.** `rpID` es el dominio solo (`localhost` en dev), `origin`
   es la URL completa. Cambia ambos según el entorno.
10. **Migra.** `bun run auth:generate`, luego `bun run db:generate`, luego
    `bun run db:migrate`. Son scripts del proyecto: revisa que existan en
    `package.json`.

Para agregar un plugin después: instálalo, agrégalo a los dos archivos de
config, corre `auth:generate`, re-exporta las tablas nuevas, genera y migra.

## Errores comunes

- **Un solo archivo de config no basta.** La CLI importa la config vía Node.js
  y `astro:env` solo funciona dentro del runtime de Astro: si apuntas la CLI
  a la config de runtime, falla.
- **Plugins desalineados.** Un plugin agregado a una config va también en la otra.
- **Falta `?sslmode=require`.** Neon exige TLS y rechaza la conexión.
- **`rpID` u `origin` incorrectos.** El navegador rechaza el registro de
  passkeys en silencio. `rpID` va sin protocolo ni puerto.
- **Columnas propias en las tablas de auth.** Better Auth las gestiona. Guarda
  los datos de la app en una tabla `user_profiles` con foreign key a `users.id`.

## Verificar

- `auth.config.ts` y `src/lib/auth.ts` tienen plugins idénticos.
- El symlink resuelve y el index re-exporta todas las tablas de auth.
- La ruta catch-all existe y las migraciones están aplicadas.
- Las variables de entorno están en `.env` y en el host.
- Cada método de login habilitado funciona contra la URL de dev.

## Pregúntale al usuario antes de

- Correr `db:migrate`, sobre todo contra una base de datos de producción.
- Crear un proyecto en Neon o apps de OAuth, o cambiar URLs de callback.
- Definir o rotar secrets y variables de entorno en el host.
- Sobrescribir una config de auth, un archivo de schema o tablas de auth existentes.

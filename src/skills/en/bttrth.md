---
name: better-auth-drizzle-neon
description: Wire Better Auth with Drizzle and Neon Postgres into an Astro project (email/password, social OAuth, passkeys, username, admin) using two config files. Use when adding auth to an Astro app, when the Better Auth CLI crashes on astro:env imports, when passkey registration fails silently, or when adding a Better Auth plugin.
---

# Better Auth with Drizzle and Neon in Astro

Based on the note "Better Auth with Drizzle and Neon in Astro".

## When this fits

- An Astro project needs email/password, social OAuth (GitHub, Google,
  Facebook) or passkeys (WebAuthn), with Drizzle ORM and Neon Postgres.
- Fresh project: scaffold Astro first (`bun create astro`), then add
  `drizzle-orm`, `drizzle-kit` and `@neondatabase/serverless`.

## Steps

1. **Install.** `bun add better-auth @better-auth/passkey drizzle-orm @neondatabase/serverless`
   and `bun add -d @better-auth/cli`.
2. **Env vars.** Set `POSTGRES_URL` (with `?sslmode=require`),
   `BETTER_AUTH_SECRET` (generate with `openssl rand -base64 32`) and
   `BETTER_AUTH_URL` (`http://localhost:4321` in dev). Add
   `<PROVIDER>_CLIENT_ID` and `<PROVIDER>_CLIENT_SECRET` only for the
   providers in use.
3. **CLI config, `auth.config.ts`** (project root). Used only by the Better
   Auth CLI: read env from `process.env` via `dotenv`, use `drizzleAdapter`
   with `provider: "pg"`, and list the plugins (`admin`, `passkey`,
   `username`). The note connects with `postgres` and
   `drizzle-orm/postgres-js` here.
4. **Runtime config, `src/lib/auth.ts`.** Same plugins, env from
   `astro:env`. Register a social provider only when both its ID and secret
   exist. Set `secret`, `baseURL`, `trustedOrigins` and
   `useSecureCookies` in production.
5. **Map tables** in both adapters: `user: schema.users`,
   `session: schema.sessions`, `account: schema.accounts`,
   `verification: schema.verifications`, `passkey: schema.passkeys`.
6. **Symlink the generated schema** once:
   `ln -s ../../auth-schema.ts src/db/auth-schema.generated.ts`. Re-export it
   from `src/db/schema/auth/index.ts`, renaming to plural (`user as users`).
7. **API route**, `src/pages/api/auth/[...all].ts`:

   ```ts
   export const ALL: APIRoute = ({ request }) => auth.handler(request);
   ```

8. **OAuth callbacks.** In each provider console register
   `<origin>/api/auth/callback/<provider>`, for local and production.
9. **Passkeys.** `rpID` is the bare domain (`localhost` in dev), `origin`
   is the full URL. Switch both by environment.
10. **Migrate.** `bun run auth:generate`, then `bun run db:generate`, then
    `bun run db:migrate`. These are project scripts: check they exist in
    `package.json`.

To add a plugin later: install it, add it to both config files, run
`auth:generate`, re-export any new tables, then generate and migrate.

## Pitfalls

- **One config file is not enough.** The CLI imports the config through
  Node.js, and `astro:env` only works inside the Astro runtime, so pointing
  the CLI at the runtime config crashes it.
- **Plugin drift.** A plugin added to one config must be added to the other.
- **Missing `?sslmode=require`.** Neon enforces TLS and refuses the connection.
- **Wrong `rpID` or `origin`.** The browser rejects passkey registration
  silently. No protocol or port in `rpID`.
- **Custom columns on auth tables.** Better Auth owns them. Put app data in a
  `user_profiles` table with a foreign key to `users.id`.

## Verify

- `auth.config.ts` and `src/lib/auth.ts` have identical plugins.
- The symlink resolves and the index re-exports all auth tables.
- The catch-all route exists and the migrations are applied.
- Env vars are set both in `.env` and on the host.
- Each enabled sign-in method works against the dev URL.

## Ask the user before

- Running `db:migrate`, especially against a production database.
- Creating a Neon project or OAuth apps, or changing callback URLs.
- Setting or rotating secrets and env vars on the host.
- Overwriting an existing auth config, schema file or auth tables.

---
draft: false
title: "Vercel → Cloudflare Workers: el callback de OAuth que la migración no movió"
description: "Al migrar mi blog de Vercel a Cloudflare Workers todo lo público funcionó, pero al probar el login GitHub rechazó el redirect_uri. Por qué pasa, dónde vive cada variable en Workers y la lista que reviso antes de migrar."
publishDate: 2026-12-19
cover: ../../../assets/images/vercel-to-cloudflare-workers-login-broke.webp
coverAlt: "Una llave con un llavero de dos etiquetas frente a una puerta con dos cerraduras: una cerradura brilla en cyan y la otra quedó apagada en ámbar"
selfHealing: mvdmyb
lang: es
category: DevOps
author: 000001-jorge-saud
collections:
  - migration
  - architecture
  - security
tags:
  - cloudflare
  - cloudflare-workers
  - vercel
  - better-auth
  - oauth
  - astro
  - "2026"
linkedinCopy: |
  Querido notebook jajaja, naaaa vamos al grano, hoy quiero escribir de lo que le pasa al login cuando migras de Vercel a Cloudflare Workers y tu dominio cambia en el camino.

  Lo público funcionó desde el primer deploy. Al probar el login, GitHub respondió "The redirect_uri is not associated with this application". La OAuth App seguía con el callback de www, el dominio de la época Vercel, y en la migración el sitio pasó a vivir sin www.

  Revisando eso aparecieron más cosas que no viajaron: claves que faltaban, variables puestas a mano en el dashboard que cada deploy borra, y secrets que no se pueden bajar.

  La lección no es de Cloudflare: el dominio y las variables viven en más lugares que tu repo. Cuento dónde vive cada una en Workers y la lista que reviso ahora antes de migrar.

  Inicia sesión y cuéntame qué se te rompió a ti en una migración aunque el CI estaba en verde 👇
  https://giorgiosaud.io/es/cuaderno/mvdmyb

  #CloudflareWorkers #Vercel #OAuth #DevOps #Arquitectura #MigrarNoEsCopiar #ElCallbackOlvidado
twitterCopy: |
  Querido notebook jajaja, naaaa vamos al grano: migré de Vercel a Cloudflare Workers, el CI quedó en verde y el login de GitHub no. El culpable, un callback de OAuth con www: https://giorgiosaud.io/es/cuaderno/mvdmyb #CloudflareWorkers #MigrarNoEsCopiar
---

Querido notebook jajaja, naaaa vamos al grano, hoy quiero escribir de lo que le pasa al login cuando migras de Vercel a Cloudflare Workers y tu dominio cambia en el camino.

Migré este blog, todo lo público funcionó y fui a probar el dashboard. Probé con dos passkeys y nada. Probé con GitHub y me salió esto:

> The redirect_uri is not associated with this application.

La causa no estaba en ningún commit de la migración. Y eso es justamente lo interesante.

## Lo que cambió en la migración

La migración fue un solo commit, `feat(deploy): migrate hosting from Vercel to Cloudflare Workers`, y unos cuantos más ese mismo día:

- `@astrojs/vercel` salió y entró `@astrojs/cloudflare`.
- Apareció un `wrangler.jsonc` con el Worker, un KV para sesiones y los dos dominios, `giorgiosaud.io` y `www.giorgiosaud.io`, como custom domains.
- Un workflow de GitHub Actions que construye en el runner y despliega con `wrangler`. Más tarde ese día pasó a desplegar solo cuando publico un release.
- Y uno que importa mucho para esta historia: `feat(seo): canonical URLs, www -> apex and no trailing slash`. En Vercel el sitio vivía en `www.giorgiosaud.io`. Desde ese commit la URL canónica es `giorgiosaud.io` y un middleware manda un 301 de www al dominio sin www.

Todo lo público funcionó desde el primer deploy. Las notas cargaban, el sitemap estaba bien, el redirect de www funcionaba.

## Por qué el CI no lo iba a detectar

Los checks del CI construyen el sitio y corren los tests, pero no se loguean en GitHub. Y aunque lo hicieran, la configuración que estaba mal no vive en el repo.

Esto es lo que más me interesa de la historia. Una migración puede salir verde en todo lo que mides y estar rota en lo que no mides. Las páginas públicas tienen tráfico que te avisa. Un flujo que solo usas tú, como el login de un dashboard, solo te avisa cuando lo pruebas.

## Causa 1: el callback de la OAuth App seguía en www

Mi configuración de Better Auth arma todas sus URLs desde una sola variable:

```ts
// src/lib/auth.ts
import { BETTER_AUTH_URL } from 'astro:env/client'

export const auth = betterAuth({
  baseURL: BETTER_AUTH_URL,
  socialProviders, // github, google, facebook si tienen credenciales
  plugins: [
    passkey({
      rpID: isProd ? 'giorgiosaud.io' : 'localhost',
      rpName: 'Giorgio Saud Notebook',
      origin: BETTER_AUTH_URL,
    }),
  ],
  trustedOrigins: [BETTER_AUTH_URL],
})
```

Cuando apretas "entrar con GitHub", Better Auth manda a GitHub un `redirect_uri` que sale de ese `baseURL`:

```
https://giorgiosaud.io/api/auth/callback/github
```

GitHub compara ese valor con el callback que registraste en la OAuth App, y el host tiene que coincidir. El mío seguía siendo `https://www.giorgiosaud.io/...`, de la época Vercel. Así que GitHub rechazó la petición antes de que mi sitio tuviera cualquier oportunidad de hacer algo.

Por eso el 301 de www no ayuda. Esa comparación pasa en los servidores de GitHub, no en los míos. Mi redirect nunca se ejecuta.

El arreglo fue cambiar el **Authorization callback URL** en GitHub > Settings > Developer settings > OAuth Apps a la URL sin www. No hubo commit, no hubo PR. Lo cambié, volví a intentar y entré.

Ese es justamente el problema de fondo: la parte rota no estaba en el repo, así que ningún diff de la migración la iba a mostrar.

## Un detalle que lo hace más traicionero: la URL se hornea en el build

En mi `astro.config.mjs`, `BETTER_AUTH_URL` está declarada con contexto `client`:

```js
BETTER_AUTH_URL: envField.string({
  context: 'client',
  access: 'public',
  optional: false,
  default: 'http://localhost:4321',
}),
```

Eso significa que no es una variable del Worker. Astro la mete en el bundle cuando construye, y el valor real viene del workflow de deploy:

```yaml
# .github/workflows/deploy.yml
- name: Build
  run: bun run build
  env:
    BETTER_AUTH_URL: https://giorgiosaud.io
    SITE_URL: https://giorgiosaud.io
```

Si mañana cambio de dominio y solo toco Cloudflare, no cambia nada. Hay que cambiar el workflow y volver a desplegar. Y la OAuth App. Y el `rpID` de las passkeys, que está fijo en el código. El dominio vive en por lo menos cuatro lugares, y solo dos están en el repo.

## Causa 2: las variables no viajan solas

Revisando la configuración apareció otra: los avisos push de una nota nueva fallaron con un 503 "Push notifications not configured". Faltaban las claves VAPID. En Vercel existían; en Cloudflare nunca las cargué.

Mientras lo arreglaba descubrí tres cosas de Workers que conviene saber antes de migrar, no después.

**1. Las variables de texto que pongas en el dashboard se pierden en el próximo deploy.** `wrangler deploy` toma las `vars` de `wrangler.jsonc` como la verdad. Si en el dashboard agregaste una variable de texto plano y no está en el archivo, el deploy la borra. Existe `keep_vars: true` para que no lo haga, pero yo prefiero no usarlo: esconde la diferencia entre lo que dice el repo y lo que corre.

```jsonc
// wrangler.jsonc
{
  "name": "giorgiosaud-io",
  "routes": [
    { "pattern": "giorgiosaud.io", "custom_domain": true },
    { "pattern": "www.giorgiosaud.io", "custom_domain": true }
  ],
  // Variables públicas del runtime. Los secrets van con `wrangler secret`.
  "vars": {
    "RESEND_FROM_NAME": "Giorgio Notebook"
    // ...
  }
}
```

**2. Los secrets sobreviven al deploy, pero no se pueden bajar.** Lo primero que quise hacer fue "traer" a mi máquina lo que había configurado a mano. No se puede. `wrangler secret list` te muestra los nombres y nada más. Si no tienes los valores guardados en otro lado, no los recuperas desde Cloudflare.

**3. El build no lee el mismo entorno que tú crees.** Astro 7 valida los secrets requeridos mientras prerenderiza, y en el adapter de Cloudflare eso corre dentro de `workerd`, que lee `.dev.vars` y no las variables del job. Terminé escribiendo valores de relleno en `.dev.vars` dentro del workflow, solo para pasar esa validación. Los valores reales viven como secrets del Worker y nunca entran al build.

Con eso, cada variable del blog vive en uno de tres lugares, y saber cuál es la mitad del trabajo:

| Dónde vive | Ejemplos | Cómo se cambia |
| --- | --- | --- |
| Build (variables de GitHub Actions) | `BETTER_AUTH_URL`, `TURNSTILE_SITE_KEY`, `VAPID_PUBLIC_KEY` | Cambiar la variable y desplegar de nuevo |
| Runtime, texto plano | remitente y nombre del correo | `vars` en `wrangler.jsonc`, con PR |
| Runtime, secret | `BETTER_AUTH_SECRET`, `POSTGRES_URL`, credenciales de OAuth, `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, `VAPID_PRIVATE_KEY` | `wrangler secret put NOMBRE` |

## Después de entrar: no era admin

Con GitHub funcionando entré, pero el dashboard no me mostraba las secciones de admin. El rol en Better Auth vive en la base de datos, en la columna `role` de la tabla `user`, así que lo arreglé desde la consola SQL de Neon:

```sql
SELECT id, email, role, created_at FROM "user" ORDER BY created_at;

UPDATE "user" SET role = 'admin' WHERE email = 'tu-correo@ejemplo.com';
```

Después hay que cerrar sesión y volver a entrar para que la sesión tome el rol nuevo.

## Lo que todavía no sé: las passkeys

No sé por qué fallaron mis dos passkeys, y prefiero decirlo que inventar una causa.

Lo que sí sé: el `rpID` está fijo en `giorgiosaud.io` desde antes de la migración, así que una passkey registrada en la época www debería seguir siendo válida. El `origin` sale de `BETTER_AUTH_URL`, y con un origin explícito el plugin solo acepta ese. Si entré desde un marcador o una app instalada que todavía apuntaba a www, eso la rompería, pero no lo comprobé.

Otra posibilidad: que mi usuario de GitHub y mis passkeys estén en usuarios distintos. Tampoco lo comprobé. El Worker tiene observability activado, así que el próximo paso es intentar con una passkey y leer el error en los logs en vez de adivinar.

## La lista que reviso ahora antes de migrar

Lo que aprendí no es sobre Cloudflare. Es que una migración de hosting mueve el código, y lo que de verdad se rompe vive fuera del código.

- **Inventario de dominios.** ¿En qué dominio vive hoy el sitio, y en cuál va a vivir? Si cambia aunque sea el www, es otra migración más metida dentro de la primera.
- **Todo lo que guarda una URL tuya fuera del repo.** Callbacks de OAuth (GitHub, Google, etc.), webhooks que te llaman, dominios permitidos de captchas y analytics, el `rpID` y el `origin` de las passkeys, el dominio verificado del proveedor de correo.
- **Inventario de variables, clasificado.** Para cada una: ¿build o runtime?, ¿texto o secret? ¿dónde está el valor original? Si la plataforma vieja no te deja exportar secrets, guárdalos en tu gestor de claves antes de apagarla.
- **Configuración en el repo, no en el dashboard.** Lo no secreto va en `wrangler.jsonc`. Lo que quede solo en un dashboard va a desaparecer o a desincronizarse.
- **Un smoke test de los flujos que no tienen tráfico.** Login con cada proveedor, envío de correo, push. Justo después del primer deploy en la plataforma nueva.
- **Apagar la plataforma vieja después de probar todo eso,** no antes. Mientras exista, todavía puedes mirar qué tenía configurado.

## Lo que no verifiqué

No sé qué valor tenía `BETTER_AUTH_URL` en Vercel. Por cómo estaba registrada la OAuth App y porque el sitio vivía en www, supongo que era la URL con www, pero no lo revisé.

Y las passkeys siguen pendientes, como conté arriba.

> **Pregunta rápida para hoy:** si mañana cambias el dominio de tu app, ¿puedes listar todos los lugares fuera de tu repo que tienen esa URL guardada?

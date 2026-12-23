---
draft: false
title: "Un Worker que llama a Claude sin ver nunca la API key"
description: "Cloudflare sacó en open beta los bindings federated_credentials: el Worker llama a la API de Claude y la credencial nunca entra a su memoria. Cómo lo configuraría, qué decisiones tomaría en la federation rule y qué cuesta hoy un open beta sin signer local."
publishDate: 2026-12-21
cover: ../../../assets/images/worker-federated-credentials-anthropic.webp
coverAlt: "Un Worker con forma de caja de cristal pasa una petición por una ranura hacia una puerta con candado; la llave flota del otro lado de la puerta, fuera del alcance del Worker"
selfHealing: wrkrth
lang: es
category: Security
author: 000001-jorge-saud
collections:
  - security
  - architecture
  - ai
tags:
  - cloudflare
  - workers
  - oidc
  - anthropic
  - seguridad
  - "2026"
linkedinCopy: |
  Querido notebook jajaja, naaaa vamos al grano, hoy quiero escribir de cómo un Worker de Cloudflare puede llamar a la API de Claude sin tener nunca la API key.

  Cloudflare sacó en open beta los bindings federated_credentials. El Worker llama a env.CLAUDE.fetch() y el runtime firma un JWT de cinco minutos, lo cambia por un token en Anthropic y lo agrega al request. Ni el JWT ni el token pasan por tu código.

  Lo interesante no es quitar un secreto del dashboard. Es que la credencial deja de ser algo que una dependencia puede leer y mandar a cualquier parte, y pasa a ser una capacidad: solo desde ese Worker, solo contra api.anthropic.com y solo con el scope que tú elijas.

  Cuento cómo configuraría la federation rule (subject exacto, sin comodín, y solo inferencia), qué hago con los Previews, por qué no dejaría una API key de respaldo y lo que cuesta hoy el beta: no hay signer local y los Workers pierden las Version URLs.

  Inicia sesión y cuéntame cuántos bindings.secret() tienes hoy en tus Workers y cuáles quitarías primero 👇
  https://www.giorgiosaud.io/es/cuaderno/wrkrth

  #Cloudflare #Seguridad #OIDC #Anthropic #Serverless #CeroAPIKeys #CapacidadesNoSecretos
twitterCopy: |
  Querido notebook jajaja, naaaa vamos al grano: con federated_credentials un Worker llama a Claude y la API key nunca entra a su memoria. Así lo configuraría y lo que cuesta el beta: https://www.giorgiosaud.io/es/cuaderno/wrkrth #Cloudflare #CeroAPIKeys
---

Querido notebook jajaja, naaaa vamos al grano, hoy quiero escribir de una pregunta que me hago cada vez que abro el `cloudflare.config.ts` de este blog: ¿qué puede hacer con estos secretos el código que corre adentro del Worker?

Tengo siete `bindings.secret()` ahí. Cada uno es un bearer token: cualquier línea que corra en el Worker, incluida una dependencia que no escribí, puede leer `env.ALGO` y mandarlo a cualquier parte. Y una vez afuera, sirve desde cualquier máquina hasta que lo rote.

El 16 de diciembre Cloudflare anunció en open beta los bindings `federated_credentials`. Hoy cubren AWS, Google Cloud, Anthropic y OpenAI. Ninguno de mis secretos actuales es de esos proveedores (Resend, GitHub OAuth, Postgres, Turnstile...), así que no me arregla nada mañana. Pero la próxima vez que un Worker mío llame a Claude, esta es la forma en que lo haría. Por eso me senté a leerlo con cabeza de arquitecto: qué cambia en el modelo de amenazas, qué decisiones hay que tomar y qué estoy pagando por estar en beta.

## De secreto a capacidad

La idea es la misma que ya usas con KV o D1: el Worker no tiene la credencial, tiene un binding que sabe hacer una cosa. En este caso, `env.CLAUDE.fetch()`.

Cuando llamas a ese `fetch`, según la documentación el runtime hace esto fuera de tu código:

1. Valida el destino antes de firmar nada: solo HTTPS, sin puertos raros, sin userinfo en la URL y solo `api.anthropic.com`. Además bloquea `/v1/oauth` y `/v1/organizations`, así que el binding no sirve para emitir tokens ni para tocar la Admin API.
2. Si no tiene una credencial vigente en caché, firma un JWT OIDC de cinco minutos y lo cambia en Anthropic por un token OAuth.
3. Borra los headers `Authorization` y `X-Api-Key` que mandó tu código y fuerza `redirect: "manual"`.
4. Agrega el token al request y te devuelve la respuesta en streaming.

El JWT y el token viven en memoria aislada del runtime, por versión del Worker. Nunca entran a `env` ni a tu heap.

Lo que no cambia también importa. Una dependencia comprometida igual puede llamar a Claude a través de `env.CLAUDE` mientras el Worker corre, y gastarte presupuesto. Así que los límites por usuario y el presupuesto del workspace siguen siendo tu trabajo. Lo que sí cambia es el radio de explosión: pasas de "una key que funciona desde cualquier parte hasta que la rotes" a "un permiso que solo existe dentro de este Worker, contra un host y con un scope".

## El lado de Anthropic: aquí están las decisiones

La confianza se configura una vez en Workload Identity Federation de Anthropic, por la CLI `ant` o en la Claude Console. Son cuatro piezas, y cada una tiene una decisión adentro:

- **Issuer:** `https://oidc.cloudflare.com/accounts/<ACCOUNT_ID>/federated`. Fíjate en el `/federated` al final. Cloudflare tiene otro issuer sin ese sufijo para el binding `oidc_tokens`, que sí le entrega el JWT crudo al Worker. Si confías en los dos, cualquiera con permiso de deploy puede agregar un `oidc_tokens` y sacar el token. Confía solo en `/federated`.
- **Service account:** la identidad que actúa como el Worker (`svac_...`). Tiene que pertenecer al workspace que usa el Worker. Si no, el intercambio falla con un 401 que no te dice mucho.
- **Federation rule** (`fdrl_...`), con el subject exacto `worker:<WORKER_ID>`. Sin `*` al final. Los Previews firman como `worker:<WORKER_ID>:preview:<PREVIEW_ID>`, así que un comodín les da permisos de producción sin que nadie lo decida.
- **Scope:** `workspace:inference`. Solo subiría a `workspace:developer` si el Worker usa Files, Skills o Managed Agents. Mínimo privilegio, no "por si acaso".

A eso le sumo la condición opcional `claims.execution == "deployed"`. El subject exacto ya deja fuera a los Previews, pero prefiero que la regla lo diga explícitamente. Si mañana alguien edita el subject, la condición sigue ahí.

`<WORKER_ID>` lo asigna Cloudflare en el primer deploy y es permanente. O sea, el orden es: deploy del Worker sin el binding, crear la regla con su ID y recién ahí agregar el binding.

## El lado del Worker

En mi repo la configuración vive en `cloudflare.config.ts`, así que lo escribo así. Los IDs de organización y de la regla no son secretos: no sirven sin un JWT firmado por Cloudflare para ese Worker, así que pueden ir en el repo.

```ts
import { bindings, defineConfig } from "cf/config";

export default defineConfig(({ isPreview }) => ({
  worker: {
    name: "mi-worker",
    compatibilityDate: "2026-10-01",
    env: {
      CLAUDE: bindings.federatedCredential({
        provider: "anthropic",
        organizationId: "<ORG_ID>",
        // Los Previews usan una regla de staging, nunca la de producción
        federationRuleId: isPreview ? "fdrl_<STAGING>" : "fdrl_<PRODUCCION>",
        // workspaceId: "wrkspc_...", solo si la regla cubre varios workspaces
      }),
    },
  },
}));
```

El código no cambia mucho. El SDK oficial recibe una key de relleno y un `fetch` que delega en el binding:

```ts
import Anthropic from "@anthropic-ai/sdk";

export default {
  async fetch(_request: Request, env: Env): Promise<Response> {
    const claude = new Anthropic({
      apiKey: "oidc-managed", // el binding la borra antes de reenviar
      fetch: (url, init) => env.CLAUDE.fetch(url, init),
    });

    try {
      const message = await claude.messages.create({
        model: "claude-sonnet-5-5",
        max_tokens: 256,
        messages: [{ role: "user", content: "Resume esta nota en una línea." }],
      });
      return Response.json(message);
    } catch (err) {
      // Los errores del binding (anthropic_exchange_denied, anthropic_unavailable...)
      // llegan en err.cause; los 400 o 429 de la API llegan como errores normales del SDK
      console.error("claude call failed", err instanceof Error ? err.cause : err);
      return new Response("upstream error", { status: 502 });
    }
  },
} satisfies ExportedHandler<Env>;
```

Un detalle que vi al probarlo con un binding falso: con `@anthropic-ai/sdk` 1.23 el relleno no viaja como `x-api-key`, viaja como `Authorization: Bearer oidc-managed`. Da igual, porque el binding borra los dos headers, pero si alguna vez inspeccionas el request no te asustes.

Otro detalle de los docs: el SDK reintenta dos veces los errores de conexión, y de los errores del binding solo `anthropic_unavailable` tiene chance de salir bien en un reintento. Un `anthropic_exchange_denied` va a fallar igual tres veces. Si te importan los reintentos inútiles, ese es el código que miraría.

El primer request que haría en un Preview no es inferencia, es listar modelos. Un 200 confirma que la cadena completa funciona sin gastar tokens:

```ts
const res = await env.CLAUDE.fetch("https://api.anthropic.com/v1/models", {
  headers: { "anthropic-version": "2023-06-01" },
});
```

## Lo que cuesta un open beta

Esto es lo que pesaría antes de usarlo en algo que importe:

- **No hay signer local.** La documentación dice que ninguno de los dos bindings firma tokens en local. El post del anuncio dice que están agregando soporte vía remote bindings, pero no lo vi disponible. Hoy, en `dev` no tienes a Claude por esta vía.
- **Los Workers con estos bindings no reciben Version URLs.** Si tu flujo de revisión depende de abrir la URL de una versión, cambia a Previews.
- **No es compatible con Workers for Platforms.**
- **Los bindings no se heredan entre entornos** en Wrangler: hay que declararlos en cada uno.

Para lo local, la salida que da la documentación es inyectar un binding falso. Me gusta más de lo que suena, porque te obliga a que tus tests no toquen la red:

```ts
import { expect, it } from "vitest";
import worker from "../src/index";

const fakeClaude = {
  fetch: async () =>
    Response.json({
      id: "msg_test",
      type: "message",
      role: "assistant",
      model: "claude-sonnet-5-5",
      content: [{ type: "text", text: "ok" }],
      stop_reason: "end_turn",
      stop_sequence: null,
      usage: { input_tokens: 1, output_tokens: 1 },
    }),
};

it("responde sin tocar la red ni la credencial", async () => {
  const env = { CLAUDE: fakeClaude } as unknown as Env;
  const res = await worker.fetch(new Request("https://example.test"), env);
  expect(res.status).toBe(200);
});
```

## La decisión que sí tomaría: sin key de respaldo

La tentación con un beta es dejar `ANTHROPIC_API_KEY` como secreto "por si el binding falla". No lo haría. Si la key sigue en `env`, el riesgo que querías sacar sigue ahí, y además ahora tienes dos caminos de autenticación que probar y vigilar. Si el binding falla en producción, el rollback es volver a la versión anterior del Worker, no tener una puerta trasera abierta para siempre.

Lo que sí haría es entrar por un Preview con su propia regla de staging, mirar el Authentication log de Anthropic para ver los intercambios y recién después mover producción.

## Lo que no verifiqué

No lo desplegué. Todo lo del intercambio, los headers que se borran, los códigos de error y las limitaciones viene del post de Cloudflare y de su documentación, que está marcada como beta. Lo único que corrí fue el SDK con un binding falso, para confirmar que el `fetch` delegado funciona y ver qué headers manda.

No sé qué patrón de subject conviene para la regla de staging de los Previews. Cada Preview tiene su propio `PREVIEW_ID`, y no encontré en la documentación de Anthropic si un `worker:<WORKER_ID>:preview:*` es lo recomendado. Es lo primero que probaría.

El anuncio no habla de precios.

> **Revisión rápida para hoy:** abre la configuración de tus Workers y cuenta los `bindings.secret()`. ¿Cuáles son de AWS, Google Cloud, Anthropic u OpenAI y podrían ser una capacidad en vez de un secreto?

## Referencias

- [Cloudflare: OIDC Workers bindings (anuncio, 16 dic 2026)](https://blog.cloudflare.com/oidc-workers-bindings/)
- [Cloudflare Docs: Federated credentials (OIDC)](https://developers.cloudflare.com/workers/configuration/federated-credentials/)
- [Cloudflare Docs: guía de Anthropic](https://developers.cloudflare.com/workers/configuration/federated-credentials/anthropic/)
- [Cloudflare Docs: referencia de OIDC identity y modelo de seguridad](https://developers.cloudflare.com/workers/configuration/federated-credentials/oidc-identity/)

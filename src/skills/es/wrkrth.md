---
name: worker-claude-federated-credentials
description: Haz que un Worker de Cloudflare llame a la API de Claude con un binding federated_credentials (open beta), sin que ninguna API key ni token entre a la memoria del Worker. Úsalo cuando un Worker llame a Claude, cuando quieras eliminar un secret ANTHROPIC_API_KEY o cuando configures Workload Identity Federation de Anthropic para Workers.
---

# Llamar a Claude desde un Worker sin API key (federated credentials)

Basado en la nota "Un Worker que llama a Claude sin ver nunca la API key".
El binding está en open beta y quien escribió la nota no lo desplegó: revisa la
documentación actual de Cloudflare antes de fiarte de los detalles.

## Cuándo aplica

- Un Worker de Cloudflare llama a la API de Claude en `api.anthropic.com`.
- Quieres una capacidad (un Worker, un host, un scope) en vez de un bearer token.
- Puedes vivir sin signer local y sin Version URLs.
- No sirve para Workers for Platforms.

## Pasos

1. **Haz deploy sin el binding.** Cloudflare asigna un `<WORKER_ID>` permanente en
   el primer deploy, y la federation rule lo necesita.
2. **Configura la confianza en Anthropic** (Workload Identity Federation, por la
   CLI `ant` o la Claude Console):
   - Issuer: `https://oidc.cloudflare.com/accounts/<ACCOUNT_ID>/federated`.
   - Service account (`svac_...`) en el mismo workspace que usa el Worker.
   - Federation rule (`fdrl_...`) con el subject exacto `worker:<WORKER_ID>`.
   - Scope `workspace:inference`. Usa `workspace:developer` solo para Files, Skills
     o Managed Agents.
   - Condición opcional: `claims.execution == "deployed"`.
3. **Usa una regla de staging aparte para los Previews**, nunca la de producción.
4. **Agrega el binding.** En `cloudflare.config.ts`:

```ts
CLAUDE: bindings.federatedCredential({
  provider: "anthropic",
  organizationId: "<ORG_ID>",
  federationRuleId: isPreview ? "fdrl_<STAGING>" : "fdrl_<PRODUCCION>",
}),
```

   Agrega `workspaceId` solo si la regla cubre varios workspaces. Estos IDs no
   son secretos. En Wrangler, declara el binding en cada entorno.
5. **Apunta el SDK al binding.** Borra `Authorization` y `X-Api-Key`, así que la
   key es de relleno:

```ts
const claude = new Anthropic({
  apiKey: "oidc-managed",
  fetch: (url, init) => env.CLAUDE.fetch(url, init),
});
```

6. **Maneja los errores.** Los del binding (`anthropic_exchange_denied`,
   `anthropic_unavailable`) llegan en `err.cause`; los 400 y 429 de la API llegan
   como errores normales del SDK.
7. **Mantén el control de gasto.** Define límites por usuario y presupuesto del
   workspace.
8. **Prueba con un binding falso.** Pasa un `env` cuyo `CLAUDE.fetch` devuelva una
   respuesta fija, así los tests no tocan la red.
9. **Entra primero por un Preview.** Mira los intercambios en el Authentication
   log de Anthropic y recién después mueve producción.

## Errores comunes

- **Confiar en el issuer sin `/federated`.** Ese sirve al binding `oidc_tokens`,
  que entrega el JWT crudo al Worker: cualquiera con permiso de deploy podría
  sacar el token.
- **Un `*` al final del subject.** Los Previews firman como
  `worker:<WORKER_ID>:preview:<PREVIEW_ID>`, así que reciben permisos de
  producción.
- **Service account en otro workspace.** El intercambio falla con un 401 que no
  dice mucho.
- **Dejar `ANTHROPIC_API_KEY` de respaldo.** El riesgo sigue y tienes dos caminos
  de autenticación. El rollback es volver a la versión anterior del Worker.
- **Esperar que funcione en `dev`.** No hay signer local.
- **Depender de Version URLs.** Estos Workers no las reciben: usa Previews.
- **Reintentar todo.** El SDK reintenta dos veces los errores de conexión; de los
  errores del binding solo `anthropic_unavailable` puede salir bien al reintentar.
- **Creer que el código comprometido queda contenido.** Igual puede llamar a
  Claude por `env.CLAUDE` mientras el Worker corre.

## Verificar

- En un Preview, primero lista los modelos (no gasta tokens). Un 200 confirma la
  cadena:

```ts
await env.CLAUDE.fetch("https://api.anthropic.com/v1/models", {
  headers: { "anthropic-version": "2023-06-01" },
});
```

- No queda ninguna API key de Anthropic en los secrets ni en `env` del Worker.
- El patrón de subject de la regla de staging no está verificado en la nota (cada
  Preview tiene su `PREVIEW_ID` y no está confirmado que
  `worker:<WORKER_ID>:preview:*` sea lo recomendado): pruébalo primero.

## Pregúntale al usuario antes de

- Hacer deploy del Worker o llevar el binding a producción.
- Crear o editar el issuer, la service account, la federation rule o el
  presupuesto en Anthropic.
- Dar un scope mayor que `workspace:inference`.
- Borrar el secret con la API key actual.

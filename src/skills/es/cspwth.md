---
name: csp-hashes-astro
description: Elimina 'unsafe-inline' del script-src en un sitio Astro (mayormente estático) hasheando cada script inline en build time y escribiendo el header CSP desde un solo archivo de config. Úsalo cuando un CSP todavía permita 'unsafe-inline' en scripts, cuando los scripts inline de Astro (hidratación, define:vars, speculation rules) rompan un CSP estricto, o cuando producción muestre violations de hashes que el build local no muestra.
---

# CSP sin 'unsafe-inline' en Astro (hashes en build time)

Basado en la nota "CSP Sin unsafe-inline en Astro + Vercel". La nota usa Vercel;
el mismo enfoque funciona en cualquier host que sirva headers desde un archivo
(Cloudflare `_headers`, Netlify `_headers`).

## Cuándo aplica

- El sitio es mayormente estático (prerendered). En sitios totalmente SSR, los
  nonces por request suelen ser mejor opción que los hashes.
- El `script-src` actual tiene `'unsafe-inline'`.

## Pasos

1. **Una sola fuente de verdad.** Crea `src/config/csp.ts` exportando la
   política como objeto: una clave por directiva. `script-src` lleva `static`
   (`'self'`), `externalDomains` y un array `buildEnvHashes` vacío.
2. **Script de hashes.** Después de `astro build`, escanea cada archivo `.html`
   del output, extrae el contenido de los `<script>` inline (omite los tags con
   `src=` y `type="application/ld+json"`), calcula `sha256` en base64 y junta los
   valores `'sha256-…'` en un set ordenado.
3. **Escribe el header.** Arma el string del CSP desde el config (script-src =
   static + hashes + buildEnvHashes + externalDomains; las demás directivas se
   unen tal cual) y escríbelo en el archivo de headers del host. Escríbelo en un
   solo archivo.
4. **Conéctalo.** `"build": "astro build && <ejecuta el script de hashes>"`.
5. **Mantenlo al día.** En un hook pre-push, corre el build y falla (o haz
   commit) si el archivo de headers cambió, para que nunca lleguen hashes
   desactualizados a producción.
6. **Primero Report-Only.** Publica como `Content-Security-Policy-Report-Only`,
   navega todos los tipos de página, corrige las violations y luego cambia la
   key a `Content-Security-Policy`.

## Errores comunes (cada uno pasó en producción)

- **Nunca hashees contenido con trim.** El navegador hashea los bytes raw entre
  los tags, incluido el whitespace. Revisa si está vacío con `.trim()` y hashea
  el string sin recortar. Las speculation rules se rompen primero.
- **Un solo header CSP.** Dos políticas se intersectan (o cada una reporta por
  separado). No modifiques además el output que genera el adapter, como
  `.vercel/output/config.json`.
- **No uses `'strict-dynamic'`** sin nonces: desactiva `'self'` y las listas de
  hosts, así que se bloquean todos los scripts del bundle.
- **No uses `require-trusted-types-for 'script'`** si cargas Google Tag Manager u
  otros scripts que escriben en DOM sinks.
- **Las features del CDN inyectan scripts o headers.** En Cloudflare, Bot Fight
  Mode inyecta un script inline por request (imposible de hashear) y Continuous
  script monitoring agrega su propio CSP Report-Only. Ambos causan violations
  falsas.
- **CI puede generar hashes distintos a los del build local** (división de
  chunks). Cuando producción reporte hashes que nunca generaste, fíjalos en
  `buildEnvHashes` y vuelve a generar.

## Verificar

- El header generado no contiene `'unsafe-inline'` en `script-src`.
- Todos los tipos de página cargan con cero violations de CSP en la consola en
  modo Report-Only antes de hacer enforcement.
- Un unit test que falle si la política del config y el archivo de headers
  difieren es barato y detecta el drift.

## Pregúntale al usuario antes de

- Hacer enforcement (salir de Report-Only).
- Cambiar settings del CDN o de seguridad en un dashboard.
- Agregar cualquier dominio externo al allowlist.

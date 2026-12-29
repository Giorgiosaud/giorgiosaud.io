---
draft: false
title: "Node 26 y JSON.parse: cuando try/catch no te salva"
description: "Un bug crítico en el JSON.parse de Node 26 deja la memoria corrupta después de un documento malformado, aunque captures el SyntaxError. Qué dice el aviso, cómo saber cuáles de tus procesos corren 26 de verdad y por qué actualizar es el único fix."
publishDate: 2026-12-18
cover: ../../../assets/images/node-26-json-parse-try-catch.webp
coverAlt: "Un par de llaves agrietadas atrapadas en una red de seguridad, mientras una gota se filtra por la red y corrompe algunos bloques de memoria debajo"
selfHealing: ndjsnp
legacySelfHealing:
  - "nd26nd"
lang: es
category: Security
author: 000001-jorge-saud
collections:
  - security
  - backend
tags:
  - nodejs
  - v8
  - seguridad
  - json
  - "2026"
linkedinCopy: |
  Querido notebook jajaja, naaaa vamos al grano, hoy quiero escribir de JSON.parse en Node 26: un JSON mal formado puede dejar corrupta la memoria aunque lo atrapes con try/catch.

  Node.js lo corrigió en 26.15.1. El JSON tiene que venir profundamente anidado: lanza un SyntaxError tal como esperas, tu catch corre, el request falla limpio y el proceso sigue con la memoria corrupta. Los body parsers de los frameworks también están afectados.

  Node 22 y 24 están bien. Node 26 antes de 26.15.1 no, y el único fix es actualizar y reiniciar.

  Cuando revisé mis proyectos, la lección fue que la versión del package.json no es la que corre. Cuento cómo ver la que corre de verdad, cómo hacer que un servicio se niegue a arrancar en una versión afectada y por qué no ofrezco un workaround.

  Inicia sesión y cuéntame cómo llevas la cuenta de qué versión de Node corre cada uno de tus servicios 👇
  https://www.giorgiosaud.io/es/cuaderno/nd26nd

  #NodeJS #Seguridad #JavaScript #V8 #DevOps #TryCatchNoEsUnEscudo #ActualizaYReinicia
twitterCopy: |
  Querido notebook jajaja, naaaa vamos al grano: en Node 26 un JSON mal formado puede corromper la memoria aunque lo atrapes. Actualiza a 26.15.1 y reinicia: https://www.giorgiosaud.io/es/cuaderno/nd26nd #NodeJS #TryCatchNoEsUnEscudo
---

Querido notebook jajaja, naaaa vamos al grano, hoy quiero escribir de `JSON.parse` en Node 26. Cuando leí esta semana el aviso de Node.js, la línea que me frenó fue esta: "Catching the error does not help." Capturar el error no sirve.

Todos los servicios de Node que he escrito asumen lo contrario. Llega un JSON malo, `JSON.parse` lanza, el `catch` lo convierte en un 400 y la vida sigue. Justo esa suposición es la que rompe este bug.

## Qué dice el aviso

El 17 de diciembre de 2026 el proyecto Node.js publicó [CVE-2026-143945](https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability), con severidad crítica:

- **Afectadas:** Node.js 26 hasta `26.15.0`, y las alphas de 27 hasta `27.0.0-alpha.0.3.0`.
- **Corregidas:** `26.15.1` (la LTS actual) y `27.0.0-alpha.0.4.0`.
- **No afectadas:** Node.js 22 y 24. El aviso no menciona la 25.

El bug vive en V8, el motor que trae Node, no en el código de Node. V8 ya lo había corregido upstream, y 26.15.1 hace el backport de ese cambio.

Lo dispara un documento JSON profundamente anidado y malformado que el parser rechaza. En palabras del aviso, el parser de V8 14.6 deja su estado interno inconsistente: la llamada lanza un `SyntaxError` como se espera, pero el proceso sigue corriendo con la memoria corrupta.

El impacto va desde botar el proceso hasta ejecución remota de código. El proyecto reprodujo un exploit funcional contra el binario oficial 26.15.0. Ese exploit necesitaba condiciones concretas, como un endpoint que devuelve el JSON parseado en la respuesta y una conexión directa a Node sin reverse proxy. El aviso es explícito en que esas condiciones no son una garantía: una app detrás de nginx igual se puede botar, y puede haber otras formas de explotar la misma corrupción.

## Por qué try/catch no te salva

Esta es la parte en la que vale la pena detenerse.

`try/catch` protege la lógica de tu programa. Te dice que una operación falló y te deja decidir qué hacer. No dice nada del estado del runtime que está debajo. Cuando el que queda inconsistente es el motor, tu manejo de errores corre perfecto y reporta un fallo limpio mientras el daño ya está hecho.

Y probablemente ni siquiera llamas tú a `JSON.parse` sobre el body de los requests. Express, Fastify, Hono y todos los frameworks lo hacen por ti en sus body parsers. El aviso nombra ese caso directamente: una app que depende del body parser JSON de un framework también está afectada.

Así que la pregunta no es "¿manejo bien los errores de JSON?". Es "¿cuáles de mis procesos corren Node 26 antes de 26.15.1?".

## La versión del package.json no es la que corre

Mi primer reflejo fue abrir el `package.json` de mi blog:

```json
"engines": {
  "node": "24"
}
```

No afectado, listo. Excepto que eso no es lo que corre. El sitio se sirve desde Cloudflare Workers, no desde Node. El CI instala con Bun, pero `bunx astro build` igual puede pasarle el CLI de Astro al Node que tenga el runner, porque el bin de Astro empieza con `#!/usr/bin/env node` y bunx respeta eso a menos que le pases `--bun`. El campo `engines` describe lo que quiero, no lo que se ejecuta.

Esa es la trampa en general. La versión de Node que importa es la que está dentro del proceso que corre, y puede venir de varios lugares que no coinciden entre sí: la imagen base de Docker, un paso `setup-node` en el CI, la configuración de runtime de la plataforma, el `nvm` local de alguien. Node 26 es la LTS actual, así que un tag flotante como `node:lts` o `lts/*` te puede dejar en 26 sin que nadie lo haya decidido.

Así lo revisaría yo, desde la intención hasta la realidad.

**Lo que declara el repo:**

```bash
cat .nvmrc .node-version 2>/dev/null
grep -rnE --exclude-dir=node_modules 'FROM node|node-version|"node":' .
```

**Lo que tienen de verdad los contenedores que están corriendo:**

```bash
docker ps --format '{{.Names}}' | while read -r c; do
  echo "$c: $(docker exec "$c" node --version 2>/dev/null || echo 'sin node')"
done
```

**Lo que reporta el propio proceso.** Es la única respuesta que no se desfasa. Me gusta loguearla al arrancar:

```js
console.log(`Starting on Node ${process.version}`)
```

## Negarse a arrancar en una versión afectada

Actualizar es el fix, pero también quiero que un servicio falle fuerte si una imagen vieja se cuela de vuelta por un rollback o un cache desactualizado. Un pequeño guard al inicio del entry point lo resuelve:

```js
// guard-node-version.mjs
const [major, minor, patch] = process.versions.node.split('.').map(Number)

const affected =
  major === 26 && (minor < 15 || (minor === 15 && patch < 1))

if (affected) {
  console.error(
    `Node ${process.version} is affected by CVE-2026-143945. Upgrade to 26.15.1 or later.`,
  )
  process.exit(1)
}
```

```js
// server.mjs
import './guard-node-version.mjs'
// ...el resto de tu app
```

Solo cubre la línea 26. Si corres las alphas de 27, súbelas también a `27.0.0-alpha.0.4.0`.

Un crash al arrancar es un fallo mucho mejor que un proceso corriendo tranquilo con un bug en el parser que otro puede disparar.

## Actualizar de verdad

Los pasos del aviso son cortos: revisar `node --version`, actualizar todo lo que esté en 26 antes de 26.15.1 y reiniciar todos los procesos de Node después. Eso último es fácil de pasar por alto. Instalar la versión nueva no arregla un proceso que arrancó antes de que la instalaras, y un contenedor construido con una imagen base vieja mantiene el binario viejo hasta que lo reconstruyes.

```dockerfile
# Fija la versión corregida en vez de un tag flotante
FROM node:26.15.1-slim
```

Después reconstruye, vuelve a desplegar y corre otra vez la revisión de contenedores de arriba para confirmar.

## ¿Y un workaround?

Me tentó escribir un pre-check que rechace JSON muy anidado antes de que llegue a `JSON.parse`. No lo incluyo. El aviso dice claramente que actualizar es el único fix, y un chequeo de anidamiento sería mi suposición sobre el trigger, no algo que recomiende el equipo de Node. Poner nginx adelante tampoco cuenta: bloqueó el único exploit que recibieron, no el bug.

## Lo que no verifiqué

No reproduje el bug y no lo voy a intentar. Todo lo del trigger y el impacto viene del aviso.

Tampoco revisé qué versión de Node tiene el runner de GitHub cuando mi build llama a `bunx astro build`. Es un paso de build, no un servidor recibiendo requests, pero está en mi lista.

El aviso solo cubre Node.js. Deno y el runtime de Cloudflare también traen V8, y no sé si las versiones de V8 que usan tienen el mismo bug. Si corres sobre ellos, revisa sus propios anuncios en vez de asumir para un lado o para el otro. Bun usa JavaScriptCore y no V8, así que este bug en particular no es de Bun.

Crédito a quien corresponde: el aviso agradece el reporte a Tyler Nighswander, trabajando con Claude y Anthropic Research, y el fix al equipo de V8.

> **Revisión rápida para hoy:** para cada servicio que corres, ¿puedes decir qué versión de Node reporta el proceso vivo, no la que pide el repo?

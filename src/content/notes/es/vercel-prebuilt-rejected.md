---
draft: true
title: "Por qué no moví un build de Vercel a GitHub Actions con --prebuilt"
description: "Compilar en el runner de CI y publicar con vercel deploy --prebuilt parece ahorro gratis. Lo medí para el sitio de un cliente y dije que no: binarios nativos, variables Sensitive que vercel pull nunca trae y un orden de release que puede dejar el schema nuevo con el código viejo."
publishDate: 2026-12-20
cover: ../../../assets/images/vercel-prebuilt-rejected.webp
coverAlt: "Una caja sobre una cinta entre dos nubes, detenida en una compuerta con tres luces de alerta: un engranaje, una llave rota y dos bloques apilados fuera de orden"
selfHealing: vrclpb
lang: es
category: DevOps
author: 000001-jorge-saud
collections:
  - architecture
  - migration
tags:
  - vercel
  - ci-cd
  - github-actions
  - sharp
  - variables-de-entorno
  - "2026"
linkedinCopy: |
  Querido notebook jajaja, naaaa vamos al grano, hoy quiero escribir de una optimización de costos que medí, me gustó y después descarté.

  Un cliente quería que la factura de Vercel no saliera del plan. La mayoría de los minutos de build eran previews de cada push a main que nadie abría, así que corté eso primero. Con eso solo se resolvió casi todo.

  La siguiente palanca era compilar en el runner de GitHub y publicar con vercel deploy --prebuilt. Más barato en el papel. Dije que no por tres razones: binarios nativos como sharp compilados en una máquina y ejecutados en otra, variables marcadas como Sensitive que vercel pull nunca trae (y las NEXT_PUBLIC_ quedan horneadas en el build), y un release que corre las migraciones antes del deploy.

  Las tres fallan con el pipeline en verde. Ahorrar unos dólares no vale un sitio que despliega bien y sirve imágenes rotas.

  Inicia sesión y cuéntame qué optimización "gratis" tuviste que revertir 👇
  https://giorgiosaud.io/es/cuaderno/vrclpb

  #Vercel #CICD #GitHubActions #DevOps #DesarrolloWeb #VerdeNoEsFunciona #BaratoHastaQueSeRompe
twitterCopy: |
  Querido notebook jajaja, naaaa vamos al grano: vercel deploy --prebuilt parecía ahorro gratis. Binarios nativos, variables Sensitive y el orden de las migraciones dijeron que no: https://giorgiosaud.io/es/cuaderno/vrclpb #Vercel #VerdeNoEsFunciona
---

Querido notebook jajaja, naaaa vamos al grano, hoy quiero escribir de una optimización de costos que medí, me gustó y después descarté.

El contexto: el sitio de marketing de un cliente en Vercel, cargado de imágenes, con un CMS y una base Postgres detrás. El pedido era simple: que la factura mensual se quedara dentro del plan, sin sorpresas.

## Primero, medir a dónde se van los minutos

Antes de tocar nada miré un ciclo de facturación. El CPU de build era la línea más grande, y cuando separé los builds por lo que los disparaba, la respuesta daba un poco de vergüenza: cerca de dos tercios eran previews de cada push a `main`. Nadie abría esas previews. Cada merge compilaba el sitio dos veces, una como preview y otra para el release.

Así que el primer arreglo fue aburrido y fue una línea en `.github/workflows/deploy.yml`:

```yaml
on:
  push:
    branches:
      - 'preview/**'   # previews solo cuando alguien pide una
  release:
    types: [published] # producción solo con un release publicado
```

`main` salió de los triggers de `push`. Eso cortó la mayoría de los builds, y la factura quedó dentro del crédito incluido.

## El segundo paso tentador

Con las previews bajo control, lo que quedaba eran los builds en sí. Y para eso hay una palanca conocida: compilar en el runner de GitHub, que ya pagas, y entregarle a Vercel un artefacto terminado.

```bash
vercel pull --yes --environment=production
vercel build --prod
vercel deploy --prebuilt --prod
```

Vercel no compila nada. Solo sube y sirve. En el papel ahorra más minutos de build, y es un patrón que vas a ver recomendado bastante.

Lo escribí, lo miré un rato y no lo publiqué. Estas son las tres razones.

## 1. Binarios nativos compilados en una máquina y ejecutados en otra

Este sitio usa `sharp` para las imágenes, y `sharp` es un binario nativo. La variante que te toca depende de la máquina que lo instala. Con `vercel build` en el runner, la instalación pasa en el runner, y el caché del gestor de paquetes puede traer de vuelta lo que guardó la vez anterior.

Si el binario que termina en el artefacto no coincide con donde corre la función, el build igual sale en verde. La falla aparece en runtime, en el primer request que necesita una imagen. En un sitio cargado de imágenes, ese request es el home.

Para ser justo: no lo reproduje. Lo descarté por riesgo, y en un sitio que vive de sus imágenes ese riesgo alcanzaba.

## 2. `vercel pull` no trae las variables Sensitive

En Vercel puedes marcar una variable de entorno como Sensitive. Es buena práctica: nadie la puede volver a leer desde el dashboard. También significa que `vercel pull` no la descarga.

Eso importa por cómo los frameworks tratan las variables públicas. Todo lo que empieza con `NEXT_PUBLIC_` se inserta en el código al compilar. Si el build corre en el runner y la variable no bajó con `vercel pull`, el build no falla. Inserta `undefined`, despliega en verde y el sitio apunta a ninguna parte.

Cuando compila Vercel, tiene todas las variables. Cuando compilas tú, solo tienes lo que `vercel pull` te dio.

## 3. El orden del release: primero migraciones, después deploy

En este proyecto un release corre las migraciones de la base y después despliega. Mover el build al mismo job agrega un paso nuevo que puede fallar entre esos dos.

Si la migración corre y el paso de build nuevo falla, te quedas con el schema nuevo y el código viejo todavía sirviendo. Según la migración, eso va de inofensivo a una caída, y te enteras por los usuarios.

## Lo que necesitaría antes de probarlo

No digo que `--prebuilt` sea malo. Es la palanca correcta cuando el costo de los builds de verdad duele. Si la factura vuelve a subir, esto es lo que revisaría primero:

- **Probarlo en una rama `preview/**`** antes de que toque producción.
- **Listar todas las variables marcadas como Sensitive** y decidir cómo las recibe el runner, antes del primer build.
- **Fijar el entorno de build** para que los binarios nativos se instalen para la plataforma que los ejecuta, sin reutilizar un caché de otra.
- **Poner el build antes de la migración** en el job de release, para que un build fallido frene todo mientras el schema sigue intacto.

## La lección general

Las tres fallas comparten una propiedad: el pipeline sigue en verde. El ahorro aparece en la factura y el riesgo aparece en producción, donde nadie está mirando el CI.

Con la factura ya dentro del plan, el ahorro extra no pagaba eso. Cortar las previews que nadie abría hizo casi todo el trabajo, y eso no podía romper nada.

> **Revisión rápida para tu proyecto:** abre la página de uso de Vercel y separa los builds por lo que los dispara. Si la mayoría son previews que nadie abrió, empieza por ahí antes de pensar en `--prebuilt`.

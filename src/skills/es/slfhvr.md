---
name: self-healing-urls-astro-vercel
description: Agrega URLs self-healing a un sitio Astro en Vercel, para que un código corto en la URL redirija al slug actual con un 301 real. Úsalo cuando renombrar posts rompa enlaces compartidos, cuando un redirect del middleware llegue como 404 en Vercel o cuando import.meta.glob o getCollection fallen en la función SSR.
---

# URLs self-healing en Astro + Vercel

Basado en la nota "Self-Healing URLs in Astro + Vercel: Implementation, Gotchas,
and the Right Approach". La nota usa Astro 5 con el adapter de Vercel.

## Cuándo aplica

- Renombras posts y los enlaces al slug anterior deben seguir funcionando.
- El sitio corre en Astro con el adapter de Vercel.
- URLs a soportar: `/notebook/<código>` y `/notebook/<cualquier-slug>-<código>`.

## Pasos

1. **Formato del código.** Agrega a cada post un campo `selfHealing` en el
   frontmatter: 6 consonantes minúsculas (sin vocales, dígitos ni guiones). La
   nota lo genera desde el título con su propio script
   (`bun run generate:selfheal "Título"`); escribe uno equivalente si el proyecto
   no lo tiene.
2. **URL de código puro.** En `src/pages/notebook/[selfheal].astro`, usa
   `prerender = true`, genera un path por código en `getStaticPaths()` y retorna
   `Astro.redirect('/notebook/<slug>', 301)`. Quita `.md` / `.mdx` de `note.id`.
3. **Mapa de códigos.** Escribe `scripts/generateSelfHealMap.ts`: lee cada archivo
   markdown, extrae `selfHealing` y escribe `src/generated/selfheal-map.json`
   (`código` a `/notebook/slug`, y `es:código` a `/es/cuaderno/slug` en español).
4. **Córrelo primero.** Pon el script antes de `astro build` en el comando
   `build` y haz commit del JSON generado.
5. **Middleware.** Importa el JSON como módulo plano. Para rutas bajo
   `/notebook/` o `/es/cuaderno/`, busca el código y, si está en el mapa, retorna
   `context.redirect(destination, 301)`; si no, llama a `next()`.

   ```typescript
   const selfHealRegex = /(?:^|-)[b-df-hj-np-tv-z]{6}(?:-|$)/g
   ```

   Quita los guiones del match para obtener el código. Encadénalo con
   `sequence()`.
6. **Parchea las rutas de Vercel.** Escribe `scripts/patchVercelRoutes.ts`, que
   corre después de `astro build`, lee `.vercel/output/config.json` e inserta estas
   rutas **antes** del catch-all con `status: 404`:

   ```typescript
   { src: '^/notebook/[^/]*-[b-df-hj-np-tv-z]{6}(?:-[^/]*)?/?$', dest: '_render' }
   { src: '^/es/cuaderno/[^/]*-[b-df-hj-np-tv-z]{6}(?:-[^/]*)?/?$', dest: '_render' }
   ```

7. **Orden final del build.** Genera el mapa, luego `astro build`, luego parchea
   las rutas.

## Errores comunes

- **`status: 404` anula tu 301.** El catch-all del adapter (`^/.*$` a `_render`)
  trae `status: 404`, que reemplaza el status de la función en toda ruta sin
  archivo estático ni ruta explícita.
- **`import.meta.glob` sobre markdown queda vacío en el bundle SSR**, con o sin
  `?raw`. Usa el JSON generado antes del build.
- **`getCollection()` solo funciona en build time.** En middleware o en una
  función serverless lanza un error.
- **El adapter de Astro no lee las rutas de `vercel.json`.**
- **`note.id` puede incluir la extensión del archivo.** Quítala antes de armar
  la URL.
- **Cubre los dos casos incrustados en las rutas parcheadas.** Un código al
  final y uno en medio del slug no tienen archivo estático; el patrón de arriba
  cubre ambos. Prueba cada uno en un deploy.

## Verificar

- El build escribe el mapa y muestra cuántas entradas tiene.
- Existe el output estático de un código puro, por ejemplo
  `dist/client/notebook/<código>/index.html`.
- `.vercel/output/config.json` lista ambas rutas antes de la de `status: 404`.
- En un deploy, `/notebook/<código>` y `/notebook/titulo-viejo-<código>` llegan al
  post correcto, y la segunda responde un 301 real, no un 404.
- Repite con un código en español bajo `/es/cuaderno/`.

## Pregúntale al usuario antes de

- Hacer deploy a producción para probar los redirects.
- Renombrar slugs o cambiar un código que ya se compartió.
- Reemplazar un middleware o comando `build` existente en vez de extenderlo.
- Editar el frontmatter de muchos posts para agregar códigos.

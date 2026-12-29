---
name: llms-txt-astro
description: Agrega un índice llms.txt y endpoints Markdown por página a un sitio Astro para que los asistentes de IA lean el contenido sin parsear HTML. Úsalo cuando un sitio de contenido en Astro deba ser legible para crawlers o asistentes de IA, cuando te pidan agregar llms.txt o servir versiones .md de los posts.
---

# llms.txt y endpoints Markdown por página en Astro

Basado en la nota "Cómo implementé llms.txt en Astro". `llms.txt` es como
`robots.txt`, pero para modelos de lenguaje: un archivo de texto plano en la
raíz del sitio que indica qué hay y dónde encontrarlo.

## Cuándo aplica

- Un sitio Astro con posts en una content collection.
- Quieres que las herramientas de IA puedan leer un artículo sin navegación,
  footers, banners de cookies ni publicidad.

## Pasos

1. **Endpoint del índice.** Crea `src/pages/llms.txt.ts` que exporte un `GET`
   de tipo `APIRoute`. Carga la colección con `getCollection`, quita los drafts
   y ordena por `publishDate`, del más nuevo al más antiguo.
2. **Formato del índice.** Devuelve el nombre del sitio como H1, un blockquote
   de una línea que lo describa y una sección con una línea por post, enlazando
   a su versión `.md`:

   ```
   # Nombre del sitio

   > Descripción en una línea.

   ## Notas
   - [Título](/notebook/<id>.md): descripción
   ```

3. **Headers del índice.** `Content-Type: text/plain; charset=utf-8`.
4. **Endpoint Markdown.** Crea `src/pages/notebook/[slug].md.ts` con
   `getStaticPaths`, que asigne a cada post `params: { slug: note.id }` y
   `props: { note }`.
5. **Cuerpo del Markdown.** Devuelve el título como H1, la descripción como
   blockquote, la fecha de publicación (`YYYY-MM-DD`), un separador `---` y
   `note.body`, con `Content-Type: text/markdown; charset=utf-8`.
6. **Descubrimiento.** Agrega en el `<head>` del HTML:

   ```html
   <link rel="alternate" type="text/plain" href="/llms.txt" title="Índice de Contenido LLM">
   ```

   En las páginas de cada post puedes agregar también un link
   `rel="alternate"` con `type="text/markdown"` que apunte a su URL `.md`.

Adapta el nombre de la colección, el prefijo de la ruta y la descripción del
sitio a tu proyecto.

## Errores comunes

- **Los drafts se pueden filtrar por la ruta `.md`.** El índice de la nota los
  excluye, pero el ejemplo de `getStaticPaths` no. Aplica el mismo filtro en
  ambos.
- **Los links deben coincidir con la ruta.** Las URLs de `llms.txt` deben usar
  el mismo prefijo e identificador que genera el endpoint `.md`.
- **Markdown, no HTML.** La idea es entregar contenido limpio: sirve el cuerpo
  del post, no la página renderizada.

## Verificar

- `/llms.txt` responde como texto plano y lista los posts publicados, del más
  nuevo al más antiguo.
- Ningún draft aparece en el índice, y la URL `.md` de un draft no resuelve en
  el build de producción.
- Varios links del índice abren el post correcto en Markdown.
- El `<head>` de una página contiene el link a `llms.txt`.

## Pregúntale al usuario antes de

- Publicar el contenido completo de los posts como Markdown (facilita que las
  herramientas de IA lo lean y reutilicen).
- Incluir drafts, contenido privado o restringido en cualquiera de los endpoints.
- Hacer deploy a producción.

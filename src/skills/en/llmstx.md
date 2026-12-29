---
name: llms-txt-astro
description: Add an llms.txt index and per-page Markdown endpoints to an Astro site so AI assistants can read its content without parsing HTML. Use when an Astro content site should be readable by AI crawlers or assistants, when asked to add llms.txt, or to serve .md versions of posts.
---

# llms.txt and per-page Markdown endpoints in Astro

Based on the note "How I Implemented llms.txt in Astro". `llms.txt` is an
emerging standard (like `robots.txt`, but for AI): a plain-text index of the
site's content.

## When this fits

- An Astro site with posts in a content collection.
- You want AI tools to fetch a single article without navigation, footers,
  cookie banners or ads around it.

## Steps

1. **Index endpoint.** Create `src/pages/llms.txt.ts` exporting a `GET`
   `APIRoute`. Load the collection with `getCollection`, remove drafts and
   sort by `publishDate`, newest first.
2. **Index format.** Return the site name as an H1, a one-line blockquote
   describing the site, and a section with one line per post, linking to its
   `.md` version:

   ```
   # Site name

   > One-line description.

   ## Notes
   - [Title](/notebook/<id>.md): description
   ```

3. **Index headers.** `Content-Type: text/plain; charset=utf-8`.
4. **Markdown endpoint.** Create `src/pages/notebook/[slug].md.ts` with
   `getStaticPaths` mapping each post to `params: { slug: note.id }` and
   `props: { note }`.
5. **Markdown body.** Return the title as H1, the description as a blockquote,
   the publish date (`YYYY-MM-DD`), a `---` separator and `note.body`, with
   `Content-Type: text/markdown; charset=utf-8`.
6. **Discovery.** Add to the HTML `<head>`:

   ```html
   <link rel="alternate" type="text/plain" href="/llms.txt" title="LLM Content Index">
   ```

   On post pages you can also add a `rel="alternate"` link with
   `type="text/markdown"` pointing to that post's `.md` URL.

Adapt the collection name, route prefix and site description to the project.

## Pitfalls

- **Drafts can leak through the `.md` route.** The note's index filters drafts,
  but its `getStaticPaths` example does not. Apply the same filter in both.
- **Links must match the route.** The URLs listed in `llms.txt` must use the
  same prefix and identifier that the `.md` endpoint generates.
- **Markdown, not HTML.** The point is clean content: serve the post body, not
  the rendered page.

## Verify

- `/llms.txt` responds as plain text and lists published posts, newest first.
- No draft appears in the index, and a draft's `.md` URL does not resolve in
  the production build.
- Several links from the index open the matching post as Markdown.
- The `<head>` of a page contains the `llms.txt` link.

## Ask the user before

- Publishing full post content as Markdown (it makes it easier for AI tools to
  read and reuse it).
- Including drafts, private or gated content in either endpoint.
- Deploying to production.

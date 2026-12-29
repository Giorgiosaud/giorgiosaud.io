---
name: self-healing-urls-astro-vercel
description: Add self-healing URLs to an Astro site on Vercel, so a short code in the URL redirects to the current slug with a real 301. Use when renaming posts breaks shared links, when a middleware redirect comes back as 404 on Vercel, or when import.meta.glob or getCollection fails in the SSR function.
---

# Self-healing URLs in Astro + Vercel

Based on the note "Self-Healing URLs in Astro + Vercel: Implementation, Gotchas,
and the Right Approach". The note targets Astro 5 with the Vercel adapter.

## When this fits

- Posts get renamed and links to the old slug must keep working.
- The site runs on Astro with the Vercel adapter.
- URLs to support: `/notebook/<code>` and `/notebook/<any-slug>-<code>`.

## Steps

1. **Code format.** Give each post a `selfHealing` frontmatter field: 6 lowercase
   consonants (no vowels, digits or dashes). The note generates it from the
   title with its own script (`bun run generate:selfheal "Title"`); write an
   equivalent if the project has none.
2. **Pure code URL.** In `src/pages/notebook/[selfheal].astro`, set
   `prerender = true`, build one path per code in `getStaticPaths()` and return
   `Astro.redirect('/notebook/<slug>', 301)`. Strip `.md` / `.mdx` from `note.id`.
3. **Code map.** Write `scripts/generateSelfHealMap.ts`: read every markdown file,
   extract `selfHealing` and write `src/generated/selfheal-map.json`
   (`code` to `/notebook/slug`, and `es:code` to `/es/cuaderno/slug` for Spanish).
4. **Run it first.** Put the script before `astro build` in the `build` command
   and commit the generated JSON.
5. **Middleware.** Import the JSON as a plain module. For paths under
   `/notebook/` or `/es/cuaderno/`, match the code and, if it is in the map,
   return `context.redirect(destination, 301)`; otherwise call `next()`.

   ```typescript
   const selfHealRegex = /(?:^|-)[b-df-hj-np-tv-z]{6}(?:-|$)/g
   ```

   Remove the dashes from the match to get the code. Chain it with `sequence()`.
6. **Patch Vercel routes.** Write `scripts/patchVercelRoutes.ts` that runs after
   `astro build`, reads `.vercel/output/config.json` and inserts these routes
   **before** the catch-all that has `status: 404`:

   ```typescript
   { src: '^/notebook/[^/]*-[b-df-hj-np-tv-z]{6}(?:-[^/]*)?/?$', dest: '_render' }
   { src: '^/es/cuaderno/[^/]*-[b-df-hj-np-tv-z]{6}(?:-[^/]*)?/?$', dest: '_render' }
   ```

7. **Final build order.** Generate map, then `astro build`, then patch routes.

## Pitfalls

- **`status: 404` overrides your 301.** The adapter's catch-all
  (`^/.*$` to `_render`) carries `status: 404`, which replaces the function's
  status for any path with no static file and no explicit route.
- **`import.meta.glob` over markdown is empty in the SSR bundle**, with or
  without `?raw`. Use the prebuilt JSON.
- **`getCollection()` is build-time only.** In middleware or a serverless
  function it throws.
- **`vercel.json` routes are not read** by the Astro Vercel adapter.
- **`note.id` can include the file extension.** Strip it before building a URL.
- **Cover both embedded cases in the patched routes.** A code at the end and in
  the middle of the slug both have no static file; the pattern above matches
  both. Test each on a deployed build.

## Verify

- The build writes the map and logs how many entries it has.
- Static output exists for a pure code, e.g.
  `dist/client/notebook/<code>/index.html`.
- `.vercel/output/config.json` lists both routes before the `status: 404` one.
- On a deployed build, `/notebook/<code>` and `/notebook/old-title-<code>` both
  reach the right post, and the second returns an actual 301, not a 404.
- Repeat with a Spanish code under `/es/cuaderno/`.

## Ask the user before

- Deploying to production to test the redirects.
- Renaming slugs, or changing a code that has already been shared.
- Replacing an existing middleware or `build` command instead of extending it.
- Editing frontmatter across many posts to add codes.

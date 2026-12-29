# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

**Package Manager**: Bun (`bun.lock`, `packageManager: bun@1.3.11`).

```bash
# Install dependencies
bun install

# Development server
bun run dev

# Build for production
bun run build

# Preview production build locally
bun run preview

# Linting and formatting (Biome)
bun run lint        # lint with auto-fix
bun run lint:fix    # check and format

# Testing
bun run test                        # vitest run (unit tests)
bunx vitest run tests/unit/helpers  # run a subset
bun run test:e2e                    # Playwright
```

## Architecture Overview

This is a **multilingual (English/Spanish) personal web development notebook** built with Astro 7. The site uses an islands architecture combining Astro, React, Vue, and Svelte components, with content managed through Astro Content Collections.

### Content Collections System

The content is organized using Astro Content Collections with strict TypeScript schemas. Each collection is defined in `src/content/{collection}/config.ts` and uses Astro's `glob` loader to load content from language-specific directories.

**Collection Mappings**:

- `notes` (en) / `notas` (es) - Blog posts and articles
- `portfolio` (en) / `portafolio` (es) - Project showcases
- `team` (en) / `equipo` (es) - Author profiles
- `collections` (en) / `colecciones` (es) - Content categories
- `badges` (en) / `insignias` (es) - Achievements and certifications
- `pages` (en) / `paginas` (es) - Static pages
- `technologies` - Technology reference data (JSON)

**Important Patterns**:

1. **Loader Pattern**: All collections use `glob` loader with `pattern: '**/[^_]*.(md|mdx)'` (or `*.md`) and `base: './src/content/{collection}/en'` or `/es`. Files starting with `_` are ignored.

2. **Shared Schemas**: Bilingual collections share schemas defined in `src/content/schemas/`. Notes use `noteSchema.ts` for DRY schema definition imported by both `notes` and `notas` collections.

3. **Collection Query Layer**: Use helpers in `src/helpers/collections.ts` for consistent collection queries:
   - `getPublishedNotes(lang)` - Returns published notes sorted by date, shows drafts in dev mode
   - `isDraftInDevMode(data)` - Checks if a post should show DRAFT badge

4. **Self-healing URLs**: Notes use a required `selfHealing` field: 6 lowercase consonants (`SELF_HEALING_REGEX` in `@config/constants`; no digits, they break the slug-code links). Generate codes with CLI: `bun run generate:selfheal "Post Title"`.

5. **Type-safe references**: Content collections use Astro's `reference()` for relationships:
   - Notes reference `author: reference('team')`
   - Notes reference `collections: z.array(reference('collections'))`

6. **Date handling**: `publishDate` fields are defined as `z.date()` in schemas. Astro automatically transforms ISO date strings from frontmatter to Date objects.

7. **Draft Preview**: Drafts are automatically visible in dev mode (`bun run dev`) with a visual "DRAFT" badge. Production builds exclude drafts.

### Multi-Framework Islands

Components can be written in multiple frameworks that coexist in the same project:

- **Astro components** (`.astro`) - For static layouts and server-rendered content
- **React islands** (`.tsx`) - Interactive components with React
- **Vue islands** (`.vue`) - Interactive components with Vue
- **Svelte islands** (`.svelte`) - Interactive components with Svelte

Only use `client:*` directives when components need client-side interactivity.

### I18n Implementation

**Routing**:

- English is the default language (no prefix)
- Spanish routes use `/es` prefix
- Route translations defined in `src/global/i18n/routes.ts`
- UI translations in `src/global/i18n/ui.ts`
- Utilities in `src/global/i18n/utils.ts` handle language detection and translation helpers

**Content Structure**:

- English content: `src/content/{collection}/en/`
- Spanish content: `src/content/{collection}/es/`

### TypeScript Path Aliases

Configured in `tsconfig.json` for cleaner imports:

```typescript
@templates/*        → src/global/templates/*
@icons/*           → src/icons/*
@global-components/* → src/global/components/*
@components/*      → src/components/*
@global-styles/*   → src/global/styles/*
@global-scripts/*  → src/global/scripts/*
@i18n/*           → src/global/i18n/*
@helpers/*        → src/helpers/*
@pages/*          → src/pages/*
@images/*         → src/assets/images/*
@config/*         → src/config/*
```

### Server Actions

Server actions live in `src/actions/` and are exported from `src/actions/index.ts`:

- `sendEmail` - Email sending via Resend API with enhanced error handling
  - Returns specific error codes: `BAD_REQUEST`, `TOO_MANY_REQUESTS`, `INTERNAL_SERVER_ERROR`
- Actions use Astro's form actions feature (available in `.astro` files)

### Environment Configuration

Environment variables are defined in `astro.config.mjs` using Astro's `envField` system:

**Client-side (public)**:

- `TAG_MANAGER_ID` - Google Tag Manager ID (optional)
- `TURNSTILE_SITE_KEY` - Cloudflare Turnstile site key for comments (optional)

**Server-side (secret)**:

- `TURNSTILE_SECRET_KEY` - Cloudflare Turnstile secret key (optional)
- `RESEND_API_KEY` - Resend email API key (optional)
- `NOTIFY_SECRET` - Lets the deploy and announce workflows call the push broadcast endpoint (optional)

**Server-side (public)**:

- `RESEND_TO_EMAIL` - Default recipient (default: `jorgelsaud@gmail.com`)
- `RESEND_FROM_EMAIL` - Default sender (default: `noreply@notebook.giorgiosaud.io`, domain verified in Resend)
- `RESEND_FROM_NAME` - Default sender name (default: `Giorgio Notebook`)

Server vars with `access: 'public'` (the `RESEND_*` ones) are **inlined at build time**: a value in `.env` overrides the `bindings.text()` values in `cloudflare.config.ts`, and CI builds (no `.env`) fall back to the schema defaults. Keep `.env`, `cloudflare.config.ts` and the `astro.config.mjs` defaults in sync.

In code, access these via `import.meta.env.TAG_MANAGER_ID`, etc. Astro handles the public/secret distinction automatically.

### Page Routing

**Dynamic Routes**:

- `/notebook/[note]` - Individual note pages with self-healing redirects via `/notebook/[selfheal].astro`
- `/notebook/[page]` - Paginated note listings
- `/[slug]` - Static pages from content collections
- `/team/[slug]` - Team member profiles

**Spanish Routes**:

- All routes mirror under `/es/` prefix
- Route translations handled in `src/global/i18n/routes.ts`

**Special Routes**:

- `/rss.xml.ts` - RSS feed generation
- `/robots.txt.ts` - Dynamic robots.txt

### Testing

- Unit tests: `tests/unit/**` (Vitest, config in `vitest.config.ts`, node environment by default).
- E2E: `tests/e2e/` (Playwright).
- The husky pre-push hook runs `bun run test` and `bun run build`.

## Deployment (Cloudflare Workers)

Configured with the `@astrojs/cloudflare` adapter (v15, Cloudflare Vite plugin) in `astro.config.mjs`; Worker config in `cloudflare.config.ts` (there is no `wrangler.jsonc`). The build writes Build Output to `.cloudflare/output/`, and the `cf` CLI deploys it.

- **Deploy (CI)**: publishing a GitHub release runs `.github/workflows/deploy.yml` (merges to `main` only update the Release Drafter draft). Manual runs via `workflow_dispatch`.
- **Deploy (local)**: `bun run deploy` (build + `cf deploy --prebuilt`) on the personal Cloudflare account. Auth comes from `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` in `.env`.
- **Domains**: `giorgiosaud.io` and `www.giorgiosaud.io` are Worker custom domains (`worker.domains` in `cloudflare.config.ts`).
- **Secrets**: declared as `bindings.secret()` in `cloudflare.config.ts`; set values with `bunx wrangler secret put NAME --name giorgiosaud-io` (`cf` has no single-secret command yet). Builds read secret values for prerendering from `.dev.vars` (CI writes placeholders). `NOTIFY_SECRET` lives in two places with the same value: the Worker and the GitHub `Production` environment. Non-secret vars are `bindings.text()` in `cloudflare.config.ts`.
- **Bindings**: `SESSION` KV namespace (Astro sessions).
- **Database**: Neon Postgres (`POSTGRES_URL`). Migrations: `bun run db:migrate` (drizzle-kit prefers `DATABASE_URL`, keep both pointing to Neon).
- **Headers**: static files get security headers from `public/_headers`; SSR responses get them from `src/middleware.ts`.
- **CSP**: defined in `src/config/csp.ts` (small enforced policy + full allowlist as Report-Only) and copied by hand to `public/_headers`; `tests/unit/config/csp.test.ts` fails if they differ or if a badge or note loads an image or script from an origin that is not listed. Violations are posted to `/api/csp-report.json` and logged by the Worker as `csp-violation`.
- **Logs**: `bunx wrangler tail giorgiosaud-io` (Wrangler needs the Worker name, it does not read `cloudflare.config.ts`).

## Code Quality

**Biome** is used for both linting and formatting (replaces ESLint + Prettier):

- Configuration: `biome.json`
- Runs on all file types (JS, TS, JSX, TSX, Astro, etc.)
- Integrated into `bun run lint` and `bun run lint:fix`

**TypeScript**:

- Extends `astro/tsconfigs/strict`
- Strict null checks enabled
- All imports should use path aliases where appropriate

### Performance Optimizations

**Self-hosted Fonts**: Uses fontsource packages instead of Google Fonts for better performance and privacy:

- `@fontsource/bricolage-grotesque` (600, display for h1-h3)
- `@fontsource/schibsted-grotesk` (400, 500, 600, 700 weights)
- `@fontsource/ibm-plex-mono` (400, 500 weights)
- `@fontsource/caveat` (handwritten "Note to self" lines, imported in `src/components/NoteToSelf.astro`)
- Imported in `src/global/components/Head/index.astro`

**Lazy Loading**: The AI summarizer (Chrome's Summarizer API) lazy-loads the `marked` markdown library only when the user clicks the summarize button, reducing initial page load.

### Developer Tools

**Self-healing Code Generator**:

```bash
bun run generate:selfheal "My Post Title"     # Generate code from title
bun run generate:selfheal --validate "rhythm" # Validate existing code
bun run generate:selfheal --alts "Title"      # Generate alternatives
```

Located in `scripts/generateSelfHealingCode.ts`.

## Notes to self (keep proposing them)

`src/helpers/notes-to-self.ts` holds short "Note to self" lines shown around the site (footer on every page, the margin of each note, mid-note on mobile) in a handwritten font on a highlighter stroke. The owner wants these in their life and loves passing them on to others, so:

- In future PRs (especially content PRs and new posts), propose 2-3 new lines in EN and ES in the PR description, under a "Notes to self (proposed)" heading.
- Never add them to the file until the owner approves each one; the owner usually rewrites them in their own words, and that version is the one that ships.
- Voice: short, personal, with a dev metaphor when it fits (rollback, bug, demo, prompt). Themes: gratitude to life, family, health, continuous improvement, never forgetting where we come from, staying human next to AI.
- Avoid generic motivational-poster phrasing; if a line could be on a mug, it is not one of these.

## Skills (agent versions of implementation notes)

- One file per note and language: `src/skills/{en,es}/<selfHealing>.md`, SKILL.md format (frontmatter `name` in kebab-case, same in both languages, and a one-line `description` with "Use when ..." triggers). Both languages are required (a test checks it).
- Served at `/notebook/<code>/SKILL.md` and `/es/cuaderno/<code>/SKILL.md`; the route appends the "Keeping this skill current" footer, so don't write it in the file. Helpers in `src/helpers/skills.ts`.
- The note page shows the skill box (`SkillBox.astro`) when a skill exists for that code and language. The copied prompt stays short and links the skill on purpose: long pastes become an unread "Pasted text" attachment.
- When a new implementation note ships, propose its skill in the same PR. Only facts from the note; no invented APIs or flags.

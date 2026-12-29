---
name: csp-hashes-astro
description: Remove 'unsafe-inline' from script-src in an Astro site (mostly static) by hashing every inline script at build time and writing the CSP header from one config file. Use when a CSP still allows 'unsafe-inline' for scripts, when Astro inline scripts (hydration, define:vars, speculation rules) break a strict CSP, or when production shows hash violations the local build doesn't.
---

# CSP without 'unsafe-inline' in Astro (build-time hashes)

Based on the note "CSP Without unsafe-inline in Astro + Vercel". The note uses
Vercel; the same approach works on any host that serves headers from a file
(Cloudflare `_headers`, Netlify `_headers`).

## When this fits

- The site is mostly static (prerendered). For fully SSR sites, per-request
  nonces are usually a better fit than hashes.
- `script-src` currently has `'unsafe-inline'`.

## Steps

1. **One source of truth.** Create `src/config/csp.ts` exporting the policy as
   an object: one key per directive. `script-src` gets `static` (`'self'`),
   `externalDomains`, and an empty `buildEnvHashes` array.
2. **Hash script.** After `astro build`, scan every `.html` file in the output,
   extract inline `<script>` contents (skip tags with `src=` and
   `type="application/ld+json"`), compute `sha256` in base64 and collect
   `'sha256-…'` values in a sorted set.
3. **Write the header.** Build the CSP string from the config (script-src =
   static + hashes + buildEnvHashes + externalDomains; every other directive
   joined as is) and write it to the host's header file. Write it to one file
   only.
4. **Wire it.** `"build": "astro build && <run the hash script>"`.
5. **Keep it fresh.** In a pre-push hook, run the build and fail (or commit) if
   the header file changed, so stale hashes never reach production.
6. **Report-Only first.** Ship as `Content-Security-Policy-Report-Only`, browse
   every page type, fix violations, then switch the key to
   `Content-Security-Policy`.

## Pitfalls (each one happened in production)

- **Never hash trimmed content.** The browser hashes the raw bytes between the
  tags, whitespace included. Check emptiness with `.trim()`, hash the untrimmed
  string. Speculation rules break first.
- **Only one CSP header.** Two policies are intersected (or each reports
  separately). Don't also patch adapter-generated output such as
  `.vercel/output/config.json`.
- **No `'strict-dynamic'`** without nonces: it disables `'self'` and host
  allowlists, so every bundled script is blocked.
- **No `require-trusted-types-for 'script'`** if you load Google Tag Manager or
  other scripts that write to DOM sinks.
- **CDN features inject scripts or headers.** On Cloudflare, Bot Fight Mode
  injects a per-request inline script (unhashable) and Continuous script
  monitoring adds its own Report-Only CSP. Both cause false violations.
- **CI can produce different hashes than local builds** (chunk splitting).
  When production reports hashes you never generated, pin them in
  `buildEnvHashes` and regenerate.

## Verify

- The built header contains no `'unsafe-inline'` in `script-src`.
- Every page type loads with zero CSP violations in the console in
  Report-Only mode before enforcing.
- A unit test that fails if the policy in config and the header file differ is
  cheap and catches drift.

## Ask the user before

- Enforcing (switching off Report-Only).
- Changing CDN or security settings in a dashboard.
- Adding any external domain to the allowlist.

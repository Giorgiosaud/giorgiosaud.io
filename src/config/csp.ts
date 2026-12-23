/**
 * Content Security Policy, single source of truth.
 *
 * Two policies travel in every response:
 * - `enforcedPolicy`: directives that nothing on the site needs, so they block from day one.
 * - `candidatePolicy`: the full allowlist, sent as Report-Only. The browser reports what it
 *   would block and blocks nothing. Once the reports are clean, move it to the enforced one.
 *
 * Server-rendered responses get these headers from src/middleware.ts. Prerendered pages and
 * static files never reach the Worker: they get the same values from public/_headers.
 * tests/unit/config/csp.test.ts fails if the two drift apart, or if the content loads an
 * image or script from an origin missing here.
 *
 * Why no script hashes yet: Cloudflare caps each _headers line at 2,000 characters and the
 * site has a few hundred inline-script hashes. They fit in a per-page <meta>, which cannot be
 * Report-Only, so that step comes after this one is enforced.
 */
export type CspPolicy = Record<string, readonly string[]>

export const CSP_REPORT_PATH = '/api/csp-report.json'

// report-to is the current mechanism; report-uri covers browsers without it
const reporting = {
  'report-uri': [
    CSP_REPORT_PATH,
  ],
  'report-to': [
    'csp',
  ],
} as const satisfies CspPolicy

export const enforcedPolicy = {
  'object-src': [
    "'none'",
  ],
  'base-uri': [
    "'self'",
  ],
  'frame-ancestors': [
    "'self'",
  ],
  ...reporting,
} as const satisfies CspPolicy

export const candidatePolicy = {
  'default-src': [
    "'self'",
  ],
  'script-src': [
    "'self'",
    // Astro islands, define:vars and speculation rules are inline scripts
    "'unsafe-inline'",
    'https://www.googletagmanager.com',
    'https://challenges.cloudflare.com',
    // Web Analytics beacon, injected by Cloudflare when it is enabled
    'https://static.cloudflareinsights.com',
    // Limited to one account: any GitHub user can publish a gist
    'https://gist.github.com/Giorgiosaud/',
  ],
  'style-src': [
    "'self'",
    // Shiki and Svelte write style attributes
    "'unsafe-inline'",
    'https://github.githubassets.com',
  ],
  'img-src': [
    "'self'",
    'data:',
    'blob:',
    'https://www.googletagmanager.com',
    'https://*.google-analytics.com',
    // Profile pictures from the GitHub login
    'https://avatars.githubusercontent.com',
    // Badges
    'https://academy.claude.com',
    'https://cc.sj-cdn.net',
    'https://developers.google.com',
    // Notes
    'https://cdn.modyo.cloud',
    'https://miro.medium.com',
  ],
  'connect-src': [
    "'self'",
    'https://www.googletagmanager.com',
    // GA4 also sends hits to regional subdomains (region1.google-analytics.com)
    'https://*.google-analytics.com',
    'https://analytics.google.com',
    'https://cloudflareinsights.com',
  ],
  'font-src': [
    "'self'",
  ],
  'worker-src': [
    "'self'",
  ],
  'frame-src': [
    'https://challenges.cloudflare.com',
  ],
  'form-action': [
    "'self'",
  ],
  ...reporting,
} as const satisfies CspPolicy

export function serializePolicy(policy: CspPolicy): string {
  return Object.entries(policy)
    .map(([directive, sources]) =>
      [
        directive,
        ...sources,
      ].join(' '),
    )
    .join('; ')
}

export const cspHeaders: Record<string, string> = {
  'Content-Security-Policy': serializePolicy(enforcedPolicy),
  'Content-Security-Policy-Report-Only': serializePolicy(candidatePolicy),
  'Reporting-Endpoints': `csp="${CSP_REPORT_PATH}"`,
}

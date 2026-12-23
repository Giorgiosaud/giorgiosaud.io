import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  candidatePolicy,
  cspHeaders,
  enforcedPolicy,
  serializePolicy,
} from '../../../src/config/csp'

const root = join(import.meta.dirname, '../../..')
const headerLines = readFileSync(join(root, 'public/_headers'), 'utf8').split(
  '\n',
)

describe('CSP headers', () => {
  it('serializes a policy as a header value', () => {
    expect(
      serializePolicy({ 'object-src': ["'none'"], 'img-src': ["'self'", 'data:'] }),
    ).toBe("object-src 'none'; img-src 'self' data:")
  })

  it.each(Object.entries(cspHeaders))(
    'public/_headers sends the same %s as the Worker',
    (name, value) => {
      expect(headerLines).toContain(`  ${name}: ${value}`)
    },
  )

  it('fits in the 2,000 characters Cloudflare allows per line', () => {
    for (const line of headerLines) {
      expect(line.length).toBeLessThanOrEqual(2000)
    }
  })

  it('only enforces directives that the site does not need', () => {
    expect(Object.keys(enforcedPolicy).sort()).toEqual([
      'base-uri',
      'frame-ancestors',
      'object-src',
      'report-to',
      'report-uri',
    ])
  })
})

/** Same matching the browser does for the source types used here */
function allows(sources: readonly string[], url: string): boolean {
  const { protocol, hostname, pathname } = new URL(url)
  return sources.some(source => {
    if (!source.startsWith('https://') || protocol !== 'https:') return false
    const [host, ...rest] = source.slice('https://'.length).split('/')
    const path = `/${rest.join('/')}`
    const hostMatches = host.startsWith('*.')
      ? hostname.endsWith(host.slice(1))
      : hostname === host
    const pathMatches =
      path === '/' ||
      (path.endsWith('/') ? pathname.startsWith(path) : pathname === path)
    return hostMatches && pathMatches
  })
}

const contentDir = join(root, 'src/content')
const content = readdirSync(contentDir, { recursive: true, encoding: 'utf8' })
  .filter(file => /\.mdx?$/.test(file) && !/(CLAUDE|GEMINI)\.md$/.test(file))
  .map(file => ({
    file,
    // Samples inside code blocks are text, the browser never loads them
    text: readFileSync(join(contentDir, file), 'utf8')
      .replace(/^(`{3,}|~{3,})[\s\S]*?^\1/gm, '')
      .replace(/`[^`\n]*`/g, ''),
  }))

function collect(pattern: RegExp) {
  return content.flatMap(({ file, text }) =>
    [...text.matchAll(pattern)].map(match => ({ file, url: match[1] })),
  )
}

describe('content origins are in the policy', () => {
  const images = [
    ...collect(/^imgSrc:\s*["']?(https?:\/\/[^\s"']+)/gm),
    ...collect(/!\[[^\]]*\]\((https?:\/\/[^\s)]+)/g),
    ...collect(/<img[^>]+src=["'](https?:\/\/[^"']+)/g),
  ]
  const scripts = collect(/<script[^>]+src=["'](https?:\/\/[^"']+)/g)

  it('finds external images and scripts to check', () => {
    expect(images.length).toBeGreaterThan(0)
    expect(scripts.length).toBeGreaterThan(0)
  })

  it('allows every external image', () => {
    const missing = images.filter(
      ({ url }) => !allows(candidatePolicy['img-src'], url),
    )
    expect(missing).toEqual([])
  })

  it('allows every external script', () => {
    const missing = scripts.filter(
      ({ url }) => !allows(candidatePolicy['script-src'], url),
    )
    expect(missing).toEqual([])
  })
})

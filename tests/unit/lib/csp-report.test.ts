import { describe, expect, it } from 'vitest'
import { parseCspReports } from '../../../src/lib/csp-report'

const body = {
  effectiveDirective: 'img-src',
  blockedURL: 'https://example.com/pixel.png?email=a@b.c',
  documentURL: 'https://giorgiosaud.io/notebook/note?token=secret#top',
  sourceFile: '',
  disposition: 'report',
}

describe('parseCspReports', () => {
  it('reads Reporting API batches and drops query strings', () => {
    expect(parseCspReports([{ type: 'csp-violation', body }])).toEqual([
      {
        directive: 'img-src',
        blocked: 'https://example.com/pixel.png',
        page: 'https://giorgiosaud.io/notebook/note',
        source: '',
        disposition: 'report',
      },
    ])
  })

  it('reads report-uri payloads', () => {
    const [violation] = parseCspReports({
      'csp-report': {
        'document-uri': 'https://giorgiosaud.io/',
        'violated-directive': 'script-src',
        'blocked-uri': 'inline',
        disposition: 'enforce',
      },
    })
    expect(violation).toMatchObject({
      directive: 'script-src',
      blocked: 'inline',
      disposition: 'enforce',
    })
  })

  it('ignores browser extensions and other report types', () => {
    expect(
      parseCspReports([
        {
          type: 'csp-violation',
          body: { ...body, blockedURL: 'chrome-extension://abc/inject.js' },
        },
        {
          type: 'csp-violation',
          body: { ...body, sourceFile: 'moz-extension' },
        },
        { type: 'deprecation', body },
      ]),
    ).toEqual([])
  })

  it('survives malformed payloads', () => {
    for (const payload of [null, 42, 'x', [], {}, [null], { 'csp-report': 1 }]) {
      expect(parseCspReports(payload)).toEqual([])
    }
  })

  it('caps the reports per request and the length of each field', () => {
    const violations = parseCspReports(
      Array.from({ length: 50 }, () => ({
        type: 'csp-violation',
        body: { ...body, blockedURL: `https://example.com/${'a'.repeat(5000)}` },
      })),
    )
    expect(violations).toHaveLength(10)
    expect(violations[0].blocked.length).toBeLessThanOrEqual(200)
  })
})

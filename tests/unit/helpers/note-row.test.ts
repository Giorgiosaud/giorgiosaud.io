import { describe, expect, it } from 'vitest'
import { renderNoteRow } from '../../../src/helpers/note-row'

const base = {
  id: 'webmcp',
  title: 'Giving My Notebook a <WebMCP> Interface',
  description: 'Two "read-only" tools',
  href: '/notebook/webmcp',
  publishDate: '2026-11-13T00:00:00.000Z',
  lastUpdate: undefined,
  collections: ['ai', 'common-issues'],
  selfHealing: 'wbmcpn',
}

describe('renderNoteRow', () => {
  it('links the whole row to the note and shows the short code', () => {
    const html = renderNoteRow(base, 'en')
    expect(html).toContain('href="/notebook/webmcp"')
    expect(html).toContain('/wbmcpn')
    expect(html).toContain('ai · common issues')
  })

  it('escapes title and description', () => {
    const html = renderNoteRow(base, 'en')
    expect(html).toContain('&lt;WebMCP&gt;')
    expect(html).toContain('&quot;read-only&quot;')
    expect(html).not.toContain('<WebMCP>')
  })

  it('labels updated notes in the page language', () => {
    const html = renderNoteRow({ ...base, lastUpdate: '2026-12-01T00:00:00.000Z' }, 'es')
    expect(html).toContain('Actualizado')
  })

  it('omits the code and tags when missing', () => {
    const html = renderNoteRow({ ...base, selfHealing: undefined, collections: [] }, 'en')
    expect(html).not.toContain('row-code')
    expect(html).not.toContain('row-tags')
  })
})

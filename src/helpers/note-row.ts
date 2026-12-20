/**
 * One notebook listing row as an HTML string. Shared by the server render of
 * page 1 (NotebookListing.astro) and the client search (notebook-search.ts),
 * so both produce the same markup. Pure: no DOM, no Astro.
 */
export interface NoteRowData {
  id: string
  title: string
  description: string | undefined
  href: string
  publishDate: string
  lastUpdate: string | undefined
  collections: string[]
  selfHealing: string | undefined
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const vtn = (prefix: string, id: string): string =>
  `${prefix}-${id.replace(/[^a-zA-Z0-9_-]/g, '-')}`

export function formatRowDate(iso: string, lang: 'en' | 'es'): string {
  return new Date(iso).toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function renderNoteRow(note: NoteRowData, lang: 'en' | 'es'): string {
  const title = escapeHtml(note.title)
  const description = escapeHtml(note.description ?? '')
  const href = escapeHtml(note.href)
  const dateIso = note.lastUpdate ?? note.publishDate
  const date = formatRowDate(dateIso, lang)
  const dateLabel = note.lastUpdate
    ? `${lang === 'es' ? 'Actualizado' : 'Updated'} ${date}`
    : date
  const code = note.selfHealing
    ? `<span class="row-code">/${escapeHtml(note.selfHealing)}</span>`
    : ''
  const tags = note.collections.length
    ? `<span class="row-tags">${escapeHtml(note.collections.map(c => c.replace(/-/g, ' ')).join(' · '))}</span>`
    : ''
  const desc = description ? `<p>${description}</p>` : ''

  return `<li class="note-row">
  <article aria-label="${title}" data-link="${href}">
    <a href="${href}" class="card-link">
      <div class="row-meta"><time datetime="${dateIso}">${dateLabel}</time>${code}</div>
      <div class="row-body">
        <h2 style="view-transition-name:${vtn('note-title', note.id)}">${title}</h2>
        ${desc}
        ${tags}
      </div>
    </a>
  </article>
</li>`
}

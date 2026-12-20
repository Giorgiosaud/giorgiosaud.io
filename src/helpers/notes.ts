import type { CollectionEntry } from 'astro:content'
import type { SupportedLanguages } from '@i18n/utils'

type Note = CollectionEntry<'notes' | 'notas'>

/** Canonical URL of a note in its language. */
export function noteHref(note: Note, lang: SupportedLanguages): string {
  return lang === 'es' ? `/es/cuaderno/${note.id}` : `/notebook/${note.id}`
}

/** Short date for metadata lines ("Nov 13, 2026" / "13 nov 2026"). */
export function formatNoteDate(date: Date, lang: SupportedLanguages): string {
  return date.toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

/** Collection slugs of a note, without the legacy date prefix. */
export function noteCollectionSlugs(note: Note): string[] {
  return (note.data.collections ?? []).map(c => {
    const id =
      typeof c === 'string'
        ? c
        : ((
            c as {
              id?: string
            }
          ).id ?? '')
    return id.replace(/^\d{4}-\d{2}-\d{2}-/, '')
  })
}

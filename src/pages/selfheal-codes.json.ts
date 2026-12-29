import { getPublishedNotes } from '@helpers/collections'
import type { APIRoute } from 'astro'

export const prerender = true

type Entry = {
  /** Note title in that language */
  title: string
  /** Same id the note page uses in view-transition-name:note-title-<vt> */
  vt: string
}

/**
 * Every published selfHealing code with its title and transition id in each
 * language, for the "type a code anywhere" shortcut
 * (src/global/scripts/selfheal-keys.ts).
 */
export const GET: APIRoute = async () => {
  const codes: Record<
    string,
    {
      en?: Entry
      es?: Entry
    }
  > = {}
  for (const lang of [
    'en',
    'es',
  ] as const) {
    for (const note of await getPublishedNotes(lang)) {
      const code = note.data.selfHealing
      if (!code) continue
      codes[code] = {
        ...codes[code],
        [lang]: {
          title: note.data.title,
          vt: note.id.replace(/[^a-zA-Z0-9_-]/g, '-'),
        },
      }
    }
  }
  return new Response(JSON.stringify(codes), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  })
}

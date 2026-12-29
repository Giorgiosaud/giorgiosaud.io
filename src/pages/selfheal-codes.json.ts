import { getPublishedNotes } from '@helpers/collections'
import type { APIRoute } from 'astro'

export const prerender = true

/**
 * Every published selfHealing code with its title in each language, for the
 * "type a code anywhere" shortcut (src/global/scripts/selfheal-keys.ts).
 */
export const GET: APIRoute = async () => {
  const codes: Record<
    string,
    {
      en?: string
      es?: string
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
        [lang]: note.data.title,
      }
    }
  }
  return new Response(JSON.stringify(codes), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  })
}

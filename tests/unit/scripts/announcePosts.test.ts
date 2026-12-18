import { describe, expect, it, vi } from 'vitest'
import {
  checkLive,
  parseCodes,
  selectPosts,
} from '../../../scripts/announcePosts'
import { broadcastNewPost, type PostMeta } from '../../../scripts/notifyNewPosts'

const SITE = 'https://www.giorgiosaud.io'

const post = (slug: string, lang = 'en'): PostMeta => ({
  slug,
  title: `${slug} ${lang}`,
})

describe('parseCodes', () => {
  it('splits on commas and spaces, dropping blanks and repeats', () => {
    expect(parseCodes(' nd26nd, bttrth  nd26nd,,pgrdng ')).toEqual([
      'nd26nd',
      'bttrth',
      'pgrdng',
    ])
  })

  it('returns nothing for an empty input', () => {
    expect(parseCodes('  , ')).toEqual([])
  })
})

describe('selectPosts', () => {
  it('pairs EN and ES in the order requested and explains the rest', () => {
    const selections = selectPosts(
      ['bbb', 'enonly', 'typo', 'aaa'],
      [post('aaa'), post('bbb'), post('enonly')],
      [post('aaa', 'es'), post('bbb', 'es')],
    )
    expect(selections).toEqual([
      { action: 'announce', en: post('bbb'), es: post('bbb', 'es') },
      { action: 'skip', slug: 'enonly', reason: 'missing ES version' },
      { action: 'skip', slug: 'typo', reason: 'no published note with this code' },
      { action: 'announce', en: post('aaa'), es: post('aaa', 'es') },
    ])
  })
})

describe('checkLive', () => {
  const fetchByPath = (statuses: Record<string, number | Error>) =>
    vi.fn(async (url: string | URL | Request) => {
      const status = statuses[new URL(String(url)).pathname]
      if (status instanceof Error) throw status
      return new Response(null, { status: status ?? 404 })
    }) as unknown as typeof fetch

  it('passes when both language pages answer 200', async () => {
    const fetchImpl = fetchByPath({
      '/notebook/aaa/': 200,
      '/es/cuaderno/aaa/': 200,
    })
    expect(await checkLive(SITE, 'aaa', fetchImpl)).toBeNull()
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })

  it('reports the first page that is not live', async () => {
    const fetchImpl = fetchByPath({ '/notebook/aaa/': 200 })
    expect(await checkLive(SITE, 'aaa', fetchImpl)).toBe(
      '/es/cuaderno/aaa/ returned HTTP 404',
    )
  })

  it('reports network errors', async () => {
    const fetchImpl = fetchByPath({ '/notebook/aaa/': new Error('ECONNRESET') })
    expect(await checkLive(SITE, 'aaa', fetchImpl)).toBe(
      '/notebook/aaa/ check failed: ECONNRESET',
    )
  })
})

describe('broadcastNewPost', () => {
  it('posts the EN/ES pair with the secret and returns the count', async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json({ success: true, result: { sent: 7, failed: 0 } }),
    ) as unknown as typeof fetch
    const result = await broadcastNewPost(
      SITE,
      'shh',
      { slug: 'aaa', title: 'A', excerpt: 'a' },
      { slug: 'aaa', title: 'A es', excerpt: 'a es' },
      fetchImpl,
    )
    expect(result).toEqual({ ok: true, sent: 7 })
    expect(fetchImpl).toHaveBeenCalledWith(`${SITE}/api/push/broadcast.json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-notify-secret': 'shh' },
      body: JSON.stringify({
        type: 'new-post',
        postSlug: 'aaa',
        postTitle: 'A',
        postExcerpt: 'a',
        postSlugEs: 'aaa',
        postTitleEs: 'A es',
        postExcerptEs: 'a es',
      }),
    })
  })

  it('returns the status and body when the endpoint refuses', async () => {
    const fetchImpl = vi.fn(
      async () => new Response('Push notifications not configured', { status: 503 }),
    ) as unknown as typeof fetch
    expect(await broadcastNewPost(SITE, 'shh', post('aaa'), post('aaa', 'es'), fetchImpl)).toEqual({
      ok: false,
      status: 503,
      error: 'Push notifications not configured',
    })
  })
})

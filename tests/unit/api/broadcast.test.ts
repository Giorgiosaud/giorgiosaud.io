import { beforeEach, describe, expect, it, vi } from 'vitest'

const env = vi.hoisted(() => ({
  NOTIFY_SECRET: 'notify-secret' as string | undefined,
}))

vi.mock('astro:env/server', () => ({
  get NOTIFY_SECRET() {
    return env.NOTIFY_SECRET
  },
}))

vi.mock('@lib/push-notifications', () => ({
  broadcastNotification: vi.fn().mockResolvedValue({ sent: 1, failed: 0 }),
  isPushConfigured: () => true,
  sendNewPostNotification: vi.fn().mockResolvedValue({ sent: 2, failed: 0 }),
}))

import { POST } from '../../../src/pages/api/push/broadcast.json'

type Context = Parameters<typeof POST>[0]

function call(headers: Record<string, string> = {}, user: unknown = null) {
  const request = new Request('https://example.test/api/push/broadcast.json', {
    method: 'POST',
    headers,
    body: JSON.stringify({ type: 'custom', title: 'Hi', body: 'There' }),
  })
  return POST({ request, locals: { user } } as unknown as Context) as Promise<Response>
}

describe('POST /api/push/broadcast.json', () => {
  beforeEach(() => {
    env.NOTIFY_SECRET = 'notify-secret'
    vi.stubEnv('BETTER_AUTH_SECRET', 'auth-secret')
  })

  it('accepts a server call with NOTIFY_SECRET', async () => {
    expect((await call({ 'x-notify-secret': 'notify-secret' })).status).toBe(200)
  })

  it('rejects any other secret, including the auth one', async () => {
    expect((await call({ 'x-notify-secret': 'nope' })).status).toBe(401)
    expect((await call({ 'x-notify-secret': 'auth-secret' })).status).toBe(401)
  })

  it('rejects server calls when NOTIFY_SECRET is not configured', async () => {
    env.NOTIFY_SECRET = undefined
    expect((await call()).status).toBe(401)
    expect((await call({ 'x-notify-secret': '' })).status).toBe(401)
    expect((await call({ 'x-notify-secret': 'undefined' })).status).toBe(401)
  })

  it('still lets an admin session through, and only an admin', async () => {
    expect((await call({}, { role: 'admin' })).status).toBe(200)
    expect((await call({}, { role: 'user' })).status).toBe(403)
  })
})

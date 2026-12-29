import type { Quote, Result, Stock } from '../connector/index'
import { createSessionCookie, readSession } from './session'

/**
 * The public door, on giorgiosaud.io/api/poc/*. It decides who gets in and
 * never sees the API credential.
 */
interface Env {
  CONNECTOR: {
    stock(sku: string): Promise<Result<Stock>>
    quote(sku: string, quantity: number): Promise<Result<Quote>>
  }
  SESSION_STARTS: RateLimit
  SESSION_CALLS: RateLimit
  SITE_HOSTNAME: string
  SITEVERIFY_URL: string
  TURNSTILE_SECRET_KEY?: string
  SESSION_KEY?: string
}

const STATUS = {
  invalid: 400,
  not_found: 404,
  unavailable: 502,
}

const reply = (
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
) =>
  Response.json(body, {
    status,
    headers: {
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...headers,
    },
  })
const deny = (error: string, status: number) =>
  reply(
    {
      error,
    },
    status,
  )

/** Stops other sites from using a visitor's cookie. It stops nobody with curl. */
function isSameOrigin(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site')
  if (site) return site === 'same-origin'
  return request.headers.get('origin') === new URL(request.url).origin
}

async function passedTurnstile(
  token: unknown,
  action: string,
  secret: string,
  env: Env,
): Promise<boolean> {
  if (typeof token !== 'string' || !token || token.length > 2048) return false
  try {
    const response = await fetch(env.SITEVERIFY_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        secret,
        response: token,
      }),
      signal: AbortSignal.timeout(5_000),
    })
    const result = (await response.json()) as {
      success?: boolean
      hostname?: string
      action?: string
    }
    // A token solved on another site, or for another action, is not for us
    return (
      result.success === true &&
      result.hostname === env.SITE_HOSTNAME &&
      result.action === action
    )
  } catch {
    return false
  }
}

const readJson = async (request: Request): Promise<Record<string, unknown>> => {
  try {
    const body = await request.json()
    return body && typeof body === 'object'
      ? (body as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

const send = (result: Result<Stock | Quote>) =>
  result.ok ? reply(result.data) : deny(result.reason, STATUS[result.reason])

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { TURNSTILE_SECRET_KEY, SESSION_KEY } = env
    if (!TURNSTILE_SECRET_KEY || !SESSION_KEY)
      return deny('not_configured', 503)

    const path = new URL(request.url).pathname.replace('/api/poc', '')
    const route = `${request.method} ${path}`

    if (route === 'POST /session') {
      if (!isSameOrigin(request)) return deny('cross_site', 403)
      const { success } = await env.SESSION_STARTS.limit({
        key: request.headers.get('cf-connecting-ip') ?? 'unknown',
      })
      if (!success) return deny('slow_down', 429)

      const { token } = await readJson(request)
      if (
        !(await passedTurnstile(token, 'poc-session', TURNSTILE_SECRET_KEY, env))
      )
        return deny('challenge_failed', 403)
      return reply(
        {
          ok: true,
        },
        200,
        {
          'set-cookie': await createSessionCookie(SESSION_KEY),
        },
      )
    }

    const session = await readSession(request, SESSION_KEY)
    if (!session) return deny('no_session', 401)
    if (!isSameOrigin(request)) return deny('cross_site', 403)
    const { success } = await env.SESSION_CALLS.limit({
      key: session,
    })
    if (!success) return deny('slow_down', 429)

    // Cheap read: the cookie is enough
    if (request.method === 'GET' && path.startsWith('/stock/'))
      return send(await env.CONNECTOR.stock(path.slice('/stock/'.length)))

    // Expensive operation: cookie plus a Turnstile token for this one request
    if (route === 'POST /quote') {
      const { token, sku, quantity } = await readJson(request)
      if (!(await passedTurnstile(token, 'poc-quote', TURNSTILE_SECRET_KEY, env)))
        return deny('challenge_failed', 403)
      return send(await env.CONNECTOR.quote(String(sku), Number(quantity)))
    }

    return deny('not_found', 404)
  },
}

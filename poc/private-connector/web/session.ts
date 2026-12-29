/**
 * Anonymous session: a short signed cookie that says "someone solved Turnstile
 * on this site a moment ago". It does not say who, so it only opens data that
 * could be public anyway.
 */
const COOKIE = '__Host-poc'
const TTL_SECONDS = 600
const encoder = new TextEncoder()

const toHex = (buffer: ArrayBuffer) =>
  Array.from(new Uint8Array(buffer), byte =>
    byte.toString(16).padStart(2, '0'),
  ).join('')

const fromHex = (hex: string) =>
  Uint8Array.from(hex.match(/../g) ?? [], pair => Number.parseInt(pair, 16))

const importKey = (secret: string) =>
  crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    {
      name: 'HMAC',
      hash: 'SHA-256',
    },
    false,
    [
      'sign',
      'verify',
    ],
  )

export async function createSessionCookie(
  secret: string,
  now = Date.now(),
): Promise<string> {
  const payload = `${crypto.randomUUID()}.${Math.floor(now / 1000) + TTL_SECONDS}`
  const signature = await crypto.subtle.sign(
    'HMAC',
    await importKey(secret),
    encoder.encode(payload),
  )
  return `${COOKIE}=${payload}.${toHex(signature)}; Path=/; Max-Age=${TTL_SECONDS}; HttpOnly; Secure; SameSite=Strict`
}

/** The session id, or null when the cookie is missing, forged or expired */
export async function readSession(
  request: Request,
  secret: string,
  now = Date.now(),
): Promise<string | null> {
  const value = (request.headers.get('cookie') ?? '')
    .split(/;\s*/)
    .find(cookie => cookie.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1)
  const [id, expires, signature] = value?.split('.') ?? []
  if (!id || !/^\d+$/.test(expires ?? '') || !/^[0-9a-f]{64}$/.test(signature ?? ''))
    return null

  const valid = await crypto.subtle.verify(
    'HMAC',
    await importKey(secret),
    fromHex(signature),
    encoder.encode(`${id}.${expires}`),
  )
  return valid && Number(expires) * 1000 > now ? id : null
}

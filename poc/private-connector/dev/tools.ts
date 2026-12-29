import { WorkerEntrypoint } from 'cloudflare:workers'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'

/**
 * Local stand-ins, never deployed: the OIDC issuer (Cloudflare has no offline
 * signer), Turnstile's siteverify, and an API that misbehaves on purpose.
 */
interface Env {
  API: Fetcher
}

const ISSUER = 'http://localhost:8790'
const AUDIENCE = 'https://poc-api.giorgiosaud.io'
const SUBJECT = 'worker:local-connector'

type Claims = {
  iss?: string
  aud?: string
  sub?: string
  execution?: string
  /** Seconds from now */
  expiresIn?: number
  /** Sign with a key that is not in the JWKS */
  wrongKey?: boolean
}

const createKey = () =>
  generateKeyPair('ES256', {
    extractable: true,
  })
let issuerKey: ReturnType<typeof createKey> | undefined
const getKey = () => {
  issuerKey ??= createKey()
  return issuerKey
}

async function sign(claims: Claims = {}): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const { privateKey } = await (claims.wrongKey ? createKey() : getKey())
  return new SignJWT({
    execution: claims.execution ?? 'deployed',
  })
    .setProtectedHeader({
      alg: 'ES256',
      kid: 'local',
      typ: 'JWT',
    })
    .setIssuer(claims.iss ?? ISSUER)
    .setSubject(claims.sub ?? SUBJECT)
    .setAudience(claims.aud ?? AUDIENCE)
    .setIssuedAt(now)
    .setNotBefore(now - 600)
    .setExpirationTime(now + (claims.expiresIn ?? 300))
    .setJti(crypto.randomUUID())
    .sign(privateKey)
}

/** Same shape as the `oidc_tokens` binding */
export class OidcSigner extends WorkerEntrypoint {
  getToken() {
    return sign()
  }
}

/** Forwards to the real fake API, except for the SKUs that try to leak the token */
export class ApiProxy extends WorkerEntrypoint<Env> {
  async fetch(request: Request) {
    const sku = new URL(request.url).pathname.split('/')[2]
    const authorization = request.headers.get('authorization')
    if (sku === 'ECHO-01')
      return Response.json(
        {
          error: `bad header: ${authorization}`,
        },
        {
          status: 500,
        },
      )
    if (sku === 'ECHO-02')
      return Response.json(
        {
          available: 1,
          debug: authorization,
        },
        {
          headers: {
            'x-debug': String(authorization),
          },
        },
      )
    if (sku === 'MOVED-01')
      return Response.redirect('https://elsewhere.example/', 302)
    return this.env.API.fetch(request)
  }
}

const usedTokens = new Set<string>()

export default {
  async fetch(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url)

    if (pathname === '/.well-known/jwks.json') {
      const { publicKey } = await getKey()
      return Response.json({
        keys: [
          {
            ...(await exportJWK(publicKey)),
            alg: 'ES256',
            kid: 'local',
            use: 'sig',
          },
        ],
      })
    }

    if (pathname === '/sign') return new Response(await sign(await request.json()))

    // Test tokens look like "<hostname>|<action>|<anything unique>"
    if (pathname === '/siteverify') {
      const { response } = (await request.json()) as {
        response: string
      }
      const [hostname, action, id] = response.split('|')
      if (!id || usedTokens.has(response))
        return Response.json({
          success: false,
          'error-codes': [
            'timeout-or-duplicate',
          ],
        })
      usedTokens.add(response)
      return Response.json({
        success: true,
        hostname,
        action,
      })
    }

    return new Response(null, {
      status: 404,
    })
  },
}

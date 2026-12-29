import { createRemoteJWKSet, errors, jwtVerify } from 'jose'

/**
 * The fake API. Every number here is made up.
 *
 * It has no public URL in production, and it still checks the token on every
 * request: the network hides it, the signature is what protects it.
 */
interface Env {
  /** https://oidc.cloudflare.com/accounts/<ACCOUNT_ID> */
  ISSUER: string
  AUDIENCE: string
  /** worker:<WORKER_ID> of the connector. Empty until the first deploy: nobody gets in */
  CONNECTOR_SUBJECT: string
}

const STOCK: Record<
  string,
  {
    available: number
    price: number
  }
> = {
  'CAFE-01': {
    available: 12,
    price: 9,
  },
  'LIBRO-02': {
    available: 3,
    price: 25,
  },
  'TAZA-03': {
    available: 0,
    price: 14,
  },
}

let keys: ReturnType<typeof createRemoteJWKSet> | undefined

async function authorize(request: Request, env: Env): Promise<200 | 401 | 403> {
  const [scheme, token] = (request.headers.get('authorization') ?? '').split(
    ' ',
  )
  if (scheme !== 'Bearer' || !token || !env.ISSUER || !env.CONNECTOR_SUBJECT)
    return 401

  keys ??= createRemoteJWKSet(new URL(`${env.ISSUER}/.well-known/jwks.json`))
  try {
    const { payload } = await jwtVerify(token, keys, {
      algorithms: [
        'ES256',
      ],
      issuer: env.ISSUER,
      audience: env.AUDIENCE,
      // Exact match: a prefix would also accept worker:<ID>:preview:<PREVIEW_ID>
      subject: env.CONNECTOR_SUBJECT,
      requiredClaims: [
        'exp',
      ],
    })
    return payload.execution === 'deployed' ? 200 : 403
  } catch (error) {
    // The code says why (ERR_JWT_EXPIRED...). The token never goes to the log.
    console.warn(
      '[api] rejected',
      error instanceof errors.JOSEError ? error.code : 'unknown',
    )
    return 401
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const status = await authorize(request, env)
    if (status !== 200)
      return Response.json(
        {
          error: 'unauthorized',
        },
        {
          status,
        },
      )

    const url = new URL(request.url)
    const [, resource, sku] = url.pathname.split('/')
    const item = Object.hasOwn(STOCK, sku ?? '') ? STOCK[sku] : undefined
    if (!item || (resource !== 'stock' && resource !== 'quote'))
      return Response.json(
        {
          error: 'not_found',
        },
        {
          status: 404,
        },
      )

    return Response.json(
      resource === 'stock'
        ? {
            available: item.available,
          }
        : {
            total: item.price * Number(url.searchParams.get('quantity')),
          },
    )
  },
}

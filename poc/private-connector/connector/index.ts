import { WorkerEntrypoint } from 'cloudflare:workers'

/**
 * The only Worker that touches the credential. It has no route and no
 * workers.dev URL, so it can only be called through a service binding.
 *
 * Callers get closed operations, never the token, the binding or a raw
 * upstream response.
 */
interface Env {
  /** `oidc_tokens` binding in production, a local signer with the same method in dev */
  API_TOKEN: {
    getToken(): Promise<string>
  }
  /** Anything with fetch(): a service binding here, plain fetch for an external API */
  API: Fetcher
}

export type Result<T> =
  | {
      ok: true
      data: T
    }
  | {
      ok: false
      reason: 'invalid' | 'not_found' | 'unavailable'
    }

export type Stock = {
  sku: string
  available: number
}
export type Quote = {
  sku: string
  quantity: number
  total: number
}

const SKU = /^[A-Z]{2,8}-\d{2}$/
const API_ORIGIN = 'https://api.internal'

export class Inventory extends WorkerEntrypoint<Env> {
  async stock(sku: string): Promise<Result<Stock>> {
    if (!SKU.test(sku))
      return {
        ok: false,
        reason: 'invalid',
      }

    return this.#call(`/stock/${sku}`, body =>
      typeof body.available === 'number'
        ? {
            sku,
            available: body.available,
          }
        : null,
    )
  }

  async quote(sku: string, quantity: number): Promise<Result<Quote>> {
    if (
      !SKU.test(sku) ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 10
    )
      return {
        ok: false,
        reason: 'invalid',
      }

    return this.#call(`/quote/${sku}?quantity=${quantity}`, body =>
      typeof body.total === 'number'
        ? {
            sku,
            quantity,
            total: body.total,
          }
        : null,
    )
  }

  async #call<T>(
    path: string,
    pick: (body: Record<string, unknown>) => T | null,
  ): Promise<Result<T>> {
    try {
      const token = await this.env.API_TOKEN.getToken()
      const response = await this.env.API.fetch(`${API_ORIGIN}${path}`, {
        headers: {
          authorization: `Bearer ${token}`,
        },
        // Through a binding a redirect cannot leave it. With plain fetch() and an
        // external API it can, and this keeps the token from following it.
        redirect: 'manual',
        signal: AbortSignal.timeout(5_000),
      })
      if (response.status === 404)
        return {
          ok: false,
          reason: 'not_found',
        }

      // Copy the fields we know. The upstream body never goes through as is.
      const data = response.ok ? pick(await response.json()) : null
      if (data)
        return {
          ok: true,
          data,
        }

      // Status only: an error body can echo the request, token included
      console.error('[connector] upstream', response.status)
    } catch (error) {
      console.error(
        '[connector] failed',
        error instanceof Error ? error.name : 'unknown',
      )
    }
    return {
      ok: false,
      reason: 'unavailable',
    }
  }
}

// Nothing answers over HTTP, not even if someone adds a route by mistake
export default {
  fetch: () =>
    new Response(null, {
      status: 404,
    }),
}

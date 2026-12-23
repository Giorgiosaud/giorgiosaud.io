import { parseCspReports } from '@lib/csp-report'
import type { APIRoute } from 'astro'

export const prerender = false

const MAX_BODY = 32_768

// Receives the CSP reports sent by browsers and writes them to the Worker logs.
// Always answers 204: the browser ignores the response
export const POST: APIRoute = async ({ request }) => {
  const done = new Response(null, {
    status: 204,
  })

  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) return done

  try {
    const body = await request.text()
    if (body.length > MAX_BODY) return done
    for (const violation of parseCspReports(JSON.parse(body))) {
      console.warn(
        JSON.stringify({
          message: 'csp-violation',
          ...violation,
        }),
      )
    }
  } catch {
    // Malformed report, nothing to log
  }
  return done
}

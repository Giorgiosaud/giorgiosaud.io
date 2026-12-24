/**
 * Normalizes the two formats browsers use to report CSP violations:
 * - Reporting API (`report-to`): an array of `{ type: 'csp-violation', body }`
 * - `report-uri`: a single `{ 'csp-report': { ... } }` with dashed keys
 */
export interface CspViolation {
  directive: string
  blocked: string
  page: string
  source: string
  disposition: string
}

// One page load can queue many reports; a handful is enough to spot a missing origin
const MAX_REPORTS = 10
const MAX_LENGTH = 200

const EXTENSION = /^(chrome|moz|safari|safari-web|ms-browser)-extension\b/

// Anyone can post here, so only short strings without query or fragment get to the logs
function clean(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value.split(/[?#]/)[0].slice(0, MAX_LENGTH)
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toViolation(entry: unknown): CspViolation | null {
  if (!isObject(entry)) return null

  if (entry.type === 'csp-violation' && isObject(entry.body)) {
    const { body } = entry
    return {
      directive: clean(body.effectiveDirective),
      blocked: clean(body.blockedURL),
      page: clean(body.documentURL),
      source: clean(body.sourceFile),
      disposition: clean(body.disposition),
    }
  }

  const legacy = entry['csp-report']
  if (isObject(legacy)) {
    return {
      directive: clean(
        legacy['effective-directive'] ?? legacy['violated-directive'],
      ),
      blocked: clean(legacy['blocked-uri']),
      page: clean(legacy['document-uri']),
      source: clean(legacy['source-file']),
      disposition: clean(legacy.disposition),
    }
  }

  return null
}

export function parseCspReports(payload: unknown): CspViolation[] {
  const entries = Array.isArray(payload)
    ? payload
    : [
        payload,
      ]
  return (
    entries
      .slice(0, MAX_REPORTS)
      .map(toViolation)
      .filter(violation => violation !== null)
      .filter(violation => violation.directive !== '')
      // Browser extensions inject their own scripts and styles: not ours to fix
      .filter(
        ({ blocked, source }) =>
          !EXTENSION.test(blocked) && !EXTENSION.test(source),
      )
  )
}

// Boots the three Workers with `wrangler dev` plus the local stand-ins, and
// attacks them. Run it with `bun run test:poc` (Node 22.18+).
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, it } from 'node:test'
import { createSessionCookie, readSession } from '../web/session.ts'

const root = join(import.meta.dirname, '..')
const wrangler = join(root, '../../node_modules/.bin/wrangler')
const TOOLS = 'http://localhost:8790'
const API = 'http://localhost:8789'
const WEB = 'http://localhost:8787'
const JWT = /eyJ[\w-]+\.[\w-]+\.[\w-]+/
const SECRETS = ['local-turnstile-secret', 'local-session-key']

// Fresh state on every run, or the rate limits of the last one still count
const state = mkdtempSync(join(tmpdir(), 'poc-'))
const processes = []
let logs = ''

async function start(port, ...configs) {
  const args = ['dev', '--port', String(port), '--inspector-port', '0', '--persist-to', join(state, String(port))]
  for (const config of configs) args.push('-c', join(root, 'dev', config))
  const child = spawn(wrangler, args, {
    cwd: root,
    detached: true,
    env: { ...process.env, CI: '1', HTTPS_PROXY: '', https_proxy: '', HTTP_PROXY: '', http_proxy: '' },
  })
  processes.push(child)
  await new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`wrangler dev on ${port} did not start\n${logs}`)),
      60_000,
    )
    const read = chunk => {
      logs += chunk
      if (String(chunk).includes('Ready on')) {
        clearTimeout(timer)
        resolve()
      }
    }
    child.stdout.on('data', read)
    child.stderr.on('data', read)
  })
}

const turnstile = (action, hostname = 'localhost') =>
  `${hostname}|${action}|${crypto.randomUUID()}`

const sameOrigin = { origin: WEB, 'sec-fetch-site': 'same-origin' }

function call(path, { method = 'GET', body, headers = {} } = {}) {
  return fetch(`${WEB}/api/poc${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: body && JSON.stringify(body),
  })
}

async function openSession() {
  const response = await call('/session', {
    method: 'POST',
    headers: sameOrigin,
    body: { token: turnstile('poc-session') },
  })
  assert.equal(response.status, 200)
  return response.headers.get('set-cookie').split(';')[0]
}

const quote = (cookie, token, headers = sameOrigin) =>
  call('/quote', {
    method: 'POST',
    headers: { ...headers, cookie },
    body: { sku: 'CAFE-01', quantity: 2, token },
  })

async function everything(response) {
  return JSON.stringify([...response.headers]) + (await response.text())
}

before(async () => {
  await start(8790, 'tools.jsonc')
  await start(8789, 'api.jsonc')
  await start(8787, 'web.jsonc', 'connector.jsonc')
}, { timeout: 200_000 })

after(() => {
  for (const child of processes) process.kill(-child.pid, 'SIGTERM')
  rmSync(state, { recursive: true, force: true })
})

describe('the visitor', () => {
  it('gets the result with a session', async () => {
    const cookie = await openSession()
    const stock = await call('/stock/CAFE-01', { headers: { ...sameOrigin, cookie } })
    assert.deepEqual(await stock.json(), { sku: 'CAFE-01', available: 12 })

    const quoted = await quote(cookie, turnstile('poc-quote'))
    assert.deepEqual(await quoted.json(), { sku: 'CAFE-01', quantity: 2, total: 18 })
  })

  it('gets a cookie that scripts cannot read and other sites cannot send', async () => {
    const response = await call('/session', {
      method: 'POST',
      headers: sameOrigin,
      body: { token: turnstile('poc-session') },
    })
    const cookie = response.headers.get('set-cookie')
    assert.match(cookie, /^__Host-poc=.*; Path=\/; Max-Age=600; HttpOnly; Secure; SameSite=Strict$/)
  })
})

describe('calling the site from somewhere else', () => {
  it('rejects a request with no session, even with a forged Origin', async () => {
    assert.equal((await call('/stock/CAFE-01')).status, 401)
    assert.equal((await call('/stock/CAFE-01', { headers: sameOrigin })).status, 401)
  })

  it('rejects another site using the cookie of a visitor', async () => {
    const cookie = await openSession()
    for (const headers of [
      { origin: 'https://evil.example', 'sec-fetch-site': 'cross-site' },
      { origin: 'https://evil.example' },
      {},
    ]) {
      const response = await call('/stock/CAFE-01', { headers: { ...headers, cookie } })
      assert.equal(response.status, 403)
    }
  })

  it('rejects a session without a valid Turnstile token', async () => {
    for (const token of [
      undefined,
      'made-up',
      turnstile('poc-session', 'evil.example'),
      turnstile('poc-quote'),
    ]) {
      const response = await call('/session', { method: 'POST', headers: sameOrigin, body: { token } })
      assert.equal(response.status, 403)
      assert.equal(response.headers.get('set-cookie'), null)
    }
  })

  it('rejects a forged or extended cookie', async () => {
    const [id, expires, signature] = (await openSession()).split('=')[1].split('.')
    for (const value of [
      `${id}.${Number(expires) + 3600}.${signature}`,
      `${crypto.randomUUID()}.${expires}.${signature}`,
      `${id}.${expires}.${'0'.repeat(64)}`,
      `${id}.${expires}`,
    ]) {
      const response = await call('/stock/CAFE-01', {
        headers: { ...sameOrigin, cookie: `__Host-poc=${value}` },
      })
      assert.equal(response.status, 401)
    }
  })
})

describe('the session cookie', () => {
  it('stops working after ten minutes', async () => {
    const now = Date.now()
    const cookie = (await createSessionCookie('key', now)).split(';')[0]
    const request = new Request(WEB, { headers: { cookie } })
    assert.ok(await readSession(request, 'key', now + 599_000))
    assert.equal(await readSession(request, 'key', now + 601_000), null)
    assert.equal(await readSession(request, 'another key', now), null)
  })
})

describe('the request copied to Postman', () => {
  it('works with the copied cookie: that one belongs to its owner', async () => {
    const cookie = await openSession()
    const response = await call('/stock/CAFE-01', { headers: { ...sameOrigin, cookie } })
    assert.equal(response.status, 200)
  })

  it('fails when the operation asks for a one-time token that was already used', async () => {
    const cookie = await openSession()
    const token = turnstile('poc-quote')
    assert.equal((await quote(cookie, token)).status, 200)
    const replay = await quote(cookie, token)
    assert.equal(replay.status, 403)
    assert.deepEqual(await replay.json(), { error: 'challenge_failed' })
  })

  it('runs out of calls', async () => {
    const cookie = await openSession()
    const statuses = []
    for (let i = 0; i < 35; i++)
      statuses.push((await call('/stock/CAFE-01', { headers: { ...sameOrigin, cookie } })).status)
    assert.equal(statuses[0], 200)
    assert.equal(statuses.at(-1), 429)
  })
})

describe('calling the API directly', () => {
  const callApi = async claims => {
    const token = await (
      await fetch(`${TOOLS}/sign`, { method: 'POST', body: JSON.stringify(claims) })
    ).text()
    return fetch(`${API}/stock/CAFE-01`, { headers: { authorization: `Bearer ${token}` } })
  }

  it('accepts only the token of the connector', async () => {
    assert.equal((await callApi({})).status, 200)
  })

  it('rejects no token at all', async () => {
    assert.equal((await fetch(`${API}/stock/CAFE-01`)).status, 401)
  })

  for (const [name, claims, status] of [
    ['an expired token', { expiresIn: -10 }, 401],
    ['a token for another audience', { aud: 'https://other-api.example' }, 401],
    ['a token from another issuer', { iss: 'https://evil.example' }, 401],
    ['a token from another Worker', { sub: 'worker:other' }, 401],
    ['a preview, whose subject only shares the prefix', { sub: 'worker:local-connector:preview:1' }, 401],
    ['a token that was not issued by a deployed Worker', { execution: 'preview' }, 403],
    ['a token signed with another key', { wrongKey: true }, 401],
  ])
    it(`rejects ${name}`, async () => {
      assert.equal((await callApi(claims)).status, status)
    })

  it('rejects an unsigned token', async () => {
    const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url')
    const now = Math.floor(Date.now() / 1000)
    const token = `${encode({ alg: 'none' })}.${encode({
      iss: TOOLS,
      aud: 'https://poc-api.giorgiosaud.io',
      sub: 'worker:local-connector',
      execution: 'deployed',
      exp: now + 300,
    })}.`
    const response = await fetch(`${API}/stock/CAFE-01`, {
      headers: { authorization: `Bearer ${token}` },
    })
    assert.equal(response.status, 401)
  })
})

describe('the token', () => {
  for (const [sku, trick, status] of [
    ['ECHO-01', 'an error that repeats the header', 502],
    ['ECHO-02', 'an extra field and an extra header', 200],
    ['MOVED-01', 'a redirect', 502],
  ])
    it(`does not come out through ${trick}`, async () => {
      const cookie = await openSession()
      const response = await call(`/stock/${sku}`, { headers: { ...sameOrigin, cookie } })
      assert.equal(response.status, status)
      const seen = await everything(response)
      assert.doesNotMatch(seen, JWT)
      assert.doesNotMatch(seen, /debug/)
    })

  it('is not in the logs, and neither are the secrets of the site', () => {
    assert.match(logs, /\[connector\] upstream 500/)
    assert.doesNotMatch(logs, JWT)
    // wrangler hides the values of secrets, but prints plain vars at startup
    const requests = logs.split('\n').filter(line => !line.includes('env.')).join('\n')
    for (const secret of SECRETS) assert.ok(!requests.includes(secret))
  })
})

describe('the config that gets deployed', () => {
  const read = name =>
    JSON.parse(
      readFileSync(join(root, name, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, ''),
    )

  for (const name of ['connector', 'api'])
    it(`keeps ${name} without a public URL`, () => {
      const config = read(name)
      assert.equal(config.workers_dev, false)
      assert.equal(config.preview_urls, false)
      assert.ok(!config.route && !config.routes)
    })

  it('gives the token binding to the connector only', () => {
    assert.ok(read('connector').oidc_tokens)
    for (const name of ['web', 'api']) assert.equal(read(name).oidc_tokens, undefined)
  })
})

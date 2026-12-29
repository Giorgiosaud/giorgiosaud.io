/**
 * Detect newly published posts and broadcast push notifications.
 *
 * A post is announced at most once. Candidates are EN posts with an ES counterpart
 * (same selfHealing code) that are not in .post-manifest.json. Each candidate is
 * checked against the live site before sending:
 *   - 404 → not deployed yet → new → broadcast
 *   - 200 → already live, so an earlier deploy announced it → record it, skip
 *   - anything else → unknown → skip without recording (retried next run)
 * The live check is what keeps CI from re-announcing on every deploy: the manifest
 * written on a CI runner is never committed, so it cannot be the only record.
 *
 * Broadcasting only happens when NOTIFY_SECRET is set explicitly (the deploy
 * workflow sets it). Without it, or with --dry-run, the script only reports what
 * it would send and leaves the manifest untouched, so local builds never push.
 *
 * The deploy workflow runs it in two steps, so the push never points at a page
 * that is not live yet:
 *   --plan  before the deploy: run the live check and save the posts to announce
 *           in .notify-plan.json (nothing is sent)
 *   --send  after the deploy: read that plan, wait until each post answers 200,
 *           then broadcast. If the deploy fails, this step never runs.
 * With no mode (the local `bun run build`), it plans and reports in one go.
 *
 * Usage: bun scripts/notifyNewPosts.ts [--plan | --send] [--dry-run]
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { glob } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const MANIFEST_PATH = resolve(ROOT, '.post-manifest.json')
const PLAN_PATH = resolve(ROOT, '.notify-plan.json')

export interface PostMeta {
  slug: string
  title: string
  excerpt?: string
  /** The note had another selfHealing code before (already published) */
  renamed?: boolean
}

export type Decision =
  | { action: 'broadcast'; en: PostMeta; es: PostMeta }
  | { action: 'record'; slug: string; reason: string }
  | { action: 'skip'; slug: string; reason: string }

function parseFrontmatter(content: string): Record<string, string> {
  const match = content.match(/^---\n([\s\S]*?)\n---/)
  if (!match) return {}
  const result: Record<string, string> = {}
  for (const line of match[1].split('\n')) {
    const colon = line.indexOf(':')
    if (colon === -1) continue
    const key = line.slice(0, colon).trim()
    const value = line
      .slice(colon + 1)
      .trim()
      .replace(/^['"]|['"]$/g, '')
    result[key] = value
  }
  return result
}

export async function collectPosts(pattern: string): Promise<PostMeta[]> {
  const posts: PostMeta[] = []
  for await (const file of glob(pattern, { cwd: ROOT })) {
    const fm = parseFrontmatter(readFileSync(resolve(ROOT, file), 'utf-8'))
    if (fm.draft === 'true') continue
    const slug =
      fm.selfHealing ||
      file
        .replace(/.*\//, '')
        .replace(/\.mdx?$/, '')
    posts.push({
      slug,
      title: fm.title || slug,
      excerpt: fm.description,
      renamed: 'legacySelfHealing' in fm,
    })
  }
  return posts
}

/** Decides what to do with each post. Pure apart from the injected fetch. */
export async function planNotifications(
  enPosts: PostMeta[],
  esPosts: PostMeta[],
  notified: Set<string>,
  siteUrl: string,
  fetchImpl: typeof fetch = fetch,
): Promise<Decision[]> {
  const esBySlug = new Map(esPosts.map(p => [p.slug, p]))
  const decisions: Decision[] = []

  for (const en of enPosts) {
    if (notified.has(en.slug)) continue

    // A code rename is not a new post: it was announced under its old code
    if (en.renamed) {
      decisions.push({
        action: 'record',
        slug: en.slug,
        reason: 'renamed selfHealing code',
      })
      continue
    }

    const es = esBySlug.get(en.slug)
    if (!es) {
      // Not recorded: once the ES version lands, the pair is announced.
      decisions.push({
        action: 'skip',
        slug: en.slug,
        reason: 'no ES counterpart yet',
      })
      continue
    }

    let status: number
    try {
      const res = await fetchImpl(`${siteUrl}/notebook/${en.slug}/`, {
        method: 'HEAD',
        redirect: 'follow',
      })
      status = res.status
    } catch (err) {
      decisions.push({
        action: 'skip',
        slug: en.slug,
        reason: `live check failed: ${err instanceof Error ? err.message : String(err)}`,
      })
      continue
    }

    if (status === 404) decisions.push({ action: 'broadcast', en, es })
    else if (status === 200)
      decisions.push({
        action: 'record',
        slug: en.slug,
        reason: 'already live on the site',
      })
    else
      decisions.push({
        action: 'skip',
        slug: en.slug,
        reason: `live check returned HTTP ${status}`,
      })
  }

  return decisions
}

export type BroadcastResult =
  | { ok: true; sent: number }
  | { ok: false; status: number; error: string }

/**
 * Sends the language-aware "new post" push for one EN/ES pair through the
 * broadcast endpoint. Shared by this script and scripts/announcePosts.ts.
 */
export async function broadcastNewPost(
  siteUrl: string,
  secret: string,
  en: PostMeta,
  es: PostMeta,
  fetchImpl: typeof fetch = fetch,
): Promise<BroadcastResult> {
  const res = await fetchImpl(`${siteUrl}/api/push/broadcast.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-notify-secret': secret,
    },
    body: JSON.stringify({
      type: 'new-post',
      postSlug: en.slug,
      postTitle: en.title,
      postExcerpt: en.excerpt,
      postSlugEs: es.slug,
      postTitleEs: es.title,
      postExcerptEs: es.excerpt,
    }),
  })
  if (!res.ok) return { ok: false, status: res.status, error: await res.text() }
  const data = (await res.json()) as { result?: { sent?: number } }
  return { ok: true, sent: data.result?.sent ?? 0 }
}

/**
 * Polls a post URL until it answers 200. The deploy can take a few seconds to
 * reach every edge, so the push waits instead of sending readers to a 404.
 */
export async function waitUntilLive(
  url: string,
  {
    attempts = 12,
    delayMs = 5000,
    fetchImpl = fetch,
    wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms)),
  }: {
    attempts?: number
    delayMs?: number
    fetchImpl?: typeof fetch
    wait?: (ms: number) => Promise<void>
  } = {},
): Promise<boolean> {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetchImpl(url, { method: 'HEAD', redirect: 'follow' })
      if (res.status === 200) return true
    } catch {
      // Network hiccup: try again
    }
    if (i < attempts - 1) await wait(delayMs)
  }
  return false
}

interface Plan {
  broadcasts: { en: PostMeta; es: PostMeta }[]
  record: string[]
}

async function buildPlan(siteUrl: string, notified: Set<string>): Promise<Plan> {
  const [enPosts, esPosts] = await Promise.all([
    collectPosts('src/content/notes/en/**/*.{md,mdx}'),
    collectPosts('src/content/notes/es/**/*.{md,mdx}'),
  ])
  const decisions = await planNotifications(enPosts, esPosts, notified, siteUrl)
  const plan: Plan = { broadcasts: [], record: [] }
  for (const decision of decisions) {
    if (decision.action === 'skip') {
      console.log(`[notify] Skipping ${decision.slug}: ${decision.reason}`)
    } else if (decision.action === 'record') {
      console.log(
        `[notify] Recording ${decision.slug} without sending: ${decision.reason}`,
      )
      plan.record.push(decision.slug)
    } else {
      console.log(`[notify] New post: ${decision.en.slug} (${decision.en.title})`)
      plan.broadcasts.push({ en: decision.en, es: decision.es })
    }
  }
  return plan
}

async function main() {
  const siteUrl = process.env.SITE_URL || 'https://www.giorgiosaud.io'
  const secret = process.env.NOTIFY_SECRET || ''
  const mode = process.argv.includes('--plan')
    ? 'plan'
    : process.argv.includes('--send')
      ? 'send'
      : 'local'
  const dryRun =
    mode === 'local' || process.argv.includes('--dry-run') || secret === ''

  const manifest: { notified: string[] } = JSON.parse(
    readFileSync(MANIFEST_PATH, 'utf-8'),
  )
  const notified = new Set(manifest.notified)

  if (mode === 'plan') {
    const plan = await buildPlan(siteUrl, notified)
    writeFileSync(PLAN_PATH, `${JSON.stringify(plan, null, 2)}\n`)
    console.log(
      `[notify] Plan saved: ${plan.broadcasts.length} post(s) to announce after the deploy.`,
    )
    return
  }

  if (dryRun)
    console.log(
      `[notify] Dry run (${mode === 'local' ? 'local build' : secret ? '--dry-run' : 'NOTIFY_SECRET not set'}): nothing will be sent or recorded.`,
    )

  let plan: Plan
  if (mode === 'send') {
    try {
      plan = JSON.parse(readFileSync(PLAN_PATH, 'utf-8')) as Plan
    } catch {
      console.log('[notify] No plan found (run --plan before the deploy). Nothing to send.')
      return
    }
  } else {
    plan = await buildPlan(siteUrl, notified)
  }

  for (const slug of plan.record) notified.add(slug)

  let sent = 0
  for (const { en, es } of plan.broadcasts) {
    if (dryRun) {
      console.log(`[notify] Would broadcast: ${en.slug} (${en.title})`)
      continue
    }

    const live = await waitUntilLive(`${siteUrl}/notebook/${en.slug}/`)
    if (!live) {
      console.error(
        `[notify] ${en.slug} is not live after the deploy; not sent. Announce it later with the "Announce notes" workflow.`,
      )
      continue
    }

    console.log(`[notify] Broadcasting new post: ${en.slug}`)
    const result = await broadcastNewPost(siteUrl, secret, en, es)
    if (result.ok) {
      console.log(`[notify] Sent to ${result.sent} subscriber(s)`)
      notified.add(en.slug)
      sent++
    } else {
      console.error(`[notify] Broadcast failed (${result.status}): ${result.error}`)
    }
  }

  if (!dryRun)
    writeFileSync(
      MANIFEST_PATH,
      `${JSON.stringify({ notified: [...notified] }, null, 2)}\n`,
    )
  console.log(`[notify] Done. ${sent} new post(s) notified.`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]))
  main().catch(err => {
    console.error('[notify] Fatal:', err)
    process.exit(1)
  })

/**
 * Manual push announcement for one or more notes, new or old.
 *
 * The post-build notifier (scripts/notifyNewPosts.ts) announces a note once, on the
 * deploy that publishes it. This script is for everything else: a note whose
 * automatic announcement failed, a batch of notes published together, or an older
 * note worth sharing again. It sends the same language-aware "new post" push.
 *
 * Each code is a note's selfHealing code. A note is announced only if it has both
 * EN and ES versions, is not a draft, and both pages answer 200 on the live site,
 * so a typo or an undeployed note never reaches subscribers. Notes go out one at a
 * time with a pause between them. The manifest is not touched.
 *
 * Without NOTIFY_SECRET, or with --dry-run, it only reports what it would send.
 *
 * Usage: bun scripts/announcePosts.ts <code> [code...] [--dry-run] [--delay=<seconds>]
 *   Codes can also come from the NOTES env var, separated by commas or spaces.
 */

import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  broadcastNewPost,
  collectPosts,
  type PostMeta,
} from './notifyNewPosts'

export type Selection =
  | { action: 'announce'; en: PostMeta; es: PostMeta }
  | { action: 'skip'; slug: string; reason: string }

/** Splits "a, b c" into unique codes, keeping the order given. */
export function parseCodes(input: string): string[] {
  return [...new Set(input.split(/[\s,]+/).filter(Boolean))]
}

/** Matches each requested code to its published EN/ES pair. */
export function selectPosts(
  codes: string[],
  enPosts: PostMeta[],
  esPosts: PostMeta[],
): Selection[] {
  const enBySlug = new Map(enPosts.map(p => [p.slug, p]))
  const esBySlug = new Map(esPosts.map(p => [p.slug, p]))
  return codes.map(slug => {
    const en = enBySlug.get(slug)
    const es = esBySlug.get(slug)
    if (!en && !es)
      return { action: 'skip', slug, reason: 'no published note with this code' }
    if (!en || !es)
      return {
        action: 'skip',
        slug,
        reason: `missing ${en ? 'ES' : 'EN'} version`,
      }
    return { action: 'announce', en, es }
  })
}

/** Both language pages must be live before anyone is told about them. */
export async function checkLive(
  siteUrl: string,
  slug: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string | null> {
  for (const path of [`/notebook/${slug}/`, `/es/cuaderno/${slug}/`]) {
    try {
      const res = await fetchImpl(`${siteUrl}${path}`, {
        method: 'HEAD',
        redirect: 'follow',
      })
      if (res.status !== 200) return `${path} returned HTTP ${res.status}`
    } catch (err) {
      return `${path} check failed: ${err instanceof Error ? err.message : String(err)}`
    }
  }
  return null
}

async function main() {
  const args = process.argv.slice(2)
  const siteUrl = process.env.SITE_URL || 'https://www.giorgiosaud.io'
  const secret = process.env.NOTIFY_SECRET || ''
  const dryRun = args.includes('--dry-run') || secret === ''
  const delayArg = args.find(a => a.startsWith('--delay='))
  const delaySeconds = delayArg ? Number(delayArg.slice('--delay='.length)) : 5
  if (!Number.isFinite(delaySeconds) || delaySeconds < 0)
    throw new Error(`Invalid --delay: ${delayArg}`)

  const codes = parseCodes(
    [...args.filter(a => !a.startsWith('--')), process.env.NOTES ?? ''].join(' '),
  )
  if (codes.length === 0)
    throw new Error('Pass at least one selfHealing code (args or NOTES env var)')

  if (dryRun)
    console.log(
      `[announce] Dry run (${secret ? '--dry-run' : 'NOTIFY_SECRET not set'}): nothing will be sent.`,
    )

  const [enPosts, esPosts] = await Promise.all([
    collectPosts('src/content/notes/en/**/*.{md,mdx}'),
    collectPosts('src/content/notes/es/**/*.{md,mdx}'),
  ])

  let sent = 0
  let problems = 0
  let first = true
  for (const selection of selectPosts(codes, enPosts, esPosts)) {
    if (selection.action === 'skip') {
      console.error(`[announce] Skipping ${selection.slug}: ${selection.reason}`)
      problems++
      continue
    }

    const { en, es } = selection
    const notLive = await checkLive(siteUrl, en.slug)
    if (notLive) {
      console.error(`[announce] Skipping ${en.slug}: ${notLive}`)
      problems++
      continue
    }

    if (dryRun) {
      console.log(`[announce] Would send: ${en.slug} (${en.title} / ${es.title})`)
      continue
    }

    if (!first) await new Promise(r => setTimeout(r, delaySeconds * 1000))
    first = false

    console.log(`[announce] Sending ${en.slug} (${en.title})`)
    const result = await broadcastNewPost(siteUrl, secret, en, es)
    if (result.ok) {
      console.log(`[announce] Sent to ${result.sent} subscriber(s)`)
      sent++
    } else {
      console.error(`[announce] Failed (${result.status}): ${result.error}`)
      problems++
    }
  }

  console.log(`[announce] Done. ${sent} note(s) sent, ${problems} problem(s).`)
  if (problems > 0) process.exit(1)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]))
  main().catch(err => {
    console.error('[announce] Fatal:', err instanceof Error ? err.message : err)
    process.exit(1)
  })

/**
 * Type a note's selfHealing code anywhere on the site (e.g. "plnyrs") and it
 * spells itself out in gold, then opens the note. Ignored while typing in a
 * field or with a modifier key held. The code list loads on the first letter.
 * Six consonants typed in a row (under 1.5 s apart) that match no note get a
 * short "wrong code" shake (and a buzz on phones that support it).
 */
import { trackEvent } from '../../helpers/datalayer'

type Codes = Record<
  string,
  {
    en?: string
    es?: string
  }
>

const CODE_LENGTH = 6
const CODE_CHAR = /^[b-df-hj-np-tv-z]$/

let codes: Codes | null = null
let loading: Promise<Codes | null> | null = null
const MAX_GAP_MS = 1500

let buffer = ''
let lastKeyAt = 0
let busy = false

function loadCodes(): Promise<Codes | null> {
  loading ??= fetch('/selfheal-codes.json')
    .then(res => (res.ok ? (res.json() as Promise<Codes>) : null))
    .then(data => (codes = data))
    .catch(() => null)
  return loading
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    [
      'INPUT',
      'TEXTAREA',
      'SELECT',
    ].includes(target.tagName)
  )
}

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function noteUrl(code: string, lang: 'en' | 'es'): string {
  return lang === 'es' ? `/es/cuaderno/${code}` : `/notebook/${code}`
}

function showCode(code: string, variant: 'hit' | 'miss'): HTMLDivElement {
  const overlay = document.createElement('div')
  overlay.className = `selfheal-magic selfheal-magic--${variant}`
  overlay.setAttribute('role', 'status')
  overlay.setAttribute('aria-live', 'polite')
  const letters = [
    ...code,
  ]
    .map(
      (ch, i) =>
        `<span class="selfheal-magic__char" style="--i:${i}">${ch}</span>`,
    )
    .join('')
  overlay.innerHTML = `<div class="selfheal-magic__code" aria-hidden="true">${letters}</div><p class="selfheal-magic__title"></p>`
  document.body.appendChild(overlay)
  requestAnimationFrame(() => overlay.classList.add('is-on'))
  return overlay
}

function conjure(code: string, title: string, href: string): void {
  busy = true
  if (reducedMotion()) {
    window.location.assign(href)
    return
  }
  const overlay = showCode(code, 'hit')
  const titleEl = overlay.querySelector('.selfheal-magic__title')
  if (titleEl) titleEl.textContent = title
  window.setTimeout(() => window.location.assign(href), 1500)
}

function miss(code: string): void {
  busy = true
  navigator.vibrate?.([
    40,
    40,
    40,
  ])
  const overlay = showCode(code, 'miss')
  const titleEl = overlay.querySelector('.selfheal-magic__title')
  if (titleEl) {
    titleEl.textContent =
      document.documentElement.lang === 'es'
        ? 'No hay ninguna nota con ese código'
        : 'No note has that code'
  }
  window.setTimeout(
    () => {
      overlay.classList.remove('is-on')
      window.setTimeout(() => {
        overlay.remove()
        busy = false
      }, 300)
    },
    reducedMotion() ? 900 : 1100,
  )
}

function onKey(event: KeyboardEvent): void {
  if (busy || event.metaKey || event.ctrlKey || event.altKey) return
  if (isTypingTarget(event.target)) return
  const key = event.key.toLowerCase()
  if (!CODE_CHAR.test(key)) {
    buffer = ''
    return
  }
  const now = Date.now()
  if (now - lastKeyAt > MAX_GAP_MS) buffer = ''
  lastKeyAt = now
  buffer += key
  if (buffer.length === 1) loadCodes()
  if (buffer.length < CODE_LENGTH) return
  const pending = buffer
  buffer = ''
  loadCodes().then(list => {
    if (!list || busy) return
    const entry = list[pending]
    if (!entry) {
      miss(pending)
      return
    }
    const lang = document.documentElement.lang === 'es' ? 'es' : 'en'
    const title = entry[lang] ?? entry.en ?? entry.es ?? pending
    trackEvent({
      event: 'selfheal_typed',
      code: pending,
      lang,
    })
    conjure(pending, title, noteUrl(pending, lang))
  })
}

export function initSelfhealKeys(): void {
  document.addEventListener('keydown', onKey)
}

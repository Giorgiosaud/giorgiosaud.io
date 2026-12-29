/**
 * Type a note's selfHealing code anywhere on the site (e.g. "plnyrs") and it
 * spells itself out in gold, then opens the note. Ignored while typing in a
 * field or with a modifier key held. The code list loads on the first letter.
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
let buffer = ''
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

function conjure(code: string, title: string, href: string): void {
  busy = true
  if (reducedMotion()) {
    window.location.assign(href)
    return
  }
  const overlay = document.createElement('div')
  overlay.className = 'selfheal-magic'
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
  const titleEl = overlay.querySelector('.selfheal-magic__title')
  if (titleEl) titleEl.textContent = title
  document.body.appendChild(overlay)
  requestAnimationFrame(() => overlay.classList.add('is-on'))
  window.setTimeout(() => window.location.assign(href), 1500)
}

function onKey(event: KeyboardEvent): void {
  if (busy || event.metaKey || event.ctrlKey || event.altKey) return
  if (isTypingTarget(event.target)) return
  const key = event.key.toLowerCase()
  if (!CODE_CHAR.test(key)) {
    buffer = ''
    return
  }
  buffer = (buffer + key).slice(-CODE_LENGTH)
  const pending = buffer
  loadCodes().then(list => {
    if (!list || pending.length < CODE_LENGTH || busy) return
    const entry = list[pending]
    if (!entry) return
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

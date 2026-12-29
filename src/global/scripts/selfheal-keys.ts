/**
 * Open a note by its selfHealing code from anywhere on the site:
 *   1. tap Shift on its own (outside a field) to arm it: a small prompt shows
 *   2. type the 6 letters (they fill the slots; Backspace deletes)
 *   3. Enter or Space opens it (Esc, a click or 5 s idle cancels)
 * A match spells the code in gold and glides into the note (view
 * transition); no match shakes ("No note has that code") and buzzes on phones.
 *
 * Until Shift is tapped, the listener only checks for Shift and returns: no
 * key is stored. The code list loads when the prompt opens.
 */
import { trackEvent } from '../../helpers/datalayer'

type Entry = {
  title: string
  vt: string
}

type Codes = Record<
  string,
  {
    en?: Entry
    es?: Entry
  }
>

const CODE_LENGTH = 6
const CODE_CHAR = /^[b-df-hj-np-tv-z]$/
const IDLE_MS = 5000

let loading: Promise<Codes | null> | null = null
let shiftAlone = false
let armed = false
let typed = ''
let idleTimer = 0
let prompt: HTMLDivElement | null = null
let busy = false

const es = () => document.documentElement.lang === 'es'

function loadCodes(): Promise<Codes | null> {
  loading ??= fetch('/selfheal-codes.json')
    .then(res => (res.ok ? (res.json() as Promise<Codes>) : null))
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

/* ── Prompt (armed state) ── */

function renderPrompt(): void {
  if (!prompt) return
  const slots = prompt.querySelector('.selfheal-prompt__slots')
  if (!slots) return
  slots.innerHTML = Array.from(
    {
      length: CODE_LENGTH,
    },
    (_, i) =>
      `<span class="selfheal-prompt__slot${typed[i] ? ' is-filled' : ''}">${typed[i] ?? ''}</span>`,
  ).join('')
}

function arm(): void {
  armed = true
  typed = ''
  loadCodes()
  prompt = document.createElement('div')
  prompt.className = 'selfheal-prompt'
  prompt.setAttribute('role', 'dialog')
  prompt.setAttribute(
    'aria-label',
    es() ? 'Abrir una nota por su código' : 'Open a note by its code',
  )
  prompt.innerHTML = `<span class="selfheal-prompt__label">${es() ? 'Código de nota' : 'Note code'}</span><span class="selfheal-prompt__slots" aria-live="polite"></span><span class="selfheal-prompt__hint">${es() ? 'Enter para abrir · Esc para salir' : 'Enter to open · Esc to cancel'}</span>`
  document.body.appendChild(prompt)
  renderPrompt()
  requestAnimationFrame(() => prompt?.classList.add('is-on'))
  bumpIdle()
}

function disarm(): void {
  armed = false
  typed = ''
  window.clearTimeout(idleTimer)
  const el = prompt
  prompt = null
  if (!el) return
  el.classList.remove('is-on')
  window.setTimeout(() => el.remove(), 200)
}

function bumpIdle(): void {
  window.clearTimeout(idleTimer)
  idleTimer = window.setTimeout(disarm, IDLE_MS)
}

/* ── Result overlay ── */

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

/**
 * The overlay's code and title carry the view-transition-names the note page
 * uses (crumb code and h1), so the cross-document view transition morphs
 * them into place while the page underneath swaps to the note.
 */
function conjure(code: string, entry: Entry, href: string): void {
  busy = true
  if (reducedMotion()) {
    window.location.assign(href)
    return
  }
  const titleName = `note-title-${entry.vt}`
  // A name must be unique: free it if this page already shows the note
  document
    .querySelectorAll<HTMLElement>(`[style*="${titleName}"]`)
    .forEach(el => {
      el.style.viewTransitionName = 'none'
    })
  const overlay = showCode(code, 'hit')
  const codeEl = overlay.querySelector<HTMLElement>('.selfheal-magic__code')
  const titleEl = overlay.querySelector<HTMLElement>('.selfheal-magic__title')
  if (codeEl) codeEl.style.viewTransitionName = 'selfheal-code'
  if (titleEl) {
    titleEl.textContent = entry.title
    titleEl.style.viewTransitionName = titleName
  }
  window.setTimeout(() => window.location.assign(href), 1400)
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
    titleEl.textContent = es()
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

async function submit(): Promise<void> {
  const code = typed
  disarm()
  if (code.length < CODE_LENGTH) return
  const list = await loadCodes()
  if (!list || busy) return
  const entry = list[code]
  const lang = es() ? 'es' : 'en'
  const target = entry?.[lang] ?? entry?.en ?? entry?.es
  if (!target) {
    miss(code)
    return
  }
  trackEvent({
    event: 'selfheal_typed',
    code,
    lang,
  })
  conjure(code, target, noteUrl(code, lang))
}

/* ── Keyboard ── */

function onKeyDown(event: KeyboardEvent): void {
  if (busy) return
  if (!armed) {
    // Only a bare Shift tap matters; anything else is ignored, not stored
    shiftAlone =
      event.key === 'Shift' && !event.repeat && !isTypingTarget(event.target)
    return
  }
  if (event.metaKey || event.ctrlKey || event.altKey) return
  const key = event.key
  if (key === 'Escape') {
    event.preventDefault()
    disarm()
    return
  }
  if (key === 'Enter' || key === ' ') {
    event.preventDefault()
    submit()
    return
  }
  if (key === 'Backspace') {
    event.preventDefault()
    typed = typed.slice(0, -1)
    renderPrompt()
    bumpIdle()
    return
  }
  const ch = key.toLowerCase()
  if (CODE_CHAR.test(ch) && typed.length < CODE_LENGTH) {
    event.preventDefault()
    typed += ch
    renderPrompt()
    bumpIdle()
  }
}

function onKeyUp(event: KeyboardEvent): void {
  if (event.key === 'Shift' && shiftAlone && !armed && !busy) arm()
  shiftAlone = false
}

/** Back/forward cache restores the page as it was: clear any overlay */
function reset(): void {
  document.querySelectorAll('.selfheal-magic, .selfheal-prompt').forEach(el => {
    el.remove()
  })
  prompt = null
  armed = false
  typed = ''
  busy = false
}

export function initSelfhealKeys(): void {
  document.addEventListener('keydown', onKeyDown)
  document.addEventListener('keyup', onKeyUp)
  document.addEventListener('pointerdown', () => {
    if (armed) disarm()
  })
  window.addEventListener('pageshow', event => {
    if (event.persisted) reset()
  })
}

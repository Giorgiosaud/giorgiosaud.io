/**
 * Vanilla JS search client for the notebook search index pages.
 * Exposes all functions on `window.notebookSearch` for consumption by
 * inline scripts in notebook/index.astro and es/cuaderno/index.astro.
 */

import { trackEvent } from '../../helpers/datalayer'
import { renderNoteRow } from '../../helpers/note-row'

export interface SearchParams {
  q: string
  collection: string
  page: number
  lang: string
}

export interface NoteCard {
  id: string
  title: string
  description: string | undefined
  coverSrc: string | undefined
  coverAlt: string | undefined
  href: string
  publishDate: string
  lastUpdate: string | undefined
  collections: string[]
  selfHealing: string | undefined
}

export interface SearchResponse {
  results: NoteCard[]
  total: number
  page: number
  totalPages: number
  query: string
  collection: string | null
}

function debounce<T extends (...args: unknown[]) => void>(
  fn: T,
  delay: number,
): T {
  let timer: ReturnType<typeof setTimeout>
  return ((...args: unknown[]) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }) as T
}

function readInitialParams(): SearchParams {
  const sp = new URLSearchParams(window.location.search)
  return {
    q: sp.get('q') ?? '',
    collection: sp.get('collection') ?? '',
    page: Math.max(1, Number.parseInt(sp.get('page') ?? '1', 10)),
    lang: document.documentElement.lang || 'en',
  }
}

function syncURL(params: SearchParams): void {
  const sp = new URLSearchParams()
  if (params.q) sp.set('q', params.q)
  if (params.collection) sp.set('collection', params.collection)
  if (params.page > 1) sp.set('page', String(params.page))
  const search = sp.toString()
  const newUrl = `${window.location.pathname}${search ? `?${search}` : ''}`
  history.pushState(
    {
      params,
    },
    '',
    newUrl,
  )
}

function renderResults(
  data: SearchResponse,
  container: HTMLElement,
  noResultsText: string,
  chipEls: NodeListOf<HTMLButtonElement>,
  lang: 'en' | 'es',
): void {
  const countEl = document.getElementById('results-count')
  if (countEl) {
    const unit = lang === 'es' ? 'notas' : 'notes'
    countEl.textContent = `${data.total} ${unit}`
  }
  if (data.results.length === 0) {
    container.innerHTML = `<li class="no-results"><p>${noResultsText}</p></li>`
    chipEls.forEach(chip => {
      chip.hidden = chip.dataset.collectionChip !== ''
    })
    return
  }
  container.innerHTML = data.results
    .map(note => renderNoteRow(note, lang))
    .join('')

  const presentCollections = new Set(data.results.flatMap(n => n.collections))
  chipEls.forEach(chip => {
    const id = chip.dataset.collectionChip ?? ''
    chip.hidden = id !== '' && !presentCollections.has(id)
  })
}

/** Pages to show: first, last, current ±1; gaps become `null` (ellipsis). */
export function paginationWindow(
  page: number,
  total: number,
): (number | null)[] {
  const pages: (number | null)[] = []
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || Math.abs(i - page) <= 1) {
      pages.push(i)
    } else if (pages[pages.length - 1] !== null) {
      pages.push(null)
    }
  }
  return pages
}

/** Renders BPL DS pagination (.bp-pagination): state lives in aria-current / aria-disabled. */
function renderPagination(
  data: SearchResponse,
  container: HTMLElement,
  prevLabel: string,
  nextLabel: string,
  onPage: (page: number) => void,
): void {
  container.innerHTML = ''
  if (data.totalPages <= 1) return

  const list = document.createElement('ol')
  list.className = 'bp-pagination'

  const addButton = (
    label: string,
    target: number,
    opts: {
      current?: boolean
      disabled?: boolean
      ariaLabel?: string
    } = {},
  ) => {
    const item = document.createElement('li')
    item.className = 'bp-pagination__item'
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'bp-pagination__link'
    btn.textContent = label
    if (opts.ariaLabel) btn.setAttribute('aria-label', opts.ariaLabel)
    if (opts.current) btn.setAttribute('aria-current', 'page')
    if (opts.disabled) btn.setAttribute('aria-disabled', 'true')
    if (!opts.current && !opts.disabled) {
      btn.addEventListener('click', () => onPage(target))
    }
    item.appendChild(btn)
    list.appendChild(item)
  }

  addButton(prevLabel, data.page - 1, {
    disabled: data.page <= 1,
  })
  for (const n of paginationWindow(data.page, data.totalPages)) {
    if (n === null) {
      const item = document.createElement('li')
      item.className = 'bp-pagination__item'
      item.innerHTML =
        '<span class="bp-pagination__ellipsis" aria-hidden="true">…</span>'
      list.appendChild(item)
    } else {
      addButton(String(n), n, {
        current: n === data.page,
      })
    }
  }
  addButton(nextLabel, data.page + 1, {
    disabled: data.page >= data.totalPages,
  })

  container.appendChild(list)
}

export function initNotebookSearch(options: {
  lang: string
  noResultsText: string
  loadingText: string
  prevLabel: string
  nextLabel: string
}): void {
  const resultsEl = document.getElementById(
    'search-results',
  ) as HTMLUListElement | null
  const paginationEl = document.getElementById(
    'pagination',
  ) as HTMLDivElement | null
  const inputEl = document.getElementById(
    'search-input',
  ) as HTMLInputElement | null
  const chipEls = document.querySelectorAll<HTMLButtonElement>(
    '[data-collection-chip]',
  )

  if (!resultsEl || !inputEl) return

  let currentParams: SearchParams = {
    ...readInitialParams(),
    lang: options.lang,
  }

  async function fetchResults(
    params: SearchParams,
    skipResults = false,
  ): Promise<void> {
    if (!skipResults) {
      resultsEl.innerHTML = `<li class="loading"><p>${options.loadingText}</p></li>`
    }

    const sp = new URLSearchParams()
    if (params.q) sp.set('q', params.q)
    if (params.collection) sp.set('collection', params.collection)
    sp.set('page', String(params.page))
    sp.set('lang', params.lang)

    try {
      const res = await fetch(`/api/notes/search.json?${sp.toString()}`)
      const data: SearchResponse = await res.json()

      const lang = options.lang === 'es' ? 'es' : 'en'
      trackEvent({
        event: 'search_performed',
        q: params.q,
        results_count: data.total,
        collection: params.collection,
        lang,
      })
      if (!skipResults) {
        renderResults(data, resultsEl, options.noResultsText, chipEls, lang)
      }
      if (paginationEl) {
        renderPagination(
          data,
          paginationEl,
          options.prevLabel,
          options.nextLabel,
          page => {
            currentParams = {
              ...currentParams,
              page,
            }
            syncURL(currentParams)
            fetchResults(currentParams)
          },
        )
      }
    } catch {
      if (!skipResults) {
        resultsEl.innerHTML = `<li class="error"><p>${options.noResultsText}</p></li>`
      }
    }
  }

  function updateChips(collection: string): void {
    chipEls.forEach(chip => {
      const chipCollection = chip.dataset.collectionChip ?? ''
      chip.setAttribute(
        'aria-pressed',
        chipCollection === collection ? 'true' : 'false',
      )
    })
  }

  const debouncedFetch = debounce(() => {
    currentParams = {
      ...currentParams,
      q: inputEl?.value,
      page: 1,
    }
    syncURL(currentParams)
    fetchResults(currentParams)
  }, 300)

  inputEl.addEventListener('input', debouncedFetch)

  chipEls.forEach(chip => {
    chip.addEventListener('click', () => {
      const collection = chip.dataset.collectionChip ?? ''
      const lang = options.lang === 'es' ? 'es' : 'en'
      trackEvent({
        event: 'collection_filter',
        collection,
        lang,
      })
      currentParams = {
        ...currentParams,
        collection,
        page: 1,
      }
      updateChips(collection)
      syncURL(currentParams)
      fetchResults(currentParams)
    })
  })

  window.addEventListener('popstate', event => {
    const restored: SearchParams = event.state?.params ?? {
      ...readInitialParams(),
      lang: options.lang,
    }
    currentParams = restored
    if (inputEl) inputEl.value = restored.q
    updateChips(restored.collection)
    fetchResults(currentParams)
  })

  resultsEl.addEventListener('click', e => {
    const link = (e.target as Element).closest('a.card-link')
    if (!link) return
    const article = link.closest('article')
    if (!article) return
    const items = Array.from(resultsEl.querySelectorAll('.note-row'))
    const position = items.indexOf(article.closest('.note-row') as Element) + 1
    const noteId = article.dataset.link ?? ''
    const noteTitle = article.querySelector('h2')?.textContent ?? ''
    const lang = options.lang === 'es' ? 'es' : 'en'
    trackEvent({
      event: 'search_result_click',
      note_id: noteId,
      note_title: noteTitle,
      position,
      lang,
    })
  })

  // Initialize from URL params on page load
  inputEl.value = currentParams.q
  updateChips(currentParams.collection)
  // SSR rendered page 1 — skip replacing results, only render pagination
  const ssrRendered = resultsEl.dataset.ssr === 'true'
  const isDefaultLoad =
    ssrRendered &&
    !currentParams.q &&
    !currentParams.collection &&
    currentParams.page === 1
  fetchResults(currentParams, isDefaultLoad)
}

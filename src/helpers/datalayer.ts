type Lang = 'en' | 'es'

type AnalyticsEvent =
  | {
      event: 'note_view'
      note_id: string
      note_title: string
      category: string
      lang: Lang
    }
  | {
      event: 'scroll_depth'
      note_id: string
      depth: 25 | 50 | 75 | 100
      lang: Lang
    }
  | {
      event: 'page_exit_scroll'
      note_id: string
      max_depth: number
      lang: Lang
    }
  | {
      event: 'search_performed'
      q: string
      results_count: number
      collection: string
      lang: Lang
    }
  | {
      event: 'collection_filter'
      collection: string
      lang: Lang
    }
  | {
      event: 'search_result_click'
      note_id: string
      note_title: string
      position: number
      lang: Lang
    }
  | {
      event: 'related_note_click'
      note_id: string
      source_note_id: string
      lang: Lang
    }
  | {
      event: 'share_click'
      note_id: string
      method: 'copy' | 'native'
      lang: Lang
    }
  | {
      event: 'ai_summarizer_open'
      note_id: string
      lang: Lang
    }
  | {
      event: 'cta_click'
      section: string
      link_url: string
      link_text: string
      lang: Lang
    }
  | {
      event: 'login_start'
      method: AuthMethod
    }
  | {
      event: 'login'
      method: AuthMethod
    }
  | {
      event: 'sign_up'
      method: AuthMethod
    }
  | {
      event: 'comment_posted'
      note_id: string
      is_reply: boolean
      lang: Lang
    }
  | {
      event: 'comment_signin_click'
      note_id: string
      lang: Lang
    }
  | {
      event: 'selfheal_typed'
      code: string
      lang: Lang
    }
  | {
      event: 'skill_action'
      note_id: string
      action: 'copy_prompt' | 'view'
      lang: Lang
    }

export type AuthMethod = 'email' | 'passkey' | 'github' | 'google' | 'facebook'

/**
 * Design generation sent with every GA4 hit (config param), so reports can
 * compare behaviour before and after a redesign. Bump it on the next one.
 */
export const SITE_DESIGN = 'midnight-brass-2026-12'

/**
 * One delegated listener for links inside any [data-track-section] block
 * (home bands, nav, footer, 404). Adding the attribute is all a new block needs.
 */
export function initSectionTracking(): void {
  document.addEventListener('click', event => {
    const target = event.target as Element | null
    const link = target?.closest?.('a[href]') as HTMLAnchorElement | null
    if (!link) return
    const section = link.closest<HTMLElement>('[data-track-section]')
    if (!section) return
    trackEvent({
      event: 'cta_click',
      section: section.dataset.trackSection ?? '',
      link_url: link.getAttribute('href') ?? '',
      link_text: (link.textContent ?? '')
        .trim()
        .replace(/\s+/g, ' ')
        .slice(0, 100),
      lang: document.documentElement.lang === 'es' ? 'es' : 'en',
    })
  })
}

export function trackEvent(payload: AnalyticsEvent): void {
  if (typeof window.gtag !== 'function') return
  const { event, ...params } = payload
  window.gtag('event', event, params)
}

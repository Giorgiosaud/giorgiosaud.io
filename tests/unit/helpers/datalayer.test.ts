// @vitest-environment happy-dom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { initSectionTracking, trackEvent } from '../../../src/helpers/datalayer'

const gtag = vi.fn()

beforeAll(() => {
  initSectionTracking()
})

afterEach(() => {
  gtag.mockReset()
  document.body.innerHTML = ''
})

describe('trackEvent', () => {
  it('does nothing when gtag is not loaded', () => {
    ;(window as unknown as { gtag?: unknown }).gtag = undefined
    expect(() => trackEvent({ event: 'login', method: 'email' })).not.toThrow()
  })

  it('sends the event name and params to gtag', () => {
    ;(window as unknown as { gtag: typeof gtag }).gtag = gtag
    trackEvent({ event: 'sign_up', method: 'github' })
    expect(gtag).toHaveBeenCalledWith('event', 'sign_up', { method: 'github' })
  })
})

describe('initSectionTracking', () => {
  it('tracks link clicks inside a tracked section', () => {
    ;(window as unknown as { gtag: typeof gtag }).gtag = gtag
    document.documentElement.lang = 'es'
    document.body.innerHTML = `<section data-track-section="home_hero">
      <a href="/es/cuaderno"><span>Ir al   cuaderno</span></a>
    </section>`
    document.querySelector('span')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(gtag).toHaveBeenCalledWith('event', 'cta_click', {
      section: 'home_hero',
      link_url: '/es/cuaderno',
      link_text: 'Ir al cuaderno',
      lang: 'es',
    })
  })

  it('ignores links outside tracked sections', () => {
    ;(window as unknown as { gtag: typeof gtag }).gtag = gtag
    document.body.innerHTML = '<a href="/x">x</a>'
    document.querySelector('a')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(gtag).not.toHaveBeenCalled()
  })
})

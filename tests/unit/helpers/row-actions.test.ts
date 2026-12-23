import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Window } from 'happy-dom'
import { describe, expect, it, vi } from 'vitest'
import { onRowAction } from '../../../src/global/scripts/row-actions'

function setup(name = 'Ana') {
  const { document } = new Window()
  const list = document.createElement('ul')
  list.innerHTML = `
    <li data-id="1"><button data-action="notify"><span>Notify</span></button></li>
    <li data-id="2"><button data-action="ban">Ban</button><button>Other</button></li>`
  const [first, second] = list.querySelectorAll('li')
  first.dataset.name = name
  document.body.append(list)
  return { list: list as unknown as HTMLElement, first, second }
}

describe('onRowAction', () => {
  it('runs the action of the button with its row', () => {
    const { list, first, second } = setup()
    const notify = vi.fn()
    const ban = vi.fn()
    onRowAction(list, { notify, ban })

    // The click can land on an element inside the button
    first.querySelector('span')?.click()
    expect(notify).toHaveBeenCalledExactlyOnceWith(first)
    expect(ban).not.toHaveBeenCalled()

    second.querySelector('button')?.click()
    expect(ban).toHaveBeenCalledExactlyOnceWith(second)
  })

  it('ignores clicks outside a known action', () => {
    const { list, first, second } = setup()
    const ban = vi.fn()
    onRowAction(list, { ban })

    first.querySelector('button')?.click()
    second.querySelectorAll('button')[1].click()
    second.click()
    expect(ban).not.toHaveBeenCalled()
  })

  it('hands over the row data exactly as it was stored', () => {
    const name = `O'Neil \\ "Ana" <b>&amp;</b>`
    const { list, first } = setup(name)
    const names: (string | undefined)[] = []
    onRowAction(list, { notify: row => names.push(row.dataset.name) })

    first.querySelector('button')?.click()
    expect(names).toEqual([name])
  })

  it('does nothing when the page has no list', () => {
    expect(() => onRowAction(null, {})).not.toThrow()
  })
})

// Svelte's onclick={fn} compiles to a listener, so .svelte files are not checked
describe('inline event handlers', () => {
  const src = join(import.meta.dirname, '../../../src')
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter(
    file => /\.(astro|ts)$/.test(file),
  )

  it('finds the admin pages', () => {
    expect(files).toContain(join('pages', 'admin', 'users.astro'))
    expect(files).toContain(join('pages', 'admin', 'comments.astro'))
  })

  it('are not used: pages attach listeners from their scripts', () => {
    const inline = files.flatMap(file =>
      readFileSync(join(src, file), 'utf8')
        .split('\n')
        .flatMap((line, index) =>
          /\son[a-z]+=["'{]/.test(line) ? [`${file}:${index + 1}`] : [],
        ),
    )
    expect(inline).toEqual([])
  })
})

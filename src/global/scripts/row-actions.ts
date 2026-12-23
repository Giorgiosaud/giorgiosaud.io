type RowAction = (row: HTMLElement) => void

/**
 * One click listener for a whole list. Buttons declare `data-action` and the
 * row they belong to carries its data in `data-*` attributes, so values from
 * the database stay as text and rows never need an inline handler.
 */
export function onRowAction(
  list: HTMLElement | null,
  actions: Record<string, RowAction>,
): void {
  list?.addEventListener('click', event => {
    const button = (event.target as Element).closest<HTMLElement>(
      '[data-action]',
    )
    const row = button?.closest<HTMLElement>('[data-id]')
    if (!button || !row) return
    actions[button.dataset.action ?? '']?.(row)
  })
}

/**
 * What a person's own doing changed on a sheet, by where it prints: a row's
 * cells beside the words it is known by, or a text that stands alone. Found
 * in the text PDF.js laid over the drawing, so that two rows of one amount
 * are not taken for each other.
 */
export interface Mark {
  /** Texts that all stand in the row, the first at its head, alone or with more after it; none for a text that stands alone. */
  readonly row?: readonly string[]
  /** The texts to be tinted; absent for the row's last, its amount. */
  readonly cells?: readonly string[]
}

/** A text as it is compared: every space the engines write one plain one. */
const plain = (text: string | null): string => (text ?? '').replaceAll(/\s+/g, ' ').trim()

/** Every span of `page` a mark means. */
function meant(page: HTMLElement, mark: Mark): readonly HTMLElement[] {
  const spans = [...page.querySelectorAll<HTMLElement>('.textLayer span')].map((span) => ({
    span,
    says: plain(span.textContent),
    box: span.getBoundingClientRect(),
  }))
  const wanted = mark.cells?.map(plain)
  const [first, ...rest] = (mark.row ?? []).map(plain)
  if (first === undefined) return spans.filter(({ says }) => wanted?.includes(says) === true).map(({ span }) => span)
  for (const found of spans.filter(({ says }) => says === first || says.startsWith(`${first} `))) {
    const middle = found.box.top + found.box.height / 2
    const row = spans.filter(({ box, says }) => says !== '' && Math.abs(box.top + box.height / 2 - middle) <= found.box.height / 2)
    if (!rest.every((text) => row.some(({ says }) => says === text))) continue
    const last = row.toSorted((a, b) => a.box.left - b.box.left).at(-1)
    return wanted === undefined ? (last === undefined ? [] : [last.span]) : row.filter(({ says }) => wanted.includes(says)).map(({ span }) => span)
  }
  return []
}

/** Tints what `marks` mean on `pages`, and says on which page the first of them stands, counted from 1. */
export function tint(pages: readonly HTMLElement[], marks: readonly Mark[]): { readonly page: number; readonly at: HTMLElement } | undefined {
  let first: { readonly page: number; readonly at: HTMLElement } | undefined
  for (const mark of marks)
    for (const [index, page] of pages.entries()) {
      const spans = meant(page, mark)
      for (const span of spans) span.classList.add('changed')
      const [at] = spans
      if (at !== undefined && first === undefined) first = { page: index + 1, at }
      if (spans.length > 0 && mark.row !== undefined) break
    }
  return first
}

/**
 * A row with the address in an envelope's window (0141): where it may
 * stand, the page it is measured on, and that its columns are where the
 * post's measures have them (`envelope-window.ts`) -- the address inside
 * what the window always shows, and nothing else in what it may show.
 */
import { oneOf } from './check.js'
import type { ColumnSlot, Width } from './components.js'
import { columnSpans, ENVELOPE_WINDOW, ENVELOPE_WINDOWS, windowColumn } from './envelope-window.js'
import type { EnvelopeWindow } from './envelope-window.js'
import type { RegionName } from './definition.js'
import type { PageSettings } from './page.js'
import { at } from './pointer.js'
import { ptToMm } from './units.js'
import type { Ctx } from './validate-context.js'

/** How far two lengths, each rounded to a hundredth of a point, may differ and be the same. */
const ROUNDED = 0.05

/** What a row says of its columns, as far as it could be read. */
interface Row {
  readonly widths: readonly (Width | undefined)[] | undefined
  readonly slots: readonly (ColumnSlot | undefined)[] | undefined
  readonly gap: number | undefined
}

/** The side a columns block at `path` says its address's window is on, reported where the block may not stand there or cannot be printed so. `top` is whether it stands in its region by itself. */
export function readEnvelopeWindow(
  c: Ctx,
  value: unknown,
  path: string,
  { region, top }: { region: RegionName; top: boolean },
  row: Row,
): EnvelopeWindow | undefined {
  const where = at(path, 'envelopeWindow')
  const side = oneOf(c.f, value, where, ENVELOPE_WINDOWS)
  if (side === undefined) return undefined
  const misplaced = (why: string): void => c.f.report(where, 'misplaced-envelope-window', why)
  if (region !== 'reportHeader' || !top) {
    misplaced(`an envelope's window shows one place of page 1, so the row in it stands in the report header, inside no other component`)
    return side
  }
  c.envelopeWindows.push(path)
  if (c.envelopeWindows.length > 1) {
    misplaced(`an envelope has one window, and the row at ${c.envelopeWindows[0]} is in it`)
    return side
  }
  if (c.page !== undefined) checkRow(c, side, path, c.page, row)
  return side
}

function checkRow(c: Ctx, side: EnvelopeWindow, path: string, page: PageSettings, { widths, slots, gap = 0 }: Row): void {
  const invalid = (at: string, why: string): void => c.f.report(at, 'invalid-envelope-window', why)
  const mm = (points: number): string => `${ptToMm(points)} mm`
  if (page.size !== 'A4' || page.orientation !== 'portrait') {
    invalid(at(path, 'envelopeWindow'), `an envelope's window is measured on an A4 page in portrait, and this is ${page.size} in ${page.orientation}`)
    return
  }
  if (page.margins.top > ENVELOPE_WINDOW.top + ROUNDED) {
    invalid(
      at(path, 'envelopeWindow'),
      `the address in an envelope's window begins ${mm(ENVELOPE_WINDOW.top)} down the page, and the top margin is ${mm(page.margins.top)}`,
    )
    return
  }
  // A width that could not be read was reported, and says nothing of where the others stand.
  if (c.printable === undefined || widths === undefined || slots === undefined || !widths.every((width) => width !== undefined)) return
  const { shown, seen } = ENVELOPE_WINDOW[side]
  const own = windowColumn(side, widths.length)
  const { left } = page.margins
  for (const [index, span] of columnSpans(widths, c.printable.width, gap).entries()) {
    const [from, to] = [left + span.from, left + span.to]
    const column = at(at(path, 'columns'), index)
    if (index === own) {
      if (from < shown.from - ROUNDED || to > shown.to + ROUNDED)
        invalid(
          at(column, 'width'),
          `the address goes from ${mm(from)} to ${mm(to)} across the page, and an envelope's window on the ${side} always shows ${mm(shown.from)} to ${mm(shown.to)}`,
        )
    } else if (slots[index]?.components.length !== 0 && from < seen.to - ROUNDED && to > seen.from + ROUNDED)
      invalid(
        column,
        `this column goes from ${mm(from)} to ${mm(to)} across the page, and an envelope's window on the ${side} may show ${mm(seen.from)} to ${mm(seen.to)}: what is in it would be read from outside`,
      )
  }
}

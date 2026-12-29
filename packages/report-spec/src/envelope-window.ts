/**
 * An envelope's window (0141): where an address stands on the sheet to be
 * read through it, and what else of the sheet may be seen there.
 *
 * The measures are the Swiss post's for a letter it prints and puts in an
 * envelope itself: a C5 envelope with a window of 50 by 100 mm, at the left
 * or at the right, and an A4 sheet folded once (ePost, "SmartSend
 * Formatierungsvorgaben", read on 28 December 2026). A sheet slides in its
 * envelope, so there are two areas: what the window always shows, where the
 * address stands, and what it may show, where nothing else does.
 *
 * Stated here and nowhere else: the validator holds a row to them, the
 * runtime hands them to whatever prints, and the builders say them.
 */
import type { Width } from './components.js'
import { mmToPt } from './units.js'

export const ENVELOPE_WINDOWS = ['left', 'right'] as const
/** The side of the envelope its window is on. */
export type EnvelopeWindow = (typeof ENVELOPE_WINDOWS)[number]

/** From where to where across a page, in points. */
export interface Span {
  readonly from: number
  readonly to: number
}

interface Side {
  /** The window itself, with the sheet in the middle of its play. */
  readonly pane: Span
  /** What the window shows wherever the sheet slides to. */
  readonly shown: Span
  /** What it may show; the paper's edge where that is past it. */
  readonly seen: Span
}

/** The window's measures in points, from the upper left corner of the sheet. */
export const ENVELOPE_WINDOW: {
  /** From where to where down the page the window itself is, with the sheet in the middle of its play: what stands over the address ends over it, or its foot is seen. */
  readonly pane: Span
  /** From where to where down the page the window always shows it: where the address stands. */
  readonly top: number
  readonly bottom: number
  /** Down to where the window may show the page: what follows the address begins under it. */
  readonly clear: number
} & { readonly [S in EnvelopeWindow]: Side } = {
  pane: { from: mmToPt(39), to: mmToPt(89) },
  top: mmToPt(47),
  bottom: mmToPt(81),
  clear: mmToPt(95),
  left: { pane: { from: mmToPt(5), to: mmToPt(105) }, shown: { from: mmToPt(15), to: mmToPt(95) }, seen: { from: 0, to: mmToPt(114) } },
  right: { pane: { from: mmToPt(106.5), to: mmToPt(206.5) }, shown: { from: mmToPt(117), to: mmToPt(196) }, seen: { from: mmToPt(98), to: mmToPt(210) } },
}

/** Which of a row's `count` columns stands in the window on `side`: the outermost there. */
export function windowColumn(side: EnvelopeWindow, count: number): number {
  return side === 'left' ? 0 : count - 1
}

/** Where each of a row's columns stands across `available` points, with `gap` between each two: a fixed one as wide as it is, and each fill an equal share of the rest. */
export function columnSpans(widths: readonly Width[], available: number, gap: number): readonly Span[] {
  const fixed = widths.reduce<number>((sum, width) => sum + (width === 'fill' ? 0 : width), gap * (widths.length - 1))
  const fills = widths.filter((width) => width === 'fill').length
  let from = 0
  return widths.map((width) => {
    const to = from + (width === 'fill' ? Math.max(0, (available - fixed) / fills) : width)
    const span = { from, to }
    from = to + gap
    return span
  })
}

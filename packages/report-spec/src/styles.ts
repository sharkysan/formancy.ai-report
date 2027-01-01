/**
 * Print styles: the report's own serialisable tokens for how its text
 * prints, never CSS -- the font families and alignments the format names,
 * a style, and a style applied when a condition holds.
 */
import { roundPt } from './units.js'
import type { Expression } from './values.js'

/**
 * The tokens a print style may name. `sans` is the page; `serif` and `mono`
 * stay as they were; `face-1` to `face-8` are a text's own family, so that
 * one block may print in a font the page is not written in (0152).
 */
export const FONT_FAMILIES = ['sans', 'serif', 'mono', 'face-1', 'face-2', 'face-3', 'face-4', 'face-5', 'face-6', 'face-7', 'face-8'] as const
export type FontFamily = (typeof FONT_FAMILIES)[number]

/** The tokens a text may take besides the page's `sans`: eight, enough for the families a list beside the page holds. */
export const BLOCK_FONT_TOKENS = ['face-1', 'face-2', 'face-3', 'face-4', 'face-5', 'face-6', 'face-7', 'face-8'] as const
export type BlockFontToken = (typeof BLOCK_FONT_TOKENS)[number]

export const ALIGNMENTS = ['left', 'center', 'right'] as const
export type Alignment = (typeof ALIGNMENTS)[number]

/**
 * A print style: serialisable report tokens, never CSS. Nothing from the
 * editor's or the host's stylesheet reaches a printed page; what prints is
 * what these say (plan 11.4). An absent property is the renderer's default,
 * and an absent size `DEFAULT_TEXT_SIZES`'.
 */
export interface PrintStyle {
  readonly id: string
  readonly font?: FontFamily
  /** Points. */
  readonly size?: number
  readonly bold?: boolean
  readonly italic?: boolean
  /** Lower-case `#rrggbb`. */
  readonly color?: string
  readonly align?: Alignment
}

/** A style applied when a condition holds: each rule that holds applies its style over the base one, in order, a later rule's property winning. */
export interface StyleRule {
  readonly when: Expression
  /** A `PrintStyle` id. */
  readonly style: string
}

/** The points text prints in where its style names no size: a paragraph, a table's cells and a chart's words. */
export const DEFAULT_TEXT_SIZES = Object.freeze({ text: 10, table: 9, chart: 8 } as const)

/** The points text of `size` prints in where the page has all text at `percent` (0147), to the hundredth of a point, as every length is. */
export const printedSize = (size: number, percent: number | undefined): number => (percent === undefined ? size : roundPt((size * percent) / 100))

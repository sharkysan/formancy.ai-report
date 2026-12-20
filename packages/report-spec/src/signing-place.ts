/**
 * The signing place: where a signer signs or dates a report's PDF
 * ([0071](../../../docs/decisions/0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md)).
 *
 * It prints as a box of room, a rule along the box's foot as wide as the
 * box, and the report's own words under the rule, never split over pages.
 * The validator (`validate-signing-place.ts`) holds where it stands and
 * what its caption may read; the runtime names its signer in a final
 * render alone; the renderer draws it and says where each place landed on
 * the PDF it drew.
 */
import type { ComponentBase } from './components.js'
import type { Inline, InlineKind } from './values.js'

/** What a signer puts in a place: one tab each, so that a signature and its date stand side by side, in columns, as the report lays them out. */
export const SIGNING_MARKS = ['signature', 'date'] as const
export type SigningMark = (typeof SIGNING_MARKS)[number]

/**
 * The runs a place's caption may hold: literal text, a field of the
 * header or a parameter -- the report's own words, and a name it reads.
 * An expression, a total or a page counter is refused there.
 */
export const CAPTION_RUNS = ['text', 'field', 'parameter'] as const satisfies readonly InlineKind[]

/** A place where `signer` puts its `mark`, in a box of fixed size, with the report's own words under it. */
export interface SigningPlaceComponent extends ComponentBase {
  readonly kind: 'signingPlace'
  /**
   * A role, written as a field key -- `owner`, `tenant` -- which a host
   * maps to a person when it sends. A person's name, address or id is
   * never in a report.
   */
  readonly signer: string
  readonly mark: SigningMark
  /** Points: the box the mark goes in, each side at least `MIN_SIGNING_PLACE`. */
  readonly width: number
  readonly height: number
  /** What prints under the rule, at least one run, each of `CAPTION_RUNS`: translated as every word is (0063). */
  readonly caption: readonly Inline[]
}

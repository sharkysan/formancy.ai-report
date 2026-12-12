import type { Block, SigningMark, SigningPlace } from './document.js'
import { normalise } from './text.js'

/** A signing place of a document, as its PDF must show it (0071): what `check-places.ts` finds it by. */
export interface ExpectedPlace {
  readonly id: string
  /** Absent in a preview, which names no signer and reports no place. */
  readonly signer?: string
  readonly mark: SigningMark
  readonly width: number
  readonly height: number
  /** Its caption's words as a line of extracted text has them; empty where it prints none. */
  readonly caption: string
}

/** The signing places among `blocks`, in document order through every container: a column, a section, a keep-together block. */
export function placesOf(blocks: readonly Block[]): ExpectedPlace[] {
  return blocks.flatMap((block): ExpectedPlace[] => {
    if (block.kind === 'signingPlace') return [expectedPlace(block)]
    if (block.kind === 'columns') return block.columns.flatMap((column) => placesOf(column.blocks))
    return 'blocks' in block ? placesOf(block.blocks) : []
  })
}

/** The words a place's caption prints, as a line of extracted text has them. */
export function captionText(place: SigningPlace): string {
  return normalise(place.caption.map((run) => ('text' in run ? run.text : '')).join(''))
}

function expectedPlace(place: SigningPlace): ExpectedPlace {
  const { id, signer, mark, width, height } = place
  return { id, ...(signer === undefined ? {} : { signer }), mark, width, height, caption: captionText(place) }
}

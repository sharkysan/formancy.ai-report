/**
 * Which text may be written on the paper, and how its words are set there
 * (0123). That they stand where the PDF has them is the browser gate's
 * (`scripts/gate-on-paper.mjs`); here is what a browser's layout is not
 * needed for.
 */
import { dataOf, STARTER_CUSTOMERS, starterImages, STARTERS } from '@formancy/report-corpus'
import type { DrawnFace, DrawnText } from '@formancy/report-render-pdf/browser'
import { componentAt } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { StudioStarter } from '../starters/codec.js'
import { printsFor, setting, standingOf, zoomToWrite } from './writable.js'
import type { PageCanvas } from './writable.js'

const starterOf = (id: string, customer: string): StudioStarter => {
  const starter = STARTERS.find((each) => each.id === id)!
  return {
    ...starter,
    data: dataOf(
      starter,
      STARTER_CUSTOMERS[id]!.find(({ name }) => name === customer)!,
    ),
  }
}
const reading = (starter: StudioStarter) => ({ report: starter.report, starter, images: starterImages, locale: starter.report.locale })

describe('what a text’s values print for the customer whose page it is', () => {
  test('is what the runtime prints of them, in the format each has there', () => {
    const prints = printsFor('validity', reading(starterOf('quotation', 'Restaurant Sonne')))!
    const validity = starterOf('quotation', 'Restaurant Sonne').report.regions.summary.find(({ id }) => id === 'validity')
    const run = validity?.kind === 'text' ? validity.content.find(({ kind }) => kind === 'field') : undefined
    expect(prints(run!)).toBe('17. Januar 2027')
    expect(prints({ kind: 'field', field: { dataset: 'header', field: 'nobody' } })).toBeUndefined()
  })

  // An amount an e-invoice's page works out is no field and no total: drawn
  // by its name, "Expression" stood where the page says 1'204.00.
  test('is what the page says of a value that stands on it, whatever it is worked out from', () => {
    const starter = STARTERS.find(({ id }) => id === 'e-invoice')!
    const amount = componentAt(starter.report, 'net-amount')!.component
    const [run] = amount.kind === 'text' ? amount.content : []
    expect(run?.kind).toBe('expression')
    expect(printsFor('net-amount', reading(starter))!(run!)).toBeUndefined()
    expect(printsFor('net-amount', reading(starter), ['1’204.00'])!(run!)).toBe('1’204.00')
  })

  // Written over the other text she reads, the words would change a
  // sentence she never sees, and the page would not.
  test('is nothing for one who reads another text there', () => {
    expect(printsFor('flat', reading(starterOf('flat-handover', 'Jonas Brändli')))).toBeDefined()
    expect(printsFor('flat', reading(starterOf('flat-handover', 'Mia Frei')))).toBeUndefined()
  })
})

const text = (page: number, given: Partial<DrawnText> = {}): DrawnText => ({
  component: 'text',
  page,
  left: 50,
  width: 60,
  align: 'left',
  before: 0,
  lines: [{ top: 100, height: 12, baseline: 9 }],
  runs: [{ face: 'Face', size: 10, color: '#111111' }],
  ...given,
})

describe('where a text stands to be written', () => {
  test('is the page asked for, of a header printed on each, and its first otherwise', () => {
    const texts = [text(1), text(2), { ...text(1), component: 'other' }]
    expect(standingOf(texts, 'text', 2)).toBe(texts[1])
    expect(standingOf(texts, 'text')).toBe(texts[0])
    expect(standingOf(texts, 'text', 3)).toBe(texts[0])
  })

  // A part of it opened, what is typed would be the whole.
  test('is nowhere for one that prints on no page, or runs on to the next', () => {
    expect(standingOf([text(1)], 'gone')).toBe('nowhere')
    expect(standingOf([text(1), text(2, { before: 1 })], 'text')).toBe('overPages')
  })
})

// Fitted to a narrow pane, a page's letters are three pixels tall: opened
// so, the words stood there to be written and nobody could read them.
test('a page too small to write on is drawn as large as its letters need, and never past full size', () => {
  expect(zoomToWrite(text(1), 0.4, 4 / 3)).toBe(0.83)
  expect(zoomToWrite(text(1), 0.83, 4 / 3)).toBeUndefined()
  // Asked for again and again, a zoom the page has already would open nothing.
  expect(zoomToWrite(text(1), 0.83 - 1e-12, 4 / 3)).toBeUndefined()
  const small = text(1, { runs: [{ face: 'Face', size: 6, color: 'black' }] })
  expect(zoomToWrite(small, 0.83, 4 / 3)).toBe(1)
  expect(zoomToWrite(small, 1, 4 / 3)).toBeUndefined()
})

describe('how a text’s words are set', () => {
  /** A canvas on which every character is half the size wide, its face's own line 0.8 above and 0.2 below the baseline. */
  const canvas = (): PageCanvas => {
    const context: PageCanvas = {
      font: '',
      fontKerning: '',
      textRendering: '',
      measureText: (words) => {
        const size = Number(/(\d+)px/u.exec(context.font)?.[1])
        return { width: (words.length * size) / 2, fontBoundingBoxAscent: size * 0.8, fontBoundingBoxDescent: size * 0.2 }
      },
    }
    return context
  }
  const faces = new Map<string, DrawnFace>([['Face', { unitsPerEm: 1000, bytes: new Uint8Array() }]])

  test('is in the print’s face and lines, in pixels, the baseline where the print has it', () => {
    const { look, lay } = setting(text(1), faces, 2, canvas())!
    // The browser's baseline: half the line's room over the face, and its ascent, 9 points down, where the print's is.
    expect(look).toEqual({ family: 'Print Face', size: 20, color: '#111111', line: 24, drop: 0 })
    expect(setting(text(1, { lines: [{ top: 100, height: 12, baseline: 9.5 }] }), faces, 2, canvas())!.look.drop).toBeCloseTo(1, 9)
    expect(lay([{ text: 'Twelve chars and more' }]).map(({ pieces, height }) => [height, pieces.map(({ text: words, x }) => [words, x])])).toEqual([
      [
        24,
        [
          ['Twelve ', 0],
          ['chars ', 70],
        ],
      ],
      [
        24,
        [
          ['and ', 0],
          ['more', 40],
        ],
      ],
    ])
  })

  // The renderer gives a line with a lowered run room below it (0061): set
  // without, every line after it would stand higher than it prints.
  test('is taller where a line holds a lowered run, whose letters are smaller', () => {
    const [first] = setting(text(1), faces, 1, canvas())!.lay([{ text: 'CO' }, { text: '2', baseline: 'subscript' }])
    expect(first!.height).toBeCloseTo(12.18, 9)
    expect(first!.pieces.map(({ width }) => width)).toEqual([10, expect.closeTo(2.9, 9)])
  })

  test('is not known without a face to set it in', () => {
    expect(setting(text(1), new Map(), 1, canvas())).toBeUndefined()
    expect(setting(text(1, { runs: [{ face: 'Face', size: 5.8, color: 'black', baseline: 'superscript' }] }), faces, 1, canvas())).toBeUndefined()
  })
})

import { reportHash, validateReport } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { facesSet, pageFaces, percentSet, writtenSo } from './page-letters.js'
import type { ColumnNeeds, PageFaces, PageLetters } from './page-letters.js'
import { editorOver, richReport } from './test-support.js'

/** A whole page in one family and one size (0148), over a report whose table has columns of a width of their own. */
const digest = (letter: string): string => `sha256:${letter.repeat(64)}`
const SERIF: PageFaces = { normal: digest('a'), bold: digest('b'), italic: digest('c'), boldItalic: digest('d') }
const MONO: PageFaces = { normal: digest('e'), bold: digest('f'), italic: digest('e'), boldItalic: digest('f') }
const after = (report: ReportDefinition, command: ReturnType<typeof facesSet>): ReportDefinition => {
  const outcome = command(report)
  if (!outcome.ok) throw new Error(outcome.message)
  const read = validateReport(outcome.report)
  if (!read.valid) throw new Error(read.errors.map(({ path, message }) => `${path}: ${message}`).join('; '))
  return outcome.report
}
const fonts = ({ assets }: ReportDefinition): readonly string[] => assets.filter(({ mediaType }) => mediaType === 'font/ttf').map(({ id }) => id)

/** The report's one table. */
const table = (report: ReportDefinition) => {
  const found = Object.values(report.regions)
    .flat()
    .find((component) => component.kind === 'table')
  if (found?.kind !== 'table') throw new Error('no table')
  return found
}

describe('the family of a page', () => {
  test('is four fonts declared and mapped, said by their digests, and none of it once it is the renderer’s own again', () => {
    const report = richReport()
    expect(pageFaces(report)).toBeNull()
    const serif = after(report, facesSet(SERIF, 'schrift'))
    expect(fonts(serif)).toEqual(['schrift', 'schrift-2', 'schrift-3', 'schrift-4'])
    expect(pageFaces(serif)).toEqual(SERIF)
    expect(reportHash(after(serif, facesSet(null, 'schrift')))).toBe(reportHash(report))
    expect(after(report, facesSet(null, 'schrift'))).toBe(report)
  })

  // Tried one after another, each left its fonts behind, and the builder warned of an unused asset for every one.
  test('leaves no font of the one before, and declares one font once for two of its faces', () => {
    const mono = after(after(richReport(), facesSet(SERIF, 'schrift')), facesSet(MONO, 'schrift'))
    expect(fonts(mono)).toHaveLength(2)
    expect(pageFaces(mono)).toEqual(MONO)
    expect(mono.fonts?.sans?.normal).toBe(mono.fonts?.sans?.italic)
  })

  // What a template prints in a font of its own keeps it: the page's is what text prints in that names none.
  test('keeps what another token is mapped to', () => {
    const serif = after(richReport(), facesSet(SERIF, 'schrift'))
    const also: ReportDefinition = { ...serif, fonts: { ...serif.fonts, mono: { normal: fonts(serif)[1] as string } } }
    const back = after(also, facesSet(null, 'schrift'))
    expect(back.fonts).toEqual({ mono: { normal: 'schrift-2' } })
    expect(fonts(back)).toEqual(['schrift-2'])
  })
})

/** The report with its one table's columns as wide as `widths` says, in 481.9 points of a page. */
const withWidths = (...widths: readonly (number | 'fill')[]): ReportDefinition => {
  const report = richReport()
  const [first] = table(report).columns
  const columns = widths.map((width, index) => ({ ...first, id: `c${String(index + 1)}`, width }))
  return JSON.parse(JSON.stringify(report), (key, value: unknown) => {
    // What a group and a total stand in are the columns it had.
    if (key === 'group' || key === 'totals') return undefined
    return typeof value === 'object' && value !== null && 'kind' in value && value.kind === 'table' ? { ...value, columns } : value
  }) as ReportDefinition
}
/** The widths of its columns once all its text was made larger, where they need so much; the refusal where it was refused. */
const fitted = (report: ReportDefinition, ...needs: readonly number[]): readonly (number | 'fill')[] | string => {
  const { editor, session } = editorOver(report)
  const needed: ColumnNeeds = new Map([[table(report).id, new Map(needs.map((need, index) => [`c${String(index + 1)}`, need]))]])
  const outcome = editor.dispatch({ type: 'setPageLetters', asked: { percent: 110 }, name: '', needs: needed })
  return outcome.ok ? table(session.document()).columns.map(({ width }) => width) : editor.state().status.text
}

describe('the size of a page', () => {
  test('is its per cent, and none at 100', () => {
    const report = richReport()
    expect(after(report, percentSet(110)).page.textPercent).toBe(110)
    expect(reportHash(after(after(report, percentSet(90)), percentSet(100)))).toBe(reportHash(report))
  })

  // "Zwischensumme" at 9.9 points no longer fits the column it stood in at 9, and the invoice was not printed at all.
  test('widens a column whose words need it, and no other', () => {
    expect(fitted(withWidths(82, 'fill', 60, 90), 84.21, 94, 40, 70)).toEqual([84.21, 'fill', 60, 90])
    expect(fitted(withWidths(82, 'fill', 60, 90), 80, 94, 40, 70)).toEqual([82, 'fill', 60, 90])
  })

  // As much wider each, they left the description too narrow for a word: what has room to spare gives it.
  test('takes from columns that have some to spare what the others need', () => {
    const widths = fitted(withWidths(150, 'fill', 150, 100), 150, 120, 50, 90) as readonly (number | 'fill')[]
    const [first, , third, fourth] = widths as readonly [number, 'fill', number, number]
    expect(first).toBe(150)
    expect(third).toBeGreaterThanOrEqual(50)
    expect(third).toBeLessThan(150)
    expect(fourth).toBeGreaterThanOrEqual(90)
    // What is left for the column that takes the rest holds its word, and no more is taken than that asks.
    const rest = 481.9 - first - third - fourth
    expect(rest).toBeGreaterThanOrEqual(120)
    expect(rest).toBeLessThan(120.1)
  })

  // Somebody who pressed "Larger" was told that a column exceeds the printable area.
  test('says that there is no room, and changes nothing', () => {
    expect(fitted(withWidths(82, 'fill', 60), 200, 200, 100)).toBe('The page has no room for all text so large.')
  })
})

describe('done in the editor', () => {
  test('is one step each, said in words, and undone', () => {
    const { editor, session } = editorOver()
    const before = session.document()
    expect(editor.dispatch({ type: 'setPageLetters', asked: { faces: SERIF }, name: 'Classic' }).ok).toBe(true)
    expect(editor.state().status.text).toBe('The page is written in Classic now.')
    expect(editor.dispatch({ type: 'setPageLetters', asked: { percent: 110 }, name: '' }).ok).toBe(true)
    expect(editor.state().status.text).toBe('All text is larger now.')
    expect(editor.dispatch({ type: 'setPageLetters', asked: { percent: 90 }, name: '' }).ok).toBe(true)
    expect(editor.state().status.text).toBe('All text is smaller now.')
    expect(editor.dispatch({ type: 'setPageLetters', asked: { percent: 100 }, name: '' }).ok).toBe(true)
    expect(editor.state().status.text).toBe('All text has its own size again.')
    for (let step = 0; step < 4; step += 1) editor.dispatch({ type: 'undo' })
    expect(session.document()).toEqual(before)
  })

  // Tried larger, plain and classic, and back to what it was: the columns were still those of what had been tried, and a quotation of
  // one page had become one of two.
  test('is the very page it began with once each is chosen back, also after an undo', () => {
    const report = withWidths(82, 'fill', 60, 90)
    const { editor, session } = editorOver(report)
    const needs = (first: number, rest: number): ColumnNeeds =>
      new Map([
        [
          table(report).id,
          new Map([
            ['c1', first],
            ['c2', rest],
            ['c3', 50],
            ['c4', 80],
          ]),
        ],
      ])
    const ask = (asked: PageLetters, needed: ColumnNeeds) => expect(editor.dispatch({ type: 'setPageLetters', asked, name: '', needs: needed }).ok).toBe(true)
    ask({ percent: 110 }, needs(120, 200))
    ask({ faces: SERIF }, needs(110, 220))
    ask({ percent: 90 }, needs(70, 90))
    editor.dispatch({ type: 'undo' })
    ask({ faces: null }, needs(130, 100))
    ask({ percent: 100 }, needs(80, 90))
    expect(reportHash(session.document())).toBe(reportHash(report))
  })

  // What the renderer is asked the needs of is the report as it will be, and not as it is.
  test('is worked out beforehand for whoever asks the renderer', () => {
    const report = richReport()
    expect(writtenSo(report, { percent: 110 })?.page.textPercent).toBe(110)
    expect(pageFaces(writtenSo(report, { faces: SERIF }) ?? report)).toEqual(SERIF)
    expect(report.page.textPercent).toBeUndefined()
  })
})

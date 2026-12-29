import { inflateSync } from 'node:zlib'
import { checkSvg, cleanSvg } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import type { Block, ResolvedDocument, TableRow } from '../document.js'
import { flatten, normalise, plainText, tables } from '../fixture.js'
import { ALL_FIXTURES } from './all.js'
import { CHART_FIXTURES, chartPageFoot, FOOT_SPACERS } from './charts.js'
import { decimals } from './decimals.js'
import { CODE_FIXTURES } from './codes.js'
import { ENVELOPE_WINDOW_FIXTURES } from './envelope-window.js'
import { FIRST_PAGE_FIXTURES } from './first-page-header.js'
import { fonts } from './fonts.js'
import {
  BODY_HEIGHT,
  bodyHeight,
  BODY_SIZE,
  CHAR_EM_RANGE,
  HEADERLESS_ROWS_PER_PAGE_RANGE,
  LINE_FACTOR_RANGE,
  lineHeight,
  PRINTABLE_WIDTH,
  ROWS_PER_PAGE_RANGE,
} from './geometry.js'
import { groupBoundary } from './group-boundary.js'
import { groupKeepWith, KEEP_WITH_FIXTURES, KEPT } from './group-keep-with.js'
import { imageInvalid, images } from './images.js'
import { keptHeading, KEPT_HEADING_FIXTURES } from './kept-heading.js'
import { IDENTIFIER, longParagraph, PARAGRAPH_WORDS } from './long-paragraph.js'
import { longTable } from './long-table.js'
import { oversized } from './oversized.js'
import { BOUNDARY, OVERFLOW, summaryFits, summaryOverflows, SWEEP, SWEEP_STEP } from './summary.js'
import { SVG_AS_SAVED, SVG_BOUND, SVG_FIXTURES, SVG_MARK, SVG_WINDOW, svgAsSaved, svgMark, svgWindow } from './svg.js'
import { SHIFTED_FIXTURES, shiftedFormulas } from './shifted.js'
import { DESCRIPTION_WORDS, tallRow } from './tall-row.js'
import { HEADERLESS_FIXTURES, titlesFromGroups } from './titles-from-groups.js'

/**
 * The corpus checked against itself, before any engine sees it. A fixture
 * whose expectation its own data cannot meet would fail every engine and
 * teach nothing; one whose boundary arithmetic is wrong would pass every
 * engine without ever reaching the boundary it is named for.
 */

/** The words a document's body prints, in order: paragraph text, table headers and cells, the empty text of a table with no detail rows. */
function bodyWords(blocks: readonly Block[]): string[] {
  return flatten(blocks).flatMap((block) => {
    if (block.kind === 'paragraph') return words(block.runs.map((run) => ('text' in run ? run.text : '1')).join(''))
    if (block.kind !== 'table') return []
    const empty = block.rows.some((row) => row.kind === 'detail') ? [] : [block.emptyText]
    return [...(block.header ?? []), ...empty, ...block.rows.flatMap((row) => row.cells)].flatMap(words)
  })
}

function words(text: string): string[] {
  const normalised = normalise(text)
  return normalised === '' ? [] : normalised.split(' ')
}

/** A finder for runs of whole words in `haystack`, indexed once by first word: the oversized fixture has 6001 keys. */
function occurrencesIn(haystack: readonly string[]): (sought: string) => number[] {
  const byFirstWord = new Map<string, number[]>()
  haystack.forEach((word, position) => byFirstWord.set(word, [...(byFirstWord.get(word) ?? []), position]))
  return (sought) => {
    const needle = words(sought)
    return (byFirstWord.get(needle[0] ?? '') ?? []).filter((start) => needle.every((word, offset) => haystack[start + offset] === word))
  }
}

/** The lines a document prints that are whole: paragraphs without page fields, a column's among them, table cells and headers. */
function documentLines(document: ResolvedDocument): string[] {
  return flatten([...(document.firstPageHeader ?? []), ...document.pageHeader, ...document.body, ...document.pageFooter]).flatMap((block) => {
    if (block.kind === 'paragraph') return [plainText(block.runs) ?? '']
    if (block.kind === 'table') return [...(block.header ?? []), block.emptyText, ...block.rows.flatMap((row) => row.cells)].map(normalise)
    return []
  })
}

/** Section 20's fixtures, the SVG ones, the kept rows' one, the first page header's, the chart ones, those of runs set below or above the line, the code ones and the kept headings': every fixture an engine answers to. */
const EVERY = [
  ...ALL_FIXTURES,
  ...SVG_FIXTURES,
  ...KEEP_WITH_FIXTURES,
  ...FIRST_PAGE_FIXTURES,
  ...ENVELOPE_WINDOW_FIXTURES,
  ...CHART_FIXTURES,
  ...SHIFTED_FIXTURES,
  ...CODE_FIXTURES,
  ...KEPT_HEADING_FIXTURES,
  ...HEADERLESS_FIXTURES,
]

describe('the corpus', () => {
  // Section 20's list, spelled out once here: a fixture dropped from the
  // corpus would otherwise go unnoticed, and the engine decision would be made
  // without it.
  test('has every fixture section 20 asks for, each once', () => {
    expect(ALL_FIXTURES.map((fixture) => fixture.id)).toEqual([
      'empty-dataset',
      'one-row',
      'long-table',
      'tall-row',
      'long-paragraph',
      'group-boundary',
      'summary-fits',
      'summary-overflows',
      'decimals',
      'null-missing',
      'fonts',
      'host-fonts',
      'images',
      'image-invalid',
      'oversized',
    ])
  })

  // The SVG fixtures stand beside section 20's, which the renderer trial
  // ran on (0005): one dropped would leave an SVG unproved on the PDF.
  test('has the SVG fixtures beside them, each once', () => {
    expect(SVG_FIXTURES.map((fixture) => fixture.id)).toEqual(['svg-mark', 'svg-window', 'svg-as-saved'])
  })

  // The kept rows' fixture stands beside them too (0059), and apart from
  // section 20's: dropped, a renderer that kept a group header with fewer
  // rows than its document says would pass every fixture there is.
  test('has the keep-with fixture beside them, each once', () => {
    expect(KEEP_WITH_FIXTURES.map((fixture) => fixture.id)).toEqual(['group-keep-with'])
  })

  // So do page 1's own headers (0060): one dropped would leave a letterhead,
  // none or a shorter header unproved on the PDF. Each gives page 1 a header
  // of its own, which its expectation holds page 1 to.
  test('has the first page header fixtures beside them, each once, each holding page 1 to its own header', () => {
    expect(FIRST_PAGE_FIXTURES.map((fixture) => fixture.id)).toEqual(['first-page-letterhead', 'first-page-none', 'first-page-shorter'])
    for (const fixture of FIRST_PAGE_FIXTURES) expect(fixture.expect.firstPage, fixture.id).toBeDefined()
  })

  // And the addresses in an envelope's window (0141): one dropped would
  // leave a side, or a row under page 1's own header, unproved on the PDF
  // and in a Word file.
  test('has the envelope window fixtures beside them, one a side, each once', () => {
    expect(ENVELOPE_WINDOW_FIXTURES.map((fixture) => fixture.id)).toEqual(['envelope-window-left', 'envelope-window-right'])
    const rows = ENVELOPE_WINDOW_FIXTURES.map(({ document }) => document.body.find((block) => block.kind === 'columns'))
    expect(rows.map((row) => (row?.kind === 'columns' ? row.envelopeWindow : undefined))).toEqual(['left', 'right'])
  })

  // The chart fixtures stand beside them too (0058): one dropped would
  // leave a chart's drawing, or the refusal of a chart that cannot be
  // read, unproved on the PDF.
  test('has the chart fixtures beside them, each once', () => {
    expect(CHART_FIXTURES.map((fixture) => fixture.id)).toEqual([
      'chart-bars',
      'chart-line',
      'chart-line-no-value',
      'chart-pie',
      'chart-pie-sliver',
      'chart-empty',
      'chart-page-foot',
      'chart-in-columns',
      'chart-host-font',
      'chart-markup',
      'chart-names-over-lines',
      'chart-labels-too-wide',
      'chart-bars-too-thin',
      'chart-bars-too-thin-labelled',
      'chart-too-short',
      'chart-unprintable-label',
    ])
  })

  // The fixtures of runs set below or above the line stand beside them too
  // (0061): one dropped would leave a way such a run prints, or a way the
  // renderer refuses one, unproved on the PDF.
  test('has the fixtures of runs set below or above the line beside them, each once', () => {
    expect(SHIFTED_FIXTURES.map((fixture) => fixture.id)).toEqual([
      'shifted-formulas',
      'shifted-host-fonts',
      'shifted-stacked',
      'shifted-first-page',
      'shifted-alone',
      'shifted-after-space',
      'shifted-before-space',
      'shifted-empty-before',
      'shifted-empty-after',
      'shifted-too-wide',
    ])
  })

  // The code fixtures stand beside them too (0074): one dropped would leave
  // a way a report places a code, or a kind of code, unproved on the PDF and
  // on the Word file. Every one of them is drawn: what refuses a code is a
  // document of the malformed list each.
  test('has the code fixtures beside them, each once, and every one drawn', () => {
    expect(CODE_FIXTURES.map((fixture) => fixture.id)).toEqual([
      'qr-codes',
      'qr-code-placed',
      'qr-code-regions',
      'qr-code-largest',
      'qr-code-smallest-module',
      'qr-code-empty',
      'epc-qr-codes',
      'epc-qr-code-placed',
      'epc-qr-code-footer',
    ])
    for (const fixture of CODE_FIXTURES) expect(fixture.expect.outcome, fixture.id).toBe('render')
  })

  // The kept headings' fixture stands beside them too: dropped, a renderer
  // that took a heading to the next page with a table that runs past its
  // page, and left the page it stood on empty below it, would pass every
  // fixture there is.
  test('has the kept heading fixture beside them, each once', () => {
    expect(KEPT_HEADING_FIXTURES.map((fixture) => fixture.id)).toEqual(['kept-heading'])
  })

  // So does a table without a header row (0078): dropped, an engine that
  // printed a band of nothing over a table whose column titles come from
  // its groups would pass every fixture there is, each of which has a
  // header row. Its document has none, and its expectation holds it to none.
  test('has the fixture of a table without a header row beside them, each once, each holding its table to no header row', () => {
    expect(HEADERLESS_FIXTURES.map((fixture) => fixture.id)).toEqual(['titles-from-groups'])
    for (const fixture of HEADERLESS_FIXTURES) {
      expect(tables(fixture.document.body).map((table) => table.header)).toEqual([undefined])
      expect(fixture.expect.tables.map((table) => table.header)).toEqual([undefined])
    }
  })

  // A refusal without a code would accept any refusal, and a code on a
  // fixture that must render would be ignored and mislead whoever reads it.
  test('names a refusal exactly where one is allowed, and page bounds inside the page limit', () => {
    for (const fixture of EVERY) {
      const { outcome, refusal, minPagesExpected, maxPagesExpected } = fixture.expect
      expect(refusal === undefined, fixture.id).toBe(outcome === 'render')
      expect(minPagesExpected, fixture.id).toBeGreaterThanOrEqual(1)
      expect(minPagesExpected, fixture.id).toBeLessThanOrEqual(maxPagesExpected)
      expect(maxPagesExpected, fixture.id).toBeLessThanOrEqual(fixture.maxPages)
    }
  })

  // Every key is expected exactly once and in order, so the data must print
  // it exactly once and in order, and never in the page header or footer,
  // which print on every page.
  test('prints each key exactly once in the body, in order, and never in a page header or footer', () => {
    for (const fixture of EVERY) {
      const { document, expect: expected } = fixture
      const inBody = occurrencesIn(bodyWords(document.body))
      const inPageRegions = occurrencesIn(bodyWords([...(document.firstPageHeader ?? []), ...document.pageHeader, ...document.pageFooter]))
      let previous = -1
      for (const key of expected.keys) {
        const found = inBody(key)
        expect(found, `${fixture.id}: ${key}`).toHaveLength(1)
        expect(found[0]!, `${fixture.id}: ${key} in order`).toBeGreaterThan(previous)
        expect(inPageRegions(key), `${fixture.id}: ${key} in a page region`).toEqual([])
        previous = found[0]!
      }
    }
  })

  // Exact and wrapped text is expected because the document prints it; text
  // the document does not hold would fail every engine.
  test('expects only text its document prints', () => {
    for (const fixture of EVERY) {
      const lines = documentLines(fixture.document)
      for (const text of fixture.expect.exactText) {
        expect(
          lines.some((line) => ` ${line} `.includes(` ${normalise(text)} `)),
          `${fixture.id}: ${text}`,
        ).toBe(true)
      }
      for (const text of fixture.expect.wrappedText) expect(lines, fixture.id).toContain(text)
    }
  })

  // A line held to a page by its words is found by them: printed twice in
  // the body, it could stand on the right page while the line the fixture
  // means stood on another, and the group would pass.
  test('places on one page only lines its body prints once', () => {
    for (const fixture of EVERY) {
      const inBody = occurrencesIn(bodyWords(fixture.document.body))
      for (const text of fixture.expect.onOnePage.flat()) expect(inBody(text), `${fixture.id}: ${text}`).toHaveLength(1)
    }
  })

  // A row with fewer cells than columns is a defect in the fixture that an
  // adapter would have to guess about; a row without a first cell cannot be
  // found on the page, so no check could see it go missing.
  test('gives every table row a cell per column and a first cell to know it by', () => {
    for (const fixture of EVERY) {
      for (const table of tables(fixture.document.body)) {
        // A table without a header row has none to count (0078).
        if (table.header !== undefined) expect(table.header, `${fixture.id}: ${table.id}`).toHaveLength(table.columns.length)
        for (const row of table.rows) {
          expect(row.cells, `${fixture.id}: ${row.cells[0]}`).toHaveLength(table.columns.length)
          expect(normalise(row.cells[0] ?? ''), fixture.id).not.toBe('')
        }
      }
    }
  })

  // The footer pattern is derived from the footer the document prints; it
  // must match that footer as printed, numbers in the named groups.
  test('derives a footer pattern that matches the footer as printed', () => {
    for (const fixture of EVERY) {
      const match = fixture.expect.footerEveryPage?.exec('Page 3 of 7')
      expect(match?.groups, fixture.id).toEqual({ pageNumber: '3', pageCount: '7' })
      expect(fixture.expect.footerEveryPage?.test('Page 3 of'), fixture.id).toBe(false)
    }
  })
})

describe('the runs set below or above the line', () => {
  /** The block a refusal names, by the path the renderer names it by: `body[1]`, or `body[1].columns[0].blocks[0]` in a column. */
  function blockAt(document: ResolvedDocument, path: string): Block | undefined {
    const [, first, column, inner] = /^body\[(\d+)\](?:\.columns\[(\d+)\]\.blocks\[(\d+)\])?$/.exec(path) ?? []
    const block = document.body[Number(first)]
    if (column === undefined) return block
    return block?.kind === 'columns' ? block.columns[Number(column)]?.blocks[Number(inner)] : undefined
  }

  // A fixture that renders and expects no run so set, or only one way,
  // would prove nothing of the other; one refused for a paragraph that
  // sets none would be refused for something else. Each fixture refused
  // names a paragraph that holds such a run, and every one that renders
  // expects both ways, the page footer's on every page.
  test('expect runs set both ways where they render, and name a paragraph that sets one where they are refused', () => {
    for (const fixture of SHIFTED_FIXTURES) {
      const { outcome, refusal, shiftedRuns } = fixture.expect
      if (outcome === 'render') {
        expect(new Set(shiftedRuns.map((run) => run.shift)), fixture.id).toEqual(new Set(['subscript', 'superscript']))
        continue
      }
      const block = blockAt(fixture.document, refusal!.subject!)
      expect(block?.kind, fixture.id).toBe('paragraph')
      expect(block?.kind === 'paragraph' && block.runs.some((run) => 'text' in run && run.baseline !== undefined), fixture.id).toBe(true)
    }
    expect(shiftedFormulas.expect.pageRegionShiftedRuns).toEqual([{ text: '3', shift: 'superscript', size: 8 }])
  })
})

/** The detail rows after the row at `index`, up to the next row of another kind. */
function detailsAfter(rows: readonly TableRow[], index: number): number {
  let count = 0
  while (rows[index + 1 + count]?.kind === 'detail') count++
  return count
}

/**
 * The page each of `rows` starts on, from 0, with `perPage` single-line
 * rows a page under the repeated column header, laid out as an engine
 * that keeps a group header with `keep` of its first rows lays it out --
 * or with all of them where its group has fewer -- and a group's footers
 * and the totals with the row before them: each such block moves to the
 * next page whole where it does not fit what is left of one.
 */
function laidOut(rows: readonly TableRow[], perPage: number, keep: number): number[] {
  const pages: number[] = []
  const closing = (kind: TableRow['kind'] | undefined): boolean => kind === 'groupFooter' || kind === 'total'
  let [page, used] = [0, 0]
  for (let first = 0; first < rows.length;) {
    let last = rows[first]!.kind === 'groupHeader' ? first + Math.min(keep, detailsAfter(rows, first)) : first
    while (closing(rows[last + 1]?.kind)) last++
    if (used + last - first + 1 > perPage) [page, used] = [page + 1, 0]
    for (let row = first; row <= last; row++) pages[row] = page
    used += last - first + 1
    first = last + 1
  }
  return pages
}

describe('the boundary arithmetic', () => {
  // The header repeat is only tested if the table spans pages, under the
  // densest row any plausible engine draws.
  test('long-table runs to several pages however dense the rows', () => {
    const rows = tables(longTable.document.body)[0]!.rows
    expect(rows.filter((row) => row.kind === 'detail').map((row) => row.cells[0])).toEqual(
      Array.from({ length: 300 }, (_, i) => `ROW-${String(i + 1).padStart(4, '0')}`),
    )
    expect(Math.ceil(rows.length / ROWS_PER_PAGE_RANGE.max)).toBeGreaterThanOrEqual(2)
    expect(longTable.expect.minPagesExpected).toBeGreaterThanOrEqual(2)
  })

  // A table that ends on the page it starts on repeats no header, and a
  // heading kept with it shows nothing of one that does; and a heading
  // that stood where an engine might lack room for it and the rows under
  // it could move to the next page and be right. So every table of
  // kept-heading runs past its page however dense the rows, its first
  // group opens with the body's first block, one line, the heading right
  // under it, and every group ends with a table's first row under the
  // headings it holds, each kept with the next.
  test('kept-heading runs every table past its page, and holds each heading to the first row under it', () => {
    const { body } = keptHeading.document
    for (const table of tables(body)) expect(table.rows.length, table.id).toBeGreaterThan(ROWS_PER_PAGE_RANGE.max)
    const [opening] = body
    expect(opening?.kind === 'paragraph' && opening.keepWithNext !== true && opening.runs.length === 1).toBe(true)
    const textOf = (block: Block | undefined): string | undefined => (block?.kind === 'paragraph' ? plainText(block.runs) : undefined)
    const groups = keptHeading.expect.onOnePage
    expect(groups[0]?.[0]).toBe(textOf(opening))
    for (const group of groups) {
      const at = body.findIndex((block) => block.kind === 'table' && block.rows[0]?.cells[0] === group.at(-1))
      const under = group[0] === textOf(opening)
      const headings = group.slice(under ? 1 : 0, -1)
      const above = body.slice(at - headings.length, at)
      if (under) expect(at - headings.length, 'the first heading under the opening line').toBe(1)
      expect(above.map(textOf), group.join(', ')).toEqual(headings)
      expect(above.every((block) => block.kind === 'paragraph' && block.keepWithNext === true)).toBe(true)
    }
    expect(groups.map((group) => group.length)).toEqual([3, 3])
  })

  // For every page height an engine might give, an engine that did not keep
  // a group header with its first row would leave one at the foot of a page.
  // Rows a page are counted under the repeated header row, and the table
  // begins at the top of the first page's body.
  test('group-boundary leaves a group header last on a page for every plausible number of rows a page', () => {
    const rows = tables(groupBoundary.document.body)[0]!.rows
    for (let perPage = ROWS_PER_PAGE_RANGE.min; perPage <= ROWS_PER_PAGE_RANGE.max; perPage++) {
      const orphaned = rows.some((row, index) => row.kind === 'groupHeader' && index % perPage === perPage - 1)
      expect(orphaned, `${perPage} rows a page`).toBe(true)
    }
  })

  // The same for a table without a header row (0078), a page of which
  // holds one row more: an engine that did not keep its first group header
  // with its first row, which it has no header row to move with, or any
  // other, would leave one at the foot of a page, whatever its row height.
  test('titles-from-groups leaves a group header last on a page for every plausible number of rows a page under no header', () => {
    const rows = tables(titlesFromGroups.document.body)[0]!.rows
    expect(rows[0]?.kind).toBe('groupHeader')
    for (let perPage = HEADERLESS_ROWS_PER_PAGE_RANGE.min; perPage <= HEADERLESS_ROWS_PER_PAGE_RANGE.max; perPage++) {
      const orphaned = rows.some((row, index) => row.kind === 'groupHeader' && index % perPage === perPage - 1)
      expect(orphaned, `${perPage} rows a page`).toBe(true)
    }
  })

  // Subtotals and the total are computed from the detail amounts, exactly;
  // a fixture whose subtotal were wrong would fail a correct engine.
  test('group-boundary subtotals and total are the exact sums of their rows', () => {
    const cents = (value: string): bigint => BigInt(value.replace('.', ''))
    let group = 0n
    let total = 0n
    for (const row of tables(groupBoundary.document.body)[0]!.rows) {
      if (row.kind === 'groupHeader') group = 0n
      if (row.kind === 'detail') group += cents(row.cells[2]!)
      if (row.kind === 'detail') total += cents(row.cells[2]!)
      if (row.kind === 'groupFooter') expect(cents(row.cells[2]!), row.cells[0]).toBe(group)
      if (row.kind === 'total') expect(cents(row.cells[2]!)).toBe(total)
    }
    expect(groupBoundary.expect.exactText.length).toBeGreaterThan(1)
  })

  // A header placed where its rows have no room for the count is the
  // fixture's whole point: for every plausible number of rows a page, some
  // header would have one of its rows under it on its page, and some two,
  // if nothing moved it. Positions count every row of the table, under the
  // repeated header, from the top of the first page's body.
  test('group-keep-with leaves a group header one row and two rows of room on its page, for every plausible number of rows a page', () => {
    const rows = tables(groupKeepWith.document.body)[0]!.rows
    for (let perPage = ROWS_PER_PAGE_RANGE.min; perPage <= ROWS_PER_PAGE_RANGE.max; perPage++) {
      const rooms = new Set(rows.flatMap((row, index) => (row.kind === 'groupHeader' ? [perPage - 1 - (index % perPage)] : [])))
      expect([rooms.has(1), rooms.has(2)], `${perPage} rows a page`).toEqual([true, true])
    }
  })

  // Placed so, the fixture tells an engine that keeps the count from one
  // that keeps fewer: laid out as each would lay it out -- a header moved
  // with the rows it keeps, a footer with the row before it -- an engine
  // of one row or two leaves a header with fewer of its rows under it than
  // it keeps, for every plausible number of rows a page, and an engine of
  // the count never does. A header moved earlier shifts every row after
  // it, which a count of positions alone would not see.
  test('group-keep-with is failed by an engine that keeps one or two rows, and passed by one that keeps what each header says, wherever its pages end', () => {
    const rows = tables(groupKeepWith.document.body)[0]!.rows
    for (let perPage = ROWS_PER_PAGE_RANGE.min; perPage <= ROWS_PER_PAGE_RANGE.max; perPage++) {
      const short = (keep: number): number => {
        const pages = laidOut(rows, perPage, keep)
        return rows.filter(
          (row, index) =>
            row.kind === 'groupHeader' && rows.slice(index + 1, index + 1 + row.keepWithRows!).some((_, at) => pages[index + 1 + at] !== pages[index]),
        ).length
      }
      expect([short(1) > 0, short(2) > 0, short(KEPT)], `${perPage} rows a page`).toEqual([true, true, 0])
    }
  })

  // The header of a group of two keeps both, and the group stands whole
  // with its subtotal and the total; every other keeps three, which a group
  // of fewer rows could never hold.
  test('group-keep-with keeps three rows under every header but the last, which keeps its two', () => {
    const rows = tables(groupKeepWith.document.body)[0]!.rows
    const groups = rows.flatMap((row, index) => (row.kind === 'groupHeader' ? [{ keeps: row.keepWithRows, rows: detailsAfter(rows, index) }] : []))
    expect(groups.slice(0, -1).every((group) => group.keeps === KEPT && group.rows >= KEPT)).toBe(true)
    expect(groups.at(-1)).toEqual({ keeps: 2, rows: 2 })
    // Two digits name every group, so that no header's key begins another's.
    expect(groups.length).toBeLessThan(100)
    expect(groupKeepWith.expect.tables[0]!.rows.filter((row) => row.kind === 'groupHeader').map((row) => row.keepWithRows)).toEqual(
      groups.map((group) => group.keeps),
    )
  })

  // Subtotals and the total are the exact sums of their rows, as
  // group-boundary's are: a wrong one would fail a correct engine.
  test('group-keep-with subtotals and total are the exact sums of their rows', () => {
    const cents = (value: string): bigint => BigInt(value.replace('.', ''))
    let [group, total] = [0n, 0n]
    for (const row of tables(groupKeepWith.document.body)[0]!.rows) {
      if (row.kind === 'groupHeader') group = 0n
      if (row.kind === 'detail') [group, total] = [group + cents(row.cells[2]!), total + cents(row.cells[2]!)]
      if (row.kind === 'groupFooter') expect(cents(row.cells[2]!), row.cells[0]).toBe(group)
      if (row.kind === 'total') expect(cents(row.cells[2]!)).toBe(total)
    }
    expect(groupKeepWith.expect.exactText.length).toBeGreaterThan(1)
  })

  // The tall row must be taller than a page even at the narrowest character
  // width and tightest line height an engine might use, or the fixture tests
  // nothing about splitting a row.
  test('tall-row is taller than two pages under any plausible measurement', () => {
    const description = DESCRIPTION_WORDS.join(' ')
    const columnWidth = PRINTABLE_WIDTH - 160
    const lines = Math.ceil((description.length * CHAR_EM_RANGE.min * BODY_SIZE) / columnWidth)
    expect(DESCRIPTION_WORDS).toHaveLength(4000)
    expect(lines * BODY_SIZE * LINE_FACTOR_RANGE.min).toBeGreaterThan(2 * BODY_HEIGHT)
    expect(tallRow.expect.keys).toEqual(['ROW-0001', ...DESCRIPTION_WORDS])
  })

  // The identifier has no space to break at and is wider than the page:
  // an engine must break it somewhere or let it run off the page.
  test('long-paragraph has 2500 words and an identifier wider than the printable area', () => {
    expect(PARAGRAPH_WORDS).toHaveLength(2500)
    expect(IDENTIFIER).toMatch(/^ID-X{297}$/)
    expect(IDENTIFIER.length * CHAR_EM_RANGE.min * BODY_SIZE).toBeGreaterThan(PRINTABLE_WIDTH)
    expect(longParagraph.expect.wrappedText).toEqual([IDENTIFIER])
  })

  // The boundary is where a filler leaves a summary exactly room, and it is
  // wherever an engine's line height and page regions put it. The range is
  // computed from the extremes of the model; checked here against the model
  // by hand: six 9pt lines at 1.3 em in a body that lost two 8pt lines at
  // 1.3 em, and at 1.1 em.
  test('the boundary range runs from the tallest summary in the shortest body to the shortest in the tallest', () => {
    const line = (factor: number): number => 9 * factor
    expect(BOUNDARY.min).toBeCloseTo(bodyHeight(1.3) - 6 * line(1.3), 9)
    expect(BOUNDARY.max).toBeCloseTo(bodyHeight(1.1) - 6 * line(1.1), 9)
    expect(BOUNDARY.min).toBeLessThan(BODY_HEIGHT - 6 * lineHeight(BODY_SIZE))
    expect(BOUNDARY.max).toBeGreaterThan(BODY_HEIGHT - 6 * lineHeight(BODY_SIZE))
  })

  // A sweep that started inside the range could begin past an engine's
  // boundary, and one that ended inside it could stop short of it; steps a
  // line wide could step over a summary that just fits. So it starts below
  // the range, ends above it, and steps by less than a line, one summary per
  // step, each after its own filler.
  test('summary-fits sweeps the whole boundary range in steps of less than a line', () => {
    expect(SWEEP[0]).toBeLessThan(BOUNDARY.min)
    expect(SWEEP.at(-1)).toBeGreaterThan(BOUNDARY.max)
    expect(SWEEP_STEP).toBeLessThan(lineHeight(BODY_SIZE) * LINE_FACTOR_RANGE.min)
    SWEEP.slice(1).forEach((height, index) => expect(height - SWEEP[index]!).toBeCloseTo(SWEEP_STEP, 9))
    const fillers = flatten(summaryFits.document.body)
      .filter((block) => block.kind === 'image')
      .map((block) => block.height)
    expect(fillers).toEqual(SWEEP)
    expect(summaryFits.expect.keptTogether).toHaveLength(SWEEP.length)
    expect(summaryFits.expect.keptTogetherByRoom).toBe(true)
    // Every page of a filler fits it: a filler taller than an engine's body would be refused, not tested.
    expect(Math.max(...SWEEP)).toBeLessThan(bodyHeight(LINE_FACTOR_RANGE.max))
  })

  // The summary that must move misses by more than a line in the engine
  // that leaves it most room, and its filler still fits in the one that
  // leaves least; it lands on page 3 of 3 in every engine.
  test('summary-overflows misses on every plausible engine, after a filler that fits on every one', () => {
    expect(OVERFLOW - BOUNDARY.max).toBeGreaterThan(lineHeight(BODY_SIZE))
    expect(OVERFLOW).toBeLessThan(bodyHeight(LINE_FACTOR_RANGE.max))
    expect(summaryOverflows.expect).toMatchObject({ minPagesExpected: 3, maxPagesExpected: 3 })
  })

  // The page-foot fixture is about charts that do not fit under what
  // precedes them: on every plausible engine the heading and the chart,
  // and the kept line and the pie, take more than the room the spacer
  // before them leaves, and what precedes each fits its page, or neither
  // chart ever reaches a page's foot.
  test('chart-page-foot leaves each chart less room than it takes, and the rest of its page fits, on every plausible engine', () => {
    const charts = flatten(chartPageFoot.document.body).flatMap((block) => (block.kind === 'chart' ? [block.height] : []))
    const [moved, kept] = charts as [number, number]
    const line = (size: number, factor: number): number => size * factor
    const [roomiest, tightest] = [LINE_FACTOR_RANGE.min, LINE_FACTOR_RANGE.max]
    // The first page: a line and the spacer fit, and the heading and the chart after them do not.
    expect(line(BODY_SIZE, tightest) + FOOT_SPACERS[0]).toBeLessThan(bodyHeight(tightest))
    expect(line(BODY_SIZE, roomiest) + FOOT_SPACERS[0] + line(14, roomiest) + moved).toBeGreaterThan(bodyHeight(roomiest))
    // The second: the heading, the chart and the spacer fit, and the kept line and the pie after them do not; the third holds those.
    expect(line(14, tightest) + moved + FOOT_SPACERS[1]).toBeLessThan(bodyHeight(tightest))
    expect(line(14, roomiest) + moved + FOOT_SPACERS[1] + line(BODY_SIZE, roomiest) + kept).toBeGreaterThan(bodyHeight(roomiest))
    expect(line(BODY_SIZE, tightest) + kept).toBeLessThan(bodyHeight(tightest))
    expect(chartPageFoot.expect).toMatchObject({ minPagesExpected: 3, maxPagesExpected: 3 })
  })

  // The page limit must bind: under the densest plausible rows the table
  // still needs more pages than the engine is allowed.
  test('oversized needs more pages than its limit however dense the rows', () => {
    const rows = tables(oversized.document.body)[0]!.rows.length
    expect(Math.ceil(rows / ROWS_PER_PAGE_RANGE.max)).toBeGreaterThan(oversized.maxPages)
    expect(oversized.expect.refusal).toEqual({ code: 'too-many-pages' })
  })
})

describe('the values', () => {
  // The fonts fixture's samples are printed in a regular paragraph, a bold
  // one and a table cell. Expected only as the bare samples, they are found
  // in the regular paragraphs while the bold line prints empty boxes; every
  // paragraph is expected whole instead.
  test('fonts expects every paragraph whole, the bold line of every sample included', () => {
    const paragraphs = flatten(fonts.document.body).flatMap((block) => (block.kind === 'paragraph' ? [plainText(block.runs)] : []))
    expect(fonts.expect.exactText).toEqual(paragraphs)
    expect(fonts.expect.exactText).toContain('äöüÄÖÜß · éèçàœÉ · CHF 1’234.50 · € 12,00 · Zażółć gęślą jaźń')
  })

  // The decimals fixture exists for values JavaScript's Number would change;
  // if none of them changed, it would prove nothing about exactness.
  test('decimals holds values that a Number would not print back the same', () => {
    expect(String(Number('9007199254740993'))).not.toBe('9007199254740993')
    expect(String(Number('99999999999999.9999'))).not.toBe('99999999999999.9999')
    expect(decimals.expect.exactText).toEqual(expect.arrayContaining(['99999999999999.9999', '9007199254740993', '-0.01', '0.00', 'CHF 1’234.50']))
  })

  // The valid image must be valid -- else an engine's refusal of it would be
  // right -- and the invalid one must not be, named so the refusal can be
  // checked against it.
  test('images draws a decodable PNG, and image-invalid has bytes no decoder accepts', () => {
    const [image] = flatten(images.document.body).filter((block) => block.kind === 'image')
    const bytes = image!.asset.bytes
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    expect([...bytes.subarray(1, 4)]).toEqual([0x50, 0x4e, 0x47])
    const [width, height] = [view.getUint32(16), view.getUint32(20)]
    const idat = bytes.subarray(41, 41 + view.getUint32(33))
    expect(inflateSync(idat)).toHaveLength(height * (1 + 3 * width))
    expect(images.expect.images).toEqual([{ kind: 'raster', width: 128, height: 64 }])

    const [invalid] = flatten(imageInvalid.document.body).filter((block) => block.kind === 'image')
    expect([...invalid!.asset.bytes.subarray(0, 4)]).not.toEqual([0x89, 0x50, 0x4e, 0x47])
    expect(imageInvalid.expect.refusal).toEqual({ code: 'invalid-asset', subject: invalid!.asset.id })
  })

  // An approved SVG is the drawing cleanSvg writes, and the renderer draws
  // nothing else (0030): a drawing here that cleaning would change would be
  // refused by a correct renderer, and its fixture would teach nothing. Each
  // is what cleaning writes, and cleans to itself with nothing removed.
  test('the SVG drawings are what cleanSvg writes, and the drawing as saved is not', () => {
    for (const bytes of [SVG_MARK, SVG_WINDOW, SVG_BOUND]) {
      const cleaned = cleanSvg(bytes)
      expect(cleaned.ok && { bytes: [...cleaned.bytes], removed: cleaned.removed }).toEqual({ bytes: [...bytes], removed: [] })
      expect(checkSvg(bytes).ok).toBe(true)
    }
    // The drawing as saved is the mark, and not in the form approval writes: refused at print, with nothing the matter with it but that.
    const saved = cleanSvg(SVG_AS_SAVED)
    expect(saved.ok && [...saved.bytes]).toEqual([...SVG_MARK])
    expect(checkSvg(SVG_AS_SAVED)).toMatchObject({ ok: false, code: 'unsupported' })
    expect(svgAsSaved.expect.refusal).toEqual({ code: 'invalid-asset', subject: 'mark-as-saved' })
  })

  // Each drawing is expected as vectors, twice in the body and once in the
  // page header of each of its three pages, and the window is drawn through
  // a clip path, the shape a reader that counted soft masks would see.
  test('the SVG fixtures expect each drawing as vectors in the body and the page header, the window through a clip path', () => {
    for (const fixture of [svgMark, svgWindow]) {
      expect(
        fixture.expect.images.map(({ kind }) => kind),
        fixture.id,
      ).toEqual(['vector', 'vector'])
      expect(
        fixture.expect.pageRegionImages.map(({ kind }) => kind),
        fixture.id,
      ).toEqual(['vector'])
      expect(
        flatten(fixture.document.body).flatMap((block) => (block.kind === 'image' ? [block.fit] : [])),
        fixture.id,
      ).toEqual(['contain', 'cover'])
      expect(fixture.expect, fixture.id).toMatchObject({ minPagesExpected: 3, maxPagesExpected: 3, noEmptyPages: true })
    }
    expect(new TextDecoder().decode(SVG_WINDOW)).toContain('clip-path="url(#c1)"')
  })
})

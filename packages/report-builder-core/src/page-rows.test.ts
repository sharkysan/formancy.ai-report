import { componentAt, emptyReport, mmToPt, ptToMm, validateReport } from '@formancy/report-spec'
import type { Component, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { pageBlocks } from './page-blocks.js'
import { alignmentOf } from './page-align.js'
import { besideLands, besideWhy, rowEdges } from './page-rows.js'
import { pageParts } from './questions.js'
import { editorOver, richReport } from './test-support.js'

/**
 * Parts beside each other (0138): one put to the left or the right of
 * another, the edge between them, a part in the middle or at the right, and
 * a row taken apart, by somebody who never heard of a columns block.
 */

const text = (id: string, words: string, more: object = {}): Component => ({ id, kind: 'text', content: [{ kind: 'text', text: words }], ...more })
const gap = (id: string, height: number): Component => ({ id, kind: 'spacer', height })
const table = richReport().regions.body.find(({ kind }) => kind === 'table') as Component
const LOGO = { width: mmToPt(30), height: mmToPt(20) }
const logo = (more: object = {}): Component => ({
  id: 'logo',
  kind: 'image',
  name: 'Logo',
  source: { kind: 'asset', asset: 'logo' },
  fit: 'contain',
  ...LOGO,
  ...more,
})

function page(regions: Partial<ReportDefinition['regions']>, styles: ReportDefinition['styles'] = []): ReportDefinition {
  const rich = richReport()
  const base = emptyReport('page', 'Page', 'en')
  const { datasets, parameters, aggregates, assets } = rich
  const report: ReportDefinition = {
    ...base,
    datasets,
    parameters,
    aggregates,
    assets,
    styles: [...rich.styles, ...styles],
    regions: { ...base.regions, ...regions },
  }
  const outcome = validateReport(report)
  if (!outcome.valid) throw new Error(outcome.errors.map(({ code, path, message }) => `${code} ${path} ${message}`).join(', '))
  return report
}

/** A logo, the sender under it, an address beside the facts, the table, and two sentences. */
const letter = (): ReportDefinition =>
  page({
    reportHeader: [
      logo(),
      gap('sender-gap', 12),
      text('sender', 'Formancy AG', { name: 'Sender' }),
      gap('top-gap', 18),
      {
        id: 'top',
        kind: 'columns',
        columns: [
          { width: 'fill', components: [{ id: 'address', kind: 'section', name: 'Address', components: [text('customer', 'Meier'), text('city', 'Bern')] }] },
          { width: mmToPt(60), components: [text('facts', 'Invoice 7', { name: 'Facts' })] },
        ],
      },
    ],
    body: [gap('body-gap', 10), table],
    summary: [gap('terms-gap', 10), text('terms', 'Payable in 30 days'), gap('thanks-gap', 6), text('thanks', 'Thank you')],
  })

/** The page as somebody reads it: each line from its top, what stands beside each other with its widths in millimetres, an empty column as "-". */
function read({ regions }: ReportDefinition): readonly string[] {
  const said = (component: Component): string =>
    component.kind === 'columns'
      ? component.columns
          .map(({ width, components }) => `${width === 'fill' ? 'rest' : String(Math.round(ptToMm(width)))}:${components.map(said).join('+') || '-'}`)
          .join(' | ')
      : component.kind === 'spacer'
        ? String(component.height)
        : component.kind === 'section' && component.name === undefined
          ? `(${component.components.map(said).join('+')})`
          : component.id
  return [...regions.reportHeader, ...regions.body, ...regions.summary].map(said)
}

const over = (report: ReportDefinition) => {
  const { editor, session } = editorOver(report)
  const blocks = () => pageBlocks(editor.state())
  return { editor, session, blocks, lines: () => read(session.document()), names: () => pageParts(editor.state()).page.map(({ name }) => name) }
}

describe('a part put beside another', () => {
  test('stands in a row with it, each half of the page, and is selected still, in one undo step', () => {
    const { editor, session, lines, names } = over(letter())
    const before = session.document()
    editor.dispatch({ type: 'select', id: 'logo' })
    expect(editor.dispatch({ type: 'putBeside', key: 'logo', beside: 'sender', side: 'right' }).ok).toBe(true)
    // The white that was over the sender is gone with what it was to: the row begins where the logo did.
    expect(lines().slice(0, 2)).toEqual(['82:sender | rest:logo', '18'])
    expect([editor.state().selection, editor.state().status.text]).toEqual([{ id: 'logo' }, '“Logo” stands beside “Sender” now.'])
    expect(names().slice(0, 4)).toEqual(['Sender', 'Logo', 'Address', 'Facts'])
    editor.dispatch({ type: 'undo' })
    expect(session.document()).toEqual(before)
  })

  test('stands to its left as well, and in a row that is there already takes a column of its own', () => {
    const { editor, lines } = over(letter())
    editor.dispatch({ type: 'putBeside', key: 'terms', beside: 'thanks', side: 'left' })
    expect(lines().slice(-1)).toEqual(['82:(terms) | rest:thanks'])
    editor.dispatch({ type: 'putBeside', key: 'logo', beside: 'address', side: 'left' })
    // As wide as it is, out of the column it is put beside: the facts at the right stand where they stood.
    expect(lines().at(3)).toBe('30:logo | rest:address | 60:facts')
    editor.dispatch({ type: 'putBeside', key: 'sender', beside: 'facts', side: 'left' })
    // Of sixty millimetres there are none for a sentence and five free: from there on all have their share.
    expect(lines().at(-1)).toBe('82:(terms) | rest:thanks')
  })

  // Half the page each, a sender of one long line was broken in two with room
  // to spare beside a small logo.
  test('leaves the other its words on one line, where both have room, and says where it lands', () => {
    const report = letter()
    const { editor, lines, blocks } = over(report)
    const printed = { widths: { sender: { line: mmToPt(113.4), word: mmToPt(20) } } }
    const lands = besideLands(report, blocks(), 'logo', 'sender', 'right', printed)
    expect(typeof lands === 'string' ? lands : [ptToMm(lands.left), ptToMm(lands.width)].map(Math.round)).toEqual([119, 51])
    editor.dispatch({ type: 'putBeside', key: 'logo', beside: 'sender', side: 'right', printed })
    expect(lines()[0]).toBe('114:sender | rest:logo')
    // Where there is no room for both, the short one keeps its line and the long one breaks.
    const other = over(letter())
    other.editor.dispatch({
      type: 'putBeside',
      key: 'terms',
      beside: 'thanks',
      side: 'left',
      printed: { widths: { terms: { line: mmToPt(150) }, thanks: { line: mmToPt(50) } } },
    })
    expect(other.lines().at(-1)).toBe('115:(terms) | rest:thanks')
  })

  // "Rec/hnu/ng": a sentence beside the invoice's facts took its room from them, and the address had a hand's width free.
  test('takes room from where there is some, breaks the long one first, and no word', () => {
    const put = (widths: Readonly<Record<string, number>>, words: Readonly<Record<string, number>> = {}): string | undefined => {
      const { editor, lines } = over(letter())
      const printed = Object.fromEntries(Object.entries(widths).map(([id, line]) => [id, { line: mmToPt(line), word: mmToPt(words[id] ?? 10) }]))
      const outcome = editor.dispatch({ type: 'putBeside', key: 'terms', beside: 'facts', side: 'right', printed: { widths: printed } })
      return outcome.ok ? lines().find((line) => line.includes('facts')) : outcome.message
    }
    // A hundred and sixty millimetres are for the three: each has its line, and the address gives what is missing.
    expect(put({ customer: 30, city: 12, facts: 45, terms: 70 })).toBe('rest:address | 45:facts | 70:terms')
    // For four hundred there is no room: the short ones keep their lines.
    expect(put({ customer: 30, city: 12, facts: 45, terms: 300 })).toBe('rest:address | 45:facts | 85:terms')
    expect(put({ customer: 30, city: 12, facts: 45, terms: 300 }, { customer: 30, facts: 45, terms: 90 })).toBe(
      'There is no room for “Payable in 30 days” beside “Facts”.',
    )
  })

  test('stands at the right of its column where it is let go there', () => {
    const { editor, lines } = over(letter())
    editor.dispatch({ type: 'putBeside', key: 'logo', beside: 'sender', side: 'right', printed: { align: 'right' } })
    expect(lines()[0]).toBe('82:sender | rest:rest:- | 30:logo')
  })

  // The list went on showing the part that was open before: the bar and the outline were the other's.
  test('is selected, whatever was, but for something in itself', () => {
    const { editor } = over(letter())
    editor.dispatch({ type: 'select', id: 'terms' })
    editor.dispatch({ type: 'putBeside', key: 'logo', beside: 'facts', side: 'left' })
    expect(editor.state().selection).toEqual({ id: 'logo' })
    editor.dispatch({ type: 'select', id: 'city' })
    editor.dispatch({ type: 'putBeside', key: 'address', beside: 'facts', side: 'right' })
    expect(editor.state().selection).toEqual({ id: 'city' })
    editor.dispatch({ type: 'alignOnPage', key: 'thanks', align: 'right' })
    expect(editor.state().selection).toEqual({ id: 'thanks' })
  })

  // Side by side, two sentences nobody named read as one line, a total's word
  // and its amount: one part, which could never be taken apart again.
  test('stays a part of its own beside another nobody named', () => {
    const { editor, names, lines } = over(letter())
    editor.dispatch({ type: 'putBeside', key: 'terms', beside: 'thanks', side: 'left' })
    expect(names().slice(-2)).toEqual(['Payable in 30 days', 'Thank you'])
    expect(editor.dispatch({ type: 'moveOnPage', key: 'terms', place: 4 }).ok).toBe(true)
    // What it was wrapped in to be told apart goes with the row.
    expect(
      lines()
        .slice(-3)
        .map((line) => line.replace(/^[\d.]+$/, 'white')),
    ).toEqual(['terms', 'white', '82:- | rest:thanks'])
  })

  test('changes sides within its row, each with its width', () => {
    const { editor, lines } = over(letter())
    editor.dispatch({ type: 'putBeside', key: 'address', beside: 'facts', side: 'right' })
    expect(lines()[4]).toBe('60:facts | rest:address')
    const outcome = editor.dispatch({ type: 'putBeside', key: 'address', beside: 'facts', side: 'right' })
    expect(outcome.ok ? '' : outcome.message).toBe('It stands there already.')
  })

  test('as wide as a picture it holds, and refused where there is no room for that', () => {
    const wide = page({ summary: [text('terms', 'Terms'), logo({ width: mmToPt(120), height: mmToPt(20) })] })
    const { editor, lines, blocks } = over(wide)
    expect(besideWhy(wide, blocks(), 'logo', 'terms')).toBeNull()
    editor.dispatch({ type: 'putBeside', key: 'logo', beside: 'terms', side: 'right' })
    expect(lines()).toEqual(['45:terms | rest:logo'])
    const full = page({ summary: [text('terms', 'Terms'), logo({ width: mmToPt(165), height: mmToPt(20) })] })
    const other = over(full)
    expect(besideWhy(full, other.blocks(), 'logo', 'terms')).toBe('room')
    const outcome = other.editor.dispatch({ type: 'putBeside', key: 'logo', beside: 'terms', side: 'right' })
    expect(outcome.ok ? '' : outcome.message).toBe('There is no room for “Logo” beside “Terms”.')
  })

  test('is refused beside a table, itself, and in a row of four, and changes nothing', () => {
    const { editor, session, blocks } = over(letter())
    const before = session.document()
    expect(besideWhy(before, blocks(), 'logo', table.id)).toBe('table')
    expect(besideWhy(before, blocks(), table.id, 'logo')).toBe('table')
    const outcome = editor.dispatch({ type: 'putBeside', key: 'logo', beside: table.id, side: 'right' })
    expect(outcome.ok ? '' : outcome.message).toBe('A table needs the whole width: nothing stands beside it.')
    expect(editor.dispatch({ type: 'putBeside', key: 'logo', beside: 'logo', side: 'right' }).ok).toBe(false)
    expect(editor.dispatch({ type: 'putBeside', key: 'logo', beside: 'nobody', side: 'right' }).ok).toBe(false)
    expect(session.document()).toBe(before)
    for (const key of ['logo', 'sender']) editor.dispatch({ type: 'putBeside', key, beside: 'facts', side: 'right' })
    expect(besideWhy(session.document(), blocks(), 'terms', 'facts')).toBe('full')
  })
})

describe('a part taken out of a row', () => {
  // "What stands beside each other moves together" left no way to take a logo
  // back out from beside the sender.
  test('goes alone, and what stays stands where it stood, or by itself again where that is the left', () => {
    const { editor, lines } = over(letter())
    expect(editor.dispatch({ type: 'moveOnPage', key: 'address', place: 3 }).ok).toBe(true)
    expect(lines().slice(4, 7)).toEqual(['rest:- | 60:facts', '10', 'address'])
    const other = over(letter())
    other.editor.dispatch({ type: 'moveOnPage', key: 'facts', place: 2 })
    expect(other.lines().slice(3, 7)).toEqual(['18', 'facts', '18', 'address'])
  })

  test('up and down lead out of the row, over and under it, and the whole row goes by its own key', () => {
    const { editor, lines, blocks } = over(letter())
    editor.dispatch({ type: 'moveOnPage', key: 'top', place: 1 })
    expect(
      blocks()
        .map(({ key }) => key)
        .slice(0, 3),
    ).toEqual(['logo', 'top', 'sender'])
    expect(lines().some((line) => line === 'rest:address | 60:facts')).toBe(true)
  })

  // The invoice's facts stood three centimetres to the left of where they had, after a logo had been there and was gone.
  test('gives the room it had among others back to the one it took it from', () => {
    const { editor, lines } = over(letter())
    editor.dispatch({ type: 'putBeside', key: 'logo', beside: 'address', side: 'right' })
    expect(lines().at(3)).toBe('50:address | rest:logo | 60:facts')
    editor.dispatch({ type: 'moveOnPage', key: 'logo', place: 1 })
    expect(lines().find((line) => line.includes('facts'))).toBe('rest:address | 60:facts')
  })

  // A logo at the right of a column as wide as itself had no room before it, and the page was printed no more.
  test('has some room before it at the right of its column, however narrow that is made', () => {
    const { editor, session, lines } = over(letter())
    editor.dispatch({ type: 'putBeside', key: 'logo', beside: 'facts', side: 'left', printed: { align: 'right' } })
    expect(lines().at(3)).toBe('rest:address | 31:rest:- | 30:logo | 60:facts')
    expect(rowEdges(session.document(), pageBlocks(editor.state()), 'en').map(({ least }) => Math.round(ptToMm(least)))).toEqual([10, 31])
  })

  // Put to the left of the facts it took its room from them, and gave it to the address as it left: they never came back.
  test('takes its room from the one at its left on either side, and leaves both as they were', () => {
    for (const [beside, side] of [
      ['facts', 'left'],
      ['address', 'right'],
      ['facts', 'right'],
      ['address', 'left'],
    ] as const) {
      const { editor, session, lines } = over(letter())
      const facts = (): number => rowEdges(session.document(), pageBlocks(editor.state()), 'en').at(-1)?.right ?? 0
      expect([side, Math.round(ptToMm(facts()))]).toEqual([side, 60])
      editor.dispatch({ type: 'putBeside', key: 'logo', beside, side, printed: { widths: { facts: { line: mmToPt(20) } } } })
      if (beside === 'facts' && side === 'left') expect(lines().at(3)).toBe('rest:address | 30:logo | 60:facts')
      editor.dispatch({ type: 'moveOnPage', key: 'logo', place: 1 })
      expect(lines().find((line) => line.includes('facts'))).toBe('rest:address | 60:facts')
    }
  })

  test('leaves its column to the next that is put there', () => {
    const { editor, lines } = over(letter())
    editor.dispatch({ type: 'moveOnPage', key: 'address', place: 3 })
    editor.dispatch({ type: 'putBeside', key: 'logo', beside: 'facts', side: 'left' })
    expect(lines().some((line) => line === 'rest:logo | 60:facts')).toBe(true)
  })
})

describe('the edge between two', () => {
  test('is said with both widths, and moved, what fills the rest filling it still', () => {
    const { editor, session, blocks, lines } = over(letter())
    const edges = () => rowEdges(session.document(), blocks(), 'en')
    expect(edges().map(({ row, after, left, right, label }) => [row, after, Math.round(ptToMm(left)), Math.round(ptToMm(right)), label])).toEqual([
      ['top', 0, 110, 60, 'Width of “Address”'],
    ])
    expect(editor.dispatch({ type: 'setEdge', row: 'top', after: 0, millimetres: 100 }).ok).toBe(true)
    expect(lines()[4]).toBe('rest:address | 70:facts')
    expect(editor.state().status.text).toBe('Widths: 100 mm and 70 mm.')
    // With two that fill the page alike, the one that is moved gets a measure.
    editor.dispatch({ type: 'putBeside', key: 'terms', beside: 'thanks', side: 'left' })
    editor.dispatch({ type: 'setEdge', row: blocks().at(-1)?.key ?? '', after: 0, millimetres: 62.5 })
    expect(lines().at(-1)).toBe('63:(terms) | rest:thanks')
  })

  test('stops where a picture has no room, and ten millimetres from the end', () => {
    const { editor, session, blocks } = over(letter())
    editor.dispatch({ type: 'putBeside', key: 'logo', beside: 'sender', side: 'right' })
    const [edge] = rowEdges(session.document(), blocks(), 'en')
    expect([edge?.least, edge?.most].map((width) => Math.round(ptToMm(width ?? 0)))).toEqual([10, 135])
    const before = session.document()
    const outcome = editor.dispatch({ type: 'setEdge', row: edge?.row ?? '', after: 0, millimetres: 150 })
    expect(outcome.ok ? '' : outcome.message).toBe('Between 10 and 135 mm fit here.')
    for (const after of [1, -1]) expect(editor.dispatch({ type: 'setEdge', row: edge?.row ?? '', after, millimetres: 50 }).ok).toBe(false)
    expect(session.document()).toBe(before)
  })
})

describe('left, middle and right', () => {
  const aligned = (report: ReportDefinition, id: string) => report.styles.find((style) => style.id === componentAt(report, id)?.component.style)?.align

  // A style is every text's that has it: the total went to the right with the title.
  test('is a text’s alone, by a style of its own, one for all that look so, and back again', () => {
    const report = page({ summary: [text('one', 'One', { style: 'loud' }), text('two', 'Two', { style: 'loud' }), text('three', 'Three')] }, [
      { id: 'loud', bold: true, size: 14 },
    ])
    const { editor, session } = over(report)
    for (const key of ['one', 'three']) editor.dispatch({ type: 'alignOnPage', key, align: 'right' })
    expect(['one', 'two', 'three'].map((id) => aligned(session.document(), id))).toEqual(['right', undefined, 'right'])
    expect(session.document().styles.find(({ id }) => id === componentAt(session.document(), 'one')?.component.style)).toMatchObject({ bold: true, size: 14 })
    const styles = session.document().styles.length
    editor.dispatch({ type: 'alignOnPage', key: 'two', align: 'right' })
    expect(session.document().styles).toHaveLength(styles)
    editor.dispatch({ type: 'alignOnPage', key: 'one', align: 'left' })
    expect(componentAt(session.document(), 'one')?.component.style).toBe('loud')
    editor.dispatch({ type: 'alignOnPage', key: 'three', align: 'left' })
    expect(componentAt(session.document(), 'three')?.component.style).toBeUndefined()
  })

  // "Bäckerei Müller AGRechnung": at the right of its column a word ran into the next one's.
  test('leaves something free between two beside each other, where nothing was', () => {
    const { editor, session } = over(letter())
    editor.dispatch({ type: 'alignOnPage', key: 'address', align: 'right' })
    expect(componentAt(session.document(), 'top')?.component).toMatchObject({ gap: mmToPt(5) })
  })

  test('is every text of a part, and said once', () => {
    const { editor, session } = over(letter())
    editor.dispatch({ type: 'alignOnPage', key: 'address', align: 'center' })
    expect(['customer', 'city'].map((id) => aligned(session.document(), id))).toEqual(['center', 'center'])
    expect(editor.state().status.text).toBe('“Address” stands in the middle now.')
    editor.dispatch({ type: 'undo' })
    expect(aligned(session.document(), 'city')).toBeUndefined()
  })

  test('puts a picture there with room beside it, and takes that away again', () => {
    const { editor, session, blocks, lines } = over(letter())
    const now = () => {
      const part = blocks()[0]?.parts[0]
      return part === undefined ? null : alignmentOf(session.document(), part)
    }
    expect(now()).toBe('left')
    editor.dispatch({ type: 'alignOnPage', key: 'logo', align: 'right' })
    expect([lines()[0], now()]).toEqual(['rest:- | 30:logo', 'right'])
    editor.dispatch({ type: 'alignOnPage', key: 'logo', align: 'center' })
    expect([lines()[0], now()]).toEqual(['rest:- | 30:logo | rest:-', 'center'])
    editor.dispatch({ type: 'alignOnPage', key: 'logo', align: 'left' })
    expect([lines()[0], now()]).toEqual(['logo', 'left'])
    // Beside another it is within its own column.
    editor.dispatch({ type: 'putBeside', key: 'logo', beside: 'sender', side: 'right' })
    editor.dispatch({ type: 'alignOnPage', key: 'logo', align: 'right' })
    expect(lines()[0]).toBe('82:sender | rest:rest:- | 30:logo')
    editor.dispatch({ type: 'moveOnPage', key: 'logo', place: 1 })
    expect(lines().slice(0, 3)).toEqual(['sender', '18', 'rest:- | 30:logo'])
  })

  // At the right it stood in a column as wide as itself, and "there is no room for a larger picture".
  test('lets a picture grow where it stands, its column with it', () => {
    const { editor, lines } = over(letter())
    editor.dispatch({ type: 'alignOnPage', key: 'logo', align: 'right' })
    expect(editor.dispatch({ type: 'resizeImage', id: 'logo', larger: true }).ok).toBe(true)
    expect(lines()[0]).toBe('rest:- | 38:logo')
    editor.dispatch({ type: 'undo' })
    expect(lines()[0]).toBe('rest:- | 30:logo')
  })

  test('is not asked of a table, nor of what fills the page', () => {
    const { editor, session, blocks } = over(letter())
    const part = blocks()[3]?.parts[0]
    expect(part === undefined ? '' : alignmentOf(session.document(), part)).toBeNull()
    expect(editor.dispatch({ type: 'alignOnPage', key: table.id, align: 'right' }).ok).toBe(false)
    const full = page({ summary: [{ id: 'chart', kind: 'rectangle', name: 'Box', width: mmToPt(170), height: 20, stroke: '#000000' }] })
    const [block] = pageBlocks(editorOver(full).editor.state())
    expect(block?.parts[0] === undefined ? '' : alignmentOf(full, block.parts[0])).toBeNull()
  })
})

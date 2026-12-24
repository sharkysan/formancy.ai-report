/**
 * A run set below or above the line from what a person selected (0061):
 * the selection snapped to whole characters and split from its run, a bound
 * run set whole, and only the run a press set joined to the literal runs
 * beside it on its baseline; and the editor's action that makes a press
 * one edit through the session, or refuses it with the report unchanged.
 */
import type { ReportSession } from '@formancy/report-core'
import { componentAt, MAX_INLINES } from '@formancy/report-spec'
import type { Inline, ReportDefinition, TextComponent } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { setBaseline } from './baselines.js'
import type { ReportEditor } from './editor.js'
import type { EditorAction } from './model-actions.js'
import { editorOver, richReport } from './test-support.js'

const text = (value: string, baseline?: 'subscript' | 'superscript'): Inline => ({ kind: 'text', text: value, ...(baseline === undefined ? {} : { baseline }) })
const field: Inline = { kind: 'field', field: { dataset: 'header', field: 'power' } }

describe('setBaseline', () => {
  // A field's value is not known until print, so its run is set whole; a
  // literal one is, from a language whose field shows a translation.
  test('sets a run whole, and takes it back', () => {
    expect(setBaseline([text('10'), field], 1, 'superscript')).toEqual({ content: [text('10'), { ...field, baseline: 'superscript' }], at: 1 })
    expect(setBaseline([text('10'), { ...field, baseline: 'superscript' }], 1, null)).toEqual({ content: [text('10'), field], at: 1 })
    expect(setBaseline([text('a'), text('2')], 1, 'superscript')).toEqual({ content: [text('a'), text('2', 'superscript')], at: 1 })
  })

  // A pressed button sets its text back on the line: the run takes no
  // `baseline` key at all, which is how the format says "on the line", and
  // it joins the literal runs on the line beside it, so H2O is one run
  // again, and `at` says where the keyboard finds it.
  test('sets a run back on the line and joins it to its neighbours there', () => {
    const made = setBaseline([text('H'), text('2', 'subscript'), text('O')], 1, null)
    expect(made).toEqual({ content: [text('H2O')], at: 0 })
    expect(made.content[0]).not.toHaveProperty('baseline')
  })

  // A run set to the baseline of the run beside it is joined to it, so
  // the content stays in as few runs as it can; a bound run beside it is
  // never joined, as a value is no text, nor are two it did not touch.
  test('joins the run it set to a literal neighbour on the same baseline, and nothing else', () => {
    expect(setBaseline([text('x'), text('2', 'superscript'), text('3')], 2, 'superscript')).toEqual({ content: [text('x'), text('23', 'superscript')], at: 1 })
    expect(setBaseline([{ ...field, baseline: 'subscript' }, text('2')], 1, 'subscript')).toEqual({
      content: [{ ...field, baseline: 'subscript' }, text('2', 'subscript')],
      at: 1,
    })
    expect(setBaseline([text('Order '), text('No. '), field], 2, 'subscript').content.slice(0, 2)).toEqual([text('Order '), text('No. ')])
  })
})

describe('the setBaseline action', () => {
  /** The rich report with its introduction's text replaced by `content`. */
  function withIntro(content: readonly Inline[]): ReportDefinition {
    const report = richReport()
    const body = report.regions.body.map((component) => (component.id === 'intro' && component.kind === 'text' ? { ...component, content } : component))
    return { ...report, regions: { ...report.regions, body } }
  }

  /** The introduction's runs as the session has them. */
  const intro = (session: ReportSession): readonly Inline[] => (componentAt(session.document(), 'intro')?.component as TextComponent).content

  function opened(content: readonly Inline[]): { readonly editor: ReportEditor; readonly session: ReportSession } {
    const over = editorOver(withIntro(content))
    expect(over.editor.dispatch({ type: 'select', id: 'intro' }).ok).toBe(true)
    return over
  }

  // A press is one edit through the session, named in the history and
  // undone whole: an undo that took back half a split would leave a
  // formula with a run of nothing (0008). The keyboard stays on the button
  // it pressed, and pressed again over the same characters it takes them
  // back, the text one run as it was (0118).
  test('sets what is selected in the sentence in one undo step, and takes it back', () => {
    const { editor, session } = opened([text('H2O')])
    const press = { type: 'setBaseline', key: '/content', baseline: 'subscript', selected: { start: 1, end: 2, text: 'H2O' } } as const
    expect(editor.dispatch(press)).toEqual({ ok: true, then: { group: '/content', button: 0 } })
    expect(intro(session)).toEqual([text('H'), text('2', 'subscript'), text('O')])
    expect(editor.state().status.text).toBe('Set Text below the line.')
    expect(editor.state().history.undoLabel).toBe('Set below the line')
    expect(editor.dispatch({ type: 'undo' }).ok).toBe(true)
    expect(intro(session)).toEqual([text('H2O')])
    expect(editor.dispatch({ type: 'redo' }).ok).toBe(true)
    expect(intro(session)).toEqual([text('H'), text('2', 'subscript'), text('O')])
    expect(editor.dispatch(press)).toEqual({ ok: true, then: { group: '/content', button: 0 } })
    expect(intro(session)).toEqual([text('H2O')])
    expect(editor.state().status.text).toBe('Set Text back on the line.')
  })

  // Nothing selected is all of it, as a press with the caret in the text
  // has always been, and the button then says so.
  test('sets all of the sentence where nothing is selected, its button pressed while all of it stands so', () => {
    const { editor, session } = opened([text('see '), { kind: 'parameter', parameter: 'from' }])
    const pressed = () => {
      const [row] = editor.state().properties.rows
      return row !== undefined && 'group' in row ? row.group.actions.map((action) => action.pressed) : undefined
    }
    expect(pressed()).toEqual([false, false])
    expect(editor.dispatch({ type: 'setBaseline', key: '/content', baseline: 'superscript' }).ok).toBe(true)
    expect(intro(session)).toEqual([text('see ', 'superscript'), { kind: 'parameter', parameter: 'from', baseline: 'superscript' }])
    expect(pressed()).toEqual([false, true])
  })

  // A field's value is known only at print, so the characters selected in
  // its control mean nothing: the whole run is raised, Superscript's
  // button the keyboard's.
  test('sets a bound run whole, whatever its control had selected', () => {
    const { editor, session } = opened([text('10'), { kind: 'parameter', parameter: 'from' }])
    const outcome = editor.dispatch({ type: 'setBaseline', key: '/content/1', baseline: 'superscript', selected: { start: 0, end: 2, text: 'other' } })
    expect(outcome).toEqual({ ok: true, then: { group: '/content/1', button: 1 } })
    expect(intro(session)).toEqual([text('10'), { kind: 'parameter', parameter: 'from', baseline: 'superscript' }])
  })

  // A value the session refused stays in its field as typed, and the
  // selection a builder reads is of that text: applied to the report's,
  // its offsets would set the wrong characters below the line. Refused,
  // and said why, the report unchanged, with nothing selected in it too,
  // where the whole run would be set from a field that shows other text --
  // as is a selection no field could give, from a caller tsc never saw.
  test('refuses a selection of other text than the report holds', () => {
    const { editor, session } = opened([text('H2O')])
    for (const selected of [
      { start: 2, end: 2, text: 'H2SO4' },
      { start: 1, end: 2, text: 'H2SO4' },
    ]) {
      const stale = editor.dispatch({ type: 'setBaseline', key: '/content', baseline: 'subscript', selected })
      expect(stale, JSON.stringify(selected)).toMatchObject({ ok: false, code: 'invalid-value' })
      expect(editor.state().status.text).toBe(
        'Text shows what was typed, not what the report holds: commit it, or press Escape, before setting part of it below or above the line.',
      )
    }
    for (const selected of [null, 'H2O', { start: 2, end: 1, text: 'H2O' }, { start: 0, end: 9, text: 'H2O' }, { start: 0.5, end: 2, text: 'H2O' }]) {
      const action = { type: 'setBaseline', key: '/content', baseline: 'subscript', selected } as unknown as EditorAction
      expect(editor.dispatch(action), JSON.stringify(selected)).toMatchObject({ ok: false, code: 'invalid-value' })
    }
    expect(intro(session)).toEqual([text('H2O')])
    expect(editor.state().history.canUndo).toBe(false)
  })

  // In another language the field shows the translation, and a selection
  // of its characters means nothing in the report's own run: applied, its
  // offsets would set other characters off the line in every language, and
  // refused as a stale value, the person would be told to commit what they
  // never typed (0063). Part of a run is refused, saying where it is set,
  // the report unchanged; nothing or all of it selected sets the run whole,
  // in every language, as a run's other properties are.
  test('sets a run whole from another language, and refuses part of it there, saying where it is set', () => {
    const report = { ...withIntro([text('Water')]), translations: [{ locale: 'fr-CH', words: [{ word: 'Water', text: 'Eau' }], expressions: [] }] }
    const { editor, session } = editorOver(report)
    expect(editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' }).ok).toBe(true)
    expect(editor.dispatch({ type: 'select', id: 'intro' }).ok).toBe(true)
    const part = editor.dispatch({ type: 'setBaseline', key: '/content/0', baseline: 'subscript', selected: { start: 0, end: 1, text: 'Eau' } })
    expect(part).toMatchObject({ ok: false, code: 'unavailable' })
    expect(editor.state().status.text).toBe(
      "Part of Text is set below or above the line in the report's own language: switch to it, or select nothing to set all of Text.",
    )
    expect(intro(session)).toEqual([text('Water')])
    expect(editor.state().history.canUndo).toBe(false)
    for (const selected of [
      { start: 1, end: 1, text: 'Eau' },
      { start: 0, end: 3, text: 'Eau' },
    ]) {
      expect(editor.dispatch({ type: 'setBaseline', key: '/content/0', baseline: 'subscript', selected }), JSON.stringify(selected)).toMatchObject({ ok: true })
      expect(intro(session)).toEqual([text('Water', 'subscript')])
      expect(editor.dispatch({ type: 'undo' }).ok).toBe(true)
    }
    // A selection no field could give is refused there too, as in the report's own language.
    const action = { type: 'setBaseline', key: '/content/0', baseline: 'subscript', selected: null } as unknown as EditorAction
    expect(editor.dispatch(action)).toMatchObject({ ok: false, code: 'invalid-value' })
    expect(intro(session)).toEqual([text('Water')])
  })

  // A field gives back a line broken by CR LF, or by CR alone, as LF, as
  // the platform reads a text control's value: a run a host, a paste or a
  // proposal wrote so -- which the format takes and the renderer prints as
  // a line break -- would never show its field the text the report holds,
  // and every press on it was refused as a stale value no commit or Escape
  // could change. Set, the line breaks are LF, which print the same.
  test('sets the characters selected in a text that breaks its line with CR LF, as its field shows it', () => {
    const { editor, session } = opened([text('Water:\r\nH2O\rCO2')])
    const lowered = editor.dispatch({ type: 'setBaseline', key: '/content', baseline: 'subscript', selected: { start: 8, end: 9, text: 'Water:\nH2O\nCO2' } })
    expect(lowered.ok).toBe(true)
    expect(intro(session)).toEqual([text('Water:\nH'), text('2', 'subscript'), text('O\nCO2')])
  })

  // A key that names no run with a baseline to set -- past the content's
  // end, a page counter's, nothing at all, or of no text component -- and
  // a baseline the format does not have are refused, never thrown on, the
  // latter as a value that is none of the options, not as a name that
  // names nothing.
  test('refuses what names no run with a baseline, and a baseline the format lacks', () => {
    const { editor, session } = editorOver()
    expect(editor.dispatch({ type: 'select', id: 'page-of' }).ok).toBe(true)
    for (const key of ['/content/0', '/content/1', '/content/9', '/contents', 'content/0', 3]) {
      const action = { type: 'setBaseline', key, baseline: 'superscript' } as unknown as EditorAction
      expect(editor.dispatch(action), String(key)).toMatchObject({ ok: false, code: 'not-found' })
    }
    for (const baseline of ['sideways', null]) {
      const sideways = { type: 'setBaseline', key: '/content', baseline } as unknown as EditorAction
      expect(editor.dispatch(sideways), String(baseline)).toMatchObject({ ok: false, code: 'invalid-value' })
      expect(editor.state().status.text).toBe('Choose one of the options.')
    }
    expect(editor.dispatch({ type: 'select', id: 'order-code' }).ok).toBe(true)
    expect(editor.dispatch({ type: 'setBaseline', key: '/content/0', baseline: 'superscript' })).toMatchObject({ ok: false, code: 'not-found' })
    expect(editor.dispatch({ type: 'select', id: null }).ok).toBe(true)
    expect(editor.dispatch({ type: 'setBaseline', key: '/content/0', baseline: 'superscript' })).toMatchObject({ ok: false, code: 'not-found' })
    expect(session.canUndo()).toBe(false)
  })

  // A run's group is part of every text, and holds no Add or Remove: a
  // host that sends either for it is told so, about the text. Before 0061
  // a text had no groups and both were refused as naming nothing; the
  // refusal that followed the groups was the QR-bill's, which says a part
  // is part of every bill.
  test("refuses to add or remove a run's group, saying it is part of the text", () => {
    const { editor, session } = opened([text('from '), { kind: 'parameter', parameter: 'from' }])
    for (const type of ['addGroup', 'removeGroup'] as const) {
      expect(editor.dispatch({ type, key: '/content/1' }), type).toMatchObject({ ok: false, code: 'unavailable' })
      expect(editor.state().status.text).toBe('Part 2: Parameter is part of the text: it is added and removed in the text itself.')
    }
    expect(session.canUndo()).toBe(false)
  })

  // The state never offers a press that changes nothing -- a pressed
  // button sends `null` -- but a caller may send one: no empty step is
  // put in the history for it.
  test('refuses a press that would change nothing', () => {
    const { editor, session } = opened([text('a'), { kind: 'parameter', parameter: 'from', baseline: 'superscript' }])
    expect(editor.dispatch({ type: 'setBaseline', key: '/content/1', baseline: 'superscript' })).toMatchObject({ ok: false, code: 'unavailable' })
    expect(editor.state().status.text).toBe('Part 2: Parameter is set so already.')
    expect(session.canUndo()).toBe(false)
  })

  // A page's number takes no baseline, and an emptied text has no
  // character: the button is there, and says why nothing happened.
  test('refuses a text with nothing to set, and says so', () => {
    const report = richReport()
    const number: TextComponent = { id: 'number', kind: 'text', content: [{ kind: 'pageNumber' }] }
    const footed = editorOver({ ...report, regions: { ...report.regions, pageFooter: [number] } })
    expect(footed.editor.dispatch({ type: 'select', id: 'number' }).ok).toBe(true)
    for (const { editor, session } of [footed, opened([text('')])]) {
      expect(editor.dispatch({ type: 'setBaseline', key: '/content', baseline: 'subscript' })).toMatchObject({ ok: false, code: 'unavailable' })
      expect(editor.state().status.text).toBe('Text holds nothing that can be set below or above the line.')
      expect(session.canUndo()).toBe(false)
    }
  })

  // A split adds up to two runs, and a paragraph holds at most
  // MAX_INLINES: the validator refuses a split past it when the session
  // applies the edit, with its reason, and nothing changes (0008). A
  // check of its own here would be a second rule, which nobody would find
  // disagreeing with report-spec's.
  test('refuses a split past MAX_INLINES, the report unchanged', () => {
    const content = [...Array.from({ length: MAX_INLINES - 2 }, () => text('x', 'subscript')), text('H2O')]
    const { editor, session } = opened(content)
    const shown = `${'x'.repeat(MAX_INLINES - 2)}H2O`
    const at = shown.indexOf('2')
    const outcome = editor.dispatch({ type: 'setBaseline', key: '/content', baseline: 'superscript', selected: { start: at, end: at + 1, text: shown } })
    expect(outcome).toMatchObject({ ok: false, code: 'refused' })
    expect(intro(session)).toEqual(content)
    expect(session.canUndo()).toBe(false)
    expect(editor.state().status.text.startsWith('Text was not changed: ')).toBe(true)
  })
})

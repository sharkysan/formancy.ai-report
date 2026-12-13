import { componentAt, mmToPt } from '@formancy/report-spec'
import type { ReportDefinition, SigningPlaceComponent } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { EditorState } from './model.js'
import type { EditorOutcome } from './model-actions.js'
import type { PropertyField } from './model-properties.js'
import { markCaption } from './signing-place-fields.js'
import { editorOver, richReport } from './test-support.js'
import { editorText } from './text.js'

/**
 * A signing place's own properties in the editor (0094): its role, its
 * mark, its box and its caption a field each, every edit one
 * `updateComponent`, the mark bringing the palette's word with it while
 * the caption is that word, what the validator refuses refused on the
 * field typed in, and its words written in a language the report
 * declares.
 */

function ok(outcome: EditorOutcome): void {
  if (!outcome.ok) throw new Error(`refused: ${outcome.code} ${outcome.message}`)
}

/** The field labelled `label` in `state`'s panel. */
function field(state: EditorState, label: string): PropertyField {
  const found = state.properties.fields.find((candidate) => candidate.label === label)
  if (found === undefined) throw new Error(`no field ${label} in ${state.properties.fields.map((candidate) => candidate.label).join(', ')}`)
  return found
}

/** An editor over `report` with its place `id` selected, and that place as the session holds it. */
function selectedPlace(report: ReportDefinition = richReport(), id = 'customer-signs', locale: 'en' | 'de-CH' | 'fr-CH' = 'en') {
  const { editor, session } = editorOver(report, { locale })
  ok(editor.dispatch({ type: 'select', id }))
  const place = (): SigningPlaceComponent => componentAt(session.document(), id)?.component as SigningPlaceComponent
  return { editor, session, place }
}

/** An editor over the rich report, a German one, with the palette's place inserted at the top of its summary and selected. */
function insertedPlace(locale: 'en' | 'de-CH' | 'fr-CH' = 'en') {
  const { editor, session } = editorOver(richReport(), { locale })
  ok(editor.dispatch({ type: 'insert', kind: 'signingPlace', target: { region: 'summary', index: 0 } }))
  const place = (): SigningPlaceComponent => componentAt(session.document(), 'signing-place')?.component as SigningPlaceComponent
  return { editor, session, place }
}

describe('a signing place’s fields', () => {
  // Every property a place has but its id and its kind is a field, in the
  // order the record gives, each of the control it needs: one missing is
  // a property only JSON edits, and a role offered as a choice would be a
  // host's signers the builders do not know.
  test('are its role, its mark, its box in millimetres and its caption a field a run, then style and condition', () => {
    const { editor } = selectedPlace()
    expect(editor.state().properties.fields.map((candidate) => [candidate.key, candidate.label, candidate.kind, candidate.value, candidate.required])).toEqual([
      ['/signer', 'Signer’s role', 'text', 'customer', true],
      ['/mark', 'Mark', 'select', 'signature', true],
      ['/width', 'Width (mm)', 'length', '70.56', true],
      ['/height', 'Height (mm)', 'length', '12.7', true],
      ['/caption/0/text', 'Caption, part 1: Text', 'multiline', 'Signed for ', true],
      ['/caption/1', 'Caption, part 2: Field', 'binding', 'field:header:customer', true],
      ['/style', 'Style', 'style', '', false],
      ['/visibleWhen', 'Show only when', 'expression', '', false],
    ])
  })

  // The mark is a choice of SIGNING_MARKS, named in the editor's words; a
  // caption's field or parameter a choice of what the validator takes in
  // one -- the header's fields but an image, and the parameters, never a
  // detail field, which no row is current to read.
  test('offer the marks the format has, and bind a caption to the header’s fields and the parameters alone', () => {
    const { editor } = selectedPlace(richReport(), 'customer-signs', 'de-CH')
    expect(field(editor.state(), 'Eintrag').options?.map((option) => [option.value, option.label])).toEqual([
      ['signature', 'Unterschrift'],
      ['date', 'Datum'],
    ])
    expect(field(editor.state(), 'Beschriftung, Teil 2: Feld').options?.map((option) => [option.value, option.label])).toEqual([
      ['field:header:customer', 'Customer'],
      ['parameter:from', 'Parameter: From'],
    ])
  })

  // A caption prints on the line under its rule, where a run set off it
  // is refused (0061): its runs are fields alone, with no Subscript or
  // Superscript to press and be refused.
  test('give a caption’s runs no Subscript or Superscript', () => {
    const { editor } = selectedPlace()
    expect(editor.state().properties.rows.every((row) => 'field' in row)).toBe(true)
  })

  // Each edit is the place's own command, one step, the box written in
  // points from millimetres.
  test('write a role, a box and a caption, each one step', () => {
    const { editor, session, place } = selectedPlace()
    ok(editor.dispatch({ type: 'setProperty', key: '/signer', value: 'tenant' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/width', value: '60' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/caption/0/text', value: 'Signed by ' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/caption/1', value: 'parameter:from' }))
    expect(place()).toMatchObject({
      signer: 'tenant',
      width: mmToPt(60),
      caption: [
        { kind: 'text', text: 'Signed by ' },
        { kind: 'parameter', parameter: 'from' },
      ],
    })
    expect(session.revision()).toBe(4)
    expect(editor.state().history.undoLabel).toBe('Change Caption, part 2: Field')
  })
})

describe('a signing place’s mark', () => {
  // A date captioned "Unterschrift" prints wrong, and nobody wrote that
  // word: Date chosen for the palette's place writes the date's word, in
  // the report's language, in the same step, and the live region says so;
  // undone, both go back. Signature brings its word back the same way.
  test('brings the palette’s word for the other mark while the caption is the word for its own, in one step', () => {
    const { editor, session, place } = insertedPlace()
    const german = editorText('de-CH')
    expect(place().caption).toEqual([{ kind: 'text', text: german('default.signingCaption') }])
    ok(editor.dispatch({ type: 'setProperty', key: '/mark', value: 'date' }))
    expect(place()).toMatchObject({ mark: 'date', caption: [{ kind: 'text', text: german('default.signingDateCaption') }] })
    expect(editor.state().status.text).toBe('Changed Mark. Its caption was the word for a signature, so it is now the word for a date.')
    expect(session.revision()).toBe(2)
    ok(editor.dispatch({ type: 'undo' }))
    expect(place()).toMatchObject({ mark: 'signature', caption: [{ kind: 'text', text: german('default.signingCaption') }] })
    ok(editor.dispatch({ type: 'redo' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/mark', value: 'signature' }))
    expect(place()).toMatchObject({ mark: 'signature', caption: markCaption(session.document(), 'signature') })
    expect(editor.state().status.text).toBe('Changed Mark. Its caption was the word for a date, so it is now the word for a signature.')
  })

  // Nothing a person wrote is changed to fit a mark (0093): a caption of
  // their own words, one that reads a field, and the word for a signature
  // in another language than the report's are kept.
  test('keeps a caption a person wrote, one that reads a field, and another language’s word', () => {
    const { editor, place } = insertedPlace()
    ok(editor.dispatch({ type: 'setProperty', key: '/caption/0/text', value: 'Unterschrift Mieterin' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/mark', value: 'date' }))
    expect(place()).toMatchObject({ mark: 'date', caption: [{ kind: 'text', text: 'Unterschrift Mieterin' }] })
    expect(editor.state().status.text).toBe('Changed Mark.')
    ok(editor.dispatch({ type: 'setProperty', key: '/caption/0/text', value: editorText('en')('default.signingDateCaption') }))
    ok(editor.dispatch({ type: 'setProperty', key: '/mark', value: 'signature' }))
    expect(place().caption).toEqual([{ kind: 'text', text: 'Date' }])
    const read = selectedPlace()
    ok(read.editor.dispatch({ type: 'setProperty', key: '/mark', value: 'date' }))
    expect(read.place().caption).toEqual([
      { kind: 'text', text: 'Signed for ' },
      { kind: 'field', field: { dataset: 'header', field: 'customer' } },
    ])
  })
})

describe('a signing place refused', () => {
  // What the validator refuses is refused on the field typed in, in its
  // words, and the place is unchanged (0008): a role that is no field key,
  // a side under the least a mark needs, a box past the page, said in
  // millimetres.
  test('on the field typed in, in the validator’s words, the place unchanged', () => {
    const { editor, session, place } = selectedPlace()
    const before = place()
    expect(editor.dispatch({ type: 'setProperty', key: '/signer', value: 'the tenant' })).toMatchObject({ ok: false, code: 'refused' })
    expect(field(editor.state(), 'Signer’s role')).toMatchObject({ value: 'the tenant', error: expect.stringContaining('is not a field key') as string })
    expect(editor.dispatch({ type: 'setProperty', key: '/height', value: '3' })).toMatchObject({ ok: false, code: 'refused' })
    expect(field(editor.state(), 'Height (mm)').error).toMatch(/at least \d+ points a side/)
    expect(editor.dispatch({ type: 'setProperty', key: '/width', value: '500' })).toMatchObject({ ok: false, code: 'refused' })
    expect(field(editor.state(), 'Width (mm)').error).toBe('500 mm is more than the 170 mm the margins leave.')
    expect(editor.dispatch({ type: 'setProperty', key: '/signer', value: '' })).toMatchObject({ ok: false })
    expect(place()).toEqual(before)
    expect(session.revision()).toBe(0)
  })
})

describe('a signing place’s words in a language the report declares', () => {
  const declared = (): ReportDefinition => ({ ...richReport(), translations: [{ locale: 'fr-CH', words: [], expressions: [] }] })

  // The caption's literal run is the language's field, empty until
  // written, the report's word its placeholder; its role, mark, box and
  // bound run are the same fields in every language. Written, the word is
  // the translation's, and the place is the report's as it was.
  test('write a caption’s word as the language’s, the role, the mark and the box the same fields', () => {
    const { editor, session, place } = selectedPlace(declared())
    ok(editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' }))
    ok(editor.dispatch({ type: 'select', id: 'customer-signs' }))
    expect(field(editor.state(), 'Caption, part 1: Text')).toMatchObject({ value: '', placeholder: 'Signed for ', missing: true })
    expect(field(editor.state(), 'Signer’s role')).toMatchObject({ value: 'customer' })
    expect(field(editor.state(), 'Caption, part 2: Field')).toMatchObject({ value: 'field:header:customer' })
    const before = place()
    ok(editor.dispatch({ type: 'setProperty', key: '/caption/0/text', value: 'Signé pour ' }))
    expect(session.document().translations?.[0]?.words).toEqual([{ word: 'Signed for ', text: 'Signé pour ' }])
    expect(place()).toEqual(before)
  })
})

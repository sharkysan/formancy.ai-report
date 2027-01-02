import { componentAt, mmToPt, SIGNING_MARKS, validateReport } from '@formancy/report-spec'
import type { ReportDefinition, SigningPlaceComponent } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { EditorState } from './model.js'
import type { EditorOutcome } from './model-actions.js'
import type { PropertyField } from './model-properties.js'
import { MARK_WORDS } from './labels.js'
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

/**
 * What the validator says of `report` with its place `id` given `patch`,
 * at the pointer that ends in `property`: the sentence a refused edit of
 * that field shows, derived and never typed.
 */
function validatorSays(report: ReportDefinition, id: string, patch: Partial<SigningPlaceComponent>, property: string): string {
  const patched = JSON.parse(JSON.stringify(report), (_key, value: unknown) =>
    typeof value === 'object' && value !== null && (value as { id?: unknown }).id === id ? { ...value, ...patch } : value,
  ) as ReportDefinition
  const outcome = validateReport(patched)
  const error = outcome.valid ? undefined : outcome.errors.find((each) => each.path.endsWith(`/${property}`))
  if (error === undefined) throw new Error(`the validator takes ${id} with ${JSON.stringify(patch)}`)
  return error.message
}

/** An editor over `report`, by default the rich report, a German one, with the palette's place inserted at the top of its summary and selected. */
function insertedPlace(locale: 'en' | 'de-CH' | 'fr-CH' = 'en', report: ReportDefinition = richReport()) {
  const { editor, session } = editorOver(report, { locale })
  ok(editor.dispatch({ type: 'insert', kind: 'signingPlace', target: { region: 'summary', index: 0 } }))
  const place = (): SigningPlaceComponent => componentAt(session.document(), 'signing-place')?.component as SigningPlaceComponent
  return { editor, session, place }
}

describe('a signing place’s fields', () => {
  // Every property a place has but its id and its kind is a field, in the
  // order the record gives, each of the control it needs: one missing is
  // a property only JSON edits, and a role offered as a choice would be a
  // host's signers the builders do not know.
  test('are its role, its mark, its box in millimetres and its caption, then style, condition and name', () => {
    const { editor } = selectedPlace()
    expect(editor.state().properties.fields.map((candidate) => [candidate.key, candidate.label, candidate.kind, candidate.value, candidate.required])).toEqual([
      ['/signer', 'Signer’s role', 'text', 'customer', true],
      ['/mark', 'Mark', 'select', 'signature', true],
      ['/width', 'Width (mm)', 'length', '70.56', true],
      ['/height', 'Height (mm)', 'length', '12.7', true],
      ['/caption', 'Caption', 'sentence', 'Signed for \uE000', true],
      ['/caption/1', 'Caption, part 2: Field', 'binding', 'field:header:customer', true],
      ['/style', 'Style', 'style', '', false],
      ['/visibleWhen', 'Show only when', 'expression', '', false],
      ['/name', 'Name of this part', 'text', '', false],
    ])
  })

  // The mark is a choice of SIGNING_MARKS, named in the editor's words; a
  // caption's field, parameter or total a choice of what the validator takes
  // in one -- the header's fields but an image, the parameters and the
  // totals, never a detail field, which no row is current to read.
  test('offer the marks the format has, and bind a caption to the header’s fields, the parameters and the totals', () => {
    const { editor } = selectedPlace(richReport(), 'customer-signs', 'de-CH')
    const german = editorText('de-CH')
    expect(field(editor.state(), german('field.mark')).options?.map((option) => [option.value, option.label])).toEqual(
      SIGNING_MARKS.map((mark) => [mark, german(MARK_WORDS[mark])]),
    )
    expect(field(editor.state(), 'Beschriftung, Teil 2: Feld').options?.map((option) => [option.value, option.label])).toEqual([
      ['field:header:customer', 'Customer'],
      ['parameter:from', 'Parameter: From'],
      ['aggregate:total', 'Total: total'],
    ])
  })

  // A caption prints on the line under its rule, where a run set off it
  // is refused (0061): its words and what its value reads are fields
  // alone, with no Subscript or Superscript to press and be refused, where
  // a text's are groups with both.
  test('give a caption no Subscript or Superscript', () => {
    const { editor, place } = selectedPlace()
    expect(place().caption.map((run) => run.kind)).toEqual(['text', 'field'])
    const rows = editor.state().properties.rows
    expect(rows.filter((row) => 'field' in row && row.field.key.startsWith('/caption')).map((row) => ('field' in row ? row.field.key : ''))).toEqual([
      '/caption',
      '/caption/1',
    ])
    expect(rows.every((row) => 'field' in row)).toBe(true)
  })

  // Each edit is the place's own command, one step, the box written in
  // points from millimetres.
  test('write a role, a box and a caption, each one step', () => {
    const { editor, session, place } = selectedPlace()
    ok(editor.dispatch({ type: 'setProperty', key: '/signer', value: 'tenant' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/width', value: '60' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/caption', value: 'Signed by \uE000' }))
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
    ok(editor.dispatch({ type: 'setProperty', key: '/caption', value: 'Unterschrift Mieterin' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/mark', value: 'date' }))
    expect(place()).toMatchObject({ mark: 'date', caption: [{ kind: 'text', text: 'Unterschrift Mieterin' }] })
    expect(editor.state().status.text).toBe('Changed Mark.')
    ok(editor.dispatch({ type: 'setProperty', key: '/caption', value: editorText('en')('default.signingDateCaption') }))
    ok(editor.dispatch({ type: 'setProperty', key: '/mark', value: 'signature' }))
    expect(place().caption).toEqual([{ kind: 'text', text: 'Date' }])
    const read = selectedPlace()
    ok(read.editor.dispatch({ type: 'setProperty', key: '/mark', value: 'date' }))
    expect(read.place().caption).toEqual([
      { kind: 'text', text: 'Signed for ' },
      { kind: 'field', field: { dataset: 'header', field: 'customer' } },
    ])
  })

  // A caption that is still the palette's word in the report's own
  // language, but whose word a person has written in a language the
  // report declares, is theirs too: bringing the date's word would leave
  // their French unused, French lacking the new word, the French render
  // refused, and the live region saying what is untrue of the French
  // view. Chosen from the French view, Date changes the mark alone.
  test('keeps the palette’s word where a language the report declares has written its own for it', () => {
    const { editor, session, place } = insertedPlace('en', { ...richReport(), translations: [{ locale: 'fr-CH', words: [], expressions: [] }] })
    const german = editorText('de-CH')
    ok(editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' }))
    ok(editor.dispatch({ type: 'select', id: 'signing-place' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/caption/0/text', value: 'Signature de la locataire' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/mark', value: 'date' }))
    expect(place()).toMatchObject({ mark: 'date', caption: [{ kind: 'text', text: german('default.signingCaption') }] })
    expect(session.document().translations?.[0]?.words).toEqual([{ word: german('default.signingCaption'), text: 'Signature de la locataire' }])
    expect(editor.state().status.text).toBe('Changed Mark.')
  })

  // A part put on keeps each language whole (0154): the default a language
  // then holds is still the palette's word, so Date brings the date's word
  // and writes it in that language too.
  test('brings the date’s word where each language holds the default, and writes that word in each', () => {
    const { editor, session, place } = insertedPlace('en', { ...richReport(), translations: [{ locale: 'fr-CH', words: [], expressions: [] }] })
    const german = editorText('de-CH')
    const french = editorText('fr-CH')
    expect(session.document().translations?.[0]?.words).toContainEqual({
      word: german('default.signingCaption'),
      text: french('default.signingCaption'),
    })
    ok(editor.dispatch({ type: 'setProperty', key: '/mark', value: 'date' }))
    expect(place()).toMatchObject({ mark: 'date', caption: [{ kind: 'text', text: german('default.signingDateCaption') }] })
    expect(session.document().translations?.[0]?.words).toContainEqual({
      word: german('default.signingDateCaption'),
      text: french('default.signingDateCaption'),
    })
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
    expect(field(editor.state(), 'Signer’s role')).toMatchObject({
      value: 'the tenant',
      error: validatorSays(session.document(), 'customer-signs', { signer: 'the tenant' }, 'signer'),
    })
    expect(editor.dispatch({ type: 'setProperty', key: '/height', value: '3' })).toMatchObject({ ok: false, code: 'refused' })
    expect(field(editor.state(), 'Height (mm)').error).toBe(validatorSays(session.document(), 'customer-signs', { height: mmToPt(3) }, 'height'))
    expect(editor.dispatch({ type: 'setProperty', key: '/width', value: '500' })).toMatchObject({ ok: false, code: 'refused' })
    expect(field(editor.state(), 'Width (mm)').error).toBe('500 mm is more than the 170 mm the margins leave.')
    expect(editor.dispatch({ type: 'setProperty', key: '/signer', value: '' })).toMatchObject({ ok: false })
    expect(place()).toEqual(before)
    expect(session.revision()).toBe(0)
  })

  // A caption emptied, or typed as spaces, prints the rule with nothing
  // under it, which says nobody who signs (0100): refused on its field in
  // the validator's words, the typed text kept there and the place
  // unchanged; words typed over it are taken. The palette's word, which a
  // new place starts with in the report's own language, and the word a
  // date takes, are words in each language a builder writes them in: a
  // report in English, Swiss German and Swiss French, the editor in its
  // language.
  test('a caption emptied or typed as spaces, on its field, the palette’s word taken in every language', () => {
    const { editor, session, place } = insertedPlace()
    const before = place()
    for (const value of ['', '   ']) {
      expect(editor.dispatch({ type: 'setProperty', key: '/caption', value }), JSON.stringify(value)).toMatchObject({ ok: false, code: 'refused' })
      expect(field(editor.state(), 'Caption')).toMatchObject({
        value,
        error: validatorSays(session.document(), 'signing-place', { caption: [{ kind: 'text', text: value }] }, 'caption'),
      })
      expect(place()).toEqual(before)
    }
    ok(editor.dispatch({ type: 'setProperty', key: '/caption', value: 'Tenant' }))
    expect(place().caption).toEqual([{ kind: 'text', text: 'Tenant' }])
    for (const locale of ['en', 'de-CH', 'fr-CH'] as const) {
      const fresh = insertedPlace(locale, { ...richReport(), locale })
      const word = editorText(locale)
      expect(fresh.place().caption, locale).toEqual([{ kind: 'text', text: word('default.signingCaption') }])
      expect(validateReport(fresh.session.document()).valid, locale).toBe(true)
      ok(fresh.editor.dispatch({ type: 'setProperty', key: '/mark', value: 'date' }))
      expect(fresh.place().caption, `${locale}, a date`).toEqual([{ kind: 'text', text: word('default.signingDateCaption') }])
      expect(validateReport(fresh.session.document()).valid, `${locale}, a date`).toBe(true)
    }
  })
})

describe('a signing place’s words in a language the report declares', () => {
  const declared = (): ReportDefinition => ({ ...richReport(), translations: [{ locale: 'fr-CH', words: [], expressions: [] }] })

  // The caption's literal run is the language's field, empty until
  // written, the report's word its placeholder; its role, mark, box and
  // bound run are the same fields in every language, showing the place as
  // the report holds it and writing it there. Written, the word is the
  // translation's, and the place is the report's as it was; a width
  // written in French is the place's own, and no language's.
  test('write a caption’s word as the language’s, the role, the mark and the box the same fields', () => {
    const { editor, session, place } = selectedPlace(declared())
    const own = (key: string) => {
      const found = editor.state().properties.fields.find((candidate) => candidate.key === key)
      return [found?.label, found?.kind, found?.value, found?.missing ?? false]
    }
    const shown = ['/signer', '/mark', '/width', '/height', '/caption/1'].map(own)
    ok(editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' }))
    ok(editor.dispatch({ type: 'select', id: 'customer-signs' }))
    expect(field(editor.state(), 'Caption, part 1: Text')).toMatchObject({ value: '', placeholder: 'Signed for ', missing: true })
    expect(['/signer', '/mark', '/width', '/height', '/caption/1'].map(own)).toEqual(shown)
    const before = place()
    ok(editor.dispatch({ type: 'setProperty', key: '/caption/0/text', value: 'Signé pour ' }))
    expect(session.document().translations?.[0]?.words).toEqual([{ word: 'Signed for ', text: 'Signé pour ' }])
    expect(place()).toEqual(before)
    ok(editor.dispatch({ type: 'setProperty', key: '/width', value: '60' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/mark', value: 'date' }))
    expect(place()).toEqual({ ...before, width: mmToPt(60), mark: 'date' })
    expect(session.document().translations?.[0]?.words).toEqual([{ word: 'Signed for ', text: 'Signé pour ' }])
  })
})

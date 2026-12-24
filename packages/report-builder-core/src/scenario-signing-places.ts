/**
 * The builder scenarios about a signing place (0094): one inserted from
 * the palette by keyboard, where it prints once and nowhere else, and
 * undone; its role typed, and one that is no field key refused on its
 * field; its mark chosen, the palette's word following while the caption
 * is that word; its box changed in millimetres, a side under the least
 * refused; its caption's words written and its field bound to another;
 * its edits undone and redone; a signature and the date beside it
 * selected from their rows and their boxes; its caption written in a
 * language the report declares; and why a report that carries an
 * e-invoice, or holds every place it may, takes no more.
 *
 * Their own report, the scenario report given a visit's header -- a
 * customer and an inspector -- a parameter, and in its summary a columns
 * block of the customer's signature beside the customer's date, as the
 * flat handover sets its owner's.
 */
import { diagnose, translateWord } from '@formancy/report-core'
import { componentAt, emptyReport, MAX_SIGNING_PLACES, mmToPt, ptToMm, walkComponents } from '@formancy/report-spec'
import type { Component, ReportDefinition, SigningPlaceComponent } from '@formancy/report-spec'
import { MARK_WORDS } from './labels.js'
import { languageName, missingIn } from './languages.js'
import { PROPERTY_ROLES } from './model-properties.js'
import { invoicedScenarioReport } from './scenario-e-invoice.js'
import { body, scenarioReport } from './scenario-report.js'
import type { BuilderScenario, ScenarioQuery, ScenarioStep } from './scenario-steps.js'
import { contentLocale, editorText } from './text.js'
import type { EditorLocale } from './text.js'

const FRENCH = 'fr-CH'
const customer = { kind: 'field', field: { dataset: 'header', field: 'customer' } } as const

/** The customer's signature, captioned "Signed for" and the customer's name. */
const SIGNATURE: SigningPlaceComponent = {
  id: 'customer-signature',
  kind: 'signingPlace',
  signer: 'customer',
  mark: 'signature',
  width: 200,
  height: 40,
  caption: [{ kind: 'text', text: 'Signed for ' }, customer],
}

/** The customer's date, captioned with the palette's word for one. */
const DATE: SigningPlaceComponent = {
  id: 'customer-date',
  kind: 'signingPlace',
  signer: 'customer',
  mark: 'date',
  width: 140,
  height: 40,
  caption: [{ kind: 'text', text: 'Date' }],
}

/** The scenario report with a visit's header, a parameter, and the customer's two places side by side in its summary: a fresh copy. */
function signedReport(): ReportDefinition {
  const report = scenarioReport()
  const signed: ReportDefinition = {
    ...report,
    datasets: {
      header: {
        id: 'visit',
        fields: [
          { id: 'customer', type: 'string', label: 'Customer', nullable: false },
          { id: 'inspector', type: 'string', label: 'Inspector', nullable: false },
        ],
      },
    },
    parameters: [{ id: 'site', type: 'string', label: 'Site', required: false }],
    regions: {
      ...report.regions,
      summary: [
        {
          id: 'places',
          kind: 'columns',
          columns: [
            { width: 'fill', components: [SIGNATURE] },
            { width: 150, components: [DATE] },
          ],
        },
      ],
    },
  }
  return JSON.parse(JSON.stringify(signed)) as ReportDefinition
}

/** The signed report, written in French as well, with no word yet. */
function frenchReport(): ReportDefinition {
  return { ...signedReport(), translations: [{ locale: FRENCH, words: [], expressions: [] }] }
}

/** A report that holds every place a report may, its first inside a section, as the validator counts them. */
function fullReport(): ReportDefinition {
  const blank = emptyReport('full', 'Full', 'en')
  const places = Array.from({ length: MAX_SIGNING_PLACES }, (_, index): Component => ({ ...DATE, id: `place-${String(index + 1)}` }))
  const [held, ...loose] = places as [Component, ...Component[]]
  return { ...blank, regions: { ...blank.regions, body: [{ id: 'held', kind: 'section', components: [held] }, ...loose] } }
}

/** The French report with the signature's words written, as the scenario's field writes them. */
function signedInFrench(): ReportDefinition {
  const outcome = translateWord(frenchReport(), FRENCH, 'Signed for ', 'Signé pour ')
  if (!outcome.ok) throw new Error(outcome.message)
  return outcome.report
}

/** The place `id` holds, wherever it stands; undefined where it holds none. */
const placeIn = (report: ReportDefinition, id: string): SigningPlaceComponent | undefined => {
  const found = componentAt(report, id)?.component
  return found?.kind === 'signingPlace' ? found : undefined
}

/** How many places `report` holds, wherever they stand. */
const placesIn = (report: ReportDefinition): number => walkComponents(report).filter(({ component }) => component.kind === 'signingPlace').length

/** The scenarios about a signing place, their names in `locale`. */
export function signingPlaceScenarios(locale: EditorLocale): readonly BuilderScenario[] {
  const t = editorText(locale)
  const kind = t('kind.signingPlace')
  const tree = (name: string, selected?: boolean): ScenarioQuery => ({ role: 'treeitem', name, ...(selected === undefined ? {} : { selected }) })
  const box = (name: string): ScenarioQuery => ({ role: 'img', name })
  const button = (name: string): ScenarioQuery => ({ role: 'button', name })
  const textbox = (name: string): ScenarioQuery => ({ role: PROPERTY_ROLES.text, name })
  const length = (name: string): ScenarioQuery => ({ role: PROPERTY_ROLES.length, name: t('field.withUnit', { label: name, unit: t('unit.mm') }) })
  /** A place's row and box: its mark, its role and its caption as it prints. */
  const named = (mark: 'signature' | 'date', signer: string, caption: string): string => t('label.signingPlace', { mark: t(MARK_WORDS[mark]), signer, caption })
  const signature = named('signature', 'customer', 'Signed for [Customer]')
  const date = named('date', 'customer', 'Date')
  // A new place's caption is the report's language's word for a signature, whatever the editor's.
  const word = editorText(contentLocale(signedReport().locale))
  const fresh = named('signature', 'customer', word('default.signingCaption'))
  const role = textbox(t('field.signer'))
  const mark: ScenarioQuery = { role: PROPERTY_ROLES.select, name: t('field.mark') }
  const width = length(t('field.width'))
  const height = length(t('field.height'))
  const part = (n: number, run: 'text' | 'field'): string => t('field.textPart', { name: t('field.caption'), n, kind: t(`run.${run}`) })
  const said: ScenarioQuery = { role: 'status', name: '' }
  const problems: ScenarioQuery = { role: 'status', name: t('pane.problems') }
  const undo = button(t('action.undo'))
  const redo = button(t('action.redo'))
  const changed = (field: string): string => t('history.change', { field })
  const scenario = (name: string, report: () => ReportDefinition, steps: readonly ScenarioStep[]): BuilderScenario => ({ name, locale, report, steps })
  const holds = (says: string, id: string, check: (place: SigningPlaceComponent) => boolean): ScenarioStep => ({
    expect: 'document',
    says,
    check: (report) => {
      const place = placeIn(report, id)
      return place !== undefined && check(place)
    },
  })
  /** Signing place from the palette, by keyboard, after the body's spacer. */
  const insert: readonly ScenarioStep[] = [
    { do: 'click', ...button(t('pane.palette')) },
    { do: 'focus', role: 'menuitem', name: kind },
    { do: 'press', key: 'Enter' },
    { expect: 'present', role: 'dialog', name: t('places.insert', { kind }) },
    { do: 'focus', ...button(t('target.after', { where: t('region.body'), name: t('kind.spacer') })) },
    { do: 'press', key: 'Enter' },
  ]

  const french = languageName(FRENCH, locale)
  const switcher: ScenarioQuery = { role: 'combobox', name: t('language.label') }
  const signedFrench = named('signature', 'customer', 'Signé pour [Customer]')

  return [
    // A place comes in as any component does, from the palette through the
    // place chooser, which offers no region drawn on every page; the
    // default signs for the report's last role, and undo takes it away.
    scenario('insert a signing place from the palette by keyboard after the body’s last component, no page region offered, and undo it', signedReport, [
      { do: 'click', ...button(t('pane.palette')) },
      { do: 'focus', role: 'menuitem', name: kind },
      { do: 'press', key: 'Enter' },
      { expect: 'present', role: 'dialog', name: t('places.insert', { kind }) },
      { expect: 'absent', ...button(t('target.inside', { where: t('region.pageHeader') })) },
      { expect: 'absent', ...button(t('target.inside', { where: t('region.pageFooter') })) },
      { do: 'focus', ...button(t('target.after', { where: t('region.body'), name: t('kind.spacer') })) },
      { do: 'press', key: 'Enter' },
      { expect: 'focused', ...tree(fresh, true) },
      { expect: 'present', ...box(fresh) },
      holds('the body ends with a signature for the customer', 'signing-place', (place) => place.mark === 'signature' && place.signer === 'customer'),
      { expect: 'document', says: 'the new place is the body’s last', check: (report) => body(report).join() === 'findings,intro,notes,gap,signing-place' },
      { do: 'click', ...undo },
      { expect: 'document', says: 'the body is as it was', check: (report) => body(report).join() === 'findings,intro,notes,gap' },
      { expect: 'absent', ...tree(fresh) },
    ]),
    // A role is a field key a host maps to a person: typed, it is written
    // as typed; one with a space is refused on its field, in the
    // validator's words, and the place keeps the role it had.
    scenario('type a signer’s role, and refuse one that is no field key on its field', signedReport, [
      { do: 'click', ...tree(signature) },
      { expect: 'value', ...role, value: 'customer' },
      { do: 'fill', ...role, text: 'tenant' },
      holds('the signature is the tenant’s', 'customer-signature', (place) => place.signer === 'tenant'),
      { do: 'fill', ...role, text: 'the tenant' },
      { expect: 'invalid', ...role },
      holds('the signature is still the tenant’s', 'customer-signature', (place) => place.signer === 'tenant'),
    ]),
    // A date captioned with the word for a signature prints wrong, and
    // nobody wrote that word: choosing Date for a new place writes the
    // date's word with the mark, in one step, and says so. A caption a
    // person wrote is kept.
    scenario('choose Date for a place’s mark, its caption following while it is the palette’s word', signedReport, [
      ...insert,
      { do: 'choose', ...mark, option: t('mark.date') },
      { expect: 'text', ...said, text: t('status.captionToDate', { field: t('field.mark') }) },
      holds(
        'the new place is a date, captioned with the word for one',
        'signing-place',
        (place) =>
          place.mark === 'date' &&
          place.caption.length === 1 &&
          place.caption[0]?.kind === 'text' &&
          place.caption[0].text === word('default.signingDateCaption'),
      ),
      { do: 'click', ...tree(signature) },
      { do: 'choose', ...mark, option: t('mark.date') },
      { expect: 'text', ...said, text: t('status.changed', { field: t('field.mark') }) },
      holds(
        'the customer’s place is a date, its caption as written',
        'customer-signature',
        (place) => place.mark === 'date' && JSON.stringify(place.caption) === JSON.stringify(SIGNATURE.caption),
      ),
    ]),
    // A box is edited in millimetres and stored in points; a side under
    // the least a mark needs is refused on its field, the box unchanged.
    scenario('change a place’s box in millimetres, and refuse a side under the least on its field', signedReport, [
      { do: 'click', ...tree(signature) },
      { do: 'fill', ...width, text: '70' },
      holds('the signature is 70 mm wide', 'customer-signature', (place) => place.width === mmToPt(70)),
      { do: 'fill', ...height, text: '3' },
      { expect: 'invalid', ...height },
      holds('its height is as it was', 'customer-signature', (place) => place.height === SIGNATURE.height),
    ]),
    // A caption is one sentence, as a text is (0118): its field bound to
    // another of the header's, its words typed anew and the value put in
    // again, and the box named by what it prints now.
    scenario('write a caption’s words and bind its field to another of the header’s fields', signedReport, [
      { do: 'click', ...tree(signature) },
      { expect: 'value', ...textbox(t('field.caption')), value: 'Signed for [Customer]' },
      { do: 'choose', role: PROPERTY_ROLES.binding, name: part(2, 'field'), option: 'Inspector' },
      { expect: 'value', ...textbox(t('field.caption')), value: 'Signed for [Inspector]' },
      { do: 'fill', ...textbox(t('field.caption')), text: 'Inspected by ' },
      { do: 'click', ...button(t('field.insertValue', { name: t('field.caption') })) },
      { do: 'click', role: 'menuitem', name: 'Inspector' },
      { do: 'focus', ...undo },
      holds('the signature is captioned with the inspector', 'customer-signature', (place) => {
        const [words, field] = place.caption
        return words?.kind === 'text' && words.text === 'Inspected by ' && field?.kind === 'field' && field.field.field === 'inspector'
      }),
      { expect: 'present', ...box(named('signature', 'customer', 'Inspected by [Inspector]')) },
    ]),
    // Each edit is one step, named in the history: three undone, each
    // said, and redone.
    scenario('undo and redo a place’s role, its mark and its box', signedReport, [
      { do: 'click', ...tree(signature) },
      { do: 'fill', ...role, text: 'tenant' },
      { do: 'choose', ...mark, option: t('mark.date') },
      { do: 'fill', ...width, text: '70' },
      holds('the tenant’s date, 70 mm wide', 'customer-signature', (place) => place.signer === 'tenant' && place.mark === 'date' && place.width === mmToPt(70)),
      { do: 'click', ...undo },
      { expect: 'text', ...said, text: t('status.undone', { label: changed(t('field.width')) }) },
      { do: 'click', ...undo },
      { expect: 'text', ...said, text: t('status.undone', { label: changed(t('field.mark')) }) },
      { do: 'click', ...undo },
      { expect: 'text', ...said, text: t('status.undone', { label: changed(t('field.signer')) }) },
      holds('the customer’s signature as it was', 'customer-signature', (place) => JSON.stringify(place) === JSON.stringify(SIGNATURE)),
      { do: 'click', ...redo },
      { do: 'click', ...redo },
      { do: 'click', ...redo },
      { expect: 'text', ...said, text: t('status.redone', { label: changed(t('field.width')) }) },
      holds(
        'the tenant’s date, 70 mm wide, again',
        'customer-signature',
        (place) => place.signer === 'tenant' && place.mark === 'date' && place.width === mmToPt(70),
      ),
    ]),
    // A signature and its date side by side are two rows and two boxes,
    // each named by its mark and its role, each selecting its own
    // properties.
    scenario('select a signature place and the date beside it from their rows and their boxes', signedReport, [
      { do: 'click', ...tree(signature) },
      { expect: 'value', ...mark, value: 'signature' },
      { expect: 'value', ...width, value: String(ptToMm(SIGNATURE.width)) },
      { do: 'click', ...box(date) },
      { expect: 'present', ...tree(date, true) },
      { expect: 'value', ...mark, value: 'date' },
      { expect: 'value', ...textbox(t('field.caption')), value: 'Date' },
      { expect: 'document', says: 'selecting changes nothing', unchanged: true, check: (report) => placeIn(report, 'customer-date')?.mark === 'date' },
    ]),
    // In French, a caption's words are French fields, empty with the
    // report's word as placeholder, saying where it stands; written, the
    // problems lack it and the row is named by the French. The role is the
    // same field in every language.
    scenario('write a place’s caption in a language the report declares', frenchReport, [
      { do: 'choose', ...switcher, option: t('language.missing', { name: french, count: missingIn(diagnose(frenchReport()), FRENCH) }) },
      { expect: 'described', ...box(signature), text: t('canvas.missing', { language: french }) },
      { do: 'click', ...tree(signature) },
      { expect: 'value', ...textbox(part(1, 'text')), value: '' },
      { expect: 'described', ...textbox(part(1, 'text')), text: t('field.wordMissing', { language: french, count: 1 }) },
      { expect: 'value', ...role, value: 'customer' },
      { do: 'fill', ...textbox(part(1, 'text')), text: 'Signé pour ' },
      {
        expect: 'document',
        says: 'the caption’s words are written in French',
        check: (report) => report.translations?.[0]?.words.some((entry) => entry.word === 'Signed for ' && entry.text === 'Signé pour ') === true,
      },
      { expect: 'present', ...tree(signedFrench, true) },
      { expect: 'text', ...problems, text: `${t('pane.problems')} ${String(diagnose(signedInFrench()).length)}` },
    ]),
    // No party of an invoice signs it: Signing place, pressed, says so,
    // and the report holds no place.
    scenario('say why a report that carries an e-invoice holds no signing place', invoicedScenarioReport, [
      { do: 'click', ...button(t('pane.palette')) },
      { do: 'click', role: 'menuitem', name: kind },
      { expect: 'text', ...said, text: t('palette.signingInEInvoice') },
      { expect: 'document', says: 'the report holds no signing place', unchanged: true, check: (report) => placesIn(report) === 0 },
    ]),
    // A report holds at most so many places: pressed, Signing place says
    // so, the bound derived, and the report holds no more.
    scenario('say why a report that holds as many places as a report may takes no more', fullReport, [
      { do: 'click', ...button(t('pane.palette')) },
      { do: 'click', role: 'menuitem', name: kind },
      { expect: 'text', ...said, text: t('palette.signingFull', { count: MAX_SIGNING_PLACES }) },
      {
        expect: 'document',
        says: 'the report holds the places it held',
        unchanged: true,
        check: (report) => placesIn(report) === MAX_SIGNING_PLACES,
      },
    ]),
  ]
}

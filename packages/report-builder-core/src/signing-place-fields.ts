/**
 * A signing place's own properties as fields, one each, in the order the
 * pane shows them (0094): the role it signs for, its mark, its box and
 * its caption.
 *
 * `SIGNING_PLACE_PROPERTIES` is a table over every property
 * `SigningPlaceComponent` has, so a property added to the format without
 * its place here does not compile. Every edit is report-core's
 * `updateComponent`, through `propertyChange`; what the validator refuses
 * -- a role that is no field key, a side under `MIN_SIGNING_PLACE`, a box
 * past the page -- is refused on the field typed in, with its sentence.
 * The role, the mark and the box are the same in every language; the
 * caption's words are a language's fields (0063).
 */
import { updateComponent } from '@formancy/report-core'
import { SIGNING_MARKS } from '@formancy/report-spec'
import type { ComponentBase, Inline, ReportDefinition, SigningMark, SigningPlaceComponent } from '@formancy/report-spec'
import { choiceField, lengthField, textField } from './field-specs.js'
import type { FieldSpec } from './field-specs.js'
import { MARK_WORDS } from './labels.js'
import type { FieldContext, PanelSpec } from './property-fields.js'
import { captionFields } from './run-fields.js'
import { contentLocale, editorText } from './text.js'
import type { MessageId } from './text.js'

/** The word the palette writes under a place of each mark, in the report's language. */
const MARK_CAPTIONS: { readonly [M in SigningMark]: MessageId } = { signature: 'default.signingCaption', date: 'default.signingDateCaption' }

/** What the live region says when a mark brings its word with it. */
const BROUGHT: { readonly [M in SigningMark]: MessageId } = { signature: 'status.captionToSignature', date: 'status.captionToDate' }

/** The caption the palette writes under a place of `mark` in `report`: the report's language's word for it, one literal run. */
export function markCaption(report: ReportDefinition, mark: SigningMark): readonly Inline[] {
  return [{ kind: 'text', text: editorText(contentLocale(report.locale))(MARK_CAPTIONS[mark]) }]
}

/**
 * Whether `caption` is the palette's word for `mark` in `report`, and
 * nothing else, and no language the report declares has written its own
 * for that word: what a person has not written, in any language. A
 * translation is keyed by the word, so one written for it stands for
 * this caption too (0063). The palette's word in that language is still
 * the default (0154).
 */
function isMarkCaption(caption: readonly Inline[], report: ReportDefinition, mark: SigningMark): boolean {
  const [only, ...rest] = caption
  const [word] = markCaption(report, mark)
  if (rest.length !== 0 || only?.kind !== 'text' || only.baseline !== undefined || word?.kind !== 'text' || only.text !== word.text) return false
  // A language that holds the palette's word for that mark still holds a
  // default, not a person's words (0154). Any other translation is theirs.
  return !(report.translations ?? []).some((language) =>
    language.words.some((written) => written.word === word.text && written.text !== editorText(contentLocale(language.locale))(MARK_CAPTIONS[mark])),
  )
}

/**
 * A place's mark. Choosing the other mark for a place whose caption is
 * still the palette's word for the one it has, written in no other
 * language, writes the other's word with it, in the same step, and the
 * live region says so: a date captioned "Signature" prints wrong, and
 * nobody wrote that word. Any other caption is kept, since a person wrote
 * it, in the report's language or another.
 */
function markField(place: SigningPlaceComponent, { report, t }: FieldContext): FieldSpec {
  const options = SIGNING_MARKS.map((mark) => ({ value: mark, label: t(MARK_WORDS[mark]), stored: mark }))
  const field = choiceField('/mark', { id: 'field.mark' }, 'select', options, place.mark)
  return {
    ...field,
    change: (written) => {
      const mark = written as SigningMark
      const brings = mark !== place.mark && isMarkCaption(place.caption, report, place.mark)
      const patch = brings ? { mark, caption: markCaption(report, mark) } : { mark }
      return { command: (r) => updateComponent(r, place.id, 'signingPlace', patch), ...(brings ? { said: BROUGHT[mark] } : {}) }
    },
  }
}

/** Every property of a place but those every component has, which `componentFields` gives. */
type Properties = {
  readonly [P in Exclude<keyof SigningPlaceComponent, keyof ComponentBase | 'kind'>]-?: (
    place: SigningPlaceComponent,
    context: FieldContext,
  ) => readonly PanelSpec[]
}

/**
 * Each property's fields, in the order the pane shows them. What is not a
 * field: the id, which a host's tab is labelled by (0072), and the kind,
 * which `updateComponent` never changes; and what every component has,
 * its style and its condition, which `componentFields` adds.
 */
const SIGNING_PLACE_PROPERTIES: Properties = {
  // A role, written as a field key, which a host maps to a person (0071): no word, so one field in every language.
  signer: (place) => [textField('/signer', { id: 'field.signer' }, 'text', () => place.signer)],
  mark: (place, context) => [markField(place, context)],
  width: (place) => [lengthField('/width', { id: 'field.width' }, place.width, 'required')],
  height: (place) => [lengthField('/height', { id: 'field.height' }, place.height, 'required')],
  caption: (place, context) => captionFields(place.caption, context),
}

/** A signing place's own fields, in the order the pane shows them. */
export function signingPlaceFields(place: SigningPlaceComponent, context: FieldContext): PanelSpec[] {
  return (Object.keys(SIGNING_PLACE_PROPERTIES) as (keyof Properties)[]).flatMap((property) => SIGNING_PLACE_PROPERTIES[property](place, context))
}

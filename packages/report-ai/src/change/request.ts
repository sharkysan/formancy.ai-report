import { MAX_TEXT_LENGTH, walkComponents } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { briefingDigest } from '../kinds.js'
import { MAX_MODEL_REQUEST_BYTES, requestBytes } from '../limits.js'
import { changeBriefing, changeProblems, changeTurn } from './briefing.js'
import { heldParts, shownReport } from './shown.js'
import { MAX_REQUEST_READINGS, withheld } from './withheld.js'

/**
 * What a model is asked for a change a person described
 * ([0095](../../../../docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)):
 * their words, what they selected, and the report as `shown.ts` shows it,
 * every account its strings hold withheld by `withheld.ts`.
 *
 * `changeRequest` takes the report, the description and the selection,
 * and nothing else, so no data, no parameter's value, no asset's bytes
 * and no font can reach it by type, as `translationRequest` takes a
 * report and a locale (formancy.ai 0161). An account in the description
 * is withheld as one in the report is: the model needs none of it.
 */

/** What the person selected, so that "this" in their words has a referent: a component by its id, and a table's column by its id beside the table's. */
export interface ChangeSelection {
  readonly component: string
  readonly column?: string
}

/** A request for a change, ready to ask. */
export interface ChangeRequest {
  /** The description, as the person wrote it; the user part withholds an account it holds. */
  readonly description: string
  readonly selected?: ChangeSelection
  /** The briefing. */
  readonly system: string
  /** The request itself, as JSON. */
  readonly user: string
  /** The UTF-8 length of the longest body any turn of a run hands a host: `{ kind, user, briefing }` as JSON, its user part the request and the longest complaint after it. */
  readonly bytes: number
}

/** Why a change is not asked at all: no description, one longer than a report's longest literal, a request past its bound, or one whose accounts could not be read within theirs. */
export type ChangeRefusal =
  | { readonly code: 'no-description' }
  | { readonly code: 'description-too-long'; readonly length: number; readonly max: number }
  | { readonly code: 'request-too-large'; readonly bytes: number; readonly max: number }
  | { readonly code: 'accounts-unread'; readonly readings: number; readonly max: number }

/** A request, or why none is asked, before anything is. */
export type ChangeRequesting = { readonly ok: true; readonly request: ChangeRequest } | { readonly ok: false; readonly refusal: ChangeRefusal }

/**
 * The UTF-8 length of the longest body a run of the request `user` hands
 * a host, as `askThrough` hands it: `{ kind, user, briefing }` as JSON,
 * its user part the request alone or with any complaint the reader can
 * give after it. What `MAX_MODEL_REQUEST_BYTES` bounds.
 */
export function longestBody(user: string): number {
  const briefing = briefingDigest('change')
  return Math.max(...[undefined, ...changeProblems()].map((problem) => requestBytes({ kind: 'change', user: changeTurn(user, problem).user, briefing })))
}

/** `selected` held to `report`: a RangeError where it names a component the report does not hold, or a column no table of it holds. */
function selectionIn(report: ReportDefinition, selected: ChangeSelection): ChangeSelection {
  const found = walkComponents(report).find(({ component }) => component.id === selected.component)?.component
  if (found === undefined) throw new RangeError(`the report holds no component ${JSON.stringify(selected.component)} to select`)
  if (selected.column === undefined) return { component: selected.component }
  if (found.kind !== 'table' || !found.columns.some(({ id }) => id === selected.column))
    throw new RangeError(`${JSON.stringify(selected.component)} holds no column ${JSON.stringify(selected.column)} to select`)
  return { component: selected.component, column: selected.column }
}

/**
 * The request for the change `description` asks of `report`, a report
 * the validator accepts, with `selected` where the person selected a
 * component or a column; or, before anything is asked, why none is: a
 * blank description, one past `MAX_TEXT_LENGTH`, a request whose
 * accounts could not be read within `MAX_REQUEST_READINGS`, or whose
 * longest turn is past `MAX_MODEL_REQUEST_BYTES`. A RangeError where
 * `selected` names what the report does not hold.
 */
export function changeRequest(report: ReportDefinition, description: string, selected?: ChangeSelection): ChangeRequesting {
  const held = selected === undefined ? undefined : selectionIn(report, selected)
  if (description.trim() === '') return { ok: false, refusal: { code: 'no-description' } }
  if (description.length > MAX_TEXT_LENGTH) return { ok: false, refusal: { code: 'description-too-long', length: description.length, max: MAX_TEXT_LENGTH } }
  const shown = withheld({ change: description, ...(held === undefined ? {} : { selected: held }), report: shownReport(report), held: heldParts(report) })
  if (!shown.ok) return { ok: false, refusal: { code: 'accounts-unread', readings: shown.readings, max: MAX_REQUEST_READINGS } }
  const user = JSON.stringify(shown.value, null, 2)
  const bytes = longestBody(user)
  if (bytes > MAX_MODEL_REQUEST_BYTES) return { ok: false, refusal: { code: 'request-too-large', bytes, max: MAX_MODEL_REQUEST_BYTES } }
  return {
    ok: true,
    request: { description, ...(held === undefined ? {} : { selected: held }), system: changeBriefing(), user, bytes },
  }
}

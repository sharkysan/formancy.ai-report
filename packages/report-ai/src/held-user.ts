import { isRequestKind } from './kinds.js'
import { withheld } from './change/withheld.js'

/**
 * The user part a host's server asks a model under, held to the form
 * report-ai's request builders write (0149): JSON of that kind, accounts
 * withheld again, and anything else refused. A retry's complaint after the
 * request is kept, since the run writes it and a host that keeps no
 * conversation sends it with the request.
 *
 * The server does not rebuild the request from a stored draft: the wire
 * carries the user part the page built, and rebuilding would need the
 * report, the selection and the description on every turn. Holding the
 * form and withholding again is what a crafted user part cannot skip.
 */

/** The complaint a second turn writes after the request, as `changeTurn` and `translationTurn` write it. */
const COMPLAINT = '\n\nYour previous answer was rejected. Fix exactly this and answer again:\n'

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === 'object' && value !== null && !Array.isArray(value)

const TRANSLATION_KEYS = ['from', 'into', 'words', 'expressions', 'translated'] as const
const CHANGE_KEYS = ['change', 'report', 'held'] as const

/** Whether `value` holds exactly `keys`, and optionally `selected`. */
function keysHold(value: Readonly<Record<string, unknown>>, keys: readonly string[], optional: readonly string[] = []): boolean {
  const allowed = new Set([...keys, ...optional])
  if (!keys.every((key) => Object.hasOwn(value, key))) return false
  return Object.keys(value).every((key) => allowed.has(key))
}

function translationShape(value: Readonly<Record<string, unknown>>): boolean {
  return (
    keysHold(value, TRANSLATION_KEYS) &&
    typeof value.from === 'string' &&
    typeof value.into === 'string' &&
    Array.isArray(value.words) &&
    Array.isArray(value.expressions) &&
    Array.isArray(value.translated)
  )
}

function changeShape(value: Readonly<Record<string, unknown>>): boolean {
  if (!keysHold(value, CHANGE_KEYS, ['selected'])) return false
  if (typeof value.change !== 'string' || !isRecord(value.report) || !isRecord(value.held)) return false
  if (value.selected === undefined) return true
  return isRecord(value.selected) && typeof value.selected.component === 'string'
}

/** How holding a user part ended: the text to ask under, or that it is not one this kind asks. */
export type HeldUser = { readonly ok: true; readonly user: string } | { readonly ok: false }

/**
 * `user` held to the form `kind` asks, accounts withheld again; or refused.
 * A kind report-ai does not ask is refused here as well, so a caller that
 * already refused an unknown kind still cannot skip the hold.
 */
export function heldModelUser(kind: string, user: string): HeldUser {
  if (!isRequestKind(kind)) return { ok: false }
  const at = user.indexOf(COMPLAINT)
  const request = at === -1 ? user : user.slice(0, at)
  const suffix = at === -1 ? '' : user.slice(at)
  let parsed: unknown
  try {
    parsed = JSON.parse(request)
  } catch {
    return { ok: false }
  }
  if (!isRecord(parsed)) return { ok: false }
  if (kind === 'translation' ? !translationShape(parsed) : !changeShape(parsed)) return { ok: false }
  const held = withheld(parsed)
  if (!held.ok) return { ok: false }
  // A page of this release still asks as it did: the text is rewritten only
  // where an account was withheld again.
  if (JSON.stringify(held.value) === JSON.stringify(parsed)) return { ok: true, user }
  return { ok: true, user: `${JSON.stringify(held.value, null, 2)}${suffix}` }
}

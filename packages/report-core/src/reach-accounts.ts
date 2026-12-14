/**
 * The components whose words may tell a payer where to pay, for
 * `reach.ts` (0095): an invoice prints the account it is paid into beside
 * its codes, as a line of text, and a change that writes another there,
 * or shows one line in another's place, redirects whoever pays from the
 * page rather than from a code.
 *
 * Which account a text prints cannot be compared: a condition chooses
 * between texts, a ternary between literals, a label between currencies,
 * and two reports can print the same accounts and send a payer to a
 * different one. So it fails closed, as a QR code does: a component holds
 * an account where any text it holds does, by report-spec's lenient
 * `holdsAccount`, in any rendition a render may print -- the report's own
 * words, and each language it declares, as report-spec's `writtenIn`
 * substitutes them (0063) -- each string as it is, the literal runs of a
 * list of runs joined, with every run that reads a value dropped, since
 * they print as one text, and what an expression's literals write
 * (`celLiteralText`), its conditions' and its style rules' among them.
 * The runtime prints a parameter's default where a host supplies none
 * (report-runtime's `parameters.ts`), so a run that prints a parameter
 * is read as its default, and so is an expression's read of one, in its
 * place: once with the defaults of the report before, once with those of
 * the report after, so that an account a literal begins and a default
 * ends is read whole in either. And a component holds one where it
 * reads a parameter, by a run, a currency or an expression, whose
 * default holds one in the report before or after. Not a code's
 * members, which `reach.ts` compares as the code's own.
 *
 * Such a component, in the report before or after, is reached where it is
 * put in or taken away; where any string it holds, in any rendition, is
 * another, but for its style's, its style rules' and its own condition,
 * so that a language's word, a field it reads, a format and a run's kind
 * are all compared, or where what those members read is defined
 * otherwise (`reach-reads.ts`'s `through`) -- an aggregate or a
 * parameter a ternary chooses its account by, a parameter it prints, a
 * table's `rowsWhen` or a column's condition reads -- so that its words
 * print otherwise though none is another; or
 * else where its effective condition changes (`reach-held.ts`), or what
 * that reads. The report's own words are compared with its own words
 * whatever its locale; a language one report declares and the other does
 * not is compared with none, so a language put in or taken away reaches
 * every component that holds an account. Moved, resized or restyled,
 * keeping its effective condition, it is not reached; nor is a component
 * that holds no account, whatever changes.
 */
import { celLiteralText, declaredLocales, holdsAccount, walkComponents, writtenIn } from '@formancy/report-spec'
import type { Component, ReportDefinition } from '@formancy/report-spec'
import { expressionReads, PARAMETER_NAMES, readsMember } from './expressions/reads.js'
import type { Held, Placed } from './reach-held.js'
import type { ReadChanges } from './reach-reads.js'
import { same } from './same.js'

/** What became of a component that holds an account: put in, taken away, another string, or another effective condition. */
export type AccountChange = 'inserted' | 'removed' | 'words' | 'condition'

/** Of one component, in one rendition: each string it holds, but its style's and its condition's, by where it stands; those members themselves, with no component they hold, for `through`; and whether any text it holds holds an account. */
interface Reading {
  readonly words: Readonly<Record<string, string>>
  readonly own: unknown
  readonly account: boolean
}

/** The kinds of component whose members `reach.ts` compares as a code's own. */
const CODES: ReadonlySet<string> = new Set(['epcQrCode', 'qrCode'])

/** A component's own members that are not its words: what it prints in, compared for a signing place, and its condition, compared as part of its effective condition. */
const NOT_WORDS: ReadonlySet<string> = new Set(['style', 'styleWhen', 'visibleWhen'])

/**
 * Each component that holds an account in `before` or `after`, in any
 * rendition, and what became of it, by its id: each in `before`'s order,
 * then each put in, in `after`'s. None where nothing that holds an
 * account changed.
 */
export function accountChanges(
  before: ReportDefinition,
  after: ReportDefinition,
  was: Held,
  is: Held,
  { through }: ReadChanges,
): readonly { readonly id: string; readonly change: AccountChange }[] {
  const paying = payingParameters(before, after)
  const [defaultsBefore, defaultsAfter] = [defaultsOf(before), defaultsOf(after)]
  const printed = same([...defaultsBefore], [...defaultsAfter]) ? [defaultsAfter] : [defaultsBefore, defaultsAfter]
  const [then, now] = [renditions(before, paying, printed), renditions(after, paying, printed)]
  const holding = new Set([...holders(then), ...holders(now)])
  const locales = [...new Set([...then.keys(), ...now.keys()])]
  const [placedBefore, placedAfter] = [byId(was), byId(is)]
  const found: { id: string; change: AccountChange }[] = []
  for (const [id, placed] of placedBefore) {
    if (!holding.has(id)) continue
    const placedNow = placedAfter.get(id)
    if (placedNow === undefined) found.push({ id, change: 'removed' })
    else if (locales.some((locale) => !same(then.get(locale)?.get(id)?.words, now.get(locale)?.get(id)?.words)) || through(own(then, id), own(now, id)))
      found.push({ id, change: 'words' })
    else if (!same(placed.condition, placedNow.condition) || through(placed.condition, placedNow.condition)) found.push({ id, change: 'condition' })
  }
  for (const id of placedAfter.keys()) if (holding.has(id) && !placedBefore.has(id)) found.push({ id, change: 'inserted' })
  return found
}

/** The members whose strings are the words of the component `id`, in each rendition of `readings` that holds it. */
function own(readings: ReadonlyMap<string, ReadonlyMap<string, Reading>>, id: string): readonly unknown[] {
  return [...readings.values()].flatMap((rendition) => rendition.get(id)?.own ?? [])
}

/** Every component of `components` but a code, placed, by its id, in document order. */
function byId(components: Held): ReadonlyMap<string, Placed> {
  return new Map(components.all.filter(({ component }) => !CODES.has(component.kind)).map((placed) => [placed.component.id, placed]))
}

/** The id of every component that holds an account in any rendition of `readings`. */
function holders(readings: ReadonlyMap<string, ReadonlyMap<string, Reading>>): string[] {
  return [...readings.values()].flatMap((rendition) => [...rendition].filter(([, reading]) => reading.account).map(([id]) => id))
}

/** The id of each parameter whose default, in `before` or `after`, holds an account. */
function payingParameters(before: ReportDefinition, after: ReportDefinition): ReadonlySet<string> {
  const paying = [...before.parameters, ...after.parameters].filter(({ default: value }) => typeof value === 'string' && holdsAccount(value))
  return new Set(paying.map(({ id }) => id))
}

/** Each parameter's default in `report` that is a string, by the parameter's id, in the order the report declares them. */
function defaultsOf(report: ReportDefinition): ReadonlyMap<string, string> {
  return new Map(report.parameters.flatMap(({ id, default: value }) => (typeof value === 'string' ? [[id, value] as const] : [])))
}

/** The key of a report's own words among its renditions: not its locale, which another may set without a word changing. */
const OWN = ''

/** Each rendition of `report` a render may print, its own words by `OWN` and each language it declares by its locale, and each component read in it, by its id, with the parameters `paying` and each of `printed`'s defaults. */
function renditions(
  report: ReportDefinition,
  paying: ReadonlySet<string>,
  printed: readonly ReadonlyMap<string, string>[],
): ReadonlyMap<string, ReadonlyMap<string, Reading>> {
  return new Map(
    declaredLocales(report).map((locale) => {
      const written = writtenIn(report, locale)
      const all = [...walkComponents(written)].map(({ component }) => component)
      const nested: ReadonlySet<unknown> = new Set(all)
      const read = all.filter((component) => !CODES.has(component.kind)).map((component) => [component.id, readOf(component, nested, paying, printed)] as const)
      return [locale === report.locale ? OWN : locale, new Map(read)]
    }),
  )
}

/**
 * `component`'s words, the members they are, and whether it holds an
 * account, in a text, each parameter it prints read as its default in
 * any of `printed`, or by reading a parameter of `paying`: a walk of
 * its own members, never of a component it holds, which is read on its
 * own. A component is known among `nested`, the report's components, by
 * its identity, never by its members' shape: an object that carries a
 * kind and an id and is no component -- none does today, and a member
 * added to the format might -- is read as the component's own.
 */
function readOf(component: Component, nested: ReadonlySet<unknown>, paying: ReadonlySet<string>, printed: readonly ReadonlyMap<string, string>[]): Reading {
  const words: Record<string, string> = {}
  let account = false
  const look = (text: string): void => {
    if (!account) account = holdsAccount(text)
  }
  /** A text that prints a parameter, read with each of `printed`'s defaults. */
  const lookPrinting = (text: (defaults: ReadonlyMap<string, string>) => string): void => {
    for (const defaults of printed) look(text(defaults))
  }
  /** Whether `record` is a run or a currency that names a parameter of `paying`, or an expression that reads one. */
  const pays = (record: Readonly<Record<string, unknown>>): boolean => {
    if (paying.size === 0) return false
    if (record.kind === 'parameter' && typeof record.parameter === 'string') return paying.has(record.parameter)
    if (typeof record.cel !== 'string') return false
    const read = expressionReads([record.cel])
    return [...paying].some((id) => readsMember(read, PARAMETER_NAMES, id))
  }
  /** `value`, at `path`, read; what of it are words, with no component it holds, or undefined where none is. */
  const walk = (value: unknown, path: string, compared: boolean): unknown => {
    if (typeof value === 'string') {
      look(value)
      if (compared) words[path] = value
      return compared ? value : undefined
    }
    if (typeof value !== 'object' || value === null) return compared ? value : undefined
    const record = value as Readonly<Record<string, unknown>>
    if (value !== component && nested.has(value)) return undefined
    if (Array.isArray(value)) lookPrinting((defaults) => value.map((run) => literalOf(run, defaults)).join(''))
    const { cel } = record
    if (typeof cel === 'string') lookPrinting((defaults) => literalText(cel, defaults))
    if (!account && pays(record)) account = true
    const members = Object.entries(record).map(
      ([name, member]) => [name, walk(member, `${path}/${name}`, compared && !(value === component && NOT_WORDS.has(name)))] as const,
    )
    return compared ? (Array.isArray(value) ? members.map(([, member]) => member) : Object.fromEntries(members)) : undefined
  }
  const own = walk(component, '', true)
  return { words, own, account }
}

/** What a run prints of its own, with `defaults`: a literal run's text, a parameter run's default, and what an expression run's literals write; nothing for a run that reads any other value. */
function literalOf(value: unknown, defaults: ReadonlyMap<string, string>): string {
  if (typeof value !== 'object' || value === null) return ''
  const run = value as Readonly<Record<string, unknown>>
  if (run.kind === 'text' && typeof run.text === 'string') return run.text
  if (run.kind === 'parameter' && typeof run.parameter === 'string') return defaults.get(run.parameter) ?? ''
  const expression = run.kind === 'expression' ? (run.expression as Readonly<Record<string, unknown>> | undefined) : undefined
  return typeof expression?.cel === 'string' ? literalText(expression.cel, defaults) : ''
}

/**
 * What `cel` prints of its own, with `defaults`: its literals, and each
 * parameter it reads as its default, in its place where the source
 * reads it as `params.<id>`, and after them, in the order the report
 * declares them, each it reads otherwise -- by a key, or the whole map
 * -- which no walk of its literals places.
 */
function literalText(cel: string, defaults: ReadonlyMap<string, string>): string {
  if (defaults.size === 0 || !PARAMETER_NAMES.some((name) => cel.includes(name))) return celLiteralText(cel)
  const placed = new Set<string>()
  const text = celLiteralText(cel, (name, member) => {
    const value = PARAMETER_NAMES.includes(name) ? defaults.get(member) : undefined
    if (value !== undefined) placed.add(member)
    return value
  })
  const read = expressionReads([cel])
  const rest = [...defaults].filter(([id]) => !placed.has(id) && readsMember(read, PARAMETER_NAMES, id))
  return text + rest.map(([, value]) => value).join('')
}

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
 * The literals joined stand for what an expression prints only where it
 * prints them so, which report-spec's lexer says (`celPrinting`): a text
 * that prints an expression that chooses among its literals, or writes
 * them in another form -- a conditional, a list, a number, an operator
 * but `+` -- holds an account wherever the text, so read, holds a digit,
 * since its parts may print together where the joined reading parts
 * them, and an account holds a digit; one that prints what a call but
 * `string()` makes, or a string with a prefix, which CEL prints
 * otherwise than its escapes read, and either of which may print any
 * digit, holds one, unread; and so
 * does one the parser's splice cannot run on. A condition and a style
 * rule print nothing, and are read as their literals joined.
 * The runtime prints a parameter's default where a host supplies none
 * (report-runtime's `parameters.ts`), and nothing where a host supplies
 * an empty value, so a run that prints a parameter is read as nothing,
 * as its default in the report before and as its default in the report
 * after, each once, and so is an expression's read of one, in the place
 * the parser gives it: an account a literal begins and a default ends,
 * and one written about a default, are each read whole in one reading.
 * A default is written where it prints only for a string parameter: the
 * runtime prints a date, a number or a boolean as its format and its
 * locale write it, and an expression may compute with one, so a text
 * that prints a parameter of any other type that has a default reads as
 * one that chooses, and holds an account wherever it holds a digit.
 * A read that names no one parameter, or one the parser's splice does
 * not place, may print any default there, so its text holds an account
 * wherever any parameter has a default that prints; and so does a text
 * that would write defaults past `MAX_DEFAULT_CHARACTERS`, the budget
 * every reading of both reports spends together, unread. And a
 * component holds one where it reads a parameter, by a run, a currency
 * or an expression, whose default holds one in the report before or
 * after. Not a code's members, which `reach.ts` compares as the code's
 * own.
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
import {
  accountText,
  celLiteralText,
  celPrinting,
  declaredLocales,
  holdsAccount,
  holdsAccountWithin,
  MAX_ACCOUNT_READINGS,
  MAX_REPORT_BYTES,
  walkComponents,
  writtenIn,
} from '@formancy/report-spec'
import type { CelPrinting, Component, ReportDefinition } from '@formancy/report-spec'
import { expressionOf, MAX_CHOICE_CHARACTERS, waysOf } from './reach-choices.js'
import { expressionReads, memberPieces, PARAMETER_NAMES, readsMember } from './expressions/reads.js'
import type { MemberPieces } from './expressions/reads.js'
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

/** A component's own members that are not its words: what a person calls it, which prints nowhere (0126), what it prints in, compared for a signing place, and its condition, compared as part of its effective condition. */
const NOT_WORDS: ReadonlySet<string> = new Set(['name', 'style', 'styleWhen', 'visibleWhen'])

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
  const reader = readerOf(before, after, true)
  const [then, now] = [renditions(before, reader), renditions(after, reader)]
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

/**
 * The id of every component of `report` in whose texts an account is found,
 * in any rendition, or in `locale`'s alone where one is given, so that no
 * model translates a word of it (0131).
 *
 * Found, and not merely not ruled out: `accountChanges` takes a text that
 * prints a conditional or a call beside any digit for one that holds an
 * account, unread, since a change there may redirect a payer unseen. For a
 * translation that would keep every header of an invoice's table from a
 * model, for the "0.00" in one of its cells. Here such a text is read as its
 * literals joined; an expression a translation itself writes is held closer,
 * by report-ai's `texts.ts`.
 *
 * Asked of every report a language is diagnosed of, so what it spends is
 * bounded for the report whole, by `MAX_HOLDER_READINGS`: past it a text
 * that holds a digit is taken for one that holds an account, unread.
 */
export function accountHolders(report: ReportDefinition, locale?: string): ReadonlySet<string> {
  return new Set(holders(renditions(report, readerOf(report, report, false), locale === undefined ? undefined : [locale])))
}

/**
 * Runs read by the detector's table, `holdsAccountWithin`'s readings, that
 * `accountHolders` spends on one report: four texts' worth. A reading takes
 * about 6 microseconds (0095), so a report whose every text is written to
 * cost the most is read in well under a second, where `MAX_REPORT_BYTES` of
 * such texts would take several.
 */
export const MAX_HOLDER_READINGS = 4 * MAX_ACCOUNT_READINGS

/** What the texts of `before` and `after` are read with, nothing of either read yet; `closed` as the reader's. */
function readerOf(before: ReportDefinition, after: ReportDefinition, closed: boolean): Reader {
  const ways = [new Map<string, string>(), defaultsOf(before), defaultsOf(after)]
  return {
    paying: payingParameters(before, after),
    formatted: formattedParameters(before, after),
    ways: ways.filter((way, index) => ways.findIndex((other) => same([...other], [...way])) === index),
    unplaced: [...before.parameters, ...after.parameters].some(({ default: value }) => value !== undefined && value !== ''),
    budget: { left: MAX_DEFAULT_CHARACTERS },
    closed,
    readings: { left: closed ? Number.POSITIVE_INFINITY : MAX_HOLDER_READINGS },
    choices: { left: MAX_CHOICE_CHARACTERS },
    lists: new Map(),
    expressions: new Map(),
    held: new Map(),
  }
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

/**
 * The id of each parameter, in `before` or `after`, that has a default
 * the runtime prints otherwise than it is written: every type but a
 * string, a date in the render's locale and the style its run names, a
 * number grouped or signed, a boolean as a word, and any of them as an
 * expression computes with it -- a sum of two integers prints neither.
 */
function formattedParameters(before: ReportDefinition, after: ReportDefinition): ReadonlySet<string> {
  const formatted = [...before.parameters, ...after.parameters].filter(({ type, default: value }) => type !== 'string' && value !== undefined)
  return new Set(formatted.map(({ id }) => id))
}

/** Each parameter's default in `report` that is a string, by the parameter's id, in the order the report declares them. */
function defaultsOf(report: ReportDefinition): ReadonlyMap<string, string> {
  return new Map(report.parameters.flatMap(({ id, default: value }) => (typeof value === 'string' ? [[id, value] as const] : [])))
}

/**
 * How many characters of parameters' defaults one comparison writes into
 * the texts of both reports, every reading, rendition and component
 * together, in the order it reads them, before each text that would
 * write more is taken for one that holds an account, unread: four times
 * `MAX_REPORT_BYTES`. A report prints a default wherever it reads its
 * parameter, so a default read over and over, by many runs or by an
 * expression that reads it many times, would otherwise make a text far
 * longer than the report, read in full; one budget for the comparison
 * bounds what an untrusted pair of reports costs it however many
 * readings print their defaults. No starter or fixture of the corpus
 * declares a default, so none spends any, measured on 14 December 2026
 * (0095).
 */
export const MAX_DEFAULT_CHARACTERS = 4 * MAX_REPORT_BYTES

/** How many characters of defaults a comparison may still write into its texts. */
interface Budget {
  left: number
}

/** One reading of a report's texts: each parameter's default by its id, or none, and the comparison's budget, which it spends. */
interface Printing {
  readonly defaults: ReadonlyMap<string, string>
  readonly budget: Budget
}

/**
 * What a report's texts are read with: the parameters whose default
 * holds an account; those whose default prints otherwise than it is
 * written, which a text reads as a choice; each way its parameters print -- none, as a host's
 * empty value prints, and the defaults of the report before and after,
 * each once; whether a read that names no one parameter, or that the
 * parser's splice does not place, holds an account, as it does where
 * any parameter has a default that prints; the budget every reading
 * spends; whether a text that prints otherwise than its literals read holds
 * an account, unread (`printedText`), or is read as those literals; how many
 * runs the detector's table may still read for the report whole; and each expression's reading, and whether each text read
 * holds an account, kept for both reports, so that a text a language
 * leaves as the report's own, or that reads as one of its runs alone, is
 * read once.
 */
interface Reader {
  readonly paying: ReadonlySet<string>
  readonly formatted: ReadonlySet<string>
  readonly ways: readonly ReadonlyMap<string, string>[]
  readonly unplaced: boolean
  readonly budget: Budget
  readonly closed: boolean
  readonly readings: { left: number }
  /** How many characters the ways its choices print together may still write (`MAX_CHOICE_CHARACTERS`). */
  readonly choices: { left: number }
  /** Whether each list of runs with a choice holds an account, by the list as JSON. */
  readonly lists: Map<string, boolean>
  readonly expressions: Map<string, ExpressionReading>
  readonly held: Map<string, boolean>
}

/**
 * How an expression is read: its pieces at each parameter it reads
 * (`memberPieces`), undefined where a read cannot be placed, or `UNREAD`
 * where the parser's splice cannot run on it at all, as on a source that
 * holds every mark it could splice with; and how it prints its literals
 * (`celPrinting`), `chosen` at least where it reads a parameter whose
 * default prints otherwise than it is written, in the place the parser
 * gives it.
 */
interface ExpressionReading {
  readonly placed: MemberPieces | undefined | typeof UNREAD
  readonly printing: CelPrinting
}

/** An expression the parser's splice cannot run on. */
const UNREAD = 'unread'

/** A digit, once a text is read as an account is (`accountText`): every account holds one past its country code. */
const DIGIT = /[0-9]/

/**
 * The members whose expression is a condition, a component's, a column's,
 * a table's rows' or a style rule's, which prints nothing, and is read as
 * its literals joined rather than by `printedText`. Exported with it for
 * report-ai's `withheld.ts`, which reads a model's request by this rule.
 */
export const CONDITION_MEMBERS: ReadonlySet<string> = new Set(['visibleWhen', 'rowsWhen', 'when'])

/** How `reader` reads `cel`, asked once of each expression. */
function readingOf(reader: Reader, cel: string): ExpressionReading {
  let reading = reader.expressions.get(cel)
  if (reading === undefined) {
    const placed = placedOf(cel)
    const printing = celPrinting(cel)
    const formatted = typeof placed === 'object' && placed.members.some((id) => reader.formatted.has(id))
    reading = { placed, printing: formatted && printing === 'joined' ? 'chosen' : printing }
    reader.expressions.set(cel, reading)
  }
  return reading
}

/**
 * `cel`'s pieces at each parameter it reads, or `UNREAD` where the
 * splice throws: a source of every letter and every pair of letters
 * leaves `markFor` no mark, and is longer than any expression a valid
 * report holds, but a comparison reads reports nobody validated.
 */
function placedOf(cel: string): MemberPieces | undefined | typeof UNREAD {
  try {
    return memberPieces(cel, PARAMETER_NAMES)
  } catch (error) {
    if (error instanceof RangeError) return UNREAD
    throw error
  }
}

/**
 * Whether `text` holds an account, as `holdsAccount` asks, within what
 * `reader` may still read, asked once of each text; not asked of one that
 * holds no digit, which holds none.
 */
function holds(reader: Reader, text: string): boolean {
  let held = reader.held.get(text)
  if (held === undefined) {
    held = false
    if (DIGIT.test(accountText(text))) {
      const read = holdsAccountWithin(text, Math.min(MAX_ACCOUNT_READINGS, reader.readings.left))
      reader.readings.left = Math.max(0, reader.readings.left - read.readings)
      held = read.holds
    }
    reader.held.set(text, held)
  }
  return held
}

/** The key of a report's own words among its renditions: not its locale, which another may set without a word changing. */
const OWN = ''

/** Each rendition of `report` a render may print, or `locales`' where given, its own words by `OWN` and each language it declares by its locale, and each component read in it, by its id, by `reader`, each of its ways a reading of the report that spends the comparison's one budget. */
function renditions(
  report: ReportDefinition,
  reader: Reader,
  locales: readonly string[] = declaredLocales(report),
): ReadonlyMap<string, ReadonlyMap<string, Reading>> {
  const printings = reader.ways.map((defaults): Printing => ({ defaults, budget: reader.budget }))
  return new Map(
    locales.map((locale) => {
      const written = writtenIn(report, locale)
      const all = [...walkComponents(written)].map(({ component }) => component)
      const nested: ReadonlySet<unknown> = new Set(all)
      const read = all
        .filter((component) => !CODES.has(component.kind))
        .map((component) => [component.id, readOf(component, nested, reader, printings)] as const)
      return [locale === report.locale ? OWN : locale, new Map(read)]
    }),
  )
}

/**
 * `component`'s words, the members they are, and whether it holds an
 * account, in a text read in each of `printings`, or by reading a
 * parameter of `reader`'s `paying`: a walk of
 * its own members, never of a component it holds, which is read on its
 * own. A component is known among `nested`, the report's components, by
 * its identity, never by its members' shape: an object that carries a
 * kind and an id and is no component -- none does today, and a member
 * added to the format might -- is read as the component's own.
 */
function readOf(component: Component, nested: ReadonlySet<unknown>, reader: Reader, printings: readonly Printing[]): Reading {
  const words: Record<string, string> = {}
  let account = false
  const look = (text: string): void => {
    if (!account) account = holds(reader, text)
  }
  /** A text that may print a parameter, read in each of `printings`; one that cannot be read in one holds an account. */
  const lookPrinting = (text: (printing: Printing) => string | undefined): void => {
    for (const printing of printings) {
      if (account) return
      const read = text(printing)
      account = read === undefined || holds(reader, read)
    }
  }
  /** The runs of `value`, whose choices are read in each way they print together, once for lists that say the same. */
  const lookChoosing = (value: readonly unknown[]): void => {
    const choices = choicesOf(value, reader)
    if (choices.size === 0) return
    const key = JSON.stringify(value)
    const known = reader.lists.get(key)
    if (known === undefined) {
      const ways = waysOf(choices)
      // What reading each way would write, held to what the report has left before any is.
      const written = printings.reduce((most, printing) => Math.max(most, runsText(value, printing, reader)?.length ?? 0), 0)
      const spends = (ways?.length ?? 0) * printings.length * written
      if (ways !== undefined && spends <= reader.choices.left) {
        reader.choices.left -= spends
        for (const chosen of ways) lookPrinting((printing) => runsText(value, printing, reader, chosen))
      } else {
        lookPrinting((printing) => printedText(runsText(value, printing, reader), ['chosen']))
      }
      reader.lists.set(key, account)
    } else account = known
  }
  /** Whether `record` is a run or a currency that names a parameter of `paying`, or an expression that reads one. */
  const pays = (record: Readonly<Record<string, unknown>>): boolean => {
    const { paying } = reader
    if (paying.size === 0) return false
    if (record.kind === 'parameter' && typeof record.parameter === 'string') return paying.has(record.parameter)
    if (typeof record.cel !== 'string') return false
    const read = expressionReads([record.cel])
    return [...paying].some((id) => readsMember(read, PARAMETER_NAMES, id))
  }
  /** `value`, the member `name` at `path`, read; what of it are words, with no component it holds, or undefined where none is. */
  const walk = (value: unknown, name: string, path: string, compared: boolean): unknown => {
    if (typeof value === 'string') {
      look(value)
      if (compared) words[path] = value
      return compared ? value : undefined
    }
    if (typeof value !== 'object' || value === null) return compared ? value : undefined
    const record = value as Readonly<Record<string, unknown>>
    if (value !== component && nested.has(value)) return undefined
    if (Array.isArray(value)) {
      lookPrinting((printing) => runsText(value, printing, reader))
      if (!reader.closed && !account) lookChoosing(value)
    }
    const { cel } = record
    if (typeof cel === 'string') {
      const printed = !CONDITION_MEMBERS.has(name)
      // A column's value, say, which stands in no list of runs.
      if (printed && !reader.closed && !account) lookChoosing([{ kind: 'expression', expression: record }])
      lookPrinting((printing) => {
        const text = expressionText(cel, printing, reader)
        return printed && reader.closed ? printedText(text, [readingOf(reader, cel).printing]) : text
      })
    }
    if (!account && pays(record)) account = true
    const members = Object.entries(record).map(
      ([key, member]) => [key, walk(member, key, `${path}/${key}`, compared && !(value === component && NOT_WORDS.has(key)))] as const,
    )
    return compared ? (Array.isArray(value) ? members.map(([, member]) => member) : Object.fromEntries(members)) : undefined
  }
  const own = walk(component, '', '', true)
  return { words, own, account }
}

/** Each run of `runs` that chooses or computes, by itself: its source. */
function choicesOf(runs: readonly unknown[], reader: Reader): ReadonlyMap<unknown, string> {
  return new Map(
    runs.flatMap((run) => {
      const cel = expressionOf(run)
      return cel === undefined || readingOf(reader, cel).printing === 'joined' ? [] : [[run, cel] as const]
    }),
  )
}

/**
 * What a list of runs prints of its own in `printing`: each literal run's
 * text, each parameter run's default, and what each expression run
 * prints of its own, joined; nothing for a run that reads any other
 * value. Undefined where a run cannot be read, or the text cannot be
 * read joined (`printedText`), a parameter run whose default prints
 * otherwise than it is written read as a choice. A run that `chosen` names
 * prints what it says there.
 */
function runsText(runs: readonly unknown[], printing: Printing, reader: Reader, chosen?: ReadonlyMap<unknown, string>): string | undefined {
  let text = ''
  const printings: CelPrinting[] = []
  for (const value of runs) {
    if (typeof value !== 'object' || value === null) continue
    const run = value as Readonly<Record<string, unknown>>
    const said = chosen?.get(run)
    if (said !== undefined) {
      text += said
      continue
    }
    const cel = expressionOf(run)
    const printed =
      run.kind === 'text' && typeof run.text === 'string'
        ? run.text
        : run.kind === 'parameter' && typeof run.parameter === 'string'
          ? spent(printing, run.parameter)
          : cel !== undefined
            ? expressionText(cel, printing, reader)
            : ''
    if (printed === undefined) return undefined
    if (cel !== undefined) printings.push(readingOf(reader, cel).printing)
    if (run.kind === 'parameter' && typeof run.parameter === 'string' && reader.formatted.has(run.parameter)) printings.push('chosen')
    text += printed
  }
  return reader.closed ? printedText(text, printings) : text
}

/**
 * `text`, which prints expressions that print as `printings` say, where
 * it is read as it prints: undefined where one prints what a call makes,
 * which may be any digit, and where one chooses among its literals or
 * writes them in another form and `text` holds a digit, which what it
 * chooses may complete an account with, or part one by. Every account
 * holds a digit (`account-text.ts`), and such an expression prints none
 * its literals, the defaults it prints and the data it reads do not.
 * Exported for report-ai's `withheld.ts`, which withholds from a model's
 * request every text this leaves unread, so that what a request shows and
 * what a step may change are read by one rule.
 */
export function printedText(text: string | undefined, printings: readonly CelPrinting[]): string | undefined {
  if (text === undefined || printings.includes('computed')) return undefined
  return printings.includes('chosen') && DIGIT.test(accountText(text)) ? undefined : text
}

/**
 * What `cel` prints of its own in `printing`, its literals joined: each
 * read of a parameter as its default where the source reads it, as the
 * parser places it (`memberPieces`). Where a read names no one
 * parameter, or the parser's splice does not place it, the text is
 * unread: undefined where any parameter has a default that prints, which
 * it may print there, and its literals alone where none has. Undefined,
 * too, where a default would spend more than `printing`'s budget has
 * left, and where the splice cannot run.
 */
function expressionText(cel: string, printing: Printing, reader: Reader): string | undefined {
  const { placed } = readingOf(reader, cel)
  if (placed === UNREAD || (placed === undefined && reader.unplaced)) return undefined
  const { pieces, members } = placed ?? { pieces: [cel], members: [] }
  let text = celLiteralText(pieces[0] as string)
  for (const [index, member] of members.entries()) {
    const value = spent(printing, member)
    if (value === undefined) return undefined
    text += value + celLiteralText(pieces[index + 1] as string)
  }
  return text
}

/** The default of the parameter `id` in `printing`, or none, its characters spent from its budget; undefined, and nothing left, where it holds more than are. */
function spent(printing: Printing, id: string): string | undefined {
  const value = printing.defaults.get(id) ?? ''
  const { budget } = printing
  if (value.length > budget.left) {
    budget.left = 0
    return undefined
  }
  budget.left -= value.length
  return value
}

import { SALES_REPORT } from '@formancy/report-corpus'
import { DIAGNOSTIC_CODES, diagnoseByLanguage } from '@formancy/report-core'
import type { Diagnostic, StepDescriptor } from '@formancy/report-core'
import { holdsAccount, MAX_TEXT_LENGTH, walkComponents } from '@formancy/report-spec'
import type { Component, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { withLanguage } from '../translation/test-support.js'
import { FIX_CODES, fixDescription, fixProblemIn, fixRefusal, fixRequest, fixVerdict, NOT_FIXABLE } from './fix.js'
import { holdChange, newDiagnostics } from './proposal.js'
import { changeRequest } from './request.js'
import { applied, CORPUS, corpus, IBANS, withAccounts } from './test-support.js'

/**
 * A problem report-core finds, fixed by a model as a change (0097): which
 * problems are offered a fix, what the model is told of one, and whether
 * the rows an answer leaves fix it -- held over every report the corpus
 * holds, each of its conditions and expression runs broken as a person's
 * typo breaks one.
 */

/** The errors `after` gives that `before` did not, the report's own: the problem a person's edit made. */
function problemsMade(before: ReportDefinition, after: ReportDefinition): readonly Diagnostic[] {
  return newDiagnostics(diagnoseByLanguage(before), diagnoseByLanguage(after)).filter(
    ({ severity, language }) => severity === 'error' && language === undefined,
  )
}

/** The one problem `step` makes in `report`, and the report it leaves, failing where it makes none or several. */
function broken(report: ReportDefinition, ...steps: readonly StepDescriptor[]): { readonly report: ReportDefinition; readonly problem: Diagnostic } {
  const after = applied(report, ...steps)
  const made = problemsMade(report, after)
  if (made.length !== 1) throw new Error(`the edit made ${String(made.length)} problems: ${JSON.stringify(made)}`)
  return { report: after, problem: made[0] as Diagnostic }
}

/** A place a person's typo can break: a text's expression run, by its index, or a component's condition. */
interface Place {
  readonly id: string
  readonly run?: number
  readonly cel: string
}

function placesOf(report: ReportDefinition): readonly Place[] {
  return walkComponents(report).flatMap(({ component }) => [
    ...(component.kind === 'text'
      ? component.content.flatMap((run, at) => (run.kind === 'expression' ? [{ id: component.id, run: at, cel: run.expression.cel }] : []))
      : []),
    ...(component.visibleWhen === undefined ? [] : [{ id: component.id, cel: component.visibleWhen.cel }]),
  ])
}

const componentOf = (report: ReportDefinition, id: string): Component =>
  walkComponents(report).find(({ component }) => component.id === id)?.component ?? (undefined as never)

/** The step that writes `cel` at `place` in `report` as it stands, as a builder's field writes it. */
function writing(report: ReportDefinition, place: Place, cel: string): StepDescriptor {
  const component = componentOf(report, place.id)
  if (place.run === undefined) return { command: 'updateComponent', args: [component.id, component.kind, { visibleWhen: { ...component.visibleWhen, cel } }] }
  if (component.kind !== 'text') throw new Error(`${place.id} is no text`)
  const content = component.content.map((run, at) => (at === place.run && run.kind === 'expression' ? { ...run, expression: { ...run.expression, cel } } : run))
  return { command: 'updateComponent', args: [component.id, 'text', { content }] }
}

/** Whether `value` holds `text` as one of its strings, found by a walk of its own rather than by a pointer. */
function holdsString(value: unknown, text: string): boolean {
  if (typeof value === 'string') return value === text
  if (Array.isArray(value)) return value.some((each) => holdsString(each, text))
  return typeof value === 'object' && value !== null && Object.values(value).some((each) => holdsString(each, text))
}

/** Whether a change's request of `report` shows `cel` as written. */
function shownAsWritten(report: ReportDefinition, cel: string): boolean {
  const made = changeRequest(report, 'Setze den Titel grösser.')
  return made.ok && holdsString((JSON.parse(made.request.user) as { readonly report: unknown }).report, cel)
}

const quotation = corpus('quotation')

describe('the problems a fix is offered for', () => {
  // A code report-core adds would otherwise be offered a model's fix by
  // nobody's decision; the table is typed over every code, and this holds
  // that it names each once and nothing else.
  test('are decided code by code, for every code report-core diagnoses', () => {
    expect(Object.keys(FIX_CODES).sort()).toEqual([...DIAGNOSTIC_CODES].sort())
    expect(DIAGNOSTIC_CODES.filter((code) => FIX_CODES[code] === 'offered')).toEqual([
      ...DIAGNOSTIC_CODES.filter((code) => code.startsWith('expression-')),
      'aggregate-cycle',
      'format-rounds-again',
      'rounding-not-decimal',
      'total-of-every-row',
    ])
  })

  // An e-invoice's totals, the QR-bill's terms and a language's words are
  // each changed by a person or another request: a fix asked of them
  // would spend a turn on a change the proposal refuses, or on words the
  // change never writes.
  test("offer none of an e-invoice's, the QR-bill's or a language's", () => {
    expect(['e-invoice-total-unprinted', 'e-invoice-format-differs'].map((code) => FIX_CODES[code as keyof typeof FIX_CODES])).toEqual([
      'e-invoice',
      'e-invoice',
    ])
    expect(FIX_CODES['example-payment-part']).toBe('payment')
    expect(['word-missing', 'translation-differs', 'unused-translation'].map((code) => FIX_CODES[code as keyof typeof FIX_CODES])).toEqual([
      'language',
      'language',
      'language',
    ])
  })

  // Whether to use a style or remove it, and what an empty text says, is
  // the person's; an asset, a field and a parameter are the host's
  // contract, which no change declares or removes.
  test("offer none that is a person's choice, an asset or the data", () => {
    const groups = ['unused-style', 'unused-aggregate', 'empty-body', 'empty-text', 'gap-in-text', 'unused-asset', 'unused-parameter', 'unused-field'].map(
      (code) => FIX_CODES[code as keyof typeof FIX_CODES],
    )
    expect(groups).toEqual(['choice', 'choice', 'choice', 'choice', 'choice', 'assets', 'data', 'data'])
    for (const group of new Set(Object.values(FIX_CODES))) if (group !== 'offered') expect(NOT_FIXABLE[group], group).toMatch(/\w/)
  })

  // A report the corpus holds carries only SIX's example bill and a bill
  // report's empty body: a Fix offered on either would ask a model for
  // what a person writes.
  test.each([...CORPUS])('of %s, as it stands, are none', (_id, report) => {
    const diagnosis = diagnoseByLanguage(report)
    const offered = [...diagnosis.diagnostics, ...diagnosis.languages.flatMap(({ diagnostics }) => diagnostics)].filter(
      (problem) => fixRefusal(report, problem) === undefined,
    )
    expect(offered).toEqual([])
  })
})

describe('a problem a typo makes', () => {
  // The decision's place rule, over every report the corpus holds: a fix
  // offered where the request shows the broken place otherwise than the
  // report holds it would ask a model to mend what it cannot see -- a
  // withheld account, a computing expression, a payment term -- and one
  // refused where the request shows it would hide a fix that stands. Each
  // offered mend, the typo undone, stands as a row that fixes the
  // problem, or is refused as reaching, as report-core's rule says: on an
  // e-invoice, which 0097 offers a fix on and says the model's answer is
  // then refused, the e-invoice.
  test(
    'is offered a fix exactly where the request shows its place as the report holds it, and its mend stands or reaches the e-invoice',
    { timeout: 300_000 },
    () => {
      const seen = { notShown: 0, row: 0, reaching: 0 }
      for (const [id, report] of CORPUS) {
        for (const place of placesOf(report)) {
          const typo = place.run === undefined ? `${place.cel} &&` : `${place.cel} +`
          // The typo's own problem: on an e-invoice's page, a total it leaves unprinted is another, the e-invoice's.
          const before = applied(report, writing(report, place, typo))
          const made = problemsMade(report, before).filter(({ code, componentId }) => code === 'expression-syntax' && componentId === place.id)
          expect(made, `${id} ${place.id}`).toHaveLength(1)
          const problem = made[0] as Diagnostic
          const refusal = fixRefusal(before, problem)
          expect(refusal === undefined, `${id} ${place.id}`).toBe(shownAsWritten(before, typo))
          if (refusal !== undefined) {
            expect(refusal, `${id} ${place.id}`).toEqual({ reason: 'not-shown' })
            seen.notShown += 1
            continue
          }
          const mend = holdChange(before, [{ key: 's1', step: writing(before, place, place.cel) }])
          if (mend.rows.length === 1) {
            expect(fixVerdict(before, mend.after, problem), `${id} ${place.id}`).toEqual({ fixed: true, languages: [] })
            seen.row += 1
          } else {
            // Offered, and refused once answered as reaching the e-invoice of a report that carries one: what 0097 says it costs.
            const [refused] = mend.refused
            expect(
              [
                mend.refused.length,
                refused?.reason === 'reaching' && refused.reaches.some(({ reaches }) => reaches === 'eInvoice'),
                before.eInvoice !== undefined,
              ],
              `${id} ${place.id}`,
            ).toEqual([1, true, true])
            seen.reaching += 1
          }
        }
      }
      // Each outcome met at least once, so that none of the three is held by a loop that never reached it.
      expect(
        Object.values(seen).every((count) => count > 0),
        JSON.stringify(seen),
      ).toBe(true)
    },
  )

  // A QR-bill's amount is a payment term, which no request shows: a fix
  // of it would ask a model to write what it never read.
  test("in the QR-bill's amount is not offered a fix", () => {
    const invoice = corpus('invoice')
    const amount = invoice.paymentPart?.amount
    const { report, problem } = broken(invoice, { command: 'updatePaymentPart', args: [{ amount: { ...amount, cel: `${amount?.cel ?? ''} +` } }] })
    expect(problem.path).toBe('/paymentPart/amount/cel')
    expect(fixRefusal(report, problem)).toEqual({ reason: 'not-shown' })
  })

  // A QR code's content is shown by what places it alone; an aggregate
  // that computes, and a condition whose literals hold an account, are
  // withheld: none is the report's as the model would read it.
  test("in a code's content, a computing aggregate or a withheld condition is not offered a fix", () => {
    const coded = broken(quotation, {
      command: 'insertComponent',
      args: [
        { region: 'body', index: 0 },
        { id: 'link', kind: 'qrCode', size: 60, errorCorrection: 'M', content: [{ kind: 'expression', expression: { cel: 'header.number +' } }] },
      ],
    })
    const computing = broken(quotation, {
      command: 'putAggregate',
      args: ['total', { fn: 'sum', of: { kind: 'expression', expression: { cel: 'row.amount * dec("1.081") +' } } }],
    })
    const accounts = withAccounts(quotation)
    const condition = placesOf(accounts).find(({ id }) => id === 'bank-condition') as Place
    const withheld = broken(accounts, writing(accounts, condition, `${condition.cel} &&`))
    for (const { report, problem } of [coded, computing, withheld]) expect(fixRefusal(report, problem), problem.path).toEqual({ reason: 'not-shown' })
  })

  // A component's id is named in the description, which is sent as
  // written: an id that holds an account would carry it to the model
  // past every string the request withholds.
  test('about a component whose id holds an account is not offered a fix', () => {
    const accounts = withAccounts(quotation)
    const { report, problem } = broken(accounts, {
      command: 'updateComponent',
      args: [IBANS.identifier, 'spacer', { visibleWhen: { cel: 'header.contact != null &&' } }],
    })
    expect(shownAsWritten(report, 'header.contact != null &&')).toBe(true)
    expect(fixRefusal(report, problem)).toEqual({ reason: 'account' })
  })

  // A rounding's problem stands at the rounding, which holds no id, and
  // report-core's sentence quotes the aggregate's: an id that holds an
  // account would leave in the sentence, which nothing else reads.
  test('whose sentence quotes an account is not offered a fix', () => {
    const rounding = { scale: 0, mode: 'half-even', increment: '5' } as const
    const { report, problem } = broken(quotation, { command: 'putAggregate', args: [IBANS.identifier, { fn: 'count', rounding }] })
    expect([problem.code, problem.componentId, problem.path.endsWith('/rounding'), holdsAccount(problem.message)]).toEqual([
      'rounding-not-decimal',
      undefined,
      true,
      true,
    ])
    expect(fixRefusal(report, problem)).toEqual({ reason: 'account' })
  })

  // A column's id is named in the description beside its component's: a
  // column whose id holds an account would carry it to the model, its
  // condition shown as written and the sentence quoting none.
  test('about a column whose id holds an account is not offered a fix', () => {
    const cel = 'header.contact != null &&'
    const column = { id: IBANS.identifier, header: 'Konto', width: 20, align: 'left', value: { kind: 'text', text: '-' }, visibleWhen: { cel } } as const
    const { report, problem } = broken(quotation, { command: 'insertColumn', args: ['positions', 0, column] })
    expect([problem.columnId, holdsAccount(problem.message), shownAsWritten(report, cel)]).toEqual([IBANS.identifier, false, true])
    expect(fixRefusal(report, problem)).toEqual({ reason: 'account' })
  })

  // Read whole, the description of the inspection's broken condition
  // holds an account the detector finds across its pointer and the words
  // beside it, which nobody wrote: each string of the problem's own is
  // read alone, as the request reads each of its strings, or a typo in
  // the inspection's defects could never be offered a fix.
  test("reads each string of the problem's own alone, never the description whole", () => {
    const inspection = corpus('service-inspection')
    const place = placesOf(inspection).find(({ id }) => id === 'defects') as Place
    const { report, problem } = broken(inspection, writing(inspection, place, `${place.cel} &&`))
    expect(holdsAccount(fixDescription(problem))).toBe(true)
    expect(fixRefusal(report, problem)).toBeUndefined()
  })

  // A language's expression is the language's, whose words the change
  // never writes; a fix of it would be refused for want of a command.
  test('that names a language is not offered a fix', () => {
    const { report, locale } = withLanguage(SALES_REPORT.report)
    const after = applied(report, { command: 'translateExpression', args: [locale, '"Total " + group.key', { cel: '"Total " + group.key +' }] })
    const problem = diagnoseByLanguage(after).languages[0]?.diagnostics.find(({ code }) => code === 'expression-syntax') as Diagnostic
    expect(problem.language).toBe(locale)
    expect(fixRefusal(after, problem)).toEqual({ reason: 'not-offered', group: 'language' })
  })

  // SIX's example bill is the warning every invoice starter carries; a
  // fix of it would ask a model for a person's terms.
  test('of a code not offered is refused by its group', () => {
    const invoice = corpus('invoice')
    const problem = diagnoseByLanguage(invoice).diagnostics.find(({ code }) => code === 'example-payment-part') as Diagnostic
    expect(fixRefusal(invoice, problem)).toEqual({ reason: 'not-offered', group: 'payment' })
  })

  // The hint is sent as written, and every hint @formancy/expressions
  // 0.13.0 and report-core give is a fixed sentence or quotes the
  // expression, which the place rule holds: a hint a later release words
  // otherwise, naming an account the expression does not hold, would go
  // unread were the hint not read alone. Faked, as no hint holds one today.
  test('whose compiler hint holds an account is not offered a fix', () => {
    const { report, problem } = broken(quotation, writing(quotation, placesOf(quotation)[0] as Place, 'header.contact != null &&'))
    expect(fixRefusal(report, problem)).toBeUndefined()
    expect(fixRefusal(report, { ...problem, hint: `IBAN ${IBANS.paragraph}` })).toEqual({ reason: 'account' })
  })

  // A description past a report's longest literal is refused as the
  // change refuses a person's: no report-core sentence is that long
  // today, and the bound holds the one that would be.
  test('whose description is past MAX_TEXT_LENGTH is refused as the change refuses it', () => {
    const { report, problem } = broken(quotation, writing(quotation, placesOf(quotation)[0] as Place, 'header.contact != null &&'))
    const long = { ...problem, message: 'x'.repeat(MAX_TEXT_LENGTH) }
    expect(fixRefusal(report, long)).toEqual({
      reason: 'request',
      refusal: { code: 'description-too-long', length: fixDescription(long).length, max: MAX_TEXT_LENGTH },
    })
  })
})

describe('what a model is asked of a problem', () => {
  // The model is told the problem in report-core's words and the
  // compiler's hint, and where it stands in the report it is shown: a
  // description that said less would leave the model to guess which
  // expression, one that said otherwise would mend another.
  test("is report-core's sentence, the compiler's hint and the problem's place", () => {
    const table = 'positions'
    const { report, problem } = broken(quotation, {
      command: 'updateColumn',
      args: [table, 'article', { visibleWhen: { cel: 'header.contact != null && [1.5].size() > 0' } }],
    })
    expect(problem).toMatchObject({
      code: 'expression-inexact',
      componentId: table,
      columnId: 'article',
      position: { start: 27, end: 30 },
      hint: expect.any(String),
    })
    expect(fixDescription(problem)).toBe(
      [
        'Fix this problem the designer found in the report, and change nothing else.',
        `The problem: ${problem.message}`,
        `The designer suggests: ${problem.hint ?? ''}`,
        'Where: the value at "/regions/body/0/columns/0/visibleWhen/cel" in "report", in the component "positions", its column "article", its characters 27 to 29, counted from 0.',
      ].join('\n'),
    )
    const made = fixRequest(report, problem)
    expect(made.ok && made.request).toMatchObject({ description: fixDescription(problem), selected: { component: table, column: 'article' } })
  })

  // A problem with no component -- an aggregate's -- is placed by its
  // pointer alone, and nothing is selected for it; a problem at the end
  // of an expression is placed before the character that is not there.
  test('places a problem about no component by its pointer, and one at the end before it', () => {
    const cel = 'row.quantity +'
    const { report, problem } = broken(quotation, {
      command: 'putAggregate',
      args: ['quantities', { fn: 'sum', of: { kind: 'expression', expression: { cel } } }],
    })
    expect(problem.componentId).toBeUndefined()
    expect(fixDescription(problem).split('\n').at(-1)).toBe(
      `Where: the value at ${JSON.stringify(problem.path)} in "report", just before its character ${String(cel.length)}, counted from 0.`,
    )
    const made = fixRequest(report, problem)
    expect(made.ok && made.request.selected).toBeUndefined()
  })
})

describe('the verdict on the rows of a fix', () => {
  const place = placesOf(quotation).find(({ id }) => id === 'contact') as Place
  const { report, problem } = broken(quotation, writing(quotation, place, `${place.cel} &&`))
  const sum = (cel: string) => ({ fn: 'sum', of: { kind: 'expression', expression: { cel } } }) as const

  // The promise of a fix's review: a row a person sees leaves the problem
  // gone, by report-core diagnosing again, and nothing else said.
  test('says fixed where the problem is gone and nothing new is given', () => {
    expect(fixVerdict(report, applied(report, writing(report, place, place.cel)), problem)).toEqual({ fixed: true, languages: [] })
  })

  // An answer that restyles the title and leaves the condition broken is
  // a change, not a fix: shown as one, it would read as mending what it
  // did not.
  test('says still there where the problem is not gone', () => {
    expect(fixVerdict(report, applied(report, { command: 'setTitle', args: ['Offerte 2026'] }), problem)).toEqual({ fixed: false, why: 'still-there' })
  })

  /** The contact's condition, still broken, beside a run of its own written `cel`: two problems of one subject. */
  function withRun(cel: string): StepDescriptor {
    const contact = componentOf(report, 'contact')
    if (contact.kind !== 'text') throw new Error('the contact is no text')
    return { command: 'updateComponent', args: ['contact', 'text', { content: [...contact.content, { kind: 'expression', expression: { cel } }] }] }
  }

  // Report-core gives every expression of a component one subject: the
  // condition asked about and a run beside it broken in another way are
  // one code in one component, and counted so, a mend of the run would
  // read as the condition's fix, and the review would say it is gone.
  test('finds the problem again by its sentence, never by its code in its subject alone', () => {
    const two = applied(report, withRun('header.number )'))
    const both = diagnoseByLanguage(two).diagnostics.filter(({ componentId }) => componentId === 'contact')
    expect([both.map(({ code }) => code), new Set(both.map(({ message }) => message)).size]).toEqual([['expression-syntax', 'expression-syntax'], 2])
    const asked = both.find(({ path }) => path.endsWith('/visibleWhen/cel')) as Diagnostic
    expect(fixVerdict(two, applied(two, withRun('header.number')), asked)).toEqual({ fixed: false, why: 'still-there' })
    expect(fixVerdict(two, applied(two, writing(two, place, place.cel)), asked)).toEqual({ fixed: true, languages: [] })
  })

  // What 0097 says a fix costs: two expressions of one subject that give
  // one sentence are told apart by nothing a diagnostic carries, so a mend
  // of the one asked about is still there while the other stands -- a
  // fix refused, never one claimed.
  test('says still there where its subject gives its sentence twice and one is mended', () => {
    const two = applied(report, withRun('header.number +'))
    const both = diagnoseByLanguage(two).diagnostics.filter(({ componentId }) => componentId === 'contact')
    expect([both.length, new Set(both.map(({ code, message }) => `${code} ${message}`)).size]).toEqual([2, 1])
    expect(fixVerdict(two, applied(two, writing(two, place, place.cel)), problem)).toEqual({ fixed: false, why: 'still-there' })
  })

  // Recommendation 6 sets a fix no scope: removing what the problem was in
  // leaves nothing to give it, and is fixed, the review showing the person
  // that row -- pinned so that a verdict that refused it is a decision.
  test('says fixed where the rows remove what the problem was in', () => {
    const spacer = broken(quotation, {
      command: 'insertComponent',
      args: [
        { region: 'body', index: 0 },
        { id: 'gap', kind: 'spacer', height: 4, visibleWhen: { cel: 'header.contact != null &&' } },
      ],
    })
    expect(fixVerdict(spacer.report, applied(spacer.report, { command: 'removeComponent', args: ['gap'] }), spacer.problem)).toEqual({
      fixed: true,
      languages: [],
    })
    const aggregate = broken(quotation, { command: 'putAggregate', args: ['quantities', sum('row.quantity +')] })
    expect(fixVerdict(aggregate.report, applied(aggregate.report, { command: 'removeAggregate', args: ['quantities'] }), aggregate.problem)).toEqual({
      fixed: true,
      languages: [],
    })
  })

  // A mend that trades one error for another, or leaves a style unused,
  // gives the person a problem they did not have: said with report-core's
  // sentence, never shown as a fix.
  test('says it gives another where an error or a warning is new', () => {
    const unknown = applied(report, writing(report, place, 'header.nothing != null'))
    expect(fixVerdict(report, unknown, problem)).toMatchObject({
      fixed: false,
      why: 'gives-another',
      diagnostic: { code: 'expression-unknown-name', componentId: 'contact' },
    })
    const unused = applied(report, writing(report, place, place.cel), { command: 'putStyle', args: ['spare', { size: 9 }] })
    expect(fixVerdict(report, unused, problem)).toMatchObject({ fixed: false, why: 'gives-another', diagnostic: { code: 'unused-style', severity: 'warning' } })
  })

  // A fix that writes a word in a translated report leaves each language
  // lacking it, which the change offers no command to write: allowed,
  // and said, or no fix of a word in a translated report could stand.
  test("allows a language's missing word, and says it", () => {
    const { report: translated, locale } = withLanguage(quotation)
    const typo = broken(translated, writing(translated, place, `${place.cel} &&`))
    const mended = applied(typo.report, writing(typo.report, place, place.cel), {
      command: 'insertComponent',
      args: [
        { region: 'body', index: 0 },
        { id: 'thanks', kind: 'text', content: [{ kind: 'text', text: 'Danke vielmals' }] },
      ],
    })
    const verdict = fixVerdict(typo.report, mended, typo.problem)
    expect(verdict.fixed && verdict.languages.map(({ code, language }) => [code, language])).toEqual([['word-missing', locale]])
  })

  // A fix that takes a translated word out of the report leaves the
  // language's translation unused, which the change offers no command to
  // remove: allowed, and said, or no fix that rewrites a translated text
  // could stand.
  test("allows a language's word left unused, and says it", () => {
    const { report: declared, locale } = withLanguage(quotation)
    const translated = applied(declared, { command: 'translateWord', args: [locale, 'z. Hd. ', 'à l’att. '] })
    const typo = broken(translated, writing(translated, place, `${place.cel} &&`))
    const contact = componentOf(typo.report, 'contact')
    if (contact.kind !== 'text') throw new Error('the contact is no text')
    const mended = applied(typo.report, {
      command: 'updateComponent',
      args: ['contact', 'text', { visibleWhen: { ...contact.visibleWhen, cel: place.cel }, content: contact.content.filter(({ kind }) => kind !== 'text') }],
    })
    const verdict = fixVerdict(typo.report, mended, typo.problem)
    expect(verdict.fixed && verdict.languages.map(({ code, language }) => [code, language])).toEqual([['unused-translation', locale]])
  })

  // A problem about no component is found again by its pointer: found by
  // its identity, every aggregate's syntax error would be one, and a
  // mend of one would read as a fix of another.
  test('finds a problem about no component again by its pointer', () => {
    const two = applied(
      quotation,
      { command: 'putAggregate', args: ['p', sum('row.quantity +')] },
      { command: 'putAggregate', args: ['q', sum('row.amount +')] },
    )
    const [p, q] = diagnoseByLanguage(two).diagnostics.filter(({ code }) => code === 'expression-syntax') as [Diagnostic, Diagnostic]
    expect([p.componentId, q.componentId, fixRefusal(two, p), fixRefusal(two, q)]).toEqual([undefined, undefined, undefined, undefined])
    const mended = applied(two, { command: 'putAggregate', args: ['q', sum('row.amount')] })
    expect([fixVerdict(two, mended, p), fixVerdict(two, mended, q)]).toEqual([
      { fixed: false, why: 'still-there' },
      { fixed: true, languages: [] },
    ])
  })

  // An aggregate's pointer counts its place among the aggregates, which a
  // removal before it, or a removal and a put of it again, moves: found
  // there, the broken aggregate would be looked for where another now
  // stands, and the review would say it is gone while it stays broken.
  describe("finds an aggregate's problem again by its aggregate's id", () => {
    const spare = { command: 'putAggregate', args: ['spare', sum('row.amount')] } as const
    const broke = { command: 'putAggregate', args: ['quantities', sum('row.quantity +')] } as const
    const asked = (report: ReportDefinition): Diagnostic =>
      diagnoseByLanguage(report).diagnostics.find(({ code, componentId }) => code === 'expression-syntax' && componentId === undefined) as Diagnostic

    test('where the rows remove an aggregate before it', () => {
      const before = applied(quotation, spare, broke)
      expect(fixVerdict(before, applied(before, { command: 'removeAggregate', args: ['spare'] }), asked(before))).toEqual({
        fixed: false,
        why: 'still-there',
      })
    })

    test('where the rows remove it and put it again, unchanged, after the rest', () => {
      const before = applied(quotation, broke, spare)
      expect(fixVerdict(before, applied(before, { command: 'removeAggregate', args: ['quantities'] }, broke), asked(before))).toEqual({
        fixed: false,
        why: 'still-there',
      })
    })

    // Removed, it is gone, as 0097 says of a removal: another aggregate
    // broken the same way, moved into its place, is that one's problem,
    // which the report gave before, and not this one's.
    test('and nowhere once the rows remove it, whatever moves into its place', () => {
      const before = applied(quotation, broke, { command: 'putAggregate', args: ['amounts', sum('row.amount +')] })
      expect(fixVerdict(before, applied(before, { command: 'removeAggregate', args: ['quantities'] }), asked(before))).toEqual({
        fixed: true,
        languages: [],
      })
    })
  })
})

describe('a problem followed while the report moves under its fix', () => {
  const sum = (cel: string) => ({ fn: 'sum', of: { kind: 'expression', expression: { cel } } }) as const
  const spare = { command: 'putAggregate', args: ['spare', sum('row.amount')] } as const
  const broke = { command: 'putAggregate', args: ['quantities', sum('row.quantity +')] } as const
  const asked = (report: ReportDefinition): Diagnostic =>
    diagnoseByLanguage(report).diagnostics.find(({ code, componentId }) => code === 'expression-syntax' && componentId === undefined) as Diagnostic

  // A builder holds the problem a fix was asked of while a person edits,
  // undoes or redoes, and asks the verdict of the report as it stands:
  // held at its old pointer, an aggregate's problem would be looked for
  // where another aggregate stands now, and the review would say it is
  // gone while it stays broken.
  test("finds an aggregate's problem at its pointer in the report as it stands", () => {
    const before = applied(quotation, spare, broke)
    const moved = applied(before, { command: 'removeAggregate', args: ['spare'] })
    const found = fixProblemIn(before, moved, asked(before))
    expect([found, found?.path === asked(before).path]).toEqual([asked(moved), false])
  })

  // A component's problem is its identity, the sentence among it, wherever
  // the component stands: moved, it is the same problem at another path.
  test('finds a component’s problem by its sentence where the component moved', () => {
    const place = placesOf(quotation).find(({ id }) => id === 'contact') as Place
    const { report, problem } = broken(quotation, writing(quotation, place, `${place.cel} &&`))
    const moved = applied(report, { command: 'moveComponent', args: ['contact', { region: 'summary', index: 0 }] })
    const found = fixProblemIn(report, moved, problem)
    expect([found?.message, found?.componentId, found?.path === problem.path]).toEqual([problem.message, 'contact', false])
  })

  // A problem the report gives no more -- mended by hand while the model
  // answered -- is nowhere: a review of a fix of it would judge rows
  // against a problem that is not there.
  test('finds nothing where the report as it stands gives the problem no more', () => {
    const before = applied(quotation, broke)
    expect(fixProblemIn(before, applied(before, { command: 'putAggregate', args: ['quantities', sum('row.quantity')] }), asked(before))).toBeUndefined()
  })
})

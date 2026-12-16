import { readFileSync } from 'node:fs'
import { INVOICE_LANGUAGES } from '@formancy/report-corpus'
import { diagnoseByLanguage, openReportSession, reachChanges, tryEdit } from '@formancy/report-core'
import type { CommandDescriptor, ReportSession, StepDescriptor } from '@formancy/report-core'
import { reportHash, walkComponents } from '@formancy/report-spec'
import type { ReportDefinition, TextComponent } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { checkable } from '../translation/test-support.js'
import { holdChange, proposeChange } from './proposal.js'
import type { ChangeProposal } from './proposal.js'
import { checkChange } from './reader.js'
import type { ChangeAnswer } from './reader.js'
import { changeRequest } from './request.js'
import { applied, corpus } from './test-support.js'

/**
 * A model's change held step by step before a person sees it, and applied
 * as one step against the report's hash (0095): the recorded answers of
 * `fixtures/answers/change/`, read against the euro invoice's request and
 * proposed against that report as it stands, and as a person left it
 * while the model answered.
 */

const report = corpus('euro-invoice')

/** The recorded answer `name`, read as the run reads one against a request of `of`. */
function answer(name: string, of: ReportDefinition = report): ChangeAnswer {
  const made = changeRequest(of, 'Setze den Titel grösser und die Bankverbindung fett.')
  const verdict = checkChange(
    checkable(readFileSync(new URL(`../../fixtures/answers/change/${name}.txt`, import.meta.url), 'utf8')),
    made.ok ? made.request : (undefined as never),
  )
  if (!verdict.ok) throw new Error(verdict.problem.detail)
  return verdict.value
}

/** `steps` as an answer's, keyed in order. */
const keyed = (...steps: readonly unknown[]) => steps.map((step, index) => ({ key: `s${String(index + 1)}`, step }))

/** The message report-core refuses `step` on `of` with, or the validator's sentence. */
function refusalOf(of: ReportDefinition, step: StepDescriptor): string {
  const outcome = tryEdit(of, (draft) => draft.apply(step))
  if (outcome.ok) throw new Error('not refused')
  return outcome.message
}

/** The batch of a proposal's rows, as a session applies it. */
const batchOf = (proposal: ChangeProposal, rows = proposal.rows): CommandDescriptor => ({ command: 'batch', args: [rows.map(({ step }) => step)] })

function sessionOn(document: ReportDefinition): ReportSession {
  const opened = openReportSession(document)
  if (!opened.ok) throw new Error('not a report')
  return opened.session
}

describe('holding a change', () => {
  // A step held on the report as it was rather than as the steps before
  // it left it would pass alone and fail in the batch, or the reverse:
  // each row's report is the one the row before it left, and the rows in
  // order are the batch a session applies.
  test('holds each step in order on the report the steps before it left', () => {
    const proposal = proposeChange(report, answer('whole'))
    expect([proposal.rows.map(({ key }) => key), proposal.refused]).toEqual([['s1', 's2', 's3'], []])
    expect(proposal.rows.map(({ before }) => before)).toEqual([report, proposal.rows[0]?.after, proposal.rows[1]?.after])
    expect(proposal.after).toBe(proposal.rows[2]?.after)
    expect(proposal.expectedHash).toBe(reportHash(report))
    expect(proposal.after.styles.find(({ id }) => id === 'title')).toEqual({ id: 'title', size: 20, bold: true })
  })

  // Each refusal is where the step is: what a person reads says what
  // refused it in the words of the rule that did, so a step refused by
  // the validator is never said to be refused by the command, and one a
  // proposal does not offer is never sent to the command at all. A step
  // that stood on a refused one is refused in its own words, and the
  // steps after it are held.
  test('refuses a step alone, where it is, in the words of the rule that refused it', () => {
    const proposal = proposeChange(report, answer('refused'))
    const inserted = tryEdit(report, (draft) => draft.apply((answer('refused').steps[6]?.step ?? {}) as StepDescriptor))
    const diagnostic = inserted.ok
      ? diagnoseByLanguage(inserted.report).diagnostics.find(({ severity, componentId }) => severity === 'error' && componentId === 'due-note')
      : undefined
    expect(
      proposal.refused.map(({ key, reason, message, ...rest }) => [
        key,
        reason,
        'code' in rest ? rest.code : 'group' in rest ? rest.group : undefined,
        message,
      ]),
    ).toEqual([
      ['s1', 'command', 'invalid-arguments', 'it is not a command: an object naming one, and its arguments'],
      ['s2', 'command', 'unknown-command', refusalOf(report, { command: 'frobnicate', args: [] } as unknown as StepDescriptor)],
      ['s3', 'command', 'invalid-arguments', refusalOf(report, { command: 'setTitle', args: [42] } as unknown as StepDescriptor)],
      ['s4', 'command', 'not-found', refusalOf(report, { command: 'removeComponent', args: ['nowhere'] })],
      ['s5', 'invalid', undefined, refusalOf(report, { command: 'updateComponent', args: ['title', 'text', { style: 'huge' }] })],
      ['s6', 'character', undefined, expect.stringMatching(/^it holds U\+05D7, of a script a report does not print/)],
      ['s7', 'diagnostic', undefined, diagnostic?.message],
      ['s8', 'not-offered', 'data', expect.stringMatching(/^"putParameter" is not offered: /)],
      ['s9', 'not-offered', 'batch', expect.stringMatching(/^"batch" is not offered: /)],
      ['s10', 'command', 'not-found', refusalOf(report, { command: 'updateComponent', args: ['due-note', 'text', { style: 'heading' }] })],
    ])
    expect(diagnostic?.message).toMatch(/payableBy/)
    expect(proposal.rows.map(({ key }) => key)).toEqual(['s11'])
  })

  // A step is whatever a model wrote: one that is no object, or names a
  // member of every object, must be refused as no command rather than
  // throw and lose every other row.
  test('refuses a step of any shape without throwing', () => {
    const steps = [
      null,
      42,
      [],
      { command: 'constructor', args: [] },
      { command: '__proto__', args: [] },
      { command: 'setTitle' },
      { command: 'setTitle', args: 'Rechnung' },
    ]
    const proposal = holdChange(report, keyed(...steps))
    expect(proposal.rows).toEqual([])
    expect(proposal.refused.map(({ reason, ...rest }) => [reason, 'code' in rest ? rest.code : undefined])).toEqual([
      ['command', 'invalid-arguments'],
      ['command', 'invalid-arguments'],
      ['command', 'invalid-arguments'],
      ['command', 'unknown-command'],
      ['command', 'unknown-command'],
      ['command', 'invalid-arguments'],
      ['command', 'invalid-arguments'],
    ])
  })

  // An expression's escapes print what they decode to, so a source of
  // plain ASCII can print a character no face draws: held by the rule a
  // translation's expressions are held by.
  test('refuses an expression that writes a character a report does not print by an escape', () => {
    const step = { command: 'updateComponent', args: ['title', 'text', { content: [{ kind: 'expression', expression: { cel: '"\\u05D7"' } }] }] }
    expect(holdChange(report, keyed(step)).refused).toMatchObject([
      { key: 's1', reason: 'character', message: expect.stringMatching(/^it writes U\+05D7 by an escape/) },
    ])
  })
})

describe('a change that reaches a payment or a signature', () => {
  // Whom a payment reaches is a person's to change in its own fields
  // (0039, 0044): a step that changes the account a text prints, an EPC
  // QR code's terms, or takes the code away, is refused, and so is one
  // that prints a new account; a command that changes the QR-bill's is
  // not offered, which is said apart. Each is named by its id, never by
  // the account it holds.
  test('is refused, named by what it reaches, and told apart from a command not offered', () => {
    const proposal = proposeChange(report, answer('reaching'))
    expect(proposal.rows.map(({ key }) => key)).toEqual(['s1'])
    expect(
      proposal.refused.map((refusal) => [
        refusal.key,
        refusal.reason,
        refusal.reason === 'reaching' ? refusal.reaches : refusal.reason === 'not-offered' ? refusal.group : undefined,
      ]),
    ).toEqual([
      ['s2', 'reaching', [{ reaches: 'printedAccount', id: 'paid-iban', change: 'words' }]],
      ['s3', 'reaching', [{ reaches: 'epcQrCode', id: 'payment-code', change: 'terms' }]],
      ['s4', 'reaching', [expect.objectContaining({ reaches: 'epcQrCode', id: 'payment-code' })]],
      ['s5', 'not-offered', 'parts'],
      ['s6', 'reaching', [{ reaches: 'printedAccount', id: 'new-account', change: 'inserted' }]],
    ])
    for (const { message } of proposal.refused) expect(message).not.toMatch(/DE89|3704/)
  })

  // A role's place taken away is a change of whom the report asks to
  // sign; put back under its id asking another role, it would be one row
  // a person accepts without seeing whose signature moved. The first is
  // refused as reaching, so the second meets the place still there and
  // is refused in its own words; the report asks what it asked.
  test('is refused for a signing place taken away and put back under its id for another role, and for its signer changed', () => {
    const handover = corpus('flat-handover')
    const place = walkComponents(handover).find(({ component }) => component.id === 'owner-signature')?.component
    const proposal = holdChange(
      handover,
      keyed(
        { command: 'removeComponent', args: ['owner-signature'] },
        {
          command: 'insertComponent',
          args: [
            { region: 'summary', index: 0 },
            { ...place, signer: 'tenant' },
          ],
        },
        { command: 'updateComponent', args: ['owner-date', 'signingPlace', { signer: 'tenant' }] },
      ),
    )
    expect(proposal.refused.map((refusal) => [refusal.key, refusal.reason, refusal.reason === 'reaching' ? refusal.reaches : undefined])).toEqual([
      ['s1', 'reaching', [{ reaches: 'signers', role: 'owner' }]],
      ['s2', 'invalid', undefined],
      [
        's3',
        'reaching',
        expect.arrayContaining([
          { reaches: 'signingPlace', id: 'owner-date' },
          { reaches: 'signers', role: 'tenant' },
        ]),
      ],
    ])
    expect(proposal.after).toBe(handover)
  })

  // Two comparisons that find nothing need not add up to one that finds
  // nothing: report-core's spends one budget of parameters' defaults over
  // both reports it reads. A text that prints a long default many times,
  // taken away, and another put in reach nothing each against the report
  // before it; the report the proposal is held against and the two
  // together read past the budget, and take the text put in for one that
  // may print an account. Compared with the step before, the rows would
  // leave a report that, against the one held, reaches what no row named.
  // About a second (16 December 2026, Intel i9-10900K, Node 24.21.0),
  // more under coverage, so the case is given thirty.
  test('is refused where a step reaches against the report held and not against the report the step before left', () => {
    const long = applied(report, { command: 'putParameter', args: ['long', { type: 'string', label: 'Long', required: false, default: 'x'.repeat(200) }] })
    const reads = Array.from({ length: 85 }, () => 'params.long').join('+')
    const printing = (id: string): TextComponent => ({
      id,
      kind: 'text',
      content: Array.from({ length: 16 }, () => ({ kind: 'expression', expression: { cel: reads } })),
    })
    const held = applied(long, { command: 'insertComponent', args: [{ region: 'body', index: 0 }, printing('printed')] })
    const removed = { command: 'removeComponent', args: ['printed'] } as const
    const inserted = { command: 'insertComponent', args: [{ region: 'body', index: 0 }, printing('reprinted')] } as const
    const [taken, put] = [applied(held, removed), applied(held, removed, inserted)]
    expect([reachChanges(held, taken), reachChanges(taken, put)]).toEqual([[], []])
    const reach = [{ reaches: 'printedAccount', id: 'reprinted', change: 'inserted' }]
    expect(reachChanges(held, put)).toEqual(reach)
    const proposal = holdChange(held, keyed(removed, inserted))
    expect(proposal.rows.map(({ key }) => key)).toEqual(['s1'])
    expect(proposal.refused.map((refusal) => [refusal.key, refusal.reason === 'reaching' ? refusal.reaches : refusal.reason])).toEqual([['s2', reach]])
  }, 30_000)
})

describe('what a proposal says beside its rows', () => {
  // A warning is a person's to weigh, not a reason to refuse: a style no
  // component uses any longer prints nothing wrong. Kept on the row that
  // gave it, and only there.
  test('keeps a new warning on the row that gave it', () => {
    const proposal = proposeChange(report, answer('whole'))
    expect(proposal.rows.map(({ warnings }) => warnings.map(({ code }) => code))).toEqual([[], ['unused-style'], []])
  })

  // A step that puts a component in moves every pointer after it: a
  // finding the report gave already, told apart by its pointer, would be
  // said as the step's own, a warning on a row that gave none.
  test('says no finding the report gave already as new where a step moves it', () => {
    const blank = applied(report, {
      command: 'insertComponent',
      args: [
        { region: 'body', index: 0 },
        { id: 'blank', kind: 'text', content: [{ kind: 'text', text: ' ' }] },
      ],
    })
    expect(diagnoseByLanguage(blank).diagnostics.map(({ code }) => code)).toContain('empty-text')
    const step = {
      command: 'insertComponent',
      args: [
        { region: 'body', index: 0 },
        { id: 'gap', kind: 'spacer', height: 12 },
      ],
    }
    expect(holdChange(blank, keyed(step)).rows.map(({ key, warnings }) => [key, warnings])).toEqual([['s1', []]])
  })

  // The same finding twice is two: a run that reads what the data does
  // not hold, written a second time beside the first, is a new error,
  // though the report gave one just like it.
  test('counts a finding the report gave once as new where a step gives it again', () => {
    const run = { kind: 'expression', expression: { cel: 'header.nowhere' } } as const
    const odd = applied(report, {
      command: 'insertComponent',
      args: [
        { region: 'body', index: 0 },
        { id: 'odd', kind: 'text', content: [run] },
      ],
    })
    expect(diagnoseByLanguage(odd).diagnostics.filter(({ severity, componentId }) => severity === 'error' && componentId === 'odd')).toHaveLength(1)
    const step = { command: 'updateComponent', args: ['odd', 'text', { content: [run, run] }] }
    expect(holdChange(odd, keyed(step)).refused.map(({ key, reason }) => [key, reason])).toEqual([['s1', 'diagnostic']])
  })

  // A word a change writes is the report's own; every language the report
  // declares lacks it until a person or a translation writes it, which is
  // no reason to refuse the change, and is said.
  test('counts the words each declared language would lack, and refuses none for it', () => {
    const step = {
      command: 'insertComponent',
      args: [
        { region: 'summary', index: 0 },
        { id: 'thanks', kind: 'text', content: [{ kind: 'text', text: 'Vielen Dank für Ihren Auftrag.' }] },
      ],
    }
    const proposal = holdChange(INVOICE_LANGUAGES, keyed(step))
    expect(proposal.rows.map(({ key }) => key)).toEqual(['s1'])
    const before = diagnoseByLanguage(INVOICE_LANGUAGES).languages
    expect(proposal.languages.map(({ locale }) => locale)).toEqual(before.map(({ locale }) => locale))
    for (const [index, { missing }] of proposal.languages.entries()) {
      expect(missing.rest.map(({ source }) => source)).toContain('Vielen Dank für Ihren Auftrag.')
      expect(missing.rest).toHaveLength((before[index]?.missing.rest.length ?? 0) + 1)
    }
  })

  // A person who leaves a row out leaves out what stood on it: the rows
  // held again without it, a later row that stood on it falls, said in
  // its own words, rather than being applied onto nothing.
  test('held again without a row a later one stood on, says the later one falls', () => {
    const steps = keyed(
      {
        command: 'insertComponent',
        args: [
          { region: 'summary', index: 0 },
          { id: 'note', kind: 'text', content: [{ kind: 'text', text: 'Hinweis' }] },
        ],
      },
      { command: 'updateComponent', args: ['note', 'text', { style: 'heading' }] },
    )
    expect(holdChange(report, steps).rows.map(({ key }) => key)).toEqual(['s1', 's2'])
    expect(holdChange(report, steps.slice(1)).refused).toEqual([
      { key: 's2', step: steps[1]?.step, reason: 'command', code: 'not-found', message: refusalOf(report, steps[1]?.step as StepDescriptor) },
    ])
  })
})

describe('applying a proposal', () => {
  // One undo step, validated once at its end (0008), so that a person's
  // Undo takes back the whole change and not one row of it.
  test('applies its rows as one step against its hash', () => {
    const session = sessionOn(report)
    const proposal = proposeChange(session.document(), answer('whole'))
    expect(session.apply(batchOf(proposal), { expectedHash: proposal.expectedHash, label: 'Change: 3' }).ok).toBe(true)
    expect(reportHash(session.document())).toBe(reportHash(proposal.after))
    expect(session.undoLabel()).toBe('Change: 3')
    expect(session.undo()).toBe(true)
    expect(session.document()).toEqual(report)
    expect(session.canUndo()).toBe(false)
  })

  // A proposal is made against one version of the report; applied over a
  // person's later edit it could write over it, so the session refuses it
  // by its own rule and changes nothing. Held again on the report as it
  // stands, the same answer is a proposal again, with no new turn.
  test('is refused stale once the report moved, and held again on the report as it stands', () => {
    const session = sessionOn(report)
    const held = answer('whole')
    const proposal = proposeChange(session.document(), held)
    expect(session.apply({ command: 'setTitle', args: ['Rechnung Oktober'] }).ok).toBe(true)
    const before = session.document()
    expect(session.apply(batchOf(proposal), { expectedHash: proposal.expectedHash })).toMatchObject({ ok: false, code: 'stale-document' })
    expect(session.document()).toBe(before)
    const again = proposeChange(session.document(), held)
    expect(again.rows).toHaveLength(3)
    expect(session.apply(batchOf(again), { expectedHash: again.expectedHash }).ok).toBe(true)
    expect(session.document().title).toBe('Rechnung Oktober')
  })
})

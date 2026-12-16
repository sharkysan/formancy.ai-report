import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { createStop } from '../turn/ask.js'
import type { AskModel, ModelPrompt } from '../turn/ask.js'
import { CHANGE_COMPLAINTS, changeBriefing, changeTurn } from './briefing.js'
import type { ChangeProblemKind } from './briefing.js'
import { askForChange } from './reader.js'
import { changeRequest } from './request.js'
import { corpus } from './test-support.js'

/**
 * The reader of a change's answer (0095), over the answers recorded in
 * `fixtures/answers/change/` in the shapes models write them: in a fence
 * after a sentence, between other text and alone; as prose, with no list
 * of steps, a list that is no list, an empty one and one too long;
 * declined, with and without a reason. Each was written against the euro
 * invoice, its bank heading selected; a scripted host answers them turn
 * by turn, and no model is asked.
 */

/** A recorded answer, as a host's model handed it over. */
const answer = (name: string): string => readFileSync(new URL(`../../fixtures/answers/change/${name}.txt`, import.meta.url), 'utf8')

const report = corpus('euro-invoice')
const DESCRIPTION = 'Setze den Titel grösser und die Bankverbindung fett.'
const SELECTED = { component: 'bank-heading' }

const made = changeRequest(report, DESCRIPTION, SELECTED)
const request = made.ok ? made.request : (undefined as never)

/** A host that answers with each recorded answer in turn, keeping every prompt it was asked. */
function scripted(...names: readonly string[]): { readonly ask: AskModel<'change'>; readonly prompts: ModelPrompt<'change'>[] } {
  const prompts: ModelPrompt<'change'>[] = []
  const ask: AskModel<'change'> = (prompt) => {
    prompts.push(prompt)
    return Promise.resolve(answer(names[prompts.length - 1] ?? 'prose'))
  }
  return { ask, prompts }
}

describe('reading an answer', () => {
  // Models put the object in a fence after a sentence however firmly they
  // are told not to; refusing those would spend a turn on formatting.
  test.each(['fenced-after-sentence', 'between-other-text', 'whole'])('reads every step of an answer %s, keyed in order, unread', async (name) => {
    const { ask, prompts } = scripted(name)
    const run = await askForChange(ask, report, DESCRIPTION, SELECTED)
    expect(run.ok && run.attempts).toBe(1)
    expect(run.ok && run.answer).toEqual({
      description: DESCRIPTION,
      selected: SELECTED,
      steps: [
        { key: 's1', step: { command: 'putStyle', args: ['title', { size: 20, bold: true }] } },
        { key: 's2', step: { command: 'updateComponent', args: ['bank-heading', 'text', { style: 'grand' }] } },
        { key: 's3', step: { command: 'updateComponent', args: ['paid-iban', 'text', { style: 'grand' }] } },
      ],
    })
    expect(prompts.map(({ kind, system, user, followUp }) => [kind, system, user, followUp])).toEqual([['change', changeBriefing(), request.user, undefined]])
  })

  // What a step holds is the proposal's to hold, each in its own words; a
  // reader that refused the answer for one step would spend a turn, and
  // the other steps, on it.
  test('keeps a step of any shape for the proposal to hold', async () => {
    const run = await askForChange(scripted('refused').ask, report, DESCRIPTION)
    expect(run.ok && run.answer.steps.map(({ key }) => key)).toEqual(['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11'])
    expect(run.ok && run.answer.steps[0]?.step).toBe('make the title bold')
  })

  // An answer that is no object, holds no list of steps, an empty one or
  // one past the bound cannot be held step by step; each is asked again
  // with that problem alone, the follow-up its complaint.
  test.each([
    ['prose', 'not-json', CHANGE_COMPLAINTS.notJson],
    ['no-steps', 'no-steps', CHANGE_COMPLAINTS.noSteps],
    ['steps-not-a-list', 'no-steps', CHANGE_COMPLAINTS.noSteps],
    ['no-step', 'no-step', CHANGE_COMPLAINTS.noStep],
    ['too-many-steps', 'too-many-steps', CHANGE_COMPLAINTS.tooManySteps],
    ['decline-without-reason', 'unexplained-decline', CHANGE_COMPLAINTS.unexplainedDecline],
  ] as const)('asks again, with that problem alone, after an answer %s', async (name, kind: ChangeProblemKind, detail) => {
    const { ask, prompts } = scripted(name, 'whole')
    const run = await askForChange(ask, report, DESCRIPTION)
    expect(run.ok && run.attempts).toBe(2)
    const plain = changeRequest(report, DESCRIPTION)
    const user = plain.ok ? plain.request.user : ''
    const turn = changeTurn(user, { kind, detail })
    expect([prompts[1]?.user, prompts[1]?.followUp]).toEqual([turn.user, turn.followUp])
    expect(turn.followUp).toBe(`Your previous answer was rejected. Fix exactly this and answer again:\n${detail}`)
    expect(prompts.map(({ attempt, limit }) => [attempt, limit])).toEqual([
      [1, 3],
      [2, 3],
    ])
  })

  // Another turn would be one more paid for -- through a relay, two pastes
  // by hand -- to hear the same decline (formancy.ai 0158).
  test('ends the run on a decline, with its reason', async () => {
    const { ask, prompts } = scripted('decline', 'whole')
    const run = await askForChange(ask, report, DESCRIPTION)
    expect(run).toMatchObject({
      ok: false,
      ended: 'declined',
      attempts: 1,
      reason: 'Die Rechnung liest keinen Steuersatz pro Position, also kann ich keine Spalte dafür einfügen.',
    })
    expect(prompts).toHaveLength(1)
  })

  // Three answers that are none end the run, with each problem in order,
  // rather than asking forever.
  test('gives up after three answers that are none', async () => {
    const run = await askForChange(scripted('prose', 'no-step', 'too-many-steps').ask, report, DESCRIPTION)
    expect(!run.ok && run.ended === 'gave-up' && run.problems.map(({ kind }) => kind)).toEqual(['not-json', 'no-step', 'too-many-steps'])
  })
})

describe('a run not asked, or stopped', () => {
  // A request refused before anything is asked costs no turn, and says
  // why in the request's own terms.
  test('asks nothing for a blank description', async () => {
    const { ask, prompts } = scripted('whole')
    expect(await askForChange(ask, report, '  ')).toEqual({ ok: false, ended: 'not-asked', attempts: 0, refusal: { code: 'no-description' } })
    expect(prompts).toEqual([])
  })

  // A stop pressed while the model answers ends the run at once, and what
  // the model says later is never read as an answer (formancy.ai 0157).
  test('ends at once on a stop, and keeps nothing the model says after it', async () => {
    const stop = createStop()
    const ask: AskModel<'change'> = () => new Promise((resolve) => setTimeout(() => resolve(answer('whole')), 10))
    const run = askForChange(ask, report, DESCRIPTION, undefined, { stop })
    stop.stop()
    expect(await run).toMatchObject({ ok: false, ended: 'stopped', attempts: 1 })
  })
})

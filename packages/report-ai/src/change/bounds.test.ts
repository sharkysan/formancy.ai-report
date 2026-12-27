import { MAX_BATCH_COMMANDS } from '@formancy/report-core'
import { MAX_TEXT_LENGTH, walkComponents } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { askThrough } from '../ask-through.js'
import { briefingDigest } from '../kinds.js'
import type { ModelRequest } from '../ask-through.js'
import { MAX_CHANGE_STEPS, MAX_MODEL_REQUEST_BYTES, requestBytes } from '../limits.js'
import { changeProblems, changeTurn } from './briefing.js'
import { holdChange } from './proposal.js'
import { askForChange } from './reader.js'
import { changeRequest } from './request.js'
import { CORPUS, corpus } from './test-support.js'

/**
 * The bounds a change's turn is held to (0095): the bytes of a turn's
 * body, `{ kind, user, briefing }` as JSON as `askThrough` hands it to a
 * host, measured on the corpus with the longest description and held to
 * the quarter `MAX_MODEL_REQUEST_BYTES`'s comment states, refused one byte
 * past it before anything is asked; and the steps of an answer, held whole
 * at their bound on the corpus's largest report.
 */

/** The longest description a person may write. */
const LONGEST = 'a'.repeat(MAX_TEXT_LENGTH)

/** The bytes the longest turn of a change of `report` would hand a host, refused or not. */
function bytesOf(report: ReportDefinition, description: string): number {
  const made = changeRequest(report, description)
  if (made.ok) return made.request.bytes
  if (made.refusal.code !== 'request-too-large') throw new Error(made.refusal.code)
  return made.refusal.bytes
}

describe('the bytes of a turn', () => {
  // The bound's comment says the corpus's largest change asks no quarter
  // of it with the longest description a person may write: a starter grown
  // toward the bound would have its every change refused for its size.
  test('hold four times the largest body the corpus makes with the longest description', () => {
    const largest = Math.max(...[...CORPUS.values()].map((report) => bytesOf(report, LONGEST)))
    expect(largest * 4).toBeLessThanOrEqual(MAX_MODEL_REQUEST_BYTES)
  })

  // A turn measured by its first part alone would pass here and have its
  // second, which carries a complaint, refused by a server bounded by the
  // same number. The longest turn is what the request says it costs.
  test('are counted on the longest turn a run can send, a complaint after the request', () => {
    const made = changeRequest(corpus('quotation'), 'Setze den Titel grösser.')
    const request = made.ok ? made.request : (undefined as never)
    const turns = [undefined, ...changeProblems()].map((problem) =>
      requestBytes({ kind: 'change', user: changeTurn(request.user, problem).user, briefing: briefingDigest('change') }),
    )
    expect(request.bytes).toBe(Math.max(...turns))
    expect(request.bytes).toBeGreaterThan(turns[0] as number)
  })

  // A request a host's server refuses for its size would be paid for in a
  // round trip, and through a relay pasted for nothing; refused here, it
  // never leaves. The bound itself is a request like any other.
  test('refuse a request one byte past the bound before anything is asked, and ask one at it', async () => {
    const base = corpus('quotation')
    const paragraph = (index: number) => ({ id: `long-${String(index)}`, kind: 'text' as const, content: [{ kind: 'text' as const, text: 'a'.repeat(5_000) }] })
    const sized = (count: number): ReportDefinition => ({
      ...base,
      regions: { ...base.regions, body: [...Array.from({ length: count }, (_, index) => paragraph(index)), ...base.regions.body] },
    })
    let count = 0
    while (bytesOf(sized(count + 1), 'x') <= MAX_MODEL_REQUEST_BYTES - MAX_TEXT_LENGTH + 2) count += 1
    const report = sized(count + 1)
    const short = bytesOf(report, 'x')
    const at = 'x'.repeat(1 + MAX_MODEL_REQUEST_BYTES - short)
    const past = `${at}x`
    expect([bytesOf(report, at), bytesOf(report, past)]).toEqual([MAX_MODEL_REQUEST_BYTES, MAX_MODEL_REQUEST_BYTES + 1])

    const sent: ModelRequest[] = []
    const ask = askThrough((request) => {
      sent.push(request)
      return Promise.resolve({ declined: 'scripted' })
    })
    expect(await askForChange(ask, report, past)).toEqual({
      ok: false,
      ended: 'not-asked',
      attempts: 0,
      refusal: { code: 'request-too-large', bytes: MAX_MODEL_REQUEST_BYTES + 1, max: MAX_MODEL_REQUEST_BYTES },
    })
    expect(sent).toEqual([])
    expect(await askForChange(ask, report, at)).toMatchObject({ ok: false, ended: 'declined', attempts: 1 })
    expect(sent.map(({ kind }) => kind)).toEqual(['change'])
    expect(requestBytes(sent[0] as ModelRequest)).toBeLessThanOrEqual(MAX_MODEL_REQUEST_BYTES)
  })
})

describe('the steps of an answer', () => {
  // A proposal is one batch, so a bound past the batch's would let an
  // answer through that no session could apply.
  test("are bounded inside one batch's", () => {
    expect(MAX_CHANGE_STEPS).toBeLessThanOrEqual(MAX_BATCH_COMMANDS)
  })

  // The bound's comment says a whole answer at it is held at the corpus's
  // largest report, the XRechnung sample, in about six tenths of a second
  // (16 December 2026, Intel i9-10900K, Node 24.21.0): held here whole,
  // every step a row, so that the measured case is one the proposal
  // makes. More under coverage, so given thirty seconds.
  test("are held whole at their bound on the corpus's largest report", () => {
    const largest = [...CORPUS.values()].reduce((most, each) => (JSON.stringify(each).length > JSON.stringify(most).length ? each : most))
    expect(largest.id).toBe(corpus('e-invoice-xrechnung').id)
    const texts = walkComponents(largest).flatMap(({ component }) => (component.kind === 'text' ? [component.id] : []))
    const steps = Array.from({ length: MAX_CHANGE_STEPS }, (_, index) => ({
      key: `s${String(index + 1)}`,
      step: { command: 'updateComponent', args: [texts[index % texts.length], 'text', { keepWithNext: Math.floor(index / texts.length) % 2 === 0 }] },
    }))
    const held = holdChange(largest, steps)
    expect([held.rows.length, held.refused]).toEqual([MAX_CHANGE_STEPS, []])
  }, 30_000)
})

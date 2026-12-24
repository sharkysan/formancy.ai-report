import { createHash } from 'node:crypto'
import { describeCommands, reportFacts } from '@formancy/report-core'
import { describe, expect, test } from 'vitest'
import { briefingDigest, isRequestKind, modelBriefing, REQUEST_KINDS } from '../kinds.js'
import { readAnswer } from '../turn/ask.js'
import { checkable } from '../translation/test-support.js'
import { changeBriefing } from './briefing.js'
import { CHANGE_COMMANDS } from './commands.js'
import { proposeChange } from './proposal.js'
import { checkChange } from './reader.js'
import { changeRequest } from './request.js'
import { corpus } from './test-support.js'

/**
 * The briefing a change is asked under (0095), pinned beside its digest:
 * a change to what a model is told changes lines a reviewer reads, and the
 * digest a host's server compares changes with it. Its last two
 * paragraphs are report-core's own descriptions, held to the registry
 * rather than typed here, so the digest moves with every command or fact
 * report-core adds, and this file's pin with it.
 */
const PROSE = [
  'You change the layout of a report for a report designer, which checks every step of your answer and shows each to a person before anything is used.',
  '',
  'You are given a request: JSON with "change", what the person asks for, in their words; "selected", where present, what they have selected in the designer, a component by "component" and a column of a table by "column" beside it, which "this" in their words refers to; "report", the report as you may change it: its "title", its "locale", the language its words are written in, its "page", "styles", "aggregates" and "regions", each region a list of components, every component and column whole with its words, its expressions and its conditions, but a QR code and an EPC QR code, shown only by what places them; its "datasets", the fields it reads, "header" one row and "detail" a row each, each field by "id", "type", "label", "nullable" and "scale"; its "parameters", the values a person supplies when it prints, each by "id", "type", "label" and "required"; and its "assets", each by "id" and "mediaType"; and "held", what the report carries that you are not shown and never change: "paymentPart", whether it carries a Swiss QR-bill, "eInvoice", the kind of its e-invoice or null, and "languages", the languages it is written in besides its own. Wherever a string is shown as "[account withheld]", the report holds a bank account there that you are not shown: leave that string, and what holds it, as it is.',
  '',
  'Rules:',
  '- Write commands in order. Each is applied to the report the ones before it left, and each must leave a report the format accepts on its own, as every edit a person makes in the designer does.',
  '- Name everything by the id the report holds it by, and give a new component or column an id nothing in the report holds.',
  '- Change only what "change" asks for.',
  '- Never add a field or a parameter. Where the change needs data the report does not read, decline, saying why.',
  "- Never change what \"held\" names, an EPC QR code's payment terms, a QR code's content or a signing place's signer.",
  '- Answer with one JSON object and nothing else, no commentary and no code fence: "steps", a list of at most 32 steps, each "command", one of the commands below, and "args", its arguments after the report, in order. For example: {"steps":[{"command":"updateComponent","args":["title","text",{"style":"heading"}]}]}',
  '- If you cannot make the change, answer {"declined":"<why, for the person who asked>"} instead, the reason written in the language "change" is written in.',
  '',
]

const DIGEST = 'sha256:5586f5fe33af4a2a69a36cc94ea6241f5004ee50c9b351f837d41fe87aecc36d'

/** The briefing's paragraphs after its prose: the commands, then the format. */
const tail = (): readonly string[] => changeBriefing().split('\n').slice(PROSE.length)

describe('the briefing a change is asked under', () => {
  // A briefing reworded without a reviewer seeing it would brief a model
  // otherwise than the reader and the proposal read its answer.
  test('is the prose pinned here, then the commands and the format', () => {
    expect(changeBriefing().split('\n').slice(0, PROSE.length)).toEqual(PROSE)
    expect(tail().map((line) => line.split(': ')[0])).toEqual(['The commands you may use, each with its arguments after the report', '', 'The format'])
  })

  // A model told of a command it may not use writes steps that are
  // refused; one told its arguments otherwise than report-core describes
  // them writes steps report-core refuses; one told another format writes
  // reports the validator refuses. Each is report-core's, read once.
  test("lists the commands CHANGE_COMMANDS offers in report-core's words, and states report-core's facts", () => {
    const [commands, , format] = tail()
    const listed = JSON.parse((commands ?? '').slice((commands ?? '').indexOf(': ') + 2)) as { command: string }[]
    expect(listed).toEqual(describeCommands().commands.filter(({ command }) => CHANGE_COMMANDS[command] === 'offered'))
    expect(JSON.parse((format ?? '').slice('The format: '.length))).toEqual(reportFacts())
  })

  // A host's server compares the digest a page sends with its own; one
  // computed otherwise than as the SHA-256 of the briefing's UTF-8 would
  // be refused by a server that computed it the plain way.
  test("is pinned by the SHA-256 of its UTF-8, beside its text, and Report's table gives it for its kind", () => {
    expect(briefingDigest('change')).toBe(`sha256:${createHash('sha256').update(changeBriefing(), 'utf8').digest('hex')}`)
    expect(briefingDigest('change')).toBe(DIGEST)
    expect(modelBriefing('change')).toBe(changeBriefing())
  })

  // The example a model copies is the shape the answer is read in, and a
  // step the proposal holds: an example the reader or the proposal
  // refused would brief every model into a wrong answer (formancy.ai
  // 0158's "shows how to decline").
  test('shows an answer the reader reads and the proposal holds on a starter, and a decline the reader reads as one', () => {
    const report = corpus('euro-invoice')
    const made = changeRequest(report, 'Setze den Titel als Überschrift.')
    const example = PROSE.find((line) => line.includes('For example: '))?.split('For example: ')[1] ?? ''
    const read = checkChange(checkable(example), made.ok ? made.request : (undefined as never))
    const proposal = read.ok ? proposeChange(report, read.value) : undefined
    expect([proposal?.rows.map(({ key }) => key), proposal?.refused]).toEqual([['s1'], []])
    const decline = /answer (\{.*\}) instead/.exec(PROSE.at(-2) ?? '')?.[1] ?? ''
    expect(readAnswer(decline)).toEqual({ kind: 'declined', reason: '<why, for the person who asked>' })
  })
})

describe('the requests Report makes of a model', () => {
  // A kind is read from a request by a server; one looked up in the table
  // by name would find `constructor` on every object.
  test('are the translation and the change, read by the list', () => {
    expect(REQUEST_KINDS).toEqual(['translation', 'change'])
    expect(['translation', 'change', 'constructor', '__proto__', 'edit', undefined].map(isRequestKind)).toEqual([true, true, false, false, false, false])
  })
})

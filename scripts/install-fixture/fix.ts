/*
 * A problem report-core finds, fixed by a model as a change (report-ai,
 * 0097), from the packed packages under Node: the quotation, its contact's
 * condition left unfinished as a person's typo leaves it, diagnosed, and
 * the problem offered a fix by fixRequest, whose description is
 * report-core's sentence and the problem's place; asked of a host's server
 * through askThrough with that description and the problem's component
 * selected, whose complete is scripted here -- it checks the briefing's
 * digest it was sent, reads what it is asked to fix and where from the
 * request, and answers the condition written again -- and the answer
 * proposed against the session's report, judged fixed by fixVerdict, and
 * its row applied as one step against its hash: the quotation then gives
 * no error, and one undo brings the problem back, which fixProblemIn,
 * the problem followed into the report as it stands, finds there and not
 * in the fixed one. consume.ts runs it and prints what it returns.
 */
import { diagnoseByLanguage, openReportSession } from '@formancy/report-core'
import type { Diagnostic } from '@formancy/report-core'
import { askForChange, askThrough, fixRequest, fixVerdict, proposeChange } from '@formancy/report-ai'
import type { ChangeProposal, ChangeResult, FixRequesting, FixVerdict } from '@formancy/report-ai'
import { briefingDigest } from '@formancy/report-ai'
import { fixProblemIn } from '@formancy/report-ai'
import type { Complete } from '@formancy/report-ai'
import { quotation } from './quotation.js'

const condition = 'header.contact != null'

/** The host's server, scripted: what it was sent, and the condition written again for the problem it was asked to fix. */
const sent: string[] = []
const myServer: Complete = (request) => {
  sent.push(request.kind)
  if (request.briefing !== briefingDigest(request.kind)) return Promise.reject(new Error('the page briefs otherwise than this server'))
  const asked = JSON.parse(request.user) as { readonly change: string; readonly selected?: { readonly component: string } }
  if (!asked.change.startsWith('Fix this problem') || asked.selected?.component !== 'contact')
    return Promise.reject(new Error(`the request asked ${JSON.stringify(asked.change)} of ${JSON.stringify(asked.selected)}`))
  const steps = [{ command: 'updateComponent', args: [asked.selected.component, 'text', { visibleWhen: { cel: condition } }] }]
  return Promise.resolve({ text: JSON.stringify({ steps }) })
}

/** The contact's syntax error, where the session's report gives it. */
const problemIn = (diagnostics: readonly Diagnostic[]): Diagnostic | undefined =>
  diagnostics.find(({ code, componentId }) => code === 'expression-syntax' && componentId === 'contact')

export async function fixedByModel(): Promise<string> {
  const opened = openReportSession(quotation)
  if (!opened.ok) throw new Error('the quotation did not open')
  const { session } = opened
  const typed = session.apply({ command: 'updateComponent', args: ['contact', 'text', { visibleWhen: { cel: `${condition} &&` } }] })
  if (!typed.ok) throw new Error(`the typo was refused: ${typed.message}`)
  const problem = problemIn(diagnoseByLanguage(session.document()).diagnostics)
  if (problem === undefined) throw new Error('the typo made no problem')
  const broken = session.document()

  const made: FixRequesting = fixRequest(session.document(), problem)
  if (!made.ok) throw new Error(`no fix is offered: ${made.refusal.reason}`)
  const ask = askThrough(myServer)
  const run: ChangeResult = await askForChange(ask, session.document(), made.request.description, made.request.selected)
  if (!run.ok) throw new Error(`the run ended ${run.ended}`)
  const proposal: ChangeProposal = proposeChange(session.document(), run.answer)
  const verdict: FixVerdict = fixVerdict(session.document(), proposal.after, problem)
  if (!verdict.fixed) throw new Error(`the answer does not fix the problem: ${verdict.why}`)
  const batch = { command: 'batch', args: [proposal.rows.map((row) => row.step)] } as const
  const applied = session.apply(batch, { expectedHash: proposal.expectedHash, label: 'Fix the problem' })
  if (!applied.ok) throw new Error(`the fix was refused: ${applied.message}`)

  if (sent.join() !== 'change') throw new Error(`the server was sent ${String(sent.length)} requests, not the one change`)
  if (!made.request.description.includes(problem.message)) throw new Error("the description holds no report-core's sentence")
  const errors = diagnoseByLanguage(session.document()).diagnostics.filter(({ severity }) => severity === 'error')
  if (errors.length > 0) throw new Error(`the fixed quotation gives ${String(errors.length)} errors`)
  if (fixProblemIn(broken, session.document(), problem) !== undefined) throw new Error('the problem was followed into the fixed quotation')
  session.undo()
  if (problemIn(diagnoseByLanguage(session.document()).diagnostics) === undefined) throw new Error('one undo did not bring the problem back')
  if (fixProblemIn(broken, session.document(), problem)?.message !== problem.message) throw new Error('the problem was not followed back after the undo')

  return `report-ai offered a fix of the quotation's condition left unfinished, asked a scripted server through askThrough with report-core's sentence and the problem's component selected, held the answer's row, judged it to fix the problem and give nothing new, and applied it as one step against the report's hash, the quotation then giving no error and one undo bringing the problem back, found again by fixProblemIn`
}

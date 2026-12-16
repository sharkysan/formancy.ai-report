/*
 * A change a person describes in words, asked of a model (report-ai,
 * 0095), from the packed packages under Node: the quotation, asked of a
 * host's server through askThrough, whose complete is scripted here -- it
 * checks the briefing's digest it was sent, reads the person's words and
 * what they selected from the request, and answers three steps: the title
 * restyled, the selected table's amount column widened, and the payment
 * account set, which no change may hold -- and the answer proposed
 * against the session's report, each step held in order, the account's
 * step refused as not offered, and the rows applied as one step against
 * its hash; an edit made meanwhile refuses the same batch stale.
 * consume.ts runs it and prints what it returns.
 */
import { openReportSession } from '@formancy/report-core'
import { askForChange, askThrough, proposeChange } from '@formancy/report-ai'
import type { ChangeProposal, ChangeResult } from '@formancy/report-ai'
import { briefingDigest, MAX_MODEL_REQUEST_BYTES } from '@formancy/report-ai'
import type { Complete } from '@formancy/report-ai'
import { quotation } from './quotation.js'

/** The host's server, scripted: what it was sent, and three steps for the change it was asked. */
const sent: string[] = []
const myServer: Complete = (request) => {
  sent.push(request.kind)
  if (request.briefing !== briefingDigest(request.kind)) return Promise.reject(new Error('the page briefs otherwise than this server'))
  const asked = JSON.parse(request.user) as { readonly change: string; readonly selected?: { readonly component: string; readonly column?: string } }
  if (asked.selected?.column !== 'amount') return Promise.reject(new Error(`the request selected ${JSON.stringify(asked.selected)}`))
  const steps = [
    { command: 'putStyle', args: ['title', { size: 20, bold: true }] },
    { command: 'updateColumn', args: [asked.selected.component, asked.selected.column, { width: 110 }] },
    { command: 'setPaymentAccount', args: ['CH93 0076 2011 6238 5295 7'] },
  ]
  return Promise.resolve({ text: JSON.stringify({ steps }) })
}

export async function changedByModel(): Promise<string> {
  const opened = openReportSession(quotation)
  if (!opened.ok) throw new Error('the quotation did not open')
  const { session } = opened

  const ask = askThrough(myServer)
  const run: ChangeResult = await askForChange(ask, session.document(), 'Make the title larger and the amounts wider.', {
    component: 'positions',
    column: 'amount',
  })
  if (!run.ok) throw new Error(`the run ended ${run.ended}`)
  const proposal: ChangeProposal = proposeChange(session.document(), run.answer)
  if (proposal.rows.map(({ key }) => key).join() !== 's1,s2') throw new Error(`the proposal held ${proposal.rows.map(({ key }) => key).join()}`)
  const refused = proposal.refused.map(({ key, reason }) => `${key} ${reason}`).join()
  if (refused !== 's3 not-offered') throw new Error(`the proposal refused ${refused}`)
  const batch = { command: 'batch', args: [proposal.rows.map((row) => row.step)] } as const
  const applied = session.apply(batch, { expectedHash: proposal.expectedHash, label: 'Change the report as described' })
  if (!applied.ok) throw new Error(`the proposal was refused: ${applied.message}`)

  if (sent.join() !== 'change') throw new Error(`the server was sent ${String(sent.length)} requests, not the one change`)
  const size = session.document().styles.find(({ id }) => id === 'title')?.size
  if (size !== 20) throw new Error(`the title is set in ${String(size)} points`)
  session.undo()
  session.apply({ command: 'setTitle', args: ['Offerte 2026'] })
  const stale = session.apply(batch, { expectedHash: proposal.expectedHash })
  if (stale.ok || stale.code !== 'stale-document') throw new Error('a proposal applied over a later edit was not refused stale')

  return `report-ai asked a scripted server, through askThrough, for a change of the quotation described in words, its table's column selected, held ${String(proposal.rows.length)} steps in order and refused the step that set the payment account as not offered, applied the rows as one step against the report's hash, the title then in ${String(size)} points, and the same batch refused stale after an edit, every request under ${String(MAX_MODEL_REQUEST_BYTES)} bytes`
}

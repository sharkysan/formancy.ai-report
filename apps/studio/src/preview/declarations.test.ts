// @vitest-environment node

import { openReportSession } from '@formancy/report-core'
import { createReportEditor } from '@formancy/report-builder-core'
import { readPdf, STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { describe, expect, test } from 'vitest'
import { studioImages } from '../images/image-store.js'
import { decodeStarters, encodeStarters } from '../starters/codec.js'
import { preview } from './pipeline.js'
import type { PreviewRequest } from './pipeline.js'

/**
 * A person creates a total, puts it in a sentence, and the PDF prints that
 * number (0158). The table footer row is step 7.
 */

const { starters, images } = decodeStarters(encodeStarters(STARTERS, STARTER_IMAGES))
const found = starters.find((starter) => starter.id === 'invoice')
if (found === undefined) throw new Error('no invoice')
const invoice = found

const CREATED = '2026-10-16T08:00:00Z'

function request(report: PreviewRequest['report']): PreviewRequest {
  return { report, starter: invoice, mode: 'preview', images: studioImages(images).resolve, creationDate: CREATED }
}

async function printed(report: PreviewRequest['report']): Promise<string> {
  const outcome = await preview(request(report), new AbortController().signal)
  if (outcome.kind !== 'printed') throw new Error(`invoice was not printed: ${JSON.stringify(outcome)}`)
  return (await readPdf(outcome.pdf)).pages.flatMap((page) => page.items.map((item) => item.text)).join(' ')
}

describe('a new total in a sentence', () => {
  test('prints the same number the invoice already totals', async () => {
    const before = await printed(invoice.report)
    expect(before).toContain("1'310.38")
    const opening = openReportSession(invoice.report)
    if (!opening.ok) throw new Error('the invoice did not open')
    const editor = createReportEditor(opening.session, { locale: 'de-CH' })
    if (!editor.dispatch({ type: 'addTotal' }).ok) throw new Error('the total was not added')
    if (!editor.dispatch({ type: 'select', id: 'terms' }).ok) throw new Error('the payment term was not selected')
    const sentence = editor.state().properties.fields.find((candidate) => candidate.kind === 'sentence')
    const offer = sentence?.sentence?.insert?.offered.find(({ label }) => label === 'Total: summe1')
    if (sentence === undefined || offer === undefined) throw new Error('the total was not offered')
    if (!editor.dispatch({ type: 'setProperty', key: sentence.key, value: `${sentence.value}${offer.letter}` }).ok)
      throw new Error('the total was not put in the sentence')
    const after = await printed(opening.session.document())
    expect(after).toContain('mit dem QR-Zahlteil unten.1310.38')
  })
})

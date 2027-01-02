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
 * On the invoice, the date set to a long date and the quantity to no
 * decimal places, the PDF shows that, and one undo takes each back (0157).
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

describe('the invoice’s formats', () => {
  test('print a long date and a quantity at no places, and undo each', async () => {
    const opening = openReportSession(invoice.report)
    if (!opening.ok) throw new Error('the invoice did not open')
    const editor = createReportEditor(opening.session, { locale: 'de-CH' })
    const long = new Intl.DateTimeFormat('de-CH', { dateStyle: 'long', timeZone: 'UTC' }).format(Date.UTC(2026, 9, 15))
    const medium = new Intl.DateTimeFormat('de-CH', { dateStyle: 'medium', timeZone: 'UTC' }).format(Date.UTC(2026, 9, 15))
    expect(await printed(invoice.report)).toContain(medium)
    expect(await printed(invoice.report)).toContain('3.75')

    if (!editor.dispatch({ type: 'select', id: 'issued-on' }).ok) throw new Error('the date was not selected')
    if (!editor.dispatch({ type: 'setProperty', key: '/content/1/format/printedAs', value: 'date:long' }).ok) throw new Error('the long date was refused')
    expect(await printed(opening.session.document())).toContain(long)
    if (!editor.dispatch({ type: 'undo' }).ok) throw new Error('undo failed')
    expect(await printed(opening.session.document())).toContain(medium)

    if (!editor.dispatch({ type: 'select', id: 'positions', column: 'quantity' }).ok) throw new Error('the quantity was not selected')
    if (!editor.dispatch({ type: 'setProperty', key: '/value/format/scale', value: '0' }).ok) throw new Error('no places were refused')
    const whole = await printed(opening.session.document())
    expect(whole).not.toContain('3.75')
    expect(whole).toContain('4')
    if (!editor.dispatch({ type: 'undo' }).ok) throw new Error('undo failed')
    expect(await printed(opening.session.document())).toContain('3.75')
  })
})

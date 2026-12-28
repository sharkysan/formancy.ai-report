// @vitest-environment node
import { createReportEditor, pageParts, windowQuestion } from '@formancy/report-builder-core'
import type { PagePart, ReportEditor } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import { dataOf, expectation, readDocx, readPdf, STARTER_CUSTOMERS, starterImages, STARTERS, verify, verifyDocx, wordRefusal } from '@formancy/report-corpus'
import type { Starter } from '@formancy/report-corpus'
import { renderDocx } from '@formancy/report-render-docx'
import { renderPdf } from '@formancy/report-render-pdf'
import { resolveReport } from '@formancy/report-runtime'
import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'

/**
 * The address in an envelope's window as it prints (0141): every template
 * that has one, put there by the one button, at the left and at the right,
 * for every customer it is shown with. The corpus's check reads the PDF:
 * the address whole in what the window always shows, and nothing else in
 * what it may; and the Word file of the same.
 */

/** `starter`'s editor, and the part of its page that is asked for the window. */
function opened({ report, id }: Starter): { readonly editor: ReportEditor; readonly now: () => ReportDefinition; readonly asked: () => readonly PagePart[] } {
  const outcome = openReportSession(report)
  if (!outcome.ok) throw new Error(`${id} is refused`)
  const { session } = outcome
  const editor = createReportEditor(session)
  return {
    editor,
    now: () => session.document(),
    asked: () => pageParts(editor.state()).page.filter((part) => windowQuestion(session.document(), part) !== null),
  }
}

const ASKED = STARTERS.flatMap((starter) =>
  opened(starter)
    .asked()
    .map((part) => [starter.id, starter, part.name] as const),
)

// Asked of the invoice's facts as well, somebody put its number in the
// window; asked of none, nobody finds the choice. A handover's tenant and
// the customer of an inspection are no letter's.
test('the address of every template that is a letter is asked, and nothing else of any', () => {
  expect(ASKED.map(([id, , name]) => `${id}: ${name}`)).toEqual(
    ['quotation', 'invoice', 'euro-invoice', 'e-invoice', 'e-invoice-xrechnung', 'order-confirmation', 'payment-reminder'].map(
      (id) => `${id}: Adresse des Kunden`,
    ),
  )
})

describe('an address in the window', () => {
  test.each(ASKED)(
    'of %s prints there for each of its customers, and nothing beside it',
    async (id, starter) => {
      for (const side of ['left', 'right'] as const) {
        const { editor, now, asked } = opened(starter)
        expect(editor.dispatch({ type: 'setWindow', key: asked()[0]!.key, side })).toEqual({ ok: true })
        for (const customer of STARTER_CUSTOMERS[id] ?? [{ name: 'its own', header: {} }]) {
          const data = dataOf(starter, customer)
          const resolved = resolveReport(now(), data, {
            mode: 'preview',
            parameters: starter.parameters,
            images: starterImages,
            creationDate: '2026-12-28T00:00:00Z',
          })
          if (!resolved.ok) throw new Error(resolved.errors.map(({ message }) => message).join('; '))
          const { document } = resolved
          // A QR-bill's slip prints across the margins, where SIX puts it.
          const expected = expectation(document, { maxPagesExpected: 5, allTextInsidePrintable: document.paymentPart === undefined })
          const fixture = { id: `${id} ${side} ${customer.name}`, title: id, document, maxPages: 5, expect: expected }
          const problems = verify(fixture, await readPdf(await renderPdf(document, { maxPages: 5 })))
          // What the check says of a table's rows is another test's, whose expectation knows them.
          expect(problems.filter((problem) => !/: the row \S+ /.test(problem))).toEqual([])
          if (wordRefusal(document) === undefined) expect(await verifyDocx(fixture, readDocx(renderDocx(document)))).toEqual([])
        }
        editor.dispose()
      }
    },
    120_000,
  )
})

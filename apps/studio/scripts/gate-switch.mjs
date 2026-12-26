// Plan 21's switch across the frameworks in a real browser: an edit made in
// React, the switch, Undo in Angular, the switch back, with the document
// and its history the session's and not a builder's. The edit is the
// quotation's payment line, which prints, so the PDF is held to the session
// too: the first moment the paper says it is no longer busy after the edit,
// its text layer and the Download PDF -- read back with PDF.js in Node --
// both hold the edit, and so does the Word file Download Word offers then,
// read back by the corpus's reader (gate-word.mjs, 0068). The Studio's
// jsdom suite runs the same switch (studio.test.tsx); what it cannot see
// is the PDF the browser drew.
//
// Found by role and accessible name, but for the paper's busy state, its
// text layer and the Download PDF's and the Download Word's addresses,
// which the gate reads as the page draws them.

import { readPdf } from '@formancy/report-corpus'
import { offeredPdf, offeredWord } from './gate-download.mjs'
import { builder, editorOf, open, present, previewOf, said, selectRow, setField, settled, showing, untilLine, WITHIN } from './gate-steps.mjs'
import { wordHolds } from './gate-word.mjs'

/** The quotation's payment line, and what the switch check makes of it. */
/** The line's row, by the name it has (0133): an edit of its words is seen in its field and never in its row. */
const ROW = 'Zahlungsfrist'
const PAYMENT = 'Zahlbar innert 30 Tagen netto.'
const EDITED = 'Zahlbar innert 10 Tagen netto.'

/**
 * After an edit: the paper busy while the render is on its way, then the
 * first frame it is not -- what its text layer holds then, and where
 * Download PDF and Download Word point then -- and the bytes at the PDF's
 * address, read in Node, with the Word file as it was downloaded from its
 * own. A paper that settled on the earlier PDF, or a link to bytes the
 * paper does not show, is found here. Where the Preview printed again before
 * the download and took that address away, the PDF the link offers then
 * is read (offeredPdf), and counted among the pass's rereads: nothing is
 * edited after the edit, so it is a PDF of the same edit. What that loses:
 * a link that never moves off an earlier PDF is still found, but a link
 * one render behind the paper is not, in a pass where a later render
 * lands before the download, since that render's PDF is read in its
 * place. In every other pass the settled frame's own bytes are read.
 */
async function firstSettled(page) {
  await page.waitForFunction(() => document.querySelector('.paper')?.getAttribute('aria-busy') === 'true', undefined, { timeout: WITHIN })
  const handle = await page.waitForFunction(
    () => {
      const paper = document.querySelector('.paper')
      if (paper === null || paper.getAttribute('aria-busy') !== 'false') return null
      const text = [...paper.querySelectorAll('.paper-text span')].map((span) => span.textContent ?? '').join(' ')
      const offered = (name) => [...document.querySelectorAll('a[download]')].find((anchor) => anchor.textContent.trim() === name)?.href ?? null
      return { text: text.replace(/\s+/g, ' '), href: offered('Download PDF'), wordHref: offered('Download Word') }
    },
    undefined,
    { timeout: WITHIN },
  )
  const { text, href, wordHref } = await handle.jsonValue()
  const bytes = (await offeredPdf(page, previewOf(page), { href }))?.bytes ?? new Uint8Array()
  const read = bytes.length === 0 ? { pages: [] } : await readPdf(bytes)
  return {
    text,
    word: await offeredWord(page, previewOf(page), { href: wordHref }),
    downloaded: read.pages
      .flatMap((each) => each.items.map((item) => item.text))
      .join(' ')
      .replace(/\s+/g, ' '),
  }
}

/**
 * Plan 21's switch in a real browser: an edit in React, the switch, Undo
 * in Angular, the switch back. The quotation's payment line, which prints,
 * so the PDF is held to the session too.
 */
export async function frameworkSwitch(gate, page) {
  const { check } = gate
  const editor = editorOf(page)
  await open(page, 'quotation')
  await settled(page)
  await selectRow(editor, ROW)
  await setField(editor, 'Text', EDITED)
  const first = await firstSettled(page)
  check(
    'the edit: once the paper is no longer busy, its pages show the edit',
    first.text.includes(EDITED) ? null : `the text layer then held ${first.text.includes(PAYMENT) ? `the line before the edit, "${PAYMENT}"` : 'neither line'}`,
  )
  check(
    'and Download PDF gives that PDF, read back with PDF.js',
    first.downloaded.includes(EDITED) ? null : `the download ${first.downloaded === '' ? 'was empty' : 'does not hold the edit'}`,
  )
  check("and Download Word gives that render's Word file, which holds the edit, read back by the corpus's reader", wordHolds(first.word, EDITED))
  await untilLine(page, EDITED)
  await builder(page, 'Angular')
  const angular = await editor.evaluate((element) => element.closest('report-builder') !== null)
  check('the switch: the builder shown is Angular’s', angular ? null : 'the region "Report editor" is not inside <report-builder>')
  const line = () => showing(editor, 'Properties', editor.getByRole('textbox', { name: said('field.text'), exact: true }))
  const says = async (words) => present((await line()).filter({ hasText: words }), `field that says "${words}"`)
  check('and the edit made in React is in it, its line still selected', await says(EDITED))
  const undo = editor.getByRole('button', { name: 'Undo', exact: true })
  check(
    'and so is its history: Undo is offered',
    await present(editor.getByRole('button', { name: 'Undo', exact: true, disabled: false }), 'Undo that is not disabled'),
  )
  await undo.click()
  await untilLine(page, PAYMENT).then(
    () => check('undone in Angular, the PDF prints the line as it was', null),
    (error) => check('undone in Angular, the PDF prints the line as it was', error.message),
  )
  await builder(page, 'React')
  const back = await editor.evaluate((element) => element.closest('report-builder') === null)
  check('switched back, the builder shown is React’s', back ? null : 'the region "Report editor" is still inside <report-builder>')
  check('and it shows the line as Angular left it', await says(PAYMENT))
  check(
    'and offers Redo of the edit made before the switch',
    await present(editor.getByRole('button', { name: 'Redo', exact: true, disabled: false }), 'Redo that is not disabled'),
  )
}

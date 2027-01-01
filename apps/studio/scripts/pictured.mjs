// What the English browser's Preview prints of a starter whose picture in
// `docs/images/pictures.json` is the corpus's German page: the invoice is
// the English sample, whose lines `samples.json` records; the reminder and
// the data sheet are rendered here in English, as the Studio opens them.
// Every other starter still prints the page pictures.json records.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { drawingsOn, pageLines, readPdf, STARTER_IMAGES } from '@formancy/report-corpus'
import { renderPdf } from '@formancy/report-render-pdf'
import { resolveReport } from '@formancy/report-runtime'
import { openedStarter } from './opened.mjs'

const images = (ref) => STARTER_IMAGES.find((image) => image.asset === ref.asset && image.digest === ref.digest)

/** The English invoice sample's page, as report-render-pdf pictures it. */
function englishInvoice(repo) {
  const samples = JSON.parse(readFileSync(join(repo, 'docs', 'images', 'samples.json'), 'utf8'))
  const picture = samples.find((each) => each.sample === 'invoice-en')
  if (picture === undefined) throw new Error('docs/images/samples.json has no invoice-en')
  return picture
}

/** Page `page` of `id` printed in English under Node, its lines and its drawings as the pictured check reads them. */
async function englishPage(id, page) {
  const starter = openedStarter(id)
  if (starter === undefined) throw new Error(`the Studio has no starter ${id}`)
  const outcome = resolveReport(starter.report, starter.data, {
    mode: 'preview',
    parameters: starter.parameters,
    images,
    creationDate: new Date().toISOString(),
    locale: starter.printed,
  })
  if (!outcome.ok) throw new Error(`the runtime refuses ${id} in English: ${outcome.errors.map((error) => error.code).join(', ')}`)
  const pdf = await renderPdf(outcome.document, { maxPages: 40 })
  const read = await readPdf(pdf)
  const sheet = read.pages[page - 1]
  if (sheet === undefined) throw new Error(`${id} has no page ${String(page)} in English`)
  return { page, lines: pageLines(sheet).map((line) => line.text), drawings: drawingsOn(sheet) }
}

/**
 * The picture the journey holds starter `id` to, `recorded` the one
 * pictures.json lists. The invoice, the reminder and the data sheet print
 * in English in this browser, so their German pictures are not what the
 * paper shows.
 */
export async function picturedAsOpened(repo, recorded) {
  if (recorded === undefined) return undefined
  if (recorded.starter === 'invoice') return englishInvoice(repo)
  if (recorded.starter === 'payment-reminder' || recorded.starter === 'product-data-sheet') {
    const english = await englishPage(recorded.starter, recorded.page)
    return { ...recorded, ...english }
  }
  return recorded
}

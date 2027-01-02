// The letterhead already on the letter paper (0155), in a real browser, on
// the invoice: asked on the logo, No or Yes. Yes leaves that place white on
// the PDF for letter paper, the address where the mail PDF had it, and
// marks the mail print the preview shows. No prints as today. Word stays
// the mail print's. The invoice is left as it was, with nothing open.

import { readFileSync } from 'node:fs'
import { readPdf } from '@formancy/report-corpus'
import { downloadAddress } from './gate-download.mjs'
import { closed } from './gate-arranging.mjs'
import { part, partsOf, print } from './gate-questions.mjs'
import { present, previewOf, printed, WITHIN } from './gate-steps.mjs'

const LOGO = 'Logo'
// The slip prints the street too; the sender line is the one with the dots between name, street and town.
const SENDER = '· Gewerbestrasse'
const ADDRESS = 'Riverside'

/** The PDF the Preview's link named `name` offers, downloaded as a person downloads it. */
async function fileNamed(page, name) {
  const deadline = Date.now() + WITHIN
  for (;;) {
    await printed(page)
    const href = await downloadAddress(previewOf(page), name)
    if (href !== null) {
      const [download] = await Promise.all([page.waitForEvent('download'), previewOf(page).getByRole('link', { name, exact: true }).click()])
      const { pages } = await readPdf(new Uint8Array(readFileSync(await download.path())))
      return pages.flatMap((each) => each.items.map(({ text }) => text)).join(' ')
    }
    if (Date.now() > deadline) return null
    await page.waitForTimeout(100)
  }
}

/** Until the letter-paper PDF is as `wrong` wants it, or the last it said. */
async function untilPaper(page, wrong) {
  const deadline = Date.now() + WITHIN
  let seen = 'no PDF for letter paper'
  for (;;) {
    const says = await fileNamed(page, 'PDF for letter paper')
    if (says !== null) {
      seen = wrong(says)
      if (seen === null) return null
    }
    if (Date.now() > deadline) return `it has ${seen}`
    await page.waitForTimeout(150)
  }
}

/** The checks, on the invoice; it is left as it was, with nothing open. */
export async function letterPaperChecks(gate, page, { measured }) {
  const { check } = gate
  await part(page, LOGO).click()
  const asked = partsOf(page).getByRole('group', { name: 'Already printed on your letter paper?', exact: true })
  check('the logo asks whether it is already on the letter paper', await present(asked, 'the letter-paper question'))
  check(
    'No is chosen, and the preview is not marked',
    (await asked.getByRole('button', { name: 'No', exact: true }).getAttribute('aria-pressed')) === 'true' &&
      (await previewOf(page).locator('.paper-letterhead').count()) === 0
      ? null
      : 'Yes was chosen, or the letterhead was marked',
  )
  const mail = (await print(page)).says
  check('the PDF to email still has the sender', mail.includes(SENDER) ? null : `it says "${mail.slice(0, 300)}"`)
  await asked.getByRole('button', { name: 'Yes', exact: true }).click()
  check(
    'Yes marks the letterhead on the preview',
    await present(previewOf(page).locator('.paper-letterhead').filter({ hasText: 'already on the letter paper' }), 'the mark'),
  )
  check(
    'the PDF for letter paper has no sender, and the address where it was',
    await untilPaper(page, (says) => (says.includes(SENDER) ? 'the sender is still on it' : says.includes(ADDRESS) ? null : `it says "${says.slice(0, 300)}"`)),
  )
  const after = (await print(page)).says
  check('and the PDF to email still has the sender', after.includes(SENDER) ? null : `it says "${after.slice(0, 300)}"`)
  check('Word stays the mail print’s', (await previewOf(page).getByRole('link', { name: 'Download Word', exact: true }).count()) === 1 ? null : 'no Word file')
  await measured(gate, page, 'the page’s parts, the logo already on the letter paper', { builder: false })
  await asked.getByRole('button', { name: 'No', exact: true }).click()
  check(
    'No takes the mark off, and the letter-paper PDF has the sender again',
    (await previewOf(page).locator('.paper-letterhead').count()) === 0
      ? await untilPaper(page, (says) => (says.includes(SENDER) ? null : `it says "${says.slice(0, 300)}"`))
      : 'the letterhead is still marked',
  )
  await closed(page)
}

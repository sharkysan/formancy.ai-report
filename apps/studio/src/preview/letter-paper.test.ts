// @vitest-environment node

import { STARTER_IMAGES, STARTERS, drawingsOn, readPdf } from '@formancy/report-corpus'
import { roundPt } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { studioImages } from '../images/image-store.js'
import { decodeStarters, encodeStarters } from '../starters/codec.js'
import { BLANK } from '../starters/starters.js'
import { forLetterPaper, letterheadBox, letterheadIds } from './letter-paper.js'
import { preview } from './pipeline.js'

/**
 * The letter-paper print (0155): the logo and the sender gone, their place
 * white, and everything else where the mail print had it. A report that
 * dropped them without keeping the height would pull the address up, and
 * a letter printed on paper that already carries them would show both.
 */

const { starters, images } = decodeStarters(encodeStarters(STARTERS, STARTER_IMAGES))
const CREATED = '2026-10-16T08:00:00Z'
const resolve = studioImages(images).resolve

const starterOf = (id: string) => {
  const starter = starters.find((each) => each.id === id)
  if (starter === undefined) throw new Error(`no starter ${id}`)
  return starter
}

async function printed(id: string) {
  const starter = starterOf(id)
  const outcome = await preview({ report: starter.report, starter, mode: 'preview', images: resolve, creationDate: CREATED }, new AbortController().signal)
  if (outcome.kind !== 'printed') throw new Error(`${id} did not print`)
  return { starter, outcome }
}

describe('the letterhead already on the paper', () => {
  // Without the ids, a letter-paper print would not know what to leave white.
  test('is the logo and the sender line, in the report header or on page 1', () => {
    expect(letterheadIds(starterOf('invoice').report)).toEqual(['logo', 'sender'])
    expect(letterheadIds(starterOf('payment-reminder').report)).toEqual(['logo', 'sender'])
    expect(letterheadIds(BLANK.report)).toEqual([])
  })

  // A spacer of another height would move the address, which letter paper already places.
  test('leaves a spacer of the height the mail print measured, and nothing of the letterhead', async () => {
    const { starter, outcome } = await printed('invoice')
    const paper = forLetterPaper(starter.report, outcome.boxes)
    const box = letterheadBox(outcome.boxes, letterheadIds(starter.report))
    expect(box).not.toBeNull()
    expect(letterheadIds(paper)).toEqual([])
    expect(paper.regions.reportHeader[0]).toMatchObject({ kind: 'spacer', height: roundPt(box?.height ?? 0) })
    expect(paper.regions.reportHeader.some((component) => component.id === 'logo' || component.id === 'sender')).toBe(false)
  })

  // The mail print is today's: the letter-paper print is the one that must not carry the letterhead.
  test('prints the invoice without the sender line, the address where it was, and the mail PDF with both', async () => {
    const { starter, outcome } = await printed('invoice')
    const mail = await readPdf(outcome.pdf)
    const paperOutcome = await preview(
      { report: forLetterPaper(starter.report, outcome.boxes), starter, mode: 'preview', images: resolve, creationDate: CREATED },
      new AbortController().signal,
    )
    if (paperOutcome.kind !== 'printed')
      throw new Error(
        paperOutcome.kind === 'refused'
          ? paperOutcome.errors.map((error) => error.message).join('; ')
          : paperOutcome.kind === 'not-drawn'
            ? `${paperOutcome.refusal.code}: ${paperOutcome.refusal.message}`
            : 'the letter-paper invoice did not print',
      )
    const paper = await readPdf(paperOutcome.pdf)
    const says = (pages: typeof mail.pages, text: string) => pages.some((page) => page.items.some((item) => item.text.includes(text)))
    // The slip prints the street too; the sender line is the one with the dots between name, street and town.
    expect(says(mail.pages, '· Industriestrasse')).toBe(true)
    expect(says(paper.pages, '· Industriestrasse')).toBe(false)
    expect(says(paper.pages, 'Bäckerei Müller AG')).toBe(true)
    const address = (pages: typeof mail.pages) => pages[0]?.items.find((item) => item.text.includes('Bäckerei'))?.top
    expect(address(paper.pages)).toBeCloseTo(address(mail.pages) ?? 0, 0)
    expect(drawingsOn(mail.pages[0]!).length).toBeGreaterThan(drawingsOn(paper.pages[0]!).length)
  })
})

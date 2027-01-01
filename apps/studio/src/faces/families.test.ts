// @vitest-environment node
import { createReportEditor, writtenSo } from '@formancy/report-builder-core'
import type { PageLetters } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import { readPdf, starterImages, STARTERS } from '@formancy/report-corpus'
import { columnNeeds, renderPdf } from '@formancy/report-render-pdf'
import { resolveReport } from '@formancy/report-runtime'
import type { AssetResolver } from '@formancy/report-runtime'
import { readFont } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { faceBytes } from './bytes.js'
import { FAMILIES, familyIn, readyFaces, sampleOf } from './families.js'
import type { FamilyId } from './families.js'

/**
 * The families a whole page may be written in (0148), on what is printed:
 * a press that leaves a page nobody can print is worse than no choice, and
 * a table's column holds a word or refuses the page.
 */
const held = new Map<string, Uint8Array>()
const images: AssetResolver = (ref) => {
  const bytes = held.get(ref.digest)
  return bytes === undefined ? starterImages(ref) : { mediaType: 'font/ttf', bytes }
}
type Starter = (typeof STARTERS)[number]

function documentOf({ data, parameters }: Starter, report: ReportDefinition) {
  const resolved = resolveReport(report, data, { mode: 'preview', parameters, images, creationDate: '2026-12-30T00:00:00Z' })
  if (!resolved.ok) throw new Error(resolved.errors.map(({ message }) => message).join('; '))
  return resolved.document
}

/** Goes from step to step as the list does, each printed, and gives the last print and the report. */
async function through(starter: Starter, steps: readonly (FamilyId | number)[]) {
  const opened = openReportSession(starter.report)
  if (!opened.ok) throw new Error(`${starter.id} is refused`)
  const { session } = opened
  const editor = createReportEditor(session)
  let pdf = new Uint8Array()
  for (const step of steps) {
    const asked: PageLetters = typeof step === 'number' ? { percent: step } : { faces: await readyFaces(step, (digest, bytes) => void held.set(digest, bytes)) }
    const written = writtenSo(session.document(), asked)
    if (written === null) throw new Error(`${starter.id} cannot be written so`)
    const outcome = editor.dispatch({ type: 'setPageLetters', asked, name: String(step), needs: await columnNeeds(documentOf(starter, written)) })
    if (!outcome.ok) throw new Error(outcome.message)
    pdf = Uint8Array.from(await renderPdf(documentOf(starter, session.document()), { maxPages: 40 }))
  }
  editor.dispose()
  return { pdf, report: session.document() }
}

describe('the families of a page', () => {
  // A page in the wrong family by a step back: narrow words made narrow columns, which the family before no longer fitted.
  test.each(STARTERS.map(({ id }) => id))('print %s in each, larger, and back', { timeout: 60_000 }, async (id) => {
    const starter = STARTERS.find((each) => each.id === id) as Starter
    for (const steps of [
      ['classic', 110, 'modern'],
      ['plain', 110, 'classic', 120, 'plain'],
      [90, 'plain', 120, 'modern', 100],
    ] as const) {
      const { report, pdf } = await through(starter, steps)
      expect(pdf.length).toBeGreaterThan(1000)
      expect(familyIn(report)).toBe(steps.findLast((step) => typeof step === 'string'))
      // The page it began with, to the width of every column.
      if (steps.at(-1) === 100) expect(report).toEqual(starter.report)
    }
  })

  test('set every text of a page in the fonts chosen, and the QR-bill’s slip in its own', { timeout: 30_000 }, async () => {
    const invoice = STARTERS.find(({ id }) => id === 'invoice') as Starter
    const { pdf } = await through(invoice, ['classic'])
    const { pages } = await readPdf(pdf)
    const faces = new Set(pages.flatMap(({ items }) => items.flatMap(({ text, font }) => (text.trim() === '' ? [] : [font.replace(/^[A-Z]{6}\+/, '')]))))
    expect([...faces].toSorted()).toEqual(['LiberationSans', 'LiberationSans-Bold', 'LiberationSerif', 'LiberationSerif-Bold'])
  })

  // A file that is not the font its name says would be refused in the visitor's hands, or embedded under a licence nobody read.
  // A page written in a font somebody brought would otherwise say "the template's own", and a press on another family would be the only way back beside Undo.
  test('name a family that is none of the three as yours, once the page names its fonts', async () => {
    const invoice = STARTERS.find(({ id }) => id === 'invoice') as Starter
    const opened = openReportSession(invoice.report)
    if (!opened.ok) throw new Error('invoice is refused')
    const editor = createReportEditor(opened.session)
    const bytes = await faceBytes('LiberationSans-Regular')
    const digest = (await import('@formancy/report-spec')).assetDigest(bytes)
    held.set(digest, bytes)
    const asked = { faces: { normal: digest, bold: digest, italic: digest, boldItalic: digest } }
    const written = writtenSo(opened.session.document(), asked)
    if (written === null) throw new Error('invoice cannot be written so')
    expect(editor.dispatch({ type: 'setPageLetters', asked, name: 'yours', needs: await columnNeeds(documentOf(invoice, written)) }).ok).toBe(true)
    expect(familyIn(opened.session.document(), (each) => each === digest)).toBe('yours')
    expect(familyIn(opened.session.document())).toBeNull()
    expect(await sampleOf('yours')).toBeUndefined()
    expect(await readyFaces('yours', () => undefined)).toBeNull()
    editor.dispose()
  })

  test('carry fonts that may be embedded, each under its own name', async () => {
    for (const { id, files } of FAMILIES) {
      const read = new Map<string, Uint8Array>()
      const faces = await readyFaces(id, (digest, bytes) => void read.set(digest, bytes))
      expect(faces === null).toBe(files === null)
      for (const key of ['normal', 'bold', 'italic', 'boldItalic'] as const) {
        if (faces === null || files === null) continue
        const font = readFont(read.get(faces[key]) as Uint8Array)
        expect(font.ok ? font.names.postScriptName : font.message).toBe(files[key].replace('-Regular', ''))
      }
    }
  })
})

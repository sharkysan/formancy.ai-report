import { ALL_FIXTURES, SHIFTED_FIXTURES, starterImages, STARTERS } from '@formancy/report-corpus'
import { resolveReport } from '@formancy/report-runtime'
import { readFileSync } from 'node:fs'
import PDFDocument from 'pdfkit'
import { chromium, firefox, webkit } from 'playwright'
import ts from 'typescript'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import type { Engine } from './engine.js'
import type { CanvasFace, measureOnCanvas } from './measure-canvas.js'
import { renderPdfWithBoxes } from './node.js'
import { withoutLayoutTables } from './strip-layout.js'
import { documentOf, fixture, TIMEOUT } from './testing/documents.js'
import { LIBERATION_REGULAR, withUnits } from './testing/fonts.js'
import type { AskedWidth, PrintedFace } from './testing/laid-out.js'
import { randomParagraphs } from './testing/random-paragraphs.js'

/**
 * `measureOnCanvas` held to PDFKit in the three engines a person's browser
 * is one of (0121): every width `paragraphLines` asks for of the starters
 * in every language, of the corpus's fixtures and of random paragraphs, in
 * the report's own Roboto and in a host's fonts, measured on a canvas in
 * the very bytes the render embeds a subset of, is the number PDFKit gives.
 * The rule decides by those numbers and nothing else, and `lines.test.ts`
 * holds it to pdfmake by PDFKit's: so the lines a page works out in any of
 * the three are the PDF's.
 *
 * The one suite here that launches a browser, and the one place in the
 * repository Firefox and WebKit run: `pnpm --filter
 * @formancy/report-render-pdf exec playwright install chromium firefox
 * webkit` once, and a browser not installed fails its case rather than
 * passing it over.
 */

const { laid } = await vi.hoisted(async () => ({ laid: new (await import('./testing/laid-out.js')).LaidOut() }))
vi.mock('./node-engine.js', async (importOriginal) => ({ engine: laid.collecting((await importOriginal<{ engine: Engine }>()).engine) }))

/** The module as a browser reads it, which imports nothing. */
const MODULE = ts.transpileModule(readFileSync(new URL('./measure-canvas.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 },
}).outputText

/** What a browser measures otherwise, which does not kern there where fontkit does (`measure-canvas.ts`): a word that goes from one script to another with no space between, and a capital before a soft hyphen. */
const OTHERWISE = /\p{Script=Latin}(?=[\p{Script=Greek}\p{Script=Cyrillic}])|[\p{Script=Greek}\p{Script=Cyrillic}](?=\p{Script=Latin})|\p{Lu}\u00ad/u

/** Each width once, by its face. */
const byFace = new Map<string, { readonly face: PrintedFace; readonly widths: Map<string, AskedWidth> }>()

beforeAll(async () => {
  const documents = STARTERS.flatMap((starter) =>
    [starter.report.locale, ...(starter.report.translations ?? []).map(({ locale }) => locale)].map((locale) => {
      const outcome = resolveReport(starter.report, starter.data, {
        mode: 'final',
        parameters: starter.parameters,
        images: starterImages,
        creationDate: '2026-10-15T08:00:00Z',
        locale,
      })
      if (!outcome.ok) throw new Error(JSON.stringify(outcome.errors))
      return outcome.document
    }),
  )
  documents.push(...[...ALL_FIXTURES, ...SHIFTED_FIXTURES].filter(({ expect: { outcome } }) => outcome !== 'refuse').map(({ document }) => document))
  const host = fixture('host-fonts').document.fonts!
  documents.push(documentOf('Roboto', randomParagraphs(21, 150)))
  documents.push({ ...documentOf('A host’s serif', randomParagraphs(22, 150, 'serif')), fonts: host })
  for (const document of documents) {
    await renderPdfWithBoxes(document, { maxPages: 500 })
    laid.read()
  }
  for (const asked of laid.asked) {
    const { font } = asked.face
    const key = `${font.postscriptName} ${font.stream.buffer.length}`
    const face = byFace.get(key) ?? { face: asked.face, widths: new Map<string, AskedWidth>() }
    byFace.set(key, face)
    face.widths.set(`${asked.size} ${asked.text}`, asked)
  }
  // A font of other units is asked at another size: the finest whose units
  // no browser rounds, 4096 to the em.
  const fine = new PDFDocument().font(Buffer.from(withUnits(withoutLayoutTables(LIBERATION_REGULAR), 4096))) as unknown as { readonly _font: PrintedFace }
  byFace.set('fine', { face: fine._font, widths: new Map([...byFace.get([...byFace.keys()][0]!)!.widths]) })
}, 2 * TIMEOUT)

describe('a text measured on a canvas is as wide as the PDF prints it', () => {
  // A width that is a hair out breaks one line in some hundreds elsewhere
  // than the PDF does, and only where it is full: no eye finds it.
  test.each([
    ['Chromium', chromium],
    ['Firefox', firefox],
    ['WebKit', webkit],
  ])(
    'in %s',
    async (_, engine) => {
      const browser = await engine.launch()
      try {
        const page = await browser.newPage()
        const faces = [...byFace.values()].map(({ face: { font }, widths }) => ({
          bytes: Buffer.from(font.stream.buffer).toString('base64'),
          unitsPerEm: font.unitsPerEm,
          asked: [...widths.values()].map(({ text, size }) => ({ text, size })),
        }))
        await page.addScriptTag({ type: 'module', content: `${MODULE}\nglobalThis.measureOnCanvas = measureOnCanvas` })
        const measured = await page.evaluate(async (given) => {
          const measure = (globalThis as unknown as { measureOnCanvas: typeof measureOnCanvas }).measureOnCanvas
          const context = document.createElement('canvas').getContext('2d')!
          const answers: number[][] = []
          for (const [index, { bytes, unitsPerEm, asked }] of given.entries()) {
            const family = `Face ${index}`
            document.fonts.add(
              await new FontFace(
                family,
                Uint8Array.from(atob(bytes), (each) => each.charCodeAt(0)),
              ).load(),
            )
            const runs: CanvasFace[] = asked.map(({ size }) => ({ family, bold: false, italic: false, size, unitsPerEm }))
            const width = measure(context, runs)
            answers.push(asked.map(({ text }, run) => width(text, run)))
          }
          return answers
        }, faces)
        const other = [...byFace.values()].flatMap(({ face, widths }, index) =>
          [...widths.values()].flatMap(({ text, size }, at) => {
            const [printed, drawn] = [face.widthOfString(text, size), measured[index]![at]!]
            return printed === drawn || OTHERWISE.test(text)
              ? []
              : [`${face.font.postscriptName} ${size} ${JSON.stringify(text)}: ${printed}, on the canvas ${drawn}`]
          }),
        )
        expect(other).toEqual([])
      } finally {
        await browser.close()
      }
    },
    TIMEOUT,
  )

  // Faces read nowhere would leave every case above comparing nothing.
  test('of every face the renderer prints a report’s text in, and of a host’s', () => {
    const faces = [...byFace.keys()].map((key) => key.split(' ')[0])
    for (const face of ['Roboto-Regular', 'Roboto-Medium', 'Roboto-Italic', 'Roboto-MediumItalic', 'LiberationSerif', 'LiberationSerif-Bold', 'LiberationMono'])
      expect(faces).toContain(face)
    const texts = [...byFace.values()].flatMap(({ widths }) => [...widths.values()])
    expect(texts.length).toBeGreaterThan(1000)
    expect(texts.filter(({ text }) => OTHERWISE.test(text)).length).toBeLessThan(texts.length / 10)
  })
})

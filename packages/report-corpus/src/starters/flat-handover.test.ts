import { diagnose } from '@formancy/report-core'
import { checkReport, resolveReport } from '@formancy/report-runtime'
import { walkComponents } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { FLAT_HANDOVER_SUBMISSION_V1, HANDOVER_JPEG_WRITTEN, handoverFile } from '../forms/flat-handover.js'
import { FLAT_HANDOVER, HANDOVER_IMAGES } from './flat-handover.js'
import { STARTER_IMAGES, starterImages } from './index.js'

/**
 * The flat handover (0073): the report `generateReport` writes of the
 * handover form's version 1, finished by `HANDOVER_FINISH`, and the
 * version-1 handover the bridge reads into it, both written out as data.
 * What is held here is what the commands made of the draft and that the
 * starter opens and resolves whole; that the report is the draft with the
 * commands applied, and the data and the images what the bridge reads, is
 * held by report-forms' `starter.test.ts`, and what prints by the
 * renderer's `flat-handover.test.ts`, on the PDF.
 */

const { report, data } = FLAT_HANDOVER
const located = (): ReturnType<typeof walkComponents> => walkComponents(report)
const detail = (field: string) => ({ dataset: 'detail', field })

describe('the flat handover', () => {
  // A table in the order the tablet listed the defects, or grouped by
  // anything but the room, prints no room's defects together; a heading
  // kept with one row, or none, may stand at a page's foot with one
  // defect under it, or alone (0059).
  test('groups its defects by room, each room’s heading kept with its first two rows, and orders them by their reference', () => {
    const tables = located().filter(({ component }) => component.kind === 'table')
    expect(tables).toHaveLength(1)
    const table = tables[0]?.component
    expect(table?.kind === 'table' && [table.sort, table.group]).toEqual([
      [{ field: detail('ref'), direction: 'asc' }],
      { by: detail('room'), direction: 'asc', header: [{ kind: 'field', field: detail('room') }], headerStyle: 'heading', keepWithRows: 2, footer: [] },
    ])
  })

  // Page 1 opens with the title and the flat, and every later page with a
  // line that names the flat and the page (0060): the title in the report
  // header as well would print twice, and a page header with no own header
  // for page 1 would print the running line above the title.
  test('prints the title and the flat in page 1’s own header, and from page 2 a running header naming the flat and the page', () => {
    const { regions } = report
    expect(regions.reportHeader).toEqual([])
    expect(regions.firstPageHeader?.map((component) => component.id)).toEqual(['title', 'flat'])
    expect(regions.firstPageHeader?.[1]).toEqual({
      id: 'flat',
      kind: 'text',
      content: [
        { kind: 'field', field: { dataset: 'header', field: 'address' } },
        { kind: 'text', text: ', ' },
        { kind: 'field', field: { dataset: 'header', field: 'floor' } },
      ],
      whenMissing: { kind: 'replace', content: [{ kind: 'field', field: { dataset: 'header', field: 'address' } }] },
    })
    expect(regions.pageHeader).toEqual([
      {
        id: 'running-head',
        kind: 'text',
        style: 'running',
        content: [
          { kind: 'text', text: 'Wohnungsübergabe · ' },
          { kind: 'field', field: { dataset: 'header', field: 'address' } },
          { kind: 'text', text: ' · Seite ' },
          { kind: 'pageNumber' },
        ],
      },
    ])
  })

  // The owner countersigns later, where the tenant signed (0071): a place
  // of another role, of one mark, or above the tenant's mark would be
  // reported for the wrong signer or not beside the signature it answers.
  test('marks two places for the owner beside each other under the tenant’s mark, one to sign and one to date', () => {
    const places = located().filter(({ component }) => component.kind === 'signingPlace')
    expect(places.map(({ component }) => component.kind === 'signingPlace' && [component.id, component.signer, component.mark])).toEqual([
      ['owner-signature', 'owner', 'signature'],
      ['owner-date', 'owner', 'date'],
    ])
    expect(places.map(({ path }) => path)).toEqual(['/regions/body/14/columns/0/components/0', '/regions/body/14/columns/1/components/0'])
    expect(report.regions.body.map((component) => component.id).slice(12)).toEqual(['line-12', 'signature-1', 'owner-places', 'line-13'])
  })

  // An author opens this in the Studio: a refused report or a diagnostic
  // would greet them with a broken one, as starters.test.ts says of every
  // starter.
  test('is valid and opens with no diagnostic', () => {
    const outcome = checkReport(report)
    expect(outcome.ok ? [] : outcome.errors.map((error) => `${error.stage} ${error.code} ${error.path}`)).toEqual([])
    expect(diagnose(report)).toEqual([])
  })

  // Its data is one handover version 1 collected, as the bridge read it:
  // data of another submission, or named by another version, would print
  // a handover the report never read.
  test('resolves the version-1 handover in a final render with no warning, every picture it names the host’s', () => {
    expect(data.source).toEqual({
      provider: 'formancy-form',
      submissions: [
        { id: FLAT_HANDOVER_SUBMISSION_V1.id, form: 'flat-handover', formHash: report.provenance?.kind === 'form' ? report.provenance.formHash : '' },
      ],
    })
    expect(data.detail).toHaveLength((FLAT_HANDOVER_SUBMISSION_V1.data['defects'] as readonly unknown[]).length)
    const outcome = resolveReport(report, data, {
      mode: 'final',
      parameters: FLAT_HANDOVER.parameters,
      images: starterImages,
      creationDate: '2026-11-30T08:00:00Z',
    })
    expect(outcome.ok ? outcome.warnings : outcome.errors.map((error) => `${error.stage} ${error.code} ${error.path} ${error.message}`)).toEqual([])
  })

  // Every picture the handover's data names is among the starters' images,
  // which the corpus's, the renderer's and the gate's resolutions hand the
  // runtime: one missing there would refuse the starter in every render
  // but this package's. The photos' bytes are the corpus's own stored and
  // written copies; that they are what the bridge hands over is
  // report-forms' `starter.test.ts` to hold, since the corpus cannot
  // import the bridge.
  test('names in its data each picture STARTER_IMAGES holds for it, a mark and three photos', () => {
    const header = data.header as Readonly<Record<string, { readonly asset: string; readonly digest: string } | null>>
    const pictures = ['photos_1', 'photos_2', 'photos_3', 'signature_drawn'].map((field) => header[field])
    expect(pictures.map((picture) => HANDOVER_IMAGES.find((image) => image.asset === picture?.asset && image.digest === picture.digest)?.mediaType)).toEqual([
      'image/png',
      'image/png',
      'image/jpeg',
      'image/svg+xml',
    ])
    expect(HANDOVER_IMAGES.every((image) => STARTER_IMAGES.includes(image))).toBe(true)
    const photos = FLAT_HANDOVER_SUBMISSION_V1.data['photos'] as readonly { readonly storageKey: string }[]
    expect(HANDOVER_IMAGES.slice(0, 3).map((image) => image.bytes)).toEqual([handoverFile(photos[0]!), handoverFile(photos[1]!), HANDOVER_JPEG_WRITTEN])
  })
})

import { emptyReport } from '@formancy/report-spec'
import type { Component, Inline, ReportDefinition, SigningPlaceComponent } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { ReportData } from './data.js'
import type { Block, Paragraph, SigningPlace } from './document.js'
import { resolveReport } from './resolve.js'
import type { Resolution, ResolveOptions } from './resolve.js'

/**
 * A signing place resolved into the document's block (0071): its box, its
 * mark and its caption's runs, resolved as a paragraph's in its place, and
 * its signer -- the role a host maps to a person when it sends -- named in
 * a final render alone, as an e-invoice's XML is written in a final render
 * alone (0027).
 */

const CAPTION: readonly Inline[] = [
  { kind: 'text', text: 'Signed for ' },
  { kind: 'field', field: { dataset: 'header', field: 'tenant' }, format: { kind: 'text', transform: 'upper' } },
  { kind: 'text', text: ', ' },
  { kind: 'parameter', parameter: 'town' },
]

/** The tenant's place: a signature over the tenant's name, read from the header, and the town the lease is signed in. */
function place(patch: Partial<SigningPlaceComponent> = {}): SigningPlaceComponent {
  return { id: 'tenant-signs', kind: 'signingPlace', signer: 'tenant', mark: 'signature', width: 200, height: 36, caption: CAPTION, ...patch }
}

/** A lease in German, its summary `components`, its header the tenant's name and its parameter the town. */
function lease(...components: Component[]): ReportDefinition {
  const report = emptyReport('lease', 'Mietvertrag', 'de-CH')
  return {
    ...report,
    styles: [{ id: 'small', size: 8, italic: true }],
    datasets: { header: { id: 'lease', fields: [{ id: 'tenant', type: 'string', label: 'Tenant', nullable: false }] } },
    parameters: [{ id: 'town', type: 'string', label: 'Town', required: false, default: 'Zürich' }],
    regions: { ...report.regions, summary: components },
  }
}

const DATA: ReportData = { header: { tenant: 'Anna Muster' }, completeness: { complete: true, captured: 0 }, consistency: 'host-captured' }
const FINAL: ResolveOptions = { mode: 'final', creationDate: '2026-11-17T08:00:00Z' }
const PREVIEW: ResolveOptions = { ...FINAL, mode: 'preview' }

function body(report: ReportDefinition, options: ResolveOptions = FINAL): readonly Block[] {
  const outcome: Resolution = resolveReport(report, DATA, options)
  if (!outcome.ok) throw new Error(`refused: ${outcome.errors.map((error) => `${error.code} ${error.path} ${error.message}`).join('; ')}`)
  return outcome.document.body
}

describe('a signing place (0071)', () => {
  // The caption prints the report's own words and what it reads, resolved
  // as a paragraph of the same runs in the same place is: a caption that
  // printed a field's raw value, or a format another way, would name a
  // signer under the line otherwise than the page names them above it.
  test('is resolved into a block of its own, its caption the runs a paragraph of the same content prints', () => {
    const [block, paragraph] = body(lease(place(), { id: 'same', kind: 'text', content: CAPTION }))
    expect(block).toEqual<SigningPlace>({
      kind: 'signingPlace',
      id: 'tenant-signs',
      signer: 'tenant',
      mark: 'signature',
      width: 200,
      height: 36,
      caption: (paragraph as Paragraph).runs,
    })
    expect((paragraph as Paragraph).runs).toEqual([{ text: 'Signed for ' }, { text: 'ANNA MUSTER' }, { text: ', ' }, { text: 'Zürich' }])
  })

  // A preview is no document anybody sends to be signed: its place draws
  // its rule and its caption as a final one does, so the page is the same,
  // and names no signer, so that no place of it is ever reported.
  test('names its signer in a final render alone, and a preview draws it the same without one', () => {
    const final = body(lease(place({ mark: 'date' })))[0] as SigningPlace
    const preview = body(lease(place({ mark: 'date' })), PREVIEW)[0] as SigningPlace
    expect(final.signer).toBe('tenant')
    expect(preview).not.toHaveProperty('signer')
    expect({ ...preview, signer: 'tenant' }).toEqual(final)
  })

  // Its style is a component's, resolved as any is: the caption prints in
  // it, and a place whose condition fails prints nothing, nor is it a
  // place anybody signs.
  test('takes its style, and prints nothing where its condition fails', () => {
    expect(body(lease(place({ style: 'small' })))[0]).toMatchObject({ kind: 'signingPlace', style: { size: 8, italic: true } })
    expect(body(lease(place({ visibleWhen: { cel: 'params.town == "Bern"' } })))).toEqual([])
  })

  // A caption that reads a value says who signs once it is read (0100): a
  // final render whose values leave it printing nothing would send a
  // place a signer cannot tell from another, and is refused at the
  // caption, naming the place and never a value. A preview, which nobody
  // signs and whose place names no signer, prints its rule with nothing
  // under it, as it prints a value it lacks as nothing.
  test('is refused in a final render whose values leave its caption printing nothing, and drawn so in a preview', () => {
    const read = place({
      caption: [
        { kind: 'field', field: { dataset: 'header', field: 'tenant' } },
        { kind: 'text', text: ' ' },
        { kind: 'parameter', parameter: 'town' },
      ],
    })
    const blank: ReportData = { ...DATA, header: { tenant: '\u00A0 ' } }
    const outcome = resolveReport(lease(read), blank, { ...FINAL, parameters: { town: '' } })
    expect(outcome.ok ? [] : outcome.errors).toEqual([
      {
        stage: 'resolve',
        code: 'blank-caption',
        path: '/regions/summary/0/caption',
        message:
          'component tenant-signs: its caption prints nothing but white space and characters that show as nothing once its values are read, so nothing under its rule says who signs or dates there',
        componentId: 'tenant-signs',
      },
    ])
    // A zero-width space prints nothing either, though `trim()` keeps it.
    const unseen = resolveReport(lease(read), { ...DATA, header: { tenant: '\u200B' } }, { ...FINAL, parameters: { town: '' } })
    expect(unseen.ok ? [] : unseen.errors.map(({ code, path }) => `${code} ${path}`)).toEqual(['blank-caption /regions/summary/0/caption'])
    const previewed = resolveReport(lease(read), blank, { ...PREVIEW, parameters: { town: '' } })
    const preview = previewed.ok ? previewed.document.body[0] : previewed.errors
    expect(preview).toMatchObject({ kind: 'signingPlace', id: 'tenant-signs', caption: [{ text: '\u00A0 ' }, { text: ' ' }, { text: '' }] })
    expect(preview).not.toHaveProperty('signer')
    // A value that prints a word is a caption that says who signs.
    expect(body(lease(read), { ...FINAL, parameters: { town: 'Bern' } })[0]).toMatchObject({
      signer: 'tenant',
      caption: [{ text: 'Anna Muster' }, { text: ' ' }, { text: 'Bern' }],
    })
  })
})

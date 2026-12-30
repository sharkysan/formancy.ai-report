import { ALL_FIXTURES, starterImages, STARTERS } from '@formancy/report-corpus'
import { resolveReport } from '@formancy/report-runtime'
import type { ResolvedDocument, Table } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { columnNeeds, renderPdf } from './index.js'

/**
 * How narrow a column may be (0148), held to the render it speaks for: at
 * what is said each table prints, and a tenth of a point under it the same
 * word is refused.
 */
function starter(id: string): ResolvedDocument {
  const found = STARTERS.find((each) => each.id === id)
  if (found === undefined) throw new Error(`no starter ${id}`)
  const resolved = resolveReport(found.report, found.data, {
    mode: 'final',
    parameters: found.parameters,
    images: starterImages,
    creationDate: '2026-12-30T00:00:00Z',
  })
  if (!resolved.ok) throw new Error(resolved.errors.map(({ message }) => message).join('; '))
  return resolved.document
}
const tableOf = ({ body }: ResolvedDocument): Table => {
  const table = body.find((block): block is Table => block.kind === 'table')
  if (table === undefined) throw new Error('no table')
  return table
}
/** `document` with its table's columns as wide as `widths` says, and its other tables left out. */
const withWidths = (document: ResolvedDocument, widths: readonly number[]): ResolvedDocument => {
  const table = tableOf(document)
  return { ...document, body: [{ ...table, columns: table.columns.map((column, index) => ({ ...column, width: widths[index] ?? 0 })) }] }
}

describe('columnNeeds', () => {
  // "Zwischensumme" was wider than its column by a point, and nothing said so before the page was refused.
  test.each(['quotation', 'invoice', 'grouped-equipment'])('says how narrow each column of %s may be, to a tenth of a point', async (id) => {
    const document = starter(id)
    const table = tableOf(document)
    const needs = (await columnNeeds(document)).get(table.id)
    const widths = table.columns.map((column) => needs?.get(column.id ?? '') ?? 8.5)
    expect(widths.every((width) => width > 8)).toBe(true)
    await expect(renderPdf(withWidths(document, widths), { maxPages: 60 })).resolves.toBeInstanceOf(Uint8Array)
    for (const [index, width] of widths.entries())
      await expect(renderPdf(withWidths(document, widths.with(index, width - 0.1)), { maxPages: 60 })).rejects.toMatchObject({
        code: 'content-too-large',
        message: expect.stringContaining(`column ${String(index + 1)} is`) as string,
      })
  })

  // Asked of the font the page is to have, not of the one it has: the same words in a host's serif are other widths.
  test('is asked of the faces the document prints in, and of none where it has no table', async () => {
    const document = starter('quotation')
    const own = await columnNeeds(document)
    const fonts = ALL_FIXTURES.find(({ id }) => id === 'host-fonts')?.document.fonts
    if (fonts?.serif === undefined) throw new Error('no serif')
    const serif = await columnNeeds({ ...document, fonts: { sans: fonts.serif } })
    expect(serif.get(tableOf(document).id)).not.toEqual(own.get(tableOf(document).id))
    expect((await columnNeeds({ ...document, body: [] })).size).toBe(0)
  })

  // An id is the report's to choose: a table called so wrote its widths onto every object of the page.
  test('keeps to itself what a table named as a built-in needs', async () => {
    const document = starter('quotation')
    const table = tableOf(document)
    const named = {
      ...table,
      id: 'constructor',
      columns: table.columns.map((column, index) => ({ ...column, id: index === 0 ? 'prototype' : `c${String(index)}` })),
    }
    const needs = await columnNeeds({ ...document, body: [named] })
    expect(needs.get('constructor')?.get('prototype')).toBeGreaterThan(8)
    expect(Object.keys(Object)).toEqual([])
  })
})

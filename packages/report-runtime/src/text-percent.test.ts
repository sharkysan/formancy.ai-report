import type { Component, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { Block, Table, TextStyle } from './document.js'
import { resolveReport } from './resolve.js'

/** All text larger or smaller (0147): every size in the document is the one that prints, and an engine is told of no per cent. */
const words = (id: string, style?: string): Component => ({
  id,
  kind: 'text',
  content: [{ kind: 'text', text: id }],
  ...(style === undefined ? {} : { style }),
})
const report = (textPercent?: number): ReportDefinition => ({
  reportSpecVersion: '0',
  id: 'sizes',
  title: 'Sizes',
  locale: 'en',
  page: { size: 'A4', orientation: 'portrait', margins: { top: 40, right: 40, bottom: 40, left: 40 }, ...(textPercent === undefined ? {} : { textPercent }) },
  styles: [
    { id: 'title', size: 16, bold: true },
    { id: 'strong', bold: true },
    { id: 'small', size: 7 },
  ],
  datasets: { detail: { id: 'lines', fields: [{ id: 'item', type: 'string', label: 'Item', nullable: false }] } },
  parameters: [],
  assets: [],
  aggregates: [],
  regions: {
    reportHeader: [words('title', 'title'), words('plain')],
    pageHeader: [words('small', 'small')],
    body: [
      { id: 'section', kind: 'section', style: 'small', components: [words('inside'), words('strong', 'strong')] },
      {
        id: 'lines',
        kind: 'table',
        dataset: 'detail',
        repeatHeader: true,
        headerStyle: 'strong',
        columns: [
          { id: 'item', header: 'Item', width: 'fill', align: 'left', value: { kind: 'field', field: { dataset: 'detail', field: 'item' } }, style: 'strong' },
          { id: 'again', header: 'Again', width: 'fill', align: 'left', value: { kind: 'field', field: { dataset: 'detail', field: 'item' } }, style: 'title' },
        ],
        emptyText: 'None',
      },
    ],
    pageFooter: [],
    summary: [],
  },
})

function resolved(textPercent?: number, rows: readonly { readonly item: string }[] = [{ item: 'One' }]) {
  const data = { detail: rows, completeness: { complete: true, captured: rows.length }, consistency: 'host-captured' } as const
  const outcome = resolveReport(report(textPercent), data, { mode: 'final', creationDate: '2026-12-30T00:00:00Z' })
  if (!outcome.ok) throw new Error(outcome.errors.map(({ message }) => message).join('; '))
  return outcome.document
}
/** Every paragraph's style by the text it prints. */
const styles = (blocks: readonly Block[]): Record<string, TextStyle | undefined> =>
  Object.assign(
    {},
    ...blocks.map((block) => (block.kind === 'section' ? styles(block.blocks) : block.kind === 'paragraph' ? { [block.id ?? '']: block.style } : {})),
  )

describe('all text at a per cent of its size', () => {
  test('prints each in the size its style names, or its kind’s own, as large', () => {
    const { page, pageHeader, body } = resolved(110)
    expect(styles([...pageHeader, ...body])).toEqual({
      small: { size: 7.7 },
      title: { size: 17.6, bold: true },
      plain: { size: 11 },
      inside: { size: 7.7 },
      strong: { size: 7.7, bold: true },
    })
    const table = body.find((block): block is Table => block.kind === 'table')
    expect([table?.headerStyle, table?.rows[0]?.style, table?.rows[0]?.cellStyles, table?.emptySize]).toEqual([
      { size: 9.9, bold: true },
      { size: 9.9 },
      [
        { size: 9.9, bold: true },
        { size: 17.6, bold: true },
      ],
      9.9,
    ])
    expect(page).not.toHaveProperty('textPercent')
  })

  // A report made before it was there is the document it was, to a key: its PDF is the same bytes.
  test('changes nothing where a report does not say it', () => {
    const { body, pageHeader } = resolved()
    expect(styles([...pageHeader, ...body])).toEqual({
      small: { size: 7 },
      title: { size: 16, bold: true },
      plain: undefined,
      inside: { size: 7 },
      strong: { size: 7, bold: true },
    })
    expect(body.find((block) => block.kind === 'table')).not.toHaveProperty('emptySize')
  })
})

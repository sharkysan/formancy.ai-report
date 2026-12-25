import type { ReportData, ReportDefinition } from '@formancy/report-runtime'
import { firmReport } from './firm-page.js'
import { GERMAN_HOUSE, SWISS_HOUSE } from './house.js'
import type { House } from './house.js'

/**
 * What the live demo's database holds (formancy.ai-data 0215, 0222): each of a
 * firm's tables, what is in it and how many rows, as the database counted
 * them itself.
 */
const detail = (field: string) => ({ dataset: 'detail', field }) as const
const text = (value: string) => ({ kind: 'text', text: value }) as const
const COUNT = { kind: 'number', scale: 0, grouping: true } as const
const rows = (over: 'report' | 'table') => ({ kind: 'aggregate', aggregate: 'rows', over, format: COUNT }) as const

const contents = (house: House): ReportDefinition =>
  firmReport(house, {
    id: 'firm-contents',
    title: 'Was in der Datenbank steht',
    detail: {
      id: 'firm-contents',
      fields: [
        { id: 'place', type: 'integer', label: 'Platz', nullable: false },
        { id: 'name', type: 'string', label: 'Tabelle', nullable: false },
        { id: 'holds', type: 'string', label: 'Inhalt', nullable: false },
        { id: 'row_count', type: 'integer', label: 'Zeilen', nullable: false },
      ],
    },
    parameters: [],
    aggregates: [{ id: 'rows', fn: 'sum', of: { kind: 'field', field: detail('row_count') } }],
    head: [{ id: 'key-figure', kind: 'text', style: 'strong', content: [rows('report'), text(' Zeilen aus fünf Jahren, alle erfunden')] }],
    body: [
      {
        id: 'tables',
        kind: 'table',
        dataset: 'detail',
        columns: [
          { id: 'name', header: 'Tabelle', width: 130, align: 'left', value: { kind: 'field', field: detail('name') } },
          { id: 'holds', header: 'Inhalt', width: 'fill', align: 'left', value: { kind: 'field', field: detail('holds') } },
          { id: 'rows', header: 'Zeilen', width: 70, align: 'right', value: { kind: 'field', field: detail('row_count'), format: COUNT } },
        ],
        sort: [{ field: detail('place'), direction: 'asc' }],
        totals: [
          {
            cells: [
              { column: 'name', value: text(house.total) },
              { column: 'rows', value: rows('table') },
            ],
            style: 'strong',
          },
        ],
        emptyText: 'Keine Tabellen.',
        repeatHeader: true,
      },
    ],
  })

export const [CONTENTS, CONTENTS_DE] = [contents(SWISS_HOUSE), contents(GERMAN_HOUSE)]

/** Some of the tables, as the provider hands them over. */
export const contentsData = (): ReportData => {
  const detailRows = [
    { place: '1', name: 'Kundschaft', holds: 'Name, Adresse und Zahlungsfrist', row_count: '900' },
    { place: '2', name: 'Aufträge', holds: 'Offen, erledigt oder verrechnet', row_count: '7000' },
    { place: '3', name: 'Auftragspositionen', holds: 'Artikel, Menge und Preis', row_count: '34870' },
  ]
  return { detail: detailRows, completeness: { complete: true, captured: detailRows.length }, consistency: 'best-effort' }
}

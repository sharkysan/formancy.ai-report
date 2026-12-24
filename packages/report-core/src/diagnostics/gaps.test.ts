import type { Component, FieldContract, Inline, ParameterDef, ReportDefinition, TextComponent } from '@formancy/report-spec'
import { emptyReport } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { diagnose } from './diagnose.js'
import { gapDiagnostics } from './gaps.js'
import { worded } from '../test-support.js'

/**
 * A text that prints a gap where a value is missing (0113): where it is
 * warned of, and where the report has already said what prints.
 */

const FIELDS: readonly FieldContract[] = [
  { id: 'number', type: 'string', label: 'Nummer', nullable: false },
  { id: 'until', type: 'date', label: 'Gültig bis', nullable: true },
  { id: 'contact', type: 'string', label: 'Kontakt', nullable: true },
]
const PARAMETERS: readonly ParameterDef[] = [
  { id: 'note', type: 'string', label: 'Notiz', required: false },
  { id: 'region', type: 'string', label: 'Region', required: false, default: 'Bern' },
  { id: 'from', type: 'date', label: 'Von', required: true },
]

const field = (id: string): Inline => ({ kind: 'field', field: { dataset: 'header', field: id } })
const words = (text: string): Inline => ({ kind: 'text', text })
const text = (content: readonly Inline[], more: Partial<TextComponent> = {}): TextComponent => ({ id: 'valid', kind: 'text', content, ...more })

const report = (...body: Component[]): ReportDefinition => ({
  ...emptyReport('offer', 'Offerte', 'de-CH'),
  datasets: { header: { id: 'offer', fields: FIELDS } },
  parameters: PARAMETERS,
  regions: { reportHeader: [], pageHeader: [], body, pageFooter: [], summary: [] },
})

const VALID = [words('Gültig bis '), field('until'), words('.')]
const said = (...body: Component[]): readonly string[] => gapDiagnostics(report(...body)).map(({ componentId, path }) => `${componentId} ${path}`)

describe('a text that may print a gap', () => {
  // A quotation whose date is missing prints "Gültig bis ." in a final
  // render, and nothing in the editor or the render says so.
  test('is warned of, naming the value, at the answer it lacks', () => {
    expect(worded(gapDiagnostics(report(text(VALID))))).toEqual([
      {
        severity: 'warning',
        code: 'gap-in-text',
        message: 'text "valid" prints a gap where "Gültig bis" has no value: say what prints then',
        path: '/regions/body/0/whenMissing',
        componentId: 'valid',
      },
    ])
    expect(diagnose(report(text(VALID))).map(({ code }) => code)).toContain('gap-in-text')
    expect(gapDiagnostics(report(text([...VALID, field('contact'), field('until')])))[0]?.message).toContain('"Gültig bis" or "Kontakt" has no value')
  })

  // Asked again after it was answered, an author would stop reading the
  // warnings, this one among them.
  test('is not warned of once it says what prints, whichever answer it gives', () => {
    for (const whenMissing of [{ kind: 'refuse' }, { kind: 'omit' }, { kind: 'blank' }, { kind: 'replace', content: [words('Auf Anfrage')] }] as const)
      expect(said(text(VALID, { whenMissing }))).toEqual([])
  })

  // Report's own starters guard a line with a condition, as every author
  // had to until now: a warning over each of them would be noise.
  test('is not warned of where its condition, or one around it, proves the value is there', () => {
    const until = { cel: 'header.until != null' }
    expect(said(text(VALID, { visibleWhen: until }))).toEqual([])
    expect(said({ id: 'box', kind: 'section', visibleWhen: until, components: [text(VALID)] })).toEqual([])
    expect(said({ id: 'kept', kind: 'keepTogether', components: [{ id: 'box', kind: 'section', visibleWhen: until, components: [text(VALID)] }] })).toEqual([])
  })

  // A condition on another value, or on a neighbour, proves nothing of
  // this one: a period guarded by its start prints without its end.
  test('is warned of where a condition proves another value alone, or stands elsewhere', () => {
    const contact = { cel: 'header.contact != null' }
    expect(said(text(VALID, { visibleWhen: contact }))).toEqual(['valid /regions/body/0/whenMissing'])
    expect(said({ id: 'box', kind: 'section', visibleWhen: { cel: 'header.until != null' }, components: [] }, text(VALID))).toEqual([
      'valid /regions/body/1/whenMissing',
    ])
    expect(gapDiagnostics(report(text([...VALID, field('contact')], { visibleWhen: contact })))[0]?.message).toContain('where "Gültig bis" has no value')
  })

  // A line that is one value and nothing else leaves an empty line, as
  // address blocks do on purpose; two values beside each other leave the
  // comma between them.
  test('is said of a value beside something, and not of one that prints alone', () => {
    expect(said(text([field('contact')]))).toEqual([])
    expect(said(text([words('  '), field('contact')]))).toEqual([])
    expect(said(text([field('number'), field('contact')]))).toEqual(['valid /regions/body/0/whenMissing'])
  })

  // A parameter a host may leave out prints the same gap; one that has a
  // default, or that a host must give, never does.
  test('is said of a parameter that may be left out, and of no other', () => {
    const reading = (id: string): TextComponent => text([words('Notiz: '), { kind: 'parameter', parameter: id }])
    expect(said(reading('note'))).toEqual(['valid /regions/body/0/whenMissing'])
    expect(said(reading('region'))).toEqual([])
    expect(said(reading('from'))).toEqual([])
    expect(said({ ...reading('note'), visibleWhen: { cel: 'params.note != null' } })).toEqual([])
  })
})

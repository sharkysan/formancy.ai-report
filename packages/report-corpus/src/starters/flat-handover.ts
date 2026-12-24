import { createHash } from 'node:crypto'
import type { StepDescriptor } from '@formancy/report-core'
import type { ReportData, ReportDefinition } from '@formancy/report-runtime'
import { FLAT_HANDOVER_SUBMISSION_V1, HANDOVER_JPEG_WRITTEN, handoverFile } from '../forms/flat-handover.js'
import type { Starter, StarterImage } from './starter.js'

/**
 * The flat handover starter (0073): the report `generateReport` writes of
 * the corpus's flat handover form, version 1, in Swiss German, its table
 * over the defects, finished by `HANDOVER_FINISH` -- report-core's
 * commands, applied in one batch -- and the handover version 1 collected,
 * as the bridge reads it into the report, with the pictures it hands over.
 *
 * All of it is written out as data, as the site visit's draft is (0045):
 * the corpus cannot call the generator or the bridge, whose tests import
 * the corpus. report-forms' `starter.test.ts` generates the draft from
 * `FLAT_HANDOVER_V1` with these options, applies these commands, and
 * holds the result equal to this report by its hash; reads
 * `FLAT_HANDOVER_SUBMISSION_V1` into it and holds that equal to this data;
 * and holds the pictures the read hands over equal to these. A change to
 * the generator, a command or the bridge that moves any of it is a change
 * to this file.
 */

/** What the draft was generated with: its id, its locale, and the repeater its table reads. */
export const FLAT_HANDOVER_OPTIONS = { id: 'flat-handover', locale: 'de-CH', detail: { kind: 'repeater', repeater: 'defects' } } as const

const text = (value: string) => ({ kind: 'text', text: value }) as const
const header = (field: string) => ({ kind: 'field', field: { dataset: 'header', field } }) as const
const detail = (field: string) => ({ dataset: 'detail', field }) as const

/** A place for the owner, who countersigns later (0071): as wide as a signature is, and captioned with what goes there. */
const ownerPlace = (id: string, mark: 'signature' | 'date', caption: string) =>
  ({ id, kind: 'signingPlace', signer: 'owner', mark, width: 200, height: 40, caption: [text(caption)] }) as const

/**
 * What finishes the draft, as report-core's commands, applied in one
 * batch: the defects' table ordered by reference and grouped by room, each
 * room's heading kept with its first two rows (0059); page 1's own header,
 * the title moved into it and the flat under it, and a running header from
 * page 2 naming the flat and the page (0060); and under the tenant's mark,
 * in two columns, a place for the owner to sign and one to date (0071).
 * Nothing else is changed: the photos stand as the generator laid them out
 * (0070).
 */
export const HANDOVER_FINISH: readonly StepDescriptor[] = [
  { command: 'setSort', args: ['table', [{ field: detail('ref'), direction: 'asc' }]] },
  {
    command: 'setGroup',
    args: [
      'table',
      { by: detail('room'), direction: 'asc', header: [{ kind: 'field', field: detail('room') }], headerStyle: 'heading', keepWithRows: 2, footer: [] },
    ],
  },
  { command: 'putFirstPageHeader', args: [[]] },
  { command: 'moveComponent', args: ['title', { region: 'firstPageHeader', index: 0 }] },
  {
    command: 'insertComponent',
    args: [
      { region: 'firstPageHeader', index: 1 },
      // A handover that names no floor prints its address alone, never one with a comma after it (0113).
      {
        id: 'flat',
        kind: 'text',
        content: [header('address'), text(', '), header('floor')],
        whenMissing: { kind: 'replace', content: [header('address')] },
      },
    ],
  },
  { command: 'putStyle', args: ['running', { size: 8, color: '#555555' }] },
  {
    command: 'insertComponent',
    args: [
      { region: 'pageHeader', index: 0 },
      {
        id: 'running-head',
        kind: 'text',
        style: 'running',
        content: [text('Wohnungsübergabe · '), header('address'), text(' · Seite '), { kind: 'pageNumber' }],
      },
    ],
  },
  {
    command: 'insertComponent',
    args: [
      { region: 'body', index: 14 },
      {
        id: 'owner-places',
        kind: 'columns',
        columns: [
          { width: 'fill', components: [ownerPlace('owner-signature', 'signature', 'Unterschrift Eigentümerin oder Eigentümer')] },
          { width: 'fill', components: [ownerPlace('owner-date', 'date', 'Datum')] },
        ],
      },
    ],
  },
]

/**
 * The `schemaHash` of the handover form's version 1, written out: what the
 * report's provenance names it by, and its data's source. report-forms'
 * `starter.test.ts` holds it to the hash computed of `FLAT_HANDOVER_V1`.
 */
const VERSION_1 = '2366ff168973ec33e08dce3db96f94dd41fa1ca8d4743ea1bf0cd3ec91ca6c2b'

/** The draft with `HANDOVER_FINISH` applied, as report-core writes it. */
const REPORT: ReportDefinition = {
  reportSpecVersion: '0',
  id: 'flat-handover',
  title: 'Wohnungsübergabe',
  locale: 'de-CH',
  page: { size: 'A4', orientation: 'portrait', margins: { top: 56.69, right: 56.69, bottom: 56.69, left: 56.69 } },
  styles: [
    { id: 'title', size: 16, bold: true },
    { id: 'heading', size: 11, bold: true },
    { id: 'footer', size: 8, align: 'center' },
    { id: 'running', size: 8, color: '#555555' },
  ],
  datasets: {
    header: {
      id: 'answers',
      fields: [
        { id: 'address', type: 'string', label: 'Adresse', nullable: false, form: { path: 'address' } },
        { id: 'floor', type: 'string', label: 'Stockwerk', nullable: true, form: { path: 'floor' } },
        { id: 'handedOverOn', type: 'date', label: 'Übergeben am', nullable: false, form: { path: 'handedOverOn' } },
        { id: 'agent', type: 'string', label: 'Name', nullable: true, form: { path: 'manager.agent' } },
        { id: 'agency', type: 'string', label: 'Verwaltung', nullable: true, form: { path: 'manager.agency' } },
        { id: 'tenantName', type: 'string', label: 'Name', nullable: true, form: { path: 'tenant.tenantName' } },
        { id: 'forwarding', type: 'string', label: 'Neue Adresse', nullable: true, form: { path: 'tenant.forwarding' } },
        { id: 'keys', type: 'integer', label: 'Schlüssel zurückgegeben', nullable: true, form: { path: 'keys' } },
        { id: 'electricity', type: 'decimal', label: 'Strom (kWh)', nullable: true, scale: 1, form: { path: 'meters.electricity' } },
        { id: 'water', type: 'decimal', label: 'Wasser (m³)', nullable: true, scale: 1, form: { path: 'meters.water' } },
        { id: 'photos', type: 'integer', label: 'Fotos', nullable: true, form: { path: 'photos', member: 'count' } },
        { id: 'photos_1', type: 'image', label: 'Fotos', nullable: true, form: { path: 'photos', member: '1' } },
        { id: 'photos_2', type: 'image', label: 'Fotos', nullable: true, form: { path: 'photos', member: '2' } },
        { id: 'photos_3', type: 'image', label: 'Fotos', nullable: true, form: { path: 'photos', member: '3' } },
        { id: 'signature_drawn', type: 'image', label: 'Unterschrift Mieterin oder Mieter', nullable: true, form: { path: 'signature', member: 'drawn' } },
        { id: 'signature_typed', type: 'string', label: 'Unterschrift Mieterin oder Mieter', nullable: true, form: { path: 'signature', member: 'typed' } },
        { id: 'remarks', type: 'string', label: 'Bemerkungen', nullable: true, form: { path: 'remarks' } },
      ],
      form: { kind: 'submission' },
    },
    detail: {
      id: 'rows',
      fields: [
        { id: 'ref', type: 'string', label: 'Nr.', nullable: true, form: { path: 'ref' } },
        { id: 'room', type: 'string', label: 'Raum', nullable: true, form: { path: 'room' } },
        { id: 'description', type: 'string', label: 'Beschreibung', nullable: true, form: { path: 'description' } },
        { id: 'urgency', type: 'string', label: 'Dringlichkeit', nullable: true, form: { path: 'urgency' } },
      ],
      form: { kind: 'repeater', repeater: 'defects' },
    },
  },
  parameters: [],
  assets: [],
  aggregates: [],
  regions: {
    reportHeader: [],
    pageHeader: [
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
    ],
    body: [
      {
        id: 'line-1',
        kind: 'text',
        content: [
          { kind: 'text', text: 'Adresse: ' },
          { kind: 'field', field: { dataset: 'header', field: 'address' } },
        ],
      },
      {
        id: 'line-2',
        kind: 'text',
        content: [
          { kind: 'text', text: 'Stockwerk: ' },
          { kind: 'field', field: { dataset: 'header', field: 'floor' } },
        ],
        whenMissing: { kind: 'blank' },
      },
      {
        id: 'line-3',
        kind: 'text',
        content: [
          { kind: 'text', text: 'Übergeben am: ' },
          { kind: 'field', field: { dataset: 'header', field: 'handedOverOn' }, format: { kind: 'date', style: 'medium' } },
        ],
      },
      {
        id: 'section-1',
        kind: 'section',
        components: [
          { id: 'heading-1', style: 'heading', kind: 'text', content: [{ kind: 'text', text: 'Übergeben durch' }], keepWithNext: true },
          {
            id: 'line-4',
            kind: 'text',
            content: [
              { kind: 'text', text: 'Name: ' },
              { kind: 'field', field: { dataset: 'header', field: 'agent' } },
            ],
            whenMissing: { kind: 'blank' },
          },
          {
            id: 'line-5',
            kind: 'text',
            content: [
              { kind: 'text', text: 'Verwaltung: ' },
              { kind: 'field', field: { dataset: 'header', field: 'agency' } },
            ],
            whenMissing: { kind: 'blank' },
          },
        ],
      },
      {
        id: 'section-2',
        kind: 'section',
        components: [
          { id: 'heading-2', style: 'heading', kind: 'text', content: [{ kind: 'text', text: 'Mieterin oder Mieter' }], keepWithNext: true },
          {
            id: 'line-6',
            kind: 'text',
            content: [
              { kind: 'text', text: 'Name: ' },
              { kind: 'field', field: { dataset: 'header', field: 'tenantName' } },
            ],
            whenMissing: { kind: 'blank' },
          },
          {
            id: 'line-7',
            kind: 'text',
            content: [
              { kind: 'text', text: 'Neue Adresse: ' },
              { kind: 'field', field: { dataset: 'header', field: 'forwarding' } },
            ],
            whenMissing: { kind: 'blank' },
          },
        ],
      },
      {
        id: 'line-8',
        kind: 'text',
        content: [
          { kind: 'text', text: 'Schlüssel zurückgegeben: ' },
          { kind: 'field', field: { dataset: 'header', field: 'keys' } },
        ],
        whenMissing: { kind: 'blank' },
      },
      {
        id: 'section-3',
        kind: 'section',
        components: [
          { id: 'heading-3', style: 'heading', kind: 'text', content: [{ kind: 'text', text: 'Zählerstände' }], keepWithNext: true },
          {
            id: 'line-9',
            kind: 'text',
            content: [
              { kind: 'text', text: 'Strom (kWh): ' },
              { kind: 'field', field: { dataset: 'header', field: 'electricity' }, format: { kind: 'number', scale: 1, grouping: true } },
            ],
            whenMissing: { kind: 'blank' },
          },
          {
            id: 'line-10',
            kind: 'text',
            content: [
              { kind: 'text', text: 'Wasser (m³): ' },
              { kind: 'field', field: { dataset: 'header', field: 'water' }, format: { kind: 'number', scale: 1, grouping: true } },
            ],
            whenMissing: { kind: 'blank' },
          },
        ],
      },
      { id: 'heading-4', style: 'heading', kind: 'text', content: [{ kind: 'text', text: 'Mängel' }], keepWithNext: true },
      {
        id: 'table',
        kind: 'table',
        dataset: 'detail',
        columns: [
          { id: 'column-1', header: 'Nr.', width: 'fill', align: 'left', value: { kind: 'field', field: { dataset: 'detail', field: 'ref' } } },
          { id: 'column-2', header: 'Raum', width: 'fill', align: 'left', value: { kind: 'field', field: { dataset: 'detail', field: 'room' } } },
          {
            id: 'column-3',
            header: 'Beschreibung',
            width: 'fill',
            align: 'left',
            value: { kind: 'field', field: { dataset: 'detail', field: 'description' } },
          },
          { id: 'column-4', header: 'Dringlichkeit', width: 'fill', align: 'left', value: { kind: 'field', field: { dataset: 'detail', field: 'urgency' } } },
        ],
        emptyText: '–',
        repeatHeader: true,
        sort: [{ field: { dataset: 'detail', field: 'ref' }, direction: 'asc' }],
        group: {
          by: { dataset: 'detail', field: 'room' },
          direction: 'asc',
          header: [{ kind: 'field', field: { dataset: 'detail', field: 'room' } }],
          headerStyle: 'heading',
          keepWithRows: 2,
          footer: [],
        },
      },
      {
        id: 'line-11',
        kind: 'text',
        content: [
          { kind: 'text', text: 'Fotos: ' },
          { kind: 'field', field: { dataset: 'header', field: 'photos' } },
        ],
        keepWithNext: true,
        whenMissing: { kind: 'blank' },
      },
      {
        id: 'photos-1',
        kind: 'columns',
        columns: [
          {
            width: 246.94,
            components: [
              {
                id: 'photo-1',
                visibleWhen: { cel: 'header["photos"] != null && header["photos"] >= 1' },
                kind: 'image',
                source: { kind: 'field', field: { dataset: 'header', field: 'photos_1' } },
                width: 234.94,
                height: 176.2,
                fit: 'contain',
              },
            ],
          },
          {
            width: 'fill',
            components: [
              {
                id: 'photo-2',
                visibleWhen: { cel: 'header["photos"] != null && header["photos"] >= 2' },
                kind: 'image',
                source: { kind: 'field', field: { dataset: 'header', field: 'photos_2' } },
                width: 234.94,
                height: 176.2,
                fit: 'contain',
              },
            ],
          },
        ],
      },
      {
        id: 'photos-2',
        kind: 'columns',
        columns: [
          {
            width: 246.94,
            components: [
              {
                id: 'photo-3',
                visibleWhen: { cel: 'header["photos"] != null && header["photos"] >= 3' },
                kind: 'image',
                source: { kind: 'field', field: { dataset: 'header', field: 'photos_3' } },
                width: 234.94,
                height: 176.2,
                fit: 'contain',
              },
            ],
          },
          { width: 'fill', components: [] },
        ],
      },
      {
        id: 'line-12',
        kind: 'text',
        content: [
          { kind: 'text', text: 'Unterschrift Mieterin oder Mieter: ' },
          { kind: 'field', field: { dataset: 'header', field: 'signature_typed' } },
        ],
        keepWithNext: true,
        whenMissing: { kind: 'blank' },
      },
      {
        id: 'signature-1',
        visibleWhen: { cel: 'header["signature_typed"] == null' },
        kind: 'image',
        source: { kind: 'field', field: { dataset: 'header', field: 'signature_drawn' } },
        width: 180,
        height: 60,
        fit: 'contain',
      },
      {
        id: 'owner-places',
        kind: 'columns',
        columns: [
          {
            width: 'fill',
            components: [
              {
                id: 'owner-signature',
                kind: 'signingPlace',
                signer: 'owner',
                mark: 'signature',
                width: 200,
                height: 40,
                caption: [{ kind: 'text', text: 'Unterschrift Eigentümerin oder Eigentümer' }],
              },
            ],
          },
          {
            width: 'fill',
            components: [
              { id: 'owner-date', kind: 'signingPlace', signer: 'owner', mark: 'date', width: 200, height: 40, caption: [{ kind: 'text', text: 'Datum' }] },
            ],
          },
        ],
      },
      {
        id: 'line-13',
        kind: 'text',
        content: [
          { kind: 'text', text: 'Bemerkungen: ' },
          { kind: 'field', field: { dataset: 'header', field: 'remarks' } },
        ],
        whenMissing: { kind: 'blank' },
      },
    ],
    pageFooter: [{ id: 'page-number', style: 'footer', kind: 'text', content: [{ kind: 'pageNumber' }, { kind: 'text', text: ' / ' }, { kind: 'pageCount' }] }],
    summary: [],
    firstPageHeader: [
      { id: 'title', style: 'title', kind: 'text', content: [{ kind: 'text', text: 'Wohnungsübergabe' }] },
      {
        id: 'flat',
        kind: 'text',
        content: [
          { kind: 'field', field: { dataset: 'header', field: 'address' } },
          { kind: 'text', text: ', ' },
          { kind: 'field', field: { dataset: 'header', field: 'floor' } },
        ],
        whenMissing: { kind: 'replace', content: [{ kind: 'field', field: { dataset: 'header', field: 'address' } }] },
      },
    ],
  },
  provenance: { kind: 'form', form: 'flat-handover', formHash: VERSION_1 },
}

/** A picture the bridge hands over, named by the SHA-256 of its bytes under the id the draft's image field reads it by. */
function picture(asset: string, mediaType: StarterImage['mediaType'], bytes: Uint8Array): StarterImage {
  return { asset, digest: `sha256:${createHash('sha256').update(bytes).digest('hex')}`, mediaType, bytes }
}

const refOf = ({ asset, digest }: StarterImage) => ({ asset, digest })
const photos = FLAT_HANDOVER_SUBMISSION_V1.data['photos'] as readonly { readonly storageKey: string }[]
const photo = (index: number): Uint8Array => handoverFile(photos[index] ?? { storageKey: '' }) ?? new Uint8Array()

/** The two PNGs as the host stored them, and the JPEG as the bridge writes it again, without its metadata (0070). */
const PHOTO_1 = picture('form-image-12', 'image/png', photo(0))
const PHOTO_2 = picture('form-image-13', 'image/png', photo(1))
const PHOTO_3 = picture('form-image-14', 'image/jpeg', HANDOVER_JPEG_WRITTEN)

/** The tenant's mark as the bridge draws it: a path of each stroke's points in the version's box, widened by half the stroke (0070). */
const MARK = picture(
  'form-image-15',
  'image/svg+xml',
  new TextEncoder().encode(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 604 204"><path d="M40 150 L60 90 L80 60 L95 75 L100 130 L115 160 L140 120 L160 80 L175 95 L185 140 M210 140 L230 100 L260 85 L290 110 L300 150 L320 120 L350 95 L380 105 L400 140 L430 120 M450 130 L480 90 L510 80 L540 100 L560 140" fill="none" stroke="#000000" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ),
)

/** The pictures the handover's data names: the three photos, then the mark. */
export const HANDOVER_IMAGES: readonly StarterImage[] = [PHOTO_1, PHOTO_2, PHOTO_3, MARK]

/** The version-1 handover, read into the report by the bridge: version 1's labels, the numbers as their digits, a picture by its id and digest, the typed name null where the tenant drew. */
const DATA: ReportData = {
  header: {
    address: 'Beispielweg 14, 3000 Bern',
    floor: '2. Obergeschoss links',
    handedOverOn: '2026-11-30',
    agent: 'Petra Imhof',
    agency: 'Muster Liegenschaften AG',
    tenantName: 'Jonas Brändli',
    forwarding: 'Musterstrasse 3, 3600 Thun',
    keys: '6',
    electricity: '18342.6',
    water: '412.3',
    photos: '3',
    signature_drawn: refOf(MARK),
    signature_typed: null,
    remarks: 'Die Wohnung wurde gereinigt übergeben. Die Mängel sind mit der Mieterin oder dem Mieter besprochen.',
    photos_1: refOf(PHOTO_1),
    photos_2: refOf(PHOTO_2),
    photos_3: refOf(PHOTO_3),
  },
  detail: [
    { ref: 'M-20', room: 'Küche', description: 'Backblech fehlt, eines von zweien.', urgency: 'Nur vermerkt' },
    { ref: 'M-19', room: 'Küche', description: 'Schublade unter dem Spülbecken klemmt.', urgency: 'Nur vermerkt' },
    { ref: 'M-18', room: 'Korridor', description: 'Wohnungstür: Spion fehlt.', urgency: 'Normal' },
    { ref: 'M-17', room: 'Bad', description: 'WC-Spülung läuft nach.', urgency: 'Dringend' },
    { ref: 'M-16', room: 'Küche', description: 'Abzugshaube: Fettfilter fehlt.', urgency: 'Normal' },
    { ref: 'M-15', room: 'Keller', description: 'Abteil 7: Vorhängeschloss fehlt.', urgency: 'Nur vermerkt' },
    { ref: 'M-14', room: 'Korridor', description: 'Lichtschalter beim Eingang ohne Abdeckung.', urgency: 'Dringend' },
    { ref: 'M-13', room: 'Schlafzimmer', description: 'Fenstergriff lose, Fenster schliesst schlecht.', urgency: 'Normal' },
    { ref: 'M-12', room: 'Wohnzimmer', description: 'Rollladen klemmt.', urgency: 'Normal' },
    { ref: 'M-11', room: 'Bad', description: 'Vier Bohrlöcher in den Plättli neben dem Lavabo.', urgency: 'Nur vermerkt' },
    { ref: 'M-10', room: 'Balkon', description: 'Platten bei der Abflussrinne lose.', urgency: 'Dringend' },
    { ref: 'M-09', room: 'Küche', description: 'Lampe im Backofen defekt.', urgency: 'Dringend' },
    { ref: 'M-08', room: 'Wohnzimmer', description: 'Sechs Dübellöcher.', urgency: 'Nur vermerkt' },
    { ref: 'M-07', room: 'Bad', description: 'Spiegelschrank: Tür schliesst nicht.', urgency: 'Normal' },
    { ref: 'M-06', room: 'Korridor', description: 'Garderobe: ein Haken abgebrochen.', urgency: 'Nur vermerkt' },
    { ref: 'M-05', room: 'Schlafzimmer', description: 'Wand vergilbt.', urgency: 'Nur vermerkt' },
    { ref: 'M-04', room: 'Küche', description: 'Dichtung des Kühlschranks rissig.', urgency: 'Normal' },
    { ref: 'M-03', room: 'Wohnzimmer', description: 'Wasserfleck im Parkett.', urgency: 'Dringend' },
    { ref: 'M-02', room: 'Bad', description: 'Silikonfuge der Dusche verfärbt, zu ersetzen.', urgency: 'Normal' },
    { ref: 'M-01', room: 'Küche', description: 'Kratzer in der Arbeitsplatte neben dem Herd, etwa 10 cm lang.', urgency: 'Normal' },
  ],
  completeness: { complete: true, captured: 20 },
  consistency: 'host-captured',
  source: {
    provider: 'formancy-form',
    submissions: [{ id: FLAT_HANDOVER_SUBMISSION_V1.id, form: 'flat-handover', formHash: VERSION_1 }],
  },
}

export const FLAT_HANDOVER: Starter = {
  id: 'flat-handover',
  title: 'Wohnungsübergabe',
  proves:
    'a report generated from a formancy form and finished by commands: defects grouped by room, a drawn signature and photos from the form, a place for a second signer, page 1’s own header',
  report: REPORT,
  data: DATA,
  parameters: {},
}

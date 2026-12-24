/*
 * The flat handover starter of `@formancy/report-corpus` (0073), written
 * out: its definition, its data as the form bridge reads a submission into
 * it, and the pictures the bridge hands over -- three photos and the
 * tenant's drawn mark -- as a host would hold them. The corpus is private
 * and never published, so the Node host carries its own copy of the
 * starter whose envelope payload it writes (0091), as it carries the
 * quotation's (quotation.ts). Generated from the corpus's FLAT_HANDOVER
 * and HANDOVER_IMAGES; a change to the starter is copied here, and
 * report-render-pdf's install-fixture.test.ts says whether this copy is
 * still the starter. The pictures' bytes are base64, read with Node's
 * Buffer: this is the Node host's alone.
 */
import type { AssetMediaType, ReportData, ReportDefinition } from '@formancy/report-runtime'

export const handover: ReportDefinition = {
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
  provenance: { kind: 'form', form: 'flat-handover', formHash: '2366ff168973ec33e08dce3db96f94dd41fa1ca8d4743ea1bf0cd3ec91ca6c2b' },
}

export const handoverData: ReportData = {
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
    signature_drawn: { asset: 'form-image-15', digest: 'sha256:d21baa3626536bf81b8c41359e399587592a806ac7a7877d8962599cf8265a59' },
    signature_typed: null,
    remarks: 'Die Wohnung wurde gereinigt übergeben. Die Mängel sind mit der Mieterin oder dem Mieter besprochen.',
    photos_1: { asset: 'form-image-12', digest: 'sha256:f5a7ae5f1f8623b9a1390391ce3bdc1cbc7f13a660208f1dc69db2945d7470d3' },
    photos_2: { asset: 'form-image-13', digest: 'sha256:f396a88eb5599a4a38bf4dcbda8b0e494a32c3f8a2fff7a536e9f54b9b29f7de' },
    photos_3: { asset: 'form-image-14', digest: 'sha256:126a08f7fd94039885005725da405a395f07576d455f039e1f940b00bf2564a8' },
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
    submissions: [
      { id: '5d2c8e71-3b9a-4f0e-a6d4-1c7e9b2f4a60', form: 'flat-handover', formHash: '2366ff168973ec33e08dce3db96f94dd41fa1ca8d4743ea1bf0cd3ec91ca6c2b' },
    ],
  },
}

/** The pictures the handover's data names, each by its id and the SHA-256 of its bytes. */
export const handoverImages: readonly { readonly asset: string; readonly digest: string; readonly mediaType: AssetMediaType; readonly bytes: Uint8Array }[] = [
  {
    asset: 'form-image-12',
    digest: 'sha256:f5a7ae5f1f8623b9a1390391ce3bdc1cbc7f13a660208f1dc69db2945d7470d3',
    mediaType: 'image/png',
    bytes: Buffer.from(
      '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',
      'base64',
    ),
  },
  {
    asset: 'form-image-13',
    digest: 'sha256:f396a88eb5599a4a38bf4dcbda8b0e494a32c3f8a2fff7a536e9f54b9b29f7de',
    mediaType: 'image/png',
    bytes: Buffer.from(
      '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',
      'base64',
    ),
  },
  {
    asset: 'form-image-14',
    digest: 'sha256:126a08f7fd94039885005725da405a395f07576d455f039e1f940b00bf2564a8',
    mediaType: 'image/jpeg',
    bytes: Buffer.from(
      '/9j/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAAgADADAREAAhEAAxEA/8QAFAABAAAAAAAAAAAAAAAAAAAAAP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAgADAAA/AAAAAAAAAAAAAAAAAAAAAAAAAP/Z',
      'base64',
    ),
  },
  {
    asset: 'form-image-15',
    digest: 'sha256:d21baa3626536bf81b8c41359e399587592a806ac7a7877d8962599cf8265a59',
    mediaType: 'image/svg+xml',
    bytes: Buffer.from(
      'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9Ii0yIC0yIDYwNCAyMDQiPjxwYXRoIGQ9Ik00MCAxNTAgTDYwIDkwIEw4MCA2MCBMOTUgNzUgTDEwMCAxMzAgTDExNSAxNjAgTDE0MCAxMjAgTDE2MCA4MCBMMTc1IDk1IEwxODUgMTQwIE0yMTAgMTQwIEwyMzAgMTAwIEwyNjAgODUgTDI5MCAxMTAgTDMwMCAxNTAgTDMyMCAxMjAgTDM1MCA5NSBMMzgwIDEwNSBMNDAwIDE0MCBMNDMwIDEyMCBNNDUwIDEzMCBMNDgwIDkwIEw1MTAgODAgTDU0MCAxMDAgTDU2MCAxNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDAwMCIgc3Ryb2tlLXdpZHRoPSI0IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz48L3N2Zz4=',
      'base64',
    ),
  },
]

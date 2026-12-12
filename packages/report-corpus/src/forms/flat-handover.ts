import { encodePng } from '../fixtures/png.js'
import type { StoredSubmission } from './site-visit.js'

/**
 * A formancy form, two versions of it, a submission of each, and the
 * photos a host keeps for them (0073): a flat's handover, which a
 * property manager fills in on a tablet while walking the flat with the
 * tenant who leaves it -- the flat, who handed it over and to whom, the
 * keys and the meters, each room's defects, overview photos, and the
 * tenant's signature. Every name, address and firm in it is invented.
 *
 * The form is spec 4, its labels messages in English and Swiss German.
 * Version 1's defects are a repeater whose rows hold a reference, the
 * room (a select of the rooms a flat has), a long text and a radio of how
 * urgent; its photos a file field that admits a PNG and a JPEG, three at
 * the most; its signature a box of 600 by 200.
 *
 * Version 2 renames the room `space`, the rename declared (`renamedFrom`),
 * and adds a photo to each defect's row. A report made from version 1
 * refuses a version-2 handover until a review follows the rename
 * (report-forms' `review-pdf.test.ts`); the row's photo is said and not
 * printed, since no component prints an image of a row (0070).
 *
 * Plain data, as a host holds a form it kept and a submission it stored:
 * the corpus does not depend on `@formancy/spec`, and the bridge takes a
 * form as `unknown`. The photos are made in code, so they show nothing of
 * a flat, and the corpus carries no binary file.
 */

const MESSAGES_EN = {
  address: 'Address',
  floor: 'Floor',
  handedOverOn: 'Handed over on',
  manager: 'Handed over by',
  'manager.agent': 'Name',
  'manager.agency': 'Property manager',
  tenant: 'Tenant',
  'tenant.name': 'Name',
  'tenant.forwarding': 'New address',
  keys: 'Keys returned',
  meters: 'Meter readings',
  'meters.electricity': 'Electricity (kWh)',
  'meters.water': 'Water (m³)',
  defects: 'Defects',
  ref: 'No.',
  room: 'Room',
  'room.kitchen': 'Kitchen',
  'room.bathroom': 'Bathroom',
  'room.living': 'Living room',
  'room.bedroom': 'Bedroom',
  'room.hallway': 'Hallway',
  'room.balcony': 'Balcony',
  'room.cellar': 'Cellar',
  description: 'Description',
  urgency: 'Urgency',
  'urgency.urgent': 'Urgent',
  'urgency.normal': 'Normal',
  'urgency.noted': 'Noted only',
  photo: 'Photo',
  photos: 'Photos',
  signature: "Tenant's signature",
  remarks: 'Remarks',
} as const

const MESSAGES_DE_CH: { readonly [K in keyof typeof MESSAGES_EN]: string } = {
  address: 'Adresse',
  floor: 'Stockwerk',
  handedOverOn: 'Übergeben am',
  manager: 'Übergeben durch',
  'manager.agent': 'Name',
  'manager.agency': 'Verwaltung',
  tenant: 'Mieterin oder Mieter',
  'tenant.name': 'Name',
  'tenant.forwarding': 'Neue Adresse',
  keys: 'Schlüssel zurückgegeben',
  meters: 'Zählerstände',
  'meters.electricity': 'Strom (kWh)',
  'meters.water': 'Wasser (m³)',
  defects: 'Mängel',
  ref: 'Nr.',
  room: 'Raum',
  'room.kitchen': 'Küche',
  'room.bathroom': 'Bad',
  'room.living': 'Wohnzimmer',
  'room.bedroom': 'Schlafzimmer',
  'room.hallway': 'Korridor',
  'room.balcony': 'Balkon',
  'room.cellar': 'Keller',
  description: 'Beschreibung',
  urgency: 'Dringlichkeit',
  'urgency.urgent': 'Dringend',
  'urgency.normal': 'Normal',
  'urgency.noted': 'Nur vermerkt',
  photo: 'Foto',
  photos: 'Fotos',
  signature: 'Unterschrift Mieterin oder Mieter',
  remarks: 'Bemerkungen',
}

type Message = keyof typeof MESSAGES_EN

const t = (id: Message) => ({ $t: id })
const option = (value: string, id: Message) => ({ value, label: t(id) })

/** The rooms a flat has, by their stored values. */
const ROOMS = ['kitchen', 'bathroom', 'living', 'bedroom', 'hallway', 'balcony', 'cellar'] as const
type Room = (typeof ROOMS)[number]

/** The box the tenant's mark is drawn in, as the version states it: what the bridge draws the mark in (0070). */
export const HANDOVER_BOX = [600, 200] as const

/** A defect's row as version 1 writes it: its reference, the room, what is wrong and how urgent. */
const DEFECT_FIELDS = [
  { key: 'ref', type: 'text', label: t('ref') },
  { key: 'room', type: 'select', label: t('room'), options: ROOMS.map((room) => option(room, `room.${room}`)) },
  { key: 'description', type: 'textarea', label: t('description') },
  {
    key: 'urgency',
    type: 'radio',
    label: t('urgency'),
    options: [option('urgent', 'urgency.urgent'), option('normal', 'urgency.normal'), option('noted', 'urgency.noted')],
  },
]

/** The flat handover form as a version writes it, its defects' rows `defects`. */
function handoverForm(defects: readonly unknown[]): Record<string, unknown> {
  return {
    specVersion: '4',
    id: 'flat-handover',
    title: 'Wohnungsübergabe',
    i18n: { defaultLocale: 'en', messages: { en: MESSAGES_EN, 'de-CH': MESSAGES_DE_CH } },
    model: {
      fields: [
        { key: 'address', type: 'text', label: t('address'), required: true },
        { key: 'floor', type: 'text', label: t('floor') },
        { key: 'handedOverOn', type: 'date', label: t('handedOverOn'), required: true },
        {
          key: 'manager',
          type: 'group',
          label: t('manager'),
          fields: [
            { key: 'agent', type: 'text', label: t('manager.agent') },
            { key: 'agency', type: 'text', label: t('manager.agency') },
          ],
        },
        {
          key: 'tenant',
          type: 'group',
          label: t('tenant'),
          fields: [
            { key: 'tenantName', type: 'text', label: t('tenant.name') },
            { key: 'forwarding', type: 'text', label: t('tenant.forwarding') },
          ],
        },
        { key: 'keys', type: 'number', label: t('keys'), min: 0, step: 1 },
        {
          key: 'meters',
          type: 'group',
          label: t('meters'),
          fields: [
            { key: 'electricity', type: 'number', label: t('meters.electricity'), min: 0, step: 0.1 },
            { key: 'water', type: 'number', label: t('meters.water'), min: 0, step: 0.1 },
          ],
        },
        { key: 'defects', type: 'repeater', label: t('defects'), fields: defects },
        { key: 'photos', type: 'file', label: t('photos'), accept: ['image/png', 'image/jpeg'], maxItems: 3 },
        { key: 'signature', type: 'signature', label: t('signature'), box: HANDOVER_BOX },
        { key: 'remarks', type: 'textarea', label: t('remarks') },
      ],
    },
  }
}

/** Version 1 of the flat handover form. */
export const FLAT_HANDOVER_V1: Readonly<Record<string, unknown>> = handoverForm(DEFECT_FIELDS)

/** Version 2: the room renamed `space`, declared, and a photo added to each defect's row. Nothing else changed. */
export const FLAT_HANDOVER_V2: Readonly<Record<string, unknown>> = handoverForm([
  ...DEFECT_FIELDS.map((field) => (field.key === 'room' ? { ...field, key: 'space', renamedFrom: 'room' } : field)),
  { key: 'photo', type: 'file', label: t('photo'), accept: ['image/png', 'image/jpeg'], maxItems: 1 },
])

const ascii = (text: string): number[] => [...text].map((character) => character.charCodeAt(0))
const u16 = (value: number): number[] => [(value >> 8) & 0xff, value & 0xff]
const u32 = (value: number): number[] => [...u16(value >>> 16), ...u16(value & 0xffff)]

/** A JPEG segment: its marker, its length, which counts itself, and its body. */
const segment = (marker: number, body: readonly number[]): number[] => [0xff, marker, ...u16(body.length + 2), ...body]

/** The XMP packet a phone writes, saying where the photo was taken: an invented position, 46° N and 7° E. */
const XMP_PACKET =
  '<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
  '<rdf:Description rdf:about="" xmlns:exif="http://ns.adobe.com/exif/1.0/" exif:GPSLatitude="46,0.0N" exif:GPSLongitude="7,0.0E"/>' +
  '</rdf:RDF></x:xmpmeta><?xpacket end="r"?>'

/** What the stored JPEG holds of where it was taken, which the bridge drops (0070): the Exif block's pointer to its GPS directory, and the XMP packet's namespace. */
export const HANDOVER_METADATA = { gpsTag: [0x88, 0x25], xmp: ascii('http://ns.adobe.com/xap/1.0/') } as const

/**
 * An Exif block that says the photo is upright, orientation 1, and points
 * to a GPS directory of an invented position, 46° N and 7° E: a big-endian
 * TIFF header, one directory of the two tags, and the GPS directory of a
 * latitude and a longitude, each three rationals.
 */
function exifBlock(): number[] {
  const gps = 8 + 2 + 2 * 12 + 4
  const latitude = gps + 2 + 4 * 12 + 4
  const longitude = latitude + 24
  const degrees = (whole: number): number[] => [...u32(whole), ...u32(1), ...u32(0), ...u32(1), ...u32(0), ...u32(1)]
  return [
    ...ascii('Exif'),
    0,
    0,
    ...[0x4d, 0x4d, ...u16(42), ...u32(8)],
    ...[...u16(2), ...u16(0x0112), ...u16(3), ...u32(1), ...u16(1), 0, 0, ...HANDOVER_METADATA.gpsTag, ...u16(4), ...u32(1), ...u32(gps), ...u32(0)],
    ...[...u16(4), ...u16(1), ...u16(2), ...u32(2), ...ascii('N'), 0, 0, 0, ...u16(2), ...u16(5), ...u32(3), ...u32(latitude)],
    ...[...u16(3), ...u16(2), ...u32(2), ...ascii('E'), 0, 0, 0, ...u16(4), ...u16(5), ...u32(3), ...u32(longitude), ...u32(0)],
    ...degrees(46),
    ...degrees(7),
  ]
}

/**
 * A baseline JPEG of `width` by `height` pixels and three components, every
 * coefficient zero, so mid-grey: a quantisation table of ones, a DC and an
 * AC Huffman table of one code each, of one bit, for "difference 0" and
 * "end of block", and a scan of those two bits for each block, padded with
 * ones; after its start, `metadata`'s segments.
 */
function jpegOf(width: number, height: number, metadata: readonly number[]): Uint8Array {
  const oneCodeTable = (classAndId: number): number[] => [classAndId, 1, ...Array<number>(15).fill(0), 0]
  const bits = 2 * 3 * Math.ceil(width / 8) * Math.ceil(height / 8)
  return Uint8Array.from([
    0xff,
    0xd8,
    ...metadata,
    ...segment(0xdb, [0, ...Array<number>(64).fill(1)]),
    ...segment(0xc0, [8, ...u16(height), ...u16(width), 3, 1, 0x11, 0, 2, 0x11, 0, 3, 0x11, 0]),
    ...segment(0xc4, oneCodeTable(0x00)),
    ...segment(0xc4, oneCodeTable(0x10)),
    ...segment(0xda, [3, 1, 0x00, 2, 0x00, 3, 0x00, 0, 63, 0]),
    ...Array.from({ length: Math.ceil(bits / 8) }, (_, byte) => (0xff >> Math.min(8, bits - 8 * byte)) & 0xff),
    0xff,
    0xd9,
  ])
}

/** The JPEG's size: three by two, so that it is known apart from both PNGs. */
const JPEG_SIZE = [48, 32] as const

/** The JPEG as the tablet stored it: upright, with an Exif block of where it was taken and an XMP packet saying it again. */
const STORED_JPEG = jpegOf(...JPEG_SIZE, [...segment(0xe1, exifBlock()), ...segment(0xe1, [...HANDOVER_METADATA.xmp, 0, ...ascii(XMP_PACKET)])])

/**
 * The JPEG as the bridge writes it again (0070): every segment a decoder
 * reads, in its order, and none of its metadata -- the Exif block, upright,
 * is not written back. What the starter's data names, and its PDF embeds;
 * report-forms' `starter.test.ts` holds it to what the bridge returns.
 */
export const HANDOVER_JPEG_WRITTEN: Uint8Array = jpegOf(...JPEG_SIZE, [])

/** The photos a host keeps, by storage key: a PNG of four by three, one of three by four, and the JPEG, each known by its pixel size. */
const STORED: Readonly<Record<string, Uint8Array>> = {
  'handover/1130-1': encodePng(64, 48, (x, y) => [180 - x, 150 + y, 120] as const),
  'handover/1130-2': encodePng(48, 64, (x, y) => [90 + y, 110, 170 - x] as const),
  'handover/1130-3': STORED_JPEG,
  'handover/1207-1': encodePng(64, 48, (x, y) => [120, 150 + y, 180 - x] as const),
  'handover/1207-2': encodePng(48, 64, (x, y) => [170 - x, 110, 90 + y] as const),
}

/** The host's lookup of stored files' bytes, as the bridge asks it: by the storage key the submission stored, or nothing. */
export function handoverFile(file: { readonly storageKey: string }): Uint8Array | undefined {
  return Object.hasOwn(STORED, file.storageKey) ? STORED[file.storageKey] : undefined
}

/** The stored file of the bytes kept under `key`, as formancy's server records one: named and typed as the tablet said. */
function stored(key: string, name: string, contentType: string): Readonly<Record<string, unknown>> {
  return { id: `file-${key.replace('handover/', '')}`, name, size: STORED[key]?.length ?? 0, contentType, storageKey: key }
}

/** A defect as the manager notes it: the room, what is wrong, and how urgent. */
type Defect = readonly [room: Room, description: string, urgency: 'urgent' | 'normal' | 'noted']

/**
 * The defects of the handover version 1 collected, in the order they
 * were numbered, `M-01` up: enough of them, over every room, that the
 * table runs onto a second page and the bedroom's heading, with its first
 * two rows, does not fit at the foot of page 1 (0059).
 */
const DEFECTS: readonly Defect[] = [
  ['kitchen', 'Kratzer in der Arbeitsplatte neben dem Herd, etwa 10 cm lang.', 'normal'],
  ['bathroom', 'Silikonfuge der Dusche verfärbt, zu ersetzen.', 'normal'],
  ['living', 'Wasserfleck im Parkett.', 'urgent'],
  ['kitchen', 'Dichtung des Kühlschranks rissig.', 'normal'],
  ['bedroom', 'Wand vergilbt.', 'noted'],
  ['hallway', 'Garderobe: ein Haken abgebrochen.', 'noted'],
  ['bathroom', 'Spiegelschrank: Tür schliesst nicht.', 'normal'],
  ['living', 'Sechs Dübellöcher.', 'noted'],
  ['kitchen', 'Lampe im Backofen defekt.', 'urgent'],
  ['balcony', 'Platten bei der Abflussrinne lose.', 'urgent'],
  ['bathroom', 'Vier Bohrlöcher in den Plättli neben dem Lavabo.', 'noted'],
  ['living', 'Rollladen klemmt.', 'normal'],
  ['bedroom', 'Fenstergriff lose, Fenster schliesst schlecht.', 'normal'],
  ['hallway', 'Lichtschalter beim Eingang ohne Abdeckung.', 'urgent'],
  ['cellar', 'Abteil 7: Vorhängeschloss fehlt.', 'noted'],
  ['kitchen', 'Abzugshaube: Fettfilter fehlt.', 'normal'],
  ['bathroom', 'WC-Spülung läuft nach.', 'urgent'],
  ['hallway', 'Wohnungstür: Spion fehlt.', 'normal'],
  ['kitchen', 'Schublade unter dem Spülbecken klemmt.', 'noted'],
  ['kitchen', 'Backblech fehlt, eines von zweien.', 'noted'],
]

/** The defects as rows, numbered in the order they were noted and listed last first, as the tablet shows the latest on top: so they arrive out of the order of their references. */
const rows = (defects: readonly Defect[], room: 'room' | 'space', photo?: (index: number) => readonly unknown[]): Record<string, unknown>[] =>
  defects
    .map(([where, description, urgency], index) => ({
      _id: `r${index + 1}`,
      ref: `M-${String(index + 1).padStart(2, '0')}`,
      [room]: where,
      description,
      urgency,
      ...(photo === undefined ? {} : { photo: photo(index) }),
    }))
    .reverse()

/** A handover collected by version 1: the defects over two pages, three photos, and the tenant's mark of three strokes. */
export const FLAT_HANDOVER_SUBMISSION_V1: StoredSubmission = {
  id: '5d2c8e71-3b9a-4f0e-a6d4-1c7e9b2f4a60',
  data: {
    address: 'Beispielweg 14, 3000 Bern',
    floor: '2. Obergeschoss links',
    handedOverOn: '2026-11-30',
    manager: { agent: 'Petra Imhof', agency: 'Muster Liegenschaften AG' },
    tenant: { tenantName: 'Jonas Brändli', forwarding: 'Musterstrasse 3, 3600 Thun' },
    keys: 6,
    meters: { electricity: 18342.6, water: 412.3 },
    defects: rows(DEFECTS, 'room'),
    photos: [
      stored('handover/1130-1', 'wohnzimmer.png', 'image/png'),
      stored('handover/1130-2', 'kueche.png', 'image/png'),
      stored('handover/1130-3', 'bad.jpg', 'image/jpeg'),
    ],
    signature: {
      drawn: [
        [
          [40, 150],
          [60, 90],
          [80, 60],
          [95, 75],
          [100, 130],
          [115, 160],
          [140, 120],
          [160, 80],
          [175, 95],
          [185, 140],
        ],
        [
          [210, 140],
          [230, 100],
          [260, 85],
          [290, 110],
          [300, 150],
          [320, 120],
          [350, 95],
          [380, 105],
          [400, 140],
          [430, 120],
        ],
        [
          [450, 130],
          [480, 90],
          [510, 80],
          [540, 100],
          [560, 140],
        ],
      ],
    },
    remarks: 'Die Wohnung wurde gereinigt übergeben. Die Mängel sind mit der Mieterin oder dem Mieter besprochen.',
  },
}

/** The defects of the handover version 2 collected: four, in three rooms, the first two with a photo of their own, which the report does not print. */
const DEFECTS_V2: readonly Defect[] = [
  ['bathroom', 'Duschtrennwand zerkratzt.', 'normal'],
  ['kitchen', 'Kochfeld: eine Platte heizt nicht.', 'urgent'],
  ['bathroom', 'Lüftung laut.', 'noted'],
  ['living', 'Dachfenster undicht.', 'urgent'],
]

/** A handover collected by version 2: another flat, its rooms under `space`, two photos, and a mark of two strokes. */
export const FLAT_HANDOVER_SUBMISSION_V2: StoredSubmission = {
  id: 'a9e40c57-6d18-4b2f-8e3a-70f5c2d1b9e4',
  data: {
    address: 'Beispielweg 16, 3000 Bern',
    floor: 'Dachgeschoss',
    handedOverOn: '2026-12-07',
    manager: { agent: 'Petra Imhof', agency: 'Muster Liegenschaften AG' },
    tenant: { tenantName: 'Lea Fankhauser', forwarding: 'Musterweg 8, 3400 Burgdorf' },
    keys: 4,
    meters: { electricity: 9120.4, water: 188.9 },
    defects: rows(DEFECTS_V2, 'space', (index) =>
      index < 2
        ? [{ id: `file-1207-m${index + 1}`, name: `mangel-${index + 1}.jpg`, size: 2048, contentType: 'image/jpeg', storageKey: `handover/1207-m${index + 1}` }]
        : [],
    ),
    photos: [stored('handover/1207-1', 'wohnzimmer.png', 'image/png'), stored('handover/1207-2', 'bad.png', 'image/png')],
    signature: {
      drawn: [
        [
          [60, 140],
          [120, 70],
          [180, 130],
          [240, 60],
          [300, 120],
        ],
        [
          [330, 110],
          [420, 90],
          [520, 100],
        ],
      ],
    },
    remarks: 'Übergabe ohne Beanstandung der Heizung.',
  },
}

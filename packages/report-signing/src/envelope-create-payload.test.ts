import { createHash } from 'node:crypto'
import type { ResolvedDocument, SigningPlace } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { boundPdf } from './bind-for-test.js'
import {
  envelopeCreatePayload,
  MAX_PAYLOAD_EMAIL,
  MAX_PAYLOAD_MESSAGE,
  MAX_PAYLOAD_NAME,
  MAX_PAYLOAD_SIGNING_ORDER,
  MAX_PAYLOAD_SUBJECT,
  MAX_PAYLOAD_TITLE,
  SigningRefusal,
} from './index.js'
import type { EnvelopeCreatePayloadInput, PayloadSigner, RenderWithPlaces, ReportedPlace, SigningRefusalCode } from './index.js'

/**
 * The payload of an envelope's creation (0091): a final render and the
 * places it reports, written as the JSON text of the part `payload` of the
 * service's `POST /envelope/create`, beside the render's very bytes for the
 * part `files`, or refused whole. The renders are typed by hand, as the
 * renderer reports a render (0071), and named by the SHA-256 Node's crypto
 * computes; the install gate writes one of a render the packed renderer
 * drew. What the service does with the payload is not tested anywhere: no
 * service is asked.
 */

const sha256 = (bytes: Uint8Array): string => `sha256:${createHash('sha256').update(bytes).digest('hex')}`

/** A PDF's bytes as far as the writer reads them: bytes it hands back, named by their digest. */
const PDF = new TextEncoder().encode('%PDF-1.7\n% a lease of two pages\n%%EOF\n')

/** A4 upright, in points, the page every place stands on unless it says otherwise. */
const A4 = [595.28, 841.89] as const

/** A place as the renderer reports it, its box `size` wide and tall on a page `page` wide and tall: by default a signature's room, 180 by 36, on A4. */
const place = (
  id: string,
  signer: string,
  mark: ReportedPlace['mark'],
  at: number,
  left: number,
  top: number,
  size: readonly [number, number] = [180, 36],
  page: readonly [number, number] = A4,
): ReportedPlace => ({ id, signer, mark, page: at, pageWidth: page[0], pageHeight: page[1], box: { left, top, width: size[0], height: size[1] } })

const rendered = (places: readonly ReportedPlace[], pdf: Uint8Array = PDF, document: unknown = DOCUMENT): RenderWithPlaces => {
  const bound = boundPdf(pdf, places, document)
  return { pdf: bound, places, digest: sha256(bound) }
}

const signing = (id: string, signer: string, mark: SigningPlace['mark'], caption: string): SigningPlace => ({
  kind: 'signingPlace',
  id,
  signer,
  mark,
  width: 180,
  height: 36,
  caption: [{ text: caption }],
})

/** The lease's resolved document, which its render was drawn of: no word of it holds a placeholder. */
const DOCUMENT: ResolvedDocument = {
  info: { title: 'Lease, flat 3B', creationDate: '2026-12-12T08:00:00.000Z' },
  page: { size: 'A4', orientation: 'portrait', margins: { top: 40, right: 40, bottom: 40, left: 40 } },
  pageHeader: [],
  pageFooter: [{ kind: 'paragraph', runs: [{ text: 'Page ' }, { field: 'pageNumber' }] }],
  body: [
    { kind: 'paragraph', runs: [{ text: 'The tenant rents flat 3B from the landlord.' }] },
    {
      kind: 'columns',
      columns: [
        { width: 'fill', blocks: [signing('landlord-signs', 'landlord', 'signature', 'Landlord')] },
        { width: 'fill', blocks: [signing('tenant-signs', 'tenant', 'signature', 'Tenant')] },
      ],
    },
    { kind: 'pageBreak' },
    signing('landlord-dates', 'landlord', 'date', 'Date'),
  ],
}

/** A lease the landlord signs and dates and the tenant signs, its places as the renderer reports them: by page, then top, then left. */
const LEASE = rendered([
  place('landlord-signs', 'landlord', 'signature', 1, 56.69, 700.5),
  place('tenant-signs', 'tenant', 'signature', 1, 300.31, 700.5),
  place('landlord-dates', 'landlord', 'date', 2, 56.69, 100.49),
])

const LANDLORD: PayloadSigner = { name: 'Anna Vermieterin', email: 'anna@landlord.example', signingOrder: 1 }
const TENANT: PayloadSigner = { name: 'Ben Mieter', email: 'ben@tenant.example', signingOrder: 2 }

const INPUT: EnvelopeCreatePayloadInput = {
  render: LEASE,
  document: DOCUMENT,
  signers: { landlord: LANDLORD, tenant: TENANT },
  title: 'Lease, flat 3B',
  signingOrder: 'SEQUENTIAL',
  distribution: 'EMAIL',
  subject: 'Please sign the lease of flat 3B',
  message: 'The lease is attached. Sign where it says.',
}

interface Field {
  readonly identifier: number
  readonly type: string
  readonly page: number
  readonly positionX: number
  readonly positionY: number
  readonly width: number
  readonly height: number
}
interface Recipient {
  readonly email: string
  readonly name: string
  readonly role: string
  readonly signingOrder: number
  readonly fields: readonly Field[]
}
interface Payload {
  readonly title: string
  readonly type: string
  readonly recipients: readonly Recipient[]
  readonly meta: { readonly signingOrder: string; readonly distributionMethod: string; readonly subject?: string; readonly message?: string }
}

/** The payload `input` is written as, parsed as the service parses the part. */
const written = (input: EnvelopeCreatePayloadInput): Payload => JSON.parse(envelopeCreatePayload(input).payload) as Payload

/** A field on the envelope's one file, `page`, its edges in percent of its page as the service is told them. */
const field = (type: string, page: number, positionX: number, positionY: number, width: number, height: number): Field => ({
  identifier: 0,
  type,
  page,
  positionX,
  positionY,
  width,
  height,
})

/** An input that is not one, as a host's JavaScript may hand it over. */
const untyped = (input: object): EnvelopeCreatePayloadInput => input as EnvelopeCreatePayloadInput

/**
 * Every text the host gave `input` but the roles its places name -- a
 * name, an address, the title, the email's words, a key of `signers` no
 * place names, which is the host's whatever its shape -- and every id of a
 * place: what no message may quote.
 */
function quotable(input: EnvelopeCreatePayloadInput): string[] {
  const given: readonly unknown[] = Array.isArray(input.render?.places) ? input.render.places : []
  const places = given.filter((each): each is Partial<ReportedPlace> => typeof each === 'object' && each !== null)
  const roles = new Set(places.map(({ signer }) => (typeof signer === 'string' && /^[A-Za-z_]\w*$/.test(signer) ? signer : undefined)))
  const signers = Object.entries((input.signers ?? {}) as Readonly<Record<string, Partial<PayloadSigner> | undefined>>)
  return [
    input.title,
    input.subject,
    input.message,
    ...signers.flatMap(([role, signer]) => [signer?.name, signer?.email, roles.has(role) ? undefined : role]),
    ...places.flatMap(({ id, signer }) => [id, typeof signer === 'string' && roles.has(signer) ? undefined : signer]),
  ].filter((text): text is string => typeof text === 'string' && text.length > 1)
}

/** The refusal `input` meets, held to quoting none of the host's texts; a payload written fails the case. */
function refusal(input: EnvelopeCreatePayloadInput): SigningRefusal {
  let caught: unknown
  try {
    envelopeCreatePayload(input)
  } catch (error) {
    caught = error
  }
  if (!(caught instanceof SigningRefusal))
    throw new Error(caught === undefined ? 'the payload was written' : 'the payload was refused otherwise', { cause: caught })
  expect(quotable(input).filter((text) => caught.message.includes(text))).toEqual([])
  return caught
}

describe('the payload of an envelope’s creation', () => {
  // A part written otherwise than the record says -- a template rather
  // than a document, a field under the wrong recipient, a position in
  // points, a default the host never chose -- is a payload the service
  // reads otherwise than the host meant, or refuses, and nothing here
  // would have sent it to find out.
  test('is written as the record says, each part from the render and the host, and nothing else', () => {
    const payload = written(INPUT)
    expect(payload).toEqual({
      title: 'Lease, flat 3B',
      type: 'DOCUMENT',
      recipients: [
        {
          email: 'anna@landlord.example',
          name: 'Anna Vermieterin',
          role: 'SIGNER',
          signingOrder: 1,
          fields: [field('SIGNATURE', 1, 9.5232, 83.2056, 30.2379, 4.2761), field('DATE', 2, 9.5232, 11.9362, 30.2379, 4.2761)],
        },
        {
          email: 'ben@tenant.example',
          name: 'Ben Mieter',
          role: 'SIGNER',
          signingOrder: 2,
          fields: [field('SIGNATURE', 1, 50.4485, 83.2056, 30.2379, 4.2761)],
        },
      ],
      meta: {
        signingOrder: 'SEQUENTIAL',
        distributionMethod: 'EMAIL',
        subject: 'Please sign the lease of flat 3B',
        message: 'The lease is attached. Sign where it says.',
      },
    })
    expect(Object.keys(payload)).toEqual(['title', 'type', 'recipients', 'meta'])
    expect(payload.recipients.map((recipient) => Object.keys(recipient))).toEqual([
      ['email', 'name', 'role', 'signingOrder', 'fields'],
      ['email', 'name', 'role', 'signingOrder', 'fields'],
    ])
  })

  // The part `files` is the PDF the places were read from: a copy, or
  // bytes encoded into the payload, would be a second thing for the host
  // to keep in step with the first.
  test('hands back the render’s very bytes for the part files, and the payload as JSON text', () => {
    const { payload, pdf } = envelopeCreatePayload(INPUT)
    expect(pdf).toBe(LEASE.pdf)
    expect(typeof payload).toBe('string')
    expect(payload).not.toContain(Buffer.from(PDF).toString('base64'))
  })

  // A subject or a message written empty where the host gave none is a
  // value the host never chose; a signing order or a distribution
  // defaulted would mail people, or ask them in an order, the host never
  // said to.
  test('leaves out a subject and a message the host did not give, and writes the order and the distribution the host gave', () => {
    const { subject: _subject, message: _message, ...plain } = INPUT
    const payload = written({ ...plain, signingOrder: 'PARALLEL', distribution: 'NONE' })
    expect(payload.meta).toEqual({ signingOrder: 'PARALLEL', distributionMethod: 'NONE' })
    expect(Object.keys(written({ ...plain, subject: '', message: '' }).meta)).toEqual(['signingOrder', 'distributionMethod', 'subject', 'message'])
  })

  // The service takes a field as percentages of its page from its top-left
  // corner: a box divided by the other side, by a page not turned, or
  // measured from the foot stands somewhere else on the page, and one in
  // points stands off it.
  test('writes each field as its box’s edges in percent of its page, rounded to four places, on A4 upright and turned and on A3 turned', () => {
    const turned = [841.89, 595.28] as const
    const a3Turned = [1190.55, 841.89] as const
    const places = [
      place('upright', 'tenant', 'signature', 1, 56.69, 700.5),
      place('turned', 'tenant', 'signature', 2, 40, 519.28, [200, 40], turned),
      place('a3-corner', 'tenant', 'signature', 3, 950.55, 761.89, [240, 80], a3Turned),
      place('a3-odd', 'tenant', 'date', 4, 123.457, 456.789, [200.01, 40.003], a3Turned),
      place('origin', 'tenant', 'date', 5, 0, 0, [0, 0]),
    ]
    const [recipient] = written({ ...INPUT, render: rendered(places), signers: { tenant: TENANT } }).recipients
    expect(recipient?.fields).toEqual([
      field('SIGNATURE', 1, 9.5232, 83.2056, 30.2379, 4.2761),
      field('SIGNATURE', 2, 4.7512, 87.2329, 23.7561, 6.7195),
      field('SIGNATURE', 3, 79.8412, 90.4976, 20.1588, 9.5024),
      field('DATE', 4, 10.3697, 54.2576, 16.7998, 4.7515),
      field('DATE', 5, 0, 0, 0, 0),
    ])
    // Each edge of a field stands within six ten-thousandths of a point of
    // its box's, on pages up to A3's long side.
    recipient?.fields.forEach((each, at) => {
      const { pageWidth, pageHeight, box } = places[at]!
      const edges = [each.positionX, each.positionX + each.width, each.positionY, each.positionY + each.height]
      const boxes = [box.left / pageWidth, (box.left + box.width) / pageWidth, box.top / pageHeight, (box.top + box.height) / pageHeight]
      const sides = [pageWidth, pageWidth, pageHeight, pageHeight]
      edges.forEach((edge, side) => expect(Math.abs((edge / 100 - boxes[side]!) * sides[side]!)).toBeLessThanOrEqual(0.0006))
    })
  })

  // A side and a corner each rounded up stand a ten-thousandth past the
  // page: a field whose box ends at the page's edge would be written past
  // 100, which the service takes from no field. The far edge is rounded,
  // not the side, so the field ends where its box does.
  test('ends a field whose box ends at its page’s edge at 100, though its corner and its side would each round up', () => {
    const tie = place('tie', 'tenant', 'signature', 1, 100.0001, 0, [99.9999, 200], [200, 200])
    const [recipient] = written({ ...INPUT, render: rendered([tie]), signers: { tenant: TENANT } }).recipients
    expect(recipient?.fields).toEqual([field('SIGNATURE', 1, 50.0001, 0, 49.9999, 100)])
    expect((recipient?.fields[0]?.positionX ?? 0) + (recipient?.fields[0]?.width ?? 0)).toBeLessThanOrEqual(100)
  })

  // A box past its page stands off the page the service draws; at its
  // edge it is the page's last room, which a report may well place a box
  // in.
  test('writes a box at its page’s right edge and its foot, and refuses one a hundredth of a point past either', () => {
    const [atEdge] = written({ ...INPUT, render: rendered([place('edge', 'tenant', 'signature', 1, 415.28, 805.89)]), signers: { tenant: TENANT } }).recipients
    expect(atEdge?.fields).toEqual([field('SIGNATURE', 1, 69.7621, 95.7239, 30.2379, 4.2761)])
    for (const [left, top, edge] of [
      [415.29, 805.89, 'right'],
      [415.28, 805.9, 'foot'],
    ] as const) {
      const { code, message } = refusal({
        ...INPUT,
        render: rendered([place('tenant-signs', 'tenant', 'signature', 1, left, top)]),
        signers: { tenant: TENANT },
      })
      expect([code, message]).toEqual(['invalid-place', expect.stringContaining(edge)])
      expect(message).toContain('tenant')
    }
  })

  // A page so large that its points times a million pass the largest
  // number would write a position of `Infinity`, which JSON writes as
  // `null`: the service would be told of a field nowhere. A box of no size
  // stays written, as 0072 writes one.
  test('refuses a box on a page too large to write in percent, and writes a box of no size', () => {
    for (const [given, side] of [
      [{ ...place('tenant-signs', 'tenant', 'signature', 1, 1e303, 100), pageWidth: 1e304 }, 'width'],
      [{ ...place('tenant-signs', 'tenant', 'signature', 1, 100, 1e303), pageHeight: 1e304 }, 'height'],
      [{ ...place('tenant-signs', 'tenant', 'signature', 1, 1e303, 100, [1e303, 36]), pageWidth: Number.MAX_VALUE }, 'width'],
    ] as const) {
      const input = { ...INPUT, render: rendered([given]), signers: { tenant: TENANT } }
      const { code, message } = refusal(input)
      expect([side, code, message]).toEqual([side, 'invalid-place', expect.stringContaining('tenant')])
    }
    const [empty] = written({
      ...INPUT,
      render: rendered([place('tenant-signs', 'tenant', 'signature', 1, 0, 0, [0, 0])]),
      signers: { tenant: TENANT },
    }).recipients
    expect(empty?.fields).toEqual([field('SIGNATURE', 1, 0, 0, 0, 0)])
  })

  // Two recipients for one role ask one person twice, and recipients in
  // the host's order rather than the document's list the signers otherwise
  // than the places a reader sees first. A role that only dates has its
  // date and no signature.
  test("gives each role one recipient, in the order of the role's first place, its places its fields in their order", () => {
    const places = [
      place('tenant-signs', 'tenant', 'signature', 1, 300, 700),
      place('landlord-signs', 'landlord', 'signature', 1, 340, 700),
      place('witness-dates', 'witness', 'date', 2, 56, 100),
      place('tenant-dates', 'tenant', 'date', 2, 300, 140),
    ]
    const witness: PayloadSigner = { name: 'Clara Zeugin', email: 'clara@witness.example', signingOrder: 3 }
    const { recipients } = written({ ...INPUT, render: rendered(places), signers: { witness, landlord: LANDLORD, tenant: TENANT } })
    expect(recipients.map(({ name, fields }) => [name, fields.map(({ type, page }) => `${type} on ${String(page)}`)])).toEqual([
      ['Ben Mieter', ['SIGNATURE on 1', 'DATE on 2']],
      ['Anna Vermieterin', ['SIGNATURE on 1']],
      ['Clara Zeugin', ['DATE on 2']],
    ])
  })
})

/** `count` UTF-16 code units of text, `astral` an astral character, two of them, at its end. */
const units = (count: number, astral = false): string => (astral ? `${'a'.repeat(count - 2)}\u{1F58A}` : 'a'.repeat(count))
/** An email of `count` UTF-16 code units, its local part padded. */
const email = (count: number, astral = false): string => `${units(count - '@tenant.example'.length, astral)}@tenant.example`

/** Each text the host gives that is bounded, with its bound, how to give it one, how to make one so long, and what its refusal names. */
const BOUNDED: readonly (readonly [string, number, (text: string) => EnvelopeCreatePayloadInput, (count: number, astral?: boolean) => string, string])[] = [
  ['the title', MAX_PAYLOAD_TITLE, (title) => ({ ...INPUT, title }), units, 'title'],
  ['a name', MAX_PAYLOAD_NAME, (name) => ({ ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, name } } }), units, 'tenant'],
  ['an email', MAX_PAYLOAD_EMAIL, (address) => ({ ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, email: address } } }), email, 'tenant'],
  ['the subject', MAX_PAYLOAD_SUBJECT, (subject) => ({ ...INPUT, subject }), units, 'subject'],
  ['the message', MAX_PAYLOAD_MESSAGE, (message) => ({ ...INPUT, message }), units, 'message'],
]

describe('a text the host gives', () => {
  // The bounds are the API's, as its OpenAPI file stated them when it was
  // read (documenso-shapes.test.ts): one higher, and the service refuses
  // what the host sent.
  test('is bounded as the API bounds it', () => {
    expect(BOUNDED.map(([what, bound]) => [what, bound])).toEqual([
      ['the title', 255],
      ['a name', 255],
      ['an email', 254],
      ['the subject', 254],
      ['the message', 5000],
    ])
  })

  // The API states its bounds in characters, which its schema counts in
  // code points and nothing here says the service counts otherwise:
  // counted in code points, a text of 255 with one astral character is
  // 256 code units, which a service counting code units refuses after the
  // host sent it. Counted in code units, what is admitted is within the
  // bound by either count.
  test.each(BOUNDED)('%s is counted in UTF-16 code units: at its bound written, one past refused, an astral character two', (_, bound, given, text, names) => {
    for (const admitted of [text(bound), text(bound, true)]) expect(envelopeCreatePayload(given(admitted)).payload).toContain(JSON.stringify(admitted))
    for (const refused of [text(bound + 1), text(bound + 1, true)]) {
      const { code, message } = refusal(given(refused))
      expect([code, message]).toEqual(['invalid-text', expect.stringContaining(names)])
      expect(message).toContain(String(bound))
    }
    expect([...text(bound + 1, true)].length).toBe(bound)
  })

  // A signing order the service reads otherwise than the host meant -- a
  // fraction, a string, one past the bound chosen here -- orders the
  // signers by a reading nobody saw.
  test('is a recipient’s signing order from 0 to 100, a whole number, and nothing else', () => {
    const ordered = (landlord: number, tenant: unknown): EnvelopeCreatePayloadInput =>
      untyped({ ...INPUT, signers: { landlord: { ...LANDLORD, signingOrder: landlord }, tenant: { ...TENANT, signingOrder: tenant } } })
    expect(written(ordered(0, MAX_PAYLOAD_SIGNING_ORDER)).recipients.map(({ signingOrder }) => signingOrder)).toEqual([0, 100])
    expect(written(ordered(37, 37)).recipients.map(({ signingOrder }) => signingOrder)).toEqual([37, 37])
    for (const given of [-1, 101, 1.5, Number.NaN, Infinity, '1', undefined, null]) {
      const { code, message } = refusal(ordered(1, given))
      expect([given, code]).toEqual([given, 'invalid-signing-order'])
      expect(message).toContain('tenant')
      expect(message).toContain('100')
    }
  })
})

/** Each refusal of the record's, with the input that meets it, its code and what its message names. */
const REFUSED: readonly (readonly [string, EnvelopeCreatePayloadInput, SigningRefusalCode, readonly string[]])[] = [
  ['no signing order for the envelope', untyped({ ...INPUT, signingOrder: undefined }), 'invalid-signing-order', ['PARALLEL', 'SEQUENTIAL']],
  ['a signing order of another case', untyped({ ...INPUT, signingOrder: 'parallel' }), 'invalid-signing-order', ['PARALLEL', 'SEQUENTIAL']],
  ['no distribution', untyped({ ...INPUT, distribution: undefined }), 'invalid-distribution', ['EMAIL', 'NONE']],
  ['a distribution the API does not name', untyped({ ...INPUT, distribution: 'SMS' }), 'invalid-distribution', ['EMAIL', 'NONE']],
  ['an empty title', { ...INPUT, title: '' }, 'invalid-text', ['title']],
  ['a title that is not well-formed Unicode', { ...INPUT, title: 'Lease \uDC00' }, 'invalid-text', ['title']],
  ['an empty name', { ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, name: '' } } }, 'invalid-text', ['tenant']],
  ['a name that is no text', untyped({ ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, name: 42 } } }), 'invalid-text', ['tenant']],
  ['an empty email', { ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, email: '' } } }, 'invalid-text', ['tenant']],
  ['an email with no @', { ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, email: 'ben.tenant.example' } } }, 'invalid-email', ['tenant']],
  ['an email with two @', { ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, email: 'ben@x@tenant.example' } } }, 'invalid-email', ['tenant']],
  ['a render that reports no place, as a preview does', { ...INPUT, render: rendered([]) }, 'no-place', []],
  ["a PDF other than the one the render's digest names", { ...INPUT, render: { ...LEASE, pdf: new Uint8Array([...PDF, 0x0a]) } }, 'other-pdf', []],
  ['no render at all', untyped({ ...INPUT, render: null }), 'invalid-render', ['render']],
  ['a PDF that is no bytes', untyped({ ...INPUT, render: { ...LEASE, pdf: [...PDF] } }), 'invalid-render', ['PDF']],
  ['a role a place names that no signer is given for', { ...INPUT, signers: { landlord: LANDLORD } }, 'unmatched-role', ['tenant']],
  [
    'a signer given for a role no place names, under a key of the host’s own',
    { ...INPUT, signers: { ...INPUT.signers, customer_4711: { ...TENANT, name: 'Clara Zeugin' } } },
    'unmatched-role',
    ['no place'],
  ],
  ['no signers at all', untyped({ ...INPUT, signers: null }), 'unmatched-role', []],
  [
    'a place of a mark no report holds',
    {
      ...INPUT,
      render: rendered([{ ...place('tenant-signs', 'tenant', 'signature', 1, 56, 700), mark: 'initials' } as unknown as ReportedPlace]),
      signers: { tenant: TENANT },
    },
    'invalid-place',
    ['tenant'],
  ],
  [
    'a place on page 0',
    { ...INPUT, render: rendered([place('tenant-signs', 'tenant', 'signature', 0, 56, 700)]), signers: { tenant: TENANT } },
    'invalid-place',
    ['tenant'],
  ],
  [
    'a place on a page of no size',
    { ...INPUT, render: rendered([{ ...place('tenant-signs', 'tenant', 'signature', 1, 56, 700), pageHeight: 0 }]), signers: { tenant: TENANT } },
    'invalid-place',
    ['tenant'],
  ],
  [
    'two places of one id',
    {
      ...INPUT,
      render: rendered([place('place-twice', 'tenant', 'signature', 1, 56, 700), place('place-twice', 'tenant', 'date', 1, 300, 700)]),
      signers: { tenant: TENANT },
    },
    'invalid-place',
    ['tenant'],
  ],
  ['no document at all', untyped({ ...INPUT, document: undefined }), 'invalid-document', ['document']],
  [
    'the report the document was resolved from, in its place',
    untyped({ ...INPUT, document: { reportSpecVersion: '0', id: 'lease', title: 'Lease', regions: { body: [] } } }),
    'invalid-document',
    ['body'],
  ],
  [
    'a document whose body prints two opening braces together',
    { ...INPUT, document: { ...DOCUMENT, body: [{ kind: 'paragraph', runs: [{ text: 'Remark: {{signature, r1}}' }] }] } },
    'placeholder',
    ['body'],
  ],
]

describe('a payload refused', () => {
  // Each is a payload the service would refuse, read otherwise than meant,
  // or send to the wrong people: refused here, before the host posts it,
  // with a message that names a role and a limit and quotes nothing the
  // host gave, so that it may be logged where those people may not be.
  test.each(REFUSED)('%s', (_, input, expected, names) => {
    const { code, message } = refusal(input)
    expect(code).toBe(expected)
    for (const name of names) expect(message).toContain(name)
  })

  // The digest names the PDF; the binding names the places and the
  // document the renderer drew (0151). A host that hands over another
  // document is refused. A host that rewrites the PDF, the bindings and
  // the digest is not seen, as one that recomputes the PDF's digest is not.
  test('refuses a document other than the one the PDF was drawn of', () => {
    const other: ResolvedDocument = { ...DOCUMENT, info: { ...DOCUMENT.info, title: 'Another report' }, body: [] }
    expect(refusal({ ...INPUT, document: other }).code).toBe('unbound-document')
  })
})

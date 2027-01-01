import { createHash } from 'node:crypto'
import { describe, expect, test } from 'vitest'
import { boundPdf } from './bind-for-test.js'
import { envelopeDefinition, HEADER_HEADROOM_BYTES, MAX_ENVELOPE_BYTES, MAX_REQUEST_BYTES, SIGNING_REFUSAL_CODES, SigningRefusal } from './index.js'
import type { EnvelopeDefinitionInput, EnvelopeSigner, RenderWithPlaces, ReportedPlace, SigningRefusalCode } from './index.js'

/**
 * The envelope definition (0072): a final render and the places it
 * reports, written as the body of the service's create-envelope request,
 * or refused whole. The renders here are typed by hand, as the renderer
 * reports a render (0071), and named by the SHA-256 Node's crypto computes,
 * a hash that is not the writer's; the install gate writes one of a render
 * the packed renderer drew. What the service does with the body is not
 * tested anywhere: no account is asked.
 */

const sha256 = (bytes: Uint8Array): string => `sha256:${createHash('sha256').update(bytes).digest('hex')}`

/** A PDF's bytes as far as the writer reads them: bytes it encodes, named by their digest. */
const PDF = new TextEncoder().encode('%PDF-1.7\n% a lease of two pages\n%%EOF\n')

/** A4's size in points, the page every place here stands on. */
const [A4_WIDTH, A4_HEIGHT] = [595.28, 841.89]

/** A place as the renderer reports it, on an A4 page, its box `size` wide and tall: by default a signature's room, 180 by 36. */
const place = (id: string, signer: string, mark: ReportedPlace['mark'], page: number, left: number, top: number, size = [180, 36]): ReportedPlace => ({
  id,
  signer,
  mark,
  page,
  pageWidth: A4_WIDTH,
  pageHeight: A4_HEIGHT,
  box: { left, top, width: size[0] ?? 0, height: size[1] ?? 0 },
})

const rendered = (places: readonly ReportedPlace[], pdf: Uint8Array = PDF): RenderWithPlaces => {
  const bound = boundPdf(pdf, places)
  return { pdf: bound, places, digest: sha256(bound) }
}

/** A lease the landlord signs and dates and the tenant signs, its places as the renderer reports them: by page, then top, then left. */
const LEASE = rendered([
  place('landlord-signs', 'landlord', 'signature', 1, 56.69, 700.5),
  place('tenant-signs', 'tenant', 'signature', 1, 300.31, 700.5),
  place('landlord-dates', 'landlord', 'date', 2, 56.69, 100.49),
])

const LANDLORD: EnvelopeSigner = { name: 'Anna Vermieterin', email: 'anna@landlord.example', routingOrder: '1', clientUserId: 'landlord-7f3a' }
const TENANT: EnvelopeSigner = { name: 'Ben Mieter', email: 'ben@tenant.example', routingOrder: '2' }

const INPUT: EnvelopeDefinitionInput = {
  render: LEASE,
  signers: { landlord: LANDLORD, tenant: TENANT },
  documentName: 'Lease, flat 3B.pdf',
  emailSubject: 'Please sign the lease of flat 3B',
  emailBlurb: 'The lease is attached. Sign where it says.',
  status: 'sent',
}

interface Tab {
  readonly documentId: string
  readonly pageNumber: string
  readonly xPosition: string
  readonly yPosition: string
  readonly tabLabel: string
}
interface Signer {
  readonly name: string
  readonly email: string
  readonly recipientId: string
  readonly routingOrder: string
  readonly clientUserId?: string
  readonly tabs: { readonly signHereTabs?: readonly Tab[]; readonly dateSignedTabs?: readonly Tab[] }
}
interface Envelope {
  readonly emailSubject: string
  readonly emailBlurb?: string
  readonly documents: readonly { readonly documentBase64: string; readonly documentId: string; readonly name: string; readonly fileExtension: string }[]
  readonly recipients: { readonly signers: readonly Signer[] }
  readonly status: string
}

/** The envelope `input` is written as, parsed as the service parses the body. */
const written = (input: EnvelopeDefinitionInput): Envelope => JSON.parse(envelopeDefinition(input)) as Envelope

/** A tab at `page`, its corner as the service is told it. */
const tab = (tabLabel: string, page: number, x: string, y: string): Tab => ({ documentId: '1', pageNumber: String(page), xPosition: x, yPosition: y, tabLabel })

/** An input that is not one, as a host's JavaScript may hand it over. */
const untyped = (input: object): EnvelopeDefinitionInput => input as EnvelopeDefinitionInput

/**
 * Every text the host gave `input` but the roles its places name and its
 * routing orders -- a name, an address, an id of its own, the document's
 * name, the email's words, a key of `signers` no place names, which is the
 * host's whatever its shape -- and every id of a place: what no message
 * may quote.
 */
function quotable(input: EnvelopeDefinitionInput): string[] {
  const given: readonly unknown[] = Array.isArray(input.render?.places) ? input.render.places : []
  const places = given.filter((each): each is Partial<ReportedPlace> => typeof each === 'object' && each !== null)
  const roles = new Set(places.map(({ signer }) => (typeof signer === 'string' && /^[A-Za-z_]\w*$/.test(signer) ? signer : undefined)))
  const signers = Object.entries((input.signers ?? {}) as Readonly<Record<string, Partial<EnvelopeSigner> | undefined>>)
  return [
    input.documentName,
    input.emailSubject,
    input.emailBlurb,
    ...signers.flatMap(([role, signer]) => [signer?.name, signer?.email, signer?.clientUserId, roles.has(role) ? undefined : role]),
    ...places.flatMap(({ id, signer }) => [id, typeof signer === 'string' && roles.has(signer) ? undefined : signer]),
  ].filter((text): text is string => typeof text === 'string' && text.length > 1)
}

/** The refusal `input` meets, held to quoting none of the host's texts; an envelope written fails the case. */
function refusal(input: EnvelopeDefinitionInput): SigningRefusal {
  let caught: unknown
  try {
    envelopeDefinition(input)
  } catch (error) {
    caught = error
  }
  if (!(caught instanceof SigningRefusal))
    throw new Error(caught === undefined ? 'the envelope was written' : 'the envelope was refused otherwise', { cause: caught })
  expect(quotable(input).filter((text) => caught.message.includes(text))).toEqual([])
  return caught
}

describe('an envelope definition', () => {
  // A part written otherwise than the record says -- a second document, a
  // tab under the wrong signer, a position as a number, the status
  // defaulted -- is a body the service reads otherwise than the host meant,
  // or refuses, and nothing here would have sent it to find out.
  test('is written as the record says, each part from the render and the host', () => {
    expect(written(INPUT)).toEqual({
      emailSubject: 'Please sign the lease of flat 3B',
      emailBlurb: 'The lease is attached. Sign where it says.',
      documents: [{ documentBase64: Buffer.from(LEASE.pdf).toString('base64'), documentId: '1', name: 'Lease, flat 3B.pdf', fileExtension: 'pdf' }],
      recipients: {
        signers: [
          {
            name: 'Anna Vermieterin',
            email: 'anna@landlord.example',
            recipientId: '1',
            routingOrder: '1',
            clientUserId: 'landlord-7f3a',
            tabs: { signHereTabs: [tab('landlord-signs', 1, '57', '701')], dateSignedTabs: [tab('landlord-dates', 2, '57', '100')] },
          },
          {
            name: 'Ben Mieter',
            email: 'ben@tenant.example',
            recipientId: '2',
            routingOrder: '2',
            tabs: { signHereTabs: [tab('tenant-signs', 1, '300', '701')] },
          },
        ],
      },
      status: 'sent',
    })
  })

  // A blurb or a clientUserId written empty where the host gave none is a
  // value the host never chose, and an embedded signer it never meant; and
  // a default status would mail people the host never said to mail.
  test('leaves out a blurb and a clientUserId the host did not give, and writes the status the host gave', () => {
    const { emailBlurb: _blurb, ...plain } = INPUT
    const draft = written({ ...plain, signers: { landlord: { ...TENANT, routingOrder: '1' }, tenant: TENANT }, status: 'created' })
    expect(Object.keys(draft)).toEqual(['emailSubject', 'documents', 'recipients', 'status'])
    expect(draft.status).toBe('created')
    expect(draft.recipients.signers.map((signer) => Object.keys(signer))).toEqual([
      ['name', 'email', 'recipientId', 'routingOrder', 'tabs'],
      ['name', 'email', 'recipientId', 'routingOrder', 'tabs'],
    ])
  })

  // The body is JSON text a host posts as it is: an object handed back
  // would be serialised by each host, and a 35 MB document with it.
  test('is JSON text', () => {
    const body: unknown = envelopeDefinition(INPUT)
    expect(typeof body).toBe('string')
    expect(JSON.parse(body as string)).toEqual(written(INPUT))
  })

  // A base64 encoder wrong at a padding, or at the end of a chunk it
  // writes at a time, sends a PDF that is not the one the places were read
  // from, which nothing but a signer's eyes would find.
  test("holds the PDF's very bytes, whatever its length and every byte value", () => {
    const pattern = Uint8Array.from({ length: 100_003 }, (_, at) => (at * 131 + 7) % 256)
    for (const pdf of [PDF, new Uint8Array([...PDF, 0x0a]), new Uint8Array([...PDF, 0x0a, 0xff]), pattern, pattern.subarray(1), pattern.subarray(2)]) {
      const render = rendered(LEASE.places, pdf)
      const [document] = written({ ...INPUT, render }).documents
      expect(document?.documentBase64).toMatch(/^[A-Za-z0-9+/]*={0,2}$/)
      expect(document?.documentBase64.length).toBe(Math.ceil(render.pdf.length / 3) * 4)
      expect(Buffer.from(document?.documentBase64 ?? '', 'base64').equals(render.pdf)).toBe(true)
    }
  })

  // The service takes a position as a whole number of points from the
  // page's top-left corner, as a string: a fraction is refused there, a
  // number truncated instead of rounded stands up to a point off, and one
  // read from another corner stands on another part of the page.
  test("writes every position as the place's corner rounded to the nearest whole point", () => {
    const corners: readonly (readonly [number, number])[] = [
      [0, 0],
      [72.49, 72.5],
      [0.5, 0.49],
      [56.69, 785.2],
      [595.28, 841.89],
    ]
    const places = corners.map(([left, top], at) => place(`place-${String(at)}`, 'tenant', 'signature', at + 1, left, top, [0, 0]))
    const [signer] = written({ ...INPUT, render: rendered(places), signers: { tenant: TENANT } }).recipients.signers
    expect(signer?.tabs.signHereTabs?.map(({ pageNumber, xPosition, yPosition }) => [pageNumber, xPosition, yPosition])).toEqual([
      ['1', '0', '0'],
      ['2', '72', '73'],
      ['3', '1', '0'],
      ['4', '57', '785'],
      ['5', '595', '842'],
    ])
  })

  // Two recipients for one role ask one person twice, and a recipientId
  // that follows the host's order rather than the document's numbers the
  // signers otherwise than the places a reader sees first. A role that only
  // dates has no Sign Here list, rather than an empty one, which would say
  // a signer signs where no place is.
  test("gives each role one recipient, numbered from 1 in the order of the role's first place", () => {
    const places = [
      place('tenant-signs', 'tenant', 'signature', 1, 300, 700),
      place('landlord-signs', 'landlord', 'signature', 1, 340, 700),
      place('witness-dates', 'witness', 'date', 2, 56, 100),
      place('tenant-dates', 'tenant', 'date', 2, 300, 140),
    ]
    const witness: EnvelopeSigner = { name: 'Clara Zeugin', email: 'clara@witness.example', routingOrder: '3' }
    const { signers } = written({ ...INPUT, render: rendered(places), signers: { witness, landlord: LANDLORD, tenant: TENANT } }).recipients
    expect(signers.map(({ recipientId, name, tabs }) => [recipientId, name, Object.keys(tabs)])).toEqual([
      ['1', 'Ben Mieter', ['signHereTabs', 'dateSignedTabs']],
      ['2', 'Anna Vermieterin', ['signHereTabs']],
      ['3', 'Clara Zeugin', ['dateSignedTabs']],
    ])
    expect(signers[0]?.tabs.dateSignedTabs).toEqual([tab('tenant-dates', 2, '300', '140')])
  })
})

/** `count` UTF-16 code units of text, `astral` an astral character, two of them, at its end. */
const units = (count: number, astral = false): string => (astral ? `${'a'.repeat(count - 2)}\u{1F58A}` : 'a'.repeat(count))
/** An email of `count` UTF-16 code units, its local part padded. */
const email = (count: number, astral = false): string => `${units(count - '@tenant.example'.length, astral)}@tenant.example`

/** Each text the host gives that is bounded, with its bound and how to give it one. */
const BOUNDED: readonly (readonly [string, number, (text: string) => EnvelopeDefinitionInput, (count: number, astral?: boolean) => string, string])[] = [
  ['a name', 100, (name) => ({ ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, name } } }), units, 'tenant'],
  ['an email', 100, (address) => ({ ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, email: address } } }), email, 'tenant'],
  ['a clientUserId', 100, (clientUserId) => ({ ...INPUT, signers: { ...INPUT.signers, landlord: { ...LANDLORD, clientUserId } } }), units, 'landlord'],
  ['the subject', 100, (emailSubject) => ({ ...INPUT, emailSubject }), units, 'subject'],
  ['the blurb', 10_000, (emailBlurb) => ({ ...INPUT, emailBlurb }), units, 'blurb'],
]

describe('a text the host gives', () => {
  // The API counts "characters" and says no more: counted in code points,
  // a text of 100 code points with one astral character is 101 code units,
  // which a service counting code units refuses after the host sent it.
  // Counted in code units, what is admitted is within the bound by either
  // count.
  test.each(BOUNDED)('%s is counted in UTF-16 code units: at its bound written, one past refused, an astral character two', (_, bound, given, text, names) => {
    for (const admitted of [text(bound), text(bound, true)]) expect(envelopeDefinition(given(admitted))).toContain(JSON.stringify(admitted))
    for (const refused of [text(bound + 1), text(bound + 1, true)]) {
      const { code, message } = refusal(given(refused))
      expect([code, message]).toEqual(['invalid-text', expect.stringContaining(names)])
      expect(message).toContain(String(bound))
    }
    // The astral character's two code units make the refused text one
    // longer than its bound while it holds no more code points than that.
    expect([...text(bound + 1, true)].length).toBe(bound)
  })

  // A routing order the service reads otherwise than the host wrote it --
  // "01" as 1, " 1" trimmed or refused, "0" before every other -- orders
  // the signers by a reading nobody saw.
  test('is a routing order from "1" to "100" written without a leading zero, and nothing else', () => {
    const ordered = (landlord: string, tenant: string): EnvelopeDefinitionInput => ({
      ...INPUT,
      signers: { landlord: { ...LANDLORD, routingOrder: landlord }, tenant: { ...TENANT, routingOrder: tenant } },
    })
    expect(written(ordered('1', '100')).recipients.signers.map(({ routingOrder }) => routingOrder)).toEqual(['1', '100'])
    expect(written(ordered('37', '37')).recipients.signers.map(({ routingOrder }) => routingOrder)).toEqual(['37', '37'])
    for (const given of ['0', '01', '101', ' 1', '1 ', '1.0', '-1', '+1', '', '1e2', '١']) {
      const { code, message } = refusal(ordered('1', given))
      expect([given, code]).toEqual([given, 'invalid-routing-order'])
      expect(message).toContain('tenant')
      expect(message).toContain('100')
    }
  })
})

/** Each refusal of the record's, with the input that meets it, its code and what its message names. */
const REFUSED: readonly (readonly [string, EnvelopeDefinitionInput, SigningRefusalCode, readonly string[]])[] = [
  ['a render that reports no place, as a preview does', { ...INPUT, render: rendered([]) }, 'no-place', []],
  ["a PDF other than the one the render's digest names", { ...INPUT, render: { ...LEASE, pdf: new Uint8Array([...PDF, 0x0a]) } }, 'other-pdf', []],
  [
    "places other than the ones the render's places digest names",
    { ...INPUT, render: { ...LEASE, placesDigest: `sha256:${'00'.repeat(32)}` } },
    'other-places',
    [],
  ],
  ['a role a place names that no signer is given for', { ...INPUT, signers: { landlord: LANDLORD } }, 'unmatched-role', ['tenant']],
  [
    'a signer given for a role no place names, under a key of the host’s own',
    { ...INPUT, signers: { ...INPUT.signers, customer_4711: { ...TENANT, name: 'Clara Zeugin' } } },
    'unmatched-role',
    ['no place'],
  ],
  [
    'a signer keyed by a person rather than a role',
    { ...INPUT, signers: { ...INPUT.signers, 'Clara Zeugin': { ...TENANT, name: 'Clara Zeugin' } } },
    'unmatched-role',
    [],
  ],
  ['an empty name', { ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, name: '' } } }, 'invalid-text', ['tenant']],
  [
    'a name that is not well-formed Unicode',
    { ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, name: 'Ben \uD800' } } },
    'invalid-text',
    ['tenant'],
  ],
  ['a name that is no text', untyped({ ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, name: 42 } } }), 'invalid-text', ['tenant']],
  ['an empty email', { ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, email: '' } } }, 'invalid-text', ['tenant']],
  ['an email with no @', { ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, email: 'ben.tenant.example' } } }, 'invalid-email', ['tenant']],
  ['an email with two @', { ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, email: 'ben@x@tenant.example' } } }, 'invalid-email', ['tenant']],
  [
    'an email with nothing before its @',
    { ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, email: '@tenant.example' } } },
    'invalid-email',
    ['tenant'],
  ],
  ['an email with nothing after its @', { ...INPUT, signers: { ...INPUT.signers, tenant: { ...TENANT, email: 'ben@' } } }, 'invalid-email', ['tenant']],
  ['an empty clientUserId', { ...INPUT, signers: { ...INPUT.signers, landlord: { ...LANDLORD, clientUserId: '' } } }, 'invalid-text', ['landlord']],
  ['an empty subject', { ...INPUT, emailSubject: '' }, 'invalid-text', ['subject']],
  ["an empty document's name", { ...INPUT, documentName: '' }, 'invalid-text', ['name']],
  ['a status other than created or sent', untyped({ ...INPUT, status: 'completed' }), 'invalid-status', ['created', 'sent']],
  ['no status', untyped({ ...INPUT, status: undefined }), 'invalid-status', ['created', 'sent']],
  [
    'more signers than an envelope holds recipients',
    (() => {
      const roles = Array.from({ length: 101 }, (_, at) => `signer_${String(at)}`)
      const places = roles.map((role, at) => place(`place-${String(at)}`, role, 'signature', 1, 56, at))
      return { ...INPUT, render: rendered(places), signers: Object.fromEntries(roles.map((role) => [role, TENANT])) }
    })(),
    'too-many-signers',
    ['100'],
  ],
  [
    'a place on page 0',
    { ...INPUT, render: rendered([place('tenant-signs', 'tenant', 'signature', 0, 56, 700)]), signers: { tenant: TENANT } },
    'invalid-place',
    ['tenant'],
  ],
  [
    'a place on page 1.5',
    { ...INPUT, render: rendered([place('tenant-signs', 'tenant', 'signature', 1.5, 56, 700)]), signers: { tenant: TENANT } },
    'invalid-place',
    ['tenant'],
  ],
  [
    'a place left of the page',
    { ...INPUT, render: rendered([place('tenant-signs', 'tenant', 'signature', 1, -0.5, 700)]), signers: { tenant: TENANT } },
    'invalid-place',
    ['tenant'],
  ],
  [
    'a place above the page',
    { ...INPUT, render: rendered([place('tenant-signs', 'tenant', 'signature', 1, 56, -1)]), signers: { tenant: TENANT } },
    'invalid-place',
    ['tenant'],
  ],
  [
    'a place at no number',
    { ...INPUT, render: rendered([place('tenant-signs', 'tenant', 'signature', 1, 56, Number.NaN)]), signers: { tenant: TENANT } },
    'invalid-place',
    ['tenant'],
  ],
  [
    'a place at infinity',
    { ...INPUT, render: rendered([place('tenant-signs', 'tenant', 'signature', 1, Infinity, 700)]), signers: { tenant: TENANT } },
    'invalid-place',
    ['tenant'],
  ],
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
    "a place whose mark is the name of an object's own member",
    {
      ...INPUT,
      render: rendered([{ ...place('tenant-signs', 'tenant', 'signature', 1, 56, 700), mark: 'toString' } as unknown as ReportedPlace]),
      signers: { tenant: TENANT },
    },
    'invalid-place',
    ['tenant'],
  ],
  [
    'a place whose signer is no role but a person',
    { ...INPUT, render: rendered([place('tenant-signs', 'Ben Mieter', 'signature', 1, 56, 700)]), signers: { tenant: TENANT } },
    'invalid-place',
    [],
  ],
  [
    'a place whose id is no identifier',
    { ...INPUT, render: rendered([place('Ben Mieter signs here', 'tenant', 'signature', 1, 56, 700)]), signers: { tenant: TENANT } },
    'invalid-place',
    ['tenant'],
  ],
  [
    "a place whose box reaches past its page's right edge",
    { ...INPUT, render: rendered([place('tenant-signs', 'tenant', 'signature', 1, 500, 700)]), signers: { tenant: TENANT } },
    'invalid-place',
    ['tenant', 'right'],
  ],
  [
    "a place whose box reaches past its page's foot",
    { ...INPUT, render: rendered([place('tenant-signs', 'tenant', 'signature', 1, 56, 820)]), signers: { tenant: TENANT } },
    'invalid-place',
    ['tenant', 'foot'],
  ],
  [
    'a place a render typed by hand puts a thousand million million points in',
    { ...INPUT, render: rendered([place('tenant-signs', 'tenant', 'signature', 1, 1e15, 700)]), signers: { tenant: TENANT } },
    'invalid-place',
    ['tenant'],
  ],
  [
    'a place on a page of no size',
    { ...INPUT, render: rendered([{ ...place('tenant-signs', 'tenant', 'signature', 1, 56, 700), pageWidth: 0 }]), signers: { tenant: TENANT } },
    'invalid-place',
    ['tenant'],
  ],
  [
    'a place of a box of no number',
    {
      ...INPUT,
      render: rendered([{ ...place('tenant-signs', 'tenant', 'signature', 1, 56, 700), box: { left: 56, top: 700, width: Number.NaN, height: 36 } }]),
      signers: { tenant: TENANT },
    },
    'invalid-place',
    ['tenant'],
  ],
  [
    'a place with no box',
    {
      ...INPUT,
      render: rendered([{ ...place('tenant-signs', 'tenant', 'signature', 1, 56, 700), box: undefined } as unknown as ReportedPlace]),
      signers: { tenant: TENANT },
    },
    'invalid-place',
    ['tenant'],
  ],
  ['a place that is no object', untyped({ ...INPUT, render: rendered([null as unknown as ReportedPlace]) }), 'invalid-place', []],
  ['no signers at all', untyped({ ...INPUT, signers: null }), 'unmatched-role', []],
  ['no render at all', untyped({ ...INPUT, render: null }), 'invalid-render', ['render']],
  ['a PDF that is no bytes but a list of numbers', untyped({ ...INPUT, render: { ...LEASE, pdf: [...PDF] } }), 'invalid-render', ['PDF']],
  ['places that are no list', untyped({ ...INPUT, render: { ...LEASE, places: { 0: LEASE.places[0] } } }), 'invalid-render', ['places']],
  ['a digest that is no text', untyped({ ...INPUT, render: { ...LEASE, digest: undefined } }), 'invalid-render', ['digest']],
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
]

describe('an envelope refused', () => {
  // Each is a body the service would refuse, read otherwise than meant, or
  // send to the wrong people: refused here, before the host posts it, with
  // a message that names a role and a limit and quotes nothing the host
  // gave, so that it may be logged where those people may not be.
  test.each(REFUSED)('%s', (_, input, expected, names) => {
    const { code, message } = refusal(input)
    expect(code).toBe(expected)
    for (const name of names) expect(message).toContain(name)
  })

  // The digest proves that the PDF's bytes are the ones the render's
  // digest names, so a PDF swapped or changed after the render while its
  // digest is kept is refused. Both come from one object a host may build,
  // so a host that changes the PDF -- a cover page added -- and computes
  // its digest again is not seen, and its tabs land where the old pages put
  // them; nor is a page the PDF does not have, since the writer reads no
  // PDF. Both are pinned here, so that no word claims the digest ties the
  // places to the bytes.
  test("refuses a PDF changed while the render's digest is kept, and cannot see one changed with its digest computed again", () => {
    const changed = new Uint8Array([...PDF, 0x0a])
    const { code, message } = refusal({ ...INPUT, render: { ...LEASE, pdf: changed } })
    expect(code).toBe('other-pdf')
    expect(message).toContain("the render's digest")
    expect(message).toContain('changed after the render')
    expect(message).not.toMatch(/places were read/)
    expect(refusal({ ...INPUT, render: { ...LEASE, pdf: changed, digest: sha256(changed) } }).code).toBe('unbound-places')
    const rebound = boundPdf(changed, LEASE.places)
    const [document] = written({ ...INPUT, render: { pdf: rebound, places: LEASE.places, digest: sha256(rebound) } }).documents
    expect(document?.documentBase64).toBe(Buffer.from(rebound).toString('base64'))
    const far = written({ ...INPUT, render: rendered([place('tenant-signs', 'tenant', 'signature', 99_999, 56, 700)]), signers: { tenant: TENANT } })
    expect(far.recipients.signers[0]?.tabs.signHereTabs?.[0]?.pageNumber).toBe('99999')
  })

  // The service takes a request of at most 35,651,584 bytes, headers and
  // all, the bearer token among them: a body at that size is refused there
  // once headers are put on it, after the host has hashed, encoded and sent
  // 35 MB. HEADER_HEADROOM_BYTES, chosen and not measured, is kept for the
  // headers the writer never sees, so the body's bound is derived from the
  // two. The subject holds a character of each length UTF-8 has past one
  // byte, two, three and four, so a size reckoned without encoding that
  // miscounts one is off here.
  test('writes a body of exactly 35,651,584 less 65,536 bytes, and refuses one byte more', () => {
    expect([MAX_REQUEST_BYTES, HEADER_HEADROOM_BYTES, MAX_ENVELOPE_BYTES]).toEqual([35_651_584, 65_536, 35_586_048])
    const subjected = (emailSubject: string, pdf: Uint8Array): EnvelopeDefinitionInput => ({ ...INPUT, emailSubject, render: rendered(LEASE.places, pdf) })
    // The body but for its document's base64, by a PDF of three bytes and the binding written after it.
    const tiny = rendered(LEASE.places, Uint8Array.of(1, 2, 3)).pdf
    const rest = (subject: string): number => Buffer.byteLength(envelopeDefinition(subjected(subject, Uint8Array.of(1, 2, 3)))) - Math.ceil(tiny.length / 3) * 4
    let subject = 'Bitte unterschreiben – Größe \u{1F58A}'
    while ((MAX_ENVELOPE_BYTES - rest(subject)) % 4 !== 0) subject += '.'
    const room = ((MAX_ENVELOPE_BYTES - rest(subject)) / 4) * 3
    const pdf = Uint8Array.from({ length: room - (tiny.length - 3) }, (_, at) => at % 251)
    const body = envelopeDefinition(subjected(subject, pdf))
    expect(Buffer.byteLength(body)).toBe(35_586_048)
    expect(Buffer.from((JSON.parse(body) as Envelope).documents[0]?.documentBase64 ?? '', 'base64').equals(rendered(LEASE.places, pdf).pdf)).toBe(true)
    const { code, message } = refusal(subjected(`${subject}.`, pdf))
    expect(code).toBe('too-large')
    for (const bound of [MAX_ENVELOPE_BYTES, MAX_REQUEST_BYTES, HEADER_HEADROOM_BYTES]) expect(message).toContain(String(bound))
  }, 60_000)
})

describe("an invalid place's message", () => {
  // A host may log a refusal, match it or show it to a person, and 0072
  // wrote each of these sentences: a second writer beside it (0091) shares
  // its checks, and a check shared must not reword what 0072 says. Each
  // message is pinned whole, where the cases above read a part of it.
  test('is the one 0072 wrote, word for word', () => {
    const tenant = place('tenant-signs', 'tenant', 'signature', 1, 300.31, 700.5)
    const of = 'a place of the role tenant'
    const cases: readonly (readonly [unknown, string])[] = [
      [null, "a place of the render is no object, and no render's place is one"],
      [
        { ...tenant, signer: 'Ben Mieter' },
        'a place names a signer that is no role: a role is a field key, which the host maps to a person, and a person is never named in a report',
      ],
      [{ ...tenant, id: 'tenant signs' }, `${of} has an id that is no identifier of a report's, and a tab is labelled by it`],
      [{ ...tenant, id: 'landlord-signs' }, `${of} has the id of another place, and each tab is labelled by its own`],
      [{ ...tenant, mark: 'initials' }, `${of} has a mark this writer has no tab for: a place is signed or dated`],
      [{ ...tenant, page: 0 }, `${of} stands on no page from 1`],
      [{ ...tenant, pageWidth: 0 }, `${of} stands on a page of no size, in points`],
      [{ ...tenant, box: null }, `${of} has no box`],
      [{ ...tenant, box: { ...tenant.box, left: -1 } }, `${of} has a box that is no position from 0, the page's top-left corner, and no size, in points`],
      [{ ...tenant, box: { ...tenant.box, left: 500 } }, `${of} has a box that reaches past its page's right edge`],
      [{ ...tenant, box: { ...tenant.box, top: 820 } }, `${of} has a box that reaches past its page's foot`],
    ]
    for (const [given, message] of cases) {
      const render = rendered([place('landlord-signs', 'landlord', 'signature', 1, 56.69, 700.5), given as ReportedPlace])
      const refused = refusal({ ...INPUT, render })
      expect([refused.code, refused.message]).toEqual(['invalid-place', message])
    }
  })
})

describe('the refusal codes', () => {
  // A host may list the codes, or index them, as 0072 shipped them: a code
  // a later writer adds (0091) goes after them, and moves none of them.
  test("keep 0072's codes first, in 0072's order, and add 0091's after them", () => {
    expect(SIGNING_REFUSAL_CODES).toEqual([
      'no-place',
      'other-pdf',
      'invalid-render',
      'invalid-place',
      'unmatched-role',
      'invalid-text',
      'invalid-email',
      'invalid-routing-order',
      'invalid-status',
      'too-many-signers',
      'too-large',
      'invalid-signing-order',
      'invalid-distribution',
      'invalid-document',
      'placeholder',
      'unbound-places',
      'unbound-document',
      'other-places',
    ])
  })
})

import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { boundPdf } from './bind-for-test.js'
import { envelopeDefinition } from './index.js'
import type { EnvelopeDefinitionInput, ReportedPlace } from './index.js'

/**
 * The envelope held to the service's own description of its API (0072):
 * an excerpt of its OpenAPI file, cut from the commit the record names and
 * kept in fixtures/, outside the manifest's files, with the notice beside
 * it (fixtures/openapi/NOTICE). Every property the writer writes is a
 * property of its definition there, of the type stated there, and the
 * excerpt holds nothing the writer does not write. That the excerpt's
 * properties are the file's, as it says, is review's: the file is not
 * kept here, only its digest.
 *
 * What this cannot see is what the service does with a body that fits its
 * description: whether it accepts it, and where it draws each tab.
 */

interface Schema {
  readonly type?: string
  readonly items?: Schema
  readonly $ref?: string
}
interface Definition {
  readonly type: string
  readonly properties: Readonly<Record<string, Schema>>
}
interface Excerpt {
  readonly source: Readonly<Record<string, unknown>>
  readonly paths: Readonly<Record<string, { readonly post: { readonly parameters: readonly { readonly in: string; readonly schema: Schema }[] } }>>
  readonly definitions: Readonly<Record<string, Definition>>
}

const excerpt = JSON.parse(readFileSync(new URL('../fixtures/openapi/openapi-excerpt.json', import.meta.url), 'utf8')) as Excerpt

/** The route that creates an envelope, on the account's base URI, as the record read it. */
const CREATE = '/v2.1/accounts/{accountId}/envelopes'

/** The schema of the create route's body: where every property the writer writes is looked up from. */
function bodySchema(): Schema {
  const body = excerpt.paths[CREATE]?.post.parameters.filter((parameter) => parameter.in === 'body') ?? []
  if (body.length !== 1) throw new Error(`the excerpt gives ${CREATE} ${String(body.length)} body parameters, not one`)
  return body[0]!.schema
}

const DEFINITION = /^#\/definitions\/(.+)$/

/**
 * What is wrong with `value` as `schema` describes it, at `path`: a
 * property its definition does not have, or a value of another type than
 * the one stated. Each property of a definition it reaches is put in
 * `reached`, as `definition.property`.
 */
function problems(value: unknown, schema: Schema, path: string, reached: Set<string>): string[] {
  if (schema.$ref !== undefined) {
    const name = DEFINITION.exec(schema.$ref)?.[1]
    const definition = name === undefined || !Object.hasOwn(excerpt.definitions, name) ? undefined : excerpt.definitions[name]
    if (name === undefined || definition === undefined) return [`${path}: ${schema.$ref} is no definition of the excerpt`]
    if (definition.type !== 'object' || typeof value !== 'object' || value === null || Array.isArray(value)) return [`${path} is not the object ${name} is`]
    return Object.entries(value).flatMap(([key, each]) => {
      if (!Object.hasOwn(definition.properties, key)) return [`${path}.${key} is no property of ${name}`]
      reached.add(`${name}.${key}`)
      return problems(each, definition.properties[key]!, `${path}.${key}`, reached)
    })
  }
  if (schema.type === 'array')
    return Array.isArray(value)
      ? value.flatMap((each: unknown, at) => problems(each, schema.items ?? {}, `${path}[${String(at)}]`, reached))
      : [`${path} is not an array`]
  if (schema.type === 'string') return typeof value === 'string' ? [] : [`${path} is not a string`]
  return [`${path}: the excerpt states ${JSON.stringify(schema)}, which this check does not read`]
}

/** The problems of `body`, a body as the writer writes it, against the excerpt, and the properties it reached. */
function judged(body: unknown): { readonly problems: string[]; readonly reached: Set<string> } {
  const reached = new Set<string>()
  return { problems: problems(body, bodySchema(), 'body', reached), reached }
}

const bare = new TextEncoder().encode('%PDF-1.7\n%%EOF\n')
const place = (id: string, signer: string, mark: ReportedPlace['mark'], page: number): ReportedPlace => ({
  id,
  signer,
  mark,
  page,
  pageWidth: 595.28,
  pageHeight: 841.89,
  box: { left: 56.69, top: 700.5, width: 180, height: 36 },
})

/** An envelope with every part the writer writes: a blurb, an embedded signer and a signer who is not, a Sign Here tab and a Date Signed tab. */
const PLACES = [
  place('landlord-signs', 'landlord', 'signature', 1),
  place('tenant-signs', 'tenant', 'signature', 1),
  place('landlord-dates', 'landlord', 'date', 2),
]
const pdf = boundPdf(bare, PLACES)

/** An envelope with every part the writer writes: a blurb, an embedded signer and a signer who is not, a Sign Here tab and a Date Signed tab. */
const EVERY_PART: EnvelopeDefinitionInput = {
  render: {
    pdf,
    places: PLACES,
    digest: `sha256:${createHash('sha256').update(pdf).digest('hex')}`,
  },
  signers: {
    landlord: { name: 'Anna Vermieterin', email: 'anna@landlord.example', routingOrder: '1', clientUserId: 'landlord-7f3a' },
    tenant: { name: 'Ben Mieter', email: 'ben@tenant.example', routingOrder: '2' },
  },
  documentName: 'Lease.pdf',
  emailSubject: 'Please sign the lease',
  emailBlurb: 'The lease is attached.',
  status: 'sent',
}

const body = (): Record<string, unknown> => JSON.parse(envelopeDefinition(EVERY_PART)) as Record<string, unknown>

describe("the service's OpenAPI file, as the excerpt holds it", () => {
  // An excerpt whose recorded source names another commit or another file
  // holds the writer to a description the record never read: the move is
  // to be a change here, beside the record's, and never a silent one. This
  // holds the source the excerpt records, not that its properties are that
  // file's, which is review's (0072).
  test('records the source 0072 read, the file, its commit and its SHA-256, and the create route’s body', () => {
    expect(excerpt.source).toEqual({
      repository: 'https://github.com/docusign/OpenAPI-Specifications',
      commit: '22a381c4e956b7cd18fb61a98590e859225df717',
      file: 'esignature.rest.swagger-v2.1.json',
      sha256: '77f1998c313d69701eca52cb80e860c2a4b7e97bdceea11fd0427f9405f06c2e',
      swagger: '2.0',
      info: { title: expect.any(String) as unknown, version: 'v2.1' },
      host: 'www.docusign.net',
      basePath: '/restapi',
    })
    expect(bodySchema()).toEqual({ $ref: '#/definitions/envelopeDefinition' })
  })

  // A copy of part of a file under the MIT licence carries its copyright
  // and permission notice. The licence file beside the excerpt is the
  // repository's own at the excerpt's commit, by its SHA-256, so a notice
  // dropped, edited or taken from another commit fails here.
  test('carries the MIT notice of the repository it was cut from, at its commit', () => {
    const licence = readFileSync(new URL('../fixtures/openapi/LICENSE', import.meta.url))
    expect(createHash('sha256').update(licence).digest('hex')).toBe('9f65c5c97185680eba2223cd325d7a771d75c59c4538a864396b35b1d31c9d19')
    expect(licence.toString('utf8')).toMatch(/^The MIT License\n\nCopyright \(c\) 2017- DocuSign, Inc\./)
  })

  // A property the API does not have is ignored by a lenient reader or
  // refused by a strict one, and either way the tab, the signer or the
  // document it was to say something of is not what the host meant; a
  // position as a number where the API takes a string is the same.
  test('describes every property the writer writes, of the type it writes', () => {
    expect(judged(body()).problems).toEqual([])
  })

  // An excerpt that kept more than the writer writes would let a property
  // be added to the writer with no one reading its definition; one that
  // kept less fails above. So it holds exactly what the writer writes.
  test('holds the definitions and the properties the writer writes, and nothing else', () => {
    const kept = Object.entries(excerpt.definitions).flatMap(([name, { properties }]) => Object.keys(properties).map((key) => `${name}.${key}`))
    expect([...judged(body()).reached].sort()).toEqual(kept.sort())
  })

  // The check itself, on bodies made wrong for it: so that the cases above
  // cannot pass by reading nothing.
  test('finds a property the API does not have, and a value of another type', () => {
    const written = body()
    const recipients = written['recipients'] as { signers: Record<string, unknown>[] }
    const [landlord] = recipients.signers
    const tabs = landlord?.['tabs'] as { signHereTabs: Record<string, unknown>[] }
    const wrong = {
      ...written,
      emailSubjectLine: 'Please sign',
      documents: { name: 'Lease.pdf' },
      recipients: {
        signers: [{ ...landlord, recipientId: 1, tabs: { ...tabs, signHereTabs: [{ ...tabs.signHereTabs[0], xPosition: 57, scaleValue: '1' }] } }],
      },
    }
    expect(judged(wrong).problems).toEqual([
      'body.documents is not an array',
      'body.recipients.signers[0].recipientId is not a string',
      'body.recipients.signers[0].tabs.signHereTabs[0].xPosition is not a string',
      'body.recipients.signers[0].tabs.signHereTabs[0].scaleValue is no property of signHere',
      'body.emailSubjectLine is no property of envelopeDefinition',
    ])
  })
})

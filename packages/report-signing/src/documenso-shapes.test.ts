import { createHash } from 'node:crypto'
import type { ResolvedDocument } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { boundPdf } from './bind-for-test.js'
import {
  DISTRIBUTION_METHODS,
  envelopeCreatePayload,
  MAX_PAYLOAD_EMAIL,
  MAX_PAYLOAD_MESSAGE,
  MAX_PAYLOAD_NAME,
  MAX_PAYLOAD_SIGNING_ORDER,
  MAX_PAYLOAD_SUBJECT,
  MAX_PAYLOAD_TITLE,
  SIGNING_ORDERS,
} from './index.js'
import type { EnvelopeCreatePayloadInput, ReportedPlace } from './index.js'

/**
 * The payload held to what the service says it takes (0091), as facts
 * typed here by hand, each with the address it was read at. The service is
 * AGPL-3.0 and its OpenAPI file, which its server generates, states no
 * licence, so no excerpt of it is kept in this repository, as 0072 keeps
 * one of its service's MIT-licensed file: only what was read, in this
 * repository's own words and shapes.
 *
 * What this holds is that every property the writer writes is one the
 * service was read to take, of the type, among the values and within the
 * bounds it was read to state, and that each bound the writer refuses past
 * is the one read. What it cannot hold is the service as it is today: a
 * change to the API shows in a send, or when these facts are read again,
 * which 0091 says to do before each release that ships the writer.
 */

/** Where each fact was read, on 11 December 2026 and again on 12 December 2026. */
const OPENAPI = 'https://app.documenso.com/api/v2/openapi.json'
const DOCUMENTS = 'https://docs.documenso.com/docs/developers/api/documents'
const FIELDS = 'https://docs.documenso.com/docs/developers/api/fields'

/** The OpenAPI file as it was served both days: its own title and version, and the SHA-256 of its bytes, which matched. */
const READ = {
  info: 'Documenso v2 API',
  version: '1.0.0',
  openapi: '3.0.3',
  sha256: 'd834190770428842fb82bba3baf9f79145067cbee6b233531f654de845cd88e7',
} as const

/** What was read of one property the writer writes: its type, and the values or bounds stated for it. */
interface Fact {
  readonly at: string
  readonly type: 'object' | 'array' | 'string' | 'number' | 'integer'
  readonly values?: readonly string[]
  readonly minLength?: number
  readonly maxLength?: number
  readonly minimum?: number
  readonly maximum?: number
  readonly required?: readonly string[]
}

/** Where the field's types were read: the eleven of the OpenAPI file's field, the same eleven the fields page lists. */
const FIELD_TYPES = ['SIGNATURE', 'FREE_SIGNATURE', 'INITIALS', 'NAME', 'EMAIL', 'DATE', 'TEXT', 'NUMBER', 'RADIO', 'CHECKBOX', 'DROPDOWN'] as const

/**
 * Each property the writer writes, by its path in the payload (`[]` an
 * item of a list), as the create route's multipart body's part `payload`
 * was read: `paths["/envelope/create"].post.requestBody.content
 * ["multipart/form-data"].schema.properties.payload` of the OpenAPI file.
 */
const FACTS: Readonly<Record<string, Fact>> = {
  '': { at: OPENAPI, type: 'object', required: ['title', 'type'] },
  title: { at: OPENAPI, type: 'string', minLength: 1, maxLength: 255 },
  type: { at: OPENAPI, type: 'string', values: ['DOCUMENT', 'TEMPLATE'] },
  recipients: { at: OPENAPI, type: 'array' },
  'recipients[]': { at: OPENAPI, type: 'object', required: ['email', 'name', 'role'] },
  'recipients[].email': { at: OPENAPI, type: 'string', maxLength: 254 },
  'recipients[].name': { at: OPENAPI, type: 'string', maxLength: 255 },
  'recipients[].role': { at: OPENAPI, type: 'string', values: ['CC', 'SIGNER', 'VIEWER', 'APPROVER', 'ASSISTANT'] },
  'recipients[].signingOrder': { at: OPENAPI, type: 'integer', minimum: 0 },
  'recipients[].fields': { at: OPENAPI, type: 'array' },
  'recipients[].fields[]': { at: OPENAPI, type: 'object', required: ['type', 'page', 'positionX', 'positionY', 'width', 'height'] },
  // A string or a whole number from 0: the documents page gives it as a file's index, 0 the first, or the file's name.
  'recipients[].fields[].identifier': { at: `${OPENAPI} and ${DOCUMENTS}`, type: 'integer', minimum: 0 },
  'recipients[].fields[].type': { at: `${OPENAPI} and ${FIELDS}`, type: 'string', values: FIELD_TYPES },
  // A number from 1, not a whole number: the writer writes a whole one.
  'recipients[].fields[].page': { at: OPENAPI, type: 'number', minimum: 1 },
  // Each a percentage of the page, the fields page says: across from its left edge, down from its top edge, and the width and
  // height of its width and its height.
  'recipients[].fields[].positionX': { at: `${OPENAPI} and ${FIELDS}`, type: 'number', minimum: 0, maximum: 100 },
  'recipients[].fields[].positionY': { at: `${OPENAPI} and ${FIELDS}`, type: 'number', minimum: 0, maximum: 100 },
  'recipients[].fields[].width': { at: `${OPENAPI} and ${FIELDS}`, type: 'number', minimum: 0, maximum: 100 },
  'recipients[].fields[].height': { at: `${OPENAPI} and ${FIELDS}`, type: 'number', minimum: 0, maximum: 100 },
  meta: { at: OPENAPI, type: 'object' },
  'meta.subject': { at: OPENAPI, type: 'string', maxLength: 254 },
  'meta.message': { at: OPENAPI, type: 'string', maxLength: 5000 },
  'meta.signingOrder': { at: OPENAPI, type: 'string', values: ['PARALLEL', 'SEQUENTIAL'] },
  'meta.distributionMethod': { at: OPENAPI, type: 'string', values: ['EMAIL', 'NONE'] },
}

/** The JSON Schema type `value` is of, a whole number being an integer and a number both. */
function typeOf(value: unknown): readonly Fact['type'][] {
  if (Array.isArray(value)) return ['array']
  if (typeof value === 'number') return Number.isInteger(value) ? ['integer', 'number'] : ['number']
  if (typeof value === 'string') return ['string']
  if (typeof value === 'object' && value !== null) return ['object']
  return []
}

/**
 * What is wrong with `value` at `path` by the facts: a property no fact
 * names, a type, a value, a length or a number other than the fact's, or a
 * property a fact requires missing. A length is counted in code points, as
 * JSON Schema counts one. Each path reached is put in `reached`.
 */
function problems(value: unknown, path: string, reached: Set<string>): string[] {
  const fact = Object.hasOwn(FACTS, path) ? FACTS[path] : undefined
  if (fact === undefined) return [`${path}: no fact names it`]
  reached.add(path)
  const found: string[] = []
  if (!typeOf(value).includes(fact.type)) found.push(`${path}: is no ${fact.type}`)
  if (typeof value === 'string') {
    const length = [...value].length
    if (fact.values !== undefined && !fact.values.includes(value)) found.push(`${path}: ${value} is none of ${fact.values.join(', ')}`)
    if (fact.minLength !== undefined && length < fact.minLength) found.push(`${path}: is shorter than ${String(fact.minLength)}`)
    if (fact.maxLength !== undefined && length > fact.maxLength) found.push(`${path}: is longer than ${String(fact.maxLength)}`)
  }
  if (typeof value === 'number') {
    if (fact.minimum !== undefined && value < fact.minimum) found.push(`${path}: is under ${String(fact.minimum)}`)
    if (fact.maximum !== undefined && value > fact.maximum) found.push(`${path}: is over ${String(fact.maximum)}`)
  }
  const at = (key: string): string => (path === '' ? key : `${path}.${key}`)
  if (Array.isArray(value)) value.forEach((item) => found.push(...problems(item, `${path}[]`, reached)))
  else if (typeof value === 'object' && value !== null) {
    for (const key of fact.required ?? []) if (!Object.hasOwn(value, key)) found.push(`${at(key)}: is required and missing`)
    for (const [key, each] of Object.entries(value)) found.push(...problems(each, at(key), reached))
  }
  return found
}

const BARE = new TextEncoder().encode('%PDF-1.7\n% a lease\n%%EOF\n')
const place = (
  id: string,
  signer: string,
  mark: ReportedPlace['mark'],
  page: number,
  left: number,
  top: number,
  width: number,
  height: number,
): ReportedPlace => ({
  id,
  signer,
  mark,
  page,
  pageWidth: 595.28,
  pageHeight: 841.89,
  box: { left, top, width, height },
})
const DOCUMENT: ResolvedDocument = {
  info: { title: 'Lease', creationDate: '2026-12-12T08:00:00.000Z' },
  page: { size: 'A4', orientation: 'portrait', margins: { top: 40, right: 40, bottom: 40, left: 40 } },
  pageHeader: [],
  pageFooter: [],
  body: [{ kind: 'paragraph', runs: [{ text: 'The tenant rents the flat.' }] }],
}

const LONGEST_PLACES = [
  place('landlord-signs', 'landlord', 'signature', 1, 0, 0, 180, 36),
  place('tenant-signs', 'tenant', 'signature', 1, 415.28, 805.89, 180, 36),
  place('tenant-dates', 'tenant', 'date', 2, 0, 805.89, 595.28, 36),
]
const PDF = boundPdf(BARE, LONGEST_PLACES, DOCUMENT)

/** A lease of a signature and a date for each of two roles, every text the host gives at its longest, every order at its ends, and the boxes at the page's corners. */
const LONGEST: EnvelopeCreatePayloadInput = {
  render: {
    pdf: PDF,
    places: LONGEST_PLACES,
    digest: `sha256:${createHash('sha256').update(PDF).digest('hex')}`,
  },
  document: DOCUMENT,
  signers: {
    landlord: { name: 'n'.repeat(MAX_PAYLOAD_NAME), email: `${'a'.repeat(MAX_PAYLOAD_EMAIL - 12)}@lease.local`, signingOrder: 0 },
    tenant: { name: 'Ben Mieter', email: 'ben@tenant.example', signingOrder: MAX_PAYLOAD_SIGNING_ORDER },
  },
  title: 't'.repeat(MAX_PAYLOAD_TITLE),
  signingOrder: 'SEQUENTIAL',
  distribution: 'NONE',
  subject: 's'.repeat(MAX_PAYLOAD_SUBJECT),
  message: 'm'.repeat(MAX_PAYLOAD_MESSAGE),
}

describe('the payload, held to the facts read of the service', () => {
  // A property the service does not take, of a type it does not take, or
  // past a bound it states is refused there, after the host has posted
  // the file: here it fails before anything is sent. Every fact is
  // reached, so a fact the writer stopped writing is found too.
  test('writes every property it writes as a fact names it, and reaches every fact', () => {
    for (const input of [LONGEST, { ...LONGEST, signingOrder: 'PARALLEL', distribution: 'EMAIL' } as const]) {
      const reached = new Set<string>()
      expect(problems(JSON.parse(envelopeCreatePayload(input).payload), '', reached)).toEqual([])
      expect([...reached].sort()).toEqual(Object.keys(FACTS).sort())
    }
  })

  // A bound the writer refuses past that is not the one read refuses what
  // the service takes, or writes what it refuses.
  test('refuses past the very bounds the facts state, and orders and distributes by their very values', () => {
    expect([MAX_PAYLOAD_TITLE, MAX_PAYLOAD_NAME, MAX_PAYLOAD_EMAIL, MAX_PAYLOAD_SUBJECT, MAX_PAYLOAD_MESSAGE]).toEqual([
      FACTS['title']?.maxLength,
      FACTS['recipients[].name']?.maxLength,
      FACTS['recipients[].email']?.maxLength,
      FACTS['meta.subject']?.maxLength,
      FACTS['meta.message']?.maxLength,
    ])
    expect(SIGNING_ORDERS).toEqual(FACTS['meta.signingOrder']?.values)
    expect(DISTRIBUTION_METHODS).toEqual(FACTS['meta.distributionMethod']?.values)
  })

  // The facts are only as good as their reading: each names where it was
  // read, the file it was read in is named by its digest, and no fact
  // names an address the record does not.
  test('names where each fact was read', () => {
    expect(READ).toEqual({ info: 'Documenso v2 API', version: '1.0.0', openapi: '3.0.3', sha256: expect.stringMatching(/^d8341907[0-9a-f]{50}cd88e7$/) })
    for (const { at } of Object.values(FACTS)) expect(at.split(' and ').every((address) => [OPENAPI, DOCUMENTS, FIELDS].includes(address))).toBe(true)
  })

  // A checker that finds nothing finds nothing wrong either: each wrong
  // shape is found, at its path.
  test('finds a payload of a wrong shape, at its path', () => {
    const payload = JSON.parse(envelopeCreatePayload(LONGEST).payload) as Record<string, unknown> & { recipients: Record<string, unknown>[] }
    const recipient = payload.recipients[0] as Record<string, unknown> & { fields: Record<string, unknown>[] }
    const wrong: readonly (readonly [string, object])[] = [
      ['title: is longer than 255', { ...payload, title: 't'.repeat(256) }],
      ['recipients[].role: SIGNERS is none of CC, SIGNER, VIEWER, APPROVER, ASSISTANT', { ...payload, recipients: [{ ...recipient, role: 'SIGNERS' }] }],
      [
        'recipients[].fields[].positionX: is over 100',
        { ...payload, recipients: [{ ...recipient, fields: [{ ...recipient.fields[0], positionX: 100.0001 }] }] },
      ],
      ['recipients[].fields[].page: is under 1', { ...payload, recipients: [{ ...recipient, fields: [{ ...recipient.fields[0], page: 0 }] }] }],
      [
        'recipients[].fields[].fieldMeta: no fact names it',
        { ...payload, recipients: [{ ...recipient, fields: [{ ...recipient.fields[0], fieldMeta: {} }] }] },
      ],
      ['recipients[].signingOrder: is no integer', { ...payload, recipients: [{ ...recipient, signingOrder: 1.5 }] }],
      ['type: is required and missing', { title: 'Lease' }],
    ]
    for (const [found, shape] of wrong) expect(problems(shape, '', new Set())).toContain(found)
  })
})

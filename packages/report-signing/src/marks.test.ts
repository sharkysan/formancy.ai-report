import { createHash } from 'node:crypto'
import { describe, expect, test, vi } from 'vitest'
import { envelopeCreatePayload, envelopeDefinition, SigningRefusal } from './index.js'
import type { ReportedPlace } from './index.js'

/**
 * A mark report-spec adds after these writers were built (0072, 0091).
 * Each writer maps a mark to what it writes by a table typed by every mark
 * report-spec has, so a new mark fails to compile here; this suite holds
 * the run-time half, in a report-spec whose SIGNING_MARKS has a third
 * mark the tables lack, as a writer built against one release and run
 * against the next would meet it.
 */
vi.mock('@formancy/report-spec', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@formancy/report-spec')>()),
  SIGNING_MARKS: ['signature', 'date', 'initials'],
}))

const PDF = new TextEncoder().encode('%PDF-1.7\n% a lease\n%%EOF\n')

describe('a mark the writer has no tab for', () => {
  // A mark checked against report-spec's list and then sorted by "a
  // signature, or else a date" turns a third mark into a Date Signed tab:
  // the service would print a date where the report asks for initials,
  // and nothing would have refused it.
  test('is refused as an invalid place, even where report-spec holds it', () => {
    const initials = {
      id: 'tenant-initials',
      signer: 'tenant',
      mark: 'initials',
      page: 1,
      pageWidth: 595.28,
      pageHeight: 841.89,
      box: { left: 56, top: 700, width: 36, height: 18 },
    } as unknown as ReportedPlace
    let caught: unknown
    try {
      envelopeDefinition({
        render: { pdf: PDF, places: [initials], digest: `sha256:${createHash('sha256').update(PDF).digest('hex')}` },
        signers: { tenant: { name: 'Ben Mieter', email: 'ben@tenant.example', routingOrder: '1' } },
        documentName: 'Lease.pdf',
        emailSubject: 'Please sign the lease',
        status: 'created',
      })
    } catch (error) {
      caught = error
    }
    expect(caught).toBeInstanceOf(SigningRefusal)
    expect((caught as SigningRefusal).code).toBe('invalid-place')
    expect((caught as SigningRefusal).message).toContain('tenant')
  })
})

describe('a mark the payload writer has no field for', () => {
  // A mark checked against report-spec's list and then written as "a
  // signature, or else a date" gives the signer a date field where the
  // report asks for initials.
  test('is refused as an invalid place, even where report-spec holds it', () => {
    const initials = {
      id: 'tenant-initials',
      signer: 'tenant',
      mark: 'initials',
      page: 1,
      pageWidth: 595.28,
      pageHeight: 841.89,
      box: { left: 56, top: 700, width: 36, height: 18 },
    } as unknown as ReportedPlace
    let caught: unknown
    try {
      envelopeCreatePayload({
        render: { pdf: PDF, places: [initials], digest: `sha256:${createHash('sha256').update(PDF).digest('hex')}` },
        document: {
          info: { title: 'Lease', creationDate: '2026-12-12T08:00:00.000Z' },
          page: { size: 'A4', orientation: 'portrait', margins: { top: 40, right: 40, bottom: 40, left: 40 } },
          pageHeader: [],
          pageFooter: [],
          body: [],
        },
        signers: { tenant: { name: 'Ben Mieter', email: 'ben@tenant.example', signingOrder: 1 } },
        title: 'Lease',
        signingOrder: 'PARALLEL',
        distribution: 'NONE',
      })
    } catch (error) {
      caught = error
    }
    expect(caught).toBeInstanceOf(SigningRefusal)
    expect((caught as SigningRefusal).code).toBe('invalid-place')
    expect((caught as SigningRefusal).message).toContain('tenant')
  })
})

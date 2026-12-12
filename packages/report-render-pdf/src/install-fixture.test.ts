import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { FLAT_HANDOVER, HANDOVER_IMAGES, LOGO, QUOTATION } from '@formancy/report-corpus'
import { expect, test } from 'vitest'

/**
 * The install gate's consumer renders a copy of the quotation starter,
 * because the corpus it comes from is never published
 * (`scripts/install-fixture/quotation.ts`), and of the flat handover
 * starter, whose envelope payload it writes (`handover.ts`, 0091). A copy
 * is a second place for one fact; this holds each to its starter, so that
 * the README's example runs on the report the README's picture shows, and
 * the payload is written of the report 0073 finished.
 */

const fixture = (file: string): string => path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'scripts', 'install-fixture', file)
const copy = fixture('quotation.ts')

// A starter that changed without its copy would leave the install gate
// rendering a report nobody maintains any more. The copy carries the
// firm's mark too (0032), the bytes the host approved and the digest the
// report declares them by: a mark copied wrong would print, from the packed
// packages, a drawing nobody reviewed, or be refused as missing.
test("the install gate's quotation is the quotation starter, with its mark", async () => {
  const { quotation, quotationData, logo } = (await import(pathToFileURL(copy).href)) as {
    quotation: unknown
    quotationData: unknown
    logo: { digest: unknown; bytes: unknown } | undefined
  }
  expect(quotation).toEqual(QUOTATION.report)
  expect(quotationData).toEqual(QUOTATION.data)
  expect(logo === undefined ? undefined : { digest: logo.digest, bytes: [...(logo.bytes as Uint8Array)] }).toEqual({
    digest: LOGO.digest,
    bytes: [...LOGO.bytes],
  })
})

// A starter that changed without its copy would leave the install gate
// writing the payload of a report nobody maintains any more, its places
// where the starter no longer puts them; a picture copied wrong would be
// refused as missing, or print what nobody reviewed.
test("the install gate's handover is the flat handover starter, with its pictures", async () => {
  const { handover, handoverData, handoverImages } = (await import(pathToFileURL(fixture('handover.ts')).href)) as {
    handover: unknown
    handoverData: unknown
    handoverImages: readonly { asset: string; digest: string; mediaType: string; bytes: Uint8Array }[]
  }
  expect(handover).toEqual(FLAT_HANDOVER.report)
  expect(handoverData).toEqual(FLAT_HANDOVER.data)
  const plain = (images: readonly { asset: string; digest: string; mediaType: string; bytes: Uint8Array }[]) =>
    images.map(({ asset, digest, mediaType, bytes }) => ({ asset, digest, mediaType, bytes: [...bytes] }))
  expect(plain(handoverImages)).toEqual(plain(HANDOVER_IMAGES))
})

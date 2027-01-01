import { describe, expect, test } from 'vitest'
import { DOCUMENT_MARK, documentBinding, holdsBinding, PLACES_MARK, placesBinding, withBinding } from './binding.js'
import { utf8 } from './svg-test-support.js'

const place = {
  id: 'tenant-signs',
  signer: 'tenant',
  mark: 'signature',
  page: 1,
  pageWidth: 595.28,
  pageHeight: 841.89,
  box: { left: 40, top: 700, width: 180, height: 36 },
}

describe('a binding of places or of a document', () => {
  test('is the same for the same places, and another when a box moves', () => {
    expect(placesBinding([place])).toBe(placesBinding([{ ...place, box: { ...place.box } }]))
    expect(placesBinding([place])).not.toBe(placesBinding([{ ...place, box: { ...place.box, top: 701 } }]))
  })

  test('is the same for a document whose keys were written in another order, and another when a word changes', () => {
    expect(documentBinding({ title: 'Lease', n: 1 })).toBe(documentBinding({ n: 1, title: 'Lease' }))
    expect(documentBinding({ title: 'Lease' })).not.toBe(documentBinding({ title: 'Deed' }))
  })

  test('is found in bytes it was written into, and not in the bytes before', () => {
    const pdf = utf8('%PDF-1.7\n%%EOF\n')
    const binding = placesBinding([place])
    expect(holdsBinding(pdf, PLACES_MARK, binding)).toBe(false)
    expect(holdsBinding(withBinding(pdf, PLACES_MARK, binding), PLACES_MARK, binding)).toBe(true)
    expect(holdsBinding(withBinding(pdf, DOCUMENT_MARK, documentBinding({ title: 'Lease' })), DOCUMENT_MARK, documentBinding({ title: 'Lease' }))).toBe(true)
  })
})

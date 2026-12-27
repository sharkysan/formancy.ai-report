import { componentAt, emptyReport, mmToPt } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { imageSteps } from './image-size.js'
import { chosen, png, recordingStore } from './image-test-support.js'
import { editorOver } from './test-support.js'
import { editorText } from './text.js'

/** An image exchanged where it stands, and made larger or smaller by a step (0135). */

const t = editorText('en')
const DIGEST = `sha256:${'a'.repeat(64)}`

function withImages(width: number, height: number, ...ids: readonly string[]): ReportDefinition {
  const report = emptyReport('letter', 'Letter', 'en')
  const image = (id: string) => ({
    id,
    kind: 'image' as const,
    source: { kind: 'asset' as const, asset: 'mark' },
    width: mmToPt(width),
    height: mmToPt(height),
    fit: 'contain' as const,
  })
  return { ...report, assets: [{ id: 'mark', mediaType: 'image/png', digest: DIGEST }], regions: { ...report.regions, reportHeader: ids.map(image) } }
}

/** `report` with what its report header holds in a column `width` millimetres wide. */
const inColumn = (width: number, report: ReportDefinition): ReportDefinition => ({
  ...report,
  regions: {
    ...report.regions,
    reportHeader: [
      {
        id: 'head',
        kind: 'columns',
        columns: [
          { width: mmToPt(width), components: report.regions.reportHeader },
          { width: 'fill', components: [] },
        ],
      },
    ],
  },
})

const sizeOf = (report: ReportDefinition, id: string): unknown => {
  const component = componentAt(report, id)?.component
  return component?.kind === 'image' ? [component.width, component.height] : undefined
}
const sourceOf = (report: ReportDefinition, id: string): unknown => {
  const component = componentAt(report, id)?.component
  return component?.kind === 'image' && component.source.kind === 'asset' ? component.source.asset : undefined
}

describe('an image stepped', () => {
  // Width and height set one after the other are two undo steps, and a
  // logo squeezed between them.
  test('keeps its proportions, in one undo step', () => {
    const { editor, session } = editorOver(withImages(20, 10, 'logo'))
    const before = session.document()
    expect(editor.dispatch({ type: 'resizeImage', id: 'logo', larger: true }).ok).toBe(true)
    expect(sizeOf(session.document(), 'logo')).toEqual([mmToPt(25), mmToPt(12.5)])
    expect(editor.dispatch({ type: 'undo' }).ok).toBe(true)
    expect(session.document()).toEqual(before)
  })

  test('is offered no step the page has no room for, nor one to a dot, and refuses it in words', () => {
    expect(imageSteps(withImages(160, 40, 'logo'), 'logo')).toEqual({ larger: false, smaller: true })
    expect(imageSteps(withImages(6, 6, 'logo'), 'logo')).toEqual({ larger: true, smaller: false })
    const { editor } = editorOver(withImages(160, 40, 'logo'))
    expect(editor.dispatch({ type: 'resizeImage', id: 'logo', larger: true })).toMatchObject({ ok: false, message: t('image.largest') })
    expect(editor.dispatch({ type: 'resizeImage', id: 'nobody', larger: true }).ok).toBe(false)
  })
})

describe('an image exchanged', () => {
  // Added and then inserted, as the editor said to, a new logo stood beside
  // the old one.
  test('draws the new one where the old stood, and the report holds the old no more, in one undo step', async () => {
    const { editor, session } = editorOver(withImages(20, 10, 'logo'), { images: recordingStore() })
    const before = session.document()
    expect((await editor.addImage(chosen('new.png', png(2, 1)), 'logo')).ok).toBe(true)
    expect(sourceOf(session.document(), 'logo')).toBe('new')
    expect(session.document().assets.map(({ id }) => id)).toEqual(['new'])
    expect(sizeOf(session.document(), 'logo')).toEqual(sizeOf(before, 'logo'))
    expect(editor.state().status.text).toMatch(/exchanged\.$/)
    expect(editor.dispatch({ type: 'undo' }).ok).toBe(true)
    expect(session.document()).toEqual(before)
  })

  // A wide wordmark kept the square its old mark stood in: a line in the
  // middle of it, and "Larger" grew the white around it over a second page.
  test('stands in a box of its own proportions, as large to the eye as the old one', async () => {
    const { editor, session } = editorOver(withImages(20, 20, 'logo'), { images: recordingStore() })
    await editor.addImage(chosen('wide.png', png(4, 1)), 'logo')
    expect(sizeOf(session.document(), 'logo')).toEqual([mmToPt(40), mmToPt(10)])
    await editor.addImage(chosen('tall.png', png(1, 4)), 'logo')
    expect(sizeOf(session.document(), 'logo')).toEqual([mmToPt(10), mmToPt(40)])
  })

  // The renderer refuses a picture wider than its column, and the page was gone.
  test('is never wider than the column it stands in, exchanged or stepped', async () => {
    const { editor, session } = editorOver(inColumn(30, withImages(28, 28, 'logo')), { images: recordingStore() })
    await editor.addImage(chosen('wide.png', png(4, 1)), 'logo')
    expect(sizeOf(session.document(), 'logo')).toEqual([mmToPt(30), mmToPt(7.5)])
    expect(imageSteps(session.document(), 'logo')).toEqual({ larger: false, smaller: true })
  })

  test('leaves the old one where another image draws it', async () => {
    const { editor, session } = editorOver(withImages(20, 10, 'logo', 'again'), { images: recordingStore() })
    await editor.addImage(chosen('new.png', png(2, 1)), 'logo')
    expect([sourceOf(session.document(), 'logo'), sourceOf(session.document(), 'again')]).toEqual(['new', 'mark'])
    expect(
      session
        .document()
        .assets.map(({ id }) => id)
        .toSorted(),
    ).toEqual(['mark', 'new'])
  })

  test('takes one the report holds already without declaring it again', async () => {
    const { editor, session } = editorOver(withImages(20, 10, 'logo', 'again'), { images: recordingStore() })
    await editor.addImage(chosen('new.png', png(2, 1)), 'logo')
    await editor.addImage(chosen('renamed.png', png(2, 1)), 'again')
    expect(sourceOf(session.document(), 'again')).toBe('new')
    expect(session.document().assets.map(({ id }) => id)).toEqual(['new'])
  })

  test('changes nothing where the file is no picture', async () => {
    const { editor, session } = editorOver(withImages(20, 10, 'logo'), { images: recordingStore() })
    const before = session.document()
    expect((await editor.addImage(chosen('letter.docx', new Uint8Array([1, 2, 3])), 'logo')).ok).toBe(false)
    expect(session.document()).toBe(before)
  })
})

import { STARTER_CUSTOMERS, STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { studioImages } from '../images/image-store.js'
import { decodeStarters, encodeStarters } from '../starters/codec.js'
import { studioStarters } from '../starters/starters.js'
import { violations } from '../test-accessible.js'
import { createWorkspace } from '../workspace.js'
import type { Workspace } from '../workspace.js'
import type { PreviewOutcome, PreviewRequest } from './pipeline.js'
import { PreviewPane } from './preview-pane.js'

/**
 * The Studio's sample customers (0119): what the builder says each reads of
 * a text, and whose page the Preview prints. The preview is the real
 * pipeline, watched on its way through; PDF.js is stood in for, as in the
 * Studio's own suite, since jsdom has no canvas for it.
 */

const seen = vi.hoisted(() => ({ headers: [] as Readonly<Record<string, unknown>>[] }))

vi.mock('./pipeline.js', async (importOriginal) => {
  const pipeline = await importOriginal<typeof import('./pipeline.js')>()
  return {
    ...pipeline,
    preview: (request: PreviewRequest, signal: AbortSignal): Promise<PreviewOutcome> => {
      seen.headers.push(request.starter.data.header ?? {})
      return pipeline.preview(request, signal)
    },
  }
})
vi.mock('./pdf-document.js', () => ({
  loadPdf: () => ({
    promise: Promise.resolve({
      pageCount: 1,
      pageSize: () => Promise.resolve({ width: 595.28, height: 841.89 }),
      drawPage: () => ({ done: Promise.resolve(), cancel: () => undefined }),
    }),
    destroy: () => undefined,
  }),
}))

const encoded = encodeStarters(
  STARTERS.map((starter) => ({ ...starter, customers: STARTER_CUSTOMERS[starter.id] ?? [] })),
  STARTER_IMAGES,
)
const { starters, images } = decodeStarters(encoded)
const kept = studioImages(images)
let workspace: Workspace | undefined

beforeAll(() => {
  URL.createObjectURL = () => 'blob:customers-test'
  URL.revokeObjectURL = () => undefined
})
afterEach(() => {
  cleanup()
  workspace?.dispose()
  seen.headers.length = 0
})

function opened(id: string) {
  workspace = createWorkspace(studioStarters(starters), { images: kept.store, assets: kept.resolve })
  return workspace.open(id)
}

describe('the sample customers', () => {
  // What stands under the sentence is what the page beside it prints: read
  // of other data than the Preview's, it would promise a letter nobody gets.
  test('read the text selected as their page prints it', () => {
    const { editor } = opened('flat-handover')
    editor.dispatch({ type: 'select', id: 'flat' })
    expect(editor.state().properties.samples).toMatchObject({
      unread: null,
      lines: [
        { name: 'Jonas Brändli', kind: 'printed', text: 'Beispielweg 14, 3000 Bern, 2. Obergeschoss links' },
        { name: 'Mia Frei', kind: 'replaced', text: 'Dorfplatz 1, 3123 Belp' },
        { name: 'Elisabeth von Wattenwyl-Zurbriggen', kind: 'printed', text: 'Beispielweg 14, 3000 Bern, Dachgeschoss rechts' },
      ],
    })
  })

  // Every starter gives its three a reading: one that refuses its own data
  // would say of every text that it cannot be read.
  test.each(starters.map(({ id }) => id))('can be read in %s', (id) => {
    const { editor } = opened(id)
    const text = editor.state().canvas.boxes.find((box) => box.kind === 'text')
    editor.dispatch({ type: 'select', id: text?.id ?? null })
    const { unread, lines } = editor.state().properties.samples ?? {}
    expect(unread).toBeNull()
    expect(lines?.filter(({ kind }) => kind === 'unread')).toEqual([])
  })

  test('are a choice of whose page the Preview prints, said by name, at once', async () => {
    const over = opened('flat-handover')
    render(<PreviewPane id="preview" place="beside" opened={over} images={kept.resolve} select={() => undefined} />)
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Preview: up to date.'))
    const choice = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Example' })
    expect([...choice.options].map(({ text }) => text)).toEqual(['Jonas Brändli', 'Mia Frei', 'Elisabeth von Wattenwyl-Zurbriggen'])
    expect(await violations()).toEqual([])
    await userEvent.setup().selectOptions(choice, 'Mia Frei')
    await waitFor(() => expect(seen.headers.map((header) => header['tenantName'])).toEqual(['Jonas Brändli', 'Mia Frei']))
    expect(seen.headers[1]?.['floor']).toBeNull()
  })

  // A report that reads no data has nobody to choose.
  test('are no choice where a starter has none', async () => {
    const over = opened('blank')
    render(<PreviewPane id="preview" place="beside" opened={over} images={kept.resolve} select={() => undefined} />)
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Preview: up to date.'))
    expect(screen.queryByRole('combobox', { name: 'Example' })).toBeNull()
  })
})

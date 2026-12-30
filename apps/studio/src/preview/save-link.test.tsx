import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { SaveLink } from './save-link.js'

/**
 * A download that waits for the print on its way. What a browser saves is
 * what the link names as its press goes on, so each press that did is kept
 * here with that address; jsdom saves nothing itself.
 */
const saved: string[] = []

const keep = (event: Event): void => {
  const link = (event.target as Element).closest('a')
  if (link === null || event.defaultPrevented) return
  event.preventDefault()
  saved.push(`${link.download} ${link.getAttribute('href') ?? ''}`)
}

beforeEach(() => {
  saved.length = 0
  // After React's own listener, which stands on the root inside it.
  document.addEventListener('click', keep)
})

afterEach(() => {
  document.removeEventListener('click', keep)
  cleanup()
  vi.restoreAllMocks()
})

const link = (href: string, printing: boolean, stopped = false) => (
  <SaveLink className="tool" href={href} file="invoice.pdf" printing={printing} stopped={stopped}>
    Download PDF
  </SaveLink>
)
const press = () => userEvent.click(screen.getByRole('link', { name: 'Download PDF' }))

describe('SaveLink', () => {
  // The print on the paper is the report's: nothing stands between the press and the file.
  test('saves at once what is printed', async () => {
    render(link('blob:one', false))
    await press()
    await waitFor(() => expect(saved).toEqual(['invoice.pdf blob:one']))
  })

  // Whoever writes a word and presses at once has it taken by that press, and the link still names the print before it: an
  // invoice went out with its old terms, and nothing said so.
  test('waits for the print on its way, and saves that one, once', async () => {
    const { rerender } = render(link('blob:one', true))
    await press()
    await press()
    await waitFor(() => expect(screen.getByRole('link', { name: 'Download PDF' }).getAttribute('aria-busy')).toBe('true'))
    expect(saved).toEqual([])
    rerender(link('blob:two', false))
    expect(saved).toEqual(['invoice.pdf blob:two'])
    expect(screen.getByRole('link', { name: 'Download PDF' }).hasAttribute('aria-busy')).toBe(false)
    rerender(link('blob:three', true))
    rerender(link('blob:three', false))
    expect(saved).toEqual(['invoice.pdf blob:two'])
  })

  // The press comes before the page has drawn that the word it took is being printed: decided at once, the old file was saved.
  test('asks only once what the press took is drawn', async () => {
    const { rerender } = render(link('blob:one', false))
    fireEvent.click(screen.getByRole('link', { name: 'Download PDF' }))
    rerender(link('blob:one', true))
    await waitFor(() => expect(screen.getByRole('link', { name: 'Download PDF' }).getAttribute('aria-busy')).toBe('true'))
    expect(saved).toEqual([])
    rerender(link('blob:two', false))
    expect(saved).toEqual(['invoice.pdf blob:two'])
  })

  // A page that cannot be printed gives no file: kept, the wish would save one nobody asks for any more, once a later edit prints.
  test('forgets the press where the print came to nothing', async () => {
    const { rerender } = render(link('blob:one', true))
    await press()
    await waitFor(() => expect(screen.getByRole('link', { name: 'Download PDF' }).getAttribute('aria-busy')).toBe('true'))
    rerender(link('blob:one', true, true))
    expect(screen.getByRole('link', { name: 'Download PDF' }).hasAttribute('aria-busy')).toBe(false)
    rerender(link('blob:two', false))
    await act(async () => Promise.resolve())
    expect(saved).toEqual([])
  })
})

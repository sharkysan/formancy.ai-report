import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { MARK, MARK_ICON, NO_ICON, withMark } from './mark.js'
import { Mark } from './wordmark.js'

/**
 * formancy's mark in the bars and the tabs of Report's three apps (0144).
 * The bar's picture is hidden from the accessibility tree, since the name
 * stands beside it, so what it draws is read from the DOM. That each of the
 * product's pages has both is the pages' own suite's.
 */
const apps = join(process.cwd(), '..')

afterEach(cleanup)

/** The shapes an SVG draws, each as the attributes that place and fill it. */
const drawn = (svg: Element): string[] =>
  [...svg.querySelectorAll('rect')].map((shape) =>
    ['x', 'y', 'width', 'height', 'rx', 'fill'].map((name) => `${name}=${shape.getAttribute(name) ?? '0'}`).join(' '),
  )

/** formancy.ai's apps/site/public/favicon.svg at v0.21.0, read on 30 December 2026: what its own test holds each of its copies to. */
const OFFICIAL = [
  'x=0 y=0 width=64 height=64 rx=18 fill=#10141c',
  'x=14 y=14 width=12 height=36 rx=6 fill=#8b7bff',
  'x=30 y=14 width=20 height=12 rx=6 fill=#3fe0d5',
  'x=30 y=30 width=14 height=12 rx=6 fill=#3fe0d5',
]

describe('formancy’s mark', () => {
  // formancy.ai had four marks before a test held them to one: another violet, a mint, an old touch icon (its 0144).
  test('is the one the site has, in the bar and in the tab', () => {
    const { container } = render(<Mark />)
    const bar = container.querySelector('svg')
    expect(bar?.getAttribute('viewBox')).toBe('0 0 64 64')
    expect(drawn(container)).toEqual(OFFICIAL)
    const icon = new DOMParser().parseFromString(decodeURIComponent(MARK_ICON.slice('data:image/svg+xml,'.length)), 'image/svg+xml').documentElement
    expect(icon.getAttribute('viewBox')).toBe(MARK.viewBox)
    expect(drawn(icon)).toEqual(OFFICIAL)
  })

  // Read out, the bar would say "formancy" twice, and an unnamed picture is a fault axe finds.
  test('is read out by nothing', () => {
    const { container } = render(<Mark />)
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })

  // A page added without the line would be built with no icon, and every load of it asks for /favicon.ico, a 404.
  test('is written into every page the Studio and the demo are built from', () => {
    const pages = ['studio', 'demo'].flatMap((app) =>
      readdirSync(join(apps, app), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name === 'index.html' && !/[\\/](dist|node_modules)([\\/]|$)/.test(entry.parentPath))
        .map((entry) => join(entry.parentPath, entry.name)),
    )
    // A guard on the guard: the Studio's one, and the demo's of each language and of the German firm.
    expect(pages.map((page) => relative(apps, page).replaceAll('\\', '/')).sort()).toEqual([
      'demo/deutschland/index.html',
      'demo/en/index.html',
      'demo/fr/index.html',
      'demo/index.html',
      'demo/it/index.html',
      'studio/index.html',
    ])
    for (const page of pages) {
      const written = new DOMParser().parseFromString(withMark(readFileSync(page, 'utf8'), page), 'text/html')
      expect([...written.querySelectorAll('link[rel="icon"]')].map((link) => link.getAttribute('href'))).toEqual([MARK_ICON])
    }
    expect(() => withMark('<html></html>', 'a.html')).toThrow(`a.html says ${NO_ICON} not once`)
    expect(() => withMark(NO_ICON + NO_ICON, 'a.html')).toThrow('not once')
  })
})

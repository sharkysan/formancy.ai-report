/**
 * formancy's mark: a stem for the browser and two arms for the server, on
 * the dark ground it has everywhere (formancy.ai 0144). It is
 * `apps/site/public/favicon.svg` of formancy.ai at v0.21.0, shape for shape
 * and colour for colour. No package carries it, so it is held here, once,
 * and the bar of the Studio, of the product's pages and of the firm's demo
 * and the icon in each one's tab are made from it (0144).
 */
export const MARK = Object.freeze({
  viewBox: '0 0 64 64',
  shapes: [
    { x: 0, y: 0, width: 64, height: 64, rx: 18, fill: '#10141c' },
    { x: 14, y: 14, width: 12, height: 36, rx: 6, fill: '#8b7bff' },
    { x: 30, y: 14, width: 20, height: 12, rx: 6, fill: '#3fe0d5' },
    { x: 30, y: 30, width: 14, height: 12, rx: 6, fill: '#3fe0d5' },
  ],
} as const)

/** The mark as a tab's icon, in the page's own address: no page asks for a file, nor another site for anything. */
export const MARK_ICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MARK.viewBox}">${MARK.shapes
    .map(
      (shape) =>
        `<rect ${Object.entries(shape)
          .map(([name, value]) => `${name}="${String(value)}"`)
          .join(' ')}/>`,
    )
    .join('')}</svg>`,
)}`

/** What a page's own HTML says where the build writes the icon. */
export const NO_ICON = '<link rel="icon" href="data:," />'

/** A page's HTML with the mark for its icon. A page that says no icon is refused, not built without one. */
export function withMark(html: string, page: string): string {
  if (html.split(NO_ICON).length !== 2) throw new Error(`${page} says ${NO_ICON} not once: the build writes the mark there (apps/studio/src/mark.ts)`)
  return html.replace(NO_ICON, () => `<link rel="icon" type="image/svg+xml" href="${MARK_ICON}" />`)
}

/** Vite's step that writes it into each page an app builds or serves. */
export const markIcon = () => ({
  name: 'formancy-mark',
  transformIndexHtml: { order: 'pre' as const, handler: (html: string, { path }: { readonly path: string }): string => withMark(html, path) },
})

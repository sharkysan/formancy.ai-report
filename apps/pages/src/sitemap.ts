/**
 * sitemap.xml: every page, each with its translations as alternates, as
 * Google reads hreflang from a sitemap. The root sitemap index on
 * formancy.ai points to /report/sitemap.xml.
 */
import { DEFAULT_LANGUAGE, LANGUAGES } from './languages.js'
import { demoIn, GERMAN_DEMO } from './links.js'

/** The demos ship next to the static pages. Germany has a separate ZUGFeRD example. */
export function demoEntries(site: string): SitemapEntry[] {
  const urls = [...LANGUAGES.map((language) => [language, site + demoIn(language)] as const), ['de-DE', site + GERMAN_DEMO] as const]
  const alternates = [...urls, ['x-default', site + demoIn(DEFAULT_LANGUAGE)] as const]
  return urls.map(([, url]) => ({ url, alternates }))
}

/** A page as the sitemap lists it: its address, and its alternates by hreflang. */
export interface SitemapEntry {
  readonly url: string
  readonly alternates: readonly (readonly [string, string])[]
}

const escape = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

export function sitemap(entries: readonly SitemapEntry[]): string {
  const urls = entries.map(({ url, alternates }) =>
    [
      '  <url>',
      `    <loc>${escape(url)}</loc>`,
      ...alternates.map(([language, href]) => `    <xhtml:link rel="alternate" hreflang="${escape(language)}" href="${escape(href)}"/>`),
      '  </url>',
    ].join('\n'),
  )
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}

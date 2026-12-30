/**
 * A page's whole document: the head a search engine and a shared link
 * read -- title, description, canonical address, every translation as an
 * alternate with English as the default, Open Graph, X's card, JSON-LD --
 * and the shell with the page's body in it. Static HTML: the only script
 * is the JSON-LD, which no browser runs, so a reader without JavaScript
 * reads it all (0021). Its one stylesheet is the site's own, and so are the
 * faces it names: the page asks no other site for anything (0023).
 */
import type { ReactElement } from 'react'
import { LANGUAGE, LANGUAGES } from './languages.js'
import type { PageContext } from './pages.js'
import { MARK_ICON } from '../../studio/src/mark.js'
import { picturePath, STYLESHEET } from './pages.js'
import { Shell } from './shell.js'
import { scriptJson, structuredData } from './structured-data.js'

export function Document({ page, alternates }: { readonly page: PageContext; readonly alternates: readonly (readonly [string, string])[] }): ReactElement {
  const meta = page.group.meta[page.language]
  const named = typeof page.group.image === 'string' ? page.group.image : page.group.image?.[page.language]
  const image = named === undefined ? undefined : page.inputs.pictures.find((picture) => picture.name === named)
  if (named !== undefined && image === undefined) throw new Error(`${page.group.id}'s picture ${named} is not among the site's pictures`)
  const { Body } = page.group
  return (
    <html lang={page.language} dir="ltr">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content={page.inputs.ground} />
        <title>{meta.title}</title>
        <meta name="description" content={meta.description} />
        <link rel="canonical" href={page.url} />
        {alternates.map(([language, href]) => (
          <link key={language} rel="alternate" hrefLang={language} href={href} />
        ))}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Formancy Report" />
        <meta property="og:title" content={meta.title} />
        <meta property="og:description" content={meta.description} />
        <meta property="og:url" content={page.url} />
        <meta property="og:locale" content={LANGUAGE[page.language].og} />
        {LANGUAGES.filter((language) => language !== page.language).map((language) => (
          <meta key={language} property="og:locale:alternate" content={LANGUAGE[language].og} />
        ))}
        {image === undefined ? null : (
          <>
            <meta property="og:image" content={`${page.inputs.site}${picturePath(image.name)}`} />
            <meta property="og:image:width" content={String(image.width)} />
            <meta property="og:image:height" content={String(image.height)} />
          </>
        )}
        {/* X's card, with a large picture where the page has one; its title, description and picture it reads from Open Graph. */}
        <meta name="twitter:card" content={image === undefined ? 'summary' : 'summary_large_image'} />
        {/* The mark, in the page's own address: a page that names no icon has the browser ask for one, and every load is a 404. */}
        <link rel="icon" type="image/svg+xml" href={MARK_ICON} />
        <link rel="stylesheet" href={page.href(STYLESHEET)} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: scriptJson(structuredData(page)) }} />
      </head>
      <body>
        <Shell page={page}>
          <Body page={page} />
        </Shell>
      </body>
    </html>
  )
}

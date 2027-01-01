/**
 * One text in a font of its own (0152): the page stays as it is, and a text
 * that names no font follows the page. The family is a further token of
 * the format, `face-1` to `face-8`, mapped to the faces the host hands over,
 * so that two texts may share one file and the page's `sans` stays the
 * page's.
 */
import { addAsset, mapFont, nextAssetId, removeAsset } from '@formancy/report-core'
import type { Command } from '@formancy/report-core'
import { BLOCK_FONT_TOKENS, componentAt, FONT_FACE_KEYS, isFontMediaType } from '@formancy/report-spec'
import type { BlockFontToken, FontFaceKey, ReportDefinition } from '@formancy/report-spec'
import type { EditorOutcome } from './model-actions.js'
import { dressed, lookOf } from './page-look.js'
import { pageFaces } from './page-letters.js'
import type { PageFaces } from './page-letters.js'
import { inTurn, START } from './page-whites.js'
import type { PartLent } from './part-actions.js'
import type { EditorWords } from './words.js'

/** What a text's family is: the page's, or faces of its own. */
export type BlockFont = { readonly of: 'page' } | { readonly of: 'faces'; readonly faces: PageFaces }

const digestOf = (report: ReportDefinition, id: string): string => report.assets.find((asset) => asset.id === id)?.digest ?? ''

/** The faces `token` prints in, or null where the report maps it not. */
function facesOf(report: ReportDefinition, token: BlockFontToken): PageFaces | null {
  const mapped = report.fonts?.[token]
  if (mapped === undefined) return null
  const normal = digestOf(report, mapped.normal)
  const of = (id: string | undefined): string => (id === undefined ? normal : digestOf(report, id))
  return { normal, bold: of(mapped.bold), italic: of(mapped.italic), boldItalic: of(mapped.boldItalic) }
}

const sameFaces = (one: PageFaces, other: PageFaces): boolean => FONT_FACE_KEYS.every((key) => one[key] === other[key])

const mapped = ({ fonts }: ReportDefinition): ReadonlySet<string> =>
  new Set(Object.values(fonts ?? {}).flatMap((faces) => FONT_FACE_KEYS.flatMap((key) => faces[key] ?? [])))

const fontOfDigest = (report: ReportDefinition, digest: string): string | undefined =>
  report.assets.find((asset) => asset.digest === digest && isFontMediaType(asset.mediaType))?.id

/** Whether any style still names `token`. */
const named = (report: ReportDefinition, token: BlockFontToken): boolean => report.styles.some((style) => style.font === token)

/** The extra token already mapped to `faces`, if any. */
function tokenOf(report: ReportDefinition, faces: PageFaces): BlockFontToken | undefined {
  return BLOCK_FONT_TOKENS.find((token) => {
    const mappedFaces = facesOf(report, token)
    return mappedFaces !== null && sameFaces(mappedFaces, faces)
  })
}

/** The first extra token the report maps to nothing. */
const freeToken = (report: ReportDefinition): BlockFontToken | undefined => BLOCK_FONT_TOKENS.find((token) => report.fonts?.[token] === undefined)

/** A look with no font of its own: the page's. */
const ofPage = (look: ReturnType<typeof lookOf>): ReturnType<typeof lookOf> => {
  const { font: _, ...rest } = look
  return rest
}

/** How the text `id` is written as to its family; null for what is no text. */
export function blockFontOf(report: ReportDefinition, id: string): BlockFont | null {
  const component = componentAt(report, id)?.component
  if (component?.kind !== 'text') return null
  const token = lookOf(report, component).font
  if (token === undefined || token === 'sans') return { of: 'page' }
  if (!(BLOCK_FONT_TOKENS as readonly string[]).includes(token)) return { of: 'page' }
  const faces = facesOf(report, token as BlockFontToken)
  return faces === null ? { of: 'page' } : { of: 'faces', faces }
}

/** Drops extra tokens no style names, and fonts nothing maps any more. */
const unusedGone: Command<object> = (start) => {
  const before = mapped(start)
  const drop = BLOCK_FONT_TOKENS.filter((token) => start.fonts?.[token] !== undefined && !named(start, token))
  return inTurn([
    ...drop.map(
      (token): Command<object> =>
        (report) =>
          mapFont(report, token, null),
    ),
    (report) => {
      const after = mapped(report)
      return inTurn(
        [...before]
          .filter((id) => !after.has(id))
          .map(
            (id): Command<object> =>
              (now) =>
                removeAsset(now, id),
          ),
      )(report)
    },
  ])(start)
}

/** The command that writes the text `id` in `faces`, or in the page's family where `faces` is null. */
export function blockFontSet(id: string, faces: PageFaces | null, namedAs: string): Command<object> {
  return (start) => {
    const text = componentAt(start, id)?.component
    if (text?.kind !== 'text') return { ok: false, code: 'not-found', message: `the report has no text ${id}` }
    if (faces === null) return inTurn([dressed(id, ofPage(lookOf(start, text)), 'page'), unusedGone])(start)
    const page = pageFaces(start)
    if (page !== null && sameFaces(page, faces)) return inTurn([dressed(id, ofPage(lookOf(start, text)), 'page'), unusedGone])(start)
    const steps: Command<object>[] = []
    for (const digest of new Set(FONT_FACE_KEYS.map((key) => faces[key])))
      steps.push((report) =>
        fontOfDigest(report, digest) === undefined ? addAsset(report, nextAssetId(report, namedAs), { mediaType: 'font/ttf', digest }) : START(report),
      )
    steps.push((report) => {
      const token = tokenOf(report, faces) ?? freeToken(report)
      if (token === undefined) return { ok: false, code: 'invalid-document', message: 'the page already holds eight fonts besides its own' }
      const face = (key: FontFaceKey): string => fontOfDigest(report, faces[key]) ?? ''
      const mappedNow = mapFont(report, token, { normal: face('normal'), bold: face('bold'), italic: face('italic'), boldItalic: face('boldItalic') })
      if (!mappedNow.ok) return mappedNow
      const now = componentAt(mappedNow.report, id)?.component
      if (now?.kind !== 'text') return { ok: false, code: 'not-found', message: `the report has no text ${id}` }
      return dressed(id, { ...lookOf(mappedNow.report, now), font: token }, 'face')(mappedNow.report)
    })
    steps.push(unusedGone)
    return inTurn(steps)(start)
  }
}

/** `report` written so: what a host has the renderer try, before it asks for the change. Null where it cannot be. */
export function blockWritten(report: ReportDefinition, id: string, faces: PageFaces | null): ReportDefinition | null {
  const outcome = blockFontSet(id, faces, 'font')(report)
  return outcome.ok ? outcome.report : null
}

/** Writes the text `id` in `faces`, or in the page's family, one undo step. */
export function setBlockFont(
  lent: PartLent,
  { t }: EditorWords,
  { id, faces, name }: { readonly id: string; readonly faces: PageFaces | null; readonly name: string },
): EditorOutcome {
  const { report, labels } = lent.current()
  const called = labels.get(id) ?? id
  const component = componentAt(report, id)?.component
  if (component?.kind !== 'text') return lent.refuse('not-found', t('status.notFound', { name: called }))
  const page = pageFaces(report)
  if (faces !== null && tokenOf(report, faces) === undefined && freeToken(report) === undefined && !(page !== null && sameFaces(page, faces)))
    return lent.refuse('unavailable', t('status.blockFontFull'))
  return lent.applyEdit(
    {
      command: blockFontSet(id, faces, 'font'),
      step: { do: 'said', id: 'history.blockFont' },
      announce: faces === null ? 'status.blockFontPage' : 'status.blockFont',
      values: { name: called, family: name },
      then: () => lent.local().selection,
    },
    () => called,
    'status.blockFontRefused',
  )
}

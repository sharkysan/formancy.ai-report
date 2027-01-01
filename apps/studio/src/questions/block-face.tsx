/**
 * The font of one text (0152): a closed line that says what it is written
 * in, and the list only when that line is tapped. A text with no choice of
 * its own follows the page.
 */
import { useEffect, useId, useState } from 'react'
import type { ReactElement } from 'react'
import { blockFontOf, blockWritten, pageFaces } from '@formancy/report-builder-core'
import type { PageFaces, ReportEditor } from '@formancy/report-builder-core'
import type { ReportDefinition } from '@formancy/report-spec'
import { FAMILIES, carriedFaces, readyFaces, sampleOf } from '../faces/families.js'
import type { FamilyId } from '../faces/families.js'
import { listedOf, sameFaces } from '../faces/listed.js'
import type { ListedFont } from '../faces/listed.js'
import { useStudioText } from '../text/text.js'
import { showListed } from './whole-page.js'

const sampleFamily = (id: FamilyId): string => `formancy-sample-${id}`
const listedFamily = (digest: string): string => `formancy-listed-${digest.slice(7, 23)}`
const shown = new Set<string>()
let modern: PageFaces | undefined

async function showSample(id: FamilyId, ownFace: () => Promise<Uint8Array | undefined>): Promise<void> {
  if (shown.has(id) || typeof FontFace === 'undefined') return
  shown.add(id)
  const bytes = (await sampleOf(id)) ?? (await ownFace())
  if (bytes !== undefined) document.fonts.add(await new FontFace(sampleFamily(id), Uint8Array.from(bytes)).load())
}

async function modernOf(keep: (digest: string, bytes: Uint8Array) => void): Promise<PageFaces | undefined> {
  if (modern === undefined) modern = await (await import('../preview/pipeline.js')).modernFaces(keep)
  return modern
}

/** What the closed line names: the page, a listed font, or one of the three families. */
function namedOf(faces: PageFaces | null, listed: readonly ListedFont[], t: ReturnType<typeof useStudioText>['t']): string {
  if (faces === null) return t('block.page')
  const brought = listedOf(listed, faces)
  if (brought !== undefined) return brought.name
  if (modern !== undefined && sameFaces(modern, faces)) return t('family.modern')
  const carried = FAMILIES.find(({ id }) => {
    const known = carriedFaces(id)
    return known !== null && sameFaces(known, faces)
  })
  return carried === undefined ? t('family.yours') : t(`family.${carried.id}`)
}

export function BlockFace({
  editor,
  report,
  id,
  now,
  listed,
  keepFont,
  trialOf = async () => 'printed',
  ownFace,
}: {
  readonly editor: ReportEditor
  readonly report: ReportDefinition
  readonly id: string
  readonly now: () => ReportDefinition
  readonly listed: readonly ListedFont[]
  readonly keepFont: (digest: string, bytes: Uint8Array) => void
  readonly trialOf?: ((report: ReportDefinition) => Promise<'printed' | 'missing-character' | 'unprinted'>) | undefined
  readonly ownFace: () => Promise<Uint8Array | undefined>
}): ReactElement | null {
  const { t } = useStudioText()
  const body = useId()
  const [open, setOpen] = useState(false)
  const [waits, setWaits] = useState(false)
  const [refused, setRefused] = useState<string | null>(null)
  const of = blockFontOf(report, id)
  const chosen = of?.of === 'faces' ? of.faces : null

  useEffect(() => {
    if (!open) return
    for (const { id: family } of FAMILIES) void showSample(family, ownFace).catch(() => undefined)
    for (const font of listed) void showListed(font).catch(() => undefined)
    void modernOf(keepFont).catch(() => undefined)
  }, [open, ownFace, listed, keepFont])

  if (of === null) return null

  const follows = (faces: PageFaces | null, current: ReportDefinition): boolean => {
    if (faces === null) return true
    const page = pageFaces(current)
    if (page !== null) return sameFaces(page, faces)
    return modern !== undefined && sameFaces(modern, faces)
  }

  const take = (faces: PageFaces | null, name: string): void => {
    setRefused(null)
    setWaits(true)
    void (async () => {
      try {
        if (faces !== null) await modernOf(keepFont)
        const current = now()
        const asked = follows(faces, current) ? null : faces
        const written = blockWritten(current, id, asked)
        if (written === null) {
          setRefused(t('whole.failed'))
          return
        }
        const trial = await trialOf(written)
        if (trial === 'missing-character') {
          setRefused(t('block.missingCharacter'))
          return
        }
        if (trial !== 'printed') {
          setRefused(t('whole.failed'))
          return
        }
        editor.dispatch({ type: 'setBlockFont', id, faces: asked, name })
        setOpen(false)
      } catch {
        setRefused(t('whole.failed'))
      } finally {
        setWaits(false)
      }
    })()
  }

  const pressed = (family: FamilyId): boolean => {
    if (chosen === null) return false
    if (family === 'modern') return modern !== undefined && sameFaces(modern, chosen)
    const known = carriedFaces(family)
    return known !== null && sameFaces(known, chosen)
  }

  return (
    <div className="block-face" aria-busy={waits ? true : undefined}>
      <button type="button" className="tool block-line" aria-expanded={open} aria-controls={open ? body : undefined} onClick={() => setOpen(!open)}>
        {t('block.says', { family: namedOf(chosen, listed, t) })}
      </button>
      {!open ? null : (
        <div id={body} className="whole-faces" role="group" aria-label={t('block.list')}>
          <button type="button" className="tool whole-face" aria-pressed={of.of === 'page'} onClick={() => take(null, t('block.page'))}>
            <span aria-hidden="true">{t('whole.sample')}</span>
            {t('block.page')}
          </button>
          {FAMILIES.map(({ id: family }) => (
            <button
              key={family}
              type="button"
              className="tool whole-face"
              aria-pressed={pressed(family)}
              onClick={() =>
                void (async () => {
                  const faces = family === 'modern' ? await modernOf(keepFont) : ((await readyFaces(family, keepFont)) ?? undefined)
                  if (faces === undefined) setRefused(t('whole.failed'))
                  else take(faces, t(`family.${family}`))
                })()
              }
            >
              <span aria-hidden="true" data-face={family}>
                {t('whole.sample')}
              </span>
              {t(family === 'plain' ? 'family.plain.like' : family === 'classic' ? 'family.classic.like' : 'family.modern')}
            </button>
          ))}
          {listed.map((font) => (
            <button
              key={font.digest}
              type="button"
              className="tool whole-face"
              aria-pressed={listedOf(listed, chosen)?.digest === font.digest}
              onClick={() => take(font.faces, font.name)}
            >
              <span aria-hidden="true" data-face="listed" style={{ fontFamily: listedFamily(font.digest) }}>
                {t('whole.sample')}
              </span>
              {font.name}
            </button>
          ))}
        </div>
      )}
      {refused === null ? null : <small role="alert">{refused}</small>}
    </div>
  )
}

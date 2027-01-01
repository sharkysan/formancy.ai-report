/**
 * What the whole page is written in (0148), first in the list: its family,
 * each shown in itself, and one of three sizes. The page's texts have
 * neither for themselves (0145): what one of them was given comes on top.
 *
 * It is no part of the report, so nothing is selected while it is open, and
 * whatever is selected closes it. A font of one's own is one TrueType file
 * (0151): read by `readFont`, tried on the page, and taken only if it prints.
 */
import { useEffect, useId, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { pageFaces, writtenSo } from '@formancy/report-builder-core'
import type { ColumnNeeds, PageLetters, ReportEditor } from '@formancy/report-builder-core'
import type { ReportDefinition } from '@formancy/report-spec'
import { FAMILIES, familyIn, readyFaces, sampleOf } from '../faces/families.js'
import type { FamilyId } from '../faces/families.js'
import { ownFont } from '../faces/own-font.js'
import { useStudioText } from '../text/text.js'
import { OwnFace, refusalSaid } from './own-face.js'

/** Keeps a font's bytes for every print, by the digest a report names it by. */
export type KeepFont = (digest: string, bytes: Uint8Array) => void

/** The sizes offered, in per cent of the report's own (0147): a step an eye sees, and a page still has room for. */
const SIZES = [
  { percent: 90, id: 'whole.smaller', says: 'whole.isSmaller' },
  { percent: 100, id: 'whole.normal', says: 'whole.isNormal' },
  { percent: 110, id: 'whole.larger', says: 'whole.isLarger' },
  { percent: 120, id: 'whole.largest', says: 'whole.isLargest' },
] as const

const sampleFamily = (id: FamilyId): string => `formancy-sample-${id}`
const shown = new Set<FamilyId>()

/** Loads the face the word of `id` is shown in, once; a browser that cannot shows it in its own. */
async function showSample(id: FamilyId, ownFace: () => Promise<Uint8Array | undefined>): Promise<void> {
  if (shown.has(id) || typeof FontFace === 'undefined') return
  shown.add(id)
  const bytes = (await sampleOf(id)) ?? (await ownFace())
  if (bytes !== undefined) document.fonts.add(await new FontFace(sampleFamily(id), Uint8Array.from(bytes)).load())
}

/** Loads the face a person brought, for the word of their row. */
async function showYours(bytes: Uint8Array): Promise<void> {
  if (typeof FontFace === 'undefined') return
  document.fonts.add(await new FontFace(sampleFamily('yours'), Uint8Array.from(bytes)).load())
}

export function WholePage({
  editor,
  report,
  now,
  open,
  toggle,
  keepFont,
  keepOwn = () => undefined,
  yours = () => false,
  cuts = () => undefined,
  needsOf,
  trialOf = async () => 'printed',
  ownFace,
}: {
  readonly editor: ReportEditor
  readonly report: ReportDefinition
  /** The report as it is by then: what was pressed waits for what was pressed before it. */
  readonly now: () => ReportDefinition
  readonly open: boolean
  readonly toggle: () => void
  readonly keepFont: KeepFont
  readonly keepOwn?: ((digest: string, bytes: Uint8Array, missing: { readonly bold: boolean; readonly italic: boolean }) => void) | undefined
  readonly yours?: ((digest: string) => boolean) | undefined
  readonly cuts?: ((digest: string) => { readonly bold: boolean; readonly italic: boolean } | undefined) | undefined
  /** How wide each column of a report's tables must be for its words, as the renderer says. */
  readonly needsOf: (report: ReportDefinition) => Promise<ColumnNeeds>
  /** Whether `report` prints: a font of one's own is tried so before it is taken. */
  readonly trialOf?: ((report: ReportDefinition) => Promise<'printed' | 'missing-character' | 'unprinted'>) | undefined
  /** The renderer's own face, which the Studio has no file of. */
  readonly ownFace: () => Promise<Uint8Array | undefined>
}): ReactElement {
  const { t, locale } = useStudioText()
  const body = useId()
  /** How many of what was pressed are still being worked out. */
  const [waits, setWaits] = useState(0)
  const [failed, setFailed] = useState(false)
  const [refused, setRefused] = useState<string | null>(null)
  /** What was pressed before: each begins with the page the one before it left, and none is lost. */
  const before = useRef<Promise<void>>(Promise.resolve())
  const family = familyIn(report, yours)
  const percent = report.page.textPercent ?? 100
  const size = SIZES.find((each) => each.percent === percent)
  const faces = pageFaces(report)
  const missing = faces === null ? undefined : cuts(faces.normal)

  useEffect(() => {
    if (open) for (const { id } of FAMILIES) void showSample(id, ownFace).catch(() => undefined)
  }, [open, ownFace])

  /** Has the page written as `ready` says, its columns as wide as the words are then. */
  const write = (ready: () => Promise<PageLetters>, name: string): void => {
    setFailed(false)
    setRefused(null)
    setWaits((count) => count + 1)
    before.current = before.current
      .then(async () => {
        const asked = await ready()
        const written = writtenSo(now(), asked)
        editor.dispatch({ type: 'setPageLetters', asked, name, needs: written === null ? new Map() : await needsOf(written) })
      })
      .catch(() => setFailed(true))
      .finally(() => setWaits((count) => count - 1))
  }

  /** Reads `file` as `readFont` does, keeps it, tries the page in it, and writes the page only if it prints. */
  const bring = (file: File): void => {
    setFailed(false)
    setRefused(null)
    setWaits((count) => count + 1)
    before.current = before.current
      .then(async () => {
        const read = ownFont(new Uint8Array(await file.arrayBuffer()))
        if (!read.ok) {
          setRefused(refusalSaid(read.refusal, t))
          return
        }
        keepOwn(read.digest, read.bytes, { bold: read.missingBold, italic: read.missingItalic })
        keepFont(read.digest, read.bytes)
        const asked = { faces: read.faces }
        const written = writtenSo(now(), asked)
        if (written === null) {
          setFailed(true)
          return
        }
        const trial = await trialOf(written)
        if (trial === 'missing-character') {
          setRefused(t('own.missingCharacter'))
          return
        }
        if (trial !== 'printed') {
          setFailed(true)
          return
        }
        void showYours(read.bytes).catch(() => undefined)
        editor.dispatch({ type: 'setPageLetters', asked, name: t('family.yours'), needs: await needsOf(written) })
      })
      .catch(() => setFailed(true))
      .finally(() => setWaits((count) => count - 1))
  }

  return (
    <li className="part" data-open={open ? 'true' : undefined}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={open ? body : undefined} onClick={toggle}>
          <span className="part-name">{t('whole.name')}</span>
          <span className="part-says">
            {t('whole.says', {
              family: t(family === null ? 'family.own' : `family.${family}`),
              size: size === undefined ? t('whole.percent', { percent: new Intl.NumberFormat(locale).format(percent) }) : t(size.says),
            })}
          </span>
        </button>
      </h3>
      {!open ? null : (
        <div id={body} className="part-body whole" aria-busy={waits > 0 ? true : undefined}>
          <div role="group" aria-label={t('whole.family')} className="whole-faces">
            <span aria-hidden="true">{t('whole.family')}</span>
            {FAMILIES.map(({ id }) => (
              <button
                key={id}
                type="button"
                className="tool whole-face"
                aria-pressed={id === family}
                onClick={() => write(async () => ({ faces: await readyFaces(id, keepFont) }), t(`family.${id}`))}
              >
                <span aria-hidden="true" data-face={id}>
                  {t('whole.sample')}
                </span>
                {t(id === 'plain' ? 'family.plain.like' : id === 'classic' ? 'family.classic.like' : 'family.modern')}
              </button>
            ))}
            <OwnFace chosen={family === 'yours'} missing={missing} refused={refused} choose={bring} />
          </div>
          <div role="group" aria-label={t('whole.size')} className="whole-sizes">
            <span aria-hidden="true">{t('whole.size')}</span>
            {SIZES.map((each) => (
              <button
                key={each.percent}
                type="button"
                className="tool"
                aria-pressed={each.percent === percent}
                onClick={() => write(() => Promise.resolve({ percent: each.percent }), t(each.id))}
              >
                {t(each.id)}
              </button>
            ))}
            <small>{[t('whole.along'), report.paymentPart === undefined ? null : t('whole.bill')].filter((says) => says !== null).join(' ')}</small>
          </div>
          {failed ? <small role="alert">{t('whole.failed')}</small> : null}
        </div>
      )}
    </li>
  )
}

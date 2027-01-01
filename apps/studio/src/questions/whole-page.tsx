/**
 * What the whole page is written in (0148, 0152), first in the list: its
 * family, each shown in itself, the fonts a person added, and one of three
 * sizes. The page's texts have neither for themselves (0145): what one of
 * them was given comes on top.
 *
 * It is no part of the report, so nothing is selected while it is open, and
 * whatever is selected closes it. Adding a font puts it on the list and
 * leaves the page; pressing its row writes the page in it, after a trial
 * print.
 */
import { useEffect, useId, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { pageFaces, writtenSo } from '@formancy/report-builder-core'
import type { ColumnNeeds, PageLetters, ReportEditor } from '@formancy/report-builder-core'
import type { ReportDefinition } from '@formancy/report-spec'
import { FAMILIES, familyIn, readyFaces, sampleOf } from '../faces/families.js'
import type { FamilyId } from '../faces/families.js'
import { listedOf } from '../faces/listed.js'
import type { ListedFont } from '../faces/listed.js'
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
const listedFamily = (digest: string): string => `formancy-listed-${digest.slice(7, 23)}`
const shown = new Set<FamilyId>()
const shownListed = new Set<string>()

/** Loads the face the word of `id` is shown in, once; a browser that cannot shows it in its own. */
async function showSample(id: FamilyId, ownFace: () => Promise<Uint8Array | undefined>): Promise<void> {
  if (shown.has(id) || typeof FontFace === 'undefined') return
  shown.add(id)
  const bytes = (await sampleOf(id)) ?? (await ownFace())
  if (bytes !== undefined) document.fonts.add(await new FontFace(sampleFamily(id), Uint8Array.from(bytes)).load())
}

/** Loads the face of a listed font, for the word of its row. */
export async function showListed(font: ListedFont): Promise<void> {
  if (shownListed.has(font.digest) || typeof FontFace === 'undefined') return
  shownListed.add(font.digest)
  document.fonts.add(await new FontFace(listedFamily(font.digest), Uint8Array.from(font.bytes)).load())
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
  listed,
  added,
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
  readonly listed: readonly ListedFont[]
  readonly added: (font: ListedFont) => void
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
  const [said, setSaid] = useState<string | null>(null)
  /** What was pressed before: each begins with the page the one before it left, and none is lost. */
  const before = useRef<Promise<void>>(Promise.resolve())
  const family = familyIn(report, yours)
  const percent = report.page.textPercent ?? 100
  const size = SIZES.find((each) => each.percent === percent)
  const faces = pageFaces(report)
  const brought = listedOf(listed, faces)
  const missing = faces === null ? undefined : cuts(faces.normal)
  const pageName = brought?.name ?? t(family === null ? 'family.own' : `family.${family}`)

  useEffect(() => {
    if (open) {
      for (const { id } of FAMILIES) void showSample(id, ownFace).catch(() => undefined)
      for (const font of listed) void showListed(font).catch(() => undefined)
    }
  }, [open, ownFace, listed])

  /** Has the page written as `ready` says, its columns as wide as the words are then. */
  const write = (ready: () => Promise<PageLetters>, name: string, trial = false): void => {
    setFailed(false)
    setRefused(null)
    setSaid(null)
    setWaits((count) => count + 1)
    before.current = before.current
      .then(async () => {
        const asked = await ready()
        const written = writtenSo(now(), asked)
        if (trial) {
          if (written === null) {
            setFailed(true)
            return
          }
          const outcome = await trialOf(written)
          if (outcome === 'missing-character') {
            setRefused(t('own.missingCharacter'))
            return
          }
          if (outcome !== 'printed') {
            setFailed(true)
            return
          }
        }
        editor.dispatch({ type: 'setPageLetters', asked, name, needs: written === null ? new Map() : await needsOf(written) })
      })
      .catch(() => setFailed(true))
      .finally(() => setWaits((count) => count - 1))
  }

  /** Reads `file` as `readFont` does, puts it on the list, and leaves the page as it was. */
  const bring = (file: File): void => {
    setFailed(false)
    setRefused(null)
    setSaid(null)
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
        const font: ListedFont = {
          name: read.name,
          digest: read.digest,
          bytes: read.bytes,
          faces: read.faces,
          missing: { bold: read.missingBold, italic: read.missingItalic },
        }
        void showListed(font).catch(() => undefined)
        added(font)
        setSaid(t('own.added', { name: read.name }))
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
              family: pageName,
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
                aria-pressed={brought === undefined && id === family}
                onClick={() => write(async () => ({ faces: await readyFaces(id, keepFont) }), t(`family.${id}`))}
              >
                <span aria-hidden="true" data-face={id}>
                  {t('whole.sample')}
                </span>
                {t(id === 'plain' ? 'family.plain.like' : id === 'classic' ? 'family.classic.like' : 'family.modern')}
              </button>
            ))}
            {listed.map((font) => (
              <button
                key={font.digest}
                type="button"
                className="tool whole-face"
                aria-pressed={brought?.digest === font.digest}
                onClick={() => write(() => Promise.resolve({ faces: font.faces }), font.name, true)}
              >
                <span aria-hidden="true" data-face="listed" style={{ fontFamily: listedFamily(font.digest) }}>
                  {t('whole.sample')}
                </span>
                {font.name}
              </button>
            ))}
            {brought === undefined || missing === undefined ? null : (
              <>
                {missing.bold ? <small>{t('own.missingBold')}</small> : null}
                {!missing.bold && missing.italic ? <small>{t('own.missingItalic')}</small> : null}
              </>
            )}
            <OwnFace refused={refused} added={said} choose={bring} />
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

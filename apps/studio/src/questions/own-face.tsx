/**
 * A font a person brings for the whole page: the button under the three
 * families, the licence they need, and what is said when a cut or a
 * character is missing. The file is read by `ownFont`, which is `readFont`.
 */
import { useId, useRef } from 'react'
import type { ReactElement } from 'react'
import type { FontRefusal } from '@formancy/report-spec'
import type { StudioText } from '../text/text.js'
import { useStudioText } from '../text/text.js'

/** What is said of a refusal, in the visitor's language, by the code `readFont` gave. */
export function refusalSaid(refusal: FontRefusal, t: StudioText): string {
  if (refusal.code === 'format') return t('own.refused.format', { format: t(`own.format.${refusal.format}`) })
  return t(`own.refused.${refusal.code}`)
}

export function OwnFace({
  chosen,
  missing,
  refused,
  choose,
}: {
  readonly chosen: boolean
  readonly missing: { readonly bold: boolean; readonly italic: boolean } | undefined
  readonly refused: string | null
  readonly choose: (file: File) => void
}): ReactElement {
  const { t } = useStudioText()
  const why = useId()
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="whole-own">
      {chosen ? (
        <button type="button" className="tool whole-face" aria-pressed="true">
          <span aria-hidden="true" data-face="yours">
            {t('whole.sample')}
          </span>
          {t('family.yours')}
        </button>
      ) : null}
      {chosen && missing?.bold ? <small>{t('own.missingBold')}</small> : null}
      {chosen && missing !== undefined && !missing.bold && missing.italic ? <small>{t('own.missingItalic')}</small> : null}
      {chosen ? <small>{t('own.back')}</small> : null}
      <button type="button" className="tool own-choose" aria-describedby={chosen || refused !== null ? undefined : why} onClick={() => input.current?.click()}>
        {t(chosen ? 'own.another' : 'own.choose')}
      </button>
      {chosen || refused !== null ? null : (
        <>
          <small id={why} className="own-licence">
            {t('own.licence')}
          </small>
          <small className="own-licence-short">{t('own.licenceShort')}</small>
        </>
      )}
      <input
        ref={input}
        type="file"
        hidden
        accept=".ttf,font/ttf"
        onChange={(event) => {
          const field = event.currentTarget
          const file = field.files?.[0]
          field.value = ''
          if (file !== undefined) choose(file)
        }}
      />
      {refused === null ? null : <small role="alert">{refused}</small>}
      {refused === t('own.missingCharacter') ? <small>{t('own.trial')}</small> : null}
    </div>
  )
}

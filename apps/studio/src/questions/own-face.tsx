/**
 * A font a person adds to the list beside the page (0152): the button under
 * the families, the licence they need, and what is said when the reader
 * refuses a file. Adding it leaves the page as it was.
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
  refused,
  added,
  choose,
}: {
  readonly refused: string | null
  /** What was said of the last font added, until another is pressed. */
  readonly added: string | null
  readonly choose: (file: File) => void
}): ReactElement {
  const { t } = useStudioText()
  const why = useId()
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="whole-own">
      {added === null ? null : <small>{added}</small>}
      <button type="button" className="tool own-choose" aria-describedby={refused !== null ? undefined : why} onClick={() => input.current?.click()}>
        {t('own.add')}
      </button>
      {refused !== null ? null : (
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

/**
 * Whether the logo and the sender line are already on the letter paper
 * (0155): asked under the logo's size, Nein or Ja. Ja leaves that place
 * white on the PDF for letter paper; the PDF to email still prints them.
 */
import { useId } from 'react'
import type { ReactElement } from 'react'
import { useStudioText } from '../text/text.js'

export function LetterPaper({ onPaper, setOnPaper }: { readonly onPaper: boolean; readonly setOnPaper: (onPaper: boolean) => void }): ReactElement {
  const { t } = useStudioText()
  const id = useId()
  return (
    <div className="part-window">
      <p id={`${id}-of`}>{t('letter.which')}</p>
      <div role="group" aria-labelledby={`${id}-of`} className="part-aligns">
        {([false, true] as const).map((yes) => (
          <button
            key={yes ? 'yes' : 'no'}
            type="button"
            className="tool"
            aria-pressed={onPaper === yes}
            onClick={() => {
              if (onPaper !== yes) setOnPaper(yes)
            }}
          >
            {t(yes ? 'letter.yes' : 'letter.no')}
          </button>
        ))}
      </div>
      {onPaper ? <small>{t('letter.says')}</small> : null}
    </div>
  )
}

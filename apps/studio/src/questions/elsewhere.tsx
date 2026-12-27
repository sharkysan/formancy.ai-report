/** That something is set where the template is built, and the button that opens it there. */
import type { ReactElement } from 'react'
import { useStudioText } from '../text/text.js'

export function Elsewhere({ says, openSettings }: { readonly says?: string; readonly openSettings: () => void }): ReactElement {
  const { t } = useStudioText()
  return (
    <div className="elsewhere">
      {says === undefined ? null : <p>{says}</p>}
      <button type="button" className="quiet" onClick={openSettings}>
        {t('questions.open')}
      </button>
    </div>
  )
}

/**
 * What is wrong with what a code holds (0139): that it still leads to our
 * example, that it holds nothing, which prints a code no phone reads
 * anything from, or an address whose beginning is missing or mistyped,
 * which a phone shows as words and does not open.
 */
import type { ReactElement } from 'react'
import type { ReportEditor } from '@formancy/report-builder-core'
import { useStudioText } from '../text/text.js'

/** An address as people write one, without what makes it one to a phone. */
const BARE = /^(www\.\S+|[a-z0-9-]+(\.[a-z0-9-]+)*\.(ch|de|at|li|fr|it|eu|com|net|org|info)(\/\S*)?)$/i
/** What stands for "https://" and is not: a letter too few, a colon or a stroke too few. */
const MISTYPED = /^(?!https?:\/\/(?!\/))h?t{1,3}p?s?(:\/*|\/\/+)(?=\S)/i

export type CodeFault = 'code.stillNew' | 'code.empty' | 'code.bare' | 'code.mistyped' | 'code.long'

/** What is wrong with `words`, `fresh` whether they are the example's; null where nothing is. */
export function codeFault(words: string, fresh: boolean): CodeFault | null {
  const said = words.trim()
  if (fresh) return 'code.stillNew'
  if (said === '') return 'code.empty'
  return MISTYPED.test(said) ? 'code.mistyped' : BARE.test(said) ? 'code.bare' : null
}

/**
 * What is said under the field, in room that is there whether or not
 * anything is wrong: a note that came as the field was left pushed what was
 * under it from under the hand, and the press was lost.
 */
export function Code({ editor, words, fault }: { readonly editor: ReportEditor; readonly words: string; readonly fault: CodeFault | null }): ReactElement {
  const { t } = useStudioText()
  const mends = fault === 'code.bare' || fault === 'code.mistyped'
  return (
    <div className="code-note">
      {fault === null ? (
        <small className="aside">{t('code.hint')}</small>
      ) : (
        <p className="wrong" data-severity="warning">
          {t(fault)}
        </p>
      )}
      {!mends ? null : (
        <button
          type="button"
          className="quiet"
          onClick={() => editor.dispatch({ type: 'setProperty', key: '/content/0/text', value: `https://${words.trim().replace(MISTYPED, '')}` })}
        >
          {t('code.complete')}
        </button>
      )}
    </div>
  )
}

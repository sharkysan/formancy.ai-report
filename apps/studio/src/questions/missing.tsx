/**
 * What prints when a value of the text is missing (0113), asked as a
 * person would ask it: "And if “Valid until” is missing?", every answer in
 * sight and what the chosen one does under it. The builder's own field of
 * the property, drawn as a choice of four; not decided is no fifth answer
 * but none of them yet.
 */
import { useId } from 'react'
import type { ReactElement } from 'react'
import { EditorField } from '@formancy/report-builder-react'
import type { PropertyField, ReportEditor } from '@formancy/report-builder-core'
import { MISSING_KINDS } from '@formancy/report-spec'
import { useStudioText } from '../text/text.js'

export function Missing({
  editor,
  field,
  other,
  names,
}: {
  readonly editor: ReportEditor
  readonly field: PropertyField
  /** What prints instead, where another text does: its own field. */
  readonly other: PropertyField | undefined
  /** The values the text reads, by the names a person knows them by. */
  readonly names: readonly string[]
}): ReactElement {
  const { t } = useStudioText()
  const id = useId()
  const [name] = names
  const chosen = MISSING_KINDS.find((kind) => kind === field.value)
  // Another text, asked for and not written yet, is not wrong: it is the next thing to do.
  const { error: _empty, ...unwritten } = other ?? field
  return (
    <fieldset className="missing-asked">
      <legend>{names.length === 1 && name !== undefined ? t('missing.one', { name }) : t('missing.some')}</legend>
      {MISSING_KINDS.map((kind) => (
        <label key={kind} data-chosen={kind === chosen ? 'true' : undefined}>
          <input
            type="radio"
            name={id}
            checked={kind === chosen}
            aria-describedby={kind === chosen && kind !== 'replace' ? `${id}-says` : undefined}
            onChange={() => editor.dispatch({ type: 'setProperty', key: field.key, value: kind })}
          />
          {t(`missing.${kind}`)}
        </label>
      ))}
      {chosen === 'replace' ? null : <p id={`${id}-says`}>{t(chosen === undefined ? 'missing.says.open' : `missing.says.${chosen}`)}</p>}
      {other === undefined ? null : <EditorField editor={editor} field={{ ...(other.value === '' ? unwritten : other), label: t('missing.says.replace') }} />}
    </fieldset>
  )
}

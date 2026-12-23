/**
 * Add image…: an item of the insert menu, where the host keeps images
 * (0033), and the file input it opens, hidden outside the menu, which may
 * close while the platform's chooser is open.
 *
 * The item sends `chooseImage` and, when the editor will take a file now,
 * the input's `click()` follows at once, in the same activation -- a click,
 * Enter or Space -- which opens the platform's chooser; awaiting anything
 * first would lose the activation, and the browser would open nothing. The
 * input is outside the accessibility tree and never has focus: the
 * keyboard stays on the item throughout.
 *
 * On the input's change the file is taken into a local before `value` is
 * cleared, because in a browser clearing it empties `files`; it is cleared
 * so that the same file chosen again is a change again. A chooser closed
 * without a file changes nothing, and nothing is sent. What the file is,
 * and whether it is added, is the editor's to say, in the live region.
 */
import type { ReactElement, Ref } from 'react'
import type { EditorState, EditorText } from '@formancy/report-builder-core'
import { Icon } from './icon.js'

export interface AddImageProps {
  readonly state: EditorState
  readonly t: EditorText
  /** Prefix for the element ids this pane mints, unique to its builder. */
  readonly ids: string
  /** Asks the editor whether it takes a file now, and opens the chooser where it does. */
  readonly open: () => void
}

export function AddImage({ state, t, ids, open }: AddImageProps): ReactElement {
  const { images } = state
  const why = `${ids}-unavailable-add-image`
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      data-report-part="palette-item"
      aria-disabled={state.can.addImage ? undefined : true}
      aria-describedby={images.unavailable === undefined ? undefined : why}
      aria-busy={images.adding === null ? undefined : true}
      onClick={open}
    >
      <Icon path={state.insert.addIcon} />
      {t('images.add')}
      {images.unavailable === undefined ? null : (
        <span id={why} hidden>
          {images.unavailable}
        </span>
      )}
    </button>
  )
}

export interface ImageInputProps {
  readonly input: Ref<HTMLInputElement>
  /** The types the host keeps, as `accept` lists them. */
  readonly accept: string
  /** Hands the editor the file a person chose. */
  readonly add: (file: File) => void
}

export function ImageInput({ input, accept, add }: ImageInputProps): ReactElement {
  return (
    <input
      ref={input}
      type="file"
      hidden
      accept={accept}
      onChange={(event) => {
        const chosen = event.currentTarget
        const file = chosen.files?.[0]
        chosen.value = ''
        if (file !== undefined) add(file)
      }}
    />
  )
}

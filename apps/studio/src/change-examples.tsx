/**
 * The starter's example changes, behind one button in the Studio's bar
 * (0095): the button says whether its list is open, and the list stands
 * under the bar, over the builder, so that it takes no line of the bar's.
 * A line of its own put the bar past the room a laptop's window leaves it
 * above the builder's floor, and the page scrolled (shell.css).
 *
 * Each example is a button named by its words, after the button that opens
 * them in the order the keyboard takes; pressing one closes the list and
 * describes it, which the Studio does. Escape inside closes the list and
 * puts the keyboard back on the button; the keyboard or a press arriving
 * anywhere else closes it where it stands, so it never covers the builder
 * a person went back to. The keyboard leaving for nothing closes nothing:
 * Safari, and Firefox on macOS, clear the focus as a button is pressed and
 * focus no button, so a list closed then would be gone before the click.
 */
import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, ReactElement } from 'react'
import { useStudioText } from './text/text.js'

const TOGGLE = 'studio-examples-toggle'
const LIST = 'studio-examples'

/** Whether `node` stands inside `root`: the keyboard or a press staying with the list. */
const inside = (root: HTMLElement | null, node: EventTarget | null): boolean => node instanceof Node && root?.contains(node) === true

export function ChangeExamples({ examples, describe }: { examples: readonly string[]; describe: (words: string) => void }): ReactElement | null {
  const { t } = useStudioText()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  // A press outside, which a browser that focuses no pressed button does not
  // say by moving the keyboard, and the keyboard arriving outside, by Tab or
  // by the Studio's own hand. Where it arrives, not where it left: it leaves
  // the toggle for nothing as an example is pressed in such a browser.
  useEffect(() => {
    if (!open) return
    const away = (event: Event): void => {
      if (!inside(root.current, event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('focusin', away)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('focusin', away)
    }
  }, [open])

  if (examples.length === 0) return null
  const escape = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || !open) return
    event.preventDefault()
    setOpen(false)
    toggle.current?.focus()
  }
  return (
    <div ref={root} onKeyDown={escape}>
      <button
        ref={toggle}
        id={TOGGLE}
        type="button"
        className="tool"
        aria-expanded={open}
        aria-controls={open ? LIST : undefined}
        onClick={() => setOpen(!open)}
      >
        {t('examples')}
      </button>
      {open ? (
        <div id={LIST} role="group" aria-labelledby={TOGGLE} className="examples-list">
          {examples.map((words) => (
            <button
              key={words}
              type="button"
              className="tool example"
              onClick={() => {
                setOpen(false)
                describe(words)
              }}
            >
              {words}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

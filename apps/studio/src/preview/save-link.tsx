/**
 * A file to save, of the print that says what the report says now.
 *
 * What somebody typed is taken as they leave the field, and the press on
 * the link is often what they leave it by: the link still names the print
 * before it, and nothing on the page says yet that another is on its way.
 * So every press is kept for the moment it takes to be told, and then the
 * file is saved: at once, or once the print on its way is there. A report
 * that came to no print takes the press with it.
 */
import { useEffect, useRef, useState } from 'react'
import type { ReactElement, ReactNode } from 'react'

export function SaveLink({
  href,
  file,
  printing,
  stopped = false,
  className,
  children,
}: {
  readonly href: string
  /** What the file is called where it is saved. */
  readonly file: string
  /** A print is on its way: what `href` names is of the report before it. */
  readonly printing: boolean
  /** The report as it stands came to no print, and none is on its way. */
  readonly stopped?: boolean
  readonly className: string
  readonly children: ReactNode
}): ReactElement {
  const link = useRef<HTMLAnchorElement>(null)
  /** Set while the link is pressed from here: that press is the browser's, and saves the file. */
  const saving = useRef(false)
  const told = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [wished, setWished] = useState(false)
  useEffect(() => () => clearTimeout(told.current), [])
  // Given up as it is drawn, so that no print after it finds the wish still there.
  if (wished && stopped) setWished(false)
  const waiting = wished && !stopped

  useEffect(() => {
    if (!waiting || printing) return
    setWished(false)
    saving.current = true
    link.current?.click()
    saving.current = false
  }, [waiting, printing])

  return (
    <a
      ref={link}
      className={className}
      href={href}
      download={file}
      aria-busy={waiting && printing ? true : undefined}
      onClick={(event) => {
        if (saving.current) return
        event.preventDefault()
        clearTimeout(told.current)
        // A task later what the press took from a field is drawn.
        told.current = setTimeout(() => setWished(true))
      }}
    >
      {children}
    </a>
  )
}

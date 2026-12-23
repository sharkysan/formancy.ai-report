/** An icon of the editor's own, from the path report-builder-core draws it by: a tool's (0103) or a kind's (0110), beside or instead of words and never read out. */
import type { ReactElement } from 'react'

export function Icon({ path }: { readonly path: string }): ReactElement {
  return (
    <svg
      aria-hidden="true"
      data-report-part="icon"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  )
}

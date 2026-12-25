/** The one sheet on the desk: what was asked for last is what lies there, however long an earlier one takes to print. */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Mark } from './marks.js'
import { print } from './print.js'
import type { Printed, PrintRequest, Sheet } from './print.js'
import type { Reports } from './reports/reports.js'
import type { Speech } from './speech/speech.js'

export interface Asked extends PrintRequest {
  /** What the paper is, for whoever does not see it. */
  readonly label: string
  /** What stands over it, where the sheet does not say it itself. */
  readonly caption?: string
  /** Whose it is, where a later sheet of the same order is told against it; none for the example. */
  readonly order?: string
  /** What the file of its data is called, where it has any and they are to be sent: an e-invoice's, once it is issued. */
  readonly xmlName?: string | undefined
  /** What is to be tinted, once it is known what the sheet says. */
  readonly marks?: (sheet: Sheet) => readonly Mark[]
}

/** A sheet on the desk, and what is said of it. */
export interface Lying {
  readonly sheet: Sheet
  readonly label: string
  readonly caption: string | undefined
  readonly order: string | undefined
  readonly xmlName: string | undefined
  readonly marks: readonly Mark[]
}

export interface Printer {
  readonly lying: Lying | undefined
  readonly busy: boolean
  /** Another sheet is meant from now on, and what it says is still being read: what lies there is the last one, until `show` lays the next. */
  readonly due: () => void
  /** Prints, and answers what came of it; undefined where a later sheet was asked for meanwhile. */
  readonly show: (asked: Asked) => Promise<Printed | undefined>
}

const NONE: readonly Mark[] = []

export function usePrinter(images: Reports['images'], speech: Speech): Printer {
  const running = useRef<AbortController>(undefined)
  const [desk, setDesk] = useState<{ readonly lying: Lying | undefined; readonly busy: boolean }>({ lying: undefined, busy: false })
  useEffect(() => () => running.current?.abort(), [])
  const due = useCallback((): void => {
    // One that is still being printed is not the one meant either.
    running.current?.abort()
    setDesk((now) => ({ ...now, busy: true }))
  }, [])
  const show = useCallback<Printer['show']>(
    async (asked) => {
      due()
      const mine = new AbortController()
      running.current = mine
      const printed = await print(asked, images, speech, mine.signal).catch((): Printed => ({ ok: false, says: speech.words.sheet.unprinted }))
      if (mine.signal.aborted) return undefined
      setDesk((now) => ({
        lying: printed.ok
          ? {
              sheet: printed.sheet,
              label: asked.label,
              caption: asked.caption,
              order: asked.order,
              xmlName: asked.xmlName,
              marks: asked.marks?.(printed.sheet) ?? NONE,
            }
          : now.lying,
        busy: false,
      }))
      return printed
    },
    [due, images, speech],
  )
  return { ...desk, due, show }
}

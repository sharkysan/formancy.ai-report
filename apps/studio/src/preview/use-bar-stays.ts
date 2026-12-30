/**
 * Where the bar stood as its text was made larger on it (0145): it stays
 * there for the next press, whatever the page does under it, until the hand
 * or the keyboard is anywhere else.
 */
import { useEffect, useState } from 'react'
import type { BarPlace } from './part-bar.js'

export interface Stays {
  readonly page: number
  /** The part's key: of another the bar stands where that is. */
  readonly key: string
  readonly at: BarPlace
}

export function useBarStays(): readonly [stays: Stays | null, setStays: (stays: Stays | null) => void] {
  const [stays, setStays] = useState<Stays | null>(null)
  useEffect(() => {
    if (stays === null) return undefined
    const elsewhere = ({ target }: Event): void => {
      if (!(target instanceof Element) || target.closest('.paper-bar') === null) setStays(null)
    }
    const told = ['pointermove', 'pointerdown', 'keydown'] as const
    for (const type of told) window.addEventListener(type, elsewhere, true)
    return () => {
      for (const type of told) window.removeEventListener(type, elsewhere, true)
    }
  }, [stays])
  return [stays, setStays]
}

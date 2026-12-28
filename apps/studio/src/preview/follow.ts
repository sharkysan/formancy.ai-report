/**
 * The pointer followed from where it went down on the paper until it is
 * let go (0136, 0137): what a part taken by the mouse and a white drawn by
 * it have in common. A hand that shakes begins nothing, Escape and a
 * pointer the browser takes away give everything back, and the click that
 * ends it is no press on the page. Held near the paper's edge it was taken
 * towards, the paper goes on, moved or not.
 */

/** How near the paper's edge it scrolls, and how far at a time at the most, in CSS pixels: slowly at first, for what is drawn grows with it. */
export const EDGE = 48
const STEP = 9

/** How far a pointer `deep` in that edge scrolls it. */
const stepAt = (deep: number): number => Math.max(1, Math.round(STEP * Math.min(1, deep / EDGE) ** 2))

export interface Point {
  readonly x: number
  readonly y: number
}

/** Follows the pointer from `start`, and gives what ends it. */
export function follow(
  paper: HTMLElement | null,
  start: Point,
  {
    taken,
    way,
    moved,
    ended,
    spent,
  }: {
    /** How far it goes before anything begins, in CSS pixels: up or down, or, `across`, to either side; `both` ways a part goes, to the side three times as far, as a hand goes that marks a word. */
    readonly taken: number
    readonly way?: 'across' | 'both'
    /** Told where it is, and how far down the page from where it began. */
    readonly moved: (at: Point, by: number) => void
    /** Told that what had begun is over, and whether it was let go or given back. */
    readonly ended: (drop: boolean) => void
    /** The click a browser sends after this is no press on the page. */
    readonly spent: () => void
  },
): () => void {
  const scrolled = paper?.scrollTop ?? 0
  let at: Point | null = null
  let frame = 0
  const show = (): void => {
    if (at !== null) moved(at, at.y - start.y + (paper?.scrollTop ?? 0) - scrolled)
  }
  const roll = (): void => {
    if (at !== null && paper !== null) {
      const box = paper.getBoundingClientRect()
      const [over, under] = [box.top + EDGE - at.y, at.y - box.bottom + EDGE]
      const before = paper.scrollTop
      if (over > 0 && at.y < start.y) paper.scrollTop -= stepAt(over)
      else if (under > 0 && at.y > start.y) paper.scrollTop += stepAt(under)
      if (paper.scrollTop !== before) show()
    }
    frame = requestAnimationFrame(roll)
  }
  const move = (event: PointerEvent): void => {
    if (at === null) {
      const [across, down] = [Math.abs(event.clientX - start.x), Math.abs(event.clientY - start.y)]
      const begun = way === 'across' ? across >= taken : down >= taken || (way === 'both' && across >= 3 * taken)
      if (!begun) return
      // Something marked, unseen in what is empty, is what the browser would drag in its place.
      document.getSelection()?.removeAllRanges()
    }
    at = { x: event.clientX, y: event.clientY }
    show()
  }
  const end = (drop: boolean): void => {
    stop()
    if (at === null) return
    at = null
    spent()
    ended(drop)
  }
  const up = (): void => end(true)
  const cancel = (): void => end(false)
  const native = (event: DragEvent): void => event.preventDefault()
  const key = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return
    // The button is still down: the click it ends in asks nothing either.
    if (at !== null) window.addEventListener('pointerup', spent, { once: true })
    cancel()
  }
  function stop(): void {
    cancelAnimationFrame(frame)
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', cancel)
    window.removeEventListener('dragstart', native, true)
    window.removeEventListener('keydown', key)
  }
  frame = requestAnimationFrame(roll)
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', cancel)
  window.addEventListener('dragstart', native, true)
  window.addEventListener('keydown', key)
  return stop
}

/**
 * Brings what is asked about into sight in the list: the open part, and of
 * several texts the one that is chosen. From its name on, where that is out
 * of sight: tapped on a phone's page, the list came up at the part's foot,
 * and the wrong one of three dates was made red.
 */
export function bringAsked(): void {
  const part = document.querySelector<HTMLElement>('.questions-list .part[data-open="true"]')
  const list = part?.closest('.questions-list')
  if (part === null || list == null) return
  const scrolls = list.scrollHeight > list.clientHeight + 1
  // Pulled there by hand, with the list over the page and not beside it, the page went from under the hand to show the list.
  if (!scrolls && document.querySelector('.paper-tools[data-pulled]') !== null) return
  const own = part.querySelector<HTMLElement>('.line[data-chosen="true"]') ?? part
  const name = own.querySelector('button')?.getBoundingClientRect()
  const { top, bottom } = scrolls ? list.getBoundingClientRect() : { top: 0, bottom: window.innerHeight }
  own.scrollIntoView?.({ block: name !== undefined && (name.top < top || name.bottom > bottom) ? 'start' : 'nearest' })
}

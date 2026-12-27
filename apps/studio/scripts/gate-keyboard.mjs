// The keyboard's path from the top of the Studio, in each of its two views
// (0133), whose skip links are named by what they skip to.

import { audit, describeFocus, fromTheTop } from './gate-measure.mjs'

/**
 * From the top of the page: the skip link, named `name`, on screen and as axe finds it
 * shown, then <main>, then its first control, each a check of its own: a
 * first Tab that went elsewhere fails the first alone. The pages' gate's
 * keyboard path (apps/pages/scripts/browser-test.mjs, 0053), from the
 * Studio's `fromTheTop`.
 */
export async function keyboard(gate, page, name) {
  const { check } = gate
  await fromTheTop(page)
  const skip = page.getByRole('link', { name, exact: true })
  const links = await skip.count()
  await page.keyboard.press('Tab')
  if (links !== 1) {
    check('the first Tab reaches the skip link', `the page has ${String(links)} links named "${name}", where it has one skip link`)
    return
  }
  const focused = await skip.evaluate((link) => link === document.activeElement)
  check('the first Tab reaches the skip link', focused ? null : `focus went to ${await describeFocus(page)} first`)
  // What follows is of the skip link itself. Where the first Tab went
  // elsewhere, the link is given the focus, so that Enter is pressed on it
  // and never on whatever had the focus: a control there -- the starter
  // picker, the bar's Preview -- would change the page every check after
  // it measures, and a link would take the page away.
  if (!focused) await skip.focus()
  const onScreen = await skip.evaluate((link) => {
    const box = link.getBoundingClientRect()
    return box.top >= 0 && box.left >= 0 && box.right <= document.documentElement.clientWidth
  })
  check('which is on screen while it has focus', onScreen ? null : 'it stayed off screen')
  // Off screen, axe leaves the link's contrast out, so shown is where it is measured, or by nobody.
  const skipAudit = await audit(page, skip)
  check(
    'the skip link, shown: axe finds nothing, and measured its contrast',
    skipAudit.violations.length > 0
      ? skipAudit.violations.join('; ')
      : skipAudit.measured.includes('color-contrast')
        ? null
        : 'axe measured no contrast on it, so its colours were read by nobody',
  )
  await page.keyboard.press('Enter')
  const main = page.getByRole('main')
  check(
    'Enter on it puts the keyboard on <main>',
    (await main.evaluate((element) => element === document.activeElement)) ? null : `the focus is on ${await describeFocus(page)}`,
  )
  await page.keyboard.press('Tab')
  const into = await main.evaluate((element) => {
    const tabbable = [...element.querySelectorAll('*')].filter((each) => each.tabIndex >= 0 && !each.disabled && each.getClientRects().length > 0)
    return tabbable[0] === document.activeElement
  })
  check('and the next Tab reaches the first control in it', into ? null : `the focus is on ${await describeFocus(page)}`)
}

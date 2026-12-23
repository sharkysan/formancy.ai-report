// How many passes of the browser gate are made at once, and the walk over
// them. One after another they kept a runner's four cores mostly idle and
// every pull request waiting; and a pass is a journey of its own, on a page
// of its own, so nothing in one asks for another to be over.
//
// Each lane is a browser of its own, not a page, because a turn carried by
// hand goes over the clipboard, and Chromium's headless one is each
// browser's own. On Windows it is the machine's, whatever the browser.

/** The passes to make at once: STUDIO_GATE_LANES, one where it is not set. */
export function lanes(env = process.env, platform = process.platform) {
  const asked = env.STUDIO_GATE_LANES ?? '1'
  if (!/^[1-4]$/.test(asked)) throw new Error(`STUDIO_GATE_LANES is ${JSON.stringify(asked)}, not a number of passes from 1 to 4`)
  if (asked !== '1' && platform === 'win32') throw new Error('STUDIO_GATE_LANES asks for passes at once, which on Windows would share one clipboard')
  return Number(asked)
}

/**
 * Every pass of `list`, begun in its order, by `browsers`, each taking the
 * next as it is done with one: `make` is given the pass's own recorder, the
 * browser and the pass. One that throws ends the gate, as one always did,
 * and names its width, which the last line printed no longer does; the
 * others at work are through theirs first, since what they found is theirs
 * to say.
 */
export async function walk(gate, browsers, list, make) {
  const left = [...list]
  let stopped = null
  const lane = async (browser) => {
    while (stopped === null && left.length > 0) {
      const entry = left.shift()
      const kept = gate.pass(entry)
      try {
        await make(kept, browser, entry)
      } catch (error) {
        stopped ??= new Error(`${entry.label}: ${error instanceof Error ? error.message : String(error)}`, { cause: error })
      } finally {
        kept.end()
      }
    }
  }
  await Promise.all(browsers.map(lane))
  if (stopped !== null) throw stopped
}

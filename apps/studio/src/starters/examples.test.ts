import { changeRequest } from '@formancy/report-ai'
import { STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { describe, expect, test } from 'vitest'
import { decodeStarters, encodeStarters } from './codec.js'
import { CHANGE_EXAMPLES, changeExamples, exampleActions } from './examples.js'
import { studioStarters } from './starters.js'

/**
 * The example changes the Studio's bar offers for each starter, held to
 * the picker's starters and to report-ai's own request: what the feature
 * asks a model is the judge of an example, never a reading of its words
 * here.
 */

const listed = studioStarters(decodeStarters(encodeStarters(STARTERS, STARTER_IMAGES)).starters)

describe("the Studio's example changes", () => {
  // Every starter the picker lists is decided: examples, or an empty list
  // that says none on purpose. A starter the corpus adds and nobody gave
  // an entry would open with no examples and nobody the wiser; an entry
  // for one the corpus dropped offers examples for a report no visitor
  // can open.
  test('are decided for every starter the picker lists, and for no other', () => {
    expect(Object.keys(CHANGE_EXAMPLES).sort()).toEqual(listed.map(({ id }) => id).sort())
  })

  // An id with no entry is refused where the bar asks for its examples,
  // rather than answered with none as if none had been decided.
  test('refuse a starter they hold no entry for', () => {
    expect(() => changeExamples('no-such-starter')).toThrow(RangeError)
    expect(() => changeExamples('toString')).toThrow(RangeError)
  })

  // An example's words are its button's name and its key in the bar: two
  // alike would be two buttons a person cannot tell apart.
  test('are distinct within each starter', () => {
    for (const starter of listed) expect(new Set(changeExamples(starter.id)).size, starter.id).toBe(changeExamples(starter.id).length)
  })

  // Pressed, an example writes its words into the change's box through
  // the editor's own action, so either builder draws them, and shows the
  // properties, where the box stands, a narrow builder's one pane among
  // them; it asks nothing, which Ask, pressed by the person, does (0087).
  test('describe the change in its words and show the properties, asking nothing', () => {
    expect(exampleActions('Make the logo smaller')).toEqual([
      { type: 'editChangeDescription', text: 'Make the logo smaller' },
      { type: 'openPanel', panel: 'properties' },
    ])
  })

  for (const starter of listed) {
    // Each is a description report-ai asks a model for, of that starter's
    // report: one past a report's longest literal, or whose request is
    // past its bound, is refused before anything is asked, and the
    // visitor who pressed it would be told so by Ask. And it holds no
    // account: a description is sent as the person wrote it, so an
    // account in an example would go to a visitor's chat. Given as the
    // report's title, which report-ai shows a model behind its marker
    // wherever its detector finds an account, it is shown as written.
    test(`${starter.id}: each is asked as written of its report by report-ai, and holds no account`, () => {
      for (const example of changeExamples(starter.id)) {
        expect(changeRequest(starter.report, example), example).toMatchObject({ ok: true, request: { description: example } })
        const titled = changeRequest({ ...starter.report, title: example }, example)
        if (!titled.ok) throw new Error(`report-ai refuses "${example}" asked of the report it titles: ${titled.refusal.code}`)
        const { report } = JSON.parse(titled.request.user) as { readonly report: { readonly title: string } }
        expect(report.title, example).toBe(example)
      }
    })
  }
})

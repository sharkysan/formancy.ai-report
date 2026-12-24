import { describe, expect, test } from 'vitest'
import { provenPresent } from './present.js'

/**
 * What a condition proves is there (0113): the members that are not null
 * wherever it holds. A warning rests on it, so a member said to be proven
 * and not proven hides a gap a customer reads; one proven and not seen
 * only asks a question an author has answered in the condition.
 */
describe('provenPresent', () => {
  test('names each member a conjunction compares with null, either way round, at any depth of brackets', () => {
    const proven: Readonly<Record<string, readonly string[]>> = {
      'header.contact != null': ['header.contact'],
      'null != header.contact': ['header.contact'],
      '  header.contact!=null  ': ['header.contact'],
      '(header.contact != null)': ['header.contact'],
      'header.start != null && header.end != null': ['header.start', 'header.end'],
      'params.draft == false && ((header.start != null) && params.note != null)': ['header.start', 'params.note'],
      'header.start != null && (header.kind == "a" || header.kind == "b")': ['header.start'],
      'size(header.name) > 3 && header.start != null': ['header.start'],
      'header.name != "a && b" && header.start != null': ['header.start'],
      'header.site != "https://a.b" && header.start != null': ['header.start'],
      'header.name != "" && header.start != null': ['header.start'],
    }
    for (const [cel, members] of Object.entries(proven)) expect({ cel, members: [...provenPresent(cel)] }).toEqual({ cel, members })
  })

  // Each of these holds for some data in which the member is null, or is
  // written in a way the reading does not follow: said to be proven, the
  // gap would print unannounced.
  test('names nothing it cannot be sure of', () => {
    for (const cel of [
      'header.start != null || header.end != null',
      'params.draft || header.start != null && true',
      'header.start == null',
      '!(header.start != null)',
      'params.draft ? header.start != null : true',
      'header.kind != "header.start != null"',
      'header.kind == "x" // && header.start != null',
      'header.kind == """ && header.start != null && """',
      'header.kind == r"\\" && header.start != null',
      'header.start != null == params.draft',
      'other.header.start != null',
      '(header.start != null',
      'header.start != null)',
      '',
    ])
      expect({ cel, members: [...provenPresent(cel)] }).toEqual({ cel, members: [] })
  })
})

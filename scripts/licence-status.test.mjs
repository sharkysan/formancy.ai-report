import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { lexer } from 'marked'
import { describe, expect, test } from 'vitest'
import { readBlock } from './generated-block.mjs'
import { headingAnchors, tokensOf } from './heading-anchors.mjs'
import { GENERATOR, gateProblems, linkFrom, mailLinks, mailProblems, readLicence, render, stale, strayMail } from './licence-status.mjs'
import { readGates } from './release-report/gates.mjs'

/**
 * What a document says of the licence's state, derived from LICENSE.md
 * (0001; formancy.ai-data 0048, 0054): its version, that it is in force and from when, that no
 * lawyer has reviewed it, and where a production licence is requested. Read
 * from the licence's own version line and its section on obtaining a
 * production licence, never from what another document's wording happens to
 * be.
 */
const repo = join(dirname(fileURLToPath(import.meta.url)), '..')

/** A licence with `head` as its version line and `section` as its section on a production licence. */
const licence = (head, section = '## 9. Obtaining a production licence\n\nProduction licences are requested from the Rightsholder at info@formancy.ai.\n') =>
  `# Formancy Report Source-Available Licence\n\n${head}\n\nThis text states the terms.\n\n## 8. No warranty\n\nAS IS.\n\n${section}\n## 10. Governing law\n\nSwiss law.\n`

const VERSION_1 = '**Version 1 — in force from 11 October 2026. Not reviewed by a lawyer.**'
const VERSION_1_1 = '**Version 1.1 — in force from 11 October 2026. Not reviewed by a lawyer.**'
const VERSION_1_1_SECTION =
  '## 9. Obtaining a production licence\n\nProduction licences are requested from the Rightsholder at info@formancy.ai.\nThe separate commercial agreement that Redistribution requires, which section 3\ndescribes, is requested at the same address.\n'
const VERSION_0 = '**Version 0 — DRAFT of 8 October 2026. Not yet reviewed by a lawyer.**'
const VERSION_0_SECTION =
  "## 9. Obtaining a production licence\n\nThe Software is new and has no published price. Until it does, write to the\nRightsholder through the repository's contact details.\n"

describe('reading the licence', () => {
  // The line at the top, and the one address its section 9 names, are what
  // every document's block is rendered from. Formancy Data's Version 1.1 put
  // a minor number in the line: read as a whole number only, the licence in force
  // would be refused and every block left saying Version 1. The version is
  // kept as written, so a 1.10 is not rendered as the 1.1 a number makes of
  // it.
  test('reads the version line of the licence in force, N or N.N, with the address its section names', () => {
    expect(readLicence(licence(VERSION_1_1, VERSION_1_1_SECTION))).toEqual({ version: '1.1', date: '11 October 2026', section: 9, address: 'info@formancy.ai' })
    expect(readLicence(licence(VERSION_1))).toEqual({ version: '1', date: '11 October 2026', section: 9, address: 'info@formancy.ai' })
    expect(readLicence(licence('**Version 1.10 — in force from 1 December 2026. Not reviewed by a lawyer.**')).version).toBe('1.10')
  })

  // The licence is in force (0001). A draft's line rendered into the README
  // would let LICENSE.md go back to a draft with every gate green; refusing
  // it fails test:repo instead. A reviewed licence's line is refused too:
  // what the documents say of one is decided when it exists, not assumed
  // here. A line nobody wrote would otherwise render a guess.
  test('refuses a draft, a reviewed licence, and a version line it does not read', () => {
    expect(() => readLicence(licence(VERSION_0, VERSION_0_SECTION))).toThrow(
      /version line, \*\*Version 0 — DRAFT of 8 October 2026\. Not yet reviewed by a lawyer\.\*\*, is not one scripts\/licence-status\.mjs reads/,
    )
    expect(() => readLicence(licence(VERSION_0))).toThrow(/is not one scripts\/licence-status\.mjs reads/)
    expect(() => readLicence(licence('**Version 2 — in force from 1 December 2026. Reviewed by a lawyer.**'))).toThrow(
      /is not one scripts\/licence-status\.mjs reads/,
    )
    expect(() => readLicence(licence('**Version 1.1 — DRAFT of 11 October 2026. Not yet reviewed by a lawyer.**'))).toThrow(
      /is not one scripts\/licence-status\.mjs reads/,
    )
    expect(() => readLicence(licence('**Version 1.1 — in force from 1 December 2026. Reviewed by a lawyer.**'))).toThrow(
      /is not one scripts\/licence-status\.mjs reads/,
    )
    expect(() => readLicence(licence('**Version 1 — in force from 31 Octember 2026. Not reviewed by a lawyer.**'))).toThrow(/is not one/)
    expect(() => readLicence(licence('**Version 1.1.1 — in force from 11 October 2026. Not reviewed by a lawyer.**'))).toThrow(/is not one/)
    expect(() => readLicence(licence('**Version 1. — in force from 11 October 2026. Not reviewed by a lawyer.**'))).toThrow(/is not one/)
    expect(() => readLicence(licence('Some preamble.'))).toThrow(/no version line under its title/)
  })

  // A licence in force that does not say where a production licence is had
  // would put "can be had" in the documents with nowhere to go; two
  // addresses leave the documents to pick one. The section names the address
  // for the agreement Redistribution requires too, as Data's Version 1.1
  // does, so that agreement given an address of its own there is refused.
  test('refuses a licence with no address for a production licence, or two', () => {
    expect(() => readLicence(licence(VERSION_1, VERSION_0_SECTION))).toThrow(/'s section 9 names no address/)
    expect(() => readLicence(licence(VERSION_1, ''))).toThrow(/has no section "Obtaining a production licence"/)
    expect(() => readLicence(licence(VERSION_1, '## 9. Obtaining a production licence\n\nWrite to a@formancy.ai or b@formancy.ai.\n'))).toThrow(
      /names 2 addresses: a@formancy\.ai, b@formancy\.ai/,
    )
    expect(() =>
      readLicence(
        licence(
          VERSION_1_1,
          '## 9. Obtaining a production licence\n\nProduction licences are requested at info@formancy.ai.\nThe separate commercial agreement that Redistribution requires is requested at sales@formancy.ai.\n',
        ),
      ),
    ).toThrow(/names 2 addresses: info@formancy\.ai, sales@formancy\.ai/)
  })
})

describe('what a document says', () => {
  // The sentence is the licence's facts and nothing else, linked from where
  // the document is.
  test('renders the version, its date, the review and the address, linked from the document', () => {
    expect(render(readLicence(licence(VERSION_1_1, VERSION_1_1_SECTION)), linkFrom('README.md'))).toBe(
      '[`LICENSE.md`](./LICENSE.md) has the terms. It is Version 1.1, in force from 11 October 2026, and says at the top that no lawyer has reviewed it. A production licence is requested from [info@formancy.ai](mailto:info@formancy.ai), as its section 9 says.',
    )
    expect(render(readLicence(licence(VERSION_1_1, VERSION_1_1_SECTION)), linkFrom('docs/decisions/README.md'))).toBe(
      '[`LICENSE.md`](../../LICENSE.md) has the terms. It is Version 1.1, in force from 11 October 2026, and says at the top that no lawyer has reviewed it. A production licence is requested from [info@formancy.ai](mailto:info@formancy.ai), as its section 9 says.',
    )
  })
})

describe('a mail link', () => {
  const LICENSED = 'info@formancy.ai'
  /** Whether every problem of `markdown` names `other@x.ch` as where it sends mail, and there is one. */
  const sendsElsewhere = (markdown) => {
    const problems = mailProblems(markdown, LICENSED)
    return problems.length > 0 && problems.every((problem) => problem.includes('sends mail to other@x.ch'))
  }

  // The request for a licence names the address outside the block (0098).
  // A link read by a pattern of its own form alone -- `](mailto:` -- lets
  // a link with a title, one in angle brackets, an autolink, a reference
  // and an address GitHub links by itself send a reader elsewhere unread:
  // each is read by marked's lexer, as every form GitHub renders here is,
  // and so is a `to`, a `cc` or a `bcc`, which add a recipient.
  test('reads every form of mail link GitHub renders', () => {
    for (const markdown of [
      '[x](mailto:other@x.ch)',
      '[x](mailto:other@x.ch "Licence")',
      '[x](<mailto:other@x.ch>)',
      '<mailto:other@x.ch>',
      '<other@x.ch>',
      'Write to other@x.ch today.',
      '[x][ref]\n\n[ref]: mailto:other@x.ch',
      '[x](mailto:info@formancy.ai,other@x.ch)',
      '[x](mailto:other%40x.ch)',
      '[x](mailto:info@formancy.ai?cc=other@x.ch)',
      '[x](mailto:?to=other@x.ch&subject=Licence)',
      '[x](mailto:info@formancy.ai?subject=Licence&BCC=other%40x.ch)',
    ])
      expect([markdown, sendsElsewhere(markdown)]).toEqual([markdown, true])
  })

  // A subject, a body or a capital letter changes nothing about whom the
  // mail reaches: refused, the request could not carry a subject. A `to`,
  // a `cc` or a `bcc` after the question mark does, and is read above.
  test('compares the addresses alone, a subject or a body naming nobody, in whatever case', () => {
    for (const markdown of [
      `[x](mailto:${LICENSED}?subject=Licence)`,
      `[x](mailto:${LICENSED}?subject=Copy%20to%20other@x.ch&body=other@x.ch)`,
      '[x](MAILTO:Info@Formancy.AI)',
      `<${LICENSED}>`,
      `Write to ${LICENSED}.`,
      `[${LICENSED}](mailto:${LICENSED})`,
      `[\`${LICENSED}\`](mailto:${LICENSED})`,
      `[**${LICENSED}**](mailto:${LICENSED})`,
      `[_info_@formancy.ai](mailto:${LICENSED})`,
    ])
      expect([markdown, mailProblems(markdown, LICENSED)]).toEqual([markdown, []])
  })

  // A link that shows one address and sends to another misleads the reader
  // who copies the words instead of clicking.
  // The words are read as GitHub renders them, code and emphasis as their
  // text: read from the link's source instead, the request's own address
  // in code or in bold was refused, and another in code passed unread.
  test("holds a link's words, where they are an address, to the address it sends mail to", () => {
    expect(mailProblems(`[info@formancy.ch](mailto:${LICENSED})`, LICENSED)).toEqual([
      `[info@formancy.ch](mailto:${LICENSED}) shows info@formancy.ch and sends mail to ${LICENSED}`,
    ])
    expect(mailProblems(`[\`info@formancy.ch\`](mailto:${LICENSED})`, LICENSED)).toEqual([
      `[\`info@formancy.ch\`](mailto:${LICENSED}) shows info@formancy.ch and sends mail to ${LICENSED}`,
    ])
    expect(mailProblems(`[${LICENSED}](https://formancy.ai/report/)`, LICENSED)).toEqual([
      `[${LICENSED}](https://formancy.ai/report/) shows an address and sends no mail to it`,
    ])
  })

  // A mail link to nobody opens a mail program with no address in it: a
  // reader who asks for a licence there asks nobody, and is not told that
  // the link shows an address, which it does not.
  test('says a mail link that names no recipient sends mail to nobody', () => {
    for (const markdown of ['[x](mailto:)', '[x](mailto:?subject=hi)'])
      expect([markdown, mailProblems(markdown, LICENSED)]).toEqual([markdown, [`${markdown} sends mail to nobody`]])
  })

  // Code is shown, never linked, so an address in it is none. Raw HTML is
  // a link the lexer does not read, and its attributes may write
  // `mailto:` in entities a browser decodes: every link raw HTML holds is
  // refused, whatever it names, rather than passed unread. A picture's
  // `src` is no link a reader presses.
  test('reads no code, and refuses raw HTML that holds a link', () => {
    expect(mailProblems("Markdown's `[x](mailto:other@x.ch)`, and\n\n```\nother@x.ch\n```\n", LICENSED)).toEqual([])
    for (const html of [
      '<a href="mailto:other@x.ch">',
      '<a href="&#109;ailto:other@x.ch">',
      '<a\nHREF = "&#x6D;ailto&colon;other@x.ch">',
      '<a href="https://formancy.ai/report/">',
    ])
      expect([html, mailProblems(`${html}x</a>`, LICENSED)]).toEqual([html, [`raw HTML that holds a link, which this guard does not read: ${html}`]])
    expect(mailProblems('<img src="docs/images/x.webp" alt="x">', LICENSED)).toEqual([])
  })
})

describe('the repository', () => {
  // A reader who asks for a licence at an address typed by hand beside the
  // licence's, wrong by a letter or another address altogether, asks
  // nobody who can grant one.
  test("sends every mail link of a tracked Markdown document to the licence's address", () => {
    const { read, problems } = strayMail(repo)
    expect(problems).toEqual([])
    // The floor of the walk: one that read no document would find nothing.
    expect(read).toContain('README.md')
  })

  // The floor: a reader that read nothing would pass the test above. The
  // README's request for a licence (0098) is a mail link it must read,
  // under the heading the README's top links to, and that link lands on
  // the heading GitHub anchors there, not the top of the page.
  test("reads the README's request for a licence, under the heading its top links to", () => {
    const readme = readFileSync(join(repo, 'README.md'), 'utf8')
    const { address } = readLicence(readFileSync(join(repo, 'LICENSE.md'), 'utf8'))
    const tokens = lexer(readme)
    const heading = tokens.findIndex((token) => token.type === 'heading' && token.depth === 2 && token.text === 'Request a licence')
    const next = tokens.findIndex((token, index) => index > heading && token.type === 'heading' && token.depth <= 2)
    expect(heading).toBeGreaterThan(-1)
    const section = tokens
      .slice(heading + 1, next)
      .map((token) => token.raw)
      .join('')
    expect(mailLinks(section).links).toEqual([{ raw: `[${address}](mailto:${address})`, mail: true, to: [address], shows: address }])
    const first = tokens.findIndex((token) => token.type === 'heading' && token.depth === 2)
    const top = [...tokensOf(tokens.slice(0, first))].filter((token) => token.type === 'link' && token.text === 'Request a licence')
    expect(top.map((link) => link.href)).toEqual([expect.stringMatching(/^#/)])
    const fragment = top[0].href.slice(1)
    expect([headingAnchors(readme).has(fragment), headingAnchors('## Request a licence').has(fragment)]).toEqual([true, true])
  })

  // The README naming another version, date or address than the licence's,
  // or LICENSE.md going back to a draft, is the drift this exists to stop.
  test('every document holding the block says what LICENSE.md says, README.md among them', () => {
    expect(readBlock(readFileSync(join(repo, 'README.md'), 'utf8'), GENERATOR)).not.toBe('')
    expect(
      stale(repo).map(({ file }) => file),
      'run node scripts/licence-status.mjs --write',
    ).toEqual([])
  })

  // The only version line this script reads says no lawyer has reviewed the
  // licence, so while this passes nothing here may claim a review happened.
  test('reads LICENSE.md as a licence in force that no lawyer has reviewed', () => {
    expect(readLicence(readFileSync(join(repo, 'LICENSE.md'), 'utf8'))).toMatchObject({ version: '1', section: 9, address: 'info@formancy.ai' })
  })

  // The legal gate of docs/release/gates.json waits for a lawyer's review of
  // LICENSE.md. The only version line this script reads says no lawyer has
  // reviewed it, and readLicence throws on any other, so while this passes
  // the release report must not show that gate as anything but open: given
  // evidence, it would pass in a run; without its reason, it would be no
  // gate at all. As formancy.ai-data holds its gate 10. That the reason
  // names the review is held by review, not here.
  test('keeps the legal gate open while the licence says no lawyer has reviewed it', () => {
    expect(() => readLicence(readFileSync(join(repo, 'LICENSE.md'), 'utf8'))).not.toThrow()
    expect(gateProblems(readGates(repo))).toEqual([])
    expect(gateProblems({ gates: [{ gate: 'legal', evidence: [{ document: 'LICENSE.md' }], open: 'Needs a lawyer.' }] })).toEqual([
      'the legal gate has evidence, but LICENSE.md says no lawyer has reviewed it, and that review is what the gate waits for: give it its open reason back, and nothing else',
    ])
    expect(gateProblems({ gates: [{ gate: 'legal' }] })).toEqual([
      'the legal gate has no reason it is open, but LICENSE.md says no lawyer has reviewed it, and that review is what the gate waits for',
    ])
    expect(gateProblems({ gates: [] })).toEqual(['the legal gate is not in docs/release/gates.json'])
  })
})

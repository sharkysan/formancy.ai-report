// What a document says of the licence's state, derived from LICENSE.md
// (0001; formancy.ai-data's 0048 and 0054, whose script this is).
//
// LICENSE.md opens, under its title, with a version line --
//
//   **Version 1 — in force from 14 October 2026. Not reviewed by a lawyer.**
//
// -- its version a whole number or one with a minor number, N or N.N, kept
// as written -- and its section "Obtaining a production licence" names the
// address a production licence is requested from. Every tracked Markdown
// document that holds this generator's block, in scripts/generated-block.mjs's
// grammar, says what those two say, rendered here; README.md must hold one.
// So no document can name another version, date or address than the
// licence's: licence-status.test.mjs fails in `pnpm test:repo` until `node
// scripts/licence-status.mjs --write` has rewritten the blocks. A sentence
// about the licence outside a block is held by review.
//
// A document may also send a reader to that address by a link of its own,
// as README.md's request for a licence does (0098). Every mail link a
// tracked Markdown document holds, as Markdown's lexer reads it -- an
// inline, reference or angle-bracket link, a reference definition, and an
// address GitHub links by itself -- must send mail to the licence's address
// alone, in any case, each recipient its `?` adds by `to`, `cc` or `bcc`
// read too and a subject or a body naming nobody; a link whose words are an
// address, as GitHub renders them, must show the address it sends mail
// to; a mail link to nobody is said; and raw HTML that holds a link --
// `href`, `action`, `formaction` -- is refused whatever it names, since its
// attributes may write `mailto:` in entities and this guard does not read
// them. So an address typed by hand cannot
// send a reader who asks for a licence anywhere else (`strayMail`, held by
// licence-status.test.mjs). A code span or a code block holds no link.
//
// That section names its address for the agreement Redistribution requires
// too, as Formancy Data's Version 1.1 does. A block says what the heading names,
// a production licence, and no more; the section may name only one address,
// so the two cannot be given different ones there.
//
// It reads one shape of version line: a licence in force that says no lawyer
// has reviewed it. Any other throws rather than rendering a guess -- a
// draft's, because the licence is in force and a LICENSE.md put back to a
// draft must fail rather than re-render; a reviewed licence's, because what
// the documents say of one is decided when it exists. Because the one line it
// reads says no lawyer has reviewed the text, the legal gate of
// docs/release/gates.json, which waits for that review, must stay open, and
// `gateProblems` says when it is not (0014; formancy.ai-data's gate 10).
//
// Node's built-ins only.

import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { lexer } from 'marked'
import { blocks, readBlock, replaceBlock } from './generated-block.mjs'
import { renderedText, tokensOf } from './heading-anchors.mjs'

const repo = join(dirname(fileURLToPath(import.meta.url)), '..')

export const GENERATOR = 'scripts/licence-status.mjs'
export const LICENCE = 'LICENSE.md'
/** The document that must hold the block, whichever others do. */
const REQUIRED = 'README.md'
/** The release gate that waits for a lawyer's review of LICENSE.md. */
const LEGAL_GATE = 'legal'

const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December'
const VERSION_LINE = new RegExp(`^\\*\\*Version (\\d+(?:\\.\\d+)?) — in force from (\\d{1,2} (?:${MONTHS}) \\d{4})\\. Not reviewed by a lawyer\\.\\*\\*$`)
const PRODUCTION_SECTION = /^## (\d+)\. Obtaining a production licence$/m
const ADDRESS = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g

/**
 * LICENSE.md's state: `{ version, date, section, address }`, `version` as
 * the line writes it (`'1.1'`; a number would make 1.1 of a 1.10), `date`
 * the day it is in force from, `section` the number of the section on
 * obtaining a production licence and `address` the one address it names.
 * Throws on a version line it does not read -- a draft's and a reviewed
 * licence's among them -- on none under the title, on no section on
 * obtaining a production licence, and on that section naming no address, or
 * several.
 */
export function readLicence(text) {
  const source = text.replaceAll('\r\n', '\n')
  const lines = source.split('\n').filter((line) => line.trim() !== '')
  const head = lines[0]?.startsWith('# ') ? lines[1] : undefined
  if (head === undefined || !head.startsWith('**Version ')) throw new Error(`${LICENCE} has no version line under its title`)
  const match = VERSION_LINE.exec(head)
  if (match === null) {
    throw new Error(
      `${LICENCE}'s version line, ${head}, is not one ${GENERATOR} reads: it reads a licence in force that no lawyer has reviewed (0048); teach it the line, and what a document says of it`,
    )
  }

  const heading = PRODUCTION_SECTION.exec(source)
  if (heading === null) throw new Error(`${LICENCE} has no section "Obtaining a production licence"`)
  const section = Number(heading[1])
  const body = source.slice(heading.index + heading[0].length).split(/^## /m)[0]
  const addresses = [...new Set(body.match(ADDRESS) ?? [])]
  if (addresses.length === 0) throw new Error(`${LICENCE}'s section ${String(section)} names no address a production licence is requested from`)
  if (addresses.length > 1)
    throw new Error(
      `${LICENCE}'s section ${String(section)} names ${String(addresses.length)} addresses: ${addresses.join(', ')}; a document can name only one`,
    )
  return { version: match[1], date: match[2], section, address: addresses[0] }
}

/** The link to LICENSE.md from the repository-relative Markdown `file`. */
export function linkFrom(file) {
  const link = posix.relative(posix.dirname(file), LICENCE)
  return link.startsWith('../') ? link : `./${link}`
}

/** The block's body: the licence's version, date, review and address, and nothing else. */
export function render(licence, link) {
  return `[\`${LICENCE}\`](${link}) has the terms. It is Version ${licence.version}, in force from ${licence.date}, and says at the top that no lawyer has reviewed it. A production licence is requested from [${licence.address}](mailto:${licence.address}), as its section ${String(licence.section)} says.`
}

/** Every Markdown document git tracks, by its path in the repository. */
const trackedMarkdown = (root) =>
  execFileSync('git', ['ls-files', '-z', '*.md'], { cwd: root, encoding: 'utf8' })
    .split('\0')
    .filter((file) => file !== '')

/** Every tracked Markdown document holding this generator's block, README.md always among them. */
export function documents(root = repo) {
  const holding = trackedMarkdown(root).filter((file) => blocks(readFileSync(join(root, file), 'utf8')).some((entry) => entry.generator === GENERATOR))
  return [...new Set([REQUIRED, ...holding])]
}

const MAILTO = /^mailto:/i
/** Words that are an address and nothing else, as a link shows them. */
const WORDS_ADDRESS = /^[^\s@<>()[\]]+@[^\s@<>()[\]]+\.[^\s@<>()[\]]+$/

/** `text`, percent-decoded where it decodes, as a browser hands a mail program a link's address. */
function decoded(text) {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

/** Each address of a comma-separated list, decoded and in lower case. */
const listed = (list) =>
  list
    .split(',')
    .map((part) => decoded(part).trim().toLowerCase())
    .filter((part) => part !== '')

/** The header fields of a `mailto:` link that name a recipient (RFC 6068): what follows its `?` otherwise, a subject or a body, names nobody. */
const RECIPIENTS = new Set(['to', 'cc', 'bcc'])

/** The addresses a `mailto:` link sends mail to: its list before any `?`, and each `to`, `cc` and `bcc` field after it. */
function sentTo(href) {
  const [list, query = ''] = href.replace(MAILTO, '').split(/\?(.*)/s)
  const fields = query
    .split('&')
    .map((field) => field.split(/=(.*)/s))
    .filter(([name]) => RECIPIENTS.has(decoded(name).toLowerCase()))
  return [...listed(list), ...fields.flatMap(([, value = '']) => listed(value))]
}

/** The address a link's words are, as GitHub renders them, in lower case, a `mailto:` before it dropped; null where they are anything else. */
function shown(link) {
  const text = decoded(renderedText(link.tokens ?? []).trim()).replace(MAILTO, '')
  return WORDS_ADDRESS.test(text) ? text.toLowerCase() : null
}

/**
 * Raw HTML that holds a link a reader may follow, whatever its address: a
 * browser decodes entities in an attribute's value, so `&#109;ailto:` sends
 * mail as `mailto:` does, and the value is not read here at all. A picture's
 * `src` is no link.
 */
const HTML_LINK = /\b(?:href|action|formaction)\s*=/i

/**
 * Every mail link of `markdown` as `marked`'s lexer reads it, which is
 * not GitHub's renderer but reads each form of mail link GitHub renders
 * that a case here holds: each link or reference definition whose address is
 * `mailto:`, or whose words are an address, `{ raw, mail, to, shows }` --
 * `mail` whether it sends mail, `to` the addresses it sends mail to, and
 * `shows` the address its words are, or null -- and each piece of raw HTML
 * that holds a link, which is reported rather than read.
 */
export function mailLinks(markdown) {
  const links = []
  const html = []
  for (const token of tokensOf(lexer(markdown.replaceAll('\r\n', '\n')))) {
    if (token.type === 'link' || token.type === 'def') {
      const mail = MAILTO.test(token.href ?? '')
      const shows = token.type === 'link' ? shown(token) : null
      if (mail || shows !== null) links.push({ raw: token.raw, mail, to: mail ? sentTo(token.href) : [], shows })
    } else if (token.type === 'html' && HTML_LINK.test(token.raw)) html.push(token.raw.trim())
  }
  return { links, html }
}

/**
 * What is wrong with the mail links of `markdown` given the licence's
 * `address`: a link that sends mail anywhere else, or to nobody, one whose
 * words show an address it does not send mail to, and raw HTML that holds
 * a link. Empty when every one sends a reader to the licence's address.
 */
export function mailProblems(markdown, address) {
  const licence = address.toLowerCase()
  const { links, html } = mailLinks(markdown)
  const problems = html.map((raw) => `raw HTML that holds a link, which this guard does not read: ${raw}`)
  for (const { raw, mail, to, shows } of links) {
    if (!mail) problems.push(`${raw} shows an address and sends no mail to it`)
    else if (to.length === 0) problems.push(`${raw} sends mail to nobody`)
    for (const named of to) if (named !== licence) problems.push(`${raw} sends mail to ${named}, not the licence's ${licence}`)
    if (shows !== null && to.length > 0 && !to.includes(shows)) problems.push(`${raw} shows ${shows} and sends mail to ${to.join(', ')}`)
  }
  return problems
}

/**
 * The mail links of every tracked Markdown document, given LICENSE.md's
 * address: `read`, the documents read, so that a walk that read none is
 * seen, and `problems`, each after its file, none when every one sends a
 * reader to the licence's address (0098).
 */
export function strayMail(root = repo) {
  const { address } = readLicence(readFileSync(join(root, LICENCE), 'utf8'))
  const read = trackedMarkdown(root)
  return { read, problems: read.flatMap((file) => mailProblems(readFileSync(join(root, file), 'utf8'), address).map((problem) => `${file}: ${problem}`)) }
}

/** The documents whose block differs from what LICENSE.md renders: `{ file, current, next }`. Throws when README.md holds none. */
export function stale(root = repo) {
  const licence = readLicence(readFileSync(join(root, LICENCE), 'utf8'))
  return documents(root).flatMap((file) => {
    const current = readFileSync(join(root, file), 'utf8')
    const body = render(licence, linkFrom(file))
    return readBlock(current, GENERATOR) === body ? [] : [{ file, current, next: replaceBlock(current, GENERATOR, body, { from: LICENCE }) }]
  })
}

/**
 * What is wrong with the gates register (docs/release/gates.json, parsed)
 * against a licence no lawyer has reviewed -- the only one `readLicence`
 * reads: the legal gate must be there, open, and with no evidence, which
 * would let a run pass it. Whether its reason names the review is not read
 * here.
 */
export function gateProblems(register) {
  const gate = (register.gates ?? []).find((entry) => entry.gate === LEGAL_GATE)
  const why = `${LICENCE} says no lawyer has reviewed it, and that review is what the gate waits for`
  if (gate === undefined) return [`the ${LEGAL_GATE} gate is not in docs/release/gates.json`]
  if (gate.evidence !== undefined) return [`the ${LEGAL_GATE} gate has evidence, but ${why}: give it its open reason back, and nothing else`]
  if (typeof gate.open !== 'string' || gate.open.trim() === '') return [`the ${LEGAL_GATE} gate has no reason it is open, but ${why}`]
  return []
}

// `node scripts/licence-status.mjs [--write]`
if (process.argv[1]?.replaceAll('\\', '/').endsWith(GENERATOR)) {
  const differing = stale(repo)
  if (process.argv.includes('--write')) {
    for (const { file, next } of differing) writeFileSync(join(repo, file), next, 'utf8')
    console.log(differing.length === 0 ? 'every licence block is current' : `rewrote ${differing.map(({ file }) => file).join(', ')}`)
  } else if (differing.length > 0) {
    console.error(`stale: ${differing.map(({ file }) => file).join(', ')}; run node scripts/licence-status.mjs --write`)
    process.exitCode = 1
  } else {
    console.log('every licence block is current')
  }
}

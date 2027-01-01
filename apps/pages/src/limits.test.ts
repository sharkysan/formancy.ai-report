import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { REQUEST_KINDS } from '@formancy/report-ai'
import { createReportEditor, EDITOR_LOCALES } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import { PROMPTS, TOOL_DEFINITIONS } from '@formancy/report-mcp'
import { COMPONENT_KINDS, emptyReport, PRINTED_BLOCKS, REPORT_SPEC_VERSION, refusedCharacter } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { collapsed } from './checks/read.js'
import { LIMITS_COPY } from './content/limits-copy.js'
import { LIMIT_ORDER } from './content/product.js'
import { PRODUCT_COPY } from './content/product-copy.js'
import { LANGUAGES } from './languages.js'
import { inputs, repo, site } from './test-site.js'

/**
 * What the start page says Formancy Report does not do yet (limits-copy.tsx,
 * in the order `LIMIT_ORDER` gives), held to the code where a predicate can
 * read it: each sentence is true while the code it rests on is as it was
 * when the sentence was read, and a change to that code fails here until
 * somebody reads the sentence again and says what is true then. One list
 * of detail rows, grouped by one field at most, has no predicate here:
 * review holds it, and the start page's status sends a release back to it
 * (START_STATUS). The status section's sentence that the report format is
 * still a draft is held here too.
 */
const productPages = site.pages
  .filter((page) => page.group === 'product')
  .map((page) => ({ ...page, document: new DOMParser().parseFromString(page.html, 'text/html') }))

/** A code point as the character it is, beside what report-spec says of it. */
const judged = (point: number): readonly [string, string | undefined] => [String.fromCodePoint(point), refusedCharacter(point)]

interface Manifest {
  readonly name: string
  readonly dependencies?: Readonly<Record<string, string>>
  readonly peerDependencies?: Readonly<Record<string, string>>
}

/** Every manifest under packages/, by its name, as this checkout holds it. */
const manifests: ReadonlyMap<string, Manifest> = new Map(
  readdirSync(join(repo, 'packages'))
    .filter((directory) => existsSync(join(repo, 'packages', directory, 'package.json')))
    .map((directory) => JSON.parse(readFileSync(join(repo, 'packages', directory, 'package.json'), 'utf8')) as Manifest)
    .map((manifest) => [manifest.name, manifest]),
)

/** The manifest of the package of packages/ named `name`, refused when there is none: a predicate reading a package renamed away would hold nothing. */
function manifestOf(name: string): Manifest {
  const manifest = manifests.get(name)
  if (manifest === undefined) throw new Error(`no package under packages/ is named ${name}`)
  return manifest
}

/** What `name` declares a consumer installs, its dependencies and its peers, each by its name and range. */
const declared = (name: string): Readonly<Record<string, string>> => {
  const manifest = manifestOf(name)
  return { ...manifest.dependencies, ...manifest.peerDependencies }
}

/**
 * The names the source files of packages/`directory`/src import or export
 * as values from `specifier`, tests aside, each by the name it is exported
 * under: what that package can call of the other. A type imports nothing a
 * program runs, so `import type` and a `type` name are left out. A
 * namespace import, `import * as ai`, and a re-export of everything,
 * `export *`, can call or hand on any value, and are named `*`, so that
 * the list holds them too. A dynamic `import()` is review's. `specifier` is
 * a package's name, which holds no character a pattern reads otherwise.
 */
function valuesFrom(directory: string, specifier: string): readonly string[] {
  const source = join(repo, 'packages', directory, 'src')
  const statement = new RegExp(String.raw`^(?:import|export) \{([^}]*)\} from '${specifier}'`, 'gm')
  const everything = new RegExp(String.raw`^(?:import \* as \w+|export \*(?: as \w+)?) from '${specifier}'`, 'm')
  const names = new Set<string>()
  for (const file of readdirSync(source, { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.ts') || file.endsWith('.test.ts')) continue
    if (everything.test(readFileSync(join(source, file), 'utf8'))) names.add('*')
    for (const [, list = ''] of readFileSync(join(source, file), 'utf8').matchAll(statement))
      for (const name of list.split(',').map((each) => each.trim()))
        if (name !== '' && !name.startsWith('type ')) names.add(name.split(/\s+as\s+/)[0] as string)
  }
  return [...names].sort()
}

/**
 * Each source file of packages/`directory`, tests aside, whose code calls
 * a member named `member`: its comments taken out first, a block and a
 * line's rest after white space, so that a file which says what it calls
 * and no longer calls it is not found.
 */
function calling(directory: string, member: string): readonly string[] {
  const source = join(repo, 'packages', directory, 'src')
  const called = new RegExp(String.raw`\.${member}\(`)
  const code = (file: string): string =>
    readFileSync(join(source, file), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|\s)\/\/.*$/gm, '$1')
  return readdirSync(source, { recursive: true, encoding: 'utf8' }).filter(
    (file) => /\.tsx?$/.test(file) && !/\.(?:test|spec)\.tsx?$/.test(file) && called.test(code(file)),
  )
}

/** What installing `name` installs: what its manifest declares, and what each package of packages/ among them declares in turn. */
function installs(name: string): ReadonlySet<string> {
  const found = new Set<string>()
  const visit = (each: string): void => {
    for (const dependency of Object.keys(declared(each)))
      if (!found.has(dependency)) {
        found.add(dependency)
        if (manifests.has(dependency)) visit(dependency)
      }
  }
  visit(name)
  return found
}

describe('what the start page says Formancy Report does not do yet', () => {
  // "No Excel, CSV or HTML" is true while the renderers published from
  // packages/ are the PDF's and the Word writer (0068), the two the
  // sentence names: a third report-render-* -- a workbook's, a web
  // page's -- fails here until the sentence is read again. A writer named
  // otherwise is review's. report-mcp's render check gives a coding agent
  // each page's printed lines as text (0089), which a host may run too --
  // the install gate's `mcp.ts` does -- to check a render; the sentence
  // names it as the one text written of a report, and says what it is for,
  // read again on 29 November 2026, which review holds of it: a report-mcp
  // built without its render check, read from its built dist, fails here
  // until the sentence is read again.
  test("says no Excel, CSV or HTML while the renderers published are the PDF's and the Word writer, and names the render check while report-mcp has it", () => {
    expect(inputs.packages.filter((name) => name.startsWith('@formancy/report-render-'))).toEqual([
      '@formancy/report-render-docx',
      '@formancy/report-render-pdf',
    ])
    expect(Object.keys(TOOL_DEFINITIONS)).toContain('render_check')
  })

  // "No codes but QR codes" was read against these kinds, the chart among
  // them (0052) and the signing place (0071), neither of which is a code: a
  // kind added later, a barcode among them, fails here until the sentence
  // is read again.
  test("says QR codes are the only codes while report-spec's component kinds are those it was read against", () => {
    expect(COMPONENT_KINDS).toEqual([
      'text',
      'image',
      'qrCode',
      'epcQrCode',
      'line',
      'rectangle',
      'spacer',
      'columns',
      'section',
      'table',
      'chart',
      'signingPlace',
      'pageBreak',
      'keepTogether',
    ])
  })

  // "Latin, Greek and Cyrillic only, with their punctuation and symbols"
  // was read against these blocks, the whole of what report-spec prints: a
  // block added later, of any script, fails here until the sentence is
  // read again. A letter of each script the sentence names is judged as it
  // says, printed or refused.
  test('says only Latin, Greek and Cyrillic print while report-spec refuses the other scripts it is asked about', () => {
    expect(PRINTED_BLOCKS.map(({ block, from, to }) => [block, from, to])).toEqual([
      ['Basic Latin', 0x0000, 0x007f],
      ['Latin-1 Supplement', 0x0080, 0x00ff],
      ['Latin Extended-A', 0x0100, 0x017f],
      ['Latin Extended-B', 0x0180, 0x024f],
      ['IPA Extensions', 0x0250, 0x02af],
      ['Spacing Modifier Letters (before the Bopomofo tone marks)', 0x02b0, 0x02e9],
      ['Spacing Modifier Letters (after the Bopomofo tone marks)', 0x02ec, 0x02ff],
      ['Combining Diacritical Marks', 0x0300, 0x036f],
      ['Greek and Coptic (before the Coptic letters)', 0x0370, 0x03e1],
      ['Greek and Coptic (after the Coptic letters)', 0x03f0, 0x03ff],
      ['Cyrillic', 0x0400, 0x04ff],
      ['Cyrillic Supplement', 0x0500, 0x052f],
      ['Combining Diacritical Marks Extended', 0x1ab0, 0x1aff],
      ['Cyrillic Extended-C', 0x1c80, 0x1c8f],
      ['Phonetic Extensions', 0x1d00, 0x1d7f],
      ['Phonetic Extensions Supplement', 0x1d80, 0x1dbf],
      ['Combining Diacritical Marks Supplement', 0x1dc0, 0x1dff],
      ['Latin Extended Additional', 0x1e00, 0x1eff],
      ['Greek Extended', 0x1f00, 0x1fff],
      ['General Punctuation', 0x2000, 0x206f],
      ['Superscripts and Subscripts', 0x2070, 0x209f],
      ['Currency Symbols', 0x20a0, 0x20cf],
      ['Combining Diacritical Marks for Symbols', 0x20d0, 0x20ff],
      ['Letterlike Symbols', 0x2100, 0x214f],
      ['Number Forms', 0x2150, 0x218f],
      ['Arrows', 0x2190, 0x21ff],
      ['Mathematical Operators', 0x2200, 0x22ff],
      ['Miscellaneous Technical', 0x2300, 0x23ff],
      ['Control Pictures', 0x2400, 0x243f],
      ['Optical Character Recognition', 0x2440, 0x245f],
      ['Enclosed Alphanumerics', 0x2460, 0x24ff],
      ['Box Drawing', 0x2500, 0x257f],
      ['Block Elements', 0x2580, 0x259f],
      ['Geometric Shapes', 0x25a0, 0x25ff],
      ['Miscellaneous Symbols', 0x2600, 0x26ff],
      ['Dingbats', 0x2700, 0x27bf],
      ['Miscellaneous Mathematical Symbols-A', 0x27c0, 0x27ef],
      ['Supplemental Arrows-A', 0x27f0, 0x27ff],
      ['Supplemental Arrows-B', 0x2900, 0x297f],
      ['Miscellaneous Mathematical Symbols-B', 0x2980, 0x29ff],
      ['Supplemental Mathematical Operators', 0x2a00, 0x2aff],
      ['Miscellaneous Symbols and Arrows', 0x2b00, 0x2bff],
      ['Latin Extended-C', 0x2c60, 0x2c7f],
      ['Cyrillic Extended-A', 0x2de0, 0x2dff],
      ['Supplemental Punctuation', 0x2e00, 0x2e7f],
      ['Cyrillic Extended-B', 0xa640, 0xa69f],
      ['Modifier Tone Letters', 0xa700, 0xa71f],
      ['Latin Extended-D', 0xa720, 0xa7ff],
      ['Latin Extended-E', 0xab30, 0xab6f],
      ['Private Use Area', 0xe000, 0xf8ff],
      ['Alphabetic Presentation Forms (the Latin ligatures)', 0xfb00, 0xfb06],
      ['Combining Half Marks', 0xfe20, 0xfe2f],
      ['Arabic Presentation Forms-B (the byte-order mark)', 0xfeff, 0xfeff],
      ['Specials (the object replacement and replacement characters)', 0xfffc, 0xfffd],
    ])
    // é, λ and ж.
    const prints = [0x00e9, 0x03bb, 0x0436]
    // Hebrew's alef, Arabic's beh, Devanagari's ka, Thai's ko kai, the Han
    // character 中 and katakana's a.
    const refuses = [0x05d0, 0x0628, 0x0915, 0x0e01, 0x4e2d, 0x30a2]
    expect(prints.map(judged)).toEqual(prints.map((point) => [String.fromCodePoint(point), undefined]))
    expect(refuses.map(judged)).toEqual(refuses.map((point) => [String.fromCodePoint(point), 'script']))
  })

  // "No published PDF viewer" is true while no package published from
  // packages/ is one: a package published with viewer in its name fails
  // here, naming it, until the sentence is read again. A viewer named
  // otherwise is review's.
  test('says no viewer is published while no published package is one', () => {
    expect(inputs.packages.filter((name) => /viewer/.test(name))).toEqual([])
  })

  // "No AI at print time" is true while no package an application prints
  // a report with -- the runtime, either renderer, report-signing --
  // installs report-ai, itself or through a package of packages/: one
  // that did fails here, naming it, until the sentence is read again (0097
  // replaced "No problem explained with a fix in its place" with it). The
  // published packages beside report-ai that take it are three, and none
  // is one an application prints with; report-mcp draws a PDF with the
  // renderer for its render check, at design time, for an agent (0089),
  // which review holds against "at print time". Its second sentence says
  // what both builders ask for:
  // report-ai's REQUEST_KINDS, read from its built dist, is the
  // translation and the change (0085, 0095), a fix being a change (0097),
  // so a kind added fails here until the sentence is read again (0083 held
  // the list empty). The builders' editor model, report-builder-core,
  // calls the translation's run and proposal and a stop (0086), the
  // change's run, its proposal and its holder (0095), and a fix's rule,
  // request, verdict and the problem followed into a report that moved
  // (0097), its description read by the scenarios alone, never the turn itself, `askChecked`, with which it could ask a
  // kind of its own; and, for the shared scenarios that carry a turn by
  // hand (0087), makes a relay, which asks nothing of its own, and reads
  // the request each shows from the translation's and the change's, a
  // fix's description among it, which ask nothing at all. Each builder's
  // code calls the editor's `askTranslation`, `askChange` and `askFix`,
  // the one way each is asked, read with its comments taken out: a builder
  // whose code no longer calls one fails here, whatever its comments still
  // say. A call is all this reads. Angular's parts call Ask in files of
  // their own, which a builder that no longer drew them would keep, so
  // that each builder draws both parts and the Fix is held by its own
  // suites, its scenarios and its parts' tests, and Angular's parts.test,
  // not here. Report's server,
  // report-server (0084), takes the briefings it asks its embedder's model
  // under, by REQUEST_KINDS' kinds, and the bound its body is held to,
  // never a run. report-mcp (0088) takes the translation's request, its
  // bound on places, its briefing's digest, and its reader and proposal,
  // which an agent's own model answers outside the builders, and never a
  // run either. Another package taking report-ai, or another of its values
  // called, fails here until the sentence is read again. The sentence's last
  // clause says what is outside the builders: report-mcp's prompts, which
  // an agent's own model reads (0088), to write a template from a
  // description and to translate one, the latter through the request
  // report-ai makes. They are read from its built dist too, so a prompt
  // added fails here until the sentence is read again. A package that
  // asked a model through code of its own is review's.
  test("says no AI is at print time while no package an application prints with installs report-ai, which asks for missing words and a described change's commands alone, both builders ask for both and for a fix through their editor model, the server takes its briefings and report-mcp its request and reader, and report-mcp offers the prompts the sentence names", () => {
    expect(inputs.packages).toEqual(expect.arrayContaining(['@formancy/report-ai', '@formancy/report-mcp']))
    for (const printer of ['@formancy/report-runtime', '@formancy/report-render-pdf', '@formancy/report-render-docx', '@formancy/report-signing']) {
      expect(inputs.packages).toContain(printer)
      expect(installs(printer).has('@formancy/report-ai'), `${printer} installs report-ai`).toBe(false)
    }
    expect(REQUEST_KINDS).toEqual(['translation', 'change'])
    expect(Object.keys(PROMPTS).sort()).toEqual(['translate_a_report', 'write_a_report'])
    expect(inputs.packages.filter((name) => name !== '@formancy/report-ai' && Object.hasOwn(declared(name), '@formancy/report-ai'))).toEqual([
      '@formancy/report-builder-core',
      '@formancy/report-mcp',
      '@formancy/report-server',
    ])
    expect(valuesFrom('report-builder-core', '@formancy/report-ai')).toEqual([
      'askForChange',
      'changeRequest',
      'createRelay',
      'createStop',
      'fixDescription',
      'fixProblemIn',
      'fixRefusal',
      'fixRequest',
      'fixVerdict',
      'holdChange',
      'proposeChange',
      'proposeTranslation',
      'translateMissing',
      'translationRequest',
    ])
    for (const builder of ['report-builder-react', 'report-builder-angular'])
      for (const ask of ['askTranslation', 'askChange', 'askFix']) expect(calling(builder, ask), `${builder} calls ${ask}`).not.toEqual([])
    expect(valuesFrom('report-mcp', '@formancy/report-ai')).toEqual([
      'MAX_PLACES',
      'briefingDigest',
      'checkTranslation',
      'proposeTranslation',
      'readAnswer',
      'translationRequest',
    ])
    expect(valuesFrom('report-server', '@formancy/report-ai')).toEqual([
      'MAX_MODEL_REQUEST_BYTES',
      'REQUEST_KINDS',
      'briefingDigest',
      'heldModelUser',
      'isRequestKind',
      'modelBriefing',
    ])
  })

  // "No consistent read from Formancy Data" is true while the one package
  // published from packages/ that reads Formancy Data reads it through
  // @formancy/data-client at exactly 0.10.0, which has no snapshot export,
  // reads a report's header, rows and labels request by request, and asks
  // each page after the last row of the one before, so that a row that
  // moves in the order can be left out, and when it is the last row of a
  // page, so can every row between its old place and its new, while a row
  // read twice refuses the read (0016): a later client, or another package
  // reading Data through one, fails here until the sentence is read again.
  // The sentence says it of the newest release, 0.7.0, and of the source
  // on GitHub, both of which read 0.10.0; what a release reads is that
  // release's and changes with none of this checkout's code, so
  // START_STATUS sends it back at the next release.
  test("says a read from Formancy Data is best-effort while the data provider alone reads it, through Data's 0.10.0 client", () => {
    const readers = inputs.packages.flatMap((name) => {
      const range = declared(name)['@formancy/data-client']
      return range === undefined ? [] : [[name, range]]
    })
    expect(readers).toEqual([['@formancy/report-data-provider', '0.10.0']])
  })

  // "No render jobs: Formancy Report prints no PDF on a server of its own"
  // is true while the server it publishes installs neither the runtime nor
  // the renderer, nor anything the renderer takes from npm to draw with: a
  // server that takes one of them, itself or through report-server-core,
  // fails here, naming it, until the sentence is read again. A server
  // published under another name is review's, and so is one that prints
  // with a library the renderer does not take -- pdf-lib, a headless
  // browser -- which passes here. report-mcp, "a server of Report's own"
  // (0088), prints a PDF for its render check in the process an agent's
  // client launches, and hands it to no application, only its lines
  // (0089): the sentence says "for your application", read again on 28
  // November 2026, which review holds of it.
  test('says no PDF is printed on a server of its own while the server installs neither the runtime nor the renderer', () => {
    const drawsWith = Object.keys(declared('@formancy/report-render-pdf')).filter((name) => !manifests.has(name))
    const printing = ['@formancy/report-runtime', '@formancy/report-render-pdf', ...drawsWith]
    expect(inputs.packages).toContain('@formancy/report-server')
    expect([...installs('@formancy/report-server')].filter((name) => printing.includes(name))).toEqual([])
  })

  // "The report format is still a draft: a report written now is not
  // promised to be read by a later release", the status section's, is
  // true while report-spec reads version 0, the draft (0004): the release
  // that freezes the format makes it 1, and fails here until the sentence
  // is read again. The page is held to saying it, in every language, so
  // the predicate holds a sentence that is there.
  test('says the report format is still a draft while report-spec reads version 0', () => {
    expect(REPORT_SPEC_VERSION).toBe('0')
    for (const page of productPages) {
      const format = collapsed(PRODUCT_COPY[page.language].status.format)
      const status = page.document.querySelector('section[aria-labelledby="status"]')
      // An empty sentence would be contained in every text.
      expect([page.language, format === '']).toEqual([page.language, false])
      expect([page.language, collapsed(status?.textContent)]).toEqual([page.language, expect.stringContaining(format)])
    }
  })

  // A predicate whose sentence the page no longer says would pass while
  // holding nothing.
  test('says each sentence a predicate here holds', () => {
    expect(LIMIT_ORDER).toEqual(expect.arrayContaining(['data', 'formats', 'codes', 'scripts', 'viewer', 'jobs', 'ai']))
  })

  // A limit the copy words and LIMIT_ORDER leaves out would never print,
  // and one it lists twice would print twice.
  test('orders every limit the copy words, each once', () => {
    for (const language of LANGUAGES) expect([language, [...LIMIT_ORDER].sort()]).toEqual([language, Object.keys(LIMITS_COPY[language].items).sort()])
  })

  // A limit said in one language and not in another tells two readers two
  // things, and a limit or a heading with no words prints an empty line; and
  // the absences, said without the roadmap, leave a reader to guess whether
  // one of them is meant to come.
  test('lists every limit in LIMIT_ORDER, in every language, and links the roadmap', () => {
    expect(productPages).toHaveLength(LANGUAGES.length)
    for (const page of productPages) {
      const section = page.document.querySelector('section[aria-labelledby="limits"]')
      const items = [...(section?.querySelectorAll('li') ?? [])].map((item) => collapsed(item.textContent))
      expect([page.language, items]).toEqual([page.language, LIMIT_ORDER.map((key) => collapsed(LIMITS_COPY[page.language].items[key]))])
      expect([page.language, items.filter((text) => text === '')]).toEqual([page.language, []])
      expect([page.language, collapsed(section?.querySelector('h2#limits')?.textContent) === '']).toEqual([page.language, false])
      const roadmap = section?.querySelectorAll(`a[href="${inputs.repository}/blob/main/docs/roadmap.md"]`)
      expect([page.language, roadmap?.length]).toEqual([page.language, 1])
    }
  })
})

describe('what the React and Angular pages say their builders do not do yet', () => {
  // "The editor's own words are in English, German (Switzerland) and
  // French (Switzerland) only, not yet Italian", both pages' in every
  // language, is true while builder-core's editor speaks those three
  // languages, read from its built dist: an editor given Italian, or
  // another language, fails here until the sentence is read again. "The
  // design view does not draw a chart or a signing place as the PDF prints
  // it: each is one box" (0093, 0094) replaced, for 0.4.0, the sentence
  // that the newest release had no chart in its palette, and speaks of a
  // chart a person adds there: it holds while an editor of builder-core,
  // over a report with detail rows, offers a chart in its palette, a
  // default chart and no reason it has none; a palette that withholds the
  // chart again, as it did before 0093, or offers it only as unavailable,
  // fails here. That the design view draws each as one box so named is
  // builder-core's suite's, and what a release holds is that release's,
  // which REACT_STATUS and ANGULAR_STATUS send back at the next. That each
  // page still says the sentences is review's: the items are words and no
  // key.
  test("says the editor is not yet Italian while builder-core speaks English, German and French alone, and that the source's palette offers a chart", () => {
    expect(EDITOR_LOCALES).toEqual(['en', 'de-CH', 'fr-CH'])
    const opening = openReportSession({
      ...emptyReport('sales', 'Sales', 'en'),
      datasets: {
        detail: {
          id: 'sales-lines',
          fields: [
            { id: 'region', type: 'string', label: 'Region', nullable: false },
            { id: 'amount', type: 'decimal', label: 'Amount', nullable: false, scale: 2 },
          ],
        },
      },
    })
    if (!opening.ok) throw new Error('a report with detail rows does not open')
    const chart = createReportEditor(opening.session, { locale: 'en' })
      .state()
      .palette.find((entry) => entry.kind === 'chart')
    expect([chart?.component?.kind, chart?.unavailable]).toEqual(['chart', undefined])
  })
})

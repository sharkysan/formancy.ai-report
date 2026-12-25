/**
 * report-builder.css, read as text with its imports resolved: what it may
 * colour with and what it may select. The file dresses both builders, so it
 * may target only what both render -- the `data-report-part` hooks and
 * their `data-*` states -- and colour only through the workbench's `--wb-*`
 * variables, so the Studio recolours the editor by setting those and never
 * by overriding a rule.
 *
 * The entry a host imports holds its header, an `@import` of each part in
 * `styles/` and one rule of its own; the parts hold the rest, a file per
 * reason to change. Every check below reads the entry as a bundler builds
 * it, each import replaced by the part it names, so a rule cannot pass by
 * standing in a part the checks did not read.
 */
import entry from '../report-builder.css?raw'
import { describe, expect, test } from 'vitest'
import { REPORT_ATTRIBUTES, REPORT_PARTS, WORKBENCH_CLASSES } from './parts.js'
import { ONE_PANE } from './toolbar.js'

/**
 * The variables formancy.ai 0.5.0's `packages/themes/workbench.css` defines,
 * read from the file at that tag, and every release's through 0.15.0: they
 * did not change between the tags. Typed here because `@formancy/themes` is
 * not a dependency of this package.
 */
const WORKBENCH_VARIABLES = [
  '--wb-ink',
  '--wb-bench',
  '--wb-panel',
  '--wb-surface',
  '--wb-rule',
  '--wb-muted',
  '--wb-signal',
  '--wb-derived',
  '--wb-invalid',
  '--wb-ok',
  '--wb-caution',
  '--wb-sans',
  '--wb-mono',
]

/**
 * What 0.17.0's workbench.css and room.css set besides (formancy.ai 0292),
 * the release the Studio pins. No manifest here holds a host to it, so each
 * is read with what stands in for it: 0.17.0's own rules read `--wb-chosen`
 * so, which its workbench leaves to the room.
 */
const SINCE_THE_LIGHT_ROOM = ['--wb-field-edge', '--wb-chosen']

/** CSS's named colours (CSS Color 4), which are colour literals as much as `#fff` is. */
const NAMED_COLOURS = `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue
chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta
darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink
deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey
honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow
lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime
limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen
mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid
palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue
saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle
tomato turquoise violet wheat white whitesmoke yellow yellowgreen`.split(/\s+/)

/** The selectors of one rule's list, split at its own commas and not at those inside a pseudo-class's parentheses. */
function selectorsOf(list: string): string[] {
  const found: string[] = []
  let depth = 0
  let start = 0
  for (let at = 0; at < list.length; at += 1) {
    const char = list[at]
    if (char === '(') depth += 1
    else if (char === ')') depth -= 1
    else if (char === ',' && depth === 0) {
      found.push(list.slice(start, at).trim())
      start = at + 1
    }
  }
  return [...found, list.slice(start).trim()]
}

/** The text without comments, which may name a colour in prose. */
function uncommented(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '')
}

/** The text with every `var(--x, fallback)` cut to `var(--x)`: a fallback may hold a literal, and is the one place one may stand. */
function withoutFallbacks(text: string): string {
  let out = ''
  let at = 0
  for (;;) {
    const start = text.indexOf('var(', at)
    if (start === -1) return out + text.slice(at)
    let depth = 0
    let comma = -1
    let end = start + 4
    for (; end < text.length; end += 1) {
      const char = text[end]
      if (char === '(') depth += 1
      else if (char === ')') {
        if (depth === 0) break
        depth -= 1
      } else if (char === ',' && depth === 0 && comma === -1) comma = end
    }
    out += text.slice(at, start) + (comma === -1 ? text.slice(start, end + 1) : `${text.slice(start, comma)})`)
    at = end + 1
  }
}

/** The colour literals in `text`: hex, colour functions and named colours. */
function colourLiterals(text: string): string[] {
  const found: string[] = []
  for (const match of text.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) found.push(match[0])
  for (const match of text.matchAll(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/gi)) found.push(match[0])
  // Only in declaration values: a selector or a property name is not a colour.
  for (const declaration of text.matchAll(/:\s*([^;{}]+);/g)) {
    for (const word of (declaration[1] ?? '').toLowerCase().matchAll(/[a-z]+/g)) if (NAMED_COLOURS.includes(word[0])) found.push(word[0])
  }
  return found
}

/**
 * The parts beside the entry, by their path from it: `./styles/editor.css`.
 * vitest reads each as written (vitest.config.ts includes them); one the
 * directory does not hold is one a host's bundler would not find either.
 */
const PARTS = new Map(
  Object.entries(import.meta.glob<string>('../styles/*.css', { query: '?raw', import: 'default', eager: true })).map(([path, text]) => [
    path.replace(/^\.\.\//, './'),
    text,
  ]),
)

/** The relative paths `text` imports, in order: `@import './styles/editor.css';`. Refuses an import of anything else. */
function importsOf(text: string): string[] {
  return [...uncommented(text).matchAll(/@import\s+([^;]*);/g)].map((match) => {
    const path = /^'(\.\/[^']+\.css)'$/.exec((match[1] ?? '').trim())?.[1]
    if (path === undefined) throw new Error(`an @import the entry may not have: ${match[0]}`)
    return path
  })
}

/** `text` with each of its imports replaced by the part it names: what a bundler builds, and what a host's page applies. */
function resolved(text: string): string {
  return text.replace(/@import\s+'(\.\/[^']+\.css)';/g, (_, path: string) => {
    const part = PARTS.get(path)
    if (part === undefined) throw new Error(`report-builder.css imports ${path}, which is not beside it`)
    return part
  })
}

const css = resolved(entry)
const RULES = uncommented(css)

describe('report-builder.css', () => {
  // vitest gives a test an empty string for a stylesheet it was not told to
  // process, and every check below would pass on nothing; this one fails
  // first (vitest.config.ts includes the file).
  test('is read as written, not as vitest’s empty stand-in', () => {
    expect(entry.startsWith('/*')).toBe(true)
    expect(PARTS.size).toBeGreaterThan(0)
    for (const [path, text] of PARTS) expect(text.startsWith('/*'), path).toBe(true)
    expect(css).toContain("[data-report-part='canvas']")
  })

  // A part the entry does not import dresses nothing, and is published for
  // nothing; one it imports twice cascades twice; and an import of
  // anything but a part beside it -- a package, a URL, a file further away
  // -- is one a host's bundler resolves its own way, or a browser fetches.
  // Each part is imported once, by its path beside the entry, and nothing
  // else is: the parts, in the order they cascade in, are the rules.
  test('imports every part in styles/ once, by its path beside the entry, and nothing else', () => {
    const imported = importsOf(entry)
    expect(imported.length).toBeGreaterThan(0)
    expect(new Set(imported).size).toBe(imported.length)
    expect([...imported].sort()).toEqual([...PARTS.keys()].sort())
    for (const [path, text] of PARTS) expect(importsOf(text), path).toEqual([])
    // A guard on the guard: an import it does not understand is refused, not skipped.
    expect(() => importsOf("@import url('x.css');")).toThrow(/may not have/)
    expect(() => resolved("@import './styles/nowhere.css';")).toThrow(/not beside it/)
  })

  // A colour typed into the editor's stylesheet is one the Studio cannot
  // recolour through the workbench's variables (CLAUDE.md: "not one rule
  // overridden for colour"), and one that is wrong on a dark bench.
  test('has no colour literal outside a var() fallback', () => {
    expect(colourLiterals(withoutFallbacks(RULES))).toEqual([])
  })

  // The guard itself: it finds each shape of literal it claims to find,
  // and lets a fallback through.
  test('the guard finds every shape of colour literal, and allows a fallback', () => {
    expect(colourLiterals(withoutFallbacks('a { color: #fff; background: rgb(0 0 0); border-color: rebeccapurple; }'))).toEqual([
      '#fff',
      'rgb(',
      'rebeccapurple',
    ])
    expect(colourLiterals(withoutFallbacks('a { color: var(--wb-ink, #17222e); outline-color: var(--wb-signal, rgb(1 2 3)); }'))).toEqual([])
    expect(colourLiterals(withoutFallbacks('[data-report-part="red"] { color: var(--wb-ink); }'))).toEqual([])
  })

  // A variable the workbench does not define is a colour nobody sets: the
  // rule draws in the browser's default, on every theme.
  test('reads only the workbench’s variables', () => {
    const used = new Set([...RULES.matchAll(/var\(\s*(--[\w-]+)/g)].map((match) => match[1]))
    expect(used.size).toBeGreaterThan(0)
    for (const name of used) expect([...WORKBENCH_VARIABLES, ...SINCE_THE_LIGHT_ROOM], name).toContain(name)
  })

  // On a page whose workbench is older than the light room, a border whose
  // colour nobody sets is no border: every field of the properties lost the
  // line that says where to type.
  test('reads what the light room added with what an older workbench has for it', () => {
    for (const name of SINCE_THE_LIGHT_ROOM) {
      const reads = [...RULES.matchAll(new RegExp(`var\\(\\s*${name}\\s*(.)`, 'g'))]
      expect(reads.length, name).toBeGreaterThan(0)
      for (const read of reads) expect(read[1], read[0]).toBe(',')
    }
  })

  // Somebody reads these words all day (formancy.ai 0292): the upstream
  // builders set nothing smaller than 13 pixels from 0.17.0, and ours beside
  // them stood at 10 to 12. The rulers' figures alone are smaller, on a
  // ruler 20 pixels wide.
  test('sets nothing smaller than 13 pixels but the rulers’ figures', () => {
    const small = [...RULES.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, selector = '', body = '']) =>
      [...body.matchAll(/(?<![\w-])font(?:-size)?:[^;]*?([\d.]+)rem/g)].filter((size) => Number(size[1]) < 0.8125).map(() => selector.trim()),
    )
    expect(small).toEqual(["[data-report-part='ruler']"])
    expect(RULES).not.toMatch(/text-transform:\s*uppercase/)
  })

  // A part the builders do not render is a rule that dresses nothing, and
  // usually a part renamed in one place only.
  test('styles only parts the builders render', () => {
    const styled = new Set([...RULES.matchAll(/data-report-part\s*=\s*['"]([^'"]+)['"]/g)].map((match) => match[1]))
    expect(styled.size).toBeGreaterThan(0)
    for (const part of styled) expect(REPORT_PARTS, part).toContain(part)
  })

  // Every attribute it selects by is one the builders set; a framework's
  // own class -- React's or Angular's -- would dress one builder and not
  // the other.
  test('selects by the builders’ data attributes and the workbench’s shell classes only', () => {
    for (const match of RULES.matchAll(/\[\s*([\w-]+)/g)) expect(REPORT_ATTRIBUTES, match[1]).toContain(match[1])
    const classes = new Set([...RULES.replace(/\[[^\]]*\]/g, '').matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((match) => match[1]))
    for (const name of classes) expect(Object.values(WORKBENCH_CLASSES), name).toContain(name)
  })

  // The payment part's band is placed by the left, top, width and height
  // the state gives it, which only an absolutely positioned box obeys:
  // undressed, it would stand in the sheet's flow over the report header,
  // whatever its numbers said. It is drawn as a region's band is, by the
  // same rules -- placed, outlined, its label above it -- and tinted as an
  // empty one is: room nothing in the regions may take.
  test('dresses the payment part’s band by every rule that dresses a region’s', () => {
    const selectors = [...RULES.matchAll(/([^{}]+)\{/g)].map((match) => (match[1] ?? '').trim())
    const regions = selectors.filter((selector) => selector.includes("[data-report-part='region']"))
    expect(regions.length).toBeGreaterThanOrEqual(3)
    for (const selector of regions) expect(selector).toContain("[data-report-part='payment-part']")
  })

  // The band is what a pointer selects the bill by (0039), as a box is a
  // component's: selected, it is drawn as a selected box is, and the count
  // of its problems stands at its corner as a box's does. A band left out
  // of those rules would be selected with nothing on the sheet to say so,
  // and its badge would stand in the flow over the report header. A
  // selected container's label is no part of the band, which holds none.
  test('dresses a selected payment part’s band, and its badge, by the rules that dress a selected box’s', () => {
    const selectors = [...RULES.matchAll(/([^{}]+)\{/g)].map((match) => (match[1] ?? '').trim())
    const selectedBoxes = selectors.filter(
      (selector) =>
        selector.includes("[data-report-part='box']") && selector.includes("[data-selected='true']") && !selector.endsWith("> [data-report-part='box-label']"),
    )
    const badges = selectors.filter((selector) => selector.includes("[data-report-part='box']") && selector.endsWith("> [data-report-part='badge']"))
    expect(selectedBoxes.length).toBeGreaterThanOrEqual(1)
    expect(badges.length).toBeGreaterThanOrEqual(1)
    for (const selector of [...selectedBoxes, ...badges]) expect(selector).toContain("[data-report-part='payment-part']")
  })

  // The count of a box's problems stands at its top end, where the label of
  // the container around it stands over it: "Columns" lay on the lower half
  // of the 1 beside a heading nobody could render, and axe could not tell
  // its colour (0125). The label leaves the corner while a box counts one,
  // and only then: moved in for good, it lay on the label of what stands
  // under it in a narrow column.
  test('leaves the corner of a container to a count of problems, while there is one', () => {
    const moved = [...RULES.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(
      ([, selector, body]) => /inset-inline-end:\s*1\.25rem/.test(body ?? '') && (selector ?? '').includes('box-label'),
    )
    expect(moved).toHaveLength(1)
    const selector = moved[0]?.[1] ?? ''
    for (const kind of ['section', 'columns', 'keepTogether', 'table']) expect(selector).toContain(`[data-kind='${kind}']`)
    expect(selector).toContain(":has(> [data-report-part='badge'])")
    expect(selector).toContain(":has(~ [data-report-part='box'] > [data-report-part='badge'])")
  })

  // A container no taller than two labels -- a columns block of one line,
  // as each of the e-invoice starter's totals is (0044) -- has its own
  // label at its top end on the same line as the label of what stands at
  // the top of its last column; drawn, one covered the other, and axe could
  // not tell the colour behind either. Such a container draws no label of
  // its own, as a box shorter than its label draws none.
  test('draws no label of its own on a container no taller than two labels', () => {
    const queries = [...RULES.matchAll(/@container\s*\(height < ([\d.]+)rem\)\s*\{([^@]*?)\}\s*\}/g)].map((match) => ({
      height: Number(match[1]),
      body: match[2] ?? '',
    }))
    const containers = queries.filter((query) => query.height >= 1.75 && /\[data-kind='columns'\][^{]*>\s*\[data-report-part='box-label'\]/.test(query.body))
    expect(containers.length).toBe(1)
    expect(containers[0]?.body).toMatch(/display:\s*none/)
    for (const kind of ['section', 'columns', 'keepTogether', 'table']) expect(containers[0]?.body).toContain(`[data-kind='${kind}']`)
  })

  // A container's label stands at its top end, above the boxes inside it
  // (0019), where the box at the top of its last column -- the owner's
  // date in the flat handover's columns block of two places -- stands
  // under part of it; selected, that box's tint lay under half the label,
  // and axe could not tell the colour behind it (0094). The label stands
  // on a ground that hides what is under it: the sheet's own, and the
  // selected tint over the sheet where the container itself is selected,
  // the tint read from the rule that tints a selected box, so the two
  // cannot drift apart.
  test('draws a container’s label on the sheet’s own ground, and the selected tint over it where the container is selected', () => {
    const rules = [...RULES.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map((match) => ({ selector: (match[1] ?? '').trim(), body: match[2] ?? '' }))
    const ground = (selected: boolean) =>
      rules
        .filter((rule) =>
          selectorsOf(rule.selector).some(
            (selector) =>
              /\[data-kind='columns'\].*>\s*\[data-report-part='box-label'\]$/.test(selector) && selector.includes("[data-selected='true']") === selected,
          ),
        )
        .flatMap((rule) => [...rule.body.matchAll(/background:\s*([^;]+);/g)].map((match) => match[1]?.trim()))
    const sheet = rules
      .find((rule) => rule.selector === "[data-report-part='sheet']")
      ?.body.match(/background:\s*([^;]+);/)?.[1]
      ?.trim()
    const tint = rules
      .find((rule) => rule.selector.includes("[data-report-part='box']") && rule.selector.includes("[data-selected='true']") && /background:/.test(rule.body))
      ?.body.match(/background:\s*color-mix\(in srgb, var\(--wb-signal\) (\d+)%, transparent\);/)?.[1]
    expect(sheet).toBe('var(--wb-surface)')
    expect(tint).toBeDefined()
    expect(ground(false)).toEqual([sheet])
    expect(ground(true)).toEqual([`color-mix(in srgb, var(--wb-signal) ${String(tint)}%, ${String(sheet)})`])
  })

  // A table's own label sits at its top end on its first line, and its
  // columns stand side by side under it, each with its label at its top
  // start: the last column's label, as wide as the column -- "Betrag
  // (goods/amount)", where two tables end in "Betrag" -- printed over the
  // table's on that line, and the browser gate's axe could not tell the
  // colour behind it (0064). A column's label stands on the line under the
  // table's, one label's height down, and a column too short to hold it
  // there draws none, as a box shorter than its label draws none.
  test('draws a table column’s label on the line under its table’s, and none in a column shorter than two labels', () => {
    const LABEL = "[data-report-part='box'][data-kind='tableColumn'] > [data-report-part='box-label']"
    const rules = [...RULES.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map((match) => ({ selector: (match[1] ?? '').trim(), body: match[2] ?? '' }))
    const placed = rules.filter((rule) => rule.selector === LABEL)
    expect(placed.map((rule) => rule.body.match(/inset-block-start:\s*([\d.]+rem)/)?.[1])).toContain('0.875rem')
    const label = rules.find((rule) => rule.selector === "[data-report-part='box-label']")
    expect(label?.body).toMatch(/padding: 0 0\.25rem 0\.0625rem;[^}]*font:\s*0\.8125rem\/0\.8125rem /)
    const queries = [...RULES.matchAll(/@container\s*\(height < ([\d.]+)rem\)\s*\{([^@]*?)\}\s*\}/g)].map((match) => ({
      height: Number(match[1]),
      body: match[2] ?? '',
    }))
    const short = queries.filter((query) => query.body.includes(LABEL))
    expect(short.map((query) => [query.height, /display:\s*none/.test(query.body)])).toEqual([[1.75, true]])
  })

  // A group's button with nowhere to go -- the first VAT category's Move
  // up (0044) -- and a model's translation's -- Apply with nothing
  // accepted (0086) -- is aria-disabled and still sent, as a tool is: drawn
  // otherwise than a tool, it would look like one that does something, and
  // hovered otherwise, like one that wakes. Every selector that dresses an
  // unavailable tool, its state and pseudo-class kept -- `:hover` among
  // them -- stands in its rule with the group's button's counterpart and
  // the translation's.
  // Each rule's list is read selector by selector, split at its own commas
  // and not at those inside `:is()`, since one selector of a list taken
  // away leaves the list's text holding the others.
  test('draws a group’s unavailable button, and a model’s translation’s, as an unavailable tool is drawn, hovered or not', () => {
    const DISABLED = "button[aria-disabled='true']"
    const lists = [...RULES.matchAll(/([^{}]+)\{/g)].map((match) => selectorsOf((match[1] ?? '').trim()))
    const tools = lists.flatMap((list) =>
      list.filter((selector) => selector.includes("[data-report-part='toolbar']") && selector.includes(DISABLED)).map((selector) => ({ selector, list })),
    )
    expect(tools.length).toBeGreaterThanOrEqual(2)
    for (const { selector, list } of tools) {
      const state = selector.slice(selector.indexOf(DISABLED) + DISABLED.length)
      expect(list, selector).toContain(`[data-report-part='property-group'] > ${DISABLED}${state}`)
      expect(list, selector).toContain(`[data-report-part='translation'] ${DISABLED}${state}`)
    }
  })

  // Which panes the toolbar's switch says are shown depends on whether the
  // stylesheet shows one at a time, which the builders learn by asking the
  // window the same query (0103). The two written apart, the switch would
  // say all four are shown on a screen that draws one.
  test('shows one pane at a time by the query the toolbar’s switch asks', () => {
    const queries = [...RULES.matchAll(/@media\s*([^{]+?)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)]
    const onePane = queries.filter((match) => match[2]?.includes('[data-panel=')).map((match) => match[1])
    expect(onePane.length).toBeGreaterThan(0)
    expect(new Set(onePane)).toEqual(new Set([ONE_PANE]))
  })

  // The tools' borders are the switch's alone: a tool drawn as a pill of
  // its own is the wall of equal buttons 0103 took down, and an unavailable
  // one's border, set by the rule every unavailable button shares, would
  // draw it again whenever nothing is selected.
  test('draws a tool without a border of its own', () => {
    const rules = [...RULES.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map((match) => ({ selectors: selectorsOf((match[1] ?? '').trim()), body: match[2] ?? '' }))
    const tool = rules.filter((rule) => rule.selectors.includes("[data-report-part='tool-group'] > button"))
    expect(tool.map((rule) => /border:\s*0;/.test(rule.body))).toContain(true)
  })

  // A row accepted is its toggle pressed (0086), drawn by the rule that
  // draws a run's pressed Subscript, one list, as an unavailable button is
  // drawn by the unavailable tool's: a toggle drawn otherwise looks like a
  // button that did nothing, and the review's one cue for a sighted person
  // of what Apply will write is that it looks on. Every rule that dresses a
  // run's pressed button dresses the toggle in the same list, and no rule
  // dresses the toggle alone.
  test('draws an accepted row’s toggle by the rules that draw a run’s pressed button', () => {
    const RUN = "[data-report-part='property-group'] > button[aria-pressed='true']"
    const TOGGLE = "[data-report-part='translation-review'] button[aria-pressed='true']"
    const lists = [...RULES.matchAll(/([^{}]+)\{/g)].map((match) => selectorsOf((match[1] ?? '').trim()))
    const runs = lists.filter((list) => list.includes(RUN))
    expect(runs.length).toBeGreaterThanOrEqual(1)
    for (const list of runs) expect(list).toContain(TOGGLE)
    expect(lists.filter((list) => list.some((selector) => selector.includes("[data-report-part='translation-review'] button[aria-pressed")))).toEqual(runs)
  })

  // A turn a person carries says its sentences in the ink and its own live
  // region muted, as the part's own live region reads (0087): a rule for
  // the turn's paragraphs that reached the live region would win over the
  // live region's own by its weight and draw it in the ink. Every selector
  // that dresses the turn's paragraphs leaves the live region out, and the
  // live region's own rule draws it muted.
  test('draws a turn’s live region muted, out of reach of the rule for the turn’s sentences', () => {
    const lists = [...RULES.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((match) => ({ selectors: selectorsOf((match[1] ?? '').trim()), body: match[2] ?? '' }))
    const sentences = lists.flatMap(({ selectors }) => selectors.filter((selector) => selector.startsWith("[data-report-part='relay'] > p")))
    expect(sentences.length).toBeGreaterThan(0)
    for (const selector of sentences) expect(selector).toContain(":not([data-report-part='relay-status'])")
    const status = lists.filter(({ selectors }) => selectors.includes("[data-report-part='relay-status']"))
    expect(status.map(({ body }) => /color:\s*var\(--wb-muted\)/.test(body))).toEqual([true])
  })

  // The source-size guard counts stylesheets, each file on its own; the
  // editor's chrome is the report-specific part only, and the workbench has
  // the rest. A part past the budget is split by its reason to change, as
  // the entry was.
  test('stays under the source-size budget, file by file', () => {
    for (const [path, text] of [['../report-builder.css', entry], ...PARTS] as const) expect(text.split('\n').length, path).toBeLessThanOrEqual(600)
  })
})

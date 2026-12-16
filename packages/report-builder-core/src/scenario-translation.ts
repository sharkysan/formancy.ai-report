/**
 * The builder scenarios about a model's translation of the language edited
 * (0086): Ask pressed in a language that lacks words, the review held, a
 * row's focus selecting where its word stands, two rows accepted and
 * applied as one undo step, and undone; a model's expression that does
 * not compile refused with the compiler's reason, under the rows and never
 * among them; a model that declines saying why, and a run stopped asking
 * nothing more; a word a person wrote while the review was held, Apply
 * refused for it and Review again leaving it out; and a review held once
 * Apply was refused, as a scenario ends, so that axe audits it with its
 * notes, Review again and Discard; and a model's turn carried by hand
 * through a relay (0087): the turn arriving with the keyboard on Copy, the
 * request read from its box, an answer with no object pasted and Use it
 * anyway offered until it is edited, the answer pasted, checked, reviewed,
 * applied and undone. A runner makes a scenario's editor with the model
 * `scenarioModel` gives it.
 *
 * The answers are what a model writes, keyed as report-ai's request keys
 * what it asks -- the title first, then each word in document order, then
 * each expression -- written out here rather than read from the request,
 * which only report-ai builds: a key that moved would fail the scenarios
 * in the core's run of them, against the model alone, before either
 * builder's.
 */
import { createRelay, translationRequest } from '@formancy/report-ai'
import type { RequestKind } from '@formancy/report-ai'
import type { ReportDefinition } from '@formancy/report-spec'
import { languageName } from './languages.js'
import type { EditorState } from './model.js'
import { PROPERTY_ROLES } from './model-properties.js'
import { scenarioReport } from './scenario-report.js'
import type { BuilderScenario, ScenarioQuery, ScenarioStep } from './scenario-steps.js'
import { editorText } from './text.js'
import type { EditorLocale } from './text.js'
import type { EditorModel } from './model-wiring.js'

/** The language every scenario here asks a model for. */
const FRENCH = 'fr-CH'

/** The French of each word the scenario report prints, by the key the request asks it under: its title, the findings, the introduction and the note. */
const WORDS = { w1: 'Visite du site', w2: 'Constatations', w3: 'Présentation', w4: 'Remarque' } as const

/** The expression a report of the second scenario prints words with, and the French a model writes for it that the compiler refuses: a string added to a boolean. */
const STAGE = 'params.draft ? "Draft" : "Final"'
const UNCOMPILED = '"Brouillon" + params.draft'
/**
 * The sentence report-core's compiler refuses it with, in French, as
 * report-ai hands it on: written out here, so that a refusal said in
 * other words, or a reason lost on the way to the notes, fails.
 */
const COMPILER_SAYS = `in ${FRENCH}, no such overload: string + bool`

/** The id of the report the scenarios whose model writes an expression the compiler refuses open: what a test finds them by. */
export const STAGE_REPORT_ID = 'site-visit-stage'

/** What a model writes for the French, as report-ai reads an answer: the language, and a text per key. */
const answer = (expressions: Readonly<Record<string, string>> = {}): string => JSON.stringify({ into: FRENCH, words: WORDS, expressions })

/** Why a model declines: what it writes is an object whose one key is formancy's `DECLINE_KEY`, `declined`, holding this. */
const DECLINED = 'These are names a customer chose, and a name is not translated.'

/** The chat the relay's scenario names, at an address of the reserved `example` domain (RFC 2606). */
const CHAT = { name: 'Example Chat', href: 'https://chat.example/new' } as const

/**
 * The request a relay shows for the French `report` lacks, as one text:
 * the briefing, a blank line and what the run asks, verbatim -- written
 * out here, so that a request trimmed, re-wrapped or cut on its way to the
 * box fails.
 */
function requestFor(report: ReportDefinition): string {
  const made = translationRequest(report, FRENCH)
  if (!made.ok) throw new Error('the scenario report’s request is too large to ask')
  return [made.request.system, '', made.request.user].join('\n')
}

/** `report` written in Swiss French too, with no word in it yet. */
function inFrench(report: ReportDefinition = scenarioReport()): ReportDefinition {
  return { ...report, translations: [{ locale: FRENCH, words: [], expressions: [] }] }
}

/** The scenario report in French too, with a text after the spacer whose expression prints a word of two, as a draft or not. */
function withStage(): ReportDefinition {
  const report = scenarioReport()
  return inFrench({
    ...report,
    id: STAGE_REPORT_ID,
    parameters: [{ id: 'draft', type: 'boolean', label: 'Draft', required: false, default: false }],
    regions: {
      ...report.regions,
      body: [...report.regions.body, { id: 'stage', kind: 'text', content: [{ kind: 'expression', expression: { cel: STAGE } }] }],
    },
  })
}

/** The French the report holds for `word`, if any. */
const frenchOf = (report: ReportDefinition, word: string): string | undefined =>
  report.translations?.find(({ locale }) => locale === FRENCH)?.words.find((entry) => entry.word === word)?.text

/** How many words the report holds in French. */
const frenchWords = (report: ReportDefinition): number => report.translations?.find(({ locale }) => locale === FRENCH)?.words.length ?? -1

/** A scenario's scripted model, and when a runner may look at what the editor did with it. */
export interface ScenarioScript {
  readonly model: EditorModel
  /**
   * Whether a run has come to where the next step may look: none waits,
   * of either kind -- a translation or a described change (0095) -- or
   * one waits on a turn past the script's answers, which it never
   * answers, so that Stop can be pressed.
   */
  settled(state: EditorState): boolean
}

/** The parts whose run waits now: a model's translation under the language edited, and a described change. */
const waiting = (state: EditorState) => [state.translation, state.change].filter((part) => part?.busy === true)

/**
 * The model `scenario`'s editor is made with, or undefined for a scenario
 * with none: each turn it is asked answers the next of the scenario's
 * answers, across every run, and one asked past them waits until its run
 * is stopped or forgotten.
 */
export function scenarioModel(scenario: BuilderScenario): ScenarioScript | undefined {
  if (scenario.model === undefined) return undefined
  if ('relay' in scenario.model) {
    // The steps carry its turn: the step after Ask looks once the turn waits for them, in the part whose run waits.
    const relay = createRelay<RequestKind>()
    return {
      model: { relay, chat: scenario.model.chat },
      settled: (state) => waiting(state).every((part) => part?.relay !== null),
    }
  }
  const { answers } = scenario.model
  let turns = 0
  let holding = false
  return {
    model: {
      ask: (_prompt, turn) => {
        const text = answers[turns]
        turns += 1
        if (text !== undefined) return Promise.resolve(text)
        holding = true
        turn.onCancel(() => {
          holding = false
        })
        return new Promise<string>(() => undefined)
      },
    },
    settled: (state) => waiting(state).length === 0 || holding,
  }
}

/** The scenarios, their names in `locale`. */
export function translationScenarios(locale: EditorLocale): readonly BuilderScenario[] {
  const t = editorText(locale)
  const language = languageName(FRENCH, locale)
  const button = (name: string, pressed?: boolean): ScenarioQuery => ({ role: 'button', name, ...(pressed === undefined ? {} : { pressed }) })
  const ask = (count: number): ScenarioQuery => button(t('translation.ask', { count }))
  const toggle = (text: string, source: string, pressed?: boolean): ScenarioQuery => button(t('translation.acceptOne', { text, source }), pressed)
  const review = (count: number): ScenarioQuery => ({ role: 'region', name: t('translation.heading', { language, count }) })
  /** What the answer says beside its rows: a list of its own, named, after the review. */
  const notes: ScenarioQuery = { role: 'list', name: t('translation.notes') }
  const refused = t('translation.refused', { text: UNCOMPILED, source: STAGE, reason: COMPILER_SAYS })
  const said: ScenarioQuery = { role: 'status', name: t('translation.label') }
  /** The editor's own live region, the one status with no name. */
  const editorSaid: ScenarioQuery = { role: 'status', name: '' }
  const problems: ScenarioQuery = { role: 'status', name: t('pane.problems') }
  const switcher: ScenarioQuery = { role: 'combobox', name: t('language.label') }
  const chooseFrench = (missing: number): ScenarioStep => ({ do: 'choose', ...switcher, option: t('language.missing', { name: language, count: missing }) })
  const ready = (count: number, missing = 0): string =>
    missing === 0
      ? t('translation.status.ready', { count })
      : `${t('translation.status.ready', { count })} ${t('translation.status.stillMissing', { count: missing })}`
  const scenario = (name: string, report: () => ReportDefinition, answers: readonly string[], steps: readonly ScenarioStep[]): BuilderScenario => ({
    name,
    locale,
    report,
    steps,
    model: { answers },
  })
  // A turn a person carries (0087): the relay's region, its boxes and its buttons.
  const relayed: ScenarioQuery = { role: 'region', name: t('relay.title') }
  const copy = button(t('relay.copy'))
  const answerBox: ScenarioQuery = { role: 'textbox', name: t('relay.answer') }
  const check = button(t('relay.check'))
  const anyway = button(t('relay.anyway'))

  return [
    scenario(
      'ask a model for the French a report lacks, accept two words, apply them as one step, and undo',
      inFrench,
      [answer()],
      [
        { expect: 'text', ...problems, text: `${t('pane.problems')} 4` },
        chooseFrench(4),
        { do: 'click', ...ask(4) },
        { expect: 'present', ...review(4) },
        { expect: 'text', ...said, text: ready(4) },
        { expect: 'present', ...toggle(WORDS.w2, 'Findings', false) },
        // One word at a time: the focus moving into a row selects where its word stands, and the design view shows it.
        { do: 'focus', ...toggle(WORDS.w3, 'Introduction') },
        { expect: 'present', role: 'treeitem', name: 'Introduction', selected: true },
        { do: 'press', key: 'Enter' },
        { expect: 'present', ...toggle(WORDS.w3, 'Introduction', true) },
        { do: 'click', ...toggle(WORDS.w2, 'Findings') },
        { expect: 'present', role: 'treeitem', name: 'Findings', selected: true },
        { do: 'click', ...button(t('translation.apply', { count: 2 })) },
        {
          expect: 'document',
          says: 'the two words accepted are written in French, and the two others are not',
          check: (report) => frenchOf(report, 'Findings') === WORDS.w2 && frenchOf(report, 'Introduction') === WORDS.w3 && frenchWords(report) === 2,
        },
        { expect: 'absent', ...review(4) },
        { expect: 'text', ...problems, text: `${t('pane.problems')} 2` },
        { expect: 'text', ...editorSaid, text: t('translation.applied', { language, count: 2, missing: 2 }) },
        // Applied, the keyboard goes to Ask, which asks for the rest, and never to the page.
        { expect: 'focused', ...ask(2) },
        { do: 'press', key: 'z', modifiers: ['Control'] },
        { expect: 'document', says: 'one undo takes both words back', check: (report) => frenchWords(report) === 0 },
        { expect: 'text', ...problems, text: `${t('pane.problems')} 4` },
        { expect: 'present', ...ask(4) },
      ],
    ),
    scenario(
      'a model’s expression that does not compile is refused with the compiler’s reason, and never offered',
      withStage,
      [answer({ e1: UNCOMPILED })],
      [
        chooseFrench(5),
        { do: 'click', ...ask(5) },
        { expect: 'present', ...review(4) },
        { expect: 'text', ...said, text: ready(4, 1) },
        { expect: 'present', ...toggle(WORDS.w4, 'Note', false) },
        { expect: 'absent', ...toggle(UNCOMPILED, STAGE) },
        // In the notes beside the rows, the entry refused and the sentence report-core's compiler refused it with.
        { expect: 'text', ...notes, text: refused },
        { do: 'click', ...button(t('translation.acceptAll')) },
        { do: 'click', ...button(t('translation.apply', { count: 4 })) },
        {
          expect: 'document',
          says: 'the four words are written in French, and the expression is not',
          check: (report) => frenchWords(report) === 4 && report.translations?.find(({ locale: tag }) => tag === FRENCH)?.expressions.length === 0,
        },
        { expect: 'focused', ...ask(1) },
      ],
    ),
    scenario(
      'a model that declines says why, and a run stopped asks nothing more',
      inFrench,
      [JSON.stringify({ declined: DECLINED })],
      [
        chooseFrench(4),
        { do: 'click', ...ask(4) },
        { expect: 'text', ...said, text: t('translation.status.declined', { reason: DECLINED }) },
        { expect: 'absent', ...review(4) },
        { expect: 'absent', ...button(t('translation.stop')) },
        // Asked again, the model is asked a turn it never answers: the run waits, and Stop ends it.
        { do: 'click', ...ask(4) },
        { expect: 'text', ...said, text: t('translation.status.asking', { language }) },
        { expect: 'present', ...ask(4) },
        { do: 'click', ...button(t('translation.stop')) },
        { expect: 'absent', ...button(t('translation.stop')) },
        { expect: 'text', ...said, text: t('translation.status.stopped') },
        { expect: 'focused', ...ask(4) },
        { expect: 'document', says: 'nothing is written in French', unchanged: true, check: (report) => frenchWords(report) === 0 },
      ],
    ),
    scenario(
      'a word a person wrote while the review was held is not overwritten: Apply is refused, and Review again leaves it out',
      inFrench,
      [answer()],
      [
        chooseFrench(4),
        { do: 'click', ...ask(4) },
        { expect: 'present', ...review(4) },
        { do: 'click', role: 'treeitem', name: 'Introduction' },
        { do: 'fill', role: PROPERTY_ROLES.multiline, name: t('field.text'), text: 'Avant-propos' },
        { expect: 'document', says: 'the person’s word is written in French', check: (report) => frenchOf(report, 'Introduction') === 'Avant-propos' },
        { do: 'click', ...button(t('translation.acceptAll')) },
        { do: 'click', ...button(t('translation.apply', { count: 4 })) },
        { expect: 'text', ...said, text: t('translation.status.stale') },
        { expect: 'focused', ...button(t('translation.apply', { count: 4 })) },
        { do: 'click', ...button(t('translation.reviewAgain')) },
        { expect: 'absent', ...toggle(WORDS.w3, 'Introduction') },
        { expect: 'present', ...toggle(WORDS.w2, 'Findings', true) },
        { expect: 'text', ...notes, text: t('translation.dropped.writtenMeanwhile', { list: t('translation.quoted', { text: 'Introduction' }), language }) },
        // Review again's own button is gone: the keyboard goes to Apply, every row that stays still accepted.
        { expect: 'focused', ...button(t('translation.apply', { count: 3 })) },
        { do: 'press', key: 'Enter' },
        {
          expect: 'document',
          says: 'the model’s three words are written beside the person’s',
          check: (report) => frenchWords(report) === 4 && frenchOf(report, 'Introduction') === 'Avant-propos' && frenchOf(report, 'Note') === WORDS.w4,
        },
        // French lacks nothing now, so there is no Ask: the keyboard goes to the language switch.
        { expect: 'focused', ...switcher },
      ],
    ),
    // A review a person is still to act on, held as the scenario ends, so
    // that axe audits it as it stands: its rows, Apply refused and said, the
    // notes beside the rows, Review again and Discard.
    scenario(
      'a review held once Apply was refused keeps its rows, its notes, Review again and Discard',
      withStage,
      [answer({ e1: UNCOMPILED })],
      [
        chooseFrench(5),
        { do: 'click', ...ask(5) },
        { expect: 'present', ...review(4) },
        { do: 'click', role: 'treeitem', name: 'Note' },
        { do: 'fill', role: PROPERTY_ROLES.multiline, name: t('field.text'), text: 'Remarque écrite' },
        { expect: 'document', says: 'the person’s word is written in French', check: (report) => frenchOf(report, 'Note') === 'Remarque écrite' },
        { do: 'click', ...button(t('translation.acceptAll')) },
        { do: 'click', ...button(t('translation.apply', { count: 4 })) },
        { expect: 'text', ...said, text: t('translation.status.stale') },
        { expect: 'present', ...review(4) },
        { expect: 'present', ...toggle(WORDS.w4, 'Note', true) },
        { expect: 'present', ...button(t('translation.reviewAgain')) },
        { expect: 'present', ...button(t('translation.discard')) },
        { expect: 'text', ...notes, text: refused },
        { expect: 'document', says: 'nothing of the model’s is written', check: (report) => frenchWords(report) === 1 },
      ],
    ),
    {
      name: 'carry the model’s turn by hand: the request read from its box, the answer pasted, checked, reviewed, applied and undone',
      locale,
      report: inFrench,
      model: { relay: true, chat: CHAT },
      steps: [
        chooseFrench(4),
        { do: 'click', ...ask(4) },
        // The turn arrived while the part was drawn: the keyboard on Copy, which says which turn of how many it is.
        { expect: 'focused', ...copy },
        // Away to the report's own language and back while it waits: the turn is no news, and the keyboard stays on the switch.
        { do: 'focus', ...switcher },
        { do: 'choose', ...switcher, option: t('language.own', { name: languageName(inFrench().locale, locale) }) },
        { expect: 'absent', ...relayed },
        chooseFrench(4),
        { expect: 'present', ...relayed },
        { expect: 'focused', ...switcher },
        { expect: 'described', ...copy, text: t('relay.turn', { attempt: 1, limit: 3 }) },
        { expect: 'value', role: 'textbox', name: t('relay.request'), value: requestFor(inFrench()) },
        { expect: 'text', ...relayed, text: t('relay.leaves.translation', { language }) },
        { expect: 'present', role: 'link', name: t('relay.open', { name: CHAT.name }) },
        { expect: 'absent', ...anyway },
        // A copy that caught the chat's sentence and not its answer costs a paste, and offers Use it anyway until it is edited.
        { do: 'fill', ...answerBox, text: 'Here is the French you asked for.' },
        { do: 'click', ...check },
        { expect: 'text', role: 'status', name: t('relay.title'), text: t('relay.noObject') },
        { expect: 'present', ...anyway },
        { do: 'fill', ...answerBox, text: answer() },
        { expect: 'absent', ...anyway },
        { do: 'click', ...check },
        // Read as any model's answer is: the review, and the turn gone; the keyboard waited for the review, and is on Apply.
        { expect: 'present', ...review(4) },
        { expect: 'absent', ...relayed },
        { expect: 'focused', ...button(t('translation.apply', { count: 0 })) },
        { do: 'click', ...button(t('translation.acceptAll')) },
        { do: 'click', ...button(t('translation.apply', { count: 4 })) },
        {
          expect: 'document',
          says: 'the four words the pasted answer wrote are written in French',
          check: (report) => frenchWords(report) === 4 && frenchOf(report, 'Findings') === WORDS.w2,
        },
        { do: 'click', ...button(t('action.undo')) },
        { expect: 'document', says: 'one undo takes the four back', check: (report) => frenchWords(report) === 0 },
      ],
    },
  ]
}

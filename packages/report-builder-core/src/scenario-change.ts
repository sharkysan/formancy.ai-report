/**
 * The builder scenarios about a change a person describes in words (0095):
 * the change described and asked for, what a proposal never changes said
 * first, above the rows, a row's focus selecting its subject, rows accepted
 * and applied as one undo step, the keyboard back in the box for the next
 * change, and undone; a row that stands on another refused its toggle in
 * report-core's sentence, said live and describing the toggle, and a row
 * left out taking with it what stood on it, then discarded; a model that
 * declines saying why, and a run stopped asking nothing more; a review
 * made stale by an edit of the person's own, Apply refused, and an undo
 * making it current again; a model's turn carried by hand through a relay
 * (0087), the request read from its box, holding what was selected; and a
 * review held as a scenario ends, so that axe audits it with what never
 * changes, a refused toggle, the notes, Review again and Discard. A runner
 * makes a scenario's editor with the model `scenarioModel` gives it.
 *
 * The answers are what a model writes, each step a command of
 * report-core's registry with its arguments, written out here rather than
 * read from the request, which only report-ai builds; so are the
 * sentences report-core refuses a step with, in its English, which every
 * editor language keeps, so that a refusal said in other words fails in
 * the core's run of the scenarios, against the model alone, before either
 * builder's.
 */
import { changeRequest } from '@formancy/report-ai'
import { openReportSession } from '@formancy/report-core'
import type { ChangeSelection } from '@formancy/report-ai'
import { componentAt } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { languageName } from './languages.js'
import { PROPERTY_ROLES } from './model-properties.js'
import { scenarioReport } from './scenario-report.js'
import type { BuilderScenario, ScenarioQuery, ScenarioStep } from './scenario-steps.js'
import { editorText } from './text.js'
import type { EditorLocale } from './text.js'

/** What the person describes, in the report's own words: a scenario's runner types it into the box. */
const DESCRIBED = 'Set the note smaller, make the spacer taller, and pay to my account.'

/** The account a step of the answer sets, which no change may: SIX's example IBAN. */
const ACCOUNT = 'CH44 3199 9123 0008 8901 2'

/** A step as a model writes it: a command of report-core's registry and its arguments. */
const step = (command: string, ...args: unknown[]) => ({ command, args })

/**
 * The answer most scenarios review: a style declared, the note given it,
 * which stands on the first, the spacer made taller, and the account set,
 * which a described change never does.
 */
const STEPS = [
  step('putStyle', 'small', { size: 9 }),
  step('updateComponent', 'note', 'text', { style: 'small' }),
  step('updateComponent', 'gap', 'spacer', { height: 24 }),
  step('setPaymentAccount', ACCOUNT),
] as const

/** What a model writes for `steps`, as report-ai reads an answer. */
const answer = (steps: readonly unknown[] = STEPS): string => JSON.stringify({ steps })

/**
 * Why report-core refuses the note's style without the style declared, in
 * its English, as report-ai hands it on: written out here, so that a
 * refusal said in other words, or a reason lost on the way to the row,
 * fails.
 */
const UNDECLARED = 'the edit would leave a report that is not valid: "small" is not a style this report declares'

/** Why report-core refuses a step on a component the report does not hold, in its English. */
const NOWHERE = 'no component is "nowhere"'

/** Why a model declines: what it writes is an object whose one key is formancy's `DECLINE_KEY`, `declined`, holding this. */
const DECLINED = 'A report’s account is not something I change.'

/** The chat the relay's scenario names, at an address of the reserved `example` domain (RFC 2606). */
const CHAT = { name: 'Example Chat', href: 'https://chat.example/new' } as const

/** The id of the report the scenario that ends with a review held opens, written in French too: what a test finds it by. */
export const CHANGE_REPORT_ID = 'site-visit-change'

/** The scenario report written in Swiss French too, with no word in it yet, under its own id. */
function inFrench(): ReportDefinition {
  return { ...scenarioReport(), id: CHANGE_REPORT_ID, translations: [{ locale: 'fr-CH', words: [], expressions: [] }] }
}

/**
 * The request a relay shows for `DESCRIBED` of `report`, as a session
 * holds it, with what was selected, as one text: the briefing, a blank
 * line and what the run asks, verbatim -- written out here, so that a
 * request trimmed, re-wrapped or cut on its way to the box fails.
 */
function requestFor(report: ReportDefinition, selected: ChangeSelection): string {
  const opened = openReportSession(report)
  if (!opened.ok) throw new Error('the scenario report did not open a session')
  const made = changeRequest(opened.session.document(), DESCRIBED, selected)
  if (!made.ok) throw new Error(`the scenario report’s change was not asked: ${made.refusal.code}`)
  return [made.request.system, '', made.request.user].join('\n')
}

/** The height the spacer has, in points: 12 in the scenario report. */
const spacerHeight = (report: ReportDefinition): unknown => (componentAt(report, 'gap')?.component as { readonly height?: unknown } | undefined)?.height

/** Whether `report` holds the answer's two first steps: the style declared, and the note given it. */
const smallNote = (report: ReportDefinition): boolean =>
  report.styles.some((style) => style.id === 'small') && (componentAt(report, 'note')?.component as { readonly style?: string } | undefined)?.style === 'small'

/** The scenarios, their names in `locale`. */
export function changeScenarios(locale: EditorLocale): readonly BuilderScenario[] {
  const t = editorText(locale)
  const button = (name: string, pressed?: boolean): ScenarioQuery => ({ role: 'button', name, ...(pressed === undefined ? {} : { pressed }) })
  const stepOf = (n: number): string => t('change.step', { n })
  /** Each row's summary, as the catalogue says its command of its subject. */
  const SUMMARIES: Readonly<Record<number, string>> = {
    1: t('change.do.putStyle', { id: t('change.quoted', { text: 'small' }) }),
    2: t('change.do.updateComponent', { name: 'Note' }),
    3: t('change.do.updateComponent', { name: t('kind.spacer') }),
  }
  const toggle = (n: number, pressed?: boolean): ScenarioQuery => button(t('change.acceptOne', { step: stepOf(n), summary: SUMMARIES[n] as string }), pressed)
  const describe: ScenarioQuery = { role: 'textbox', name: t('change.describe') }
  const ask = button(t('change.ask'))
  const apply = (count: number): ScenarioQuery => button(t('change.apply', { count }))
  const review = (count: number): ScenarioQuery => ({ role: 'region', name: t('change.heading', { count }) })
  const said: ScenarioQuery = { role: 'status', name: t('change.label') }
  /** The editor's own live region, the one status with no name. */
  const editorSaid: ScenarioQuery = { role: 'status', name: '' }
  /** What a proposal never changes: a list of its own, named, above the rows. */
  const reaching: ScenarioQuery = { role: 'list', name: t('change.reachingLabel') }
  /** What the answer says beside its rows: a list of its own, named, after the review. */
  const notes: ScenarioQuery = { role: 'list', name: t('change.notes') }
  const ready = (count: number): string => t('change.status.ready', { count })
  const reaches = t('change.reaching', { step: stepOf(4), what: t('change.what.paymentAccount') })
  const cannotStand = t('change.cannotStand', { step: stepOf(2), reason: UNDECLARED })
  const spacer: ScenarioQuery = { role: 'treeitem', name: t('kind.spacer') }
  const height: ScenarioQuery = { role: PROPERTY_ROLES.length, name: t('field.withUnit', { label: t('field.height'), unit: t('unit.mm') }) }
  const undo = button(t('action.undo'))
  const asked = (steps: readonly ScenarioStep[]): readonly ScenarioStep[] => [{ do: 'fill', ...describe, text: DESCRIBED }, { do: 'click', ...ask }, ...steps]
  const scenario = (name: string, report: () => ReportDefinition, answers: readonly string[], steps: readonly ScenarioStep[]): BuilderScenario => ({
    name,
    locale,
    report,
    steps: asked(steps),
    model: { answers },
  })
  // A turn a person carries (0087): the relay's region, its boxes and its buttons.
  const relayed: ScenarioQuery = { role: 'region', name: t('relay.title') }
  const answerBox: ScenarioQuery = { role: 'textbox', name: t('relay.answer') }

  return [
    scenario(
      'describe a change, review its steps with what it never changes said first, apply three as one step, and undo',
      scenarioReport,
      [answer()],
      [
        { expect: 'present', ...review(3) },
        { expect: 'text', ...said, text: ready(3) },
        // Asked from under the form and answered above it: the keyboard, still on Ask, goes to the answer (0104).
        { expect: 'focused', ...apply(0) },
        // The account's step is said first, and is never a row.
        { expect: 'text', ...reaching, text: reaches },
        { expect: 'present', ...toggle(1, false) },
        { expect: 'present', ...toggle(3, false) },
        // A row's focus selects its subject, so the design view shows it.
        { do: 'focus', ...toggle(3) },
        { expect: 'present', ...spacer, selected: true },
        { do: 'press', key: 'Enter' },
        { expect: 'present', ...toggle(3, true) },
        { do: 'click', ...toggle(1) },
        { do: 'click', ...toggle(2) },
        { expect: 'present', ...toggle(2, true) },
        { do: 'click', ...apply(3) },
        {
          expect: 'document',
          says: 'the style is declared, the note has it and the spacer is taller, and no account is set',
          check: (report) => smallNote(report) && spacerHeight(report) === 24 && report.paymentPart === undefined,
        },
        { expect: 'absent', ...review(3) },
        { expect: 'text', ...editorSaid, text: t('change.applied', { count: 3 }) },
        // Applied, the description is cleared, and the keyboard is back in its box for the next change, never on the page.
        { expect: 'focused', ...describe },
        { expect: 'value', ...describe, value: '' },
        { do: 'click', ...undo },
        { expect: 'document', says: 'one undo takes all three back', check: (report) => !smallNote(report) && spacerHeight(report) === 12 },
      ],
    ),
    scenario(
      'a step that stands on another is refused its toggle in report-core’s sentence, and leaving one out leaves out what stood on it',
      scenarioReport,
      [answer()],
      [
        { expect: 'present', ...review(3) },
        // The note's style before the style: refused, said live, and the toggle described by why.
        { do: 'click', ...toggle(2) },
        { expect: 'present', ...toggle(2, false) },
        { expect: 'text', ...editorSaid, text: cannotStand },
        { expect: 'described', ...toggle(2), text: UNDECLARED },
        { do: 'click', ...button(t('change.acceptAll')) },
        { expect: 'present', ...toggle(2, true) },
        // The style left out takes the note's step with it, and the status says which.
        { do: 'click', ...toggle(1) },
        { expect: 'present', ...toggle(2, false) },
        { expect: 'present', ...toggle(3, true) },
        { expect: 'text', ...said, text: t('change.status.fell', { list: stepOf(2) }) },
        { expect: 'present', ...apply(1) },
        { do: 'click', ...button(t('change.discard')) },
        { expect: 'absent', ...review(3) },
        { expect: 'text', ...editorSaid, text: t('change.discarded') },
        // Discarded, the description stays for another try, and the keyboard is on Ask.
        { expect: 'focused', ...ask },
        { expect: 'value', ...describe, value: DESCRIBED },
        {
          expect: 'document',
          says: 'nothing of the model’s is written',
          unchanged: true,
          check: (report) => !smallNote(report) && spacerHeight(report) === 12,
        },
      ],
    ),
    scenario(
      'a model that declines a change says why, and a run stopped asks nothing more',
      scenarioReport,
      [JSON.stringify({ declined: DECLINED })],
      [
        { expect: 'text', ...said, text: t('change.status.declined', { reason: DECLINED }) },
        { expect: 'absent', ...review(3) },
        { expect: 'absent', ...button(t('change.stop')) },
        // Asked again, the model is asked a turn it never answers: the run waits, and Stop ends it.
        { do: 'click', ...ask },
        { expect: 'text', ...said, text: t('change.status.asking') },
        { do: 'click', ...button(t('change.stop')) },
        { expect: 'absent', ...button(t('change.stop')) },
        { expect: 'text', ...said, text: t('change.status.stopped') },
        { expect: 'focused', ...ask },
        { expect: 'document', says: 'nothing of the model’s is written', unchanged: true, check: (report) => spacerHeight(report) === 12 },
      ],
    ),
    scenario(
      'an edit of the person’s own makes a change’s review stale, Apply refused, until an undo makes it current again',
      scenarioReport,
      [answer()],
      [
        { do: 'click', ...toggle(3) },
        { do: 'click', ...spacer },
        { do: 'fill', ...height, text: '10' },
        { expect: 'document', says: 'the person made the spacer taller', check: (report) => spacerHeight(report) !== 12 && spacerHeight(report) !== 24 },
        { expect: 'text', ...said, text: t('change.status.stale') },
        { expect: 'present', ...button(t('change.reviewAgain')) },
        // Pressed all the same, Apply is refused and changes nothing.
        { do: 'click', ...apply(1) },
        { expect: 'document', says: 'the spacer is as the person made it', check: (report) => spacerHeight(report) !== 12 && spacerHeight(report) !== 24 },
        { do: 'click', ...undo },
        { expect: 'absent', ...button(t('change.reviewAgain')) },
        { expect: 'text', ...said, text: ready(3) },
        { do: 'click', ...apply(1) },
        { expect: 'document', says: 'the model’s spacer is applied', check: (report) => spacerHeight(report) === 24 },
      ],
    ),
    {
      name: 'carry a change’s turn by hand: the request holds what was selected, the answer pasted, checked, reviewed, applied and undone',
      locale,
      report: scenarioReport,
      model: { relay: true, chat: CHAT },
      steps: [
        { do: 'click', ...spacer },
        { do: 'fill', ...describe, text: DESCRIBED },
        { do: 'click', ...ask },
        // The turn arrived while the part was drawn: the keyboard on Copy.
        { expect: 'focused', ...button(t('relay.copy')) },
        { expect: 'value', role: 'textbox', name: t('relay.request'), value: requestFor(scenarioReport(), { component: 'gap' }) },
        { expect: 'text', ...relayed, text: t('relay.leaves.change') },
        { do: 'fill', ...answerBox, text: answer() },
        { do: 'click', ...button(t('relay.check')) },
        // Read as any model's answer is: the review, and the turn gone; the keyboard waited for the review, and is on Apply.
        { expect: 'present', ...review(3) },
        { expect: 'absent', ...relayed },
        { expect: 'focused', ...apply(0) },
        { do: 'click', ...button(t('change.acceptAll')) },
        { do: 'click', ...apply(3) },
        {
          expect: 'document',
          says: 'the three steps the pasted answer wrote are applied',
          check: (report) => smallNote(report) && spacerHeight(report) === 24,
        },
        { do: 'click', ...undo },
        { expect: 'document', says: 'one undo takes the three back', check: (report) => !smallNote(report) && spacerHeight(report) === 12 },
      ],
    },
    // A review a person is still to act on, held as the scenario ends, so
    // that axe audits it as it stands: what never changes, its rows, one
    // refused its toggle, the notes beside them with what a language
    // would lack, the review stale, Review again and Discard.
    scenario(
      'a change’s review held stale keeps what it never changes, its rows, a refused toggle, its notes, Review again and Discard',
      inFrench,
      [answer([...STEPS, step('updateComponent', 'nowhere', 'text', { style: 'small' })])],
      [
        { expect: 'present', ...review(3) },
        { expect: 'text', ...reaching, text: reaches },
        { expect: 'text', ...notes, text: t('change.refused', { step: stepOf(5), reason: NOWHERE }) },
        { do: 'click', ...toggle(3) },
        { expect: 'text', ...notes, text: t('change.lacks', { language: languageName('fr-CH', locale), count: 4 }) },
        { do: 'click', ...toggle(2) },
        { expect: 'described', ...toggle(2), text: UNDECLARED },
        { do: 'click', ...spacer },
        { do: 'fill', ...height, text: '10' },
        { expect: 'text', ...said, text: t('change.status.stale') },
        { expect: 'present', ...review(3) },
        { expect: 'present', ...button(t('change.reviewAgain')) },
        { expect: 'present', ...button(t('change.discard')) },
        {
          expect: 'document',
          says: 'nothing of the model’s is written',
          check: (report) => !smallNote(report) && spacerHeight(report) !== 12 && spacerHeight(report) !== 24,
        },
      ],
    ),
  ]
}

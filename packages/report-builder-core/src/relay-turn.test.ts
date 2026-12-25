/**
 * A model's turn a person carries through a relay, against the editor
 * model alone
 * ([0087](../../../docs/decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)):
 * what leaves with a translation's request, said in a sentence pinned in
 * every language beside the list of what it claims, each claim checked
 * against the request the run builds; the request as one text, on a retry
 * what was wrong with the whole request beside it, and which turn of how
 * many; a paste with no object, Use it anyway and its edit; a copy made or
 * refused; the chat the host names; and the turn drawn only under its
 * run's language. The relay is report-ai's, the one the Studio gives.
 */
import { askForChange, createRelay, fixDescription, translateMissing } from '@formancy/report-ai'
import type { AskModel, AskOptions, ChangeSelection, RequestKind } from '@formancy/report-ai'
import { diagnose, inPaymentPart, missingWords } from '@formancy/report-core'
import { accountsIn, accountText, reportWords } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, expectTypeOf, test, vi } from 'vitest'
import { createReportEditor } from './editor.js'
import { relayLeaves, relayTurnArrived } from './relay-turn.js'
import type { ReportEditor } from './editor.js'
import { languageName } from './languages.js'
import type { TranslationRelay } from './model-translation.js'
import { invoicedScenarioReport } from './scenario-e-invoice.js'
import { EDITOR_LOCALES, editorText } from './text.js'
import type { EditorLocale } from './text.js'
import { billedReport, editorOver, sessionOver, stringsIn } from './test-support.js'

const FRENCH = 'fr-CH'
const CHAT = { name: 'Example Chat', href: 'https://chat.example/new' } as const

/** `report` written in French too, holding `words` so far. */
function inFrench(report: ReportDefinition, words: readonly { readonly word: string; readonly text: string }[] = []): ReportDefinition {
  return { ...report, translations: [{ locale: FRENCH, words: [...words], expressions: [] }] }
}

/**
 * The billed report with what a translation's request is told of and what
 * it never is: a text whose expression prints a word and reads a field, a
 * parameter whose default is a value a render would bind, and the French
 * the note has so far.
 */
function claimsReport(): ReportDefinition {
  const billed = billedReport()
  return inFrench(
    {
      ...billed,
      parameters: [...billed.parameters, { id: 'branch', type: 'string', label: 'Branch', required: false, default: 'Filiale Unverwechselbar' }],
      regions: {
        ...billed.regions,
        body: [...billed.regions.body, { id: 'greeting', kind: 'text', content: [{ kind: 'expression', expression: { cel: '"Dear " + header.customer' } }] }],
      },
    },
    [{ word: 'Note', text: 'Remarque' }],
  )
}

/** An editor over `report`, its model a relay, French shown. */
function relayed(report: ReportDefinition, options: { readonly locale?: EditorLocale; readonly chat?: typeof CHAT } = {}) {
  const relay = createRelay<RequestKind>()
  const { locale = 'en', chat } = options
  const { editor, session } = editorOver(report, { locale, model: chat === undefined ? { relay } : { relay, chat } })
  expect(editor.dispatch({ type: 'setLanguage', locale: FRENCH }).ok).toBe(true)
  return { relay, editor, session }
}

/** The turn the state shows, failing where it shows none. */
function shown(editor: ReportEditor): TranslationRelay {
  const relay = editor.state().translation?.relay
  if (relay === null || relay === undefined) throw new Error('no turn is shown')
  return relay
}

/** Asks, and waits for the turn the run hands the relay. */
async function asked(editor: ReportEditor): Promise<{ readonly run: Promise<unknown> }> {
  const run = editor.askTranslation()
  await vi.waitFor(() => expect(editor.state().translation?.relay).not.toBeNull())
  return { run }
}

/** Pastes `text` and checks it, as a builder's answer box and button do. */
function paste(editor: ReportEditor, text: string, anyway = false) {
  expect(editor.dispatch({ type: 'editRelayAnswer', text }).ok).toBe(true)
  return editor.dispatch(anyway ? { type: 'answerRelay', anyway: true } : { type: 'answerRelay' })
}

/** Every literal run of text under `value`: what a payment part or an e-invoice prints of its own. */
function textRuns(value: unknown, into: Set<string> = new Set()): Set<string> {
  if (Array.isArray(value)) for (const each of value) textRuns(each, into)
  else if (typeof value === 'object' && value !== null) {
    const run = value as { readonly kind?: unknown; readonly text?: unknown }
    if (run.kind === 'text' && typeof run.text === 'string') into.add(run.text)
    for (const child of Object.values(value)) textRuns(child, into)
  }
  return into
}

/** What a translation's request asks, as the model reads its user part. */
interface Asked {
  readonly words: readonly { readonly key: string; readonly source: string; readonly places: readonly string[] }[]
  readonly expressions: readonly { readonly source: string; readonly places: readonly string[]; readonly gives: string; readonly reads: readonly string[] }[]
  readonly translated: readonly { readonly source: string; readonly text: string }[]
}

/**
 * What the relay's sentence for a translation says, in each language, the
 * language named in the editor's words: pinned beside the claims below,
 * so that a sentence reworded in any language fails here, and the claims
 * are read again against the new words. Nothing parses the words.
 */
const PINNED: { readonly [L in EditorLocale]: string } = {
  en: 'The builder sends the request nowhere. Besides what the model is told about the format, the request carries the words {language} lacks, and of an expression among them the type it gives and the names it reads; where each stands in the report; and the words {language} has so far. It carries none of the report’s data, nothing of its payment part and nothing of its e-invoice. What you copy goes on your clipboard, and pasting it into a chat gives it to that service under your own account.',
  'de-CH':
    'Der Builder sendet die Anfrage nirgendwohin. Ausser dem, was dem Modell über das Format gesagt wird, enthält die Anfrage die Wörter, die {language} fehlen, und von einem Ausdruck darunter den Typ, den er ergibt, und die Namen, die er liest; wo jedes im Bericht steht; und die Wörter, die {language} bisher hat. Sie enthält keine Daten des Berichts, nichts von seinem Zahlteil und nichts von seiner E-Rechnung. Was Sie kopieren, landet in Ihrer Zwischenablage; fügen Sie es in einen Chat ein, geben Sie es diesem Dienst unter Ihrem eigenen Konto.',
  'fr-CH':
    'Le builder n’envoie la demande nulle part. Outre ce que le modèle apprend du format, la demande contient les mots qui manquent en {language}, et pour une expression parmi eux le type qu’elle donne et les noms qu’elle lit ; l’endroit où chacun figure dans le rapport ; et les mots que la langue {language} a déjà. Elle ne contient aucune donnée du rapport, rien de sa section paiement et rien de sa facture électronique. Ce que vous copiez va dans votre presse-papiers ; le coller dans une conversation le confie à ce service, sous votre propre compte.',
}

describe('what the relay says leaves with a translation', () => {
  // A sentence about what leaves the page that is wrong in either
  // direction is one a person decides by (formancy.ai 0167): what it
  // claims is listed here and checked against the request the run builds.
  // It carries every word the language lacks, by its source, each with
  // where it stands; of an expression the type it gives and the names it
  // reads; and the language's words so far, its briefing first.
  test('carries the words the language lacks, where each stands, an expression’s type and names, and the words so far', async () => {
    const report = claimsReport()
    const { relay, editor } = relayed(report)
    await asked(editor)
    const turn = relay.waiting()
    if (turn === undefined) throw new Error('the relay holds no turn')
    expect(shown(editor).request.value).toBe(`${turn.prompt.system}\n\n${turn.prompt.user}`)
    const request = JSON.parse(turn.prompt.user) as Asked
    const lacking = missingWords(report, FRENCH).rest
    expect(lacking.length).toBeGreaterThan(0)
    const sources = [...request.words, ...request.expressions].map(({ source }) => source)
    expect(sources.sort()).toEqual(lacking.map(({ source }) => source).sort())
    for (const entry of [...request.words, ...request.expressions]) expect(entry.places.length, entry.source).toBeGreaterThan(0)
    expect(request.expressions).toEqual(
      expect.arrayContaining([expect.objectContaining({ source: '"Dear " + header.customer', gives: 'string', reads: ['header.customer'] })]),
    )
    expect(request.translated).toEqual([{ source: 'Note', text: 'Remarque' }])
  })

  // "None of the report's data": the run is handed the report and the
  // language and nothing else, so no value a render binds reaches it by
  // type, and no value the report holds for a parameter is in the request.
  test('carries none of the report’s data: the run takes the report and the language alone, and no parameter’s value', async () => {
    expectTypeOf(translateMissing).parameter(0).toEqualTypeOf<AskModel<'translation'>>()
    expectTypeOf(translateMissing).parameter(1).toEqualTypeOf<ReportDefinition>()
    expectTypeOf(translateMissing).parameter(2).toEqualTypeOf<string>()
    expectTypeOf(translateMissing).parameter(3).toEqualTypeOf<AskOptions | undefined>()
    expectTypeOf<Parameters<typeof translateMissing>['length']>().toEqualTypeOf<3 | 4>()
    const report = claimsReport()
    const { relay, editor } = relayed(report)
    await asked(editor)
    const told = stringsIn(JSON.parse(relay.waiting()?.prompt.user ?? '{}'))
    const values = report.parameters.flatMap((parameter) => ('default' in parameter && typeof parameter.default === 'string' ? [parameter.default] : []))
    expect(values).toEqual(['Filiale Unverwechselbar'])
    for (const value of values) expect(told.has(value), value).toBe(false)
    expect(shown(editor).request.value).not.toContain('Filiale Unverwechselbar')
  })

  // "Nothing of its payment part and nothing of its e-invoice": no text the
  // bill or the invoice holds is told, the payment part's words left for a
  // person, and the language lacking them all the same.
  test('carries nothing of the payment part and nothing of the e-invoice', async () => {
    for (const report of [claimsReport(), inFrench(invoicedScenarioReport())]) {
      const { relay, editor } = relayed(report)
      await asked(editor)
      const told = stringsIn(JSON.parse(relay.waiting()?.prompt.user ?? '{}'))
      // A text the bill or the invoice holds that the report also prints as a word of its own, outside them, is that word's.
      const printed = new Set(reportWords(report).flatMap(({ path, text }) => (inPaymentPart(path) ? [] : [text])))
      const held = [...textRuns(report.paymentPart), ...textRuns(report.eInvoice)].filter((text) => !printed.has(text))
      expect(held.length, report.id).toBeGreaterThan(0)
      for (const text of held) expect(told.has(text), `${report.id}: ${text}`).toBe(false)
      editor.dispose()
    }
    // The bill's message is a word the language lacks, left for a person and never asked.
    expect(missingWords(claimsReport(), FRENCH).forPerson.map(({ source }) => source)).toContain('Orders')
    expect(textRuns(invoicedScenarioReport().eInvoice).size).toBeGreaterThan(0)
  })

  for (const locale of EDITOR_LOCALES) {
    test(`is pinned in ${locale}, beside the claims above, the language named in the editor’s words`, async () => {
      const { editor } = relayed(claimsReport(), { locale })
      await asked(editor)
      expect(shown(editor).leaves).toBe(PINNED[locale].replaceAll('{language}', languageName(FRENCH, locale)))
    })
  }
})

/** An account whose check digits pass, written as a person writes one. */
const ACCOUNT = 'CH93 0076 2011 6238 5295 7'

/**
 * The claims report with what a change's request is told of and what it
 * never is besides: a paragraph that prints an account, shown only when a
 * field says so, and a QR code whose content is a value a payment reads.
 */
function changeClaimsReport(): ReportDefinition {
  const report = claimsReport()
  return {
    ...report,
    regions: {
      ...report.regions,
      body: [
        ...report.regions.body,
        { id: 'bank', kind: 'text', visibleWhen: { cel: 'header.customer != ""' }, content: [{ kind: 'text', text: `IBAN ${ACCOUNT}` }] },
        { id: 'pay-code', kind: 'qrCode', size: 60, errorCorrection: 'M', content: [{ kind: 'text', text: 'Zahlbar an Filiale Hinterhof' }] },
      ],
    },
  }
}

/**
 * The request an editor's change hands a relay, for `report`, with
 * `selected` selected, as the model reads its user part: the turn the
 * change's part shows a person to carry.
 */
async function changeAsked(report: ReportDefinition, description: string, selected?: ChangeSelection) {
  const relay = createRelay<RequestKind>()
  const editor = createReportEditor(sessionOver(report), { model: { relay } })
  if (selected !== undefined) {
    const column = selected.column === undefined ? {} : { column: selected.column }
    expect(editor.dispatch({ type: 'select', id: selected.component, ...column })).toEqual({ ok: true })
  }
  expect(editor.dispatch({ type: 'editChangeDescription', text: description })).toEqual({ ok: true })
  void editor.askChange()
  await vi.waitFor(() => expect(editor.state().change?.relay).not.toBeNull())
  const prompt = relay.waiting()?.prompt
  if (prompt === undefined) throw new Error('the relay holds no turn')
  expect(editor.state().change?.relay?.request.value).toBe(relay.waiting()?.message)
  return {
    prompt,
    user: JSON.parse(prompt.user) as {
      readonly change: string
      readonly selected?: ChangeSelection
      readonly report: Record<string, unknown>
      readonly held: Record<string, unknown>
    },
  }
}

/**
 * What the relay's sentence for a change says, in each language: pinned
 * beside the claims below, so that a sentence reworded in any language
 * fails here, and the claims are read again against the new words. The
 * request is the one an editor's change hands the relay, which is what
 * the change's part shows a person to carry.
 */
const PINNED_CHANGE: { readonly [L in EditorLocale]: string } = {
  en: 'The builder sends the request nowhere. Besides what the model is told about the format and the commands it may use, the request carries the change you describe, in your words, or, for a problem you ask a model to fix, the problem as the builder says it and where it stands, as the box shows them; anything you selected; the report’s layout: its components and columns with their words, expressions and conditions, its styles, page and totals, and its fields, parameters and images by name and type, with each field’s and parameter’s label; and the languages it is written in, and whether it carries a payment part or an e-invoice, and of which kind. Each of those words in which it finds a bank account is replaced by a marker. It carries none of the report’s data, no parameter’s default value, no word of its translations, and nothing its payment part, its e-invoice or a QR code holds. What you copy goes on your clipboard, and pasting it into a chat gives it to that service under your own account.',
  'de-CH':
    'Der Builder sendet die Anfrage nirgendwohin. Ausser dem, was dem Modell über das Format und die Befehle gesagt wird, die es verwenden darf, enthält die Anfrage die Änderung, die Sie beschreiben, in Ihren Worten, oder, für ein Problem, das Sie ein Modell beheben lassen, das Problem, wie der Builder es sagt, und wo es steht, wie das Feld beides zeigt; was Sie ausgewählt haben, falls etwas; den Aufbau des Berichts: seine Komponenten und Spalten mit ihren Wörtern, Ausdrücken und Bedingungen, seine Stile, Seite und Summen, und seine Felder, Parameter und Bilder mit Name und Typ, jedes Feld und jeder Parameter mit seiner Bezeichnung; und die Sprachen, in denen er geschrieben ist, und ob er einen Zahlteil oder eine E-Rechnung enthält, und welcher Art. Jedes dieser Wörter, in dem sie ein Bankkonto findet, wird durch eine Markierung ersetzt. Sie enthält keine Daten des Berichts, keinen Standardwert eines Parameters, kein Wort seiner Übersetzungen und nichts von dem, was sein Zahlteil, seine E-Rechnung oder ein QR-Code enthält. Was Sie kopieren, landet in Ihrer Zwischenablage; fügen Sie es in einen Chat ein, geben Sie es diesem Dienst unter Ihrem eigenen Konto.',
  'fr-CH':
    'Le builder n’envoie la demande nulle part. Outre ce que le modèle apprend du format et des commandes qu’il peut utiliser, la demande contient la modification que vous décrivez, dans vos mots, ou, pour un problème que vous faites corriger par un modèle, le problème tel que le builder le formule et l’endroit où il se trouve, tels que la zone les affiche ; ce que vous avez sélectionné, le cas échéant ; la mise en page du rapport : ses composants et ses colonnes avec leurs mots, leurs expressions et leurs conditions, ses styles, sa page et ses totaux, et ses champs, ses paramètres et ses images par nom et type, avec le libellé de chaque champ et de chaque paramètre ; et les langues dans lesquelles il est écrit, et s’il contient une section paiement ou une facture électronique, et de quel type. Chacun de ces mots dans lequel elle trouve un compte bancaire est remplacé par une marque. Elle ne contient aucune donnée du rapport, aucune valeur par défaut d’un paramètre, aucun mot de ses traductions, et rien de ce que contiennent sa section paiement, sa facture électronique ou un QR code. Ce que vous copiez va dans votre presse-papiers ; le coller dans une conversation le confie à ce service, sous votre propre compte.',
}

describe('what the relay says leaves with a change', () => {
  // A sentence about what leaves the page that is wrong in either
  // direction is one a person decides by (formancy.ai 0167): the change in
  // the person's words, what they selected, and the report's layout --
  // its components with their words, expressions and conditions, its
  // styles, page and totals, its fields, parameters and images by name and
  // type, a field's and a parameter's label -- its languages and whether
  // it carries a payment part or an e-invoice, with each word that holds
  // an account a marker, the briefing first, telling the format and the
  // commands.
  test('carries the change in your words, what you selected, the layout, the languages and the parts’ presence, each word that holds an account a marker', async () => {
    const report = changeClaimsReport()
    const { prompt, user } = await changeAsked(report, 'Make the note bold.', { component: 'greeting' })
    expect(prompt.system).toContain('The commands you may use')
    expect([user.change, user.selected]).toEqual(['Make the note bold.', { component: 'greeting' }])
    const layout = JSON.stringify(user.report)
    for (const id of ['greeting', 'bank', 'pay-code', ...report.styles.map(({ id }) => id), ...report.aggregates.map(({ id }) => id)])
      expect(layout, id).toContain(JSON.stringify(id))
    expect(layout).toContain(JSON.stringify('"Dear " + header.customer'))
    expect(layout).toContain(JSON.stringify('header.customer != ""'))
    expect(user.report).toMatchObject({ page: report.page, styles: report.styles, aggregates: report.aggregates })
    expect(user.report.parameters).toEqual(report.parameters.map(({ id, type, label, required }) => ({ id, type, label, required })))
    expect(user.report.assets).toEqual(report.assets.map(({ id, mediaType }) => ({ id, mediaType })))
    expect(report.assets.length).toBeGreaterThan(0)
    expect(user.held).toEqual({ paymentPart: true, eInvoice: null, languages: [FRENCH] })
    expect(layout).toContain('[account withheld]')
    expect(accountText(prompt.user)).not.toContain(accountsIn(ACCOUNT)[0])
  })

  // "None of the report's data": the run is handed the report, the words
  // and the selection and nothing else, so no value a render binds reaches
  // it by type. "No parameter's default value, no word of its
  // translations": neither is in the request.
  test('carries none of the report’s data, no parameter’s default and no word of its translations', async () => {
    expectTypeOf(askForChange).parameter(1).toEqualTypeOf<ReportDefinition>()
    expectTypeOf(askForChange).parameter(2).toEqualTypeOf<string>()
    expectTypeOf(askForChange).parameter(3).toEqualTypeOf<ChangeSelection | undefined>()
    expectTypeOf<Parameters<typeof askForChange>['length']>().toEqualTypeOf<3 | 4 | 5>()
    const { prompt } = await changeAsked(changeClaimsReport(), 'Make the note bold.')
    const told = stringsIn(JSON.parse(prompt.user))
    for (const never of ['Filiale Unverwechselbar', 'Remarque']) expect(told.has(never), never).toBe(false)
    expect(prompt.user).not.toContain('Filiale Unverwechselbar')
  })

  // "Nothing its payment part, its e-invoice or a QR code holds": no text
  // the bill, the invoice or a code's content holds is told, but where
  // the report prints it as a word of its own outside them.
  test('carries nothing its payment part, its e-invoice or a QR code holds', async () => {
    for (const report of [changeClaimsReport(), invoicedScenarioReport()]) {
      const { prompt } = await changeAsked(report, 'Make the note bold.')
      const told = stringsIn(JSON.parse(prompt.user))
      const printed = new Set(reportWords(report).flatMap(({ path, text }) => (inPaymentPart(path) || path.startsWith('/eInvoice/') ? [] : [text])))
      const codes = report.regions.body.flatMap((component) => (component.kind === 'qrCode' ? [component.content] : []))
      const held = [...textRuns(report.paymentPart), ...textRuns(report.eInvoice), ...textRuns(codes)].filter((text) => !printed.has(text))
      expect(held.length, report.id).toBeGreaterThan(0)
      for (const text of held) expect(told.has(text), `${report.id}: ${text}`).toBe(false)
    }
    expect(textRuns(changeClaimsReport().regions.body.filter(({ kind }) => kind === 'qrCode'))).toContain('Zahlbar an Filiale Hinterhof')
  })

  // "Or, for a problem you ask a model to fix, the problem as the builder
  // says it and where it stands, as the box shows them" (0097): a fix's
  // request is the change's, its words the box's -- report-ai's
  // description of the problem -- and what it selects the problem's
  // subject; the rest of the claims hold of it as of any change, its
  // data, its defaults and its translations told nothing of.
  test('carries, for a fix, the problem as the builder says it and where it stands, as the box shows them', async () => {
    const claims = changeClaimsReport()
    const report = {
      ...claims,
      regions: {
        ...claims.regions,
        body: claims.regions.body.map((component) =>
          component.id === 'greeting' ? { ...component, visibleWhen: { cel: 'params.branch != "" &&' } } : component,
        ),
      },
    }
    const problem = diagnose(report).find(({ componentId }) => componentId === 'greeting')
    if (problem === undefined) throw new Error('the condition gave no problem')
    const relay = createRelay<RequestKind>()
    const editor = createReportEditor(sessionOver(report), { model: { relay } })
    const entry = editor.state().diagnostics.find(({ message, target }) => message === problem.message && target !== null && 'id' in target)
    void editor.askFix(entry?.key ?? '')
    await vi.waitFor(() => expect(editor.state().change?.relay).not.toBeNull())
    const prompt = relay.waiting()?.prompt
    const user = JSON.parse(prompt?.user ?? '{}') as { readonly change?: string; readonly selected?: ChangeSelection }
    expect([user.change, user.selected]).toEqual([fixDescription(problem), { component: 'greeting' }])
    expect(editor.state().change?.description.value).toBe(user.change)
    const told = stringsIn(JSON.parse(prompt?.user ?? '{}'))
    for (const never of ['Filiale Unverwechselbar', 'Remarque']) expect(told.has(never), never).toBe(false)
    expect(accountText(prompt?.user ?? '')).not.toContain(accountsIn(ACCOUNT)[0])
  })

  for (const locale of EDITOR_LOCALES) {
    test(`is pinned in ${locale}, beside the claims above`, () => {
      expect(relayLeaves('change', editorText(locale), languageName(FRENCH, locale))).toBe(PINNED_CHANGE[locale])
    })
  }
})

describe('a turn arriving, for a builder', () => {
  // The keyboard goes to Copy for a turn a builder has not drawn, and
  // stays where the person put it for one found again: a language looked
  // at and back hides the turn, a gap that is no new turn. Decided once,
  // so that React's builder and Angular's cannot move it apart.
  test('is a turn the builder has not drawn, and a gap with none is no new turn', () => {
    expect(relayTurnArrived(undefined, 1)).toBe(true)
    expect(relayTurnArrived(1, 1)).toBe(false)
    expect(relayTurnArrived(1, undefined)).toBe(false)
    expect(relayTurnArrived(1, 2)).toBe(true)
  })
})

describe('a turn a person carries', () => {
  // The request is copied into a chat with one box: the briefing travels
  // with it, verbatim, and the person is told which turn this is.
  test('shows the whole request as one text, Copy copying it, and which turn of how many', async () => {
    const { relay, editor } = relayed(claimsReport())
    await asked(editor)
    const turn = shown(editor)
    expect(turn).toMatchObject({
      turn: 1,
      heading: 'Take this request to a model',
      attempt: 'Turn 1 of at most 3',
      guide: 'Copy the request into a chat with a model, then paste its whole answer below.',
      request: { label: 'The request', value: relay.waiting()?.message },
      copy: { label: 'Copy the request', text: relay.waiting()?.message },
      copyAll: null,
      chat: null,
      answer: { label: 'The model’s answer', value: '' },
      check: { label: 'Check this answer', available: false },
      anyway: null,
      status: '',
    })
    expect(editor.state().translation).toMatchObject({ busy: true })
  })

  // On a retry the chat holds the briefing and the last answer: what is
  // copied first is what was wrong, alone, and a new chat needs the whole
  // request. A new turn starts clean, so an answer pasted for the last is
  // never offered to the next.
  test('on a retry copies what was wrong alone, offers the whole request for a new chat, and starts with an empty answer box', async () => {
    const { relay, editor } = relayed(claimsReport())
    const { run } = await asked(editor)
    expect(paste(editor, JSON.stringify({ into: 'de-CH', words: {}, expressions: {} }))).toEqual({ ok: true })
    await vi.waitFor(() => expect(editor.state().translation?.relay?.turn).toBe(2))
    const waiting = relay.waiting()
    expect(waiting?.followUp).toBeDefined()
    expect(shown(editor)).toMatchObject({
      attempt: 'Turn 2 of at most 3',
      guide: 'That answer did not work. Copy what was wrong into the same chat, then paste the new answer below.',
      request: { value: waiting?.followUp },
      copy: { label: 'Copy what was wrong', text: waiting?.followUp },
      copyAll: { label: 'New chat? Copy the whole request', text: waiting?.message },
      answer: { value: '' },
    })
    editor.dispatch({ type: 'stopTranslation' })
    await run
  })

  // A copy that caught the chat's sentence and not its code block is a
  // mistake of the paste, and costs a paste rather than an attempt; Use
  // it anyway is offered for it alone, and no longer once it is edited.
  test('a paste with no object keeps the turn, offers Use it anyway until it is edited, and sent anyway tells the model', async () => {
    const { relay, editor } = relayed(claimsReport())
    const { run } = await asked(editor)
    const turn = relay.waiting()
    const before = editor.state().status
    expect(paste(editor, 'Here is the French you asked for.')).toEqual({
      ok: false,
      code: 'no-object',
      message: 'There is no JSON object in that answer. Copy the whole answer, code block included, or use it anyway and the model is told.',
    })
    expect(relay.waiting()).toBe(turn)
    expect(shown(editor)).toMatchObject({ anyway: { label: 'Use it anyway', available: true }, status: expect.stringContaining('no JSON object') })
    // Said by the relay's live region, beside Use it anyway, and not again by the editor's.
    expect(editor.state().status).toEqual(before)
    editor.dispatch({ type: 'editRelayAnswer', text: 'Here is the French you asked for:' })
    expect(shown(editor)).toMatchObject({ anyway: null, status: '' })
    expect(editor.dispatch({ type: 'answerRelay', anyway: true })).toMatchObject({ ok: false, code: 'unavailable' })
    expect(paste(editor, 'Still no object.')).toMatchObject({ code: 'no-object' })
    expect(editor.dispatch({ type: 'answerRelay', anyway: true })).toEqual({ ok: true })
    await vi.waitFor(() => expect(editor.state().translation?.relay?.turn).toBe(2))
    expect(relay.waiting()?.followUp).toContain('not a JSON object')
    editor.dispatch({ type: 'stopTranslation' })
    await run
  })

  // Check with nothing pasted would hand the run an empty answer and
  // cost an attempt: it is unavailable, and refused, saying so.
  test('Check with nothing pasted is unavailable, and refused', async () => {
    const { relay, editor } = relayed(claimsReport())
    await asked(editor)
    expect(shown(editor).check.available).toBe(false)
    editor.dispatch({ type: 'editRelayAnswer', text: '   ' })
    expect(shown(editor).check.available).toBe(false)
    expect(editor.dispatch({ type: 'answerRelay' })).toEqual({ ok: false, code: 'unavailable', message: 'Paste the model’s answer first.' })
    expect(relay.waiting()).toBeDefined()
    // The same text again changes nothing, and tells no listener.
    const before = editor.state()
    expect(editor.dispatch({ type: 'editRelayAnswer', text: '   ' })).toEqual({ ok: true })
    expect(editor.state()).toBe(before)
  })

  // A relay that tells of one change twice -- a host's own, wrapping
  // report-ai's -- does not start the turn over: what was pasted stays, and
  // the turn keeps its number.
  test('is not started over by a relay that tells of the same turn twice', async () => {
    const relay = createRelay<RequestKind>()
    const twice = { ...relay, subscribe: (listener: () => void) => relay.subscribe(() => (listener(), listener())) }
    const { editor } = editorOver(claimsReport(), { model: { relay: twice } })
    editor.dispatch({ type: 'setLanguage', locale: FRENCH })
    await asked(editor)
    expect(shown(editor).turn).toBe(1)
  })

  // An editor whose model is a host's own has no turn for a person to
  // carry: the relay's actions are refused while its run waits.
  test('refuses a turn’s actions for an editor whose model is a host’s ask', () => {
    const { editor } = editorOver(claimsReport(), { model: { ask: () => new Promise<string>(() => undefined) } })
    editor.dispatch({ type: 'setLanguage', locale: FRENCH })
    void editor.askTranslation()
    expect(editor.state().translation).toMatchObject({ busy: true, relay: null })
    expect(editor.dispatch({ type: 'editRelayAnswer', text: '{}' })).toEqual({
      ok: false,
      code: 'unavailable',
      message: 'No request is waiting to be taken to a model.',
    })
    editor.dispose()
  })

  // A relay that holds another turn by the time Check reaches it -- a host
  // answered the editor's elsewhere, and the relay did not say so -- is
  // handed nothing: the paste would answer whatever it holds now.
  test('hands the relay nothing for a turn it no longer holds', async () => {
    const relay = createRelay<RequestKind>()
    let gone = false
    const answer = vi.fn(relay.answer)
    const moved = { ...relay, answer, waiting: () => (gone ? { ...relay.waiting() } : relay.waiting()) } as typeof relay
    const { editor } = editorOver(claimsReport(), { model: { relay: moved } })
    editor.dispatch({ type: 'setLanguage', locale: FRENCH })
    await asked(editor)
    gone = true
    expect(paste(editor, '{}')).toEqual({ ok: false, code: 'unavailable', message: 'No request is waiting to be taken to a model.' })
    expect(answer).not.toHaveBeenCalled()
    expect(relay.waiting()).toBeDefined()
  })

  // A relay a host also answers from elsewhere may have no turn left by the
  // time Check reaches it: the editor says so, and holds nothing as answered.
  test('a relay that finds nothing waiting when Check reaches it is said so', async () => {
    const relay = createRelay<RequestKind>()
    const answered = { ...relay, answer: () => 'nothing-waiting' as const }
    const { editor } = editorOver(claimsReport(), { model: { relay: answered } })
    editor.dispatch({ type: 'setLanguage', locale: FRENCH })
    await asked(editor)
    expect(paste(editor, '{}')).toEqual({ ok: false, code: 'unavailable', message: 'No request is waiting to be taken to a model.' })
    expect(editor.state().translation?.busy).toBe(true)
  })

  // A browser that refuses the clipboard -- plain http, a permission
  // denied -- leaves the person to copy by hand: the box shows what Copy
  // was to write, for the builder to select. A clipboard that answers
  // after its turn went changes nothing and is said nowhere.
  test('a copy made is said, a refused one shows what it was to write, and one of no turn waiting changes nothing', async () => {
    const { relay, editor } = relayed(claimsReport())
    const { run } = await asked(editor)
    const message = relay.waiting()?.message ?? ''
    expect(editor.dispatch({ type: 'copyRelay', text: message, copied: true })).toEqual({ ok: true })
    expect(shown(editor)).toMatchObject({ status: 'Copied. Paste it into the chat.', request: { value: message } })
    paste(editor, JSON.stringify({ into: 'de-CH', words: {}, expressions: {} }))
    await vi.waitFor(() => expect(editor.state().translation?.relay?.turn).toBe(2))
    expect(shown(editor).status).toBe('')
    // On a retry the whole request, the complaint after it, is the second choice, and refused, the box shows it in place of what was wrong.
    const whole = relay.waiting()?.message ?? ''
    expect(shown(editor).request.value).not.toBe(whole)
    expect(editor.dispatch({ type: 'copyRelay', text: whole, copied: false })).toEqual({ ok: true })
    expect(shown(editor)).toMatchObject({
      status: 'This browser did not let the page copy. The text is selected in the request box: copy it from there.',
      request: { value: whole },
    })
    const before = editor.state()
    expect(editor.dispatch({ type: 'copyRelay', text: 'a text of no turn', copied: true })).toMatchObject({ ok: false, code: 'not-found' })
    expect(editor.state()).toBe(before)
    editor.dispatch({ type: 'stopTranslation' })
    await run
    expect(editor.dispatch({ type: 'copyRelay', text: whole, copied: true })).toMatchObject({ ok: false, code: 'not-found' })
    expect(editor.state().status.text).toBe(before.status.text)
  })

  // The answer pasted is read as a host model's answer is: the review,
  // and the turn gone with what was pasted for it.
  test('an answer pasted and checked is held for review, the turn gone', async () => {
    const { relay, editor } = relayed(claimsReport())
    const { run } = await asked(editor)
    const request = JSON.parse(relay.waiting()?.prompt.user ?? '{}') as Asked
    const words = Object.fromEntries(request.words.map((word, at) => [word.key, `fr ${String.fromCharCode(97 + at)}`]))
    expect(paste(editor, `Here it is:\n\n\`\`\`json\n${JSON.stringify({ into: FRENCH, words, expressions: {} })}\n\`\`\``)).toEqual({ ok: true })
    expect(await run).toEqual({ ok: true })
    expect(relay.waiting()).toBeUndefined()
    expect(editor.state().translation).toMatchObject({ relay: null, busy: false, review: { rows: expect.arrayContaining([expect.anything()]) } })
  })

  // A turn stopped goes, so an answer pasted afterwards finds nothing to
  // answer rather than being kept for whatever is asked next.
  test('a turn stopped goes with its run, and its actions are refused', async () => {
    const { relay, editor } = relayed(claimsReport())
    const { run } = await asked(editor)
    editor.dispatch({ type: 'stopTranslation' })
    expect(relay.waiting()).toBeUndefined()
    expect(editor.state().translation?.relay).toBeNull()
    await run
    expect(editor.dispatch({ type: 'editRelayAnswer', text: '{}' })).toMatchObject({ ok: false, code: 'unavailable' })
    expect(editor.dispatch({ type: 'answerRelay' })).toMatchObject({ ok: false, code: 'unavailable' })
  })

  // Held for its language, as the run is (0086): under another, the part
  // says where it waits, and nothing of the turn is drawn or answered.
  test('is drawn only under its run’s language, and refused under another in the sentence the part says there', async () => {
    const { relay, editor, session } = relayed(claimsReport())
    await asked(editor)
    editor.dispatch({ type: 'setLanguage', locale: session.document().locale })
    expect(editor.state().translation).toMatchObject({ relay: null, status: expect.stringContaining('A model is translating into French (Switzerland)') })
    expect(editor.dispatch({ type: 'editRelayAnswer', text: '{}' })).toMatchObject({
      ok: false,
      code: 'unavailable',
      message: expect.stringContaining('translating'),
    })
    // A copy of the turn's own text, told under another language -- a clipboard that answered after the switch -- is refused there too.
    expect(editor.dispatch({ type: 'copyRelay', text: relay.waiting()?.message ?? '', copied: true })).toMatchObject({
      ok: false,
      code: 'unavailable',
      message: expect.stringContaining('translating'),
    })
    expect(relay.waiting()).toBeDefined()
    editor.dispatch({ type: 'setLanguage', locale: FRENCH })
    expect(shown(editor).turn).toBe(1)
  })

  // Each turn is counted, so that a builder tells one arriving from one
  // found waiting by it; a second editor's relay is its own.
  test('counts each turn the editor shows, from 1', async () => {
    const { editor } = relayed(claimsReport())
    const { run } = await asked(editor)
    expect(shown(editor).turn).toBe(1)
    paste(editor, JSON.stringify({ into: 'de-CH', words: {}, expressions: {} }))
    await vi.waitFor(() => expect(editor.state().translation?.relay?.turn).toBe(2))
    editor.dispatch({ type: 'stopTranslation' })
    await run
  })
})

describe('the chat a host names, and the relay it gives', () => {
  // A chat is a link a person opens; the builders name none of their own,
  // and the link carries nothing of the request.
  test('is a link opened in a new tab that carries nothing of the request, and absent where the host names none', async () => {
    const { relay, editor } = relayed(claimsReport(), { chat: CHAT })
    await asked(editor)
    expect(shown(editor).chat).toEqual({ label: 'Open Example Chat in a new tab', href: 'https://chat.example/new' })
    expect(relay.waiting()?.message).not.toContain(CHAT.href)
    const { editor: none } = relayed(claimsReport())
    await asked(none)
    expect(shown(none).chat).toBeNull()
  })

  // A host's mistake is refused as the editor is made, not met by a person
  // pressing a link that goes nowhere, or anywhere.
  test('refuses a chat that is no http or https link, a relay of another shape, and an ask beside a relay', () => {
    const session = sessionOver(claimsReport())
    const relay = createRelay<RequestKind>()
    for (const chat of [
      'https://chat.example/' as never,
      { name: '', href: 'https://chat.example/' },
      { name: 'Chat', href: 'javascript:alert(1)' },
      { name: 'Chat', href: 'https://chat.example/ x' },
    ])
      expect(() => createReportEditor(session, { model: { relay, chat } }), JSON.stringify(chat)).toThrow(RangeError)
    expect(() => createReportEditor(session, { model: { relay: {} as typeof relay } })).toThrow('A relay needs ask, waiting, subscribe and answer')
    expect(() => createReportEditor(session, { model: { relay, ask: relay.ask } as never })).toThrow('not both')
  })

  // What the editor's listeners throw as a turn arrives has no action to
  // surface from: thrown into the relay, it would end the run as a model
  // not reached and leave the relay holding a turn nobody answers.
  test('what a listener throws as a turn arrives is thrown by askTranslation once its run ends, the turn kept', async () => {
    const { relay, editor } = relayed(claimsReport())
    let thrown = false
    editor.subscribe(() => {
      if (!thrown && editor.state().translation?.relay != null) {
        thrown = true
        throw new Error('the listener failed')
      }
    })
    const { run } = await asked(editor)
    // Every promise the run's turn could have settled on, settled: the run still waits on the person.
    for (let tick = 0; tick < 100; tick += 1) await Promise.resolve()
    expect(thrown).toBe(true)
    expect(relay.waiting()).toBeDefined()
    expect(editor.state().translation?.busy).toBe(true)
    const request = JSON.parse(relay.waiting()?.prompt.user ?? '{}') as Asked
    paste(editor, JSON.stringify({ into: FRENCH, words: Object.fromEntries(request.words.map(({ key, source }) => [key, source])), expressions: {} }))
    await expect(run).rejects.toThrow('the listener failed')
    expect(editor.state().translation?.review).not.toBeNull()
  })

  // A disposed editor's run is stopped, its turn with it, and the relay's
  // next turn reaches an editor that no longer follows it.
  test('is no longer followed once the editor is disposed', async () => {
    const { relay, editor } = relayed(claimsReport())
    const { run } = await asked(editor)
    editor.dispose()
    expect(relay.waiting()).toBeUndefined()
    expect(await run).toMatchObject({ ok: false, code: 'disposed' })
    const before = editor.state()
    void relay.ask({ kind: 'translation', system: 's', user: 'u', attempt: 1, limit: 1 }, { onCancel: () => undefined })
    expect(relay.waiting()).toBeDefined()
    expect(editor.state()).toBe(before)
  })
})

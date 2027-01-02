/**
 * The Studio: formancy.ai's room, with a report builder in it.
 *
 * One shell (formancy.ai 0106): a bar with the wordmark, the starter picker,
 * the framework switch, the Preview's toggle and the button that opens the
 * starter's example changes (`change-examples.tsx`, `starters/examples.ts`);
 * under it the builder --
 * the workbench's three panes, whose side panes each hide from their own
 * header -- and the Preview, the real PDF on white paper. The picker opens a
 * starter's session, kept while the page lives (`workspace.ts`); the switch
 * shows the React or the Angular builder over the same editor
 * (`builder/builder-pane.tsx`); the Preview prints whatever the session
 * holds now (`preview/preview-pane.tsx`).
 *
 * The Preview stands beside the builder in a window with room for it, and
 * in the builder's middle, in the design view's place, in any other
 * (0029, `layout.ts`). Whether it is shown, and where, is the editor's: the
 * bar's toggle, the toolbar's Design view and both builders read and change
 * the one state, and a framework switch keeps it.
 *
 * An example change pressed in the bar is written into the box a change is
 * described in by the editor's own action, so both builders draw it, and
 * the keyboard goes there; nothing is asked until the visitor presses Ask
 * (0087, 0095).
 */
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactElement } from 'react'
import { pageParts } from '@formancy/report-builder-core'
import type { EditorLocale, HostViewPlace, Selection } from '@formancy/report-builder-core'
import type { ImageResolver } from '@formancy/report-runtime'
import type { KeepFont } from './questions/whole-page.js'
import { BuilderPane, FRAMEWORKS } from './builder/builder-pane.js'
import type { Framework } from './builder/builder-pane.js'
import { focusWhenDrawn } from './focus.js'
import { Mark } from './wordmark.js'
import { PreviewPane } from './preview/preview-pane.js'
import type { ProblemTarget } from './preview/problems.js'
import { LEGAL_NOTICE, PRIVACY_NOTICE } from '../../pages/src/links.js'
import { ChangeExamples } from './change-examples.js'
import type { Print } from './questions/answers.js'
import { NOTHING_KEPT } from './questions/draft.js'
import type { Kept } from './questions/draft.js'
import { QuestionsPane } from './questions/questions-pane.js'
import { Segmented } from './segmented.js'
import type { StudioStarter } from './starters/codec.js'
import { exampleActions } from './starters/examples.js'
import { starterExamples, starterLabel, starterShows } from './starters/words.js'
import { LANGUAGES, StudioLocale, studioText } from './text/text.js'
import type { Opened, Workspace } from './workspace.js'

/** What stands beside the page: the few things it asks, or the whole builder (0133). */
export type StudioView = 'questions' | 'settings'

/**
 * The keys of whoever adapts a page (0136), wherever the keyboard is, for a
 * press leaves it on nothing as often as not: Ctrl+Z and Ctrl+Y (Cmd on a
 * Mac), and Delete, which takes the open part off the page. In a field they
 * are the field's own, but for undoing a measure that is taken: the field
 * gave the number back, and the page did not (0137).
 */
function adapts(event: KeyboardEvent, editor: Opened['editor']): void {
  const { target } = event
  const typed =
    target instanceof Element &&
    target.closest('[contenteditable]:not([contenteditable="false"]), textarea, select, input:not([type="checkbox"], [type="radio"])') !== null
  const [held, key] = [event.ctrlKey || event.metaKey, event.key.toLowerCase()]
  const taken = held && target instanceof HTMLElement && target.dataset['taken'] === 'true'
  if ((typed && !taken) || event.altKey || event.defaultPrevented) return
  if (held && (key === 'z' || key === 'y')) {
    event.preventDefault()
    editor.dispatch({ type: key === 'y' || event.shiftKey ? 'redo' : 'undo' })
    return
  }
  const state = editor.state()
  const open = pageParts(state).page.find(({ selected }) => selected)
  // The payment part and the e-invoice are taken off where the template is built.
  if (held || key !== 'delete' || open === undefined || open.part !== undefined) return
  event.preventDefault()
  editor.dispatch({ type: 'removeFromPage', key: open.key })
}

/** The Preview's id, for the bar's toggle to say what it shows and hides. */
const PREVIEW = 'studio-preview'

/** The box a change is described in, by the builders' hook for it: one in whichever builder is shown (0095). */
const DESCRIBE = '[data-report-part="change-describe"]'

const same = (selection: Selection | null, target: ProblemTarget): boolean =>
  selection !== null && 'id' in selection && selection.id === target.id && selection.column === target.column

export function Studio({
  starters,
  workspace,
  images,
  keepFont = () => undefined,
  keepOwn,
  yours,
  cuts,
  locale: opensIn = 'en',
  opensWith = 'settings',
}: {
  starters: readonly StudioStarter[]
  workspace: Workspace
  images: ImageResolver
  /** Keeps a font a page is to be written in (0148); without it, none is kept, and its print says so. */
  keepFont?: KeepFont
  /** Keeps a font a person brought for the whole page, marked as theirs. */
  keepOwn?: ((digest: string, bytes: Uint8Array, missing: { readonly bold: boolean; readonly italic: boolean }) => void) | undefined
  /** Whether `digest` is a font a person brought. */
  yours?: ((digest: string) => boolean) | undefined
  /** What is missing of a font a person brought. */
  cuts?: ((digest: string) => { readonly bold: boolean; readonly italic: boolean } | undefined) | undefined
  /** The language the page opens in, the workspace's; English when absent. */
  locale?: EditorLocale
  /** What the page opens with; the builder when absent. */
  opensWith?: StudioView
}): ReactElement {
  const [locale, setLocale] = useState(opensIn)
  const t = studioText(locale)
  // The first starter listed, where studioStarters puts the one the Studio opens on (0082).
  const [starterId, setStarterId] = useState(starters[0]?.id ?? '')
  const [framework, setFramework] = useState<Framework>('react')
  const [view, setView] = useState(opensWith)
  const [print, setPrint] = useState<Print | null>(null)
  /** Whether the logo and the sender are already on the letter paper (0155); a new starter begins with No. */
  const [onPaper, setOnPaper] = useState(false)
  /** What was typed and not taken yet, by starter: it outlives its part, the view and the picker (0135). */
  const [keeps, setKeeps] = useState<ReadonlyMap<string, Kept>>(new Map())
  const kept = keeps.get(starterId) ?? NOTHING_KEPT
  const asks = view === 'questions'
  const builder = useRef<HTMLDivElement>(null)
  /** The element the keyboard last stood on below the bar, for a Preview moved from under it to take it along. */
  const lastFocused = useRef<EventTarget | null>(null)
  const opened = workspace.open(starterId)
  const { editor } = opened
  const preview = useSyncExternalStore(editor.subscribe, () => editor.state().hostView)
  const shown = preview?.shown === true
  const beside = shown && preview.place === 'beside'

  // The window narrowed past the width moves the Preview from beside the
  // builder into its middle: the keyboard in it goes along, onto the
  // region the builder draws it in, rather than down to the page. Out of
  // the middle, the builder hands it to the design view itself.
  useLayoutEffect(() => {
    const last = lastFocused.current
    const dropped = document.activeElement === null || document.activeElement === document.body
    if (beside || !(last instanceof Node) || last.isConnected || !dropped) return
    focusWhenDrawn(() => builder.current?.querySelector<HTMLElement>('[data-report-part="view"]') ?? null)
  }, [beside])

  useEffect(() => {
    if (!asks) return undefined
    const press = (event: KeyboardEvent): void => adapts(event, editor)
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [asks, editor])

  // A screen reader pronounces the page as it says it is written.
  useLayoutEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  /** The page, the Preview and every editor in `next` at once (0114). */
  function speak(next: EditorLocale): void {
    workspace.speak(next)
    setLocale(next)
  }

  /**
   * A problem's component, selected in the builder and the keyboard put on
   * its outline row -- the pane a narrow screen shows is the outline's, so
   * the row is on screen -- once the builder has drawn the new selection.
   */
  function select(target: ProblemTarget): void {
    if (asks) {
      // The questions open on what is selected, and the keyboard stays on the list of what printing found.
      editor.dispatch(target.column === undefined ? { type: 'select', id: target.id } : { type: 'select', id: target.id, column: target.column })
      return
    }
    const row = (): HTMLElement | null => builder.current?.querySelector<HTMLElement>('[role="treeitem"][aria-selected="true"]') ?? null
    const before = row()
    const already = same(editor.state().selection, target)
    editor.dispatch(target.column === undefined ? { type: 'select', id: target.id } : { type: 'select', id: target.id, column: target.column })
    editor.dispatch({ type: 'openPanel', panel: 'outline' })
    focusWhenDrawn(() => {
      const now = row()
      return now !== null && (already || now !== before) ? now : null
    })
  }

  /** From the questions to where the template is built, on what is selected, the keyboard on the first thing it is asked there. */
  function openSettings(): void {
    setView('settings')
    editor.dispatch({ type: 'openPanel', panel: 'properties' })
    focusWhenDrawn(() => builder.current?.querySelector<HTMLElement>('[data-pane="properties"] :is(input, select, textarea, [role="textbox"])') ?? null)
  }

  /** On a phone, where the page is under the questions: it is brought into sight, and the keyboard with it. */
  function seePage(): void {
    const paper = document.getElementById(PREVIEW)
    paper?.scrollIntoView({ block: 'start' })
    paper?.querySelector<HTMLElement>('[role="region"]')?.focus({ preventScroll: true })
  }

  /**
   * An example change, pressed: its words in the change's box and the
   * properties shown, by the editor's actions, and the keyboard put on the
   * box once the builder has drawn the words there and the box is in
   * sight -- on a phone, once the properties are the pane it shows; a
   * browser that cannot say what is in sight takes it at the words.
   */
  function describe(words: string): void {
    for (const action of exampleActions(words)) editor.dispatch(action)
    focusWhenDrawn(() => {
      const box = builder.current?.querySelector<HTMLTextAreaElement>(DESCRIBE) ?? null
      return box !== null && box.value === words && box.checkVisibility?.() !== false ? box : null
    })
  }

  /**
   * The bar's toggle: hides the Preview in sight, and shows one hidden. One
   * shown but out of sight -- in the middle of a phone's builder while it
   * shows another pane -- it brings into sight, so every press changes what
   * is seen; a browser that cannot say what is in sight hides it.
   */
  function toggle(): void {
    const inSight = document.getElementById(PREVIEW)?.checkVisibility?.() !== false
    editor.dispatch({ type: shown && inSight ? 'hideHostView' : 'showHostView' })
  }

  // Hidden, the Preview is not drawn and prints nothing; shown again, it
  // prints what the session holds then.
  const pane = (place: HostViewPlace): ReactElement => (
    <PreviewPane
      key={starterId}
      id={PREVIEW}
      place={place}
      opened={opened}
      images={images}
      select={select}
      onPrint={asks ? setPrint : undefined}
      quiet={asks}
      kept={kept}
      alreadyOnPaper={asks ? onPaper : false}
      letterPaper={asks}
    />
  )
  const proves = `${starterId}-proves`
  return (
    <StudioLocale value={locale}>
      <div className="studio">
        <a className="skip" href="#studio-main">
          {t(asks ? 'skip.page' : 'skip')}
        </a>
        <header className="studio-bar">
          <h1 className="wordmark">
            <Mark />
            Formancy Report Studio
          </h1>
          <div className="starter">
            <label htmlFor="studio-starter" className="eyebrow">
              {t('starter')}
            </label>
            <select
              id="studio-starter"
              value={starterId}
              aria-describedby={proves}
              onChange={(event) => {
                setStarterId(event.target.value)
                setOnPaper(false)
              }}
            >
              {starters.map((starter) => (
                <option key={starter.id} value={starter.id}>
                  {starterLabel(starter, locale)}
                </option>
              ))}
            </select>
          </div>
          <Segmented
            legend={t('view')}
            name="view"
            className="view"
            options={[
              { value: 'questions', label: t('view.questions') },
              { value: 'settings', label: t('view.settings') },
            ]}
            value={view}
            onChange={setView}
          />
          {asks ? null : (
            <>
              <Segmented legend={t('builder')} name="framework" className="framework" options={FRAMEWORKS} value={framework} onChange={setFramework} />
              <button type="button" className="tool" aria-pressed={shown} aria-controls={shown ? PREVIEW : undefined} onClick={toggle}>
                {t('preview')}
              </button>
              <ChangeExamples key={starterId} examples={starterExamples(starterId, locale)} describe={describe} />
            </>
          )}
          <select
            id="studio-language"
            className="language"
            aria-label={t('language')}
            value={locale}
            onChange={(event) => speak(event.target.value as EditorLocale)}
          >
            {LANGUAGES.map(({ locale: tag, name }) => (
              <option key={tag} value={tag} lang={tag}>
                {name}
              </option>
            ))}
          </select>
          {/* Reached by whoever arrives here first: no page of the site stands over this one. */}
          <nav className="legal" aria-label={t('legal')}>
            <a href={LEGAL_NOTICE}>{t('legal.notice')}</a>
            <a href={PRIVACY_NOTICE}>{t('legal.privacy')}</a>
          </nav>
          <p id={proves} className="proves">
            {t('shows', { what: starterShows(opened.starter, locale) })}
          </p>
        </header>
        <main
          id="studio-main"
          tabIndex={-1}
          className="studio-main"
          data-preview={shown || asks ? undefined : 'hidden'}
          data-view={view}
          onFocus={(event) => {
            lastFocused.current = event.target
          }}
        >
          {asks ? (
            <QuestionsPane
              key={`questions ${starterId}`}
              opened={opened}
              images={images}
              keepFont={keepFont}
              keepOwn={keepOwn}
              yours={yours}
              cuts={cuts}
              print={print}
              openSettings={openSettings}
              seePage={seePage}
              kept={kept}
              keep={(next) => setKeeps((before) => new Map(before).set(starterId, next))}
              onPaper={onPaper}
              setOnPaper={setOnPaper}
            />
          ) : (
            <div ref={builder} className="studio-builder">
              <BuilderPane key={starterId} framework={framework} editor={editor} hostView={pane('middle')} />
            </div>
          )}
          {beside || asks ? pane('beside') : null}
        </main>
      </div>
    </StudioLocale>
  )
}

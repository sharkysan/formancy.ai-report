/**
 * The report builder for React: the workbench's three panes over one
 * report-builder-core editor -- the palette and the outline, the design
 * view, the properties and the problems -- with the toolbar above them and
 * the status line below.
 *
 * It renders the editor's state and dispatches what the person did; it
 * decides nothing the editor decides. Keys are `actionForKey`'s, places are
 * the editor's drop targets, words are its catalogue. What is React's is
 * the subscription (`useSyncExternalStore`), the DOM, and focus: where focus
 * goes after an action, which only the builder can know, because only it
 * knows which element the person was on.
 *
 * The document and its history live in the session, so unmounting this and
 * mounting another builder -- React or Angular -- over the same session
 * loses nothing, and leaves no subscription behind.
 *
 * A host may give a view of its own -- the Studio's PDF -- which stands in
 * the design view's place while the editor says so (0029): a bare region,
 * named by the editor's `hostView`, holding what the host gave and nothing
 * of the builder's, its keys the host's.
 *
 * A report written in more than one language has a switch between them
 * beside its title, which shows and edits the words of the one chosen
 * (0063).
 *
 * Where the host gave the editor a store for images, the palette ends with
 * Add image…, and the report's own properties list its images (0033): the
 * file a person chooses goes to `editor.addImage`, which says what became
 * of it; nothing here reads it.
 *
 * Where the host gave the editor a model, a model's translation of the
 * language edited (0086, translation.tsx) and a change a person describes
 * in words (0095, change.tsx) are asked for at the foot of the properties
 * pane and answered above the form (0104). The keyboard never drops from either to the page: once
 * the button it stood on there is gone -- Apply done, Stop as the run
 * ends, Review again, Discard -- it goes, in the translation, to the
 * review's Apply, else Ask, else the language switch, else the first
 * field; in the change, to the review's Apply, else an Ask that asks, the
 * description still there, else the box the change is described in.
 */
import { useCallback, useId, useLayoutEffect, useMemo, useRef } from 'react'
import type { KeyboardEvent, ReactElement, ReactNode } from 'react'
import { actionForKey, editorText } from '@formancy/report-builder-core'
import type {
  DiagnosticEntry,
  DragSubject,
  DropTarget,
  EditorAction,
  EditorOutcome,
  EditorPanel,
  HideablePanel,
  PropertyAction,
  ReportEditor,
} from '@formancy/report-builder-core'
import type { ComponentKind } from '@formancy/report-spec'
import { Canvas } from './canvas.js'
import { Change, ChangeAnswer } from './change.js'
import { Diagnostics } from './diagnostics.js'
import { ImageChooser } from './image-chooser.js'
import { ImageLibrary } from './image-library.js'
import { Outline } from './outline.js'
import { Palette } from './palette.js'
import { Places } from './places.js'
import { usePointerDrag } from './pointer-drag.js'
import { Properties } from './properties.js'
import { Toolbar } from './toolbar.js'
import { Translation, TranslationAnswer } from './translation.js'
import { useEditorState } from './use-editor-state.js'

export interface ReportBuilderProps {
  /**
   * The editor to render: one person's view of a report session. The
   * builder subscribes while it is mounted and never disposes the editor;
   * whoever created it does, once no builder shows it.
   */
  readonly editor: ReportEditor
  /**
   * What the builder draws in the design view's place while the editor's
   * `view` is the host's: the host's own view, named by the editor's
   * `hostView`. The builder lends it the middle pane's box and a region's
   * name, none of report-builder.css's rules -- the workbench's `.wb *`
   * reaches it, turning transitions off under reduced motion -- and none of
   * its keys; it is mounted only while drawn.
   */
  readonly hostView?: ReactNode
}

/**
 * Where focus goes once the result of an action is drawn: the selection's
 * outline row, the place dialog this builder has just opened, the element
 * that opened it, a pane, where a group's button says (`then`): a button
 * of the group with that key, or its first field; or, from a model's
 * translation whose button it stood on went, the first of `TRANSLATION_FOCUS`,
 * from a described change, the first of `CHANGE_FOCUS`, and from a
 * problem's Fix that asked, the first of `FIX_FOCUS`.
 */
type FocusAfter = 'selection' | 'places' | 'opener' | 'translation' | 'change' | 'fix' | EditorPanel | NonNullable<PropertyAction['then']>

/**
 * Where the keyboard goes from a model's translation once the button it
 * stood on there is gone, the first of these that is drawn, else the first
 * field: the review's Apply, Ask, which asks for the rest, and the language
 * switch (0086).
 */
const TRANSLATION_FOCUS = ['[data-report-part="translation-apply"]', '[data-report-part="translation-ask"]', '[data-report-part="language"]']

/**
 * Where the keyboard goes from a described change once the button it
 * stood on there is gone, the first of these that is drawn: the review's
 * Apply, Ask where it asks -- after Stop or Discard, the description still
 * there -- and the box the change is described in, which Apply clears for
 * the next change (0095).
 */
const CHANGE_FOCUS = [
  '[data-report-part="change-apply"]',
  '[data-report-part="change-ask"]:not([aria-disabled="true"])',
  '[data-report-part="change-describe"]',
]

/**
 * Where the keyboard goes once a problem's Fix asked (0097), the first of
 * these that is drawn: where 0095's Ask leaves it, Copy where a turn
 * waits already, else the change's Ask, which a turn arriving moves it on
 * from to Copy.
 */
const FIX_FOCUS = ['[data-report-part="relay-copy"]', '[data-report-part="change-ask"]']

/** Either part's Ask, which the keyboard leaves for an answer that arrives while it stands there (0104). */
const ASK = '[data-report-part="change-ask"], [data-report-part="translation-ask"]'

/**
 * The properties' first field: of their form, never a box of a model's
 * turn a person carries, which stands in the pane above it (0087).
 */
const FIRST_FIELD = '[data-report-part="properties"] :is(input, select, textarea)'

/** A field that keeps its own keys: Ctrl+Z in it undoes typing, not the report, and its arrows move its caret. A checkbox has no typing to undo. */
function keepsItsKeys(element: EventTarget): boolean {
  if (element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) return true
  return element instanceof HTMLInputElement && element.type !== 'checkbox'
}

export function ReportBuilder({ editor, hostView }: ReportBuilderProps): ReactElement {
  const state = useEditorState(editor)
  const t = useMemo(() => editorText(state.locale), [state.locale])
  // Every id this builder mints starts here, so two builders on one page never share one.
  const ids = useId()
  const tree = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLElement>(null)
  /** The host's view's region, while it stands in the design view's place. */
  const view = useRef<HTMLElement>(null)
  /** The last key press the host's view had first: React bubbles one from a portal the host opened there through the view, wherever the portal's DOM is. */
  const hostKey = useRef<Event | null>(null)
  /** The element the keyboard last stood on in this builder, for a middle pane swapped from under it to hand the keyboard on. */
  const lastFocused = useRef<EventTarget | null>(null)
  /** Whether that element stood in the properties form, for a row taken from under it to hand the keyboard to the first field. */
  const lastInProperties = useRef(false)
  /** Whether it stood in a model's translation, for a button taken from under it to hand the keyboard on (0086). */
  const lastInTranslation = useRef(false)
  /** Whether it stood in a described change, for a button taken from under it to hand the keyboard on (0095). */
  const lastInChange = useRef(false)
  const sheet = useRef<HTMLDivElement>(null)
  const fields = useRef<HTMLDivElement>(null)
  const problemList = useRef<HTMLUListElement>(null)
  const root = useRef<HTMLElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  /** What the place dialog was placing when it closed, for focus to find its palette entry. */
  const closed = useRef<DragSubject | null>(null)
  const wanted = useRef<FocusAfter | null>(null)

  const focus = useCallback(
    (where: FocusAfter): void => {
      const selectedRow = (): HTMLElement | null => tree.current?.querySelector<HTMLElement>('[role="treeitem"][aria-selected="true"]') ?? null
      if (typeof where === 'object') {
        // The groups stand in the form in the order of the state's rows: the one with the key, by its place among them.
        const groups = editor.state().properties.rows.flatMap((row) => ('group' in row ? [row.group.key] : []))
        const element = fields.current?.querySelectorAll<HTMLElement>('[data-report-part="property-group"]')[groups.indexOf(where.group)]
        return (
          where.button === undefined
            ? element?.querySelector<HTMLElement>('input, select, textarea')
            : element?.querySelectorAll<HTMLElement>(':scope > button')[where.button]
        )?.focus()
      }
      switch (where) {
        // After an action that leaves nothing selected -- an undo of an
        // insert -- the tree itself: a row given focus would select itself,
        // and the next Delete would delete what nobody chose.
        case 'selection':
          return (selectedRow() ?? tree.current)?.focus()
        // Shown from the toolbar: the tree's tab stop, as Tab would reach it.
        case 'outline':
          return (selectedRow() ?? tree.current?.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]') ?? tree.current)?.focus()
        case 'places':
          return root.current?.querySelector<HTMLElement>('[data-report-part="places"] button')?.focus()
        // What opened the place dialog; when another builder opened it -- the
        // drag outlived the builder that started it -- the palette entry of
        // what is being placed, or what is being moved, which stay in the
        // outline pane the dialog floated over.
        case 'opener': {
          const subject = closed.current
          const from =
            opener.current ??
            (subject !== null && 'kind' in subject
              ? root.current?.querySelector<HTMLElement>(`[data-report-part="palette-item"][data-kind="${subject.kind}"]`)
              : null) ??
            selectedRow() ??
            tree.current
          opener.current = null
          closed.current = null
          return from?.focus()
        }
        // The design view, or the host's view standing in its place.
        case 'canvas':
          return (canvas.current ?? view.current)?.focus()
        case 'properties':
          return fields.current?.querySelector<HTMLElement>(FIRST_FIELD)?.focus()
        case 'translation': {
          const next = TRANSLATION_FOCUS.reduce<HTMLElement | null>(
            (found, selector) => found ?? root.current?.querySelector<HTMLElement>(selector) ?? null,
            null,
          )
          return (next ?? fields.current?.querySelector<HTMLElement>(FIRST_FIELD))?.focus()
        }
        case 'change':
        case 'fix':
          return (where === 'change' ? CHANGE_FOCUS : FIX_FOCUS)
            .reduce<HTMLElement | null>((found, selector) => found ?? root.current?.querySelector<HTMLElement>(selector) ?? null, null)
            ?.focus()
        case 'diagnostics':
          // The list, not its first entry: what is said first is how many there are.
          return problemList.current?.focus()
      }
    },
    [editor],
  )

  // After a render, the focus the action that caused it asked for: only now
  // is the row it selected, or the pane it opened, in the document.
  useLayoutEffect(() => {
    const where = wanted.current
    if (where === null) return
    wanted.current = null
    focus(where)
  })

  // The middle pane swapped by the host -- its view placed or shown from
  // outside, as the window crosses a width -- takes the keyboard along
  // rather than drop it on the page: where the element it stood on went
  // with the pane, and nothing has taken it since, it goes to what stands
  // in the middle now.
  useLayoutEffect(() => {
    const last = lastFocused.current
    const dropped = document.activeElement === null || document.activeElement === document.body
    if (last instanceof Node && !last.isConnected && dropped) focus('canvas')
  }, [state.view, focus])

  // An undo or a redo that takes away the row the keyboard stood on in the
  // properties -- an image's Remove, the add undone or the remove redone --
  // would leave it on the page: it goes to the first field, as a Remove
  // that worked sends it.
  useLayoutEffect(() => {
    const last = lastFocused.current
    const dropped = document.activeElement === null || document.activeElement === document.body
    if (lastInProperties.current && last instanceof Node && !last.isConnected && dropped) focus('properties')
  }, [state, focus])

  // A model's translation whose button the keyboard stood on is gone --
  // Apply done, Stop as its run ended, Review again, Discard -- would leave
  // it on the page: it goes to Apply, Ask or the language switch (0086).
  // While the run still waits and the part is drawn -- an answer pasted
  // into a relay and checked, its turn gone and its review not yet drawn --
  // it waits for what the run comes to: the review's Apply, or the next
  // turn's Copy (0087).
  useLayoutEffect(() => {
    const last = lastFocused.current
    const dropped = document.activeElement === null || document.activeElement === document.body
    const waits = state.translation?.busy === true && !state.hidden.includes('properties')
    if (lastInTranslation.current && last instanceof Node && !last.isConnected && dropped && !waits) focus('translation')
  }, [state, focus])

  // So does a described change's: Apply done, Stop as its run ended, Review
  // again, Discard -- to Apply, an Ask that asks or the box the change is
  // described in (0095); and while its run still waits it waits too.
  useLayoutEffect(() => {
    const last = lastFocused.current
    const dropped = document.activeElement === null || document.activeElement === document.body
    const waits = state.change?.busy === true && !state.hidden.includes('properties')
    if (lastInChange.current && last instanceof Node && !last.isConnected && dropped && !waits) focus('change')
  }, [state, focus])

  // An answer stands above the form, and Ask, which the keyboard may still
  // be on, under it: a person who asked and waited would have to go back
  // over the form to what they asked for, and see nothing of it where the
  // pane is scrolled to its foot. So it goes to the answer's Apply, as from
  // Stop; the keyboard anywhere else -- typing the next change, in a field
  // -- stays where it is (0104).
  const answered = state.change?.answered === true ? 'change' : state.translation?.answered === true ? 'translation' : null
  const lastAnswered = useRef(answered)
  useLayoutEffect(() => {
    const arrived = answered !== null && lastAnswered.current === null
    lastAnswered.current = answered
    const on = document.activeElement
    if (arrived && root.current?.contains(on) === true && on?.matches(ASK) === true) focus(answered)
  }, [answered, focus])

  /**
   * Dispatches `action`; when it succeeds, focus goes to `then` -- at once
   * if nothing changed, else once the change is drawn -- or where the
   * outcome says, where the action decided it only once done: a run's
   * button, whose run a split moved (0061).
   */
  function act(action: EditorAction, then?: FocusAfter): EditorOutcome {
    const before = editor.state()
    const outcome = editor.dispatch(action)
    const where = outcome.ok ? (outcome.then ?? then) : undefined
    if (where === undefined) return outcome
    if (editor.state() === before) focus(where)
    else wanted.current = where
    return outcome
  }

  const drag = usePointerDrag(editor, { tree, canvas, sheet }, () => {
    wanted.current = 'selection'
  })

  function onKeyDown(event: KeyboardEvent<HTMLElement>): void {
    // A key pressed in the host's view is the host's, as a text field's are its own.
    if (event.defaultPrevented || keepsItsKeys(event.target) || event.nativeEvent === hostKey.current) return
    const inTree = tree.current?.contains(event.target as Node) === true
    const action = actionForKey(event, inTree ? 'outline' : 'editor', state.drag !== null)
    if (action === undefined) return
    event.preventDefault()
    if (action.type === 'cancelDrag' && state.drag?.via === 'keyboard') return cancelPlaces()
    act(action, inTree ? 'selection' : undefined)
  }

  /**
   * Opens the place dialog for `subject`, focus to return to `from`, and
   * puts focus on its first place. Only here: a dialog that opened in
   * another builder -- the drag is the editor's, and outlives a builder --
   * is drawn by this one without taking the keyboard from where it is. It
   * floats over the outline pane, so that is the pane a narrow screen shows.
   */
  function openPlaces(subject: DragSubject, from: HTMLElement): void {
    opener.current = from
    if (!act({ type: 'startDrag', subject, via: 'keyboard' }).ok) {
      opener.current = null
      return
    }
    act({ type: 'openPanel', panel: 'outline' })
    // The drag began, so the dialog is drawn next: focus goes there then.
    wanted.current = 'places'
  }

  /** Closes the place dialog, Cancel or Escape, focus back to what opened it. */
  function cancelPlaces(): void {
    closed.current = editor.state().drag?.subject ?? null
    act({ type: 'cancelDrag' }, 'opener')
  }

  function place(kind: ComponentKind, from: HTMLElement): void {
    openPlaces({ kind }, from)
  }

  function choose(subject: DragSubject, target: DropTarget): void {
    act(
      'kind' in subject ? { type: 'insert', kind: subject.kind, target: target.location } : { type: 'move', id: subject.id, target: target.location },
      'selection',
    )
  }

  function follow(entry: DiagnosticEntry): void {
    const { target } = entry
    if (target === null) act({ type: 'select', id: null })
    else if ('part' in target) act({ type: 'select', part: target.part }, 'selection')
    else act(target.column === undefined ? { type: 'select', id: target.id } : { type: 'select', id: target.id, column: target.column }, 'selection')
  }

  /**
   * A problem's Fix pressed (0097): `askFix`, which takes time and is no
   * action. A run started takes the keyboard to the change's part once it
   * is drawn, the properties shown for it; a Fix refused leaves it on the
   * Fix, the live region saying why.
   */
  function fix(entry: DiagnosticEntry): void {
    const waited = editor.state().change?.busy === true
    void editor.askFix(entry.key)
    if (!waited && editor.state().change?.busy === true) wanted.current = 'fix'
  }

  const choosing = state.drag?.via === 'keyboard' ? state.drag : null
  const count = state.diagnostics.length
  const shows = (panel: HideablePanel): boolean => !state.hidden.includes(panel)

  /** A side pane's Hide, named after the pane; the design view takes its room and the keyboard. */
  const hide = (panel: HideablePanel, name: string): ReactElement => (
    <button
      type="button"
      data-report-part="hide-pane"
      aria-label={t('action.hidePane', { pane: name })}
      onClick={() => act({ type: 'hidePanel', panel }, 'canvas')}
    >
      {t('action.hide')}
    </button>
  )

  return (
    <section
      ref={root}
      aria-label={t('editor.label')}
      className="wb"
      data-report-part="editor"
      data-panel={state.panel}
      data-hidden={state.hidden.length === 0 ? undefined : state.hidden.join(' ')}
      onKeyDown={onKeyDown}
      onFocus={(event) => {
        lastFocused.current = event.target
        lastInProperties.current = event.target.closest('[data-report-part="properties"]') !== null
        lastInTranslation.current = event.target.closest('[data-report-part="translation"], [data-report-part="translation-answer"]') !== null
        lastInChange.current = event.target.closest('[data-report-part="change"], [data-report-part="change-answer"]') !== null
      }}
    >
      {/* A bar across the panes: report-builder.css spans every root child that is no pane. */}
      <div className="wb-pane">
        <header>
          <span data-report-part="title">{state.document.title}</span>
          {/* The language whose words the builder shows (0063): there only for a report written in more than one. */}
          {state.languages.declared.length > 1 ? (
            <select
              aria-label={t('language.label')}
              data-report-part="language"
              value={state.languages.edited}
              onChange={(event) => act({ type: 'setLanguage', locale: event.target.value })}
            >
              {state.languages.declared.map((language) => (
                <option key={language.locale} value={language.locale}>
                  {language.label}
                </option>
              ))}
            </select>
          ) : null}
          <Toolbar state={state} t={t} act={act} choosePlace={openPlaces} showPane={(pane) => act({ type: 'openPanel', panel: pane }, pane)} />
        </header>
      </div>

      {/* The place dialog floats over this pane: the canvas beside it stays
          in view, with the place the dialog's focus is on marked. Opening
          the dialog shows the pane, were it hidden. */}
      {shows('outline') ? (
        <section className="wb-pane" data-pane="outline">
          <header>
            <span>{t('pane.outline')}</span>
            {hide('outline', t('pane.outline'))}
          </header>
          <div className="wb-body">
            <Palette
              state={state}
              t={t}
              ids={ids}
              drag={drag}
              place={place}
              chooser={<ImageChooser state={state} t={t} ids={ids} choose={() => act({ type: 'chooseImage' }).ok} add={(file) => void editor.addImage(file)} />}
            />
            <Outline state={state} t={t} ids={ids} tree={tree} drag={drag} act={act} />
          </div>
          {choosing === null ? null : <Places state={state} drag={choosing} t={t} ids={ids} act={act} choose={choose} cancel={cancelPlaces} />}
        </section>
      ) : null}

      {/* The middle pane: the design view, or the host's view in its place --
          no workbench pane, so no rule of the builder's dresses what the host
          drew. Keyed, so that React draws each its own element rather than
          turn one into the other, the keyboard left on a pane no longer
          focusable. */}
      {state.view === 'host' ? (
        <section
          key="view"
          ref={view}
          aria-label={state.hostView?.name}
          data-pane="canvas"
          data-report-part="view"
          tabIndex={-1}
          onKeyDown={(event) => {
            hostKey.current = event.nativeEvent
          }}
        >
          {hostView}
        </section>
      ) : (
        <section key="design" className="wb-pane wb-canvas" data-pane="canvas">
          <header>{t('pane.canvas')}</header>
          <div className="wb-body">
            <Canvas state={state} t={t} canvas={canvas} sheet={sheet} drag={drag} select={(action) => act(action, 'selection')} />
          </div>
        </section>
      )}

      {/* The properties and the problems share the third column. On a narrow
          screen report-builder.css shows the one pane `data-panel` names, so
          this column says it is whichever of its two is asked for, and each
          half carries its own name for the other to be hidden by. Each half
          hides alone; the column goes with the second. */}
      {shows('properties') || shows('diagnostics') ? (
        <section className="wb-pane" data-pane={state.panel === 'diagnostics' || !shows('properties') ? 'diagnostics' : 'properties'}>
          {shows('properties') ? (
            <>
              <header data-pane="properties">
                <span>{state.properties.heading}</span>
                {state.selection === null ? null : (
                  <button type="button" onClick={() => act({ type: 'select', id: null }, 'properties')}>
                    {t('properties.report')}
                  </button>
                )}
                {hide('properties', t('pane.properties'))}
              </header>
              <div ref={fields} className="wb-body" data-pane="properties">
                {/* What a model answered stands above the form, whose height a
                    row's focus changes, and what it is asked with under it, at
                    the pane's foot (0104). */}
                {state.change?.answered === true ? <ChangeAnswer change={state.change} act={(action) => act(action)} /> : null}
                {state.translation?.answered === true ? (
                  <TranslationAnswer state={state} translation={state.translation} act={(action) => act(action)} />
                ) : null}
                <Properties
                  state={state}
                  ids={ids}
                  act={act}
                  press={(action) => act(action.action, action.then)}
                  library={
                    state.selection === null ? (
                      <ImageLibrary state={state} t={t} ids={ids} remove={(asset) => act({ type: 'removeImage', asset }, 'properties')} />
                    ) : null
                  }
                />
              </div>
              {state.change === null && state.translation === null ? null : (
                <div data-pane="properties" data-report-part="ask">
                  {state.translation === null ? null : (
                    <Translation translation={state.translation} act={(action) => act(action)} ask={() => void editor.askTranslation()} />
                  )}
                  {state.change === null ? null : <Change change={state.change} act={(action) => act(action)} ask={() => void editor.askChange()} />}
                </div>
              )}
            </>
          ) : null}
          {shows('diagnostics') ? (
            <>
              <header data-pane="diagnostics">
                {/* A status, so a change in how many problems there are is said
                    without taking the person's place: "Problems 2". Named in
                    words, never after its own heading, which the Studio sets in
                    capitals that Chromium would put in the name. */}
                <div role="status" aria-label={t('pane.problems')}>
                  <span>{t('pane.problems')}</span>
                  {count === 0 ? null : (
                    <>
                      {' '}
                      <span data-report-part="badge" data-severity={state.diagnostics.some((entry) => entry.severity === 'error') ? 'error' : 'warning'}>
                        {count}
                      </span>
                    </>
                  )}
                </div>
                {hide('diagnostics', t('pane.problems'))}
              </header>
              <div className="wb-body" data-pane="diagnostics">
                <Diagnostics state={state} t={t} ids={ids} list={problemList} follow={follow} fix={fix} />
              </div>
            </>
          ) : null}
        </section>
      ) : null}

      <div className="wb-pane">
        {/* The editor's announcements. Each is a new child, so the same words
            said twice -- "Nothing to undo." -- are two announcements, as the
            state's sequence number means them to be. */}
        <p role="status" data-report-part="status">
          {state.status.text === '' ? null : <span key={state.status.sequence}>{state.status.text}</span>}
        </p>
      </div>
    </section>
  )
}

/**
 * The properties: one native control per field of the selection, or of the
 * report when nothing is selected, each labelled by its field's label.
 *
 * Which control a field gets is `PROPERTY_ROLES`, report-builder-core's, so
 * the role a test finds and the role the Angular builder renders are the
 * same. A typed value is the person's until it is committed -- on leaving
 * the field, or Enter in a single-line one -- and a value the editor refuses
 * stays as typed, `aria-invalid`, with the reason beside it as its
 * description. Escape gives back what the report holds. Under the
 * report's own fields, its images (`library`, 0033). A field at a word in
 * a language besides the report's own has its note under it, which
 * describes it too, and is marked while the word is missing (0063).
 *
 * Fields the editor groups -- a QR-bill's creditor and debtor (0039), an
 * e-invoice's parties, its VAT categories and its payment instructions
 * (0044) -- are a `group` named in the editor's words, their name drawn and
 * hidden from the tree, which reads the group's own, and the group's
 * buttons after them, one with nowhere to go `aria-disabled` and still
 * sent. A button keeps the keyboard where it is as its words change, Add to
 * Remove and back, unless the editor says where it goes once done (`then`):
 * the same button of the group a VAT category moved to, the list's Add once
 * one is removed, a new one's first field (report-builder.tsx). Add
 * QR-bill, which gives the properties the bill's in place of the report's,
 * takes its own button away, and the keyboard goes to the first field, the
 * bill's IBAN, as it does when a Remove takes its row.
 *
 * A paragraph's words and values are such a group, its field one sentence
 * (`sentence.tsx`, 0118), and so is each value, their buttons Subscript and
 * Superscript, each named after its group, showing only its own word, and
 * `aria-pressed` as what it is of is set (0061). Pressed, one sends what
 * its group's field has selected -- its start, its end and the text it is
 * of: the one thing only the DOM knows, which the editor applies to the
 * text the report holds and to nothing else. The keyboard then goes where
 * the editor's outcome says.
 */
import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, ReactElement, ReactNode } from 'react'
import type { EditorAction, EditorState, PropertyAction, PropertyField, PropertyGroup, ReportEditor, SampleLines } from '@formancy/report-builder-core'
import { Sentence, sentenceSelection, TYPING_PAUSE } from './sentence.js'

export interface PropertiesProps {
  readonly state: EditorState
  readonly ids: string
  readonly act: (action: EditorAction) => void
  /** A group's button pressed: its action, and where the keyboard goes once it is done. */
  readonly press: (action: PropertyAction) => void
  /** The report's images, after its fields; nothing while something is selected. */
  readonly library?: ReactNode
}

/** What the control states about validity: invalid, and why, when the field has an error; and its name, where no label is drawn beside it (0108). */
interface Validity {
  readonly 'aria-label'?: string
  readonly 'aria-invalid'?: true
  readonly 'aria-describedby'?: string
}

interface ControlProps {
  readonly field: PropertyField
  readonly id: string
  readonly validity: Validity
  readonly commit: (value: string | boolean) => void
  /** The name of a sentence's menu of values, where it is not the field's own (0118). */
  readonly insert?: string
  /** Whether what is typed is taken after a pause too (0133). */
  readonly live?: boolean
}

/** A text, a sentence, a colour, an expression, a number or a length: typed, then committed. */
export function Typed(props: ControlProps): ReactElement {
  const { sentence } = props.field
  return sentence === undefined ? <Input {...props} /> : <Sentence {...props} field={{ ...props.field, sentence }} />
}

function Input({ field, id, validity, commit, live = false }: ControlProps): ReactElement {
  const held = String(field.value)
  const [draft, setDraft] = useState<string | null>(null)
  const finish = (): void => {
    if (draft !== null && draft !== held) commit(draft)
    setDraft(null)
  }
  // Taken once a pause follows it, the words still the person's to go on with; nothing while it is empty.
  useEffect(() => {
    if (!live || draft === null || draft === held || draft.trim() === '') return undefined
    const paused = setTimeout(() => commit(draft), TYPING_PAUSE)
    return () => clearTimeout(paused)
  })
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>): void => {
    if (event.key === 'Escape') setDraft(null)
    else if (event.key === 'Enter' && field.kind !== 'multiline') {
      event.preventDefault()
      finish()
    }
  }
  const shared = {
    id,
    value: draft ?? held,
    required: field.required,
    ...(field.placeholder === undefined ? {} : { placeholder: field.placeholder }),
    ...validity,
    onBlur: finish,
    onKeyDown,
  }
  if (field.kind === 'multiline') return <textarea {...shared} onChange={(event) => setDraft(event.target.value)} />
  const numeric = field.kind === 'number' || field.kind === 'length'
  return (
    <input
      {...shared}
      // Never a number input, which some browsers take a decimal comma out of as it is typed (0142).
      type="text"
      inputMode={numeric ? 'decimal' : undefined}
      spellCheck={field.kind === 'text' ? undefined : false}
      onChange={(event) => setDraft(event.target.value)}
    />
  )
}

function Control(props: ControlProps): ReactElement {
  const { field, id, validity, commit } = props
  switch (field.kind) {
    case 'boolean':
      return <input id={id} type="checkbox" checked={field.value === true} {...validity} onChange={(event) => commit(event.target.checked)} />
    case 'select':
    case 'binding':
    case 'style':
      return (
        <select id={id} value={String(field.value)} required={field.required} {...validity} onChange={(event) => commit(event.target.value)}>
          {(field.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )
    default:
      return <Typed {...props} />
  }
}

/** One field's row: its label, its control and, after a refusal or about a problem, why. `at` is its place among every field, for its ids. */
function Row({
  field,
  at,
  ids,
  act,
  live = false,
}: {
  readonly field: PropertyField
  readonly at: number
  readonly ids: string
  readonly act: PropertiesProps['act']
  readonly live?: boolean
}): ReactElement {
  const id = `${ids}-field-${at}`
  const error = `${id}-error`
  const note = `${id}-note`
  // Described by why it was refused, and by what its note says of the language it writes.
  const described = [field.error === undefined ? null : error, field.note === undefined ? null : note].filter((part) => part !== null).join(' ')
  const validity: Validity = {
    ...(field.sentence === undefined ? {} : { 'aria-label': field.label }),
    ...(field.error === undefined ? {} : { 'aria-invalid': true }),
    ...(described === '' ? {} : { 'aria-describedby': described }),
  }
  return (
    <div data-report-part="property" data-kind={field.kind} data-missing={field.missing === true ? 'true' : undefined}>
      {field.sentence === undefined ? (
        <label htmlFor={id}>{field.label}</label>
      ) : (
        // A sentence is no control a label can name: it says its name itself, and a press on the one drawn is taken there by hand.
        <span aria-hidden="true" onClick={() => document.getElementById(id)?.focus()}>
          {field.label}
        </span>
      )}
      <Control field={field} id={id} validity={validity} live={live} commit={(value) => act({ type: 'setProperty', key: field.key, value })} />
      {field.error === undefined ? null : (
        <p id={error} data-report-part="property-error">
          {field.error}
        </p>
      )}
      {field.note === undefined ? null : (
        <p id={note} data-report-part="property-note">
          {field.note}
        </p>
      )}
    </div>
  )
}

/**
 * What a group's button sends: a `setBaseline` with what its group's
 * sentence, or a run's text field in another language, has selected, as
 * only the DOM knows it (0061); any other action as the state gives it. A
 * field bound to a value is a select, and has no selection: its run is set
 * whole.
 */
function sent(action: PropertyAction, group: HTMLElement | null): PropertyAction {
  if (action.action.type !== 'setBaseline') return action
  const selected = sentenceSelection(group)
  if (selected !== undefined) return { ...action, action: { ...action.action, selected } }
  const field = group?.querySelector('input, textarea')
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) || field.selectionStart === null || field.selectionEnd === null)
    return action
  return { ...action, action: { ...action.action, selected: { start: field.selectionStart, end: field.selectionEnd, text: field.value } } }
}

/** A group of fields, named in the editor's words, with its buttons after them, each keyed by its place so that it keeps the keyboard as its words change. */
function Group({
  group,
  first,
  ids,
  act,
  press,
}: {
  readonly group: PropertyGroup
  readonly first: number
  readonly ids: string
  readonly act: PropertiesProps['act']
  readonly press: PropertiesProps['press']
}): ReactElement {
  const element = useRef<HTMLDivElement>(null)
  return (
    <div ref={element} role="group" aria-label={group.label} data-report-part="property-group">
      <span aria-hidden="true">{group.label}</span>
      {group.note === undefined ? null : <p data-report-part="property-note">{group.note}</p>}
      {group.fields.map((field, at) => (
        // A draft never outlives its field: leaving the field commits it, before anything else can be selected.
        <Row key={field.key} field={field} at={first + at} ids={ids} act={act} />
      ))}
      {group.actions.map((action, at) => (
        <button
          key={`action-${String(at)}`}
          type="button"
          aria-label={action.text === undefined ? undefined : action.label}
          aria-pressed={action.pressed}
          aria-disabled={action.available ? undefined : true}
          onClick={() => press(sent(action, element.current))}
        >
          {action.text ?? action.label}
        </button>
      ))}
    </div>
  )
}

/** What the host's sample customers read of the text selected (0119): a line each, its note where something is missing or nothing prints; and what was typed of a value of theirs, with the button that puts the value there (0120). */
function Samples({ samples, press }: { readonly samples: SampleLines; readonly press: PropertiesProps['press'] }): ReactElement {
  return (
    <div role="group" aria-label={samples.label} data-report-part="samples">
      <span aria-hidden="true">{samples.label}</span>
      {samples.unread === null ? (
        <ul>
          {samples.lines.map((line, at) => (
            <li key={at} data-report-part="sample" data-kind={line.kind}>
              <span data-report-part="sample-name">{line.name}</span>
              {line.text === '' ? null : <span data-report-part="sample-text">{line.text}</span>}
              {line.note === null ? null : <span data-report-part="sample-note">{line.note}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p data-report-part="sample-note">{samples.unread}</p>
      )}
      {samples.typed.map(({ says, use }, at) => (
        <div key={at} data-report-part="sample-typed">
          <p>{says}</p>
          <button type="button" onClick={() => press(use)}>
            {use.label}
          </button>
        </div>
      ))}
    </div>
  )
}

/**
 * One field of what `editor` has selected, the very one the properties
 * draw: for a panel of a host's own that asks a few of them, in its own
 * order (`askedFields`, 0133). Its label may be the host's: hand the field
 * with another. Beside others it stands in a form or a group the host
 * names.
 *
 * What is typed here is taken after a pause too, so that a page beside the
 * field follows the person writing, and all of one visit to the field is
 * one step: what a pause took before is taken back as the next is made.
 */
export function EditorField({ editor, field }: { readonly editor: ReportEditor; readonly field: PropertyField }): ReactElement {
  /** The revision this visit's step left; another since, and the step is no more the last. */
  const step = useRef<number | null>(null)
  const act = (action: EditorAction): void => {
    const again = step.current !== null && step.current === editor.state().revision
    if (again) editor.dispatch({ type: 'undo' })
    const { revision } = editor.state()
    if (!editor.dispatch(action).ok) {
      if (again) editor.dispatch({ type: 'redo' })
      return
    }
    // Typed back to what it said, the visit has no step any more: the last one is somebody's before it.
    const now = editor.state().revision
    step.current = now === revision ? null : now
  }
  return (
    <div
      style={{ display: 'contents' }}
      onBlur={({ currentTarget, relatedTarget }) => {
        if (!currentTarget.contains(relatedTarget)) step.current = null
      }}
    >
      <Row field={field} at={0} ids={useId()} act={act} live />
    </div>
  )
}

/** What the sample customers of `editor` read of the text selected (0119), as the properties draw it; nothing where it was given none, or no text is. */
export function EditorSamples({ editor }: { readonly editor: ReportEditor }): ReactElement | null {
  const { samples } = editor.state().properties
  return samples === undefined ? null : <Samples samples={samples} press={({ action }) => void editor.dispatch(action)} />
}

export function Properties({ state, ids, act, press, library }: PropertiesProps): ReactElement {
  // Each field's place among every field, for its ids, groups' fields counted where they stand.
  let next = 0
  const { rows, samples } = state.properties
  const drawn = rows.map((row) => {
    const first = next
    if ('group' in row) {
      next += row.group.fields.length
      return <Group key={row.group.key} group={row.group} first={first} ids={ids} act={act} press={press} />
    }
    next += 1
    // A draft never outlives its field: leaving the field commits it, before anything else can be selected.
    return <Row key={row.field.key} field={row.field} at={first} ids={ids} act={act} />
  })
  return (
    // Named in words, as the pane's heading says, never after the heading,
    // which a stylesheet sets in capitals that Chromium would put in the name.
    <form aria-label={state.properties.heading} data-report-part="properties" onSubmit={(event) => event.preventDefault()}>
      {drawn.slice(0, samples?.after)}
      {samples === undefined ? null : <Samples samples={samples} press={press} />}
      {samples === undefined ? null : drawn.slice(samples.after)}
      {library}
    </form>
  )
}

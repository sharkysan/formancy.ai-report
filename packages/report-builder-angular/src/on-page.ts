/**
 * What a person edits on the page itself (0108): an edge of the selection
 * drawn to another width, and its words typed where they stand.
 *
 * Which edges there are, whose width each moves, how the page is laid out
 * while one is drawn and what may be written are report-builder-core's; this
 * file turns a pointer into pixels and a field into a control. An edge is no
 * tab stop: the width's field in the properties is the keyboard's way to
 * it. The words are the properties' own fields, so what is typed here is
 * refused, translated and undone as it is there. Both are drawn by the
 * design view (`canvas.ts`), for a host that arranges the parts itself too.
 */
import { ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input } from '@angular/core'
import type { CanvasEdge, CanvasWriting, PropertyField } from '@formancy/report-builder-core'
import { ReportEditorRoot } from './root'
import { ReportSentence } from './sentence'

@Component({
  selector: 'div[reportEdge]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'separator',
    'aria-orientation': 'vertical',
    'data-report-part': 'edge',
    '[attr.aria-label]': 'edge().label',
    '[attr.title]': 'edge().label',
    '[attr.data-drawn]': "edge().drawn === undefined ? null : 'true'",
    '[style.left.px]': 'edge().px.x',
    '[style.top.px]': 'edge().px.y',
    '[style.height.px]': 'edge().px.height',
    '(pointerdown)': 'take($event)',
  },
  template: `@if (edge().drawn; as drawn) {<span data-report-part="edge-width">{{ drawn }}</span>}`,
})
export class ReportEdge {
  private readonly root = inject(ReportEditorRoot)
  readonly edge = input.required<CanvasEdge>({ alias: 'reportEdge' })
  /** Lets go of the pointer this edge follows, if it follows one. */
  private release: (() => void) | null = null

  constructor() {
    // Taken away while it is held -- another selection, another builder -- it follows nothing on.
    inject(DestroyRef).onDestroy(() => this.release?.())
  }

  /** Follows the pointer that took hold until it lets go, or Escape does. Mouse and pen draw; a touch scrolls. */
  protected take(event: PointerEvent): void {
    if (event.button !== 0 || event.pointerType === 'touch') return
    // Not a selection of the page's text, and not a drag of the box under it.
    event.preventDefault()
    this.release?.()
    const { key } = this.edge()
    const from = event.clientX
    const listening = new AbortController()
    const letGo = (type: 'endResize' | 'cancelResize'): void => {
      listening.abort()
      this.release = null
      this.root.dispatch({ type })
    }
    this.release = () => letGo('cancelResize')
    const options = { signal: listening.signal, capture: true }
    window.addEventListener('pointermove', (move) => this.root.dispatch({ type: 'resize', edge: key, by: move.clientX - from }), options)
    window.addEventListener('pointerup', () => letGo('endResize'), options)
    window.addEventListener('pointercancel', () => letGo('cancelResize'), options)
    window.addEventListener('keydown', (press) => press.key === 'Escape' && letGo('cancelResize'), options)
    this.root.dispatch({ type: 'resize', edge: key, by: 0 })
  }
}

/** A part of the words as the template draws it: a field with its ids, or what prints data between two. */
interface ShownPart {
  readonly id: string
  readonly field: PropertyField | null
  /** The field's name, or what is printed between two. */
  readonly text: string
  /** The name of a sentence's menu of values here (0118). */
  readonly insert: string | undefined
}

/**
 * The selection's words over its box. Enter in a single line, or Ctrl+Enter
 * (Cmd on a Mac) anywhere, writes and closes; Escape gives back what the
 * report holds and closes; leaving it for another control writes and
 * closes, the keyboard staying where it went. What is refused stays open.
 */
@Component({
  selector: 'div[reportWriting]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReportSentence],
  host: {
    role: 'group',
    'data-report-part': 'writing',
    '[attr.aria-label]': 'writing().label',
    '[style.left.px]': 'writing().px.x',
    '[style.top.px]': 'writing().px.y',
    '[style.min-width.px]': 'writing().px.width',
    '[style.min-height.px]': 'writing().px.height',
    '(keydown)': 'keydown($event)',
    '(focusout)': 'left($event)',
  },
  template: `
    @for (part of parts(); track part.id) {
      @if (part.field; as field) {
        @if (field.kind === 'sentence') {
          <div
            [reportSentence]="field"
            [controlId]="part.id"
            [label]="part.text"
            [insert]="part.insert"
            [describedBy]="field.error === undefined ? null : part.id + '-error'"
            (written)="refused = !commit(field, $event)"
          ></div>
        } @else if (field.kind === 'multiline') {
          <textarea
            [id]="part.id"
            [value]="field.value"
            [required]="field.required"
            [attr.aria-label]="part.text"
            [attr.placeholder]="field.placeholder ?? null"
            [attr.aria-invalid]="field.error === undefined ? null : 'true'"
            [attr.aria-describedby]="field.error === undefined ? null : part.id + '-error'"
            (change)="commit(field, $any($event.target).value)"
          ></textarea>
        } @else {
          <input
            type="text"
            [id]="part.id"
            [value]="field.value"
            [required]="field.required"
            [attr.aria-label]="part.text"
            [attr.placeholder]="field.placeholder ?? null"
            [attr.aria-invalid]="field.error === undefined ? null : 'true'"
            [attr.aria-describedby]="field.error === undefined ? null : part.id + '-error'"
            (change)="commit(field, $any($event.target).value)"
          />
        }
        @if (field.error !== undefined) {
          <p data-report-part="property-error" [id]="part.id + '-error'">{{ field.error }}</p>
        }
      } @else {
        <span data-report-part="writing-text">{{ part.text }}</span>
      }
    }
  `,
})
export class ReportWriting {
  private readonly root = inject(ReportEditorRoot)
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  readonly writing = input.required<CanvasWriting>({ alias: 'reportWriting' })
  protected readonly parts = computed(() =>
    this.writing().parts.map((part, index): ShownPart => {
      const id = `${this.root.id}-word-${String(index)}`
      return 'field' in part ? { id, field: part.field, text: part.label, insert: part.insert } : { id, field: null, text: part.text, insert: undefined }
    }),
  )

  /** Whether what a sentence last wrote was refused; and while Enter takes the keyboard off one to write it, which closes nothing by itself. */
  protected refused = false
  private writingOut = false

  /** `value` written into the field, unless it holds it: an Enter's commit has landed by the time the change event follows. Says whether it was taken. */
  protected commit(field: PropertyField, value: string): boolean {
    const now = this.root.state().properties.fields.find((candidate) => candidate.key === field.key)
    if (now?.value === value) return now.error === undefined
    return this.root.dispatch({ type: 'setProperty', key: field.key, value }).ok
  }

  protected keydown(event: KeyboardEvent): void {
    const control = event.target
    if (control instanceof HTMLElement && control.dataset['reportPart'] === 'sentence-text') return this.sentenceKey(event, control)
    if (!(control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement)) return
    const field = this.parts().find((part) => part.id === control.id)?.field
    if (event.key === 'Escape') {
      event.preventDefault()
      // What the report holds, so that the control's going away writes nothing.
      control.value = String(field?.value ?? '')
      this.root.dispatch({ type: 'stopWriting' }, { to: 'written' })
    } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey || control instanceof HTMLInputElement)) {
      event.preventDefault()
      if (field === null || field === undefined || this.commit(field, control.value)) this.root.dispatch({ type: 'stopWriting' }, { to: 'written' })
    }
  }

  /** Escape or Ctrl+Enter in a sentence, which has given back what the report holds on the first, and is written by leaving it. */
  private sentenceKey(event: KeyboardEvent, box: HTMLElement): void {
    const write = event.key === 'Enter' && (event.ctrlKey || event.metaKey)
    if (event.key !== 'Escape' && !write) return
    event.preventDefault()
    if (write) {
      this.refused = false
      this.writingOut = true
      box.blur()
      this.writingOut = false
      if (this.refused) return box.focus()
    }
    this.root.dispatch({ type: 'stopWriting' }, { to: 'written' })
  }

  protected left(event: FocusEvent): void {
    if (this.writingOut) return
    const to = event.relatedTarget
    // To nothing -- the bare page pressed -- it is left too; another window taking the keyboard leaves it where it is.
    if (to instanceof Node ? this.host.nativeElement.contains(to) : event.target === document.activeElement) return
    // Written here, for a browser says a control changed only once it is left, and this one is gone by then.
    const control = event.target
    const field = control instanceof HTMLElement ? this.parts().find((part) => part.id === control.id)?.field : undefined
    if (field !== null && field !== undefined && (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement))
      this.commit(field, control.value)
    this.root.dispatch({ type: 'stopWriting' })
  }
}

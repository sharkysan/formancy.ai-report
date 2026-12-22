/**
 * The toolbar: the core's groups of tools (`toolGroups`, 0103) -- the
 * history, the selection's, the zoom and the switch between the views --
 * drawn, and what each sends sent.
 *
 * One tab stop, with the arrow keys between its buttons across the groups
 * (the toolbar pattern), stepping the way the page reads; an arrow held
 * with a modifier is the browser's or the screen reader's. A button whose
 * action has nowhere to go says so with `aria-disabled` and stays
 * focusable, so pressing Redo until there is nothing left to redo does not
 * drop focus to the page -- where the next Ctrl+Z would reach nothing --
 * and pressing it again still asks the editor, which says why nothing
 * happened.
 */
import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, signal } from '@angular/core'
import { toolGroups } from '@formancy/report-builder-core'
import type { Tool } from '@formancy/report-builder-core'
import { injectOnePane } from './one-pane'
import { ReportEditorRoot } from './root'

@Component({
  selector: 'div[reportToolbar]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'toolbar',
    'data-report-part': 'toolbar',
    class: 'wb-tools',
    '[attr.aria-label]': 't()("toolbar.label")',
    '(keydown)': 'along($event)',
  },
  template: `
    @for (group of groups(); track group.key) {
      <div role="group" data-report-part="tool-group" [attr.data-tools]="group.key" [attr.aria-label]="group.label">
        @for (tool of group.tools; track tool.key; let first = $first) {
          <button
            type="button"
            [attr.aria-disabled]="tool.available ? null : 'true'"
            [attr.aria-label]="tool.ariaLabel"
            [attr.aria-pressed]="tool.pressed"
            [attr.title]="tool.title"
            [tabIndex]="tool.key === stop() ? 0 : -1"
            (focus)="stop.set(tool.key)"
            (click)="use(tool, $event)"
          >@if (tool.icon === null) {{{ tool.label }}@if (tool.count; as count) {<span aria-hidden="true" data-report-part="badge" [attr.data-severity]="count.severity">{{ count.text }}</span>}} @else {<svg
              aria-hidden="true"
              data-report-part="tool-icon"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            ><path [attr.d]="tool.icon" /></svg>}</button>
          @if (first && group.readout !== null) {
            <!-- Between the zoom's two steps. The live region already says "Zoom 125%."; the readout does not say it twice. -->
            <output data-report-part="zoom" aria-live="off" [attr.aria-label]="t()('zoom.label')">{{ group.readout }}</output>
          }
        }
      </div>
    }
  `,
})
export class ReportToolbar {
  private readonly root = inject(ReportEditorRoot)
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly onePane = injectOnePane()
  protected readonly t = this.root.t
  protected readonly groups = computed(() => toolGroups(this.root.state(), this.onePane()))
  /** The tool Tab lands on: the one last focused, Undo at first. */
  protected readonly stop = signal('undo')

  protected use({ use }: Tool, event: Event): void {
    if ('pane' in use) return this.root.showPane(use.pane)
    // Every other unavailable tool still asks, and the editor says why not;
    // Move to… has no component to place, only a table's column, or nothing.
    if ('place' in use) {
      if (use.place !== null) this.root.choosePlace(use.place, event.currentTarget as HTMLElement)
      return
    }
    this.root.dispatch(use.action)
  }

  protected along(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const buttons = [...this.host.nativeElement.querySelectorAll<HTMLElement>('button')]
    // Only its buttons take focus, so the key came from one of them.
    const at = buttons.findIndex((button) => button === event.target)
    // → is the next tool where the page reads left to right, and the one before where it reads right to left.
    const forwards = this.host.nativeElement.closest('[dir]')?.getAttribute('dir') === 'rtl' ? -1 : 1
    const count = buttons.length
    const to = new Map([
      ['ArrowRight', (at + forwards + count) % count],
      ['ArrowLeft', (at - forwards + count) % count],
      ['Home', 0],
      ['End', count - 1],
    ]).get(event.key)
    if (to === undefined) return
    event.preventDefault()
    buttons[to]?.focus()
  }
}

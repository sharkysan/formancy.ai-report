/**
 * Insert: a button in the outline pane's header, and the menu it opens
 * (0109), a group per reason a person inserts something and an item per
 * kind of component the format has.
 *
 * Activating an item -- a click, Enter or Space -- opens the place chooser
 * for that kind, which is the keyboard's path for the drag (formancy.ai
 * 0046). Dragging one onto the design view is the pointer's; while it lasts
 * the menu stays, for it holds what is dragged, and lets the pointer
 * through to the rows under it. A kind the report cannot hold yet stays in
 * the menu, `aria-disabled` and described by what to declare first, so it is
 * found rather than missed; activating it announces the same.
 *
 * Where the host keeps images, Add image… stands after the first group's
 * items (0033): an item of no kind, which starts no drag but opens the file
 * chooser beside the menu (`image-chooser.ts`), unavailable and described
 * by why while the editor takes no file, and busy while one is being added.
 *
 * The menu takes the keyboard as it opens and is one stop: the arrows walk
 * it, Home and End reach its ends, Escape closes it onto the button, and
 * leaving it closes it. Which items there are, in which groups, whether it
 * is open and where a key goes are report-builder-core's.
 */
import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, ElementRef, inject, viewChild } from '@angular/core'
import { menuStep } from '@formancy/report-builder-core'
import type { PaletteEntry } from '@formancy/report-builder-core'
import { ReportIcon } from './icon'
import { ReportImageChooser } from './image-chooser'
import { ReportEditorRoot } from './root'

@Component({
  selector: 'div[reportPalette]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReportIcon, ReportImageChooser],
  host: {
    'data-report-part': 'palette',
    '(focusin)': 'held = true',
    '(focusout)': 'left($event)',
  },
  template: `
    <button
      type="button"
      data-report-part="insert"
      aria-haspopup="menu"
      [attr.aria-expanded]="insert().open"
      [attr.aria-controls]="insert().open ? menu : null"
      (click)="toggle()"
      (keydown.arrowdown)="open($event)"
    >{{ insert().label }}</button>
    @if (insert().open) {
      <div
        role="menu"
        data-report-part="insert-menu"
        [id]="menu"
        [attr.aria-label]="insert().label"
        [attr.data-dragging]="state().drag?.via === 'pointer' ? 'true' : null"
        (keydown)="keydown($event)"
      >
        @for (group of insert().groups; track group.key) {
          <div role="group" data-report-part="insert-group" [attr.aria-label]="group.label">
            <span data-report-part="insert-label" aria-hidden="true">{{ group.label }}</span>
            @for (entry of group.entries; track entry.kind) {
              <button
                type="button"
                role="menuitem"
                tabindex="-1"
                data-report-part="palette-item"
                draggable="true"
                [attr.data-kind]="entry.kind"
                [attr.aria-disabled]="entry.component === null ? 'true' : null"
                [attr.aria-describedby]="entry.unavailable === undefined ? null : why(entry)"
                (click)="choose(entry, $event)"
                (dragstart)="drag(entry, $event)"
                (dragend)="root.dragEnded()"
              ><svg [reportIcon]="entry.icon"></svg>{{ entry.label }}@if (entry.unavailable !== undefined) {<span [id]="why(entry)" hidden>{{ entry.unavailable }}</span>}</button>
            }
            @if (group.addsImage) {
              <button
                type="button"
                role="menuitem"
                tabindex="-1"
                data-report-part="palette-item"
                [attr.aria-disabled]="state().can.addImage ? null : 'true'"
                [attr.aria-describedby]="state().images.unavailable === undefined ? null : addWhy"
                [attr.aria-busy]="state().images.adding === null ? null : 'true'"
                (click)="file()?.open()"
              ><svg [reportIcon]="insert().addIcon"></svg>{{ t()('images.add') }}@if (state().images.unavailable !== undefined) {<span [id]="addWhy" hidden>{{ state().images.unavailable }}</span>}</button>
            }
          </div>
        }
      </div>
    }
    @if (state().images.store) {
      <input reportImageChooser />
    }
  `,
})
export class ReportPalette {
  protected readonly root = inject(ReportEditorRoot)
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  protected readonly state = this.root.state
  protected readonly t = this.root.t
  protected readonly insert = computed(() => this.state().insert)
  protected readonly file = viewChild(ReportImageChooser)
  protected readonly menu = `${this.root.id}-insert`
  protected readonly addWhy = `${this.root.id}-unavailable-add-image`

  constructor() {
    // Closed under the keyboard -- a drag let go of -- the menu hands it to
    // its button rather than drop it on the page. Whoever asked for it
    // elsewhere, a drop its new row, has it already or takes it after this;
    // and one that left the menu for a button that then went away is not the
    // menu's to place.
    let was = false
    afterRenderEffect(() => {
      const { open } = this.insert()
      const closed = was && !open
      was = open
      const nowhere = document.activeElement === null || document.activeElement === document.body
      if (closed && nowhere && this.held) this.host.nativeElement.querySelector<HTMLElement>('[data-report-part="insert"]')?.focus()
    })
  }

  /** Whether the keyboard was in the menu, or on its button, last. */
  protected held = false

  protected why(entry: PaletteEntry): string {
    return `${this.root.id}-unavailable-${entry.kind}`
  }

  protected toggle(): void {
    if (this.insert().open) this.root.dispatch({ type: 'closeInsert' })
    else this.root.dispatch({ type: 'openInsert' }, { to: 'inserting' })
  }

  protected open(event: Event): void {
    event.preventDefault()
    this.root.dispatch({ type: 'openInsert' }, { to: 'inserting' })
  }

  protected choose(entry: PaletteEntry, event: Event): void {
    this.root.choosePlace({ kind: entry.kind }, event.currentTarget as HTMLElement)
  }

  protected drag(entry: PaletteEntry, event: DragEvent): void {
    this.root.pickUp(event, { kind: entry.kind }, entry.label)
  }

  protected keydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    // Escape while a pointer drags out of the menu is the drag's.
    if (event.key === 'Escape' && this.state().drag === null) {
      event.preventDefault()
      this.root.dispatch({ type: 'closeInsert' }, { to: 'insert' })
      return
    }
    const items = [...this.host.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    const to = menuStep(event.key, items.indexOf(event.target as HTMLElement), items.length)
    if (to === undefined) return
    event.preventDefault()
    items[to]?.focus()
  }

  protected left(event: FocusEvent): void {
    const to = event.relatedTarget
    // To nothing -- the bare page pressed -- it is left too; another window, the file chooser among them, leaves it where it is.
    if (to instanceof Node ? this.host.nativeElement.contains(to) : event.target === document.activeElement) return
    // The menu taken away under the keyboard is not left.
    if (!this.insert().open) return
    this.held = false
    this.root.dispatch({ type: 'closeInsert' })
  }
}

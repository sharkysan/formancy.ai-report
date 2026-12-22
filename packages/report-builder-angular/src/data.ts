/**
 * The data the report reads (0106): its fields, by the dataset that gives
 * them, each a button that says the field's label and what it holds, dragged
 * onto the page or into a table as a palette's entry is. A click or Enter
 * opens the place chooser for the field, the keyboard path every drag has.
 *
 * What a field becomes where it is put, and which places take it, are
 * report-builder-core's. A field that can be placed nowhere stays listed,
 * `aria-disabled` and described by why, and is still pressed through, so the
 * editor says it.
 */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core'
import type { DataField } from '@formancy/report-builder-core'
import { ReportEditorRoot } from './root'

@Component({
  selector: 'div[reportData]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'data-report-part': 'data' },
  template: `
    @for (group of state().data.groups; track group.dataset) {
      <div role="group" data-report-part="data-group" [attr.aria-label]="group.label">
        <span aria-hidden="true">{{ group.label }}</span>
        @for (field of group.fields; track field.key) {
          <button
            type="button"
            data-report-part="data-field"
            draggable="true"
            [attr.data-field]="field.key"
            [attr.aria-disabled]="field.unavailable === null ? null : 'true'"
            [attr.aria-describedby]="field.unavailable === null ? null : why(field)"
            (click)="choose(field, $event)"
            (dragstart)="drag(field, $event)"
            (dragend)="root.dragEnded()"
          >{{ field.label }} <span>{{ field.type }}</span>@if (field.unavailable !== null) {<span [id]="why(field)" hidden>{{ field.unavailable }}</span>}</button>
        }
      </div>
    }
    @if (state().data.empty; as empty) {
      <p>{{ empty }}</p>
    }
  `,
})
export class ReportData {
  protected readonly root = inject(ReportEditorRoot)
  protected readonly state = this.root.state

  protected why(field: DataField): string {
    return `${this.root.id}-field-${field.key.replace(' ', '-')}`
  }

  protected choose(field: DataField, event: Event): void {
    this.root.choosePlace({ dataset: field.dataset, field: field.field }, event.currentTarget as HTMLElement)
  }

  protected drag(field: DataField, event: DragEvent): void {
    this.root.pickUp(event, { dataset: field.dataset, field: field.field }, field.label)
  }
}

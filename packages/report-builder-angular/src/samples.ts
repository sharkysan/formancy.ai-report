/**
 * What the host's sample customers read of the text selected (0119): a
 * line each, its note where something is missing or nothing prints; and
 * what was typed of a value of theirs, with the button that puts the value
 * there (0120). What they read is the host's to say and the lines
 * report-builder-core's; this draws them.
 */
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core'
import type { PropertyAction, SampleLines } from '@formancy/report-builder-core'
import { ReportEditorRoot } from './root'

@Component({
  selector: 'div[reportSamples]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'group',
    'data-report-part': 'samples',
    '[attr.aria-label]': 'samples().label',
  },
  template: `
    <span aria-hidden="true">{{ samples().label }}</span>
    @if (samples().unread === null) {
      <ul>
        @for (line of samples().lines; track $index) {
          <li data-report-part="sample" [attr.data-kind]="line.kind">
            <span data-report-part="sample-name">{{ line.name }}</span>
            @if (line.text !== '') {<span data-report-part="sample-text">{{ line.text }}</span>}
            @if (line.note !== null) {<span data-report-part="sample-note">{{ line.note }}</span>}
          </li>
        }
      </ul>
    } @else {
      <p data-report-part="sample-note">{{ samples().unread }}</p>
    }
    @for (typed of samples().typed; track $index) {
      <div data-report-part="sample-typed">
        <p>{{ typed.says }}</p>
        <button type="button" (click)="use(typed.use)">{{ typed.use.label }}</button>
      </div>
    }
  `,
})
export class ReportSamples {
  private readonly root = inject(ReportEditorRoot)
  readonly samples = input.required<SampleLines>({ alias: 'reportSamples' })

  /** The value put in the typed text's place, the keyboard going where the editor says, since the button goes. */
  protected use(action: PropertyAction): void {
    this.root.attempt(action.action, action.then === undefined ? undefined : { to: 'group', ...action.then })
  }
}

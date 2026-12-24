/**
 * What the host's sample customers read of the text selected (0119): a
 * line each, its note where something is missing or nothing prints. What
 * they read is the host's to say and the lines report-builder-core's; this
 * draws them.
 */
import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import type { SampleLines } from '@formancy/report-builder-core'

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
  `,
})
export class ReportSamples {
  readonly samples = input.required<SampleLines>({ alias: 'reportSamples' })
}

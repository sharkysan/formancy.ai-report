/** An icon of the editor's own, from the path report-builder-core draws it by: a tool's (0103) or a kind's (0110), beside or instead of words and never read out. */
import { ChangeDetectionStrategy, Component, input } from '@angular/core'

@Component({
  selector: 'svg[reportIcon]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    'data-report-part': 'icon',
    width: '16',
    height: '16',
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.5',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  },
  template: '<svg:path [attr.d]="reportIcon()" />',
})
export class ReportIcon {
  /** The path, in a 16 by 16 box. */
  readonly reportIcon = input.required<string>()
}

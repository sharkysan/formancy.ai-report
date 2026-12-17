/**
 * The problems: report-core's diagnostics, one button each, named by
 * severity and what it is about, and described by its sentence. Activating
 * one selects what it is about and puts focus on that outline row, so an
 * error message leads to the component it names (plan 8); one about the
 * report as a whole shows the report's own properties.
 *
 * Beside a problem a model may be asked to fix, its Fix (0097): a button
 * showing the state's word, named for the problem as its entry is ("Ask a
 * model to fix: Error: Introduction"), so that two Fixes are told apart
 * and a voice that says what it reads presses it, described by the same
 * sentence, and `aria-disabled` while a model's run waits or its review is
 * held, still pressed through, so the editor says why.
 *
 * The list is not a tab stop of its own: the toolbar's Problems button
 * moves focus to it, so what is said first is how many there are.
 *
 * Each entry is tracked by what it is (`DiagnosticEntry.key`), never by its
 * place in the list: a problem listed before the one the keyboard is on
 * leaves that one's button, and the keyboard, on the problem they were on.
 */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core'
import type { DiagnosticEntry } from '@formancy/report-builder-core'
import { ReportEditorRoot } from './root'

@Component({
  selector: 'div[reportProblems]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul data-report-part="diagnostics" tabindex="-1" [attr.aria-label]="t()('pane.problems')">
      @for (entry of state().diagnostics; track entry.key) {
        <li data-report-part="diagnostic" [attr.data-severity]="entry.severity">
          <button type="button" [attr.aria-describedby]="message($index)" (click)="follow(entry)">{{ entry.label }}</button>
          @if (entry.fix; as fix) {
            <button
              type="button"
              data-report-part="diagnostic-fix"
              [attr.aria-label]="fix.label"
              [attr.aria-describedby]="message($index)"
              [attr.aria-disabled]="fix.available ? null : 'true'"
              (click)="root.askFix(entry)"
            >
              {{ fix.text }}
            </button>
          }
          <div [id]="message($index)">{{ entry.message }}</div>
        </li>
      }
    </ul>
    @if (state().diagnostics.length === 0) {
      <p>{{ t()('problems.none') }}</p>
    }
  `,
})
export class ReportProblems {
  protected readonly root = inject(ReportEditorRoot)
  protected readonly state = this.root.state
  protected readonly t = this.root.t

  protected message(index: number): string {
    return `${this.root.id}-problem-${String(index)}`
  }

  protected follow(entry: DiagnosticEntry): void {
    const target = entry.target
    if (target === null) this.root.dispatch({ type: 'select', id: null })
    else this.root.dispatch({ type: 'select', ...target }, { to: 'selection' })
  }
}

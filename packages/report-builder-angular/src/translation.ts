/**
 * A model's translation of the language edited, at the top of the
 * properties pane, above what is selected's own fields
 * ([0086](../../../docs/decisions/0086-a-person-reviews-a-models-translation-word-by-word-in-either-builder-and-applies-what-they-accepted-as-one-undo-step.md)):
 * a group named by the part's label holding Ask, Stop while a run waits,
 * the part's own live region, the review -- a region named by its heading,
 * a table of the rows with a toggle each, Accept all, Apply and Review
 * again -- the notes under it, and Discard. The React builder's
 * translation.tsx draws the same.
 *
 * It draws the state's `translation` and decides nothing: when a row may
 * be applied, what a run's ending says and where a run waits are
 * report-builder-core's. A button the state says is unavailable is
 * `aria-disabled` and still pressed through, so the editor says why. Ask
 * calls `editor.askTranslation()`, which takes time and is no action. The
 * focus moving to a row's toggle selects where its word stands, so the
 * design view shows the place; the part stands above the fields that
 * selection changes, so nothing above the row moves. Where the keyboard
 * goes once the button it stood on here is gone is the root's (`root.ts`).
 */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core'
import type { EditorAction, TranslationReviewRow, TranslationState } from '@formancy/report-builder-core'
import { ReportEditorRoot } from './root'

@Component({
  selector: 'div[reportTranslation]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'group',
    'data-report-part': 'translation',
    '[attr.aria-label]': 'part().label',
  },
  template: `
    @if (part().ask; as ask) {
      <button type="button" data-report-part="translation-ask" [attr.aria-disabled]="ask.available ? null : 'true'" (click)="askTranslation()">{{ ask.label }}</button>
    }
    @if (part().busy) {
      <button type="button" (click)="act({ type: 'stopTranslation' })">{{ part().stop }}</button>
    }
    <p role="status" data-report-part="translation-status" [attr.aria-label]="part().label">{{ part().status }}</p>
    @if (part().review; as review) {
      <section data-report-part="translation-review" [attr.aria-label]="review.heading">
        <span aria-hidden="true">{{ review.heading }}</span>
        <table>
          <thead>
            <tr>
              <th scope="col">{{ review.columns.source }}</th>
              <th scope="col">{{ review.columns.where }}</th>
              <th scope="col">{{ review.columns.text }}</th>
              <th scope="col">{{ review.columns.accepted }}</th>
            </tr>
          </thead>
          <tbody>
            @for (row of review.rows; track row.key) {
              <tr>
                <th scope="row" [attr.lang]="own()">{{ row.source }}</th>
                <td>{{ row.where }}</td>
                <td [attr.lang]="root.state().languages.edited">{{ row.text }}</td>
                <td>
                  <button
                    type="button"
                    [attr.aria-label]="row.toggle"
                    [attr.aria-pressed]="row.accepted"
                    (focus)="select(row)"
                    (click)="act({ type: 'acceptTranslation', key: row.key, accepted: !row.accepted })"
                  >{{ review.accept }}</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
        <button type="button" [attr.aria-disabled]="review.acceptAll.available ? null : 'true'" (click)="act({ type: 'acceptAllTranslations' })">{{ review.acceptAll.label }}</button>
        <button type="button" data-report-part="translation-apply" [attr.aria-disabled]="review.apply.available ? null : 'true'" (click)="act({ type: 'applyTranslation' })">{{ review.apply.label }}</button>
        @if (review.reviewAgain; as again) {
          <button type="button" [attr.aria-disabled]="again.available ? null : 'true'" (click)="act({ type: 'reviewTranslationAgain' })">{{ again.label }}</button>
        }
      </section>
    }
    @if (part().notes.length > 0) {
      <ul data-report-part="translation-notes">
        @for (note of part().notes; track $index) {
          <li>{{ note }}</li>
        }
      </ul>
    }
    @if (part().discard; as discard) {
      <button type="button" [attr.aria-disabled]="discard.available ? null : 'true'" (click)="act({ type: 'discardTranslation' })">{{ discard.label }}</button>
    }
  `,
})
export class ReportTranslation {
  protected readonly root = inject(ReportEditorRoot)
  /** The part, drawn only while the state has one: the builder's template asks before it draws this. */
  protected readonly part = computed(() => this.root.state().translation as TranslationState)
  /** The report's own language, whose words the sources are, for a screen reader to speak each in; the language edited is the model's. */
  protected readonly own = computed(() => this.root.state().languages.declared[0]?.locale ?? null)

  protected act(action: EditorAction): void {
    this.root.dispatch(action)
  }

  protected askTranslation(): void {
    void this.root.editor().askTranslation()
  }

  /** The focus moving into a row: where its word stands selected, so the design view shows it, the keyboard left on the toggle. */
  protected select(row: TranslationReviewRow): void {
    this.root.dispatch(row.target === null ? { type: 'select', id: null } : { type: 'select', ...row.target })
  }
}

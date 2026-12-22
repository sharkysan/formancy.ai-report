/**
 * A model's translation of the language edited, asked at the foot of the
 * properties pane and answered above what is selected's own fields (0104)
 * ([0086](../../../docs/decisions/0086-a-person-reviews-a-models-translation-word-by-word-in-either-builder-and-applies-what-they-accepted-as-one-undo-step.md)):
 * a group named by the part's label holding Ask, Stop while a run waits,
 * the part's own live region, the turn a person carries while its run
 * waits on a relay (`relay.ts`, 0087); and apart from it, while an answer
 * is held, the review -- a region named by its heading,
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
 * design view shows the place; a click on it gives it the focus first,
 * which Safari and Firefox on macOS give no clicked button, so it selects
 * as a focus does and the keyboard stays on it as the selection swaps the
 * form; the answer stands above the
 * fields that selection changes, so nothing above the row moves. The notes
 * beside the rows are a list named by the state. Over an editor given no
 * model the part draws nothing, not even its group, so a host that places
 * it itself places nothing there. Where the keyboard
 * goes once the button it stood on here is gone is the root's (`root.ts`).
 */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core'
import type { EditorAction, TranslationReviewRow, TranslationState } from '@formancy/report-builder-core'
import { ReportRelay } from './relay'
import { ReportEditorRoot } from './root'

@Component({
  selector: 'div[reportTranslation]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReportRelay],
  host: {
    // The part only while the editor has one to draw: a host that places this part over an editor given no model gets nothing of it.
    '[attr.role]': 'part() === null ? null : "group"',
    '[attr.data-report-part]': 'part() === null ? null : "translation"',
    '[attr.aria-label]': 'part()?.label ?? null',
  },
  template: `
    @if (part(); as shown) {
      @if (shown.ask; as ask) {
        <button type="button" data-report-part="translation-ask" [attr.aria-disabled]="ask.available ? null : 'true'" (click)="askTranslation()">{{ ask.label }}</button>
      }
      @if (shown.busy) {
        <button type="button" (click)="act({ type: 'stopTranslation' })">{{ shown.stop }}</button>
      }
      <p role="status" data-report-part="translation-status" [attr.aria-label]="shown.label">{{ shown.status }}</p>
      <section [reportRelay]="shown.relay"></section>
      @if (!shown.answered && shown.discard; as discard) {
        <button type="button" [attr.aria-disabled]="discard.available ? null : 'true'" (click)="act({ type: 'discardTranslation' })">{{ discard.label }}</button>
      }
    }
  `,
})
export class ReportTranslation {
  protected readonly root = inject(ReportEditorRoot)
  /** The part, or null for an editor given no model, which draws nothing of it. */
  protected readonly part = computed<TranslationState | null>(() => this.root.state().translation)

  protected act(action: EditorAction): void {
    this.root.dispatch(action)
  }

  protected askTranslation(): void {
    void this.root.editor().askTranslation()
  }
}

/**
 * The translation's answer while one is held, above the properties' form
 * (0104): a toggle's focus selects where its word stands, which swaps the
 * form, and under the form the row would move away from the pointer
 * pressing it. With no answer held it draws nothing.
 */
@Component({
  selector: 'div[reportTranslationAnswer]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-report-part]': "part() === null ? null : 'translation-answer'" },
  template: `
    @if (part(); as shown) {
      @if (shown.review; as review) {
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
                      (click)="press($event, row)"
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
      @if (shown.notes.length > 0) {
        <ul data-report-part="translation-notes" [attr.aria-label]="shown.notesLabel">
          @for (note of shown.notes; track $index) {
            <li>{{ note }}</li>
          }
        </ul>
      }
      @if (shown.discard; as discard) {
        <button type="button" [attr.aria-disabled]="discard.available ? null : 'true'" (click)="act({ type: 'discardTranslation' })">{{ discard.label }}</button>
      }
    }
  `,
})
export class ReportTranslationAnswer {
  protected readonly root = inject(ReportEditorRoot)
  /** The part while an answer is held, or null. */
  protected readonly part = computed<TranslationState | null>(() => {
    const { translation } = this.root.state()
    return translation?.answered === true ? translation : null
  })
  /** The report's own language, whose words the sources are, for a screen reader to speak each in; the language edited is the model's. */
  protected readonly own = computed(() => this.root.state().languages.declared.find((language) => language.own)?.locale ?? null)

  protected act(action: EditorAction): void {
    this.root.dispatch(action)
  }

  /** The focus moving into a row: where its word stands selected, so the design view shows it, the keyboard left on the toggle. */
  protected select(row: TranslationReviewRow): void {
    this.root.dispatch(row.target === null ? { type: 'select', id: null } : { type: 'select', ...row.target })
  }

  /**
   * A toggle pressed. Safari and Firefox on macOS give a clicked button no
   * focus: the toggle takes it, which selects as a focus does and makes it
   * where the keyboard last stood, so that the selection swapping the form
   * leaves the keyboard here rather than in the new form; then the row is
   * accepted, or taken back.
   */
  protected press(event: Event, row: TranslationReviewRow): void {
    ;(event.currentTarget as HTMLElement).focus()
    this.act({ type: 'acceptTranslation', key: row.key, accepted: !row.accepted })
  }
}

/**
 * A change a person describes in words, asked at the foot of the
 * properties pane, under a model's translation, and answered above the
 * form (0104)
 * ([0095](../../../docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)):
 * a group named by the part's label holding the box the change is
 * described in, Ask, Stop while a run waits, the part's own live region,
 * the turn a person carries while its run waits on a relay (`relay.ts`,
 * 0087); and apart from it, while an answer is held, what a proposal never
 * changes, a list named by the state, said
 * before the rows, the review -- a region named by its heading, a list of
 * the rows, each its step, its summary, what it changes, its new warnings,
 * a toggle and why the toggle was refused, then Accept all, Apply and
 * Review again -- the notes under it, and Discard. The React builder's
 * change.tsx draws the same.
 *
 * It draws the state's `change` and decides nothing: what a row says, when
 * a toggle is refused, what a run's ending says and where a run waits are
 * report-builder-core's. Where it differs from the translation's part
 * (`translation.ts`): its rows are a list, not a table, since a step has
 * no columns in common with another, only lines of its own, and the list
 * draws no number, since each row's step names it as every sentence about
 * it does; a refused toggle is described by why, in the row; the focus
 * moving to a toggle selects the row's subject only where the state names
 * one, since a subject a row puts in is not in the report yet; and the
 * description is a box the part holds, typed into as it is written. A
 * button the state says is unavailable is `aria-disabled` and still
 * pressed through, so the editor says why. Ask calls `editor.askChange()`,
 * which takes time and is no action. A click on a toggle gives it the
 * focus first, as the translation's does. Over an editor given no model
 * the part draws nothing, not even its group. Where the keyboard goes once
 * the button it stood on here is gone is the root's (`root.ts`).
 */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core'
import type { ChangeReviewRow, ChangeState, EditorAction } from '@formancy/report-builder-core'
import { ReportRelay } from './relay'
import { ReportEditorRoot } from './root'

@Component({
  selector: 'div[reportChange]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReportRelay],
  host: {
    // The part only while the editor has one to draw: a host that places this part over an editor given no model gets nothing of it.
    '[attr.role]': 'part() === null ? null : "group"',
    '[attr.data-report-part]': 'part() === null ? null : "change"',
    '[attr.aria-label]': 'part()?.label ?? null',
  },
  template: `
    @if (part(); as shown) {
      <label [attr.for]="id + '-describe'">{{ shown.description.label }}</label>
      <textarea [id]="id + '-describe'" data-report-part="change-describe" rows="2" [value]="shown.description.value" (input)="describe($event)"></textarea>
      <button type="button" data-report-part="change-ask" [attr.aria-disabled]="shown.ask.available ? null : 'true'" (click)="askChange()">{{ shown.ask.label }}</button>
      @if (shown.busy) {
        <button type="button" (click)="act({ type: 'stopChange' })">{{ shown.stop }}</button>
      }
      <p role="status" data-report-part="change-status" [attr.aria-label]="shown.label">{{ shown.status }}</p>
      <section [reportRelay]="shown.relay"></section>
    }
  `,
})
export class ReportChange {
  protected readonly root = inject(ReportEditorRoot)
  /** The part, or null for an editor given no model, which draws nothing of it. */
  protected readonly part = computed<ChangeState | null>(() => this.root.state().change)
  /** Unique on the page, so the ids tying the box to its label are too: a root draws one part. */
  protected readonly id = `${this.root.id}-change`

  protected act(action: EditorAction): void {
    this.root.dispatch(action)
  }

  protected askChange(): void {
    void this.root.editor().askChange()
  }

  /** What is typed into the box, held by the editor as it is written. */
  protected describe(event: Event): void {
    this.act({ type: 'editChangeDescription', text: (event.target as HTMLTextAreaElement).value })
  }
}

/**
 * The change's answer while one is held, above the properties' form
 * (0104): a toggle's focus selects its row's subject, which swaps the
 * form, and under the form the row would move away from the pointer
 * pressing it. With no answer held it draws nothing.
 */
@Component({
  selector: 'div[reportChangeAnswer]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-report-part]': "part() === null ? null : 'change-answer'" },
  template: `
    @if (part(); as shown) {
      @if (shown.reaching.length > 0) {
        <ul data-report-part="change-reaching" [attr.aria-label]="shown.reachingLabel">
          @for (sentence of shown.reaching; track $index) {
            <li>{{ sentence }}</li>
          }
        </ul>
      }
      @if (shown.review; as review) {
        <section data-report-part="change-review" [attr.aria-label]="review.heading">
          <span aria-hidden="true">{{ review.heading }}</span>
          <ol>
            @for (row of review.rows; track row.key) {
              <li>
                <span>{{ row.step }}</span>
                <p>{{ row.summary }}</p>
                @if (row.changes.length > 0) {
                  <ul>
                    @for (line of row.changes; track $index) {
                      <li>{{ line.text }}</li>
                    }
                  </ul>
                }
                @if (row.warnings.length > 0) {
                  <ul>
                    @for (warning of row.warnings; track $index) {
                      <li>{{ warning }}</li>
                    }
                  </ul>
                }
                <button
                  type="button"
                  [attr.aria-label]="row.toggle"
                  [attr.aria-pressed]="row.accepted"
                  [attr.aria-describedby]="row.refused === null ? null : id + '-' + row.key + '-refused'"
                  (focus)="select(row)"
                  (click)="press($event, row)"
                >{{ review.accept }}</button>
                @if (row.refused !== null) {
                  <p data-report-part="change-refused" [id]="id + '-' + row.key + '-refused'">{{ row.refused }}</p>
                }
              </li>
            }
          </ol>
          <button type="button" [attr.aria-disabled]="review.acceptAll.available ? null : 'true'" (click)="act({ type: 'acceptAllChanges' })">{{ review.acceptAll.label }}</button>
          <button type="button" data-report-part="change-apply" [attr.aria-disabled]="review.apply.available ? null : 'true'" (click)="act({ type: 'applyChange' })">{{ review.apply.label }}</button>
          @if (review.reviewAgain; as again) {
            <button type="button" [attr.aria-disabled]="again.available ? null : 'true'" (click)="act({ type: 'reviewChangeAgain' })">{{ again.label }}</button>
          }
        </section>
      }
      @if (shown.notes.length > 0) {
        <ul data-report-part="change-notes" [attr.aria-label]="shown.notesLabel">
          @for (note of shown.notes; track $index) {
            <li>{{ note }}</li>
          }
        </ul>
      }
      @if (shown.discard; as discard) {
        <button type="button" [attr.aria-disabled]="discard.available ? null : 'true'" (click)="act({ type: 'discardChange' })">{{ discard.label }}</button>
      }
    }
  `,
})
export class ReportChangeAnswer {
  protected readonly root = inject(ReportEditorRoot)
  /** The part while an answer is held, or null. */
  protected readonly part = computed<ChangeState | null>(() => {
    const { change } = this.root.state()
    return change?.answered === true ? change : null
  })
  /** Unique on the page, so the ids tying a toggle to why it was refused are too: a root draws one answer. */
  protected readonly id = `${this.root.id}-change`

  protected act(action: EditorAction): void {
    this.root.dispatch(action)
  }

  /** The focus moving into a row: its subject selected, where the report as it stands holds it, so the design view shows it, the keyboard left on the toggle. */
  protected select(row: ChangeReviewRow): void {
    if (row.select !== null) this.root.dispatch(row.select)
  }

  /**
   * A toggle pressed. Safari and Firefox on macOS give a clicked button no
   * focus: the toggle takes it, which selects as a focus does and makes it
   * where the keyboard last stood, so that the selection swapping the form
   * leaves the keyboard here rather than in the new form; then the row is
   * accepted, or taken back.
   */
  protected press(event: Event, row: ChangeReviewRow): void {
    ;(event.currentTarget as HTMLElement).focus()
    this.act({ type: 'acceptChange', key: row.key, accepted: !row.accepted })
  }
}

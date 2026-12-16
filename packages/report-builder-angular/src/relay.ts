/**
 * A model's turn a person carries, inside the part while its run waits on
 * a relay
 * ([0087](../../../docs/decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)):
 * a region named by its heading, which turn of how many, what to do, what
 * leaves with the request, the request in a box that cannot be edited,
 * Copy -- on a retry what was wrong, with the whole request beside it --
 * the chat the host names, the answer box, Check this answer, Use it
 * anyway once a paste held no object, and its own live region. The React
 * builder's relay.tsx draws the same.
 *
 * It draws the turn the part it stands in gives it -- a translation's, or
 * a described change's (0095), whichever run waits on it -- as
 * `[reportRelay]`, and decides nothing: what a turn shows,
 * when a paste counts and what is said are report-builder-core's and the
 * relay's (formancy.ai 0160). This is the markup, the clipboard, the focus
 * and the text selected. Copy writes the clipboard and tells the editor
 * what it wrote and whether the browser let it; refused, the request box
 * shows what was to be copied, and the text is selected there once it is
 * drawn. A turn the part has not drawn takes the keyboard to Copy,
 * described by which turn it is; one found waiting when the part was drawn
 * -- a builder switched, a pane shown again -- or drawn before another
 * language hid it leaves the keyboard where the person put it
 * (formancy.ai 0163), by report-builder-core's `relayTurnArrived`. The
 * host element is the region itself, drawn with the part whether or not a
 * turn waits, so that it knows a turn found from one arriving, and
 * `hidden`, with no name and no hook, while none does: it takes no room in
 * the part's row, as React's builder draws nothing there. It sends nothing
 * anywhere.
 */
import { afterEveryRender, ChangeDetectionStrategy, Component, ElementRef, inject, input } from '@angular/core'
import type { OnInit } from '@angular/core'
import { relayTurnArrived } from '@formancy/report-builder-core'
import type { TranslationRelay } from '@formancy/report-builder-core'
import { ReportEditorRoot } from './root'

let relays = 0

/** Whether the browser let the page write `text` to the clipboard: over plain http there is no clipboard, and the call throws. */
async function written(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

@Component({
  selector: 'section[reportRelay]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.hidden]': 'relay() === null ? "" : null',
    '[attr.data-report-part]': 'relay() === null ? null : "relay"',
    '[attr.aria-label]': 'relay()?.heading ?? null',
  },
  template: `
    @if (relay(); as shown) {
      <span aria-hidden="true">{{ shown.heading }}</span>
      <p [id]="id + '-attempt'">{{ shown.attempt }}</p>
      <p [id]="id + '-guide'">{{ shown.guide }}</p>
      <p>{{ shown.leaves }}</p>
      <label [attr.for]="id + '-request'">{{ shown.request.label }}</label>
      <textarea [id]="id + '-request'" data-report-part="relay-request" readonly rows="6" [value]="shown.request.value"></textarea>
      <button
        type="button"
        data-report-part="relay-copy"
        [attr.aria-describedby]="id + '-attempt ' + id + '-guide'"
        (click)="copy(shown.copy.text)"
      >{{ shown.copy.label }}</button>
      @if (shown.copyAll; as all) {
        <button type="button" (click)="copy(all.text)">{{ all.label }}</button>
      }
      @if (shown.chat; as chat) {
        <a [attr.href]="chat.href" target="_blank" rel="noopener noreferrer">{{ chat.label }}</a>
      }
      <label [attr.for]="id + '-answer'">{{ shown.answer.label }}</label>
      <textarea
        [id]="id + '-answer'"
        data-report-part="relay-answer"
        rows="6"
        [value]="shown.answer.value"
        (input)="edit($event)"
      ></textarea>
      <button type="button" [attr.aria-disabled]="shown.check.available ? null : 'true'" (click)="answer(false)">{{ shown.check.label }}</button>
      @if (shown.anyway; as anyway) {
        <button type="button" (click)="answer(true)">{{ anyway.label }}</button>
      }
      <p role="status" data-report-part="relay-status" [attr.aria-label]="shown.heading">{{ shown.status }}</p>
    }
  `,
})
export class ReportRelay implements OnInit {
  protected readonly root = inject(ReportEditorRoot)
  /** The turn waiting in the part that draws this, or null while none does. */
  readonly relay = input.required<TranslationRelay | null>({ alias: 'reportRelay' })
  /** Unique on the page, so the ids tying a label or a description to its control are too. */
  protected readonly id = `${this.root.id}-relay-${String((relays += 1))}`
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  /** The last turn the part drew: the one found waiting when it was drawn, then each that arrived, kept while another language hides it. */
  private shownTurn: number | undefined
  /** A copy the browser refused, whose text the box shows once the render it caused is done: selected then. */
  private selectAfter = false

  constructor() {
    afterEveryRender(() => this.follow())
  }

  /** The turn found waiting as the part is drawn, which is no news: its input is set by now, and was not as this was made. */
  ngOnInit(): void {
    this.shownTurn = this.relay()?.turn
  }

  /** After a render: Copy given the keyboard for a turn that arrived, and the request box's text selected after a refused copy. */
  private follow(): void {
    const turn = this.relay()?.turn
    if (relayTurnArrived(this.shownTurn, turn)) {
      this.shownTurn = turn
      this.host.nativeElement.querySelector<HTMLElement>('[data-report-part="relay-copy"]')?.focus()
    }
    if (!this.selectAfter) return
    this.selectAfter = false
    this.selectRequest()
  }

  /** The request box's text selected, for the person to copy by hand. */
  private selectRequest(): void {
    const box = this.host.nativeElement.querySelector<HTMLTextAreaElement>('[data-report-part="relay-request"]')
    box?.focus()
    box?.select()
  }

  protected async copy(text: string): Promise<void> {
    const copied = await written(text)
    const before = this.root.state()
    this.root.dispatch({ type: 'copyRelay', text, copied })
    if (copied) return
    // A second refusal of the same text changes nothing, and draws nothing: the box shows it already.
    if (this.root.state() === before) this.selectRequest()
    else this.selectAfter = true
  }

  protected edit(event: Event): void {
    this.root.dispatch({ type: 'editRelayAnswer', text: (event.target as HTMLTextAreaElement).value })
  }

  protected answer(anyway: boolean): void {
    this.root.dispatch(anyway ? { type: 'answerRelay', anyway: true } : { type: 'answerRelay' })
  }
}

# @formancy/report-builder-react

Formancy Report Studio's report builder for React. It renders the three
panes of the workbench over one
[`report-builder-core`](../report-builder-core/README.md) editor: the
outline, with Insert in its header, the design view, and the properties with the
problems. A toolbar sits above them and a status line below.

It renders the editor's state and dispatches what the person did. It
decides nothing the editor decides: the keys are `actionForKey`'s, the
places a component may go are the editor's drop targets, what is
available is the editor's `can`, and every word comes from the editor's
catalogue. What is React's is the subscription (`useSyncExternalStore`),
the DOM, and focus, because only the builder knows which element the
person was on. The Angular builder renders the same state, and neither
depends on the other
([0012](../../docs/decisions/0012-the-builders-are-native-and-share-one-session.md)).

## Mounting it

```tsx
import '@formancy/themes/workbench.css'
import '@formancy/report-builder-core/report-builder.css'
import { createReportEditor } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import { ReportBuilder } from '@formancy/report-builder-react'

const opening = openReportSession(report)
if (!opening.ok) throw new Error('not a report')
const editor = createReportEditor(opening.session, { locale: 'de-CH' })

// The builder fills its container; the host gives the container a height.
root.render(
  <div style={{ height: '100vh' }}>
    <ReportBuilder editor={editor} />
  </div>,
)

// Once no builder shows it:
editor.dispose()
```

The package imports no CSS and sets no style of its own but the state's
geometry. The host imports `workbench.css` from `@formancy/themes`, then
`report-builder.css` from `report-builder-core`, and recolours the builder
by setting the workbench's `--wb-*` variables.

**`ReportBuilder` takes the `editor`.** The builder subscribes while
it is mounted and never disposes the editor. Whoever created the editor
disposes it, once no builder shows it. Given another editor, the builder
lets go of the old one and subscribes to the new one.

**`hostView` is what it draws in the design view's place** while the
editor's `view` is the host's: a view of the host's own, which the editor
was made knowing by name
([0029](../../docs/decisions/0029-the-preview-stands-in-the-design-views-place-where-it-does-not-fit-beside-the-builder.md)).

```tsx
const editor = createReportEditor(opening.session, { hostView: { name: 'Preview', shown: true } })

root.render(<ReportBuilder editor={editor} hostView={<Preview />} />)
```

The builder lends it the middle pane's box and a region named by the
editor's `hostView`. No rule of `report-builder.css` reaches it, and of
the workbench's only `.wb *`, which turns transitions off when motion is
reduced; none of the builder's keys do either, nor from a portal the host
opens from it, whose events React bubbles through the view wherever its
DOM is. It is mounted only while it is drawn: the toolbar's Design view
unmounts it, and the editor's `showHostView` mounts it again.

**Images a person adds need nothing of the builder.** A host that keeps
them gives the editor its store (`createReportEditor`'s `images`,
report-builder-core's *Images a person adds*), and the builder draws Add
image… after Image in the insert menu, with a hidden file input beside it, and the
report's images, each with its Remove, under the report's own properties
([0033](../../docs/decisions/0033-a-person-adds-an-image-in-either-builder-and-the-host-keeps-its-bytes.md)). Add image… sends `chooseImage` and opens the platform's chooser
in the same click; the file chosen is taken, the input cleared so the same
file is a change again, and handed to `editor.addImage`, which says what
became of it. The keyboard stays on the button; a Remove that removed its
image puts it on the first field.

**A report's QR-bill is selected and edited like a component**
([0039](../../docs/decisions/0039-a-person-selects-a-reports-qr-bill-and-edits-it-field-by-field-in-either-builder.md)): its row stands in the outline after the regions, its band
on the canvas selects it with a click, and the properties draw its fields
and its parties as groups, each a `group` named in the editor's words with
its one button, Remove debtor or Add debtor, which keeps the keyboard as
its words change. Add QR-bill, in the report's own properties, takes its
button away with them, and the keyboard goes to the bill's IBAN, as it
does when a Remove takes its row.

**A report's e-invoice is selected and edited the same way**
([0044](../../docs/decisions/0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md)): its row stands after the bill's, and its properties are
groups -- the parties, the seller's contact, each VAT category, the list's
Add, the lines, the payment instructions, an XRechnung's own terms -- each
with its buttons. One with nowhere to go, the first category's Move up, is
`aria-disabled` and still sent. Where a button's action says where the
keyboard goes once it is done (`then`), the builder puts it there once the
change is drawn: a category moved keeps the keyboard on the same button of
the group it went to, one removed hands it to the list's Add, and one
added to its first field.

**A report written in several languages**
([0063](../../docs/decisions/0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md))
has a switch between them in the bar, a native `<select>` beside the
title that dispatches `setLanguage`, drawn only while the report declares
more than one; a language is added from the report's own properties, its
Languages group's Add language. In another language than the report's
own, a field at a word writes its translation, its note drawn under it
and describing it, and a box or a field whose word is missing there is
marked `data-missing`, the box described as missing by its `title`.

**A text's words and values are one field** (`sentence.tsx`,
[0118](../../docs/decisions/0118-a-texts-words-and-the-values-among-them-are-typed-as-one-sentence-a-value-one-character-of-it.md)): an
element the browser edits, each value in it a chip, and a menu of the values
that may be put in. The builder reads the string from the DOM after each
input and says where the caret is; what a key, a paste or a value makes of it
is report-builder-core's.

**What is selected is set below or above the line from its group**
([0061](../../docs/decisions/0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md)): the sentence and each value are a group with two buttons,
Subscript and Superscript, each showing its word, named after its group by
`aria-label` ("Text, subscript") and `aria-pressed` as it is set. Pressed,
one adds what its group's field has selected and the text it is of to the
action; the editor decides what it sets, and the keyboard goes where the
outcome's `then` says. A value's field is a select, and the value is set
whole.

**A change described in words, reviewed step by step** ([0095](../../docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)),
where the host gives the editor a model: at the foot of the properties
pane, under a model's translation, a group named by its label holds the
box the change is described in, Ask, which calls `editor.askChange()`,
Stop while the model is asked and the part's own live region; the answer
stands above the form ([0104](../../docs/decisions/0104-the-properties-stand-first-in-their-pane-a-model-is-asked-at-its-foot-and-answers-above-them-and-the-problems-are-counted-in-the-bar.md)): what a
proposal never changes, a list said before the rows, the review -- a
region named by its heading, a list of the rows, each its step, its
summary, what it changes and its new warnings, with a toggle named by its
step and its summary, `aria-pressed` as it is accepted and described by
why it was refused, Accept all, Apply and Review again -- the notes under
it and Discard. Its rows are a list, not a table, since a step has no
column in common with another. A toggle's focus, and a click on it,
select what the row changes where the report holds it already. Once the
button the keyboard stood on there is gone, the keyboard goes to Apply,
else an Ask that asks, else the box, which Apply clears for the next
change; `change.tsx` draws what report-builder-core decides.

**A problem's Fix** ([0097](../../docs/decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md)), where the host gives the editor a
model: after a problem's own button in the problems' list, a button
showing *Fix*, named for the problem ("Ask a model to fix: Error:
Introduction") and described by its sentence, `aria-disabled` while a
model's run waits or its review is held. It calls `editor.askFix(key)`,
which asks the fix as a described change; once a run started the
keyboard goes to the change's Ask, then to Copy as a turn arrives, and a
Fix refused keeps it. `diagnostics.tsx` draws it.

**A model's translation, reviewed word by word** ([0086](../../docs/decisions/0086-a-person-reviews-a-models-translation-word-by-word-in-either-builder-and-applies-what-they-accepted-as-one-undo-step.md)),
where the host gives the editor a model (`createReportEditor`'s `model`):
at the foot of the properties pane, a group named by its label holds Ask,
which calls `editor.askTranslation()`, Stop while the model is asked and
the part's own live region; the answer stands above what is selected's own
fields (0104): the review --
a region named by its heading, a table of the rows, each with a toggle
named by both texts and `aria-pressed` as it is accepted, Accept all,
Apply and Review again -- the notes under it, a list named by the state,
and Discard. The focus moving to a row's toggle selects where its word
stands, so the design view shows the place, and so does a click on it,
which gives the toggle the focus itself, since Safari and Firefox on macOS
focus no clicked button, so that the keyboard stays on it. Once the button
the keyboard stood on there is gone -- Apply done, Stop as the run ends,
Review again, Discard -- the keyboard
goes to Apply, else Ask, else the language switch, else the first field,
never the page. What may be applied, what a run's ending says and where
it waits are report-builder-core's; `translation.tsx` draws them.

**A turn a person carries** ([0087](../../docs/decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)),
where the editor's model is a relay: inside the part, after its live
region, a region named "Take this request to a model" holds which turn
it is and what to do, what leaves with the request, the request in a
read-only box, Copy -- on a retry what was wrong, and the whole request
beside it -- the link to the chat the host names, opened in a new tab with
`noopener noreferrer`, the answer box, Check this answer, Use it anyway
once a paste held no object, and its own live region. Copy writes the
clipboard and tells the editor; refused, the request's text is selected.
A turn the part has not drawn takes the keyboard to Copy; one found
waiting, or drawn before another language hid it, leaves it where it
was, by report-builder-core's `relayTurnArrived`; once an answer is checked the
keyboard waits for the review's Apply or the next turn's Copy. A
described change's turn is drawn the same, inside its own part.
`relay.tsx` draws what report-builder-core decides, and sends nothing
anywhere.

**`useEditorState(editor)`** is the subscription on its own, for a host
that shows something of the editor's state outside the builder.

The panes are not exported as components of their own. Focus moves
between them: a place chosen in the dialog focuses its outline row, and a
problem followed focuses the row it is about. That coordination belongs
to the builder as a whole.

### One session, many builders

The document and its undo history live in the session, and the editor
holds only one person's view of it (plan 11.4). So the builder can come
and go without losing anything, and two builders can share one session:

- **Unmounted and mounted again** over the same editor, it shows the same
  document and can undo the edit made before it went away. The editor's
  listener count is back where it was after each unmount.
- **Given another editor** over the same session, in another language, it
  undoes the step the first one made, and the first editor has no listener
  left. This is plan 21's switch between two React editors. The Angular
  half of the switch is the Angular builder's to show.
- **Two builders on one page** stay in step: an edit in one shows in the
  other, and each keeps its own selection. No element id is minted twice
  (`useId`). A duplicated id would label the second builder's fields with
  the first builder's labels, and a test fails on exactly that.

## What it renders

Exactly the structure `report-builder-core`'s README sets out under *What a
builder renders*, which the Angular builder renders too: a region named
"Report editor" with a bar above the panes (the title, the switch between
the report's languages where it is written in more than one, and the
toolbar, in the core's four groups), the outline and the data the report
reads (0106) sharing the first column, with the place dialog floating over
it, the design view -- or the host's view in its place --
the properties and the problems sharing the third column, and a bar below
with the live region.

## A panel of your own

`EditorField` draws one field of what the editor has selected, as the builder's
properties draw it: hand it the editor and a field of `state.properties`, such as one
report-builder-core's `askedFields` gives, with a label of your own if you like. What a
person types is taken 600 ms after the last key and when they leave the field, and one
visit to it is one undo step. `EditorSamples` draws what the sample customers read of the
text selected. Stand several in a `form` or a `fieldset` you name. In a page without
`workbench.css`'s panes, `report-builder.css` gives their buttons a look from the same
`--wb-*` variables. The Studio opens on such a panel
([0133](../../docs/decisions/0133-the-studio-opens-on-the-parts-of-the-page-by-their-names-and-asks-each-what-an-office-would-change.md)).
report-builder-angular has no such parts yet.

## A text written on a page of your own

`Sentence` is the field a text's words are typed in, exported for a page that
lays it over the print. Give it the `/content` field of the editor's state and,
as `setting`, what each value prints and the lines the words are laid out in,
which `@formancy/report-render-pdf/lines` says; `commit` is handed what was
typed when the keyboard leaves it, for `setProperty`. A line is drawn as an
element with `data-report-part="sentence-line"`, whose look is the page's. The
Studio's Preview is written on so
([0123](../../docs/decisions/0123-a-text-is-written-on-the-previews-paper-where-it-prints-in-the-lines-and-the-face-of-the-print.md)).
report-builder-angular has no such part yet.

## The keyboard

Every pointer action has a keyboard path (formancy.ai 0046), and the
keyboard path came first.

| Where | Keys | Does |
| --- | --- | --- |
| The outline | ↑ ↓, Home, End | Selects the previous, next, first or last row. Focus follows. |
| The outline | ← → | Selects what holds the row, or the first thing it holds. |
| The outline | Alt+↑, Alt+↓ | Moves the selection up or down its list. |
| The outline | Alt+→, Alt+← | Moves it into the container before it, or out of its own. |
| The outline | Delete, Backspace | Deletes it. Focus goes to the next row, else the one before, else the tree. |
| The outline | Ctrl+D (⌘D) | Duplicates it, and selects the copy. |
| The outline | F2 | Opens its words on the page, where they stand, and puts the keyboard on the first (0108). |
| Words open on the page | Ctrl+Enter (⌘Enter), Enter in a single line | Writes them and closes them. Focus goes to the row. |
| Words open on the page | Escape | Closes them, writing nothing of the field it is pressed in. Focus goes to the row. |
| Anywhere but a text field | Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z | Undoes, redoes. In the outline, focus goes to the selected row, else to the tree itself, never to a row nothing selected. |
| Anywhere but a text field | Ctrl and +, −, 0 | Zooms in, out, to actual size. |
| The toolbar | ← →, Home, End | Moves between tools. The toolbar is one tab stop. → is "next" in a left-to-right page and "previous" under `dir="rtl"`; with Ctrl, Alt or ⌘ held the arrow is the browser's. |
| Insert | Enter, Space, ↓ | Opens its menu (0109), the keyboard on its first item. |
| The insert menu | ↑ ↓, Home, End | Walks its items, round from the last to the first. |
| The insert menu | Escape | Closes it. Focus goes back to Insert. |
| The insert menu | Tab | Leaves it, which closes it. |
| An item of it, a field of the data, Move to… | Enter, Space | Opens the place dialog. Focus goes to its first place. |
| Add image… | Enter, Space | Opens the platform's file chooser. The menu stays open and focus on the item while the image is added and after. |
| The place dialog | Enter on a place | Inserts or moves there. Focus goes to the row. |
| The place dialog | Escape, Cancel | Closes it. Focus goes back to what opened it, or to Insert for a kind chosen from its menu, which closed; for a dialog another builder over the same editor opened, to Insert or the field of what is placed, else the selected row, else the tree. |
| A single-line field | Enter | Commits the value, and stays in the field. |
| A text field | Escape | Gives back what the report holds. |
| The host's view | Any | The host's, and a portal's the host opens from it. The builder passes none of them on, so Ctrl+Z there undoes nothing of the report. |

The keys in the outline and the editor's shortcuts are `actionForKey`'s,
decided in `report-builder-core` for both builders. A text field, a
number field and a select keep their own keys: Ctrl+Z there undoes
typing, not the report. A checkbox has no typing to undo, so Ctrl+Z on it
undoes the report.

**Focus follows the selection.** Moving focus to a row selects it. Every
action that selects moves focus to that row: a place chosen, a box
clicked, a problem followed. So a screen reader says what was selected as
the focused row's name and state. The editor does not say it again in the
live region.

A tool with nothing to act on is `aria-disabled`, not `disabled`, and
`report-builder.css` draws it as the workbench draws a disabled button. It
stays focusable, so pressing Redo for the last time does not throw focus
out of the toolbar. Pressing such a tool says why nothing happened
("Nothing to undo.").

## The pointer

An item of the insert menu, a box or an outline row can be dragged. The
menu lets the pointer through to the rows under it while one is. It can be dropped
on the canvas, at the nearest place in the list under the pointer
(`targetNear`, read inside the sheet's border), or over an outline row,
before or after it (`targetBeside`). The drag is the editor's state
machine: `startDrag`, `updateDrag`, `drop`, `cancelDrag`. A pointer is
never offered a place the session would refuse, and it is offered exactly
the places the dialog lists.

A press becomes a drag only after it moves 4 CSS pixels, Windows' default
drag distance (a convention, not a measurement). A click stays a click: it
opens the dialog, or selects a box. Escape, the browser cancelling the
pointer, and the builder unmounting all end a drag with nothing placed.
Letting go over nothing says "Nothing was moved." Only the primary button
of a mouse or pen drags. A touch never starts a drag, so a finger scrolls
the page as it expects to, and a tap is a click. The Angular builder drags
with HTML's drag and drop instead, over the same places.

## The words, and what is said aloud

Every word the builder shows comes from `report-builder-core`'s catalogue,
in English, Swiss German and Swiss French, and none is written here.

The status line is a polite live region. Each announcement is a new child
element, so the same words said twice ("Nothing to undo.") are two
announcements. The zoom `<output>` has `aria-live="off"`: the status line
already says "Zoom 125%.", and an `<output>` would say it a second time.
The problems' count is a `status` of its own, so a problem an edit causes
is announced ("Problems 1") without moving the person.

## What the tests show

`pnpm --filter @formancy/report-builder-react test` runs the suite in
jsdom with Testing Library and user-event:

- **Every one of `BUILDER_SCENARIOS`, in all three languages.** Each
  scenario runs step by step, with axe over its end state. A last test
  fails when a scenario was skipped or lost. A `selectText` step selects
  characters with the field's own `setSelectionRange`, or a sentence's with
  the document's selection, since user-event's keyboard extends no selection
  with Shift and an arrow (0061, 0118).
- **axe** holds the builder to WCAG 2.2 AA by its tags (`wcag2a` through
  `wcag22aa`). `best-practice` is left out, as formancy.ai's builders leave
  it out. Two rules are off because jsdom cannot decide them:
  `color-contrast` (jsdom computes no colour) and `target-size` (jsdom
  lays nothing out). The reason for each is written beside it in
  `test-support.tsx`.
- **Every part, named.** One report holds every kind of component. Each
  row is selected in turn, so every kind of property control is drawn and
  audited. Every element with a role a person operates or reads must have
  a name. A test fails if no row of that report shows some kind of
  property. Each group, the form, the list, the statuses and the dialog
  are named in the editor's words, never after text on the page, which
  Chromium would read in the stylesheet's capitals; jsdom applies no
  stylesheet, so that test reads from the DOM how each name is given. A
  run's buttons show their word, are named after the run and say whether
  they are pressed, which that test reads from the DOM too, as no query
  by role and name returns what a button shows (0061).
- **The keyboard, focus and the pointer** beyond the scenarios: the
  toolbar's tab stop and its arrows, focus after each action, the dialog's
  way out, the panes, a text field's own keys, every pointer drag above,
  the pointer read inside the sheet's border, and the keyboard kept on a
  problem when another is listed before it.
- **A model's translation**: `translation.test.tsx` holds every name the
  part gives -- its group, its live region, the review's region, each
  row's toggle and the word it shows, the columns -- to the catalogue's
  words in each language, read from the catalogue rather than the state,
  nothing drawn without a model, a click that focuses nothing selecting
  where a row's word stands, a toggle pressed counted on Apply, and
  Discard, and an undo that takes the review's language, sending the
  keyboard to Ask and to the first field.
  The scenarios walk the review with a scripted model (0086).
- **A described change**: `change.test.tsx` holds every name the part
  gives -- its group, its live region, the box, its two lists, the
  review's region, each row's toggle and the word it shows -- to the
  catalogue's words in each language, read from the catalogue rather than
  the state; each row's step, summary, lines and warnings drawn in it;
  the part above the translation's and the form; a click that focuses
  nothing selecting what a row changes, and nothing for a row whose
  subject the report does not hold; the box held by the editor as it is
  typed into, Ask unavailable while it is blank; a relay's turn drawn
  inside the change's part; and nothing drawn without a model. The
  scenarios walk the review with a scripted model (0095).
- **A problem's Fix**: the scenarios hold it beside a problem a model may
  fix and nowhere else, its name and its description, the keyboard on
  Ask once it asked and on Copy where a turn arrives, and the fix applied
  and undone, with a scripted model (0097).
- **A turn carried by hand**: `relay.test.tsx` holds every name the turn
  gives to the catalogue's words in each language, the chat's link and
  its `target` and `rel`; presses every Copy, the first turn's and a
  retry's two, with `fetch`, `XMLHttpRequest`, `navigator.sendBeacon` and
  `window.open` spied, none called, user-event's clipboard holding what
  each copies; a refused clipboard selecting the request's text and
  saying so; Use it anyway drawn only after a paste with no object and
  gone once it is edited; and a turn arriving taking the keyboard to Copy,
  where one found waiting does not. The scenarios carry a turn with a
  relay (0087).
- **Images**: `image-chooser.test.tsx` gives the file input `files` and a
  `value` that behave as a browser's, where clearing the value empties the
  files, and holds the file taken before the input is cleared, the input
  cleared, a chooser closed without a file doing nothing, the keyboard on
  Add image… while an image is added and after, Enter and Space opening
  the chooser, no chooser where the editor takes no file, nothing drawn
  without a store, and the host's types offered. `properties.test.tsx`
  holds the image rows. These, and the scenarios' `upload`, find the file
  input beside the button in the DOM: it has no role.
- **One session, many builders**, as above.
- **The host's view**: a bare region in the design view's place, with the
  middle pane's `data-pane`, its own part, no workbench class and only the
  host's node in it, which is mounted while the region is drawn and
  unmounted with it; and a key pressed in a portal the host opens from it,
  Ctrl+Z on a menu in the body, undoes nothing. That test reads the DOM,
  because which rules reach the host's view is a stylesheet's reach, which
  the accessibility tree cannot show.

Each guard was watched failing with the code it guards removed. Among
them: the subscription left behind on unmount, ids shared between two
builders, the drag distance, the swallowed click, focus returned after
Escape, `aria-disabled` turned into `disabled`, an announcement without a
new child, the sheet's border, and a modified arrow taken by the toolbar.

## What it does not do

- **No browser runs in this package's suite.** jsdom has no layout, so
  the suite does not test the three-pane and narrow layouts, scrolling,
  contrast or target sizes, and its pointer tests place the pointer by the
  editor's own pixel geometry. The Studio's browser gate
  (`apps/studio/scripts/browser-test.mjs`) measures them in Chromium for
  this builder in the Studio's page, a real pointer's drag from the
  palette included, and compares its accessible tree with the Angular
  builder's; the root README's pictures of it are taken by a
  script and held to the text they show
  ([0013](../../docs/decisions/0013-the-studio-is-the-same-room-and-its-pictures-are-taken-by-a-script.md));
  a host's own page is its own to measure.
- **The place dialog's "nowhere" sentence** shows when a component has
  nowhere else to go. No report tried here has such a component. The test
  draws the dialog over a state that says so.
- **Text that is not a number never reaches the editor from a number field.**
  A browser empties an `<input type="number">` holding "tall" before any
  change event fires, so the field says "This cannot be empty." rather than
  "Enter a number.", and an optional one is emptied: the rows a group
  header is kept with, emptied, are 1 again, the member's absence (0059).
- Everything `report-builder-core` lists under *What it does not do*
  holds here too: the canvas is not the PDF, some properties have no
  editor yet, and two problems about the report as a whole share a name.

Source-available, not open source: see [`LICENSE.md`](../../LICENSE.md).

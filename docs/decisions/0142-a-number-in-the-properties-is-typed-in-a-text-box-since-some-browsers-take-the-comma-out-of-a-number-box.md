# 0142 — A number in the properties is typed in a text box, since some browsers take the comma out of a number box

- **Status:** accepted; amends [0012](0012-the-builders-are-native-and-share-one-session.md), whose
  builders drew a number and a length as a number input
- **Date:** 2026-12-30
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **Both builders,** by the scenario `scenarios.ts` of report-builder-core holds them to, in three
    languages: a height typed `7,5` is seven and a half millimetres and shown as 7.5, and `tall` is
    refused, kept as typed, with the reason. It was watched failing in each builder with the number
    input, whose value jsdom empties.
  - **The browser gate,** `apps/studio/scripts/gate-signing-place.mjs`: a signing place's width typed
    `80,5` in each builder, on the PDF that Chromium draws of it.

## Context

A width, a height, a margin and a count were typed in an `<input type="number">`. The core has read
`12,5` as 12.5 since it was written (`field-specs.ts`), but it reads what the browser hands it. Some
browsers take the comma out as it is typed. In the Chromium this repository pins, on Windows, `7,5`
typed key by key was `75` with the browser in English, in German and in Swiss German, and `7.5` in
Swiss French. Measured on 30 December 2026.

So somebody in Zürich who typed 7,5 mm had 75 mm, and nobody told them: 75 is a width like any other.
In a browser that keeps to the rules of such an input, a word came as nothing at all, so the field
said that it cannot be empty.

formancy found the same in its forms and its builder, and draws a text box since 0.21.0
([formancy.ai 0325](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0325-a-number-is-typed-in-a-box-of-text-and-enter-sends-a-form.md),
[0326](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0326-a-number-in-the-builder-is-written-with-a-point-and-what-is-none-changes-nothing.md)).

## Decision

**A number and a length are text boxes in both builders,** with `inputmode="decimal"`, so that a phone
offers its digits. `PROPERTY_ROLES` calls both `textbox`.

**What is typed is read once, in the core, as before:** a point or a comma, and what is no number is
refused and stays in the box with the reason. What was read is shown with a point once the box is
left, as the report stores it.

The Studio's own measures were text boxes already (0137), and so is the amount in the demo.

## Consequences

**What it costs.**

- The box has no arrows, and neither the arrow keys nor the wheel count in it.
- `1,234` is 1.234 and never 1234. The box shows `1.23` once it is left, which is where somebody who
  meant a thousand sees it.
- A host's test, or a builder of a host's own that goes by `PROPERTY_ROLES`, finds these boxes as
  `textbox`, where it found a `spinbutton`.
- A report built before keeps the numbers it has. Nothing in it says that one was typed with a comma.

**What it forecloses.** A number input anywhere in the builders.

## Alternatives considered

- **The number input kept, and the comma key caught as it is pressed.** It mends one way in: a value
  pasted, dictated or written by an input method never presses it.
- **The page's `lang` set for the input.** Chromium goes by the browser's language and not the page's:
  the page above said `de` each time.
- **formancy's `parseNumberEntry`,** which refuses `1,234` in an English form. report-builder-core
  depends on nothing of formancy's, and the core's own reading needed no change.
- **The arrow keys counting, as in the Studio's measure.** Not asked for, and a step that is right for a
  margin is wrong for a count.

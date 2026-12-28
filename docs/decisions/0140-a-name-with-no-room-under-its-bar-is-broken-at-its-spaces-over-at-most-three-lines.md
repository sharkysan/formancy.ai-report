# 0140 — A name with no room under its bar is broken at its spaces over at most three lines

- **Status:** accepted; amends [0058](0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md),
  under which a category's name wider than its slot refused the chart; extends
  [0139](0139-a-code-a-chart-a-further-table-and-a-new-page-are-put-on-the-page-each-beginning-as-one-that-prints-and-asked-for-in-an-offices-words.md)
- **Date:** 2026-12-28
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-render-pdf,** `src/chart-draw.test.ts`: names of one, two and three lines, each line
    centred under its own slot, the plot lower over them; a word wider than its slot and a name of
    four lines refused; a no-break space held. Every test of a chart whose names fit is as it was.
  - **The corpus,** `chart-names-over-lines`, held by both writers' tests; `src/check-charts.test.ts`:
    lines read as one name, and in another order, face or place as none.
  - **report-builder-core,** `src/page-kinds.test.ts`: what a chart may be split by, names over lines
    among it, and why it is not made smaller.
  - **The Studio,** `src/preview/printed-kinds.test.ts`: the invoice's bars by what was bought, on
    its PDF and its Word file; `src/questions/inserting.test.tsx`: the reason, on the button.

## Context

In 0139's role test, played and not with office people, the first chart the plumber tried was the
invoice's money as bars. Five things were bought, each called by three or four words, and no two of
the names stand beside each other under five bars. The renderer refused the chart, and the Studio
could offer the article numbers alone. "R-2005" is not what was bought.

0058 refuses what does not fit and neither cuts, hides nor turns a word. Breaking a name between
its words is none of these: a table's cells do it.

## Decision

**Where a name is wider than its slot, the names are broken at their spaces,** as many words to a
line as fit across, over at most three lines (`MAX_NAME_LINES`). Each line is centred under its
bar. The names' room is taken from the plot, which ECharts lays out once more over them.

**A word is never broken, nor a no-break space.** A name of one word too wide, or of a fourth line,
refuses the chart as before, and says that three lines were tried.

**A chart whose names fit on one line prints as it did,** to the byte: it is laid out as often as
before, and by the same option.

**The proof reads the lines as one name.** Each is a run of its own to PDF.js. The corpus puts them
together where a reader would -- one face, one under another by no more than half a line, one
middle -- and only where they are the name's words, all of them, in their order
(`chart-names.ts`). Anything else is said to be none of the chart's words, as ever.

**The Studio offers bars by what was bought** where the names stand so: `chartFits` breaks them as
the renderer does, by the number of their letters. Where it is the names that keep a chart from
being made smaller, that is what stands under the button, and no longer that it could hardly be
made out.

## Consequences

**What it buys.** An invoice's bars say what was bought, and nobody makes the chart wider or the
names shorter for it.

**What it costs.**
- **A chart with broken names is laid out four times, not three.** `MAX_CHART_DRAWING` was measured
  with three, and is not changed: a name has room for a word only where there are few bars, and
  such a chart weighs little.
- **All names of a chart are laid out over again** once one is broken, one that fits staying on
  its line, at the top.
- **A name is broken where it has a space, and nowhere else.** "Fahrzeugpauschale" is one word, and
  a slash or a hyphen ends none.
- **The Word file is as it was.** Word breaks the names of its own chart by its own rule.

## Alternatives considered

- **Bars that lie on their side.** They have room for any name. That is a kind of its own in the
  format, the runtime, both writers and both builders, and an invoice does not need it.
- **ECharts' own wrapping,** `axisLabel.width` with `overflow: 'break'`. It breaks within words, and
  decides where, which 0058 leaves it nowhere.
- **Names turned.** pdfmake draws no turned text.
- **A name cut, with dots.** A reader of an invoice is told what was bought, or the chart is
  refused.

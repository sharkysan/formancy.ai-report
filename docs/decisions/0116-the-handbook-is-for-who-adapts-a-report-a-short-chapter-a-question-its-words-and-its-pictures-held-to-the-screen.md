# 0116 — The handbook is for who adapts a report: a short chapter a question, its words and its pictures held to the screen

- **Status:** accepted
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The Studio,** `src/handbook.test.ts`: every word a chapter writes in bold
    is one the builder, the Studio or the picker shows in that language; the
    index lists every chapter; and the chapter on a missing value explains every
    answer the question has.
  - **The pictures' guard,** `scripts/pictures/readme.test.mjs`, and
    `test:pictures` in the `browser` job: a chapter's pictures are the scenes'
    that name it, drawn in its own regions, and the page still says what each
    said when it was taken.

## Context

Report had a guide for developers, [Getting started](../getting-started.md), and
nothing for the person who adapts a template in an office. The owner asked for a
handbook, "Handbuch?", on 24 December 2026, and approved a plan in which one
short chapter comes with each step of the Studio's rework. A one-page guide to
print stands beside the draft of that rework.

A handbook goes wrong quietly: a button is renamed, and the sentence that names it
sends its reader to look for something that is not there.

## Decision

**The handbook is `docs/handbook/`, a directory for each language, one chapter for
each question a person is asked.**

- **For the person who adapts a report.** No package, no code and no word a
  chapter does not explain: what the question means, what each answer prints, and
  which one to take when in doubt.
- **Bold is what stands on the screen.** A test holds every word in bold to the
  words the builder, the Studio and its picker show in that language. A list's
  item may open with a heading of its own in bold.
- **Pictures are cut to what the sentence is about,** a warning or a question and
  its answer, and taken in the reader's language by the script that takes the
  README's: a scene whose placement is `page` names the document it stands in,
  and is drawn there in a region of its own, between the chapter's steps.
- **German first.** French, Italian and English follow once the chapters have been
  tried with people who use them.
- **What a picture showed wrong was mended, not cropped.** The first showed the
  chosen answer cut off in its control, "Einen anderen Text", so the answers now
  begin with the word that decides: wait, leave out, replace, leave empty.

## Consequences

**What it buys.**
- **A person who has never seen the program can answer the question it asks.**
- **A renamed button fails a test in the chapter that names it.**

**What it costs.**
- **A chapter is written once in each language, by hand,** and only the words in
  bold are held: whether a sentence is true of what is printed is review's.
- **It is read on GitHub, where the people it is for seldom are.** The Studio does
  not link it yet, and the product's pages do not carry it. That is decided when
  the chapters have been tried.
- **A README picture's guard now reads more than the README.**

## Alternatives considered

- **Help inside the builder.** A builder stands in a host's application, whose
  help is its own; a question the editor asks has to be understood without a
  help text beside it, and the chapter is for who wants to know more.
- **A page of the product's site for each chapter.** It is where its readers are,
  in four languages from the first day, and each of those would be rewritten when
  the trial says what they did not understand.
- **A video.** It cannot be searched, translated or held to the screen by a test.

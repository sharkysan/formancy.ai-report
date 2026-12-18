/**
 * The editor's words about a change a person describes in words, in
 * English (0095): the box, the run, what a proposal never changes, the
 * rows and their summaries, and what is said under them. A part of
 * text-en.ts's catalogue, in a file of its own because a change's words
 * change for reasons of their own. A count is said after a colon, as the
 * catalogue's counts are, so that no language needs a plural.
 */
export const CHANGE_EN = {
  'change.label': 'A described change',
  'change.describe': 'Describe a change',
  'change.ask': 'Ask a model',
  'change.stop': 'Stop asking',
  'change.discard': 'Discard',
  'change.heading': 'A model’s change, steps to review: {count}',
  'change.acceptRow': 'Accept',
  'change.acceptOne': 'Accept {step}: {summary}',
  'change.acceptAll': 'Accept all',
  'change.apply': 'Apply the accepted steps: {count}',
  'change.reviewAgain': 'Review again',
  'change.reachingLabel': 'What a described change never changes',
  'change.notes': 'Notes on the model’s answer',
  'change.step': 'Step {n}',
  'change.line': '{label}: {before} → {after}',
  'change.none': 'none',
  'change.yes': 'yes',
  'change.no': 'no',
  'change.quoted': '“{text}”',
  'change.unlabelled': '{kind} “{id}”',
  // A member of a component the step keeps, by its key from the component.
  'change.member': '{name}, {key}',
  'history.describe': 'Change the report as described: {count}',

  // Each row's summary, by its command: {name} is its subject's outline
  // label, {place} a place as the place chooser names it, {kind} what is
  // put in, {id} a style's or a total's id, {n} a column's position.
  'change.do.setTitle': 'Change the title',
  'change.do.setPage': 'Change the page',
  'change.do.putStyle': 'Set the style {id}',
  'change.do.removeStyle': 'Remove the style {id}',
  'change.do.putAggregate': 'Set the total {id}',
  'change.do.removeAggregate': 'Remove the total {id}',
  'change.do.insertComponent': 'Insert {kind}: {place}',
  'change.do.removeComponent': 'Delete {name}',
  'change.do.moveComponent': 'Move {name}: {place}',
  'change.do.updateComponent': 'Change {name}',
  'change.do.duplicateComponent': 'Duplicate {name}',
  'change.do.insertColumn': 'Insert a column into {name}, as column {n}',
  'change.do.removeColumn': 'Delete {name}',
  'change.do.moveColumn': 'Move {name} to column {n}',
  'change.do.updateColumn': 'Change {name}',
  'change.do.setGroup': 'Set how {name} groups its rows',
  'change.do.setSort': 'Set how {name} orders its rows',
  'change.do.insertFooterRow': 'Insert a footer row into {name}',
  'change.do.removeFooterRow': 'Delete a footer row of {name}',
  'change.do.moveFooterRow': 'Move a footer row of {name}',
  'change.do.updateFooterRow': 'Change a footer row of {name}',
  'change.do.putFooterCell': 'Set a footer cell of {name}',
  'change.do.removeFooterCell': 'Delete a footer cell of {name}',
  'change.do.putFirstPageHeader': 'Give page 1 a header of its own',
  'change.do.replaceFirstPageHeader': 'Replace page 1’s own header',
  'change.do.removeFirstPageHeader': 'Print the page header on page 1 too',

  // What a proposal never changes, said first, above the rows: {what} is
  // what each step would change, listed: the 'change.what.*' below, and
  // a code by its outline label, which names its kind. A component the
  // report does not hold is named by its kind and its id.
  'change.reaching': '{step} would change {what}, which a described change never does: a person changes it in its own fields.',
  'change.what.paymentPart': 'the QR-bill',
  'change.what.eInvoice': 'the e-invoice',
  'change.what.paymentAccount': 'the account the QR-bill, the e-invoice and the payment codes share',
  'change.what.account': '{name}, whose words hold a bank account',
  'change.what.signingPlace': 'whom {name} asks to sign',
  'change.what.signers': 'when the role “{role}” is asked to sign or date, or how its places print',

  // The part's own live region: a run waiting, an Apply refused, a run
  // that ended without an answer, then what is ready.
  'change.status.asking': 'Asking a model for the change you described, and checking its answer.',
  'change.status.ready': 'Steps ready to review: {count}. Nothing has been applied.',
  'change.status.fell': 'Left out with it, since they stood on it: {list}.',
  'change.status.noneHeld': 'The model proposed steps, and none of them can be applied: each is said here, with why. Nothing has been applied.',
  'change.status.stale':
    'The report has changed since the model answered, and nothing of its change has been applied. Review again to read its answer against the report as it is now.',
  'change.status.notApplied': 'Not applied: {reason}',
  'change.status.stopped': 'Stopped. Nothing has been applied.',
  'change.status.unreachable': 'Nothing has been applied. The model could not be reached: {reason}',
  'change.status.unreachableNoReason': 'Nothing has been applied. The model could not be reached.',
  'change.status.busy': 'Nothing has been applied. The model is answering another request: finish or stop that one first.',
  'change.status.declined': 'Nothing has been applied. The model declined, and said why: {reason}',
  'change.status.gaveUp': 'Nothing has been applied. Attempts: {count}, and the answer was still no list of steps.',
  'change.status.tooLarge': 'Nothing was asked. The request would be {bytes} bytes, past the {max} a request may have.',
  'change.status.blank': 'Nothing was asked: describe the change first.',
  'change.status.tooLong': 'Nothing was asked. The description has {length} characters, past the {max} a description may have.',
  'change.status.unread':
    'Nothing was asked. Reading the report’s words for bank accounts would take more than the {max} readings a request may make, so none of them is sent unread.',

  // Under the rows, outside them: each a sentence of its own.
  'change.refused': '{step} refused: {reason}',
  'change.lacks': 'With the accepted steps applied, {language} would lack words: {count}.',
  'change.lacksNothing': 'With the accepted steps applied, {language} would lack no word.',

  // What an action is told, refused or done.
  'change.noModel': 'No model was given to this editor to ask.',
  'change.describeFirst': 'Describe the change first.',
  'change.waiting': 'A model is still working out the change you described: stop it, or wait for its answer.',
  'change.held': 'A model’s change is waiting for review: apply or discard it first.',
  'change.notWaiting': 'No model is being asked for a change.',
  'change.nothingHeld': 'No model’s change is held here.',
  'change.nothingAccepted': 'Nothing is accepted yet: accept a step to apply it.',
  'change.cannotStand': '{step} cannot be accepted without a step it stands on: {reason}',
  'change.applied': 'Changed the report as described, steps: {count}.',
  'change.appliedLacks': '{language} lacks words: {count}.',
  'change.appliedLacksNothing': '{language} lacks no word.',
  'change.discarded': 'Discarded the model’s change. Nothing has been applied.',
  'change.forgotten': 'The run was discarded before the model answered, and nothing it answers is held.',

  // A problem's fix (0097): asked beside the problem as a described
  // change, its review saying whether the accepted steps leave it gone.
  // The button shows the first word, which its name holds (WCAG 2.5.3).
  'fix.ask': 'Fix',
  'fix.askOne': 'Ask a model to fix: {problem}',
  'fix.apply': 'Apply the fix: {count}',
  'history.fix': 'Fix a problem as a model proposed: {count}',
  'fix.status.asking': 'Asking a model to fix the problem, and checking its answer.',
  'fix.status.every': 'With every step accepted, the problem is gone.',
  'fix.status.gone': 'With the accepted steps, the problem is gone.',
  'fix.status.there': 'With the accepted steps, the problem is still there.',
  'fix.status.another': 'With the accepted steps, the problem is gone, and the report gives another: {problem}',
  'fix.status.notFixed': 'Nothing has been applied. The model’s steps, taken together, leave the problem there, so none is offered.',
  'fix.status.notFixedAnother': 'Nothing has been applied. The model’s steps, taken together, would give another problem, so none is offered: {problem}',
  'fix.unavailable': 'No model can be asked to fix this problem.',
  'fix.gone': 'The problem is gone already, and nothing of the model’s fix has been applied.',
  'fix.applied': 'Applied the fix, steps: {count}.',
} as const

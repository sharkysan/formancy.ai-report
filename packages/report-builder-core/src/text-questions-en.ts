/**
 * The editor's words for whoever adapts a page now and then, in English:
 * what a table's columns are asked (0132). A part of text-en.ts's
 * catalogue, in a file of its own because these words are chosen for a
 * reader who knows no word of the format's.
 */
export const QUESTIONS_EN = {
  'column.holdsTotals': 'The totals stand in this column.',
  'column.depends': 'This column shows only under a condition.',
  'column.last': 'A table shows at least one column.',

  'history.columnShown': 'Show a column',
  'history.columnHidden': 'Hide a column',
  'status.columnShown': '{name} is printed.',
  'status.columnHidden': '{name} is not printed any more.',

  'payment.short': 'This IBAN is not complete yet.',
  'payment.long': 'This IBAN has too many characters.',
  'payment.notIban': 'An IBAN begins with the letters of a country, CH for example.',
  'payment.digits': 'This IBAN is not right: a digit is wrong or two are swapped. Please compare it with your bank statement.',
  'payment.country': 'A Swiss payment part needs an IBAN from Switzerland or Liechtenstein.',
  'payment.refused': 'This IBAN cannot be used here.',
  'payment.toIban':
    'This is an ordinary IBAN. The QR reference your bookkeeping matches payments by goes with the old one. If you need it, ask your bank for the QR-IBAN.',
  'payment.toQrIban': 'This is a QR-IBAN. Every bill needs a QR reference with it. An example stands there then, which you replace in “Build the template”.',
  'payment.referenceBack': 'This is a QR-IBAN. The QR reference from before comes back with it.',
  'payment.qrIbanHere': 'This is a QR-IBAN. Payments in euro need the ordinary IBAN of your account.',
  'payment.notSepa': 'This code cannot pay into this account: its country is not in SEPA, where payments in euro are made.',
  'payment.along': 'Changing with it: {places}.',
  'payment.with.bill': 'the payment part',
  'payment.with.eInvoice': 'the e-invoice',
  'payment.with.code': 'the QR code',
  'payment.with.lines': 'the details in the text',
  'payment.bicAsked': 'This IBAN needs the BIC of its bank.',
  'payment.bicShape': 'A BIC has 8 or 11 characters in capitals, POFICHBEXXX for example.',
  'payment.bicCountry': 'This BIC is of a bank in another country than the IBAN.',
  'payment.empty': 'This must not be empty.',
  'payment.tooLong': 'This is too long: {max} characters at the most.',
  'payment.characters': 'It holds a character a payment must not hold. Letters, digits and ordinary punctuation are fine.',
  'place.after': 'Insert after “{name}”',
  'place.before': 'Insert before “{name}”',
  'place.empty': 'Insert something here',
  'place.forSignature': 'Place for a signature',
  'status.partUnder': '“{name}” stands under “{over}” now.',
  'status.partFirst': '“{name}” stands first now.',
  'status.partRemoved': '“{name}” removed.',
  'white.between': 'Space between “{over}” and “{under}”',
  'white.over': 'Space above “{name}”',
  'white.fromEdge': 'Space from the paper’s top edge to “{name}”',
  'white.most': 'There is room for {most} mm at the most.',
  'white.least': 'There are {least} mm here at the least.',
  'status.whiteSet': 'Space: {millimetres} mm.',
  'status.whiteGone': 'No space there any more.',
  'history.whiteSet': 'Change a space',
  'history.partMoved': 'Move a part',
  'history.partRemoved': 'Remove a part',
  'image.largest': 'There is no room for a larger picture on the page.',
  'image.smallest': 'A smaller picture could hardly be made out.',
  'history.imageLarger': 'Make a picture larger',
  'history.imageSmaller': 'Make a picture smaller',
  'history.imageExchanged': 'Exchange a picture',
  'status.imageLarger': '{name} is larger.',
  'status.imageSmaller': '{name} is smaller.',
  'status.imageExchanged': '{name} exchanged.',
  'status.accountTaken': 'The new IBAN is taken. It is for this template alone.',
  'status.changedAlong': 'Changed {field}, everywhere in this payment.',
} as const

/** One language's words for the questions: a message for every one this file has, and no other. */
export type QuestionWords = { readonly [M in keyof typeof QUESTIONS_EN]: string }

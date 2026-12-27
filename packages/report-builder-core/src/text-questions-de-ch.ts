/** The editor's words for whoever adapts a page now and then, in Swiss German: `text-questions-en.ts`'s, one for one. */
import type { QuestionWords } from './text-questions-en.js'

export const QUESTIONS_DE_CH = {
  'column.holdsTotals': 'In dieser Spalte stehen die Totale.',
  'column.depends': 'Diese Spalte erscheint nur unter einer Bedingung.',
  'column.last': 'Eine Tabelle zeigt mindestens eine Spalte.',

  'history.columnShown': 'Spalte einblenden',
  'history.columnHidden': 'Spalte ausblenden',
  'status.columnShown': '{name} wird gedruckt.',
  'status.columnHidden': '{name} wird nicht mehr gedruckt.',

  'payment.short': 'Diese IBAN ist noch nicht vollständig.',
  'payment.long': 'Diese IBAN hat zu viele Zeichen.',
  'payment.notIban': 'Eine IBAN beginnt mit den Buchstaben eines Landes, zum Beispiel CH.',
  'payment.digits': 'Diese IBAN stimmt nicht: Eine Ziffer ist falsch, oder zwei sind vertauscht. Bitte vergleichen Sie sie mit Ihrem Kontoauszug.',
  'payment.country': 'Ein Schweizer Zahlteil braucht eine IBAN aus der Schweiz oder aus Liechtenstein.',
  'payment.refused': 'Diese IBAN lässt sich hier nicht verwenden.',
  'payment.toIban':
    'Das ist eine gewöhnliche IBAN. Damit entfällt die QR-Referenz, über die Ihre Buchhaltung Zahlungen zuordnet. Brauchen Sie sie, verlangen Sie bei Ihrer Bank die QR-IBAN.',
  'payment.toQrIban':
    'Das ist eine QR-IBAN. Dazu braucht jede Rechnung eine QR-Referenz. Dort steht danach ein Beispiel, das Sie unter «Vorlage bauen» ersetzen.',
  'payment.referenceBack': 'Das ist eine QR-IBAN. Die QR-Referenz von vorhin kommt mit ihr zurück.',
  'payment.qrIbanHere': 'Das ist eine QR-IBAN. Für Zahlungen in Euro braucht es die gewöhnliche IBAN Ihres Kontos.',
  'payment.notSepa': 'Auf dieses Konto kann man mit diesem Code nicht zahlen: Das Land gehört nicht zum Euro-Zahlungsraum SEPA.',
  'payment.along': 'Gleichzeitig ändern sich: {places}.',
  'payment.with.bill': 'der Zahlteil',
  'payment.with.eInvoice': 'die E-Rechnung',
  'payment.with.code': 'der QR-Code',
  'payment.with.lines': 'die Angaben im Text',
  'payment.bicAsked': 'Zu dieser IBAN braucht es den BIC der Bank.',
  'payment.bicShape': 'Ein BIC hat 8 oder 11 Zeichen in Grossbuchstaben, zum Beispiel POFICHBEXXX.',
  'payment.bicCountry': 'Dieser BIC gehört zu einer Bank in einem anderen Land als die IBAN.',
  'payment.empty': 'Das darf nicht leer sein.',
  'payment.tooLong': 'Das ist zu lang: höchstens {max} Zeichen.',
  'payment.characters': 'Darin steht ein Zeichen, das eine Zahlung nicht enthalten darf. Buchstaben, Ziffern und gewöhnliche Satzzeichen gehen.',
  'image.largest': 'Für ein grösseres Bild hat die Seite keinen Platz.',
  'image.smallest': 'Kleiner wäre das Bild kaum noch zu erkennen.',
  'history.imageLarger': 'Bild vergrössern',
  'history.imageSmaller': 'Bild verkleinern',
  'history.imageExchanged': 'Bild austauschen',
  'status.imageLarger': '{name} ist grösser.',
  'status.imageSmaller': '{name} ist kleiner.',
  'status.imageExchanged': '{name} ausgetauscht.',
  'status.accountTaken': 'Neue IBAN übernommen. Sie gilt nur in dieser Vorlage.',
  'status.changedAlong': '{field} geändert, überall bei dieser Zahlung.',
} as const satisfies QuestionWords

/** What the bar says of each starter, in Swiss German: its name, what it shows, and the example changes, in the English ones' order. */
import type { StarterWords } from '../starters/words.js'

const LARGER_TITLE = 'Den Titel grösser drucken'
const SMALLER_LOGO = 'Das Logo kleiner drucken'
const CENTRED_TITLE = 'Den Titel zentrieren'
const LARGER_SECTIONS = 'Die Überschriften der Abschnitte grösser drucken'
const ITALIC_TERMS = 'Die Schlussbedingungen kursiv drucken'

export const STARTERS_DE_CH: StarterWords = {
  invoice: {
    name: 'Rechnung',
    shows: 'eine Schweizer QR-Rechnung: Empfangsschein und Zahlteil am Fuss der letzten Seite, für das genaue Total und mit der QR-Referenz aus den Daten',
    changes: ['Den Titel grösser und die Zahlungsbedingungen fett drucken', SMALLER_LOGO, 'Den Text der Tabelle kleiner drucken'],
  },
  'service-inspection': {
    name: 'Service-Inspektion',
    shows: 'langen Text über mehrere Seiten, einen Abschnitt nur bei einem Mangel, ein Foto aus den Daten und eine Linie für die Unterschrift',
    changes: [CENTRED_TITLE, 'Das Foto kleiner drucken', 'Den Text der Bemerkungen grösser drucken'],
  },
  quotation: {
    name: 'Offerte',
    shows: 'eine Tabelle, deren Kopf sich auf jeder Seite wiederholt, genaue Totale mit Mehrwertsteuer und Rundung auf fünf Rappen, und eine Fusszeile',
    changes: [LARGER_TITLE, SMALLER_LOGO, ITALIC_TERMS],
  },
  'grouped-equipment': {
    name: 'Geräteverzeichnis',
    shows: 'Zeilen in fester Reihenfolge, nach Standort gruppiert, mit Anzahl und Summe je Gruppe und einem Gesamttotal',
    changes: ['Die Überschriften der Standorte grösser drucken', 'Die Geräte jedes Standorts nach Wert sortieren', CENTRED_TITLE],
  },
  'euro-invoice': {
    name: 'Euro-Rechnung',
    shows: 'einen EPC-QR-Code: eine SEPA-Überweisung über das genaue Total in Euro, mit der Referenz aus den Daten, daneben dieselben Angaben in Worten',
    changes: [LARGER_TITLE, SMALLER_LOGO, 'Den Hinweis zur Aufbewahrung kursiv drucken'],
  },
  'e-invoice': {
    shows: 'eine E-Rechnung nach EN 16931: Totale und Umsatzsteuer einmal gerechnet, für die Seite und das XML, zu 19 % und 7 %, zahlbar per SEPA-Überweisung',
    changes: [LARGER_TITLE, SMALLER_LOGO],
  },
  'e-invoice-xrechnung': {
    shows: 'eine XRechnung 3.0 für eine Behörde in Deutschland: Die Rechnung ist ihr XML, und das PDF ist auf jeder Seite als Kopie bezeichnet',
    changes: [LARGER_TITLE, SMALLER_LOGO],
  },
  'site-visit': {
    name: 'Begehung',
    shows: 'einen Bericht, der aus einem Formancy-Formular erzeugt wurde, mit den Antworten einer Eingabe',
    changes: [LARGER_SECTIONS, CENTRED_TITLE, 'Die Befunde in kleinerer Schrift drucken'],
  },
  'order-confirmation': {
    name: 'Auftragsbestätigung',
    shows: 'mehrere Tabellen aus einer Liste von Positionen, jede mit eigenem Total, und einen Briefkopf nur auf Seite 1',
    changes: ['Die Überschriften der Tabellen grösser drucken', SMALLER_LOGO, ITALIC_TERMS],
  },
  'product-data-sheet': {
    name: 'Produktdatenblatt',
    shows: 'hoch- und tiefgestellte Zeichen und einen Bericht, der auf Deutsch, Französisch, Italienisch und Englisch geschrieben ist',
    changes: ['Den Produktnamen grösser drucken', 'Die Fussnoten kursiv drucken', SMALLER_LOGO],
  },
  'payment-reminder': {
    name: 'Mahnung',
    shows: 'die offenen Rechnungen und was darauf bezahlt wurde, und den Saldo samt Gebühr als QR-Rechnung in der Sprache des Kunden',
    changes: [LARGER_TITLE, LARGER_SECTIONS, SMALLER_LOGO],
  },
  'sales-report': {
    name: 'Umsatzbericht',
    shows: 'ein Balken- und ein Kreisdiagramm neben der Tabelle derselben Zeilen, mit denselben Totalen',
    changes: ['Das Balkendiagramm als Liniendiagramm zeichnen', 'Beide Diagramme höher zeichnen', LARGER_TITLE],
  },
  'flat-handover': {
    name: 'Wohnungsübergabe',
    shows: 'Mängel nach Raum gruppiert, eine gezeichnete Unterschrift und Fotos aus einem Formular, und eine Stelle für die zweite Unterschrift',
    changes: [LARGER_SECTIONS, CENTRED_TITLE, 'Die Bemerkungen kursiv drucken'],
  },
  blank: {
    name: 'Leerer Bericht',
    shows: 'eine leere Seite zum Beginnen',
    changes: ['Oben einen Titel einfügen', 'Seitenzahlen in die Fusszeile einfügen'],
  },
}

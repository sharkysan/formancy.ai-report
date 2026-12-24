import type { PageWords } from './text-page-en.js'

/** The editor's words on the page itself, in Swiss German: text written where it stands, a width drawn (0108), and the insert menu's groups (0109). A part of text-de-ch.ts's catalogue. */
export const PAGE_DE_CH: PageWords = {
  'insert.content': 'Text und Bilder',
  'insert.data': 'Daten',
  'insert.layout': 'Layout',
  'insert.codes': 'Codes und Unterschriften',
  'canvas.writing': 'In {name} schreiben',
  'canvas.of': '{name}: {field}',
  'canvas.width': '{mm} mm',
  'field.insertValue': 'Angabe einfügen: {name}',
  'status.nothingToSet': '{name} enthält nichts, was sich hoch- oder tiefstellen lässt.',
  'action.insertValue': 'Angabe einfügen',
  'samples.label': 'Das lesen Ihre Beispielkunden',
  'samples.all': 'Alle',
  'samples.unread': 'Lesbar, sobald der Bericht keinen Fehler mehr hat.',
  'sample.unread': 'Mit den Daten dieses Kunden nicht lesbar.',
  'sample.gap': 'Druckt eine Lücke. Es fehlt: {missing}',
  'sample.replaced': 'Druckt den anderen Text. Es fehlt: {missing}',
  'sample.omitted': 'Weggelassen. Es fehlt: {missing}',
  'sample.refused': 'Hält die Endfassung zurück. Es fehlt: {missing}',
  'sample.hidden': 'Wird nicht gedruckt: Eine Bedingung trifft nicht zu.',
  'status.editorLocale': 'Der Editor ist auf Deutsch.',
  'status.noWords': '{name} hat hier keinen eigenen Text. Die Eigenschaften zeigen, was gedruckt wird.',
}

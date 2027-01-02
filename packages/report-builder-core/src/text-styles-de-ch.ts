/**
 * The editor's words about a report's styles, in Swiss German (0156).
 * Switzerland writes ss, never a sharp s.
 */
import type { StylesCatalogue } from './text-en.js'

export const STYLES_DE_CH: StylesCatalogue = {
  'styles.heading': 'Stile',
  'styles.page': 'Von «Anpassen», für einen Text',
  'styles.item': '{name}, benutzt an {count} Stellen',
  'styles.used': 'Benutzt an {count} Stellen',
  'field.styleName': 'Name',
  'field.styleFont': 'Schrift',
  'field.styleBold': 'Fett',
  'field.styleItalic': 'Kursiv',
  'field.styleReplacement': 'Was soll dort stehen?',
  'option.noFont': 'Keine',
  'option.noAlign': 'Keine',
  'action.addStyle': 'Stil hinzufügen',
  'action.changeStyle': '{name} ändern',
  'action.closeStyle': '{name} schliessen',
  'action.removeStyle': '{name} löschen',
  'action.replaceStyle': 'Ersetzen',
  'action.cancelReplace': 'Abbrechen',
  'action.styleUse': '{name}',
  'history.addStyle': 'Stil hinzufügen',
  'history.changeStyle': 'Stil ändern',
  'history.renameStyle': 'Stil umbenennen',
  'history.removeStyle': 'Stil löschen',
  'status.styleAdded': 'Stil {name} hinzugefügt.',
  'status.styleRenamed': 'Stil in {name} umbenannt.',
  'status.styleRemoved': 'Stil {name} gelöscht.',
  'status.styleUsed': '{name} wird an {count} Stellen benutzt. Nichts wird still gelöscht.',
  'status.stylesFull': 'Der Bericht hat schon so viele Stile, wie er haben darf: ändern Sie einen.',
}

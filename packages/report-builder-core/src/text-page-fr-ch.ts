import type { PageWords } from './text-page-en.js'

/** The editor's words on the page itself, in Swiss French: text written where it stands, a width drawn (0108), and the insert menu's groups (0109). A part of text-fr-ch.ts's catalogue. */
export const PAGE_FR_CH: PageWords = {
  'insert.content': 'Texte et images',
  'insert.data': 'Données',
  'insert.layout': 'Mise en page',
  'insert.codes': 'Codes et signatures',
  'canvas.writing': 'Écrire dans {name}',
  'canvas.of': '{name} : {field}',
  'canvas.width': '{mm} mm',
  'field.insertValue': 'Insérer une valeur dans {name}',
  'status.nothingToSet': '{name} ne contient rien qui puisse être mis en exposant ou en indice.',
  'action.insertValue': 'Insérer une valeur',
  'samples.label': 'Ce que lisent vos clients d’exemple',
  'samples.all': 'Tous',
  'samples.unread': 'Lisible dès que le rapport n’a plus d’erreur.',
  'sample.unread': 'Illisible avec les données de ce client.',
  'sample.gap': 'Imprime un blanc. Il manque : {missing}',
  'sample.replaced': 'Imprime l’autre texte. Il manque : {missing}',
  'sample.omitted': 'Laissé de côté. Il manque : {missing}',
  'sample.refused': 'Retient la version finale. Il manque : {missing}',
  'sample.hidden': 'Non imprimé : une condition n’est pas remplie.',
  'status.editorLocale': 'L’éditeur est en français.',
  'status.noWords': '{name} n’a pas de texte propre à écrire ici. Ses propriétés disent ce qui s’imprime.',
}

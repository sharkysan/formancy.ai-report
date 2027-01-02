/**
 * The editor's words about a report's styles, in Swiss French (0156).
 * Swiss French puts a no-break space before a colon.
 */
import type { StylesCatalogue } from './text-en.js'

const NB = '\u00a0'

export const STYLES_FR_CH: StylesCatalogue = {
  'styles.heading': 'Styles',
  'styles.page': 'Depuis Adapter, pour un texte',
  'styles.item': '{name}, utilisé à {count} endroits',
  'styles.used': 'Utilisé à {count} endroits',
  'field.styleName': 'Nom',
  'field.styleFont': 'Police',
  'field.styleBold': 'Gras',
  'field.styleItalic': 'Italique',
  'field.styleReplacement': `Que faut-il mettre à la place${NB}?`,
  'option.noFont': 'Aucune',
  'option.noAlign': 'Aucun',
  'action.addStyle': 'Ajouter un style',
  'action.changeStyle': 'Modifier {name}',
  'action.closeStyle': 'Fermer {name}',
  'action.removeStyle': 'Supprimer {name}',
  'action.replaceStyle': 'Remplacer',
  'action.cancelReplace': 'Annuler',
  'action.styleUse': '{name}',
  'history.addStyle': 'Ajout de style',
  'history.changeStyle': 'Modification de style',
  'history.renameStyle': 'Renommage de style',
  'history.removeStyle': 'Suppression de style',
  'status.styleAdded': 'Style {name} ajouté.',
  'status.styleRenamed': 'Style renommé en {name}.',
  'status.styleRemoved': 'Style {name} supprimé.',
  'status.styleUsed': `{name} est utilisé à {count} endroits. Rien n’est supprimé en silence.`,
  'status.stylesFull': 'Le rapport a déjà autant de styles qu’il peut en avoir: modifiez-en un.',
}

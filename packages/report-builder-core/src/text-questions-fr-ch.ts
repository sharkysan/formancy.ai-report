/** The editor's words for whoever adapts a page now and then, in Swiss French: `text-questions-en.ts`'s, one for one. */
import type { QuestionWords } from './text-questions-en.js'

/** The narrow no-break space French writes before a high punctuation mark. */
const NB = ' '

export const QUESTIONS_FR_CH = {
  'column.holdsTotals': 'Les totaux se trouvent dans cette colonne.',
  'column.depends': 'Cette colonne ne s’affiche que sous une condition.',
  'column.last': 'Un tableau affiche au moins une colonne.',

  'history.columnShown': 'Afficher une colonne',
  'history.columnHidden': 'Masquer une colonne',
  'status.columnShown': '{name} est imprimé.',
  'status.columnHidden': '{name} n’est plus imprimé.',

  'payment.short': 'Cet IBAN n’est pas encore complet.',
  'payment.long': 'Cet IBAN a trop de caractères.',
  'payment.notIban': 'Un IBAN commence par les lettres d’un pays, CH par exemple.',
  'payment.digits': `Cet IBAN n’est pas correct${NB}: un chiffre est faux ou deux sont inversés. Comparez-le avec votre relevé de compte.`,
  'payment.country': 'Une section paiement suisse demande un IBAN de Suisse ou du Liechtenstein.',
  'payment.refused': 'Cet IBAN ne peut pas être utilisé ici.',
  'payment.toIban':
    'C’est un IBAN ordinaire. La référence QR, par laquelle votre comptabilité attribue les paiements, disparaît avec l’ancien. Si vous en avez besoin, demandez le QR-IBAN à votre banque.',
  'payment.toQrIban': `C’est un QR-IBAN. Chaque facture a besoin d’une référence QR. Un exemple y figure ensuite, à remplacer sous «${NB}Construire le modèle${NB}».`,
  'payment.referenceBack': 'C’est un QR-IBAN. La référence QR de tout à l’heure revient avec lui.',
  'payment.qrIbanHere': 'C’est un QR-IBAN. Les paiements en euros demandent l’IBAN ordinaire de votre compte.',
  'payment.notSepa': `Ce code ne permet pas de payer sur ce compte${NB}: son pays ne fait pas partie du SEPA, l’espace des paiements en euros.`,
  'payment.along': `Changent en même temps${NB}: {places}.`,
  'payment.with.bill': 'la section paiement',
  'payment.with.eInvoice': 'la facture électronique',
  'payment.with.code': 'le code QR',
  'payment.with.lines': 'les indications dans le texte',
  'payment.bicAsked': 'Cet IBAN demande le BIC de la banque.',
  'payment.bicShape': 'Un BIC a 8 ou 11 caractères en majuscules, POFICHBEXXX par exemple.',
  'payment.bicCountry': 'Ce BIC est celui d’une banque d’un autre pays que l’IBAN.',
  'payment.empty': 'Ce champ ne peut pas rester vide.',
  'payment.tooLong': `C’est trop long${NB}: {max} caractères au plus.`,
  'payment.characters': 'Un caractère qu’un paiement ne peut pas contenir s’y trouve. Les lettres, les chiffres et la ponctuation ordinaire conviennent.',
  'place.after': `Insérer après «${NB}{name}${NB}»`,
  'place.before': `Insérer avant «${NB}{name}${NB}»`,
  'place.empty': 'Insérer quelque chose ici',
  'place.forSignature': 'Place pour une signature',
  'status.partUnder': `«${NB}{name}${NB}» se trouve maintenant sous «${NB}{over}${NB}».`,
  'status.partFirst': `«${NB}{name}${NB}» se trouve maintenant tout en haut.`,
  'status.partRemoved': `«${NB}{name}${NB}» supprimé.`,
  'history.partMoved': 'Déplacer une partie',
  'history.partRemoved': 'Supprimer une partie',
  'image.largest': 'La page n’a pas de place pour une image plus grande.',
  'image.smallest': 'Plus petite, l’image serait à peine reconnaissable.',
  'history.imageLarger': 'Agrandir une image',
  'history.imageSmaller': 'Réduire une image',
  'history.imageExchanged': 'Remplacer une image',
  'status.imageLarger': '{name} est plus grand.',
  'status.imageSmaller': '{name} est plus petit.',
  'status.imageExchanged': '{name} remplacé.',
  'status.accountTaken': 'Le nouvel IBAN est repris. Il ne vaut que pour ce modèle.',
  'status.changedAlong': `Modification${NB}: {field}, partout dans ce paiement.`,
} as const satisfies QuestionWords

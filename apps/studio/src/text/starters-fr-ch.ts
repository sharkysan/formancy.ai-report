/** What the bar says of each starter, in Swiss French: its name, what it shows, and the example changes, in the English ones' order. */
import type { StarterWords } from '../starters/words.js'

/** The no-break space before a colon and a percent sign. */
const NB = '\u00a0'

const LARGER_TITLE = 'Agrandir le titre'
const SMALLER_LOGO = 'Réduire le logo'
const CENTRED_TITLE = 'Centrer le titre'
const LARGER_SECTIONS = 'Agrandir les titres des sections'
const ITALIC_TERMS = 'Mettre les conditions finales en italique'

export const STARTERS_FR_CH: StarterWords = {
  invoice: {
    name: 'Facture',
    shows: `une QR-facture suisse${NB}: le récépissé et la section paiement au pied de la dernière page, pour le total exact, avec la référence QR des données`,
    changes: ['Agrandir le titre et mettre les conditions de paiement en gras', SMALLER_LOGO, 'Réduire le texte du tableau'],
  },
  'service-inspection': {
    name: 'Inspection d’entretien',
    shows: 'un long texte sur plusieurs pages, une section imprimée seulement en cas de défaut, une photo des données et une ligne de signature',
    changes: [CENTRED_TITLE, 'Réduire la photo', 'Agrandir le texte des remarques'],
  },
  quotation: {
    name: 'Offre',
    shows: 'un tableau dont l’en-tête se répète à chaque page, des totaux exacts avec la TVA et l’arrondi à cinq centimes, et un pied de page',
    changes: [LARGER_TITLE, SMALLER_LOGO, ITALIC_TERMS],
  },
  'grouped-equipment': {
    name: 'Registre du matériel',
    shows: 'des lignes dans un ordre stable, groupées par site, avec le nombre et la somme de chaque groupe et un total général',
    changes: ['Agrandir les titres des sites', 'Trier le matériel de chaque site par valeur', CENTRED_TITLE],
  },
  'euro-invoice': {
    name: 'Facture en euros',
    shows: `un code QR EPC${NB}: un virement SEPA du total exact en euros, avec la référence des données, et les mêmes indications en toutes lettres à côté`,
    changes: [LARGER_TITLE, SMALLER_LOGO, 'Mettre l’avis de conservation en italique'],
  },
  'e-invoice': {
    shows: `une facture électronique EN 16931${NB}: les totaux et la TVA calculés une fois pour la page et le XML, à 19${NB}% et 7${NB}%, payable par virement SEPA`,
    changes: [LARGER_TITLE, SMALLER_LOGO],
  },
  'e-invoice-xrechnung': {
    shows: `une XRechnung 3.0 pour une administration allemande${NB}: la facture est son XML, et chaque page du PDF dit qu’il en est une copie`,
    changes: [LARGER_TITLE, SMALLER_LOGO],
  },
  'site-visit': {
    name: 'Visite des lieux',
    shows: 'un rapport généré à partir d’un formulaire Formancy, avec les réponses d’une saisie',
    changes: [LARGER_SECTIONS, CENTRED_TITLE, 'Imprimer les constats en plus petit'],
  },
  'order-confirmation': {
    name: 'Confirmation de commande',
    shows: 'plusieurs tableaux tirés d’une seule liste de positions, chacun avec son total, et un papier à en-tête sur la page 1 seulement',
    changes: ['Agrandir les titres des tableaux', SMALLER_LOGO, ITALIC_TERMS],
  },
  'product-data-sheet': {
    name: 'Fiche technique',
    shows: 'des signes en exposant et en indice, et un rapport écrit en allemand, en français, en italien et en anglais',
    changes: ['Agrandir le nom du produit', 'Mettre les notes de bas de page en italique', SMALLER_LOGO],
  },
  'payment-reminder': {
    name: 'Rappel de paiement',
    shows: 'les factures ouvertes et ce qui a été payé, et le solde avec les frais en QR-facture, dans la langue du client',
    changes: [LARGER_TITLE, LARGER_SECTIONS, SMALLER_LOGO],
  },
  'sales-report': {
    name: 'Rapport des ventes',
    shows: 'un diagramme en barres et un diagramme circulaire à côté du tableau des mêmes lignes, avec les mêmes totaux',
    changes: ['Transformer le diagramme en barres en courbe', 'Agrandir les deux diagrammes en hauteur', LARGER_TITLE],
  },
  'flat-handover': {
    name: 'Remise d’un logement',
    shows: 'les défauts groupés par pièce, une signature dessinée et des photos d’un formulaire, et une place pour la seconde signature',
    changes: [LARGER_SECTIONS, CENTRED_TITLE, 'Mettre les remarques en italique'],
  },
  blank: {
    name: 'Rapport vide',
    shows: 'une page vide pour commencer',
    changes: ['Ajouter un titre en haut', 'Ajouter les numéros de page au pied de page'],
  },
}

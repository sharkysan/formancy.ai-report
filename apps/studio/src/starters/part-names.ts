/**
 * What the list beside the page calls a starter's parts in the language the
 * Studio is in. The names print nowhere (0126) and are no words a
 * translation owes; a name a person wrote stays.
 */
import type { EditorLocale } from '@formancy/report-builder-core'
import type { PagePart } from '@formancy/report-builder-core'

/** The German names the corpus gives, and the French and English a visitor reads. */
const NAMES: Readonly<Record<string, Readonly<Record<string, { readonly 'fr-CH': string; readonly en: string }>>>> = {
  invoice: {
    Absender: { 'fr-CH': 'Expéditeur', en: 'Sender' },
    'Adresse des Kunden': { 'fr-CH': 'Adresse du client', en: 'Customer’s address' },
    'Angaben zur Rechnung': { 'fr-CH': 'Indications de la facture', en: 'Invoice details' },
    'Positionen und Total': { 'fr-CH': 'Positions et total', en: 'Items and total' },
    Zahlungsfrist: { 'fr-CH': 'Délai de paiement', en: 'Payment deadline' },
  },
  'payment-reminder': {
    Absender: { 'fr-CH': 'Expéditeur', en: 'Sender' },
    'Adresse des Kunden': { 'fr-CH': 'Adresse du client', en: 'Customer’s address' },
    'Angaben zur Mahnung': { 'fr-CH': 'Indications du rappel', en: 'Reminder details' },
    Einleitung: { 'fr-CH': 'Introduction', en: 'Introduction' },
    'Überfällige Rechnungen': { 'fr-CH': 'Factures échues', en: 'Overdue invoices' },
    'Zahlungen und Gutschriften': { 'fr-CH': 'Paiements et notes de crédit', en: 'Payments and credit notes' },
    'Zu bezahlen': { 'fr-CH': 'Montant dû', en: 'Amount due' },
    Zahlungsaufforderung: { 'fr-CH': 'Demande de paiement', en: 'Payment request' },
    Kopfzeile: { 'fr-CH': 'En-tête', en: 'Running head' },
  },
  'product-data-sheet': {
    Absender: { 'fr-CH': 'Expéditeur', en: 'Sender' },
    Titel: { 'fr-CH': 'Titre', en: 'Title' },
    Produkt: { 'fr-CH': 'Produit', en: 'Product' },
    Artikelnummer: { 'fr-CH': 'Référence', en: 'Item number' },
    Beschreibung: { 'fr-CH': 'Description', en: 'Description' },
    'Technische Daten': { 'fr-CH': 'Caractéristiques techniques', en: 'Technical data' },
    Ökobilanz: { 'fr-CH': 'Bilan écologique', en: 'Life cycle' },
    Fussnoten: { 'fr-CH': 'Notes', en: 'Notes' },
    Stand: { 'fr-CH': 'État', en: 'Issued' },
  },
}

/** `part` as the list names it in `locale`, where the name is still the starter's own. */
export function namedIn(starter: string, part: PagePart, locale: EditorLocale): PagePart {
  if (locale === 'de-CH' || !part.named) return part
  const named = NAMES[starter]?.[part.name]?.[locale]
  return named === undefined ? part : { ...part, name: named }
}

/** `parts` named in `locale`. */
export const namedParts = (starter: string, parts: readonly PagePart[], locale: EditorLocale): PagePart[] => parts.map((part) => namedIn(starter, part, locale))

import type { Words } from './words.js'

/** French as Switzerland's offices write it. The space before a double mark and inside the guillemets is a no-break one. */
export const FRENCH: Words = {
  skip: 'Aller au contenu',
  products: 'Les deux produits',
  languages: 'Langue',
  countries: { in: 'Entreprise en', CH: 'Suisse', DE: 'Allemagne (en allemand)' },
  invented: 'Formancy Haustechnik AG, ses clients et tous les chiffres sont inventés.',
  legal: 'Mentions légales (en anglais)',
  privacy: 'Protection des données (en anglais)',
  again: 'Réessayer',

  opening: {
    heading: 'De la commande à la facture, avec une entreprise fictive',
    tools: (data, report) => (
      <>
        Deux outils travaillent ici ensemble. {data} transforme une base de données en formulaires et en listes, ici pour des commandes et des factures.{' '}
        {report} en imprime des feuilles comme celle-ci. Tout cela marche aussi bien avec vos propres données.
      </>
    ),
    firm: 'L’entreprise est inventée, la base de données est bien réelle. Elle contient cinq ans de commandes et de factures. Vous travaillez dans votre propre copie et vous ne pouvez rien casser. L’entreprise est bernoise\u00a0: les noms de ses articles et de ses clients sont en allemand.',
    start: 'Démarrer la démo',
    resume: 'Reprendre la démo',
    starting: 'La démo démarre\u00a0…',
    wait: 'Votre entreprise fictive se prépare. Cela prend une quinzaine de secondes.',
    waitAgain: 'Votre entreprise fictive est en cours de réouverture.',
    hintAgain: 'Votre copie est toujours là, avec tout ce que vous avez modifié, si votre dernier clic ne remonte qu’à quelques minutes.',
    keeps:
      'Une connexion Internet peut avoir trois copies à la fois. Pour les compter, la démo garde un code calculé à partir de votre adresse IP et l’efface au plus tard un peu plus d’une heure après le démarrage. Elle ne garde pas l’adresse elle-même. Jusque-là, qui exploite la démo pourrait la retrouver à partir du code.',
    hint: 'Sans inscription. Votre copie est supprimée quelques minutes après votre dernier clic, au plus tard après une heure.',
  },
  sample: {
    file: 'Facture-exemple.pdf',
    label: 'Une facture en exemple',
    caption: 'Un exemple. Dans la démo, vous trouverez ici une commande que vous pouvez modifier.',
  },

  whichSheet: 'Quelle feuille\u00a0?',
  views: {
    invoice: { tab: 'Facture', heading: 'Facturer la commande' },
    turnover: { tab: 'Chiffre d’affaires', heading: 'Ce que l’entreprise facture' },
    open: { tab: 'Factures ouvertes', heading: 'Qui doit encore payer' },
    contents: { tab: 'Données', heading: 'Ce que contient la base de données' },
  },
  made: (day, data, report) => (
    <>
      Dans cette entreprise, nous sommes le {day}. {data} lit et modifie les données de l’entreprise, {report} imprime la feuille dans votre navigateur.
    </>
  ),

  sheet: {
    beside: 'Ce que vous pouvez faire',
    sheet: 'La feuille',
    enlarge: 'Agrandir',
    download: 'Télécharger le PDF',
    back: 'Retour',
    see: 'Voir la feuille',
    undrawn: 'La feuille n’a pas pu être dessinée.',
    unprintable: 'La feuille ne peut pas être imprimée avec ces données.',
    unprinted: 'L’impression a échoué. Veuillez réessayer.',
  },

  invoice: {
    which: 'Quelle commande\u00a0?',
    waiting: (orders) => `${String(orders)} commandes sont exécutées et attendent leur facture. La plus ancienne est en tête.`,
    readingOrders: 'Lecture des commandes\u00a0…',
    allIssued: 'Toutes les factures sont établies.',
    readingOrder: 'Lecture de la commande\u00a0…',
    areTheyRight: 'Les quantités sont-elles justes\u00a0?',
    onTheInvoice: 'Voici ce que dit la facture',
    worked: (days, together) =>
      `Rapport d’intervention\u00a0: ${days.map(({ hours, day }) => `${hours} h le ${day}`).join(', ')}${together === undefined ? '' : `, ${together} h en tout`}.`,
    agrees: 'La commande indique la même chose.',
    differs: (billed, line, right) => `La commande indique ${billed} h. Dans «\u00a0${line}\u00a0», mettez ${right}.`,
    quantityIn: (unit) => `quantité en ${unit}`,
    issue: 'Établir la facture',
    issuing: 'Établissement de la facture\u00a0…',
    final: 'Une fois établie, la facture est définitive et ses quantités ne peuvent plus être modifiées.',
    toMine: 'La voir parmi les factures ouvertes',
    toSlip: 'Voir la section paiement QR',
    next: 'Commande suivante',
  },
  desk: {
    opened: (customer, amount) => `Commande\u00a0: ${customer}, ${amount}.`,
    draft: { file: (order) => `Projet-commande-${order}.pdf`, label: 'Projet de facture' },
    issued: {
      file: (invoice) => `Facture-${invoice}.pdf`,
      label: (invoice) => `Facture ${invoice}`,
      note: (invoice, amount) => `La facture ${invoice} est établie. Montant\u00a0: ${amount}. La section paiement QR est au bas de la feuille.`,
    },
    saving: 'Enregistrement\u00a0…',
    saved: 'Enregistré.',
    same: 'Enregistré. Le montant ne change pas.',
    comesTo: (now, before) => `Enregistré. La facture s’élève maintenant à ${now} au lieu de ${before}.`,
    notSaved: (why) => `Non enregistré. ${why}`,
    pressAgain: 'Appuyez encore une fois sur Entrée.',
    oneUnsaved: 'Facture non établie\u00a0: une quantité n’est pas encore enregistrée.',
    notIssued: (why) => `Facture non établie. ${why}`,
    first: (line) => `Corrigez d’abord la quantité de «\u00a0${line}\u00a0».`,
    draftComes: 'Le projet arrive. Regardez-le avant d’établir la facture.',
    issuing: 'Établissement de la facture\u00a0…',
    wentWrong: 'Quelque chose n’a pas fonctionné.',
  },
  quantity: {
    none: 'Écrivez un nombre, par exemple 3,5.',
    small: 'La quantité doit être supérieure à zéro.',
    fine: 'Deux décimales au plus.',
    large: (most) => `${most} au plus.`,
  },
  units: {
    h: { short: 'h', full: 'heures' },
    m: { short: 'm', full: 'mètres' },
    Stk: { short: 'pce', full: 'pièces' },
    'Pausch.': { short: 'forfait', full: 'forfaits' },
  },

  turnover: {
    which: 'Quelle période\u00a0?',
    year: 'Une année',
    years: 'Cinq années',
    reading: 'Lecture du chiffre d’affaires\u00a0…',
    yearWas: (year, total) => `Le chiffre d’affaires de l’exercice ${year} est de ${total} hors TVA.`,
    yearIs: (total, more, month) =>
      `Avec vos factures, le total est de ${total} hors TVA, soit ${more} de plus qu’avant. La feuille montre ${month} en détail.`,
    yearsAre: (total) => `Cinq exercices, ${total} hors TVA en tout.`,
    ownIn: (own, month) => `Vos factures en représentent ${own}, en ${month}.`,
    explained: 'Le chiffre d’affaires est ce que l’entreprise a facturé. Établissez une facture sous «\u00a0Facture\u00a0», et elle compte ici aussitôt.',
    table: 'Les mois en tableau',
    month: 'Mois',
    amount: 'Chiffre d’affaires hors TVA',
    yearSheet: { file: 'Chiffre-d-affaires.pdf', label: 'Le chiffre d’affaires d’un exercice' },
    yearsSheet: { file: 'Chiffre-d-affaires-cinq-ans.pdf', label: 'Le chiffre d’affaires de cinq exercices' },
  },
  open: {
    reading: 'Lecture des factures\u00a0…',
    are: (invoices, count, late, total) =>
      `${invoices === 1 ? 'Une facture est ouverte' : `${count} factures sont ouvertes`}, dont ${late} ${late === '0' || late === '1' ? 'échue' : 'échues'}. Total\u00a0: ${total}.`,
    none: 'Établissez une facture sous «\u00a0Facture\u00a0», et elle figurera ici sous «\u00a0Pas encore échues\u00a0».',
    mine: (invoice, amount, page) => `Votre facture ${invoice} de ${amount} est à la page\u00a0${String(page)}.`,
    toMine: 'Aller à votre facture',
    sheet: { file: 'Factures-ouvertes.pdf', label: 'Les factures ouvertes' },
  },
  contents: {
    reading: 'Lecture des tables\u00a0…',
    are: (tables, rows) => `${tables} tables avec ${rows} lignes en tout.`,
    explained:
      'Dans Formancy Data, vous pouvez chercher et filtrer vous-même dans la plupart de ces tables, et aussi modifier les commandes et leurs quantités. Cette page-là est en anglais\u00a0: connectez-vous en tant que Nora, la comptable. Vous y retrouverez vos factures.',
    openData: 'Ouvrir Formancy Data (nouvel onglet)',
    yours: 'Et avec vos propres données\u00a0?',
    yoursSaid: (data, report) => (
      <>
        {data} transforme votre base de données en formulaires et en listes, avec des droits d’accès pour chaque personne. {report} en imprime vos factures et
        vos analyses, d’après des modèles que vous adaptez vous-même.
      </>
    ),
    sheet: { file: 'Base-de-donnees.pdf', label: 'Ce que contient la base de données' },
  },

  refusals: {
    gone: 'Votre entreprise fictive n’existe plus\u00a0: elle est supprimée quelques minutes après le dernier clic, au plus tard après une heure. Démarrez la démo encore une fois.',
    expired: 'La démo est restée ouverte une heure et se termine ici. Démarrez-la encore une fois.',
    full: 'Trop de personnes essaient la démo en ce moment. Réessayez dans quelques minutes.',
    connection:
      'Votre connexion Internet a déjà ouvert autant de démos qu’elle peut en avoir à la fois. Continuez dans une fenêtre ouverte, ou réessayez dans quelques minutes.',
    unreached: 'La base de données ne répond pas. Vérifiez votre connexion.',
    refused: 'La base de données n’a pas accepté cela.',
    moved: 'Cette commande a été modifiée entre-temps.',
    held: 'La facture de cette commande est déjà établie, ses quantités ne peuvent plus être modifiées.',
    lost: 'La réponse de la base de données s’est perdue en route.',
  },
  firm: {
    Arbeit: 'Main-d’œuvre',
    'Fahrt und Pauschalen': 'Trajets et forfaits',
    Heizung: 'Chauffage',
    'Kälte und Klima': 'Froid et climatisation',
    Lüftung: 'Ventilation',
    'Rohre und Formstücke': 'Tubes et raccords',
    Sanitär: 'Sanitaire',
    Steuerung: 'Régulation',
    Kundschaft: 'Clients',
    'Name, Adresse und Zahlungsfrist': 'Nom, adresse et délai de paiement',
    Anlagen: 'Installations',
    'Was bei wem steht, und wann der nächste Service fällig ist': 'Ce qui est installé chez qui, et la date du prochain entretien',
    Artikel: 'Articles',
    'Preis, Einheit, Artikelgruppe und Lieferant': 'Prix, unité, groupe d’articles et fournisseur',
    Artikelgruppen: 'Groupes d’articles',
    'Wonach der Umsatz geordnet ist': 'Comment le chiffre d’affaires est réparti',
    Lieferanten: 'Fournisseurs',
    'Woher die Artikel kommen': 'D’où viennent les articles',
    Mitarbeitende: 'Personnel',
    'Wer auf den Rapporten steht': 'Qui figure sur les rapports',
    Offerten: 'Offres',
    'Offen, angenommen oder abgelehnt': 'En suspens, acceptées ou refusées',
    Offertpositionen: 'Positions d’offre',
    'Artikel, Menge und Preis': 'Article, quantité et prix',
    Aufträge: 'Commandes',
    'Offen, erledigt oder verrechnet': 'En cours, exécutées ou facturées',
    Auftragspositionen: 'Positions de commande',
    Arbeitsrapporte: 'Rapports d’intervention',
    'Wer an welchem Tag wie lange gearbeitet hat': 'Qui a travaillé quel jour et combien de temps',
    Rechnungen: 'Factures',
    'Betrag, Frist und was noch offen ist': 'Montant, échéance et solde dû',
    Zahlungen: 'Paiements',
    'Tag und Betrag': 'Jour et montant',
    Mahnungen: 'Rappels',
    'Stufe, Tag und Gebühr': 'Niveau, jour et frais',
    Umsatz: 'Chiffre d’affaires',
    'Je Monat, je Artikelgruppe und je Kundin oder Kunde': 'Par mois, par groupe d’articles et par client',
  },
}

/**
 * What report-core's problems say, in Swiss French (0115): each sentence of
 * its `SENTENCES`, for the person who edits the report. A problem stands
 * beside the name of what it is about, so a sentence says what is wrong and
 * what to do, and repeats an id only where that tells two things apart.
 */
import type { ProblemWords } from './problem-words.js'

/** The no-break space before a colon and inside quotes: with an ordinary one, a line could start with the colon. */
const NB = '\u00a0'

export const PROBLEMS_FR_CH: ProblemWords = {
  sentences: {
    unusedStyle: 'Aucun composant, aucune colonne ni aucune ligne n’utilise le style {id!}.',
    unusedFont: 'La police {id!} n’est attribuée à aucune écriture du rapport.',
    unusedAsset: 'Aucune image du rapport ne dessine {id!}.',
    unusedParameter: 'Le paramètre {id!} n’est ni imprimé ni lu. Il serait demandé pour rien à qui imprime le rapport.',
    unusedField: 'Le champ {id!} {dataset} n’est nulle part imprimé, dessiné, trié, totalisé ni lu, et serait chargé pour rien.',
    unusedAggregate: 'Le total {id!} n’est ni imprimé ni lu, et serait calculé pour rien sur toutes les lignes.',
    unusedWord: 'Le rapport n’imprime plus {word!}. Cette traduction ne sert plus.',
    unusedExpression: 'Le rapport n’imprime plus cette expression comme mot. Cette traduction ne sert plus.',

    emptyBody: 'Le corps est vide. Seuls les en-têtes, les pieds de page et le résumé s’impriment.',
    emptyText: 'Ce texte est vide et n’imprime rien.',
    emptyOtherText: `L’autre texte est encore vide${NB}: s’il manque une valeur, rien ne s’imprime.`,
    gapInText: `S’il manque {labels!}, ce texte s’imprime avec un blanc. Choisissez sous «${NB}Si une valeur manque${NB}» ce qui s’imprime alors.`,

    exampleTerm: `La section paiement contient encore un exemple de SIX${NB}: {terms}. Remplacez-le avant d’envoyer la facture.`,
    exampleTerms: `La section paiement contient encore des exemples de SIX${NB}: {terms}. Remplacez-les avant d’envoyer la facture.`,

    aggregateRounding: `Le total {id!} ne peut pas être arrondi${NB}: il ne donne pas un nombre décimal, mais {gives}.`,
    aggregateFormat:
      'Le total {id!} est arrondi à {kept} décimales et imprimé avec {printed}, donc arrondi une seconde fois. Arrondissez-le directement à {printed} décimales.',
    seriesRounding: `La série {series!} ne peut pas être arrondie${NB}: elle ne donne pas un nombre décimal, mais {gives}.`,
    seriesFormat:
      'La série {series!} est arrondie à {kept} décimales et imprimée avec {printed}, donc arrondie une seconde fois. Imprimez-la avec {kept} décimales, ou arrondissez-la directement à {printed}.',
    everyRowAggregate:
      'Ce tableau n’imprime que des lignes choisies, mais {aggregate!} est calculé ici sur toutes les lignes. Prenez le total du tableau si vous voulez celui des lignes imprimées.',
    everyRowExpression:
      'Ce tableau n’imprime que des lignes choisies, et totals est le total de toutes les lignes. Celui des lignes imprimées est table.<identifiant>.',

    totalUnprinted: `Il manque sur la page ce que contient le XML de la facture électronique${NB}: {what}. Imprimez-le avec {reads}.`,
    vatUnprinted: `Il manque sur la page ce que contient le XML de la facture électronique${NB}: {what}, catégorie {category!}. Imprimez-le avec {reads}.`,
    amountPlaces: `Exact au centime dans le XML, imprimé {by} avec {places} décimales${NB}: {what}. Imprimez deux décimales ou plus.`,
    amountCurrency: `La monnaie de la facture électronique est {currency} (BT-5), et {by} s’imprime {shown}${NB}: {what}. Prenez {currency}.`,
    nameTransformed: `Le XML le contient tel que les données le donnent, et la colonne l’imprime en {transform}${NB}: {what}. Imprimez-le sans transformation.`,

    wordMissing: '{word!} n’est pas encore écrit en {language}. D’ici là, rien ne s’imprime en {language}.',
    expressionMissing: 'Cette expression imprime des mots et n’est pas encore écrite en {language}. D’ici là, rien ne s’imprime en {language}.',
    translatesNoWords: 'Cette expression n’imprime pas de mots, mais {type}. Traduite, elle imprimerait une autre valeur en {language}.',
    translatesType: 'La traduction en {language} donne {theirs}, l’expression traduite {source}. Les deux doivent donner la même chose.',
    translatesReads: 'La traduction en {language} lit {theirs}, l’expression traduite {source}. Les deux doivent lire la même chose.',
    inLanguage: `En {language}${NB}: {sentence}`,

    compiler: `Cette expression ne peut pas être calculée. Le message exact est en anglais${NB}: {message}`,
    outOfScope: '{name} n’a pas de valeur ici, seulement {scopes}.',
    unknownName: 'Une expression ne peut pas lire {name!}. Ici, elle lit {names}.',
    memberByKey: `{name} ne contient pas {key!}. Une expression lit une valeur par son identifiant${NB}: {name}.<identifiant>.`,
    unknownMember: `{name} ne contient pas {id!}${NB}: le rapport n’a {member} avec cet identifiant.`,
    memberOfValue: '{read} est une seule valeur et ne contient pas {rest!}.',
    imageRead: '{read} est une image. Un composant image la dessine, une expression ne peut pas la lire.',
    wholeRead: `{name} ne se lit pas en entier. Une expression lit une valeur par son identifiant${NB}: {name}.<identifiant>.`,
    nameTaken: `Donnez un autre nom à la variable {variable}${NB}: {read} est vérifié sous celui-ci.`,
    noEInvoice: '{name} n’a de valeur que dans une facture électronique, et ce rapport n’en est pas une.',
    afterAggregates: '{name} n’est connu qu’une fois tous les totaux calculés. Un total ne peut donc pas le lire.',
    partOfTotals: `{name} contient ce que la facture électronique calcule à partir de ses lignes. Cette expression en fait partie et ne peut pas le lire${NB}: {what}.`,
    columnOfTotals: `{name} contient ce que la facture électronique calcule à partir de ses lignes. Cette colonne en fait partie et ne peut pas le lire${NB}: {what}.`,
    termType: `Cette expression donne {type}, et il faut {types}${NB}: {what}.`,
    columnTermType: `La valeur de cette colonne donne {type}, et il faut {types}${NB}: {what}.`,
    amountType: 'Le montant {code} est un nombre décimal, ou null si la personne qui paie l’inscrit elle-même. Cette expression donne {type}.',
    notReproducible:
      '{call}() donne autre chose à chaque impression, alors qu’un rapport imprime toujours la même chose à partir des mêmes données. Une date dont il a besoin est un paramètre.',
    doubleLiteral: `Un nombre avec un point ou un exposant n’est pas exact ici${NB}: 0.1 + 0.2 ne donne pas 0.3. Écrivez-le comme nombre décimal, par exemple dec("100.0").`,
    doubleCall: `Avec double(), le calcul n’est pas exact${NB}: double("4.35") * 100.0 donne 434.99999999999994. Écrivez dec("4.35") * dec("100").`,
    integerDivision: `/ divise des entiers et laisse tomber le reste${NB}: 3 / 2 donne 1. Écrivez divide(dec(a), dec(b), 2), avec les décimales à la fin.`,
    unbounded: '{call}() peut prendre des minutes sur un texte court, et une impression ne peut pas être arrêtée pendant ce temps.',
    aggregateType: 'Le total {id!} calcule {fn}, et son expression donne {type}. Seul est possible ici {takes}.',
    readsItself: 'Le total {id!} se lit lui-même et ne peut donc pas être calculé.',
    readsItselfThrough: 'Le total {id!} se lit lui-même par {through!} et ne peut donc pas être calculé.',
    readsCircle: 'Le total {id!} lit {through!}, qui se lit lui-même. Aucun des deux ne peut être calculé.',
  },
  words: {
    header: 'des données d’en-tête',
    detail: 'des données de détail',
    account: 'compte',
    creditor: 'créancier',
    debtor: 'débiteur',
    reference: 'référence',
    anInteger: 'un nombre entier',
    anInstant: 'un instant',
    aDateOrText: 'une date ou un texte',
    aText: 'un texte',
    aDecimal: 'un nombre décimal',
    aBoolean: 'un oui ou un non',
    aDate: 'une date',
    aDateTime: 'une date avec l’heure',
    anImage: 'une image',
    thisRun: 'ici',
    itsColumn: 'dans la colonne',
    currencyOfField: 'la monnaie d’un champ',
    currencyOfParameter: 'la monnaie d’un paramètre',
    upper: 'majuscules',
    lower: 'minuscules',
    nothing: 'rien',
    everywhere: 'dans tout le rapport',
    totalRows: 'dans les lignes de total d’un tableau',
    groupRows: 'dans l’en-tête et le pied d’un groupe',
    cells: 'dans les cellules d’un tableau et dans un total qui lit chaque ligne',
    parameter: 'aucun paramètre',
    headerField: 'aucun champ des données d’en-tête',
    detailField: 'aucun champ des données de détail',
    aggregate: 'aucun total',
    invoiceTotal: 'aucun total de la facture électronique',
    vatCategory: 'aucune catégorie de TVA',
    anEpcQrCode: 'd’un code QR EPC',
    aQrBill: 'd’une QR-facture',
  },
  terms: {
    'BT-106': 'somme des lignes',
    'BT-109': 'montant de la facture sans la TVA',
    'BT-110': 'TVA de la facture',
    'BT-112': 'montant de la facture avec la TVA',
    'BT-113': 'montant déjà payé',
    'BT-115': 'montant à payer',
    'BT-116': 'montant sans la TVA',
    'BT-117': 'TVA',
    'BT-131': 'montant net de la ligne',
    'BT-146': 'prix net',
    'BT-153': 'désignation',
  },
  term: 'indication',
  quoted: [`«${NB}`, `${NB}»`],
}

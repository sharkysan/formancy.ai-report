/**
 * The product page's words, in each language. Every claim is one README.md
 * or a decision record makes, and says no more than it, and each card names
 * the tests it rests on (`EVIDENCE`); a fact a file here states -- the
 * release, its date, the licence's terms and version -- is read from that
 * file (scripts/inputs.mjs) and handed in, never typed.
 * Reviewed by a person, not a test, for meaning; the suite holds what can
 * be measured (checks/).
 */
import type { ReactNode } from 'react'
import type { Language } from '../languages.js'
import { FORMANCY_DATA } from '../links.js'
import type { Card, Evidence, PageMeta } from '../pages.js'

/** The licence's footnote's parts: the version line's, and the two links. */
export interface Footnote {
  readonly version: string
  readonly date: string
  readonly licence: ReactNode
  readonly mail: ReactNode
}

export interface ProductCopy {
  readonly meta: PageMeta
  readonly eyebrow: (version: string) => string
  readonly h1: string
  readonly lead: string
  /**
   * What the newest release holds, said in the hero: `version` is the
   * changelog's newest release, and `unreleased` the link to what the
   * source has gained since, under the changelog's Unreleased, worded
   * `status.unreleased`. Worded to be true whether Unreleased lists
   * anything or, right after a release, nothing. Re-read at each release
   * (START_STATUS).
   */
  readonly standing: (version: string, unreleased: ReactNode) => ReactNode
  /** The hero's links: `request` to the licence's offer, whose heading it is too (0098). */
  readonly actions: { readonly studio: string; readonly guide: string; readonly source: string; readonly request: string }
  readonly topics: { readonly heading: string }
  readonly behaves: { readonly heading: string; readonly cards: readonly Card[] }
  readonly examples: { readonly heading: string; readonly intro: string; readonly action: string }
  readonly status: {
    readonly heading: (version: string) => string
    readonly released: (date: string) => string
    /** That the report format is still a draft, true while report-spec reads version 0 (limits.test.ts). Re-read at each release (START_STATUS). */
    readonly format: string
    readonly changelog: (version: string) => string
    /** The words of the link to the changelog's Unreleased, here and in the hero's `standing`. */
    readonly unreleased: string
    readonly npm: (name: string) => string
  }
  readonly licence: {
    readonly heading: string
    readonly intro: string
    readonly caption: string
    readonly use: string
    readonly terms: string
    /** Each of LICENSE.md's rows, use and terms, by its English words: a row LICENSE.md changes has no words here, and the site refuses to render. */
    readonly rows: Readonly<Record<string, string>>
    readonly footnote: (parts: Footnote) => ReactNode
    readonly upstream: string
    /**
     * The offer, under `actions.request`: a licence for production, its
     * price on request, which LICENSE.md's section 9 publishing none is
     * consistent with, and nothing more -- no discount, no support level, no
     * licence metric -- in the German the owner approved on 20 December 2026,
     * the rest translated to the same offer, `mail`
     * the licence's address (0098).
     */
    readonly offer: (mail: ReactNode) => ReactNode
  }
}

const data = <a href={FORMANCY_DATA}>Formancy Data</a>

/**
 * The tests each card of "How it behaves" rests on, one list a card, which
 * the card shares in every language (checks/evidence.ts). The exact totals'
 * cards rest on totals-copy.tsx's.
 */
const EVIDENCE = {
  // Neither builder brings in the other: the Angular builder's closure holds
  // no React, and the React builder's host installs no Angular builder; and
  // the switch between them keeps the report and its undo history over one
  // session, in jsdom and in Chromium, and the selection, in jsdom alone
  // (studio.test.tsx's QR-bill switch; gate-switch.mjs reads no selection).
  twoEditors: [
    'packages/report-builder-angular/src/dependencies.test.ts',
    'scripts/install-hosts.test.mjs',
    'apps/studio/src/studio.test.tsx',
    'apps/studio/scripts/gate-switch.mjs',
  ],
  // A word wider than its column, a page past the limit and a character
  // the font has no glyph for, each refused, naming where it is, and no PDF
  // written of a document refused; a final render refusing incomplete data.
  refuses: [
    'packages/report-render-pdf/src/widths.test.ts',
    'packages/report-render-pdf/src/corpus.test.ts',
    'packages/report-render-pdf/src/glyphs.test.ts',
    'packages/report-render-pdf/src/refusals.test.ts',
    'packages/report-runtime/src/resolve.test.ts',
  ],
  // The preview printed by the renderer's browser entry and read back with
  // PDF.js; Download PDF the very bytes the paper shows; and in Chromium,
  // every page drawn on white paper with the text it prints, and Download
  // PDF a PDF.
  preview: ['apps/studio/src/preview/pipeline.test.ts', 'apps/studio/src/preview/pdf-view.test.tsx', 'apps/studio/scripts/browser-test.mjs'],
  // Each read of a field the data does not declare, named where it is;
  // each builder listing the problems and linking each to its component;
  // a refusal linked to the component it names, and in Chromium Enter on
  // it putting the keyboard on that component's outline row.
  problems: [
    'packages/report-core/src/diagnostics/diagnose.test.ts',
    'packages/report-builder-react/src/scenarios.test.tsx',
    'packages/report-builder-angular/src/scenarios.test.ts',
    'apps/studio/src/preview/problems.test.ts',
    'apps/studio/scripts/browser-test.mjs',
  ],
  // The keys the core maps, the places a drag reaches as a list to choose
  // from, the keyboard in each builder, and every scenario run in each
  // builder in each of the editor's languages, with axe over its end.
  keyboard: [
    'packages/report-builder-core/src/keys.test.ts',
    'packages/report-builder-core/src/targets.test.ts',
    'packages/report-builder-react/src/keyboard.test.tsx',
    'packages/report-builder-react/src/scenarios.test.tsx',
    'packages/report-builder-angular/src/keyboard.test.ts',
    'packages/report-builder-angular/src/scenarios.test.ts',
  ],
  // In Chromium, nothing asked of any address outside the built Studio
  // while it prints, adding and printing an image included; each image
  // asked of the host by its id and digest, and the bytes handed over
  // drawn; and Formancy Data read best-effort, with the person's token on
  // every request.
  data: [
    'apps/studio/scripts/browser-test.mjs',
    'apps/studio/scripts/gate-images.mjs',
    'packages/report-runtime/src/lower.test.ts',
    'packages/report-data-provider/src/read.test.ts',
  ],
} satisfies Record<string, Evidence>

export const PRODUCT_COPY: Readonly<Record<Language, ProductCopy>> = {
  de: {
    meta: {
      title: 'Formancy Report: Reportdesigner für PDF und Word',
      description:
        'Rechnungen, Offerten und Berichte in nativen Editoren für Angular und React gestalten, als PDF drucken oder als Word-Datei schreiben. Selbst gehostet.',
      name: 'Formancy Report',
    },
    eyebrow: (version) => `Version ${version} · Developer Preview`,
    h1: 'Ein Reportdesigner für PDF und Word, in Ihrer Angular- oder React-Anwendung',
    lead: 'Formancy Report ist ein Reportdesigner, den Sie selbst betreiben, für die Dokumente, die ein Unternehmen verschickt und ablegt: Rechnungen, Offerten, Auftragsbestätigungen, Mahnungen und Verkaufsberichte. Wer einen Bericht gestaltet, legt ihn in einem visuellen Editor an, den es nativ für Angular und nativ für React gibt; Ihre Anwendung übergibt die Daten, und der Renderer erzeugt das PDF, auf Ihrem Server oder im Browser, oder schreibt denselben Bericht als Word-Datei. Die Summen sind exakt, und eine QR-Rechnung wird nach den Regeln von SIX geprüft, ein EPC-QR-Code nach denen des EPC.',
    standing: (version, unreleased) => (
      <>
        Das neueste Release, {version}, enthält den React- und den Angular-Builder, den PDF-Renderer und die Ausgabe als Word-Datei, exakte Summen, Diagramme,
        Unterschriftsstellen, die Adresse im Fenster eines C5-Couverts, die QR-Rechnung, den EPC-QR-Code und E-Rechnungen als Factur-X und XRechnung. In den
        Buildern schreibt man einen Text als ganzen Satz und legt fest, was gedruckt wird, wenn ein Wert fehlt. Die KI, die Ihre Anwendung ihnen gibt, schlägt
        die fehlenden Wörter einer Sprache oder eine in Worten beschriebene Änderung vor, und eine Person sieht sie durch, bevor etwas übernommen wird. Ein
        MCP-Server gibt einem Coding-Agenten die Prüfungen von Report. Was seither im Quellcode auf GitHub hinzugekommen ist, steht unter {unreleased}.
      </>
    ),
    actions: { studio: 'Im Studio ausprobieren', guide: 'Die Einführung lesen (Englisch)', source: 'Quellcode auf GitHub', request: 'Lizenz anfragen' },
    topics: { heading: 'Die Themen im Einzelnen' },
    behaves: {
      heading: 'Wie es sich verhält',
      cards: [
        {
          title: 'Zwei native Editoren, eine Sitzung',
          text: 'Der React-Builder und der Angular-Builder sind je nativ in ihrem Framework und stellen dasselbe Editormodell dar. Wechseln Sie vom einen zum anderen: Bericht, Rückgängig-Verlauf und Auswahl bleiben erhalten. Keiner hängt vom anderen ab.',
          evidence: EVIDENCE.twoEditors,
        },
        {
          title: 'Lieber ablehnen als abschneiden',
          text: 'Ein Wort, breiter als seine Spalte, eine Seite zu viel, ein Zeichen, das die Schrift nicht darstellen kann: Der Renderer sagt, warum er abbricht, und liefert dann gar kein PDF – nie eines, dem etwas fehlt. Ein endgültiger Druck lehnt unvollständige Daten ab.',
          evidence: EVIDENCE.refuses,
        },
        {
          title: 'Die Vorschau ist das PDF',
          text: 'Die Vorschau im Studio ist keine Nachbildung in HTML: Sie ist das PDF, das der Renderer erzeugt hat, von PDF.js auf weisses Papier gezeichnet, und «PDF speichern» gibt Ihnen genau diese Datei.',
          evidence: EVIDENCE.preview,
        },
        {
          title: 'Probleme vor dem Druck',
          text: 'Der Builder prüft jeden Ausdruck gegen die Felder, die die Daten des Berichts deklarieren, und sagt, was nicht stimmt, bevor etwas gedruckt wird. Kann die Vorschau nicht drucken, nennt sie die Komponente, die das verhindert – einen Tastendruck entfernt.',
          evidence: EVIDENCE.problems,
        },
        {
          title: 'Tastatur zuerst',
          text: 'Was sich ziehen lässt, geht auch mit der Tastatur, und beide Builder werden mit axe in den drei Sprachen geprüft, die der Editor heute spricht: Englisch, Deutsch (Schweiz) und Französisch (Schweiz).',
          evidence: EVIDENCE.keyboard,
        },
        {
          title: 'Ihre Anwendung übergibt die Daten',
          text: (
            <>
              Ein Bericht nennt seine Datensätze und Bilder, und Ihre Anwendung übergibt beides: die Daten als eigenes JSON oder, nach bestem Bemühen
              (best-effort), aus einem Server von {data}, mit den Rechten der Person, deren Token Ihre Anwendung mitgibt, und jedes Bild mit seinem Namen und
              seinem Hashwert. Im Studio entsteht das PDF im Browser, und die Browsertests des Studios schlagen, abgesehen von blob:- und data:-Adressen, bei
              jeder Anfrage fehl, die nicht an die Adresse geht, unter der das Studio ausgeliefert wird.
            </>
          ),
          evidence: EVIDENCE.data,
        },
      ],
    },
    examples: {
      heading: 'Beispiele: was die Startvorlagen drucken',
      intro:
        'Jede Startvorlage ist ein Bericht mit synthetischen Daten, eingebaut ins Studio. Öffnen Sie eine dort, ändern Sie sie, und die Vorschau druckt sie neu.',
      action: 'Die Startvorlagen im Studio öffnen',
    },
    status: {
      heading: (version) => `Stand: ${version}, eine Developer Preview`,
      released: (date) =>
        `Veröffentlicht am ${date}. Die Pakete sind auf npm, mit Provenance, und das Release auf GitHub enthält die signierte SBOM und den Release-Bericht des Laufs, der sie veröffentlicht hat.`,
      format: 'Das Berichtsformat ist noch ein Entwurf: Dass eine spätere Version einen heute geschriebenen Bericht liest, ist nicht zugesichert.',
      changelog: (version) => `Was ${version} enthält, im Changelog (Englisch)`,
      unreleased: 'Unreleased, im Changelog (Englisch)',
      npm: (name) => `${name} auf npm`,
    },
    licence: {
      heading: 'Source-available, nicht Open Source',
      intro:
        'Der Quellcode ist öffentlich: Lesen, Forken, Evaluieren, Entwickeln und Testen sind kostenlos, auch in Unternehmen. Für den Betrieb in Produktion braucht es eine kostenpflichtige Lizenz.',
      caption: 'Die Bedingungen, wie LICENSE.md sie festhält',
      use: 'Nutzung',
      terms: 'Bedingungen',
      rows: {
        'Read the source and fork the repository': 'Den Quellcode lesen und das Repository forken',
        'Evaluate, develop and test — including in companies': 'Evaluieren, entwickeln und testen – auch in Unternehmen',
        'Run in production, internally or customer-facing': 'In Produktion betreiben, intern oder für Kundinnen und Kunden',
        'Redistribute inside another software product': 'In einem anderen Softwareprodukt weitergeben',
        'Customer data, report templates and generated documents': 'Kundendaten, Berichtsvorlagen und erzeugte Dokumente',
        Free: 'Kostenlos',
        'Paid licence': 'Kostenpflichtige Lizenz',
        'Separate commercial agreement': 'Separate kommerzielle Vereinbarung',
        "Remain the customer's": 'Bleiben bei der Kundschaft',
      },
      footnote: ({ version, date, licence, mail }) => (
        <>
          Die Bedingungen stehen in {licence} (Englisch): Version {version}, in Kraft seit dem {date}, noch von keiner Anwältin und keinem Anwalt geprüft. Eine
          Produktionslizenz können Sie bei {mail} anfragen.
        </>
      ),
      upstream:
        'Die formancy-Pakete, auf denen es aufbaut, bleiben unter Apache-2.0. Wer in Produktion Daten aus Formancy Data liest, braucht zusätzlich eine Produktionslizenz für Formancy Data.',
      offer: (mail) => <>Für den Einsatz in Produktion braucht es eine Lizenz. Preis auf Anfrage: Schreiben Sie an {mail}, was Ihre Anwendung drucken soll.</>,
    },
  },
  fr: {
    meta: {
      title: 'Formancy Report : concepteur de rapports PDF et Word',
      description:
        'Concevez factures, offres et rapports dans des éditeurs natifs pour Angular et React, imprimés en PDF ou écrits en fichier Word, sur vos serveurs.',
      name: 'Formancy Report',
    },
    eyebrow: (version) => `Version ${version} · préversion pour développeurs`,
    h1: 'Un concepteur de rapports PDF et Word, dans votre application Angular ou React',
    lead: "Formancy Report est un concepteur de rapports que vous hébergez vous-même, pour les documents qu'une entreprise envoie et archive : factures, offres, confirmations de commande, rappels de paiement et rapports de ventes. La personne qui conçoit le rapport le met en page dans un éditeur visuel qui existe en version native pour Angular et pour React ; votre application fournit les données, et le moteur de rendu génère le PDF, sur votre serveur ou dans le navigateur, ou écrit le même rapport en fichier Word. Les totaux sont exacts, et une facture QR est vérifiée selon les règles de SIX, un QR code SEPA selon celles de l'EPC.",
    standing: (version, unreleased) => (
      <>
        La version la plus récente, {version}, contient le builder React et le builder Angular, le moteur de rendu PDF et l'export en fichier Word, les totaux
        exacts, les graphiques, les emplacements de signature, l'adresse dans la fenêtre d'une enveloppe C5, la facture QR, le QR code SEPA et la facture
        électronique en Factur-X et en XRechnung. Dans les builders, un texte s'écrit comme une phrase entière, et l'on y dit ce qui s'imprime quand une valeur
        manque. L'IA que votre application leur fournit propose les mots qui manquent à une langue ou une modification décrite en mots, et une personne les
        relit avant que rien ne soit appliqué. Un serveur MCP donne à un agent de codage les vérifications de Report. Ce qui s'est ajouté depuis au code source
        sur GitHub figure sous {unreleased}.
      </>
    ),
    topics: { heading: 'Les sujets en détail' },
    actions: {
      studio: "L'essayer dans le Studio",
      guide: 'Lire le guide de démarrage (en anglais)',
      source: 'Le code source sur GitHub',
      request: 'Demander une licence',
    },
    behaves: {
      heading: 'Comment il se comporte',
      cards: [
        {
          title: 'Deux éditeurs natifs, une session',
          text: "Le builder React et le builder Angular sont chacun natifs dans leur framework et reposent sur un même modèle d'éditeur. Passez de l'un à l'autre : le rapport, l'historique d'annulation et la sélection sont conservés. Aucun ne dépend de l'autre.",
          evidence: EVIDENCE.twoEditors,
        },
        {
          title: 'Il refuse plutôt que de tronquer',
          text: "Un mot plus large que sa colonne, une page de trop, un caractère que la police ne peut pas dessiner : le moteur de rendu dit pourquoi il s'arrête et ne livre aucun PDF, jamais un PDF auquel il manque quelque chose. Un rendu final refuse les données incomplètes.",
          evidence: EVIDENCE.refuses,
        },
        {
          title: "L'aperçu est le PDF",
          text: "L'aperçu du Studio n'est pas une imitation en HTML : c'est le PDF que le moteur de rendu a généré, dessiné par PDF.js sur papier blanc, et « Télécharger PDF » vous remet ce même fichier.",
          evidence: EVIDENCE.preview,
        },
        {
          title: "Les problèmes avant l'impression",
          text: "Le builder vérifie chaque expression par rapport aux champs que déclarent les données du rapport, et signale ce qui ne va pas avant tout rendu. Si l'aperçu ne peut pas s'imprimer, il nomme le composant en cause, accessible d'une seule touche.",
          evidence: EVIDENCE.problems,
        },
        {
          title: "Le clavier d'abord",
          text: "Chaque glisser-déposer a son équivalent au clavier, et les deux builders sont testés avec axe dans les trois langues que l'éditeur parle aujourd'hui : l'anglais, l'allemand (Suisse) et le français (Suisse).",
          evidence: EVIDENCE.keyboard,
        },
        {
          title: 'Votre application fournit les données',
          text: (
            <>
              Un rapport nomme ses jeux de données et ses images, et votre application fournit les deux : les données en JSON, ou, en mode best-effort, depuis
              un serveur {data}, avec les droits de la personne dont votre application transmet le jeton, et chaque image par son nom et son empreinte. Dans le
              Studio, le PDF est produit dans le navigateur, et les tests du Studio dans le navigateur échouent, adresses blob: et data: mises à part, dès
              qu'une requête vise une autre adresse que celle où le Studio est servi.
            </>
          ),
          evidence: EVIDENCE.data,
        },
      ],
    },
    examples: {
      heading: "Exemples : ce qu'impriment les modèles de départ",
      intro:
        "Chaque modèle de départ est un rapport avec des données synthétiques, intégré au Studio. Ouvrez-en un, modifiez-le, et l'aperçu l'imprime à nouveau.",
      action: 'Ouvrir les modèles de départ dans le Studio',
    },
    status: {
      heading: (version) => `État : ${version}, une préversion pour développeurs`,
      released: (date) =>
        `Publiée le ${date}. Ses paquets sont sur npm, avec provenance, et la release sur GitHub contient le SBOM signé et le rapport de release de l'exécution qui les a publiés.`,
      format: "Le format des rapports est encore un brouillon : rien ne garantit qu'une version ultérieure lise un rapport écrit aujourd'hui.",
      changelog: (version) => `Ce que contient ${version}, dans le changelog (en anglais)`,
      unreleased: 'Unreleased, dans le changelog (en anglais)',
      npm: (name) => `${name} sur npm`,
    },
    licence: {
      heading: 'Source-available, pas open source',
      intro:
        "Le code source est public : le lire, le forker, l'évaluer, développer et tester avec lui, c'est gratuit, y compris en entreprise. L'exploitation en production nécessite une licence payante.",
      caption: 'Les conditions, telles que LICENSE.md les énonce',
      use: 'Usage',
      terms: 'Conditions',
      rows: {
        'Read the source and fork the repository': 'Lire le code source et forker le dépôt',
        'Evaluate, develop and test — including in companies': 'Évaluer, développer et tester — y compris en entreprise',
        'Run in production, internally or customer-facing': 'Exploiter en production, en interne ou pour des clients',
        'Redistribute inside another software product': 'Redistribuer dans un autre produit logiciel',
        'Customer data, report templates and generated documents': 'Données des clients, modèles de rapports et documents générés',
        Free: 'Gratuit',
        'Paid licence': 'Licence payante',
        'Separate commercial agreement': 'Accord commercial distinct',
        "Remain the customer's": 'Restent au client',
      },
      footnote: ({ version, date, licence, mail }) => (
        <>
          Les conditions sont dans {licence} (en anglais) : version {version}, en vigueur depuis le {date}, pas encore revue par un avocat ou une avocate. Une
          licence de production se demande à {mail}.
        </>
      ),
      upstream:
        'Les paquets formancy sur lesquels il repose restent sous Apache-2.0. Lire des données depuis Formancy Data en production nécessite en plus une licence de production Formancy Data.',
      offer: (mail) => (
        <>
          Exploiter Formancy Report en production nécessite une licence. Prix sur demande : écrivez à {mail} en indiquant ce que votre application doit
          imprimer.
        </>
      ),
    },
  },
  it: {
    meta: {
      title: 'Formancy Report: report designer per PDF e Word',
      description: 'Progettate fatture, offerte e report in editor nativi per Angular e React, stampati in PDF o scritti come file Word, sui vostri server.',
      name: 'Formancy Report',
    },
    eyebrow: (version) => `Versione ${version} · anteprima per sviluppatori`,
    h1: 'Un report designer per PDF e Word, nella vostra applicazione Angular o React',
    topics: { heading: 'Gli argomenti in dettaglio' },
    lead: "Formancy Report è un report designer che ospitate voi stessi, per i documenti che un'azienda invia e archivia: fatture, offerte, conferme d'ordine, solleciti di pagamento e report di vendita. Chi progetta un report lo impagina in un editor visuale che esiste in versione nativa per Angular e per React; la vostra applicazione fornisce i dati, e il renderer genera il PDF, sul vostro server o nel browser, oppure scrive lo stesso report come file Word. I totali sono esatti, e una fattura QR viene verificata secondo le regole di SIX, un QR code SEPA secondo quelle dell'EPC.",
    standing: (version, unreleased) => (
      <>
        La versione più recente, {version}, contiene il builder React e il builder Angular, il renderer PDF e l'esportazione in file Word, i totali esatti, i
        grafici, gli spazi per la firma, l'indirizzo nella finestra di una busta C5, la fattura QR, il QR code SEPA e la fattura elettronica in Factur-X e
        XRechnung. Nei builder un testo si scrive come una frase intera, e si stabilisce che cosa si stampa quando manca un valore. L'IA che la vostra
        applicazione fornisce loro propone le parole che mancano a una lingua o una modifica descritta a parole, e una persona le esamina prima che qualcosa
        venga applicato. Un server MCP dà a un agente di programmazione i controlli di Report. Ciò che si è aggiunto da allora al codice sorgente su GitHub è
        elencato sotto {unreleased}.
      </>
    ),
    actions: {
      studio: 'Provarlo nello Studio',
      guide: 'Leggere la guida introduttiva (in inglese)',
      source: 'Il codice sorgente su GitHub',
      request: 'Richiedere una licenza',
    },
    behaves: {
      heading: 'Come si comporta',
      cards: [
        {
          title: 'Due editor nativi, una sessione',
          text: "Il builder React e il builder Angular sono ciascuno nativo nel proprio framework e si basano su un unico modello di editor. Passando dall'uno all'altro, il report, la cronologia degli annullamenti e la selezione restano invariati. Nessuno dei due dipende dall'altro.",
          evidence: EVIDENCE.twoEditors,
        },
        {
          title: 'Rifiuta invece di troncare',
          text: 'Una parola più larga della sua colonna, una pagina di troppo, un carattere che il font non sa disegnare: il renderer dice perché si è fermato e non restituisce alcun PDF, mai uno a cui manchi qualcosa. Una stampa definitiva rifiuta dati incompleti.',
          evidence: EVIDENCE.refuses,
        },
        {
          title: "L'anteprima è il PDF",
          text: "L'anteprima dello Studio non è un'imitazione in HTML: è il PDF che il renderer ha generato, disegnato da PDF.js su carta bianca, e «Download PDF» vi consegna proprio quel file.",
          evidence: EVIDENCE.preview,
        },
        {
          title: 'I problemi prima della stampa',
          text: "Il builder verifica ogni espressione rispetto ai campi che i dati del report dichiarano, e segnala che cosa non va prima di qualsiasi stampa. Se l'anteprima non si può stampare, indica il componente che l'ha bloccata, raggiungibile con un tasto.",
          evidence: EVIDENCE.problems,
        },
        {
          title: 'Prima la tastiera',
          text: "Ogni trascinamento ha un equivalente da tastiera, ed entrambi i builder sono verificati con axe nelle tre lingue che l'editor parla oggi: inglese, tedesco (Svizzera) e francese (Svizzera). L'italiano non ancora.",
          evidence: EVIDENCE.keyboard,
        },
        {
          title: 'La vostra applicazione fornisce i dati',
          text: (
            <>
              Un report nomina i suoi set di dati e le sue immagini, e la vostra applicazione fornisce entrambi: i dati come JSON proprio o, in modalità
              best-effort, da un server {data}, con i permessi della persona di cui la vostra applicazione fornisce il token, e ogni immagine con il suo nome e
              il suo hash. Nello Studio il PDF viene prodotto nel browser, e i test dello Studio nel browser falliscono, a parte gli indirizzi blob: e data:, a
              qualsiasi richiesta verso un indirizzo diverso da quello da cui lo Studio è servito.
            </>
          ),
          evidence: EVIDENCE.data,
        },
      ],
    },
    examples: {
      heading: 'Esempi: che cosa stampano i modelli iniziali',
      intro: "Ogni modello iniziale è un report con dati sintetici, integrato nello Studio. Apritene uno, modificatelo, e l'anteprima lo stampa di nuovo.",
      action: 'Aprire i modelli iniziali nello Studio',
    },
    status: {
      heading: (version) => `Stato: ${version}, un'anteprima per sviluppatori`,
      released: (date) =>
        `Pubblicata il ${date}. I suoi pacchetti sono su npm, con provenance, e la release su GitHub contiene lo SBOM firmato e il rapporto di release dell'esecuzione che li ha pubblicati.`,
      format: 'Il formato dei report è ancora una bozza: non è garantito che una versione successiva legga un report scritto oggi.',
      changelog: (version) => `Che cosa contiene ${version}, nel changelog (in inglese)`,
      unreleased: 'Unreleased, nel changelog (in inglese)',
      npm: (name) => `${name} su npm`,
    },
    licence: {
      heading: 'Source-available, non open source',
      intro:
        "Il codice sorgente è pubblico: leggerlo, farne un fork, valutarlo, svilupparci e testarlo è gratuito, anche in un'azienda. L'uso in produzione richiede una licenza a pagamento.",
      caption: 'Le condizioni, come le stabilisce LICENSE.md',
      use: 'Uso',
      terms: 'Condizioni',
      rows: {
        'Read the source and fork the repository': 'Leggere il codice sorgente e fare un fork del repository',
        'Evaluate, develop and test — including in companies': 'Valutare, sviluppare e testare — anche in azienda',
        'Run in production, internally or customer-facing': 'Usare in produzione, internamente o per i clienti',
        'Redistribute inside another software product': "Ridistribuire all'interno di un altro prodotto software",
        'Customer data, report templates and generated documents': 'Dati dei clienti, modelli di report e documenti generati',
        Free: 'Gratuito',
        'Paid licence': 'Licenza a pagamento',
        'Separate commercial agreement': 'Accordo commerciale separato',
        "Remain the customer's": 'Restano del cliente',
      },
      footnote: ({ version, date, licence, mail }) => (
        <>
          Le condizioni sono in {licence} (in inglese): versione {version}, in vigore dal {date}, non ancora esaminata da un avvocato o da un'avvocata. Una
          licenza di produzione si richiede a {mail}.
        </>
      ),
      upstream:
        'I pacchetti formancy su cui si basa restano sotto Apache-2.0. Leggere dati da Formancy Data in produzione richiede anche una licenza di produzione di Formancy Data.',
      offer: (mail) => (
        <>
          Usare Formancy Report in produzione richiede una licenza. Prezzo su richiesta: scrivete a {mail} indicando che cosa deve stampare la vostra
          applicazione.
        </>
      ),
    },
  },
  en: {
    meta: {
      title: 'Formancy Report: PDF and Word report designer, self-hosted',
      description:
        'Design invoices, quotations and reports in native Angular and React editors, print them as PDF or write them as Word files. Exact totals, source-available.',
      name: 'Formancy Report',
    },
    eyebrow: (version) => `Version ${version} · developer preview`,
    topics: { heading: 'The topics in detail' },
    h1: 'A report designer for PDF and Word, inside your Angular or React application',
    lead: "Formancy Report is a report designer you host yourself, for the documents a business sends and keeps: invoices, quotations, order confirmations, payment reminders and sales reports. An author lays out a report in a visual editor built natively for Angular and again for React; your application hands over the data, and the renderer prints the PDF, on your server or in the browser, or writes the same report as a Word file. Totals are exact, and a QR-bill is checked against SIX's rules and an EPC QR code against the EPC's.",
    standing: (version, unreleased) => (
      <>
        The newest release, {version}, holds the React builder and the Angular builder, the PDF renderer and a writer of Word files, exact totals, charts,
        signing places, an address in a C5 envelope's window, the QR-bill, the EPC QR code and e-invoices as Factur-X and XRechnung. In the builders, a text is
        written as one sentence, and says what prints when a value is missing. The model your application gives them proposes a language's missing words or a
        change described in words, and a person reviews it before anything lands. An MCP server gives a coding agent Report's checks. Anything the source on
        GitHub has gained since is listed under {unreleased}.
      </>
    ),
    actions: { studio: 'Try it in the Studio', guide: 'Read the getting-started guide', source: 'Source code on GitHub', request: 'Request a licence' },
    behaves: {
      heading: 'How it behaves',
      cards: [
        {
          title: 'Two native editors, one session',
          text: 'The React builder and the Angular builder are each native to their framework and render one editor model. Switch from one to the other and the report, its undo history and the selection stay. Neither depends on the other.',
          evidence: EVIDENCE.twoEditors,
        },
        {
          title: 'It refuses rather than truncates',
          text: 'A word wider than its column, a page too many, a character the font cannot draw: the renderer says why it stopped and returns no PDF, never one with something missing. A final render refuses incomplete data.',
          evidence: EVIDENCE.refuses,
        },
        {
          title: 'The preview is the PDF',
          text: "The Studio's preview is no imitation in HTML: it is the PDF the renderer printed, drawn by PDF.js on white paper, and “Download PDF” hands you that same file.",
          evidence: EVIDENCE.preview,
        },
        {
          title: 'Problems before printing',
          text: "The builder checks every expression against the fields the report's data declares, and says what is wrong before anything is rendered. A preview that cannot print names the component that stopped it, one key press away.",
          evidence: EVIDENCE.problems,
        },
        {
          title: 'Keyboard first',
          text: 'Every drag has a keyboard path, and both builders are tested with axe in the three languages the editor speaks today: English, German (Switzerland) and French (Switzerland).',
          evidence: EVIDENCE.keyboard,
        },
        {
          title: 'Your application hands over the data',
          text: (
            <>
              A report names its datasets and its images, and your application hands over both: the data as JSON of its own or, best-effort, from a {data}{' '}
              server, read as the person whose token your application supplies, and each image by its name and digest. In the Studio, the PDF is printed in the
              browser, and the Studio's browser tests fail, blob: and data: addresses aside, on any request outside the address the Studio is served at.
            </>
          ),
          evidence: EVIDENCE.data,
        },
      ],
    },
    examples: {
      heading: 'Examples: what the starters print',
      intro: 'Each starter is a report with synthetic data, built into the Studio. Open one there, change it, and the preview prints it again.',
      action: 'Open the starters in the Studio',
    },
    status: {
      heading: (version) => `Status: ${version}, a developer preview`,
      released: (date) =>
        `Released on ${date}. Its packages are on npm, with provenance, and the GitHub release carries the signed SBOM and the release report of the run that published them.`,
      format: 'The report format is still a draft: a report written now is not promised to be read by a later release.',
      changelog: (version) => `What ${version} holds, in the changelog`,
      unreleased: 'Unreleased, in the changelog',
      npm: (name) => `${name} on npm`,
    },
    licence: {
      heading: 'Source-available, not open source',
      intro:
        'The source is public: reading it, forking it, and evaluating, developing and testing with it are free, in a company too. Running it in production needs a paid licence.',
      caption: 'The terms, as LICENSE.md states them',
      use: 'Use',
      terms: 'Terms',
      rows: {
        'Read the source and fork the repository': 'Read the source and fork the repository',
        'Evaluate, develop and test — including in companies': 'Evaluate, develop and test — including in companies',
        'Run in production, internally or customer-facing': 'Run in production, internally or customer-facing',
        'Redistribute inside another software product': 'Redistribute inside another software product',
        'Customer data, report templates and generated documents': 'Customer data, report templates and generated documents',
        Free: 'Free',
        'Paid licence': 'Paid licence',
        'Separate commercial agreement': 'Separate commercial agreement',
        "Remain the customer's": "Remain the customer's",
      },
      footnote: ({ version, date, licence, mail }) => (
        <>
          The terms are in {licence}: Version {version}, in force from {date}, not yet reviewed by a lawyer. A production licence is requested from {mail}.
        </>
      ),
      upstream:
        'The formancy packages it builds on stay under Apache-2.0. Reading data from Formancy Data in production needs a Formancy Data production licence as well.',
      offer: (mail) => <>Running Formancy Report in production needs a licence. Price on request: write to {mail} with what your application prints.</>,
    },
  },
}

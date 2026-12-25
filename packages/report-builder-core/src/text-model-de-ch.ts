/**
 * The editor's words about a model, in Swiss German, a message for every
 * one text-model-en.ts has (0086). Switzerland writes ss, never a sharp s,
 * and quotes with guillemets.
 */
import type { ModelCatalogue } from './text-en.js'

export const MODEL_DE_CH: ModelCatalogue = {
  'translation.label': 'Übersetzung eines Modells',
  'translation.ask': 'Ein Modell nach den fehlenden Wörtern fragen: {count}',
  'translation.stop': 'Fragen anhalten',
  'translation.heading': '{language}: die Übersetzung eines Modells, zu prüfende Wörter: {count}',
  'translation.where': 'Wo es steht',
  'translation.accepted': 'Angenommen',
  'translation.acceptOne': '«{text}» für «{source}» annehmen',
  'translation.acceptRow': 'Annehmen',
  'translation.notes': 'Hinweise zur Antwort des Modells',
  'translation.acceptAll': 'Alle annehmen',
  'translation.apply': 'Die angenommenen Wörter übernehmen: {count}',
  'translation.discard': 'Verwerfen',
  'translation.reviewAgain': 'Erneut prüfen',
  'translation.quoted': '«{text}»',
  'history.translate': 'Wörter auf {language} übersetzen: {count}',

  'translation.status.asking': 'Ein Modell wird nach den Wörtern gefragt, die {language} fehlen, und seine Antwort geprüft.',
  'translation.status.elsewhereAsking': 'Ein Modell übersetzt gerade auf {language}. Wählen Sie {language}, um es zu verfolgen oder anzuhalten.',
  'translation.status.elsewhereHeld':
    'Die Übersetzung eines Modells auf {language} wartet auf Prüfung. Wählen Sie {language}, um sie zu prüfen. Nichts wurde übernommen.',
  'translation.status.removed': '{language} wurde aus dem Bericht entfernt, mitsamt der Übersetzung eines Modells in diese Sprache. Nichts wurde übernommen.',
  'translation.status.stale':
    'Nicht übernommen: Der Bericht hat sich geändert, seit das Modell geantwortet hat. Prüfen Sie erneut, um seine Antwort am Bericht zu lesen, wie er jetzt ist.',
  'translation.status.notApplied': 'Nicht übernommen: {reason}',
  'translation.status.ready': 'Zu prüfende Wörter: {count}. Nichts wurde übernommen.',
  'translation.status.stillMissing': 'Mit allen übernommen, weiterhin fehlende Wörter: {count}.',
  'translation.status.none': 'Das Modell hat kein Wort übersetzt. Nichts wurde übernommen.',
  'translation.status.noneHeld':
    'Das Modell hat Wörter geschrieben, und keines davon lässt sich übernehmen: Jedes steht unten, mit dem Grund. Nichts wurde übernommen.',
  'translation.status.nothingAsked': 'Nichts wurde gefragt: Nach keinem Wort, das {language} fehlt, darf ein Modell gefragt werden, wie unten steht.',
  'translation.status.stopped': 'Angehalten. Nichts wurde übernommen.',
  'translation.status.unreachable': 'Nichts wurde übernommen. Das Modell war nicht erreichbar: {reason}',
  'translation.status.unreachableNoReason': 'Nichts wurde übernommen. Das Modell war nicht erreichbar.',
  'translation.status.busy': 'Nichts wurde übernommen. Das Modell beantwortet eine andere Anfrage: Schliessen Sie sie zuerst ab oder halten Sie sie an.',
  'translation.status.declined': 'Nichts wurde übernommen. Das Modell hat abgelehnt und den Grund genannt: {reason}',
  'translation.status.gaveUp': 'Nichts wurde übernommen. Versuche: {count}, und die Antwort war noch immer keine Übersetzung auf {language}.',
  'translation.status.tooLarge':
    'Nichts wurde gefragt. Die Anfrage hätte {bytes} Bytes, mehr als die {max}, die eine Anfrage haben darf: Schreiben Sie zuerst einige der Wörter.',

  'translation.refused': 'Abgelehnt, «{text}» für «{source}»: {reason}',
  'translation.dropped.notAsked': 'Nicht geschrieben, weil niemand danach gefragt hat: {list}',
  'translation.dropped.writtenMeanwhile': 'Nicht geschrieben, weil eine Person sie inzwischen geschrieben hat: {list}',
  'translation.dropped.gone': 'Nicht geschrieben, weil der Bericht sie nicht mehr druckt: {list}',
  'translation.dropped.printsNoWords': 'Nicht geschrieben, weil der Ausdruck keine Wörter mehr druckt: {list}',
  'translation.dropped.noRoom': 'Nicht geschrieben, weil {language} keinen Platz mehr für sie hat: {list}',
  'translation.forPerson': 'Von einer Person zu schreiben, weil sie im Zahlteil oder bei einer Kontonummer stehen: {list}',
  'translation.later': 'Für einen weiteren Lauf gelassen, sobald diese übernommen sind, Wörter: {count}',
  'translation.unasked': 'In diesem Lauf nicht gefragt, Wörter: {count}',
  'translation.noRoom.word': '{language} enthält so viele Wörter, wie eine Sprache darf, {max}: Weitere werden erst gefragt, wenn einige entfernt sind.',
  'translation.noRoom.expression':
    '{language} enthält so viele Ausdrücke, wie eine Sprache darf, {max}: Weitere werden erst gefragt, wenn einige entfernt sind.',
  'translation.leftEmpty': 'Vom Modell unübersetzt gelassen, Wörter: {count}',

  'translation.noModel': 'Diesem Editor wurde kein Modell gegeben, das er fragen kann.',
  'translation.ownLanguage':
    'Die eigenen Wörter des Berichts werden dort geschrieben, wo sie stehen: Wählen Sie eine andere seiner Sprachen, um ein Modell nach ihren Wörtern zu fragen.',
  'translation.lacksNothing': '{language} fehlt kein Wort.',
  'translation.waiting': 'Ein Modell übersetzt noch auf {language}: Halten Sie es an, oder warten Sie auf seine Antwort.',
  'translation.held': 'Die Übersetzung eines Modells auf {language} wartet auf Prüfung: Übernehmen oder verwerfen Sie sie zuerst.',
  'translation.notWaiting': 'Kein Modell wird gefragt.',
  'translation.nothingHeld': 'Hier wird keine Übersetzung eines Modells gehalten.',
  'translation.nothingAccepted': 'Noch nichts ist angenommen: Nehmen Sie ein Wort an, um es zu übernehmen.',
  'translation.applied': 'Auf {language} übersetzt, Wörter: {count}. Weiterhin fehlende Wörter: {missing}.',
  'translation.appliedAll': 'Auf {language} übersetzt, Wörter: {count}. Jetzt fehlt kein Wort mehr.',
  'translation.discarded': 'Die Übersetzung eines Modells auf {language} verworfen. Nichts wurde übernommen.',
  'translation.forgotten': 'Der Lauf wurde verworfen, bevor das Modell antwortete, und nichts von seiner Antwort wird gehalten.',
  'translation.forgottenRemoved': '{language} wurde entfernt, bevor das Modell antwortete, und nichts von seiner Antwort wird gehalten.',

  'relay.title': 'Diese Anfrage zu einem Modell bringen',
  'relay.turn': 'Runde {attempt} von höchstens {limit}',
  'relay.first': 'Kopieren Sie die Anfrage in einen Chat mit einem Modell, und fügen Sie dessen ganze Antwort unten ein.',
  'relay.retry': 'Diese Antwort hat nicht funktioniert. Kopieren Sie, was falsch war, in denselben Chat, und fügen Sie die neue Antwort unten ein.',
  'relay.leaves.translation':
    'Der Builder sendet die Anfrage nirgendwohin. Ausser dem, was dem Modell über das Format gesagt wird, enthält die Anfrage die Wörter, die {language} fehlen, und von einem Ausdruck darunter den Typ, den er ergibt, und die Namen, die er liest; wo jedes im Bericht steht; und die Wörter, die {language} bisher hat. Sie enthält keine Daten des Berichts, nichts von seinem Zahlteil und nichts von seiner E-Rechnung. Was Sie kopieren, landet in Ihrer Zwischenablage; fügen Sie es in einen Chat ein, geben Sie es diesem Dienst unter Ihrem eigenen Konto.',
  'relay.leaves.change':
    'Der Builder sendet die Anfrage nirgendwohin. Ausser dem, was dem Modell über das Format und die Befehle gesagt wird, die es verwenden darf, enthält die Anfrage die Änderung, die Sie beschreiben, in Ihren Worten, oder, für ein Problem, das Sie ein Modell beheben lassen, das Problem, wie der Builder es sagt, und wo es steht, wie das Feld beides zeigt; was Sie ausgewählt haben, falls etwas; den Aufbau des Berichts: seine Komponenten und Spalten mit ihren Wörtern, Ausdrücken und Bedingungen, seine Stile, Seite und Summen, und seine Felder, Parameter und Bilder mit Name und Typ, jedes Feld und jeder Parameter mit seiner Bezeichnung; und die Sprachen, in denen er geschrieben ist, und ob er einen Zahlteil oder eine E-Rechnung enthält, und welcher Art. Jedes dieser Wörter, in dem sie ein Bankkonto findet, wird durch eine Markierung ersetzt. Sie enthält keine Daten des Berichts, keinen Standardwert eines Parameters, kein Wort seiner Übersetzungen und nichts von dem, was sein Zahlteil, seine E-Rechnung oder ein QR-Code enthält. Was Sie kopieren, landet in Ihrer Zwischenablage; fügen Sie es in einen Chat ein, geben Sie es diesem Dienst unter Ihrem eigenen Konto.',
  'relay.request': 'Die Anfrage',
  'relay.copy': 'Anfrage kopieren',
  'relay.copyFollowUp': 'Kopieren, was falsch war',
  'relay.copyAll': 'Neuer Chat? Die ganze Anfrage kopieren',
  'relay.open': '{name} in einem neuen Tab öffnen',
  'relay.answer': 'Die Antwort des Modells',
  'relay.check': 'Diese Antwort prüfen',
  'relay.anyway': 'Trotzdem verwenden',
  'relay.copied': 'Kopiert. Fügen Sie es in den Chat ein.',
  'relay.copyRefused': 'Dieser Browser hat das Kopieren nicht erlaubt. Der Text ist im Feld der Anfrage markiert: Kopieren Sie ihn von dort.',
  'relay.noObject':
    'In dieser Antwort ist kein JSON-Objekt. Kopieren Sie die ganze Antwort samt Codeblock, oder verwenden Sie sie trotzdem, dann erfährt es das Modell.',
  'relay.nothingWaiting': 'Keine Anfrage wartet darauf, zu einem Modell gebracht zu werden.',
  'relay.noAnswer': 'Fügen Sie zuerst die Antwort des Modells ein.',
  'relay.checkFirst': 'Prüfen Sie diese Antwort zuerst: «Trotzdem verwenden» gilt einer Antwort ohne JSON-Objekt.',
  'relay.notThisTurn': 'Dieser Text ist nicht die wartende Anfrage: Kopieren Sie sie erneut.',
}

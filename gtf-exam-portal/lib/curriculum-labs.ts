import type {
  FlashcardDeckItem,
  GrammarNotes,
  Level,
  Workbook,
  WorkbookContentType,
  WorkbookQuestion,
} from "./types";
import { shuffleWorkbookMcqs } from "@/lib/exam/shuffle-options";
import { GRAMMAR_PILLAR_FLASHCARD_DECKS } from "@/lib/flashcard-decks-data";
import {
  A1_EXPANSION_LABS,
  A2_EXPANSION_LABS,
  B1_EXPANSION_LABS,
  B2_EXPANSION_LABS,
} from "@/lib/curriculum-expansion";
import {
  C1_CORE_LABS,
  C1_GRAMMAR_PILLARS,
  FRESH_A1_TO_B2_LABS,
} from "@/lib/content-expansion/c1-curriculum";
import {
  HOEREN_LAB_SCRIPTS,
  hoerenLabAudioUrl,
  type HoerenLabScript,
} from "@/lib/hoeren-lab-scripts";

export interface CurriculumLabMeta {
  id: string;
  level: "a1" | "a2" | "b1" | "b2" | "c1";
  index: number;
  indexLabel: string;
  title: string;
  subtitle: string;
  badge: string;
  topics: string[];
  pages: number;
  audioUrl: string;
  skill: "hoeren" | "lesen" | "schreiben" | "sprechen" | "grammar" | "allround";
  contentType: WorkbookContentType;
  module: "02-grammar" | "03-hoeren-lesen" | "04-modelltests";
  grammarNotes?: GrammarNotes;
  readingPassage?: string;
  flashcards?: FlashcardDeckItem[];
  /** Hörtext bound 1:1 to this lab ID (see lib/hoeren-lab-scripts.ts). Only for exam_hoeren labs. */
  hoerenScript?: HoerenLabScript;
  questions: WorkbookQuestion[];
}

type RawExamLabMeta = Omit<CurriculumLabMeta, "contentType" | "module" | "skill"> & {
  skill: "hoeren" | "lesen" | "allround";
};

function normalizeExamLab(raw: RawExamLabMeta): CurriculumLabMeta {
  const isAllround = raw.skill === "allround";
  const isLesen = raw.skill === "lesen";
  const contentType: WorkbookContentType = isAllround || isLesen ? "exam_lesen" : "exam_hoeren";
  const module: "03-hoeren-lesen" | "04-modelltests" = isAllround ? "04-modelltests" : "03-hoeren-lesen";
  return {
    ...raw,
    contentType,
    module,
    audioUrl: contentType === "exam_hoeren" ? raw.audioUrl : "",
    grammarNotes: undefined,
    flashcards: [],
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// LEVEL A1: 10 CORE EXAM LABS (HÖREN & LESEN)
// ─────────────────────────────────────────────────────────────────────────────
const A1_CORE_LABS_RAW: RawExamLabMeta[] = [
  {
    id: "a1-lab-01-begruessung",
    level: "a1",
    index: 1,
    indexLabel: "LAB 01 · HÖREN & SPRECHEN",
    title: "Begrüßung, Vorstellung & Herkunft",
    subtitle: "Sich vorstellen, Buchstabieren, Herkunftsland und Muttersprache angeben (Verbkonjugation: heißen, kommen, sein).",
    badge: "AUDIO + 6 TASKS",
    topics: ["Begrüßung", "Alphabet", "Herkunft", "Personalpronomen"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/a1-lab-01-begruessung.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Hörverstehen 1",
        prompt: "Wie begrüßt man jemanden formell am Vormittag in Berlin?",
        type: "mcq",
        options: [
          { id: "a", text: "Guten Morgen" },
          { id: "b", text: "Gute Nacht" },
          { id: "c", text: "Schlaf gut" },
        ],
        answer: "a",
        explanation: "'Guten Morgen' ist die formelle und standardsprachliche Begrüßung am Morgen und Vormittag.",
      },
      {
        id: "q2",
        page: 1,
        label: "Grammatik: Verb 'kommen'",
        prompt: "Ergänzen Sie das Verb: 'Ich _____ aus Indien und wohne jetzt in Berlin.'",
        type: "text",
        answer: ["komme", "Ich komme"],
        explanation: "1. Person Singular von 'kommen' lautet 'komme'.",
      },
      {
        id: "q3",
        page: 2,
        label: "Satzbau & Fragestellung",
        prompt: "Welche Frage ist grammatikalisch korrekt für die formelle Anrede?",
        type: "mcq",
        options: [
          { id: "a", text: "Wie heißen Sie?" },
          { id: "b", text: "Wie heißt du Sie?" },
          { id: "c", text: "Woher kommst Sie?" },
        ],
        answer: "a",
        explanation: "Die formelle Frage nach dem Namen lautet 'Wie heißen Sie?'.",
      },
      {
        id: "q4",
        page: 2,
        label: "Wortschatz: Sprachen",
        prompt: "In Deutschland spricht man Deutsch. Welche Sprache spricht man in Indien offiziell neben Englisch?",
        type: "text",
        answer: ["Hindi", "hindi"],
        explanation: "In Indien ist Hindi eine der offiziellen Hauptlandessprachen.",
      },
      {
        id: "q5",
        page: 3,
        label: "Hördialog Verständnis",
        prompt: "Frau Sharma buchstabiert ihren Namen: S-H-A-R-M-A. Wie viele Buchstaben hat der Name?",
        type: "mcq",
        options: [
          { id: "a", text: "5 Buchstaben" },
          { id: "b", text: "6 Buchstaben" },
          { id: "c", text: "7 Buchstaben" },
        ],
        answer: "b",
        explanation: "Der Nachname S-H-A-R-M-A besteht aus genau 6 Buchstaben.",
      },
      {
        id: "q6",
        page: 3,
        label: "Redemittel Verabschiedung",
        prompt: "Was sagt man formell beim Abschied am Telefon?",
        type: "mcq",
        options: [
          { id: "a", text: "Auf Wiederhören" },
          { id: "b", text: "Auf Wiedersehen" },
          { id: "c", text: "Bis morgen früh" },
        ],
        answer: "a",
        explanation: "Am Telefon verabschiedet man sich formell mit 'Auf Wiederhören'.",
      },
    ],
  },
  {
    id: "a1-lab-02-familie",
    level: "a1",
    index: 2,
    indexLabel: "LAB 02 · DIALOG & WORTSCHATZ",
    title: "Familie, Freunde & Beziehungen",
    subtitle: "Familienmitglieder benennen, Possessivpronomen (mein/dein), Familienstand und Alter fehlerfrei angeben.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Familie", "Possessivartikel", "Zahlen 1–100", "Familienstand"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/a1-lab-02-familie.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Possessivartikel Maskulin",
        prompt: "Ergänzen Sie: 'Das ist _____ Vater. Er ist 52 Jahre alt.' (mein)",
        type: "text",
        answer: ["mein", "Mein"],
        explanation: "Im Nominativ Maskulinum lautet der Possessivartikel 'mein Vater'.",
      },
      {
        id: "q2",
        page: 1,
        label: "Possessivartikel Feminin",
        prompt: "Welcher Satz ist grammatikalisch korrekt?",
        type: "mcq",
        options: [
          { id: "a", text: "Das ist meine Schwester." },
          { id: "b", text: "Das ist mein Schwester." },
          { id: "c", text: "Das ist meiner Schwester." },
        ],
        answer: "a",
        explanation: "Femininum Nominativ verlangt die Endung -e: 'meine Schwester'.",
      },
      {
        id: "q3",
        page: 2,
        label: "Zahlenverständnis",
        prompt: "Wie schreibt man die Zahl 45 auf Deutsch als Wort?",
        type: "text",
        answer: ["fünfundvierzig", "Fünfundvierzig"],
        explanation: "Auf Deutsch werden Einer vor den Zehnern genannt: 'fünfundvierzig'.",
      },
      {
        id: "q4",
        page: 2,
        label: "Familienstand",
        prompt: "Herr Müller hat eine Ehefrau. Welcher Familienstand trifft zu?",
        type: "mcq",
        options: [
          { id: "a", text: "verheiratet" },
          { id: "b", text: "ledig" },
          { id: "c", text: "geschieden" },
        ],
        answer: "a",
        explanation: "Wer eine Ehefrau oder einen Ehemann hat, ist 'verheiratet'.",
      },
      {
        id: "q5",
        page: 3,
        label: "Verwandtschaftsbeziehungen",
        prompt: "Der Sohn meiner Schwester ist mein _____.",
        type: "mcq",
        options: [
          { id: "a", text: "Neffe" },
          { id: "b", text: "Onkel" },
          { id: "c", text: "Cousin" },
        ],
        answer: "a",
        explanation: "Der Sohn der Schwester oder des Bruders ist der 'Neffe'.",
      },
      {
        id: "q6",
        page: 3,
        label: "Frage nach dem Alter",
        prompt: "Wie lautet die korrekte Frage nach dem Alter?",
        type: "text",
        answer: ["Wie alt bist du?", "Wie alt sind Sie?", "Wie alt bist du", "Wie alt sind Sie"],
        explanation: "Die Frage nach dem Alter lautet 'Wie alt bist du?' (informell) oder 'Wie alt sind Sie?' (formell).",
      },
    ],
  },
  {
    id: "a1-lab-03-einkaufen",
    level: "a1",
    index: 3,
    indexLabel: "LAB 03 · ALLTAG & PREISE",
    title: "Einkaufen, Lebensmittel & Preise",
    subtitle: "Im Berliner Supermarkt einkaufen, Preise in Euro erfragen, Mengenangaben und unbestimmte Artikel im Akkusativ.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Supermarkt", "Preise & Euro", "Akkusativ", "Mengen"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/a1-lab-03-einkaufen.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Preise verstehen",
        prompt: "Der Käse kostet 3,85 €. Wie spricht man das korrekt aus?",
        type: "mcq",
        options: [
          { id: "a", text: "Drei Euro fünfundachtzig" },
          { id: "b", text: "Drei Komma fünfundachtzig Euro Cent" },
          { id: "c", text: "Achtundfünfzig Euro drei" },
        ],
        answer: "a",
        explanation: "Preise werden üblicherweise mit 'Drei Euro fünfundachtzig' gesprochen.",
      },
      {
        id: "q2",
        page: 1,
        label: "Akkusativ Maskulin",
        prompt: "Ergänzen Sie den unbestimmten Artikel: 'Ich kaufe _____ Apfel.' (der Apfel)",
        type: "text",
        answer: ["einen", "Einen"],
        explanation: "Maskulinum im Akkusativ wird zu 'einen Apfel'.",
      },
      {
        id: "q3",
        page: 2,
        label: "Höfliche Bitte",
        prompt: "Welche Wendung ist im Supermarkt an der Kasse am höflichsten?",
        type: "mcq",
        options: [
          { id: "a", text: "Ich möchte bitte bezahlen." },
          { id: "b", text: "Geld nehmen jetzt!" },
          { id: "c", text: "Du musst mein Geld nehmen." },
        ],
        answer: "a",
        explanation: "'Ich möchte bitte bezahlen' ist die höfliche Standardformulierung.",
      },
      {
        id: "q4",
        page: 2,
        label: "Mengenangaben",
        prompt: "Ein Pfund Kaffee entspricht in Deutschland wie vielen Gramm?",
        type: "text",
        answer: ["500", "500 Gramm", "500g"],
        explanation: "1 Pfund entspricht in Deutschland genau 500 Gramm.",
      },
      {
        id: "q5",
        page: 3,
        label: "Negation: kein / nicht",
        prompt: "Ergänzen Sie: 'Wir haben _____ Brot mehr.' (das Brot)",
        type: "text",
        answer: ["kein", "Kein"],
        explanation: "Nomen mit unbestimmtem/Nullartikel werden mit 'kein' negiert (Neutrum: kein Brot).",
      },
      {
        id: "q6",
        page: 3,
        label: "Zahlungsmittel",
        prompt: "Die Verkäuferin fragt: 'Zahlen Sie bar oder mit _____?'",
        type: "mcq",
        options: [
          { id: "a", text: "Karte" },
          { id: "b", text: "Brief" },
          { id: "c", text: "Ausweis" },
        ],
        answer: "a",
        explanation: "Die Standardfrage lautet 'Zahlen Sie bar oder mit Karte?'.",
      },
    ],
  },
  {
    id: "a1-lab-04-wohnen",
    level: "a1",
    index: 4,
    indexLabel: "LAB 04 · WOHNEN & MÖBEL",
    title: "Wohnen, Wohnungssuche & Möbel",
    subtitle: "Zimmer und Möbel in Berlin beschreiben, Wohnungsanzeigen verstehen, Adjektive (groß, hell, ruhig, möbliert).",
    badge: "AUDIO + 6 TASKS",
    topics: ["Wohnung Berlin", "Möbel", "Adjektive", "Zimmer"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Wohnungsanzeige lesen",
        prompt: "Eine Anzeige lautet: '2-Zimmer-Wohnung in Berlin-Mitte, 65 m², Balkon, 850 € Kaltmiete'. Was bedeutet 'Kaltmiete'?",
        type: "mcq",
        options: [
          { id: "a", text: "Miete ohne Heizungs- und Nebenkosten" },
          { id: "b", text: "Miete inklusive aller Nebenkosten" },
          { id: "c", text: "Wohnung ohne Fenster" },
        ],
        answer: "a",
        explanation: "Die Kaltmiete ist der Mietpreis für die reine Raumnutzung ohne Heizung und Betriebskosten.",
      },
      {
        id: "q2",
        page: 1,
        label: "Möbel Vokabular",
        prompt: "Auf welchem Möbelstück schläft man?",
        type: "text",
        answer: ["Bett", "das Bett", "im Bett"],
        explanation: "Man schläft im 'Bett' (das Bett).",
      },
      {
        id: "q3",
        page: 2,
        label: "Gegenteile Adjektive",
        prompt: "Was ist das Gegenteil von 'teuer'?",
        type: "text",
        answer: ["billig", "günstig", "preiswert"],
        explanation: "Das Gegenteil von teuer ist 'billig' oder 'günstig'.",
      },
      {
        id: "q4",
        page: 2,
        label: "Zimmerbezeichnungen",
        prompt: "Wo kocht man in einer Wohnung?",
        type: "mcq",
        options: [
          { id: "a", text: "In der Küche" },
          { id: "b", text: "Im Schlafzimmer" },
          { id: "c", text: "Im Badezimmer" },
        ],
        answer: "a",
        explanation: "Gekocht wird in der Küche.",
      },
      {
        id: "q5",
        page: 3,
        label: "Grammatik: Lokale Präposition",
        prompt: "Der Tisch steht _____ dem Wohnzimmer. (in + das = ins / in + dem = im)",
        type: "text",
        answer: ["im", "in dem"],
        explanation: "Dativ Maskulinum/Neutrum bei Ortsangabe: in + dem = 'im Wohnzimmer'.",
      },
      {
        id: "q6",
        page: 3,
        label: "Wohnungsadjektiv",
        prompt: "Eine Wohnung mit vielen Fenstern und viel Sonnenlicht nennt man _____.",
        type: "mcq",
        options: [
          { id: "a", text: "hell" },
          { id: "b", text: "dunkel" },
          { id: "c", text: "schmal" },
        ],
        answer: "a",
        explanation: "Viel Licht bedeutet 'hell'.",
      },
    ],
  },
  {
    id: "a1-lab-05-tagesablauf",
    level: "a1",
    index: 5,
    indexLabel: "LAB 05 · ZEIT & ROUTINE",
    title: "Tagesablauf, Uhrzeit & Wochentage",
    subtitle: "Uhrzeiten offiziell und inoffiziell angeben, trennbare Verben (aufstehen, anrufen, ankommen) im Satzbau.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Tagesablauf", "Uhrzeit", "Trennbare Verben", "Routine"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/a1-lab-05-tagesablauf.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Uhrzeit inoffiziell",
        prompt: "Wie sagt man umgangssprachlich zu 07:45 Uhr?",
        type: "mcq",
        options: [
          { id: "a", text: "Viertel vor acht" },
          { id: "b", text: "Viertel nach sieben" },
          { id: "c", text: "Halb acht" },
        ],
        answer: "a",
        explanation: "07:45 Uhr heißt inoffiziell 'Viertel vor acht'.",
      },
      {
        id: "q2",
        page: 1,
        label: "Trennbare Verben",
        prompt: "Ergänzen Sie das Verb 'aufstehen': 'Ich _____ jeden Morgen um 6 Uhr _____.'",
        type: "text",
        answer: ["stehe auf", "stehe ... auf"],
        explanation: "Konjugiertes Verb auf Position 2 ('stehe'), Vorsilbe am Satzende ('auf').",
      },
      {
        id: "q3",
        page: 2,
        label: "Temporale Präposition",
        prompt: "Welche Präposition steht vor Wochentagen? (Montag, Dienstag)",
        type: "mcq",
        options: [
          { id: "a", text: "am" },
          { id: "b", text: "um" },
          { id: "c", text: "im" },
        ],
        answer: "a",
        explanation: "Vor Wochentagen und Tageszeiten steht 'am' (am Montag, am Morgen).",
      },
      {
        id: "q4",
        page: 2,
        label: "Temporale Präposition für Uhrzeiten",
        prompt: "Welche Präposition steht vor Uhrzeiten? (z.B. 14:00 Uhr)",
        type: "text",
        answer: ["um", "Um"],
        explanation: "Uhrzeiten werden immer mit 'um' eingeleitet (um 14 Uhr).",
      },
      {
        id: "q5",
        page: 3,
        label: "Wochentagsfolge",
        prompt: "Welcher Tag kommt direkt nach dem Mittwoch?",
        type: "text",
        answer: ["Donnerstag", "donnerstag"],
        explanation: "Auf Mittwoch folgt der Donnerstag.",
      },
      {
        id: "q6",
        page: 3,
        label: "Satzstellung mit Zeitangabe",
        prompt: "Welcher Satz hat die richtige Verb-Zweit-Stellung?",
        type: "mcq",
        options: [
          { id: "a", text: "Um 8 Uhr beginnt mein Deutschkurs." },
          { id: "b", text: "Um 8 Uhr mein Deutschkurs beginnt." },
          { id: "c", text: "Beginnt um 8 Uhr mein Deutschkurs." },
        ],
        answer: "a",
        explanation: "Im Hauptsatz steht das konjugierte Verb ('beginnt') immer an Position 2.",
      },
    ],
  },
  {
    id: "a1-lab-06-freizeit",
    level: "a1",
    index: 6,
    indexLabel: "LAB 06 · HOBBYS & SPORT",
    title: "Freizeit, Hobbys & Verabredungen",
    subtitle: "Freizeitaktivitäten und Sport, Vorlieben ausdrücken mit 'gern / nicht gern', Modalverb 'können'.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Hobbys", "Modalverb können", "Vorlieben", "Sport"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Modalverb 'können'",
        prompt: "Ergänzen Sie: 'Er _____ sehr gut Deutsch sprechen.'",
        type: "text",
        answer: ["kann", "Kann"],
        explanation: "3. Person Singular von 'können' heißt 'er kann'.",
      },
      {
        id: "q2",
        page: 1,
        label: "Vorlieben ausdrücken",
        prompt: "Welche Aussage drückt aus, dass man Musik liebt?",
        type: "mcq",
        options: [
          { id: "a", text: "Ich höre sehr gern Musik." },
          { id: "b", text: "Ich höre kein Musik." },
          { id: "c", text: "Musik ist verboten." },
        ],
        answer: "a",
        explanation: "'Gern' drückt Vorlieben bei Tätigkeiten aus.",
      },
      {
        id: "q3",
        page: 2,
        label: "Sportarten",
        prompt: "Welches Verb passt zu 'Fußball'?",
        type: "text",
        answer: ["spielen", "Fußball spielen"],
        explanation: "Man sagt 'Fußball spielen'.",
      },
      {
        id: "q4",
        page: 2,
        label: "Verabredung treffen",
        prompt: "Wie schlägt man ein Treffen vor?",
        type: "mcq",
        options: [
          { id: "a", text: "Hast du am Samstag Zeit?" },
          { id: "b", text: "Du musst jetzt kommen!" },
          { id: "c", text: "Samstag ist geschlossen." },
        ],
        answer: "a",
        explanation: "'Hast du am Samstag Zeit?' ist die natürliche Einladung zur Verabredung.",
      },
      {
        id: "q5",
        page: 3,
        label: "Wochenende Vokabular",
        prompt: "Aus welchen zwei Tagen besteht das Wochenende in Deutschland?",
        type: "text",
        answer: ["Samstag und Sonntag", "Samstag, Sonntag", "Samstag und sonntag"],
        explanation: "Das Wochenende umfasst Samstag und Sonntag.",
      },
      {
        id: "q6",
        page: 3,
        label: "Modalverb Satzklammer",
        prompt: "Wo steht der Infinitiv bei einem Satz mit Modalverb?",
        type: "mcq",
        options: [
          { id: "a", text: "Ganz am Ende des Satzes." },
          { id: "b", text: "Direkt nach dem Modalverb." },
          { id: "c", text: "Ganz am Anfang." },
        ],
        answer: "a",
        explanation: "Das Modalverb steht auf Position 2, der Vollverb-Infinitiv bildet die Satzklammer am Satzende.",
      },
    ],
  },
  {
    id: "a1-lab-07-restaurant",
    level: "a1",
    index: 7,
    indexLabel: "LAB 07 · GASTRONOMIE",
    title: "Im Restaurant, Speisen & Getränke",
    subtitle: "Speisekarten lesen, höflich bestellen ('Ich möchte / Ich hätte gern'), die Rechnung verlangen.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Restaurant", "Bestellung", "Speisekarte", "Höflichkeit"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/a1-lab-07-restaurant.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Bestellung aufgeben",
        prompt: "Ergänzen Sie die höfliche Bestellung: 'Ich _____ gern ein Mineralwasser ohne Kohlensäure.'",
        type: "text",
        answer: ["hätte", "möchte", "trinke"],
        explanation: "'Ich hätte gern' oder 'Ich möchte' sind die Höflichkeitsstandards im Restaurant.",
      },
      {
        id: "q2",
        page: 1,
        label: "Speisekarte verstehen",
        prompt: "Was bedeutet 'Vegetarisch' auf der Speisekarte?",
        type: "mcq",
        options: [
          { id: "a", text: "Gerichte ohne Fleisch und Fisch" },
          { id: "b", text: "Gerichte nur mit Schweinefleisch" },
          { id: "c", text: "Besonders scharfe Gerichte" },
        ],
        answer: "a",
        explanation: "Vegetarisch bedeutet pflanzliche Ernährung ohne Fleisch und Fisch.",
      },
      {
        id: "q3",
        page: 2,
        label: "Rechnung anfordern",
        prompt: "Wie bittet man den Kellner um die Rechnung?",
        type: "text",
        answer: ["Zahlen, bitte!", "Die Rechnung, bitte!", "Wir möchten bitte zahlen", "Zahlen bitte"],
        explanation: "'Zahlen, bitte!' oder 'Die Rechnung, bitte!' sind geläufig.",
      },
      {
        id: "q4",
        page: 2,
        label: "Zahlungsart",
        prompt: "Wenn zwei Personen getrennt zahlen wollen, sagen sie zum Kellner: 'Wir möchten bitte _____ zahlen.'",
        type: "mcq",
        options: [
          { id: "a", text: "getrennt" },
          { id: "b", text: "zusammen" },
          { id: "c", text: "später" },
        ],
        answer: "a",
        explanation: "'Getrennt zahlen' bedeutet, jeder zahlt seinen eigenen Verzehr.",
      },
      {
        id: "q5",
        page: 3,
        label: "Geschmacksäußerung",
        prompt: "Wie sagt man auf Deutsch, dass das Essen hervorragend geschmeckt hat?",
        type: "mcq",
        options: [
          { id: "a", text: "Es hat sehr gut geschmeckt!" },
          { id: "b", text: "Das Essen war teuer." },
          { id: "c", text: "Ich bin noch hungrig." },
        ],
        answer: "a",
        explanation: "'Es hat sehr gut geschmeckt!' ist das klassische Lob an die Küche.",
      },
      {
        id: "q6",
        page: 3,
        label: "Trinkgeldkultur",
        prompt: "Die Rechnung beträgt 18,20 €. Sie geben 20 € und sagen: 'Stimmt so!'. Wie viel Trinkgeld geben Sie?",
        type: "text",
        answer: ["1,80 €", "1,80 Euro", "1.80", "1,80"],
        explanation: "20,00 € - 18,20 € = 1,80 € Trinkgeld.",
      },
    ],
  },
  {
    id: "a1-lab-08-beruf-alltag",
    level: "a1",
    index: 8,
    indexLabel: "LAB 08 · BERUFE & ARBEIT",
    title: "Berufe, Arbeitsplatz & Tätigkeiten",
    subtitle: "Berufsbezeichnungen (männlich/weiblich), Arbeitsorte und tägliche Tätigkeiten in Berlin beschreiben.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Berufe", "Arbeitsplatz", "Endung -in", "Tätigkeiten"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Weibliche Berufsform",
        prompt: "Der männliche Beruf lautet 'Arzt'. Wie lautet die weibliche Berufsbezeichnung?",
        type: "text",
        answer: ["Ärztin", "die Ärztin", "ärztin"],
        explanation: "Die weibliche Form wird mit Umlaut und -in gebildet: die Ärztin.",
      },
      {
        id: "q2",
        page: 1,
        label: "Arbeitsort zuordnen",
        prompt: "Wo arbeitet ein Krankenpfleger?",
        type: "mcq",
        options: [
          { id: "a", text: "Im Krankenhaus" },
          { id: "b", text: "Auf der Baustelle" },
          { id: "c", text: "In der Bäckerei" },
        ],
        answer: "a",
        explanation: "Krankenpfleger arbeiten in Krankenhäusern und Pflegeeinrichtungen.",
      },
      {
        id: "q3",
        page: 2,
        label: "Berufsfrage",
        prompt: "Wie lautet die Standardfrage nach dem Beruf?",
        type: "mcq",
        options: [
          { id: "a", text: "Was sind Sie von Beruf?" },
          { id: "b", text: "Was machen deine Hobbys?" },
          { id: "c", text: "Woher hast du Geld?" },
        ],
        answer: "a",
        explanation: "'Was sind Sie von Beruf?' oder 'Was machen Sie beruflich?' fragt nach der Profession.",
      },
      {
        id: "q4",
        page: 2,
        label: "IT Berufsfeld",
        prompt: "Ein Softwareentwickler arbeitet meistens am _____.",
        type: "text",
        answer: ["Computer", "Laptop", "PC"],
        explanation: "Softwareentwickler arbeiten am Computer / Laptop.",
      },
      {
        id: "q5",
        page: 3,
        label: "Arbeitszeiten",
        prompt: "Wer 40 Stunden pro Woche arbeitet, arbeitet in _____.",
        type: "mcq",
        options: [
          { id: "a", text: "Vollzeit" },
          { id: "b", text: "Teilzeit" },
          { id: "c", text: "Pause" },
        ],
        answer: "a",
        explanation: "Eine typische 40-Stunden-Woche ist eine Vollzeitstelle.",
      },
      {
        id: "q6",
        page: 3,
        label: "Berufliche Tätigkeit",
        prompt: "Ein Lehrer _____ Schülern an einer Schule.",
        type: "mcq",
        options: [
          { id: "a", text: "unterrichtet" },
          { id: "b", text: "operiert" },
          { id: "c", text: "repariert" },
        ],
        answer: "a",
        explanation: "Lehrer unterrichten Schüler.",
      },
    ],
  },
  {
    id: "a1-lab-09-gesundheit",
    level: "a1",
    index: 9,
    indexLabel: "LAB 09 · GESUNDHEIT & PRAXIS",
    title: "Körper, Gesundheit & Beim Arzt",
    subtitle: "Körperteile benennen, Schmerzen beschreiben, Modalverb 'müssen', Termine in der Arztpraxis vereinbaren.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Körper", "Gesundheit", "Arzttermin", "Modalverb müssen"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/a1-lab-09-gesundheit.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Schmerzen beschreiben",
        prompt: "Ergänzen Sie: 'Mein Kopf tut weh. Ich habe starke _____.'",
        type: "text",
        answer: ["Kopfschmerzen", "kopfschmerzen"],
        explanation: "Kopf + Schmerzen = Kopfschmerzen.",
      },
      {
        id: "q2",
        page: 1,
        label: "Arzttermin anfragen",
        prompt: "Was sagt man am Telefon in der Arztpraxis?",
        type: "mcq",
        options: [
          { id: "a", text: "Guten Tag, ich möchte einen Termin vereinbaren." },
          { id: "b", text: "Hallo, ich will sofort operiert werden." },
          { id: "c", text: "Guten Tag, geben Sie mir Geld." },
        ],
        answer: "a",
        explanation: "'Ich möchte einen Termin vereinbaren' ist die korrekte Höflichkeitsformel.",
      },
      {
        id: "q3",
        page: 2,
        label: "Modalverb 'müssen'",
        prompt: "Der Arzt sagt: 'Sie sind krank. Sie _____ drei Tage im Bett bleiben.'",
        type: "text",
        answer: ["müssen", "Müssen"],
        explanation: "Formelle Anrede 'Sie' verlangt 'müssen'.",
      },
      {
        id: "q4",
        page: 2,
        label: "Krankenkassenkarte",
        prompt: "Was muss man in Deutschland bei jedem Arztbesuch vorlegen?",
        type: "mcq",
        options: [
          { id: "a", text: "Die elektronische Gesundheitskarte (Krankenkassenkarte)" },
          { id: "b", text: "Den Führerschein" },
          { id: "c", text: "Das Schulzeugnis" },
        ],
        answer: "a",
        explanation: "In Deutschland legt man die Krankenversicherungskarte (z.B. TK / AOK) vor.",
      },
      {
        id: "q5",
        page: 3,
        label: "Rezept einlösen",
        prompt: "Wo holt man verschriebene Medikamente ab?",
        type: "text",
        answer: ["Apotheke", "In der Apotheke", "in der Apotheke"],
        explanation: "Medikamente werden in der Apotheke abgeholt.",
      },
      {
        id: "q6",
        page: 3,
        label: "Körperteil Vokabel",
        prompt: "Welcher Artikel gehört zu 'Auge'?",
        type: "mcq",
        options: [
          { id: "a", text: "das Auge" },
          { id: "b", text: "der Auge" },
          { id: "c", text: "die Auge" },
        ],
        answer: "a",
        explanation: "Auge ist sächlich: 'das Auge' (Plural: die Augen).",
      },
    ],
  },
  {
    id: "a1-lab-10-stadt-orientierung",
    level: "a1",
    index: 10,
    indexLabel: "LAB 10 · BERLIN & MOBILITÄT",
    title: "In der Stadt, Verkehr & Orientierung",
    subtitle: "Öffentliche Verkehrsmittel in Berlin (BVG, S-Bahn, U-Bahn), nach dem Weg fragen, Präpositionen mit Dativ.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Berlin", "BVG & U-Bahn", "Wegbeschreibung", "Dativ"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/a1-lab-10-stadt-orientierung.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Nach dem Weg fragen",
        prompt: "Entschuldigung, wie komme ich _____ Bahnhof?",
        type: "text",
        answer: ["zum", "zu dem"],
        explanation: "Präposition 'zu' + Dativ Maskulinum ('dem') verschmilzt zu 'zum Bahnhof'.",
      },
      {
        id: "q2",
        page: 1,
        label: "Berliner Nahverkehr",
        prompt: "Wofür steht das Kürzel 'U-Bahn' in Berlin?",
        type: "mcq",
        options: [
          { id: "a", text: "Untergrundbahn" },
          { id: "b", text: "Universitätsbahn" },
          { id: "c", text: "Überlandbahn" },
        ],
        answer: "a",
        explanation: "U-Bahn steht für Untergrundbahn.",
      },
      {
        id: "q3",
        page: 2,
        label: "Richtungsangaben",
        prompt: "Was bedeutet 'geradeaus'?",
        type: "mcq",
        options: [
          { id: "a", text: "Nicht nach links oder rechts abbiegen" },
          { id: "b", text: "Sofort anhalten" },
          { id: "c", text: "Umkehren und zurückgehen" },
        ],
        answer: "a",
        explanation: "'Geradeaus' bedeutet, in gerader Richtung weiterzugehen.",
      },
      {
        id: "q4",
        page: 2,
        label: "Ticketkauf",
        prompt: "Vor der Fahrt mit der Berliner S-Bahn muss man eine Papierfahrkarte oft noch am Automaten _____.",
        type: "text",
        answer: ["entwerten", "stempeln"],
        explanation: "Papiertickets müssen vor Fahrtantritt 'entwertet' (abgestempelt) werden.",
      },
      {
        id: "q5",
        page: 3,
        label: "Verkehrsmittel mit 'mit'",
        prompt: "Ich fahre jeden Tag mit _____ Bus zur Sprachschule. (der Bus)",
        type: "text",
        answer: ["dem", "einem"],
        explanation: "Die Präposition 'mit' verlangt immer den Dativ (mit dem Bus).",
      },
      {
        id: "q6",
        page: 3,
        label: "Berliner Sehenswürdigkeit",
        prompt: "Welches weltberühmte Tor steht im Zentrum von Berlin?",
        type: "mcq",
        options: [
          { id: "a", text: "Brandenburger Tor" },
          { id: "b", text: "Kölner Tor" },
          { id: "c", text: "Münchner Tor" },
        ],
        answer: "a",
        explanation: "Das Brandenburger Tor ist das Wahrzeichen Berlins.",
      },
    ],
  },
  {
    id: "a1-lab-11-baecker-supermarkt",
    level: "a1",
    index: 11,
    indexLabel: "LAB 11 · ALLTAG & PREISE",
    title: "A1 Alltag — Beim Bäcker und im Supermarkt (Zahlen, Preise & Höflichkeitsformen)",
    subtitle: "Realistischer Einkaufsdialog in Berlin, Zahlen & Preise in Euro, höfliche Bestellungen (möchten / hätten gern) + 6 Prüfungsaufgaben & Kernwortschatz.",
    badge: "DAILY LAB #1 · 6 TASKS",
    topics: ["Beim Bäcker", "Im Supermarkt", "Zahlen & Preise", "Höflichkeitsformen"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    readingPassage:
      "SZENE 1 · MORGENS IN DER BERLINER BÄCKEREI „KORN & KRUSTE“\n\n" +
      "Verkäufer (Herr Bergmann): Guten Morgen! Was darf es heute sein?\n" +
      "Kundin (Anja): Guten Morgen! Ich hätte gern zwei Vollkornbrötchen, eine Brezel und ein kleines Bauernbrot, bitte.\n" +
      "Verkäufer: Sehr gern. Zwei Vollkornbrötchen kosten zusammen 1,50 Euro, die Brezel 1,20 Euro und das kleine Bauernbrot 3,40 Euro. Darf es sonst noch etwas sein?\n" +
      "Anja: Nein, danke, das ist alles. Wie viel macht das zusammen?\n" +
      "Verkäufer: Das macht zusammen genau 6,10 Euro. Zahlen Sie bar oder mit Karte?\n" +
      "Anja: Ich zahle heute bar. Hier sind 10,00 Euro.\n" +
      "Verkäufer: Vielen Dank. Sie bekommen 3,90 Euro zurück. Möchten Sie den Kassenbon?\n" +
      "Anja: Ja, bitte. Vielen Dank und einen schönen Tag noch!\n" +
      "Verkäufer: Danke, gleichfalls! Auf Wiedersehen!\n\n" +
      "────────────────────────────────────────────────────────\n" +
      "SZENE 2 · IM SUPERMARKT (SONDERANGEBOTE & KASSE)\n\n" +
      "Wochenangebote bei „FrischMarkt Berlin“ (Montag bis Samstag, 07:00–21:00 Uhr):\n" +
      "• Rote Äpfel (1 kg): 2,49 € (statt 3,20 €)\n" +
      "• Bio-Vollmilch (1 Liter): 1,15 €\n" +
      "• Gouda-Käse in Scheiben (250 g): 2,90 €\n" +
      "• Mineralwasser (1,5 Liter): 0,69 € + 0,25 € Pfand\n\n" +
      "Anja fragt einen Mitarbeiter: „Entschuldigung, wo finde ich bitte die frische Milch?“\n" +
      "Mitarbeiter: „Gehen Sie geradeaus bis zum Kühlregal ganz hinten links.“\n" +
      "An der Kasse fragt die Kassiererin: „Brauchen Sie eine Tüte?“ — Anja antwortet: „Nein, danke, ich habe meine eigene Tasche dabei.“\n\n" +
      "────────────────────────────────────────────────────────\n" +
      "WICHTIGER WORTSCHATZ & HÖFLICHKEITSFORMEN (KEY VOCABULARY)\n\n" +
      "1. die Bäckerei (Pl. -en) — bakery (बेकर / ब्रेड की दुकान)\n" +
      "2. das Vollkornbrötchen (Pl. -) — wholegrain bread roll (साबुत अनाज का ब्रेड रोल)\n" +
      "3. die Brezel (Pl. -n) — pretzel (ब्रेट्ज़ेल)\n" +
      "4. das Wechselgeld (Sg.) — change money (बचे हुए छुट्टे पैसे)\n" +
      "5. der Kassenbon / die Quittung — payment receipt (बिल की रसीद)\n" +
      "6. das Sonderangebot (Pl. -e) — special discount offer (विशेष छूट ऑफर)\n" +
      "7. das Pfand (Sg.) — bottle deposit, 0,25 € for plastic bottles (बोतल रिफंडेबल डिपॉज़िट)\n" +
      "8. bar bezahlen / mit Karte zahlen — to pay in cash / by card (नकद / कार्ड से भुगतान)\n" +
      "9. Ich hätte gern ... / Ich möchte bitte ... — I would like ... (Polite A1 ordering)\n" +
      "10. Was darf es sein? / Darf es sonst noch etwas sein? — What may I get you? Anything else?\n" +
      "11. Das macht zusammen ... Euro. — That comes to ... euros in total.\n" +
      "12. Stimmt so! — Keep the change! (बाकी पैसे आप रख लीजिए!)\n" +
      "13. Entschuldigung, wo finde ich ...? — Excuse me, where can I find ...?\n" +
      "14. Einen schönen Tag noch! — Danke, gleichfalls! — Have a nice day! — Thanks, you too!",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Aufgabe 1 · Dialogverständnis & Preise",
        prompt: "Wie viel muss Anja in der Bäckerei „Korn & Kruste“ insgesamt bezahlen?",
        type: "mcq",
        options: [
          { id: "a", text: "5,35 Euro" },
          { id: "b", text: "6,10 Euro" },
          { id: "c", text: "3,90 Euro" },
          { id: "d", text: "10,00 Euro" },
        ],
        answer: "b",
        explanation:
          "Rechnung im Dialog: 1,50 € (2 Vollkornbrötchen) + 1,20 € (1 Brezel) + 3,40 € (1 Bauernbrot) = 6,10 €. | English: The total is 6.10 euros; 3.90 euros is the change she receives back from 10 euros. | Hinglish: Kul bill 6,10 Euro banta hai (1,50 + 1,20 + 3,40). 3,90 Euro wapas milne wala Wechselgeld hai.",
      },
      {
        id: "q2",
        page: 1,
        label: "Aufgabe 2 · Höflichkeitsform beim Bestellen",
        prompt: "Welche Formulierung ist in einer deutschen Bäckerei höflich und grammatikalisch korrekt?",
        type: "mcq",
        options: [
          { id: "a", text: "Gib mir sofort zwei Brötchen!" },
          { id: "b", text: "Ich hätte gern zwei Vollkornbrötchen und eine Brezel, bitte." },
          { id: "c", text: "Ich habe zwei Brötchen wollen." },
          { id: "d", text: "Du gibst mir eine Brezel." },
        ],
        answer: "b",
        explanation:
          "„Ich hätte gern …“ (Konjunktiv II) oder „Ich möchte bitte …“ sind die wichtigsten A1-Höflichkeitsformen beim Einkaufen. | English: 'Ich hätte gern ...' is the standard polite way to order in German shops. | Hinglish: Germany mein bakery ya café mein hamesha 'Ich hätte gern ...' ya 'Ich möchte bitte ...' bolna chahiye.",
      },
      {
        id: "q3",
        page: 2,
        label: "Aufgabe 3 · Lückentext Höflichkeitsform",
        prompt: "Ergänzen Sie das fehlende Wort in Anjas Bestellung: „Ich _____ gern zwei Vollkornbrötchen, bitte.“ (Konjunktiv II von haben)",
        type: "text",
        answer: ["hätte", "haette"],
        explanation:
          "Die höfliche Bestellform lautet „Ich hätte gern …“ (1. Person Singular Konjunktiv II von ‚haben‘). | English: 'Ich hätte gern' literally means 'I would like to have'. | Hinglish: Polite request ke liye 'haben' ka Konjunktiv II form 'hätte' use hota hai.",
      },
      {
        id: "q4",
        page: 2,
        label: "Aufgabe 4 · Supermarkt-Angebote & Pfand",
        prompt: "Wie viel bezahlt man im „FrischMarkt Berlin“ an der Kasse für eine Flasche Mineralwasser inklusive Pfand?",
        type: "mcq",
        options: [
          { id: "a", text: "0,69 Euro" },
          { id: "b", text: "0,94 Euro" },
          { id: "c", text: "1,15 Euro" },
          { id: "d", text: "0,25 Euro" },
        ],
        answer: "b",
        explanation:
          "Mineralwasser kostet 0,69 € plus 0,25 € Pfand = 0,94 €. Das Pfand bekommt man bei der Rückgabe der leeren Flasche am Pfandautomaten zurück. | English: 0.69 € + 0.25 € bottle deposit (Pfand) = 0.94 € at checkout. | Hinglish: Germany mein plastic bottle par 0,25 € Pfand lagta hai (0,69 + 0,25 = 0,94 €), jo empty bottle return karne par wapas milta hai.",
      },
      {
        id: "q5",
        page: 3,
        label: "Aufgabe 5 · Lückentext an der Kasse",
        prompt: "Ergänzen Sie das passende Wort im Satz des Verkäufers: „Zahlen Sie bar oder mit _____?“",
        type: "text",
        answer: ["Karte", "der Karte", "EC-Karte", "Kreditkarte"],
        explanation:
          "Die Standardfrage an deutschen Kassen lautet: „Zahlen Sie bar oder mit Karte?“ | English: 'bar oder mit Karte' means 'in cash or by card'. | Hinglish: Cashier puchhte hain: 'bar' (cash) ya 'mit Karte' (debit/credit card).",
      },
      {
        id: "q6",
        page: 3,
        label: "Aufgabe 6 · Alltagspragmatik & Zahlen",
        prompt: "Ein Kunde muss 4,80 € bezahlen, gibt einen 5-Euro-Schein und sagt: „Stimmt so!“ Was bedeutet das?",
        type: "mcq",
        options: [
          { id: "a", text: "Der Preis auf dem Kassenbon ist falsch." },
          { id: "b", text: "Der Kunde möchte das Wechselgeld (0,20 €) als Trinkgeld geben." },
          { id: "c", text: "Der Kunde möchte lieber mit Karte bezahlen." },
          { id: "d", text: "Der Kunde braucht eine Plastiktüte." },
        ],
        answer: "b",
        explanation:
          "„Stimmt so!“ bedeutet, dass der Verkäufer oder Kellner das Restgeld als Trinkgeld behalten darf. | English: 'Stimmt so!' means 'Keep the change!' in cafés, bakeries, and restaurants. | Hinglish: Jab aap chhote change wapas nahi lena chahte aur tip dena chahte hain, tab 'Stimmt so!' bolte hain.",
      },
    ],
  },
];

export const A1_CORE_LABS: CurriculumLabMeta[] = [
  ...A1_CORE_LABS_RAW.map(normalizeExamLab),
  ...A1_EXPANSION_LABS,
];

// ─────────────────────────────────────────────────────────────────────────────
// LEVEL A2: 10 CORE EXAM LABS (HÖREN & LESEN)
// ─────────────────────────────────────────────────────────────────────────────
const A2_CORE_LABS_RAW: RawExamLabMeta[] = [
  {
    id: "a2-lab-01-wegbeschreibung",
    level: "a2",
    index: 1,
    indexLabel: "LAB 01 · WEG & MOBILITÄT",
    title: "Wegbeschreibung, Stadtplan & Mobilität",
    subtitle: "Detaillierte Wegbeschreibungen verstehen und geben, Wechselpräpositionen (in, an, auf, neben) mit Akkusativ/Dativ.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Wegbeschreibung", "Wechselpräpositionen", "BVG", "Ortsangaben"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/a2-lab-01-wegbeschreibung.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Wechselpräposition Wohin? (Akkusativ)",
        prompt: "Ergänzen Sie: 'Ich gehe heute Abend in _____ Supermarkt.' (der Supermarkt)",
        type: "text",
        answer: ["den", "Den"],
        explanation: "Auf die Frage 'Wohin?' folgt nach Wechselpräpositionen der Akkusativ: in + den = in den.",
      },
      {
        id: "q2",
        page: 1,
        label: "Wechselpräposition Wo? (Dativ)",
        prompt: "Ergänzen Sie: 'Mein Freund wartet an _____ Haltestelle.' (die Haltestelle)",
        type: "text",
        answer: ["der", "Der"],
        explanation: "Auf die Frage 'Wo?' folgt der Dativ: an + der = an der Haltestelle.",
      },
      {
        id: "q3",
        page: 2,
        label: "Wegbeschreibung Dialog",
        prompt: "Sie biegen an der Kreuzung nach links ab. Was bedeutet das?",
        type: "mcq",
        options: [
          { id: "a", text: "Richtung linke Hand wechseln" },
          { id: "b", text: "Richtung rechte Hand wechseln" },
          { id: "c", text: "Geradeaus weiterfahren" },
        ],
        answer: "a",
        explanation: "Links ist die linke Seite.",
      },
      {
        id: "q4",
        page: 2,
        label: "Präposition 'an ... vorbei'",
        prompt: "Gehen Sie an dem großen Park _____ (vorbei / durch).",
        type: "text",
        answer: ["vorbei"],
        explanation: "Die Konstruktion heißt 'an etwas (Dativ) vorbei'.",
      },
      {
        id: "q5",
        page: 3,
        label: "Verkehrsdurchsage",
        prompt: "Wegen Bauarbeiten verkehrt die U2 nur bis Alexanderplatz. Was bedeutet 'verkehrt'?",
        type: "mcq",
        options: [
          { id: "a", text: "Fährt / ist im Betrieb" },
          { id: "b", text: "Ist dauerhaft zerstört" },
          { id: "c", text: "Ist kostenlos" },
        ],
        answer: "a",
        explanation: "Verkehren bedeutet im Verkehrswesen 'planmäßig fahren'.",
      },
      {
        id: "q6",
        page: 3,
        label: "Zeichen & Symbole",
        prompt: "Was signalisiert ein grünes Schild mit einem weißen 'H' in Deutschland?",
        type: "text",
        answer: ["Haltestelle", "Bushaltestelle"],
        explanation: "Das grüne H im gelben/weißen Kreis kennzeichnet eine Haltestelle.",
      },
    ],
  },
  {
    id: "a2-lab-02-arbeit-berufsalltag",
    level: "a2",
    index: 2,
    indexLabel: "LAB 02 · BÜRO & TELEFONAT",
    title: "Arbeitswelt, Büroalltag & Telefonate",
    subtitle: "Telefongespräche im Büro führen, Rückfragen stellen, kurze dienstliche Mitteilungen und E-Mails verfassen.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Büro", "Telefonnotiz", "E-Mail", "Höflichkeit"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/a2-lab-02-arbeit-berufsalltag.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Telefonische Weiterleitung",
        prompt: "Am Telefon sagt die Sekretärin: 'Einen Moment bitte, ich _____ Sie mit Herrn Weber.'",
        type: "mcq",
        options: [
          { id: "a", text: "verbinde" },
          { id: "b", text: "trenne" },
          { id: "c", text: "lösche" },
        ],
        answer: "a",
        explanation: "'Jemanden verbinden' bedeutet, das Telefongespräch durchzustellen.",
      },
      {
        id: "q2",
        page: 1,
        label: "Nachricht hinterlassen",
        prompt: "Herr Weber ist nicht da. Sie möchten, dass er Sie zurückruft. Was sagen Sie?",
        type: "mcq",
        options: [
          { id: "a", text: "Könnten Sie ihm bitte ausrichten, dass er mich zurückruft?" },
          { id: "b", text: "Er muss jetzt sofort sprechen." },
          { id: "c", text: "Ich rufe nie wieder an." },
        ],
        answer: "a",
        explanation: "'Könnten Sie ihm bitte ausrichten...' ist die professionelle Höflichkeitsformel.",
      },
      {
        id: "q3",
        page: 2,
        label: "E-Mail Betreffzeile",
        prompt: "Eine Kollegin bittet um Terminverschiebung. Welcher Betreff ist passend?",
        type: "text",
        answer: ["Terminverschiebung", "Verschiebung des Termins", "Neuer Termin"],
        explanation: "Der Betreff sollte kurz und prägnant den Inhalt nennen: 'Terminverschiebung'.",
      },
      {
        id: "q4",
        page: 2,
        label: "Dienstliche Grußformel",
        prompt: "Wie beendet man eine formelle geschäftliche E-Mail in Deutschland?",
        type: "mcq",
        options: [
          { id: "a", text: "Mit freundlichen Grüßen" },
          { id: "b", text: "Tschüss und Küsse" },
          { id: "c", text: "Bis später" },
        ],
        answer: "a",
        explanation: "'Mit freundlichen Grüßen' ist der universelle deutsche Geschäftsabschluss.",
      },
      {
        id: "q5",
        page: 3,
        label: "Krankmeldung",
        prompt: "Wer krank ist, muss den Arbeitgeber unverzüglich vor Arbeitsbeginn _____.",
        type: "text",
        answer: ["informieren", "benachrichtigen", "anrufen"],
        explanation: "Der Arbeitnehmer muss den Arbeitgeber unverzüglich informieren.",
      },
      {
        id: "q6",
        page: 3,
        label: "Modalverb 'dürfen' (Erlaubnis)",
        prompt: "Im gesamten Bürogebäude _____ man nicht rauchen. (dürfen)",
        type: "text",
        answer: ["darf"],
        explanation: "3. Person Singular von 'dürfen' mit Negation: 'darf man nicht rauchen'.",
      },
    ],
  },
  {
    id: "a2-lab-03-reisen-urlaub",
    level: "a2",
    index: 3,
    indexLabel: "LAB 03 · REISE & PERFEKT",
    title: "Reisen, Urlaub & Das Perfekt",
    subtitle: "Reiseberichte und Urlaubsanekdoten im Perfekt (haben/sein + Partizip II), Fahrkarten buchen bei der Bahn.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Reisen", "Perfekt Grammatik", "Deutsche Bahn", "Partizip II"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Perfekt mit sein (Bewegung)",
        prompt: "Ergänzen Sie das Hilfsverb: 'Letztes Wochenende _____ wir nach Hamburg gefahren.'",
        type: "text",
        answer: ["sind"],
        explanation: "Ortsverändernde Verben (fahren, reisen, fliegen) bilden das Perfekt mit 'sein'.",
      },
      {
        id: "q2",
        page: 1,
        label: "Partizip II unregelmäßig",
        prompt: "Wie lautet das Partizip II von 'sehen'?",
        type: "mcq",
        options: [
          { id: "a", text: "gesehen" },
          { id: "b", text: "geseht" },
          { id: "c", text: "gesieht" },
        ],
        answer: "a",
        explanation: "sehen -> sah -> gesehen.",
      },
      {
        id: "q3",
        page: 2,
        label: "Deutsche Bahn Vokabel",
        prompt: "Was bedeutet 'Verspätung' bei einem Zug?",
        type: "mcq",
        options: [
          { id: "a", text: "Der Zug kommt später als im Fahrplan an." },
          { id: "b", text: "Der Zug fährt schneller." },
          { id: "c", text: "Der Zug hat keine Passagiere." },
        ],
        answer: "a",
        explanation: "Verspätung bedeutet verzögerte Ankunft.",
      },
      {
        id: "q4",
        page: 2,
        label: "Partizip II trennbar",
        prompt: "Wie lautet das Partizip II von 'ankommen'?",
        type: "text",
        answer: ["angekommen"],
        explanation: "Bei trennbaren Verben steht -ge- zwischen Präfix und Stamm: angekommen.",
      },
      {
        id: "q5",
        page: 3,
        label: "Hotelbuchung",
        prompt: "Welches Zimmer bucht man für eine Einzelperson?",
        type: "mcq",
        options: [
          { id: "a", text: "Ein Einzelzimmer" },
          { id: "b", text: "Ein Doppelzimmer" },
          { id: "c", text: "Eine Familiensuite" },
        ],
        answer: "a",
        explanation: "Für eine Person bucht man ein Einzelzimmer.",
      },
      {
        id: "q6",
        page: 3,
        label: "Wetterbericht",
        prompt: "Gestern hat es den ganzen Tag in München _____ (regnen).",
        type: "text",
        answer: ["geregnet"],
        explanation: "Das Partizip II von regnen ist 'geregnet'.",
      },
    ],
  },
  {
    id: "a2-lab-04-wohnungssuche-berlin",
    level: "a2",
    index: 4,
    indexLabel: "LAB 04 · MIETVERTRAG & WG",
    title: "Wohnungssuche, WG-Leben & Mietvertrag",
    subtitle: "WG-Castings in Berlin, Mietanzeigen verstehen, Hausordnung und Nebenkostenabrechnung.",
    badge: "AUDIO + 6 TASKS",
    topics: ["WG-Suche", "Mietvertrag", "Nebenkosten", "Kaution"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/a2-lab-04-wohnungssuche-berlin.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "WG Abkürzung",
        prompt: "Wofür steht die Abkürzung 'WG' in Deutschland?",
        type: "text",
        answer: ["Wohngemeinschaft", "wohngemeinschaft"],
        explanation: "WG steht für Wohngemeinschaft (mehrere Personen teilen sich eine Wohnung).",
      },
      {
        id: "q2",
        page: 1,
        label: "Kaution",
        prompt: "Was versteht man unter einer 'Mietkaution'?",
        type: "mcq",
        options: [
          { id: "a", text: "Eine Sicherheitsleistung an den Vermieter (meist 2–3 Monatsmieten)" },
          { id: "b", text: "Ein Geschenk an den Vormieter" },
          { id: "c", text: "Die Kosten für die Müllabfuhr" },
        ],
        answer: "a",
        explanation: "Die Kaution dient dem Vermieter als finanzielle Sicherheit für etwaige Schäden.",
      },
      {
        id: "q3",
        page: 2,
        label: "Hausordnung",
        prompt: "In deutschen Mehrfamilienhäusern gilt oft ab 22:00 Uhr die gesetzliche _____.",
        type: "text",
        answer: ["Nachtruhe", "Ruhezeit"],
        explanation: "Ab 22:00 Uhr gilt in Deutschland die Nachtruhe.",
      },
      {
        id: "q4",
        page: 2,
        label: "Warmmiete",
        prompt: "Wie berechnet sich die Warmmiete?",
        type: "mcq",
        options: [
          { id: "a", text: "Kaltmiete + Betriebskosten/Nebenkosten" },
          { id: "b", text: "Kaltmiete minus Heizung" },
          { id: "c", text: "Miete nur im Sommer" },
        ],
        answer: "a",
        explanation: "Warmmiete = Kaltmiete + Nebenkostenvorauszahlung (Heizung, Wasser, etc.).",
      },
      {
        id: "q5",
        page: 3,
        label: "Möbliertes Zimmer",
        prompt: "Was bedeutet 'voll möbliert'?",
        type: "text",
        answer: ["mit Möbeln", "Möbel vorhanden", "alle Möbel vorhanden"],
        explanation: "Voll möbliert bedeutet, dass alle notwendigen Möbel vorhanden sind.",
      },
      {
        id: "q6",
        page: 3,
        label: "Wohnungsübergabeprotokoll",
        prompt: "Vor dem Einzug dokumentiert man bestehende Mängel im _____.",
        type: "mcq",
        options: [
          { id: "a", text: "Übergabeprotokoll" },
          { id: "b", text: "Wahlzettel" },
          { id: "c", text: "Bankauszug" },
        ],
        answer: "a",
        explanation: "Das Übergabeprotokoll hält den genauen Zustand der Wohnung beim Einzug fest.",
      },
    ],
  },
  {
    id: "a2-lab-05-kleidung-wetter",
    level: "a2",
    index: 5,
    indexLabel: "LAB 05 · ADJEKTIVDEKLINATION",
    title: "Kleidung, Mode & Adjektivdeklination",
    subtitle: "Kleidung kaufen, Größen und Farben, Wetterbericht verstehen, Adjektivdeklination nach bestimmtem Artikel.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Kleidung", "Adjektivdeklination", "Komparativ", "Wetter"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Adjektivdeklination Akkusativ Maskulin",
        prompt: "Ergänzen Sie: 'Ich kaufe den schwarz_____ Mantel.'",
        type: "text",
        answer: ["schwarzen", "en"],
        explanation: "Nach bestimmtem Artikel im Akkusativ Maskulinum lautet die Adjektivendung -en.",
      },
      {
        id: "q2",
        page: 1,
        label: "Komparativ",
        prompt: "Wie lautet die Steigerungsform (Komparativ) von 'gut'?",
        type: "mcq",
        options: [
          { id: "a", text: "besser" },
          { id: "b", text: "guter" },
          { id: "c", text: "am besten" },
        ],
        answer: "a",
        explanation: "gut -> besser -> am besten.",
      },
      {
        id: "q3",
        page: 2,
        label: "Vergleich mit 'als'",
        prompt: "Ergänzen Sie das Vergleichswort: 'Im Winter ist es in Berlin kälter _____ in Neu-Delhi.'",
        type: "text",
        answer: ["als"],
        explanation: "Beim Komparativ verwendet man 'als' für den Ungleichheitsvergleich.",
      },
      {
        id: "q4",
        page: 2,
        label: "Kleidungsstücke im Winter",
        prompt: "Was trägt man bei Frost um den Hals?",
        type: "text",
        answer: ["Schal", "einen Schal", "der Schal"],
        explanation: "Um den Hals trägt man einen Schal.",
      },
      {
        id: "q5",
        page: 3,
        label: "Wetterprognose",
        prompt: "Das Barometer zeigt 30 Grad im Schatten. Welches Adjektiv beschreibt diesen Tag?",
        type: "mcq",
        options: [
          { id: "a", text: "heiß" },
          { id: "b", text: "eisig" },
          { id: "c", text: "verschneit" },
        ],
        answer: "a",
        explanation: "30 Grad Celsius bedeutet hochsommerlich heiß.",
      },
      {
        id: "q6",
        page: 3,
        label: "Umkleidekabine",
        prompt: "Im Modegeschäft fragt die Kundin: 'Wo kann ich die Hose _____?'",
        type: "mcq",
        options: [
          { id: "a", text: "anprobieren" },
          { id: "b", text: "zerreißen" },
          { id: "c", text: "kochen" },
        ],
        answer: "a",
        explanation: "Kleidung wird in der Umkleidekabine anprobiert.",
      },
    ],
  },
  {
    id: "a2-lab-06-kultur-veranstaltungen",
    level: "a2",
    index: 6,
    indexLabel: "LAB 06 · FESTE & KULTUR",
    title: "Kultur, Feste & Einladungen",
    subtitle: "Einladungen aussprechen, annehmen oder absagen, deutsche Feiertage und Bräuche kennenlernen.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Kultur", "Feiertage", "Konnektoren", "Einladung"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/a2-lab-06-kultur-veranstaltungen.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Kausale Konjunktion 'weil'",
        prompt: "Ergänzen Sie die Wortstellung: 'Ich kann nicht zur Party kommen, weil ich krank _____.' (sein)",
        type: "text",
        answer: ["bin"],
        explanation: "Im Nebensatz mit 'weil' wandert das konjugierte Verb an das Satzende.",
      },
      {
        id: "q2",
        page: 1,
        label: "Geburtstagsglückwunsch",
        prompt: "Was wünscht man jemandem in Deutschland traditionell zum Geburtstag?",
        type: "mcq",
        options: [
          { id: "a", text: "Herzlichen Glückwunsch zum Geburtstag!" },
          { id: "b", text: "Guten Rutsch ins neue Jahr!" },
          { id: "c", text: "Frohe Ostern!" },
        ],
        answer: "a",
        explanation: "'Herzlichen Glückwunsch zum Geburtstag!' ist die Standardgratulation.",
      },
      {
        id: "q3",
        page: 2,
        label: "Dass-Sätze",
        prompt: "Ergänzen Sie: 'Ich freue mich sehr, _____ du mich besuchst.'",
        type: "text",
        answer: ["dass"],
        explanation: "Konjunktion 'dass' leitet den Objektsatz ein.",
      },
      {
        id: "q4",
        page: 2,
        label: "Deutsche Feiertage",
        prompt: "Am 3. Oktober feiert Deutschland den Tag der Deutschen _____.",
        type: "text",
        answer: ["Einheit", "einheit"],
        explanation: "Der deutsche Nationalfeiertag ist der 'Tag der Deutschen Einheit'.",
      },
      {
        id: "q5",
        page: 3,
        label: "Höfliche Absage",
        prompt: "Wie sagt man eine Einladung freundlich und höflich ab?",
        type: "mcq",
        options: [
          { id: "a", text: "Vielen Dank für die Einladung, aber leider habe ich schon einen Termin." },
          { id: "b", text: "Deine Party ist langweilig, ich bleibe daheim." },
          { id: "c", text: "Niemals komme ich zu dir." },
        ],
        answer: "a",
        explanation: "Höflicher Dank gefolgt von einer Begründung ist die etiquettegerechte Absage.",
      },
      {
        id: "q6",
        page: 3,
        label: "Gastgeschenk",
        prompt: "Was bringt man in Deutschland oft mit, wenn man zum Abendessen eingeladen ist?",
        type: "mcq",
        options: [
          { id: "a", text: "Blumen oder Schokolade / Wein" },
          { id: "b", text: "Alte Zeitungen" },
          { id: "c", text: "Einen Werkzeugkoffer" },
        ],
        answer: "a",
        explanation: "Blumen, feine Pralinen oder eine gute Flasche Wein sind klassische Gastgeschenke.",
      },
    ],
  },
  {
    id: "a2-lab-07-gesundheit-beratung",
    level: "a2",
    index: 7,
    indexLabel: "LAB 07 · APOTHEKE & RAT",
    title: "Krankheit, Apotheke & Ratschläge",
    subtitle: "In der Apotheke Medikamente kaufen, Beipackzettel verstehen, Ratschläge geben mit dem Konjunktiv II 'sollte'.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Apotheke", "Ratschlag sollte", "Gesundheit", "Beipackzettel"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Ratschlag mit 'sollte'",
        prompt: "Ergänzen Sie: 'Du siehst müde aus. Du _____ mehr schlafen.' (sollen)",
        type: "text",
        answer: ["solltest", "solltest du"],
        explanation: "Ratschläge an Freunde formuliert man mit 'du solltest'.",
      },
      {
        id: "q2",
        page: 1,
        label: "Verschreibungspflichtig",
        prompt: "Was bedeutet 'rezeptpflichtig' bei einem Medikament?",
        type: "mcq",
        options: [
          { id: "a", text: "Man bekommt es nur mit einem ärztlichen Rezept in der Apotheke" },
          { id: "b", text: "Es ist im Supermarkt frei verkäuflich" },
          { id: "c", text: "Man muss es selbst kochen" },
        ],
        answer: "a",
        explanation: "Rezeptpflichtige Medikamente erfordern eine ärztliche Verordnung.",
      },
      {
        id: "q3",
        page: 2,
        label: "Beipackzettel Dosierung",
        prompt: "Der Beipackzettel sagt: 'Zweimal täglich vor den Mahlzeiten mit reichlich Wasser einnehmen'. Wie oft pro Tag?",
        type: "text",
        answer: ["zweimal", "2 mal", "2"],
        explanation: "Zweimal täglich bedeutet 2 Einnahmen pro Tag.",
      },
      {
        id: "q4",
        page: 2,
        label: "Krankschreibung",
        prompt: "Die Bescheinigung für den Arbeitgeber bei Arbeitsunfähigkeit nennt man umgangssprachlich _____ Schein.",
        type: "mcq",
        options: [
          { id: "a", text: "den gelben Schein (AU-Bescheinigung)" },
          { id: "b", text: "den roten Pass" },
          { id: "c", text: "die grüne Karte" },
        ],
        answer: "a",
        explanation: "Früher gelber Zettel, heute eAU (elektronische Arbeitsunfähigkeitsbescheinigung).",
      },
      {
        id: "q5",
        page: 3,
        label: "Notrufnummer",
        prompt: "Welche Nummer wählt man in Deutschland bei einem lebensbedrohlichen medizinischen Notfall?",
        type: "text",
        answer: ["112"],
        explanation: "112 ist der europaweite Notruf für Feuerwehr und Rettungsdienst.",
      },
      {
        id: "q6",
        page: 3,
        label: "Besserungswunsch",
        prompt: "Was wünscht man einem kranken Kollegen?",
        type: "mcq",
        options: [
          { id: "a", text: "Gute Besserung!" },
          { id: "b", text: "Viel Erfolg!" },
          { id: "c", text: "Herzliches Beileid!" },
        ],
        answer: "a",
        explanation: "'Gute Besserung!' drückt den Genesungswunsch aus.",
      },
    ],
  },
  {
    id: "a2-lab-08-medien-nachrichten",
    level: "a2",
    index: 8,
    indexLabel: "LAB 08 · DIGITAL & MEDIEN",
    title: "Medien, Internet & Digitale Welt",
    subtitle: "Über Medienkonsum und soziale Netzwerke sprechen, Vor- und Nachteile der Digitalisierung abwägen.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Medien", "Internet", "Konnektoren", "Digitalisierung"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/a2-lab-08-medien-nachrichten.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Konnektor 'obwohl' (Konzessiv)",
        prompt: "Ergänzen Sie: 'Er schaut auf das Smartphone, _____ er sich mit Freunden unterhält.' (Gegengrund)",
        type: "text",
        answer: ["obwohl"],
        explanation: "'Obwohl' drückt einen Gegengrund (Konzession) aus und schickt das Verb ans Satzende.",
      },
      {
        id: "q2",
        page: 1,
        label: "Digitale Sicherheit",
        prompt: "Was sollte ein sicheres Passwort enthalten?",
        type: "mcq",
        options: [
          { id: "a", text: "Groß- und Kleinbuchstaben, Zahlen und Sonderzeichen" },
          { id: "b", text: "Nur das eigene Geburtsdatum" },
          { id: "c", text: "Den Namen des Haustiers" },
        ],
        answer: "a",
        explanation: "Ein sicheres Passwort kombiniert Buchstaben, Zahlen und Sonderzeichen.",
      },
      {
        id: "q3",
        page: 2,
        label: "Homeoffice Vokabel",
        prompt: "Wenn Mitarbeiter von zu Hause aus arbeiten, nennt man das oft mobiles Arbeiten oder _____.",
        type: "text",
        answer: ["Homeoffice", "Home Office", "Telearbeit"],
        explanation: "Der Begriff Homeoffice ist im deutschen Berufsalltag fest etabliert.",
      },
      {
        id: "q4",
        page: 2,
        label: "Mediennutzung",
        prompt: "Welches Verb passt: 'eine Datei aus dem Internet _____ (herunterladen/löschen)'?",
        type: "text",
        answer: ["herunterladen", "downloaden"],
        explanation: "Man lädt Dateien herunter.",
      },
      {
        id: "q5",
        page: 3,
        label: "Nachrichtenformat",
        prompt: "Wie heißt die bekannteste Hauptnachrichtensendung im deutschen Fernsehen um 20:00 Uhr?",
        type: "mcq",
        options: [
          { id: "a", text: "Tagesschau" },
          { id: "b", text: "Tatort" },
          { id: "c", text: "Sportschau" },
        ],
        answer: "a",
        explanation: "Die 'Tagesschau' um 20 Uhr in der ARD ist die traditionsreichste Nachrichtensendung.",
      },
      {
        id: "q6",
        page: 3,
        label: "Wortstellung mit 'wenn'",
        prompt: "Wenn ich Feierabend habe, _____ ich gerne einen Podcast. (hören)",
        type: "text",
        answer: ["höre", "Höre"],
        explanation: "Nach dem vorangestellten Nebensatz beginnt der Hauptsatz sofort mit dem Verb: 'höre ich'.",
      },
    ],
  },
  {
    id: "a2-lab-09-bank-finanzen",
    level: "a2",
    index: 9,
    indexLabel: "LAB 09 · BANK & BEHÖRDE",
    title: "Bankkonto, Girokonto & Bürgeramt",
    subtitle: "Ein deutsches Girokonto eröffnen, Überweisungen tätigen, Anmeldung der Wohnadresse beim Berliner Bürgeramt.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Girokonto", "Bürgeramt", "Anmeldung", "IBAN"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Bürgeramt Frist",
        prompt: "Innerhalb von wie vielen Wochen nach dem Einzug muss man sich in Deutschland beim Bürgeramt anmelden?",
        type: "mcq",
        options: [
          { id: "a", text: "Innerhalb von 2 Wochen" },
          { id: "b", text: "Erst nach einem Jahr" },
          { id: "c", text: "Gar nicht erforderlich" },
        ],
        answer: "a",
        explanation: "Gemäß Bundesmeldegesetz gilt in der Regel eine Meldefrist von zwei Wochen.",
      },
      {
        id: "q2",
        page: 1,
        label: "Bankverbindung IBAN",
        prompt: "Mit welchen zwei Buchstaben beginnt eine deutsche IBAN-Nummer?",
        type: "text",
        answer: ["DE", "de"],
        explanation: "Die deutsche Länderkennung bei der IBAN lautet DE.",
      },
      {
        id: "q3",
        page: 2,
        label: "Wohnungsgeberbestätigung",
        prompt: "Welches Dokument unterschreibt der Vermieter für die offizielle Wohnsitzanmeldung?",
        type: "mcq",
        options: [
          { id: "a", text: "Die Wohnungsgeberbestätigung" },
          { id: "b", text: "Den Kaufvertrag" },
          { id: "c", text: "Das Schulzeugnis" },
        ],
        answer: "a",
        explanation: "Die Wohnungsgeberbestätigung ist zwingend für die Anmeldung beim Bürgeramt.",
      },
      {
        id: "q4",
        page: 2,
        label: "Dauerauftrag",
        prompt: "Eine regelmäßige automatische monatliche Mietüberweisung bei der Bank nennt man _____.",
        type: "text",
        answer: ["Dauerauftrag", "einen Dauerauftrag"],
        explanation: "Regelmäßige fixe Zahlungen richtet man als Dauerauftrag ein.",
      },
      {
        id: "q5",
        page: 3,
        label: "Steueridentifikationsnummer",
        prompt: "Nach der ersten Anmeldung in Deutschland erhält man per Post die lebenslang gültige Steuer-_____.",
        type: "text",
        answer: ["ID", "Identifikationsnummer", "Steuer-ID", "Steueridentifikationsnummer"],
        explanation: "Das Bundeszentralamt für Steuern verschickt die persönliche Steuer-ID.",
      },
      {
        id: "q6",
        page: 3,
        label: "Geldautomat Vokabel",
        prompt: "Wo hebt man mit der Bankkarte Bargeld ab?",
        type: "mcq",
        options: [
          { id: "a", text: "Am Geldautomaten (ATM)" },
          { id: "b", text: "An der Bushaltestelle" },
          { id: "c", text: "Im Parkhaus" },
        ],
        answer: "a",
        explanation: "Bargeld wird am Geldautomaten abgehoben.",
      },
    ],
  },
  {
    id: "a2-lab-10-ausbildung-zukunft",
    level: "a2",
    index: 10,
    indexLabel: "LAB 10 · AUSBILDUNG PERSPEKTIVE",
    title: "Ausbildung & Berufliche Perspektiven",
    subtitle: "Das deutsche duale Ausbildungssystem, Lebenslauf (CV) strukturieren, Zukunftspläne mit 'werden' (Futur I).",
    badge: "AUDIO + 6 TASKS",
    topics: ["Duale Ausbildung", "Lebenslauf", "Futur I", "Karriere"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/a2-lab-10-ausbildung-zukunft.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Duale Ausbildung Prinzip",
        prompt: "Welche zwei Lernorte kombiniert das deutsche duale Ausbildungssystem?",
        type: "mcq",
        options: [
          { id: "a", text: "Betrieb (Praxis) und Berufsschule (Theorie)" },
          { id: "b", text: "Nur Universität" },
          { id: "c", text: "Nur Selbststudium daheim" },
        ],
        answer: "a",
        explanation: "Das Erfolgsmodell 'Duale Ausbildung' verbindet praktische Firmenarbeit mit Berufsschule.",
      },
      {
        id: "q2",
        page: 1,
        label: "Futur I mit 'werden'",
        prompt: "Ergänzen Sie: 'Nächstes Jahr _____ ich meine Ausbildung in Berlin beginnen.' (werden)",
        type: "text",
        answer: ["werde", "Werde"],
        explanation: "1. Person Singular Futur I: 'Ich werde beginnen'.",
      },
      {
        id: "q3",
        page: 2,
        label: "Ausbildungsvergütung",
        prompt: "Auszubildende erhalten in Deutschland monatlich eine gesetzliche _____.",
        type: "text",
        answer: ["Ausbildungsvergütung", "Vergütung", "Gehalt"],
        explanation: "Auszubildende erhalten eine monatliche Ausbildungsvergütung.",
      },
      {
        id: "q4",
        page: 2,
        label: "Lebenslauf chronologisch",
        prompt: "In welchem Format ordnet man Berufserfahrungen im modernen deutschen Lebenslauf an?",
        type: "mcq",
        options: [
          { id: "a", text: "Antichronologisch (aktuellste Station zuerst)" },
          { id: "b", text: "Alphabetisch nach Firmennamen" },
          { id: "c", text: "Zufällig gewürfelt" },
        ],
        answer: "a",
        explanation: "Im zeitgemäßen Lebenslauf steht die jüngste/aktuellste Position ganz oben.",
      },
      {
        id: "q5",
        page: 3,
        label: "Abschlussbezeichnung",
        prompt: "Nach erfolgreichem Abschluss der Ausbildung erhält man das IHK- oder HWK-_____.",
        type: "text",
        answer: ["Zeugnis", "Zertifikat", "Prüfungszeugnis"],
        explanation: "Die Kammer verleiht das offizielle Abschluss- bzw. Prüfungszeugnis.",
      },
      {
        id: "q6",
        page: 3,
        label: "Bewerbungsbestandteile",
        prompt: "Welche drei Hauptdokumente gehören in eine vollständige deutsche Bewerbung?",
        type: "mcq",
        options: [
          { id: "a", text: "Anschreiben, Lebenslauf und Zeugnisse" },
          { id: "b", text: "Reisepass, Flugticket und Foto" },
          { id: "c", text: "Kaufvertrag, Mietvertrag und Kassenzettel" },
        ],
        answer: "a",
        explanation: "Klassisches Bewerbungsdossier: Anschreiben, tabellarischer CV und relevante Zeugnisse.",
      },
    ],
  },
  {
    id: "a2-lab-11-perfekt-praeteritum-alltag",
    level: "a2",
    index: 11,
    indexLabel: "LAB 11 · GRAMMATIK & ALLTAG",
    title: "A2 Grammatik — Perfekt vs. Präteritum im Alltag (Tagesablauf & Wochenende)",
    subtitle: "Kompakte Regelübersicht (haben/sein + trennbare Verben + Präteritum im Alltag) und 6 praxisnahe Übungen mit sofortiger Erklärung.",
    badge: "DAILY LAB #1 · 6 EXERCISES",
    topics: ["Perfekt (haben / sein)", "Präteritum im Alltag", "Trennbare Verben", "Tagesablauf & Wochenende"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    readingPassage:
      "KOMPAKTE REGELÜBERSICHT · PERFEKT VS. PRÄTERITUM IM ALLTAG (A2)\n\n" +
      "1. PERFEKT — Standard für die gesprochene Sprache & den Alltag\n" +
      "   Struktur: [haben / sein auf Position 2] + ... + [Partizip II am Satzende]\n" +
      "   • Perfekt mit SEIN:\n" +
      "     - Ortsveränderung (Bewegung von A nach B): gehen → ist gegangen, fahren → ist gefahren, fliegen → ist geflogen, ankommen → ist angekommen\n" +
      "     - Zustandsveränderung: aufstehen → ist aufgestanden, einschlafen → ist eingeschlafen, aufwachen → ist aufgewacht\n" +
      "     - Sonderverben: sein (ist gewesen), bleiben (ist geblieben), werden (ist geworden), passieren (ist passiert)\n" +
      "   • Perfekt mit HABEN:\n" +
      "     - Alle anderen Verben (besonders Verben mit Akkusativobjekt: kaufen, kochen, essen, treffen, lesen) sowie alle reflexiven Verben (sich freuen).\n\n" +
      "2. TRENNBARE & UNTRENNBARE VERBEN IM PARTIZIP II\n" +
      "   • Trennbare Verben (auf-, ein-, an-, ab-, mit-, zurück-, fern-):\n" +
      "     „-ge-“ steht ZWISCHEN Präfix und Verbstamm!\n" +
      "     Beispiele: aufstehen → auf-ge-standen | einkaufen → ein-ge-kauft | anrufen → an-ge-rufen | fernsehen → fern-ge-sehen\n" +
      "   • Untrennbare Verben (be-, ver-, er-, ent-, ge-, emp-, zer-) & Verben auf „-ieren“:\n" +
      "     KEIN „ge-“!\n" +
      "     Beispiele: besuchen → besucht | verstehen → verstanden | telefonieren → telefoniert\n\n" +
      "3. PRÄTERITUM IM ALLTAG — Wann benutzt man Präteritum statt Perfekt?\n" +
      "   Im Alltag und in Gesprächen nutzt man Präteritum vor allem bei:\n" +
      "   • sein → ich war / wir waren\n" +
      "   • haben → ich hatte / wir hatten\n" +
      "   • es gibt → es gab\n" +
      "   • Modalverben → konnte, musste, wollte, durfte, sollte\n\n" +
      "────────────────────────────────────────────────────────\n" +
      "BEISPIELTEXT · MEIN WOCHENENDE IN BERLIN\n\n" +
      "„Am Samstag war das Wetter fantastisch und ich hatte endlich frei. Ich bin schon um 8 Uhr aufgestanden und habe zuerst in Ruhe gefrühstückt. " +
      "Danach bin ich mit der S-Bahn nach Potsdam gefahren und habe meine Schwester besucht. Am Nachmittag haben wir im Supermarkt eingekauft und zusammen gekocht. " +
      "Abends wollte ich eigentlich früh schlafen gehen, aber wir sind bis 23 Uhr im Café geblieben, weil es so gemütlich war.“",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Übung 1 · Hilfsverb haben oder sein?",
        prompt: "Wählen Sie die korrekte Perfekt-Form: „Am Samstag _____ ich mit der S-Bahn nach Potsdam gefahren.“",
        type: "mcq",
        options: [
          { id: "a", text: "habe" },
          { id: "b", text: "bin" },
          { id: "c", text: "war" },
          { id: "d", text: "hatte" },
        ],
        answer: "b",
        explanation:
          "„fahren“ beschreibt eine Ortsveränderung (von A nach B) → Perfekt immer mit ‚sein‘: ich bin gefahren. | English: Movement from A to B takes 'sein' in Perfekt (ich bin gefahren). | Hinglish: A se B jaane wali movement (fahren, gehen) mein Perfekt hamesha 'sein' (bin) ke saath banta hai.",
      },
      {
        id: "q2",
        page: 1,
        label: "Übung 2 · Trennbares Verb im Perfekt",
        prompt: "Bilden Sie das Partizip II von „aufstehen“: „Am Sonntag bin ich erst um 9 Uhr _____.“",
        type: "text",
        answer: ["aufgestanden"],
        explanation:
          "„aufstehen“ ist ein trennbares starkes Verb: Präfix ‚auf‘ + ‚ge‘ + ‚standen‘ = aufgestanden (mit ‚sein‘, da Zustandsveränderung). | English: Separable verbs insert '-ge-' between prefix and stem: auf + ge + standen. | Hinglish: Trennbare Verben mein '-ge-' beech mein aata hai: auf + ge + standen = aufgestanden.",
      },
      {
        id: "q3",
        page: 2,
        label: "Übung 3 · Präteritum im Alltag (haben + Modalverb)",
        prompt: "Welche Kombination klingt im gesprochenen Alltagsdeutsch am natürlichsten? „Gestern _____ ich leider keine Zeit, weil ich lange arbeiten _____.“",
        type: "mcq",
        options: [
          { id: "a", text: "hatte ... musste" },
          { id: "b", text: "habe gehabt ... habe gemusst" },
          { id: "c", text: "war ... konnte" },
          { id: "d", text: "bin ... wollte" },
        ],
        answer: "a",
        explanation:
          "Für ‚haben‘, ‚sein‘ und Modalverben (müssen, können, wollen) verwendet man im Alltag fast immer das Präteritum: ‚hatte‘ und ‚musste‘. | English: In everyday German, 'haben', 'sein', and modal verbs strongly prefer Präteritum ('hatte', 'musste'). | Hinglish: Rozmarra ki German mein 'sein', 'haben' aur Modalverben (musste, konnte) ka Präteritum use karna sabse natural hota hai.",
      },
      {
        id: "q4",
        page: 2,
        label: "Übung 4 · Trennbares Verb mit ‚haben‘",
        prompt: "Bilden Sie das Partizip II von „einkaufen“: „Nachmittags haben wir im Supermarkt Obst und Gemüse _____.“",
        type: "text",
        answer: ["eingekauft"],
        explanation:
          "„einkaufen“ ist trennbar und regelmäßig: ein + ge + kauft = eingekauft. Wegen des Akkusativobjekts (Obst und Gemüse) steht ‚haben‘. | English: Regular separable verb: ein + ge + kauft = eingekauft (with 'haben'). | Hinglish: 'einkaufen' separable regular verb hai, isliye Partizip II 'eingekauft' hota hai.",
      },
      {
        id: "q5",
        page: 3,
        label: "Übung 5 · Untrennbares Präfix (kein ‚ge-‘!)",
        prompt: "Welcher Satz ist grammatikalisch richtig?",
        type: "mcq",
        options: [
          { id: "a", text: "Am Abend habe ich meine Freundin in Kreuzberg gebesucht." },
          { id: "b", text: "Am Abend habe ich meine Freundin in Kreuzberg besucht." },
          { id: "c", text: "Am Abend bin ich meine Freundin in Kreuzberg besucht." },
          { id: "d", text: "Am Abend habe ich meine Freundin in Kreuzberg begesucht." },
        ],
        answer: "b",
        explanation:
          "Verben mit dem untrennbaren Präfix ‚be-‘ (besuchen, bestellen, bezahlen) erhalten im Partizip II KEIN ‚ge-‘: besucht. | English: Inseparable prefixes (be-, ver-, er-, ent-) never take 'ge-' in Partizip II → besucht. | Hinglish: 'be-' untrennbares Präfix hai, isliye kabhi 'ge-' nahi lagta: 'besucht' (NOT gebesucht!).",
      },
      {
        id: "q6",
        page: 3,
        label: "Übung 6 · Ausnahmeverb ‚bleiben‘",
        prompt: "Ergänzen Sie die richtige Perfekt-Form von „bleiben“: „Am Samstagabend _____ wir sehr lange im Café _____.“",
        type: "mcq",
        options: [
          { id: "a", text: "haben ... geblieben" },
          { id: "b", text: "sind ... geblieben" },
          { id: "c", text: "haben ... gebleibt" },
          { id: "d", text: "sind ... gebliebt" },
        ],
        answer: "b",
        explanation:
          "Obwohl ‚bleiben‘ keine Bewegung ausdrückt, gehört es zu den festen ‚sein‘-Verben (sein, bleiben, werden, passieren): wir sind geblieben. | English: 'bleiben' is a classic exam exception — it ALWAYS takes 'sein' + strong participle 'geblieben'. | Hinglish: Exam trap! 'bleiben' mein movement nahi hai phir bhi hamesha 'sein' lagta hai: 'wir sind geblieben'.",
      },
    ],
  },
];

export const A2_CORE_LABS: CurriculumLabMeta[] = [
  ...A2_CORE_LABS_RAW.map(normalizeExamLab),
  ...A2_EXPANSION_LABS,
];

// ─────────────────────────────────────────────────────────────────────────────
// LEVEL B1: 10 EXAM-FOCUSED LABS (STRICTLY PRÜFUNGSTRAINING: HÖREN/LESEN/SCHREIBEN/SPRECHEN)
// ─────────────────────────────────────────────────────────────────────────────
export const B1_CORE_LABS: CurriculumLabMeta[] = [
  {
    id: "b1-lab-01-goethe-hoeren-teil1",
    level: "b1",
    index: 1,
    indexLabel: "LAB 01 · GOETHE B1 HÖREN 1",
    title: "Goethe B1 Hören Teil 1 — Ansagen & Kurzberichte",
    subtitle: "Authentische Bahnhofs- und Flughafendurchsagen, Radiomeldungen mit locked 1x/2x Prüfungsmodus.",
    badge: "GOETHE B1 FORMAT",
    topics: ["Hören Teil 1", "Durchsagen", "Detailverstehen", "Prüfungsmodus"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/b1-lab-01-goethe-hoeren-teil1.mp3",
    skill: "hoeren",
    contentType: "exam_hoeren",
    module: "03-hoeren-lesen",
    flashcards: [],
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Gleisdurchsage",
        prompt: "Der ICE 702 nach Hamburg hat heute 25 Minuten Verspätung und fährt von Gleis 5 statt Gleis 3 ab. Wo fährt der Zug ab?",
        type: "mcq",
        options: [
          { id: "a", text: "Von Gleis 5" },
          { id: "b", text: "Von Gleis 3" },
          { id: "c", text: "Der Zug fällt komplett aus" },
        ],
        answer: "a",
        explanation: "Die Durchsage nennt Gleis 5 als geändertes Abfahrtsgleis.",
      },
      {
        id: "q2",
        page: 1,
        label: "Grund der Verspätung",
        prompt: "Welcher Grund wird für die Verspätung angegeben?",
        type: "mcq",
        options: [
          { id: "a", text: "Verzögerung bei der Bereitstellung des Zuges" },
          { id: "b", text: "Sturm und Schneefall" },
          { id: "c", text: "Fahrkartenkontrolle" },
        ],
        answer: "a",
        explanation: "Durchsage: 'Grund dafür ist eine Verzögerung bei der Bereitstellung'.",
      },
      {
        id: "q3",
        page: 2,
        label: "Veranstaltungsmeldung",
        prompt: "Das Museum öffnet am langen Donnerstag bis wie viel Uhr?",
        type: "text",
        answer: ["22 Uhr", "22:00", "22:00 Uhr", "22"],
        explanation: "Laut Radiospot ist das Museum donnerstags bis 22 Uhr geöffnet.",
      },
      {
        id: "q4",
        page: 2,
        label: "Verkehrsnachricht Stau",
        prompt: "Auf welcher Autobahn gibt es 5 km Stau wegen einer Baustelle?",
        type: "mcq",
        options: [
          { id: "a", text: "A 100 Berliner Stadtring" },
          { id: "b", text: "A 9 Richtung München" },
          { id: "c", text: "A 24 Richtung Hamburg" },
        ],
        answer: "a",
        explanation: "Der Verkehrsfunk meldet 5 km stockenden Verkehr auf der A 100.",
      },
      {
        id: "q5",
        page: 3,
        label: "Wetterwarnung",
        prompt: "Ab welchem Zeitraum wird im Berliner Raum mit heftigen Sturmböen gerechnet?",
        type: "mcq",
        options: [
          { id: "a", text: "Ab den späten Abendstunden" },
          { id: "b", text: "Erst nächste Woche" },
          { id: "c", text: "Bereits am Vormittag" },
        ],
        answer: "a",
        explanation: "Der Wetterbericht warnt ab den späten Abendstunden vor orkanartigen Böen.",
      },
      {
        id: "q6",
        page: 3,
        label: "Richtig/Falsch Aufgabe",
        prompt: "Die Durchsage empfiehlt Reisenden, Fahrräder im Abteil 4 unterzubringen. (Richtig oder Falsch?)",
        type: "mcq",
        options: [
          { id: "a", text: "Richtig" },
          { id: "b", text: "Falsch" },
        ],
        answer: "a",
        explanation: "Fahrräder sind im Mehrzweckabteil (Wagen 4) zugelassen.",
      },
    ],
  },
  {
    id: "b1-lab-02-telc-hoeren-alltag",
    level: "b1",
    index: 2,
    indexLabel: "LAB 02 · TELC B1 INTERVIEW",
    title: "telc B1 Hören Teil 2 — Interviews & Arbeitskultur",
    subtitle: "Längeres Interview zu modernem Arbeiten, Work-Life-Balance und Nachhaltigkeit in Berliner Start-ups.",
    badge: "TELC B1 INTERVIEW",
    topics: ["Hören Teil 2", "Interview", "Arbeitskultur", "Meinungen"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/b1-lab-02-telc-hoeren-alltag.mp3",
    skill: "hoeren",
    contentType: "exam_hoeren",
    module: "03-hoeren-lesen",
    flashcards: [],
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Hauptthema des Gesprächs",
        prompt: "Worüber spricht die Gründerin im Interview?",
        type: "mcq",
        options: [
          { id: "a", text: "Über flexible Arbeitszeiten und Remote Work im Team" },
          { id: "b", text: "Über Insolvenz und Entlassungen" },
          { id: "c", text: "Über das deutsche Steuersystem" },
        ],
        answer: "a",
        explanation: "Das Interview beleuchtet die Umstellung auf flexible Arbeitsmodelle und Vertrauensarbeitszeit.",
      },
      {
        id: "q2",
        page: 1,
        label: "Meinung der Mitarbeiter",
        prompt: "Wie bewerten die meisten Angestellten die Vier-Tage-Woche im Testlauf?",
        type: "mcq",
        options: [
          { id: "a", text: "Sehr positiv, die Zufriedenheit und Produktivität stiegen" },
          { id: "b", text: "Negativ, da das Gehalt gekürzt wurde" },
          { id: "c", text: "Gleichgültig" },
        ],
        answer: "a",
        explanation: "Laut Befragung stieg die Motivation bei gleichbleibendem Gehalt deutlich.",
      },
      {
        id: "q3",
        page: 2,
        label: "Herausforderung im Homeoffice",
        prompt: "Welches zentrale Problem wird beim reinen Arbeiten von zu Hause genannt?",
        type: "text",
        answer: ["Kommunikation", "soziale Kontakte", "Isolation", "Teamgeist"],
        explanation: "Der Mangel an spontanem persönlichem Austausch wird als Herausforderung hervorgehoben.",
      },
      {
        id: "q4",
        page: 2,
        label: "Hybrid-Modell",
        prompt: "Wie viele Tage pro Woche arbeiten die Mitarbeiter im Durchschnitt vor Ort im Büro?",
        type: "text",
        answer: ["zwei", "2", "2 Tage"],
        explanation: "Das Hybrid-Modell sieht 2 Präsenztage und 3 Remote-Tage vor.",
      },
      {
        id: "q5",
        page: 3,
        label: "Zukunftsperspektive",
        prompt: "Wird das Unternehmen die flexiblen Modelle dauerhaft beibehalten?",
        type: "mcq",
        options: [
          { id: "a", text: "Ja, die Geschäftsführung hat den Beschluss fest verankert." },
          { id: "b", text: "Nein, alle müssen wieder vollzeit ins Büro." },
          { id: "c", text: "Die Entscheidung ist unklar." },
        ],
        answer: "a",
        explanation: "Die Gründerin bestätigt die dauerhafte Übernahme in den Arbeitsvertrag.",
      },
      {
        id: "q6",
        page: 3,
        label: "Ratschlag an Bewerber",
        prompt: "Was empfiehlt die Interviewpartnerin internationalen Fachkräften in Berlin?",
        type: "mcq",
        options: [
          { id: "a", text: "Frühzeitig Deutschkenntnisse auf B1/B2-Niveau aufzubauen" },
          { id: "b", text: "Ausschließlich auf Englisch zu kommunizieren" },
          { id: "c", text: "Keine Praktika zu machen" },
        ],
        answer: "a",
        explanation: "Deutschkenntnisse bleiben der entscheidende Schlüssel für langfristigen Karriereaufstieg.",
      },
    ],
  },
  {
    id: "b1-lab-03-lesen-blog-meinung",
    level: "b1",
    index: 3,
    indexLabel: "LAB 03 · LESEN TEXTVERSTÄNDNIS",
    title: "Goethe B1 Lesen Teil 1 — Blog & Gesellschaft",
    subtitle: "Blogbeiträge zu Urban Gardening, E-Mobilität und Zero Waste in Berlin mit Global- und Detailverstehensfragen.",
    badge: "LESEN TEIL 1",
    topics: ["Lesen B1", "Blogbeitrag", "Nachhaltigkeit", "Argumente"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    contentType: "exam_lesen",
    module: "03-hoeren-lesen",
    readingPassage:
      "BERLIN-BLOG: Gemeinsam gärtnern — Berlins grüne Oasen im Wandel\n\n" +
      "Wer am Sonntagnachmittag über das Tempelhofer Feld spaziert, entdeckt längst nicht mehr nur Skater und Jogger, sondern auch zahlreiche Hochbeete. Auf dem ehemaligen Flughafenareal betreiben Anwohnerinnen und Anwohner ein gemeinschaftliches Urban-Gardening-Projekt für Nachbarn aus allen Generationen. Das Tempelhofer Feld ist ein Ort, auf den viele Berliner besonders stolz sind, denn hier wachsen mitten in der Großstadt frische Kräuter, Tomaten und Kürbisse.\n\n" +
      "Stadtökologen betonen den enormen Nutzen solcher Projekte für das Stadtklima: Die bepflanzten Grünflächen sorgen für spürbare Kühlung bei sommerlicher Hitze und fördern gleichzeitig die Biodiversität von Wildbienen und Schmetterlingen in dicht bebauten Quartieren.\n\n" +
      "Direkt neben dem Gemeinschaftsgarten entsteht außerdem eine nachhaltige Nachbarschaftskultur. Immer mehr Bewohner kaufen in einem nahegelegenen Unverpackt-Laden ein — einem Geschäft, in dem Lebensmittel konsequent ohne Einwegplastik verkauft werden und Kunden ihre eigenen Gläser mitbringen. Mein persönliches Fazit: Nachhaltiger Konsum im Alltag ist mit etwas Planung für fast jeden leicht umsetzbar.",
    flashcards: [],
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Kernaussage des Blogbeitrags",
        prompt: "Welche Initiative beschreibt der Blogger auf dem Tempelhofer Feld?",
        type: "mcq",
        options: [
          { id: "a", text: "Ein gemeinschaftliches Urban-Gardening-Projekt für Nachbarn" },
          { id: "b", text: "Den Bau einer neuen Autobahn" },
          { id: "c", text: "Ein kommerzielles Einkaufszentrum" },
        ],
        answer: "a",
        explanation: "Der Text beschreibt das generationenübergreifende Gärtnern im ehemaligen Flughafenareal.",
      },
      {
        id: "q2",
        page: 1,
        label: "Vorteil für die Stadt",
        prompt: "Welchen Nutzen stiften solche Projekte laut Artikel für das Stadtklima?",
        type: "mcq",
        options: [
          { id: "a", text: "Kühlung bei sommerlicher Hitze und Förderung der Biodiversität" },
          { id: "b", text: "Höhere Parkgebühren" },
          { id: "c", text: "Mehr Lärm für Anwohner" },
        ],
        answer: "a",
        explanation: "Grünflächen senken die Hitzeinseln in dicht bebauten Innenstadtquartieren.",
      },
      {
        id: "q3",
        page: 2,
        label: "Grammatik: Relativsatz mit Präposition",
        prompt: "Ergänzen Sie: 'Das Tempelhofer Feld ist ein Ort, _____ viele Berliner stolz sind.' (auf + Akkusativ)",
        type: "text",
        answer: ["auf den"],
        explanation: "Ort ist Maskulinum: auf + den = 'auf den viele stolz sind'.",
      },
      {
        id: "q4",
        page: 2,
        label: "Wortschatz Zero Waste",
        prompt: "Was versteht man unter dem Begriff 'Unverpackt-Laden'?",
        type: "mcq",
        options: [
          { id: "a", text: "Ein Geschäft, in dem Lebensmittel ohne Einwegplastik verkauft werden" },
          { id: "b", text: "Ein Geschäft ohne Verkäufer" },
          { id: "c", text: "Ein Laden für Umzugskartons" },
        ],
        answer: "a",
        explanation: "Kunden bringen eigene Behälter mit, um Plastikmüll zu vermeiden.",
      },
      {
        id: "q5",
        page: 3,
        label: "Meinung des Autors",
        prompt: "Der Autor ist der Ansicht, dass nachhaltiger Konsum im Alltag _____ ist.",
        type: "mcq",
        options: [
          { id: "a", text: "mit etwas Planung leicht umsetzbar" },
          { id: "b", text: "völlig unmöglich" },
          { id: "c", text: "nur für Millionäre bezahlbar" },
        ],
        answer: "a",
        explanation: "Der Autor zieht ein optimistisches Fazit für bewusste Lebensgewohnheiten.",
      },
      {
        id: "q6",
        page: 3,
        label: "Überschriftenzuordnung",
        prompt: "Welche Überschrift passt am besten zum Text?",
        type: "mcq",
        options: [
          { id: "a", text: "Gemeinsam gärtnern: Berlins grüne Oasen im Wandel" },
          { id: "b", text: "Warum Autos in Berlin unverzichtbar sind" },
          { id: "c", text: "Die Geschichte der Luftfahrt" },
        ],
        answer: "a",
        explanation: "Die Überschrift spiegelt den Schwerpunkt auf Gemeinschaftsgärten wider.",
      },
    ],
  },
  {
    id: "b1-lab-04-sprachbausteine-brief",
    level: "b1",
    index: 4,
    indexLabel: "LAB 04 · SPRACHBAUSTEINE B1",
    title: "telc B1 Sprachbausteine — Lückentext & Grammatik",
    subtitle: "Prüfungsrelevante Lückentextaufgaben im telc B1 Format: Feste Präpositionen, Relativpronomen, Konjunktiv II und Konnektoren.",
    badge: "SPRACHBAUSTEINE",
    topics: ["Sprachbausteine", "Lückentext", "Bewerbungsbrief", "Prüfungsformat"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    contentType: "exam_lesen",
    module: "03-hoeren-lesen",
    readingPassage:
      "AUFGABE: Lesen Sie den folgenden Text und schließen Sie die Lücken (1–6) im Antwortblatt rechts.\n\n" +
      "Sehr geehrte Frau Weber,\n\n" +
      "ich interessiere mich sehr [1] Ihre Stellenausschreibung als Krankenpfleger in Ihrer Berliner Klinik. Im Team arbeitet bereits eine frühere Kommilitonin von mir — das ist genau die Bewerberin, [2] Unterlagen bereits vollständig vorliegen.\n\n" +
      "Ein Kollege aus meinem Jahrgang spricht [3] fließend Deutsch als auch hervorragend Englisch, und genau diese sprachliche Sicherheit bringe auch ich durch meine B1-Vorbereitung mit. Ich [4] mich sehr über eine Einladung zum persönlichen Vorstellungsgespräch freuen.\n\n" +
      "[5] des starken Regens fand unser Kennenlerntreffen letzte Woche draußen auf dem Campus statt, und ich habe nun fest vor, im kommenden Semester zusätzlich Gesundheitsmanagement an der TU Berlin zu [6].\n\n" +
      "Mit freundlichen Grüßen\nSarbjit Kour",
    flashcards: [],
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Lücke 1: Feste Präposition",
        prompt: "Ich interessiere mich sehr _____ Ihre Stellenausschreibung als Krankenpfleger.",
        type: "mcq",
        options: [
          { id: "a", text: "für" },
          { id: "b", text: "über" },
          { id: "c", text: "an" },
        ],
        answer: "a",
        explanation: "Sich interessieren verlangt immer die Präposition 'für' (+ Akkusativ).",
      },
      {
        id: "q2",
        page: 1,
        label: "Lücke 2: Relativpronomen Genitiv",
        prompt: "Das ist die Bewerberin, _____ Unterlagen bereits vollständig vorliegen.",
        type: "mcq",
        options: [
          { id: "a", text: "deren" },
          { id: "b", text: "dessen" },
          { id: "c", text: "denen" },
        ],
        answer: "a",
        explanation: "Femininum im Genitiv Relativsatz: 'deren Unterlagen'.",
      },
      {
        id: "q3",
        page: 2,
        label: "Lücke 3: Doppelkonnektor",
        prompt: "Er spricht _____ fließend Deutsch als auch hervorragend Englisch.",
        type: "text",
        answer: ["sowohl"],
        explanation: "Das Paar lautet: 'sowohl ... als auch'.",
      },
      {
        id: "q4",
        page: 2,
        label: "Lücke 4: Konjunktiv II Wunsch",
        prompt: "Ich _____ mich sehr über eine Einladung zum Vorstellungsgespräch freuen.",
        type: "mcq",
        options: [
          { id: "a", text: "würde" },
          { id: "b", text: "werde" },
          { id: "c", text: "wurde" },
        ],
        answer: "a",
        explanation: "Höfliche Formulierung im Anschreiben: 'Ich würde mich sehr freuen'.",
      },
      {
        id: "q5",
        page: 3,
        label: "Lücke 5: Kausal vs. Konzessiv",
        prompt: "_____ des Regens fand das Straßenfest draußen statt. (trotz / wegen)",
        type: "text",
        answer: ["Trotz", "trotz"],
        explanation: "'Trotz' drückt das Zugeständnis (Konzession) mit Genitiv aus.",
      },
      {
        id: "q6",
        page: 3,
        label: "Lücke 6: Infinitiv mit zu",
        prompt: "Ich habe vor, im kommenden Semester an der TU Berlin zu _____ (studieren).",
        type: "text",
        answer: ["studieren"],
        explanation: "Konstruktion: vorhaben, ... zu studieren.",
      },
    ],
  },
  {
    id: "b1-lab-05-hoeren-vortrag",
    level: "b1",
    index: 5,
    indexLabel: "LAB 05 · VORTRAG & NOTIZEN",
    title: "B1 Hören Teil 3 — Kurzvortrag & Präsentation",
    subtitle: "Strukturierte Vorträge an der Hochschule Berlin verstehen, Notizentechnik, Gliederungsmarker erfassen.",
    badge: "AUDIO + 6 TASKS",
    topics: ["Hören Teil 3", "Vortrag", "Notizen", "Signalwörter"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/b1-lab-05-hoeren-vortrag.mp3",
    skill: "hoeren",
    contentType: "exam_hoeren",
    module: "03-hoeren-lesen",
    flashcards: [],
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Gliederungssignal",
        prompt: "Mit welchem Satzteil leitet der Referent den zweiten Hauptteil ein?",
        type: "mcq",
        options: [
          { id: "a", text: "'Kommen wir nun zum zweiten wesentlichen Aspekt...'" },
          { id: "b", text: "'Vielen Dank für Ihre Aufmerksamkeit.'" },
          { id: "c", text: "'Ich habe leider meine Folien vergessen.'" },
        ],
        answer: "a",
        explanation: "Typische Überleitung in deutschen Fachpräsentationen.",
      },
      {
        id: "q2",
        page: 1,
        label: "Inhaltliche Fakten",
        prompt: "Wie viele Studierende sind laut Vortrag an den Berliner Universitäten eingeschrieben?",
        type: "mcq",
        options: [
          { id: "a", text: "Rund 200.000 Studierende" },
          { id: "b", text: "Unter 10.000" },
          { id: "c", text: "Über eine Million" },
        ],
        answer: "a",
        explanation: "Berlin zählt etwa 200.000 eingeschriebene Studierende.",
      },
      {
        id: "q3",
        page: 2,
        label: "Zitierte Studie",
        prompt: "Welches Institut führte die genannte Arbeitsmarkterhebung durch?",
        type: "text",
        answer: ["IAB", "Institut für Arbeitsmarkt- und Berufsforschung"],
        explanation: "Das IAB erforscht regelmäßig den deutschen Fachkräftebedarf.",
      },
      {
        id: "q4",
        page: 2,
        label: "Empfehlung des Referenten",
        prompt: "Was empfiehlt der Dozent für die Prüfungsvorbereitung?",
        type: "mcq",
        options: [
          { id: "a", text: "Regelmäßige Lerngruppen und aktive Textzusammenfassungen" },
          { id: "b", text: "Nur in der Nacht vor der Prüfung zu lernen" },
          { id: "c", text: "Keine Fachliteratur zu lesen" },
        ],
        answer: "a",
        explanation: "Gemeinsames Lernen und eigene Exzerpte fördern den Wissenserhalt.",
      },
      {
        id: "q5",
        page: 3,
        label: "Begriffsdefinition",
        prompt: "Was versteht der Redner unter 'Interkultureller Kompetenz'?",
        type: "mcq",
        options: [
          { id: "a", text: "Die Fähigkeit, respektvoll und erfolgreich mit Menschen aus anderen Kulturen zusammenzuarbeiten" },
          { id: "b", text: "Das Auswendiglernen von Wörterbüchern" },
          { id: "c", text: "Den Kauf von Souvenirs" },
        ],
        answer: "a",
        explanation: "Interkulturelle Kompetenz meint empathisches und zielgerichtetes Agieren im diversen Umfeld.",
      },
      {
        id: "q6",
        page: 3,
        label: "Fazit der Präsentation",
        prompt: "Welches Schlusswort wählt der Redner?",
        type: "text",
        answer: ["Ich bedanke mich für Ihre Aufmerksamkeit", "Vielen Dank für Ihre Aufmerksamkeit"],
        explanation: "Klassischer Abschluss: 'Ich bedanke mich für Ihre Aufmerksamkeit und freue mich auf Ihre Fragen'.",
      },
    ],
  },
  {
    id: "b1-lab-06-lesen-anzeigen-suche",
    level: "b1",
    index: 6,
    indexLabel: "LAB 06 · SELEKTIVES LESEN",
    title: "B1 Lesen Teil 2 — Anzeigen & Kriterienabgleich",
    subtitle: "Stellenangebote, Weiterbildungsanzeigen und Wohnungsgesuche mit Bewerberprofilen exakt abgleichen.",
    badge: "ANZEIGENABGLEICH",
    topics: ["Lesen Teil 2", "Kriterien", "Stellenanzeigen", "Selektiv"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    contentType: "exam_lesen",
    module: "03-hoeren-lesen",
    readingPassage:
      "ANZEIGENBOARD BERLIN — Kriterienabgleich (Lesen Teil 2)\n\n" +
      "Anzeige A · Seniorenresidenz Havelblick (Berlin-Spandau)\n" +
      "Wir suchen ab sofort zuverlässige Unterstützung für die Wochenenddienste in der Pflegeassistenz (20 Std/Woche, Teilzeit). Ideal für Quereinsteiger und Studierende. Extras: kostenloses Deutschlandticket (Jobticket) und betriebliche Altersvorsorge.\n\n" +
      "Anzeige B · GTF Abendakademie Berlin\n" +
      "Intensivkurs Medizinische Fachsprache B2 Online (Mo & Mi, 18:30–21:00 Uhr). Zielgruppe: Internationale Pflegekräfte und Ärztinnen, die berufsbegleitend abends trainieren möchten.\n\n" +
      "Anzeige C · Klinikverbund Nord\n" +
      "Gesucht: Pflegefachkraft in Vollzeit (40 Std/Woche) im rotierenden 3-Schicht-System inklusive regelmäßiger Nachtschichten. Bewerbungsfrist: 30. November (spätere Einsendungen können im Auswahlverfahren nicht berücksichtigt werden). Ihre Unterlagen richten Sie bitte direkt an unsere Personalabteilung, Frau Schneider.",
    flashcards: [],
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Profilabgleich Kandidat 1",
        prompt: "Kandidat A sucht eine Teilzeitstelle als Pflegehelfer am Wochenende in Berlin-Spandau. Welche Anzeige passt?",
        type: "mcq",
        options: [
          { id: "a", text: "Seniorenresidenz Havelblick: Wochenenddienst Pflegeassistenz (20 Std/Woche)" },
          { id: "b", text: "IT-Systemhaus: Vollzeit Softwareentwickler" },
          { id: "c", text: "Bäckerei Frühaufsteher: Montag bis Freitag 4 Uhr morgens" },
        ],
        answer: "a",
        explanation: "Anzeige A deckt sowohl Tätigkeit, Teilzeitumfang als auch den Einsatzort exakt ab.",
      },
      {
        id: "q2",
        page: 1,
        label: "Profilabgleich Kandidat 2",
        prompt: "Studentin B sucht einen Intensivkurs für medizinische Fachsprache ab 18:00 Uhr. Welche Option passt?",
        type: "mcq",
        options: [
          { id: "a", text: "GTF Abendakademie: Fachsprache Medizin B2 Online (Mo/Mi 18:30–21:00)" },
          { id: "b", text: "Volkshochschule: Spanisch für Urlauber am Samstagmorgen" },
          { id: "c", text: "Universitätskurs: Biochemie Vollzeit tagsüber" },
        ],
        answer: "a",
        explanation: "Das GTF Abendseminar passt zeitlich und fachlich zu 100 %.",
      },
      {
        id: "q3",
        page: 2,
        label: "Kriterienausschluss",
        prompt: "Warum passt Anzeige C (Vollzeit im 3-Schicht-System) NICHT für eine alleinerziehende Mutter ohne Kinderbetreuung abends?",
        type: "mcq",
        options: [
          { id: "a", text: "Wegen der Nachtschichten und unvereinbaren Arbeitszeiten" },
          { id: "b", text: "Weil der Lohn zu hoch ist" },
          { id: "c", text: "Weil keine Uniform gestellt wird" },
        ],
        answer: "a",
        explanation: "Nachtschichten kollidieren mit der fehlenden Abendbetreuung.",
      },
      {
        id: "q4",
        page: 2,
        label: "Vergütung & Extras",
        prompt: "Welche Zusatzleistung bietet das Krankenhaus laut Anzeige?",
        type: "text",
        answer: ["Jobticket", "Deutschlandticket", "Betriebliche Altersvorsorge", "Weiterbildungsbudget"],
        explanation: "Viele Kliniken werben mit ÖPNV-Jobtickets und Fortbildungszuschüssen.",
      },
      {
        id: "q5",
        page: 3,
        label: "Bewerbungsfrist",
        prompt: "Die Anzeige verlangt Bewerbungen bis zum 30. November. Was passiert mit späteren Einsendungen?",
        type: "mcq",
        options: [
          { id: "a", text: "Sie werden im Auswahlverfahren meist nicht mehr berücksichtigt." },
          { id: "b", text: "Sie erhalten automatisch den Job." },
          { id: "c", text: "Man muss eine Geldstrafe zahlen." },
        ],
        answer: "a",
        explanation: "Fristversäumnisse führen im Regelfall zum Ausschluss aus dem Bewerbungsverfahren.",
      },
      {
        id: "q6",
        page: 3,
        label: "Kontaktperson",
        prompt: "An wen sind die Unterlagen laut Text zu richten?",
        type: "text",
        answer: ["Personalabteilung", "Frau Schneider", "Personalabteilung Frau Schneider"],
        explanation: "Ansprechpartnerin ist die zuständige Recruiterin Frau Schneider.",
      },
    ],
  },
  {
    id: "b1-lab-07-schreiben-redemittel",
    level: "b1",
    index: 7,
    indexLabel: "LAB 07 · SCHREIBEN B1",
    title: "B1 Schreiben — Formelle Beschwerde & Bitte",
    subtitle: "Standardisierte Goethe/telc Schreibbausteine: Betreff, formelle Anrede, Begründung, Lösungsvorschlag, Grußformel.",
    badge: "SCHREIBTRAINING",
    topics: ["B1 Schreiben", "Beschwerdebrief", "DIN Norm", "Redemittel"],
    pages: 4,
    audioUrl: "",
    skill: "schreiben",
    contentType: "exam_schreiben",
    module: "04-modelltests",
    readingPassage:
      "PRÜFUNGSAUFGABE B1 SCHREIBEN · FORMELLE BESCHWERDE (DIN 5008)\n\n" +
      "Situation: Sie haben online ein neues Laptop-Modell bestellt, doch bei der Lieferung ist das Gerät defekt. Sie kennen den Namen der Sachbearbeiterin oder des Sachbearbeiters nicht.\n\n" +
      "Schreiben Sie eine formelle Beschwerde nach Goethe/telc B1 Standard:\n" +
      "1. Verwenden Sie eine sachliche, anonyme Anrede und eine klare Reklamationseinleitung.\n" +
      "2. Setzen Sie eine konkrete Frist (z. B. bis zum 15. Oktober), um den Mangel zu beheben oder zu beseitigen.\n" +
      "3. Begründen Sie Ihre Forderung (Umtausch) mit einem Kausalkonnektor und weisen Sie auf den möglichen Vertragsrücktritt hin.\n" +
      "4. Beachten Sie beim Schlussgruß ('Mit freundlichen Grüßen') die deutsche Zeichensetzungsregel ohne Komma.",
    flashcards: [],
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Formelle Anrede unbekannt",
        prompt: "Wie lautet die korrekte formelle Anrede, wenn der Name des Empfängers nicht bekannt ist?",
        type: "text",
        answer: ["Sehr geehrte Damen und Herren", "Sehr geehrte Damen und Herren,"],
        explanation: "'Sehr geehrte Damen und Herren' ist die universelle formelle Anrede.",
      },
      {
        id: "q2",
        page: 1,
        label: "Einleitung Beschwerde",
        prompt: "Welche Formulierung leitet eine Reklamation professionell ein?",
        type: "mcq",
        options: [
          { id: "a", text: "Hiermit muss ich mich leider über den mangelhaften Service beschweren." },
          { id: "b", text: "Ihr seid alle total unfreundlich!" },
          { id: "c", text: "Ich schreibe, weil mir langweilig ist." },
        ],
        answer: "a",
        explanation: "Sachlich und bestimmt: 'Hiermit muss ich mich leider über ... beschweren'.",
      },
      {
        id: "q3",
        page: 2,
        label: "Fristsetzung zur Nachbesserung",
        prompt: "Ergänzen Sie den juristisch korrekten Ausdruck: 'Ich bitte Sie, den Mangel bis zum 15. Oktober zu _____.'",
        type: "text",
        answer: ["beheben", "beseitigen"],
        explanation: "Mängel werden behoben oder beseitigt.",
      },
      {
        id: "q4",
        page: 2,
        label: "Kausalkonnektor 'deshalb'",
        prompt: "Das gelieferte Gerät ist defekt. _____ fordere ich einen kostenlosen Umtausch.",
        type: "text",
        answer: ["Deshalb", "Daher", "Deswegen"],
        explanation: "Deshalb/Daher drückt die logische Folge im Hauptsatz aus (Verb folgt sofort).",
      },
      {
        id: "q5",
        page: 3,
        label: "Rücktrittsandrohung",
        prompt: "Was schreibt man, falls der Verkäufer nicht fristgerecht reagiert?",
        type: "mcq",
        options: [
          { id: "a", text: "Andernfalls sehe ich mich gezwungen, vom Vertrag zurückzutreten." },
          { id: "b", text: "Dann rufe ich die Polizei." },
          { id: "c", text: "Es ist mir eigentlich egal." },
        ],
        answer: "a",
        explanation: "'Andernfalls trete ich vom Vertrag zurück' ist die standardisierte Rechtsfolge.",
      },
      {
        id: "q6",
        page: 3,
        label: "Schlussgruß",
        prompt: "Welcher Buchstabe folgt nach 'Mit freundlichen Grüßen' im deutschen Brief?",
        type: "mcq",
        options: [
          { id: "a", text: "Kein Komma, direkt die handschriftliche Unterschrift in die nächste Zeile" },
          { id: "b", text: "Immer ein Komma" },
          { id: "c", text: "Ein Ausrufezeichen" },
        ],
        answer: "a",
        explanation: "Im Deutschen steht nach der Grußformel KEIN Komma (anders als im Englischen).",
      },
    ],
  },
  {
    id: "b1-lab-08-sprechen-praesentation",
    level: "b1",
    index: 8,
    indexLabel: "LAB 08 · MÜNDLICHE PRÜFUNG",
    title: "B1 Sprechen Teil 2 — Thema Präsentieren",
    subtitle: "5-Stufen-Präsentation: Thema vorstellen, persönliche Erfahrung, Heimatland, Vor- und Nachteile, eigenes Fazit.",
    badge: "SPRECHTRAINING B1",
    topics: ["Sprechen Teil 2", "Präsentation", "Redemittel", "Struktur"],
    pages: 4,
    audioUrl: "",
    skill: "sprechen",
    contentType: "exam_sprechen",
    module: "04-modelltests",
    readingPassage:
      "PRÜFUNGSAUFGABE B1 SPRECHEN TEIL 2 · THEMA PRÄSENTIEREN (ca. 3–4 Minuten)\n\n" +
      "Struktur der 5 Folien:\n" +
      "• Stufe 1: Thema vorstellen ('Das Thema meiner heutigen Präsentation lautet...')\n" +
      "• Stufe 2: Persönliche Erfahrungen ('Aus meiner persönlichen Erfahrung kann ich berichten, dass...')\n" +
      "• Stufe 3: Situation im Heimatland (Vergleich mit Indien / Heimatland)\n" +
      "• Stufe 4: Vor- und Nachteile ('Einerseits ... andererseits ...')\n" +
      "• Stufe 5: Fazit & Übergabe an die Prüfer ('Damit bin ich am Ende meiner Präsentation. Haben Sie noch Fragen?')",
    flashcards: [],
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Stufe 1: Themeneinstieg",
        prompt: "Welche Redemittel eignen sich zur Vorstellung des Themas?",
        type: "mcq",
        options: [
          { id: "a", text: "'Das Thema meiner heutigen Präsentation lautet...'" },
          { id: "b", text: "'Ich weiß eigentlich gar nichts über das Thema.'" },
          { id: "c", text: "'Können wir lieber über Fußball sprechen?'" },
        ],
        answer: "a",
        explanation: "Klarer, souveräner Start: 'Das Thema meiner heutigen Präsentation lautet...'.",
      },
      {
        id: "q2",
        page: 1,
        label: "Stufe 2: Eigene Erfahrung",
        prompt: "Ergänzen Sie: 'Aus meiner persönlichen _____ kann ich berichten, dass...'",
        type: "text",
        answer: ["Erfahrung"],
        explanation: "'Aus meiner persönlichen Erfahrung...' leitet Stufe 2 ein.",
      },
      {
        id: "q3",
        page: 2,
        label: "Stufe 3: Situation im Heimatland",
        prompt: "Wie leitet man den Vergleich mit Indien oder dem Heimatland ein?",
        type: "mcq",
        options: [
          { id: "a", text: "'In meinem Heimatland Indien ist die Situation anders...'" },
          { id: "b", text: "'Indien ist sehr weit weg auf der Karte.'" },
          { id: "c", text: "'Niemand interessiert sich für andere Länder.'" },
        ],
        answer: "a",
        explanation: "Die Prüfer bewerten den interkulturellen Vergleich mit dem Heimatland gezielt.",
      },
      {
        id: "q4",
        page: 2,
        label: "Stufe 4: Vor- und Nachteile",
        prompt: "Ergänzen Sie das Gegensatzpaar: 'Einerseits überwiegen die Vorteile, _____ gibt es auch Risiken.'",
        type: "text",
        answer: ["andererseits"],
        explanation: "Das rhetorische Konnektorenpaar lautet: 'einerseits ... andererseits'.",
      },
      {
        id: "q5",
        page: 3,
        label: "Stufe 5: Eigenes Fazit",
        prompt: "Wie formuliert man die persönliche Abschlussmeinung?",
        type: "mcq",
        options: [
          { id: "a", text: "'Meiner Meinung nach sollte jeder selbst entscheiden...'" },
          { id: "b", text: "'Ich habe jetzt keine Lust mehr zu reden.'" },
          { id: "c", text: "'Jetzt sind Sie an der Reihe.'" },
        ],
        answer: "a",
        explanation: "'Meiner Meinung nach...' oder 'Zusammenfassend möchte ich betonen...' leitet das Fazit ein.",
      },
      {
        id: "q6",
        page: 3,
        label: "Abschluss & Fragerunde",
        prompt: "Was sagt der Kandidat am Ende der Präsentation zu den Prüfern?",
        type: "mcq",
        options: [
          { id: "a", text: "'Damit bin ich am Ende meiner Präsentation. Haben Sie noch Fragen?'" },
          { id: "b", text: "'Geben Sie mir bitte sofort die Note 1.'" },
          { id: "c", text: "'Tschüss, ich gehe jetzt.'" },
        ],
        answer: "a",
        explanation: "Die offizielle Aufforderung zur Fragerunde schließt Prüfungsteil 2 ab.",
      },
    ],
  },
  {
    id: "b1-lab-09-diskussion-argumente",
    level: "b1",
    index: 9,
    indexLabel: "LAB 09 · DISKUSSION & PLANUNG",
    title: "B1 Sprechen Teil 3 — Gemeinsam Planen & Verhandeln",
    subtitle: "Prüfungsdialog zu zweit: Vorschläge unterbreiten, höflich widersprechen, Termine vereinbaren, Kompromisse finden.",
    badge: "MÜNDLICHE DISKUSSION",
    topics: ["Sprechen Teil 3", "Planung", "Kompromiss", "Gegenargumente"],
    pages: 4,
    audioUrl: "",
    skill: "sprechen",
    contentType: "exam_sprechen",
    module: "04-modelltests",
    readingPassage:
      "PRÜFUNGSAUFGABE B1 SPRECHEN TEIL 3 · GEMEINSAM ETWAS PLANEN\n\n" +
      "Situation: Ihre Sprachkursgruppe möchte am Wochenende eine kleine Abschiedsfeier organisieren. Planen Sie gemeinsam mit Ihrem Prüfungspartner:\n" +
      "• Wann und wo treffen Sie sich?\n" +
      "• Wer übernimmt Getränke, Essen und Musik?\n" +
      "• Reagieren Sie höflich auf Vorschläge Ihres Partners und fassen Sie die Einigung am Ende klar zusammen.",
    flashcards: [],
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Vorschlag machen",
        prompt: "Wie schlägt man dem Partner höflich eine Idee vor?",
        type: "mcq",
        options: [
          { id: "a", text: "'Was hältst du davon, wenn wir uns am Samstag um 14 Uhr treffen?'" },
          { id: "b", text: "'Du machst, was ich sage!'" },
          { id: "c", text: "'Mir ist alles egal.'" },
        ],
        answer: "a",
        explanation: "'Was hältst du davon, wenn...' lädt den Partner partnerschaftlich ein.",
      },
      {
        id: "q2",
        page: 1,
        label: "Höflich widersprechen",
        prompt: "Ihr Partner schlägt etwas vor, das Ihnen nicht passt. Was erwidern Sie?",
        type: "mcq",
        options: [
          { id: "a", text: "'Da bin ich etwas skeptisch. Wie wäre es stattdessen mit...?'" },
          { id: "b", text: "'Das ist eine dumme Idee!'" },
          { id: "c", text: "'Nein, schweig jetzt.'" },
        ],
        answer: "a",
        explanation: "Höflicher Einwand mit sofortigem Gegenvorschlag bringt maximale Prüfungspunkte.",
      },
      {
        id: "q3",
        page: 2,
        label: "Zustimmung ausdrücken",
        prompt: "Ergänzen Sie: 'Das ist ein hervorragender _____! So machen wir es.'",
        type: "text",
        answer: ["Vorschlag", "Gedanke", "Einfall"],
        explanation: "'Das ist ein hervorragender Vorschlag!' signalisiert Einigung.",
      },
      {
        id: "q4",
        page: 2,
        label: "Aufgabenteilung",
        prompt: "Wie vereinbart man die Arbeitsteilung für eine Party?",
        type: "mcq",
        options: [
          { id: "a", text: "'Ich übernehme die Getränke, kümmerst du dich um das Essen?'" },
          { id: "b", text: "'Du bezahlst alles allein.'" },
          { id: "c", text: "'Niemand muss etwas tun.'" },
        ],
        answer: "a",
        explanation: "Klare Zuweisung mit Rückfrage demonstriert Teamfähigkeit.",
      },
      {
        id: "q5",
        page: 3,
        label: "Zeitliche Einigung",
        prompt: "Ergänzen Sie: 'Passt es _____ am Sonntagvormittag?' (du im Dativ)",
        type: "text",
        answer: ["dir"],
        explanation: "Die Wendung lautet: 'Passt es dir?'.",
      },
      {
        id: "q6",
        page: 3,
        label: "Ergebnissicherung",
        prompt: "Wie fasst man die gemeinsame Planung am Ende zusammen?",
        type: "mcq",
        options: [
          { id: "a", text: "'Super, dann halten wir fest: Ich kaufe ein und wir sehen uns Samstag um 14 Uhr.'" },
          { id: "b", text: "'Ich habe alles wieder vergessen.'" },
          { id: "c", text: "'Die Prüfung ist vorbei, gehen wir.'" },
        ],
        answer: "a",
        explanation: "Die kurze Zusammenfassung ('Dann halten wir fest...') schließt Teil 3 perfekt ab.",
      },
    ],
  },
  {
    id: "b1-lab-10-vollsimulation-b1",
    level: "b1",
    index: 10,
    indexLabel: "LAB 10 · B1 GENERALPROBE",
    title: "B1 Vollsimulation — Goethe / telc Generalprobe",
    subtitle: "Komplette simulierte Prüfungseinheit mit Lesen, Hören, Sprachbausteinen und detaillierter Punktematrix.",
    badge: "EXAM GENERALPROBE",
    topics: ["B1 Volltest", "Zeitmanagement", "Punktematrix", "Goethe Zertifikat"],
    pages: 4,
    audioUrl: "",
    skill: "allround",
    contentType: "exam_lesen",
    module: "04-modelltests",
    readingPassage:
      "OFFIZIELLE PRÜFUNGSORDNUNG & GENERALPROBE · GOETHE / TELC B1\n\n" +
      "• Bestehensgrenze: In jedem Prüfungsteil (Lesen, Hören, Schreiben, Sprechen) müssen mindestens 60 % der Gesamtpunkte erreicht werden.\n" +
      "• Zeitvorgabe Lesen: 65 Minuten für alle fünf Teile inklusive Übertragungszeit auf den offiziellen Antwortbogen.\n" +
      "• Hilfsmittelverbot: Zweisprachige Wörterbücher, Smartphones und Notizzettel sind im Prüfungsraum strengstens untersagt.\n" +
      "• Bewertung & Visum: Gewertet werden ausschließlich Ihre Markierungen auf dem Antwortbogen. Offizielle Zertifikate verfallen formal nicht, deutsche Botschaften prüfen jedoch meist eine Aktualität unter 1–2 Jahren.",
    flashcards: [],
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Bestehensgrenze",
        prompt: "Wie viel Prozent der Gesamtpunkte muss man im Goethe/telc B1 Test mindestens erreichen, um zu bestehen?",
        type: "mcq",
        options: [
          { id: "a", text: "Mindestens 60 % in jedem Prüfungsteil" },
          { id: "b", text: "Mindestens 30 %" },
          { id: "c", text: "95 %" },
        ],
        answer: "a",
        explanation: "Die offizielle Bestehensgrenze liegt bei 60 % der Maximalpunktzahl.",
      },
      {
        id: "q2",
        page: 1,
        label: "Zeitmanagement Lesen",
        prompt: "Wie viele Minuten stehen für das B1 Leseverstehen insgesamt zur Verfügung?",
        type: "text",
        answer: ["65", "65 Minuten", "65 min"],
        explanation: "Für das Modul Lesen stehen regulär 65 Minuten zur Verfügung.",
      },
      {
        id: "q3",
        page: 2,
        label: "Prüfungsstrategie",
        prompt: "Was sollte man tun, wenn man bei einer Hörverstehensaufgabe ein Wort nicht versteht?",
        type: "mcq",
        options: [
          { id: "a", text: "Konzentriert weiterhören und auf den Gesamtzusammenhang achten" },
          { id: "b", text: "Sofort den Test abbrechen" },
          { id: "c", text: "Den Prüfer laut unterbrechen" },
        ],
        answer: "a",
        explanation: "Selektives Verstehen bedeutet, Schlüsselbegriffe zu erfassen und sich nicht blockieren zu lassen.",
      },
      {
        id: "q4",
        page: 2,
        label: "Antwortbogen Übertrag",
        prompt: "Werden Notizen auf dem Aufgabenblatt bewertet oder nur der offizielle Antwortbogen?",
        type: "mcq",
        options: [
          { id: "a", text: "Nur die Markierungen auf dem offiziellen Antwortbogen zählen" },
          { id: "b", text: "Das Aufgabenblatt wird gewertet" },
          { id: "c", text: "Beide Blätter zählen gleich" },
        ],
        answer: "a",
        explanation: "Ausschließlich der optisch gescannte Antwortbogen wird für das Testergebnis herangezogen.",
      },
      {
        id: "q5",
        page: 3,
        label: "Wörterbuchnutzung",
        prompt: "Sind zweisprachige Wörterbücher in der Goethe/telc B1 Prüfung erlaubt?",
        type: "mcq",
        options: [
          { id: "a", text: "Nein, keine Wörterbücher oder Handys erlaubt" },
          { id: "b", text: "Ja, unbegrenzt" },
          { id: "c", text: "Nur mit Genehmigung des Lehrers" },
        ],
        answer: "a",
        explanation: "In B1 Prüfungen sind keinerlei Hilfsmittel zugelassen.",
      },
      {
        id: "q6",
        page: 3,
        label: "Zertifikatsgültigkeit",
        prompt: "Wie lange ist ein offizielles Goethe- oder telc-Zertifikat für das deutsche Visum gültig?",
        type: "mcq",
        options: [
          { id: "a", text: "Das Zertifikat ist lebenslang gültig (Botschaften fordern meist Aktualität < 1–2 Jahre)" },
          { id: "b", text: "Nur 3 Monate" },
          { id: "c", text: "Nur eine Woche" },
        ],
        answer: "a",
        explanation: "Das Zertifikat verfällt formal nicht, Botschaften prüfen meist Aktualität binnen 1–2 Jahren.",
      },
    ],
  },
  {
    id: "b1-lab-11-wohnungssuche-mietvertrag",
    level: "b1",
    index: 11,
    indexLabel: "LAB 11 · GOETHE/TELC B1",
    title: "B1 Lesen & Sprachbausteine — Wohnungssuche und Mietvertrag in Deutschland",
    subtitle: "Realistischer B1-Text & Vermieter-E-Mail mit 6 Goethe/telc-Prüfungsfragen (Richtig/Falsch & Sprachbausteine) inkl. klarer Erklärungen.",
    badge: "DAILY LAB #1 · GOETHE/TELC",
    topics: ["Wohnungssuche Berlin", "Mietvertrag & Kaution", "Lesen Richtig/Falsch", "Sprachbausteine B1"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    contentType: "exam_lesen",
    module: "03-hoeren-lesen",
    readingPassage:
      "TEIL 1 · LESEN (GOETHE / TELC B1 — RICHTIG ODER FALSCH?)\n\n" +
      "Von: vermietung@spreeblick-hausverwaltung.de\n" +
      "An: priya.patel@example.de\n" +
      "Betreff: Informationen zur 2-Zimmer-Wohnung in Berlin-Tempelhof (Objekt-Nr. TH-408)\n\n" +
      "Sehr geehrte Frau Patel,\n\n" +
      "vielen Dank für Ihr Interesse an unserer hellen 2-Zimmer-Wohnung (58 m², 3. OG mit Balkon) in Berlin-Tempelhof. " +
      "Vor dem Besichtigungstermin am kommenden Donnerstag um 17:00 Uhr möchten wir Ihnen alle wichtigen Konditionen des Mietvertrags transparent mitteilen:\n\n" +
      "Die monatliche Kaltmiete beträgt 790,00 Euro. Hinzu kommt eine Nebenkosten-Vorauszahlung von 180,00 Euro für Heizung, Warmwasser, Müllabfuhr und Hausreinigung. " +
      "Somit liegt die gesamte Warmmiete bei 970,00 Euro monatlich. Bitte beachten Sie, dass Strom und Internet nicht in den Nebenkosten enthalten sind und von der Mieterin selbst bei einem Anbieter angemeldet werden müssen.\n\n" +
      "Die gesetzliche Mietkaution beträgt drei Nettokaltmieten (2.370,00 Euro). Gemäß deutschem Mietrecht (§ 551 BGB) müssen Sie diesen Betrag nicht auf einmal zahlen, " +
      "sondern können die Kaution bequem in drei gleichen monatlichen Raten überweisen — die erste Rate ist zu Beginn des Mietverhältnisses fällig.\n\n" +
      "Der Mietvertrag ist unbefristet mit der gesetzlichen Kündigungsfrist von drei Monaten. Selbstverständlich erhalten Sie nach Schlüsselübergabe umgehend die " +
      "Wohnungsgeberbestätigung, damit Sie Ihren Wohnsitz innerhalb von 14 Tagen beim Berliner Bürgeramt anmelden können. Zur Besichtigung bringen Sie bitte eine aktuelle " +
      "SCHUFA-Bonitätsauskunft, die letzten drei Gehaltsabrechnungen sowie Ihren Ausweis mit.\n\n" +
      "Mit freundlichen Grüßen\n" +
      "Hausverwaltung Spreeblick GmbH\n\n" +
      "────────────────────────────────────────────────────────\n" +
      "TEIL 2 · SPRACHBAUSTEINE (LÜCKENTEXT — ANTWORT-E-MAIL AN DIE HAUSVERWALTUNG)\n\n" +
      "Sehr geehrte Damen und Herren,\n\n" +
      "herzlichen Dank für Ihre schnelle Rückmeldung und die ausführlichen Informationen zur Wohnung in Tempelhof. " +
      "Ich interessiere mich sehr für das Objekt, [Lücke 4] die Wohnung sowohl ruhig gelegen ist als auch eine hervorragende U-Bahn-Anbindung hat.\n\n" +
      "[Lücke 5] meines aktuellen Wohnortwechsels liegen mir bereits alle gewünschten Unterlagen — einschließlich der SCHUFA-Auskunft und meiner Arbeitsbescheinigung — vollständig vor.\n\n" +
      "Über eine kurze Bestätigung des Besichtigungstermins am Donnerstag um 17:00 Uhr [Lücke 6] ich mich sehr freuen.\n\n" +
      "Mit freundlichen Grüßen\n" +
      "Priya Patel",
    flashcards: [],
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Lesen · Aufgabe 1 (Richtig / Falsch)",
        prompt: "Aussage: Die gesamte Mietkaution von 2.370 Euro muss laut E-Mail auf einmal vor der Schlüsselübergabe überwiesen werden.",
        type: "mcq",
        options: [
          { id: "a", text: "Richtig" },
          { id: "b", text: "Falsch" },
        ],
        answer: "b",
        explanation:
          "FALSCH. Im Text steht ausdrücklich: „Sie müssen diesen Betrag nicht auf einmal zahlen, sondern können die Kaution bequem in drei gleichen monatlichen Raten überweisen.“ | English: False — under § 551 BGB tenants have the legal right to pay the deposit in 3 equal monthly installments. | Hinglish: Galat (Falsch)! Email mein likha hai ki Kaution ek saath nahi, balki 3 equal monthly installments (Raten) mein pay kar sakte hain.",
      },
      {
        id: "q2",
        page: 1,
        label: "Lesen · Aufgabe 2 (Richtig / Falsch)",
        prompt: "Aussage: In der monatlichen Warmmiete von 970 Euro sind sowohl die Heizkosten als auch die Stromkosten bereits enthalten.",
        type: "mcq",
        options: [
          { id: "a", text: "Richtig" },
          { id: "b", text: "Falsch" },
        ],
        answer: "b",
        explanation:
          "FALSCH. Heizung und Warmwasser sind in den Nebenkosten enthalten, aber Strom und Internet müssen separat bei einem Anbieter angemeldet werden. | English: False — electricity (Strom) and internet are NOT included in Warmmiete and require separate contracts. | Hinglish: Galat (Falsch)! Warmmiete mein heating include hai, lekin Strom (electricity) aur Internet alag se register karne padte hain.",
      },
      {
        id: "q3",
        page: 2,
        label: "Lesen · Aufgabe 3 (Richtig / Falsch)",
        prompt: "Aussage: Nach dem Einzug stellt die Hausverwaltung eine Wohnungsgeberbestätigung für die Anmeldung beim Bürgeramt aus.",
        type: "mcq",
        options: [
          { id: "a", text: "Richtig" },
          { id: "b", text: "Falsch" },
        ],
        answer: "a",
        explanation:
          "RICHTIG. Im letzten Absatz bestätigt die Hausverwaltung, dass die Wohnungsgeberbestätigung nach der Schlüsselübergabe umgehend für die 14-tägige Bürgeramt-Anmeldung ausgestellt wird. | English: True — the landlord confirmation (Wohnungsgeberbestätigung) is issued right after key handover for city registration. | Hinglish: Sahi (Richtig)! Key handover ke baad landlord Wohnungsgeberbestätigung deta hai, jo Berlin Anmeldung ke liye zaroori hai.",
      },
      {
        id: "q4",
        page: 2,
        label: "Sprachbausteine · Lücke 4 (Konnektor)",
        prompt: "Wählen Sie das passende Wort für [Lücke 4]: „Ich interessiere mich sehr für das Objekt, _____ die Wohnung sowohl ruhig gelegen ist als auch eine hervorragende U-Bahn-Anbindung hat.“",
        type: "mcq",
        options: [
          { id: "a", text: "weil" },
          { id: "b", text: "deshalb" },
          { id: "c", text: "obwohl" },
        ],
        answer: "a",
        explanation:
          "„weil“ nennt den Grund (Kausalsatz) und stellt das konjugierte Verb (‚ist‘ / ‚hat‘) ans Satzende. ‚deshalb‘ bräuchte Verbposition 2; ‚obwohl‘ drückt einen Gegensatz aus. | English: 'weil' introduces a causal subordinate clause (verb at the end). | Hinglish: Reason batane ke liye 'weil' lagta hai aur iske baad conjugated verb sentence ke end mein jaata hai.",
      },
      {
        id: "q5",
        page: 3,
        label: "Sprachbausteine · Lücke 5 (Genitiv-Präposition)",
        prompt: "Wählen Sie die passende Präposition für [Lücke 5]: „_____ meines aktuellen Wohnortwechsels liegen mir bereits alle gewünschten Unterlagen vollständig vor.“",
        type: "mcq",
        options: [
          { id: "a", text: "Trotz" },
          { id: "b", text: "Wegen" },
          { id: "c", text: "Während" },
        ],
        answer: "a",
        explanation:
          "„Trotz“ (+ Genitiv: meines Wohnortwechsels) drückt einen unerwarteten Gegensatz (Konzession) aus: Obwohl sie gerade umzieht, hat sie trotzdem schon alle Unterlagen bereit. | English: 'Trotz + Genitive' means 'despite' — expressing contrast. | Hinglish: Contrast dikhane ke liye 'Trotz' (+ Genitiv) use hota hai — 'relocation ke bawajood saare documents ready hain'.",
      },
      {
        id: "q6",
        page: 3,
        label: "Sprachbausteine · Lücke 6 (Konjunktiv II Höflichkeit)",
        prompt: "Wählen Sie das richtige Hilfsverb für [Lücke 6]: „Über eine kurze Bestätigung des Besichtigungstermins _____ ich mich sehr freuen.“",
        type: "mcq",
        options: [
          { id: "a", text: "würde" },
          { id: "b", text: "werde" },
          { id: "c", text: "hätte" },
        ],
        answer: "a",
        explanation:
          "Die feste höfliche B1-Schlussformel lautet: „Über … würde ich mich sehr freuen.“ (Konjunktiv II: würde + Infinitiv ‚freuen‘). | English: Standard polite B1 closing formula: 'würde + sich freuen'. | Hinglish: Formal email close karne ke liye 'Über ... würde ich mich sehr freuen' golden B1 Redemittel hai.",
      },
    ],
  },
  ...B1_EXPANSION_LABS,
];

// ─────────────────────────────────────────────────────────────────────────────
// LEVEL B2: 10 PROFESSIONAL EXAM LABS (HÖREN & LESEN)
// ─────────────────────────────────────────────────────────────────────────────
const B2_CORE_LABS_RAW: RawExamLabMeta[] = [
  {
    id: "b2-lab-01-beruf-arbeitswelt",
    level: "b2",
    index: 1,
    indexLabel: "LAB 01 · B2 MEETING & MANAGEMENT",
    title: "Berufliche Kommunikation & Teambesprechung",
    subtitle: "Professionelle Meetings im Unternehmen moderieren, Feedbackregeln anwenden und Tagesordnungen strukturieren.",
    badge: "B2 BUSINESS GERMAN",
    topics: ["B2 Meeting", "Feedback", "Agile Standup", "Geschäftsdeutsch"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/b2-lab-01-beruf-arbeitswelt.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Meeting Moderation",
        prompt: "Welche Redewendung eröffnet eine formelle Unternehmenssitzung professionell?",
        type: "mcq",
        options: [
          { id: "a", text: "'Ich begrüße Sie alle herzlich zu unserer heutigen Projektabstimmung.'" },
          { id: "b", text: "'Hallo Leute, reden wir schnell und gehen dann heim.'" },
          { id: "c", text: "'Wer hat Lust anzufangen?'" },
        ],
        answer: "a",
        explanation: "Strukturierte Begrüßung mit Nennung des Ziels ist die professionelle Norm.",
      },
      {
        id: "q2",
        page: 1,
        label: "Tagesordnungspunkt einleiten",
        prompt: "Ergänzen Sie: 'Lassen Sie uns nun zum nächsten _____ übergehen.'",
        type: "text",
        answer: ["Tagesordnungspunkt", "Punkt", "TOP"],
        explanation: "In offiziellen Meetings arbeitet man nach der Tagesordnung (TOP).",
      },
      {
        id: "q3",
        page: 2,
        label: "Konstruktives Feedback",
        prompt: "Welche Formulierung entspricht den Regeln professionellen Feedbacks nach B2-Standard?",
        type: "mcq",
        options: [
          { id: "a", text: "'Mir ist aufgefallen, dass die Berichte verspätet eintrafen. Wie können wir den Ablauf optimieren?'" },
          { id: "b", text: "'Sie arbeiten viel zu langsam und fehlerhaft!'" },
          { id: "c", text: "'Mir gefällt Ihre Arbeit überhaupt nicht.'" },
        ],
        answer: "a",
        explanation: "Wertschätzendes Feedback beschreibt konkretes Verhalten und sucht gemeinsame Lösungen.",
      },
      {
        id: "q4",
        page: 2,
        label: "Sitzungsprotokoll",
        prompt: "Wer dokumentiert die wichtigsten Beschlüsse und To-Dos eines Meetings?",
        type: "text",
        answer: ["Protokollant", "Schriftführer", "der Protokollant"],
        explanation: "Der Protokollant führt das Ergebnis- oder Verlaufsprotokoll.",
      },
      {
        id: "q5",
        page: 3,
        label: "Einwand im Meeting entkräften",
        prompt: "Ein Kollege äußert Budgetbedenken. Wie reagieren Sie lösungsorientiert?",
        type: "mcq",
        options: [
          { id: "a", text: "'Sie sprechen einen berechtigten Punkt an. Lassen Sie uns die Kosten-Nutzen-Analyse prüfen.'" },
          { id: "b", text: "'Das Geld geht Sie nichts an!'" },
          { id: "c", text: "'Geld spielt hier keine Rolle.'" },
        ],
        answer: "a",
        explanation: "Einwände anerkennen und mit sachlichen Daten begegnen ist B2-Verhandlungskunst.",
      },
      {
        id: "q6",
        page: 3,
        label: "Meeting-Abschluss",
        prompt: "Ergänzen Sie die verbindliche Vereinbarung: 'Wir halten fest, wer bis wann welche Aufgabe _____.'",
        type: "text",
        answer: ["übernimmt", "erledigt", "ausführt"],
        explanation: "Aufgabenverteilung (Wer macht was bis wann?) sichert die Verbindlichkeit.",
      },
    ],
  },
  {
    id: "b2-lab-02-bewerbung-anschreiben",
    level: "b2",
    index: 2,
    indexLabel: "LAB 02 · DIN 5008 ANSCHREIBEN",
    title: "Bewerbungsdossier & Anschreiben DIN 5008",
    subtitle: "Präzises Bewerbungsschreiben nach deutscher Industrienorm DIN 5008, Stärkenprofil und Gehaltserwartung.",
    badge: "DIN 5008 ANSCHREIBEN",
    topics: ["Bewerbung B2", "DIN 5008", "Anschreiben", "Qualifikationen"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Betreffzeile DIN 5008",
        prompt: "Welche Betreffzeile ist nach DIN 5008 für eine Initiativbewerbung normgerecht?",
        type: "mcq",
        options: [
          { id: "a", text: "Bewerbung als Gesundheits- und Krankenpfleger — Referenz-Nr. GTF-2026" },
          { id: "b", text: "Hallo, ich will den Job als Pfleger!" },
          { id: "c", text: "Mein Lebenslauf für Ihre Firma" },
        ],
        answer: "a",
        explanation: "Präziser Betreff ohne das Wort 'Betreff:' mit konkreter Stellenbezeichnung.",
      },
      {
        id: "q2",
        page: 1,
        label: "Einleitungssatz Anschreiben",
        prompt: "Welcher Einstieg vermeidet veraltete Floskeln und wirkt dynamisch?",
        type: "mcq",
        options: [
          { id: "a", text: "Mit großem Interesse habe ich Ihre Ausschreibung verfolgt, da mein Profil..." },
          { id: "b", text: "Hiermit bewerbe ich mich auf Ihre Anzeige." },
          { id: "c", text: "Ich brauche dringend eine Arbeit." },
        ],
        answer: "a",
        explanation: "Moderne Bewerbungen starten direkt mit der Motivation und dem Mehrwert für das Unternehmen.",
      },
      {
        id: "q3",
        page: 2,
        label: "Formulierung Fachkompetenz",
        prompt: "Ergänzen Sie: 'Während meiner vierjährigen klinischen Tätigkeit konnte ich fundierte Fachkenntnisse in der Notaufnahme _____.'",
        type: "text",
        answer: ["erwerben", "vertiefen", "ausbauen"],
        explanation: "Gehobener B2-Stil: 'Kenntnisse erwerben' oder 'vertiefen'.",
      },
      {
        id: "q4",
        page: 2,
        label: "Kündigungsfrist & Eintrittstermin",
        prompt: "Wie formuliert man die frühestmögliche Verfügbarkeit professionell?",
        type: "mcq",
        options: [
          { id: "a", text: "Unter Berücksichtigung meiner Kündigungsfrist stehe ich Ihnen ab dem 1. November zur Verfügung." },
          { id: "b", text: "Ich kann kommen, wann Sie wollen." },
          { id: "c", text: "Ich habe keine Ahnung, wann ich frei bin." },
        ],
        answer: "a",
        explanation: "Verbindliche Angabe unter Verweis auf bestehende Kündigungsfristen.",
      },
      {
        id: "q5",
        page: 3,
        label: "Gehaltsvorstellung",
        prompt: "Ergänzen Sie: 'Meine Gehaltsvorstellung liegt bei einem Bruttojahresgehalt von _____ Euro.'",
        type: "text",
        answer: ["42.000", "45.000", "40.000"],
        explanation: "Gehaltsvorstellungen werden immer als Bruttojahresbetrag genannt.",
      },
      {
        id: "q6",
        page: 3,
        label: "Schlusssatz B2",
        prompt: "Welcher Schlusssatz drückt Selbstbewusstsein aus, ohne anmaßend zu wirken?",
        type: "mcq",
        options: [
          { id: "a", text: "Über eine Einladung zu einem persönlichen Gespräch freue ich mich." },
          { id: "b", text: "Ich würde mich freuen, wenn Sie sich vielleicht melden könnten." },
          { id: "c", text: "Rufen Sie mich gefälligst an." },
        ],
        answer: "a",
        explanation: "Selbstbewusst im Indikativ ('freue ich mich') statt zaghafter Konjunktiv-Ketten.",
      },
    ],
  },
  {
    id: "b2-lab-03-vorstellungsgespraech",
    level: "b2",
    index: 3,
    indexLabel: "LAB 03 · JOB INTERVIEW B2",
    title: "Das Vorstellungsgespräch (Job Interview)",
    subtitle: "Selbstpräsentation im Jobinterview, souveränes Beantworten von Stärken/Schwächen-Fragen und Gehaltsverhandlung.",
    badge: "JOB INTERVIEW SIM",
    topics: ["Vorstellungsgespräch", "Elevator Pitch", "Stärken & Schwächen", "Verhandlung"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/b2-lab-03-vorstellungsgespraech.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Selbstpräsentation Einstieg",
        prompt: "Der Personalleiter sagt: 'Erzählen Sie uns etwas über sich.' Wie lange sollte die Selbstpräsentation dauern?",
        type: "mcq",
        options: [
          { id: "a", text: "Prägnant etwa 2 bis maximal 3 Minuten" },
          { id: "b", text: "Mindestens 45 Minuten" },
          { id: "c", text: "Nur 5 Sekunden" },
        ],
        answer: "a",
        explanation: "Der 'Elevator Pitch' im Interview soll die Highlights in 2–3 Minuten fokussieren.",
      },
      {
        id: "q2",
        page: 1,
        label: "Umgang mit Schwächen",
        prompt: "Wie antwortet man professionell auf die Frage nach persönlichen Schwächen?",
        type: "mcq",
        options: [
          { id: "a", text: "Eine echte Lernbaustelle nennen und zeigen, wie man aktiv daran arbeitet" },
          { id: "b", text: "'Ich habe absolut keine Schwächen, ich bin perfekt!'" },
          { id: "c", text: "'Ich komme jeden Tag zu spät und bin faul.'" },
        ],
        answer: "a",
        explanation: "Reflektierte Selbstwahrnehmung und kontinuierliche Weiterentwicklung überzeugen Recruiter.",
      },
      {
        id: "q3",
        page: 2,
        label: "STAR-Methode bei Fallbeispielen",
        prompt: "Wofür steht das Akronym STAR bei verhaltensorientierten Interviewfragen?",
        type: "mcq",
        options: [
          { id: "a", text: "Situation, Task, Action, Result" },
          { id: "b", text: "Start, Talk, Ask, Repeat" },
          { id: "c", text: "Salary, Time, Agreement, Reward" },
        ],
        answer: "a",
        explanation: "STAR beschreibt: Situation schildern, Aufgabe benennen, eigene Handlung erklären, Ergebnis beziffern.",
      },
      {
        id: "q4",
        page: 2,
        label: "Rückfragen an den Arbeitgeber",
        prompt: "Am Ende des Gesprächs fragt der Arbeitgeber: 'Haben Sie noch Fragen an uns?'. Was antworten Sie?",
        type: "mcq",
        options: [
          { id: "a", text: "'Ja, welche Weiterbildungsmöglichkeiten und Einarbeitungspläne gibt es im Team?'" },
          { id: "b", text: "'Nein, eigentlich keine Lust mehr.'" },
          { id: "c", text: "'Wann darf ich nach Hause gehen?'" },
        ],
        answer: "a",
        explanation: "Eigene fundierte Fragen demonstrieren echtes Interesse und Vorbereitung.",
      },
      {
        id: "q5",
        page: 3,
        label: "Gehaltsverhandlung Argument",
        prompt: "Welche Argumente sind in der Gehaltsverhandlung stichhaltig?",
        type: "mcq",
        options: [
          { id: "a", text: "Spezifische Qualifikationen, nachweisbare Erfolge und Marktstandards" },
          { id: "b", text: "Dass die eigene Miete gestiegen ist" },
          { id: "c", text: "Dass man sich ein teures Auto kaufen will" },
        ],
        answer: "a",
        explanation: "Gehalt wird nach fachlichem Marktwert und Leistungsbeitrag verhandelt, nicht nach Privatausgaben.",
      },
      {
        id: "q6",
        page: 3,
        label: "Dankschreiben nach Interview",
        prompt: "Wie nennt man die kurze E-Mail, die man 24 Stunden nach dem Gespräch an den Recruiter sendet?",
        type: "text",
        answer: ["Dankschreiben", "Follow-up", "Follow-up-Mail"],
        explanation: "Eine kurze Follow-up-Dankesmail unterstreicht die professionelle Motivation.",
      },
    ],
  },
  {
    id: "b2-lab-04-berufsbezogenes-hoeren",
    level: "b2",
    index: 4,
    indexLabel: "LAB 04 · HÖREN FACHSPRACHE",
    title: "B2 Hören — Fachvortrag & Betriebsratssitzung",
    subtitle: "Schnell gesprochenes Deutsch mit idiomatischen Wendungen, Präsentationen zur Unternehmensstrategie und Tarifvertrag.",
    badge: "FACHVORTRAU B2",
    topics: ["Hören B2", "Betriebsrat", "Tarifvertrag", "Idiome"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/b2-lab-04-berufsbezogenes-hoeren.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Betriebsratsbeschluss",
        prompt: "Welcher Beschluss wurde auf der Betriebsversammlung gefasst?",
        type: "mcq",
        options: [
          { id: "a", text: "Einführung eines neuen Arbeitszeitkontos mit Gleitzeitregelung" },
          { id: "b", text: "Abschaffung sämtlicher Urlaubstage" },
          { id: "c", text: "Sofortige Schließung der Kantine" },
        ],
        answer: "a",
        explanation: "Der Betriebsrat einigte sich mit der Geschäftsführung auf ein modernes Gleitzeitmodell.",
      },
      {
        id: "q2",
        page: 1,
        label: "Tarifverhandlungen",
        prompt: "Um wie viel Prozent steigen die tariflichen Gehälter ab dem nächsten Quartal?",
        type: "text",
        answer: ["3,8 %", "3,8 Prozent", "3.8%", "3,8"],
        explanation: "Laut Sprecher steigt das Tarifentgelt um 3,8 %.",
      },
      {
        id: "q3",
        page: 2,
        label: "Idiomatische Wendung",
        prompt: "Der Redner sagt: 'Wir müssen jetzt Nägel mit Köpfen machen.' Was bedeutet diese Redewendung?",
        type: "mcq",
        options: [
          { id: "a", text: "Endlich eine endgültige und verbindliche Entscheidung treffen" },
          { id: "b", text: "Eine Wand im Büro renovieren" },
          { id: "c", text: "Den Termin verschieben" },
        ],
        answer: "a",
        explanation: "'Nägel mit Köpfen machen' bedeutet, eine Sache entschlossen und konkret zu Ende führen.",
      },
      {
        id: "q4",
        page: 2,
        label: "Arbeitssicherheit",
        prompt: "Welche Schulung müssen alle neuen Mitarbeiter laut Bericht verpflichtend absolvieren?",
        type: "mcq",
        options: [
          { id: "a", text: "Die jährliche Unterweisung zur Arbeitssicherheit und Brandschutz" },
          { id: "b", text: "Einen Kochkurs" },
          { id: "c", text: "Einen Sportwettbewerb" },
        ],
        answer: "a",
        explanation: "Gesetzlich vorgeschrieben ist die jährliche Unterweisung zur Arbeitssicherheit.",
      },
      {
        id: "q5",
        page: 3,
        label: "Mitbestimmung",
        prompt: "Welches Gesetz regelt die Rechte und Pflichten des Betriebsrats in Deutschland?",
        type: "text",
        answer: ["Betriebsverfassungsgesetz", "BetrVG"],
        explanation: "Das Betriebsverfassungsgesetz (BetrVG) ist die rechtliche Grundlage der Mitbestimmung.",
      },
      {
        id: "q6",
        page: 3,
        label: "Sprecherhaltung",
        prompt: "Wie schätzt die Betriebsratsvorsitzende die wirtschaftliche Lage des Unternehmens ein?",
        type: "mcq",
        options: [
          { id: "a", text: "Vorsichtig optimistisch trotz steigender Energie- und Materialkosten" },
          { id: "b", text: "Hoffnungslos pleite" },
          { id: "c", text: "Rekordgewinne ohne jegliche Sorgen" },
        ],
        answer: "a",
        explanation: "Die Vorsitzende betont die Stabilität bei anhaltendem Kostendruck.",
      },
    ],
  },
  {
    id: "b2-lab-05-fachartikel-lesen",
    level: "b2",
    index: 5,
    indexLabel: "LAB 05 · WIRTSCHAFTSDEUTSCH",
    title: "B2 Lesen — Wirtschaftsbericht & Fachartikel",
    subtitle: "Anspruchsvolle Fachtexte aus Wirtschaftsmedien analysieren, Partizipialkonstruktionen und Passiversatzformen.",
    badge: "WIRTSCHAFTSTEXT B2",
    topics: ["Wirtschaftsdeutsch", "Partizip I & II", "Passiversatz", "Konjunktur"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Passiversatz mit 'lassen sich'",
        prompt: "Formen Sie um: 'Diese komplexen Prozesse können nicht leicht erklärt werden.' -> 'Diese Prozesse lassen sich _____.'",
        type: "text",
        answer: ["nicht leicht erklären", "schwer erklären", "kaum erklären"],
        explanation: "'lassen sich + Infinitiv' ist eine elegante Passiversatzform für 'können + Passiv'.",
      },
      {
        id: "q2",
        page: 1,
        label: "Erweitertes Partizipialattribut",
        prompt: "'Die von der Bundesregierung beschlossenen Steuererleichterungen treten in Kraft.' Was bedeutet dieser Satz?",
        type: "mcq",
        options: [
          { id: "a", text: "Die Steuererleichterungen, welche die Bundesregierung beschlossen hat, treten in Kraft." },
          { id: "b", text: "Die Bundesregierung zahlt keine Steuern." },
          { id: "c", text: "Niemand weiß, wer die Gesetze beschlossen hat." },
        ],
        answer: "a",
        explanation: "Erweitertes Partizip II als Relativsatz aufgelöst.",
      },
      {
        id: "q3",
        page: 2,
        label: "Wirtschaftsbegriff 'Fachkräftemangel'",
        prompt: "Was versteht man unter dem Begriff 'Fachkräftemangel'?",
        type: "mcq",
        options: [
          { id: "a", text: "Ein Defizit an qualifizierten Arbeitnehmern in bestimmten Branchen" },
          { id: "b", text: "Ein Mangel an Büromaterial" },
          { id: "c", text: "Zu viele Bewerber auf zu wenige Stellen" },
        ],
        answer: "a",
        explanation: "Fachkräftemangel beschreibt das Fehlen qualifizierter Arbeitskräfte (z.B. IT, Pflege, Handwerk).",
      },
      {
        id: "q4",
        page: 2,
        label: "Konjunkturindikator",
        prompt: "Das Bruttoinlandsprodukt (BIP) misst den Gesamtwert aller Güter und Dienstleistungen, die in einem Jahr _____ wurden.",
        type: "text",
        answer: ["erwirtschaftet", "produziert", "hergestellt"],
        explanation: "Fachsprachlich: 'im Inland erwirtschaftet wurden'.",
      },
      {
        id: "q5",
        page: 3,
        label: "Partizip I mit zu (Gerundiv)",
        prompt: "Was bedeutet 'die zu lösenden Probleme'?",
        type: "mcq",
        options: [
          { id: "a", text: "Probleme, die gelöst werden müssen / können" },
          { id: "b", text: "Probleme, die schon gelöst wurden" },
          { id: "c", text: "Unlösbare Probleme" },
        ],
        answer: "a",
        explanation: "Das Gerundiv (zu + Partizip I) drückt eine Notwendigkeit oder Möglichkeit im Passiv aus.",
      },
      {
        id: "q6",
        page: 3,
        label: "Textaussage prüfen",
        prompt: "Laut Artikel profitiert die deutsche Wirtschaft von qualifizierter internationaler Zuwanderung. (Richtig/Falsch)",
        type: "mcq",
        options: [
          { id: "a", text: "Richtig" },
          { id: "b", text: "Falsch" },
        ],
        answer: "a",
        explanation: "Der Fachaufsatz belegt die essenzielle Rolle ausländischer Fachkräfte für die Sozialkassen.",
      },
    ],
  },
  {
    id: "b2-lab-06-formelle-korrespondenz",
    level: "b2",
    index: 6,
    indexLabel: "LAB 06 · GESCHÄFTSKORRESPONDENZ",
    title: "Formelle Geschäftskorrespondenz & Mahnung",
    subtitle: "Geschäftsbriefe mit Partnern, professionelle Fristsetzungen, Lieferverzug und rechtssichere Mahnungen.",
    badge: "B2 GESCHÄFTSBRIEF",
    topics: ["Geschäftskorrespondenz", "Mahnung", "Lieferverzug", "Rechtssicher"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Kaufmännisches Mahnwesen",
        prompt: "Wie nennt man die erste freundliche Erinnerung an eine unbezahlte Rechnung im Geschäftsverkehr?",
        type: "mcq",
        options: [
          { id: "a", text: "Zahlungserinnerung" },
          { id: "b", text: "Gerichtlicher Mahnbescheid" },
          { id: "c", text: "Pfändungsverfügung" },
        ],
        answer: "a",
        explanation: "Vor der förmlichen Mahnung versendet man üblicherweise eine freundliche Zahlungserinnerung.",
      },
      {
        id: "q2",
        page: 1,
        label: "Fristsetzung nach Datum",
        prompt: "Welche Fristformulierung ist im deutschen Vertragsrecht rechtlich eindeutig?",
        type: "mcq",
        options: [
          { id: "a", text: "'Wir bitten um Zahlungseingang bis zum 15.11.2026 auf unser Konto.'" },
          { id: "b", text: "'Zahlen Sie bald irgendwann.'" },
          { id: "c", text: "'Vielleicht nächsten Monat.'" },
        ],
        answer: "a",
        explanation: "Die kalendermäßige Bestimmung ('bis zum TT.MM.JJJJ') setzt den Schuldner rechtssicher in Verzug.",
      },
      {
        id: "q3",
        page: 2,
        label: "Lieferverzug Rüge",
        prompt: "Ergänzen Sie: 'Da die Ware nicht fristgerecht eintraf, machen wir hiermit Schadensersatz wegen _____ geltend.'",
        type: "text",
        answer: ["Verzögerung", "Lieferverzug", "Verzugs"],
        explanation: "Schadensersatz wegen Verzögerung der Leistung (Lieferverzug).",
      },
      {
        id: "q4",
        page: 2,
        label: "Konnektor 'infolgedessen'",
        prompt: "Welche Bedeutung hat der Konnektor 'infolgedessen'?",
        type: "mcq",
        options: [
          { id: "a", text: "Als logische Konsequenz / folglich" },
          { id: "b", text: "Obwohl das Gegenteil wahr ist" },
          { id: "c", text: "Zeitlich vor dem Ereignis" },
        ],
        answer: "a",
        explanation: "'Infolgedessen' ist ein gehobener konsekutiver Konnektor (Folge).",
      },
      {
        id: "q5",
        page: 3,
        label: "Vertragsstrafe",
        prompt: "Eine vertraglich vereinbarte Pönale bei Nichterfüllung nennt man _____.",
        type: "text",
        answer: ["Vertragsstrafe"],
        explanation: "Die rechtliche Bezeichnung lautet Vertragsstrafe.",
      },
      {
        id: "q6",
        page: 3,
        label: "Schlussformel Mahnbrief",
        prompt: "Welcher Schlusssatz wahrt die geschäftliche Beziehung trotz strenger Mahnung?",
        type: "mcq",
        options: [
          { id: "a", text: "'Wir gehen davon aus, dass es sich um ein Missverständnis handelt, und freuen uns auf die weitere Zusammenarbeit.'" },
          { id: "b", text: "'Wir verklagen Sie sofort ohne Gnade!'" },
          { id: "c", text: "'Sie sind die schlechteste Firma aller Zeiten.'" },
        ],
        answer: "a",
        explanation: "Professionelle Deeskalation bei gleichzeitiger Wahrung der Rechtsansprüche.",
      },
    ],
  },
  {
    id: "b2-lab-07-argumentation-debatte",
    level: "b2",
    index: 7,
    indexLabel: "LAB 07 · DEBATTE & DISKUSSION",
    title: "B2 Argumentation & Kontroverse Debatten",
    subtitle: "Nuancierte Meinungen vertreten, Pro- und Contra-Strukturen aufbauen, Konjunktiv II in Vergangenheitsformen anwenden.",
    badge: "B2 ARGUMENTATION",
    topics: ["Argumentation", "Debatte", "Konjunktiv II", "Rhetorik"],
    pages: 4,
    audioUrl: "/audio/hoeren/labs/b2-lab-07-argumentation-debatte.mp3",
    skill: "hoeren",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Konjunktiv II Vergangenheit",
        prompt: "Ergänzen Sie den Konjunktiv II: 'Wenn wir früher reagiert _____, _____ der Fehler vermieden worden.' (haben / sein)",
        type: "text",
        answer: ["hätten wäre", "hätten ... wäre"],
        explanation: "Hypothetischer Konditionalsatz der Vergangenheit: 'hätten reagiert ... wäre vermieden worden'.",
      },
      {
        id: "q2",
        page: 1,
        label: "Gegenargument einleiten",
        prompt: "Welche Redewendung führt ein Gegenargument besonders stilsicher ein?",
        type: "mcq",
        options: [
          { id: "a", text: "'Demgegenüber muss allerdings eingewandt werden, dass...'" },
          { id: "b", text: "'Quatsch, alles falsch!'" },
          { id: "c", text: "'Ich habe recht und du nicht.'" },
        ],
        answer: "a",
        explanation: "'Demgegenüber muss allerdings eingewandt werden...' ist akademischer B2/C1-Standard.",
      },
      {
        id: "q3",
        page: 2,
        label: "Einschränkung formulieren",
        prompt: "Ergänzen Sie: 'Das trifft zwar grundsätzlich zu, gilt jedoch nur unter der _____, dass die Mittel bewilligt werden.'",
        type: "text",
        answer: ["Bedingung", "Voraussetzung"],
        explanation: "Die Wendung heißt: 'unter der Bedingung / Voraussetzung, dass...'.",
      },
      {
        id: "q4",
        page: 2,
        label: "Dialektischer Aufbau",
        prompt: "Aus welchen drei Schritten besteht ein klassisches Argument?",
        type: "mcq",
        options: [
          { id: "a", text: "Behauptung (These), Begründung, Beleg (Beispiel)" },
          { id: "b", text: "Frage, Schweigen, Antwort" },
          { id: "c", text: "Titel, Autor, Datum" },
        ],
        answer: "a",
        explanation: "Das 3-B-Schema (Behauptung, Begründung, Beispiel) ist das Fundament schlüssiger Argumentation.",
      },
      {
        id: "q5",
        page: 3,
        label: "Konzessiver Konnektor",
        prompt: "Ergänzen Sie: 'Die Investition ist riskant. _____ sollten wir die Chance ergreifen.' (Gleichbedeutend mit dennoch/trotzdem)",
        type: "text",
        answer: ["Gleichwohl", "Nichtsdestotrotz", "Dennoch"],
        explanation: "'Gleichwohl' oder 'dennoch' verbindet gegensätzliche Überlegungen im Hauptsatz.",
      },
      {
        id: "q6",
        page: 3,
        label: "Debattentechnik",
        prompt: "Was versteht man unter 'Strohmann-Argument' in einer Diskussion?",
        type: "mcq",
        options: [
          { id: "a", text: "Die verzerrte Darstellung der gegnerischen Position, um sie leichter zu widerlegen" },
          { id: "b", text: "Ein besonders starkes und wasserdichtes Argument" },
          { id: "c", text: "Ein Argument über Landwirtschaft" },
        ],
        answer: "a",
        explanation: "Ein rhetorischer Trugschluss, bei dem ein verzerrter Schein-Gegner attackiert wird.",
      },
    ],
  },
  {
    id: "b2-lab-08-daten-diagramme",
    level: "b2",
    index: 8,
    indexLabel: "LAB 08 · GRAFIKEN & STATISTIK",
    title: "Grafik- und Diagrammbeschreibung",
    subtitle: "Statistiken, Trendkurven und Prozentveränderungen präzise in Berichten beschreiben ('stiegt um', 'liegt bei').",
    badge: "STATISTIK B2",
    topics: ["Diagrammbeschreibung", "Prozente", "Trends", "Wirtschaftsberichte"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Grafiktyp benennen",
        prompt: "Ein Diagramm zeigt Kreisabschnitte zur Verteilung der Marktanteile. Wie heißt dieser Diagrammtyp?",
        type: "mcq",
        options: [
          { id: "a", text: "Kreisdiagramm (Tortendiagramm)" },
          { id: "b", text: "Balkendiagramm" },
          { id: "c", text: "Flussdiagramm" },
        ],
        answer: "a",
        explanation: "Kreis- bzw. Tortendiagramme visualisieren Anteile an einer Gesamtheit.",
      },
      {
        id: "q2",
        page: 1,
        label: "Trendverben Präpositionen",
        prompt: "Der Umsatz stieg von 10 Millionen _____ 14 Millionen Euro. (auf / um)",
        type: "text",
        answer: ["auf"],
        explanation: "Der Endpunkt wird mit 'auf' angegeben ('stieg auf 14 Mio.'). Die Differenz mit 'um' ('um 4 Mio.').",
      },
      {
        id: "q3",
        page: 2,
        label: "Unterschied Prozent vs. Prozentpunkte",
        prompt: "Der Zinssatz steigt von 2 % auf 3 %. Das ist ein Anstieg um wie viele Prozentpunkte?",
        type: "text",
        answer: ["1", "einen", "1 Prozentpunkt"],
        explanation: "Die absolute Differenz von 3 % - 2 % beträgt genau 1 Prozentpunkt (relativ aber +50 %).",
      },
      {
        id: "q4",
        page: 2,
        label: "Rangordnung formulieren",
        prompt: "Welche Wendung drückt den Spitzenplatz in einer Statistik aus?",
        type: "mcq",
        options: [
          { id: "a", text: "'Den ersten Platz belegt...' / 'An der Spitze liegt...'" },
          { id: "b", text: "'Das Schlusslicht bildet...'" },
          { id: "c", text: "'Im Mittelfeld dümpelt...'" },
        ],
        answer: "a",
        explanation: "'Den ersten Platz belegt' oder 'An der Spitze rangiert' kennzeichnet Platz 1.",
      },
      {
        id: "q5",
        page: 3,
        label: "Gleichbleibender Trend",
        prompt: "Wenn die Kurve über 12 Monate weder steigt noch fällt, sagt man: 'Die Kurve verläuft _____.'",
        type: "mcq",
        options: [
          { id: "a", text: "stagnierend / gleichbleibend" },
          { id: "b", text: "explosiv wachsend" },
          { id: "c", text: "drastisch abstürzend" },
        ],
        answer: "a",
        explanation: "Stagnation bedeutet Stillstand ohne messbare Dynamik.",
      },
      {
        id: "q6",
        page: 3,
        label: "Quellenangabe",
        prompt: "Ergänzen Sie den formellen Verweis: 'Die Daten stammen _____ Statistischen Bundesamt.' (Präposition)",
        type: "text",
        answer: ["vom", "von dem", "aus dem"],
        explanation: "'Stammen von' (+ Dativ) = vom Statistischen Bundesamt (Destatis).",
      },
    ],
  },
  {
    id: "b2-lab-09-fachsprache-vertraege",
    level: "b2",
    index: 9,
    indexLabel: "LAB 09 · ARBEITSRECHT & VERTRAG",
    title: "Arbeitsvertrag, Probezeit & Kündigungsschutz",
    subtitle: "Den deutschen Arbeitsvertrag Klausel für Klausel verstehen: Probezeit, Arbeitszeitkonto, Urlaub und Schweigepflicht.",
    badge: "ARBEITSVERTRAG B2",
    topics: ["Arbeitsrecht", "Arbeitsvertrag", "Probezeit", "Kündigungsschutz"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Gesetzliche Höchstdauer Probezeit",
        prompt: "Wie viele Monate darf die Probezeit im deutschen Arbeitsvertrag maximal betragen?",
        type: "mcq",
        options: [
          { id: "a", text: "Maximal 6 Monate" },
          { id: "b", text: "Maximal 2 Jahre" },
          { id: "c", text: "Genau 1 Woche" },
        ],
        answer: "a",
        explanation: "Nach § 622 Abs. 3 BGB darf die Probezeit höchstens 6 Monate dauern.",
      },
      {
        id: "q2",
        page: 1,
        label: "Kündigungsfrist in der Probezeit",
        prompt: "Wie lang ist die gesetzliche Mindestkündigungsfrist während der Probezeit?",
        type: "text",
        answer: ["2 Wochen", "zwei Wochen", "14 Tage"],
        explanation: "Während der Probezeit beträgt die Frist 2 Wochen zu jedem Tag.",
      },
      {
        id: "q3",
        page: 2,
        label: "Verschwiegenheitsklausel",
        prompt: "Was besagt die 'Verschwiegenheitspflicht' im Arbeitsvertrag?",
        type: "mcq",
        options: [
          { id: "a", text: "Betriebs- und Geschäftsgeheimnisse dürfen Dritten nicht offenbart werden" },
          { id: "b", text: "Man darf während der Arbeit überhaupt nicht sprechen" },
          { id: "c", text: "Man darf keine Musik hören" },
        ],
        answer: "a",
        explanation: "Die Geheimhaltungspflicht schützt vertrauliche Unternehmens- und Patientendaten.",
      },
      {
        id: "q4",
        page: 2,
        label: "Überstundenregelung",
        prompt: "Eine Klausel lautet: 'Überstunden sind mit dem Grundgehalt abgegolten'. Ist eine solche Klausel ohne Stundenbegrenzung wirksam?",
        type: "mcq",
        options: [
          { id: "a", text: "Unwirksam, wenn die maximale Stundenzahl nicht transparent beziffert ist" },
          { id: "b", text: "Immer zu 100 % wirksam" },
          { id: "c", text: "Gilt nur für Praktikanten" },
        ],
        answer: "a",
        explanation: "Nach BAG-Rechtsprechung müssen Überstundenklauseln transparent beziffert sein (z.B. bis 10 % der Arbeitszeit).",
      },
      {
        id: "q5",
        page: 3,
        label: "Gesetzlicher Mindesturlaub",
        prompt: "Wie viele Werktage Mindesturlaub garantiert das Bundesurlaubsgesetz bei einer 5-Tage-Woche?",
        type: "text",
        answer: ["20", "20 Tage", "20 Arbeitstage"],
        explanation: "Bei einer 5-Tage-Woche sind 20 Arbeitstage gesetzlich vorgeschrieben (Tarifverträge bieten oft 30).",
      },
      {
        id: "q6",
        page: 3,
        label: "Nebentätigkeit",
        prompt: "Darf ein Arbeitnehmer ohne Rücksprache mit dem Arbeitgeber eine Vollzeit-Nebentätigkeit bei der Konkurrenz ausüben?",
        type: "mcq",
        options: [
          { id: "a", text: "Nein, Wettbewerbsverbote und Arbeitszeitgesetze verbieten dies streng" },
          { id: "b", text: "Ja, völlig frei" },
          { id: "c", text: "Nur wenn er nachts arbeitet" },
        ],
        answer: "a",
        explanation: "Das vertragliche Wettbewerbsverbot und das Arbeitszeitgesetz (max. 48 Std./Woche) greifen hier.",
      },
    ],
  },
  {
    id: "b2-lab-10-vollsimulation-b2",
    level: "b2",
    index: 10,
    indexLabel: "LAB 10 · B2 BERUF GENERALPROBE",
    title: "B2 Beruf Vollsimulation — telc / Goethe Generalprobe",
    subtitle: "Vollständige Prüfungssimulation B2 Beruf mit Zeitlimit, Bewertungsskala und Feedback für alle 4 Fertigkeiten.",
    badge: "B2 GENERALPROBE",
    topics: ["B2 Generalprobe", "telc B2 Beruf", "Zeitlimit", "Bewertungsraster"],
    pages: 4,
    audioUrl: "",
    skill: "allround",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Struktur der Prüfung",
        prompt: "Welche vier Kernkompetenzen werden in der telc B2 Beruf Prüfung gleichgewichtet geprüft?",
        type: "mcq",
        options: [
          { id: "a", text: "Lesen, Hören, Schreiben und Sprechen" },
          { id: "b", text: "Mathematik, Physik, Chemie und Sport" },
          { id: "c", text: "Nur Grammatikübungen am PC" },
        ],
        answer: "a",
        explanation: "Das Prüfungsformat deckt alle vier rezeptiven und produktiven Sprachfertigkeiten ab.",
      },
      {
        id: "q2",
        page: 1,
        label: "Bestehenskriterium",
        prompt: "Wie viele Punkte sind im schriftlichen und mündlichen Teil jeweils mindestens erforderlich?",
        type: "mcq",
        options: [
          { id: "a", text: "Jeweils mindestens 60 % der möglichen Punkte" },
          { id: "b", text: "Mindestens 10 %" },
          { id: "c", text: "100 % Fehlerfreiheit" },
        ],
        answer: "a",
        explanation: "Sowohl die schriftliche als auch die mündliche Prüfung müssen mit mindestens 60 % bestanden werden.",
      },
      {
        id: "q3",
        page: 2,
        label: "Schreibaufgabe B2 Beruf",
        prompt: "Welche zwei Textsorten kommen im Prüfungsteil Schreiben typischerweise vor?",
        type: "mcq",
        options: [
          { id: "a", text: "Eine formelle E-Mail (z.B. Beschwerde/Anfrage) und eine Stellungnahme" },
          { id: "b", text: "Ein Gedicht und ein Märchen" },
          { id: "c", text: "Ein Kochrezept und ein Comic" },
        ],
        answer: "a",
        explanation: "B2 Beruf verlangt authentische Unternehmenskommunikation und argumentative Stellungnahmen.",
      },
      {
        id: "q4",
        page: 2,
        label: "Mündliche Paarprüfung",
        prompt: "Wie wird die mündliche Prüfung in der Regel organisiert?",
        type: "mcq",
        options: [
          { id: "a", text: "Als Paarprüfung mit zwei Kandidaten und zwei Prüfern" },
          { id: "b", text: "Ganz allein vor einer Kamera ohne Prüfer" },
          { id: "c", text: "In einer Großgruppe von 50 Personen" },
        ],
        answer: "a",
        explanation: "Die Paarprüfung testet die interaktive Dialog- und Aushandlungskompetenz.",
      },
      {
        id: "q5",
        page: 3,
        label: "Sprachliches Niveau",
        prompt: "Was zeichnet den B2-Wortschatz im Unterschied zu B1 aus?",
        type: "mcq",
        options: [
          { id: "a", text: "Differenzierte Fachlexik, Kollokationen, Nomen-Verb-Verbindungen und gehobene Syntax" },
          { id: "b", text: "Nur kurze Hauptsätze im Präsens" },
          { id: "c", text: "Weglassen von Artikeln" },
        ],
        answer: "a",
        explanation: "B2 erfordert idiomatische Wendungen, Fachwortschatz und komplexe Satzgefüge.",
      },
      {
        id: "q6",
        page: 3,
        label: "Zertifikatsbedeutung für die Anerkennung",
        prompt: "Warum ist das B2-Zertifikat für Pflegefachkräfte und Mediziner in Deutschland von entscheidender Bedeutung?",
        type: "mcq",
        options: [
          { id: "a", text: "Es ist die gesetzliche Mindestvoraussetzung für die Berufserlaubnis / Approbationszulassung" },
          { id: "b", text: "Es ist ein reines Hobbyzertifikat" },
          { id: "c", text: "Es befreit von allen Steuern" },
        ],
        answer: "a",
        explanation: "Die Landesprüfungsämter und Bezirksregierungen fordern B2 als gesetzliche Mindeststufe für die Berufsanerkennung.",
      },
    ],
  },
  {
    id: "b2-lab-11-beruf-emails-beschwerdemanagement",
    level: "b2",
    index: 11,
    indexLabel: "LAB 11 · B2 BERUF & E-MAIL",
    title: "B2 Beruf — Professionelle E-Mails & Beschwerdemanagement am Arbeitsplatz",
    subtitle: "Authentisches deutsches Büroszenario (Kundenreklamation & Lieferverzug), B2-Redemittel zur Deeskalation + 6 Aufgaben mit Musterantworten.",
    badge: "DAILY LAB #1 · B2 BERUF",
    topics: ["Geschäftskorrespondenz", "Beschwerdemanagement", "Deeskalation & Kulanz", "B2 Redemittel & NVV"],
    pages: 4,
    audioUrl: "",
    skill: "lesen",
    readingPassage:
      "BERUFLICHES SZENARIO · B2 BERUF (KUNDENREKLAMATION & BESCHWERDEMANAGEMENT)\n\n" +
      "Sie arbeiten in der Auftragsabwicklung der NovaLogistik Berlin AG. Heute Morgen geht folgende formelle Beschwerde-E-Mail eines wichtigen Geschäftskunden ein:\n\n" +
      "Von: m.lindner@medtech-brandenburg.de\n" +
      "An: kundenservice@novalogistik-berlin.de\n" +
      "Betreff: Reklamation zu Bestellung Nr. NL-2026-4812 — Lieferverzug und Transportschäden\n\n" +
      "Sehr geehrte Damen und Herren,\n\n" +
      "mit großem Bedauern muss ich Ihnen mitteilen, dass unsere Bestellung Nr. NL-2026-4812 (30 ergonomische Klinik-Arbeitsstationen) " +
      "trotz schriftlicher Terminzusage erst mit zehntägiger Verspätung bei uns eingetroffen ist.\n\n" +
      "Darüber hinaus mussten wir bei der Wareneingangsprüfung feststellen, dass vier Verpackungen erhebliche Transportschäden aufwiesen und " +
      "die zugehörigen Monitorkabel defekt waren. Außerdem fehlt bislang die korrigierte Gesamtrechnung mit ausgewiesener Umsatzsteuer.\n\n" +
      "Da die verzögerte und unvollständige Lieferung unseren Klinik-Umbau erheblich beeinträchtigt, bitten wir Sie um eine kostenfreie " +
      "Nachlieferung der vier beschädigten Einheiten sowie um eine schriftliche Stellungnahme innerhalb von fünf Werktagen. Angesichts der " +
      "entstandenen Unannehmlichkeiten erwarten wir zudem einen angemessenen Preisnachlass von 10 % aus Kulanz. Sollte die Frist ohne Lösung " +
      "verstreichen, sehen wir uns gezwungen, von weiteren Aufträgen abzusehen.\n\n" +
      "Mit freundlichen Grüßen\n" +
      "Dr. Markus Lindner · Einkaufsleitung · MedTech Brandenburg GmbH\n\n" +
      "────────────────────────────────────────────────────────\n" +
      "B2-REDEMITTEL-KASTEN · 4-SCHRITTE-FORMEL FÜR PROFESSIONELLES BESCHWERDEMANAGEMENT\n\n" +
      "1. Eingang bestätigen & Empathie zeigen:\n" +
      "   „Vielen Dank für Ihren offenen Hinweis. Wir bedauern die entstandenen Unannehmlichkeiten außerordentlich und bitten um Ihr Verständnis.“\n" +
      "2. Sachlich aufklären (ohne Schuldzuweisung):\n" +
      "   „Nach interner Rücksprache mit unserer Logistikabteilung stellte sich heraus, dass es aufgrund eines Systemengpasses zu Verzögerungen kam.“\n" +
      "3. Konkrete Lösung & Kulanz zusichern:\n" +
      "   „Um den Mangel unverzüglich zu beheben, veranlassen wir umgehend eine kostenfreie Express-Ersatzlieferung sowie eine Gutschrift in Höhe von 10 %.“\n" +
      "4. Vertrauen wiederherstellen & verbindlich abschließen:\n" +
      "   „Wir versichern Ihnen, dass wir entsprechende Maßnahmen zur Qualitätssicherung eingeleitet haben, und stehen Ihnen für Rückfragen jederzeit gern zur Verfügung.“",
    questions: [
      {
        id: "q1",
        page: 1,
        label: "Aufgabe 1 · Szenario- & Detailverständnis",
        prompt: "Welche drei konkreten Mängel reklamiert Dr. Lindner in seiner E-Mail?",
        type: "mcq",
        options: [
          {
            id: "a",
            text: "10 Tage Lieferverzug, 4 beschädigte Verpackungen mit defekten Monitorkabeln und eine fehlende korrigierte Rechnung.",
          },
          {
            id: "b",
            text: "Falsche Farbe der Stühle, zu hoher Stromverbrauch und unfreundliche Fahrer.",
          },
          {
            id: "c",
            text: "Fehlende Lieferung aller 30 Arbeitsstationen und doppelte Abbuchung.",
          },
          {
            id: "d",
            text: "Fristverkürzung auf 2 Tage und fehlende Betriebsanleitung auf Englisch.",
          },
        ],
        answer: "a",
        explanation:
          "Musterantwort: Dr. Lindner beanstandet (1) die zehntägige Verspätung, (2) vier transportbeschädigte Verpackungen inkl. defekter Monitorkabel und (3) die fehlende korrigierte Gesamtrechnung. | English: The complaint cites a 10-day delay, 4 damaged packages with defective monitor cables, and the missing corrected invoice. | Hinglish: Teen main issues hain: 10 din ka delay, 4 damaged boxes + faulty monitor cables, aur missing corrected invoice.",
      },
      {
        id: "q2",
        page: 1,
        label: "Aufgabe 2 · B2-Deeskalation & Eröffnung",
        prompt: "Welche Eröffnungsformulierung entspricht professionellem B2-Beschwerdemanagement in Deutschland?",
        type: "mcq",
        options: [
          {
            id: "a",
            text: "Ihre E-Mail ist ziemlich streng, aber die Spedition ist allein schuld an dem Schaden.",
          },
          {
            id: "b",
            text: "Vielen Dank für Ihre Rückmeldung. Wir bedauern die entstandenen Unannehmlichkeiten sehr und nehmen Ihr Anliegen äußerst ernst.",
          },
          {
            id: "c",
            text: "Sorry für die späte Lieferung, so etwas passiert im Lager halt manchmal.",
          },
          {
            id: "d",
            text: "Wir können nichts dafür, weil Sie die Ware sofort hätten abholen können.",
          },
        ],
        answer: "b",
        explanation:
          "Musterantwort: Professionelle Deeskalation vermeidet Schuldzuweisungen („die Spedition ist schuld“) und Umgangssprache („Sorry“, „halt“). Stattdessen drückt sie sachlich Bedauern und Wertschätzung aus. | English: Professional German B2 correspondence acknowledges the issue empathetically without shifting blame. | Hinglish: B2 business German mein kabhi blame-shifting ya casual 'Sorry' nahi likhte; hamesha formal empathy dikhate hain.",
      },
      {
        id: "q3",
        page: 2,
        label: "Aufgabe 3 · Feste Geschäftskollokation",
        prompt: "Ergänzen Sie die korrekte B2-Kollokation: „Wir bitten Sie vielmals um Ihr _____ für die entstandene Verzögerung.“",
        type: "mcq",
        options: [
          { id: "a", text: "Verständnis" },
          { id: "b", text: "Erlaubnis" },
          { id: "c", text: "Verbot" },
          { id: "d", text: "Verspätung" },
        ],
        answer: "a",
        explanation:
          "Musterantwort: Die feste Wendung im Geschäftsdeutsch lautet „jemanden um Verständnis bitten“ (Akkusativ). | English: 'um Verständnis bitten' (to ask for understanding) is a mandatory B2 business collocation. | Hinglish: Fixed business collocation: 'um Verständnis bitten' — 'hum aapse samajh/patience ki request karte hain'.",
      },
      {
        id: "q4",
        page: 2,
        label: "Aufgabe 4 · Nomen-Verb-Verbindung (Lückentext)",
        prompt: "Ergänzen Sie das fehlende Nomen (B2-Nomen-Verb-Verbindung für ‚informieren‘): „Hiermit möchten wir Sie darüber in _____ setzen, dass die Ersatzlieferung bereits veranlasst wurde.“",
        type: "text",
        answer: ["Kenntnis"],
        explanation:
          "Musterantwort: „jemanden über etwas in Kenntnis setzen“ ist die gehobene B2/C1-Nomen-Verb-Verbindung für ‚informieren‘. | English: 'in Kenntnis setzen' = to formally inform / notify someone. | Hinglish: B2/C1 formal phrase 'in Kenntnis setzen' ka matlab 'officially inform karna' hota hai (noun hamesha Capital K se!).",
      },
      {
        id: "q5",
        page: 3,
        label: "Aufgabe 5 · Lösungsvorschlag & Kulanz formulieren",
        prompt: "Wie formulieren Sie die Zusage zur Ersatzlieferung und zum 10-%-Kulanzrabatt am präzisesten auf B2-Niveau?",
        type: "mcq",
        options: [
          {
            id: "a",
            text: "Wir schicken die vier Sachen bald nochmal und machen die Rechnung ein bisschen billiger.",
          },
          {
            id: "b",
            text: "Selbstverständlich veranlassen wir umgehend eine kostenfreie Express-Nachlieferung der vier beschädigten Einheiten und gewähren Ihnen aus Kulanz eine Gutschrift in Höhe von 10 %.",
          },
          {
            id: "c",
            text: "Vielleicht bekommen Sie 10 % Rabatt, wenn unser Chef nächste Woche gute Laune hat.",
          },
          {
            id: "d",
            text: "Die Kabel sind eigentlich nicht teuer, deshalb lohnt sich eine Reklamation kaum.",
          },
        ],
        answer: "b",
        explanation:
          "Musterantwort: Präzise Fachbegriffe („Express-Nachlieferung“, „aus Kulanz“, „eine Gutschrift in Höhe von 10 % gewähren“) schaffen Verbindlichkeit und sichern die Kundenbindung. | English: Specific B2 commercial terms ('kostenfreie Express-Nachlieferung', 'aus Kulanz', 'Gutschrift gewähren') convey professionalism. | Hinglish: Vague words ('Sachen', 'billiger') avoid karein; concrete B2 terms ('Gutschrift', 'aus Kulanz', 'unverzüglich') use karein.",
      },
      {
        id: "q6",
        page: 3,
        label: "Aufgabe 6 · Abschluss & Qualitätssicherung (Musterantwort)",
        prompt: "Welcher Schlussabsatz rundet eine professionelle B2-Antwort auf eine Kundenbeschwerde optimal ab?",
        type: "mcq",
        options: [
          {
            id: "a",
            text: "Wir hoffen, Sie beschweren sich nächstes Mal nicht mehr. Liebe Grüße!",
          },
          {
            id: "b",
            text: "Die korrigierte Rechnung senden wir Ihnen noch heute im Anhang zu. Wir versichern Ihnen, entsprechende Qualitätssicherungsmaßnahmen einzuleiten, und stehen Ihnen für Rückfragen jederzeit gern zur Verfügung. Mit freundlichen Grüßen",
          },
          {
            id: "c",
            text: "Das war alles von meiner Seite. Tschüss und bis bald!",
          },
          {
            id: "d",
            text: "Bei weiteren Problemen wenden Sie sich bitte nicht an uns, sondern an das Lager.",
          },
        ],
        answer: "b",
        explanation:
          "Musterantwort (Kompletter B2-Schluss): Deckt den dritten offenen Punkt (korrigierte Rechnung) ab, sichert vorbeugende Qualitätssicherung zu, bleibt ansprechbar und schließt nach DIN 5008 mit ‚Mit freundlichen Grüßen‘ (ohne Komma!). | English: Covers the corrected invoice, promises preventive QA measures, offers continued support, and uses the formal DIN 5008 sign-off. | Hinglish: Perfect B2 email ending: pending invoice confirm karein, future quality guarantee dein aur 'Mit freundlichen Grüßen' (bina comma) se close karein.",
      },
    ],
  },
];

export const B2_CORE_LABS: CurriculumLabMeta[] = [
  ...B2_CORE_LABS_RAW.map(normalizeExamLab),
  ...B2_EXPANSION_LABS,
];

// ─────────────────────────────────────────────────────────────────────────────
// DEDICATED PURE GRAMMAR PILLARS (contentType: "grammar", module: "02-grammar")
// Strictly theory, rules & grammar-focused flashcards. ZERO exam tasks or audio!
// ─────────────────────────────────────────────────────────────────────────────
export const A1_GRAMMAR_PILLARS: CurriculumLabMeta[] = [
  {
    id: "a1-grammar-01-satzbau-v2",
    level: "a1",
    index: 1,
    indexLabel: "SÄULE 01 · GRAMMATIK A1",
    title: "Säule 01 · Verbposition 2, W-Fragen & Satzklammer",
    subtitle: "Grundlagen des deutschen Satzbaus: Aussagesatz, Ja/Nein-Frage und Verbkonjugation im Präsens.",
    badge: "122 SÄULEN · GRAMMAR",
    topics: ["Verbposition 2", "W-Fragen", "Präsens", "Sein & Haben"],
    pages: 3,
    audioUrl: "",
    skill: "grammar",
    contentType: "grammar",
    module: "02-grammar",
    grammarNotes: {
      rule: "Im deutschen Aussagesatz steht das konjugierte Verb IMMER auf Position 2 (Subjekt + Verb + Rest oder Zeit/Ort + Verb + Subjekt). In der Ja/Nein-Frage wandert das Verb auf Position 1.",
      proTip: "Merke: Bei Inversion (z. B. 'Heute gehe ich...') bleibt das Subjekt direkt hinter dem Verb. Hindi/English word order ko German V2 par override na karein!",
      examples: [
        "Ich wohne seit zwei Wochen in Berlin.",
        "Heute lerne ich intensiv deutsche Grammatik.",
        "Wohnen Sie auch in Berlin-Mitte? (Ja/Nein-Frage → Position 1)",
        "Woher kommen Sie? (W-Frage → W-Wort Pos. 1, Verb Pos. 2)",
      ],
    },
    flashcards: GRAMMAR_PILLAR_FLASHCARD_DECKS["a1-grammar-01-satzbau-v2"],
    questions: [],
  },
  {
    id: "a1-grammar-02-akkusativ-artikel",
    level: "a1",
    index: 2,
    indexLabel: "SÄULE 02 · GRAMMATIK A1",
    title: "Säule 02 · Bestimmte/Unbestimmte Artikel & Akkusativ",
    subtitle: "Maskulinum-Wechsel (der → den, ein → einen), Verben mit Akkusativ und Verneinung mit kein/nicht.",
    badge: "122 SÄULEN · GRAMMAR",
    topics: ["Akkusativ", "Artikel", "Negation kein/nicht"],
    pages: 3,
    audioUrl: "",
    skill: "grammar",
    contentType: "grammar",
    module: "02-grammar",
    grammarNotes: {
      rule: "Im Akkusativ (Wen oder was?) ändert sich NUR das Maskulinum: der → den, ein → einen, kein → keinen, mein → meinen. Femininum (die/eine), Neutrum (das/ein) und Plural (die) bleiben unverändert.",
      proTip: "Typische Akkusativ-Verben: haben, kaufen, brauchen, suchen, lesen, trinken, essen, möchten. Nomen immer mit 'kein' verneinen, Verben/Adjektive mit 'nicht'.",
      examples: [
        "Ich brauche einen neuen Reisepass. (der Reisepass → einen)",
        "Wir suchen eine helle Wohnung in Berlin. (die Wohnung → eine)",
        "Er hat kein Auto, aber er fährt nicht gern Bus.",
      ],
    },
    flashcards: GRAMMAR_PILLAR_FLASHCARD_DECKS["a1-grammar-02-akkusativ-artikel"],
    questions: [],
  },
  {
    id: "a1-grammar-03-trennbare-modalverben",
    level: "a1",
    index: 3,
    indexLabel: "SÄULE 03 · GRAMMATIK A1",
    title: "Säule 03 · Trennbare Verben, Modalverben & Zeitpräpositionen",
    subtitle: "Die Satzklammer mit können/müssen/wollen, trennbare Vorsilben (auf-, an-, ein-) und um/am/im.",
    badge: "122 SÄULEN · GRAMMAR",
    topics: ["Trennbare Verben", "Modalverben", "Satzklammer", "Präpositionen"],
    pages: 3,
    audioUrl: "",
    skill: "grammar",
    contentType: "grammar",
    module: "02-grammar",
    grammarNotes: {
      rule: "Bei trennbaren Verben wandert das Präfix (auf, an, ab, ein, mit) ans Satzende: 'Ich stehe um 6 Uhr auf.' Bei Modalverben (können, müssen, wollen, dürfen) steht das Modalverb auf Position 2 und der Infinitiv am Satzende.",
      proTip: "Temporale Faustregel: um + Uhrzeit (um 8 Uhr), am + Tag/Tageszeit (am Montag, am Morgen), im + Monat/Jahreszeit (im Juli, im Winter).",
      examples: [
        "Der ICE nach Berlin fährt am Montag um 7:15 Uhr ab.",
        "Ich muss heute meine Unterlagen beim Bürgeramt abgeben.",
        "Im Sommer kann man im Park gut Deutsch lernen.",
      ],
    },
    flashcards: GRAMMAR_PILLAR_FLASHCARD_DECKS["a1-grammar-03-trennbare-modalverben"],
    questions: [],
  },
];

export const A2_GRAMMAR_PILLARS: CurriculumLabMeta[] = [
  {
    id: "a2-grammar-01-perfekt-vergangenheit",
    level: "a2",
    index: 1,
    indexLabel: "SÄULE 01 · GRAMMATIK A2",
    title: "Säule 01 · Perfekt mit haben & sein + Partizip II",
    subtitle: "Vergangenheitsbildung für Gespräche und Briefe: Ortswechsel, Zustandsänderung und untrennbare Verben.",
    badge: "122 SÄULEN · GRAMMAR",
    topics: ["Perfekt", "haben vs. sein", "Partizip II", "Präteritum sein/haben"],
    pages: 3,
    audioUrl: "",
    skill: "grammar",
    contentType: "grammar",
    module: "02-grammar",
    grammarNotes: {
      rule: "Das Perfekt bildet eine Satzklammer aus Hilfsverb (haben/sein auf Position 2) + Partizip II am Satzende. 'sein' nutzt man bei Verben der Ortsveränderung (gehen, fahren, fliegen, kommen) und Zustandsänderung (aufwachen, einschlafen) sowie sein/bleiben/werden.",
      proTip: "Verben auf '-ieren' (telefonieren → telefoniert, studieren → studiert) und untrennbare Präfixe (be-, emp-, ent-, er-, ver-, zer-) bekommen KEIN 'ge-'!",
      examples: [
        "Ich bin gestern mit dem Zug nach Berlin gefahren.",
        "Wir haben im Büro alle Verträge sorgfältig geprüft.",
        "Er hat drei Jahre in München Medizin studiert. (kein ge-!)",
      ],
    },
    flashcards: GRAMMAR_PILLAR_FLASHCARD_DECKS["a2-grammar-01-perfekt-vergangenheit"],
    questions: [],
  },
  {
    id: "a2-grammar-02-wechselpraepositionen",
    level: "a2",
    index: 2,
    indexLabel: "SÄULE 02 · GRAMMATIK A2",
    title: "Säule 02 · Wechselpräpositionen (Wo? Dativ vs. Wohin? Akkusativ)",
    subtitle: "Die 9 Wechselpräpositionen (in, an, auf, neben, hinter, über, unter, vor, zwischen) mit legen/liegen, stellen/stehen.",
    badge: "122 SÄULEN · GRAMMAR",
    topics: ["Wechselpräpositionen", "Dativ", "Akkusativ", "Positionsverben"],
    pages: 3,
    audioUrl: "",
    skill: "grammar",
    contentType: "grammar",
    module: "02-grammar",
    grammarNotes: {
      rule: "Die neun Wechselpräpositionen verlangen auf die Frage 'Wohin?' (Richtung/Bewegung mit legen, stellen, setzen, hängen) den Akkusativ. Auf die Frage 'Wo?' (statische Position mit liegen, stehen, sitzen, hängen) verlangen sie den Dativ.",
      proTip: "Verschmelzungen im Alltag: an + dem = am, in + dem = im, an + das = ans, in + das = ins.",
      examples: [
        "Wohin? → Ich lege den Vertrag auf den Schreibtisch. (Akkusativ)",
        "Wo? → Der Vertrag liegt schon auf dem Schreibtisch. (Dativ)",
        "Wir hängen den Dienstplan an die Wand. / Er hängt an der Wand.",
      ],
    },
    flashcards: GRAMMAR_PILLAR_FLASHCARD_DECKS["a2-grammar-02-wechselpraepositionen"],
    questions: [],
  },
  {
    id: "a2-grammar-03-nebensaetze-adjektive",
    level: "a2",
    index: 3,
    indexLabel: "SÄULE 03 · GRAMMATIK A2",
    title: "Säule 03 · Nebensätze (weil, dass, wenn) & Adjektivdeklination",
    subtitle: "Verbendstellung nach Subjunktionen sowie Adjektivendungen nach bestimmten und unbestimmten Artikeln.",
    badge: "122 SÄULEN · GRAMMAR",
    topics: ["weil/dass/wenn", "Verbendstellung", "Adjektivdeklination", "Komparativ"],
    pages: 3,
    audioUrl: "",
    skill: "grammar",
    contentType: "grammar",
    module: "02-grammar",
    grammarNotes: {
      rule: "Nach 'weil' (Grund), 'dass' (Fakt) und 'wenn' (Bedingung/Zeit) steht das konjugierte Verb ganz am Ende des Nebensatzes. Steht der Nebensatz vor dem Hauptsatz, beginnt der Hauptsatz sofort mit dem Verb (Verb-Komma-Verb-Regel).",
      proTip: "Nach bestimmtem Artikel (der/die/das) im Nominativ Singular enden Adjektive auf '-e'; nach Dativ/Plural immer auf '-en'!",
      examples: [
        "Ich lerne Deutsch, weil ich in einem Berliner Krankenhaus arbeiten möchte.",
        "Wenn ich die B2-Prüfung bestehe, bekomme ich meine Anerkennung.",
        "Der neue Dienstplan hängt im modernen Stationszimmer.",
      ],
    },
    flashcards: GRAMMAR_PILLAR_FLASHCARD_DECKS["a2-grammar-03-nebensaetze-adjektive"],
    questions: [],
  },
];

export const B1_GRAMMAR_PILLARS: CurriculumLabMeta[] = [
  {
    id: "b1-grammar-01-nebensaetze-konnektoren",
    level: "b1",
    index: 1,
    indexLabel: "SÄULE 01 · GRAMMATIK B1",
    title: "Säule 01 · Nebensätze & Konnektoren (weil, obwohl, damit, sodass)",
    subtitle: "122 Säulen Grammatiktheorie: Verbendstellung bei Subjunktionen vs. Inversion bei Konjunktionaladverbien (deshalb, trotzdem).",
    badge: "122 SÄULEN · GRAMMAR",
    topics: ["weil / da", "obwohl / trotzdem", "damit / sodass", "Verbposition"],
    pages: 4,
    audioUrl: "",
    skill: "grammar",
    contentType: "grammar",
    module: "02-grammar",
    grammarNotes: {
      rule: "Subjunktionen (weil, da, obwohl, damit, sodass, während, bevor, nachdem) leiten einen Nebensatz ein → das konjugierte Verb steht am Satzende. Konjunktionaladverbien (deshalb, darum, trotzdem, außerdem, sonst) stehen auf Position 1 oder 3 im Hauptsatz → das Verb folgt direkt auf Position 2.",
      proTip: "Achten Sie auf den klassischen B1-Fehler: 'obwohl' = Verb am Ende ('Obwohl es regnet, gehe ich...'), 'trotzdem' = Verb auf Position 2 ('Es regnet. Trotzdem gehe ich...').",
      examples: [
        "Kausal (Grund): Ich lerne täglich Fachvokabeln, weil/da ich die B1-Prüfung bestehen möchte.",
        "Konzessiv (Gegensatz): Obwohl der Schichtdienst anstrengend ist, macht mir die Arbeit Freude.",
        "Konzessiv (Hauptsatz): Der Schichtdienst ist anstrengend. Trotzdem macht mir die Arbeit Freude.",
        "Final vs. Konsekutiv: Ich erkläre alles langsam, damit der Patient es versteht. / Es war laut, sodass ich nichts hörte.",
      ],
    },
    flashcards: GRAMMAR_PILLAR_FLASHCARD_DECKS["b1-grammar-01-nebensaetze-konnektoren"],
    questions: [],
  },
  {
    id: "b1-grammar-02-passiv-formen",
    level: "b1",
    index: 2,
    indexLabel: "SÄULE 02 · GRAMMATIK B1",
    title: "Säule 02 · Vorgangspassiv (Präsens, Präteritum & Modalverben)",
    subtitle: "122 Säulen Grammatiktheorie: Fokus auf die Handlung statt auf den Handelnden — werden + Partizip II, von vs. durch.",
    badge: "122 SÄULEN · GRAMMAR",
    topics: ["Passiv Präsens", "Passiv Präteritum", "Modalverb + Passiv", "von / durch"],
    pages: 4,
    audioUrl: "",
    skill: "grammar",
    contentType: "grammar",
    module: "02-grammar",
    grammarNotes: {
      rule: "Das Vorgangspassiv wird mit 'werden' + Partizip II gebildet. Das Akkusativobjekt des Aktivsatzes wird zum Subjekt (Nominativ) im Passivsatz. Präsens: 'wird/werden + Partizip II'; Präteritum: 'wurde/wurden + Partizip II'; mit Modalverb: 'Modalverb + Partizip II + werden'.",
      proTip: "Handelnde Personen oder Institutionen werden mit 'von' (+ Dativ) angeschlossen, Mittel/Instrumente oder Ursachen mit 'durch' (+ Akkusativ).",
      examples: [
        "Präsens: Die Medikamente werden vom Arzt verordnet.",
        "Präteritum: Das Krankenhaus wurde im Jahr 1998 modernisiert.",
        "Perfekt Passiv: Der Antrag ist bereits vollständig bearbeitet worden. (nicht 'geworden'!)",
        "Mit Modalverb: Die Unterlagen müssen bis Freitag eingereicht werden.",
      ],
    },
    flashcards: GRAMMAR_PILLAR_FLASHCARD_DECKS["b1-grammar-02-passiv-formen"],
    questions: [],
  },
  {
    id: "b1-grammar-03-relativsaetze",
    level: "b1",
    index: 3,
    indexLabel: "SÄULE 03 · GRAMMATIK B1",
    title: "Säule 03 · Relativsätze in allen vier Kasus & mit Präpositionen",
    subtitle: "122 Säulen Grammatiktheorie: Bezugswort bestimmt Genus & Numerus — Verb im Relativsatz bestimmt Kasus (der/dem/denen/dessen/deren).",
    badge: "122 SÄULEN · GRAMMAR",
    topics: ["Relativpronomen", "Dativ denen", "Genitiv dessen/deren", "Präposition + Relativ"],
    pages: 4,
    audioUrl: "",
    skill: "grammar",
    contentType: "grammar",
    module: "02-grammar",
    grammarNotes: {
      rule: "Die goldene Zwei-Schritt-Regel: (1) Genus und Numerus (Maskulin, Feminin, Neutrum, Plural) kommen vom Bezugswort im Hauptsatz. (2) Der Kasus (Nominativ, Akkusativ, Dativ, Genitiv) richtet sich ausschließlich nach der Funktion (Verb oder Präposition) IM Relativsatz.",
      proTip: "Besonders prüfungsrelevant in B1: Dativ Plural = 'denen' (NICHT 'den'!), Genitiv Maskulin/Neutrum = 'dessen', Genitiv Feminin/Plural = 'deren'.",
      examples: [
        "Dativ Feminin: Das ist die Kollegin, der ich gestern bei der Übergabe geholfen habe. (helfen + Dativ)",
        "Dativ Plural: Die Patienten, denen wir das Formular gaben, waren sehr dankbar.",
        "Genitiv: Die Bewerberin, deren Unterlagen vollständig sind, wird eingeladen.",
        "Mit Präposition: Das Krankenhaus, in dem (= wo) sie arbeitet, liegt in Berlin-Mitte.",
      ],
    },
    flashcards: GRAMMAR_PILLAR_FLASHCARD_DECKS["b1-grammar-03-relativsaetze"],
    questions: [],
  },
  {
    id: "b1-grammar-04-konjunktiv-ii",
    level: "b1",
    index: 4,
    indexLabel: "SÄULE 04 · GRAMMATIK B1",
    title: "Säule 04 · Konjunktiv II (Höflichkeit, Wünsche & Ratschläge)",
    subtitle: "122 Säulen Grammatiktheorie: würde + Infinitiv, wäre, hätte, könnte, sollte und irreale Bedingungssätze mit 'wenn'.",
    badge: "122 SÄULEN · GRAMMAR",
    topics: ["würde + Infinitiv", "wäre / hätte", "sollte / könnte", "Irreale Wünsche"],
    pages: 4,
    audioUrl: "",
    skill: "grammar",
    contentType: "grammar",
    module: "02-grammar",
    grammarNotes: {
      rule: "Im B1-Alltag nutzt man für sein → wäre, haben → hätte, werden → würde und für Modalverben Umlautformen (könnte, dürfte, müsste, sollte — Achtung: 'sollte' und 'wollte' ohne Umlaut!). Alle anderen Verben bildet man mit 'würde + Infinitiv'.",
      proTip: "In formellen E-Mails und Bewerbungen wirkt 'Ich würde mich sehr über eine Rückmeldung freuen' oder 'Könnten Sie mir bitte...' sofort diplomatisch und höflich.",
      examples: [
        "Höfliche Bitte: Könnten Sie mir bitte die Bescheinigung bis morgen zusenden?",
        "Ratschlag: An deiner Stelle würde ich täglich 20 Minuten laut lesen. / Du solltest früher schlafen.",
        "Irrealer Wunsch: Wenn ich doch nur mehr Zeit für die Prüfungsvorbereitung hätte!",
        "Bedingung: Wenn die Miete günstiger wäre, würden wir sofort umziehen.",
      ],
    },
    flashcards: GRAMMAR_PILLAR_FLASHCARD_DECKS["b1-grammar-04-konjunktiv-ii"],
    questions: [],
  },
  {
    id: "b1-grammar-05-infinitivsaetze",
    level: "b1",
    index: 5,
    indexLabel: "SÄULE 05 · GRAMMATIK B1",
    title: "Säule 05 · Infinitivkonstruktionen (zu, um ... zu, ohne ... zu, statt ... zu)",
    subtitle: "122 Säulen Grammatiktheorie: Wann steht 'zu + Infinitiv', wo sitzt 'zu' bei trennbaren Verben und wann braucht man KEIN 'zu'?",
    badge: "122 SÄULEN · GRAMMAR",
    topics: ["Infinitiv mit zu", "um ... zu", "ohne ... zu / statt ... zu", "Null-zu Verben"],
    pages: 4,
    audioUrl: "",
    skill: "grammar",
    contentType: "grammar",
    module: "02-grammar",
    grammarNotes: {
      rule: "Nach vielen Verben (vorhaben, planen, versuchen, vergessen, hoffen, beginnen) und Ausdrücken ('Es ist wichtig / möglich / verboten') folgt ', ... zu + Infinitiv'. Bei trennbaren Verben rutscht 'zu' zwischen Präfix und Stamm (einzukaufen, aufzustehen). 'um ... zu' drückt ein Ziel bei IDENTISCHEM Subjekt aus.",
      proTip: "KEIN 'zu' steht nach Modalverben (können, müssen...), Bewegungsverben (gehen, fahren, kommen), Wahrnehmungsverben (sehen, hören) sowie 'lassen' und 'bleiben'!",
      examples: [
        "Einfacher Infinitivsatz: Ich habe vor, im nächsten Jahr in Berlin zu arbeiten.",
        "Trennbares Verb: Vergessen Sie nicht, Ihr Ticket vor der Fahrt zu entwerten / abzustempeln.",
        "Final (gleiches Subjekt): Sie besucht einen Kurs, um fließend Deutsch zu sprechen.",
        "Ohne 'zu': Ich gehe heute einkaufen. / Wir bleiben sitzen.",
      ],
    },
    flashcards: GRAMMAR_PILLAR_FLASHCARD_DECKS["b1-grammar-05-infinitivsaetze"],
    questions: [],
  },
  {
    id: "b1-grammar-06-genitiv-n-deklination",
    level: "b1",
    index: 6,
    indexLabel: "SÄULE 06 · GRAMMATIK B1",
    title: "Säule 06 · Genitiv-Präpositionen, n-Deklination & Doppelkonnektoren",
    subtitle: "122 Säulen Grammatiktheorie: wegen/trotz/während + Genitiv, maskuline Nomen auf -n/-en und zweiteilige Konnektoren.",
    badge: "122 SÄULEN · GRAMMAR",
    topics: ["Genitiv wegen/trotz", "n-Deklination", "sowohl ... als auch", "weder ... noch"],
    pages: 4,
    audioUrl: "",
    skill: "grammar",
    contentType: "grammar",
    module: "02-grammar",
    grammarNotes: {
      rule: "Die vier wichtigsten B1-Genitivpräpositionen lauten wegen, trotz, während und (an)statt. Maskulinum und Neutrum bekommen im Genitiv die Endung '-s' oder '-es' (trotz des Regens, während des Kurses). Bei der n-Deklination erhalten bestimmte maskuline Nomen (der Patient, der Kollege, der Mensch, der Name) in Akkusativ, Dativ und Genitiv die Endung '-n' oder '-en'.",
      proTip: "Zweiteilige Konnektoren verbinden Satzteile symmetrisch: 'sowohl ... als auch' (beides), 'nicht nur ... sondern auch', 'weder ... noch' (keins von beiden — KEIN zusätzliches 'nicht'!), 'entweder ... oder', 'zwar ... aber'.",
      examples: [
        "Genitiv: Trotz des schlechten Wetters kamen alle Teilnehmer pünktlich. / Wegen einer Krankheit fehlt er.",
        "n-Deklination: Die Ärztin untersucht den Patienten (Akk.) und spricht mit dem Kollegen (Dat.).",
        "Doppelkonnektor: Sie beherrscht sowohl Deutsch als auch Englisch verhandlungssicher.",
        "Verneinung: Er hat weder angerufen noch eine E-Mail geschrieben.",
      ],
    },
    flashcards: GRAMMAR_PILLAR_FLASHCARD_DECKS["b1-grammar-06-genitiv-n-deklination"],
    questions: [],
  },
];

export const B2_GRAMMAR_PILLARS: CurriculumLabMeta[] = [
  {
    id: "b2-grammar-01-nominalstil",
    level: "b2",
    index: 1,
    indexLabel: "SÄULE 01 · GRAMMATIK B2",
    title: "Säule 01 · Nominalisierung & Nomen-Verb-Verbindungen",
    subtitle: "122 Säulen B2-Architektur: Verbalstil vs. Nominalstil in Verträgen, Behördenschreiben und klinischen Berichten.",
    badge: "122 SÄULEN · GRAMMAR",
    topics: ["Nominalstil", "Nomen-Verb-Verbindungen", "Genitivketten", "Wissenschaftssprache"],
    pages: 4,
    audioUrl: "",
    skill: "grammar",
    contentType: "grammar",
    module: "02-grammar",
    grammarNotes: {
      rule: "Im B2-Nominalstil werden Nebensätze (weil, obwohl, während, wenn) durch eine Präposition + Nomen + Genitiv ersetzt: 'Weil die Kosten steigen...' → 'Wegen des Anstiegs der Kosten...'. Nomen-Verb-Verbindungen (in Erwägung ziehen, eine Entscheidung treffen, zur Verfügung stehen) verleihen Texten juristische und fachliche Präzision.",
      proTip: "Transformationsregel: 'weil' → wegen/aufgrund (+ Gen.), 'obwohl' → trotz (+ Gen.), 'wenn' → bei (+ Dat.), 'damit' → zur (+ Dat.).",
      examples: [
        "Verbal: Die Klinikleitung erwägt eine neue Schichtregelung. → Nominal: Die Klinikleitung zieht eine Neuregelung in Erwägung.",
        "Aufgrund der hohen Nachfrage wird ein zusätzlicher B2-Kurs eingerichtet.",
        "Zur Vermeidung von Missverständnissen erfolgt die Dokumentation nach ISBAR.",
      ],
    },
    flashcards: GRAMMAR_PILLAR_FLASHCARD_DECKS["b2-grammar-01-nominalstil"],
    questions: [],
  },
  {
    id: "b2-grammar-02-passiversatz-konjunktiv1",
    level: "b2",
    index: 2,
    indexLabel: "SÄULE 02 · GRAMMATIK B2",
    title: "Säule 02 · Passiversatzformen & Konjunktiv I (Indirekte Rede)",
    subtitle: "122 Säulen B2-Architektur: sein + zu + Infinitiv, sich lassen + Infinitiv, -bar/-lich und Konjunktiv I in Berichten.",
    badge: "122 SÄULEN · GRAMMAR",
    topics: ["Passiversatz", "sein + zu + Infinitiv", "sich lassen", "Konjunktiv I"],
    pages: 4,
    audioUrl: "",
    skill: "grammar",
    contentType: "grammar",
    module: "02-grammar",
    grammarNotes: {
      rule: "'sein + zu + Infinitiv' ersetzt Passiv mit müssen/sollen oder können ('Die Werte sind zu prüfen' = müssen geprüft werden). 'sich lassen + Infinitiv' und Adjektive auf '-bar/-lich' ersetzen Passiv mit können ('Das Problem lässt sich lösen / ist lösbar'). Konjunktiv I (er sei, habe, werde, komme) markiert neutrale indirekte Rede in Arztbriefen und Nachrichten.",
      proTip: "Wenn Konjunktiv I und Indikativ gleich sind (z. B. 'sie haben'), weicht man auf Konjunktiv II ('sie hätten') aus!",
      examples: [
        "Obligation: Alle Befunde sind unverzüglich an den Stationsarzt weiterzuleiten.",
        "Possibility: Die Nebenwirkungen lassen sich medikamentös gut kontrollieren.",
        "Indirekte Rede: Der Patient gab an, er habe seit drei Tagen starke Schmerzen und sei gestern gestürzt.",
      ],
    },
    flashcards: GRAMMAR_PILLAR_FLASHCARD_DECKS["b2-grammar-02-passiversatz-konjunktiv1"],
    questions: [],
  },
  {
    id: "b2-grammar-03-partizipialattribute",
    level: "b2",
    index: 3,
    indexLabel: "SÄULE 03 · GRAMMATIK B2",
    title: "Säule 03 · Partizip I/II als Adjektiv & Subjektive Modalverben",
    subtitle: "122 Säulen B2-Architektur: Erweiterte Partizipialattribute links vom Nomen und Vermutungen mit müssen/dürften/sollen.",
    badge: "122 SÄULEN · GRAMMAR",
    topics: ["Partizip I vs. II", "Linksattribut", "Subjektive Modalverben", "Vermutung"],
    pages: 4,
    audioUrl: "",
    skill: "grammar",
    contentType: "grammar",
    module: "02-grammar",
    grammarNotes: {
      rule: "Partizip I (Infinitiv + -d: der behandelnde Arzt) ist aktiv und gleichzeitig. Partizip II (der untersuchte Patient) ist passiv und meist vorzeitig. Bei subjektiven Modalverben drückt 'muss' ~95% Sicherheit aus, 'dürfte' ~75%, 'kann/könnte' ~50%, und 'soll' eine unbestätigte Information Dritter.",
      proTip: "Lösen Sie lange Linksattribute von rechts nach links auf: 'der [seit gestern auf Station 4 liegende] Patient' = der Patient, der seit gestern auf Station 4 liegt.",
      examples: [
        "Partizip I (Aktiv): Die zunehmende Nachfrage nach Pflegekräften erfordert schnelle Verfahren.",
        "Partizip II (Passiv): Das von der Behörde anerkannte Diplom berechtigt zur Arbeitsaufnahme.",
        "Subjektives Modalverb: Er dürfte bereits in Berlin angekommen sein. / Die Klinik soll sehr modern sein.",
      ],
    },
    flashcards: GRAMMAR_PILLAR_FLASHCARD_DECKS["b2-grammar-03-partizipialattribute"],
    questions: [],
  },
];

export const ALL_GRAMMAR_PILLARS: CurriculumLabMeta[] = [
  ...A1_GRAMMAR_PILLARS,
  ...A2_GRAMMAR_PILLARS,
  ...B1_GRAMMAR_PILLARS,
  ...B2_GRAMMAR_PILLARS,
  ...C1_GRAMMAR_PILLARS,
];

export const GRAMMAR_PILLARS_MAP = new Map<string, CurriculumLabMeta>(
  ALL_GRAMMAR_PILLARS.map((pillar) => [pillar.id.toLowerCase(), pillar]),
);

export function getGrammarPillarsForLevel(level: string): CurriculumLabMeta[] {
  const lvl = (level || "a1").toLowerCase().trim();
  switch (lvl) {
    case "a1":
      return A1_GRAMMAR_PILLARS;
    case "a2":
      return A2_GRAMMAR_PILLARS;
    case "b1":
      return B1_GRAMMAR_PILLARS;
    case "b2":
      return B2_GRAMMAR_PILLARS;
    case "c1":
      return C1_GRAMMAR_PILLARS;
    default:
      return [];
  }
}

export function getGrammarPillarById(id: string): CurriculumLabMeta | null {
  if (!id) return null;
  const cleanId = decodeURIComponent(id).trim().toLowerCase();
  return GRAMMAR_PILLARS_MAP.get(cleanId) || null;
}

/**
 * Strict ID-based Hören audio binding.
 * Every exam_hoeren lab plays ONLY `/audio/hoeren/labs/<lab.id>.mp3`, rendered from
 * HOEREN_LAB_SCRIPTS[lab.id]. A lab without a registered script gets NO audio
 * (never a borrowed/recycled track from another exercise).
 */
function bindHoerenLabAudio(lab: CurriculumLabMeta): void {
  if (lab.contentType !== "exam_hoeren") return;
  const script = HOEREN_LAB_SCRIPTS[lab.id];
  if (script) {
    lab.audioUrl = hoerenLabAudioUrl(lab.id);
    lab.hoerenScript = script;
  } else {
    console.error(`[GTF Hören] No registered script for Hören lab "${lab.id}" — audio disabled to prevent a mismatch.`);
    lab.audioUrl = "";
    lab.hoerenScript = undefined;
  }
}

for (const lab of [...A1_CORE_LABS, ...A2_CORE_LABS, ...B1_CORE_LABS, ...B2_CORE_LABS]) {
  bindHoerenLabAudio(lab);
}

const A1_FRESH = FRESH_A1_TO_B2_LABS.filter((l) => l.level === "a1");
const A2_FRESH = FRESH_A1_TO_B2_LABS.filter((l) => l.level === "a2");
const B1_FRESH = FRESH_A1_TO_B2_LABS.filter((l) => l.level === "b1");
const B2_FRESH = FRESH_A1_TO_B2_LABS.filter((l) => l.level === "b2");

// Map of all exam & reading/listening labs across A1–C1
export const ALL_CORE_LABS: CurriculumLabMeta[] = [
  ...A1_CORE_LABS,
  ...A1_FRESH,
  ...A2_CORE_LABS,
  ...A2_FRESH,
  ...B1_CORE_LABS,
  ...B1_FRESH,
  ...B2_CORE_LABS,
  ...B2_FRESH,
  ...C1_CORE_LABS,
];

export const CORE_LABS_MAP = new Map<string, CurriculumLabMeta>(
  ALL_CORE_LABS.map((lab) => [lab.id.toLowerCase(), lab]),
);

export function getCoreLabsForLevel(level: string): CurriculumLabMeta[] {
  const lvl = (level || "a1").toLowerCase().trim();
  switch (lvl) {
    case "a1":
      return [...A1_CORE_LABS, ...A1_FRESH];
    case "a2":
      return [...A2_CORE_LABS, ...A2_FRESH];
    case "b1":
      return [...B1_CORE_LABS, ...B1_FRESH];
    case "b2":
      return [...B2_CORE_LABS, ...B2_FRESH];
    case "c1":
      return C1_CORE_LABS;
    default:
      return [];
  }
}

export function getCoreLabById(id: string, levelHint?: string): CurriculumLabMeta | null {
  if (!id) return null;
  const cleanId = decodeURIComponent(id).trim().toLowerCase();

  // 1. Exact ID match in dedicated Grammar Pillars map
  if (GRAMMAR_PILLARS_MAP.has(cleanId)) {
    return GRAMMAR_PILLARS_MAP.get(cleanId)!;
  }

  // 2. Exact ID match in exam core labs map
  if (CORE_LABS_MAP.has(cleanId)) {
    return CORE_LABS_MAP.get(cleanId)!;
  }

  // 3. Exact match across ALL_CORE_LABS
  const exact = ALL_CORE_LABS.find((l) => l.id.toLowerCase() === cleanId);
  if (exact) return exact;

  // 4. ONLY allow 'vocab-' prefix stripping for vocabulary decks; NEVER strip 'grammar-' to blend exam tasks into grammar!
  if (cleanId.startsWith("vocab-")) {
    const stripped = cleanId.replace(/^vocab-/, "");
    if (CORE_LABS_MAP.has(stripped)) {
      return CORE_LABS_MAP.get(stripped)!;
    }
    const foundStripped = ALL_CORE_LABS.find((l) => l.id.toLowerCase() === stripped);
    if (foundStripped) return foundStripped;
  }

  // 5. Strict explicit lab format ONLY: e.g. 'b1-lab-01', 'a2-lab-11', 'lab-01'
  // NEVER match generic topic slugs or 'grammar-*' routes
  const explicitLabMatch = cleanId.match(/^(?:([a-z0-9_]+)-)?lab-?0?([1-9]\d*)(?:-.*|$)/);
  if (explicitLabMatch) {
    const rawLvl = explicitLabMatch[1] || levelHint || "";
    const inferredLevel =
      rawLvl === "a1" || rawLvl === "a2" || rawLvl === "b1" || rawLvl === "b2" || rawLvl === "c1"
        ? rawLvl
        : levelHint === "a1" || levelHint === "a2" || levelHint === "b1" || levelHint === "b2" || levelHint === "c1"
        ? levelHint
        : undefined;

    if (inferredLevel) {
      const idx = parseInt(explicitLabMatch[2], 10);
      const lvlLabs = getCoreLabsForLevel(inferredLevel);
      const found = lvlLabs.find((l) => l.index === idx);
      if (found) return found;
    }
  }

  // Do not perform fuzzy or index-digit matching on arbitrary non-lab topics!
  return null;
}

export function convertLabToWorkbook(lab: CurriculumLabMeta): Workbook {
  const isGrammar = lab.contentType === "grammar";
  const base: Workbook = {
    id: lab.id,
    title: lab.title,
    subtitle: lab.subtitle,
    level: lab.level as Level,
    contentType: lab.contentType,
    module: lab.module,
    productSlug: lab.id,
    isFree: true,
    priceEur: 0,
    priceInr: 0,
    pages: lab.pages,
    coverColor: isGrammar ? "#134074" : "#0D1017",
    topics: lab.topics,
    audioUrl: lab.contentType === "exam_hoeren" || lab.contentType === "exam_sprechen" ? lab.audioUrl : "",
    hoerenTranscript: lab.contentType === "exam_hoeren" ? lab.hoerenScript?.turns : undefined,
    skill: lab.skill,
    grammarNotes: isGrammar ? lab.grammarNotes : undefined,
    readingPassage: !isGrammar ? lab.readingPassage : undefined,
    flashcards: isGrammar ? (lab.flashcards || []) : [],
    questions: isGrammar ? [] : lab.questions,
  };
  return isGrammar ? base : shuffleWorkbookMcqs(base);
}

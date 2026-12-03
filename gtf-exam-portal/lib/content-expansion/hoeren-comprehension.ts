/**
 * Gateway To Future (GTF) — Hören Comprehension Depth Layer
 *
 * Pure additive coaching metadata layered ON TOP of our SHA-256 verified
 * studio Hören tracks (`public/audio/hoeren/AUDIO_MANIFEST.json`).
 * Never modifies scripts or audio URLs — preserves 100% `verify:hoeren` integrity.
 */

import type { ContentPackMeta, HoerenComprehensionGuide } from "./types";

export const HOEREN_COMPREHENSION_GUIDES: Record<
  "a1" | "a2" | "b1" | "b2" | "c1",
  HoerenComprehensionGuide
> = {
  a1: {
    level: "a1",
    examFormat: "Goethe/telc Start Deutsch 1 · Teil 1 (2×), Teil 2 (1× Ansagen), Teil 3 (2× Mailbox)",
    playbackRule:
      "Teil 2 station/store announcements play only ONCE in real exams — catch numbers, platform/gate, and closing times on pass 1.",
    highFrequencySignals: [
      "Uhrzeit (halb acht = 07:30, Viertel vor = :45)",
      "Gleis / Ausgang / Stockwerk (Zahlen 13–99)",
      "Preis & Rabatt (Euro / Cent)",
      "Korrektur-Signale (Nein, Entschuldigung, doch erst um…)",
    ],
    distractorRules: [
      {
        id: "a1-time-flip",
        labelDe: "Uhrzeit-Korrektur & halb-Falle",
        patternTitle: "Half-past shift & self-corrections",
        exampleTrapDe: "„Der Zug fährt um halb neun — Entschuldigung, erst um neun Uhr zehn.“",
        hinglishDecode:
          "German mein 'halb neun' 8:30 hota hai (9:30 nahi!), aur speaker agar 'Entschuldigung / Moment' bole toh pehla number trap hai!",
        linkedMistakeCode: "HOEREN_TIME_TRAP",
      },
      {
        id: "a1-negation",
        labelDe: "Verneinung (nicht / kein / geschlossen)",
        patternTitle: "Quiet negation words",
        exampleTrapDe: "„Heute gibt es leider keinen Apfelkuchen mehr.“",
        hinglishDecode:
          "'Apfelkuchen' sunte hi tick mat karo — end tak suno kahin 'nicht / kein / leider geschlossen' toh nahi aa raha!",
        linkedMistakeCode: "HOEREN_NEGATION_DIST",
      },
    ],
    preListenChecklist: [
      "Read every number, time, and day in the 3 options before pressing Play.",
      "Listen for the LAST confirmed detail after 'aber', 'nein', or 'doch'.",
      "For Teil 2 (1× play), focus on verb + location ('kommt an / fährt ab / geschlossen').",
    ],
  },
  a2: {
    level: "a2",
    examFormat: "Goethe/telc A2 · Alltagsdialoge, Radioansagen & Terminänderungen",
    playbackRule:
      "Dialogues often mention all 3 options (A, B, C) aloud — two are rejected and only one is agreed upon.",
    highFrequencySignals: [
      "Terminverschiebung (verschoben auf / fällt aus / statt Dienstag)",
      "Wetter & Kleidung (Regen, windig, kühl vs. sonnig)",
      "Preisvergleich (ermäßigt, kostenlos, nur heute)",
      "Zustimmung / Ablehnung (Gute Idee! vs. Lieber nicht)",
    ],
    distractorRules: [
      {
        id: "a2-all-three-mentioned",
        labelDe: "Alle 3 Optionen werden genannt",
        patternTitle: "Elimination trap in dialogues",
        exampleTrapDe: "„Wollen wir ins Kino? — Nein, lieber schwimmen, oder noch besser: Rad fahren.“",
        hinglishDecode:
          "A2 mein examiner teeno options bolta hai! Rejections ('nein, lieber nicht, zu teuer') cross out karo aur final agreement pakdo.",
        linkedMistakeCode: "HOEREN_NEGATION_DIST",
      },
      {
        id: "a2-schedule-shift",
        labelDe: "Termin- & Ortswechsel",
        patternTitle: "Original vs. rescheduled time",
        exampleTrapDe: "„Der Kurs war am Montag, aber ab dieser Woche treffen wir uns am Donnerstag.“",
        hinglishDecode:
          "Purana schedule ('war am Montag') distractor hota hai — 'aber ab jetzt / stattdessen' ke baad wala asli answer hai.",
        linkedMistakeCode: "HOEREN_TIME_TRAP",
      },
    ],
    preListenChecklist: [
      "Underline the question word (Wann? Wo? Warum? Wer?) before audio starts.",
      "Track speaker agreement: the first proposal is rarely the final answer.",
      "Watch time expressions: 'übermorgen', 'in zwei Tagen', 'nächsten Freitag'.",
    ],
  },
  b1: {
    level: "b1",
    examFormat: "Goethe/telc B1 · Kurze Nachrichten, Vortrag, Gespräch & Radiodiskussion",
    playbackRule:
      "Pass 1 = global stance & main topic; Pass 2 (where permitted) = confirm paraphrases and speaker attribution.",
    highFrequencySignals: [
      "Meinungs-Signale (Meiner Meinung nach, ich halte das für…, allerdings)",
      "Kontrast-Konnektoren (obwohl, trotzdem, einerseits … andererseits, jedoch)",
      "Paraphrasen (statt exact word → Synonym im Fragetext)",
      "Sprecher-Zuordnung (Moderator vs. Gast A vs. Gast B)",
    ],
    distractorRules: [
      {
        id: "b1-paraphrase-match",
        labelDe: "Wörtliche Falle vs. Synonym",
        patternTitle: "Exact-word distractor vs. paraphrased truth",
        exampleTrapDe:
          "Audio: „Die Mieten sind kaum noch bezahlbar.“ → Correct option: „Wohnen ist sehr teuer geworden.“",
        hinglishDecode:
          "B1 mein jis option mein exact audio word copy ho woh aksar trap hota hai; correct option same meaning ko alag words mein bolta hai!",
        linkedMistakeCode: "LESEN_SYNONYM_PARAPHRASE",
      },
      {
        id: "b1-concession-pivot",
        labelDe: "Einräumung (Zwar … aber / Obwohl)",
        patternTitle: "Concession pivot flips speaker stance",
        exampleTrapDe:
          "„Zwar spart Homeoffice Zeit, aber mir fehlt der direkte Austausch im Büro.“",
        hinglishDecode:
          "'Zwar ... aber' mein speaker ka real stance hamesha 'aber' ke BAAD aata hai — first half sirf concession hai.",
        linkedMistakeCode: "HOEREN_NEGATION_DIST",
      },
    ],
    preListenChecklist: [
      "In Radiodiskussion (Teil 4), write initials of both guests beside statements first.",
      "Listen for tone + qualifiers ('nicht unbedingt', 'kaum', 'selten', 'nur teilweise').",
      "Never leave blanks — eliminate 1 obviously contradicted option immediately.",
    ],
  },
  b2: {
    level: "b2",
    examFormat: "Goethe/telc B2 (Beruf & Pflege) · Fachvorträge, Interviews & Komplexe Standpunkte",
    playbackRule:
      "B2 tests implicit attitude, hedging, and multi-clause cause/effect — track who holds which viewpoint and why.",
    highFrequencySignals: [
      "Einschränkungen (sofern, vorausgesetzt dass, abgesehen von, kaum)",
      "Kritische Distanz (angeblich, es wird behauptet, dem widerspreche ich)",
      "Ursache & Folge (infolgedessen, daher, aufgrund dessen)",
      "Klinische / Berufliche Präzision (Dosierung, Übergabe, Frist, Zuständigkeit)",
    ],
    distractorRules: [
      {
        id: "b2-hedging",
        labelDe: "Abschwächung & Konjunktiv I/II",
        patternTitle: "Absolute statements vs. nuanced speaker view",
        exampleTrapDe:
          "Audio: „Das Verfahren könnte in bestimmten Fällen hilfreich sein.“ (NOT „immer wirksam“).",
        hinglishDecode:
          "B2 mein 'immer / alle / völlig / garantiert' wale extreme options almost always false hote hain jab speaker 'könnte / teilweise / unter Umständen' bole.",
        linkedMistakeCode: "HOEREN_NEGATION_DIST",
      },
      {
        id: "b2-speaker-attribution",
        labelDe: "Indirekte Rede & Zitate",
        patternTitle: "Quoting critics vs. own opinion",
        exampleTrapDe:
          "„Kritiker behaupten, das Modell sei zu teuer — unsere Daten zeigen jedoch das Gegenteil.“",
        hinglishDecode:
          "Check karo speaker APNI opinion bol raha hai ya kisi aur ('Kritiker meinen / es heißt') ko quote karke reject kar raha hai!",
        linkedMistakeCode: "LESEN_SYNONYM_PARAPHRASE",
      },
    ],
    preListenChecklist: [
      "Flag extreme quantifiers ('immer', 'nie', 'ausschließlich') in options before playback.",
      "Note cause-effect markers ('aufgrund', 'infolgedessen', 'hingegen') during interviews.",
      "In B2 Pflege/Beruf dialogues, double-check handover times, dosages, and responsibility.",
    ],
  },
  c1: {
    level: "c1",
    examFormat: "Goethe-Zertifikat C1 & telc C1 Hochschule · Wissenschaftspodcast, Vorlesung & Podiumsdiskussion",
    playbackRule:
      "Vorlesungsauszüge laufen im Prüfungsmodus oft nur 1× in natürlichem akademischem Sprechtempo — achten Sie auf Konjunktiv-I-Distanzierung und Nominalphrasen.",
    highFrequencySignals: [
      "Distanzierung im Konjunktiv I (es heißt, dem Vernehmen nach, die Studie lege nahe)",
      "Konzessive Wendungen (ungeachtet dessen, gleichwohl, nichtsdestotrotz)",
      "Bedingungs- & Einschränkungsmarker (vorausgesetzt, insofern als, mit der Einschränkung)",
      "Implizite Bewertung (zu kurz greifen, fragwürdig erscheinen, außer Acht lassen)",
    ],
    distractorRules: [
      {
        id: "c1-konjunktiv-distance",
        labelDe: "Konjunktiv-I-Distanz vs. Eigenmeinung",
        patternTitle: "Reported third-party thesis vs. speaker's synthesis",
        exampleTrapDe:
          "„In älteren Studien hieß es, Mehrsprachigkeit überfordere Kinder — neuere Daten widerlegen dies klar.“",
        hinglishDecode:
          "C1 Vorlesung mein speaker pehle purana/rival thesis Konjunktiv I mein quote karta hai aur phir 'gleichwohl / indes / neuere Befunde zeigen' se apna real conclusion deta hai!",
        linkedMistakeCode: "C1_KONJUNKTIV_I_INDIRECT",
      },
      {
        id: "c1-nominal-compression",
        labelDe: "Nominalverdichtung in den Optionen",
        patternTitle: "Spoken clause compressed into C1 nominal option",
        exampleTrapDe:
          "Audio: „Weil geeignete Vergleichsdaten fehlten…“ → Option: „Mangels geeigneter Vergleichsdaten…“",
        hinglishDecode:
          "Audio mein verbal clause bola jaata hai aur C1 option usse Nominalstil ('mangels / infolge / angesichts') mein likhta hai!",
        linkedMistakeCode: "C1_NOMINAL_VERBAL_STYLE",
      },
    ],
    preListenChecklist: [
      "Markieren Sie vorab Schlüsselbegriffe (Ursache, Bedingung, Kritik, Fazit) in den vier Optionen.",
      "Trennen Sie beim Mitschreiben klar zwischen referierter Fremdmeinung und Position der Vortragenden.",
      "Achten Sie auf einschränkende Partikeln ('lediglich', 'allenfalls', 'mitunter', 'keineswegs').",
    ],
  },
};

export function getHoerenComprehensionGuide(levelRaw?: string): HoerenComprehensionGuide {
  const norm = (levelRaw || "b1").toLowerCase();
  if (norm.startsWith("a1")) return HOEREN_COMPREHENSION_GUIDES.a1;
  if (norm.startsWith("a2")) return HOEREN_COMPREHENSION_GUIDES.a2;
  if (norm.startsWith("c1")) return HOEREN_COMPREHENSION_GUIDES.c1;
  if (norm.startsWith("b2") || norm.includes("pflege") || norm.includes("medizin")) {
    return HOEREN_COMPREHENSION_GUIDES.b2;
  }
  return HOEREN_COMPREHENSION_GUIDES.b1;
}

export const HOEREN_DEPTH_META: ContentPackMeta = {
  packId: "gtf-hoeren-comprehension-depth-v3",
  divisionCode: "DIV-01",
  title: "A1–B2 Hören Distractor & Signal-Word Coaching Profiles",
  status: "verified_live",
  itemCount: 4,
  verifiedAgainst: "SHA-256 bound AUDIO_MANIFEST.json (89 tracks untouched)",
};

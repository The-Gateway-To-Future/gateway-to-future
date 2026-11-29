/**
 * Gateway To Future (GTF) — Verified Studienkolleg Content Expansion Packs
 *
 * Adds authentic university-style C-Tests (RWTH Aachen T-Kurs, Universität Leipzig W-Kurs)
 * and 6 additional Ohne-Taschenrechner Math Sprint problems (bringing the bank to
 * 6 C-Tests and 18 non-calculator math items).
 */

import type { CTestPassage, StkMathSprintQuestion } from "@/lib/studienkolleg-drills";
import type { ContentPackMeta } from "./types";

export const STK_EXPANSION_CTESTS: CTestPassage[] = [
  {
    id: "ctest-rwth-aachen",
    university: "RWTH Aachen",
    trackLabel: "T-Kurs (Maschinenbau / Informatik)",
    title: "Wasserstoffspeicherung & Industrielle Mobilität",
    recommendedMinutes: 10,
    encodedText:
      "Grüner Wasserstoff gilt als ein zentraler Baustein für eine klimaneutrale Industrie in Europa. " +
      "Bei d[er] Elektrolyse wi[rd] Wasser mit[hilfe] erneuerbaren Stro[ms] in Wasserstoff u[nd] Sauerstoff gespa[lten]. " +
      "Die größ[te] technische Herausfor[derung] besteht jed[och] in d[er] sicheren Speich[erung] und d[em] effizienten Trans[port]. " +
      "Wissenschaf[tler] entwickeln dah[er] neue Speichermate[rialien], die ho[hen] Drücken standh[alten] können. " +
      "Langfri[stig] soll di[ese] Technologie d[en] Schwerlastverkehr deut[lich] emissionsärmer mac[hen].",
    hintHinglish:
      "RWTH Aachen T-Kurs tip: Dativ/Akkusativ articles ('bei DER', 'in DER', 'dem', 'den'), Passiv ('wird ... gespalten'), aur compound verbs ('standhalten') par focus karo!",
  },
  {
    id: "ctest-uni-leipzig",
    university: "Universität Leipzig",
    trackLabel: "W-Kurs (Wirtschaft)",
    title: "Fachkräftemangel & Duale Ausbildung",
    recommendedMinutes: 10,
    encodedText:
      "Der demografische Wandel verändert den deutschen Arbeitsmarkt in nahezu allen Branchen spürbar. " +
      "Viele Betr[iebe] suchen drin[gend] qualifizierte Nachwu[chskräfte] im Hand[werk], in d[er] Pflege u[nd] in d[er] IT-Branche. " +
      "Das dua[le] Ausbildungssystem verbi[ndet] theoretischen Unterr[icht] in d[er] Berufsschule m[it] praktischer Erfah[rung] im Unterne[hmen]. " +
      "Internatio[nale] Bewerber profit[ieren] von ei[ner] festen Vergüt[ung] und gu[ten] Übernahmechancen. " +
      "Voraussetz[ung] bleiben jed[och] solide Deutschke[nntnisse] und ei[ne] sorgfältige Vorbere[itung].",
    hintHinglish:
      "Leipzig W-Kurs tip: Wirtschaft nouns ('Betriebe', 'Nachwuchskräfte', 'Vergütung') aur Dativ nach 'mit/in/von' ('in der', 'mit praktischer Erfahrung', 'von einer') catch karo!",
  },
];

export const STK_EXPANSION_MATH_SPRINT: StkMathSprintQuestion[] = [
  {
    id: "stk-m-13",
    track: "t_kurs",
    topic: "Exponentialgleichungen",
    promptLatex: "Lösen Sie ohne Taschenrechner nach $x$ auf: $2^{x+1} = 16$",
    placeholder: "z. B. 3",
    acceptedAnswers: ["3", "x=3", "x = 3"],
    displayAnswer: "$x = 3$",
    stepsLatex: [
      "$16 = 2^4 \\Rightarrow 2^{x+1} = 2^4$",
      "Exponentenvergleich: $x + 1 = 4 \\Rightarrow x = 3$",
    ],
    mentalShortcutHinglish:
      "Same base banao: 16 = 2⁴ hota hai. Base cancel karo → x + 1 = 4 → seedha x = 3!",
  },
  {
    id: "stk-m-14",
    track: "t_kurs",
    topic: "Analysis · Nullstellen",
    promptLatex: "Bestimmen Sie die positive Nullstelle der Funktion $f(x) = x^2 - 25$.",
    placeholder: "z. B. 5",
    acceptedAnswers: ["5", "+5", "x=5"],
    displayAnswer: "$x = 5$",
    stepsLatex: [
      "$x^2 - 25 = 0 \\Rightarrow (x - 5)(x + 5) = 0$",
      "Lösungen: $x_1 = -5,\\; x_2 = 5 \\Rightarrow$ positive Nullstelle $= 5$",
    ],
    mentalShortcutHinglish:
      "Nullstelle matlab f(x) = 0. x² = 25 ke do roots hain (+5, -5) — question 'positive' puch raha hai, so answer = 5!",
  },
  {
    id: "stk-m-15",
    track: "w_kurs",
    topic: "BWL · Break-Even-Menge",
    promptLatex:
      "Fixkosten $K_f = 600\\,\\text{€}$, Preis $p = 20\\,\\text{€}$, variable Stückkosten $k_v = 8\\,\\text{€}$. Berechnen Sie die Break-Even-Menge $x$.",
    placeholder: "z. B. 50",
    acceptedAnswers: ["50", "50 stück", "x=50"],
    displayAnswer: "$x = 50$",
    stepsLatex: [
      "Deckungsbeitrag pro Stück: $db = p - k_v = 20 - 8 = 12\\,\\text{€}$",
      "$x_{\\text{BE}} = \\frac{K_f}{db} = \\frac{600}{12} = 50$",
    ],
    mentalShortcutHinglish:
      "W-Kurs golden formula: Break-Even = Fixkosten / (Preis - variable Kosten) = 600 / (20 - 8) = 600 / 12 = 50!",
  },
  {
    id: "stk-m-16",
    track: "w_kurs",
    topic: "Finanzmathematik · Zinseszins",
    promptLatex:
      "Ein Kapital von $1000\\,\\text{€}$ wird $2$ Jahre lang zu $10\\%$ Jahreszins mit Zinseszins angelegt. Wie hoch ist das Endkapital (in €)?",
    placeholder: "z. B. 1210",
    acceptedAnswers: ["1210", "1210€", "1210 €", "1210,00", "1210.00"],
    displayAnswer: "$1210\\,\\text{€}$",
    stepsLatex: [
      "$K_2 = K_0 \\cdot (1 + i)^2 = 1000 \\cdot (1{,}1)^2$",
      "$1{,}1^2 = 1{,}21 \\Rightarrow K_2 = 1000 \\cdot 1{,}21 = 1210\\,\\text{€}$",
    ],
    mentalShortcutHinglish:
      "Zinseszins (compound interest) mein simple interest 1200€ trap hota hai! 11² = 121 yaad rakho → 1000 × 1.21 = 1210€!",
  },
  {
    id: "stk-m-17",
    track: "m_kurs",
    topic: "Physik / Chemie · Halbwertszeit",
    promptLatex:
      "Eine Probe von $80\\,\\text{mg}$ hat eine Halbwertszeit von $4$ Stunden. Wie viel $\\text{mg}$ sind nach $12$ Stunden noch vorhanden?",
    placeholder: "z. B. 10",
    acceptedAnswers: ["10", "10mg", "10 mg"],
    displayAnswer: "$10\\,\\text{mg}$",
    stepsLatex: [
      "Anzahl der Halbwertszeiten: $n = \\frac{12}{4} = 3$",
      "$m(12) = 80 \\cdot \\left(\\frac{1}{2}\\right)^3 = \\frac{80}{8} = 10\\,\\text{mg}$",
    ],
    mentalShortcutHinglish:
      "12/4 = 3 baar half karna hai: 80 → 40 → 20 → 10 mg. Zero calculator needed!",
  },
  {
    id: "stk-m-18",
    track: "m_kurs",
    topic: "Stochastik · Laplace-Wahrscheinlichkeit",
    promptLatex:
      "In einer Urne liegen $3$ rote und $5$ blaue Kugeln. Wie groß ist die Wahrscheinlichkeit (als Bruch `3/8` oder Dezimalzahl `0,375`), eine rote Kugel zu ziehen?",
    placeholder: "z. B. 3/8 oder 0,375",
    acceptedAnswers: ["3/8", "0.375", "0,375", "37.5%", "37,5%"],
    displayAnswer: "$\\frac{3}{8} = 0{,}375$",
    stepsLatex: [
      "Gesamtzahl der Kugeln: $3 + 5 = 8$",
      "$P(\\text{rot}) = \\frac{\\text{günstige}}{\\text{mögliche}} = \\frac{3}{8} = 0{,}375$",
    ],
    mentalShortcutHinglish:
      "Total balls 3 + 5 = 8. Red = 3 → fraction 3/8 (ya 3 × 0.125 = 0,375)!",
  },
];

export const STK_EXPANSION_META: ContentPackMeta = {
  packId: "gtf-stk-expansion-v3",
  divisionCode: "DIV-04",
  title: "Studienkolleg Aufnahmeprüfung Pack (RWTH Aachen & Uni Leipzig + 6 Mental Math Drills)",
  status: "verified_live",
  itemCount: STK_EXPANSION_CTESTS.length + STK_EXPANSION_MATH_SPRINT.length,
  verifiedAgainst: "TU Berlin / LMU / KIT / RWTH / Leipzig Aufnahmeprüfung syllabus",
};

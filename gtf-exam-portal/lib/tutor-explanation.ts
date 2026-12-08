/**
 * Gateway To Future (GTF) — Shared Tutor Explanation Formatter
 *
 * Transforms raw answer keys into clear, structured teaching notes:
 *  - Why the correct answer works (plain English anchor + German rule)
 *  - Grammar / Exam Rule Spotlight (reusable pattern takeaway)
 *  - Why the chosen wrong option fails (clear contrast when missed)
 *
 * Zero RegExp lookbehinds for full compatibility with iOS/iPadOS Safari < 16.4.
 */

export interface TutorBreakdown {
  headline: string;
  whyCorrect: string;
  ruleSpotlight: string | null;
  whyWrong: string | null;
}

function detectRuleSpotlight(
  prompt: string,
  rawExplanation: string,
  correctText: string,
): string | null {
  const combined = `${prompt} ${rawExplanation} ${correctText}`.toLowerCase();

  if (/\b(weil|obwohl|dass|damit|wenn|während|nachdem|bevor|sodass)\b|nebensatz|verbendstellung/i.test(combined)) {
    return "Subordinate Clause Rule (Nebensatz): Connectors like weil, obwohl, dass, wenn, and damit send the conjugated verb to the very end of the clause.";
  }
  if (/\b(deshalb|trotzdem|darum|deswegen|folglich|jedoch)\b|inversion/i.test(combined)) {
    return "Inversion Rule (Position 2): After adverb connectors like deshalb, trotzdem, or darum, the conjugated verb comes immediately next (before the subject).";
  }
  if (/\b(würde|würden|hätte|hätten|wäre|wären|könnte|könnten|sollte|sollten|möchte)\b|konjunktiv\s*ii\b/i.test(combined)) {
    return "Polite & Hypothetical Mood (Konjunktiv II): Use würde/hätte/wäre/könnte/sollte for polite requests, advice, wishes, and unreal conditions.";
  }
  if (/\b(konjunktiv\s*i|indirekte rede)\b|\b(sei|habe|werde|könne)\b.*\b(sagte|berichtet|erklärte|behauptet)/i.test(combined)) {
    return "Indirect Speech (Konjunktiv I): Used in academic and news reporting (sei, habe, werde) to report statements neutrally; switch to Konjunktiv II if plural forms match present tense.";
  }
  if (/\b(passiv|vorgangspassiv|zustandspassiv|passiversatz|sich lassen)\b|\bwird\b.*\b(ge\w+[tn]|worden)\b/i.test(combined)) {
    return "Passive Voice (Passiv): Highlights the action rather than who does it (werden + Partizip II; use 'von' for people, 'durch' for causes/tools).";
  }
  if (/\b(wegen|trotz|während|angesichts|aufgrund|innerhalb|außerhalb)\b|\bgenitiv\b/i.test(combined)) {
    return "Genitive Prepositions: Prepositions like wegen, trotz, während, and aufgrund take the genitive case (des/eines + -s/-es on masculine and neuter nouns).";
  }
  if (/\b(akkusativ|den |einen |keinen |meinen )\b/i.test(combined) && !/\bdativ\b/i.test(combined)) {
    return "Accusative Direct Object: Only masculine singular nouns shift in the accusative (der → den, ein → einen, kein → keinen); die, das, and plural stay unchanged.";
  }
  if (/\b(dativ|dem |einem |keinem |mit |bei |nach |seit |von |zu |aus |gegenüber)\b/i.test(combined)) {
    return "Dative Case Rule: Triggered by static location (Wo?), indirect recipients, or dative prepositions (mit, bei, nach, zu, von, seit, aus): dem / der (fem.) / den + -n (plural).";
  }
  if (/\b(partizip|linksattribut|gerundivum)\b/i.test(combined)) {
    return "Extended Modifier (Partizipialattribut): Read left-to-right from the article to the noun at the end; Partizip I (-end) = active ongoing action, Partizip II = completed/passive.";
  }
  if (/\b(nicht|kein|keine|doch|erst|statt|nur|eigentlich|allerdings)\b|trap|falle|richtig\/falsch/i.test(combined)) {
    return "Exam Signal Watch: Listening and reading tasks often mention one detail first, then flip it with nicht, kein, doch, erst, or allerdings.";
  }

  return null;
}

function cleanOptionLabel(label?: string | null): string {
  const raw = (label || "").trim();
  if (!raw) return "";
  if (/^[a-d]$/i.test(raw)) return raw.toUpperCase();
  return raw;
}

export function buildTutorBreakdown(params: {
  isCorrect: boolean;
  prompt: string;
  chosenLabel?: string | null;
  chosenText?: string | null;
  correctLabel?: string | null;
  correctText?: string | null;
  rawExplanation?: string | null;
  level?: string;
}): TutorBreakdown {
  const {
    isCorrect,
    prompt,
    chosenLabel,
    chosenText,
    correctLabel,
    correctText,
    rawExplanation,
  } = params;

  const cleanExp = (rawExplanation || "").trim();
  const cLabel = cleanOptionLabel(correctLabel);
  const wLabel = cleanOptionLabel(chosenLabel);

  const formattedCorrect =
    cLabel && correctText && !correctText.startsWith(`${cLabel})`)
      ? `${cLabel}) ${correctText}`
      : correctText || cLabel || "the verified answer";

  const formattedChosen =
    wLabel && chosenText && !chosenText.startsWith(`${wLabel})`)
      ? `${wLabel}) ${chosenText}`
      : chosenText || wLabel || "";

  const headline = isCorrect ? "Spot on — Great reasoning!" : "Not quite — Let's unpack why";

  const whyCorrect = cleanExp
    ? `${formattedCorrect} is correct. ${cleanExp}`
    : `${formattedCorrect} accurately matches the meaning and grammar required in this question.`;

  const ruleSpotlight = detectRuleSpotlight(prompt, cleanExp, correctText || "");

  let whyWrong: string | null = null;
  if (!isCorrect && formattedChosen) {
    whyWrong = `You picked ${formattedChosen}, which does not match the required context or grammar constraint satisfied by ${formattedCorrect}.`;
  }

  return {
    headline,
    whyCorrect,
    ruleSpotlight,
    whyWrong,
  };
}

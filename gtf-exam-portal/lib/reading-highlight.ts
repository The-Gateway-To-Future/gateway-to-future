/**
 * Reading Passage Smart Auto-Highlight Helpers
 *
 * Pure, dependency-free matching between an active Focus Stage question and
 * paragraphs in a German reading passage (or inline gaps in Sprachbausteine).
 * Uses zero RegExp lookbehinds for full iPadOS Safari < 16.4 compatibility.
 */

const STOPWORDS = new Set([
  // German high-frequency function words
  "aber", "alle", "allem", "allen", "aller", "alles", "als", "also", "am", "an",
  "ander", "andere", "anderem", "anderen", "anderer", "anderes", "anders", "auch",
  "auf", "aus", "bei", "beim", "beide", "beiden", "beides", "bis", "bist", "da",
  "dabei", "dadurch", "dafür", "dagegen", "daher", "damit", "danach", "dann", "darauf",
  "daraus", "darin", "darüber", "darum", "darunter", "das", "dass", "daß", "davon",
  "davor", "dazu", "dein", "deine", "dem", "den", "denen", "denn", "der", "deren",
  "derer", "des", "dessen", "desto", "dich", "die", "dies", "diese", "diesem",
  "diesen", "dieser", "dieses", "dir", "doch", "dort", "du", "durch", "eben",
  "ehe", "eher", "eigen", "eigene", "ein", "eine", "einem", "einen", "einer", "eines",
  "einige", "einigem", "einigen", "einiger", "einiges", "einmal", "entlang", "er",
  "erst", "erste", "ersten", "erster", "erstes", "es", "etwa", "etwas", "euch",
  "euer", "eure", "falls", "fast", "folgende", "folgenden", "für", "ganz", "gar",
  "gegen", "gehen", "geht", "gemäß", "genau", "gerade", "gern", "gibt", "haben",
  "hat", "hatte", "hätten", "hatten", "heißt", "her", "hier", "hin", "hinter",
  "ich", "ihm", "ihn", "ihnen", "ihr", "ihre", "ihrem", "ihren", "ihrer", "ihres",
  "im", "immer", "in", "indem", "infolge", "innen", "innerhalb", "ins", "ist",
  "ja", "jede", "jedem", "jeden", "jeder", "jedes", "jedoch", "jemals", "jemand",
  "jene", "jenem", "jenen", "jener", "jenes", "jetzt", "kann", "kannst", "kaum",
  "kein", "keine", "keinem", "keinen", "keiner", "keines", "können", "könnte",
  "konnte", "kurz", "lang", "lange", "laut", "leicht", "leider", "lesen", "lesetext",
  "man", "manche", "manchem", "manchen", "mancher", "manches", "mehr", "mein",
  "meine", "meinem", "meinen", "meiner", "meist", "meisten", "mich", "mir", "mit",
  "möchte", "möchten", "möglich", "muss", "müssen", "musste", "nach", "nachdem",
  "nächste", "nah", "nahe", "nämlich", "natürlich", "neben", "nein", "neue", "neuen",
  "neuer", "nicht", "nichts", "nie", "niemals", "niemand", "noch", "nun", "nur",
  "ob", "oben", "obgleich", "obwohl", "oder", "ohne", "oft", "paar", "pro",
  "recht", "richtig", "falsch", "rund", "sagt", "sagte", "sagen", "samt", "schon",
  "sehr", "sei", "seid", "seien", "sein", "seine", "seinem", "seinen", "seiner",
  "seines", "seit", "seitdem", "selber", "selbst", "sich", "sie", "ihr", "sind",
  "so", "sobald", "sodass", "sofort", "sogar", "solange", "solch", "solche", "soll",
  "sollen", "sollte", "sollten", "sondern", "sonst", "sowie", "später", "statt",
  "steht", "stehen", "text", "teil", "trotz", "trotzdem", "über", "überall", "um",
  "und", "uns", "unser", "unsere", "unserem", "unseren", "unserer", "unter", "usw",
  "viel", "viele", "vielen", "vieler", "vieles", "vielleicht", "vom", "von", "vor",
  "vor allem", "vorbei", "vorher", "während", "wann", "war", "wäre", "waren",
  "warum", "was", "weder", "weg", "wegen", "weil", "weit", "weiter", "weitere",
  "welche", "welchem", "welchen", "welcher", "welches", "wem", "wen", "wenig",
  "wenige", "weniger", "wenigstens", "wenn", "wer", "werden", "werde", "wird",
  "wir", "wirst", "wo", "wobei", "wofür", "woher", "wohin", "wohl", "wollen",
  "wollte", "worauf", "wurde", "würde", "wurden", "zuerst", "zufolge", "zugleich",
  "zum", "zur", "zusammen", "zwar", "zwischen", "laut text", "aussage", "frage",
  "person", "personen", "thema", "warum", "wieso", "wozu", "welche", "welcher",
  // English question scaffolding
  "what", "when", "where", "which", "who", "whom", "whose", "why", "how",
  "about", "according", "after", "again", "against", "almost", "alone", "along",
  "already", "also", "although", "always", "among", "another", "answer", "any",
  "around", "because", "been", "before", "being", "below", "between", "both",
  "but", "could", "does", "doing", "done", "down", "during", "each", "either",
  "enough", "every", "false", "first", "following", "from", "further", "have",
  "having", "here", "herself", "himself", "into", "itself", "just", "least",
  "less", "like", "likely", "made", "make", "many", "might", "more", "most",
  "much", "must", "neither", "never", "next", "none", "only", "other", "others",
  "ought", "ours", "ourselves", "over", "passage", "question", "quite", "rather",
  "really", "right", "same", "several", "should", "since", "some", "someone",
  "something", "still", "such", "than", "that", "their", "theirs", "them",
  "themselves", "then", "there", "these", "they", "this", "those", "though",
  "through", "thus", "true", "under", "until", "very", "want", "wants", "were",
  "what", "whatever", "while", "with", "within", "without", "would", "your",
]);

function normalizeToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Splits a reading passage into logical highlightable paragraphs.
 */
export function splitPassageParagraphs(passage: string): string[] {
  const clean = (passage || "").trim();
  if (!clean) return [];

  const blocks = clean
    .split(/\r?\n\s*\r?\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (blocks.length > 1) {
    return blocks;
  }

  // Fallback for passages separated by single newlines with substantive lines
  const lines = clean
    .split(/\r?\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length >= 3 && lines.filter((l) => l.length >= 40).length >= 2) {
    return lines;
  }

  return blocks;
}

interface QueryTokens {
  numbers: string[];
  properNouns: string[];
  stems: string[];
  optionStems: string[];
}

function extractQueryTokens(prompt: string, optionTexts?: string[]): QueryTokens {
  const numbers = Array.from(
    new Set((prompt.match(/\b\d+(?:[:.,]\d+)?\b/g) || []).map((n) => n.trim())),
  );

  // Skip index 0 word when scanning capitalized tokens unless it looks distinctly proper
  const words = prompt
    .replace(/[„"“”()[\]{}?!.,;:]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);

  const properNounsSet = new Set<string>();
  const stemsSet = new Set<string>();

  words.forEach((word, idx) => {
    const cleanWord = word.replace(/^[-–—]+|[-–—]+$/g, "");
    const lower = cleanWord.toLowerCase();
    const norm = normalizeToken(cleanWord);
    if (!norm || STOPWORDS.has(lower) || STOPWORDS.has(norm)) return;

    const firstChar = cleanWord.charAt(0);
    const isCapitalized = firstChar >= "A" && firstChar <= "Z" || "ÄÖÜ".includes(firstChar);
    if (isCapitalized && idx > 0 && cleanWord.length >= 3) {
      properNounsSet.add(norm);
    }
    if (norm.length >= 4) {
      stemsSet.add(norm.length >= 6 ? norm.slice(0, 6) : norm);
    }
  });

  const optionStemsSet = new Set<string>();
  for (const opt of optionTexts || []) {
    const optWords = (opt || "")
      .replace(/[„"“”()[\]{}?!.,;:]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    for (const ow of optWords) {
      const lower = ow.toLowerCase();
      const norm = normalizeToken(ow);
      if (!norm || norm.length < 5 || STOPWORDS.has(lower) || STOPWORDS.has(norm)) continue;
      optionStemsSet.add(norm.length >= 6 ? norm.slice(0, 6) : norm);
    }
  }

  return {
    numbers,
    properNouns: Array.from(properNounsSet),
    stems: Array.from(stemsSet),
    optionStems: Array.from(optionStemsSet),
  };
}

/**
 * Finds the best matching paragraph index (0-based) for a given reading question,
 * or returns `null` when no paragraph passes a clear confidence threshold.
 */
export function findMatchingParagraphIndex(
  paragraphs: string[],
  prompt: string,
  optionTexts?: string[],
): number | null {
  if (!Array.isArray(paragraphs) || paragraphs.length <= 1 || !(prompt || "").trim()) {
    return null;
  }

  const tokens = extractQueryTokens(prompt, optionTexts);
  if (
    tokens.numbers.length === 0 &&
    tokens.properNouns.length === 0 &&
    tokens.stems.length === 0
  ) {
    return null;
  }

  let bestIdx = -1;
  let bestScore = 0;

  for (let i = 0; i < paragraphs.length; i += 1) {
    const paraRaw = paragraphs[i];
    const paraLower = paraRaw.toLowerCase();
    const paraNorm = normalizeToken(paraRaw);
    const paraWords = paraRaw
      .replace(/[„"“”()[\]{}?!.,;:]/g, " ")
      .split(/\s+/)
      .map((w) => normalizeToken(w))
      .filter(Boolean);

    let score = 0;

    for (const num of tokens.numbers) {
      if (paraLower.includes(num.toLowerCase())) {
        score += 4;
      }
    }

    for (const pn of tokens.properNouns) {
      if (paraWords.some((pw) => pw === pn || pw.startsWith(pn))) {
        score += 3;
      } else if (pn.length >= 5 && paraNorm.includes(pn)) {
        score += 2;
      }
    }

    for (const stem of tokens.stems) {
      if (paraWords.some((pw) => pw.startsWith(stem) || (stem.length >= 5 && pw.includes(stem)))) {
        score += 2;
      } else if (stem.length >= 5 && paraNorm.includes(stem)) {
        score += 1;
      }
    }

    let optScore = 0;
    for (const optStem of tokens.optionStems) {
      if (paraWords.some((pw) => pw.startsWith(optStem))) {
        optScore += 0.75;
      }
    }
    score += Math.min(3, optScore);

    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  return bestScore >= 2.5 && bestIdx >= 0 ? bestIdx : null;
}

/**
 * Extracts numeric gap ID from Sprachbausteine Focus Stage question IDs (`"gap-21"` -> `"21"`).
 */
export function extractGapIdFromQuestionId(questionId?: string | null): string | null {
  if (!questionId) return null;
  const match = /^gap-(\d+)$/i.exec(questionId.trim());
  return match ? match[1] : null;
}

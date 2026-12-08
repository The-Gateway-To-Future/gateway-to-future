/**
 * Studienkolleg Progressive Step-by-Step Math Derivation Hints
 *
 * Generates 2–3 Brilliant.org-style progressive, non-spoiler hints for
 * "Ohne Taschenrechner" Studienkolleg math & science prompts.
 * Zero RegExp lookbehinds for full iPadOS Safari < 16.4 compatibility.
 */

export interface BuildMathHintsInput {
  prompt: string;
  topic?: string;
  explicitStepsLatex?: string[];
  mentalShortcut?: string;
  displayAnswer?: string;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeForLeakCheck(str: string): string {
  return (str || "")
    .replace(/\$/g, "")
    .replace(/\\text\{[^}]*\}/g, "")
    .replace(/\\,/g, "")
    .replace(/\s+/g, "")
    .trim();
}

/**
 * Masks the final right-hand side result after the last `=` or `\Rightarrow`
 * without using RegExp lookbehinds, so hints guide setup without giving away the answer.
 */
export function maskFinalResult(step: string): string {
  const clean = (step || "").trim();
  if (!clean) return "";

  const hadClosingDollar = clean.endsWith("$");
  const lastArrowIdx = clean.lastIndexOf("\\Rightarrow");
  const lastEqIdx = clean.lastIndexOf("=");
  const colonIdx = clean.lastIndexOf(":");

  let splitIdx = -1;
  let tokenLen = 0;

  if (lastArrowIdx >= 0 && lastArrowIdx >= lastEqIdx) {
    splitIdx = lastArrowIdx;
    tokenLen = "\\Rightarrow".length;
  } else if (lastEqIdx >= 0) {
    splitIdx = lastEqIdx;
    tokenLen = 1;
  } else if (colonIdx >= 0 && colonIdx > clean.length - 16) {
    splitIdx = colonIdx;
    tokenLen = 1;
  }

  if (splitIdx < 0) {
    return clean;
  }

  const prefix = clean.slice(0, splitIdx + tokenLen);
  const insideMath = prefix.split("$").length % 2 === 0;

  if (insideMath) {
    return `${prefix} \\text{?}${hadClosingDollar ? "$" : ""}`;
  }
  return `${prefix} $\\text{?}$`;
}

function containsFinalAnswerLeak(hint: string, displayAnswer?: string): boolean {
  if (!displayAnswer) return false;
  const rawAns = normalizeForLeakCheck(displayAnswer);
  if (!rawAns) return false;

  // Extract core value after '=' if displayAnswer is `$x = 3$` or `$\text{pH} = 3$`
  const eqPos = rawAns.lastIndexOf("=");
  const coreVal = eqPos >= 0 ? rawAns.slice(eqPos + 1) : rawAns;
  if (!coreVal) return false;

  // Check if hint explicitly ends with `= coreVal` or `\Rightarrow coreVal` or `: coreVal`
  const normHint = normalizeForLeakCheck(hint);
  const escapedCore = escapeRegExp(coreVal);
  const tailPattern = new RegExp(`(?:=|\\\\Rightarrow|:)${escapedCore}$`);
  return tailPattern.test(normHint);
}

/**
 * Checks whether a question prompt is genuinely mathematical/quantitative
 * so German reading comprehension questions don't falsely display Math Hints.
 */
export function looksLikeMathOrSciencePrompt(prompt: string, topic?: string): boolean {
  const text = `${topic || ""} ${prompt || ""}`;
  if (text.includes("$") || text.includes("\\frac") || text.includes("\\sqrt")) {
    return true;
  }
  const lower = text.toLowerCase();
  const mathKeywords = [
    "ohne taschenrechner",
    "nullstelle",
    "ableitung",
    "f'(x)",
    "f(x)",
    "integral",
    "limes",
    "grenzwert",
    "logarithmus",
    "log_",
    "quadratisch",
    "p-q-formel",
    "vieta",
    "skalarprodukt",
    "vektor",
    "break-even",
    "deckungsbeitrag",
    "zinseszins",
    "endkapital",
    "halbwertszeit",
    "ph-wert",
    "stöchiometrie",
    "wahrscheinlichkeit",
    "binomial",
    "gleichung",
    "sin(",
    "cos(",
    "tan(",
    "berechnen sie",
    "vereinfachen sie",
    "lösen sie nach",
  ];
  if (mathKeywords.some((kw) => lower.includes(kw))) {
    return true;
  }
  // Symbolic math expression check like x^2 or 2x + 3 = 11
  return /[a-z]\^[0-9]|\d+\s*[+\-*/=]\s*\d+/i.test(text);
}

/**
 * Builds 2–3 progressive, non-spoiler hints for a Studienkolleg math/science question.
 */
export function buildMathStepHints(input: BuildMathHintsInput): string[] {
  const { prompt, topic, explicitStepsLatex, displayAnswer } = input;

  // 1. Explicit curated derivation steps (e.g. STUDIENKOLLEG_MATH_SPRINT)
  if (Array.isArray(explicitStepsLatex) && explicitStepsLatex.length > 0) {
    const cleanSteps = explicitStepsLatex.map((s) => (s || "").trim()).filter(Boolean);
    const out: string[] = [];

    if (cleanSteps.length === 1) {
      // Split a single-step derivation into rule framing + masked substitution
      const single = cleanSteps[0];
      const firstEq = single.indexOf("=");
      const secondEq = firstEq >= 0 ? single.indexOf("=", firstEq + 1) : -1;
      if (secondEq > firstEq) {
        const upToSecond = single.slice(0, secondEq).trim();
        out.push(upToSecond.endsWith("$") ? upToSecond : `${upToSecond}$`);
      }
      out.push(maskFinalResult(single));
      return out.filter(Boolean).slice(0, 3);
    }

    // Multiple steps: include setup steps masked against final answer leaks,
    // and mask the final concluding step so the student still does the last arithmetic.
    for (let i = 0; i < cleanSteps.length - 1; i += 1) {
      let step = cleanSteps[i];
      if (
        containsFinalAnswerLeak(step, displayAnswer) ||
        /x_1\s*=.*x_2\s*=|\\Rightarrow\s*x\s*=/.test(step)
      ) {
        step = maskFinalResult(step);
      }
      out.push(step);
    }

    const lastMasked = maskFinalResult(cleanSteps[cleanSteps.length - 1]);
    if (lastMasked && lastMasked !== out[out.length - 1]) {
      out.push(lastMasked);
    }

    return out.slice(0, 3);
  }

  // 2. Pattern-based progressive hints for dynamic workbook / exam_lesen math questions
  if (!looksLikeMathOrSciencePrompt(prompt, topic)) {
    return [];
  }

  const hay = `${topic || ""} ${prompt || ""}`.toLowerCase();

  // Quadratics / p-q-Formel / Vieta / Nullstellen
  if (
    hay.includes("x^2") ||
    hay.includes("x²") ||
    hay.includes("p-q") ||
    hay.includes("vieta") ||
    hay.includes("quadratisch") ||
    hay.includes("nullstelle")
  ) {
    return [
      "Formel-Setup: Auf die Normalform $x^2 + px + q = 0$ bringen (durch den Leitkoeffizienten vor $x^2$ teilen, falls nötig).",
      "Ohne Taschenrechner zuerst den Satz von Vieta prüfen: Zwei Zahlen mit $x_1 + x_2 = -p$ und $x_1 \\cdot x_2 = q$ finden — sonst $x_{1,2} = -\\frac{p}{2} \\pm \\sqrt{\\left(\\frac{p}{2}\\right)^2 - q}$.",
      "Ergebnis prüfen: Diskriminante sauber als Quadratzahl erkennen und auf Nebenbedingungen (z. B. positive Nullstelle) achten.",
    ];
  }

  // Trigonometry
  if (
    hay.includes("sin") ||
    hay.includes("cos") ||
    hay.includes("tan") ||
    hay.includes("trigon") ||
    hay.includes("\\pi")
  ) {
    return [
      "Bogenmaß in Grad umrechnen: $\\frac{\\pi}{6} = 30^\\circ,\\; \\frac{\\pi}{4} = 45^\\circ,\\; \\frac{\\pi}{3} = 60^\\circ,\\; \\frac{\\pi}{2} = 90^\\circ$.",
      "Exakte Tabelle nutzen: $\\sin(30^\\circ)=\\cos(60^\\circ)=\\frac{1}{2}$, $\\sin(45^\\circ)=\\cos(45^\\circ)=\\frac{\\sqrt{2}}{2}$, $\\sin(60^\\circ)=\\cos(30^\\circ)=\\frac{\\sqrt{3}}{2}$.",
      "Vorfaktoren exakt als Brüche multiplizieren und am Ende zusammenfassen.",
    ];
  }

  // Integrals
  if (hay.includes("integral") || hay.includes("\\int") || hay.includes("stammfunktion")) {
    return [
      "Potenzregel umkehren: Für $x^n$ ($n \\neq -1$) lautet die Stammfunktion $F(x) = \\frac{1}{n+1} x^{n+1}$.",
      "Hauptsatz anwenden: $\\int_a^b f(x)\\,dx = F(b) - F(a)$ sauber mit Klammer für $F(a)$ aufschreiben.",
      "Grenzen im Kopf einsetzen und Vorzeichen beim Minus vor $F(a)$ doppelt prüfen.",
    ];
  }

  // Derivatives / Limes / Calculus
  if (
    hay.includes("ableit") ||
    hay.includes("f'") ||
    hay.includes("extrem") ||
    hay.includes("steigung") ||
    hay.includes("limes") ||
    hay.includes("\\lim")
  ) {
    if (hay.includes("limes") || hay.includes("\\lim")) {
      return [
        "Zuerst Grenzwert einsetzen: Ergibt sich ein unbestimmter Ausdruck wie $\\frac{0}{0}$?",
        "Zähler/Nenner faktorisieren (z. B. 3. Binomische Formel $a^2 - b^2 = (a-b)(a+b)$) und den gemeinsamen Faktor kürzen.",
        "Grenzwert $x \\to x_0$ in den gekürzten Term einsetzen.",
      ];
    }
    return [
      "Ableitungsregel anwenden: $(x^n)' = n \\cdot x^{n-1}$; Konstanten fallen weg ($c' = 0$).",
      "Bei verketteten Termen oder Produkten an Ketten-/Produktregel denken: $(u \\cdot v)' = u'v + uv'$.",
      "Gegebene $x$-Stelle in die vereinfachte Ableitung $f'(x)$ einsetzen und schrittweise kürzen.",
    ];
  }

  // Exponential / Logarithms / Powers
  if (
    hay.includes("log") ||
    hay.includes("ln") ||
    hay.includes("exponential") ||
    hay.includes("potenz") ||
    hay.includes("wurzel") ||
    hay.includes("^{")
  ) {
    return [
      "Gleiche Basis herstellen: Zahlen als Zweier-, Dreier- oder Zehnerpotenzen schreiben (z. B. $16 = 2^4,\\; 27 = 3^3,\\; 0{,}01 = 10^{-2}$).",
      "Bei gebrochenen Exponenten $a^{m/n}$ immer zuerst die $n$-te Wurzel ziehen, danach erst mit $m$ potenzieren — die Zahlen bleiben klein!",
      "Logarithmusdefinition prüfen: $\\log_b(b^k) = k$.",
    ];
  }

  // Vectors / Matrices / Geometry
  if (hay.includes("vektor") || hay.includes("skalar") || hay.includes("pmatrix") || hay.includes("orthog")) {
    return [
      "Komponentenweise notieren: $\\vec{a} \\cdot \\vec{b} = a_1 b_1 + a_2 b_2 + a_3 b_3$.",
      "Vorzeichen bei negativen Koordinaten sauber in Klammern setzen bevor multipliziert wird.",
      "Die drei Einzelprodukte im Kopf addieren (bei Orthogonalität wäre die Summe gleich $0$).",
    ];
  }

  // Economics (W-Kurs)
  if (
    hay.includes("fixkosten") ||
    hay.includes("break-even") ||
    hay.includes("zins") ||
    hay.includes("rabatt") ||
    hay.includes("prozent") ||
    hay.includes("kapital")
  ) {
    return [
      "Wirtschaftsformel klären: Bei Rabatten entspricht der reduzierte Preis $(100\\% - r)$ des Ursprungspreises; beim Break-Even gilt $x_{\\text{BE}} = \\frac{K_f}{p - k_v}$.",
      "Prozentsätze als einfache Brüche rechnen (z. B. $80\\% = \\frac{4}{5}$, $10\\% = \\frac{1}{10}$, $1{,}1^2 = 1{,}21$).",
      "Durch Kürzen zuerst dividieren, dann multiplizieren — verhindert Rechenfehler ohne Taschenrechner.",
    ];
  }

  // Medicine / Chemistry / Physics (M-Kurs / T-Kurs science)
  if (
    hay.includes("halbwert") ||
    hay.includes("ph") ||
    hay.includes("mol") ||
    hay.includes("säure") ||
    hay.includes("konzentration") ||
    hay.includes("geschwindigkeit") ||
    hay.includes("energie")
  ) {
    return [
      "Einheiten zuerst angleichen (z. B. gleiche Zeit-, Massen- oder Zehnerpotenz-Einheiten wie $10^{-n}$).",
      "Grundgesetz ansetzen: Halbwertszeit $m(t) = m_0 \\cdot (\\frac{1}{2})^n$, pH-Wert $\\text{pH} = -\\log_{10}(c(\\text{H}_3\\text{O}^+))$.",
      "Zehnerpotenzen und Zweierpotenzen schrittweise im Kopf kürzen.",
    ];
  }

  // Generic Non-Calculator Math Scaffolding
  return [
    "Gegebene Werte sauber auf dem Schmierzettel notieren und alle gemischten Zahlen in exakte Brüche umwandeln.",
    "Vor dem Ausmultiplizieren immer nach gemeinsamen Faktoren zum Kürzen oder Faktorisieren suchen.",
    "Zwischenschritte schrittweise vereinfachen und am Schluss die Größenordnung per Überschlag prüfen.",
  ];
}

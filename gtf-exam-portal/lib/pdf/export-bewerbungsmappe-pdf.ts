/**
 * Gateway To Future (GTF) — Zero-Dependency Multi-Page DIN 5008 A4 PDF Exporter
 *
 * Generates a real, self-contained 2-page PDF 1.4 file (`Lebenslauf` + `Anschreiben`)
 * directly in the browser using high-DPI A4 `<canvas>` rendering + JPEG XObject
 * embedding. Works 100% offline and on Android WebView / iOS Safari / Desktop
 * where `window.print()` is unsupported or silently ignored.
 */

export interface DinBewerbungsmappePdfInput {
  fullName: string;
  dateOfBirthFormatted: string;
  cityCountry: string;
  cityOnly: string;
  email: string;
  phone: string;
  germanRole: string;
  subject: string;
  germanLevelLabel: string;
  germanLevelDescription: string;
  tenthYear: string;
  tenthGrade: string;
  twelfthYear: string;
  twelfthGrade: string;
  degreeDiploma: string;
  experienceSummary: string;
  strengths: readonly string[];
  openingParagraph: string;
  educationAndLanguageParagraph: string;
  motivationParagraph: string;
  todayGermanDate: string;
}

const A4_PT_WIDTH = 595.28;
const A4_PT_HEIGHT = 841.89;
const CANVAS_W = 1240; // ~150 DPI A4 width
const CANVAS_H = 1754; // ~150 DPI A4 height

function wrapCanvasParagraph(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = (text || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (words.length === 0) return startY;

  let line = "";
  let y = startY;
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

function renderLebenslaufCanvas(input: DinBewerbungsmappePdfInput): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const marginX = 110;
  const contentW = CANVAS_W - marginX * 2;
  let y = 115;

  // Eyebrow
  ctx.fillStyle = "#64748b";
  ctx.font = "bold 18px Arial, sans-serif";
  ctx.fillText("LEBENSLAUF · DIN 5008", marginX, y);
  y += 44;

  // Candidate Name
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 42px Arial, sans-serif";
  ctx.fillText(input.fullName || "[Vor- und Nachname]", marginX, y);
  y += 32;

  ctx.fillStyle = "#0f4c81";
  ctx.font = "bold 22px Arial, sans-serif";
  ctx.fillText(`Bewerbung: ${input.germanRole}`, marginX, y);
  y += 28;

  // Divider
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(marginX, y);
  ctx.lineTo(marginX + contentW, y);
  ctx.stroke();
  y += 42;

  const drawSectionHeader = (title: string) => {
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 20px Arial, sans-serif";
    ctx.fillText(title.toUpperCase(), marginX, y);
    y += 12;
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(marginX, y);
    ctx.lineTo(marginX + contentW, y);
    ctx.stroke();
    y += 30;
  };

  const drawRow = (label: string, value: string) => {
    ctx.fillStyle = "#475569";
    ctx.font = "bold 21px Arial, sans-serif";
    ctx.fillText(label, marginX, y);
    ctx.fillStyle = "#0f172a";
    ctx.font = "21px Arial, sans-serif";
    y = wrapCanvasParagraph(ctx, value, marginX + 270, y, contentW - 270, 30);
    y += 6;
  };

  // 1. Persönliche Daten
  drawSectionHeader("Persönliche Daten");
  drawRow("Name", input.fullName || "[Vor- und Nachname]");
  drawRow("Geburtsdatum", input.dateOfBirthFormatted || "[Geburtsdatum]");
  drawRow("Wohnort", input.cityCountry || "[Stadt, Land]");
  drawRow("E-Mail", input.email || "[E-Mail-Adresse]");
  drawRow("Telefon", input.phone || "[Telefonnummer]");
  y += 20;

  // 2. Schulbildung & Qualifikation
  drawSectionHeader("Schulbildung & Qualifikation");
  if (input.degreeDiploma.trim()) {
    drawRow("Studium / Diplom", input.degreeDiploma.trim());
  }
  drawRow(
    input.twelfthYear.trim() || "12. Klasse",
    `Höhere Sekundarschule (12. Klasse / Abitur-Äquivalent)${
      input.twelfthGrade.trim() ? ` — Ergebnis: ${input.twelfthGrade.trim()}` : ""
    }`,
  );
  drawRow(
    input.tenthYear.trim() || "10. Klasse",
    `Sekundarschulabschluss (10. Klasse / Mittlerer Schulabschluss)${
      input.tenthGrade.trim() ? ` — Ergebnis: ${input.tenthGrade.trim()}` : ""
    }`,
  );
  y += 20;

  // 3. Praktische Erfahrung
  if (input.experienceSummary.trim()) {
    drawSectionHeader("Praktische Erfahrung & Praktika");
    ctx.fillStyle = "#1e293b";
    ctx.font = "21px Arial, sans-serif";
    y = wrapCanvasParagraph(ctx, input.experienceSummary.trim(), marginX, y, contentW, 31);
    y += 20;
  }

  // 4. Sprachkenntnisse
  drawSectionHeader("Sprachkenntnisse");
  drawRow("Deutsch", input.germanLevelDescription);
  drawRow("Englisch", "Gute Kenntnisse in Wort und Schrift");
  y += 20;

  // 5. Kenntnisse & Stärken
  drawSectionHeader("Kenntnisse & Stärken");
  ctx.fillStyle = "#1e293b";
  ctx.font = "21px Arial, sans-serif";
  for (const item of input.strengths) {
    y = wrapCanvasParagraph(ctx, `•  ${item}`, marginX + 10, y, contentW - 10, 30);
    y += 4;
  }

  // Signature Footer
  const footerY = Math.max(y + 50, CANVAS_H - 130);
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(marginX, footerY - 28);
  ctx.lineTo(marginX + contentW, footerY - 28);
  ctx.stroke();

  ctx.fillStyle = "#475569";
  ctx.font = "20px Arial, sans-serif";
  ctx.fillText(`${input.cityOnly}, den ${input.todayGermanDate}`, marginX, footerY);

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 21px Arial, sans-serif";
  const nameText = input.fullName || "[Vor- und Nachname]";
  const nameWidth = ctx.measureText(nameText).width;
  ctx.fillText(nameText, marginX + contentW - nameWidth, footerY);

  return canvas;
}

function renderAnschreibenCanvas(input: DinBewerbungsmappePdfInput): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const marginX = 110;
  const contentW = CANVAS_W - marginX * 2;
  let y = 115;

  // Absender Header
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 28px Arial, sans-serif";
  ctx.fillText(input.fullName || "[Vor- und Nachname]", marginX, y);

  ctx.fillStyle = "#475569";
  ctx.font = "20px Arial, sans-serif";
  const rightEmail = input.email || "[E-Mail-Adresse]";
  ctx.fillText(
    rightEmail,
    marginX + contentW - ctx.measureText(rightEmail).width,
    y,
  );
  y += 30;

  ctx.fillText(input.cityCountry || "[Stadt, Land]", marginX, y);
  const rightPhone = input.phone || "[Telefonnummer]";
  ctx.fillText(
    rightPhone,
    marginX + contentW - ctx.measureText(rightPhone).width,
    y,
  );
  y += 24;

  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(marginX, y);
  ctx.lineTo(marginX + contentW, y);
  ctx.stroke();
  y += 46;

  // Empfänger
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 21px Arial, sans-serif";
  ctx.fillText("Personalabteilung / Ausbildungsleitung", marginX, y);
  y += 28;
  ctx.fillStyle = "#334155";
  ctx.font = "20px Arial, sans-serif";
  ctx.fillText("[Name des Ausbildungsbetriebs / Klinikums]", marginX, y);
  y += 28;
  ctx.fillText("[Straße und Hausnummer]", marginX, y);
  y += 28;
  ctx.fillText("[PLZ Ort, Deutschland]", marginX, y);
  y += 40;

  // Ort & Datum (right-aligned per DIN 5008)
  const dateLine = `${input.cityOnly}, den ${input.todayGermanDate}`;
  ctx.fillText(dateLine, marginX + contentW - ctx.measureText(dateLine).width, y);
  y += 50;

  // Betreff (bold, without "Betreff:")
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 24px Arial, sans-serif";
  y = wrapCanvasParagraph(ctx, input.subject, marginX, y, contentW, 33);
  y += 28;

  // Anrede
  ctx.font = "22px Arial, sans-serif";
  ctx.fillText("Sehr geehrte Damen und Herren,", marginX, y);
  y += 38;

  // Brieftext
  ctx.fillStyle = "#1e293b";
  ctx.font = "21px Arial, sans-serif";
  const paragraphs = [
    input.openingParagraph,
    input.educationAndLanguageParagraph,
    input.motivationParagraph,
    input.experienceSummary.trim()
      ? `Erste praktische Einblicke konnte ich bereits sammeln: ${input.experienceSummary.trim()}`
      : "",
    "Über die Gelegenheit, mich Ihnen in einem persönlichen Gespräch oder Videogespräch näher vorzustellen und Sie von meiner Motivation zu überzeugen, freue ich mich sehr.",
  ].filter(Boolean);

  for (const para of paragraphs) {
    y = wrapCanvasParagraph(ctx, para, marginX, y, contentW, 32);
    y += 20;
  }

  y += 18;
  ctx.fillStyle = "#0f172a";
  ctx.font = "22px Arial, sans-serif";
  ctx.fillText("Mit freundlichen Grüßen", marginX, y);
  y += 58;

  ctx.font = "bold 23px Arial, sans-serif";
  ctx.fillText(input.fullName || "[Vor- und Nachname]", marginX, y);

  // Anlagen footer
  const anlagenY = Math.max(y + 52, CANVAS_H - 120);
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(marginX, anlagenY - 26);
  ctx.lineTo(marginX + contentW, anlagenY - 26);
  ctx.stroke();

  ctx.fillStyle = "#475569";
  ctx.font = "19px Arial, sans-serif";
  ctx.fillText(
    `Anlagen: Lebenslauf, Schulzeugnisse (10. & 12. Klasse), Sprachnachweis (${input.germanLevelLabel})`,
    marginX,
    anlagenY,
  );

  return canvas;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(",")[1] || "";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Packs JPEG page buffers into a standards-compliant PDF 1.4 binary Blob.
 */
function buildPdfFromJpegPages(pages: { jpeg: Uint8Array; width: number; height: number }[]): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // object 0
  let byteLength = 0;

  const pushStr = (s: string) => {
    const b = encoder.encode(s);
    chunks.push(b);
    byteLength += b.byteLength;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    byteLength += b.byteLength;
  };
  const startObj = (id: number) => {
    offsets[id] = byteLength;
    pushStr(`${id} 0 obj\n`);
  };
  const endObj = () => {
    pushStr("\nendobj\n");
  };

  pushStr("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

  // Object 1: Catalog, Object 2: Pages
  const pageObjIds: number[] = [];
  let nextId = 3;
  for (let i = 0; i < pages.length; i++) {
    pageObjIds.push(nextId);
    nextId += 3; // page, content, image
  }

  startObj(1);
  pushStr("<< /Type /Catalog /Pages 2 0 R >>");
  endObj();

  startObj(2);
  pushStr(
    `<< /Type /Pages /Count ${pages.length} /Kids [${pageObjIds
      .map((id) => `${id} 0 R`)
      .join(" ")}] >>`,
  );
  endObj();

  pages.forEach((p, idx) => {
    const pageId = pageObjIds[idx];
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    const imgName = `/Im${idx + 1}`;
    const contentStream = `q\n${A4_PT_WIDTH.toFixed(2)} 0 0 ${A4_PT_HEIGHT.toFixed(
      2,
    )} 0 0 cm\n${imgName} Do\nQ\n`;
    const contentBytes = encoder.encode(contentStream);

    startObj(pageId);
    pushStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_PT_WIDTH.toFixed(
        2,
      )} ${A4_PT_HEIGHT.toFixed(
        2,
      )}] /Resources << /XObject << ${imgName} ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    endObj();

    startObj(contentId);
    pushStr(`<< /Length ${contentBytes.byteLength} >>\nstream\n`);
    pushBytes(contentBytes);
    pushStr("endstream");
    endObj();

    startObj(imageId);
    pushStr(
      `<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.byteLength} >>\nstream\n`,
    );
    pushBytes(p.jpeg);
    pushStr("\nendstream");
    endObj();
  });

  const totalObjs = nextId;
  const xrefStart = byteLength;
  pushStr(`xref\n0 ${totalObjs}\n0000000000 65535 f \n`);
  for (let id = 1; id < totalObjs; id++) {
    pushStr(`${String(offsets[id] || 0).padStart(10, "0")} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`,
  );

  return new Blob(chunks as BlobPart[], { type: "application/pdf" });
}

export async function downloadOrShareBewerbungsmappePdf(
  input: DinBewerbungsmappePdfInput,
): Promise<{ method: "share" | "download"; filename: string }> {
  const cvCanvas = renderLebenslaufCanvas(input);
  const clCanvas = renderAnschreibenCanvas(input);

  const cvWidth = cvCanvas.width;
  const cvHeight = cvCanvas.height;
  const clWidth = clCanvas.width;
  const clHeight = clCanvas.height;

  const cvJpeg = dataUrlToUint8Array(cvCanvas.toDataURL("image/jpeg", 0.92));
  const clJpeg = dataUrlToUint8Array(clCanvas.toDataURL("image/jpeg", 0.92));

  // Release canvas GPU/backing memory immediately on mobile WebViews
  cvCanvas.width = 0;
  cvCanvas.height = 0;
  clCanvas.width = 0;
  clCanvas.height = 0;

  const pdfBlob = buildPdfFromJpegPages([
    { jpeg: cvJpeg, width: cvWidth, height: cvHeight },
    { jpeg: clJpeg, width: clWidth, height: clHeight },
  ]);

  const safeSlug = (input.fullName || "Kandidat")
    .trim()
    .replace(/[^A-Za-zÄÖÜäöüß0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  const filename = `GTF_Bewerbungsmappe_${safeSlug || "Kandidat"}.pdf`;

  // On Android WebView / mobile browsers supporting Web Share Level 2 files, offer native Share sheet if preferred on native wrapper
  const isMobileWebView =
    typeof navigator !== "undefined" &&
    /; wv\)|Capacitor|Android.*Version\/[\d.]+/i.test(navigator.userAgent || "");

  if (isMobileWebView && typeof navigator.share === "function" && typeof File !== "undefined") {
    try {
      const pdfFile = new File([pdfBlob], filename, { type: "application/pdf" });
      if (!navigator.canShare || navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          title: filename,
          text: "DIN 5008 Bewerbungsmappe (Lebenslauf + Anschreiben)",
          files: [pdfFile],
        });
        return { method: "share", filename };
      }
    } catch {
      // User cancelled or share unsupported — fall through to direct anchor download
    }
  }

  const url = URL.createObjectURL(pdfBlob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 15_000);

  return { method: "download", filename };
}

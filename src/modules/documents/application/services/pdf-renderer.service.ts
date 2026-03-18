import type { CoverLetterContent, CvContent, CvTemplateSlug, DocumentSummary } from "@/types/documents";

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const PAGE_MARGIN = 48;
const CONTENT_WIDTH = PAGE_WIDTH - PAGE_MARGIN * 2;
const FOOTER_HEIGHT = 28;
const DEFAULT_FONT_SIZE = 10.5;
const LINE_HEIGHT = 14;

type RgbColor = ReturnType<typeof rgb>;

type FontSet = {
  regular: Awaited<ReturnType<PDFDocument["embedFont"]>>;
  bold: Awaited<ReturnType<PDFDocument["embedFont"]>>;
  italic: Awaited<ReturnType<PDFDocument["embedFont"]>>;
};

type SectionBlock = {
  title: string;
  items: Array<{
    heading: string;
    meta?: string;
    subtitle?: string;
    body?: string;
  }>;
};

type CvTheme = {
  template: Exclude<CvTemplateSlug, "blank">;
  accent: RgbColor;
  accentSoft: RgbColor;
  heading: RgbColor;
  body: RgbColor;
  sectionFill?: RgbColor;
};

function sanitizeText(value: string | null | undefined) {
  return (value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/[\t\f\v]+/g, " ")
    .replace(/ {2,}/g, " ")
    .trim();
}

function sanitizeParagraphs(value: string | null | undefined) {
  return sanitizeText(value)
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.replace(/\n+/g, " ").trim())
    .filter(Boolean);
}

function normalizeCvTemplate(template?: string | null): Exclude<CvTemplateSlug, "blank"> {
  if (template === "classic" || template === "minimal") {
    return template;
  }

  return "modern";
}

function getCvTheme(template?: string | null): CvTheme {
  const normalizedTemplate = normalizeCvTemplate(template);

  if (normalizedTemplate === "classic") {
    return {
      template: "classic",
      accent: rgb(0.39, 0.27, 0.15),
      accentSoft: rgb(0.93, 0.9, 0.84),
      heading: rgb(0.16, 0.12, 0.08),
      body: rgb(0.22, 0.18, 0.14),
      sectionFill: rgb(0.985, 0.975, 0.955),
    };
  }

  if (normalizedTemplate === "minimal") {
    return {
      template: "minimal",
      accent: rgb(0.2, 0.2, 0.22),
      accentSoft: rgb(0.92, 0.93, 0.94),
      heading: rgb(0.08, 0.09, 0.11),
      body: rgb(0.2, 0.23, 0.27),
      sectionFill: rgb(0.98, 0.985, 0.99),
    };
  }

  return {
    template: "modern",
    accent: rgb(0.12, 0.31, 0.85),
    accentSoft: rgb(0.91, 0.95, 1),
    heading: rgb(0.06, 0.12, 0.25),
    body: rgb(0.2, 0.25, 0.33),
    sectionFill: rgb(0.965, 0.98, 1),
  };
}

function splitTextIntoLines(text: string, maxWidth: number, font: FontSet["regular"], fontSize: number) {
  const sanitized = sanitizeText(text);

  if (!sanitized) {
    return [] as string[];
  }

  const words = sanitized.split(" ");
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word;

    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      currentLine = candidate;
      continue;
    }

    if (currentLine) {
      lines.push(currentLine);
      currentLine = "";
    }

    if (font.widthOfTextAtSize(word, fontSize) <= maxWidth) {
      currentLine = word;
      continue;
    }

    let chunk = "";
    for (const character of word) {
      const nextChunk = `${chunk}${character}`;
      if (font.widthOfTextAtSize(nextChunk, fontSize) > maxWidth && chunk) {
        lines.push(chunk);
        chunk = character;
      } else {
        chunk = nextChunk;
      }
    }

    currentLine = chunk;
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

function drawWrappedText(options: {
  page: ReturnType<PDFDocument["addPage"]>;
  text: string;
  x: number;
  y: number;
  width: number;
  font: FontSet["regular"] | FontSet["bold"] | FontSet["italic"];
  fontSize?: number;
  color: RgbColor;
  lineHeight?: number;
}) {
  const fontSize = options.fontSize ?? DEFAULT_FONT_SIZE;
  const lineHeight = options.lineHeight ?? fontSize * 1.35;
  const lines = splitTextIntoLines(options.text, options.width, options.font as FontSet["regular"], fontSize);
  let currentY = options.y;

  for (const line of lines) {
    options.page.drawText(line, {
      x: options.x,
      y: currentY,
      size: fontSize,
      font: options.font,
      color: options.color,
    });
    currentY -= lineHeight;
  }

  return currentY;
}


async function createPdfContext() {
  const pdf = await PDFDocument.create();
  pdf.setCreator("CVFlash");
  pdf.setProducer("CVFlash Export PDF");

  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const italic = await pdf.embedFont(StandardFonts.HelveticaOblique);

  return {
    pdf,
    fonts: { regular, bold, italic },
  };
}

function buildCvSections(content: CvContent): SectionBlock[] {
  const experiences = content.experiences
    .map((item) => ({
      heading: sanitizeText(item.role) || "Poste",
      subtitle: sanitizeText(item.company) || undefined,
      meta: [sanitizeText(item.startDate), sanitizeText(item.endDate)].filter(Boolean).join(" - ") || undefined,
      body: sanitizeText(item.summary) || undefined,
    }))
    .filter((item) => item.heading || item.subtitle || item.body);

  const education = content.education
    .map((item) => ({
      heading: sanitizeText(item.degree) || "Formation",
      subtitle: sanitizeText(item.institution) || undefined,
      meta: [sanitizeText(item.startDate), sanitizeText(item.endDate)].filter(Boolean).join(" - ") || undefined,
      body: sanitizeText(item.summary) || undefined,
    }))
    .filter((item) => item.heading || item.subtitle || item.body);

  const skills = content.skills
    .map((skill) => sanitizeText(skill))
    .filter(Boolean)
    .map((skill) => ({
      heading: skill,
    }));

  return [
    { title: "Expérience", items: experiences },
    { title: "Compétences", items: skills },
    { title: "Formation", items: education },
  ].filter((section) => section.items.length > 0);
}

export async function renderDocumentPdf(document: DocumentSummary) {
  if (!document.content) {
    throw new Error("Le document ne contient aucune donnée exportable.");
  }

  return document.type === "CV"
    ? renderCvPdf(document)
    : renderCoverLetterPdf(document);
}

async function renderCvPdf(document: DocumentSummary) {
  const content = document.content as CvContent;
  const theme = getCvTheme(document.template?.slug);
  const { pdf, fonts } = await createPdfContext();
  let page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let cursorY = PAGE_HEIGHT - PAGE_MARGIN;

  pdf.setTitle(sanitizeText(document.title) || "CV");
  pdf.setSubject("CV exporté depuis CVFlash");
  pdf.setKeywords(["CVFlash", "CV", theme.template]);

  page.drawRectangle({
    x: 0,
    y: PAGE_HEIGHT - 132,
    width: PAGE_WIDTH,
    height: 132,
    color: theme.accentSoft,
  });

  const fullName = [sanitizeText(content.firstName), sanitizeText(content.lastName)].filter(Boolean).join(" ") || "Profil candidat";
  page.drawText(fullName, {
    x: PAGE_MARGIN,
    y: cursorY,
    size: 24,
    font: fonts.bold,
    color: theme.heading,
  });
  cursorY -= 30;

  page.drawText(sanitizeText(document.title) || "CV professionnel", {
    x: PAGE_MARGIN,
    y: cursorY,
    size: 12,
    font: fonts.regular,
    color: theme.body,
  });
  cursorY -= 26;

  const templateLabel = `Template ${document.template?.name ?? "Moderne"}`;
  page.drawRectangle({
    x: PAGE_MARGIN,
    y: cursorY - 4,
    width: Math.max(110, fonts.regular.widthOfTextAtSize(templateLabel, 10) + 18),
    height: 22,
    color: theme.accent,
  });
  page.drawText(templateLabel, {
    x: PAGE_MARGIN + 9,
    y: cursorY + 3,
    size: 10,
    font: fonts.bold,
    color: rgb(1, 1, 1),
  });
  cursorY -= 36;

  const sections = buildCvSections(content);

  for (const section of sections) {
    if (cursorY < 130) {
      page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      cursorY = PAGE_HEIGHT - PAGE_MARGIN;
    }

    if (theme.sectionFill) {
      page.drawRectangle({
        x: PAGE_MARGIN,
        y: cursorY - 22,
        width: CONTENT_WIDTH,
        height: 24,
        color: theme.sectionFill,
      });
    }

    page.drawText(section.title.toUpperCase(), {
      x: PAGE_MARGIN + 10,
      y: cursorY - 5,
      size: 11,
      font: fonts.bold,
      color: theme.accent,
    });
    cursorY -= 34;

    if (section.title === "Compétences") {
      let chipX = PAGE_MARGIN;
      let chipY = cursorY;
      const chipHeight = 22;

      for (const item of section.items) {
        const label = item.heading;
        const chipWidth = Math.min(CONTENT_WIDTH, fonts.regular.widthOfTextAtSize(label, 10) + 18);

        if (chipX + chipWidth > PAGE_WIDTH - PAGE_MARGIN) {
          chipX = PAGE_MARGIN;
          chipY -= chipHeight + 8;
        }

        if (chipY < 100) {
          page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
          chipY = PAGE_HEIGHT - PAGE_MARGIN;
          chipX = PAGE_MARGIN;
        }

        page.drawRectangle({
          x: chipX,
          y: chipY - 5,
          width: chipWidth,
          height: chipHeight,
          color: theme.accentSoft,
        });
        page.drawText(label, {
          x: chipX + 9,
          y: chipY + 2,
          size: 10,
          font: fonts.regular,
          color: theme.body,
        });
        chipX += chipWidth + 8;
      }

      cursorY = chipY - 24;
      continue;
    }

    for (const item of section.items) {
      if (cursorY < 120) {
        page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
        cursorY = PAGE_HEIGHT - PAGE_MARGIN;
      }

      page.drawText(item.heading, {
        x: PAGE_MARGIN,
        y: cursorY,
        size: 12,
        font: fonts.bold,
        color: theme.heading,
      });

      if (item.meta) {
        const textWidth = fonts.regular.widthOfTextAtSize(item.meta, 10);
        page.drawText(item.meta, {
          x: PAGE_WIDTH - PAGE_MARGIN - textWidth,
          y: cursorY + 1,
          size: 10,
          font: fonts.regular,
          color: theme.body,
        });
      }

      cursorY -= 16;

      if (item.subtitle) {
        page.drawText(item.subtitle, {
          x: PAGE_MARGIN,
          y: cursorY,
          size: 10.5,
          font: fonts.italic,
          color: theme.body,
        });
        cursorY -= 15;
      }

      if (item.body) {
        cursorY = drawWrappedText({
          page,
          text: item.body,
          x: PAGE_MARGIN,
          y: cursorY,
          width: CONTENT_WIDTH,
          font: fonts.regular,
          fontSize: DEFAULT_FONT_SIZE,
          lineHeight: LINE_HEIGHT,
          color: theme.body,
        });
      }

      cursorY -= 14;
    }
  }

  const footerFont = await pdf.embedFont(StandardFonts.Helvetica);
  pdf.getPages().forEach((currentPage, index) => {
    currentPage.drawLine({
      start: { x: PAGE_MARGIN, y: FOOTER_HEIGHT + 8 },
      end: { x: PAGE_WIDTH - PAGE_MARGIN, y: FOOTER_HEIGHT + 8 },
      thickness: 0.75,
      color: rgb(0.86, 0.89, 0.94),
    });
    currentPage.drawText(`CVFlash - Page ${index + 1}/${pdf.getPages().length}`, {
      x: PAGE_MARGIN,
      y: 14,
      size: 9,
      font: footerFont,
      color: rgb(0.47, 0.52, 0.6),
    });
  });

  return Buffer.from(await pdf.save());
}

async function renderCoverLetterPdf(document: DocumentSummary) {
  const content = document.content as CoverLetterContent;
  const { pdf, fonts } = await createPdfContext();
  const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let cursorY = PAGE_HEIGHT - PAGE_MARGIN;

  pdf.setTitle(sanitizeText(document.title) || "Lettre de motivation");
  pdf.setSubject("Lettre de motivation exportée depuis CVFlash");
  pdf.setKeywords(["CVFlash", "lettre de motivation"]);

  const accent = rgb(0.13, 0.32, 0.72);
  const body = rgb(0.17, 0.2, 0.27);

  page.drawRectangle({
    x: PAGE_MARGIN,
    y: cursorY - 10,
    width: CONTENT_WIDTH,
    height: 3,
    color: accent,
  });
  cursorY -= 28;

  const fullName = sanitizeText(content.fullName) || "Candidat";
  page.drawText(fullName, {
    x: PAGE_MARGIN,
    y: cursorY,
    size: 22,
    font: fonts.bold,
    color: rgb(0.07, 0.12, 0.2),
  });
  cursorY -= 18;

  page.drawText(sanitizeText(content.email) || "email@example.com", {
    x: PAGE_MARGIN,
    y: cursorY,
    size: 11,
    font: fonts.regular,
    color: body,
  });
  cursorY -= 28;

  page.drawRectangle({
    x: PAGE_MARGIN,
    y: cursorY - 48,
    width: CONTENT_WIDTH,
    height: 54,
    color: rgb(0.95, 0.97, 1),
  });

  page.drawText(`Poste : ${sanitizeText(content.targetRole) || "Non renseigné"}`, {
    x: PAGE_MARGIN + 12,
    y: cursorY - 6,
    size: 11,
    font: fonts.bold,
    color: accent,
  });
  page.drawText(`Entreprise : ${sanitizeText(content.company) || "Non renseignée"}`, {
    x: PAGE_MARGIN + 12,
    y: cursorY - 24,
    size: 10.5,
    font: fonts.regular,
    color: body,
  });
  page.drawText(`Document : ${sanitizeText(document.title) || "Lettre de motivation"}`, {
    x: PAGE_MARGIN + 12,
    y: cursorY - 40,
    size: 10.5,
    font: fonts.regular,
    color: body,
  });
  cursorY -= 72;

  const intro = sanitizeText(content.personalInfo);
  if (intro) {
    page.drawText("Profil", {
      x: PAGE_MARGIN,
      y: cursorY,
      size: 11,
      font: fonts.bold,
      color: accent,
    });
    cursorY -= 16;
    cursorY = drawWrappedText({
      page,
      text: intro,
      x: PAGE_MARGIN,
      y: cursorY,
      width: CONTENT_WIDTH,
      font: fonts.regular,
      fontSize: DEFAULT_FONT_SIZE,
      lineHeight: LINE_HEIGHT,
      color: body,
    });
    cursorY -= 18;
  }

  page.drawText("Lettre", {
    x: PAGE_MARGIN,
    y: cursorY,
    size: 11,
    font: fonts.bold,
    color: accent,
  });
  cursorY -= 18;

  const paragraphs = sanitizeParagraphs(content.generatedLetter);
  for (const paragraph of paragraphs) {
    cursorY = drawWrappedText({
      page,
      text: paragraph,
      x: PAGE_MARGIN,
      y: cursorY,
      width: CONTENT_WIDTH,
      font: fonts.regular,
      fontSize: 11,
      lineHeight: 17,
      color: body,
    });
    cursorY -= 12;
  }

  page.drawText("Cordialement,", {
    x: PAGE_MARGIN,
    y: Math.max(cursorY - 8, 82),
    size: 11,
    font: fonts.regular,
    color: body,
  });
  page.drawText(fullName, {
    x: PAGE_MARGIN,
    y: Math.max(cursorY - 28, 62),
    size: 11,
    font: fonts.bold,
    color: body,
  });

  page.drawLine({
    start: { x: PAGE_MARGIN, y: FOOTER_HEIGHT + 8 },
    end: { x: PAGE_WIDTH - PAGE_MARGIN, y: FOOTER_HEIGHT + 8 },
    thickness: 0.75,
    color: rgb(0.86, 0.89, 0.94),
  });
  page.drawText("CVFlash - Export PDF", {
    x: PAGE_MARGIN,
    y: 14,
    size: 9,
    font: fonts.regular,
    color: rgb(0.47, 0.52, 0.6),
  });

  return Buffer.from(await pdf.save());
}

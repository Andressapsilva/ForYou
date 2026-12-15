import { jsPDF } from "jspdf";
import caveatUrl from "@/assets/fonts/Caveat-Regular.ttf?url";
import frauncesUrl from "@/assets/fonts/Fraunces-Regular.ttf?url";
import frauncesSemiBoldUrl from "@/assets/fonts/Fraunces-SemiBold.ttf?url";
import manropeUrl from "@/assets/fonts/Manrope-Regular.ttf?url";
import { LETTER_THEMES, type LetterState } from "./letter";

/**
 * Geração de PDF 100% no navegador (jsPDF + fontes TTF embutidas).
 * Nenhum dado sai do dispositivo do usuário.
 */

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 18;
const CONTENT_W = PAGE_W - MARGIN * 2;
const PT_TO_MM = 0.3528;

type Rgb = [number, number, number];

function hexToRgb(hex: string): Rgb {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

/** Extrai uma cor sólida aproximada do gradiente de papel do tema. */
function paperColor(paper: string): Rgb {
  const stops = paper.match(/#[0-9a-fA-F]{6}/g) ?? [];
  if (stops.length === 0) return [255, 255, 255];
  if (stops.length === 1) return hexToRgb(stops[0]!);
  return mix(hexToRgb(stops[0]!), hexToRgb(stops[stops.length - 1]!), 0.5);
}

/** Remove emojis: as fontes embutidas não têm glifos de emoji (degradação prevista). */
const EMOJI_RE =
  /[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE00}-\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu;

function stripEmoji(text: string): string {
  return text
    .replace(EMOJI_RE, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ +\n/g, "\n");
}

const FONT_FILES = [
  { file: "Fraunces-Regular.ttf", family: "Fraunces", url: frauncesUrl },
  { file: "Fraunces-SemiBold.ttf", family: "Fraunces-SemiBold", url: frauncesSemiBoldUrl },
  { file: "Caveat-Regular.ttf", family: "Caveat", url: caveatUrl },
  { file: "Manrope-Regular.ttf", family: "Manrope", url: manropeUrl },
] as const;

const fontCache = new Map<string, Promise<string>>();

function loadFontBase64(url: string): Promise<string> {
  let cached = fontCache.get(url);
  if (!cached) {
    cached = (async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Falha ao carregar fonte: ${url}`);
      const bytes = new Uint8Array(await res.arrayBuffer());
      let binary = "";
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
      }
      return btoa(binary);
    })();
    fontCache.set(url, cached);
  }
  return cached;
}

async function embedFonts(doc: jsPDF): Promise<void> {
  for (const font of FONT_FILES) {
    const base64 = await loadFontBase64(font.url);
    doc.addFileToVFS(font.file, base64);
    doc.addFont(font.file, font.family, "normal");
  }
}

function drawDiamond(doc: jsPDF, x: number, y: number, r: number): void {
  doc.lines(
    [
      [0, -r],
      [r, 0],
      [0, r],
      [-r, 0],
    ],
    x,
    y,
    [1, 1],
    "F",
    true,
  );
}

/** Corta a imagem em quadrado (como no preview) e reencoda em JPEG. */
async function toSquareJpeg(src: string): Promise<string | null> {
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const loaded = new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("image load failed"));
    });
    img.src = src;
    await loaded;
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    if (side === 0) return null;
    const out = Math.min(900, side);
    const canvas = document.createElement("canvas");
    canvas.width = out;
    canvas.height = out;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(
      img,
      (img.naturalWidth - side) / 2,
      (img.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      out,
      out,
    );
    return canvas.toDataURL("image/jpeg", 0.85);
  } catch {
    return null;
  }
}

const MESSAGE_FONTS: Record<string, { family: string; size: number }> = {
  serif: { family: "Fraunces", size: 12 },
  hand: { family: "Caveat", size: 15.5 },
  sans: { family: "Manrope", size: 11 },
};

export async function generateLetterPdf(letter: LetterState): Promise<Blob> {
  const theme = LETTER_THEMES.find((t) => t.id === letter.themeId) ?? LETTER_THEMES[0]!;
  const paper = paperColor(theme.paper);
  const ink = hexToRgb(theme.ink);
  const accent = hexToRgb(letter.accent);
  const centered = letter.align === "center";
  const textX = centered ? PAGE_W / 2 : MARGIN;
  const alignOpt = { align: centered ? ("center" as const) : ("left" as const) };

  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  await embedFonts(doc);

  const paintPage = () => {
    doc.setFillColor(paper[0], paper[1], paper[2]);
    doc.rect(0, 0, PAGE_W, PAGE_H, "F");
    if (theme.decor !== "none") {
      doc.setFillColor(accent[0], accent[1], accent[2]);
      drawDiamond(doc, 12, 12, 1.7);
      drawDiamond(doc, PAGE_W - 12, 15, 1.3);
      drawDiamond(doc, 13, PAGE_H - 13, 1.3);
      drawDiamond(doc, PAGE_W - 13, PAGE_H - 11, 1.7);
    }
  };

  let y = MARGIN + 4;
  const ensureSpace = (height: number) => {
    if (y + height > PAGE_H - MARGIN) {
      doc.addPage();
      paintPage();
      y = MARGIN + 4;
    }
  };

  paintPage();

  // Marca
  doc.setFont("Manrope", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(accent[0], accent[1], accent[2]);
  doc.setCharSpace(2.2);
  doc.text("FORYOU", textX, y, alignOpt);
  doc.setCharSpace(0);
  y += 11;

  // Destinatário
  const to = stripEmoji(letter.to.trim()) || "alguém especial";
  const from = stripEmoji(letter.from.trim()) || "você";
  doc.setFont("Fraunces-SemiBold", "normal");
  doc.setFontSize(20);
  doc.setTextColor(ink[0], ink[1], ink[2]);
  for (const line of doc.splitTextToSize(`Para: ${to}`, CONTENT_W) as string[]) {
    ensureSpace(9);
    doc.text(line, textX, y, alignOpt);
    y += 8.5;
  }

  // Remetente
  const softInk = mix(ink, paper, 0.45);
  doc.setFont("Manrope", "normal");
  doc.setFontSize(10);
  doc.setTextColor(softInk[0], softInk[1], softInk[2]);
  doc.text(`De: ${from}`, textX, y, alignOpt);
  y += 7;

  // Divisor
  const divider = mix(accent, paper, 0.4);
  doc.setFillColor(divider[0], divider[1], divider[2]);
  doc.rect(centered ? PAGE_W / 2 - 8 : MARGIN, y, 16, 0.6, "F");
  y += 9;

  // Mensagem (com paginação por linha — textos longos nunca são cortados)
  const messageFont = MESSAGE_FONTS[letter.fontId] ?? MESSAGE_FONTS["serif"]!;
  doc.setFont(messageFont.family, "normal");
  doc.setFontSize(messageFont.size);
  doc.setTextColor(ink[0], ink[1], ink[2]);
  const lineHeight = messageFont.size * PT_TO_MM * 1.6;
  const message = stripEmoji(letter.message.trim()) || "…";
  const paragraphs = message.split("\n");
  paragraphs.forEach((paragraph, index) => {
    const lines = paragraph.trim() ? (doc.splitTextToSize(paragraph, CONTENT_W) as string[]) : [""];
    for (const line of lines) {
      ensureSpace(lineHeight);
      if (line) doc.text(line, textX, y, alignOpt);
      y += lineHeight;
    }
    if (index < paragraphs.length - 1) y += lineHeight * 0.35;
  });

  // Fotos estilo polaroide
  const photos = await Promise.all(
    letter.photos.map(async (photo) => ({
      caption: stripEmoji(photo.caption.trim()),
      dataUrl: await toSquareJpeg(photo.src),
    })),
  );
  if (photos.some((photo) => photo.dataUrl === null)) {
    throw new Error("Não foi possível carregar todas as fotografias para o PDF.");
  }

  if (photos.length > 0) {
    y += 4;
    const cols = Math.min(3, Math.max(photos.length, 1));
    const gap = 6;
    const cellW = (CONTENT_W - gap * (cols - 1)) / cols;
    const framePad = 2.5;
    const imgSize = cellW - framePad * 2;
    const captionLines = photos.map((photo) => {
      doc.setFont("Caveat", "normal");
      doc.setFontSize(11);
      return doc.splitTextToSize(photo.caption, cellW - 5) as string[];
    });
    const linesInFrame = 2;
    const maxCaptionH =
      Math.max(...captionLines.map((lines) => Math.min(lines.length, linesInFrame)), 1) * 4.6;
    const cellH = imgSize + framePad * 2 + 3 + maxCaptionH;

    for (let i = 0; i < photos.length; i += cols) {
      ensureSpace(cellH + 2);
      const row = photos.slice(i, i + cols);
      const rowW = row.length * cellW + (row.length - 1) * gap;
      const startX = centered ? PAGE_W / 2 - rowW / 2 : MARGIN;
      row.forEach((photo, j) => {
        const x = startX + j * (cellW + gap);
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(mix(ink, paper, 0.8)[0], mix(ink, paper, 0.8)[1], mix(ink, paper, 0.8)[2]);
        doc.roundedRect(x, y, cellW, cellH, 1.2, 1.2, "FD");
        doc.addImage(photo.dataUrl!, "JPEG", x + framePad, y + framePad, imgSize, imgSize);
        doc.setFont("Caveat", "normal");
        doc.setFontSize(11);
        doc.setTextColor(61, 48, 53);
        const lines = (captionLines[i + j] ?? []).slice(0, linesInFrame);
        lines.forEach((line, lineIndex) => {
          doc.text(line, x + cellW / 2, y + framePad + imgSize + 5.5 + lineIndex * 4.6, {
            align: "center",
          });
        });
      });
      y += cellH + gap;
    }

    captionLines.forEach((lines, index) => {
      const remaining = lines.slice(linesInFrame);
      if (remaining.length === 0) return;
      ensureSpace(10);
      doc.setFont("Manrope", "normal");
      doc.setFontSize(9);
      doc.setTextColor(ink[0], ink[1], ink[2]);
      doc.text(`Legenda da foto ${index + 1} (continuação):`, MARGIN, y);
      y += 6;
      doc.setFont("Caveat", "normal");
      doc.setFontSize(11);
      remaining.forEach((line) => {
        ensureSpace(5);
        doc.text(line, MARGIN, y);
        y += 4.6;
      });
      y += 3;
    });
  }

  // Assinatura
  y += 6;
  ensureSpace(12);
  doc.setFont("Caveat", "normal");
  doc.setFontSize(17);
  doc.setTextColor(accent[0], accent[1], accent[2]);
  doc.text(`— ${from}`, textX, y, alignOpt);

  return doc.output("blob");
}

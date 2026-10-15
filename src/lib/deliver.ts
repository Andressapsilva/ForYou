/**
 * Entrega da carta: download, Web Share API e e-mail preparado.
 * Tudo no navegador, sem backend e sem APIs externas.
 */

export const LETTER_PDF_NAME = "ForYou-Carta.pdf";

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export type ShareOutcome = "shared" | "cancelled" | "unsupported" | "error";

export async function shareLetterFile(
  blob: Blob,
  filename: string,
  title: string,
  text: string,
): Promise<ShareOutcome> {
  const file = new File([blob], filename, { type: "application/pdf" });
  if (
    typeof navigator.share !== "function" ||
    typeof navigator.canShare !== "function" ||
    !navigator.canShare({ files: [file] })
  ) {
    return "unsupported";
  }
  try {
    await navigator.share({ files: [file], title, text });
    return "shared";
  } catch (error) {
    if ((error as DOMException).name === "AbortError") return "cancelled";
    return "error";
  }
}

/** mailto: não suporta anexos — o usuário precisa anexar o PDF manualmente. */
export function buildLetterMailto(to: string, from: string): string {
  const subject = "Uma carta para você 💌";
  const body = [
    `Olá${to.trim() ? `, ${to.trim()}` : ""}!`,
    "",
    "Escrevi uma carta digital para você com o ForYou.",
    "",
    "Para ler, baixe o PDF da carta no ForYou e anexe-o a este e-mail antes de enviar.",
    "(E-mails não aceitam anexos automáticos, então o anexo é manual.)",
    "",
    "Com carinho,",
    from.trim() || "alguém especial",
  ].join("\n");
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

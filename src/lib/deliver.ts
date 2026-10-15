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

export type MailProvider = "gmail" | "outlook" | "mailto";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function buildLetterEmail(to: string, from: string) {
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
  // O campo "para quem" costuma ser um nome; só vira destinatário se for um e-mail.
  const recipient = EMAIL_RE.test(to.trim()) ? to.trim() : "";
  return { subject, body, recipient };
}

/** Gmail/Outlook Web e mailto: não suportam anexos — o usuário precisa anexar o PDF manualmente. */
export function buildLetterMailUrl(provider: MailProvider, to: string, from: string): string {
  const { subject, body, recipient } = buildLetterEmail(to, from);
  const s = encodeURIComponent(subject);
  const b = encodeURIComponent(body);
  const r = encodeURIComponent(recipient);
  if (provider === "gmail") {
    return `https://mail.google.com/mail/?view=cm&fs=1${recipient ? `&to=${r}` : ""}&su=${s}&body=${b}`;
  }
  if (provider === "outlook") {
    return `https://outlook.live.com/mail/0/deeplink/compose?${recipient ? `to=${r}&` : ""}subject=${s}&body=${b}`;
  }
  return `mailto:${recipient}?subject=${s}&body=${b}`;
}

export function buildLetterMailto(to: string, from: string): string {
  return buildLetterMailUrl("mailto", to, from);
}

/** Abre a URL em nova aba; retorna false se o navegador bloquear. */
export function openInNewTab(url: string): boolean {
  const win = window.open(url, "_blank");
  if (!win) return false;
  win.opener = null;
  return true;
}

export function isMobileDevice(): boolean {
  return (
    /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent))
  );
}

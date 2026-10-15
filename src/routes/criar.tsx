import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, FileDown, Loader2, Mail, Share2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import {
  buildLetterMailto,
  downloadBlob,
  LETTER_PDF_NAME,
  shareLetterFile,
} from "@/lib/deliver";
import { AnimationSelector } from "@/components/animation-selector";
import { LetterPreview } from "@/components/letter-preview";
import { PhotoUploader } from "@/components/photo-uploader";
import { StepIndicator } from "@/components/step-indicator";
import { ThemeSelector } from "@/components/theme-selector";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_LETTER, EMOJI_PALETTE, type LetterState } from "@/lib/letter";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/criar")({
  head: () => ({
    meta: [
      { title: "Criar carta — ForYou" },
      {
        name: "description",
        content:
          "Escreva sua mensagem, adicione fotos, escolha tema e animação e veja o preview em tempo real.",
      },
      { property: "og:title", content: "Criar carta — ForYou" },
      {
        property: "og:description",
        content: "Monte sua carta digital em poucos passos, com preview em tempo real.",
      },
    ],
  }),
  component: CriarPage,
});

const STEPS = [
  { id: "mensagem", label: "Mensagem" },
  { id: "fotos", label: "Fotos" },
  { id: "estilo", label: "Estilo" },
  { id: "animacao", label: "Animação" },
  { id: "revisao", label: "Revisão" },
];

function CriarPage() {
  const [letter, setLetter] = useState<LetterState>({ ...DEFAULT_LETTER, message: "" });
  const [step, setStep] = useState(0);
  const [sent, setSent] = useState(false);
  const [preparing, setPreparing] = useState<"download" | "share" | null>(null);

  const update = (patch: Partial<LetterState>) => setLetter((l) => ({ ...l, ...patch }));

  // O PDF é pré-gerado ao finalizar para preservar a ativação do navegador no compartilhamento.
  const pdfCache = useRef<{ key: string; promise: Promise<Blob> } | null>(null);
  const getPdf = () => {
    const key = JSON.stringify(letter);
    if (!pdfCache.current || pdfCache.current.key !== key) {
      const snapshot = letter;
      pdfCache.current = {
        key,
        promise: import("@/lib/pdf").then((m) => m.generateLetterPdf(snapshot)),
      };
    }
    return pdfCache.current.promise;
  };

  useEffect(() => {
    if (sent) getPdf().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sent]);

  const handleDownload = async () => {
    if (preparing) return;
    setPreparing("download");
    try {
      const blob = await getPdf();
      downloadBlob(blob, LETTER_PDF_NAME);
      toast("Sua carta está pronta para baixar! 💌");
    } catch {
      toast("Não foi possível gerar o PDF agora. Tente novamente.");
    } finally {
      setPreparing(null);
    }
  };

  const handleShare = async () => {
    if (preparing) return;
    setPreparing("share");
    try {
      const blob = await getPdf();
      const outcome = await shareLetterFile(
        blob,
        LETTER_PDF_NAME,
        `Uma carta para ${letter.to.trim() || "você"}`,
        "Escrevi uma carta para você com o ForYou 💌",
      );
      if (outcome === "unsupported" || outcome === "error") {
        toast("Não foi possível compartilhar diretamente. Você ainda pode baixar sua carta.");
      }
      // "shared" e "cancelled" não exibem mensagem: só o usuário sabe o que aconteceu no app escolhido.
    } catch {
      toast("Não foi possível gerar o PDF agora. Tente novamente.");
    } finally {
      setPreparing(null);
    }
  };

  if (sent) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16">
        <div className="animate-rise rounded-3xl border border-border bg-card p-8 text-center shadow-soft sm:p-12">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/12 text-2xl">
            💌
          </span>
          <h1 className="text-serif mt-5 text-3xl font-semibold sm:text-4xl">
            Sua carta está pronta!
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Escolha como quer entregar esse carinho para {letter.to || "alguém especial"}.
          </p>

          <div className="mt-8 grid gap-4 text-left sm:grid-cols-2">
            <div className="card-lift rounded-2xl border border-border bg-surface-2/60 p-5">
              <FileDown className="h-5 w-5 text-primary" />
              <p className="mt-3 font-semibold">Baixar PDF</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Guarde sua carta, imprima ou envie quando quiser.
              </p>
              <Button
                className="mt-4 w-full rounded-full"
                onClick={handleDownload}
                disabled={preparing !== null}
              >
                {preparing === "download" ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Preparando sua cartinha...
                    💌
                  </>
                ) : (
                  "Baixar PDF"
                )}
              </Button>
            </div>
            <div className="card-lift rounded-2xl border border-border bg-surface-2/60 p-5">
              <Share2 className="h-5 w-5 text-primary" />
              <p className="mt-3 font-semibold">Compartilhar carta</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Envie sua carta pelo aplicativo que preferir.
              </p>
              <Button
                variant="outline"
                className="mt-4 w-full rounded-full"
                onClick={handleShare}
                disabled={preparing !== null}
              >
                {preparing === "share" ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Preparando sua cartinha...
                    💌
                  </>
                ) : (
                  "Escolha onde compartilhar esse carinho"
                )}
              </Button>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-dashed border-border bg-surface-2/40 p-5 text-left">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="text-sm font-semibold">Prefere enviar por e-mail?</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Abra seu aplicativo de e-mail com a mensagem pronta. Baixe o PDF antes e anexe-o
                  manualmente — e-mails não aceitam anexos automáticos.
                </p>
                <Button variant="outline" size="sm" className="mt-3 rounded-full" asChild>
                  <a href={buildLetterMailto(letter.to, letter.from)}>Preparar e-mail</a>
                </Button>
              </div>
            </div>
          </div>

          <div className="mt-10">
            <LetterPreview letter={letter} />
          </div>

          <button
            type="button"
            onClick={() => setSent(false)}
            className="mt-8 text-xs text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
          >
            Voltar e editar a carta
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-serif text-2xl font-semibold sm:text-3xl">Criar sua carta</h1>
          <p className="text-sm text-muted-foreground">
            Tudo aparece no preview em tempo real.
          </p>
        </div>
        <Link
          to="/"
          className="text-xs text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
        >
          Cancelar
        </Link>
      </div>

      <div className="mt-6">
        <StepIndicator steps={STEPS} current={step} onSelect={setStep} />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="order-2 lg:order-1">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-7">
            {step === 0 && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Para
                    </span>
                    <Input
                      value={letter.to}
                      placeholder="Nome de quem vai receber"
                      onChange={(e) => update({ to: e.target.value })}
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      De
                    </span>
                    <Input
                      value={letter.from}
                      placeholder="Seu nome"
                      onChange={(e) => update({ from: e.target.value })}
                    />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Mensagem
                  </span>
                  <Textarea
                    value={letter.message}
                    rows={9}
                    placeholder="Escreva com calma. As melhores cartas começam por um detalhe pequeno..."
                    onChange={(e) => update({ message: e.target.value })}
                    className="paper-lines resize-none leading-7"
                  />
                </label>

                <div className="flex flex-wrap items-center gap-1.5">
                  {EMOJI_PALETTE.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => update({ message: `${letter.message}${emoji}` })}
                      className="grid h-9 w-9 place-items-center rounded-xl bg-surface-2 text-base transition-transform hover:-translate-y-0.5"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">Alinhamento:</span>
                  {(["left", "center"] as const).map((align) => (
                    <button
                      key={align}
                      type="button"
                      onClick={() => update({ align })}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                        letter.align === align
                          ? "bg-primary text-primary-foreground"
                          : "bg-surface-2 text-muted-foreground hover:text-primary",
                      )}
                    >
                      {align === "left" ? "Esquerda" : "Centro"}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 1 && (
              <PhotoUploader photos={letter.photos} onChange={(photos) => update({ photos })} />
            )}

            {step === 2 && <ThemeSelector letter={letter} update={update} />}

            {step === 3 && (
              <AnimationSelector
                value={letter.animation}
                onChange={(animation) => update({ animation })}
              />
            )}

            {step === 4 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Sparkles className="h-4 w-4 text-primary" /> Tudo pronto?
                </div>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>Para: {letter.to || "—"}</li>
                  <li>De: {letter.from || "—"}</li>
                  <li>Fotos: {letter.photos.length}</li>
                  <li>Tema: {letter.themeId}</li>
                  <li>Animação: {letter.animation}</li>
                </ul>
                <Button className="w-full rounded-full" onClick={() => setSent(true)}>
                  Finalizar carta
                </Button>
              </div>
            )}

            <div className="mt-7 flex items-center justify-between gap-3 border-t border-border pt-5">
              <Button
                variant="ghost"
                className="rounded-full"
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
              >
                <ArrowLeft className="mr-1 h-4 w-4" /> Voltar
              </Button>
              <Button
                className="rounded-full"
                disabled={step === STEPS.length - 1}
                onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              >
                Continuar <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <div className="lg:sticky lg:top-24">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Preview
            </p>
            <LetterPreview letter={letter} />
          </div>
        </div>
      </div>
    </div>
  );
}

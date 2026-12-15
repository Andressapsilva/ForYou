import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  FileDown,
  Link2,
  Loader2,
  Mail,
  Share2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  buildLetterMailUrl,
  downloadBlob,
  LETTER_PDF_NAME,
  openInNewTab,
  shareLetterFile,
  type MailProvider,
} from "@/lib/deliver";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AnimationSelector } from "@/components/animation-selector";
import { LetterPreview } from "@/components/letter-preview";
import { PhotoUploader } from "@/components/photo-uploader";
import { StepIndicator } from "@/components/step-indicator";
import { ThemeSelector } from "@/components/theme-selector";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_LETTER, EMOJI_PALETTE, type LetterState } from "@/lib/letter";
import { prepareInteractiveShareLink, type ShareLinkResult } from "@/lib/letter-sharing";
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

const DRAFT_KEY = "foryou:draft";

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
  const [preparing, setPreparing] = useState<"download" | "share" | "link" | null>(null);
  const [linkResult, setLinkResult] = useState<ShareLinkResult | null>(null);
  const [emailOpen, setEmailOpen] = useState(false);

  const update = (patch: Partial<LetterState>) => setLetter((l) => ({ ...l, ...patch }));

  useEffect(() => {
    if (!sent) {
      setLinkResult(null);
      return;
    }

    let cancelled = false;
    setLinkResult(null);
    prepareInteractiveShareLink(letter, window.location.origin)
      .then((result) => {
        if (!cancelled) setLinkResult(result);
      })
      .catch(() => {
        if (!cancelled) setLinkResult({ ok: false, reason: "error" });
      });

    return () => {
      cancelled = true;
    };
  }, [letter, sent]);

  // Persiste o progresso na sessão para que um recarregamento da página não perca a carta.
  const restored = useRef(false);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as { letter: LetterState; step: number; sent: boolean };
        setLetter(draft.letter);
        setStep(draft.step);
        setSent(draft.sent);
      }
    } catch {
      // rascunho inválido: ignora
    }
    restored.current = true;
  }, []);
  useEffect(() => {
    if (!restored.current) return;
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ letter, step, sent }));
    } catch {
      // cota excedida (fotos grandes): segue sem persistir
    }
  }, [letter, step, sent]);

  const handleNewLetter = () => {
    pdfCache.current = null;
    setLetter({ ...DEFAULT_LETTER, message: "" });
    setStep(0);
    setSent(false);
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignora
    }
  };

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

  const handleEmail = (provider: MailProvider) => {
    if (!linkResult?.ok) return;
    const url = buildLetterMailUrl(provider, letter.to, letter.from, linkResult.url);
    // A nova aba precisa ser aberta de forma síncrona no clique para não ser bloqueada como pop-up.
    let opened = true;
    if (provider === "mailto") window.location.href = url;
    else opened = openInNewTab(url);
    setEmailOpen(false);
    if (!opened) {
      toast('Não foi possível abrir o e-mail. Libere pop-ups ou use "Outro aplicativo".');
    } else {
      toast("Conclua o envio no seu aplicativo de e-mail.");
    }
  };

  const handleDownload = async () => {
    if (preparing) return;
    setPreparing("download");
    try {
      const blob = await getPdf();
      downloadBlob(blob, LETTER_PDF_NAME);
      toast("Sua carta está pronta para baixar! 💌");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Não foi possível gerar o PDF agora.");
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
    } catch (error) {
      toast(error instanceof Error ? error.message : "Não foi possível gerar o PDF agora.");
    } finally {
      setPreparing(null);
    }
  };

  const handleShareLink = async () => {
    if (!linkResult?.ok || preparing) return;
    setPreparing("link");
    try {
      if (typeof navigator.share === "function") {
        try {
          await navigator.share({
            title: `Uma carta para ${letter.to.trim() || "você"}`,
            text: "Escrevi uma carta digital para você no ForYou 💌",
            url: linkResult.url,
          });
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") return;
        }
      }

      await navigator.clipboard.writeText(linkResult.url);
      toast("Link copiado! Agora é só enviar para quem você ama 💌");
    } catch {
      toast("Não foi possível copiar o link. Tente novamente ou baixe o PDF.");
    } finally {
      setPreparing(null);
    }
  };

  const handleCopyLink = async () => {
    if (!linkResult?.ok || preparing) return;
    try {
      await navigator.clipboard.writeText(linkResult.url);
      toast("Link copiado! Agora é só compartilhá-lo 💌");
    } catch {
      toast("Não foi possível copiar o link. Verifique a permissão da área de transferência.");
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

          <div className="mt-6 rounded-2xl border border-border bg-surface-2/40 p-5 text-left">
            <div className="flex items-start gap-3">
              <Link2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Link interativo</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  A pessoa poderá abrir o envelope e ver a carta com seus emojis e animações.
                </p>
                <Button
                  type="button"
                  className="mt-4 w-full rounded-full"
                  onClick={handleShareLink}
                  disabled={!linkResult?.ok || preparing !== null}
                >
                  {preparing === "link" ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Compartilhando link...
                    </>
                  ) : linkResult === null ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Preparando o link...
                    </>
                  ) : (
                    "Compartilhar link da carta"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-2 w-full rounded-full"
                  onClick={handleCopyLink}
                  disabled={!linkResult?.ok || preparing !== null}
                >
                  Copiar link
                </Button>
                {linkResult?.ok && !linkResult.omittedReason && (
                  <p className="mt-3 text-xs text-muted-foreground" role="status">
                    {linkResult.photosIncluded
                      ? "Suas fotografias foram incluídas no link."
                      : "Seu link está pronto para compartilhar!"}
                  </p>
                )}
                <p className="mt-2 text-xs text-muted-foreground">
                  Qualquer pessoa com o link poderá visualizar a carta.
                </p>
                {linkResult?.ok && linkResult.omittedReason && (
                  <p className="mt-3 text-xs text-amber-800 dark:text-amber-300" role="status">
                    As fotografias estarão disponíveis somente no PDF: não foi possível incluí-las
                    no link dentro dos limites. As originais foram mantidas para o PDF.
                  </p>
                )}
                {linkResult && !linkResult.ok && linkResult.reason === "url-limit" && (
                  <>
                    {linkResult.photosOmitted && (
                      <p className="mt-3 text-xs text-amber-800 dark:text-amber-300" role="status">
                        As fotografias estarão disponíveis somente no PDF. As originais foram
                        mantidas.
                      </p>
                    )}
                    <p className="mt-3 text-xs text-destructive" role="alert">
                      Esta carta excede o limite de tamanho do link. Reduza o texto ou as legendas
                      para compartilhar; você ainda pode baixar o PDF.
                    </p>
                  </>
                )}
                {linkResult && !linkResult.ok && linkResult.reason === "error" && (
                  <p className="mt-3 text-xs text-destructive" role="alert">
                    Não foi possível preparar o link. Tente novamente ou baixe o PDF.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-8 grid gap-4 text-left sm:grid-cols-2">
            <div className="card-lift rounded-2xl border border-border bg-surface-2/60 p-5">
              <FileDown className="h-5 w-5 text-primary" />
              <p className="mt-3 font-semibold">Baixar PDF</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Guarde sua carta, imprima ou envie quando quiser.
              </p>
              <Button
                type="button"
                className="mt-4 w-full rounded-full"
                onClick={handleDownload}
                disabled={preparing !== null}
              >
                {preparing === "download" ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Preparando sua cartinha... 💌
                  </>
                ) : (
                  "Baixar PDF"
                )}
              </Button>
            </div>
            <div className="card-lift rounded-2xl border border-border bg-surface-2/60 p-5">
              <Share2 className="h-5 w-5 text-primary" />
              <p className="mt-3 font-semibold">Compartilhar PDF</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Envie o arquivo com as fotografias adicionadas ao editor.
              </p>
              <Button
                type="button"
                variant="outline"
                className="mt-4 w-full rounded-full"
                onClick={handleShare}
                disabled={preparing !== null}
              >
                {preparing === "share" ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Preparando sua cartinha... 💌
                  </>
                ) : (
                  "Compartilhar PDF"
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
                  Abra seu aplicativo com o link da carta na mensagem e conclua o envio. Se quiser
                  enviar o PDF, baixe-o e anexe-o manualmente.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3 rounded-full"
                  onClick={() => setEmailOpen(true)}
                  disabled={!linkResult?.ok}
                >
                  Enviar por e-mail
                </Button>
              </div>
            </div>
          </div>

          <Dialog open={emailOpen} onOpenChange={setEmailOpen}>
            <DialogContent className="max-w-sm rounded-3xl">
              <DialogHeader>
                <DialogTitle>Enviar por e-mail</DialogTitle>
                <DialogDescription>
                  A mensagem incluirá o link. Conclua o envio no seu aplicativo. Para enviar o PDF,
                  baixe-o e anexe-o manualmente.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-2">
                <Button type="button" className="rounded-full" onClick={() => handleEmail("gmail")}>
                  Gmail
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full"
                  onClick={() => handleEmail("outlook")}
                >
                  Outlook
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full"
                  onClick={() => handleEmail("mailto")}
                >
                  Outro aplicativo
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <div className="mt-10">
            <LetterPreview letter={letter} />
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <button
              type="button"
              onClick={() => setSent(false)}
              className="text-xs text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
            >
              Voltar e editar a carta
            </button>
            <button
              type="button"
              onClick={handleNewLetter}
              className="text-xs text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
            >
              Criar nova carta
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-serif text-2xl font-semibold sm:text-3xl">Criar sua carta</h1>
          <p className="text-sm text-muted-foreground">Tudo aparece no preview em tempo real.</p>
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

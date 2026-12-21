import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlignCenter,
  AlignLeft,
  ArrowLeft,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  FileDown,
  ImagePlus,
  Link2,
  Loader2,
  Mail,
  Plus,
  Share2,
  Sparkles,
  Trash2,
  Type,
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
import {
  createLetterId,
  createTextBlock,
  DEFAULT_LETTER,
  EMOJI_PALETTE,
  LETTER_EXAMPLES,
  LETTER_FONTS,
  normalizeLetterState,
  type LetterBlock,
  type LetterState,
  type TextContentBlock,
} from "@/lib/letter";
import { prepareInteractiveShareLink, type ShareLinkResult } from "@/lib/letter-sharing";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/criar")({
  validateSearch: (search: Record<string, unknown>) => ({
    exemplo: typeof search["exemplo"] === "string" ? search["exemplo"] : undefined,
  }),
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
  const navigate = useNavigate();
  const { exemplo } = Route.useSearch();
  const [letter, setLetter] = useState<LetterState>({ ...DEFAULT_LETTER });
  const [step, setStep] = useState(0);
  const [sent, setSent] = useState(false);
  const [preparing, setPreparing] = useState<"download" | "share" | "link" | null>(null);
  const [linkResult, setLinkResult] = useState<ShareLinkResult | null>(null);
  const [emailOpen, setEmailOpen] = useState(false);
  const [activeTextBlockId, setActiveTextBlockId] = useState("text-default");
  const [addContentOpen, setAddContentOpen] = useState(false);

  const update = (patch: Partial<LetterState>) => setLetter((l) => ({ ...l, ...patch }));
  const updateTextBlock = (id: string, patch: Partial<TextContentBlock>) => {
    setLetter((current) => {
      const blocks = current.blocks.map((block) =>
        block.type === "text" && block.id === id ? { ...block, ...patch } : block,
      );
      return {
        ...current,
        blocks,
        message:
          blocks.find((block): block is TextContentBlock => block.type === "text")?.text ?? "",
      };
    });
  };
  const updatePhotos = (photos: LetterState["photos"]) => {
    setLetter((current) => {
      const photoIds = new Set(photos.map((photo) => photo.id));
      const blocks = current.blocks.filter(
        (block) => block.type !== "photo" || photoIds.has(block.photoId),
      );
      const referencedIds = new Set(
        blocks.flatMap((block) => (block.type === "photo" ? [block.photoId] : [])),
      );
      for (const photo of photos) {
        if (!referencedIds.has(photo.id)) {
          blocks.push({ id: createLetterId("photo-block"), type: "photo", photoId: photo.id });
        }
      }
      if (!blocks.some((block) => block.type === "text")) blocks.unshift(createTextBlock(""));
      return {
        ...current,
        photos,
        blocks,
        message:
          blocks.find((block): block is TextContentBlock => block.type === "text")?.text ?? "",
      };
    });
  };
  const moveBlock = (id: string, offset: -1 | 1) => {
    setLetter((current) => {
      const index = current.blocks.findIndex((block) => block.id === id);
      const target = index + offset;
      if (index < 0 || target < 0 || target >= current.blocks.length) return current;
      const blocks = [...current.blocks];
      [blocks[index], blocks[target]] = [blocks[target]!, blocks[index]!];
      return {
        ...current,
        blocks,
        message:
          blocks.find((block): block is TextContentBlock => block.type === "text")?.text ?? "",
      };
    });
  };
  const removeBlock = (id: string) => {
    setLetter((current) => {
      if (current.blocks.length <= 1) return current;
      const removed = current.blocks.find((block) => block.id === id);
      let blocks = current.blocks.filter((block) => block.id !== id);
      if (!blocks.some((block) => block.type === "text")) blocks = [createTextBlock(""), ...blocks];
      const photos =
        removed?.type === "photo"
          ? current.photos.filter((photo) => photo.id !== removed.photoId)
          : current.photos;
      return {
        ...current,
        blocks,
        photos,
        message:
          blocks.find((block): block is TextContentBlock => block.type === "text")?.text ?? "",
      };
    });
  };
  const addTextBlock = () => {
    const block = createTextBlock("");
    setLetter((current) => ({ ...current, blocks: [...current.blocks, block] }));
    setActiveTextBlockId(block.id);
    setAddContentOpen(false);
  };
  const addEmoji = (emoji: string) => {
    const target =
      letter.blocks.find(
        (block): block is TextContentBlock =>
          block.type === "text" && block.id === activeTextBlockId,
      ) ?? letter.blocks.find((block): block is TextContentBlock => block.type === "text");
    if (target) updateTextBlock(target.id, { text: `${target.text}${emoji}` });
  };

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
    if (restored.current) return;

    const selectedExample = LETTER_EXAMPLES.find((item) => item.id === exemplo);
    if (selectedExample) {
      setLetter(normalizeLetterState(selectedExample.letter));
      setStep(0);
      setSent(false);
      restored.current = true;
      void navigate({ to: "/criar", search: { exemplo: undefined }, replace: true });
      return;
    }

    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as { letter?: unknown; step?: unknown; sent?: unknown };
        const restoredLetter = normalizeLetterState(draft.letter);
        setLetter(restoredLetter);
        setActiveTextBlockId(
          restoredLetter.blocks.find((block) => block.type === "text")?.id ?? "text-default",
        );
        setStep(
          typeof draft.step === "number" ? Math.min(STEPS.length - 1, Math.max(0, draft.step)) : 0,
        );
        setSent(draft.sent === true);
      }
    } catch {
      // rascunho inválido: ignora
    }
    restored.current = true;
  }, [exemplo, navigate]);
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
    setLetter({ ...DEFAULT_LETTER });
    setActiveTextBlockId("text-default");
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

                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold">Conteúdo da carta</h2>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Organize textos e fotografias na ordem que preferir.
                      </p>
                    </div>
                  </div>

                  {letter.blocks.map((block, index) => (
                    <ContentBlockEditor
                      key={block.id}
                      block={block}
                      index={index}
                      total={letter.blocks.length}
                      letter={letter}
                      onMove={moveBlock}
                      onRemove={removeBlock}
                      onUpdateText={updateTextBlock}
                      onEditPhoto={() => setStep(1)}
                      onFocusText={setActiveTextBlockId}
                    />
                  ))}

                  <div className="space-y-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-full"
                      aria-expanded={addContentOpen}
                      onClick={() => setAddContentOpen((open) => !open)}
                    >
                      <Plus className="mr-2 h-4 w-4" /> Adicionar conteúdo
                    </Button>
                    {addContentOpen && (
                      <div
                        className="flex flex-wrap gap-2"
                        role="group"
                        aria-label="Tipo de conteúdo"
                      >
                        <Button
                          type="button"
                          variant="outline"
                          className="rounded-full"
                          onClick={addTextBlock}
                        >
                          <Type className="mr-2 h-4 w-4" /> Texto
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="rounded-full"
                          onClick={() => {
                            setAddContentOpen(false);
                            setStep(1);
                          }}
                        >
                          <ImagePlus className="mr-2 h-4 w-4" /> Fotografia
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-4">
                    <span className="mr-1 text-xs text-muted-foreground">Emojis:</span>
                    {EMOJI_PALETTE.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => addEmoji(emoji)}
                        className="grid h-9 w-9 place-items-center rounded-xl bg-surface-2 text-base transition-transform hover:-translate-y-0.5"
                        aria-label={`Inserir emoji ${emoji}`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 1 && <PhotoUploader photos={letter.photos} onChange={updatePhotos} />}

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
              {step === 0 ? (
                <Button asChild variant="ghost" className="rounded-full">
                  <Link to="/">
                    <ArrowLeft className="mr-1 h-4 w-4" /> Voltar
                  </Link>
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  className="rounded-full"
                  onClick={() => setStep((currentStep) => currentStep - 1)}
                >
                  <ArrowLeft className="mr-1 h-4 w-4" /> Voltar
                </Button>
              )}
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

function ContentBlockEditor({
  block,
  index,
  total,
  letter,
  onMove,
  onRemove,
  onUpdateText,
  onEditPhoto,
  onFocusText,
}: {
  block: LetterBlock;
  index: number;
  total: number;
  letter: LetterState;
  onMove: (id: string, offset: -1 | 1) => void;
  onRemove: (id: string) => void;
  onUpdateText: (id: string, patch: Partial<TextContentBlock>) => void;
  onEditPhoto: () => void;
  onFocusText: (id: string) => void;
}) {
  const photo =
    block.type === "photo" ? letter.photos.find((item) => item.id === block.photoId) : null;

  return (
    <section className="rounded-2xl border border-border bg-surface-2/30 p-4">
      <header className="mb-3 flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {block.type === "text" ? "Bloco de texto" : "Fotografia"}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Mover conteúdo para cima"
            disabled={index === 0}
            onClick={() => onMove(block.id, -1)}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-card hover:text-primary disabled:opacity-40"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Mover conteúdo para baixo"
            disabled={index === total - 1}
            onClick={() => onMove(block.id, 1)}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-card hover:text-primary disabled:opacity-40"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Remover conteúdo"
            disabled={total <= 1}
            onClick={() => onRemove(block.id)}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-card hover:text-destructive disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </header>

      {block.type === "text" ? (
        <div className="space-y-3">
          <label className="block space-y-1.5">
            <span className="sr-only">Texto da carta</span>
            <Textarea
              value={block.text}
              rows={4}
              placeholder="Escreva sua mensagem com carinho..."
              onFocus={() => onFocusText(block.id)}
              onChange={(event) => onUpdateText(block.id, { text: event.target.value })}
              className="paper-lines resize-y leading-7"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Alinhamento:</span>
            {(["left", "center"] as const).map((align) => (
              <button
                key={align}
                type="button"
                aria-label={align === "left" ? "Alinhar à esquerda" : "Centralizar texto"}
                aria-pressed={block.align === align}
                onClick={() => onUpdateText(block.id, { align })}
                className={cn(
                  "rounded-full p-2 transition-colors",
                  block.align === align
                    ? "bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:text-primary",
                )}
              >
                {align === "left" ? (
                  <AlignLeft className="h-4 w-4" />
                ) : (
                  <AlignCenter className="h-4 w-4" />
                )}
              </button>
            ))}
            <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
              Fonte
              <select
                value={block.fontId}
                onChange={(event) => onUpdateText(block.id, { fontId: event.target.value })}
                className="rounded-lg border border-border bg-card px-2 py-1.5 text-foreground"
              >
                {LETTER_FONTS.map((font) => (
                  <option key={font.id} value={font.id}>
                    {font.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
            <label className="flex items-center gap-3 text-xs text-muted-foreground">
              Tamanho
              <input
                type="range"
                min="12"
                max="30"
                value={block.fontSize}
                onChange={(event) =>
                  onUpdateText(block.id, { fontSize: Number(event.target.value) })
                }
                className="min-w-0 flex-1 accent-primary"
              />
              <span className="w-8 text-right">{block.fontSize}px</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              Cor
              <input
                type="color"
                value={block.color === "theme" ? letter.accent : block.color}
                onChange={(event) => onUpdateText(block.id, { color: event.target.value })}
                aria-label="Cor do texto"
                className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              {block.color !== "theme" && (
                <button
                  type="button"
                  onClick={() => onUpdateText(block.id, { color: "theme" })}
                  className="underline underline-offset-2 hover:text-primary"
                >
                  Tema
                </button>
              )}
            </label>
          </div>
        </div>
      ) : photo ? (
        <div className="flex items-center gap-3">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-card">
            <img
              src={photo.src}
              alt={photo.caption || "Fotografia da carta"}
              className="h-full w-full object-cover"
              style={{
                transform: `translate(${photo.crop.x}%, ${photo.crop.y}%) scale(${photo.crop.zoom}) rotate(${photo.crop.rotation}deg)`,
              }}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{photo.caption || "Sem legenda"}</p>
            <button
              type="button"
              onClick={onEditPhoto}
              className="mt-1 text-xs text-primary underline-offset-2 hover:underline"
            >
              Ajustar fotografia ou legenda
            </button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Fotografia não encontrada.</p>
      )}
    </section>
  );
}

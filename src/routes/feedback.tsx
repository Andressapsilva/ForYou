import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Heart, LoaderCircle, MessageCircleHeart } from "lucide-react";
import { useState, type FormEvent } from "react";
import {
  FEEDBACK_CATEGORIES,
  FeedbackSubmissionError,
  isFeedbackCategory,
  submitFeedback,
} from "@/lib/feedback";
import { WEB3FORMS_ACCESS_KEY } from "@/lib/site-config";

export const Route = createFileRoute("/feedback")({
  component: FeedbackPage,
});

const SUCCESS_MESSAGE =
  "Obrigada por compartilhar sua opinião! Seu feedback ajuda o ForYou a melhorar. 💗";

function getErrorMessage(error: unknown) {
  if (!(error instanceof FeedbackSubmissionError)) {
    return "Não foi possível enviar o feedback. Verifique sua conexão e tente novamente.";
  }

  switch (error.code) {
    case "missing_access_key":
      return "O formulário ainda não foi configurado para receber envios.";
    case "network":
      return "Não foi possível conectar ao serviço de feedback. Verifique sua conexão e tente novamente.";
    case "invalid_feedback":
      return "Confira a categoria e a mensagem antes de enviar.";
    case "spam":
    case "invalid_response":
    case "rejected":
      return "O serviço não confirmou o recebimento. Tente novamente mais tarde.";
  }
}

function FeedbackPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string }>();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const category = formData.get("category");

    if (typeof category !== "string" || !isFeedbackCategory(category)) {
      setStatus({ type: "error", message: "Selecione uma categoria para o feedback." });
      return;
    }

    setStatus(undefined);
    setIsSubmitting(true);

    try {
      await submitFeedback(
        {
          category,
          email: String(formData.get("email") ?? ""),
          message: String(formData.get("message") ?? ""),
        },
        WEB3FORMS_ACCESS_KEY,
        { honeypotFilled: formData.has("botcheck") },
      );
      setStatus({ type: "success", message: SUCCESS_MESSAGE });
      form.reset();
    } catch (error) {
      setStatus({ type: "error", message: getErrorMessage(error) });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="border-b border-border/70 py-12 sm:py-16">
      <div className="mx-auto max-w-2xl px-5">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Voltar ao ForYou
        </Link>

        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-8">
          <div className="mb-7">
            <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-blush/60 text-primary">
              <MessageCircleHeart aria-hidden="true" className="size-6" />
            </span>
            <h1 className="text-serif text-3xl font-semibold sm:text-4xl">Enviar feedback</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Sua opinião ajuda a tornar o ForYou ainda mais especial.
            </p>
          </div>

          {!WEB3FORMS_ACCESS_KEY && (
            <p className="mb-5 rounded-2xl border border-border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
              O formulário ainda precisa ser configurado para receber mensagens.
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="feedback-category" className="text-sm font-medium">
                  Categoria{" "}
                  <span aria-hidden="true" className="text-primary">
                    *
                  </span>
                </label>
                <select
                  id="feedback-category"
                  name="category"
                  required
                  defaultValue=""
                  className="h-12 w-full rounded-2xl border border-input bg-background px-4 text-sm text-foreground outline-none transition focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <option value="" disabled>
                    Selecione uma categoria
                  </option>
                  {FEEDBACK_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="feedback-email" className="text-sm font-medium">
                  E-mail <span className="font-normal text-muted-foreground">(opcional)</span>
                </label>
                <input
                  id="feedback-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  aria-describedby="feedback-email-hint"
                  placeholder="voce@exemplo.com"
                  className="h-12 w-full rounded-2xl border border-input bg-background px-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                />
                <p id="feedback-email-hint" className="text-xs text-muted-foreground">
                  Se quiser receber uma resposta, informe seu e-mail.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="feedback-message" className="text-sm font-medium">
                Mensagem{" "}
                <span aria-hidden="true" className="text-primary">
                  *
                </span>
              </label>
              <textarea
                id="feedback-message"
                name="message"
                required
                minLength={1}
                maxLength={5000}
                rows={6}
                placeholder="Conte para nós o que você achou do ForYou..."
                className="w-full resize-y rounded-2xl border border-input bg-background px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
              />
            </div>

            <div aria-hidden="true" className="hidden">
              <input type="checkbox" name="botcheck" tabIndex={-1} autoComplete="off" />
            </div>

            {status && (
              <p
                role={status.type === "error" ? "alert" : "status"}
                aria-live={status.type === "error" ? "assertive" : "polite"}
                className={
                  status.type === "success"
                    ? "rounded-2xl border border-primary/20 bg-blush/40 px-4 py-3 text-sm text-foreground"
                    : "rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                }
              >
                {status.message}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lift transition-all duration-300 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-70 sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  <Heart aria-hidden="true" className="size-4" />
                  Enviar feedback
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

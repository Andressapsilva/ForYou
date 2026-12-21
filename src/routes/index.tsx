import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Heart, MessageCircleHeart } from "lucide-react";
import { LetterPreview } from "@/components/letter-preview";
import { DEFAULT_LETTER, LETTER_EXAMPLES } from "@/lib/letter";
import { SUPPORT_URL } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "@/lib/site-metadata";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: SITE_TITLE },
      {
        name: "description",
        content: SITE_DESCRIPTION,
      },
      { property: "og:title", content: SITE_TITLE },
      {
        property: "og:description",
        content: SITE_DESCRIPTION,
      },
      ...(SITE_URL ? [{ property: "og:url", content: SITE_URL }] : []),
    ],
  }),
  component: Index,
});

const STEPS = [
  {
    emoji: "✍️",
    title: "Escreva sua mensagem",
    text: "Diga o que sempre quis dizer, com emojis e alinhamento do seu jeito.",
  },
  {
    emoji: "🖼️",
    title: "Adicione fotos",
    text: "Monte um mural de polaroides com legendas escritas à mão.",
  },
  {
    emoji: "🎨",
    title: "Escolha o estilo",
    text: "Temas, cores de destaque e fontes serifadas, manuscritas ou modernas.",
  },
  {
    emoji: "✨",
    title: "Compartilhe",
    text: "Envie por e-mail ou por um link com envelope que abre ao toque.",
  },
];

function Index() {
  const [example, setExample] = useState(0);
  const current = LETTER_EXAMPLES[example]!;

  return (
    <div>
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-primary/12 blur-[120px]"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-2 lg:py-24">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground shadow-soft">
              💌 Cartas digitais feitas com carinho
            </span>
            <h1 className="text-serif mt-5 text-4xl leading-[1.05] font-semibold sm:text-5xl lg:text-6xl">
              Diga o que importa,
              <br />
              <span className="text-primary">do jeito mais bonito.</span>
            </h1>
            <p className="mt-5 max-w-md text-base text-muted-foreground sm:text-lg">
              Crie e compartilhe cartas digitais gratuitamente, com fotos, temas e animações —
              prontas para emocionar em poucos minutos.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/criar"
                search={{ exemplo: undefined }}
                className="inline-flex items-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lift transition-all duration-300 hover:-translate-y-0.5"
              >
                Criar minha carta
              </Link>
              <Link
                to="/"
                hash="exemplos"
                className="inline-flex items-center rounded-full border border-border bg-card px-6 py-3 text-sm font-medium shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/50 hover:text-primary"
              >
                Ver exemplos
              </Link>
              <Link
                to="/feedback"
                className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                <MessageCircleHeart aria-hidden="true" className="size-4" />
                Enviar feedback
              </Link>
            </div>
            <p className="text-hand mt-6 text-xl text-muted-foreground">
              Sem cadastro. Só sentimento.
            </p>
          </div>

          <div className="animate-rise" style={{ animationDelay: "120ms" }}>
            <img
              src="/branding/logo-primary-home.png"
              alt="ForYou — cartas digitais feitas com carinho"
              width={768}
              height={512}
              className="mx-auto mb-6 h-auto w-44 rounded-2xl shadow-soft sm:w-56"
            />
            <LetterPreview letter={{ ...DEFAULT_LETTER, animation: "envelope" }} />
          </div>
        </div>
      </section>

      <section id="como-funciona" className="scroll-mt-24 border-t border-border/70 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-serif text-3xl font-semibold sm:text-4xl">Como funciona</h2>
          <p className="mt-2 max-w-lg text-sm text-muted-foreground">
            Quatro passos, preview em tempo real e nenhuma pressa.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <div
                key={s.title}
                className="card-lift rounded-3xl border border-border bg-card p-6 shadow-soft"
              >
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-blush/60 text-xl">
                  {s.emoji}
                </span>
                <p className="mt-4 text-xs text-primary">Passo {i + 1}</p>
                <p className="text-serif mt-1 text-lg font-semibold">{s.title}</p>
                <p className="mt-2 text-sm text-muted-foreground">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="exemplos" className="scroll-mt-24 border-t border-border/70 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-serif text-3xl font-semibold sm:text-4xl">Exemplos de cartas</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Escolha um estilo e veja como sua carta pode ficar.
              </p>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {LETTER_EXAMPLES.map((ex, i) => (
              <button
                key={ex.id}
                type="button"
                aria-pressed={i === example}
                onClick={() => setExample(i)}
                className={cn(
                  "flex min-h-14 items-center gap-2 rounded-2xl border px-3 py-2 text-left text-xs font-medium transition-all duration-300",
                  i === example
                    ? "border-primary bg-primary text-primary-foreground shadow-soft"
                    : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-primary",
                )}
              >
                <span aria-hidden className="text-base">
                  {ex.emoji}
                </span>
                <span>{ex.label}</span>
              </button>
            ))}
          </div>

          <div className="mx-auto mt-8 max-w-2xl">
            <LetterPreview key={current.id} letter={current.letter} defaultOpen />
            <Link
              to="/criar"
              search={{ exemplo: current.id }}
              className="mx-auto mt-5 inline-flex w-full items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lift transition-all duration-300 hover:-translate-y-0.5 sm:w-auto"
            >
              Usar como inspiração
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-border/70 py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-5 text-center">
          <h2 className="text-serif text-3xl font-semibold sm:text-4xl">
            Alguém está esperando sua carta.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
            Leva cinco minutos. A lembrança dura muito mais.
          </p>
          <Link
            to="/criar"
            search={{ exemplo: undefined }}
            className="mt-7 inline-flex items-center rounded-full bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground shadow-lift transition-all duration-300 hover:-translate-y-0.5"
          >
            Começar agora 💌
          </Link>
        </div>
      </section>

      <section className="border-t border-border/70 py-14 sm:py-18">
        <div className="mx-auto grid max-w-6xl gap-5 px-5 md:grid-cols-2">
          <article className="flex h-full flex-col items-start rounded-3xl border border-primary/20 bg-blush/30 p-6 shadow-soft sm:p-8">
            <span className="grid size-12 place-items-center rounded-2xl bg-card text-primary shadow-soft">
              <MessageCircleHeart aria-hidden="true" className="size-6" />
            </span>
            <h2 className="text-serif mt-4 text-2xl font-semibold sm:text-3xl">
              Envie seu feedback
            </h2>
            <p className="mt-3 flex-1 text-sm leading-7 text-muted-foreground sm:text-base">
              Tem uma sugestão, encontrou um problema ou quer contar o que achou? Sua opinião ajuda
              o ForYou a melhorar.
            </p>
            <Link
              to="/feedback"
              className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-lift transition-all duration-300 hover:-translate-y-0.5"
            >
              <MessageCircleHeart aria-hidden="true" className="size-4" />
              Enviar feedback
            </Link>
          </article>

          <article
            id="apoie"
            className="scroll-mt-24 flex h-full flex-col items-start rounded-3xl border border-primary/20 bg-blush/30 p-6 shadow-soft sm:p-8"
          >
            <span className="grid size-12 place-items-center rounded-2xl bg-card text-primary shadow-soft">
              <Heart aria-hidden="true" className="size-6" />
            </span>
            <h2 className="text-serif mt-4 text-2xl font-semibold sm:text-3xl">
              Apoie a desenvolvedora 💗
            </h2>
            <p className="mt-3 flex-1 text-sm leading-7 text-muted-foreground sm:text-base">
              O ForYou nasceu com o propósito de tornar mais fácil demonstrar carinho, mesmo quando
              não podemos estar presentes. Se você gosta do projeto e deseja ajudar a mantê-lo no
              ar, sua contribuição voluntária será muito bem-vinda!
            </p>
            {SUPPORT_URL ? (
              <a
                href={SUPPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-lift transition-all duration-300 hover:-translate-y-0.5"
              >
                Quero apoiar o ForYou
              </a>
            ) : (
              <p className="mt-6 text-sm text-muted-foreground">
                O link para apoiar será disponibilizado em breve.
              </p>
            )}
          </article>
        </div>
      </section>
    </div>
  );
}

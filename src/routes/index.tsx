import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { LetterPreview } from "@/components/letter-preview";
import { DEFAULT_LETTER, LETTER_THEMES, type LetterState } from "@/lib/letter";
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

const EXAMPLES: { label: string; letter: LetterState }[] = [
  {
    label: "Romântico",
    letter: {
      ...DEFAULT_LETTER,
      themeId: "romantico",
      accent: "#A94F69",
      animation: "hearts",
      to: "Jhonatan",
      from: "Andressa",
      message:
        "Se eu pudesse escolher outra vez, escolheria você em todas as versões possíveis dessa vida.",
    },
  },
  {
    label: "Minimalista",
    letter: {
      ...DEFAULT_LETTER,
      themeId: "minimalista",
      accent: "#8A747C",
      fontId: "sans",
      align: "center",
      animation: "soft",
      to: "Marina",
      from: "Léo",
      message: "Obrigado por cada café da manhã silencioso. Eles são o meu lugar favorito.",
    },
  },
  {
    label: "Estrelas",
    letter: {
      ...DEFAULT_LETTER,
      themeId: "estrelas",
      accent: "#EFA3B8",
      fontId: "hand",
      animation: "stars",
      to: "Bia",
      from: "Rafa",
      message: "Feliz aniversário! Que esse ano tenha o mesmo brilho que você espalha por aí.",
    },
  },
];

const PLANS = [
  {
    name: "Gratuito",
    price: "R$ 0",
    perks: ["3 temas essenciais", "Até 2 fotos", "Animações básicas", "Compartilhar por link"],
  },
  {
    name: "Premium",
    price: "R$ 9",
    highlight: true,
    perks: [
      "Todos os temas ✨",
      "Fotos ilimitadas",
      "Confetes, corações e estrelas",
      "Música e envio por e-mail",
    ],
  },
];

function Index() {
  const [example, setExample] = useState(0);
  const current = EXAMPLES[example]!;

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
              A ForYou transforma suas palavras em uma carta digital com fotos, temas e animações —
              pronta para emocionar em poucos minutos.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/criar"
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
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((ex, i) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => setExample(i)}
                  className={cn(
                    "rounded-full px-4 py-2 text-xs font-medium transition-all duration-300",
                    i === example
                      ? "bg-primary text-primary-foreground shadow-soft"
                      : "border border-border bg-card text-muted-foreground hover:text-primary",
                  )}
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mx-auto mt-10 max-w-2xl">
            <LetterPreview key={current.label} letter={current.letter} />
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {LETTER_THEMES.slice(0, 3).map((theme) => (
              <div
                key={theme.id}
                className="card-lift rounded-2xl border border-border bg-card p-3 shadow-soft"
              >
                <span className="block h-20 rounded-xl" style={{ background: theme.paper }} />
                <p className="mt-2 px-1 text-xs font-medium">{theme.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="planos" className="scroll-mt-24 border-t border-border/70 py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-5">
          <h2 className="text-serif text-center text-3xl font-semibold sm:text-4xl">
            Planos simples
          </h2>
          <p className="mx-auto mt-2 max-w-md text-center text-sm text-muted-foreground">
            Comece de graça. Desbloqueie os detalhes especiais quando quiser.
          </p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={cn(
                  "card-lift rounded-3xl border p-7 shadow-soft",
                  plan.highlight ? "border-primary bg-blush/30" : "border-border bg-card",
                )}
              >
                <div className="flex items-center justify-between">
                  <p className="text-serif text-xl font-semibold">{plan.name}</p>
                  {plan.highlight && (
                    <span className="rounded-full bg-primary/12 px-2.5 py-1 text-[10px] font-semibold text-primary">
                      Mais amado ✨
                    </span>
                  )}
                </div>
                <p className="mt-3 text-3xl font-semibold">
                  {plan.price}
                  <span className="text-sm font-normal text-muted-foreground">/carta</span>
                </p>
                <ul className="mt-5 space-y-2 text-sm text-muted-foreground">
                  {plan.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2">
                      <span className="text-primary">✓</span>
                      {perk}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/criar"
                  className={cn(
                    "mt-6 inline-flex w-full items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-300 hover:-translate-y-0.5",
                    plan.highlight
                      ? "bg-primary text-primary-foreground shadow-lift"
                      : "border border-border bg-card hover:border-primary/50 hover:text-primary",
                  )}
                >
                  Criar carta
                </Link>
              </div>
            ))}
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
            className="mt-7 inline-flex items-center rounded-full bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground shadow-lift transition-all duration-300 hover:-translate-y-0.5"
          >
            Começar agora 💌
          </Link>
        </div>
      </section>
    </div>
  );
}

import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LetterPreview } from "@/components/letter-preview";
import type { LetterState } from "@/lib/letter";
import { parseSharedLetterHash, validateSharedPhotoDimensions } from "@/lib/letter-sharing";

export const Route = createFileRoute("/carta")({
  head: () => ({
    meta: [
      { title: "Uma carta para você — ForYou" },
      {
        name: "description",
        content: "Abra sua carta digital personalizada no ForYou.",
      },
    ],
  }),
  component: SharedLetterPage,
});

type ViewerState =
  | { status: "loading" }
  | { status: "ready"; letter: LetterState }
  | { status: "invalid"; message: string };

function SharedLetterPage() {
  const [state, setState] = useState<ViewerState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    async function readLetter() {
      try {
        const letter = parseSharedLetterHash(window.location.hash, window.location.href.length);
        await validateSharedPhotoDimensions(letter);
        if (active) setState({ status: "ready", letter });
      } catch (error) {
        if (active)
          setState({
            status: "invalid",
            message: error instanceof Error ? error.message : "Não foi possível ler esta carta.",
          });
      }
    }
    void readLetter();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
      {state.status === "loading" ? (
        <p className="py-16 text-center text-sm text-muted-foreground" role="status">
          Abrindo sua carta...
        </p>
      ) : state.status === "invalid" ? (
        <div className="rounded-3xl border border-border bg-card p-8 text-center shadow-soft sm:p-12">
          <span className="text-4xl" aria-hidden="true">
            💌
          </span>
          <h1 className="text-serif mt-5 text-3xl font-semibold">Não conseguimos abrir a carta</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {state.message} Peça à pessoa remetente para compartilhar novamente ou enviar o PDF.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex rounded-full border border-border bg-background px-5 py-2.5 text-sm font-medium hover:border-primary/50 hover:text-primary"
          >
            Ir para o ForYou
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">ForYou</p>
            <h1 className="text-serif mt-3 text-3xl font-semibold sm:text-4xl">
              Uma carta feita para você
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">Toque no envelope para abrir.</p>
          </div>
          <LetterPreview letter={state.letter} />
          <p className="mt-8 text-center text-xs text-muted-foreground">
            Esta carta está contida no próprio link. Qualquer pessoa com o link poderá abri-la.
          </p>
        </>
      )}
    </div>
  );
}

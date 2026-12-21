import { Link } from "@tanstack/react-router";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="border-t border-border/70 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 px-5 text-center">
        <Logo />
        <nav
          aria-label="Links do rodapé"
          className="flex flex-wrap justify-center gap-x-5 gap-y-3 text-sm text-muted-foreground"
        >
          <Link to="/" hash="como-funciona" className="transition-colors hover:text-primary">
            Sobre o ForYou
          </Link>
          <Link
            to="/criar"
            search={{ exemplo: undefined }}
            className="transition-colors hover:text-primary"
          >
            Criar uma carta
          </Link>
          <Link to="/" hash="exemplos" className="transition-colors hover:text-primary">
            Exemplos de cartas
          </Link>
          <Link to="/feedback" className="transition-colors hover:text-primary">
            Enviar feedback
          </Link>
          <Link to="/" hash="apoie" className="transition-colors hover:text-primary">
            Apoie a desenvolvedora
          </Link>
        </nav>
        <p className="text-hand text-xl text-muted-foreground">Feito para aproximar pessoas.</p>
        <p className="text-xs text-muted-foreground/70">
          © {new Date().getFullYear()} ForYou — demonstração visual.
        </p>
      </div>
    </footer>
  );
}

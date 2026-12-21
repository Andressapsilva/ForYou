import { Link } from "@tanstack/react-router";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-3.5 sm:flex sm:justify-between">
        <Logo />
        <nav className="flex shrink-0 items-center gap-2 sm:gap-4">
          <Link
            to="/"
            hash="como-funciona"
            className="hidden text-sm text-muted-foreground transition-colors hover:text-primary sm:inline"
          >
            Como funciona
          </Link>
          <Link
            to="/"
            hash="exemplos"
            className="hidden text-sm text-muted-foreground transition-colors hover:text-primary sm:inline"
          >
            Exemplos
          </Link>
          <ThemeToggle />
          <Link
            to="/criar"
            search={{ exemplo: undefined }}
            className="inline-flex items-center rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift"
          >
            Criar carta
          </Link>
        </nav>
      </div>
    </header>
  );
}

import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="border-t border-border/70 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-5 text-center">
        <Logo />
        <p className="text-hand text-xl text-muted-foreground">Feito para aproximar pessoas.</p>
        <p className="text-xs text-muted-foreground/70">
          © {new Date().getFullYear()} ForYou — demonstração visual.
        </p>
      </div>
    </footer>
  );
}

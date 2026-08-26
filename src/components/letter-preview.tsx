import { useEffect, useState } from "react";
import { Envelope } from "./envelope";
import { Particles } from "./particles";
import { LETTER_FONTS, LETTER_THEMES, type LetterState } from "@/lib/letter";
import { cn } from "@/lib/utils";

function Decor({ kind, accent }: { kind: string; accent: string }) {
  if (kind === "none") return null;
  const glyph = kind === "flowers" ? "❀" : kind === "stars" ? "✦" : "♥";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {[
        { top: "6%", left: "6%", size: 18, delay: "0s" },
        { top: "10%", right: "8%", size: 12, delay: "0.6s" },
        { bottom: "8%", left: "10%", size: 13, delay: "1.2s" },
        { bottom: "12%", right: "6%", size: 20, delay: "0.3s" },
      ].map((p, i) => (
        <span
          key={i}
          className="absolute animate-sparkle"
          style={{ ...p, fontSize: p.size, color: accent, opacity: 0.55, animationDelay: p.delay }}
        >
          {glyph}
        </span>
      ))}
    </div>
  );
}

export function LetterPreview({
  letter,
  className,
  defaultOpen = false,
}: {
  letter: LetterState;
  className?: string;
  defaultOpen?: boolean;
}) {
  const theme = LETTER_THEMES.find((t) => t.id === letter.themeId) ?? LETTER_THEMES[0]!;
  const font = LETTER_FONTS.find((f) => f.id === letter.fontId) ?? LETTER_FONTS[0]!;
  const [opened, setOpened] = useState(defaultOpen || letter.animation === "none");

  useEffect(() => {
    setOpened(defaultOpen || letter.animation === "none");
  }, [letter.animation, defaultOpen]);


  const animClass =
    letter.animation === "envelope"
      ? "animate-slide-up"
      : letter.animation === "none"
        ? ""
        : "animate-rise";

  return (
    <div className={cn("relative w-full", className)}>
      {!opened ? (
        <div className="flex flex-col items-center gap-5">
          <div className="w-full max-w-sm animate-float cursor-pointer" onClick={() => setOpened(true)}>
            <Envelope open={false} accent={letter.accent} to={letter.to} />
          </div>
          <button
            type="button"
            onClick={() => setOpened(true)}
            className="rounded-full border border-border bg-card px-5 py-2 text-sm font-medium shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:text-primary"
          >
            Toque para abrir 💌
          </button>
        </div>
      ) : (
        <div className="relative">
          <div
            key={`${letter.themeId}-${letter.animation}`}
            className={cn("relative overflow-hidden rounded-3xl border shadow-letter", animClass)}
            style={{
              background: theme.paper,
              color: theme.ink,
              borderColor: `color-mix(in oklab, ${letter.accent} 25%, transparent)`,
            }}
          >
            <Decor kind={theme.decor} accent={letter.accent} />
            {letter.animation !== "none" && letter.animation !== "soft" && letter.animation !== "envelope" && (
              <Particles animation={letter.animation} accent={letter.accent} />
            )}

            <div
              className={cn(
                "relative flex flex-col gap-5 p-7 sm:p-10",
                letter.align === "center" ? "items-center text-center" : "items-start text-left",
              )}
            >
              <div className="flex w-full flex-col gap-1" style={{ alignItems: letter.align === "center" ? "center" : "flex-start" }}>
                <span
                  className="text-[10px] tracking-[0.28em] uppercase"
                  style={{ color: letter.accent }}
                >
                  ForYou
                </span>
                <p className="text-serif text-2xl leading-tight sm:text-3xl">
                  Para: {letter.to || "alguém especial"} <span style={{ color: letter.accent }}>❤️</span>
                </p>
                <p className="text-xs opacity-70">De: {letter.from || "você"}</p>
              </div>

              <div
                className="h-px w-16"
                style={{ background: `color-mix(in oklab, ${letter.accent} 60%, transparent)` }}
              />

              <p
                className="w-full text-[17px] leading-relaxed whitespace-pre-wrap sm:text-lg"
                style={{ fontFamily: font.stack }}
              >
                {letter.message || "Comece a escrever algo especial..."}
              </p>

              {letter.photos.length > 0 && (
                <div className="flex w-full flex-wrap gap-4" style={{ justifyContent: letter.align === "center" ? "center" : "flex-start" }}>
                  {letter.photos.map((photo, i) => (
                    <figure
                      key={photo.id}
                      className="w-[132px] animate-rise rounded-[6px] bg-white p-2 pb-6 shadow-lift sm:w-[150px]"
                      style={{
                        transform: `rotate(${i % 2 === 0 ? -2.5 : 2.5}deg)`,
                        animationDelay: `${i * 90}ms`,
                      }}
                    >
                      <img
                        src={photo.src}
                        alt={photo.caption || "Foto da carta"}
                        className="aspect-square w-full rounded-[2px] object-cover"
                      />
                      <figcaption className="text-hand mt-1.5 text-center text-base text-[#3D3035]">
                        {photo.caption}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}

              <span className="text-hand text-2xl" style={{ color: letter.accent }}>
                — {letter.from || "você"}
              </span>
            </div>
          </div>

          {letter.animation !== "none" && (
            <button
              type="button"
              onClick={() => setOpened(false)}
              className="mx-auto mt-4 block text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
            >
              Fechar o envelope e ver a animação novamente
            </button>
          )}
        </div>
      )}
    </div>
  );
}

import { ACCENT_COLORS, LETTER_FONTS, LETTER_THEMES, type LetterState } from "@/lib/letter";
import { cn } from "@/lib/utils";

export function ThemeSelector({
  letter,
  update,
}: {
  letter: LetterState;
  update: (patch: Partial<LetterState>) => void;
}) {
  return (
    <div className="space-y-7">
      <section>
        <p className="mb-3 text-xs font-semibold tracking-wide uppercase text-muted-foreground">
          Tema
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {LETTER_THEMES.map((theme) => {
            const active = theme.id === letter.themeId;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => update({ themeId: theme.id, accent: theme.accent })}
                className={cn(
                  "group relative overflow-hidden rounded-2xl border p-2 text-left transition-all duration-300",
                  active
                    ? "border-primary shadow-lift -translate-y-0.5"
                    : "border-border hover:-translate-y-0.5 hover:border-primary/40",
                )}
              >
                <span
                  className="block h-14 w-full rounded-xl"
                  style={{ background: theme.paper }}
                />
                <span className="mt-2 flex items-center justify-between gap-1 px-1 pb-0.5">
                  <span className="truncate text-xs font-medium">{theme.name}</span>
                </span>
                {active && (
                  <span className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-primary text-[10px] text-primary-foreground">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <p className="mb-3 text-xs font-semibold tracking-wide uppercase text-muted-foreground">
          Cor de destaque
        </p>
        <div className="flex flex-wrap gap-2.5">
          {ACCENT_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`Cor ${color}`}
              onClick={() => update({ accent: color })}
              className={cn(
                "h-9 w-9 rounded-full border-2 transition-transform duration-300",
                letter.accent === color
                  ? "scale-110 border-foreground/40"
                  : "border-transparent hover:scale-105",
              )}
              style={{ background: color }}
            />
          ))}
        </div>
      </section>

      <section>
        <p className="mb-3 text-xs font-semibold tracking-wide uppercase text-muted-foreground">
          Fonte
        </p>
        <div className="grid grid-cols-3 gap-3">
          {LETTER_FONTS.map((font) => (
            <button
              key={font.id}
              type="button"
              onClick={() => update({ fontId: font.id })}
              className={cn(
                "rounded-2xl border px-2 py-3 transition-all duration-300",
                letter.fontId === font.id
                  ? "border-primary bg-blush/40"
                  : "border-border hover:border-primary/40",
              )}
            >
              <span className="block text-xl" style={{ fontFamily: font.stack }}>
                Aa
              </span>
              <span className="mt-1 block text-[11px] text-muted-foreground">{font.name}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <p className="mb-3 text-xs font-semibold tracking-wide uppercase text-muted-foreground">
          Alinhamento
        </p>
        <div className="inline-flex rounded-full border border-border bg-surface-2 p-1">
          {(["left", "center"] as const).map((align) => (
            <button
              key={align}
              type="button"
              onClick={() => update({ align })}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-medium transition-all",
                letter.align === align
                  ? "bg-card text-primary shadow-soft"
                  : "text-muted-foreground",
              )}
            >
              {align === "left" ? "À esquerda" : "Centralizado"}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

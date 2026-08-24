import { ANIMATIONS, type AnimationId } from "@/lib/letter";
import { cn } from "@/lib/utils";

export function AnimationSelector({
  value,
  onChange,
}: {
  value: AnimationId;
  onChange: (id: AnimationId) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {ANIMATIONS.map((anim) => {
        const active = anim.id === value;
        return (
          <button
            key={anim.id}
            type="button"
            onClick={() => onChange(anim.id)}
            className={cn(
              "card-lift flex items-start gap-3 rounded-2xl border p-4 text-left",
              active ? "border-primary bg-blush/35 shadow-soft" : "border-border bg-card",
            )}
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-base">
              {anim.emoji}
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold">{anim.name}</span>
                {anim.premium && (
                  <span className="shrink-0 rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    Premium ✨
                  </span>
                )}
              </span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{anim.description}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

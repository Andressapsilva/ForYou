import { cn } from "@/lib/utils";

export function StepIndicator({
  steps,
  current,
  onSelect,
}: {
  steps: { id: string; label: string }[];
  current: number;
  onSelect: (index: number) => void;
}) {
  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-1">
      {steps.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={step.id} className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => onSelect(i)}
              className={cn(
                "flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-300",
                active
                  ? "bg-primary text-primary-foreground shadow-soft"
                  : done
                    ? "text-primary hover:bg-blush/60"
                    : "text-muted-foreground hover:bg-surface-2",
              )}
            >
              <span
                className={cn(
                  "grid h-5 w-5 place-items-center rounded-full text-[10px]",
                  active ? "bg-primary-foreground/20" : done ? "bg-blush" : "bg-surface-2",
                )}
              >
                {done ? "✓" : i + 1}
              </span>
              {step.label}
            </button>
            {i < steps.length - 1 && <span className="mx-0.5 h-px w-3 bg-border" />}
          </div>
        );
      })}
    </div>
  );
}

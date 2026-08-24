import { cn } from "@/lib/utils";

export function Envelope({
  open,
  accent,
  to,
  className,
  onClick,
}: {
  open: boolean;
  accent: string;
  to: string;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      className={cn("relative aspect-[4/2.7] w-full select-none", className)}
      onClick={onClick}
      role={onClick ? "button" : undefined}
    >
      {/* body */}
      <div
        className="absolute inset-0 rounded-2xl border shadow-letter"
        style={{
          background: "linear-gradient(155deg, var(--paper) 0%, color-mix(in oklab, var(--blush) 55%, var(--paper)) 100%)",
          borderColor: "color-mix(in oklab, var(--border) 80%, transparent)",
        }}
      />
      {/* bottom fold */}
      <div
        className="absolute inset-x-0 bottom-0 top-[38%] rounded-b-2xl"
        style={{
          background: `linear-gradient(180deg, color-mix(in oklab, ${accent} 16%, var(--paper)) 0%, color-mix(in oklab, ${accent} 26%, var(--paper)) 100%)`,
          clipPath: "polygon(0 62%, 50% 0, 100% 62%, 100% 100%, 0 100%)",
        }}
      />
      {/* flap */}
      <div
        className="absolute inset-x-0 top-0 h-[62%] origin-top transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          transform: open ? "rotateX(180deg)" : "rotateX(0deg)",
          transformStyle: "preserve-3d",
          zIndex: open ? 0 : 30,
        }}
      >
        <div
          className="h-full w-full rounded-t-2xl"
          style={{
            background: `linear-gradient(180deg, color-mix(in oklab, ${accent} 30%, var(--paper)) 0%, color-mix(in oklab, ${accent} 14%, var(--paper)) 100%)`,
            clipPath: "polygon(0 0, 100% 0, 50% 100%)",
          }}
        />
      </div>
      {/* wax seal */}
      <div
        className="absolute left-1/2 top-[52%] z-40 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-[10px] font-semibold tracking-widest text-white transition-all duration-500"
        style={{
          background: `radial-gradient(circle at 30% 30%, color-mix(in oklab, ${accent} 70%, white), ${accent})`,
          opacity: open ? 0 : 1,
          transform: `translate(-50%, -50%) scale(${open ? 0.6 : 1})`,
        }}
      >
        FY
      </div>
      {!open && (
        <span className="absolute inset-x-0 bottom-3 z-40 text-center text-[11px] tracking-wide text-muted-foreground">
          para {to || "alguém especial"}
        </span>
      )}
    </div>
  );
}

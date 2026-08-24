import type { AnimationId } from "@/lib/letter";

const GLYPHS: Record<string, string[]> = {
  confetti: ["▪", "●", "▬", "✦"],
  hearts: ["❤", "♥", "💗"],
  stars: ["✦", "✧", "★", "·"],
};

export function Particles({ animation, accent }: { animation: AnimationId; accent: string }) {
  const glyphs = GLYPHS[animation];
  if (!glyphs) return null;

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 16 }).map((_, i) => (
        <span
          key={i}
          className="absolute animate-fall text-sm"
          style={{
            left: `${(i * 6.4 + 4) % 96}%`,
            top: "-6%",
            color: accent,
            opacity: 0.7,
            fontSize: `${9 + (i % 4) * 4}px`,
            animationDelay: `${(i % 8) * 0.42}s`,
            animationDuration: `${3 + (i % 5) * 0.5}s`,
          }}
        >
          {glyphs[i % glyphs.length]}
        </span>
      ))}
    </div>
  );
}

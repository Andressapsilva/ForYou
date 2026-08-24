import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn("group inline-flex items-center gap-2", className)}>
      <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary transition-transform duration-300 group-hover:-rotate-6">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="2.5" y="5" width="19" height="14" rx="3" />
          <path d="M3 7.5 12 14l9-6.5" />
        </svg>
      </span>
      <span className="text-serif text-xl leading-none font-semibold tracking-tight">
        For<span className="text-primary">You</span>
      </span>
    </Link>
  );
}

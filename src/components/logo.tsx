import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn("inline-flex shrink-0", className)} aria-label="ForYou — início">
      <img
        src="/branding/logo-horizontal-nav.png"
        alt="ForYou"
        width={720}
        height={200}
        className="h-auto w-[120px] rounded-lg sm:w-[180px]"
      />
    </Link>
  );
}

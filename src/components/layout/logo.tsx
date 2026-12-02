import Link from "next/link";
import { cn } from "@/lib/utils";

/** MEMEKH mark: a lime sticker with a laughing face + wordmark. Pure SVG, no image request. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("size-9", className)} aria-hidden>
      <rect x="3" y="3" width="42" height="42" rx="13" fill="#A8F04A" stroke="#171717" strokeWidth="3" />
      <path d="M13 20c1.5-3 5-3 6.5 0M28.5 20c1.5-3 5-3 6.5 0" stroke="#171717" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M12 27h24c0 7-5 12-12 12S12 34 12 27z" fill="#7655E8" stroke="#171717" strokeWidth="3" strokeLinejoin="round" />
      <path d="M19 33c2 2 8 2 10 0" stroke="#FF6B78" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2", className)} aria-label="MEMEKH">
      <LogoMark className="transition-transform group-hover:-rotate-6 group-hover:scale-110" />
      <span className="text-xl font-black tracking-tight sm:text-2xl">
        MEME<span className="rounded-md bg-purple px-1 text-white">KH</span>
      </span>
    </Link>
  );
}

import Link from "next/link";
import { WORDMARK } from "@/lib/brand";
import { cn } from "@/lib/utils";

/** The MEMEKH head: thick outline, round corners, laughing face (48×48 box). */
function Head() {
  return (
    <>
      <rect x="3" y="3" width="42" height="42" rx="13" fill="#A8F04A" stroke="#171717" strokeWidth="3" strokeLinejoin="round" />
      <path d="M13 20c1.5-3 5-3 6.5 0M28.5 20c1.5-3 5-3 6.5 0" stroke="#171717" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M12 27h24c0 7-5 12-12 12S12 34 12 27z" fill="#7655E8" stroke="#171717" strokeWidth="3" strokeLinejoin="round" />
      <path d="M19 33c2 2 8 2 10 0" stroke="#FF6B78" strokeWidth="3" strokeLinecap="round" fill="none" />
    </>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("size-9", className)} aria-hidden>
      <Head />
    </svg>
  );
}

/** "MEM" + the head + "KH". Letters use currentColor, so it follows light/dark theme. */
export function Wordmark({ className }: { className?: string }) {
  const w = WORDMARK;
  return (
    <svg viewBox={w.viewBox} role="img" aria-label="MEMEKH" className={cn("h-7 w-auto sm:h-8", className)}>
      <path d={w.dM} fill="currentColor" />
      <g transform={w.headTransform}>
        <g transform="scale(2.5714) translate(-24 -24)">
          <Head />
        </g>
      </g>
      <path d={w.dK} fill="currentColor" />
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center text-foreground", className)} aria-label="MEMEKH">
      <Wordmark className="transition-transform group-hover:scale-105" />
    </Link>
  );
}

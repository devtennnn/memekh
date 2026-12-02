import { cn } from "@/lib/utils";

/** Repeating lattice band inspired by Khmer ornamental (kbach) diamonds. Pure SVG, colour via `text-*`. */
export function KbachDivider({ className }: { className?: string }) {
  return (
    <svg aria-hidden role="presentation" className={cn("h-6 w-full text-ink", className)}>
      <defs>
        <pattern id="kbach-band" width="48" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 2 34 12 24 22 14 12Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M24 7 29 12 24 17 19 12Z" fill="currentColor" opacity=".35" />
          <circle cx="24" cy="12" r="2" fill="currentColor" />
          <path d="M0 12H11M37 12H48" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </pattern>
      </defs>
      <rect width="100%" height="24" fill="url(#kbach-band)" />
    </svg>
  );
}

/** Small lotus used next to section titles. */
export function Lotus({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-7 shrink-0", className)}>
      <path d="M16 4c3 4 4 8 0 14-4-6-3-10 0-14Z" fill="#A8F04A" stroke="#171717" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M5 11c5 0 9 3 11 7-5 1-9-1-11-7Z" fill="#FF6B78" stroke="#171717" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M27 11c-5 0-9 3-11 7 5 1 9-1 11-7Z" fill="#FF6B78" stroke="#171717" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M3 22c6-1 10 0 13 4-6 2-10 0-13-4ZM29 22c-6-1-10 0-13 4 6 2 10 0 13-4Z" fill="#7655E8" stroke="#171717" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

/** Scrolling brand ticker (decorative, hidden from assistive tech). */
export function Marquee({ items }: { items: string[] }) {
  const row = (
    <ul className="flex shrink-0 items-center gap-8 pr-8">
      {items.map((w, i) => (
        <li key={i} className="flex items-center gap-8 whitespace-nowrap text-lg font-black uppercase tracking-wide">
          {w}<span className="text-coral">✦</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div aria-hidden className="overflow-hidden rounded-2xl border-2 border-ink bg-charcoal py-3 text-cream shadow-pop-sm">
      <div className="marquee-track flex w-max">{row}{row}</div>
    </div>
  );
}

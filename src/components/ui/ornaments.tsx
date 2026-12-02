import { Kbach } from "@/components/ui/kbach";
import { KBACH_PATHS } from "@/lib/kbach-paths";
import { cn } from "@/lib/utils";

/** Repeating band of the real kbach motif. Colour via `text-*`. */
export function KbachDivider({ className }: { className?: string }) {
  return (
    <svg aria-hidden role="presentation" className={cn("h-8 w-full text-ink", className)}>
      <defs>
        <pattern id="kbach-band" width="44" height="32" patternUnits="userSpaceOnUse">
          <g transform="translate(6 0) scale(.21)" fill="currentColor" fillRule="evenodd"><path d={KBACH_PATHS.k03} /></g>
        </pattern>
      </defs>
      <rect width="100%" height="32" fill="url(#kbach-band)" />
    </svg>
  );
}

/** Scrolling brand ticker (decorative, hidden from assistive tech). */
export function Marquee({ items }: { items: string[] }) {
  const row = (
    <ul className="flex shrink-0 items-center gap-8 pr-8">
      {items.map((w, i) => (
        <li key={i} className="flex items-center gap-8 whitespace-nowrap text-lg font-black uppercase tracking-wide">
          {w}<Kbach variant="k59" className="size-6 text-coral" />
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

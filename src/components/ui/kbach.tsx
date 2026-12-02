import { KBACH_PATHS, type KbachVariant } from "@/lib/kbach-paths";
import { cn } from "@/lib/utils";

/** Khmer kbach motif (vector). Colour with `text-*`; scales without blur. */
export function Kbach({ variant = "k59", className }: { variant?: KbachVariant; className?: string }) {
  return (
    <svg viewBox="0 0 150 150" aria-hidden role="presentation" className={cn("size-8 shrink-0 text-purple", className)}>
      <path fill="currentColor" fillRule="evenodd" d={KBACH_PATHS[variant]} />
    </svg>
  );
}

import { cn } from "@/lib/utils";

export function Badge({
  className,
  tone = "soft",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: "soft" | "lime" | "purple" | "coral" | "ink" }) {
  const tones = {
    soft: "bg-soft text-foreground",
    lime: "bg-lime text-charcoal",
    purple: "bg-purple text-white",
    coral: "bg-coral text-charcoal",
    ink: "bg-charcoal text-cream",
  } as const;
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-bold", tones[tone], className)}
      {...props}
    />
  );
}

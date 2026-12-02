import Link from "next/link";
import { buttonVariants } from "./button";
import { cn } from "@/lib/utils";

export function EmptyState({
  emoji = "🫥",
  title,
  body,
  cta,
  className,
}: {
  emoji?: string;
  title: string;
  body?: string;
  cta?: { href: string; label: string };
  className?: string;
}) {
  return (
    <div className={cn("sticker mx-auto flex max-w-md flex-col items-center gap-3 p-8 text-center", className)}>
      <div className="text-5xl" aria-hidden>{emoji}</div>
      <h3 className="text-lg font-extrabold">{title}</h3>
      {body && <p className="text-muted">{body}</p>}
      {cta && (
        <Link href={cta.href} className={buttonVariants({ variant: "accent" })}>
          {cta.label}
        </Link>
      )}
    </div>
  );
}

"use client";
import { Search } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";

export function SearchForm({ className, defaultValue = "", large = false }: { className?: string; defaultValue?: string; large?: boolean }) {
  const { t } = useI18n();
  return (
    <form action="/search" role="search" className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <input
        name="q"
        type="search"
        defaultValue={defaultValue}
        maxLength={80}
        placeholder={t.nav.searchPlaceholder}
        aria-label={t.search.title}
        className={cn(
          "w-full rounded-2xl border-2 border-ink bg-card pl-10 pr-3 placeholder:text-muted/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30",
          large ? "h-13 text-base" : "h-10 text-sm",
        )}
      />
    </form>
  );
}

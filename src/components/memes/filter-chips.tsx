import Link from "next/link";
import { cn } from "@/lib/utils";

export function buildHref(base: string, params: Record<string, string | number | undefined | null>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "" ) q.set(k, String(v));
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}

export function Chips({ items }: { items: { href: string; label: string; active: boolean }[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((i) => (
        <Link
          key={i.href + i.label}
          href={i.href}
          aria-current={i.active ? "true" : undefined}
          className={cn(
            "rounded-full border-2 border-ink px-3.5 py-1.5 text-sm font-bold transition-colors",
            i.active ? "bg-lime text-charcoal shadow-pop-sm" : "bg-card hover:bg-soft",
          )}
        >
          {i.label}
        </Link>
      ))}
    </div>
  );
}

export function Pagination({ base, params, page, hasNext, prevLabel, nextLabel }: {
  base: string; params: Record<string, string | undefined>; page: number; hasNext: boolean; prevLabel: string; nextLabel: string;
}) {
  if (page <= 1 && !hasNext) return null;
  const btn = "rounded-xl border-2 border-ink bg-card px-4 py-2 text-sm font-bold shadow-pop-sm hover:bg-soft";
  return (
    <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pagination">
      {page > 1 && <Link className={btn} href={buildHref(base, { ...params, page: page - 1 === 1 ? undefined : page - 1 })} rel="prev">← {prevLabel}</Link>}
      <span className="text-sm font-bold text-muted">{page}</span>
      {hasNext && <Link className={btn} href={buildHref(base, { ...params, page: page + 1 })} rel="next">{nextLabel} →</Link>}
    </nav>
  );
}

export function PageHeader({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-6 space-y-2">
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{title}</h1>
      {sub && <p className="max-w-2xl text-muted sm:text-lg">{sub}</p>}
      {children}
    </header>
  );
}

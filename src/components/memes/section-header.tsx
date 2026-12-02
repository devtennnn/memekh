import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Kbach } from "@/components/ui/kbach";

export function SectionHeader({ title, sub, href, linkLabel }: { title: string; sub?: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 className="flex items-center gap-2.5 text-2xl font-black tracking-tight sm:text-3xl"><Kbach variant="k59" className="size-8" />{title}</h2>
        {sub && <p className="mt-1 text-sm text-muted sm:text-base">{sub}</p>}
      </div>
      {href && (
        <Link href={href} className="inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-ink bg-card px-3 py-1.5 text-sm font-bold shadow-pop-sm hover:bg-soft">
          {linkLabel} <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  );
}

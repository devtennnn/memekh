"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setLanguage } from "@/actions/lang";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";

export function LangSwitcher({ className }: { className?: string }) {
  const { lang, t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const pick = (l: "km" | "en") =>
    start(async () => {
      if (l === lang) return;
      await setLanguage(l);
      router.refresh();
    });
  return (
    <div
      role="group"
      aria-label={t.nav.language}
      className={cn("inline-flex overflow-hidden rounded-xl border-2 border-ink bg-card text-sm font-bold shadow-pop-sm", pending && "opacity-60", className)}
    >
      {(["km", "en"] as const).map((l) => (
        <button
          key={l}
          onClick={() => pick(l)}
          aria-pressed={lang === l}
          lang={l}
          className={cn("h-9 px-2.5 transition-colors", lang === l ? "bg-lime text-charcoal" : "hover:bg-soft")}
        >
          {l === "km" ? "ខ្មែរ" : "EN"}
        </button>
      ))}
    </div>
  );
}

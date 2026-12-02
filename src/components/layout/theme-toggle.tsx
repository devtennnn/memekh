"use client";
import { Moon, Sun } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";

export function ThemeToggle() {
  const { t } = useI18n();
  function toggle() {
    const root = document.documentElement;
    const dark = !root.classList.contains("dark");
    root.classList.toggle("dark", dark);
    try { localStorage.setItem("mk_theme", dark ? "dark" : "light"); } catch {}
  }
  return (
    <button
      onClick={toggle}
      aria-label={t.nav.theme}
      title={t.nav.theme}
      className="inline-flex size-10 items-center justify-center rounded-xl border-2 border-ink bg-card shadow-pop-sm transition hover:bg-soft active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
    >
      <Sun className="hidden size-5 dark:block" />
      <Moon className="size-5 dark:hidden" />
    </button>
  );
}

/** Runs before first paint to avoid a theme flash. Static string, no user input. */
export const themeInitScript = `try{var t=localStorage.getItem('mk_theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

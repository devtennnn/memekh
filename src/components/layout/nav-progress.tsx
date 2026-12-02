"use client";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Instant feedback on every internal link click: a top progress bar that stays until the URL actually changes.
 * (Derived state: the bar is "on" while the URL still equals the one we clicked away from.)
 */
export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const current = `${pathname}?${search}`;
  const [from, setFrom] = useState<string | null>(null);
  const active = from === current;

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // same page / hash only
      setFrom(`${location.pathname}?${location.search.replace(/^\?/, "")}`);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // never leave the bar stuck if a navigation fails
  useEffect(() => {
    if (!active) return;
    const id = setTimeout(() => setFrom(null), 12_000);
    return () => clearTimeout(id);
  }, [active]);

  if (!active) return null;
  return <div aria-hidden className="nav-progress fixed inset-x-0 top-0 z-[400] h-1 bg-purple" />;
}

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { fmt, type Dict, type Lang } from "@/lib/i18n/config";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function compactNumber(n: number, lang: Lang = "en"): string {
  return new Intl.NumberFormat(lang === "km" ? "km-KH" : "en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function formatDate(date: string | Date, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "km" ? "km-KH" : "en-GB", { dateStyle: "medium" }).format(new Date(date));
}

export function formatDateTime(date: string | Date, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "km" ? "km-KH" : "en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(date));
}

export function timeAgo(date: string | Date, t: Dict): string {
  const secs = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 1000));
  if (secs < 45) return t.common.justNow;
  const c = t.common;
  let part: string;
  if (secs < 3600) part = fmt(c.minutes, { n: Math.max(1, Math.round(secs / 60)) });
  else if (secs < 86400) part = fmt(c.hours, { n: Math.round(secs / 3600) });
  else part = fmt(c.days, { n: Math.round(secs / 86400) });
  return fmt(c.ago, { t: part });
}

/** Restrict a user-supplied redirect target to same-site relative paths. */
export function safeRedirectPath(next: string | null | undefined, fallback = "/"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}

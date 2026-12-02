import { en, type Dict } from "./en";
import { km } from "./km";

export const LANGS = ["km", "en"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "en";
export const LANG_COOKIE = "mk_lang";

export const dictionaries: Record<Lang, Dict> = { km, en };

export function isLang(v: unknown): v is Lang {
  return v === "km" || v === "en";
}

/** Replace {placeholders} in a translated string. */
export function fmt(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
}

export type { Dict };

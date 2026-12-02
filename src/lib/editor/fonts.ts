import type { FontKey, TextLayer } from "./types";

export const FONTS: Record<FontKey, { family: string; labelKey: FontKey }> = {
  inter: { family: `"Inter Variable", "Noto Sans Khmer Variable", sans-serif`, labelKey: "inter" },
  anton: { family: `"Anton", "Noto Sans Khmer Variable", "Inter Variable", sans-serif`, labelKey: "anton" },
  khmer: { family: `"Noto Sans Khmer Variable", "Inter Variable", sans-serif`, labelKey: "khmer" },
  bayon: { family: `"Bayon", "Anton", "Noto Sans Khmer Variable", sans-serif`, labelKey: "bayon" },
  moul: { family: `"Moul", "Noto Sans Khmer Variable", "Inter Variable", sans-serif`, labelKey: "moul" },
  koulen: { family: `"Koulen", "Anton", "Noto Sans Khmer Variable", sans-serif`, labelKey: "koulen" },
};

export const fontCss = (l: Pick<TextLayer, "font" | "bold" | "italic">, px: number) =>
  `${l.italic ? "italic " : ""}${l.bold ? 700 : 400} ${px}px ${FONTS[l.font].family}`;

/** Khmer + Latin sample so the browser downloads BOTH unicode-range subsets before we draw. */
const SAMPLE = "AaBb កខគឃ ក្នុង ស្រ្តី 0123";

/**
 * Canvas does not wait for web fonts. We explicitly load every family a layer uses
 * (with its own text, so the right unicode-range file is fetched) before drawing/exporting.
 */
export async function ensureFonts(layers: Pick<TextLayer, "font" | "bold" | "italic" | "text">[]): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  const jobs: Promise<unknown>[] = [];
  const seen = new Set<string>();
  for (const l of layers) {
    for (const text of [l.text, SAMPLE]) {
      const key = `${l.font}|${l.bold}|${l.italic}|${text}`;
      if (seen.has(key)) continue;
      seen.add(key);
      jobs.push(document.fonts.load(fontCss(l, 48), text || SAMPLE).catch(() => []));
    }
  }
  await Promise.all(jobs);
  await document.fonts.ready;
}

/** Adds the (bold Inter) font used by the watermark to the list that must be loaded before drawing. */
export function wmFonts<T extends Pick<TextLayer, "font" | "bold" | "italic" | "text">>(layers: T[], watermark: boolean) {
  return watermark ? [...layers, { font: "inter" as const, bold: true, italic: false, text: "MEMEKH" }] : layers;
}

/** Pure text-wrapping helpers (no DOM) so they can be unit-tested with Khmer strings. */
export type Measure = (s: string) => number;

type SegmenterCtor = new (locale: string, opts: { granularity: "grapheme" | "word" }) => { segment(s: string): Iterable<{ segment: string }> };
const getSegmenter = (): SegmenterCtor | null => (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter ?? null;

/** User-perceived characters. Keeps Khmer coeng/vowel sequences intact. */
export function graphemes(text: string): string[] {
  const Seg = getSegmenter();
  if (!Seg) return Array.from(text);
  return Array.from(new Seg("km", { granularity: "grapheme" }).segment(text), (s) => s.segment);
}

/**
 * Break text into wrap candidates. Khmer is written without spaces, so we ask the
 * browser's ICU dictionary (Intl.Segmenter 'word') where words end; plain spaces still work for English.
 */
export function tokenize(text: string): string[] {
  const Seg = getSegmenter();
  if (!Seg) return text.split(/(\s+)/).filter(Boolean);
  const out: string[] = [];
  for (const s of new Seg("km", { granularity: "word" }).segment(text)) out.push(s.segment);
  return out;
}

export function wrapLines(text: string, maxWidth: number, measure: Measure, tok: (s: string) => string[] = tokenize): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    if (paragraph.trim() === "") { lines.push(""); continue; }
    let line = "";
    const push = () => { lines.push(line.trimEnd()); line = ""; };
    for (const token of tok(paragraph)) {
      if (line === "" && /^\s+$/.test(token)) continue;
      const candidate = line + token;
      if (measure(candidate.trimEnd()) <= maxWidth) { line = candidate; continue; }
      if (line !== "") push();
      if (measure(token.trim()) <= maxWidth) { line = token.replace(/^\s+/, ""); continue; }
      // a single token wider than the box: hard-break between grapheme clusters
      for (const g of graphemes(token)) {
        if (line !== "" && measure(line + g) > maxWidth) push();
        line += g;
      }
    }
    if (line !== "") push();
  }
  return lines.length ? lines : [""];
}

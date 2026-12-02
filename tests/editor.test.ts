import { describe, expect, it } from "vitest";
import { fitWithin, sniffImageType } from "@/lib/editor/image";
import { graphemes, tokenize, wrapLines } from "@/lib/editor/text-layout";
import { makeLayer } from "@/lib/editor/types";

const mono = (s: string) => graphemes(s).length * 10; // every grapheme = 10px

describe("text wrapping", () => {
  it("wraps English on spaces and keeps explicit newlines", () => {
    expect(wrapLines("hello big world", 100, mono)).toEqual(["hello big", "world"]);
    expect(wrapLines("a\n\nb", 100, mono)).toEqual(["a", "", "b"]);
  });
  it("hard-breaks a token that is wider than the box", () => {
    const lines = wrapLines("abcdefghijkl", 50, mono);
    expect(lines.every((l) => mono(l) <= 50)).toBe(true);
    expect(lines.join("")).toBe("abcdefghijkl");
  });
  it("never splits a Khmer grapheme cluster (coeng / vowels / signs)", () => {
    const km = "ខ្ញុំស្រលាញ់ប្រទេសកម្ពុជាណាស់ ស្រ្តីក្នុងសង្គម";
    const lines = wrapLines(km, 60, mono);
    expect(lines.join("").replace(/\s/g, "")).toBe(km.replace(/\s/g, ""));
    // a line may not start with a dependent sign: coeng (U+17D2), vowels U+17B6–17C5, signs U+17C6–17D1
    for (const l of lines) expect(l.codePointAt(0)! >= 0x17b6 && l.codePointAt(0)! <= 0x17d3).toBe(false);
    expect(lines.length).toBeGreaterThan(1);
  });
  it("uses word segmentation for unspaced Khmer when available", () => {
    expect(tokenize("សួស្តីពិភពលោក").length).toBeGreaterThan(1);
  });
  it("returns one empty line for empty input", () => expect(wrapLines("", 100, mono)).toEqual([""]));
});

describe("image validation", () => {
  it("detects real signatures and rejects others (incl. SVG/HTML/EXE)", () => {
    expect(sniffImageType(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]))).toBe("png");
    expect(sniffImageType(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe("jpeg");
    expect(sniffImageType(new TextEncoder().encode("GIF89a......."))).toBe("gif");
    expect(sniffImageType(new TextEncoder().encode("RIFF\0\0\0\0WEBP"))).toBe("webp");
    expect(sniffImageType(new TextEncoder().encode("<svg xmlns=...><script>"))).toBeNull();
    expect(sniffImageType(new TextEncoder().encode("MZ\x90\x00 executable "))).toBeNull();
  });
  it("downscales large images preserving aspect ratio", () => {
    expect(fitWithin(4000, 2000)).toEqual({ width: 1600, height: 800, scaled: true });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600, scaled: false });
  });
});

describe("layers", () => {
  it("creates unique ids", () => expect(makeLayer().id).not.toBe(makeLayer().id));
});

import { historyReducer, initialHistory } from "@/lib/editor/history";

describe("undo/redo history", () => {
  const run = (...actions: Parameters<typeof historyReducer<string>>[1][]) =>
    actions.reduce((s, a) => historyReducer(s, a), initialHistory("a"));
  it("undoes and redoes commits", () => {
    let s = run({ type: "commit", next: "b", now: 0 }, { type: "commit", next: "c", now: 10_000 });
    expect(s.present).toBe("c");
    s = historyReducer(s, { type: "undo" }); expect(s.present).toBe("b");
    s = historyReducer(s, { type: "undo" }); expect(s.present).toBe("a");
    s = historyReducer(s, { type: "undo" }); expect(s.present).toBe("a"); // no-op at the start
    s = historyReducer(s, { type: "redo" }); expect(s.present).toBe("b");
  });
  it("coalesces rapid same-key edits (typing) into one step", () => {
    const s = run({ type: "commit", next: "ab", key: "t", now: 0 }, { type: "commit", next: "abc", key: "t", now: 200 }, { type: "commit", next: "abcd", key: "t", now: 400 });
    expect(s.past).toEqual(["a"]);
    expect(historyReducer(s, { type: "undo" }).present).toBe("a");
  });
  it("makes a whole drag a single undo step", () => {
    const s = run({ type: "begin" }, { type: "live", next: "m1" }, { type: "live", next: "m2" });
    expect(s.present).toBe("m2");
    expect(historyReducer(s, { type: "undo" }).present).toBe("a");
  });
  it("clears redo after a new commit", () => {
    let s = run({ type: "commit", next: "b", now: 0 }, { type: "undo" });
    s = historyReducer(s, { type: "commit", next: "x", now: 5000 });
    expect(s.future).toEqual([]);
  });
});

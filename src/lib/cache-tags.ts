import { updateTag } from "next/cache";

/** Immediately expire shared caches after a write (Server Actions only). */
export function bust(...tags: ("memes" | "catalog" | "settings")[]) {
  for (const t of tags) updateTag(t);
}

"use client";
import { useEffect } from "react";
import { trackView } from "@/actions/community";

export function ViewTracker({ memeId }: { memeId: string }) {
  useEffect(() => { void trackView(memeId); }, [memeId]);
  return null;
}

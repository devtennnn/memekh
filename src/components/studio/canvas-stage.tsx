"use client";
import { useEffect, useRef } from "react";
import { ensureFonts, wmFonts } from "@/lib/editor/fonts";
import { renderMeme } from "@/lib/editor/render";
import type { EditorImage, HitBox, TextLayer } from "@/lib/editor/types";

interface Props {
  image: EditorImage;
  layers: TextLayer[];
  selectedId: string | null;
  zoom: number;
  watermark: boolean;
  label: string;
  onSelect: (id: string | null) => void;
  onDragStart: () => void;
  onDrag: (id: string, x: number, y: number) => void;
  onNudge: (dx: number, dy: number) => void;
  onDeleteSelected: () => void;
}

/** Live preview canvas. Draw → hit-boxes → pointer drag. Layers are in 0..1 fractions so dragging is resolution independent. */
export function CanvasStage({ image, layers, selectedId, zoom, watermark, label, onSelect, onDragStart, onDrag, onNudge, onDeleteSelected }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxes = useRef<HitBox[]>([]);
  const drag = useRef<{ id: string; cx: number; cy: number; ox: number; oy: number; moved: boolean } | null>(null);

  const fontSig = layers.map((l) => `${l.font}${l.bold}${l.italic}${l.text}`).join("|");

  // draw now, then redraw once the fonts the layers need have actually loaded
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const draw = () => { boxes.current = renderMeme(c, image, layers, { selectedId, watermark }); };
    draw();
    let alive = true;
    ensureFonts(wmFonts(layers, watermark)).then(() => alive && draw());
    return () => { alive = false; };
  }, [image, layers, selectedId, fontSig, watermark]);

  function toCanvas(e: React.PointerEvent) {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return { px: ((e.clientX - r.left) / r.width) * c.width, py: ((e.clientY - r.top) / r.height) * c.height, r };
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const { px, py } = toCanvas(e);
    const pad = image.width * 0.015;
    const hit = [...boxes.current].reverse().find((b) => px >= b.x - pad && px <= b.x + b.w + pad && py >= b.y - pad && py <= b.y + b.h + pad);
    if (!hit) { onSelect(null); return; }
    onSelect(hit.id);
    const layer = layers.find((l) => l.id === hit.id)!;
    drag.current = { id: hit.id, cx: e.clientX, cy: e.clientY, ox: layer.x, oy: layer.y, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus({ preventScroll: true });
  }
  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const d = drag.current;
    if (!d) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, d.ox + (e.clientX - d.cx) / r.width));
    const y = Math.min(1, Math.max(0, d.oy + (e.clientY - d.cy) / r.height));
    if (!d.moved) { if (Math.hypot(e.clientX - d.cx, e.clientY - d.cy) < 3) return; d.moved = true; onDragStart(); }
    onDrag(d.id, x, y);
  }
  function endDrag(e: React.PointerEvent<HTMLCanvasElement>) {
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function onKeyDown(e: React.KeyboardEvent) {
    if (!selectedId) return;
    const step = e.shiftKey ? 0.02 : 0.005;
    const map: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (map[e.key]) { e.preventDefault(); onNudge(...map[e.key]); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); onDeleteSelected(); }
    else if (e.key === "Escape") onSelect(null);
  }

  return (
    <div className="max-h-[75vh] overflow-auto rounded-2xl border-2 border-ink bg-[repeating-conic-gradient(var(--soft)_0%_25%,var(--card)_0%_50%)] bg-[length:20px_20px] p-0 lg:max-h-[80vh]">
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="img"
        aria-label={label}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
        className="mx-auto block h-auto max-w-none cursor-grab touch-none select-none active:cursor-grabbing"
        style={{ width: `${zoom * 100}%` }}
      />
    </div>
  );
}

import { fontCss } from "./fonts";
import { wrapLines } from "./text-layout";
import type { EditorImage, HitBox, TextLayer } from "./types";

const LINE_HEIGHT = 1.28;

interface Laid { layer: TextLayer; lines: string[]; px: number; boxW: number; lineH: number; totalH: number; left: number; top: number }

function layout(ctx: CanvasRenderingContext2D, W: number, H: number, layer: TextLayer): Laid {
  const px = Math.max(8, layer.fontSize * W);
  ctx.font = fontCss(layer, px);
  const boxW = Math.max(px, layer.width * W);
  const raw = layer.uppercase ? layer.text.toUpperCase() : layer.text;
  const lines = wrapLines(raw, boxW, (s) => ctx.measureText(s).width);
  const lineH = px * LINE_HEIGHT;
  const totalH = lines.length * lineH;
  return { layer, lines, px, boxW, lineH, totalH, left: layer.x * W - boxW / 2, top: layer.y * H - totalH / 2 };
}

/** Small "MEMEKH" brand pill, bottom-right. Scales with the image; never part of the hit boxes. */
function drawWatermark(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const px = Math.max(13, W * 0.026);
  ctx.save();
  ctx.font = `800 ${px}px "Inter Variable", system-ui, sans-serif`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const a = "MEME", b = "KH";
  const wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
  const padX = px * 0.65, h = px * 1.65, w = wa + wb + padX * 2;
  const m = Math.max(6, W * 0.018);
  const x = W - w - m, y = H - h - m;
  ctx.globalAlpha = 0.95;
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, h / 2); else ctx.rect(x, y, w, h);
  ctx.fillStyle = "#A8F04A"; ctx.fill();
  ctx.lineWidth = Math.max(1.5, px * 0.11); ctx.strokeStyle = "#171717"; ctx.stroke();
  ctx.fillStyle = "#171717"; ctx.fillText(a, x + padX, y + h / 2 + px * 0.04);
  ctx.fillStyle = "#7655E8"; ctx.fillText(b, x + padX + wa, y + h / 2 + px * 0.04);
  ctx.restore();
}

/**
 * Draws image + text layers. Returns hit boxes (in canvas pixels) for drag-selection.
 * `selectedId` draws an editor-only selection frame: never pass it when exporting.
 */
export function renderMeme(
  canvas: HTMLCanvasElement,
  image: EditorImage,
  layers: TextLayer[],
  opts: { selectedId?: string | null; scale?: number; watermark?: boolean } = {},
): HitBox[] {
  const scale = opts.scale ?? 1;
  const W = Math.max(1, Math.round(image.width * scale));
  const H = Math.max(1, Math.round(image.height * scale));
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image.source, 0, 0, W, H);

  const boxes: HitBox[] = [];
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.miterLimit = 2;

  for (const layer of layers) {
    if (!layer.text.trim()) continue;
    const L = layout(ctx, W, H, layer);
    ctx.font = fontCss(layer, L.px);
    ctx.fillStyle = layer.color;
    ctx.strokeStyle = layer.strokeColor;
    ctx.lineWidth = Math.max(0, layer.strokeWidth * L.px * 2); // stroke is centred; ×2 keeps the visible outline = strokeWidth
    ctx.textAlign = layer.align;
    const ax = layer.align === "left" ? L.left : layer.align === "right" ? L.left + L.boxW : L.left + L.boxW / 2;
    let maxLine = 0;
    L.lines.forEach((line, i) => {
      const y = L.top + L.lineH * i + L.lineH / 2;
      if (ctx.lineWidth > 0) ctx.strokeText(line, ax, y);
      ctx.fillText(line, ax, y);
      maxLine = Math.max(maxLine, ctx.measureText(line).width);
    });
    const w = Math.max(maxLine, L.px);
    const x = layer.align === "left" ? L.left : layer.align === "right" ? L.left + L.boxW - w : L.left + (L.boxW - w) / 2;
    boxes.push({ id: layer.id, x: x - L.px * 0.15, y: L.top, w: w + L.px * 0.3, h: L.totalH });
  }

  if (opts.watermark) drawWatermark(ctx, W, H);

  if (opts.selectedId) {
    const b = boxes.find((h) => h.id === opts.selectedId);
    if (b) {
      const lw = Math.max(2, W / 380);
      ctx.save();
      ctx.lineWidth = lw;
      ctx.setLineDash([lw * 4, lw * 3]);
      ctx.strokeStyle = "#7655E8";
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.setLineDash([]);
      ctx.fillStyle = "#A8F04A";
      ctx.strokeStyle = "#171717";
      for (const [cx, cy] of [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]]) {
        ctx.beginPath(); ctx.arc(cx, cy, lw * 2.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
  }
  return boxes;
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = "image/png", quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), type, quality),
  );
}

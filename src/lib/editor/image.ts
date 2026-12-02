import { MAX_EDGE, MAX_PIXELS, MAX_UPLOAD_BYTES, type EditorImage } from "./types";

export type ImageError = "too_large" | "invalid" | "failed";
export class ImageLoadError extends Error {
  constructor(public code: ImageError) { super(code); }
}

/** Check the real file signature: file.type / extension can be spoofed. SVG is deliberately NOT accepted for uploads. */
export function sniffImageType(bytes: Uint8Array): "png" | "jpeg" | "gif" | "webp" | null {
  const eq = (o: number, sig: number[]) => sig.every((b, i) => bytes[o + i] === b);
  if (eq(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (eq(0, [0xff, 0xd8, 0xff])) return "jpeg";
  if (eq(0, [0x47, 0x49, 0x46, 0x38])) return "gif";
  if (eq(0, [0x52, 0x49, 0x46, 0x46]) && eq(8, [0x57, 0x45, 0x42, 0x50])) return "webp";
  return null;
}

export function fitWithin(w: number, h: number, max = MAX_EDGE) {
  const s = Math.min(1, max / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)), scaled: s < 1 };
}

function downscale(src: CanvasImageSource, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new ImageLoadError("failed");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, w, h);
  return c;
}

/** User upload → validated, EXIF-oriented, downscaled working image. Everything stays in the browser. */
export async function loadImageFromFile(file: File): Promise<EditorImage> {
  if (file.size > MAX_UPLOAD_BYTES) throw new ImageLoadError("too_large");
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (!sniffImageType(head)) throw new ImageLoadError("invalid");
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ImageLoadError("failed");
  }
  if (bmp.width * bmp.height > MAX_PIXELS) { bmp.close(); throw new ImageLoadError("too_large"); }
  const { width, height, scaled } = fitWithin(bmp.width, bmp.height);
  const name = file.name.replace(/\.[^.]+$/, "").slice(0, 40) || "meme";
  if (!scaled) return { source: bmp, width, height, name };
  const canvas = downscale(bmp, width, height);
  bmp.close();
  return { source: canvas, width, height, name };
}

/** Built-in / admin templates (same-origin SVG/PNG or CORS-enabled storage URLs). */
export function loadImageFromUrl(url: string, name = "template"): Promise<EditorImage> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // keeps the canvas un-tainted so PNG export works
    img.decoding = "async";
    img.onload = () => {
      const nw = img.naturalWidth || 1000; // SVGs without intrinsic size
      const nh = img.naturalHeight || 1000;
      const { width, height, scaled } = fitWithin(nw, nh);
      resolve({ source: scaled || !img.naturalWidth ? downscale(img, width, height) : img, width, height, name });
    };
    img.onerror = () => reject(new ImageLoadError("failed"));
    img.src = url;
  });
}

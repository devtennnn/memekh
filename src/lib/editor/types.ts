export type FontKey = "inter" | "anton" | "khmer" | "bayon" | "moul" | "koulen";
export type Align = "left" | "center" | "right";

/** All geometry is stored as fractions of the image so layers survive any export resolution. */
export interface TextLayer {
  id: string;
  text: string;
  /** centre of the text box, 0..1 of image width / height */
  x: number;
  y: number;
  /** width of the wrapping box, 0.1..1 of image width */
  width: number;
  /** font size as a fraction of image width (0.02..0.25) */
  fontSize: number;
  font: FontKey;
  color: string;
  strokeColor: string;
  /** outline thickness as a fraction of the font size (0..0.3) */
  strokeWidth: number;
  align: Align;
  bold: boolean;
  italic: boolean;
  uppercase: boolean;
}

export interface EditorImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  /** label for file names */
  name: string;
}

export interface HitBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export const MAX_EDGE = 1600; // longest side of the working canvas (keeps phones fast and memory safe)
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_PIXELS = 50_000_000;

let counter = 0;
export const newId = () => `l${Date.now().toString(36)}${(counter++).toString(36)}`;

export function makeLayer(partial: Partial<TextLayer> = {}): TextLayer {
  return {
    id: newId(),
    text: "",
    x: 0.5,
    y: 0.5,
    width: 0.9,
    fontSize: 0.09,
    font: "anton",
    color: "#ffffff",
    strokeColor: "#000000",
    strokeWidth: 0.12,
    align: "center",
    bold: false,
    italic: false,
    uppercase: false,
    ...partial,
  };
}

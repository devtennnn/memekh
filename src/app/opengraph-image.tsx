import { ImageResponse } from "next/og";
import { BRAND, WORDMARK } from "@/lib/brand";

export const alt = "MEMEKH: Your Mood. Your Meme. Your Community.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const w = WORDMARK;
const head = `<g transform="${w.headTransform}"><g transform="scale(2.5714) translate(-24 -24)"><rect x="3" y="3" width="42" height="42" rx="13" fill="${BRAND.lime}" stroke="${BRAND.ink}" stroke-width="3"/><path d="M13 20c1.5-3 5-3 6.5 0M28.5 20c1.5-3 5-3 6.5 0" stroke="${BRAND.ink}" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M12 27h24c0 7-5 12-12 12S12 34 12 27z" fill="${BRAND.purple}" stroke="${BRAND.ink}" stroke-width="3" stroke-linejoin="round"/><path d="M19 33c2 2 8 2 10 0" stroke="${BRAND.coral}" stroke-width="3" stroke-linecap="round" fill="none"/></g></g>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${w.viewBox}" width="${w.width * 1.1}" height="${w.height * 1.1}"><path d="${w.dM}" fill="${BRAND.ink}"/>${head}<path d="${w.dK}" fill="${BRAND.ink}"/></svg>`;
const dataUri = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: BRAND.cream, position: "relative" }}>
        <div style={{ position: "absolute", top: -190, left: -150, width: 400, height: 400, borderRadius: 999, background: BRAND.lime, border: "8px solid #171717" }} />
        <div style={{ position: "absolute", bottom: -230, right: -170, width: 440, height: 440, borderRadius: 999, background: BRAND.purple, border: "8px solid #171717" }} />
        <img src={dataUri} width={Math.round(w.width * 1.1)} height={Math.round(w.height * 1.1)} alt="MEMEKH" />
        <div style={{ marginTop: 30, fontSize: 44, fontWeight: 700, color: BRAND.ink, display: "flex" }}>Your Mood. Your Meme. Your Community.</div>
        <div style={{ marginTop: 18, fontSize: 30, color: BRAND.coral, fontWeight: 700, display: "flex" }}>Khmer + English meme studio</div>
      </div>
    ),
    size,
  );
}

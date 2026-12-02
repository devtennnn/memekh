import { ImageResponse } from "next/og";

export const alt = "MEMEKH: Your Mood. Your Meme. Your Community.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#FFF8E9", position: "relative" }}>
        <div style={{ position: "absolute", top: -120, left: -80, width: 420, height: 420, borderRadius: 999, background: "#A8F04A", border: "8px solid #171717" }} />
        <div style={{ position: "absolute", bottom: -140, right: -60, width: 480, height: 480, borderRadius: 999, background: "#7655E8", border: "8px solid #171717" }} />
        <div style={{ display: "flex", alignItems: "center", fontSize: 150, fontWeight: 900, color: "#171717", letterSpacing: -4 }}>
          MEME
          <span style={{ background: "#7655E8", color: "#fff", padding: "0 20px", marginLeft: 10, borderRadius: 24, border: "8px solid #171717" }}>KH</span>
        </div>
        <div style={{ marginTop: 28, fontSize: 44, fontWeight: 700, color: "#171717", display: "flex" }}>Your Mood. Your Meme. Your Community.</div>
        <div style={{ marginTop: 18, fontSize: 30, color: "#FF6B78", fontWeight: 700, display: "flex" }}>Khmer + English meme studio</div>
      </div>
    ),
    size,
  );
}

// Generates ORIGINAL starter meme templates (no third-party artwork). Run: node scripts/generate-templates.mjs
import { writeFileSync, mkdirSync } from "node:fs";
const out = "public/templates";
mkdirSync(out, { recursive: true });
const svg = (w, h, body, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bg}"/>${body}</svg>\n`;
const face = (cx, cy, r, fill = "#FFD84A") =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="#171717" stroke-width="${r / 22}"/>`;
const eye = (cx, cy, r, look = 0) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#171717" stroke-width="${r / 6}"/><circle cx="${cx + look}" cy="${cy}" r="${r / 2.4}" fill="#171717"/>`;

const files = {
  "surprised-face": svg(800, 800,
    face(400, 400, 300) + eye(300, 340, 62) + eye(500, 340, 62) +
    `<ellipse cx="400" cy="560" rx="60" ry="80" fill="#171717"/><path d="M230 250 Q300 200 360 250M440 250 Q500 200 570 250" stroke="#171717" stroke-width="16" fill="none" stroke-linecap="round"/>`,
    "#7655E8"),
  "yes-no": svg(800, 800,
    `<rect width="800" height="400" fill="#FF6B78"/><rect y="400" width="800" height="400" fill="#A8F04A"/>` +
    face(200, 200, 120) + eye(160, 180, 26, -6) + eye(240, 180, 26, -6) + `<path d="M140 270 Q200 230 260 270" stroke="#171717" stroke-width="12" fill="none" stroke-linecap="round"/>` +
    `<path d="M120 80 L280 60" stroke="#171717" stroke-width="12" stroke-linecap="round"/>` +
    face(200, 600, 120) + eye(160, 580, 26, 6) + eye(240, 580, 26, 6) + `<path d="M140 650 Q200 710 260 650" stroke="#171717" stroke-width="12" fill="none" stroke-linecap="round"/>` +
    `<line x1="400" y1="400" x2="800" y2="400" stroke="#171717" stroke-width="8"/>`,
    "#fff"),
  "sleepy-cat": svg(800, 800,
    `<polygon points="170,280 230,90 340,200" fill="#FFB96B" stroke="#171717" stroke-width="12"/><polygon points="630,280 570,90 460,200" fill="#FFB96B" stroke="#171717" stroke-width="12"/>` +
    face(400, 440, 290, "#FFB96B") +
    `<path d="M250 420 Q300 460 350 420M450 420 Q500 460 550 420" stroke="#171717" stroke-width="16" fill="none" stroke-linecap="round"/>` +
    `<polygon points="385,500 415,500 400,525" fill="#FF6B78"/><path d="M400 525 Q380 560 350 545M400 525 Q420 560 450 545" stroke="#171717" stroke-width="10" fill="none" stroke-linecap="round"/>` +
    `<text x="600" y="190" font-family="sans-serif" font-size="70" font-weight="700" fill="#fff">z</text><text x="650" y="130" font-family="sans-serif" font-size="90" font-weight="700" fill="#fff">Z</text>`,
    "#3B2A8F"),
  "brain-levels": svg(800, 1000,
    [0, 1, 2, 3].map((i) => {
      const y = i * 250;
      const cols = ["#E5E5E5", "#FFE7A0", "#A8F04A", "#7655E8"];
      return `<rect y="${y}" width="800" height="250" fill="${["#fafafa", "#fff3d1", "#eaffc8", "#e2dcff"][i]}"/><line x1="0" y1="${y}" x2="800" y2="${y}" stroke="#171717" stroke-width="6"/>` +
        `<ellipse cx="200" cy="${y + 125}" rx="${60 + i * 22}" ry="${50 + i * 18}" fill="${cols[i]}" stroke="#171717" stroke-width="8"/>` +
        Array.from({ length: i * 3 }, (_, k) => `<line x1="200" y1="${y + 125}" x2="${200 + Math.cos(k * 0.9) * (110 + i * 30)}" y2="${y + 125 + Math.sin(k * 0.9) * (95 + i * 24)}" stroke="${cols[i]}" stroke-width="8" stroke-linecap="round"/>`).join("");
    }).join(""), "#fff"),
  "sweaty": svg(800, 800,
    face(400, 420, 300, "#FFE08A") + eye(300, 360, 48, 20) + eye(500, 360, 48, 20) +
    `<path d="M250 580 Q330 540 400 580 Q470 620 550 580" stroke="#171717" stroke-width="16" fill="none" stroke-linecap="round"/>` +
    `<path d="M640 200 Q670 260 640 280 Q610 260 640 200Z" fill="#5BC8FF" stroke="#171717" stroke-width="6"/><path d="M150 250 Q180 310 150 330 Q120 310 150 250Z" fill="#5BC8FF" stroke="#171717" stroke-width="6"/><path d="M700 340 Q725 390 700 408 Q675 390 700 340Z" fill="#5BC8FF" stroke="#171717" stroke-width="6"/>`,
    "#FF6B78"),
  "angry-chili": svg(800, 800,
    `<path d="M260 240 Q420 120 560 230 Q690 330 640 560 Q590 740 400 740 Q300 740 260 640 Q210 480 260 240Z" fill="#E8283A" stroke="#171717" stroke-width="14"/>` +
    `<path d="M300 210 Q330 120 420 100 Q400 160 440 200" fill="#2E9B3E" stroke="#171717" stroke-width="12"/>` +
    eye(380, 400, 40, 8) + eye(520, 410, 40, 8) +
    `<path d="M330 330 L430 370M580 345 L490 375" stroke="#171717" stroke-width="16" stroke-linecap="round"/>` +
    `<path d="M380 560 Q450 520 520 560" stroke="#171717" stroke-width="14" fill="none" stroke-linecap="round"/>` +
    `<path d="M600 170 Q640 120 620 70M660 230 Q720 190 710 130" stroke="#FFB400" stroke-width="14" fill="none" stroke-linecap="round"/>`,
    "#FFF8E9"),
  "tuktuk": svg(1000, 700,
    `<rect y="470" width="1000" height="230" fill="#555"/><rect y="560" width="1000" height="10" fill="#FFD84A"/>` +
    `<circle cx="860" cy="120" r="70" fill="#FFD84A"/>` +
    `<path d="M300 200 L700 200 L740 300 L260 300Z" fill="#7655E8" stroke="#171717" stroke-width="10"/>` +
    `<rect x="280" y="300" width="460" height="130" rx="20" fill="#A8F04A" stroke="#171717" stroke-width="10"/>` +
    `<rect x="320" y="330" width="120" height="70" rx="10" fill="#fff" stroke="#171717" stroke-width="6"/><rect x="480" y="330" width="120" height="70" rx="10" fill="#fff" stroke="#171717" stroke-width="6"/>` +
    `<circle cx="340" cy="450" r="55" fill="#171717"/><circle cx="340" cy="450" r="22" fill="#ccc"/><circle cx="680" cy="450" r="55" fill="#171717"/><circle cx="680" cy="450" r="22" fill="#ccc"/>` +
    `<path d="M200 430 L100 400 L100 340" stroke="#171717" stroke-width="12" fill="none"/><circle cx="100" cy="440" r="40" fill="#171717"/>`,
    "#9FE0FF"),
  "podium": svg(800, 800,
    `<rect x="220" y="520" width="360" height="280" fill="#7655E8" stroke="#171717" stroke-width="10"/><rect x="190" y="500" width="420" height="40" fill="#A8F04A" stroke="#171717" stroke-width="10"/>` +
    face(400, 330, 130) + eye(360, 310, 24, 4) + eye(440, 310, 24, 4) + `<path d="M350 380 Q400 420 450 380" stroke="#171717" stroke-width="12" fill="none" stroke-linecap="round"/>` +
    `<rect x="340" y="450" width="120" height="50" fill="#FF6B78" stroke="#171717" stroke-width="8"/>`,
    "#FFF8E9"),
  "blank-lime": svg(800, 800, `<circle cx="140" cy="140" r="90" fill="#7655E8" opacity=".12"/><circle cx="680" cy="680" r="140" fill="#fff" opacity=".35"/>`, "#A8F04A"),
  "blank-purple": svg(800, 800, `<circle cx="660" cy="150" r="110" fill="#A8F04A" opacity=".2"/><circle cx="120" cy="650" r="150" fill="#FF6B78" opacity=".18"/>`, "#7655E8"),
};
for (const [name, content] of Object.entries(files)) writeFileSync(`${out}/${name}.svg`, content);
console.log(`wrote ${Object.keys(files).length} templates`);

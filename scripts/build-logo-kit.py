"""Builds the MEMEKH logo kit (SVG, text outlined) into brand/final. Needs: pip install fonttools brotli.
PNG export is done separately (Playwright) from these SVGs."""
import glob, re
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

font = instancer.instantiateVariableFont(TTFont(glob.glob("node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2")[0]), {"wght": 900})
gs = font.getGlyphSet(); cmap = font.getBestCmap(); upm = font["head"].unitsPerEm
def text_path(s, size, x0, base, track=0.0):
    sc = size / upm; x = x0; out = []
    for ch in s:
        g = cmap[ord(ch)]; pen = SVGPathPen(gs); gs[g].draw(TransformPen(pen, (sc, 0, 0, -sc, x, base))); out.append(pen.getCommands()); x += gs[g].width * sc + track * size
    return " ".join(out), x

INK, L, P, C, CR = "#171717", "#A8F04A", "#7655E8", "#FF6B78", "#FFF8E9"
# The original MEMEKH head (48×48 box): thick outline, round corners, big laughing face.
HEAD48 = f'''<rect x="3" y="3" width="42" height="42" rx="13" fill="{L}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/><path d="M13 20c1.5-3 5-3 6.5 0M28.5 20c1.5-3 5-3 6.5 0" stroke="{INK}" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M12 27h24c0 7-5 12-12 12S12 34 12 27z" fill="{P}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/><path d="M19 33c2 2 8 2 10 0" stroke="{C}" stroke-width="3" stroke-linecap="round" fill="none"/>'''
HS = 108 / 42.0                      # head body = 108 units (== cap height at 150px type)
def head(): return f'<g transform="scale({HS:.4f}) translate(-24 -24)">{HEAD48}</g>'
CROWN = f'<path d="M-20 -52C-34 -60-26 -76-16 -92C-6 -76 4 -60-20 -52ZM0 -56C-16 -70-8 -90 0 -110C8 -90 16 -70 0 -56ZM20 -52C34 -60 26 -76 16 -92C6 -76-4 -60 20 -52Z" fill="{P}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
def mascot(crown=True): return (CROWN if crown else "") + head()

def wordmark(color, name):
    S, base = 150, 205; cap = 0.727 * S
    dM, xM = text_path("MEM", S, 16, base, -0.03)
    sc = cap / 108.0; gap = 22
    mx = xM + gap + 54 * sc; cy = base - 54 * sc - 2
    dK, xK = text_path("KH", S, mx + 54 * sc + gap, base, -0.03)
    W, H = int(xK) + 24, 250
    open(f"brand/final/{name}.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W*3}" height="{H*3}"><path d="{dM}" fill="{color}"/><g transform="translate({mx:.1f} {cy:.1f}) scale({sc:.3f}) rotate(-6)">{mascot()}</g><path d="{dK}" fill="{color}"/></svg>\n')

wordmark(INK, "memekh-logo-light"); wordmark(CR, "memekh-logo-dark")
open("brand/final/memekh-mascot.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-80 -122 160 190" width="640" height="760"><g transform="rotate(-6)">{mascot()}</g></svg>\n')
open("brand/final/memekh-head.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="512" height="512">{HEAD48}</svg>\n')
open("brand/final/memekh-avatar.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="1024" height="1024"><rect width="400" height="400" fill="{P}"/><circle cx="200" cy="200" r="190" fill="{L}" fill-opacity=".16"/><g transform="translate(200 246) scale(1.8) rotate(-6)">{mascot()}</g></svg>\n')
open("brand/final/memekh-favicon.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="16" fill="{P}"/><g transform="translate(32 40) scale(.4) rotate(-6)">{mascot()}</g></svg>\n')
open("brand/final/memekh-favicon-simple.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="16" fill="{P}"/><g transform="translate(32 32) scale(.46)">{head()}</g></svg>\n')

"""Generate the PWA icon set from the brand mark (run: npm run icons). Requires Pillow.

The mark: a green sun clearing the horizon of a sheet of ice, on midnight navy.
"""
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "icons")
os.makedirs(OUT, exist_ok=True)

NAVY = (8, 16, 30)
GOAL = (46, 219, 122)
ICE = (238, 243, 249)
SS = 4  # supersample for smooth edges


def mark(size, scale):
    """`scale` = fraction of the canvas the mark spans (smaller for maskable safe zone)."""
    S = size * SS
    img = Image.new("RGB", (S, S), NAVY)
    d = ImageDraw.Draw(img)
    u = S * scale / 32.0  # mark drawn on a 32-unit grid, like the SVG
    ox = oy = (S - 32 * u) / 2
    P = lambda x, y: (ox + x * u, oy + y * u)
    # sun: half disc above the horizon (centre 16,18 r 8)
    x0, y0 = P(8, 10); x1, y1 = P(24, 26)
    d.pieslice([x0, y0, x1, y1], 180, 360, fill=GOAL)
    def line(xa, xb, y, w, alpha=1.0):
        c = tuple(int(NAVY[i] + (ICE[i] - NAVY[i]) * alpha) for i in range(3))
        (ax, ay), (bx, _) = P(xa, y), P(xb, y)
        r = w * u / 2
        d.rounded_rectangle([ax - r, ay - r, bx + r, ay + r], radius=r, fill=c)
    line(5.5, 26.5, 18, 2)
    line(9, 23, 22, 1.75, 0.7)
    line(12.5, 19.5, 25.5, 1.75, 0.7)
    return img.resize((size, size), Image.LANCZOS)


mark(192, 0.86).save(os.path.join(OUT, "icon-192.png"))
mark(512, 0.86).save(os.path.join(OUT, "icon-512.png"))
mark(512, 0.62).save(os.path.join(OUT, "maskable-512.png"))
mark(180, 0.80).save(os.path.join(OUT, "apple-touch-icon.png"))
mark(32, 1.0).save(os.path.join(OUT, "favicon-32.png"))
print("icons written to", os.path.abspath(OUT))

"""Generate the PWA icon set (run: npm run icons). Requires Pillow."""
import os
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "icons")
os.makedirs(OUT, exist_ok=True)

NAVY_TOP = (11, 18, 32)
NAVY_BOTTOM = (22, 44, 82)
ICE = (176, 222, 255)
WHITE = (245, 250, 255)


def gradient(size):
    img = Image.new("RGB", (size, size), NAVY_TOP)
    px = img.load()
    for y in range(size):
        t = y / (size - 1)
        row = tuple(int(NAVY_TOP[i] + (NAVY_BOTTOM[i] - NAVY_TOP[i]) * t) for i in range(3))
        for x in range(size):
            px[x, y] = row
    return img


def draw_mark(img, scale):
    """Hockey puck over ice streaks; `scale` is the fraction of the canvas the mark may use."""
    s = img.size[0]
    d = ImageDraw.Draw(img, "RGBA")
    cx, cy = s / 2, s * 0.46
    w = s * scale
    h = w * 0.42
    # speed streaks
    for i, off in enumerate((-0.16, 0.0, 0.16)):
        y = cy + h * 0.95 + (i * s * 0.024)
        d.rounded_rectangle([cx - w * 0.5, y, cx + w * (0.18 - i * 0.04), y + s * 0.018], radius=s * 0.009, fill=ICE + (150,))
    # puck body (side) + top
    d.ellipse([cx - w / 2, cy - h / 2 + h * 0.28, cx + w / 2, cy + h / 2 + h * 0.28], fill=(8, 12, 22, 255))
    d.rectangle([cx - w / 2, cy - h * 0.0, cx + w / 2, cy + h * 0.28], fill=(8, 12, 22, 255))
    d.ellipse([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], fill=(34, 48, 74, 255), outline=ICE + (255,), width=max(2, int(s * 0.008)))
    d.ellipse([cx - w * 0.34, cy - h * 0.3, cx + w * 0.34, cy + h * 0.3], outline=ICE + (110,), width=max(1, int(s * 0.005)))
    # time label
    try:
        font = ImageFont.load_default(size=int(s * 0.16))
    except TypeError:
        font = ImageFont.load_default()
    text = "7:30"
    box = d.textbbox((0, 0), text, font=font)
    tw, th = box[2] - box[0], box[3] - box[1]
    d.text((cx - tw / 2 - box[0], s * 0.84 - th / 2 - box[1]), text, font=font, fill=WHITE + (255,))


def make(size, name, scale, rounded):
    img = gradient(size)
    draw_mark(img, scale)
    if rounded:
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.2), fill=255)
        out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        out.paste(img, (0, 0), mask)
        out.save(os.path.join(OUT, name))
    else:
        img.save(os.path.join(OUT, name))


make(192, "icon-192.png", 0.56, True)
make(512, "icon-512.png", 0.56, True)
make(512, "maskable-512.png", 0.42, False)  # full-bleed, mark kept inside the safe zone
make(180, "apple-touch-icon.png", 0.54, False)  # iOS rounds corners itself
make(32, "favicon-32.png", 0.6, True)
print("Icons written to", os.path.abspath(OUT))

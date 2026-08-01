#!/usr/bin/env python3
"""
Generates the Groceries app icon set: a smiling brushed-steel fridge
with two sticky notes on the lower door.

    python3 tools/make_icons.py

Writes into icons/ plus favicon.ico at the project root.
Everything is drawn procedurally — no source art needed.
"""
import math
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
ICONS = os.path.join(OUT, "icons")
os.makedirs(ICONS, exist_ok=True)

SS = 4  # supersample factor

# ---------------------------------------------------------------- helpers
def rounded_mask(size, radius, ss=1):
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    return m


def steel_gradient(S):
    """Brushed-metal body: cool vertical ramp + soft off-centre highlight."""
    y, x = np.mgrid[0:S, 0:S].astype(np.float32)
    u, v = x / S, y / S

    # base vertical ramp (light at top, deeper at the bottom)
    base = 0.965 - 0.30 * np.clip(v, 0, 1) ** 1.25

    # broad specular highlight, upper-left of centre
    dx, dy = (u - 0.40) / 0.62, (v - 0.30) / 0.58
    hl = np.exp(-(dx * dx + dy * dy) * 1.5)
    base = base + 0.20 * hl

    # secondary bounce light near the lower-left
    dx2, dy2 = (u - 0.16) / 0.42, (v - 0.72) / 0.40
    base = base + 0.075 * np.exp(-(dx2 * dx2 + dy2 * dy2) * 2.0)

    # edge vignette so the silhouette reads against a light wallpaper
    ex = np.minimum(u, 1 - u)
    ey = np.minimum(v, 1 - v)
    edge = np.clip(np.minimum(ex, ey) / 0.10, 0, 1)
    base = base * (0.80 + 0.20 * edge)

    base = np.clip(base, 0, 1)

    # slightly cool tint (blue-grey), like stainless steel
    r = np.clip(base * 247, 0, 255)
    g = np.clip(base * 248, 0, 255)
    b = np.clip(base * 252, 0, 255)
    arr = np.dstack([r, g, b, np.full_like(r, 255)]).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


def heart_points(cx, cy, s, n=160):
    pts = []
    for i in range(n + 1):
        t = 2 * math.pi * i / n
        hx = 16 * math.sin(t) ** 3
        hy = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((cx + hx * s / 32.0, cy - hy * s / 32.0))
    return pts


def sticky(size, fill, shadow=(0, 0, 0, 62)):
    """A square note with a faint drop shadow, on its own transparent tile."""
    pad = int(size * 0.30)
    tile = Image.new("RGBA", (size + pad * 2, size + pad * 2), (0, 0, 0, 0))
    sh = Image.new("RGBA", tile.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rectangle(
        [pad, pad + int(size * 0.045), pad + size, pad + size + int(size * 0.055)],
        fill=shadow)
    sh = sh.filter(ImageFilter.GaussianBlur(size * 0.055))
    tile = Image.alpha_composite(tile, sh)
    ImageDraw.Draw(tile).rectangle([pad, pad, pad + size, pad + size], fill=fill)
    return tile, pad


# ---------------------------------------------------------------- the icon
def draw_fridge(size, inset=0.0, detail=True):
    """Render the icon at `size` px.

    inset  — shrinks the body inside the canvas (used for maskable icons).
    detail — False drops the note glyphs and enlarges the face, so the mark
             still reads at favicon sizes (<= 32 px).
    """
    S = size * SS
    canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))

    m = int(S * inset)
    B = S - 2 * m                      # body box side
    radius = int(B * 0.235)

    # ---- body ----
    body = steel_gradient(B)
    body.putalpha(rounded_mask(B, radius))

    px = lambda f: f * B               # normalised -> body pixels
    sy = px(0.567)                     # door seam

    # ---- lower door reads a touch darker & cooler than the freezer ----
    lower = Image.new("RGBA", (B, B), (0, 0, 0, 0))
    ImageDraw.Draw(lower).rectangle([0, sy, B, B], fill=(104, 110, 124, 30))
    body.alpha_composite(lower)

    d = ImageDraw.Draw(body)

    # ---- door seam ----
    d.rectangle([0, sy, B, sy + B * 0.010], fill=(126, 131, 141, 120))
    d.rectangle([0, sy + B * 0.010, B, sy + B * 0.030], fill=(255, 255, 255, 60))
    d.rectangle([0, sy - B * 0.012, B, sy], fill=(255, 255, 255, 34))

    # ---- face ----
    ink = (26, 26, 28, 255)
    k = 1.0 if detail else 1.18        # bolder face on tiny renders
    ew, eh, ey = px(0.049) * k, px(0.058) * k, px(0.322)
    for ex in (px(0.337), px(0.663)):
        d.ellipse([ex - ew, ey - eh, ex + ew, ey + eh], fill=ink)

    # smile: flat top, semicircular bottom
    hw = px(0.118) * k                 # half-width
    mtop = px(0.398)
    d.pieslice([px(0.5) - hw, mtop - hw, px(0.5) + hw, mtop + hw],
               start=0, end=180, fill=ink)
    d.rounded_rectangle([px(0.5) - hw, mtop - px(0.010), px(0.5) + hw, mtop + px(0.022)],
                        radius=px(0.011), fill=ink)

    # ---- sticky notes ----
    # pink note with a heart
    ns = int(px(0.205))
    note, pad = sticky(ns, (243, 199, 214, 255))
    nd = ImageDraw.Draw(note)
    if detail:
        nd.line(heart_points(pad + ns * 0.5, pad + ns * 0.53, ns * 0.54),
                fill=(38, 34, 36, 255), width=max(1, int(ns * 0.058)), joint="curve")
    note = note.rotate(4.5, resample=Image.BICUBIC, expand=True)
    body.alpha_composite(note, (int(px(0.372)) - note.width // 2,
                                int(px(0.775)) - note.height // 2))

    # green note with a checklist
    ns2 = int(px(0.232))
    note2, pad2 = sticky(ns2, (214, 226, 96, 255))
    nd2 = ImageDraw.Draw(note2)
    lw = max(1, int(ns2 * 0.048))
    for i, ry in enumerate((0.30, 0.60) if detail else ()):
        bx, by = pad2 + ns2 * 0.20, pad2 + ns2 * ry
        bs = ns2 * 0.20
        nd2.rectangle([bx - bs / 2, by - bs / 2, bx + bs / 2, by + bs / 2],
                      outline=(38, 34, 36, 255), width=lw)
        if i == 0:  # tick in the first box
            nd2.line([(bx - bs * 0.30, by + bs * 0.02),
                      (bx - bs * 0.02, by + bs * 0.34),
                      (bx + bs * 0.62, by - bs * 0.52)],
                     fill=(38, 34, 36, 255), width=lw, joint="curve")
        # squiggle standing in for text
        sx = bx + bs * 0.95
        w = ns2 * 0.44
        pts = [(sx + w * t / 20,
                by + math.sin(t / 20 * math.pi * 2.2) * ns2 * 0.030)
               for t in range(21)]
        nd2.line(pts, fill=(38, 34, 36, 255), width=lw, joint="curve")
    note2 = note2.rotate(-5.0, resample=Image.BICUBIC, expand=True)
    body.alpha_composite(note2, (int(px(0.706)) - note2.width // 2,
                                 int(px(0.792)) - note2.height // 2))

    # ---- rim light + outline, to lift it off the home screen ----
    rim = Image.new("RGBA", (B, B), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rim)
    rd.rounded_rectangle([1, 1, B - 2, B - 2], radius=radius,
                         outline=(255, 255, 255, 150), width=max(1, int(B * 0.010)))
    rd.rounded_rectangle([0, 0, B - 1, B - 1], radius=radius,
                         outline=(96, 100, 110, 90), width=max(1, int(B * 0.005)))
    rim.putalpha(Image.composite(rim.getchannel("A"), Image.new("L", (B, B), 0),
                                 rounded_mask(B, radius)))
    body.alpha_composite(rim)

    canvas.alpha_composite(body, (m, m))
    return canvas.resize((size, size), Image.LANCZOS)


def maskable(size):
    """Full-bleed background + fridge inside the 80% safe zone."""
    img = Image.new("RGBA", (size, size), (233, 235, 240, 255))
    inner = draw_fridge(size, inset=0.135)
    img.alpha_composite(inner)
    return img


# ---------------------------------------------------------------- outputs
if __name__ == "__main__":
    for s in (1024, 512, 192, 180, 167, 152, 120, 96, 64, 48, 32, 16):
        draw_fridge(s, detail=s > 32).save(os.path.join(ICONS, f"icon-{s}.png"))
    maskable(512).save(os.path.join(ICONS, "icon-maskable-512.png"))
    maskable(192).save(os.path.join(ICONS, "icon-maskable-192.png"))

    # multi-resolution favicon: small entries use the simplified mark
    ico = [draw_fridge(s, detail=s > 32) for s in (16, 32, 48, 64, 128, 256)]
    ico[-1].save(os.path.join(OUT, "favicon.ico"), format="ICO",
                 sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
                 append_images=ico[:-1])

    print("icons written to", ICONS)

"""Generate a multi-resolution Windows .ico matching the Yanming After Dusk emblem."""
from pathlib import Path
from PIL import Image, ImageDraw
import math

out = Path(__file__).resolve().parent / 'app.ico'
S = 256
img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# Rounded dark-teal tactical tile background
d.rounded_rectangle([12, 12, S - 12, S - 12], radius=44, fill=(9, 24, 29, 255), outline=(40, 82, 86, 255), width=6)

# Subtle glowing sunset radial accent
for r in range(96, 10, -4):
    alpha = int(38 * (1 - r / 96))
    d.ellipse([S/2 - r, S/2 - r - 8, S/2 + r, S/2 + r - 8], fill=(255, 88, 45, alpha))

# Hexagonal campus emblem matching index.html logo SVG
cx, cy, R = S / 2, S / 2, 78
hex_pts = [(cx + R * math.sin(i * math.pi / 3), cy - R * math.cos(i * math.pi / 3)) for i in range(6)]
d.polygon(hex_pts, fill=(14, 34, 40, 235), outline=(248, 86, 46, 255))
# Thick crisp outer hexagon border
for i in range(6):
    d.line([hex_pts[i], hex_pts[(i + 1) % 6]], fill=(255, 92, 46, 255), width=11)

# Inner emblem lines + crosshair reticle
top_l, top_r = hex_pts[5], hex_pts[1]
center = (cx, cy + 8)
bot = hex_pts[3]
d.line([top_l, center, top_r], fill=(255, 112, 58, 255), width=9)
d.line([center, bot], fill=(255, 112, 58, 255), width=9)
d.line([(cx - 32, cy - 38), (cx - 32, cy + 4)], fill=(97, 244, 207, 255), width=8)
d.line([(cx + 32, cy - 38), (cx + 32, cy + 4)], fill=(97, 244, 207, 255), width=8)
# Center glowing dot
d.ellipse([cx - 10, cy - 26, cx + 10, cy - 6], fill=(97, 244, 207, 255))

img.save(out, format='ICO', sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])
print('Generated icon:', out, out.stat().st_size)

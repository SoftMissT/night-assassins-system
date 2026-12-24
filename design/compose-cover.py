"""Compõe a capa Night Assassins sobre arte original do Sob o Eclipse.

Uso: python compose_cover.py <saida_dir>
Gera cover-16x9.png (1672x941) e cover-2x1.png (1672x836) na pasta de saída.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

SRC = Path(r"D:\GIthub\sob-o-eclipse\assets\fundos\Eclipse Sobre a Cidade Noturna.png")
FONT = r"C:\Windows\Fonts\NotoSerifJP-VariableFont_wght.ttf"
GOLD = (222, 184, 112)
GOLD_SOFT = (178, 146, 90)
CRIMSON = (198, 28, 36)
BONE = (232, 226, 214)

out_dir = Path(sys.argv[1])
out_dir.mkdir(parents=True, exist_ok=True)

base = Image.open(SRC).convert("RGB")
W, H = base.size


def font(size, weight):
    f = ImageFont.truetype(FONT, size)
    try:
        f.set_variation_by_axes([weight])
    except Exception:
        pass
    return f


def radial(cx, cy, r, color, alpha_max):
    layer = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(layer)
    steps = 60
    for i in range(steps, 0, -1):
        rr = r * i / steps
        a = int(alpha_max * (1 - i / steps) ** 2)
        d.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=a)
    layer = layer.filter(ImageFilter.GaussianBlur(r / 8))
    solid = Image.new("RGB", (W, H), color)
    return solid, layer


# 1) Halo carmesim em volta da corona do eclipse (centro medido na arte: ~1187,193)
img = base.copy()
solid, mask = radial(1187, 193, 330, CRIMSON, 150)
img = Image.composite(solid, img, mask)
# acende de leve a borda da corona sem apagar o disco negro
solid2, mask2 = radial(1187, 193, 150, (255, 120, 110), 70)
img = Image.composite(solid2, img, mask2)

# restaura o disco negro do eclipse (halo só na corona)
disc = Image.new("L", (W, H), 0)
ImageDraw.Draw(disc).ellipse((1187 - 57, 193 - 57, 1187 + 57, 193 + 57), fill=255)
disc = disc.filter(ImageFilter.GaussianBlur(1.6))
img = Image.composite(base, img, disc)

# 2) Faixa carmesim baixa no horizonte (atrás das montanhas) para quebrar o azul
hor = Image.new("L", (W, H), 0)
hd = ImageDraw.Draw(hor)
for y in range(520, 640):
    t = 1 - abs(y - 580) / 60
    if t > 0:
        hd.line((0, y, W, y), fill=int(60 * t * t))
hor = hor.filter(ImageFilter.GaussianBlur(14))
img = Image.composite(Image.new("RGB", (W, H), (150, 22, 40)), img, hor)

# 3) Vinheta e sombra à esquerda para dar leitura ao título
shade = Image.new("L", (W, H), 0)
sd = ImageDraw.Draw(shade)
for x in range(W):
    t = max(0.0, 1 - x / (W * 0.62))
    sd.line((x, 0, x, H), fill=int(150 * t**1.4))
img = Image.composite(Image.new("RGB", (W, H), (4, 4, 14)), img, shade)
vig = Image.new("L", (W, H), 0)
vd = ImageDraw.Draw(vig)
vd.rectangle((0, 0, W, H), fill=0)
for i in range(40):
    a = int(110 * (i / 40) ** 3)
    vd.rectangle((i * 4, i * 3, W - i * 4, H - i * 3), outline=0)
edge = Image.new("L", (W, H), 255).filter(ImageFilter.GaussianBlur(1))
inner = Image.new("L", (W, H), 0)
ImageDraw.Draw(inner).ellipse((-W * 0.15, -H * 0.25, W * 1.15, H * 1.25), fill=255)
inner = inner.filter(ImageFilter.GaussianBlur(120))
vignette = ImageChops.invert(inner).point(lambda v: int(v * 0.55))
img = Image.composite(Image.new("RGB", (W, H), (2, 2, 8)), img, vignette)


# 4) Tipografia
def tracked(draw, xy, text, fnt, fill, tracking):
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=fnt, fill=fill)
        x += draw.textlength(ch, font=fnt) + tracking
    return x


def tracked_width(draw, text, fnt, tracking):
    return sum(draw.textlength(c, font=fnt) + tracking for c in text) - tracking


text_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
td = ImageDraw.Draw(text_layer)

LEFT = 118
f_kanji = font(40, 500)
f_title = font(84, 700)
f_title2 = font(84, 700)
f_sub = font(21, 500)

tracked(td, (LEFT + 4, 238), "夜の暗殺者", f_kanji, GOLD, 22)
tracked(td, (LEFT, 300), "NIGHT", f_title, BONE, 14)
tracked(td, (LEFT, 396), "ASSASSINS", f_title2, BONE, 14)

# filete dourado com losango
ly = 526
td.line((LEFT, ly, LEFT + 300, ly), fill=GOLD_SOFT + (255,), width=2)
cx = LEFT + 322
td.polygon([(cx, ly - 8), (cx + 8, ly), (cx, ly + 8), (cx - 8, ly)], fill=GOLD + (255,))
td.line((LEFT + 344, ly, LEFT + 644, ly), fill=GOLD_SOFT + (255,), width=2)

tracked(td, (LEFT + 2, 554), "SISTEMA NATIVO PARA FOUNDRY VTT", f_sub, GOLD, 7)

# brilho carmesim atrás do texto + sombra seca
glow = text_layer.filter(ImageFilter.GaussianBlur(14))
glow_col = Image.new("RGBA", (W, H), CRIMSON + (0,))
glow_col.putalpha(glow.getchannel("A").point(lambda v: int(v * 0.85)))
shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sh = text_layer.filter(ImageFilter.GaussianBlur(3))
shadow.putalpha(sh.getchannel("A").point(lambda v: int(v * 0.9)))
shadow_black = Image.new("RGBA", (W, H), (0, 0, 0, 255))
shadow_black.putalpha(shadow.getchannel("A"))

canvas = img.convert("RGBA")
canvas = Image.alpha_composite(canvas, glow_col)
canvas = Image.alpha_composite(canvas, shadow_black.transform((W, H), Image.AFFINE, (1, 0, -3, 0, 1, -4)))
canvas = Image.alpha_composite(canvas, text_layer)
final = canvas.convert("RGB")

final.save(out_dir / "cover-16x9.png", optimize=True)
top = (H - 836) // 2
final.crop((0, top, W, top + 836)).save(out_dir / "cover-2x1.png", optimize=True)
print("ok", final.size)

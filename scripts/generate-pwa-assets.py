#!/usr/bin/env python3
"""Sanasiili favicon, PWA icons, maskable icons and iOS splash screens."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
ICONS = PUBLIC / "icons"
SPLASH = PUBLIC / "splash"

CREAM = (250, 246, 238, 255)
BROWN = (122, 72, 40, 255)
BROWN_DARK = (74, 42, 24, 255)
FACE = (245, 222, 188, 255)
CARD = (255, 253, 249, 255)
ORANGE = (154, 52, 18, 255)

ANY_SIZES = (16, 32, 48, 72, 96, 128, 144, 152, 180, 192, 256, 384, 512)
MASKABLE_SIZES = (192, 512)
SPLASH_DEVICES = (
    (320, 568, 2),
    (375, 667, 2),
    (414, 736, 3),
    (375, 812, 3),
    (414, 896, 2),
    (414, 896, 3),
    (390, 844, 3),
    (428, 926, 3),
    (393, 852, 3),
    (430, 932, 3),
    (402, 874, 3),
    (440, 956, 3),
    (768, 1024, 2),
    (834, 1112, 2),
    (834, 1194, 2),
    (1024, 1366, 2),
)


def rounded_mask(size: int, radius: int) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, size - 1, size - 1), radius=radius, fill=255
    )
    return mask


def draw_master() -> Image.Image:
    size = 1024
    image = Image.new("RGBA", (size, size), CREAM)
    draw = ImageDraw.Draw(image)

    spines = [
        [(210, 610), (150, 430), (300, 520)],
        [(250, 500), (210, 280), (360, 430)],
        [(340, 430), (360, 190), (470, 390)],
        [(460, 400), (540, 170), (590, 390)],
        [(580, 410), (720, 210), (680, 450)],
        [(650, 490), (820, 360), (720, 560)],
    ]
    for points in spines:
        draw.polygon(points, fill=BROWN)

    draw.ellipse((230, 430, 720, 820), fill=FACE, outline=BROWN_DARK, width=18)
    draw.ellipse((560, 390, 900, 680), fill=FACE, outline=BROWN_DARK, width=18)
    draw.polygon([(700, 400), (760, 300), (790, 450)], fill=FACE, outline=BROWN_DARK)
    draw.ellipse((760, 470, 900, 590), fill=BROWN_DARK)
    draw.ellipse((680, 480, 740, 540), fill=BROWN_DARK)
    draw.arc((620, 520, 760, 620), 20, 140, fill=BROWN_DARK, width=10)

    draw.rounded_rectangle((430, 690, 760, 930), radius=42, fill=CARD, outline=ORANGE, width=18)
    draw.rectangle((430, 690, 468, 930), fill=ORANGE)
    draw.rounded_rectangle((510, 760, 700, 792), radius=12, fill=(232, 214, 196, 255))
    draw.rounded_rectangle((510, 820, 650, 852), radius=12, fill=(232, 214, 196, 255))
    return image


def save_png(image: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, format="PNG", optimize=True)


def main() -> None:
    ICONS.mkdir(parents=True, exist_ok=True)
    master = draw_master()
    rounded = master.copy()
    rounded.putalpha(rounded_mask(master.width, int(master.width * 0.22)))

    for size in ANY_SIZES:
        icon = rounded.resize((size, size), Image.Resampling.LANCZOS)
        save_png(icon, ICONS / f"icon-{size}x{size}.png")

    # iOS applies its own mask; apple-touch must be opaque (no transparent corners).
    apple = Image.new("RGBA", (180, 180), CREAM)
    apple.alpha_composite(rounded.resize((180, 180), Image.Resampling.LANCZOS))
    save_png(apple, ICONS / "apple-touch-icon.png")
    save_png(apple, PUBLIC / "apple-touch-icon.png")
    save_png(rounded.resize((32, 32), Image.Resampling.LANCZOS), ICONS / "favicon-32x32.png")
    save_png(rounded.resize((16, 16), Image.Resampling.LANCZOS), ICONS / "favicon-16x16.png")

    ico = rounded.resize((256, 256), Image.Resampling.LANCZOS)
    ico.save(PUBLIC / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])

    for size in MASKABLE_SIZES:
        canvas = Image.new("RGBA", (size, size), CREAM)
        art = int(size * 0.8)
        canvas.alpha_composite(
            master.resize((art, art), Image.Resampling.LANCZOS),
            ((size - art) // 2, (size - art) // 2),
        )
        save_png(canvas, ICONS / f"maskable-{size}x{size}.png")

    SPLASH.mkdir(parents=True, exist_ok=True)
    for css_w, css_h, ratio in SPLASH_DEVICES:
        width, height = css_w * ratio, css_h * ratio
        canvas = Image.new("RGBA", (width, height), CREAM)
        mark = max(int(min(width, height) * 0.28), 96)
        icon = rounded.resize((mark, mark), Image.Resampling.LANCZOS)
        canvas.alpha_composite(icon, ((width - mark) // 2, (height - mark) // 2))
        save_png(canvas, SPLASH / f"apple-splash-{width}x{height}.png")

    print(f"Wrote icons to {ICONS} and splashes to {SPLASH}")


if __name__ == "__main__":
    main()

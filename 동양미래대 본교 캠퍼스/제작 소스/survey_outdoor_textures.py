"""Rectify outdoor material samples from the registered, upright survey photos."""
import csv
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageOps

SOURCE = Path(__file__).resolve().parent
OUTPUT = SOURCE / "survey_outdoor_assets"
# Quad corners in TL, TR, BR, BL order in 760 × 428 reference previews.
SAMPLES = {
    # 62: beige sawn stone on the upper return, clear of the handrail shadow.
    "stairtread": (62,(320,320),[(392,104),(483,104),(468,170),(380,170)]),
    # 63: the unpainted shuttered concrete surrounding the turning landing.
    "stairconcrete": (63,(384,320),[(267,22),(369,17),(370,183),(260,189)]),
    "orangeclad": (5, (384, 120), [(121, 119), (204, 130), (204, 150), (121, 144)]),
    "stonewall": (38, (512, 512), [(521, 205), (750, 132), (750, 398), (495, 341)]),
    "notice": (5, (512, 316), [(272, 150), (384, 160), (383, 240), (272, 261)]),
    "rear4": (57, (512, 320), [(243, 146), (435, 146), (437, 245), (248, 276)]),
    "polab": (9, (480, 464), [(184, 200), (350, 194), (345, 405), (173, 384)]),
    "court-glass": (48, (336, 294), [(361, 189), (466, 193), (464, 277), (357, 274)]),
}


def rectify(image, corners, size):
    """Map a quadrilateral on a flat real-world surface back to a rectangle."""
    w, h = size
    dest = [(0, 0), (w, 0), (w, h), (0, h)]
    matrix, target = [], []
    for (u, v), (src_x, src_y) in zip(dest, corners):
        x, y = src_x * image.width / 760, src_y * image.height / 428
        matrix += [[u, v, 1, 0, 0, 0, -x*u, -x*v], [0, 0, 0, u, v, 1, -y*u, -y*v]]
        target += [x, y]
    inverse = np.linalg.solve(matrix, target)
    return image.transform(size, Image.Transform.PERSPECTIVE, inverse, Image.Resampling.BICUBIC)


def seamless_tile(image):
    # Reduce gradual sky exposure before blending opposing edges of a repeatable swatch.
    pixels = np.asarray(image, dtype=np.float32)
    broad = np.asarray(image.filter(ImageFilter.GaussianBlur(52)), dtype=np.float32)
    pixels += (broad.mean(axis=(0, 1)) - broad) * .58
    for axis in (0, 1):
        strip = np.swapaxes(pixels, 0, axis)
        edge = 24
        head, tail = strip[:edge].copy(), strip[-edge:][::-1].copy()
        weight = (.5 + .5*np.cos(np.linspace(0, np.pi, edge)))[:, None, None] * .5
        strip[:edge] = head + weight*(tail-head)
        strip[-edge:] = (tail + weight*(head-tail))[::-1]
    return Image.fromarray(np.clip(pixels, 0, 255).astype(np.uint8))


def stone_normal(tile):
    """Approximate relief from the photographed stone/mortar contrast for a 2.4 m swatch."""
    grey = np.asarray(tile.convert("L"), dtype=np.float32) / 255
    grey = np.clip((grey - np.quantile(grey, .07)) / max(.1, np.quantile(grey, .92) - np.quantile(grey, .07)), 0, 1)
    # Wrap the smoothing kernel through the edges as well as the final derivatives.
    padded = Image.fromarray((np.pad(grey, 8, mode="wrap")*255).astype(np.uint8))
    smooth = np.asarray(padded.filter(ImageFilter.GaussianBlur(2)), dtype=np.float32)[8:-8,8:-8] / 255
    height = .016*smooth + .002*grey
    scale = len(grey) / (2*2.4)
    normal = np.stack(((np.roll(height, 1, 1)-np.roll(height, -1, 1))*scale,
                       (np.roll(height, -1, 0)-np.roll(height, 1, 0))*scale,
                       np.ones_like(height)), axis=-1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    return Image.fromarray(np.round((normal*.5+.5)*255).astype(np.uint8))


def main():
    with (SOURCE / "photo-survey.tsv").open(encoding="utf-8", newline="") as file:
        photos = {int(row["id"]): row["file"] for row in csv.DictReader(file, delimiter="\t")}
    OUTPUT.mkdir(exist_ok=True)
    for tag, (number, size, corners) in SAMPLES.items():
        with Image.open(SOURCE.parents[1] / photos[number]) as raw:
            upright = ImageOps.exif_transpose(raw).convert("RGB")
            patch = rectify(upright, corners, size)
        if tag in ("stonewall", "orangeclad", "stairtread", "stairconcrete"):
            patch = seamless_tile(patch)
        if tag == "stonewall":
            stone_normal(patch).save(OUTPUT / "stonewall-normal.jpg", quality=93, optimize=True, subsampling=0)
        patch.save(OUTPUT / (tag + ".jpg"), quality=91, optimize=True, subsampling=0)


if __name__ == "__main__":
    main()

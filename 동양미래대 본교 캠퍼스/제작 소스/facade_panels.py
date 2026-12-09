"""Generate repeatable cassette and slab joints for the photographed cladding.

Run after facade_tiles_generate.py. The surface grain is taken from those
original tiles. Only material marks are baked; the walk viewer supplies light.
"""
from pathlib import Path
import json

import numpy as np
from PIL import Image


PATH = Path(__file__).resolve().parent / "facade_tiles"
SPECS = {
    "light_stone_panel": {
        "source": "light_stone", "span_m": [2.4, 1.6], "joint_m": 0.007,
        "bevel_m": 0.004, "depth_m": 0.003, "joint_color": [116, 112, 106],
        "variation": [1.012, 0.995, 0.985, 1.005],
        "urls": ["https://www.dongyang.ac.kr/sites/dmu/images/sub/campus5-1.jpg"],
    },
    "soffit_satin": {
        "source": "coated_metal", "span_m": [2.4, 2.4], "joint_m": 0.006,
        "bevel_m": 0.004, "depth_m": 0.004, "joint_color": [58, 57, 55],
        "variation": [1.000, 0.997, 1.002, 0.998],
        "urls": ["https://www.dongyang.ac.kr/sites/dmu/images/sub/campus7-1.jpg",
                 "https://www.dongyang.ac.kr/sites/dmu/images/sub/campus9-1.jpg"],
    }
}


def save_map(name, pixels):
    img = Image.fromarray(np.clip(np.rint(pixels), 0, 255).astype("uint8"))
    img.save(PATH / name, quality=90, optimize=True, subsampling=0)


def source_map(source, channel):
    with Image.open(PATH / f"{source}_{channel}.jpg") as image:
        return np.asarray(image.convert("RGB"), dtype="float32")


def generate():
    manifest = json.loads((PATH / "manifest.json").read_text(encoding="utf-8"))
    panels = {}
    for name, spec in SPECS.items():
        source = spec["source"]
        base = source_map(source, "base")
        orm = source_map(source, "orm")
        old_normals = source_map(source, "normal") / 127.5 - 1
        h, w = base.shape[:2]
        sx, sy = spec["span_m"]
        y, x = np.mgrid[:h, :w].astype("float32")
        x = (x + 0.5) / w * sx
        y = (y + 0.5) / h * sy
        cell_x = sx / 2
        cell_y = sy / 2
        dx = np.minimum(x % cell_x, cell_x - x % cell_x)
        dy = np.minimum(y % cell_y, cell_y - y % cell_y)
        dist = np.minimum(dx, dy)
        t = np.clip((dist - spec["joint_m"] / 2) / spec["bevel_m"], 0, 1)
        body = t * t * (3 - 2 * t)
        joint = 1 - body
        cell = ((x // cell_x).astype(int) + 2 * (y // cell_y).astype(int)) % 4
        tint = np.asarray(spec["variation"], dtype="float32")[cell]
        base = (body * tint)[..., None] * base + joint[..., None] * spec["joint_color"]
        # The bevel and the recess are periodic across the tile boundary.
        relief = -spec["depth_m"] * joint
        gx = (np.roll(relief, -1, axis=1) - np.roll(relief, 1, axis=1)) * w / (2 * sx)
        gy = (np.roll(relief, -1, axis=0) - np.roll(relief, 1, axis=0)) * h / (2 * sy)
        nz = np.maximum(old_normals[:, :, 2], 0.01)
        normals = np.stack((old_normals[:, :, 0] * body / nz - gx,
                            old_normals[:, :, 1] * body / nz + gy,
                            np.ones_like(gx)), axis=-1)
        normals /= np.linalg.norm(normals, axis=-1, keepdims=True)
        orm[:, :, 0] *= 1 - 0.25 * joint
        orm[:, :, 1] = orm[:, :, 1] * body + 215 * joint
        orm[:, :, 2] *= body
        entry = dict(manifest[source])
        for channel, pixels in (("base", base), ("normal", (normals + 1) * 127.5), ("orm", orm)):
            entry[channel] = f"{name}_{channel}.jpg"
            save_map(entry[channel], pixels)
        entry.update(span_m=spec["span_m"], source_reference=spec["urls"][0],
                     references=spec["urls"],
                     mapping="학교 외관 사진에 보이는 판 사이 이음을 표현. 판의 정확한 치수·간격은 미확인.")
        panels[name] = entry
    (PATH / "panels.json").write_text(json.dumps(panels, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    generate()

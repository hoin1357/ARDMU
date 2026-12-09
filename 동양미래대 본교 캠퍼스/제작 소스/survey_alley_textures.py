"""Rectify individual surfaces in the numbered photographs of H3, H4 and H5."""
import csv
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

SRC = Path(__file__).resolve().parent
OUT = SRC / "survey_outdoor_assets"

# Photo ID, width of reference preview, output size, corners in TL, TR, BR, BL order.
# Only the printed label or the glass INSIDE a particular frame is used.
PATCHES = {
    "studio_letters": (9, 960, (650, 160), [(67, 152), (320, 111), (320, 211), (62, 231)]),
    "studio_glaze_a": (9, 960, (136, 448), [(240, 247), (268, 246), (254, 489), (219, 485)]),
    "studio_glaze_b": (9, 960, (160, 448), [(290, 246), (351, 242), (329, 501), (282, 494)]),
    "studio_glaze_c": (9, 960, (142, 448), [(374, 241), (442, 236), (432, 515), (362, 502)]),
    "studio_glaze_gold": (9, 960, (152, 448), [(533, 229), (580, 228), (585, 519), (529, 509)]),
    "studio_inner_leaf": (9, 960, (188, 448), [(608, 236), (697, 231), (707, 508), (605, 481)]),
    "studio_blueglass": (7, 960, (220, 246), [(538, 165), (615, 168), (615, 233), (537, 232)]),
    "studio_bluevent": (7, 960, (220, 91), [(577, 245), (614, 245), (614, 262), (577, 263)]),
    "studio_brick": (8, 960, (348, 298), [(379, 44), (456, 13), (457, 130), (380, 151)]),
    "rear_window": (12, 960, (244, 256), [(799, 88), (861, 74), (861, 169), (799, 177)]),
    "rear_window_low": (12, 960, (244, 120), [(803, 238), (859, 233), (859, 258), (805, 260)]),
    "rear_warning": (11, 960, (134, 82), [(63, 190), (116, 196), (115, 230), (63, 224)]),
    "perforated_gate": (11, 960, (192, 192), [(170, 151), (209, 156), (209, 198), (170, 197)]),
    "kiosk": (1, 960, (270, 171), [(381, 316), (437, 317), (413, 342), (355, 343)]),
    "bridge_glass": (2, 349, (160, 286), [(170, 210), (183, 209), (183, 270), (170, 268)]),
    "alley_pavers": (3, 349, (380, 332), [(97, 450), (205, 481), (159, 547), (42, 511)]),
}


def main():
    OUT.mkdir(exist_ok=True)
    with (SRC / "photo-survey.tsv").open(encoding="utf-8") as fp:
        files = {int(row["id"]): SRC.parents[1] / row["file"] for row in csv.DictReader(fp, delimiter="\t")}
    for key, (number, reference_width, size, corners) in PATCHES.items():
        with Image.open(files[number]) as raw:
            src = ImageOps.exif_transpose(raw).convert("RGB")
            w, h = size
            target = []
            matrix = []
            for (u,v), (x,y) in zip([(0,0),(w,0),(w,h),(0,h)], corners):
                x,y = x*src.width/reference_width, y*src.width/reference_width
                matrix.extend(([u,v,1,0,0,0,-x*u,-x*v], [0,0,0,u,v,1,-y*u,-y*v]))
                target.extend((x,y))
            coeffs = np.linalg.solve(matrix, target)
            patch = src.transform(size, Image.Transform.PERSPECTIVE, coeffs, Image.Resampling.BICUBIC)
        patch.save(OUT / ("alley-" + key + ".jpg"), quality=92, optimize=True, subsampling=0)


if __name__ == "__main__":
    main()

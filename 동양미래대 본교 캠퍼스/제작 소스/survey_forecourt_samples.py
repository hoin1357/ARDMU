"""Planar surface samples visible in the November Hall 7 courtyard photos."""
import csv
from pathlib import Path
import numpy as np
from PIL import Image, ImageOps, ImageFilter

SRC = Path(__file__).resolve().parent
OUT = SRC / "survey_forecourt_assets"


def generate():
    OUT.mkdir(exist_ok=True)
    with (SRC / "photo-survey.tsv").open(encoding="utf8") as table:
        photos = {int(r["id"]): SRC.parents[1] / r["file"] for r in csv.DictReader(table,delimiter="\t")}
    # Corners (TL, BL, BR, TR) in an upright 940 x 529 preview.
    def patch(number, corners, size):
        with Image.open(photos[number]) as original:
            image = ImageOps.exif_transpose(original).convert("RGB")
            q = [(v/940*image.width if j%2==0 else v/529*image.height)
                 for p in corners for j,v in enumerate(p)]
            return image.transform(size,Image.Transform.QUAD,q,Image.Resampling.BICUBIC)
    mark = patch(44,[(305,372),(312,521),(939,524),(661,355)],(584,398))
    rgb = np.asarray(mark,dtype=float)
    hsv = np.asarray(mark.convert("HSV"),dtype=float)
    yellow = np.minimum(np.clip((hsv[:,:,1]-56)/83,0,1),
                        np.clip((hsv[:,:,2]-103)/39,0,1))
    yellow *= (hsv[:,:,0]>14) & (hsv[:,:,0]<44)
    white = np.clip((rgb.min(2)-122)/66,0,1) * np.clip((48-hsv[:,:,1])/30,0,1)
    coverage=np.maximum(yellow,white)
    coverage[coverage<.055]=0
    rgba=np.dstack((np.where(coverage[:,:,None]>0,rgb,0),255*coverage)).astype(np.uint8)
    Image.fromarray(rgba).quantize(colors=160,method=Image.Quantize.FASTOCTREE).save(OUT/"play-paint.png",optimize=True)
    for name, n, q, size in [
        ("planter-courses",41,[(276,385),(270,452),(428,431),(427,381)],(328,142)),
        ("garden-wall",43,[(594,326),(595,359),(636,354),(635,320)],(192,116)),
        ("tree-bark",43,[(858,195),(882,333),(925,322),(906,188)],(120,274)),
        ("metal-roof",43,[(625,248),(615,265),(687,242),(689,227)],(182,84)),
        ("courtyard-paver",44,[(269,427),(297,469),(345,451),(321,417)],(168,102)),
    ]:
        im=patch(n,q,size)
        smoothed=np.asarray(im.filter(ImageFilter.GaussianBlur(15)),dtype=float)
        px=np.asarray(im,dtype=float)+(.70*(smoothed.mean(axis=(0,1))-smoothed))
        Image.fromarray(px.clip(0,255).astype(np.uint8)).save(OUT/(name+".jpg"),quality=91,optimize=True)


if __name__ == "__main__":
    generate()

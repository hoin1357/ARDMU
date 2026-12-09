"""Recover small facade swatches at their native optical resolution.

Source crops are registered against drawing canvases so they remain valid for
the original 4K visit and the official 1040 px photographs. The packed crop
JPEGs can be used to reproduce the residuals even without the reference cache.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'facade_tiles' / 'photo'
SITE = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/'
VISIT = 'https://m.blog.naver.com/money1950/224062473501'
PUBLIC = ROOT.parent / 'dmu-exterior-evidence'

# Coordinates are left, middle-height-at-left, right, photo-box height and
# vertical displacement of a horizontal bed across that width. Small samples
# of stone that resolve only a few grains carry lower confidence in the manifest.
ITEMS = [
    ('brick_red', ROOT/'evidence23-extra/full1.jpg', VISIT, (700, 323),
     (435, 137, 480, 25, -.25), '2호관 정문 쪽 벽돌', 'running_bond'),
    ('brick_brown', ROOT/'refs45/campus6-1.jpg', SITE+'campus6-1.jpg', (750, 560),
     (561, 139, 621, 101, -33.5), '5호관 현관 위 적갈색 벽돌', 'running_bond'),
    ('brick_brown_lower', ROOT/'refs45/campus6-1.jpg', SITE+'campus6-1.jpg', (750, 560),
     (655, 529, 741, 35, 3.7), '5호관 현관 오른쪽 아래 벽돌', 'running_bond'),
    ('brick_rose', ROOT/'reference7/campus8-1.jpg', SITE+'campus8-1.jpg', (750, 560),
     (40, 181.5, 96, 82, -.55), '7호관 현관 왼쪽 기둥 벽돌', 'running_bond'),
    ('rose_granite', PUBLIC/'campus1-1.jpg', SITE+'campus1-1.jpg', (750,560),
     (16, 359, 51, 11, .5), '경인로 도서관 창 아래 분홍 돌판 속살', 'grain'),
    ('granite_library', PUBLIC/'campus2-2.jpg', SITE+'campus2-2.jpg', (750,560),
     (276, 123, 314, 10, 3.8), '도서관 광장 측 수직 면 분홍 판재', 'tone_only'),
    ('granite_hq', PUBLIC/'campus1-2.jpg', SITE+'campus1-2.jpg', (750,560),
     (319, 63.5, 331, 7, .5), '1호관 동측 분홍 판재', 'tone_only'),
    ('light_stone', ROOT/'refs45/campus5-1.jpg', SITE+'campus5-1.jpg', (750,560),
     (326,247,353,15,0), '4호관 광장 면 창 아래 담황색 판재', 'tone_only'),
    ('stone_h6', ROOT/'refs68/campus7-1.jpg', SITE+'campus7-1.jpg', (750,560),
     (77,305,93,14,-1), '6호관 현관 좌측 돌기둥 중간부', 'grain'),
    ('stone_h7', ROOT/'reference7/campus8-1.jpg', SITE+'campus8-1.jpg', (750,560),
     (182,258,204,28,0), '7호관 창 아래 회색 돌판', 'grain'),
    ('panel_h3', ROOT/'evidence23-extra/campus4-1.jpg', SITE+'campus4-1.jpg', (750,560),
     (110,174.5,137,6,0), '3호관 창 아래 주황 판재', 'tone_only'),
]


def rectify(source, reference_size, sample):
    w, h = source.size
    sx, sy = w/reference_size[0], h/reference_size[1]
    left, y_left, right, height, tilt = sample
    width_px = max(2, round((right-left)*sx))
    height_px = max(2, round(height*sy))
    # Pillow QUAD receives UL, LL, LR, UR in input coordinates.
    polygon = [(left,y_left-height/2),(left,y_left+height/2),
               (right,y_left+tilt+height/2),(right,y_left+tilt-height/2)]
    corners = [(round(x*sx,2), round(y*sy,2)) for x,y in polygon]
    flat = tuple(number for point in corners for number in point)
    return source.transform((width_px,height_px), Image.Transform.QUAD, flat,
                            resample=Image.Resampling.BICUBIC), corners


COURSE_BOUNDS = {'brick_red':(4.8,8.1),'brick_brown':(7,12),
                 'brick_brown_lower':(11,18),'brick_rose':(5.1,7.1)}


def stats(arr, kind, key):
    gray = arr @ np.array([.2126, .7152, .0722], dtype=np.float32)
    q = [8, 25, 50, 75, 92]
    result = {'observed_channel_percentiles': dict(zip(q, np.percentile(arr, q, axis=(0,1)).round(1).tolist()))}
    if kind == 'running_bond':
        rows = gray.mean(axis=1)
        freq = np.fft.rfftfreq(len(rows))
        center = rows - np.polyval(np.polyfit(np.arange(len(rows)),rows,1),np.arange(len(rows)))
        spectrum = np.abs(np.fft.rfft(center*np.hanning(len(rows))))
        shortest,longest=COURSE_BOUNDS[key]
        spectrum[(freq<1/longest)|(freq>1/shortest)] = 0
        peak = np.argmax(spectrum)
        result.update(approx_courses=int(peak), approx_course_pixels=round(1/freq[peak],2),
                      mean_rgb_by_scanline=arr.mean(axis=1).round(1).tolist())
    return result


def build():
    OUT.mkdir(parents=True,exist_ok=True)
    old = OUT/'samples.json'
    saved = json.loads(old.read_text(encoding='utf8')) if old.exists() else {}
    manifest = {}
    for key, path, url, canvas, box, note, kind in ITEMS:
        crop_file=OUT/(key+'.jpg')
        if path.exists():
            with Image.open(path) as im:
                original_size = list(im.size)
                crop, corners = rectify(im.convert('RGB'),canvas,box)
            crop.save(crop_file, quality=98, subsampling=0)
        else:
            original_size=saved[key]['source_pixels']
            corners=saved[key]['source_quad_ul_ll_lr_ur']
        with Image.open(crop_file) as im:
            crop=im.convert('RGB')
        arr=np.asarray(crop,dtype=np.float32)
        blur=crop.filter(ImageFilter.GaussianBlur(radius=1.35))
        resid=(arr-np.asarray(blur,dtype=np.float32)) @ np.array([.2126,.7152,.0722],dtype=np.float32)
        # Strong lines in brick crops identify grain/mortar contrast separately.
        # Trim isolated compression ringing before normalizing the scalar residual.
        power=float(np.percentile(np.abs(resid),90))
        clipped=np.clip(resid,-power*1.8,power*1.8) / max(power,1.0)
        if kind=='tone_only':
            clipped*=.42
        chip=np.uint8(np.clip(128+clipped*29,0,255))
        reflected=np.concatenate([chip,chip[:,::-1]],axis=1)
        reflected=np.concatenate([reflected,reflected[::-1]],axis=0)
        Image.fromarray(reflected).save(OUT/(key+'_detail.png'))
        manifest[key]={'source':url, 'source_pixels':original_size,
                       'source_quad_ul_ll_lr_ur':corners, 'source_area':note,
                       'native_crop':crop_file.name, 'crop_pixels':list(crop.size),
                       'detail_map':key+'_detail.png', 'type':kind,
                       'detail_encoding':'luminance minus Gaussian(1.35 px); mirrored periodically; midpoint 128',
                       'native_p90_luma_residual':round(power,3),
                       'use':'사진의 빛이 섞인 색입니다. 비슷한 밝기의 실측 기준색은 미확인입니다.',
                       **stats(arr,kind,key)}
    old.write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')


if __name__=='__main__':
    build()

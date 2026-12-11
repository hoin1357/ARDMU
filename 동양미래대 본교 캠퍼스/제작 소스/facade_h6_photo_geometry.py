"""H6 rear wall visible structure only. Keep original windows, flat frames and finishes."""
from pathlib import Path
import json
from math import dist

LABEL = '북측 창 세로틀 · 층별 돌출판'
DATA = json.loads((Path(__file__).parent / 'viewer' / 'photo_h6_back_fins.json').read_text(encoding='utf8'))

def add_rear_fins(h, edge, spans):
    a, b, length, _ = h.edge(edge)
    if h.key != 'H6' or any(dist(p,q) > .025 for p,q in zip((a,b), DATA['front'])):
        raise ValueError('H6 rear elevation anchors changed; re-register the exterior plate geometry')
    if [list(x) for x in spans if x[1] - x[0] >= 20] != DATA['wideBays']:
        raise ValueError('H6 rear mullion spans changed; do not guess missing plates')
    n = DATA['rowCount']
    step = (h.z1 - h.z0) * DATA['rowScale'] / n
    k = DATA['localMeters']
    du = k['width'] / (2 * length)
    for lo, hi in DATA['wideBays']:
        for f in DATA['bayPinFractions']:
            t = (lo + f*(hi-lo)) / DATA['uScale']
            for row in range(n):
                z = h.z0 + row*step
                h.panel(LABEL, edge, t-du, t+du, z+k['bottomInset'], z+step-k['headGap'],
                        '#4a5453', k['back'], k['front']-k['back'])
    h.note('북측 창 돌출판 형태', '후문 쪽·계단 아래·계단 위의 3개 촬영 위치에서 확인. 층별로 끊기는 넓은 창의 내부 세로판만 보완하고 좁은 띠창과 개폐 상태는 보존. 폭과 깊이는 사진 비례의 가역 추정.')

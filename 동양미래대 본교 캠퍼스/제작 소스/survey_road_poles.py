"""Visible roadside fittings on the 4th-building approach, Kakao July 2025.

Two separate roadside poles are visible from panoramas 1198694126 and
1198694128. The camera positions are registered; pole offsets and dimensions
are estimates from the angular size at each station.
"""
import math

from campus_dem import ground_z
from survey_geometry import PALETTE, Space


def pole(s, key, x, y, height):
    base = ground_z(x, y)
    steps = 14
    for i in range(steps):
        a, b = (2 * math.pi * k / steps for k in (i, i + 1))
        s.face(key, [
            (x + .185 * math.cos(a), y + .185 * math.sin(a), base),
            (x + .185 * math.cos(b), y + .185 * math.sin(b), base),
            (x + .112 * math.cos(b), y + .112 * math.sin(b), base + height),
            (x + .112 * math.cos(a), y + .112 * math.sin(a), base + height),
        ], "concrete", "walk_fixture")
    for h in (1.18, 2.26, 4.8, height - .27):
        radius = .186 - .073 * h / height + .004
        s.rod("전주 결속 띠", (x, y, base + h), (x, y, base + h + .035),
              radius, "steel", sides=steps)
    return (x, y, base + height - .27)


def collection_bin(s):
    # The roadview shows this arched clothing-collection bin standing against
    # the street side of the short brick wall, to the right of the concrete pole.
    x, y = -68.08, 120.81
    z = ground_z(x, y)
    w, d, h = .67, .55, .92
    s.box("의류수거함 몸체",x,y,z,w,d,h,"black","walk_fixture")
    front, back = y+d/2, y-d/2
    for k in range(12):
        a, b = math.pi*k/12, math.pi*(k+1)/12
        p = (x+math.cos(a)*w/2,z+h+math.sin(a)*w/2)
        n = (x+math.cos(b)*w/2,z+h+math.sin(b)*w/2)
        s.face("수거함 둥근 금속 덮개",[(p[0],front,p[1]),(p[0],back,p[1]),
                                      (n[0],back,n[1]),(n[0],front,n[1])],"steel")
        s.face("수거함 덮개 그늘",[(x,back,z+h),(p[0],back,p[1]),(n[0],back,n[1])],"black")
    from survey_model_details import lettering
    lettering(s,"수거함 앞 표기",x,front+.005,z+.44,.54,.13,(0,1),"의류수거함","chalk")


def weathered_wall(s):
    # Grey brick in the rear-gate model was sampled with a pillar in frame.
    # Give the existing 3.44 m wall its observed small, staggered bond.
    from campus_rear_gate import xy, level
    from random import Random
    rng = Random(4128)
    colors = ("4d4a40","5c564a","514d44","605b4f","555146")
    for index, color in enumerate(colors):
        PALETTE["rdv_wall_"+str(index)] = (color,.91)
    PALETTE["rdv_joint"] = ("34342f",.92)
    left, right = -3.8, -.36
    base = level(*xy((left+right)*.5,0))-.14
    def face(part, a, b, bottom, top, offset, mat):
        p, q = xy(a,offset), xy(b,offset)
        s.face(part,[(*q,bottom),(*p,bottom),(*p,top),(*q,top)],mat)
    face("후문 짧은 담 줄눈",left,right,base+.03,base+1.57,.170,"rdv_joint")
    for row in range(21):
        z = base+.037+row*.073
        for j in range(18):
            a = left+j*.216-(row%2)*.108
            l, r = max(left,a+.005), min(right,a+.211)
            if r-l<.023:continue
            face("후문 담장 작은 회갈색 벽돌",l,r,z,z+.065,
                 .176+rng.random()*.005,"rdv_wall_"+str(rng.randrange(len(colors))))


def apply(roots):
    s = Space(roots, "LAND", "4호관 뒤 골목의 전주와 후문 담장", (0, 0, 0))
    first = pole(s, "골목 초입 콘크리트 전주", -87.20, 123.72, 8.5)
    last = pole(s, "의류수거함 옆 콘크리트 전주", -67.47, 120.76, 8.5)
    # Only span the two verified poles. The attachments beyond the photographs
    # and the continuation to other streets have not been surveyed.
    for offset in (-.065, .065):
        def wire(t):
            return (first[0] + (last[0] - first[0]) * t,
                    first[1] + (last[1] - first[1]) * t + offset,
                    first[2] + (last[2] - first[2]) * t - .96 * t * (1 - t))
        for k in range(8):
            s.rod("두 전주 사이 전선", wire(k / 8), wire((k + 1) / 8), .013, "black", sides=5)
    # The two orange mirrors in these photos already belong to campus_rear_gate.
    collection_bin(s)
    weathered_wall(s)
    s.finish()

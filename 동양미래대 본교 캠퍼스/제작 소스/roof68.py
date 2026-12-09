"""Rooftop observations on VWorld's georeferenced national aerial mosaic.

Coordinates below are traced enlarged-image pixels, aligned to the cadastral
long face independently for each roof to compensate for roof-image parallax.
Roof installations are represented by their observed plan rather than a
guessed equipment height or guessed panel inclination.
"""
import math


def _roof_frame(h, origin, length_axis, depth_axis):
    """Map oblique image pixels to the main rectangular cadastral roof bay."""
    edge = max(
        (h.edge(i) for i in range(len(h.poly)) if h.edge(i)[3][1] < -.6),
        key=lambda e: e[2],
    )
    start, end, length, outward = edge
    ux, uy = (end[0] - start[0]) / length, (end[1] - start[1]) / length
    inward = (-outward[0], -outward[1])
    # The east end wall spans the depth of the main volume. H6's small west
    # projection is outside that main bay and is not used to stretch the roof.
    adj = min(range(len(h.poly)), key=lambda i: math.dist(h.poly[i], end))
    short = h.edge(adj)
    depth = sum((short[1][j]-short[0][j])*inward[j] for j in (0,1))
    ax, ay = length_axis
    bx, by = depth_axis
    det = ax*by - bx*ay

    def position(point):
        x, y = point[0]-origin[0], point[1]-origin[1]
        u, v = (x*by-y*bx)/det, (ax*y-ay*x)/det
        return (start[0]+u*length*ux+v*depth*inward[0],
                start[1]+u*length*uy+v*depth*inward[1])

    return position


def interpolate(a, b, fraction):
    return tuple(s+(e-s)*fraction for s,e in zip(a,b))


def surface(h, label, polygon, rgb, z):
    if sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(polygon,polygon[1:]+polygon[:1]))<0:
        polygon=list(reversed(polygon))
    h.face(label, [(x,y,z) for x,y in polygon], rgb)


def fill_quad(h, label, quad, rgb, dx, dy, z):
    a,b,c,d=quad
    ends = [interpolate(interpolate(a,d,v),interpolate(b,c,v),u)
            for u,v in [(dx[0],dy[0]),(dx[1],dy[0]),(dx[1],dy[1]),(dx[0],dy[1])]]
    surface(h,label,ends,rgb,z)


def build(h):
    if h.key=='H6':
        # Reference crop of campus_aerial.jpg (870,710)-(1360,1000) enlarged 2×.
        world=_roof_frame(h,(44,198),(743,169),(34,-146))
        roof=[world(q) for q in [(46,197),(785,364),(818,222),(80,54)]]
        surface(h,'옥상 중앙 피복',roof,'#a59f89',h.z1+.025)
        # Long (upper to lower) axis follows the grid; each has three dark
        # visible strips. The uncertain count of individual modules is omitted.
        arrays=[
            [(277,213),(395,143),(418,174),(300,246)],
            [(401,242),(521,170),(544,202),(425,275)],
            [(526,271),(648,197),(672,229),(550,305)],
            [(652,298),(775,225),(798,256),(676,332)],
        ]
        for i,pixels in enumerate(arrays,1):
            quad=[world(p) for p in pixels]
            name=f'옥상 사선 패널 {i}'
            surface(h,name+' · 테두리',quad,'#7c8283',h.z1+.065)
            for row in range(3):
                fill_quad(h,name+' · 패널 면',quad,'#384d59',
                          (.014,.986),((row+.052)/3,(row+.948)/3),h.z1+.082)
        # Independent 2025 S-Map top: dominant face 49.11 vs main roof 46.27 m.
        # Local detail reaches 49.53 m. Only the main top is mapped here; the
        # location of that small additional rise is not identified on the photo.
        cap=[world(p) for p in [(173,86),(270,108),(261,151),(164,130)]]
        h.prism('서쪽 옥탑 · 서울시 3D 주 상면',cap,h.z1,h.z1+2.84,'#b7b49e')
        for label,pixels,color in [
                ('서쪽 옥상 점상 설비열 A',[(89,138),(233,170),(231,181),(86,150)],'#777e77'),
                ('서쪽 옥상 점상 설비열 B',[(85,155),(231,189),(228,199),(81,167)],'#737d78'),
                ('서쪽 옥상 점상 설비열 C',[(81,174),(225,207),(223,216),(78,184)],'#747d78')]:
            surface(h,label,[world(p) for p in pixels],color,h.z1+.055)
        h.note('옥상 판독','서쪽 옥탑의 항공사진 중심은 X -139.1, Y 124.4m입니다. 서울 S-Map 2025에서 옥상 면 46.27m, 옥탑 주 상면 49.11m로 읽혀 2.84m 높이로 구현했습니다. 국소 최고 49.53m의 세부 단차 위치, 나머지 장비 높이, 패널 경사는 모름입니다.')
        h.note('옥상 영상','https://xdworld.vworld.kr/2d/Satellite/service/19/446907/203150.jpeg')
        h.note('옥탑 높이 자료','서울 S-Map 2025 3D 건물 · https://smap.seoul.go.kr/smap/ · https://smap1.eseoul.go.kr:5432/tile.sqlite/building_2025/10/543/480.wgl')
    elif h.key=='H8':
        # Crop of campus_aerial.jpg (1110,1100)-(1280,1255) enlarged 3×.
        # Aerial border agrees with S-Map's -96.5, 37.2 m raised roof feature.
        world=_roof_frame(h,(90,220),(220,57),(31,-124))
        mark=[world(p) for p in [(130,109),(171,119),(160,161),(120,151)]]
        h.prism('북서쪽 옥탑 · 서울시 3D 상면',mark,h.z1,h.z1+1.09,'#b7b6aa')
        fill_quad(h,'옥탑 위 직사각 내부',mark,'#a6a699',(.10,.90),(.10,.90),h.z1+1.098)
        h.note('옥상 판독','북서쪽 옥탑의 항공사진 중심은 X -96.4, Y 37.0m입니다. 서울 S-Map 2025에서 지붕 30.29m, 옥탑 31.38m로 읽혀 1.09m 높이로 구현했습니다. 용도는 모름입니다.')
        h.note('옥상 영상','https://xdworld.vworld.kr/2d/Satellite/service/19/446906/203152.jpeg')
        h.note('옥탑 높이 자료','서울 S-Map 2025 3D 건물 · https://smap.seoul.go.kr/smap/ · https://smap3.eseoul.go.kr:5432/tile.sqlite/building_2025/10/542/479.wgl')

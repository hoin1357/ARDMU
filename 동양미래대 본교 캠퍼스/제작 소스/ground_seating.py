"""Field-side timber seating traced in the 2019, 2022 and 2025 Seoul orthophotos.

Long and cross offsets are in the rectified reference pixels, about 0.239 m.
The 2025 ground photographs show four broad seating levels, smaller access
treads, the central deck railing and a row of planted trees. The smoothed DEM
supplies the relative vertical envelope rather than individual tread heights.

https://smap2.eseoul.go.kr:5432/tile.sqlite/ortho_2019/10/542/479.jpg
https://smap2.eseoul.go.kr:5432/tile.sqlite/ortho_25cm_2022/10/542/479.jpg
https://smap2.eseoul.go.kr:5432/tile.sqlite/ortho_drone_25cm_2025/10/542/479.jpg
https://m.blog.naver.com/money1950/224062473501
"""
from math import cos, sin, sqrt, pi


PITCH_Z = 12.37
STEP_HEIGHT = .19
PIXEL = .23898706521332963
COS = 555 / sqrt(555 ** 2 + 115 ** 2)
SIN = 115 / sqrt(555 ** 2 + 115 ** 2)
TIMBER = '#735744'
BOARD_SEAM = '#493b32'
RAILING = '#b5b7b2'
STAIRS = ((61, 67), (111.3, 117.1), (149.1, 155.1), (198.4, 204.4))
TREES = (
    (21.0, 1.48), (51.1, 1.58), (80.2, 1.42), (108.1, 1.66),
    (158.2, 1.32), (186.5, 1.39), (216.0, 1.67), (245.3, 1.48),
)


def uv(t, offset):
    """Longitudinal position and distance behind the turf face, in image pixels."""
    k = -.15 + .022 * t - offset
    return (-264 + t * COS - k * SIN, -32 + t * SIN + k * COS)


def xy(uv_point):
    u, v = uv_point
    return ((u - 362.) * PIXEL, (384.5 - v) * PIXEL)


SEATING_UV = [uv(*point) for point in
              [(-7.8,0), (249.2,0), (249.2,19.4), (17.,19.4),
               (17.,11.5), (-7.8,11.5)]]


def terrain_cap_uv(u, v):
    du, dv = u + 264., v + 32.
    t = du * COS + dv * SIN
    back = -.15 + .022 * t - (-du * SIN + dv * COS)
    depth = 11.5 if t < 17 else 19.4
    if -7.8 <= t <= 249.2 and 0 <= back <= depth:
        return PITCH_Z - .015
    return None


def polygon_uv(a, b, front, rear):
    return [uv(a, front), uv(b, front), uv(b, rear), uv(a, rear)]


def block(h, name, a, b, front, rear, bottom, top, color):
    h.prism(name, [xy(pt) for pt in polygon_uv(a, b, front, rear)], bottom, top, color)


def seating(g, a, b, width, fine):
    """A section of broad bleachers or its narrower intermediate treads."""
    rows = 8 if fine else 4
    half = .5 if fine else 1.
    for i in range(rows):
        front = 3.23 * half * i
        if front >= width:
            continue
        rear = width if i == rows - 1 else min(width, 3.23 * half * (i + 1))
        top = PITCH_Z + STEP_HEIGHT * half * (i + 1)
        label = '운동장 관람석 · 좁은 중간 계단' if fine else '운동장 관람석 · 목재 좌석'
        block(g.h, label, a, b, front, rear, PITCH_Z - .07, top, TIMBER)
        if fine:
            # Narrow yellow edge strips are visible in the 2025 ground photo.
            g.poly('운동장 관람석 · 계단 앞 표시', polygon_uv(a+.02,b-.02,front+.02,front+.20), top+.003, '#c3aa6f')
        else:
            seam = front + .65
            while seam < rear - .12:
                g.poly('운동장 관람석 · 판재 이음', polygon_uv(a+.01,b-.01,seam,seam+.035), top+.002, BOARD_SEAM)
                seam += .65


def central_deck(g):
    top = PITCH_Z + STEP_HEIGHT * 4
    block(g.h, '운동장 관람석 · 중앙 단상',117.1,149.1,0,19.4,PITCH_Z-.07,top,TIMBER)
    for n in range(1,30):
        k = .64*n
        g.poly('운동장 관람석 · 판재 이음',polygon_uv(117.15,149.05,k,k+.035),top+.002,BOARD_SEAM)
    # Three stretches are legible in both leaf-off imagery and the side view.
    uprights=set()
    for p,q in [((117.6,.4),(148.5,.4)),((117.6,.4),(117.6,8.)),((148.5,.4),(148.5,8.))]:
        a,b = uv(*p),uv(*q)
        for h in (.39,.74,1.04):
            g.bar3('운동장 중앙 단상 · 은색 난간',(*a,top+h),(*b,top+h),.038,RAILING)
        steps = 4 if p[1] == q[1] else 1
        for j in range(steps+1):
            t=j/steps
            point = (a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]))
            uprights.add(tuple(round(v,5) for v in point))
    for point in sorted(uprights):
        g.bar3('운동장 중앙 단상 · 은색 난간',(*point,top),(*point,top+1.05),.046,RAILING)


def canopy(g, num, centre, radius):
    top=PITCH_Z+4*STEP_HEIGHT
    x,y=xy(centre)
    g.h.prism('운동장 가로수 · 흙이 보이는 식재 홈',
              [(x-.44,y-.44),(x+.44,y-.44),(x+.44,y+.44),(x-.44,y+.44)],top+.002,top+.015,'#4e493a')
    label=f'운동장 관람석 가로수 {num:02d}'
    trunk=[(x+cos(i*pi/4)*.105,y+sin(i*pi/4)*.105) for i in range(8)]
    g.h.prism(label+' · 줄기',trunk,top+.008,top+4.2,'#695b48')
    # Ground photographs constrain the silhouette; individual branches, exact
    # tree height and species are deliberately unspecified.
    n=10
    verts=[(x,y,top+2.4)]
    angles=(.40, .98, 1.65, 2.23, 2.71)
    for j,theta in enumerate(angles):
        for i in range(n):
            phi=2*pi*i/n + .12*(j%2)+.5*num
            r=radius*sin(theta)*(1+.075*sin(3*phi+num))
            verts.append((x+r*cos(phi),y+r*sin(phi)*.94,top+4.95-2.55*cos(theta)))
    apex=len(verts)
    verts.append((x,y,top+7.5))
    faces=[(0,1+(i+1)%n,1+i) for i in range(n)]
    for j in range(len(angles)-1):
        a=1+j*n
        faces.extend([(a+i,a+(i+1)%n,a+n+(i+1)%n,a+n+i) for i in range(n)])
    start=1+(len(angles)-1)*n
    faces.extend([(start+i,start+(i+1)%n,apex) for i in range(n)])
    colors=('#7d9362','#819868','#758c5f')
    g.h.mesh(label+' · 수관 단순화',verts,faces,colors[(num-1)%len(colors)])


def build(g):
    marks=[-7.8,17.,61.,67.,111.3,117.1,149.1,155.1,198.4,204.4,249.2]
    for a,b in zip(marks,marks[1:]):
        if a==117.1:
            central_deck(g)
            continue
        width=11.5 if b<=17 else 19.4
        seating(g,a,b,width,(a,b) in STAIRS)
    for i,(t,radius) in enumerate(TREES,1):
        canopy(g,i,uv(t,14.9),radius)
    g.h.note('운동장 관람석 근거','서울 S-Map 2019·2022·2025 정사사진, 2025.10.31 현장사진 https://m.blog.naver.com/money1950/224062473501 · 보이는 네 단과 중앙 단상, 가로수 8곳을 표시. 단 높이는 데크와 지형의 차로 맞춘 비례값. 줄기 중심과 수종·수고는 모름.')

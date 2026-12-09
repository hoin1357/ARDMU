"""Hall 8 roof courts digitized in the common campus frame.

Sources: Seoul S-Map 25 cm 2025 orthophoto, independently compared with VWorld
z19 and Seoul 2022. The school publication, printed page 33, supplies the ground
view of the basketball goals and the tall ball-stop net.
https://smap2.eseoul.go.kr:5432/tile.sqlite/ortho_drone_25cm_2025/10/542/479.jpg
https://smap2.eseoul.go.kr:5432/tile.sqlite/ortho_25cm_2022/10/542/479.jpg
https://www.dongyang.ac.kr/bbs/dmu/758/61351/download.do#page=18
https://www.dongyang.ac.kr/CrossEditor/binary/images/000047/노들체전12수정.jpg
https://www.dongyang.ac.kr/CrossEditor/binary/images/000047/노들체전10.jpg
https://www.dongyang.ac.kr/CrossEditor/binary/images/000047/노들체전11.jpg

Only the top view constrains line and frame positions. Paint and post
thicknesses below a source pixel are drawn for legibility. Goal/post heights
are photographic proportions, not a measured elevation. Mesh has no collision.
"""
from math import cos, pi, sin


def source_uv(x, y):
    # 2x display of a registered 25-cm Seoul image with this site-frame corner.
    return x * .5 - 400, y * .5 - 120


def photo_plane(nw, ne, sw, width, height):
    """Convert coordinates on a rectified photograph back to site-frame UV."""
    def to_uv(x, y):
        sx = nw[0] + (ne[0]-nw[0])*x/width + (sw[0]-nw[0])*y/height
        sy = nw[1] + (ne[1]-nw[1])*x/width + (sw[1]-nw[1])*y/height
        return source_uv(sx, sy)
    return to_uv


# Soccer corners are on the white boundary stripe, basketball on the blue surface.
pitch_uv = photo_plane((292,191.5),(857.5,324),(217.8,517),584,334)
court_uv = photo_plane((112,113),(247,143),(57,349),300,490)
WHITE = '운동장 경기선'
STEEL = '운동장 밝은 프레임'
COURT_RIM = '농구장 적갈색'


def box2(x0, y0, x1, y1):
    return [(x0,y0), (x1,y0), (x1,y1), (x0,y1)]


def arc(cx, cy, rx, ry, start, end, count=32):
    angles = [(start + (end-start)*i/count)*pi/180 for i in range(count+1)]
    return [(cx+rx*cos(t), cy+ry*sin(t)) for t in angles]


def draw_pitch(g, base):
    def poly(name, points, level, mat):
        g.poly(name, [pitch_uv(x,y) for x,y in points], level, mat)
    def line(name, points, level, closed=False):
        g.line(name, [pitch_uv(x,y) for x,y in points],.115,level,WHITE,closed)

    # The aerial survey identifies the grass edge separately from the white line.
    poly('8호관 옥상 · 축구장 인조잔디',
         [(-17,-9),(604,-9),(605,347),(-15,346)],base+.025,'축구장 잔디')
    # Only slight bands are present on the drone image. They alternate at 34 px.
    for a,b in ((5,39),(74,108),(142,177),(212,247),(279,313),
                (347,382),(416,451),(485,519),(553,585)):
        poly('축구장 · 잔디 색띠',box2(a,-7,b,345),base+.036,'축구장 잔디 색띠')
    z=base+.055
    line('축구장 · 경계와 중앙선',box2(0,0,584,334),z,True)
    line('축구장 · 경계와 중앙선',[(292,0),(292,334)],z)
    line('축구장 · 중앙 원',arc(292,167,58.5,59,0,360,72)[:-1],z,True)
    for cx in (92,492):
        poly('축구장 · 페널티 지점',arc(cx,167,1.15,1.15,0,360,12)[:-1],
             z+.002,WHITE)
    for east in (False,True):
        def end(x): return 584-x if east else x
        for depth,y0,y1 in ((104,38.5,295),(36.5,105.5,229)):
            line('축구장 · 페널티 구역과 골 구역',[(end(0),y0),(end(depth),y0),
                 (end(depth),y1),(end(0),y1)],z)
        # Three points were independently read on each penalty arc.
        sampled=arc(72,167,57,57,-55.7,55.7,24)
        line('축구장 · 페널티 아크',[(end(x),y) for x,y in sampled],z)
    for x,y,start in ((0,0,0),(584,0,90),(584,334,180),(0,334,270)):
        line('축구장 · 코너 원호',arc(x,y,7,7,start,start+90,12),z)

    # Goal padding, the mesh and ball-stop uprights are visible in the school's
    # 2025 sports day images. The spacing of the fine goal mesh is illustrative.
    def bar(name,p1,z1,p2,z2,width=.084,mat=STEEL):
        g.bar3(name,(*pitch_uv(*p1),base+z1),(*pitch_uv(*p2),base+z2),width,mat)
    for face,back in ((0,-12),(584,597)):
        label='축구장 · 골대 프레임'
        for y in (135,199):
            bar(label,(face,y),.06,(face,y),2.45)
            bar('축구장 · 진청색 골대 보호대',(face,y),.06,(face,y),2.22,
                .165,'축구장 골대 보호대')
            bar(label,(face,y),2.45,(back,y),1.96)
            bar(label,(back,y),1.96,(back,y),.06)
            bar(label,(back,y),.06,(face,y),.06)
        bar(label,(face,135),2.45,(face,199),2.45)
        bar(label,(back,135),.06,(back,199),.06)
        bar(label,(back,135),1.96,(back,199),1.96,.03)
        for y in range(135,200,2):
            bar('축구장 · 골망',(face,y),2.45,(back,y),1.96,.013,WHITE)
            bar('축구장 · 골망',(back,y),1.96,(back,y),.065,.013,WHITE)
        for step in range(1,9):
            z_net=.06+step*.21
            bar('축구장 · 골망',(back,135),z_net,(back,199),z_net,.013,WHITE)
            for y in (135,199):
                bar('축구장 · 골망',(back,y),z_net,(face,y),z_net,.013,WHITE)
    # Posts along the high south-side end are located in Seoul's 2022
    # orthophoto by the discrete upright shadows. Only this leg and the visibly
    # supported eastern goal section have enough detail for these frame members.
    rail=[(x,347) for x in (302,340,377,415,453,491,529,566,603)]
    goal_end=[(604,y) for y in (117,136,155,174,193,212)]
    for run in (rail,goal_end):
        for pos in run:
            bar('축구장 · 방구망 기둥',pos,.07,pos,4.97,.096,'축구장 방구망 지주')
        for level,weight in ((1.48,.044),(3.12,.044),(4.97,.083)):
            bar('축구장 · 방구망 가로대',run[0],level,run[-1],level,weight,
                '축구장 방구망 지주')


def court_markings(g, z):
    """Continuous painted curves visible in campus survey photo 48."""
    def line(name, points, closed=False):
        g.line('농구장 · '+name, [court_uv(x,y) for x,y in points], .055, z, WHITE, closed)

    line('외곽 경기선',box2(12,18,288,473),True)
    line('중앙선',[(12,246),(288,246)])
    line('중앙원',arc(150,246,33,32,0,360,96)[:-1],True)
    for far in (False,True):
        def mirror(points):
            return [(x,491-y if far else y) for x,y in points]
        line('자유투 구역선',mirror([(106,20),(106,118),(194,118),(194,20)]))
        line('자유투 반원',mirror(arc(150,117,33,32,0,180,66)))
        # Join the straight sidelengths to the ends of the arc in one ribbon.
        arc_points=arc(150,59,121,100,0,180,100)
        line('3점선',mirror([(271,19),*arc_points,(29,19)]))


def draw_basketball(g, base):
    def poly(name,points,level,mat):
        g.poly(name,[court_uv(x,y) for x,y in points],level,mat)
    z=base+.063
    poly('8호관 옥상 · 농구장 청색 바닥',box2(0,0,300,490),
         base+.03,'농구장 옅은 청색')
    poly('농구장 · 남색 경기 면',box2(12,18,288,473),
         base+.039,'농구장 진청색')
    court_markings(g,z)
    for far in (False,True):
        def end(y): return 491-y if far else y
        def mirrored(points): return [(x,end(y)) for x,y in points]
        for x0,x1 in ((105,117),(181,194)):
            poly('농구장 · 붉은 띠',mirrored(box2(x0,20,x1,118)),base+.045,COURT_RIM)
        poly('농구장 · 자유투 구역',mirrored(box2(117,20,181,118)),base+.047,'농구장 옅은 청색')
        # Ground photo shows a pale single mast, board frame and red hoop.
        def bar(name, x1,y1,h1, x2,y2,h2, width, mat):
            g.bar3(name,(*court_uv(x1,end(y1)),base+h1),
                   (*court_uv(x2,end(y2)),base+h2),width,mat)
        label='농구장 · 골대 지주'
        bar(label,150,8,.06,150,8,2.95,.14,STEEL)
        bar(label,150,8,2.95,150,28,3.33,.1,STEEL)
        label='농구장 · 투명 보드 테두리'
        for x in (133.5,166.5):
            bar(label,x,29,2.96,x,29,3.99,.055,STEEL)
        for high in (2.96,3.99):
            bar(label,133.5,29,high,166.5,29,high,.055,STEEL)
        for x in (144.5,155.5):
            bar(label,x,29.4,3.06,x,29.4,3.47,.034,WHITE)
        for high in (3.06,3.47):
            bar(label,144.5,29.4,high,155.5,29.4,high,.034,WHITE)
        ring=mirrored(arc(150,34.2,4.1,4.1,0,360,24)[:-1])
        g.line('농구장 · 붉은 림',[court_uv(x,y) for x,y in ring],
               .044,base+3.05,'농구장 림')


def build(g, base=12.37, basketball_base=12.67):
    # S-Map terrain in the pitch center is 25.99 m. Three useful basketball
    # corners have 26.26–26.31 m. Subtract the shared 13.62 m site datum.
    # The court decks are flat working surfaces. Local slope is unmeasured.
    palette={'축구장 잔디':(.225,.364,.287), '축구장 잔디 색띠':(.25,.389,.305),
             '농구장 진청색':(.22,.33,.46), '농구장 옅은 청색':(.44,.56,.65),
             COURT_RIM:(.53,.326,.29), '농구장 림':(.68,.30,.22),
             WHITE:(.86,.87,.83), STEEL:(.78,.80,.79),
             '축구장 골대 보호대':(.14,.22,.36),'축구장 방구망 지주':(.48,.50,.49)}
    for key,srgb in palette.items():
        g.material(key,srgb)
    draw_pitch(g,base)
    draw_basketball(g,basketball_base)

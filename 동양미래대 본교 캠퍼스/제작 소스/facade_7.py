"""Hall 7. Front measured from the university photo, its canopy and 2025 orthophoto."""
from itertools import groupby
from math import cos, hypot, pi, sin
from campus_dem import ground_z


FRONT_PHOTO = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus8-1.jpg'
UPPER_PHOTO = 'https://i.ytimg.com/vi/ZsyazdveeJI/maxresdefault.jpg'
MAP_PHOTO = 'https://smap.seoul.go.kr/'
COURT_PLAN = 'https://www.dongyang.ac.kr/bbs/dmu/699/62644/download.do#page=4'
CANOPY_BACK = .15  # Set the rear edge 10 mm into the .16 m stone facing.

# Mask of the light letters on the actual blue canopy, sampled at 52 pixels wide.
LETTERS = """
..############......................................
..#############.....................................
...........###......................................
...........###......................................
..........###..........######.......########..##....
..........##...........######.......########..##....
.........###..............................##..##....
.........###........############..........##..##....
........###..............##...........##..##..##....
........###............#####..........##..##..####..
.......###...........#########........##......##....
.......###...........##......##....#.########.##....
......####...........##.....###....##########.##....
......###.............########................##....
......###...............###...........#.......##....
......###................##..........##.............
.....###...........##############....##.............
.....###...........##############....###########....
.....###.............................###########....
""".strip().splitlines()


class Front:
    """Coordinates in meters. Right when viewed from the courtyard is true plan north."""
    def __init__(self, hall):
        self.h = hall
        # VWorld south/north wall corners bracketing the east canopy. Its centre is
        # independently visible at (u≈152, v≈298) in the 2025 Seoul ortho crop.
        self.axis = (-.99 / hypot(.99, 35.63), 35.63 / hypot(.99, 35.63))
        self.normal = self.axis[1], -self.axis[0]
        self.origin = (-147.60, 161.42)
        self.grade = ground_z(-145.90,161.40)

    def point(self, u, z, out):
        return (self.origin[0] + self.axis[0]*u + self.normal[0]*out,
                self.origin[1] + self.axis[1]*u + self.normal[1]*out,
                self.grade + z)

    def skin(self, name, u0, u1, z0, z1, color, out):
        self.h.face(name, [self.point(u,z,out) for u,z in
                           ((u0,z0),(u1,z0),(u1,z1),(u0,z1))], color)

    def solid(self, name, shape, back, front, color):
        points = [self.point(u,z,depth) for depth in (back,front) for u,z in shape]
        n = len(shape)
        faces = [tuple(reversed(range(n))), tuple(range(n,2*n))]
        faces += [(i, (i+1)%n, n+(i+1)%n, n+i) for i in range(n)]
        self.h.mesh(name, points, faces, color)


def window(f, u, level, step, width, small_middle=False):
    low = [0.83, 0.83, 0.68, 1.11, 1.11][level] + step*level
    height = [1.4,1.4,2.04,1.27,1.27][level]
    if small_middle:
        low += .59
        height = 1.22
    l, r = u - width/2, u + width/2
    f.skin('중정 쪽 창 주위',l-.055,r+.055,low-.055,low+height+.055,'697274',.235)
    f.skin('중정 쪽 반사 유리',l,r,low,low+height,'527d84',.25)
    for k in range(1,4):
        pos = l + width*k/4
        f.skin('중정 쪽 은색 창틀',pos-.027,pos+.027,low,low+height,'c0c6bd',.26)
    transom = low + height*(.48 if level != 2 else .33)
    f.skin('중정 쪽 은색 창틀',l,r,transom-.024,transom+.024,'bec7c3',.263)
    if level <= 1:
        for k in range(1,21):
            pos = l+width*k/21
            f.skin('하층 창의 세로 금속살',pos-.013,pos+.013,low,low+height,'b7c2bf',.284)
        f.skin('아래층 창의 가로 금속살',l,r,low+.18,low+.208,'bec8c3',.285)
    elif level == 2 and not small_middle:
        for z in (low+.10,low+.44,low+.76):
            f.skin('큰 창 앞 세 줄 난간',l,r,z,z+.044,'697b7a',.326)


def lower_masonry(f, left, right, step):
    f.skin('중정에서 확인한 회색 석재 벽',left,right,0,2*step,'c0beb5',.16)
    # Eight upper bays are visible in the 2025 city oblique facade, including
    # the door axis. The university photo resolves the mortar and the lower windows.
    pitch = 4.50
    for boundary in (-2.5,-1.5,-.5,.5,1.5,2.5,3.5,4.5,5.5):
        mid = boundary*pitch
        l,r = max(left,mid-.50), min(right,mid+.50)
        if r<=l:
            continue
        f.skin('붉은 벽돌 세로 기둥',l,r,.95,2*step-.48,'a57064',.19)
        for level in range(2):
            z=step*level
            f.skin('벽돌 기둥 회색 가로줄',l,r,z+1.17,z+1.32,'bcbab0',.205)
            f.skin('벽돌 기둥 회색 가로줄',l,r,z+2.10,z+2.24,'bcbab0',.205)
        for row in range(62):
            z=.97+.091*row
            if z>2*step-.49:
                break
            if any(step*k+a<z<step*k+b for k in (0,1) for a,b in ((1.16,1.33),(2.09,2.25))):
                continue
            f.skin('현관 부근 벽돌 줄눈',l,r,z,z+.012,'b9a196',.197)
    f.skin('상하층 사이 벽돌띠',left,right,2*step-.53,2*step,'a47568',.199)
    for z in (2*step-.32,2*step-.07):
        f.skin('상하층 사이 벽돌띠 줄눈',left,right,z,z+.014,'d1b8a9',.203)


def wooded_side(h):
    """The west elevation recedes down the slope. Stations are read from LOD3 UVs."""
    def point(y,z,offset=.0):
        x=-163.93-(y-149.23)*1.02/37.47
        return (x-offset,y,z)
    def panel(label, y1, y2, z1, z2, color, off):
        h.face(label,[point(y2,z1,off),point(y1,z1,off),point(y1,z2,off),point(y2,z2,off)],color)
    # Follow the mapped bank under the wall; a single floating straight bottom
    # would leave the lower-level window line hanging above the southwest ground.
    stations=(149.23,155,160,165,170,175,180,186.70)
    for a,b in zip(stations,stations[1:]):
        a0=ground_z(-166,a)-.10;b0=ground_z(-166,b)-.10
        h.face('수림 쪽 회베이지색 외장',
               [point(b,b0,.10),point(a,a0,.10),point(a,h.z1-.10,.10),point(b,h.z1-.10,.10)],
               'aeaa93')
    for bottom,top in ((20.66,21.55),(24.00,25.12),(27.78,28.97),(31.40,32.66),(35.10,36.39),(39.30,40.04)):
        # The lowest band appears only above the exposed south portion.
        panel('수림 쪽 푸른 회색 층간 띠',149.23,170 if bottom<21 else 186.65,
              bottom,top,'667c85',.145)
    centres=(178.87,174.37,169.87,165.37,160.87,156.37)
    for num, mid_z in enumerate((23.30,26.83,30.32,34.17,37.92)):
        for centre in centres:
            if num==0 and centre==156.37: continue  # covered in the photo
            dz=.71 if num==2 else .46
            panel('수림 쪽 가로 창',centre-1.67,centre+1.67,mid_z-dz,mid_z+dz,'566363',.17)
            panel('수림 쪽 창 가운데 프레임',centre-.027,centre+.027,mid_z-dz,mid_z+dz,'808b87',.183)
        # Narrower openings at the southern end can be picked out on all levels.
        panel('수림 쪽 짧은 가로창',150.57,152.49,mid_z-.18,mid_z+.18,'686859',.17)
    panel('수림 쪽 북단 가운데 층 창',181.98,184.55,29.84,30.70,'697168',.17)
    for centre in (160.87,156.37,151.8):
        panel('수림 쪽 아래층 노출창',centre-1.57,centre+1.57,18.95,20.32,'4e5552',.17)
    for y in (154.5,163.48,172.5,181.52):
        bottom=max(18.48,ground_z(-166,y))
        panel('수림 쪽 수직 이음',y-.075,y+.075,bottom,h.z1-.15,'737c73',.18)


def sign_and_door(f):
    # Front width and elevation come from the relative proportions of the 451 px
    # canopy, 289 px doorway and 153 px blue sculpture in the same rectified photo.
    f.skin('현관 문틀',-1.64,1.64,.04,2.36,'aeafa4',.29)
    f.skin('현관 유리',-1.57,1.57,.08,2.32,'50635b',.30)
    for pos in (-.78,0,.78):
        f.skin('현관 금속 프레임',pos-.034,pos+.034,.08,2.32,'c2bda9',.32)
    f.skin('현관 가로 프레임',-1.57,1.57,1.09,1.16,'c1baa5',.326)
    f.solid('7호관 현관 청회색 차양',[(-2.48,2.38),(2.48,2.38),(2.48,3.16),(-2.48,3.16)],
            CANOPY_BACK,1.86,'678193')
    px=.026
    for row, line in enumerate(LETTERS):
        for char, cells in groupby(enumerate(line),lambda p:p[1]):
            run=list(cells)
            if char=='#':
                a,b=run[0][0],run[-1][0]+1
                z=3.03-row*px
                f.skin('차양의 흰색 7호관 글자',(a-26)*px,(b-26)*px,z-px,z,'eeeae1',1.867)
    # Trace the blue freestanding 7 in campus8-1.jpg, excluding its shadow.
    outline=[(-.78,1.77),(-.66,1.85),(.42,1.85),(.66,1.74),(.78,1.53),
             (.78,1.02),(.70,.85),(.32,.51),(.30,0),(-.17,0),(-.17,.58),
             (-.12,.72),(.33,1.14),(.33,1.37),(-.64,1.37),(-.78,1.49)]
    f.solid('정원 쪽 파란 숫자 7',[(u+6.58,z+.035) for u,z in outline],.95,1.13,'174bb6')


def join_entrance_canopy(roots):
    """Seat the original canopy's rear edge against the stone on registered models."""
    from mathutils import Vector

    canopy = next(o for o in roots['H7'].children_recursive if o.get('부위') == '7호관 현관 청회색 차양')
    front = Front(None)
    normal = Vector((*front.normal, 0))
    origin = Vector((*front.origin, 0))
    vertices = [(v, canopy.matrix_world @ v.co) for v in canopy.data.vertices]
    rear = min((p - origin).dot(normal) for _, p in vertices)
    if abs(rear - CANOPY_BACK) < .001:
        return CANOPY_BACK
    if abs(rear - .21) > .001:
        raise ValueError(f'Unrecognised Hall 7 canopy registration: {rear:.4f} m')
    inv = canopy.matrix_world.inverted()
    for vertex, point in vertices:
        if abs((point - origin).dot(normal) - rear) < .001:
            vertex.co = inv @ (point + normal * (CANOPY_BACK - rear))
    canopy.data.update()
    return CANOPY_BACK


def entrance_planting(f):
    # The clipped crown groups are separate in the front photo. Their depth
    # behind the photo plane is not measurable; use a common shallow profile.
    def foliage(u, out, z, radius, depth, height):
        vertices=[]; faces=[]; sides=14
        for elevation,scale in ((-.48,.18),(-.34,.68),(-.07,1.0),(.22,.89),(.41,.56),(.49,.20)):
            for i in range(sides):
                angle=2*pi*i/sides
                vertices.append(f.point(u+radius*scale*cos(angle),
                                        z+elevation*height,out+depth*scale*sin(angle)))
        faces.append(tuple(range(sides)))
        for row in range(5):
            for i in range(sides):
                a=row*sides+i; b=row*sides+(i+1)%sides
                faces.append((a,a+sides,b+sides,b))
        faces.append(tuple(reversed(range(5*sides,6*sides))))
        f.h.mesh('현관 옆 전정한 수목 · 사진 윤곽',vertices,faces,'54713a')
    f.solid('현관 옆 수목 줄기',[(3.33,.03),(3.50,.03),(3.56,2.80),(3.40,2.80)],
            1.17,1.34,'746856')
    for u,z,r,d,h in ((3.19,.58,1.02,.47,.72),(3.59,1.18,1.08,.55,.88),
                       (3.24,1.88,1.14,.60,.96),(3.71,2.59,1.30,.64,1.04),
                       (3.42,3.39,1.24,.60,1.07),(3.30,3.84,1.17,.58,1.14)):
        foliage(u,1.16,z,r,d,h)


def register_court_passage(roots, space, west, ceiling, end):
    """Fit the rounded link's underside to the roof and grounded wall filmed at 00:10–26."""
    import json
    from pathlib import Path
    import bpy
    from mathutils import Vector

    root=roots["H7"]
    label="6호관 쪽 둥근 연결동 · 외곽"
    body=next(ob for ob in root.children_recursive if ob.get("부위")==label)
    if body.get("court_passage_registered"):
        return
    parts=json.loads(Path(__file__).with_name("footprints-main.json").read_text(encoding="utf-8-sig"))["buildings"]["H7"]["parts"]
    part=next(p for p in parts if p["part"]=="south_lower_link")
    ox,oy,oz=space.origin
    ring=[((x-ox)*space.cs+(y-oy)*space.sn,-(x-ox)*space.sn+(y-oy)*space.cs) for x,y in part["polygon"]]
    if sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(ring,ring[1:]+ring[:1]))<0:
        ring.reverse()

    def clip(poly,axis,cut,direction):
        kept=[]
        for a,b in zip(poly,poly[1:]+poly[:1]):
            da=(a[axis]-cut)*direction; db=(b[axis]-cut)*direction
            if da>=0:kept.append(a)
            if da*db<0:
                t=da/(da-db)
                kept.append(tuple(a[j]+t*(b[j]-a[j]) for j in (0,1)))
        return kept

    front=clip(ring,0,end,-1)
    rear=clip(ring,0,end,1)
    # Split the rear outline at the transverse change of soffit as well,
    # so each interface has precisely one exposed vertical face.
    rear_with_join=[]
    for a,b in zip(rear,rear[1:]+rear[:1]):
        rear_with_join.append(a)
        if (a[1]-west)*(b[1]-west)<0:
            t=(west-a[1])/(b[1]-a[1])
            rear_with_join.append((a[0]+t*(b[0]-a[0]),west))
    back_base=part["grade_z"]-oz; top=part["roof_z"]-oz
    sections=[("",rear_with_join,back_base),("통로 상부",clip(front,1,west,-1),ceiling),
              ("계단 서측 접지부",clip(front,1,west,1),0.)]
    oldmesh=body.data
    mat=oldmesh.materials[0]
    inverse=body.matrix_world.inverted()
    for key,outline,low in sections:
        target=body
        if key:
            target=body.copy()
            target.name=body.name+" · "+key
            target["부위"]=label+" · "+key
            body.users_collection[0].objects.link(target)
        verts=[];faces=[]
        def face(points):
            first=len(verts)
            verts.extend(inverse@Vector(space.world(*p)) for p in points)
            faces.append(tuple(range(first,len(verts))))
        face([(*p,low) for p in reversed(outline)])
        for a,b in zip(outline,outline[1:]+outline[:1]):
            high=top
            if max(abs(a[0]-end),abs(b[0]-end))<1e-6:
                high=(0. if (a[1]+b[1])/2>west else ceiling) if not key else back_base
            elif max(abs(a[1]-west),abs(b[1]-west))<1e-6 and key:
                high=ceiling if key=="계단 서측 접지부" else 0.
            if high>low+1e-5:
                face([(*a,low),(*b,low),(*b,high),(*a,high)])
        data=bpy.data.meshes.new(target["부위"])
        data.from_pydata(verts,[],faces);data.materials.append(mat);data.update()
        target.data=data
    if not oldmesh.users:bpy.data.meshes.remove(oldmesh)
    body["court_passage_registered"]=True


def lower_link(h):
    for part in h.data.get('parts',[]):
        names={'south_lower_link':'6호관 쪽 둥근 연결동','north_lower_tip':'북쪽의 낮은 돌출부'}
        label=names.get(part.get('part'))
        if not label:
            continue
        top=part.get('roof_z')
        if top is not None:
            base=part.get('grade_z')
            if base is None:
                base=min(ground_z(x,y) for x,y in part['polygon'])
            h.shell(part['polygon'],base,top,label=label,wall='#c3c3bd',roof='#a9a799')
        else:
            h.face(label+' 윤곽 · 지붕 높이 모름',
                   [(x,y,h.z0+.035) for x,y in part['polygon']],'a9a799')
    # Tall glazed strip at the join is legible separately from the lower roof.
    # City model surface points for y=145.7..149.4 and zAbs=40..52.
    def panel(name,l,r,b,t,offset,color):
        h.face(name,[(-156.74+.155*(y-145.7)+offset,y,z)
                     for y,z in ((l,b),(r,b),(r,t),(l,t))],color)
    panel('남단 연결동의 수직 유리띠',145.84,149.54,24.22,38.68,.20,'39616a')
    for k in range(5):
        y=145.88+k*.89
        panel('연결동 유리띠 창틀',y-.035,y+.035,24.22,38.68,.22,'a1afad')
    for k in range(12):
        z=24.36+1.28*k
        panel('연결동 유리띠 창틀',145.84,149.54,z,z+.046,.22,'99a8a4')


def roof(h):
    # Seoul 2025 leaf-off orthophoto. It is rectified in the shared XY grid
    # to .16 m/px at (-171,209); trace the membrane, parapet and visible strips.
    def point(u,v,z):
        return (-171+.16*u,209-.16*v,h.z1+z)
    ring=[(41,139),(141,139),(147,369),(85,371),(57,371),(47,370)]
    h.face('항공사진에서 보이는 회갈색 주 지붕',
           [point(u,v,.022) for u,v in reversed(ring)],'aaa69a')
    for a,b in zip(ring,ring[1:]+ring[:1]):
        d=(b[0]-a[0],b[1]-a[1]); ln=hypot(*d)
        if ln<6: continue
        dx,dy=-d[1]/ln*1.35,d[0]/ln*1.35
        pts=[a,b,(b[0]+dx,b[1]+dy),(a[0]+dx,a[1]+dy)]
        h.face('지붕 가장자리의 밝은 마감',[point(x,y,.034) for x,y in reversed(pts)],'d3cfc4')
    for a,b in [((53,216),(57,292)),((60,217),(64,291)),
                ((109,273),(114,289)),((110,292),(115,306))]:
        l,t=a; r,d=b
        h.face('지붕 위 항공사진에서 보이는 띠 · 높이 미확인',
               [point(x,y,.047) for x,y in ((l,t),(l,d),(r,d),(r,t))],'737369')
    # LOD3 elevations relative to the same plaza datum. The footprint is traced
    # independently from the visible cap, not expanded to the LOD sample bbox.
    cap=[(-161.20,145.70),(-156.85,145.62),(-156.45,149.64),(-161.12,149.72)]
    h.shell(cap,37.86,43.63,label='본체와 남측 연결동 사이 옥탑',
            wall='#b8b8ab',roof='#a7a694')


def build(h):
    if h.key!='H7':
        return
    f=Front(h)
    step=(h.z1-f.grade)/5
    pitch=4.50
    left,right=-2.5*pitch,5.5*pitch
    lower_masonry(f,left,right,step)
    f.skin('중정 쪽 밝은 상부 벽',left,right,2*step,h.z1-f.grade-.08,'c6c2aa',.16)
    f.skin('3층 짙은 회색 도장',left,-.47*pitch,2*step+.14,3*step-.45,'888a89',.185)
    f.skin('4층 녹색 도장',.49*pitch,1.50*pitch,3*step+.59,4*step-.40,'8caea0',.185)
    f.skin('5층 녹색 도장',-.48*pitch,1.50*pitch,4*step+.59,5*step-.45,'87a99a',.185)
    f.skin('북단 회색 도장',4.51*pitch,right,4*step+.75,5*step-.39,'a2a69f',.185)
    for level in range(5):
        for bay in range(-2,6):
            if level==0 and bay not in (-2,-1,1): continue  # trees obscure the right-hand lower bays
            window(f,bay*pitch,level,step,3.40 if level==2 else 3.18,level==2 and bay in (-2,5))
    sign_and_door(f)
    entrance_planting(f)
    roof(h)
    lower_link(h)
    wooded_side(h)
    h.note('현관과 낮은 창',FRONT_PHOTO)
    h.note('마당 쪽 위층 사진',UPPER_PHOTO)
    h.note('건물 배치도',COURT_PLAN)
    h.note('지붕 판독','서울 S-Map 2025년 25cm 항공사진. '+MAP_PHOTO)
    h.note('옥탑 높이','서울시 2025 LOD3. 남쪽 연결동 지붕 표고 51.48m, 옥탑 표고 최대 57.25m. https://smap1.eseoul.go.kr:5432/tile.sqlite/building_2025/10/543/480.wgl')
    h.note('도시 입면 영상','서울 S-Map 2025 LOD3 동·서 입면. https://smap1.eseoul.go.kr:5432/tile.sqlite/building_2025/10/543/480.jpg')
    h.note('사진 판독 범위','중정 쪽 윗줄 8칸, 반대편의 층간 띠와 가로창, 그늘에 묻히지 않은 구간을 반영. 세부 치수는 사진 비례.')
    h.note('미확인','나무에 가린 1층의 나머지 창, 어두운 북쪽 끝벽과 인접한 동에 가린 면, 지붕 설비 용도·높이, 실제 문턱의 측량 표고.')

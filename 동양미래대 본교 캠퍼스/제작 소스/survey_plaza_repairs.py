"""Street-level survey of Hall 2's recessed courtyard, November photos 22–26 and 90–91."""
from math import cos, sin, tau
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
from mathutils.bvhtree import BVHTree

from campus_dem import ground_z
from survey_geometry import Space, material


ASSETS = Path(__file__).with_name("survey_plaza_assets")


def terrain(land):
    vertices, faces = [], []
    for obj in land.children_recursive:
        label = obj.get("부위", "")
        if obj.type != "MESH" or not (label.startswith("지면 ·") or "벽 밑 보도 접합" in label):
            continue
        bounds=[obj.matrix_world@Vector(p) for p in obj.bound_box]
        if (min(p.x for p in bounds)>93 or max(p.x for p in bounds)<60
                or min(p.y for p in bounds)>85 or max(p.y for p in bounds)<62):
            continue
        for poly in obj.data.polygons:
            pts = [obj.matrix_world @ obj.data.vertices[i].co for i in poly.vertices]
            if (min(p.x for p in pts) > 93 or max(p.x for p in pts) < 60
                    or min(p.y for p in pts) > 85 or max(p.y for p in pts) < 62):
                continue
            idx = len(vertices)
            vertices.extend(pts)
            faces.append(tuple(range(idx, idx + len(pts))))
    tree = BVHTree.FromPolygons(vertices, faces) if faces else None

    def height(x, y):
        hit = tree.ray_cast((x, y, 15), (0, 0, -1), 9)[0] if tree else None
        return hit.z if hit is not None else ground_z(x, y)
    return height


def yard_stairs(s, height):
    # The light band in the orthophoto is the broad flight, between the two
    # planted edges. At its top the 3rd hall apron is 2.3 m above the yard.
    x0, x1 = 64.38, 70.53
    y0, y1 = 70.18, 78.56
    count = 16
    # Photo 22 faces along the uninterrupted amber strip between the door on
    # the left and stairs on the right. Do not run stair noses up to the door.
    upper = 12.54
    for i in range(42):
        a=68.35+i*.5; b=a+.5
        def deck(y):
            transition=max(0,70.18-y, y-79.0)
            return max(height(63.0,y)+.025,upper-.13*transition)
        s.face("계단 위 유리 회랑으로 이어지는 보도",
               [(62.575,a,deck(a)),(x0,a,deck(a)),(x0,b,deck(b)),(62.575,b,deck(b))],"basket_paving","walk_surface")
    run = (x1-x0)/count
    low=max(height(x1,y) for y in (y0+.1,(y0+y1)/2,y1-.1))+.037
    for i in range(count):
        x = x0 + i*run
        top = max(upper+(low-upper)*i/count, max(height(x,y) for y in (y0,y1,(y0+y1)/2))+.026)
        bottom = min(height(x+run, y) for y in (y0, y1, (y0+y1)/2)) - .04
        s.box("안마당으로 내려가는 화강석 단",x+run/2,(y0+y1)/2,bottom,run,y1-y0,top-bottom,"stone","walk_step")
        s.box("검은 미끄럼방지 띠",x+run-.055,(y0+y1)/2,top+.001,.043,y1-y0-.11,.006,"base")
        if i==0:
            s.box("첫 단 황색 경고 띠",x+.11,(y0+y1)/2,top+.001,.15,y1-y0-.14,.006,"yellow")
        for y in (y0-.145, y1+.145):
            wall="남쪽 분홍 돌계단 날개벽" if y<y0 else "북쪽 분홍 돌계단 날개벽"
            z0 = max(height(x,y),top-.11)+.45
            z1 = max(height(x+run,y),upper+(low-upper)*(i+1)/count-.11)+.45
            p=[(x,y-.145),(x+run,y-.145),(x+run,y+.145),(x,y+.145)]
            lo=[(*pt,bottom-.10) for pt in p]
            hi=[(*pt,z) for pt,z in zip(p,(z0,z1,z1,z0))]
            for j in range(4):
                k=(j+1)%4
                s.face(wall,[lo[j],lo[k],hi[k],hi[j]],"survey_pink_granite","walk_fixture")
            s.face(wall,hi,"survey_pink_granite","walk_fixture")


def wheel(s, x, y, z, radius):
    # The bicycle wheels sit in planes parallel to the parking slots.
    ring=[(x,y+cos(tau*j/16)*radius,z+sin(tau*j/16)*radius) for j in range(16)]
    for j,p in enumerate(ring):
        s.rod("주차된 자전거 타이어",p,ring[(j+1)%16],.021,"black",sides=5)
        if j%2==0:
            s.rod("자전거 휠 살",(x,y,z),p,.005,"metal",sides=3)


def parked_bicycles(s, height):
    # #23 shows a straight brown shelter along the Hall 2 windows, stopping
    # at the blue 2 and the northern deciduous tree.
    left,right=69.74,77.92
    back,front=83.64,82.43
    base=height(74.6,82.0)
    for y in (front, back):
        for i in range(5):
            x=left+(right-left)*i/4
            s.box("자전거 거치대 차양 기둥",x,y,base,.047,.06,1.94,"steel","walk_post")
        s.box("자전거 거치대 윗틀",(left+right)/2,y,base+1.93,right-left+.14,.072,.068,"steel")
    for i in range(4):
        x=left+i*(right-left)/4
        p=[(x,front-.05,base+1.94),(x+(right-left)/4-.028,front-.05,base+1.94),
           (x+(right-left)/4-.028,back+.05,base+2.03),(x,back+.05,base+2.03)]
        s.face("짙은 반투명 자전거 차양",p,"tint")
        s.face("짙은 반투명 자전거 차양",p[::-1],"tint")
    for i in range(10):
        x=left+.33+i*.79
        pts=[(x-.11,back-.34,base+.07),(x-.11,back-.65,base+.31),
             (x+.11,back-.65,base+.31),(x+.11,back-.34,base+.07)]
        for a,b in zip(pts,pts[1:]):s.rod("자전거 앞바퀴 거치 고리",a,b,.014,"metal",sides=6)
    for i,x in enumerate((71.44,72.83,74.49,75.73,77.01)):
        z=height(x,82.28)+.025
        y=81.93+i%2*.13
        wheel(s,x,y,z+.32,.31)
        wheel(s,x,y+1.05,z+.32,.31)
        a=(x,y,z+.32);b=(x,y+.42,z+.35);c=(x,y+.35,z+.83);d=(x,y+.86,z+.86);e=(x,y+1.05,z+.32)
        bike="steel" if i%2 else "metal"
        for start,end in ((a,b),(a,c),(b,c),(b,d),(c,d),(d,e)):
            s.rod("주차된 자전거 프레임",start,end,.025,bike,sides=6)
        s.box("자전거 안장",x,y+.32,z+.85,.15,.24,.063,"black")
        s.rod("자전거 핸들",(x-.22,y+.86,z+.93),(x+.22,y+.86,z+.93),.015,"black")


def courtyard_number(s, height):
    # The freestanding outlined 2 is beside the tree, not on the outer gate wall.
    x,y,z=79.71,82.28,height(79.71,82.28)
    silhouette=[(0,.99),(.12,1.13),(.64,1.13),(.77,1.02),(.77,.74),(.67,.60),
                (.25,.44),(.23,.24),(.78,.24),(.78,0),(0,0),(0,.50),(.13,.61),
                (.54,.77),(.54,.88),(.24,.88),(.24,.78),(0,.78)]
    poly=[Vector((a,b,0)) for a,b in silhouette]
    def point(idx,depth):
        u,v=silhouette[idx]
        return (x+u*1.58,y+depth,z+.12+v*1.58)
    for tri in tessellate_polygon([poly]):
        for depth,ids in ((0,tri),(.26,tri[::-1])):
            s.face("마당의 파란 2호관 표지",[point(i,depth) for i in ids],"blue")
    for i in range(len(poly)):
        j=(i+1)%len(poly)
        s.face("마당의 파란 2호관 표지",[point(i,0),point(j,0),point(j,.26),point(i,.26)],"blue")


def courtyard_car(s, height):
    # The same dark parked crossover is visible beside the yellow crown in
    # photos 23, 24 and 25. Its long side faces the camera from the stair.
    x,y=84.35,70.74
    base=height(x,y)
    def panel(label,pts,mat):
        s.face(label,[(x+u,y+v,base+h) for u,v,h in pts],mat)
    s.box("주차 차량 하부",x,y,base+.25,1.64,4.20,.32,"car_graphite","walk_fixture")
    def body_rows(rows,mat,label):
        for a,b in zip(rows,rows[1:]):
            u0,h0,w0=a;u1,h1,w1=b
            panel(label,[(-w0,u0,h0),(w0,u0,h0),(w1,u1,h1),(-w1,u1,h1)],mat)
            for side in (-1,1):
                panel(label,[(side*.83,u0,.40),(side*.83,u1,.40),(side*w1,u1,h1),(side*w0,u0,h0)],mat)
        for u,h,w in (rows[0],rows[-1]):
            panel(label,[(-.83,u,.40),(.83,u,.40),(w,u,h),(-w,u,h)],mat)
    body_rows([(-2.20,.69,.80),(-1.94,.91,.90),(-1.03,.98,.91),(1.74,1.0,.90),(2.18,.88,.85)],
              "car_graphite","안마당 주차 차량 차체")
    # Sloped windscreen, side windows and tailgate; the sill follows the body.
    def quad(points,mat):panel("주차 차량 유리와 루프",points,mat)
    quad([(-.88,-1.04,.99),(.88,-1.04,.99),(.73,-.43,1.59),(-.73,-.43,1.59)],"tint")
    quad([(-.73,-.43,1.59),(.73,-.43,1.59),(.70,1.35,1.58),(-.70,1.35,1.58)],"car_graphite")
    quad([(-.70,1.35,1.58),(.70,1.35,1.58),(.86,1.90,1.0),(-.86,1.90,1.0)],"tint")
    for side in (-1,1):
        quad([(side*.88,-1.03,.99),(side*.88,1.88,1.0),(side*.70,1.35,1.58),(side*.73,-.43,1.59)],"tint")
        for v in (.31,1.21):
            s.rod("주차 차량 창기둥",(x+side*.88,y+v,base+1),(x+side*.712,y+v,base+1.59),
                  .036,"car_graphite",sides=5)
        for v in (-1.28,1.31):
            s.rod("차량 타이어",(x+side*.82,y+v,base+.31),(x+side*.938,y+v,base+.31),.313,"black",sides=16)
            s.rod("차량 휠",(x+side*.94,y+v,base+.31),(x+side*.945,y+v,base+.31),.176,"metal",sides=12)
        s.box("차량 전조등",x+side*.64,y-2.183,base+.67,.29,.036,.087,"metal")
        s.box("차량 후미등",x+side*.66,y+2.172,base+.76,.27,.04,.09,"red")


def glass_shelter(s, height):
    # Only the three transparent sides and flat roof visible in photo #25.
    x,y=74.9,68.97
    base=height(x,y)
    w,d=3.25,1.85
    for dx in (-w/2,w/2):
        for dy in (-d/2,d/2):
            s.box("화단 옆 유리 차양 기둥",x+dx,y+dy,base,.071,.071,2.25,"metal","walk_post")
    for dy in (-d/2,d/2):
        s.box("화단 옆 차양 윗틀",x,y+dy,base+2.21,w+.13,.08,.084,"metal")
    for dx in (-w/2,w/2):
        s.box("화단 옆 차양 윗틀",x+dx,y,base+2.21,.08,d+.13,.084,"metal")
        s.face("차양 측면 투명 유리",[(x+dx,y-d/2,base+.04),(x+dx,y+d/2,base+.04),
                                     (x+dx,y+d/2,base+2.14),(x+dx,y-d/2,base+2.14)],"glass")
    # Survey 25 shows the roof resting on small metal standoffs above the
    # sloped courtyard edge. Four corner supports are a reversible estimate;
    # keep the roof line, existing posts, panes, and ground collision untouched.
    for dx in (-w/2,w/2):
        for dy in (-d/2,d/2):
            s.rod("유리 차양 지붕 모서리 연결구",(x+dx,y+dy,base+2.289),
                  (x+dx,y+dy,base+2.391),.026,"metal",sides=10)
            s.rod("유리 차양 고정 받침",(x+dx,y+dy,base+2.373),
                  (x+dx,y+dy,base+2.391),.044,"metal",sides=12)
    for i in range(3):
        s.box("화단 옆 옅은 유리 지붕",x+(i-1)*(w+.38)/3,y,base+2.39,(w+.38)/3-.018,d+.39,.017,"pane")
    s.face("차양의 긴 유리면",[(x-w/2,y-d/2,base+.04),(x+w/2,y-d/2,base+.04),
                               (x+w/2,y-d/2,base+2.14),(x-w/2,y-d/2,base+2.14)],"glass")


def glazed_link(s):
    # Both directions in photos 22/23 show this one elevated, enclosed
    # passage across the space between the hall ends. Leave the walk below open.
    x0,x1=60.09,65.48
    yc=86.38
    w=2.45
    floor=15.25
    h=2.74
    s.box("2·3호관 연결교 하부", (x0+x1)/2,yc,floor,x1-x0,w+.12,.43,"steel")
    s.box("2·3호관 연결교 지붕", (x0+x1)/2,yc,floor+h,x1-x0,w+.16,.14,"metal")
    for side in (-1,1):
        y=yc+side*w/2
        s.box("연결교 금속 하부판",(x0+x1)/2,y,floor+.39,x1-x0,.075,.46,"metal")
        for n in range(5):
            a=x0+n*(x1-x0)/5; b=a+(x1-x0)/5
            s.face("회랑 유리창",[(a,y,floor+.84),(b,y,floor+.84),(b,y,floor+h),(a,y,floor+h)],"glass")
        for n in range(6):
            x=x0+n*(x1-x0)/5
            s.box("연결교 가는 창틀",x,y,floor+.81,.046,.09,h-.81,"steel")
        for z in (.82,1.63,h-.04):
            s.box("연결교 가는 창틀",(x0+x1)/2,y,floor+z,x1-x0,.09,.052,"steel")


def hall3_projection(s):
    # Photo 22 documents the ground-level finish of the previously unverified
    # lower wing. Its recorded door opening at y=77.16..79.04 stays clear.
    front=63.39
    ya,yb=75.84,88.97
    s.box("금속 돌출부 아랫면",62.81,(ya+yb)/2,15.29,1.15,yb-ya,.095,"steel")
    s.box("금속 돌출부 전면",front,(ya+yb)/2,15.36,.083,yb-ya,1.04,"metal")
    s.box("금속 돌출부의 옆 판",61.955,ya-.046,15.36,2.86,.056,1.04,"metal")
    s.box("돌출부 남단의 유리",61.955,ya-.042,16.40,2.86,.054,1.80,"tint")
    for x in (60.54,61.25,61.96,62.67,63.375):
        s.box("남단 유리의 금속 가름대",x,ya-.083,16.39,.046,.039,1.83,"metal")
    for z in (16.41,17.19,18.17):
        s.box("남단 유리의 금속 가름대",61.955,ya-.084,z,2.89,.039,.038,"metal")
    s.rod("유리 너머 보이는 사선 가새",(60.63,ya-.079,18.12),(63.18,ya-.079,16.43),.024,"metal",sides=6)
    for z in (15.39,15.90,16.36):
        s.box("돌출부의 판 이음",front+.044,(ya+yb)/2,z,.011,yb-ya,.015,"steel")
    for j in range(8):
        y=ya+j*1.81
        s.box("돌출부의 판 이음",front+.044,y,15.36,.011,.016,1.04,"steel")
    for y0,y1 in ((75.85,77.05),(79.14,88.89)):
        length=y1-y0
        for row in range(5):
            for j in range(max(1,round(length/1.06))):
                width=length/max(1,round(length/1.06))
                s.panel("문 옆 주황 외장",62.572,y0+width*(j+.5),12.50+row*.55,width-.014,.533,(1,0),"outdoor_orangeclad")
    for k in range(7):
        y=ya+.91+k*1.86
        s.box("돌출부 위 관찰창",front-.025,y,16.40,.08,1.81,1.80,"tint")
        s.box("돌출부 위 창틀",front+.023,y-.90,16.40,.084,.039,1.84,"metal")
    s.box("돌출부 위 창틀",front+.028,(ya+yb)/2,17.21,.075,yb-ya,.048,"metal")
    for j in range(4):
        y=ya+1+j*2.69
        s.rod("돌출부 아래 원형 등",(62.95,y,15.269),(62.95,y,15.29),.082,"chalk",sides=12)


def western_recess(s):
    # The November photo looks obliquely behind the round pier. Keep the
    # recess shallow and enclosed where the far wall is occluded in the image.
    x0,x1,y0,y1,bottom,top=65.43,70.25,84.43,86.56,10.71,17.28
    center=(x0+x1)/2
    s.box("후퇴한 벽돌 안쪽 벽",center,y1,bottom,x1-x0,.12,top-bottom,"hall6_wall")
    s.box("필로티 옆면",x1,(y0+y1)/2,bottom,.12,y1-y0,top-bottom,"hall6_wall")
    s.box("필로티 옆면",x0,(y0+y1)/2,bottom,.12,y1-y0,top-bottom,"hall6_wall")
    s.box("필로티 아래 위의 회색 천장",center,(y0+y1)/2,top-.07,x1-x0,y1-y0,.07,"concrete")
    s.box("안쪽 층 바닥과 난간",center,(y0+y1)/2,13.08,x1-x0,y1-y0,.18,"concrete")
    s.box("사진의 흰 가로 난간",center,y0+.17,13.22,x1-x0-.05,.21,.74,"chalk")
    s.rod("필로티의 둥근 흰 기둥",(x0+.44,y0+.25,bottom),(x0+.44,y0+.25,top),
          .255,"chalk",sides=20)
    # P23 and P90 show a closed lower door and a vertical window in the rear
    # brickwork. Use the registered wall as a backing; no room or route added.
    from json import loads
    data = loads(Path(__file__).with_name("viewer").joinpath("h2_portico_photo.json").read_text(encoding="utf-8"))
    if abs(y1-.06-86.50)>1e-5:
        raise ValueError("Unexpected surveyed Hall 2 portico wall position")
    for label,x,y,z,w,d,h,material_key in data["boxes"]:
        s.box(label,x,y,z,w,d,h,material_key,"facade_detail")
        s.part_properties[label] = {"photo_h2_portico": data["id"],"estimate":True}


def open_western_recess(root):
    # Replace the entrance's old painted rectangle and the shell face behind
    # it. Clip the original mesh only within this photographed facade bay.
    if root.get("현장 23번 필로티 개구"):return
    lo=(65.40,84.09,10.7)
    hi=(70.23,85.18,17.28)
    def overlaps(points):
        return all(min(p[i] for p in points)<hi[i]+.0001 and max(p[i] for p in points)>lo[i]-.0001
                   for i in range(3))
    for obj in list(root.children_recursive):
        if obj.type!="MESH" or obj.get("photo_survey"):continue
        matrix=obj.matrix_world
        if not overlaps([matrix@Vector(c) for c in obj.bound_box]):continue
        bm=bmesh.new();bm.from_mesh(obj.data);bm.transform(matrix)
        def nearby(face):return overlaps([v.co for v in face.verts])
        if not any(nearby(f) for f in bm.faces):
            bm.free();continue
        for i in range(3):
            axis=Vector(tuple(int(j==i) for j in range(3)))
            for bound in (lo[i],hi[i]):
                polys=[f for f in bm.faces if nearby(f)]
                geom=set(polys)
                geom.update(edge for f in polys for edge in f.edges)
                geom.update(v for f in polys for v in f.verts)
                if geom:bmesh.ops.bisect_plane(bm,geom=list(geom),plane_co=axis*bound,plane_no=axis,dist=1e-6)
        removed=[f for f in bm.faces if all(lo[i]-.0001 <= f.calc_center_median()[i] <= hi[i]+.0001
                                             for i in range(3))]
        if removed:
            bmesh.ops.delete(bm,geom=removed,context="FACES")
            bm.transform(matrix.inverted_safe())
            if obj.data.users>1:obj.data=obj.data.copy()
            bm.to_mesh(obj.data);obj.data.update()
        bm.free()
    root["현장 23번 필로티 개구"]=True


def align_courtyard_paving(roots):
    """Keep the paving continuous below the shelter and the car in photos 24/25."""
    courtyard = [obj for obj in roots["LAND"].children_recursive
                 if obj.type == "MESH" and obj.get("부위", "").startswith("지면 · 2호관 안마당")]
    paving = next(obj for obj in courtyard if obj["부위"].endswith("포장"))
    # The southern bed edge runs behind the shelter. Its registered vertex at
    # (75.0419, 67.7528) is where the aerial canopy outline crosses the paving.
    edge_y = 67.7528
    bed = next(obj for obj in courtyard if obj["부위"].endswith("식재 구역")
               and min((obj.matrix_world @ Vector(p)).y for p in obj.bound_box) < edge_y)
    moved = transfer_courtyard_paving(bed, paving, edge_y)
    embed_courtyard_inlay(roots["LAND"], paving)
    return moved


def transfer_courtyard_paving(bed, paving, edge_y):
    world = bed.matrix_world
    garden = bmesh.new()
    path = bmesh.new()
    try:
        garden.from_mesh(bed.data)
        faces = []
        for face in garden.faces:
            points = [world @ v.co for v in face.verts]
            if (min(p.x for p in points) < 87 and max(p.x for p in points) > 73
                    and max(p.y for p in points) > edge_y + .00001):
                faces.append(face)
        if not faces:
            return 0
        geometry = set(faces)
        geometry.update(edge for face in faces for edge in face.edges)
        geometry.update(v for face in faces for v in face.verts)
        bmesh.ops.bisect_plane(garden, geom=list(geometry), dist=1e-6,
                               plane_co=world.inverted() @ Vector((0, edge_y, 0)),
                               plane_no=world.to_3x3().transposed() @ Vector((0, 1, 0)))
        moved = []
        for face in garden.faces:
            center = world @ face.calc_center_median()
            if 73 < center.x < 87 and center.y > edge_y + .00001:
                moved.append(face)
        if not moved:
            return 0

        # Transfer the same surface, retaining all original heights. Reuse vertices
        # of the adjoining paving at the seam; its photographed UV period is 0.40 m.
        path.from_mesh(paving.data)
        inverse = paving.matrix_world.inverted()
        uv = path.loops.layers.uv.verify()
        def key(point):
            return tuple(round(float(v), 4) for v in point)
        vertices = {key(paving.matrix_world @ v.co): v for v in path.verts}
        for face in moved:
            points = [world @ v.co for v in face.verts]
            boundary = []
            for point in points:
                k = key(point)
                if k not in vertices:
                    vertices[k] = path.verts.new(inverse @ point)
                boundary.append(vertices[k])
            added = path.faces.new(boundary)
            for loop, point in zip(added.loops, points):
                loop[uv].uv = (point.x / .4, point.y / .4)
        bmesh.ops.delete(garden, geom=moved, context="FACES")
        garden.to_mesh(bed.data)
        path.to_mesh(paving.data)
        bed.data.update()
        paving.data.update()
        return len(moved)
    finally:
        garden.free()
        path.free()


def embed_courtyard_inlay(land, paving):
    """Cut the photographed 16 cm diamond courses into the pavement itself."""
    from shapely import Polygon, constrained_delaunay_triangles
    from shot_terrain_assets.build_court_patch import diamond_inlay_outline, polygon_parts

    if paving.get("안마당 마름모 줄눈") == 1:
        return
    overlay = next(obj for obj in land.children_recursive
                   if obj.get("부위") == "2호관 안마당 · 사진의 적갈색 포장 띠")
    outline = diamond_inlay_outline()
    world = paving.matrix_world
    inverse = world.inverted()
    path = bmesh.new()
    strips = bmesh.new()
    try:
        path.from_mesh(paving.data)
        strips.from_mesh(overlay.data)
        old = [face for face in strips.faces
               if (overlay.matrix_world @ face.calc_center_median()).x < 85]
        bmesh.ops.delete(strips, geom=old, context="FACES")
        material_index = len(paving.data.materials)
        paving.data.materials.append(overlay.data.materials[0])
        def xy_polygon(face):
            return Polygon([tuple((world @ v.co).xy) for v in face.verts])
        selected = [f for f in path.faces if outline.intersects(xy_polygon(f))]
        bmesh.ops.triangulate(path, faces=[f for f in selected if len(f.verts) > 3])
        def key(p):
            return tuple(round(float(number), 5) for number in p)
        vertices = {key(world @ v.co):v for v in path.verts}
        layers = list(path.loops.layers.uv.values())
        for face in list(path.faces):
            triangle = xy_polygon(face)
            if not outline.intersects(triangle):
                continue
            inside = triangle.intersection(outline)
            if inside.area < 1e-10:
                continue
            points = [world @ v.co for v in face.verts]
            a,b,c = points
            normal = (b-a).cross(c-a)
            if abs(normal.z) < 1e-10:
                continue
            outside = triangle.difference(outline)
            original_slot = face.material_index
            path.faces.remove(face)
            for shape,slot,period in ((inside,material_index,.62),(outside,original_slot,.40)):
                for poly in polygon_parts(shape):
                    for tri in constrained_delaunay_triangles(poly).geoms:
                        coords = list(tri.exterior.coords)[:3]
                        if tri.exterior.is_ccw != (normal.z > 0):
                            coords.reverse()
                        boundary = []
                        for x,y in coords:
                            z = a.z-(normal.x*(x-a.x)+normal.y*(y-a.y))/normal.z
                            p = Vector((x,y,z))
                            k = key(p)
                            if k not in vertices:
                                vertices[k] = path.verts.new(inverse @ p)
                            boundary.append(vertices[k])
                        if len(set(boundary)) != 3:
                            continue
                        added = path.faces.new(boundary)
                        added.material_index = slot
                        for loop,(x,y) in zip(added.loops,coords):
                            for layer in layers:
                                loop[layer].uv = (x/period,y/period)
        bmesh.ops.delete(path,geom=[e for e in path.edges if not e.link_faces],context="EDGES")
        path.to_mesh(paving.data)
        strips.to_mesh(overlay.data)
        paving.data.update()
        overlay.data.update()
        paving["안마당 마름모 줄눈"] = 1
    finally:
        path.free()
        strips.free()


def photographed_finishes(roots):
    stone=material("survey_pink_granite")
    bsdf=stone.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value=(.34,.225,.196,1)
    bsdf.inputs["Roughness"].default_value=.63
    paint=material("car_graphite").node_tree.nodes.get("Principled BSDF")
    paint.inputs["Base Color"].default_value=(.024,.028,.032,1)
    paint.inputs["Metallic"].default_value=.64
    paint.inputs["Roughness"].default_value=.25
    paving=material("basket_paving")
    for ob in roots["LAND"].children_recursive:
        if ob.type!="MESH":continue
        label=ob.get("부위","")
        if label in ("지면 · 2호관 안마당 · 포장","2호관 안마당 · 벽 밑 보도 접합",
                     "3호관 정문 쪽 · 동측 안마당 보도 접합"):
            uv=ob.data.uv_layers.active or ob.data.uv_layers.new(name="현장 포장")
            for i,slot in enumerate(ob.material_slots):
                if slot.material==paving:continue
                if not slot.material or "청회색 포석" not in slot.material.name:continue
                slot.material=paving
                for poly in ob.data.polygons:
                    if poly.material_index!=i:continue
                    for loop in poly.loop_indices:
                        p=ob.matrix_world@ob.data.vertices[ob.data.loops[loop].vertex_index].co
                        uv.data[loop].uv=(p.x/.4,p.y/.4)
        if label in ("2호관 안마당 · 항공사진 수관 1","2호관 안마당 · 항공사진 수관 2"):
            tone="umber" if label.endswith("1") else "gold"
            name="현장사진 · 2호관 가을 "+tone
            for slot in ob.material_slots:
                original=slot.material
                if not original or original.name!="수목 · 광장 실사 잔가지와 잎":continue
                mat=bpy.data.materials.get(name)
                if not mat:
                    mat=original.copy();mat.name=name
                    shader=mat.node_tree.nodes.get("Principled BSDF")
                    diffuse=shader.inputs["Base Color"].links[0].from_node
                    image=bpy.data.images.load(str(ASSETS/(tone+".png")),check_existing=True)
                    if not image.packed_file:image.pack()
                    diffuse.image=image
                slot.material=mat


def apply(roots):
    photographed_finishes(roots)
    align_courtyard_paving(roots)
    height=terrain(roots["LAND"])
    open_western_recess(roots["H2"])
    s=Space(roots,"H2","2호관 안마당 현장 대조",(0,0,0))
    yard_stairs(s,height)
    parked_bicycles(s,height)
    courtyard_number(s,height)
    courtyard_car(s,height)
    glass_shelter(s,height)
    glazed_link(s)
    western_recess(s)
    s.finish()
    west=Space(roots,"H3","3호관 동단 외부 촬영면",(0,0,0))
    hall3_projection(west)
    west.finish()
    from survey_hq_plaza_fixtures import apply as add_plaza_details
    add_plaza_details(roots)

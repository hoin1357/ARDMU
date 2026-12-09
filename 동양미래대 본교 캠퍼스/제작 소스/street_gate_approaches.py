"""Short photographed public approaches at the south and west campus gates.

The Seoul 2025 orthophoto and VWorld orthophoto give the horizontal street
alignment. Mesh heights meet the existing exterior door frames. The bare-
earth DEM formerly covered the lower part of the south entrance glazing.
"""
import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

from campus_dem import ground_z
from campus_mesh import rgb_material
from ground_finish import mapping, material
from patrol_path_assets.gate_seam import cut_line, inside
from shot_west_front import FRONT, GRADE


ORTHO = '서울시 2025년 정사영상 https://smap.seoul.go.kr/ · 국토교통부 위성지도 https://map.vworld.kr/'
SOUTH = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus1-1.jpg'
SOUTH_VIEW = 'https://map.kakao.com/?panoid=1212732290&pan=30.85&tilt=1&zoom=3'
WEST = 'https://map.kakao.com/?panoid=1212986291&pan=52.7&tilt=5&zoom=0'
GUIDE = 'https://www.dongyang.ac.kr/sites/dongyang/files/guide_for_handicapped_student20240311.pdf#page=9'
PLAN = 'https://www.dongyang.ac.kr/bbs/dmu/677/248558/artclView.do'


def front(s, d):
    return FRONT.point(s, d, 0)[:2]


# Rows run across the photographed paving. The sidewalk's shared points line
# up with the neck of the approach, so there is one walking surface at joins.
SOUTH_STREET = [
    ((29.0,-18.6),(29.0,-22.15)), ((34.3,-19.5),(34.3,-23.15)),
    ((37.70,-18.70),(37.70,-22.45)), ((44.95,-14.15),(44.95,-18.00)),
    ((50.0,-11.60),(50.0,-15.40)), ((56.0,-8.75),(56.0,-12.50))]
SOUTH_APRON = [
    ((37.70,-18.70),(44.95,-14.15)), ((36.55,-9.15),(43.85,-8.40)),
    ((36.85,-1.35),(44.45,-1.35)), ((36.86,6.80),(44.48,6.80)),
    ((36.86,10.99),(44.48,10.99))]
WEST_STREET = [
    ((-134.50,14.23),(-135.10,11.57)), ((-128.0,12.8),(-128.60,10.14)),
    ((-122.40,11.40),(-123.00,8.74)), ((-114.40,9.67),(-115.00,7.01))]
WEST_ALLEY = [
    ((-128.0,12.8),(-122.40,11.40)), ((-126.81,17.71),(-121.19,16.42)),
    ((-124.94,25.58),(-119.26,24.30)), (front(.60,6.45),front(6.42,6.45))]


def south_z(x, y):
    # Both orthophotos show continuous paving, and the photo exposes the glass
    # leaves down to their sill. Interpolate only between street and sill.
    t=max(0.,min(1.,(y+13.)/22.0))
    return (1.-t)*ground_z(x,y)+t*.034


def west_z(x, y):
    # Near the frontage the existing arcade floor is GRADE + .025. At the
    # mouth use the adjacent city's road elevation, preserving public access.
    depth=(x-FRONT.a[0])*FRONT.out[0]+(y-FRONT.a[1])*FRONT.out[1]
    t=max(0.,min(1.,(depth-7.)/19.))
    return t*ground_z(x,y)+(1.-t)*(GRADE+.028)


def outline(rows):
    return [a for a,b in rows]+[b for a,b in reversed(rows)]


def area(points):
    return sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(points,points[1:]+points[:1]))


def trim_old(root, rings):
    """Cut only duplicated street floors and the old display's vertical skirt."""
    for obj in list(root.children_recursive):
        label=obj.get('부위','')
        if obj.type!='MESH' or not label.startswith(('지면 ·','모형 절단면')):
            continue
        matrix=obj.matrix_world.copy()
        corners=[matrix@Vector(v) for v in obj.bound_box]
        bounds=(min(p.x for p in corners),max(p.x for p in corners),
                min(p.y for p in corners),max(p.y for p in corners))
        if min(p.z for p in corners)>3.0:
            continue
        local=[ring for ring in rings if not (
            max(p[0] for p in ring)<bounds[0] or min(p[0] for p in ring)>bounds[1] or
            max(p[1] for p in ring)<bounds[2] or min(p[1] for p in ring)>bounds[3])]
        if not local:
            continue
        bm=bmesh.new()
        bm.from_mesh(obj.data)
        bm.transform(matrix)
        for ring in local:
            for a,b in zip(ring,ring[1:]+ring[:1]):
                cut_line(bm,a,b)
        rejected=[]
        for face in bm.faces:
            p=face.calc_center_median()
            if p.z<3 and any(inside(p.x,p.y,r) for r in local):
                rejected.append(face)
        if rejected:
            bmesh.ops.delete(bm,geom=rejected,context='FACES')
            bm.transform(matrix.inverted())
            bm.normal_update()
            bm.to_mesh(obj.data)
            obj.data.update()
        bm.free()


def surface(root,name,rows,height,finish,source,repeat=1.45):
    # Subdivide both ways so the sidewalk meets the sampled street elevations.
    rows=[(Vector(a),Vector(b)) for a,b in rows]
    edges=[]
    for (a,b),(c,d) in zip(rows,rows[1:]):
        count=max(1,math.ceil(max((c-a).length,(d-b).length)/1.35))
        for j in range(count):
            edges.append((a.lerp(c,j/count),b.lerp(d,j/count)))
    edges.append(rows[-1])
    cuts=max(1,math.ceil(max((b-a).length for a,b in edges)/1.5))
    vertices=[]
    for a,b in edges:
        for j in range(cuts+1):
            p=a.lerp(b,j/cuts)
            vertices.append((p.x,p.y,height(p.x,p.y)))
    faces=[]
    for i in range(len(edges)-1):
        for j in range(cuts):
            k=i*(cuts+1)+j
            f=(k,k+1,k+cuts+2,k+cuts+1)
            faces.append(f if area([vertices[t] for t in f])>0 else f[::-1])
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.materials.append(material(finish))
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    root.users_collection[0].objects.link(obj)
    obj.parent=root
    obj.matrix_parent_inverse=root.matrix_world.inverted()
    obj['부위']=name
    obj['component_role']='walk_surface'
    obj['사진']=source+' · '+ORTHO
    obj['미확인']='실측 너비·표고·개별 블록 규격 및 사진의 가려진 가장자리는 미확인.'
    bpy.context.view_layer.update()
    mapping(obj,{0:(finish,repeat,0)})
    return obj


def part(root,title,vertices,faces,color,source,role='facade_detail'):
    mesh=bpy.data.meshes.new(title)
    mesh.from_pydata(vertices,[],faces)
    mesh.materials.append(rgb_material(color))
    mesh.update()
    obj=bpy.data.objects.new(title,mesh)
    root.users_collection[0].objects.link(obj)
    obj.parent=root
    obj.matrix_parent_inverse=root.matrix_world.inverted()
    obj['부위']=title
    obj['component_role']=role
    obj['근거']=source
    obj['미확인']='위치와 부재 치수는 사진 비례이며 실측값은 미확인.'
    return obj


def solid(root,title,ring,z,h,color,source,role='walk_fixture'):
    if area(ring)<0:
        ring=ring[::-1]
    n=len(ring)
    vertices=[(x,y,z+dz) for dz in (0,h) for x,y in ring]
    faces=[tuple(reversed(range(n))),tuple(range(n,n*2))]
    faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    return part(root,title,vertices,faces,color,source,role)


def ribbon(root,title,rows,height,color,source,offset=.008):
    verts=[(x,y,height(x,y)+offset) for row in rows for x,y in row]
    faces=[]
    for i in range(len(rows)-1):
        q=(2*i,2*i+1,2*i+3,2*i+2)
        faces.append(q if area([verts[j] for j in q])>0 else q[::-1])
    return part(root,title,verts,faces,color,source)


def south_fittings(root):
    # In the 2026 south-side roadview the two granite jambs stand at the
    # change from grey street paving to pink apron. The gate is folded open.
    for name,x,y in [('서측',36.63,-9.17),('동측',43.92,-8.40)]:
        z=south_z(x,y)
        shape=[(x-.29,y-.28),(x+.29,y-.28),(x+.29,y+.28),(x-.29,y+.28)]
        solid(root,'남문 · '+name+' 석재 문기둥',shape,z,2.13,'987f70',SOUTH_VIEW)
        for h in (.40,1.94):
            solid(root,'남문 문기둥 · 가로 줄눈',[(x-.296,y-.286),(x+.296,y-.286),
                (x+.296,y+.286),(x-.296,y+.286)],z+h,.018,'67584f',SOUTH_VIEW,'facade_detail')
    for j in range(4):
        x,y=43.44-.11*j,-8.42
        solid(root,'남문 · 접어 둔 오른쪽 문틀',[(x-.031,y-.17),(x+.031,y-.17),
            (x+.031,y+.17),(x-.031,y+.17)],south_z(x,y),1.25,'9a9b95',SOUTH_VIEW)
    # The bollard line follows the curb, leaving the central tactile route
    # clear. Only the run within this short, surveyed sidewalk is represented.
    for x in (37.55,40.1,42.8,46.1,48.1,50.0,52.7):
        center=next((a,b) for a,b in zip(SOUTH_STREET,SOUTH_STREET[1:]) if a[1][0]<=x<=b[1][0])
        a,b=center[0][1],center[1][1]
        y=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])+.75
        z=south_z(x,y)
        ring=[(x+.072*math.cos(i*math.tau/10),y+.072*math.sin(i*math.tau/10)) for i in range(10)]
        solid(root,'남문 길가 · 검은 볼라드',ring,z,.78,'34383a',SOUTH_VIEW)
        solid(root,'남문 볼라드 · 노란 띠',ring,z+.658,.052,'caab47',SOUTH_VIEW,'facade_detail')
    # The line inside the gate is visible to the right of the doors' centre.
    ys=(-8.1,-5.,-2.,1.,4.,7.,10.20)
    line=[((42.02,y),(42.28,y)) for y in ys]
    ribbon(root,'1호관 남문 · 유리문 앞 유도블록',line,south_z,'c4aa6b',SOUTH_VIEW+' · '+SOUTH)


def seat_south_gate_jamb(roots):
    """Join the two finished grades under the west gatepost and bury its foot."""
    land = roots['LAND']
    post = next(o for o in land.children_recursive if o.get('부위') == '남문 · 서측 석재 문기둥')
    apron = next(o for o in land.children_recursive if o.get('부위') == '1호관 남문 · 유리차양 아래까지 이어지는 포장')
    bed = next(o for o in land.children_recursive if o.get('부위') == '지면 · 도서관 남측 · 식재 구역')
    bpy.context.view_layer.update()
    # The two cut surfaces share their outline in plan. The paving has a
    # vertex at the turn; the planting starts 16 cm lower there in the
    # installed mesh. Match the cut vertices and their immediate slivers
    # to the actual final paving triangles. Keep the next soil row intact.
    west_edge = [row[0] for row in SOUTH_APRON[:3]]
    turn_y = west_edge[1][1]
    bed_inv = bed.matrix_world.inverted()
    apron_inv = apron.matrix_world.inverted()
    down = apron_inv.to_3x3() @ Vector((0, 0, -1))
    for vertex in bed.data.vertices:
        p = bed.matrix_world @ vertex.co
        if abs(p.y - turn_y) > .80:
            continue
        a, b = west_edge[:2] if p.y < turn_y else west_edge[1:]
        edge_x = a[0] + (b[0] - a[0]) * (p.y - a[1]) / (b[1] - a[1])
        if not -.18 <= p.x - edge_x <= .001:
            continue
        # Probe 1 mm inside the paving to avoid a ray on an open triangle edge.
        probe = apron_inv @ Vector((edge_x + .001, p.y, 4.0))
        hit, local, _, _ = apron.ray_cast(probe, down)
        if not hit:
            raise ValueError(f'No finished apron beside the west gatepost at {tuple(p)}')
        p.z = (apron.matrix_world @ local).z
        vertex.co = bed_inv @ p
    bed.data.update()
    bpy.context.view_layer.update()
    vertices = [(v, post.matrix_world @ v.co) for v in post.data.vertices]
    bottom = min(p.z for _, p in vertices)
    foot = [(v, p) for v, p in vertices if abs(p.z - bottom) < .001]
    center = sum((p for _, p in foot), Vector()) / len(foot)
    # The post straddles the sloping bed and the apron. Compare the finished
    # triangles directly, after the D-Culture grading has been applied.
    grades = []
    for point in [center, *(p.lerp(center, .005) for _, p in foot)]:
        hits = []
        start = Vector((point.x, point.y, 4.0))
        for surface in (apron, bed):
            inv = surface.matrix_world.inverted()
            hit, local, _, _ = surface.ray_cast(inv @ start, inv.to_3x3() @ Vector((0,0,-1)))
            if hit:
                hits.append((surface.matrix_world @ local).z)
        if not hits:
            raise ValueError(f'No finished pavement below west gatepost at {tuple(point)}')
        grades.append(max(hits))
    # The visible top and its two dressed joints stay at their surveyed height.
    target = min(grades) - .15
    if bottom > target + .001:
        inv = post.matrix_world.inverted()
        for vertex, point in foot:
            vertex.co = inv @ Vector((point.x, point.y, target))
        post.data.update()
    return {'base_m': min(bottom, target), 'lowest_grade_m': min(grades)}


def west_marking(root):
    rows=[]
    for left,right in WEST_ALLEY:
        a,b=Vector(left),Vector(right)
        rows.append((tuple(a.lerp(b,.775)),tuple(a.lerp(b,.809))))
    ribbon(root,'8호관 서문 진입로 · 우측 노란 유도선',rows,west_z,'c2aa75',GUIDE+' · '+WEST)


def station(p):
    x,y=p.x-FRONT.a[0],p.y-FRONT.a[1]
    return (x*FRONT.along[0]+y*FRONT.along[1],
            x*FRONT.out[0]+y*FRONT.out[1],p.z)


# The 1F public vestibule is right of the subway storefront and west of the
# elevator. Register the two floors using the shared B3 wall of Hall 6. The
# outer door on the published work plan (806,937) is at s=17.27,d=-2.53.
DOOR_S=17.27
OPEN_L,OPEN_R=15.48,19.07
DOOR_D=-2.53
OPEN_TOP=2.36


def clear_old_portal(obj):
    """Open the traced bay in the previous continuous glazing and deck skirt."""
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    matrix=obj.matrix_world.copy()
    bm.transform(matrix)
    limits=[(OPEN_L,OPEN_R),(DOOR_D-.05,1.35),(-1.30,OPEN_TOP)]
    for axis,vec in enumerate(((*FRONT.along,0),(*FRONT.out,0),(0,0,1))):
        for value in limits[axis]:
            co=(front(value,0) if axis==0 else front(0,value)) if axis!=2 else FRONT.a
            geom=set()
            for f in bm.faces:
                pts=[station(v.co) for v in f.verts]
                if any(max(p[i] for p in pts)<a-.001 or min(p[i] for p in pts)>b+.001
                       for i,(a,b) in enumerate(limits)):
                    continue
                if min(p[axis] for p in pts)<value-.00001 and max(p[axis] for p in pts)>value+.00001:
                    geom.add(f)
                    geom.update(f.edges)
            if geom:
                bmesh.ops.bisect_plane(bm,geom=list(geom),plane_co=(*co,value if axis==2 else 0),
                                       plane_no=vec,dist=.000001)
    dead=[f for f in bm.faces if all(a-.0001<c<b+.0001 for c,(a,b) in
                                     zip(station(f.calc_center_median()),limits))]
    if dead:
        bmesh.ops.delete(bm,geom=dead,context='FACES')
        bm.transform(matrix.inverted())
        bm.normal_update()
        bm.to_mesh(obj.data)
        obj.data.update()
    bm.free()


def separate_jambs(obj):
    """Keep two disjoint banks of window frames out of the actual doorway."""
    # The earlier model exported one convex collision hull across all bays;
    # a part entirely above head height must not fill the gap below it.
    obj['component_role']='facade_detail'
    for left,end in [(True,OPEN_L),(False,OPEN_R)]:
        bm=bmesh.new()
        bm.from_mesh(obj.data)
        matrix=obj.matrix_world
        dead=[f for f in bm.faces if (station(matrix@f.calc_center_median())[0]>end
                                      if left else station(matrix@f.calc_center_median())[0]<end)]
        bmesh.ops.delete(bm,geom=dead,context='FACES')
        if bm.faces:
            # Move the actual portions rather than overlaying duplicate frames.
            name=obj.name+(' · 왼쪽' if left else ' · 오른쪽')
            copy=obj.copy()
            copy.data=obj.data.copy()
            copy.name=name
            bm.to_mesh(copy.data)
            obj.users_collection[0].objects.link(copy)
            copy['component_role']='walk_fence_line'
        bm.free()
    # New side groups replace the outer ranges; the high centre mullions
    # remain separate facade detail so a walker can pass below them.
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    dead=[f for f in bm.faces if not OPEN_L<=station(obj.matrix_world@f.calc_center_median())[0]<=OPEN_R]
    bmesh.ops.delete(bm,geom=dead,context='FACES')
    bm.to_mesh(obj.data)
    obj.data.update()
    bm.free()


def west_door(hall,land):
    for obj in list(hall.children_recursive):
        label=obj.get('부위','')
        if (label.startswith(('서문 아케이드 안쪽 유리','서문 아케이드 안쪽 바닥','서문 후퇴한','서문 저층 경사로'))
            or label=='옥상 운동장 · 지면과 만나는 절단면'):
            clear_old_portal(obj)
            if label=='서문 후퇴한 유리 세로 프레임':
                separate_jambs(obj)
    # The school guide shows the real recessed glass face and the two signs.
    # Use that face once in its matching bay. Interior depth beyond it is unknown.
    pts=[(*front(s,DOOR_D),h) for s,h in ((OPEN_L,GRADE+.030),(OPEN_R,GRADE+.030),
                                           (OPEN_R,OPEN_TOP),(OPEN_L,OPEN_TOP))]
    obj=part(hall,'8호관 1층 · 학교 안내도에 표시된 공용 유리 출입문',pts,[(0,1,2,3)],
             '292e30',GUIDE+' · '+PLAN)
    mat=bpy.data.materials.new('8호관 공용문 · 안내서 9쪽 외부 유리')
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.48
    sample=mat.node_tree.nodes.new('ShaderNodeTexImage')
    path=Path(__file__).with_name('shot_envelope_assets')/'west-public-door.jpg'
    sample.image=bpy.data.images.load(str(path),check_existing=True)
    sample.image.pack()
    mat.node_tree.links.new(sample.outputs['Color'],shader.inputs['Base Color'])
    obj.data.materials[0]=mat
    uv=obj.data.uv_layers.new(name='안내서에 보이는 문')
    for loop,pt in zip(uv.data,[(0,0),(1,0),(1,1),(0,1)]):
        loop.uv=pt
    # A narrow structural sill stops physical movement at the plane of
    # the closed glass, leaving the public pavement in front of it clear.
    solid(hall,'8호관 공용 외문 · 닫힌 유리 경계',
          [front(s,d) for s,d in ((OPEN_L,DOOR_D-.07),(OPEN_R,DOOR_D-.07),
                                   (OPEN_R,DOOR_D-.018),(OPEN_L,DOOR_D-.018))],
          GRADE+.02,OPEN_TOP-GRADE-.02,'252a2b',GUIDE+' · '+PLAN)
    line=[(front(s,1.64),front(s,1.92)) for s in (5.8,11.3,DOOR_S+.14)]
    ribbon(land,'8호관 공용 현관 · 열주 앞 점자 유도블록',line,west_z,'b19c67',GUIDE)
    turn=[(front(DOOR_S-.14,d),front(DOOR_S+.14,d)) for d in (1.64,.2,DOOR_D+.17)]
    ribbon(land,'8호관 공용 현관 · 유리문으로 꺾이는 유도블록',turn,west_z,'b19c67',GUIDE)


def apply(roots):
    land=roots['LAND']
    if land.get('남문과 서문 경인로 보행면'):
        return
    west_forecourt=[(front(s,.0),front(s,6.45)) for s in (-.38,.60,6.42,15.95,20.05)]
    west_recess=[(front(OPEN_L,d),front(OPEN_R,d)) for d in (0.,-1.26,DOOR_D-.01)]
    patches=[
        ('1호관 남문 · 경인로 짧은 보도',SOUTH_STREET,south_z,'pavers_light',SOUTH_VIEW),
        ('1호관 남문 · 유리차양 아래까지 이어지는 포장',SOUTH_APRON,south_z,'hq_landing',SOUTH+' · '+SOUTH_VIEW),
        ('8호관 서문 · 경인로 짧은 보도',WEST_STREET,west_z,'pavers_light',WEST),
        ('8호관 서문 · 경인로에서 들어오는 보도블록',WEST_ALLEY,west_z,'pavers',WEST+' · '+GUIDE),
        ('8호관 서문 · 점포 열주 앞 공용 보도',west_forecourt,west_z,'pavers_light',GUIDE),
        ('8호관 서문 · 1층 공용 방풍실 앞 바닥',west_recess,west_z,'stone',PLAN+' · '+GUIDE)]
    bpy.context.view_layer.update()
    trim_old(land,[outline(rows) for _,rows,_,_,_ in patches])
    for name,rows,z,finish,source in patches:
        surface(land,name,rows,z,finish,source)
    south_fittings(land)
    seat_south_gate_jamb(roots)
    west_marking(land)
    west_door(roots['H8'],land)
    land['남문과 서문 경인로 보행면']=8

"""Connect Hall 8's exposed street elevation and entrance with its surveyed sports roof."""
import math

import bmesh
import bpy
from mathutils import Vector

from campus_dem import ground_z
from campus_mesh import rgb_material, signed_area
from grounds import xy


# Same 2025 aerial boundary as the terrain survey. The three street-wall
# points are shared with facade_68.street_wall(), in campus metres.
DECK = ([xy(*p) for p in [(-401,-61),(-359,-113),(-321,-107),(-312,-87),
                          (-239,-71),(58,-4),(65,14),(52,57),(22,193),(18,237),
                          (-40,227)]]
        + [(-100.4,36.1),(-122.2,41.1),(-139.,44.6)]
        + [xy(*p) for p in [(-287,161),(-328,133),(-385,78),(-407,49),(-421,21)]])
SCHOOL = 'https://www.dongyang.ac.kr/bbs/dmu/758/61351/download.do#page=18'
ENTRANCE = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus9-1.jpg'


def inside_deck(x, y):
    result=False
    for a,b in zip(DECK,DECK[1:]+DECK[:1]):
        if (a[1]>y)!=(b[1]>y) and x<a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]):
            result=not result
    return result


def create_obj(root, collection, title, points, faces, material, role='facade_detail'):
    origin=Vector(tuple(sum(p[i] for p in points)/len(points) for i in range(3)))
    mesh=bpy.data.meshes.new(title)
    mesh.from_pydata([Vector(p)-origin for p in points],[],faces)
    mesh.materials.append(material)
    mesh.update()
    obj=bpy.data.objects.new('8호관 · '+title,mesh)
    collection.objects.link(obj)
    obj.parent=root
    obj.location=root.matrix_world.inverted() @ origin
    obj['부위']=title
    obj['component_role']=role
    obj['campus_part']=role
    return obj


def select_faces(mesh, keep):
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.index not in keep],context='FACES')
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def west_threshold(land):
    """Keep DEM interpolation from filling the photographed lower arcade."""
    a,b=Vector((-122.2,41.1)),Vector((-100.4,36.1))
    u=(b-a).normalized()
    out=Vector((u.y,-u.x))
    width=(b-a).length
    for obj in land.children_recursive:
        label=obj.get('부위','')
        if label=='지면 · 건물 사이 외부 마당과 보행 공간':
            inv=obj.matrix_world.inverted()
            for v in obj.data.vertices:
                p=obj.matrix_world @ v.co
                rel=Vector((p.x,p.y))-a
                if 0<=rel.dot(u)<=width and abs(rel.dot(out))<.045 and -.74<p.z<10:
                    p.z=-.755
                    v.co=inv@p
            obj.data.update()
        elif label=='운동장 상부 데크 · 경사면 접합 측면':
            keep=set()
            for face in obj.data.polygons:
                p=obj.matrix_world @ face.center
                rel=Vector((p.x,p.y))-a
                if not (0<rel.dot(u)<width and abs(rel.dot(out))<.07):
                    keep.add(face.index)
            if len(keep)<len(obj.data.polygons):
                select_faces(obj.data,keep)


def roof_fittings(root, collection, land):
    """Move original roof objects once; retain LAND's walking/field semantics."""
    for obj in list(land.children_recursive):
        if obj.type!='MESH':
            continue
        label=obj.get('부위','')
        field=label.startswith(('운동장','축구장','농구장','8호관 옥상','6호관 앞 관람석 위'))
        if not field and label.startswith('지면 ·'):
            pts=[obj.matrix_world @ f.center for f in obj.data.polygons]
            sel={i for i,p in enumerate(pts) if 12.08<=p.z<=14.1 and inside_deck(p.x,p.y)}
            if not sel:
                continue
            if len(sel)<len(pts):
                # The survey clipped these triangles against the deck edge
                # before triangulation. Existing vertices and UV maps survive.
                original=obj
                obj=original.copy()
                obj.data=original.data.copy()
                obj.name=original.name[:32]+' · 운동장 지붕'
                original.users_collection[0].objects.link(obj)
                select_faces(obj.data,sel)
                select_faces(original.data,set(range(len(pts)))-sel)
            field=True
        if not field:
            continue
        world=obj.matrix_world.copy()
        obj.parent=root
        obj.matrix_world=world
        # The roof remains a pedestrian field, while campus_id stays unique
        # to the building and landscape root nodes.
        obj['campus_field_deck']=True
        if obj.name not in collection.objects:
            collection.objects.link(obj)
        for old in list(obj.users_collection):
            if old!=collection:
                old.objects.unlink(obj)


def deck_section(root,collection):
    poly=DECK if signed_area(DECK)>0 else list(reversed(DECK))
    rim=[]
    for a,b in zip(poly,poly[1:]+poly[:1]):
        n=math.ceil(math.dist(a,b)/1.5)
        rim.extend((a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n))
    top=root['base_z']-.035
    count=len(rim)
    # Use the adjacent DEM at the boundary. The street building has a
    # photographed lower facade. The other cut faces terminate in terrain.
    # The finish of the actual roadside elevation already has depth. Keep
    # the neutral cut *behind* that wall and the registered DEM sidewalls.
    mid=Vector((sum(p[0] for p in poly)/len(poly),sum(p[1] for p in poly)/len(poly)))
    inner=[Vector(p)+.64*(mid-Vector(p)).normalized() for p in rim]
    # The shop fronts beneath the street canopy are recessed 1.2 m in the
    # photo-based model. Keep the cut well inside the recess along both bays.
    for a,b in [(Vector((-139.,44.6)),Vector((-122.2,41.1))),
                (Vector((-122.2,41.1)),Vector((-100.4,36.1)))]:
        axis=(b-a).normalized()
        inward=Vector((-axis.y,axis.x))
        for i,r in enumerate(rim):
            p=Vector(r)-a
            if -1.4<=p.dot(axis)<=(b-a).length+1.4 and abs(p.dot(inward))<.8:
                inner[i]+=inward*max(0.,1.72-(inner[i]-a).dot(inward))
    bottom=[min(top-.13,ground_z(x,y)-.065) for x,y in rim]
    points=[(x,y,top) for x,y in rim]+[(p.x,p.y,top-.065) for p in inner]
    points.extend((p.x,p.y,z) for p,z in zip(inner,bottom))
    faces=[tuple(range(count)),tuple(reversed(range(2*count,3*count)))]
    for k in (0,count):
        faces.extend((k+i,k+count+i,k+count+(i+1)%count,k+(i+1)%count) for i in range(count))
    obj=create_obj(root,collection,'옥상 운동장 · 지면과 만나는 절단면',points,faces,
                   rgb_material('#aaa99f'),'roof_section')
    obj['근거']=SCHOOL
    obj['모름']='경계와 높이는 정사영상·서울시 지형으로 정합. 땅에 가려진 마감과 구조체 두께는 미확인.'


def entry_platform(root,collection):
    # Same front frame as the school's east-facing entrance in facade_68.
    a,b=(-83.78,26.08),(-81.68,36.59)
    length=math.dist(a,b)
    u=Vector(((b[0]-a[0])/length,(b[1]-a[1])/length))
    n=Vector((u.y,-u.x))
    depth=max(-((Vector(p)-Vector(a)).dot(n)) for p in [(-100.48,29.63),(-98.37,40.14)])
    front=-depth*.22
    grade=root['base_z']
    def point(x,d,z):
        p=Vector(a)+x*u+d*n
        return (p.x,p.y,z)
    # Under the pictured four treads and the glass core. Leave the projecting
    # canopy ends open. The precise hidden edge is labelled as uncertain.
    frame=[(.08*length,1.12),(.92*length,1.12),(.92*length,-depth*.92),(.08*length,-depth*.92)]
    ring=[point(x,d,grade+.007) for x,d in frame]
    if signed_area([p[:2] for p in ring])<0:
        ring.reverse()
    bot=[(*p[:2],min(p[2]-.09,ground_z(*p[:2])-.07)) for p in ring]
    faces=[(0,1,2,3),(7,6,5,4)]+[(i,i+4,(i+1)%4+4,(i+1)%4) for i in range(4)]
    base=create_obj(root,collection,'정면 돌계단 아래 · 운동장 연결 바닥',ring+bot,faces,
                    rgb_material('#aaa69e'),'walk_surface')
    base['근거']=ENTRANCE
    base['모름']='현관 참·계단과 운동장이 이어짐. 차양 아래 바닥의 가려진 외곽과 지하 구성은 미확인.'
    for obj in root.children_recursive:
        if obj.get('부위')=='정면 돌계단':
            obj['component_role']='walk_surface'
    # Photo shows yellow tactile paving along the top step short of its edges.
    strip=[point(x*length,d,grade+.388) for x,d in ((.23,.09),(.86,.09),(.86,-.13),(.23,-.13))]
    # The original upper tread ends at 0.15 and begins at front-.06.
    if signed_area([p[:2] for p in strip])<0:
        strip.reverse()
    marker=create_obj(root,collection,'정면 계단 윗단 황색 점자블록',strip,[(0,1,2,3)],rgb_material('#ba964c'))
    marker['근거']=ENTRANCE
    rail_points,rail_faces=[],[]
    def tube(p,q,r):
        start,end=Vector(p),Vector(q)
        axis=(end-start).normalized()
        up=Vector((1,0,0)) if abs(axis.z)>.9 else Vector((0,0,1))
        s=axis.cross(up).normalized(); t=axis.cross(s)
        j=len(rail_points)
        for pos in (start,end):
            for k in range(12):
                angle=k*math.tau/12
                rail_points.append(tuple(pos+r*(math.cos(angle)*s+math.sin(angle)*t)))
        rail_faces.extend([(j+k,j+(k+1)%12,j+12+(k+1)%12,j+12+k) for k in range(12)])
    # Straight tubes along the right side of the entry steps are visible in
    # the university photo. No continuation is drawn outside this frame.
    for frac in (0,.48,1):
        d=front+.23+(1.02-front)*frac
        tube(point(.925*length,d,grade+.12),point(.925*length,d,grade+1.31),.027)
    for z in (grade+.54,grade+.91,grade+1.31):
        tube(point(.925*length,front+.23,z),point(.925*length,1.25,z),.021 if z<grade+1.30 else .032)
    rail=create_obj(root,collection,'사진에 보이는 현관 우측 스테인리스 난간',rail_points,rail_faces,
                    rgb_material('#b7b9b4'))
    rail['근거']=ENTRANCE


def apply(roots):
    import shot_studio
    shot_studio.apply(roots)
    root=roots['H8']
    if root.get('복원한 운동장 연결'):
        return
    classification=bpy.data.collections.new('옥상 운동장과 서문 연결 · 8호관')
    root.users_collection[0].children.link(classification)
    west_threshold(roots['LAND'])
    roof_fittings(root,classification,roots['LAND'])
    deck_section(root,classification)
    entry_platform(root,classification)
    import shot_pavilion
    shot_pavilion.apply(roots)
    import shot_west_front
    shot_west_front.apply(roots)
    root['복원한 운동장 연결']=True
    root['운동장과 서문']=SCHOOL+' · 사진에 함께 나오는 옥상 운동장과 서문, 계단을 연결. 지하 평면·가려진 마감 미확인.'
    bpy.context.view_layer.update()

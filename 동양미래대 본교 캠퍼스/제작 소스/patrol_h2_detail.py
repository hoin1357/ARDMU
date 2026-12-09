"""Hall 2 gate-end relief, registered to the two published Guro photographs."""
from collections import Counter
import bpy
import bmesh
from mathutils import Vector
import numpy as np


PHOTO = 'https://www.guro.go.kr/www/selectBbsNttView.do?bbsNo=1141&key=4115&nttNo=196375'
SURVEY = 'https://www.g2b.go.kr/pn/pnp/pnpe/UntyAtchFile/downloadFile.do?bidPbancNo=R26BK01530831&bidPbancOrd=000&fileSeq=3&fileType=&prcmBsneSeCd=07'
COURT = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus3-1.jpg'
PART = '정문 끝벽 표지 · '
MARK = '정문 표지 사진 대조'


def _material(name, color, roughness, metal=0):
    name = PART + name
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    rgb = tuple(((c / 255 + .055) / 1.055) ** 2.4 if c > 10 else c / 3294.6 for c in color) + (1,)
    mat.diffuse_color = rgb
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = rgb
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metal
    return mat


def _mesh(root, collection, name, verts, faces, materials, indices, prefix=PART):
    name = prefix + name
    geom = bpy.data.meshes.new(name)
    center = sum(verts, Vector()) / len(verts)
    geom.from_pydata([v - center for v in verts], [], faces)
    for material in materials:
        geom.materials.append(material)
    for polygon, index in zip(geom.polygons, indices):
        polygon.material_index = index
    geom.update()
    obj = bpy.data.objects.new(name, geom)
    collection.objects.link(obj)
    obj.parent = root
    obj.location = root.matrix_world.inverted() @ center
    obj['부위'] = name
    obj['campus_part'] = obj['component_role'] = 'facade_detail'
    obj[MARK] = True
    obj['사진'] = PHOTO
    return obj


def _photo_projection():
    # Pixel coordinates of Guro image 4 in the 606×680 front-wall crop.
    # The upper brick arris and the level of the fourth right-hand window
    # register the photo in A-013's existing elevation coordinates.
    observations = [(90, 161, 975, 526), (363, 126, 1148, 526),
                    (104, 452, 975, 718), (384, 425, 1148, 718)]
    a, b = [], []
    for x, y, u, v in observations:
        a.extend([(x,y,1,0,0,0,-x*u,-y*u), (0,0,0,x,y,1,-x*v,-y*v)])
        b.extend((u,v))
    h = np.append(np.linalg.solve(a,b), 1).reshape(3,3)
    def project(x, y):
        u, v, w = h @ (x,y,1)
        return (u/w - 975)/173, (920 - v/w)/483
    return project


def _frame(root, old):
    points = [old.matrix_world @ v.co for v in old.data.vertices]
    low = min(p.z for p in points)
    corners = sorted((p for p in points if abs(p.z-low)<.001), key=lambda v:v.x)
    a, b = corners[0], corners[-1]
    # The old low corners are at u=.4500 and .5876. Their geometry already
    # follows the surveyed wall, including its inclination in plan.
    axis = (b-a)/(.5876-.45)
    normal = Vector((axis.y,-axis.x,0)).normalized()
    base = a - axis*.45 - normal*.225
    z0 = float(root['base_z'])
    height = float(root['eave_z'])-z0
    def pos(u, v, depth):
        point = base + axis*u + normal*depth
        point.z = z0 + height*v
        return point
    return pos, axis.normalized(), normal


def _crest(root, coll, pos, photo):
    # The emblem has a broad, nearly horizontal top. Separate fluted rays
    # flare toward the scalloped lower edge, clearly visible in image 5.
    # Vertices at the top and bottom are digitized along image 4. Vary the
    # facet normals across each rib instead of painting bright stripes.
    verts, faces, indices = [], [], []
    hub = (217.0,151.0)
    rim = [(197.5,152),(197.3,158),(196.9,165),(197.1,171.8),
           (197.4,176),(202.4,176.4),(207.8,176.0),(213.1,175.8),
           (218.5,175.1),(224.4,174.7),(229.7,174.0),(235.8,173.5),
           (242.7,172.1),(242.3,166.0),(241.8,160.1),(240.5,154.0),(239.3,148.0)]
    # The university's September 2025 survey A-013 shows a pale silver face
    # on these ribs, whereas the older Guro view recorded blue at that time.
    crestmat = _material('2025년 현황 사진의 은회색 주름', (177,187,194), .38,.38)
    edgemat = _material('교표 옆면의 짙은 청회색',(64,76,88),.54,.23)
    def put(x,y,d):
        verts.append(pos(*photo(x,y),d))
        return len(verts)-1
    center = put(*hub,.27)
    for left,right in zip(rim,rim[1:]):
        x,y=(left[0]+right[0])/2,(left[1]+right[1])/2
        # A subtle sawtooth at the free end is visible at the lower edge.
        x += (x-hub[0])*.017
        y += (y-hub[1])*.017
        front=[put(*left,.259),put(x,y,.352),put(*right,.259)]
        back=[put(*left,.141),put(x,y,.141),put(*right,.141)]
        faces.extend([(center,front[0],front[1]),(center,front[1],front[2]),
                      (front[0],back[0],back[1],front[1]),(front[1],back[1],back[2],front[2])])
        indices.extend((0,0,1,1))
    # Close the narrow top faces to the mounting plane.
    for xy in (rim[0],rim[-1]):
        faces.append((center,put(*xy,.259),put(*xy,.14),put(*hub,.14)))
        indices.append(1)
    obj=_mesh(root,coll,'부채꼴 주름 교표',verts,faces,[crestmat,edgemat],indices)
    obj['최근 표면색 사진']=SURVEY+' · A-013 상단 세 번째 사진'


def _porch(root,coll,door):
    # In the official courtyard photo a flat white fascia emerges from
    # behind the planting at the junction with the two-storey glazing.
    # Use the existing A-013 doorway jambs as the registered plan span.
    pts=[door.matrix_world@v.co for v in door.data.vertices]
    jambs=sorted(pts,key=lambda v:v.x)
    axis=jambs[-1]-jambs[0];axis.z=0;axis.normalize()
    normal=Vector((axis.y,-axis.x,0))
    center=sum(pts,Vector())/len(pts)
    halfwidth=(max(p.dot(axis) for p in pts)-min(p.dot(axis) for p in pts))/2
    top=max(p.z for p in pts)
    def pt(u,d,z):
        p=center+axis*u+normal*d;p.z=z
        return p
    verts=[];faces=[];indices=[]
    def box(u0,u1,d0,d1,z0,z1,top_index,side_index,under_index):
        start=len(verts)
        verts.extend([pt(u,d,z) for z in (z0,z1) for u,d in ((u0,d0),(u1,d0),(u1,d1),(u0,d1))])
        for ids,idx in [((4,7,6,5),top_index),((0,1,2,3),under_index),((0,4,5,1),side_index),
                        ((1,5,6,2),side_index),((2,6,7,3),side_index),((3,7,4,0),side_index)]:
            faces.append(tuple(start+i for i in ids));indices.append(idx)
    # The pixel height of the fascia relative to the span gives 0.1–0.12.
    # Its exact projection and concealed support arrangement are unresolved.
    u=halfwidth+.12
    box(-u,u,-.05,.93,top+.01,top+.39,0,0,1)
    box(-u-.01,u+.01,.91,.975,top+.025,top+.39,0,0,1)
    fascia=_material('안뜰 차양의 밝은 앞판',(216,214,202),.64,.05)
    soffit=_material('차양 밑면의 그늘',(128,124,111),.83)
    obj=_mesh(root,coll,'안뜰 출입구의 흰 차양',verts,faces,[fascia,soffit],indices,prefix='2호관 · ')
    obj['사진']=COURT
    obj['사진 비교 범위']='수관 사이에서 확인되는 차양의 밝은 직선 앞판과 밑면. 정확한 돌출 길이·가려진 지지부 미확인.'


def _gable(root, parts, pos, axis, normal):
    # The base footprint contains a 0.8 m outward jog. Extruding that ground
    # outline continuously through all storeys hid the left window and most
    # of the three white beams. Both Guro photos and A-013 show flat brick
    # above the lower annex. Keep the original low-level outline in place.
    origin=pos(0,0,0)
    span=(pos(1,0,0)-origin).dot(axis)
    # A-013 shows the continuous upper gable down through drawing ordinate
    # 747, where the lowest white beam ends. The base below is partly hidden.
    cutoff=pos(0,(920-747)/483,0).z
    for key in ('2호관 적벽돌 본체 · 외곽','2호관 적벽돌 본체 · 지붕','하부 평지붕','외벽 · 적벽돌 바탕'):
        obj=parts[key]
        mat=obj.matrix_world.copy();inverse=mat.inverted()
        bm=bmesh.new()
        bm.from_mesh(obj.data)
        def outer(p):
            rel=p-origin
            return .05 < rel.dot(axis)/span < .455 and .12 < rel.dot(normal) < 1.25
        hits=[v for v in bm.verts if outer(mat@v.co)]
        if not hits:
            bm.free()
            continue
        for z in (cutoff-.035,cutoff):
            if min((mat@v.co).z for v in hits)<z<max((mat@v.co).z for v in hits):
                plane=inverse@Vector((origin.x,origin.y,z))
                local_up=mat.to_3x3().transposed()@Vector((0,0,1))
                bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),
                                       plane_co=plane,plane_no=local_up,dist=1e-6)
        for v in bm.verts:
            point=mat@v.co
            if point.z>=cutoff-.001 and outer(point):
                depth=(point-origin).dot(normal)
                v.co=inverse@(point-normal*(depth+.030))
        bm.to_mesh(obj.data);bm.free();obj.data.update()
        obj['정문 끝벽 상층 정렬']=PHOTO+' · 사진 4·5 및 A-013. 저층에서 꺾인 외곽을 위층 창·보 앞으로 올렸던 부분 수정.'


def _letters(root, coll, old, pos, axis, photo):
    # Each glyph's independently observed bounding box includes only the
    # white face, excluding the strong left-hand shadow in both photos.
    boxes = [(207,185,240,214),(208,216,243,253),(211,254,243,285),
             (210,286,246,319),(214,320,247,352),(216,355,250,393),(217,398,254,425)]
    oldverts = [old.matrix_world @ v.co for v in old.data.vertices]
    highest = max(v.z for v in oldverts)
    by_glyph=[[] for _ in boxes]
    for face in old.data.polygons:
        ids=tuple(face.vertices)
        midpoint=sum(oldverts[i].z for i in ids)/len(ids)
        glyph=round((highest-.45-midpoint)/1.04)
        by_glyph[max(0,min(6,glyph))].append(ids)
    verts, faces, indices = [], [], []
    frontmat = _material('교명의 밝은 입체 글자',(238,238,230),.35,.16)
    sidemat = _material('교명의 금속 옆면',(142,140,137),.45,.30)
    for polys,box in zip(by_glyph,boxes):
        ids=sorted({i for face in polys for i in face})
        xs=[oldverts[i].dot(axis) for i in ids]
        zs=[oldverts[i].z for i in ids]
        x0,y0,x1,y1=box
        center_x,center_y=(x0+x1)/2,(y0+y1)/2
        u0=photo(x0,center_y)[0];u1=photo(x1,center_y)[0]
        v0=photo(center_x,y1)[1];v1=photo(center_x,y0)[1]
        front={};back={}
        for i,x,z in zip(ids,xs,zs):
            u=u0+(u1-u0)*(x-min(xs))/(max(xs)-min(xs))
            v=v0+(v1-v0)*(z-min(zs))/(max(zs)-min(zs))
            front[i]=len(verts);verts.append(pos(u,v,.325))
            back[i]=len(verts);verts.append(pos(u,v,.131))
        edges=Counter()
        for face in polys:
            faces.append(tuple(front[i] for i in face));indices.append(0)
            for i,j in zip(face,face[1:]+face[:1]):
                edges[tuple(sorted((i,j)))]+=1
        for (i,j),count in edges.items():
            if count==1:
                faces.append((front[i],back[i],back[j],front[j]));indices.append(1)
    _mesh(root,coll,'사진 비례로 맞춘 세로 입체 교명',verts,faces,[frontmat,sidemat],indices)


def apply(roots):
    root=roots['H2']
    if any(o.get(MARK) for o in root.children_recursive):
        return
    parts={o.get('부위'):o for o in root.children_recursive}
    old_crest=parts['정문 간판 파란 부채 상징']
    old_letters=parts['정문 쪽 흰 입체 학교명']
    coll=old_crest.users_collection[0]
    pos,axis,normal=_frame(root,old_crest)
    photo=_photo_projection()
    _gable(root,parts,pos,axis,normal)
    _crest(root,coll,pos,photo)
    _letters(root,coll,old_letters,pos,axis,photo)
    _porch(root,coll,parts['남향 현관 유리와 그림자'])
    for obj in (old_crest,old_letters):
        bpy.data.objects.remove(obj,do_unlink=True)
    root[MARK]=PHOTO+' · 사진 4·5의 부채 교표 실루엣과 주름, 학교 이름 일곱 자의 위치·외곽 비례·옆면. 2025년 A-013 현장 사진의 은빛 교표. 고정 방식과 돌출 실측 미확인.'

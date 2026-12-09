"""Visible planting beside the public Hall 8 entrance, September 2024."""
from math import cos, sin, tau
from random import Random

import bpy
from mathutils import Vector

from ground_finish import BASE_UV, FINE_UV, material as ground_material
from shot_pavilion import Entry
from shot_planting import local_material, surface
from tree_detail import TreeMesh
from trees_faculty import child


GUIDE = 'https://www.dongyang.ac.kr/sites/dongyang/files/guide_for_handicapped_student20240311.pdf#page=9'
DAY = 'https://www.dongyang.ac.kr/CrossEditor/binary/images/000034/KakaoTalk_Photo_2024-09-18-19-53-32_001.jpeg'
EVENING = 'https://www.dongyang.ac.kr/CrossEditor/binary/images/000034/KakaoTalk_Photo_2024-09-18-19-53-35_019.jpeg'


def crown(center, height, radius, seed):
    """Taper the two crown silhouettes above their lower, partially hidden edge."""
    mesh = TreeMesh()
    rng = Random(seed)
    phase = rng.uniform(0, tau)
    rings = ((.00,.68),(.06,.90),(.18,1.),(.30,.90),(.43,.77),
             (.56,.66),(.68,.50),(.80,.36),(.91,.17),(.98,.07))
    count = 19
    points, faces = [], []
    for j, (z, r) in enumerate(rings):
        for i in range(count):
            a = tau*i/count
            rag = 1+.07*sin(3*a+phase)+.06*sin(7*a-phase+j*.8)+rng.uniform(-.035,.035)
            points.append(center + Vector((radius*r*rag*cos(a),radius*r*rag*.90*sin(a),
                                            height*(z + rng.uniform(-.012,.012)*r))))
            if j:
                p = (j-1)*count+i
                q = (j-1)*count+(i+1)%count
                faces.append((p,q,q+count,p+count))
    top = len(points)
    points.append(center+Vector((radius*.035,0,height)))
    for i in range(count):
        faces.append(((len(rings)-1)*count+i,(len(rings)-1)*count+(i+1)%count,top))
    surface(mesh,points,faces,0,.59)

    # Separate leafy ends break the outline at walking distance. Branches,
    # trunks and tree species cannot be identified from the references.
    for (lo,r0),(hi,r1) in zip(rings,rings[1:]):
        for i in range(max(6,round(44*r0))):
            t = rng.random()
            a = phase+i*2.399963+rng.uniform(-.18,.18)
            rad = radius*(r0+(r1-r0)*t)
            base = center+Vector((rad*cos(a),rad*.9*sin(a),height*(lo+(hi-lo)*t)))
            up = Vector((cos(a),sin(a),rng.uniform(.48,1.33))).normalized()
            size = radius*rng.uniform(.10,.20)
            start = len(mesh.slots)
            mesh.spray(base-up*size*.18,up,size,size*1.30,rng.randrange(4),rng.uniform(-.75,.75),.05)
            mesh.slots[start:] = [1]*(len(mesh.slots)-start)
    return mesh


def detail(root, label, mesh, materials, origin, source, limitations):
    obj = child(root,label,origin)
    mesh.replace(obj,materials)
    obj['부위'] = label
    obj['campus_part'] = obj['component_role'] = 'vegetation_detail'
    obj['근거'] = source
    obj['미확인'] = limitations
    return obj


def field_side(root, e):
    by_part = {obj.get('부위'):obj for obj in root.children_recursive if obj.type=='MESH'}
    original = by_part['출입동 운동장 쪽 유리 모서리 · 유리']
    glazing = original.data.materials[0]
    frames = by_part['출입동 운동장 쪽 유리 모서리 · 가로틀'].data.materials[0]
    from shot_envelopes import rgb_material
    opaque = rgb_material('#535956')
    side = .855*e.width
    height = e.eave
    depth = -3*e.front  # existing glass core front to rear
    def d(t):
        return e.front-depth*t
    def pane(label, u, t0, t1, low, high, m):
        e.quad(label,m,((u,d(t0),low),(u,d(t1),low),(u,d(t1),high),(u,d(t0),high)))
    # The old visible corner stops at t=.31. The field photographs show glass
    # between the pointed crowns and a dark portion beyond the second crown.
    # Only extend to that visible transition; retain the unresolved rear end.
    pane('코트측 두 수관 사이 유리',side+.029,.31,.65,.37,height,glazing)
    for t in (.485,.65):
        pane('코트측 유리의 보이는 세로틀',side+.063,t-.0024,t+.0024,.37,height,frames)
    pane('코트측 유리의 중간 가로틀',side+.066,.005,.65,height*.550-.018,height*.550+.018,frames)
    pane('코트측 뒤쪽의 보이는 짙은 면',side+.030,.653,.862,.74,height,opaque)
    e.finish(original.users_collection[0])
    bpy.context.view_layer.update()
    from facade_hardware import project as project_metal
    from glass_assets import panes
    for obj in root.children_recursive:
        if str(obj.get('부위','')).startswith('코트측'):
            if obj.data.materials[0] == glazing:
                panes.apply(obj, 0, glazing, 'H8', '현관과 커튼월')
            elif obj.data.materials[0] == frames:
                project_metal(obj, {0:'powder'}, obj['부위'])
            obj['근거'] = DAY+' | '+EVENING
            obj['미확인'] = '사진에 보이는 범위의 비례. 짙은 면의 재료·용도, 가려진 하단과 뒤쪽 끝은 미확인.'


def apply(roots):
    root = roots['H8']
    if root.get('운동장측 출입동 식재 사진'):
        return
    e = Entry(root)
    field_side(root,e)
    leaf = local_material('3호관 · 전정 수관의 현장 잎','topiary.jpg')
    fringe = local_material('3호관 · 전정 수관의 현장 잎끝','topiary-tips.png',True)
    # The two trees cross different points along the canopy line. Their heights
    # are scaled to that line in the day/night photographs. Dimensions and
    # planting centres are model estimates; roots and trunks are obscured.
    # The taller silhouette overlaps the metal fascia in both photos: both
    # crowns stand on the field side, clear of the canopy. Sampled exterior
    # paving in v5 is .22 m above this building's model datum here.
    trees = ((1.073,e.front-2.02,1.115,.19,6591),(1.075,e.front-7.36,.99,.168,6603))
    for i,(u,d,h,w,seed) in enumerate(trees,1):
        center = Vector(e.xyz(u*e.width,d,.220))
        label = f'8호관 운동장 방면 · 뾰족한 수관 {i}'
        detail(root,label,crown(center,e.eave*h,e.eave*w,seed),(leaf,fringe),center,
               DAY+' | '+EVENING,
               '높이와 간격은 인접 차양에 대한 사진 비례. 수종·밑동·개별 가지 및 실제 치수 미확인. 근접 잎결은 교내 수목 공용 재질.')

    # Restrict the verge to the band visible immediately right of the steps.
    # Do not span the unverified junction with a floor, ramp, or walk collider.
    near, far = -1.06, e.front-2.55
    outline = ((.931,near),(.983,near),(.983,far),(.931,far))
    verts = [Vector(e.xyz(u*e.width,d,-.030)) for u,d in outline]
    if (verts[1]-verts[0]).cross(verts[2]-verts[0]).z < 0:
        verts.reverse()
    lawn = TreeMesh()
    surface(lawn,verts,[(0,1,2,3)],0,3.6,False)
    lawn_mat = bpy.data.materials.get('8호관 · 계단 옆 녹지')
    if lawn_mat is None:
        lawn_mat=ground_material('lawn').copy()
        lawn_mat.name='8호관 · 계단 옆 녹지'
        lawn_mat['campus_ground']=False
    bed = detail(root,'8호관 4층 계단 옆 · 사진에 보이는 녹지',lawn,
                 (lawn_mat,),verts[0],GUIDE,
                 '학교 안내서에 보이는 계단 옆 부분. 뒤 경계, 보행로의 종점과 현장 치수 미확인.')
    uv = bed.data.uv_layers[0]
    uv.name = BASE_UV
    fine = bed.data.uv_layers.new(name=FINE_UV)
    for index, loop in enumerate(bed.data.loops):
        point = bed.matrix_world @ bed.data.vertices[loop.vertex_index].co
        fine.data[index].uv = (point.x/.85,point.y/.85)
    root['운동장측 출입동 식재 사진'] = DAY+' | '+EVENING+' | '+GUIDE
    bpy.context.view_layer.update()

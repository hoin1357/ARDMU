"""West basketball-court canopy, read on the October 2025 photograph and two Seoul orthophotos."""
from collections import defaultdict
from math import cos,sin,tau
from pathlib import Path

import bpy
from mathutils import Vector

from ground_field import court_uv
from grounds import xy


PHOTO = "https://m.blog.naver.com/money1950/224062473501"
ORTHO = "https://smap2.eseoul.go.kr:5432/tile.sqlite/ortho_drone_25cm_2025/10/542/479.jpg"
BASE = 12.67
ASSETS = Path(__file__).with_name("patrol_grounds_assets") / "court"


def material(label, rgb, rough, metal=0, alpha=1, texture=None):
    name = "농구장 서변 · " + label
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = tuple((c / 255 / 12.92 if c <= 10 else ((c / 255 + .055) / 1.055) ** 2.4)
                              for c in rgb) + (alpha,)
    node = mat.node_tree.nodes.get("Principled BSDF")
    node.inputs["Base Color"].default_value = tuple(mat.diffuse_color[:3]) + (1.,)
    node.inputs["Alpha"].default_value = alpha
    node.inputs["Metallic"].default_value = metal
    node.inputs["Roughness"].default_value = rough
    if texture:
        layer = mat.node_tree.nodes.new('ShaderNodeTexImage')
        layer.image = bpy.data.images.load(str(ASSETS / texture), check_existing=True)
        if not layer.image.packed_file:
            layer.image.pack()
        mat.node_tree.links.new(layer.outputs['Color'],node.inputs['Base Color'])
    if alpha < 1:
        mat.surface_render_method = 'DITHERED'
        mat.use_backface_culling = False
    mat['사진'] = PHOTO
    return mat


class Canopy:
    def __init__(self, root, collection):
        self.root = root
        self.collection = collection
        self.groups = defaultdict(list)

    def face(self, name, mat, coordinates, role="facade_detail"):
        self.groups[name,mat,role].append(coordinates)

    def box(self, name, mat, left, right, near, far, low, high, role="facade_detail"):
        corners=[(x,y,z) for z in (low,high) for x,y in ((left,near),(left,far),(right,far),(right,near))]
        for loop in ((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):
            self.face(name,mat,[corners[i] for i in loop],role)

    def cuboid_post(self, label, mat, x, y, width, depth, z):
        self.box(label,mat,x-width/2,x+width/2,y-depth/2,y+depth/2,0,z,'walk_fixture')

    def downpipe(self,mat,points):
        # The photo shows a short offset at both ends of the round downpipe.
        rings=[]
        local=[Vector((x*.055,y*.059,z)) for x,y,z in points]
        for index,point in enumerate(local):
            tangent=(local[min(index+1,len(local)-1)]-local[max(index-1,0)]).normalized()
            u=tangent.cross(Vector((1,0,0))).normalized()
            v=tangent.cross(u)
            ring=[]
            for k in range(12):
                phi=tau*k/12
                px,py,pz=point+.052*(u*cos(phi)+v*sin(phi))
                ring.append((px/.055,py/.059,pz))
            rings.append(ring)
        for lower,upper in zip(rings,rings[1:]):
            for k in range(12):
                n=(k+1)%12
                self.face("두 번 꺾인 홈통",mat,[lower[k],lower[n],upper[n],upper[k]])

    def build(self):
        for (part,mat,role), faces in self.groups.items():
            label = "농구장 서쪽 차양 · " + part
            coords = [Vector((*xy(*court_uv(x,y)), BASE+z)) for face in faces for x,y,z in face]
            center = sum(coords, Vector((0,0,0))) / len(coords)
            loops = []
            offset = 0
            for face in faces:
                loops.append(tuple(range(offset,offset+len(face))))
                offset += len(face)
            mesh = bpy.data.meshes.new(label)
            mesh.from_pydata([p-center for p in coords], [], loops)
            mesh.materials.append(mat)
            uv = mesh.uv_layers.new(name="실제 지붕 사진")
            for face in mesh.polygons:
                for k,loop in enumerate(face.loop_indices):
                    uv.data[loop].uv = ((0,1),(0,0),(1,0),(1,1))[k]
            mesh.update()
            ob = bpy.data.objects.new(label,mesh)
            self.collection.objects.link(ob)
            ob.parent = self.root
            ob.matrix_parent_inverse = self.root.matrix_world.inverted()
            ob.location = center
            ob["부위"] = part
            ob["component_role"] = role
            ob["campus_part"] = role
            ob["campus_field_deck"] = True
            ob["현장 사진"] = PHOTO
            ob["서울 2025 정사사진"] = ORTHO
            ob["확인 범위"] = "농구장 서쪽 긴 지붕 윤곽, 동측 유리와 북쪽 열린 기둥. 높이와 지지대 단면은 사진 비례. 서면과 지붕 아래 가린 부분 미확인."


def apply(roots):
    if bpy.data.objects.get("농구장 서쪽 차양 · 회색 처마"):
        return
    root = roots["H8"]
    collection = next(o.users_collection[0] for o in root.children_recursive if o.type=="MESH")
    shape = Canopy(root,collection)
    fascia = material("회색 금속", (85,86,86),.52,.27)
    post = material("그늘진 기둥", (49,51,49),.45,.39)
    soffit = material("차양 밑면", (159,159,150),.65)
    roof = material("정사사진의 지붕", (195,193,179),.67,texture="roof.jpg")
    glass = material("유리", (109,149,148),.2,.12,.52)
    reflection = material("유리에 비친 현장 풍경",(115,144,139),.27,.08,.71,texture="upper-glass.jpg")
    trim = material("어두운 창틀", (62,72,71),.43,.3)
    rail = material("밝은 울타리", (183,186,183),.53,.24)
    pipe = material("회색 홈통", (121,128,131),.56,.29)
    deck = material("열린 쪽 데크", (91,79,66),.76)
    # The 2022 and 2025 roof outlines coincide in the registered court frame.
    # The normal shift of a single ortho pixel is about a quarter metre.
    L,R,N,S = -120.,-15.,255.,492.
    z1,z2=3.28,3.53
    shape.box("회색 처마",fascia,L,R,N,S,z1,z2)
    shape.face("항공사진 지붕",roof,[(L,N,z2+.003),(L,S,z2+.003),(R,S,z2+.003),(R,N,z2+.003)])
    shape.face("밝은 처마 밑면",soffit,[(R,N,z1-.003),(R,S,z1-.003),(L,S,z1-.003),(L,N,z1-.003)])
    for y in (282,304,337,372,411,448,480):
        shape.box("처마 줄눈",trim,R-.04,R+.045,y-.30,y+.30,z1+.015,z2-.012)
    # Targeted occlusion across the observed glazing only. The open north
    # bay and the deck behind it keep their individual walkable entrances.
    front=-20.5
    rear=-60.
    first,last=268.,472.
    shape.box("코트 쪽 유리",glass,front-.45,front,first,last,.10,z1,'walk_fixture')
    shape.face("유리 상단의 실제 반사",reflection,[(front+.03,last,z1-.05),(front+.03,last,1.34),
                                (front+.03,first,1.34),(front+.03,first,z1-.05)])
    shape.box("유리 아래 창틀",trim,front-.5,front+.28,first,last,.055,.13)
    shape.box("유리 위 창틀",trim,front-.5,front+.28,first,last,z1-.12,z1)
    for y in (268,282,302,322,344,365,389,417,440,460,472):
        shape.box("코트 쪽 창틀",trim,front-.7,front+.37,y-.61,y+.61,.06,z1)
    # A short return of glass can be read around the near corner. The way
    # into the rest of the canopy is open beyond that return.
    shape.box("북쪽 끝에 보이는 유리",glass,-48,front,first,first+.56,.10,z1,'walk_fixture')
    for x in (-48,-36):
        shape.box("북쪽 끝 창틀",trim,x-.5,x+.5,first-.2,first+.65,.075,z1)
    shape.cuboid_post("바깥쪽 남단 기둥",post,-24,487,2.2,3.1,z1)
    shape.cuboid_post("가까운 쪽 모서리 기둥",post,-25,267,3.5,4.1,z1)
    shape.cuboid_post("열린 차양 가운데 기둥",post,-62,264,3.8,4.6,z1)
    # The photographer's right edge cuts off the next support.
    shape.downpipe(pipe,[(-17.2,292,3.28),(-17.2,292,3.15),(-17.2,285.1,2.72),
                         (-17.2,285.1,.43),(-16.5,285.1,.25),(-13.8,287,.08)])
    shape.box("북쪽 개방 데크",deck,-110,-36,207,266,.011,.032,'walk_surface')
    # The pale vertical bars visible behind the open bay meet the dark
    # deck's west boundary on both dated orthophotos.
    shape.box("북서 데크의 낮은 난간",rail,-110.9,-109.7,207,266,.91,.965,'walk_fence_line')
    shape.box("난간 하부",rail,-110.9,-109.7,207,266,.07,.12)
    for y in range(207,267,3):
        shape.box("난간 세로살",rail,-110.8,-109.8,y,y+.57,.09,.94)
    shape.build()

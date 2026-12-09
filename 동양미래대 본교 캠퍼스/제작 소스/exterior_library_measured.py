"""Library additions measured in the Seoul S-Map 2025 city mesh and façade atlas."""
import bpy
from mathutils import Vector

SOURCE = 'https://smap2.eseoul.go.kr:5432/tile.sqlite/building_2025/10/544/477.jpg'
MODEL = 'https://smap2.eseoul.go.kr:5432/tile.sqlite/building_2025/10/544/477.wgl'
ROOT_NAME = '도서관 옥상 · 서울시 자료의 광장 쪽 돌출부'


def material(name, color, roughness=.79):
    existing = bpy.data.materials.get(name)
    if existing:
        return existing
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    def linear(v):
        v = v/255.
        return v/12.92 if v < .04045 else ((v+.055)/1.055)**2.4
    rgba = tuple(linear(v) for v in color)+(1.,)
    m.diffuse_color = rgba
    shader = m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = rgba
    shader.inputs['Roughness'].default_value = roughness
    return m


def apply(scene, roots):
    if scene.objects.get(ROOT_NAME):
        return
    root = roots['LIB']
    inverse = root.matrix_world.inverted_safe()
    stone = material('도서관 · 안으로 꺾인 벽 분홍 판재',(172,149,139))
    joint = material('도서관 · 판재 수평 이음줄',(143,125,117))
    coated = material('도서관 옥상 · 옅은 사각 표면',(216,217,209))
    dark = material('도서관 옥상 · 얇은 테두리',(120,116,108))
    coping = material('도서관 옥상 · 돌출부 테두리',(182,172,157))
    roof = material('도서관 옥상 · 돌출부 윗면',(156,156,149))

    def create(label, surfaces, note):
        points, faces, lookup, ids = [], [], [], []
        for polygon, surface in surfaces:
            start = len(points)
            points.extend(tuple(inverse@Vector(v)) for v in polygon)
            faces.append(tuple(range(start,len(points))))
            if surface not in lookup:
                lookup.append(surface)
            ids.append(lookup.index(surface))
        mesh = bpy.data.meshes.new(label)
        mesh.from_pydata(points, [], faces)
        for m in lookup:
            mesh.materials.append(m)
        mesh.polygons.foreach_set('material_index',ids)
        mesh.update()
        obj = bpy.data.objects.new(label,mesh)
        root.users_collection[0].objects.link(obj)
        obj.parent = root
        obj['사진 근거'] = SOURCE
        obj['도시 입체모형'] = MODEL
        obj['맞춤 근거'] = note
        obj['component_role']='exterior_detail'
        return obj

    outer=[(21.15,17.82),(26.65,17.86),(26.61,21.09),(21.08,21.11)]
    inner=[(21.71,18.40),(26.08,18.39),(26.05,20.51),(21.67,20.52)]
    # WGL triangles 193–196, 253–256, 302–303, 379–386, 428–431, 448–451.
    # Existing broad west rooftop, three solar banks and low dark roof panel
    # are elsewhere in plan. These corners have not been shifted to fit them.
    surfaces=[]
    for i in range(4):
        k=(i+1)%4
        a,b,c,d=outer[i],outer[k],inner[k],inner[i]
        surfaces.extend([
            ([(*a,26.42),(*b,26.42),(*b,30.65),(*a,30.65)],stone),
            ([(*a,30.65),(*b,30.65),(*c,30.65),(*d,30.65)],coping),
            ([(*d,30.65),(*c,30.65),(*c,30.41),(*d,30.41)],dark),
        ])
    surfaces.append(([(*p,30.41) for p in inner],roof))
    # Only the pale rectangular field on the south elevation is distinct enough.
    # The imagery does not establish its opening, use, handle, or writing.
    def south(t,z):
        a,b=outer[:2]
        return (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t-.022,z)
    surfaces.append(([south(.675,26.78),south(.846,26.78),
                      south(.846,28.80),south(.675,28.80)],coated))
    create(ROOT_NAME,surfaces,'2025년 서울시 입체자료의 네 모서리, 두겁과 안쪽의 낮은 지붕을 따름. 남쪽 벽의 밝은 사각 면은 용도 모름.')

    # The atlas depicts a neighbouring wall and a tree projected across part
    # of the south return. Cover only the directly legible cladding polygon.
    surfaces=[]
    def south_strip(lo,hi,z,t=.026):
        return ([(lo,8.466,z),(hi,8.466,z),(hi,8.466,z+t),(lo,8.466,z+t)],joint)
    a,b,c=.23,3.66,24.16
    surfaces.append(([(a,8.470,7.0),(1.90,8.470,4.80),(b,8.470,4.80),
                      (b,8.470,c),(a,8.470,c)],stone))
    # Median dark bands in the 20 px/m ortho are at rows 443, 359, 274, 191, 105.
    for z in (5.85,10.05,14.30,18.45,22.75):
        left = a + (7.0-z)/2.2*(1.90-a) if z<7.0 else a
        surfaces.append(south_strip(left,b,z))
    create('도서관 남서 단차 · 남향으로 보이는 판재',surfaces,
           '정사 보정한 S_IN1의 밝은 노출 구간에 한함. 수목과 이웃 건물의 그림자로 가려진 벽 세부 모름.')

    # West return is a windowless stone field where resolved in the atlas.
    # Trim the low-footprint mask where foreground roofs intersect this face.
    surfaces=[]
    face_x=7.122
    outline=[(-.25,26.45),(8.14,26.45),(8.14,2.65),(2.35,2.65),
             (2.35,4.95),(-.25,5.15)]
    surfaces.append(([(face_x,y,z) for y,z in outline],stone))
    for z in (5.85,10.05,14.20,18.45,22.75):
        surfaces.append(([(face_x-.004,-.25,z),(face_x-.004,-.25,z+.029),
                          (face_x-.004,8.14,z+.029),(face_x-.004,8.14,z)],joint))
    create('도서관 남서 단차 · 서향으로 보이는 판재',surfaces,
           '서울시 정사 보정 W_IN1에서 윤곽·수평 이음이 보이는 범위만 재현. 하부에 겹쳐 보이는 앞 건물은 모델링 범위에서 제외.')


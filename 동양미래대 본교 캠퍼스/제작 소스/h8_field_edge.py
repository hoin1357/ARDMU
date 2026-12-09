"""Photo 18: upper planter beside the east ball fence near the Hall 8 entrance."""
import math

import bpy
from mathutils import Vector

from campus_mesh import rgb_material
from ground_finish import BASE_UV, FINE_UV, material as ground_material
from shot_planting import surface
from tree_detail import TreeMesh, grow, material
from trees_faculty import child


PHOTO = 'https://m.blog.naver.com/money1950/224062473501'
AIR = 'https://smap2.eseoul.go.kr:5432/tile.sqlite/ortho_drone_25cm_2025/10/542/479.jpg'
NOTE = '2025-10-31 사진 18과 항공사진 수관 띠. 개별 줄기 수·위치·수종, 난간 실측과 종점은 미확인.'
TREE_SAMPLES = (
    (41.4, 6.2, 2.05), (45.5, 6.7, 2.2), (49.7, 6.1, 1.9),
    (54.6, 7.0, 2.35), (59.4, 6.5, 2.15), (64.3, 6.9, 2.2),
    (68.8, 6.3, 1.95),
)


def beam(mesh, a, b, width, depth):
    axis = (b-a).normalized()
    across = Vector((-axis.y, axis.x, 0))
    if across.length < .001:
        across = Vector((1, 0, 0))
    across.normalize()
    vertical = axis.cross(across).normalized()
    corners = [p + across*x*width/2 + vertical*z*depth/2 for p in (a,b)
               for x,z in ((-1,-1),(1,-1),(1,1),(-1,1))]
    surface(mesh, corners, ((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),
                            (2,3,7,6),(3,0,4,7)), 0, .5, False)


def put(root, label, mesh, mats, origin, role):
    obj = child(root, label, origin)
    mesh.replace(obj, mats)
    obj['부위'] = label
    obj['근거'] = PHOTO + ' | ' + AIR
    obj['미확인'] = NOTE
    obj['component_role'] = role
    obj['campus_part'] = role
    return obj


def apply(roots):
    root = roots['H8']
    if root.get('운동장 동측 수목과 손스침 2025'):
        return
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    down = Vector((0,0,-1))

    def deck(x,y):
        hit, point, _, _, _, _ = scene.ray_cast(depsgraph, Vector((x,y,12.64)), down, distance=.46)
        return point.z if hit else None

    def section(y):
        # The underlying lower path drops away immediately east of this lip.
        # Ground every object on the existing upper surface inside the lip.
        guess = -81.9 + .196*(y-40)
        lo, hi = guess-1.4, guess+1.4
        if deck(lo,y) is None or deck(hi,y) is not None:
            raise ValueError(f'Upper field edge cannot be bracketed at y={y}')
        for _ in range(12):
            mid = (lo+hi)/2
            if deck(mid,y) is None:
                hi = mid
            else:
                lo = mid
        return lo

    def on_bed(y, inset):
        x = section(y)-inset
        height = deck(x,y)
        if height is None:
            raise ValueError(f'Upper field soil has no support at {x}, {y}')
        return Vector((x,y,height+.019))

    # Stop before the separate low planting already present near y=72.7.
    stations = sorted({39.35,70.15, *[float(y) for y in range(40,71,2)],
                       *[s[0] for s in TREE_SAMPLES]})
    sections = [(on_bed(y,1.58),on_bed(y,.13)) for y in stations]
    soil = TreeMesh()
    for (west,east),(next_west,next_east) in zip(sections,sections[1:]):
        surface(soil, (west,east,next_east,next_west), ((0,1,2,3),), 0, 1.4,False)

    # Compute all samples before adding meshes to the scene ray cast.
    bases = [on_bed(y, .83 + .1*math.sin(i*1.8)) for i,(y,_,_) in enumerate(TREE_SAMPLES)]
    rail_bases = [on_bed(40.1+1.62*i,.22) for i in range(13)]
    first = bases[0]
    soil_obj = put(root,'8호관 운동장 동변 · 수목 아래 흙띠',soil,
                   (ground_material('loam'),),first,'vegetation_detail')
    layer = soil_obj.data.uv_layers[0]
    layer.name = BASE_UV
    fine = soil_obj.data.uv_layers.new(name=FINE_UV)
    for i,loop in enumerate(soil_obj.data.loops):
        p = soil_obj.matrix_world @ soil_obj.data.vertices[loop.vertex_index].co
        fine.data[i].uv = (p.x/.85,p.y/.85)

    bark = material('수목 · 관람석의 세로 박피','bark_field.jpg',
                    normal_file='bark_field_normal.jpg',normal_strength=.36)
    leaves = material('수목 · 광장 실사 잔가지와 잎','foliage.png',True,
                      'foliage_normal.jpg',.38)
    for i,((_,height,radius),base) in enumerate(zip(TREE_SAMPLES,bases)):
        tree = TreeMesh()
        foot = base-Vector((0,0,.018))
        grow((foot,radius,radius*1.06,height),True,101+i,tree,tree)
        tree_obj = put(root,f'8호관 운동장 동변 · 잎나무 {i+1}',tree,
                       (bark,leaves),foot,'vegetation_detail')
        tree_obj['soil_contact_xyz'] = list(base)

    rail = TreeMesh()
    for p in rail_bases:
        beam(rail,p-Vector((0,0,.03)),p+Vector((0,0,.99)),.054,.045)
    up = Vector((0,0,.99))
    for a,b in zip(rail_bases,rail_bases[1:]):
        beam(rail,a+up,b+up,.082,.065)
    put(root,'8호관 운동장 동변 · 나무 띠 바깥 각관 손스침',rail,
        (rgb_material('#A5AAA5'),),rail_bases[0],'facade_detail')
    root['운동장 동측 수목과 손스침 2025'] = PHOTO
    bpy.context.view_layer.update()

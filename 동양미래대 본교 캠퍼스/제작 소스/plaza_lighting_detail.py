"""Daytime courtyard lanterns individually located against ground photographs."""
from math import cos, pi, sin
import bpy
from mathutils import Vector

from fixture_surfaces import material, map_slot


PHOTO = 'https://m.blog.naver.com/money1950/224062473501'
AIR = 'https://smap.seoul.go.kr/'


def lamp_mesh(root, collection, title, centre, z0, materials):
    vertices, faces, indices, smooth = [], [], [], []

    def spin(profile, slot, ox=0, oy=0, steps=24):
        # Explicit crease rings keep the cap lip, ferrules and shoulder highlights.
        start = len(vertices)
        for z, radius in profile:
            for j in range(steps):
                angle = j * 2 * pi / steps
                vertices.append((ox+radius*cos(angle), oy+radius*sin(angle), z))
        for row in range(len(profile)-1):
            for j in range(steps):
                a=start+row*steps+j
                b=start+row*steps+(j+1)%steps
                faces.append((a,b,b+steps,a+steps))
                indices.append(slot)
                smooth.append(profile[row][0]!=profile[row+1][0])
        faces.extend((tuple(range(start+steps-1,start-1,-1)),
                      tuple(range(start+(len(profile)-1)*steps,start+len(profile)*steps))))
        indices.extend((slot,slot))
        smooth.extend((False,False))

    # Profile of the pictured broad-based shaft, neck and flared circular shade.
    spin([(0,.106),(.035,.110),(.062,.095),(.145,.073),(.91,.065),(.956,.051),
          (3.83,.049),(3.853,.073),(3.900,.093)],0)
    spin([(3.865,.078),(3.89,.114),(3.914,.110),(3.934,.090)],2)
    spin([(3.923,.087),(3.939,.103),(4.158,.120),(4.179,.120)],3)
    spin([(3.942,.039),(4.138,.045),(4.149,.041)],4)
    for j in range(4):
        angle=(j+.5)*pi/2
        spin([(3.931,.005),(4.173,.005)],2,.104*cos(angle),.104*sin(angle),8)
    spin([(4.167,.129),(4.169,.189),(4.185,.220),(4.202,.217),
          (4.217,.15),(4.245,.085),(4.256,.031)],1)
    mesh=bpy.data.meshes.new(title)
    mesh.from_pydata(vertices,[],faces)
    for item in materials:mesh.materials.append(item)
    mesh.polygons.foreach_set('material_index',indices)
    mesh.polygons.foreach_set('use_smooth',smooth)
    mesh.update()
    ob=bpy.data.objects.new(title,mesh)
    collection.objects.link(ob)
    ob.parent=root
    ob.location=root.matrix_world.inverted()@Vector((*centre,z0))
    # SITE has a calibrated orientation. Vertically symmetric hardware is independent
    # of the horizontal photograph direction.
    for i in (0,1,2):map_slot(ob,i,.42)
    ob['부위']='2호관 앞 광장 화단 조명'
    ob['자료']=PHOTO+' (2025.10.31 사진 03·04·10) · '+AIR+' 2025 정사영상'
    ob['미확인']='두 긴 화단 서쪽 끝에서 보이는 등만 복원. 기초의 정확한 좌표와 높이·제품 모델은 미실측. 사진 정합 위치 및 비례.'
    return ob


def simple_mat(name,base,rough,alpha=1.):
    m=bpy.data.materials.get(name)
    if m:return m
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*base,1.)
    shader.inputs['Roughness'].default_value=rough
    shader.inputs['Alpha'].default_value=alpha
    if alpha<1:
        m.surface_render_method='BLENDED'
    m.diffuse_color=(*base,alpha)
    return m


def apply(scene,roots):
    root=roots['SITE']
    materials=(material('steel'),material('dark_steel'),material('steel'),
               simple_mat('광장 가로등 · 투명한 원통 덮개',(.67,.71,.69),.19,.27),
               simple_mat('광장 가로등 · 주간 확산관',(.73,.72,.64),.52))
    collection=root.users_collection[0]
    # The south apron belongs to the level plaza, the north installation is on
    # the sloped ground. Heights here are interpolated from their actual floor
    # triangles; the signed optical footing in each view is hidden by foliage.
    for name,xy,z0 in [('동상 동쪽 긴 화단 · 광장등',(59.65,48.05),12.92),
                       ('2호관 안마당 화단 · 광장등',(61.70,62.20),12.182)]:
        if not scene.objects.get(name):
            lamp_mesh(root,collection,name,xy,z0,materials)

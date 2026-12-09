"""Model the canopy shapes visible in the university's courtyard and clock-bed photos.

Survey coordinates locate crowns only. No stems are placed below their visible
canopies. The small tiers in the clock bed are parts of a joined planting.
"""
from random import Random

import bpy
from mathutils import Vector

from campus_dem import ground_z
from ground_planting import S, xy
from tree_detail import TreeMesh, material
from pine_pads import model


URL = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus{}-1.jpg'
NOTICE = '항공사진에서 수관 중심과 폭을 맞춤. 가지와 잎은 학교 지상 사진의 수형을 표현. 가려진 밑동 위치·실제 높이·개별 잎의 위치 미확인.'


def bounds_of_components(obj):
    mesh = obj.data
    parent = list(range(len(mesh.vertices)))
    def find(i):
        while i != parent[i]:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    for edge in mesh.edges:
        i, j = edge.vertices
        parent[find(i)] = find(j)
    groups = {}
    for v in mesh.vertices:
        groups.setdefault(find(v.index), []).append(obj.matrix_world @ v.co)
    result = []
    for pts in groups.values():
        lo = Vector(tuple(min(p[d] for p in pts) for d in range(3)))
        hi = Vector(tuple(max(p[d] for p in pts) for d in range(3)))
        result.append(((lo + hi)*.5, (hi-lo)*.5))
    return sorted(result, key=lambda r: r[0].x)


def child(root,name,origin):
    primitive=bpy.data.meshes.new(name)
    obj=bpy.data.objects.new(name,primitive)
    root.users_collection[0].objects.link(obj)
    obj.parent=root
    obj.location=root.matrix_world.inverted() @ origin
    obj['component_role']='vegetation_detail'
    bpy.context.view_layer.update()
    return obj


def clock_bounds(u,v,rx,ry,lo,hi):
    x,y=xy(u,v)
    z=ground_z(x,y)
    return Vector((x,y,z+(lo+hi)*.5)),Vector((S*rx,S*ry,(hi-lo)*.5))


def apply(scene,roots,leaves):
    land=roots['LAND']
    if land.get('시계 화단 수관 보정'):
        return
    bark=material('수목 · 세로 결 껍질','bark.jpg')
    needles=material('수목 · 전정한 바늘잎','needle_spray.png',True)
    pads=material('수목 · 바늘잎 속의 촘촘한 잎송이','needle_pad.png',True)
    pine_surface=needles.node_tree.nodes.get('Principled BSDF')
    pine_surface.inputs['Emission Strength'].default_value=.04
    pads.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=.02
    needles['사진 근거']='https://m.blog.naver.com/money1950/224062473501 · 시계 옆 전정수의 잎 끝 근접 사진'
    for obj in tuple(land.children_recursive):
        if obj.type!='MESH':continue
        label=obj.get('부위','')
        is_h2=label.startswith('2호관 안마당 · 항공사진 수관')
        if not is_h2 and label!='3호관 광장면 · 식재 띠의 수관':continue
        mesh=TreeMesh()
        coords=bounds_of_components(obj)
        for i,(center,radius) in enumerate(coords):
            u=center.x/S+362
            profile='broad' if is_h2 or any(abs(u-x)<3 for x in (315,422,559)) else 'layered'
            model(mesh,Random(1409+round(u)),center,radius,profile)
        mesh.replace(obj,(bark,leaves,needles,pads))
        obj['수형 근거']=URL.format(3 if is_h2 else 4)
        obj['미확인']=NOTICE
    # 2020 leaf-off, 2025 and summer orthophotos provide the same detached crowns.
    # In the low group these are lobes inside a joined planting, not stem locations.
    patches=(
        ('4호관 시계 화단 · 뒤쪽 층진 큰 수관','evergreen',[(224,168,17,16,2.15,10.0)]),
        ('4호관 시계 화단 · 벽 가까운 넓은 수관','broad',[(188,194,18,18,1.9,7.5)]),
        ('4호관 시계 화단 · 앞쪽에 겹쳐 보이는 전정 수관','layered',
         [(248,171,5.2,5.3,1.0,3.4),(251,181,5.4,5.0,1.0,4.1),
          (241,185,6.2,6.0,1.0,4.7),(249,193,5.8,5.8,1.0,3.9),
          (235,194,5.6,5.2,1.0,3.7),(237,205,5.1,4.5,1.0,3.2)]))
    for j,(name,profile,dataset) in enumerate(patches):
        mesh=TreeMesh()
        for k,row in enumerate(dataset):
            center,radius=clock_bounds(*row)
            model(mesh,Random(5791+j*37+k),center,radius,profile)
        obj=child(land,name,center)
        mesh.replace(obj,(bark,leaves,needles,pads))
        obj['부위']=name
        obj['수형 근거']=URL.format(5)+' · 서울 2019/2020/2025 정사영상 및 브이월드'
        obj['미확인']=NOTICE
    land['시계 화단 수관 보정']=3
    bpy.context.view_layer.update()

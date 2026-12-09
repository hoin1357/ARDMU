"""Roof pitch lighting surveyed in the registered Seoul imagery and field views."""
from math import cos, sin, tau

import bpy
from mathutils import Vector

from field_finish import surface
from ground_field import pitch_uv
from grounds import xy
from street_details import FIELD_Z


FIELD_PHOTO = "https://m.blog.naver.com/money1950/224062473501"
SMAP = "https://smap2.eseoul.go.kr:5432/tile.sqlite/{}/10/542/479.jpg"
# The four well-separated head clusters and their cast shadows recur in both
# surveys. Coordinates follow the same rectified pitch plane as the painted lines.
POLES = ((69,350),(220,350),(370,350),(522,350))
HEIGHT = 15.8


def apply(roots):
    root = roots['H8']
    collection = root.users_collection[0]
    frame = surface("경기장 투광등 · 회색 금속",(.18,.192,.19),.59,.45)[0]
    housing = surface("경기장 투광등 · 어두운 외피",(.051,.060,.062),.51,.28)[0]
    lens = surface("경기장 투광등 · 낮의 반사면",(.29,.315,.30),.32,.4)[0]
    long = (Vector(xy(*pitch_uv(100,350))) - Vector(xy(*pitch_uv(0,350)))).normalized()
    toward = (Vector(xy(*pitch_uv(0,300))) - Vector(xy(*pitch_uv(0,350)))).normalized()
    along, inward = long.to_3d(), toward.to_3d()
    up = Vector((0.,0.,1.))

    for index, uv in enumerate(POLES, 1):
        name = f"운동장 남측 · 투광등 {index}"
        old = bpy.data.objects.get(name)
        if old and old.get('patrol_light'):
            continue
        origin = Vector((*xy(*pitch_uv(*uv)),FIELD_Z+.04))
        vertices, faces, materials = [], [], []

        def rings(centres, radii, ax, ay, mat, end_mat=None, n=12):
            start = len(vertices)
            for centre,(rx,ry) in zip(centres,radii):
                vertices.extend(centre + rx*cos(tau*j/n)*ax + ry*sin(tau*j/n)*ay for j in range(n))
            faces.append(tuple(start+j for j in reversed(range(n))))
            materials.append(mat)
            for i in range(len(centres)-1):
                offset = start+i*n
                for j in range(n):
                    k=(j+1)%n
                    faces.append((offset+j,offset+k,offset+n+k,offset+n+j))
                    materials.append(mat)
            faces.append(tuple(start+(len(centres)-1)*n+j for j in range(n)))
            materials.append(mat if end_mat is None else end_mat)

        top = up*HEIGHT
        rings((up*0,top,top+.20*up),((.15,.15),(.079,.079),(.066,.066)),along,inward,0)
        bar = top-.11*up
        rings((bar-.72*along,bar+.72*along),((.067,.067),(.067,.067)),inward,up,0,n=8)
        # Only the two silhouettes separable in both oblique ground views.
        # Additional units hidden by the visible heads have no assigned shape.
        for side in (-1,1):
            centre = bar + .65*side*along
            axis=(inward-.38*up+.16*side*along).normalized()
            across=up.cross(axis).normalized()
            vertical=axis.cross(across).normalized()
            rings((centre-.23*axis,centre-.10*axis,centre+.17*axis,centre+.20*axis),
                  ((.14,.115),(.28,.19),(.31,.22),(.293,.208)),across,vertical,1,2,n=14)
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(vertices,[],faces)
        mesh.update()
        for material in (frame,housing,lens):
            mesh.materials.append(material)
        for face, material in zip(mesh.polygons, materials):
            face.material_index=material
            face.use_smooth=len(face.vertices)==4
        obj=bpy.data.objects.new(name,mesh)
        collection.objects.link(obj)
        obj.parent=root
        obj.location=root.matrix_world.inverted() @ origin
        obj['부위']=name
        obj['campus_field_deck']=True
        obj['patrol_light']=True
        obj['component_role']='walk_post'
        obj['근거']=FIELD_PHOTO
        obj['항공사진']=SMAP.format('ortho_25cm_2022')
        obj['비교 항공사진']=SMAP.format('ortho_2019')
        obj['확인 범위']='남측 경계에 줄지은 대형 투광등 네 곳. 2025.10.31 사진에 보이는 앞쪽 등갓 윤곽을 반영함.'
        obj['미확인']='등 뒤 가려진 기구 수와 배선. 중심 좌표는 항공 판독 근삿값. 높이와 등갓 비율은 2022년 그림자와 지상사진에 맞춘 값으로 실측 미확인.'
        obj['위치 판독']=list(uv)
    return len(POLES)

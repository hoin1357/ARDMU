"""Visible pipe and guard at Hall 8's public playing-field entrance."""
from math import cos, sin, tau

import bpy
from mathutils import Vector
from shot_pavilion import Entry, SOURCE, mat


class Tubes:
    """Round metal parts following short paths digitized in the entrance frame."""
    def __init__(self, entry, collection):
        self.entry, self.collection = entry, collection
        self.vertices, self.faces = [], []

    def path(self, knots, radius, bevel=.035, sides=12):
        points = [Vector(self.entry.xyz(*p)) for p in knots]
        centers = points[:1]
        for a, b, c in zip(points, points[1:], points[2:]):
            reach = min(bevel, (a-b).length*.4, (c-b).length*.4)
            start = b+(a-b).normalized()*reach
            end = b+(c-b).normalized()*reach
            for t in (0, .25, .5, .75, 1):
                centers.append((1-t)**2*start+2*t*(1-t)*b+t*t*end)
        centers.append(points[-1])
        # Parallel-transport a radial basis to keep the elbows smooth.
        radial = None
        offset = len(self.vertices)
        for j, p in enumerate(centers):
            tangent = (centers[min(j+1,len(centers)-1)]-centers[max(0,j-1)]).normalized()
            if radial is None:
                axis = Vector((0,0,1)) if abs(tangent.z)<.8 else Vector((1,0,0))
                radial = tangent.cross(axis).normalized()
            radial = (radial-tangent*radial.dot(tangent)).normalized()
            side = tangent.cross(radial)
            self.vertices.extend(p+radius*(cos(tau*i/sides)*radial+sin(tau*i/sides)*side) for i in range(sides))
            if j:
                row=offset+(j-1)*sides
                for i in range(sides):
                    k=(i+1)%sides
                    self.faces.append((row+i,row+k,row+sides+k,row+sides+i))

    def finish(self, name, material, note):
        center = sum(self.vertices, Vector((0,0,0)))/len(self.vertices)
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([v-center for v in self.vertices], [], self.faces)
        mesh.materials.append(material)
        mesh.update()
        for face in mesh.polygons:
            face.use_smooth = True
        obj = bpy.data.objects.new('8호관 운동장쪽 · '+name, mesh)
        self.collection.objects.link(obj)
        obj.parent = self.entry.root
        obj.location = obj.parent.matrix_world.inverted() @ center
        obj['부위'] = name
        obj['campus_part'] = obj['component_role'] = 'facade_detail'
        obj['근거'] = SOURCE
        obj['판독'] = note
        return obj


def apply(roots):
    root = roots['H8']
    if root.get('운동장 출입동 노출관 확인'):
        return
    entry = Entry(root)
    collection = next(o for o in root.children_recursive if o.get('부위')=='정면 돌계단').users_collection[0]
    # The old envelope ended at the height of the upper front step everywhere.
    # Behind that step the existing landing is lower. Continue the same shell
    # down to the modeled slab; the front photographed glazing stays untouched.
    lower_count = 0
    for obj in root.children_recursive:
        if obj.type!='MESH' or obj.get('부위')!='운동장 출입동 유리 코어 · 외곽':
            continue
        inverse = obj.matrix_world.inverted()
        for vertex in obj.data.vertices:
            position = obj.matrix_world @ vertex.co
            if abs(position.z-(entry.grade+.32))<.006:
                position.z=entry.grade+.006
                vertex.co=inverse @ position
                lower_count+=1
        obj.data.update()
    if lower_count<4:
        raise ValueError('8호관 출입동 바닥에 맞출 외피의 아래 꼭짓점을 찾지 못했습니다.')
    root['운동장 출입동 접지 정정'] = lower_count
    x, d, top, floor = .84*entry.width, entry.front+.49, entry.eave, .38
    pipe = Tubes(entry, collection)
    pipe.path([(x+.015,d,top), (x+.015,d+.012,top-.32),
               (x+.33,d+.06,top-.96), (x+.33,d+.06,floor+.32),
               (x+.44,d+.12,floor+.12), (x+.56,d+.19,floor+.056)], .065, .105, 16)
    pipe.finish('기둥 옆 굴곡진 노출관', mat('노출관 회갈색 아연도장',(149,141,128),.49,.38),
                '오른쪽 기둥 옆 관의 상단 굴곡과 바닥 쪽으로 꺾이는 끝이 보임. 관의 용도와 보이지 않는 연결은 미확인.')
    clamp = Tubes(entry, collection)
    for h in (top-1.12, floor+.48):
        clamp.path([(x+.33,d+.06,h-.014),(x+.33,d+.06,h+.014)], .072)
    clamp.finish('노출관 이음띠', mat('노출관 이음 금속',(112,110,104),.46,.52),
                 '사진에서 판독되는 직선부의 띠. 뒷면 체결부와 실제 부품 규격은 미확인.')
    rail = Tubes(entry, collection)
    left, stop, z, plane = .36*entry.width, .392*entry.width+.29, floor+.90, entry.front+.32
    rail.path([(left-.12,plane,z),(stop,plane,z)], .021)
    # A taller rectangular return is visible above the lower handrail, left of the sign.
    rail.path([(left+.23,plane-.09,floor+.016),(left+.23,plane-.09,z+.40),
               (stop,plane-.09,z+.40)], .015)
    for x in (left+.15, left+.32, left+.49):
        rail.path([(x,plane,floor+.016),(x,plane,z)], .012)
    rail.finish('숫자 표지 왼쪽 가로 손잡이와 세로살', mat('왼쪽 안전난간 스테인리스',(157,159,153),.31,.72),
                '공식 정면 사진 왼쪽 기둥과 8 표지 사이의 보이는 구간만 표현.')
    root['운동장 출입동 노출관 확인'] = SOURCE
    root['운동장 출입동 미확인'] = '반대편·측면의 가려진 출입동 벽과 배관 뒤쪽, 관의 연결과 용도, 난간의 표지 뒤 연장은 미확인.'

"""Campus terrain and separately editable rooftop courts in the shared metre frame."""
from pathlib import Path
import gzip
import json
import math
from mathutils import Vector
import ground_field

ROOT=Path(__file__).parent
METRES_PER_PIXEL=.23898706521332963

def xy(u,v):
    return ((u-362)*METRES_PER_PIXEL,(384.5-v)*METRES_PER_PIXEL)

class GroundParts:
    def __init__(self,h):
        self.h=h
        self.colors={}

    def material(self,name,rgb):
        self.colors[name]='#'+''.join(f'{round(max(0,min(1,c))*255):02x}' for c in rgb)

    def color(self,name):
        return self.colors.get(name,name)

    def poly(self,name,points,z,mat):
        p=[xy(*q) for q in points]
        if sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(p,p[1:]+p[:1]))<0:p.reverse()
        self.h.face(name,[(*q,z) for q in p],self.color(mat))

    def line(self,name,points,width,z,mat,closed=False):
        p=[Vector(xy(*q)) for q in points]
        if len(p)<2:return
        # Offset the polyline as a ribbon so neighboring pieces share junctions.
        if closed and (p[-1]-p[0]).length<.0001:p.pop()
        vertices=[]
        for i,v in enumerate(p):
            before=p[i-1] if i or closed else p[0]
            after=p[(i+1)%len(p)] if i+1<len(p) or closed else p[-1]
            first=(v-before).normalized()
            last=(after-v).normalized()
            if first.length<.01:first=last
            if last.length<.01:last=first
            direction=(first+last).normalized()
            perp=Vector((-direction.y,direction.x))
            outer=perp*width/(2*max(.25,direction.dot(last)))
            vertices.extend([(*(v+outer),z),(*(v-outer),z)])
        faces=[(2*i,2*i+1,2*j+1,2*j) for i in range(len(p) if closed else len(p)-1) for j in [(i+1)%len(p)]]
        if faces:self.h.mesh(name,vertices,faces,self.color(mat))

    def bar3(self,name,a,b,width,mat):
        a=Vector((*xy(*a[:2]),a[2]))
        b=Vector((*xy(*b[:2]),b[2]))
        direction=(b-a).normalized()
        if direction.length<.01:return
        axis=Vector((0,0,1)) if abs(direction.z)<.93 else Vector((1,0,0))
        e=direction.cross(axis).normalized()*width/2
        f=direction.cross(e).normalized()*width/2
        rim=[e+f,-e+f,-e-f,e-f]
        pts=[p+off for p in (a,b) for off in rim]
        faces=[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]
        self.h.mesh(name,pts,faces,self.color(mat))

def build(h):
    g=GroundParts(h)
    data=json.loads(gzip.decompress((ROOT/'grounds_terrain.json.gz').read_bytes()).decode('utf8'))
    for part in data['parts']:
        h.mesh(part['label'],part['v'],part['f'],part['color'])
    ground_field.build(g)
    import ground_seating
    ground_seating.build(g)
    import ground_planting
    ground_planting.build(g)
    import route_ground
    route_ground.build(g)
    h.note('대지 경계 근거','학교 2026년 1월 위치안내도 A01–001 · https://www.dongyang.ac.kr/bbs/dmu/699/62644/download.do#page=4')
    h.note('모형 지면 높이','서울 S-Map 2025 1m DEM에서 13.62m를 뺀 광장 상대높이. 운동장 데크는 축구장 12.37m, 농구장 12.67m 평면. 벽 두께와 코트 실제 경사 모름.')
    h.note('코트 사진 근거','2025 서울시 항공사진 · https://smap2.eseoul.go.kr:5432/tile.sqlite/ortho_drone_25cm_2025/10/542/479.jpg')
    h.note('조경 표시','부지·포장·녹지 경계는 국토부 위성지도와 2026년 위치 안내 도면을 대조했습니다. 수관에 가려진 줄기와 가려진 보도 재질은 모름.')

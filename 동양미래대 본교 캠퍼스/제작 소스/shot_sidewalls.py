"""School gate side of Hall 3, registered to the 2025 city elevation and gate photo."""
from pathlib import Path
from collections import defaultdict
import bpy
import bmesh
from mathutils import Vector
from campus_mesh import rgb_material

ASSETS = Path(__file__).with_name('shot_wall_assets')
FIELD = 'https://m.blog.naver.com/money1950/224062473501'
CITY = 'https://smap1.eseoul.go.kr:5432/tile.sqlite/building_2025/10/544/478.jpg'


def finish(name, hexcode, roughness, metallic=0):
    key='3호관 동측 · '+name
    if mat:=bpy.data.materials.get(key):
        return mat
    mat=rgb_material(hexcode).copy()
    mat.name=key
    bs=mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Metallic'].default_value=metallic
    bs.inputs['Roughness'].default_value=roughness
    return mat


def end_wall_finish():
    mat=finish('사진에서 펼친 세로 3칸·가로 5단 외장','#a97050',.72)
    bs=mat.node_tree.nodes.get('Principled BSDF')
    if bs.inputs['Base Color'].is_linked:
        return mat
    for name,normal in [('east-wall.jpg',False),('east-wall-normal.png',True)]:
        pic=bpy.data.images.load(str(ASSETS/name),check_existing=True)
        if normal:
            pic.colorspace_settings.name='Non-Color'
        pic.pack()
        pic.filepath='//shot_wall_assets/'+name
        node=mat.node_tree.nodes.new('ShaderNodeTexImage')
        node.image=pic
        if normal:
            mapper=mat.node_tree.nodes.new('ShaderNodeNormalMap')
            mapper.inputs['Strength'].default_value=.45
            mat.node_tree.links.new(node.outputs['Color'],mapper.inputs['Color'])
            mat.node_tree.links.new(mapper.outputs['Normal'],bs.inputs['Normal'])
        else:
            mat.node_tree.links.new(node.outputs['Color'],bs.inputs['Base Color'])
    return mat


class Parts:
    def __init__(self,root,collection):
        self.root=root
        self.collection=collection
        self.shape=defaultdict(lambda:([],[]))

    def face(self,label,mat,pts):
        coords,faces=self.shape[(label,mat)]
        faces.append(tuple(range(len(coords),len(coords)+len(pts))))
        coords.extend(pts)

    def box(self,label,mat,x0,x1,y0,y1,z0,z1):
        p=[(x,y,z) for z in (z0,z1) for x,y in ((x0,y0),(x1,y0),(x1,y1),(x0,y1))]
        for indices in ((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):
            self.face(label,mat,[p[i] for i in indices])

    def commit(self):
        inverse=self.root.matrix_world.inverted()
        for (label,mat),(coords,faces) in self.shape.items():
            mesh=bpy.data.meshes.new(label)
            origin=Vector(tuple(sum(q[i] for q in coords)/len(coords) for i in range(3)))
            mesh.from_pydata([Vector(p)-origin for p in coords],[],faces)
            mesh.materials.append(mat)
            mesh.update()
            uv=mesh.uv_layers.new(name='동측 실사진 줄눈 · 미터')
            for f in mesh.polygons:
                for k in f.loop_indices:
                    v=mesh.loops[k].vertex_index
                    x,y,z=coords[v]
                    if abs(f.normal.z)>.8:
                        s,t=y,x
                    else:
                        s,t=(y if abs(f.normal.x)>abs(f.normal.y) else x),z
                    uv.data[k].uv=(s/3.24,t/1.70)
            obj=bpy.data.objects.new('3호관 · '+label,mesh)
            self.collection.objects.link(obj)
            obj.parent=self.root
            obj.location=inverse@origin
            obj['부위']=label
            obj['campus_part']='facade_detail'
            obj['component_role']='facade_detail'
            obj['근거']=FIELD+' / '+CITY


def clip_east(obj,xmax):
    """Trim the unsupported upper wing from existing roof polygons and shell."""
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    transform=obj.matrix_world
    point=transform.inverted()@Vector((xmax,0,0))
    norm=(transform.to_3x3().transposed()@Vector((1,0,0))).normalized()
    bmesh.ops.bisect_plane(bm,geom=[*bm.verts,*bm.edges,*bm.faces],dist=1e-5,
                          plane_co=point,plane_no=norm,clear_outer=True)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()


def ground_and_close_low_wing(root):
    """Keep the four surveyed facade edges closed right down into the sloping ground."""
    import math
    from campus_dem import ground_z
    wing=next(o for o in root.children_recursive if o.get('부위')=='동쪽 낮은 날개 · 하부 마감 미확인')
    bpy.context.view_layer.update()
    points=[wing.matrix_world@v.co for v in wing.data.vertices]
    x0,x1=min(p.x for p in points),max(p.x for p in points)
    y0,y1=min(p.y for p in points),max(p.y for p in points)
    z0=min(p.z for p in points)
    # The new terrain join follows the surveyed slope. Sample all four
    # edges just outside this rectangle, not a flat central-yard height.
    span=((x0-.035,y0-.035),(x1+.035,y0-.035),(x1+.035,y1+.035),(x0-.035,y1+.035))
    grades=[]
    for a,b in zip(span,span[1:]+span[:1]):
        steps=math.ceil(math.dist(a,b)/.50)
        for k in range(steps+1):
            u=k/steps
            grades.append(ground_z(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u))
    bottom=min(grades)-.25
    inverse=wing.matrix_world.inverted()
    for v,p in zip(wing.data.vertices,points):
        if p.z<z0+.002:
            p.z=bottom
            v.co=inverse@p
    wing.data.update()
    # prepare_walk and its browser fallback both use the closed bottom-cap
    # triangles. The resulting obstacle is exactly 2.10 by 13.14 m.
    wing['campus_part']='footprint_shell'
    wing['component_role']='footprint_shell'
    wing['미확인']='나무에 가려 보이지 않는 낮은 외벽의 마감·문은 미확인. 위쪽 꺾임을 들어올리지 않은 실제 저층 외곽만 충돌 처리.'
    wing['기초 아래끝 m']=round(bottom,3)
    return bottom


def apply(roots):
    root=roots['H3']
    if root.get('정문 측벽 사진 보정'):
        return {'wing_bottom':ground_and_close_low_wing(root)}
    labels={o.get('부위'):o for o in root.children_recursive if o.type=='MESH'}
    coll=labels['정문 쪽 겹친 회색 돌출 상자'].users_collection[0]
    for label in ('정문 쪽 겹친 회색 돌출 상자','정문 쪽 돌출 차양','정문 쪽 짧은 면 · 주황 패널',
                  '정문 쪽 수평 줄눈','정문 쪽 옥상 난간'):
        bpy.data.objects.remove(labels[label],do_unlink=True)
    for label in ('3호관 본체 · 외곽','3호관 본체 · 지붕','항공사진 · 흰 지붕'):
        clip_east(labels[label],60.4598)
    geo=Parts(root,coll)
    clay=end_wall_finish()
    silver=finish('샴페인빛 은회색 판','#aaa89e',.44,.30)
    dark=finish('은회색 판 사이 홈','#645e59',.74)
    shadow=finish('그늘진 개구 안쪽','#393c3c',.86)
    inner=finish('보이는 안쪽 세로틀','#747675',.56,.18)
    rim=finish('단부와 아래면','#858281',.56,.25)
    rail=finish('옥상 난간 금속','#565b59',.46,.42)
    unconfirmed=finish('낮은 동측 날개 가려진 외벽 · 미확인','#abaaa2',.78)
    # City depth cuts distinguish the 2.10 m low wing from the upper
    # wall. At y80–81.5, x62.6 ends between z17.0 and 17.5; the
    # upper wall is x60.2 in the city frame, x60.46 in the plan.
    xbase=60.46
    base=12.50
    low_top=17.22
    y0,y1=66.68,89.85
    geo.box('동쪽 끝 실사진 외벽',clay,xbase-.06,xbase+.025,y0,y1,base,30.27)
    geo.box('동쪽 낮은 날개 · 하부 마감 미확인',unconfirmed,xbase,62.56,75.83,88.97,base,low_top)
    plate=xbase+.05
    # Readable metal belt at each floor of the end face and a metal roof lip.
    for z in (15.57,19.19,22.78,26.43,29.94):
        geo.box('주황 외장 사이 은회색 줄',silver,plate-.033,plate,y0,y1,z,z+.15)
    # A raised narrow end parapet is present in the city mesh. At y69,
    # x59.0 is the 30.3 m roof but x59.8 reaches 33.4 m. At y87 this
    # edge is 33.0 m. The gate photo resolves a silver cap and three rails.
    def parapet_top(y):
        return 32.78-.022*(y-69)
    def sloped_box(label,mat,xa,xb,ya,yb,low,high,fixed_bottom=False):
        points=[(x,y,(low if fixed_bottom and side==0 else parapet_top(y)+level))
                for side,level in enumerate((low,high))
                for x,y in ((xa,ya),(xb,ya),(xb,yb),(xa,yb))]
        for order in ((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):
            geo.face(label,mat,[points[i] for i in order])
    sloped_box('실측 단면 · 솟은 동측 파라펫',clay,59.72,xbase+.025,y0,y1,30.269,0,True)
    sloped_box('동쪽 지붕 금속 테두리',rim,59.70,plate+.02,y0,y1,-.18,.025)
    # The August 2026 gate panorama resolves the full-height silver
    # corner return. Its edge is 5–6 pixels over a 105-pixel short wall,
    # with the near corner magnified by perspective. Carry the narrow
    # cap across the front-facing corner as seen in the same panorama.
    sloped_box('정문 로드뷰 · 남동 모서리 은회색 마감',silver,xbase+.029,plate+.025,y0,y0+.56,base,.015,True)
    sloped_box('정문 로드뷰 · 남동 모서리 은회색 마감',silver,xbase-.33,plate+.025,y0-.048,y0+.015,base,.015,True)
    sloped_box('정문 로드뷰 · 모서리 판의 세로 이음',dark,plate+.025,plate+.030,y0+.48,y0+.495,base,-.15,True)
    # Gate photograph: one dark vertical bay behind three open, U-shaped
    # metal parapets and one thinner canopy. Its registered span from the
    # UV-orthorectified photo is y75.83–79.18, not y72.59–75.55.
    a,b=75.83,79.18
    front=62.21
    back=xbase+.089
    geo.box('수직 홈 · 사진에서 보이는 그늘',shadow,plate,back,a+.035,b-.035,low_top,29.64)
    for y in (a+.018,b-.12):
        geo.box('수직 홈 양측 은회색 틀',inner,back,back+.08,y,y+.105,low_top,29.60)
    for z in (18.95,22.56,26.18):
        # Actual face is split into three horizontal courses and visible
        # return strips; tops stay open instead of a single massive block.
        high=z+1.28
        geo.box('은회색 돌출부 바닥·끝선',rim,back-.035,front+.045,a-.04,b+.04,z,z+.105)
        geo.box('사진 속 돌출부 전면',silver,front-.105,front,a,b,z+.10,high)
        geo.box('사진 속 돌출부 측면',silver,back,front,a,a+.09,z+.10,high)
        geo.box('사진 속 돌출부 측면',silver,back,front,b-.09,b,z+.10,high)
        for seam in (z+.47,z+.865):
            geo.box('은회색 판 가로 이음',dark,front,front+.005,a,b,seam,seam+.018)
            for ya,yb in ((a-.004,a),(b,b+.004)):
                geo.box('은회색 판 가로 이음',dark,back,front,ya,yb,seam,seam+.018)
        for y in (a+(b-a)*.34,a+(b-a)*.69):
            geo.box('은회색 판 세로 이음',dark,front,front+.006,y,y+.015,z+.109,high)
        geo.box('열린 상단 금속캡',rim,front-.12,front+.022,a-.022,b+.022,high-.034,high)
        for yy in (a,b-.09):
            geo.box('열린 상단 금속캡',rim,back,front,yy-.01,yy+.10,high-.034,high)
    geo.box('네 번째 단 · 얇은 금속 차양',silver,back-.05,front+.10,a-.07,b+.07,29.36,29.81)
    geo.box('차양 아랫선',rim,back-.065,front+.115,a-.08,b+.08,29.32,29.39)
    for y in (a+.01,a+1.10,a+2.20,b-.015):
        geo.box('차양 앞판 이음',dark,front+.10,front+.106,y,y+.018,29.40,29.80)
    for i in range(11):
        y=y0+(y1-y0)*i/10
        sloped_box('현장 사진의 옥상 난간 기둥',rail,plate-.09,plate-.046,y-.025,y+.025,.025,.65)
    for z in (.19,.41,.62):
        sloped_box('현장 사진의 옥상 난간 가로대',rail,plate-.105,plate-.05,y0,y1,z,z+.040)
    geo.commit()
    base_of_wing=ground_and_close_low_wing(root)
    root['정문 측벽 사진 보정']='2025년 정문 현장사진의 주황 외장 줄눈·은회색 3단·상부 차양·그늘진 세로 홈. 서울시 입체사진 및 공공 외곽선으로 동측 위치와 낮은 날개의 높이를 확인. 사진 아래쪽 수목이 가린 문, 내부, 장치 용도, 실물 판재 규격은 미확인.'
    return {'parapets':3,'thin_canopies':1,'wing_top':low_top,'wing_bottom':base_of_wing}

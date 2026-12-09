"""The photographed apron, verge and short paired rails at Hall 8's upper entry."""
import math
from pathlib import Path
import bpy
from mathutils import Vector
from shot_envelopes import create_obj
from shot_pavilion import Entry, mat
from patrol_h8_public import Tubes
from ground_finish import mapping, material
from campus_dem import ground_z

GUIDE='https://www.dongyang.ac.kr/sites/dongyang/files/guide_for_handicapped_student20240311.pdf#page=9'
FRONT='https://www.dongyang.ac.kr/sites/dmu/images/sub/campus9-1.jpg'
OCT='https://m.blog.naver.com/money1950/224062473501'
UNCERTAIN='사진에 보이는 범위와 비례만 반영. 통로의 너비·배수 구배·실측 표고와 가려진 지지구조는 미확인.'

def ramp_material():
    name='8호관 우측 보도 · 2025년 현장 포장결'
    result=bpy.data.materials.get(name)
    if result:
        return result
    result=bpy.data.materials.new(name)
    result.use_nodes=True
    bsdf=result.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value=.88
    image=bpy.data.images.load(str(Path(__file__).with_name('v7_h8_assets')/'upper-path-color.jpg'),check_existing=True)
    if not image.packed_file:image.pack()
    sample=result.node_tree.nodes.new('ShaderNodeTexImage');sample.image=image
    result.node_tree.links.new(sample.outputs['Color'],bsdf.inputs['Base Color'])
    result['근거']=OCT+' · 2025-10-31 14:52:56 오른쪽 포장면 식별 영역'
    result['미확인']='근접 입자의 깊이 및 재료명은 미확인.'
    return result


def slab(e, coll, name, rows, top_mat, side_mat, role, finish, period):
    # Each row is (depth, left, right, height). Model a closed edge only where
    # the photographed upper floor projects beyond the bare-earth DEM.
    vertices=[]
    for d,left,right,z in rows:
        for u in (left,right):
            x,y,h=e.xyz(u,d,z)
            vertices.extend(((x,y,h),(x,y,min(h-.075,ground_z(x,y)-.045))))
    faces=[]; top=[]
    for j in range(len(rows)-1):
        a=j*4;b=a+4
        top.append(len(faces));faces.append((a,a+2,b+2,b))
        faces.extend(((a+1,b+1,b+3,a+3),(a,b,b+1,a+1),(a+2,a+3,b+3,b+2)))
    k=4*(len(rows)-1)
    faces.extend(((0,1,3,2),(k,k+2,k+3,k+1)))
    # Rows increase in outward depth; a x e.d points down in the local frame.
    faces=[tuple(reversed(face)) for face in faces]
    obj=create_obj(e.root,coll,name,vertices,faces,top_mat,role)
    obj.data.materials.append(side_mat)
    for p in obj.data.polygons:
        p.material_index=0 if p.index in top else 1
    bpy.context.view_layer.update()
    mapping(obj,{0:(finish,period,0)})
    obj['근거']=GUIDE+' | '+OCT
    obj['미확인']=UNCERTAIN
    return obj


def stair_rail(e, coll, name, u, finish):
    """The handgrip descends toward the open end and turns back on itself."""
    a,b=e.front+.26,1.39
    def level(d):
        return .388 + (.052-.388)*(d-a)/(b-a)
    rail=Tubes(e,coll)
    for dz,r in ((.92,.025),(.60,.016),(.31,.016)):
        rail.path([(u,a,level(a)+dz),(u,b,level(b)+dz)],r)
    # Rounded free end is visible in both p.9 and the 2025 front photo.
    r=.083
    bend=[(u,b+r*math.sin(math.pi*i/10),level(b)+.92-r+r*math.cos(math.pi*i/10)) for i in range(11)]
    rail.path(bend+[(u,b-.165,level(b)+.92-2*r)],.025,bevel=.008)
    for frac in (.035,.39,.73,.97):
        d=a+(b-a)*frac
        rail.path([(u,d,level(d)+.002),(u,d,level(d)+.91)],.019)
    obj=rail.finish(name,finish,'안내서의 밝은 금속 손잡이·가로대 및 앞쪽 되굽힘. 정확한 지주 개수·간격·길이는 미확인.')
    obj['근거']=GUIDE+' | '+OCT
    obj['미확인']=UNCERTAIN
    obj['component_role']='walk_fixture'


def tactile(e, coll, marker):
    # Only the footprint of the existing yellow band is registered to the
    # front photograph. Do not infer an extension on the approach or ramp.
    vertices=[];faces=[]
    left,right=.23*e.width,.86*e.width
    low,high=-.13,.09
    ntiles=round((right-left)/(high-low))
    tile=(right-left)/ntiles
    for panel in range(ntiles):
        for j in range(4):
            for k in range(4):
                u=left+(panel+(j+.5)/4.)*tile
                d=low+(k+.5)*(high-low)/4.
                start=len(vertices)
                for radius,z in ((.014,.389),(.010,.395)):
                    for s in range(8):
                        a=math.tau*s/8
                        vertices.append(e.xyz(u+math.cos(a)*radius,d+math.sin(a)*radius,z))
                for s in range(8):
                    t=(s+1)%8
                    faces.append((start+t,start+s,start+8+s,start+8+t))
                faces.append(tuple(start+8+s for s in reversed(range(8))))
    base=marker.data.materials[0]
    bumps=create_obj(e.root,coll,'윗단 점형 블록 · 원형 돌기',vertices,faces,base)
    bumps['근거']=FRONT
    bumps['미확인']='황색 띠와 점형 표면은 정면 사진에서 확인. 돌기 실제 수·높이와 타일 규격은 미확인.'


def apply(roots):
    root=roots['H8']
    if root.get('상부 현관 옆면 재검토')==7:
        return
    e=Entry(root)
    parts={o.get('부위'):o for o in root.children_recursive if o.type=='MESH'}
    steps=parts['정면 돌계단'];coll=steps.users_collection[0]
    support=parts['정면 돌계단 아래 · 운동장 연결 바닥'].data.materials[0]
    old_bed=parts['8호관 4층 계단 옆 · 사진에 보이는 녹지']
    grass=old_bed.data.materials[0]
    bpy.data.objects.remove(old_bed,do_unlink=True)
    bpy.data.objects.remove(parts['사진에 보이는 현관 우측 스테인리스 난간'],do_unlink=True)
    # Photo ratios: right edge of the fourth step, grass, inner rail, paved
    # strip and second rail. The newer front photograph confirms the order.
    w=e.width;inner=.91*w;outer=1.052*w;far=1.185*w
    rear=e.front+.26;foot=1.39
    slab(e,coll,'상부 출입구 우측 · 잔디띠',
        [(e.front-2.6,inner,.983*w,.245),(rear,inner,outer,.325),
         (-1.00,inner,outer,.251),(-.22,inner,outer,.242),(.25,inner,outer,.147),(foot,inner,outer,.025)],
        grass,support,'surface_detail','lawn',2.3)
    # Where the field roof already lies under the walk, the paving must stand
    # slightly above that deck. Its footprint stops at the visible rail ends.
    walk=slab(e,coll,'상부 출입구 우측 · 두 난간 사이 포장',
        [(rear-.09,outer,far,.396),(-1.0,outer,far,.263),(-.22,outer,far,.244),(.25,outer,far,.16),(foot,outer,far,.052)],
        ramp_material(),support,'walk_surface','unresolved_paving',.30)
    walk['경계']='사진에 보이는 짧은 현관 옆 보도. 운동장층의 평평한 보도블록길은 사용자 현장 확인.'
    approach=slab(e,coll,'정면 계단과 우측 보도 앞 · 보이는 바닥',
        [(1.084,.09*w,inner,.012),(foot,.09*w,inner,.019),(2.55,.09*w,inner,.019)],
        material('unresolved_paving'),support,'walk_surface','unresolved_paving',1.35)
    # The grass front and the approach meet this tongue. No extrapolation
    # beyond the short photographed toe (including across the lower alley).
    slab(e,coll,'우측 보도 입구 · 참 앞의 포장',
        [(foot,inner,far,.039),(foot+.38,inner,far,.019),(2.55,inner,far,.019)],
        approach.data.materials[0],support,'walk_surface','unresolved_paving',1.35)
    steel=mat('우측 경사로 무광 금속 난간',(165,167,161),.36,.70)
    stair_rail(e,coll,'우측 보도 · 잔디 쪽 손잡이',outer+.018,steel)
    stair_rail(e,coll,'우측 보도 · 운동장 쪽 손잡이',far-.018,steel)
    tactile(e,coll,parts['정면 계단 윗단 황색 점자블록'])
    from h8_field_edge import apply as plant_field_edge
    plant_field_edge(roots)
    root['상부 현관 옆면 재검토']=7
    root['상부 현관 옆 미확인']=UNCERTAIN
    bpy.context.view_layer.update()

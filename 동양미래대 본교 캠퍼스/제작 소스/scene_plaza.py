"""서쪽 광장, 3호관 전정수. 2025 답사와 학교 정면사진에서 보이는 부분."""
from math import ceil, cos, pi, sin, tau
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector

MARK = '광장 서편 실사 보완 v7'
PHOTO = 'https://m.blog.naver.com/money1950/224062473501'
SCHOOL = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus5-1.jpg'
ASSETS = Path(__file__).resolve().with_name('v7_plaza_assets')
GRADE = 12.93


def make_material(name, filename, color, roughness=.83, alpha=False):
    if (result := bpy.data.materials.get(name)):
        return result
    result = bpy.data.materials.new(name)
    result.use_nodes = True
    bsdf = result.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*color,1)
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Specular IOR Level'].default_value = .25
    if filename:
        tex = result.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(str(ASSETS/filename),check_existing=True)
        tex.image.pack()
        result.node_tree.links.new(tex.outputs['Color'],bsdf.inputs['Base Color'])
        if alpha:
            result.node_tree.links.new(tex.outputs['Alpha'],bsdf.inputs['Alpha'])
            result.use_backface_culling = False
            result.surface_render_method = 'DITHERED'
            result.alpha_threshold = .45
    result['사진'] = PHOTO
    return result


class Surface:
    def __init__(self):
        self.points=[]
        self.faces=[]
        self.uv=[]
        self.slots=[]
        self.smooth=[]

    def face(self, corners, slot=0, uv=None, smooth=False):
        points = [Vector(v) for v in corners]
        start = len(self.points)
        self.points.extend(points)
        self.faces.append(tuple(range(start,start+len(corners))))
        self.slots.append(slot)
        self.smooth.append(smooth)
        if uv is None:
            normal = (points[1]-points[0]).cross(points[2]-points[0]).normalized()
            if abs(normal.z)>.58:
                uv = [(p.x/.83,p.y/.83) for p in points]
            else:
                side=Vector((-normal.y,normal.x,0)).normalized()
                uv=[(p.dot(side)/.83,p.z/.83) for p in points]
        self.uv.extend(uv)

    def prism(self,lo,hi,slot):
        a,b,c=lo
        x,y,z=hi
        pts=((a,b,c),(x,b,c),(x,y,c),(a,y,c),(a,b,z),(x,b,z),(x,y,z),(a,y,z))
        for face in ((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):
            self.face([pts[k] for k in face],slot)

    def write(self, obj, mats):
        original=obj.data
        inv=obj.matrix_world.inverted_safe()
        mesh=bpy.data.meshes.new(obj.name+' · 실사')
        mesh.from_pydata([inv @ p for p in self.points],[],self.faces)
        for mat in mats:
            mesh.materials.append(mat)
        uv=mesh.uv_layers.new(name='근접 실사 UV')
        uv.data.foreach_set('uv',[n for pair in self.uv for n in pair])
        for p,slot,smooth in zip(mesh.polygons,self.slots,self.smooth):
            p.material_index=slot
            p.use_smooth=smooth
        mesh.update()
        obj.data=mesh
        if original.users==0:
            bpy.data.meshes.remove(original)
        return obj


def add(root,label,role='vegetation_detail'):
    obj=bpy.data.objects.new(label,bpy.data.meshes.new(label))
    root.users_collection[0].objects.link(obj)
    obj.parent=root
    obj.matrix_parent_inverse=root.matrix_world.inverted_safe()
    obj['부위']=label
    obj['campus_id']=root.get('campus_id','LAND')
    obj['component_role']=role
    bpy.context.view_layer.update()
    return obj


def outline(points,radius):
    """Ground-registered rounded boundary, sampled along straight portions too."""
    a=[Vector(p) for p in points]
    arcs=[]
    for i,b in enumerate(a):
        prev,after=a[i-1],a[(i+1)%len(a)]
        r=min(radius,.34*(b-prev).length,.34*(after-b).length)
        p=b+(prev-b).normalized()*r
        q=b+(after-b).normalized()*r
        arcs.append([p*(1-s)**2+b*(2*s*(1-s))+q*s**2 for s in (0,.25,.5,.75,1)])
    result=[]
    for i,arc in enumerate(arcs):
        result.extend(arc)
        a,b=arc[-1],arcs[(i+1)%len(arcs)][0]
        n=max(1,ceil((b-a).length/.28))
        result.extend(a.lerp(b,j/n) for j in range(1,n))
    return result


def foliage_envelope(surface, border, center, thickness, hollow):
    size=len(border)
    rings=[]
    # Contact, vertical sides and a clipped shoulder. On the southern bed,
    # let the top turn into the planted opening visible in photograph 11.
    sections=[(.055,.025),(.017,.12),(.025,.31),(.066,.405),(.16,.45)]
    if hollow:
        sections.extend(((thickness-.11,.455),(thickness-.025,.409),(thickness,.30),(thickness+.018,.055)))
    else:
        sections.extend(((thickness*.72,.46),(thickness,.463)))
    for inset,z in sections:
        ring=[]
        for k,p in enumerate(border):
            tang=(border[(k+1)%size]-border[k-1]).normalized()
            inward=Vector((-tang.y,tang.x))
            if inward.dot(center-p)<0:
                inward=-inward
            # Small undulation at clipping scale. Keep photos' long straight
            # curb lines and retain the gaps used by the walking controller.
            variance=.027*sin(p.x*3.11+p.y*.78)+.013*sin(p.y*5.13-p.x)
            q=p+inward*(inset+variance)
            ring.append(Vector((q.x,q.y,GRADE+z+(.0 if z<.1 else variance*.85))))
        rings.append(ring)
    for a,b in zip(rings,rings[1:]):
        for k in range(size):
            j=(k+1)%size
            surface.face((a[k],a[j],b[j],b[k]),smooth=True)
    if not hollow:
        # Use longitudinal strips for the cap to avoid a large concave ngon
        # along centimetre-scale differences in the clipped ridge.
        surface.face(rings[-1],smooth=False)


def hedges(roots):
    from route_ground import BEDS
    land=roots['LAND']
    hedgemat=bpy.data.materials['관목 · 조밀한 잎 표면']
    old_tips=[]
    for detail,poly in BEDS[1:]:
        label='광장 서편 · '+detail
        objs=[o for o in land.children_recursive if o.get('부위')==label]
        body=next(o for o in objs if o.get('component_role')=='walk_planting')
        old_tips.extend(o for o in objs if o.get('component_role')=='vegetation_detail')
        surface=Surface()
        center=sum((Vector(p) for p in poly),Vector((0,0)))/len(poly)
        south=detail.startswith('남쪽')
        foliage_envelope(surface,outline(poly,.35),center,.56 if south else .23,south)
        surface.write(body,[hedgemat])
        body['근거']=PHOTO+' · 2025-10-31 사진 9·11 및 서울 2025년 정사영상'
        body['미확인']='전정 후 높이와 가지 끝, 흙에 묻힌 세부는 미실측.'
    for o in old_tips:
        bpy.data.objects.remove(o,do_unlink=True)
    # Same surveyed footprint as the original southern obstacle. Reveal just
    # the soil between the two banks and attach the photographed woody growth.
    from ground_finish import material
    m=Surface()
    m.face(((-35.07,35.50,GRADE+.039),(-24.46,35.50,GRADE+.039),
            (-24.64,38.34,GRADE+.039),(-35.07,38.34,GRADE+.039)))
    o=m.write(add(land,'서편 남쪽 화단 · 관목 사이 식재면'),[material('loam')])
    o['사진']=PHOTO+' · 사진 11'
    o['미확인']='토양 종류와 안쪽 식재 경계는 가림. 캠퍼스 식재부 사진의 흙을 대표 질감으로 사용.'


def fix_south_soil_uv(roots):
    """Colour, normal and roughness all read the one metric UV map for loam."""
    from ground_finish import BASE_UV, mapping
    obj=next(o for o in roots['LAND'].children_recursive if o.get('부위')=='서편 남쪽 화단 · 관목 사이 식재면')
    if BASE_UV not in obj.data.uv_layers:
        mapping(obj,{0:('loam',1.4,.0)})
    return obj


def clock_bed(roots):
    from ground_finish import BASE_UV, FINE_UV, mapping, material
    from route_ground import BEDS
    obj=next(o for o in roots['LAND'].children_recursive if o.get('부위')=='광장 서편 · 시계 화단')
    s=Surface()
    poly=BEDS[0][1]
    # East and southeast fronts have visible masonry. Match the existing cap
    # at that point while gradually tying into the grade hidden to the west.
    heights=[GRADE+.02,GRADE+.453,GRADE+.453,GRADE+.02]
    top=[(p[0],p[1],h) for p,h in zip(poly,heights)]
    s.face(top)
    for i in range(4):
        j=(i+1)%4
        s.face(((*poly[j],GRADE-.012),(*poly[i],GRADE-.012),top[i],top[j]))
    s.write(obj,[material('loam')])
    mapping(obj,{0:('loam',1.45,.2)})
    obj['사진']=PHOTO+' · 2025-10-31 사진 11·12 | '+SCHOOL
    obj['미확인']='관목 아래 흙은 캠퍼스 식재부 대표 질감. 서쪽 화단 속 지면 높이와 재료는 미확인.'
    # The field photo resolves a wall coming round the southeastern corner.
    # Preserve the east frontage. Run only the part visible along the return.
    wall=Surface()
    y0,y1=41.23,41.54
    east=-24.40
    length=3.65
    west=east-length
    wall.prism((west,y0,GRADE),(east,y1,GRADE+.46),0)
    for r in range(4):
        z0=GRADE+.024+r*.109
        x=west-(.184 if r%2 else 0.)
        while x<east:
            a,b=max(west,x+.006),min(east,x+.367)
            if b-a>.015:
                wall.prism((a,y0-.009,z0),(b,y0,z0+.098),1)
            x+=.378
    wall.prism((west-.015,y0-.024,GRADE+.458),(east+.005,y1+.025,GRADE+.515),2)
    site=roots['SITE']
    face=next(o for o in site.children_recursive if o.name=='서쪽 화단 · 앞쪽 벽돌벽')
    cap=next(o for o in site.children_recursive if o.name=='서쪽 화단 · 벽 윗돌')
    o=wall.write(add(site,'시계 화단 · 남동 모서리의 벽돌과 덮개석','plaza_fixture'),
                 [face.data.materials[0],face.data.materials[1],cap.data.materials[0]])
    o['근거']=PHOTO+' · 사진 11 오른쪽 되돌아가는 하부 벽돌과 덮개석'
    o['미확인']='서쪽으로 가려지는 구간의 끝 위치·돌 두께는 미실측. 남서·북쪽 둘레는 미확인.'


def crown_edges(roots):
    root=roots['LAND']
    crop=make_material('3호관 · 실사 수관 끝단','h3-clipped-edge.png',(.14,.20,.055),.83,True)
    obj=next(o for o in root.children_recursive if o.get('부위')=='3호관 화단 · 전정 가지끝의 둥근 수관')
    # Each clipped core is one connected shell followed by detached texture
    # cards. The two lower and upper cap vertices are last in each core.
    shells=[]
    acc=set()
    for f in obj.data.polygons:
        if f.material_index==1:
            acc.update(f.vertices)
        elif acc:
            shells.append(sorted(acc));acc=set()
    if acc:
        shells.append(sorted(acc))
    mat=obj.matrix_world
    inv=mat.inverted_safe()
    fringe=Surface()
    count=0
    for shell in shells:
        if len(shell)!=146:
            raise ValueError(f'3호관 전정수 수관의 원본 분할을 확인하세요: {len(shell)}')
        xyz=[mat @ obj.data.vertices[k].co for k in shell]
        if xyz[0].x>-16:
            continue
        count+=1
        phase=xyz[0].x*1.87+xyz[0].y*2.11
        rng=Random(7201+shell[0])
        for k in range(18*8):
            ring,i=divmod(k,18)
            a=tau*i/18
            p=xyz[k].copy()
            # The underside in photo 7 is ragged and uneven under its dense
            # green shoulder, with occasional gaps at the outer branch ends.
            weight=(.1,.69,1.,.92,.71,.49,.27,.05)[ring]
            delta=(.025*sin(5*a+phase)+.022*sin(3*a-phase)+.008*cos(7*a+phase))*weight
            radial=(p-xyz[-2]);radial.z=0
            if radial.length>.0001:
                radial.normalize()
                p+=radial*delta
            p.z+=weight*(.033*sin(4*a+.33*phase)+.021*cos(7*a+phase))-.031*weight
            obj.data.vertices[shell[k]].co=inv @ p
            xyz[k]=p
        for ring in (2,4,6):
            for i in range(18):
                j=(i+1)%18
                a,b=xyz[ring*18+i],xyz[ring*18+j]
                side=((a+b)*.5-xyz[-2]);side.z=0
                if side.length<.001:
                    continue
                side.normalize()
                u=side*rng.uniform(.012,.045)
                z=Vector((0,0,rng.uniform(.11,.16)))
                # Reverse the cut on the shadow-side ring, showing the
                # irregular underside present in the same photograph.
                if ring==2:
                    z=-z
                v=rng.randrange(4)
                left=(v%2+.02)/2
                right=(v%2+.98)/2
                low=(v//2+.025)/2
                high=(v//2+.975)/2
                verts=(a+u-z*.25,b+u-z*.25,b+u+z*.75,a+u+z*.75)
                fringe.face(verts,0,((left,low),(right,low),(right,high),(left,high)))
    obj.data.update()
    o=fringe.write(add(root,'3호관 서단 · 사진에서 딴 전정수 잎끝'),[crop])
    o['근거']=PHOTO+' · 사진 7 전정목 수관의 깎인 윗선과 잔가지 끝.'
    o['미확인']='각 잔가지의 방향은 보이는 윤곽을 표현. 수종·뒤쪽 수관·실측 크기는 미확인.'
    return count


def shelter(roots):
    from ground_planting import xy
    # Shoulder of the northern L hedge in the 2025 25 cm orthophoto. The
    # horizontal roof and two narrow vertical profiles can also be picked
    # out over the hedge in the school's winter film. Enclosure is unresolved.
    x0,y0=xy(218.5,136.7)
    x1,y1=xy(253.3,117.4)
    base=GRADE+.016
    high=GRADE+2.54
    steel=make_material('서편 북쪽 차양 · 회색 테두리',None,(.19,.22,.21),.64)
    roof=make_material('서편 북쪽 차양 · 서울 항공사진 윗면','north-roof.jpg',(.19,.25,.24),.79)
    mesh=Surface()
    mesh.prism((x0,y0,high-.115),(x1,y1,high),0)
    mesh.face(((x0,y0,high+.002),(x1,y0,high+.002),(x1,y1,high+.002),(x0,y1,high+.002)),
              1,((0,0),(1,0),(1,1),(0,1)))
    # The two visible vertical bands belong to the elevation facing the
    # lawn. The orthophoto registers its line, not hidden supports.
    for f in (.28,.82):
        y=y0+f*(y1-y0)
        mesh.prism((x1-.155,y-.038,base),(x1-.074,y+.038,high-.114),0)
    o=mesh.write(add(roots['LAND'],'서편 북쪽 화단 · 부분 확인된 낮은 덮개','plaza_fixture'),[steel,roof])
    o['근거']='서울시 2025년 25cm 정사영상 | '+PHOTO+' · 사진 9 | https://www.youtube.com/watch?v=Mqz-5McRxAs&t=123s'
    o['미확인']='상부 직사각형과 광장 쪽 수평·수직선 일부 확인. 높이와 보이는 지지선은 사진 비례. 내부·뒤쪽 지지대·측벽·용도는 미확인.'


def apply(roots):
    if roots['LAND'].get(MARK):
        fix_south_soil_uv(roots)
        return
    bpy.context.view_layer.update()
    hedges(roots)
    fix_south_soil_uv(roots)
    clock_bed(roots)
    count=crown_edges(roots)
    shelter(roots)
    from v7_plaza_assets.south_island import plant_and_marker
    plant_and_marker(roots)
    roots['LAND'][MARK]=count
    bpy.context.view_layer.update()
    print('광장 서편 실사 반영',count,'수관',flush=True)

"""Public facade details traced in pedestrian views of halls 4 and 5."""
from collections import defaultdict
from math import hypot, cos, sin, tau
from pathlib import Path
import json
import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
from shot_studio import Studio, QUAD_UV

VIDEO = "https://www.youtube.com/watch?v=GoPUya3PD9M&t=65"
PHOTO = "https://www.dongyang.ac.kr/sites/dmu/images/sub/campus6-1.jpg"
PREFIX = "남측 긴 벽 · "


def material(label, color, roughness, metal=0, filename=None):
    name = "5호관 주현관 · " + label
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    def linear(x):
        x /= 255
        return x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4
    rgb = tuple(map(linear, color)) + (1,)
    mat.diffuse_color = rgb
    bs = mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = rgb
    bs.inputs['Metallic'].default_value = metal
    bs.inputs['Roughness'].default_value = roughness
    if filename:
        tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(str(Path(__file__).with_name('patrol_h45_assets')/filename), check_existing=True)
        tex.image.pack()
        tex.extension = 'EXTEND'
        mat.node_tree.links.new(tex.outputs['Color'], bs.inputs['Base Color'])
    mat['사진'] = VIDEO
    return mat


class Entry(Studio):
    def __init__(self, root, collection):
        self.root, self.collection = root, collection
        self.surfaces = defaultdict(list)
        self.x, self.y = -60.95,99.14
        self.vx, self.vy = -35.97-self.x,93.50-self.y
        self.length = hypot(self.vx,self.vy)
        self.nx,self.ny = self.vy/self.length,-self.vx/self.length
        self.z = float(root['base_z'])

    def finish(self):
        for (label, mat), faces in self.surfaces.items():
            name = '5호관 남쪽 현관 · ' + label
            verts = [v for face,_ in faces for v in face]
            center = sum(verts,Vector((0,0,0))) / len(verts)
            mesh = bpy.data.meshes.new(name)
            polys=[]
            first=0
            for face,_ in faces:
                polys.append(tuple(range(first, first+len(face))))
                first += len(face)
            mesh.from_pydata([v-center for v in verts], [], polys)
            mesh.materials.append(mat)
            mesh.update()
            uv=mesh.uv_layers.new(name='현관 영상 부분 사진')
            for poly,(_,coords) in zip(mesh.polygons,faces):
                for index,coord in zip(poly.loop_indices,coords):
                    uv.data[index].uv=coord
            obj=bpy.data.objects.new(name,mesh)
            self.collection.objects.link(obj)
            obj.parent=self.root
            obj.location=self.root.matrix_world.inverted()@center
            obj['부위']=PREFIX+label
            obj['campus_part']='facade_detail'
            obj['component_role']='facade_detail'
            obj['5호관 주현관 대조']=True
            obj['사진']=VIDEO

    def numeral(self, blue, side):
        # Front-plane outline of the sculpture, traced from the close shot. The
        # visible return on the left of the numeral is silver.
        points=((.10,.99),(.78,.99),(.85,.96),(.86,.87),(.84,.81),(.75,.80),(.31,.80),
                (.31,.65),(.93,.65),(.99,.62),(1,.56),(1,.11),(.96,.05),(.89,.02),
                (.12,.00),(.06,.012),(.04,.046),(.036,.15),(.059,.203),(.13,.24),
                (.70,.27),(.70,.42),(.15,.39),(.07,.405),(.026,.455),(.016,.51),
                (.015,.88),(.04,.95))
        low=.055
        height=1.67
        width=1.32/self.length
        center=.955
        yz=[Vector((x,y,0)) for x,y in points]
        fronts=[self.point(center+(x-.5)*width,low+y*height,.53) for x,y in points]
        backs=[self.point(center+(x-.5)*width,low+y*height,.11) for x,y in points]
        for tri in tessellate_polygon([yz]):
            ids=list(tri)
            vs=[fronts[i] for i in ids]
            if (vs[1]-vs[0]).cross(vs[2]-vs[0]).dot(Vector((self.nx,self.ny,0)))<0: ids.reverse()
            self.surfaces[('파란 숫자 5의 전면',blue)].append(([fronts[i] for i in ids],[(0,0)]*3))
        for i in range(len(points)):
            j=(i+1)%len(points)
            self.surfaces[('숫자 5의 은회색 두께',side)].append(([fronts[i],fronts[j],backs[j],backs[i]],QUAD_UV))


def hall_five(roots):
    root = roots['H5']
    if any(o.get('5호관 주현관 대조') for o in root.children_recursive):
        return
    originals = [o for o in root.children_recursive if o.get('부위','').startswith(PREFIX)]
    if not originals:
        raise ValueError('5호관 주현관 기존 입면을 찾지 못했습니다.')
    collection=originals[0].users_collection[0]
    for obj in originals:
        if obj['부위'][len(PREFIX):] in {'현관 짙은 유리','현관 세로틀','현관 고정창 상인방','5 표지'}:
            bpy.data.objects.remove(obj,do_unlink=True)

    s=Entry(root,collection)
    height=(float(root['eave_z'])-s.z)*.260
    trim=material('새틴 은색 문틀',(174,171,161),.35,.43)
    seal=material('문틀의 검은 고무 선',(62,59,53),.73)
    soffit=material('차양 하부의 따뜻한 회색 금속',(111,104,92),.54,.22)
    gap=material('차양 이음 그림자',(97,96,90),.61,.10)
    light=material('매입등 흰 유리',(231,225,207),.38)
    blue=material('파란색 숫자 5',(30,42,101),.54,.05)
    panels=material('표찰 옆면',(179,179,166),.55,.11)
    lo,hi=.699,.875
    stops=(0,.272,.505,.600,.806,1)
    us=[lo+(hi-lo)*f for f in stops]
    s.box('문틀 안쪽 그늘',seal,lo-.003,hi+.003,.035,height+.01,.043,.090)
    for i,(a,b) in enumerate(zip(us,us[1:])):
        m=material(f'{i+1}번째 실제 유리 반사',(107,105,99),.35,.04,f'h5-door-lite-{i+1}.jpg')
        # The captured reflections sit in individual leaves. No through-view.
        s.front('실제 유리면 '+str(i+1),m,a+.0018,b-.0018,.108,height-.086,.104)
    for pos in us:
        s.box('문짝 사이 은색 세로틀',trim,pos-.00155,pos+.00155,.046,height-.022,.095,.152)
    for a,b in zip(us,us[1:]):
        s.box('각 문짝 아래 프레임',trim,a,b,.044,.154,.102,.152)
        s.box('각 문짝 위 프레임',trim,a,b,height-.083,height-.018,.102,.150)
    central=(us[2],us[3])
    s.box('좁은 가운데 유리 위쪽 구획',trim,*central,height-.37,height-.325,.107,.148)
    # Two adjacent pairs of vertical pulls straddle the broad leaves' meeting stiles.
    for u in (us[1]-.0019,us[1]+.0019,us[4]-.0019,us[4]+.0019):
        for z in (.77,1.94):
            s.box('손잡이 고정 철물',trim,u-.00063,u+.00063,z,z+.032,.145,.221)
        s.box('유리문의 긴 금속 손잡이',trim,u-.00069,u+.00069,.77,1.972,.21,.236)
    # Two bolted plaques in the original footage; the content of present-day
    # notices cannot be read and is recorded as unverified separately.
    for tag,a,b,z1,z2,filename in (
        ('왼쪽 파란 안내판',.660,.685,1.52,2.16,'h5-entrance-left-plaque.jpg'),
        ('오른쪽 옅은 명판',.889,.909,1.48,1.87,'h5-entrance-right-plaque.jpg')):
        s.box(tag+'의 얇은 판',panels,a,b,z1,z2,.044,.081)
        face=material(tag,(161,164,156),.60,.07,filename)
        s.front(tag+' 전면',face,a,b,z1,z2,.083)
    start,end=.650,.924
    s.box('차양 밑판',soffit,start+.0008,end-.0008,height-.029,height-.004,.054,1.575)
    for i in range(1,34):
        u=start+(end-start)*i/34
        s.box('차양 밑의 세로 금속살',gap,u-.00044,u+.00044,height-.043,height-.027,.095,1.54)
    for u in (.717,.832):
        for label,mat,r,drop in (('둥근 매입등 테두리',trim,.111,.053),
                                 ('둥근 매입등 렌즈',light,.086,.056)):
            verts=[s.point(u+cos(i*tau/20)*r/s.length,height-drop,.92+sin(i*tau/20)*r)
                   for i in range(20)]
            if (verts[1]-verts[0]).cross(verts[2]-verts[0]).z>0:
                verts.reverse()
            s.surfaces[(label,mat)].append((verts,[(0,0)]*20))
    for u in (.756,.860):
        s.box('금속 차양판의 이음',gap,u-.00045,u+.00045,height+.074,height+.466,1.631,1.636)
    s.box('금속 차양판의 이음',gap,start,end,height+.205,height+.219,1.631,1.636)
    # The university's close still shows this one full awning sash pushed
    # out from the bottom of the narrow stair strip directly above the canopy.
    y0,y1=height*1.34,height*1.52
    a,b=.816,.874
    recess=material('계단창 안쪽의 그늘',(48,63,66),.68)
    glass=material('돌출 계단창의 푸른 반사',(104,159,178),.27,.17)
    s.box('차양 위 계단창의 어두운 창턱',recess,a,b,y0-.09,y1,.11,.127)
    for label,mat,du,dz,off in (('기울어진 은색 여닫이창 틀',trim,0,0,0),
                               ('기울어진 계단창의 반사면',glass,.0024,.049,.003)):
        corners=(s.point(a+du,y0+dz,.279+off),s.point(b-du,y0+dz,.279+off),
                 s.point(b-du,y1-dz,.141+off),s.point(a+du,y1-dz,.141+off))
        s.surfaces[(label,mat)].append((corners,QUAD_UV))
    for u in (a,b):
        side=[s.point(u,y0,.129),s.point(u,y0,.279),s.point(u,y1,.141),s.point(u,y1,.129)]
        s.surfaces[('계단창 틈의 측면',recess)].append((side,QUAD_UV))
    guide=material('유도블록의 황색',(222,174,42),.84)
    # The source guide marks two bands at the right-hand approach. Each tile
    # follows the existing walk mesh, including its longitudinal and crossfall.
    tiles=Path(__file__).with_name('patrol_h45_assets')/'h5-guidance-surface.json'
    for tile in json.loads(tiles.read_text(encoding='utf-8')):
        corners=[Vector(x) for x in tile['corners']]
        corners.reverse()  # positive Z is the visible side of the sloped paving
        for ids in ((0,1,2),(0,2,3)):
            s.surfaces[(tile['name'],guide)].append(([corners[i] for i in ids],[(0,0)]*3))
    s.numeral(blue,trim)
    s.finish()
    root['주현관 원본 사진']=PHOTO
    root['주현관 원본 영상']=VIDEO


def apply(roots):
    from patrol_h4_sports import apply as hall_four
    from patrol_h5_rear import apply as hall_five_rear
    hall_four(roots)
    hall_five(roots)
    hall_five_rear(roots)

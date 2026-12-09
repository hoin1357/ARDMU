"""Ground-facing detail reconstructed from the university's photographed hall 4 and 6 entrances."""
from pathlib import Path
from math import cos, sin, pi
import bpy
from mathutils import Vector
from campus_mesh import rgb_material

ASSETS = Path(__file__).parent / 'shot_entrance_assets'
GUIDE = 'https://www.dongyang.ac.kr/sites/dongyang/files/guide_for_handicapped_student20240311.pdf#page=10'
H6_PHOTO = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus7-1.jpg'


def finish(name, rgb, rough=.55, metal=0., photo=None):
    name='현관 사진 · '+name
    mat=bpy.data.materials.get(name)
    if mat:
        return mat
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    tone=rgb_material(rgb).diffuse_color[:]
    mat.diffuse_color=tone
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=tone
    shader.inputs['Roughness'].default_value=rough
    shader.inputs['Metallic'].default_value=metal
    if photo:
        image=bpy.data.images.load(str(ASSETS/photo),check_existing=True)
        image.pack()
        image.filepath='//shot_entrance_assets/'+photo
        node=mat.node_tree.nodes.new('ShaderNodeTexImage')
        node.image=image
        mat.node_tree.links.new(node.outputs['Color'],shader.inputs['Base Color'])
        if photo in ('h4-lites.jpg','h6-lower.jpg','h6-high.jpg'):
            # These measured lites include a view through glass, plus reflected daylight.
            # Preserve a small part of that radiance in the shade of the portico.
            mat.node_tree.links.new(node.outputs['Color'],shader.inputs['Emission Color'])
            shader.inputs['Emission Strength'].default_value=.18
    if '매입등 유백색' in name:
        shader.inputs['Emission Color'].default_value=tone
        shader.inputs['Emission Strength'].default_value=.48
    return mat


class FaceParts:
    def __init__(self,root,origin,along):
        self.root=root
        self.origin=Vector((*origin,0))
        self.along=Vector((*along,0)).normalized()
        self.out=Vector((self.along.y,-self.along.x,0))
        self.groups={}

    def point(self,u,d,z):
        v=self.origin+self.along*u+self.out*d
        return (v.x,v.y,z)

    def quad(self,label,mat,points,uv=((0,0),(1,0),(1,1),(0,1))):
        verts,faces,uvs=self.groups.setdefault((label,mat),([],[],[]))
        start=len(verts)
        verts.extend(self.point(*p) for p in points)
        faces.append(tuple(start+i for i in range(len(points))))
        uvs.extend(uv)

    def front(self,name,mat,x0,x1,d,z0,z1,uv=((0,0),(1,0),(1,1),(0,1))):
        self.quad(name,mat,[(x0,d,z0),(x1,d,z0),(x1,d,z1),(x0,d,z1)],uv)

    def block(self,name,mat,x0,x1,d0,d1,z0,z1):
        p=[(x0,d0),(x0,d1),(x1,d1),(x1,d0)]
        self.quad(name,mat,[(u,d,z1) for u,d in p])
        self.quad(name,mat,[(u,d,z0) for u,d in reversed(p)])
        for a,b in zip(p,p[1:]+p[:1]):
            self.quad(name,mat,[(*a,z0),(*b,z0),(*b,z1),(*a,z1)])

    def save(self):
        for (label,mat),(verts,faces,uvs) in self.groups.items():
            data=bpy.data.meshes.new(label)
            origin=Vector(verts[0])
            data.from_pydata([Vector(v)-origin for v in verts],[],faces)
            data.materials.append(mat)
            tex=data.uv_layers.new(name='현장 표면')
            for loop,co in zip(tex.data,uvs):
                loop.uv=co
            data.update()
            obj=bpy.data.objects.new(self.root.name.split(' · ')[-1]+' · '+label,data)
            self.root.users_collection[0].objects.link(obj)
            obj.parent=self.root
            obj.location=self.root.matrix_world.inverted()@origin
            obj['부위']=label
            obj['component_role']='facade_detail'
            obj['campus_part']='facade_detail'
        self.groups.clear()


def remove(root,labels):
    for obj in list(root.children_recursive):
        if obj.type=='MESH' and obj.get('부위') in labels:
            bpy.data.objects.remove(obj,do_unlink=True)


def tactile(e,x,d0,d1,end_width,z):
    ochre=finish('유도블록 · 바탕','#d9b647',.81)
    gold=finish('유도블록 · 돌기','#e8c747',.75)
    width=.30
    length=d1-d0
    count=max(1,round(length/.30))
    for i in range(count):
        a=d0+length*i/count
        b=d0+length*(i+1)/count
        e.block('선형 유도블록',ochre,x-width/2,x+width/2,a+.003,b-.003,z,z+.006)
        for j in range(4):
            k=x+(j-1.5)*.069
            e.block('유도블록 능선',gold,k-.012,k+.012,a+.019,b-.019,z+.006,z+.013)
    end_count=max(1,round(end_width/.30))
    for i in range(end_count):
        a=x-end_count*.15+i*.30
        e.block('점형 주의블록',ochre,a+.002,a+.298,d1,d1+.298,z,z+.006)
        for j in range(5):
            for k in range(5):
                # Six-sided low domes remain legible in the walking camera.
                cx=a+.037+j*.056
                cy=d1+.037+k*.056
                ring=[(cx+.013*cos(t*pi/3),cy+.013*sin(t*pi/3)) for t in range(6)]
                for h in range(6):
                    e.quad('주의블록 돌기',gold,[(cx,cy,z+.015),(*ring[(h+1)%6],z+.006),(*ring[h],z+.006)],[(.5,.5),(1,0),(0,0)])


def h4(root):
    remove(root,{'광장 면 · 현관 짙은 유리','광장 면 · 현관 세로틀','광장 면 · 현관 고정창 상인방','북측 서편 · 사진에 보이는 두 띠'})
    steel=finish('은회색 창틀','#bbbcb1',.30,.56)
    reveal=finish('4호관 녹회색 옆벽','#74827c',.73)
    golden=finish('4호관 낮은 황갈색 돌','#b79775',.65)
    brown=finish('4호관 포치 줄눈','#9b8166',.9)
    tiles=finish('4호관 따뜻한 바닥','#c3a286',.78)
    soffit=finish('4호관 금색 천장','#bbaa85',.61,.12)
    ribs=finish('4호관 천장 줄눈','#8c805f',.71)
    dark=finish('현관 재료 사이 음영','#555b54',.70)
    lamp=finish('4호관 매입등 유백색','#eadfbd',.52)
    skin=finish('4호관 문 유리의 현장 표면','#576059',.32,.12,'h4-lites.jpg')
    blue=finish('4호관 차양 앞 금속','#778b91',.45,.32)
    e=FaceParts(root,(-46.42,52.66),(0,1))
    foot=12.935
    top=15.51
    for obj in root.children_recursive:
        label=obj.get('부위','')
        if label in ('광장 면 · 현관 차양','광장 면 · 현관 차양 아랫선','광장 면 · 4호관 표지'):
            obj.location.z+=.31
        if label=='광장 면 · 현관 차양':
            obj.data.materials[0]=blue
        if label=='광장 면 · 4호관 표지':
            obj.location.y-=.62
        if label=='광장 면 · 4 표지':
            # The sign is on the front-right margin of the covered landing.
            obj.location.x+=2.55
            obj.location.z+=.33
            # The blue right-hand sign stands in front of the low return in the university image.
            # Close the original single-sided numeral so its outline reads around the corner as well.
            obj.data.materials.append(finish('4호관 숫자 옆면','#8d959b',.48,.44))
            backing=obj.modifiers.new('숫자 외곽 두께','SOLIDIFY')
            backing.thickness=.085
            backing.offset=-1.
            backing.material_offset_rim=1
            evaluated=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
            solid=bpy.data.meshes.new_from_object(evaluated)
            obj.modifiers.remove(backing)
            obj.data=solid
    # One recessed glazed front beneath the existing measured canopy. Separate door leaves preserve the frame relief.
    borders=[-2.84,-1.73,-.82,-.05,.93,1.85,2.84]
    trans=foot+(top-foot)*.79
    for i,(a,b) in enumerate(zip(borders,borders[1:])):
        d=.11 if i in (1,2,3,4) else .085
        e.front('광장 현관 · 분리된 문짝과 고정창',skin,a+.025,b-.025,d,foot+.035,trans-.029,
                [(i/6,0),((i+1)/6,0),((i+1)/6,.79),(i/6,.79)])
    for i,(a,b) in enumerate(zip(borders[::2],borders[2::2])):
        e.front('광장 현관 · 실제 상부 고정창',skin,a,b,.086,trans,top,
                [(i/3,.79),((i+1)/3,.79),((i+1)/3,1),(i/3,1)])
    for i,u in enumerate(borders):
        e.block('광장 현관 · 입체 문틀',steel,u-.032,u+.032,.115,.175,foot+.025,top if i%2==0 else trans)
    e.block('광장 현관 · 상부 틀',steel,-2.86,2.86,.11,.18,trans-.031,trans+.031)
    e.block('광장 현관 · 물막이 문턱',steel,-2.86,2.86,.09,.20,foot,foot+.033)
    for u in (-1.69,-.11):
        e.block('광장 현관 · 문 당김 손잡이',steel,u-.014,u+.014,.211,.244,foot+.83,foot+1.38)
        for h in (.86,1.35):
            e.block('광장 현관 · 손잡이 고정점',steel,u-.019,u+.019,.148,.238,foot+h-.015,foot+h+.015)
    for side in (-1,1):
        a,b=sorted((side*2.86,side*3.77))
        e.block('광장 현관 · 양쪽 고정벽',reveal,a,b,.052,.112,foot,top)
        a,b=sorted((side*3.70,side*3.81))
        e.block('광장 현관 · 처마 양옆 벽',reveal,a,b,.10,2.94,foot,top)
        a,b=sorted((side*3.36,side*3.80))
        e.block('광장 현관 · 낮은 돌 받침',golden,a,b,.12,2.94,foot,foot+.42)
    plaque=finish('4호관 현관 · 오른쪽 표찰','#adab9c',.44,.14,'h4-jamb-plate.jpg')
    e.front('광장 현관 · 오른쪽 작은 표찰',plaque,3.13,3.40,.126,foot+1.49,foot+1.70)
    for a,b in [(-2.82,-1.76),(1.88,2.81)]:
        e.block('광장 현관 · 고정창 가로띠',steel,a,b,.120,.142,foot+.96,foot+1.01)
    e.block('광장 현관 · 밝은 천장',soffit,-3.78,3.78,.07,2.978,top-.037,top)
    for n in range(79):
        x=(n-39)*.096
        e.block('광장 현관 · 천장 세로 줄눈',ribs,x-.0035,x+.0035,.11,2.966,top-.041,top-.035)
    for x,d in [(-2.80,2.05),(-1.47,.55),(.90,1.95),(1.12,.55)]:
        for name,rad,z,mat in [('광장 현관 · 매입등 테두리',.078,top-.046,dark),('광장 현관 · 매입등',.058,top-.049,lamp)]:
            arc=[(x+rad*cos(i*pi/8),d+rad*sin(i*pi/8),z) for i in range(16)]
            e.quad(name,mat,arc,[(.5+.5*cos(i*pi/8),.5+.5*sin(i*pi/8)) for i in range(16)])
    e.block('광장 현관 · 포치 바닥',brown,-3.78,3.78,.045,3.06,foot-.036,foot)
    nx,ny=17,7
    for i in range(nx):
        for j in range(ny):
            a=-3.78+7.56*i/nx;d=.045+3.015*j/ny
            e.quad('광장 현관 · 사진의 갈색 바닥 타일',tiles,[(a+.004,d+.004,foot+.002),(a+.004,d+3.015/ny-.004,foot+.002),(a+7.56/nx-.004,d+3.015/ny-.004,foot+.002),(a+7.56/nx-.004,d+.004,foot+.002)])
    tactile(e,.42,.18,2.76,1.20,foot+.006)
    e.save()
    root['4호관 광장 현관 세부 사진']=GUIDE
    # The July 2025 street photograph looks through the gap between halls 5 and 6. The registered city mesh fixes the ends of this return.
    north=FaceParts(root,(-57.83,86.41),(-1,0))
    wall=finish('4호관 북서 끝벽 · 황베이지','#d5cfb0',.84,0,'h4-north-return.jpg')
    field=finish('4호관 북서 불투명 하부 판','#c2bc9f',.73)
    seam=finish('4호관 북서 판 사이 이음','#807969',.83)
    band=finish('4호관 북서 두 청회색 띠','#85a4a1',.62)
    tile=finish('4호관 북서 적갈색 작은 무늬','#a3916e',.72)
    turf=8.405; wall_low=12.58; wall_high=30.55; height=wall_high-wall_low
    north.front('북벽 · 거리 사진과 도심 영상의 벽면',wall,0,turf,.057,wall_low,wall_high)
    north.front('북벽 · 불투명한 저층 면',field,0,turf*.86,.066,wall_low,wall_low+height*.177)
    north.front('북벽 · 사진에 보이는 하단 세로 이음',seam,turf*.536,turf*.545,.073,wall_low+.01,wall_low+height*.178)
    for lo,hi in ((.176,.210),(.385,.422),(.971,.991)):
        north.front('북벽 · 회청색 가로 띠',band,0,turf,.072,wall_low+height*lo,wall_low+height*hi)
    for u,z in ((.28,.947),(.93,.947),(.93,.763),(.28,.595),(.93,.595),(.28,.421)):
        x=u*turf;zc=wall_low+z*height
        north.front('북벽 · 사진에서 보이는 작은 적갈색 판',tile,x-.20,x+.20,.076,zc-.18,zc+.18)
    green=finish('4호관 북측 탑 옅은 청록 유리','#82aba0',.32,.10)
    for obj in root.children_recursive:
        if obj.get('부위') in ('북측 유리탑 · 청록 유리','운동장 측 유리탑 · 청록 유리'):
            obj.data.materials[0]=green
    north.save()
    root['4호관 북벽 판독 구간']='https://smap2.eseoul.go.kr:5432/tile.sqlite/building_2025/10/544/478.jpg (2025). 2025년 7월 지상 영상과 두 수평 띠, 황베이지 벽과 하단의 불투명한 면, 적갈색 무늬, 청록 탑을 대조. 낮은 판의 기능, 수목에 가려진 끝면은 미확인. https://map.kakao.com/?panoid=1198694128&pan=205.5&tilt=16&zoom=2'



def h6(root):
    remove(root,{'오목한 유리 현관 · 유리','오목한 유리 현관 · 가로틀','오목한 유리 현관 · 세로틀','외관용 유리문 금속틀'})
    sl=FaceParts(root,(-71.51,95.07),(3.69,17.36))
    length=Vector((3.69,17.36)).length
    left,right=.153*length,.657*length
    bottom=12.72
    top=20.215
    backleft=sl.point(left,-3,0)
    backright=sl.point(right,-.70,0)
    glass=FaceParts(root,backleft[:2],(backright[0]-backleft[0],backright[1]-backleft[1]))
    width=(Vector(backright)-Vector(backleft)).length
    high=finish('6호관 상부 창유리의 현장 반사','#627070',.28,.11,'h6-high.jpg')
    lower=finish('6호관 유리문에서 보이는 표면','#535c58',.33,.12,'h6-lower.jpg')
    steel=finish('6호관 새시 은회색','#a9a99d',.34,.68)
    trim=finish('6호관 유리 기밀선','#39413d',.66)
    bronze=finish('6호관 기둥 골재','#a9a69a',.83,0.,'h6-aggregate.jpg')
    joint=finish('6호관 석재 이음','#8f897c',.8)
    # The narrow left reveal, 5 upper bays and the lower metal door frames follow the near-front reference.
    fractions=(0,.158,.331,.512,.735,1.)
    uprights=(0,.115,.235,.330,.424,.521,.607,.706,1.)
    upperbase=bottom+2.43
    for i,(a,b) in enumerate(zip(uprights,uprights[1:])):
        glass.front('6호관 아래 · 문짝 및 고정창',lower,width*a,width*b,.08,bottom+.035,upperbase,
                    [(i/8,0),((i+1)/8,0),((i+1)/8,1),(i/8,1)])
    for i,u in enumerate(uprights):
        x=width*u
        glass.block('6호관 아래 · 은색 문틀',steel,x-.032,x+.032,.080,.15,bottom+.025,upperbase)
        glass.block('6호관 아래 · 검은 고무선',trim,x+.033,x+.043,.080,.131,bottom+.04,upperbase)
    for u in (.113,.235,.422):
        x=width*u-.067
        glass.block('6호관 아래 · 여닫이문 손잡이',steel,x-.013,x+.013,.192,.221,bottom+.77,bottom+1.31)
        for h in (.80,1.27):
            glass.block('6호관 아래 · 손잡이 고정점',steel,x-.015,x+.015,.14,.211,bottom+h-.014,bottom+h+.014)
    # Elevations above doors are measured as proportions of the same glazed portal.
    levels=(0,.24,.70,.82,1.)
    for i,(a,b) in enumerate(zip(fractions,fractions[1:])):
        for low,hi in zip(levels,levels[1:]):
            z0=upperbase+low*(top-upperbase)
            z1=upperbase+hi*(top-upperbase)
            glass.front('6호관 상부 · 주변이 비치는 개별 창',high,width*a,width*b,.03,z0,z1,
                        [(i/5,low),((i+1)/5,low),((i+1)/5,hi),(i/5,hi)])
    for u in fractions:
        x=width*u
        glass.block('6호관 상부 · 은회색 창살',steel,x-.028,x+.028,.032,.095,upperbase,top)
    for f in (0,.24,.70,1.):
        z=upperbase+(top-upperbase)*f
        glass.block('6호관 상부 · 가로틀',steel,0,width,.032,.094,z-.031,z+.031)
    glass.block('6호관 아래 · 문턱',steel,0,width,.056,.15,bottom,bottom+.036)
    glass.save()
    # The left pier has staggered rectangular stone courses and two small plates, all distinct in the frontal photograph.
    cnt=9
    for j in range(cnt):
        lo=bottom+(top-bottom)*j/cnt; hi=bottom+(top-bottom)*(j+1)/cnt
        cuts=(0,.48,1.) if j%2 else (0,.24,.75,1.)
        for a,b in zip(cuts,cuts[1:]):
            sl.front('6호관 현관 기둥 · 엇갈린 돌판',bronze,left*a+.006,left*b-.006,.017,lo+.005,hi-.006,
                     [(0,0),(2,0),(2,1.5),(0,1.5)])
        for v in cuts[1:-1]:
            sl.front('6호관 현관 기둥 · 줄눈',joint,left*v-.006,left*v+.006,.019,lo,hi)
        sl.front('6호관 현관 기둥 · 줄눈',joint,0,left,.019,lo-.006,lo+.006)
    plate_dark=finish('6호관 현관 · 기둥 짙은 표찰','#77755b',.42,.28,'h6-plaque.jpg')
    plate_light=finish('6호관 현관 · 기둥 밝은 표찰','#acaaa2',.45,.19,'h6-other-plate.jpg')
    for u,w,h,mat in ((.68,.32,.42,plate_dark),(.36,.26,.31,plate_light)):
        x=left*u
        sl.block('6호관 현관 · 표찰 두께',steel,x-w/2,x+w/2,.022,.038,bottom+1.09,bottom+1.09+h)
        sl.front('6호관 현관 · 기둥 표찰',mat,x-w/2,x+w/2,.040,bottom+1.09,bottom+1.09+h)
    # Floor below the glazed front is individually laid stone. The tactile strip in the university photograph ends at the frontage.
    pavers=finish('6호관 현관 · 회색 보도석','#aeada6',.82)
    zt=bottom+.018
    for i in range(12):
        u0=left+(right-left)*i/12; u1=left+(right-left)*(i+1)/12
        def dback(u):return -3+2.3*(u-left)/(right-left)
        for j in range(5):
            a0=dback(u0)*(1-j/5);a1=dback(u1)*(1-j/5)
            b0=dback(u0)*(1-(j+1)/5);b1=dback(u1)*(1-(j+1)/5)
            sl.quad('6호관 현관 · 포치 포석',pavers,[(u0+.005,a0+.005,zt),(u0+.005,b0-.005,zt),(u1-.005,b1-.005,zt),(u1-.005,a1+.005,zt)])
    x=left+(right-left)*.217
    tactile(sl,x,-2.41,-.30,.90,zt+.003)
    for obj in root.children_recursive:
        if obj.get('부위') in ('현관 파란 숫자 6','숫자 표지 금속 옆면'):
            base=Vector(sl.point(left+.09,-.30,12.74))
            for v in obj.data.vertices:
                world=obj.matrix_world@v.co
                v.co=obj.matrix_world.inverted()@(base+(world-base)*.80)
            obj.data.update()
    sl.save()
    root['6호관 현관 세부 사진']=GUIDE+' | '+H6_PHOTO+' | https://blog.naver.com/kmu2333/221381375104'
    root['6호관 유리 정합']='상부 유리는 현장 반사 사진에서 즉시 보이는 각 판을 분리. 하부 문 세로틀, 기둥 표찰, 유도블록은 대학 안내서와 대조. 실제 제품 및 실측 깊이 미확인.'


def apply(roots):
    h4(roots['H4'])
    h6(roots['H6'])
    bpy.context.view_layer.update()

"""Photo-located playing-field fixtures in the campus survey's metre system."""
from math import cos, hypot, pi, sin
from pathlib import Path
import struct
import zlib

import bpy
from ground_field import court_uv, pitch_uv
from grounds import GroundParts, xy


GROUND_PHOTO = 'https://m.blog.naver.com/money1950/224062473501'
COURT_PHOTO = 'https://www.dongyang.ac.kr/bbs/dmu/758/61351/download.do#page=18'
SCHOOL_SPORT = 'https://www.dongyang.ac.kr/CrossEditor/binary/images/000047/노들체전12수정.jpg'
COURT_Z = 12.67
FIELD_Z = 12.37


def world(mapper, u, v):
    return xy(*mapper(u,v))


def block(h, name, mapper, points, bottom, top, color):
    h.prism(name, [world(mapper, u,v) for u,v in points], bottom, top, color)


def wire_image():
    """Tile of square woven cord. Smooth alpha retains coverage as mips shrink."""
    name = '방구망 · 사각 망실'
    if bpy.data.images.get(name):
        return bpy.data.images[name]
    size = 64
    def coverage(i):
        d = abs((i + .5) - size/2)
        return max(0., min(1., 2.55 - d))
    png = bytearray()
    for y in range(size):
        png.append(0)
        for x in range(size):
            a = max(coverage(x), coverage(y))
            png.extend((42,46,43,round(255*a)))
    def chunk(kind, data):
        return struct.pack('>I',len(data)) + kind + data + struct.pack('>I',zlib.crc32(kind+data))
    blob = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR',struct.pack('>2I5B',size,size,8,6,0,0,0)) + chunk(b'IDAT',zlib.compress(png,9)) + chunk(b'IEND',b'')
    image = bpy.data.images.new(name, width=size, height=size, alpha=True)
    image.source='FILE'
    image.filepath='//ball-stop-weave.png'
    image.pack(data=blob, data_len=len(blob))
    return image


def net_material():
    name = '운동장 · 검은 방구망 직조'
    if bpy.data.materials.get(name):
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes=True
    mat.surface_render_method='BLENDED'
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.87
    tile=mat.node_tree.nodes.new('ShaderNodeTexImage')
    tile.image=wire_image()
    tile.extension='REPEAT'
    mat.node_tree.links.new(tile.outputs['Color'],shader.inputs['Base Color'])
    mat.node_tree.links.new(tile.outputs['Alpha'],shader.inputs['Alpha'])
    return mat


def net_strip(h, label, start, end, low, high):
    a=world(pitch_uv,*start)
    b=world(pitch_uv,*end)
    dx,dy=b[0]-a[0],b[1]-a[1]
    length=hypot(dx,dy)
    verts=[(*a,low),(*b,low),(*b,high),(*a,high)]
    mesh=bpy.data.meshes.new(label)
    mesh.from_pydata(verts,[],[(0,1,2,3)])
    mesh.materials.append(net_material())
    uv=mesh.uv_layers.new(name='망눈 간격')
    spacing=.055
    for loop,coords in zip(uv.data,((0,0),(length/spacing,0),(length/spacing,(high-low)/spacing),(0,(high-low)/spacing))):
        loop.uv=coords
    mesh.update()
    obj=bpy.data.objects.new(label,mesh)
    h.details.objects.link(obj)
    obj.parent=h.root
    obj.location=-h.root.location
    obj['부위']=label
    obj['사진']=GROUND_PHOTO
    obj['표현 범위']='지주와 울타리 방향은 사진 대조. 망눈과 실 두께는 사진에 맞춘 비례값.'
    # Low steel edge of each documented continuous run doubles as its collider.
    base=label.replace('사각 망','하단')
    nx,ny=-dy*.033/length,dx*.033/length
    h.prism(base,[(a[0]+nx,a[1]+ny),(b[0]+nx,b[1]+ny),(b[0]-nx,b[1]-ny),(a[0]-nx,a[1]-ny)],low,low+.065,'#515651')
    h.roles[base]='walk_fence_line'


def field_net(h,g):
    low,high=FIELD_Z+.085,FIELD_Z+4.95
    net_strip(h,'운동장 · 동측 방구망 사각 망',(604,18),(604,337),low,high)
    net_strip(h,'운동장 · 남측 방구망 사각 망',(302,347),(603,347),low,high)
    # Existing upright positions observed behind the goal run from 117 to 212.
    # The side photograph shows the same above-deck fence toward the grandstand.
    def beam(label,a,za,b,zb,w,color):
        g.bar3(label,(*pitch_uv(*a),FIELD_Z+za),(*pitch_uv(*b),FIELD_Z+zb),w,color)
    for y in (18,38,58,78,98,233,254,275,296,317,337):
        beam('운동장 동측 · 방구망 연장 지주',(604,y),.07,(604,y),4.97,.096,'#818580')
    for lo,hi in ((18,117),(212,337)):
        for z,w in ((1.48,.044),(3.12,.044),(4.97,.083)):
            beam('운동장 동측 · 방구망 연장 띠장',(604,lo),z,(604,hi),z,w,'#757b77')
    for z in (.38,.90):
        lo,hi=(604,18),(604,337)
        pts=[world(pitch_uv,*lo),world(pitch_uv,*hi)]
        x0,y0=pts[0];x1,y1=pts[1]
        d=hypot(x1-x0,y1-y0)
        nx,ny=-(y1-y0)*.020/d,(x1-x0)*.020/d
        h.prism('운동장 동측 · 울타리 검은 가로판',[(x0+nx,y0+ny),(x1+nx,y1+ny),(x1-nx,y1-ny),(x0-nx,y0-ny)],FIELD_Z+z-.075,FIELD_Z+z+.075,'#343738')


def baskets(h,g):
    z0=COURT_Z
    for far in (False,True):
        def cv(x,y):
            return court_uv(x,491-y if far else y)
        def plate(label,outline,bottom,top,color):
            block(h,label,cv,outline,z0+bottom,z0+top,color)
        def beam(label,a,b,w,color):
            g.bar3(label,(*cv(*a[:2]),z0+a[2]),(*cv(*b[:2]),z0+b[2]),w,color)
        plate('농구장 골대 · 황색 기단',[(144,4),(156,4),(156,12),(144,12)],.05,.20,'#d4a341')
        # Recesses at the returns give the navy vinyl pad round front edges.
        pad=[(147.5,5.4),(152.5,5.4),(153.1,6.0),(153.1,10.),(152.6,10.6),
             (147.4,10.6),(146.9,10.),(146.9,6.)]
        plate('농구장 골대 · 감청색 기둥 보호대',pad,.20,2.53,'#26384e')
        for x in (147.15,152.85):
            beam('농구장 골대 · 보호대 가장자리',(x,10.12,.27),(x,10.12,2.47),.012,'#45546a')
        # Each upper return is visibly braced back to the mast in the ground view.
        for x in (134.3,165.7):
            beam('농구장 골대 · 보드 뒤 대각 버팀대',(150,8,2.91),(x,29,3.93),.055,'#9b9e9a')
        beam('농구장 골대 · 팔 아래 보호 덮개',(150,9.4,2.84),(150,24.5,3.21),.21,'#2c3c55')
        beam('농구장 골대 · 림 연결쇠',(150,29.2,3.055),(150,31.2,3.055),.06,'#8a5741')
        # Fine knotted net hangs below the ring, open at the lower end.
        count=12
        for i in range(count):
            a=i*2*pi/count
            for s in (-1,1):
                b=a+s*pi/count
                c=a+s*2*pi/count
                start=(150+4.06*cos(a),34.2+4.06*sin(a),3.028)
                mid=(150+3.6*cos(b),34.2+3.6*sin(b),2.89)
                tip=(150+2.85*cos(c),34.2+2.85*sin(c),2.70)
                for p,q in ((start,mid),(mid,tip)):
                    beam('농구장 골대 · 림 아래 그물',p,q,.008,'#d0d0bc')
    h.note('운동장 부속 사진',f'{COURT_PHOTO} · {GROUND_PHOTO} · {SCHOOL_SPORT} · 사진에서 확인한 농구대 남색 보호패드·황색 기단·보드 버팀대, 축구장 방구망. 기둥 연장 간격과 그물 굵기는 사진 비례.')


def build(h):
    g=GroundParts(h)
    field_net(h,g)
    baskets(h,g)

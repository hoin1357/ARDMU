"""The exposed face of the low wall along the east side of the Hall 8 alley."""
from pathlib import Path
import struct
import zlib

import bpy
from mathutils import Vector
import numpy as np

from campus_mesh import COLORS, rgb_material
from street_gate_approaches import WEST, WEST_ALLEY, west_z


def panel_finish(name, quad):
    mat=bpy.data.materials.get(name)
    if mat:
        return mat
    photo=Path(__file__).resolve().parents[1]/'참고 자료'/'첨부 장면 근거'/'H8-sign-1212986291.jpg'
    # Rectify only exposed wall pixels. Neither sample contains a sign or a person.
    source=bpy.data.images.load(str(photo),check_existing=False)
    source.colorspace_settings.name='Non-Color'
    width,height=source.size[:]
    pixels=np.empty(width*height*source.channels,dtype=np.float32)
    source.pixels.foreach_get(pixels)
    pixels=pixels.reshape(height,width,source.channels)[::-1,:,:3]
    bpy.data.images.remove(source)
    tl,bl,br,tr=np.reshape(quad,(4,2))
    u=np.linspace(0,1,40)[None,:,None]
    v=np.linspace(0,1,96)[:,None,None]
    uv=(1-v)*((1-u)*tl+u*tr)+v*((1-u)*bl+u*br)
    x,y=np.moveaxis(uv,-1,0)
    i,j=x.astype(int),y.astype(int)
    dx,dy=(x-i)[:,:,None],(y-j)[:,:,None]
    top=(1-dx)*pixels[j,i]+dx*pixels[j,i+1]
    bot=(1-dx)*pixels[j+1,i]+dx*pixels[j+1,i+1]
    rows=np.rint(255*((1-dy)*top+dy*bot)).clip(0,255).astype('uint8')
    def chunk(tag,data):
        return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data))
    header=chunk(b'IHDR',struct.pack('>IIBBBBB',40,96,8,2,0,0,0))
    blob=b'\x89PNG\r\n\x1a\n'+header+chunk(b'IDAT',zlib.compress(b''.join(b'\0'+r.tobytes() for r in rows)))+chunk(b'IEND',b'')
    image=bpy.data.images.new(name,width=40,height=96,alpha=False)
    image.source='FILE'
    image.filepath='//'+name+'.png'
    image.pack(data=blob,data_len=len(blob))
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.88
    tex=mat.node_tree.nodes.new('ShaderNodeTexImage')
    tex.image=image
    mat.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
    mat['사진']=WEST
    return mat


WALL_NAME = '8호관 서문 · 골목 오른쪽 낮은 담장'
INFILL_NAME = '8호관 서문 · 담장 뒤 벽 하부 접합'


def tree_recess(root, line, outward):
    """Close the unmeshed recess bounded by the modeled alley and the two façades."""
    from street_gate_approaches import part
    from survey_road_frontages import ANGLE, ORIGIN
    from math import cos, radians, sin

    cs, sn = cos(radians(ANGLE)), sin(radians(ANGLE))
    east, north = Vector((cs, sn)), Vector((-sn, cs))
    origin = Vector(ORIGIN)
    def xy(u, v):
        return origin + u*east + v*north
    def station(p):
        return (p-origin).dot(north)
    def wall_edge(v):
        for a, b in zip(line, line[1:]):
            if v <= station(b) + .0001:
                fraction = (v-station(a))/(station(b)-station(a))
                return a.lerp(b, fraction) + outward*.08
        raise ValueError('West wall station lies outside the modeled return')

    # Rear and side edge coordinates are the existing brick façade footprints.
    # Keep the original pavement outside the wall entirely free of added faces.
    near, far = station(line[0]), station(line[-1])
    side_u, rear_u, rear_v = 9.37, 7.517, 16.74
    vertices, top = [], []
    wall_stations = {station(p) for p in line if station(p)<rear_v}
    for v in sorted(wall_stations | {near, 14.1, rear_v}):
        edge = wall_edge(v)
        grade = west_z(*edge)
        side_z = west_z(*ORIGIN) - .20  # inside the existing side wall's bottom
        blend = (rear_u-(edge-origin).dot(east))/(side_u-(edge-origin).dot(east))
        mid_z = grade + blend*(side_z-grade)
        if v == rear_v:
            mid_z = side_z = .055  # rear brick wall starts at model Z +.05 m
        row = len(vertices)
        vertices.extend([(*edge,grade), (*xy(rear_u,v),mid_z), (*xy(side_u,v),side_z)])
        if row:
            for i in (row-3,row-2):
                top.extend(((i,i+1,i+4),(i,i+4,i+3)))
    # The brick wall ends before the stone wall. Return to the end of that
    # wall without covering the stair landing beyond the recess.
    end = wall_edge(far)
    vertices.append((*end,west_z(*end)))
    last = len(vertices)-1
    top.append((last-3,last-2,last))
    # A closed underside keeps the seam opaque when viewed from below.
    count = len(vertices)
    vertices.extend((x,y,z-.18) for x,y,z in vertices[:count])
    faces = top + [tuple(count+i for i in reversed(face)) for face in top]
    border = {}
    for face in top:
        for a,b in zip(face, face[1:]+face[:1]):
            if (b,a) in border:
                del border[b,a]
            else:
                border[a,b] = True
    faces.extend((a,a+count,b+count,b) for a,b in border)
    obj = part(root, INFILL_NAME, vertices, faces, '87867b', '기존 보도 높이와 양쪽 외벽 하단의 모형 접합')
    obj['미확인'] = '근거 사진·영상 없음 (확인 필요) · 담장 뒤 밑동, 지반 높이·재료'


def apply(roots, replace=False):
    root=roots['LAND']
    name=WALL_NAME
    existing=[obj for obj in root.children_recursive if obj.get('부위') in (name,INFILL_NAME)]
    if existing and not replace and {obj.get('부위') for obj in existing} == {name,INFILL_NAME}:
        return
    for color in ('93948b','87867b'):
        saved=bpy.data.materials.get('캠퍼스 외장 · '+color.upper())
        if saved:
            COLORS.setdefault(color,saved)
    if existing:
        for obj in existing:
            mesh=obj.data
            bpy.data.objects.remove(obj,do_unlink=True)
            if not mesh.users:
                bpy.data.meshes.remove(mesh)
    right=[Vector(b) for a,b in WEST_ALLEY]
    # The end next to the shop is set back from the street. At the other end
    # only the portion in front of the tree can be seen from the road.
    start=right[0].lerp(right[1],.85)
    end=right[2].lerp(right[3],.80)
    seam=right[1].lerp(right[2],.53)
    inward=(right[2]-right[1]).normalized()
    outward=Vector((inward.y,-inward.x))
    cap=outward*.10
    vertices=[]
    faces=[]
    indices=[]
    uvs=[]
    length=0
    def face(points,index,coords):
        base=len(vertices)
        vertices.extend(points)
        faces.append(tuple(range(base,base+len(points))))
        indices.append(index)
        uvs.extend(coords)
    def point(p,h):
        return p.x,p.y,west_z(p.x,p.y)+h
    def section(a,b,index):
        nonlocal length
        d=(b-a).length
        # Material reset only at a change of panel. The photo sample's
        # proportions register the size of the stone grain with the wall.
        u,v=length/.64,(length+d)/.64
        low,height=-.12,1.93
        uv_low=(low+.01)/(height+.01)
        face([point(b,low),point(a,low),point(a,height),point(b,height)],index,
             [(v,uv_low),(u,uv_low),(u,1),(v,1)])
        face([point(a,height),point(a+cap,height),point(b+cap,height),point(b,height)],2,
             [(0,0),(0,1),(1,1),(1,0)])
        face([point(a+cap,low),point(b+cap,low),point(b+cap,height),point(a+cap,height)],2,
             [(0,0),(1,0),(1,1),(0,1)])
        face([point(a,low),point(b,low),point(b+cap,low),point(a+cap,low)],2,
             [(0,0),(1,0),(1,1),(0,1)])
        length+=d
    section(start,right[1],0)
    section(right[1],seam,0)
    step=(end-seam)/5
    stations=[seam+i*step for i in range(5)]+[end]
    for p,q in zip(stations,stations[1:]):
        # Pale upright strips are visible between the darker, mottled panels.
        edge=p+step.normalized()*.10
        section(p,edge,2)
        section(edge,q,1)
    for p,reverse in ((start,False),(end,True)):
        ring=[point(p,-.12),point(p+cap,-.12),point(p+cap,1.93),point(p,1.93)]
        face(ring[::-1] if reverse else ring,2,[(0,0),(1,0),(1,1),(0,1)])
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.materials.append(panel_finish('서문 담장 · 밝은 판 표면',(982,460,982,577,1010,587,1010,464)))
    mesh.materials.append(panel_finish('서문 담장 · 어두운 판 표면',(792,434,792,505,815,511,815,437)))
    mesh.materials.append(rgb_material('93948b'))
    uv=mesh.uv_layers.new(name='로드뷰 표면')
    for i,p in enumerate(mesh.polygons):
        p.material_index=indices[i]
        for loop in p.loop_indices:
            uv.data[loop].uv=uvs[loop]
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    root.users_collection[0].objects.link(obj)
    obj.parent=root
    obj.matrix_parent_inverse=root.matrix_world.inverted()
    obj['부위']=name
    obj['component_role']='walk_fixture'
    obj['사진']=WEST
    obj['미확인']='보도 쪽 판면과 상단은 사진 비례. 근거 사진·영상 없음 (확인 필요) · 담장 뒤편과 지반 접합부.'
    tree_recess(root,[start,right[1],seam,end],outward)

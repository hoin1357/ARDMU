"""Contact shading for the photographed interiors, in a second UV channel.

Rays see only geometry from the same photographed floor. Other campus shells
coincide with the rooms in the editable file and must never darken the bake.
"""
from collections import defaultdict
from math import ceil, cos, sin, sqrt
from pathlib import Path
import struct
import tempfile
import zlib

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


UV = "SurveyAO"
REACH = 1.38
TEXELS = 9
PADDING = 3
RECEIVERS = ("바닥", "벽체", "걸레받이", "천장", "벽판", "디딤판", "계단참", "좌판",
             "벤치 받침", "노출콘크리트 기둥", "강당 현관 돌출벽", "승강장 흰 천장")
DIRECTIONS = tuple((sqrt((i+.5)/18)*cos(i*2.39996),sqrt((i+.5)/18)*sin(i*2.39996),
                    sqrt(1-(i+.5)/18)) for i in range(18))


def occluders(objects):
    verts, faces=[],[]
    for ob in objects:
        # The movable leaf can be parked in two different positions. Bake the
        # frame's contact shade but leave the open passage free of a closed-door shadow.
        if ob.get("survey_door_key"):continue
        mat=ob.data.materials[0]
        if mat.name.endswith((" · lamp"," · light")):continue
        shader=mat.node_tree.nodes.get("Principled BSDF") if mat.use_nodes else None
        if shader and shader.inputs["Alpha"].default_value < .75:continue
        mesh=ob.data
        start=len(verts)
        verts.extend(ob.matrix_world@v.co for v in mesh.vertices)
        faces.extend(tuple(start+i for i in face.vertices) for face in mesh.polygons)
    return BVHTree.FromPolygons(verts,faces,all_triangles=False)


def charts(objects):
    patches=[]
    for ob in objects:
        key=ob.get("부위","").rsplit(" · ",1)[-1]
        if not any(word in key for word in RECEIVERS):continue
        mesh=ob.data
        mat=mesh.materials[0]
        if mat.name.endswith((" · light"," · lamp"," · glass")):continue
        uv=None
        for poly in mesh.polygons:
            if len(poly.vertices)!=4 or poly.area<.035:continue
            a,b,_,d=[ob.matrix_world@mesh.vertices[i].co for i in poly.vertices]
            u,v=b-a,d-a
            if min(u.length,v.length)<.025 or abs(u.normalized().dot(v.normalized()))>.04:continue
            if uv is None:
                uv=mesh.uv_layers.new(name=UV,do_init=False)
            w,h=(max(2,min(384,ceil(vec.length*TEXELS))) for vec in (u,v))
            patches.append((w,h,a,u,v,uv,tuple(poly.loop_indices),ob))
    return sorted(patches,key=lambda c:(-c[1],-c[0]))


def place(patches):
    width=1024
    locations=[]
    # Reserve a white texel and its mip padding for uncharted narrow faces.
    x,y,row=8,8,0
    for w,h,*_ in patches:
        if x+w+PADDING*2>width:
            x,y,row=0,y+row,0
        locations.append((x+PADDING,y+PADDING))
        row=max(row,h+PADDING*2)
        x+=w+PADDING*2
    height=1<<(y+row-1).bit_length()
    return width,height,locations


def shade(tree,w,h,a,u,v):
    normal=u.cross(v).normalized()
    tangent=u.normalized();across=normal.cross(tangent)
    rays=[(tangent*x+across*y+normal*z).normalized() for x,y,z in DIRECTIONS]
    shade=np.empty((h,w),dtype=np.uint8)
    origin=a+normal*.018
    stride=u/w
    for j in range(h):
        p=origin+v*((j+.5)/h)+u*(.5/w)
        for i in range(w):
            total=0.
            for ray in rays:
                hit=tree.ray_cast(p,ray,REACH)[3]
                if hit is not None:total+=(1-hit/REACH)**1.15
            shade[j,i]=round(255*(1-.87*total/len(rays)))
            p+=stride
    return shade


def packed_image(name,buffer,folder):
    h,w=buffer.shape
    def chunk(tag,data):
        return struct.pack(">I",len(data))+tag+data+struct.pack(">I",zlib.crc32(tag+data))
    # Blender UV origin is bottom left. PNG scanlines start at the top.
    pixels=b"".join(b"\0"+row.tobytes() for row in buffer[::-1])
    png=(b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",w,h,8,0,0,0,0))+
         chunk(b"IDAT",zlib.compress(pixels,8))+chunk(b"IEND",b""))
    path=folder/(name+".png")
    path.write_bytes(png)
    im=bpy.data.images.load(str(path))
    im.name="Survey AO "+name
    im.colorspace_settings.name="Non-Color"
    im.pack()
    return im


def ao_socket():
    group=bpy.data.node_groups.get("glTF Material Output")
    if not group:group=bpy.data.node_groups.new("glTF Material Output","ShaderNodeTree")
    if not group.interface.items_tree.get("Occlusion"):
        group.interface.new_socket(name="Occlusion",in_out="INPUT",socket_type="NodeSocketFloat")
    return group


def bind(ob,image,materials,level):
    source=ob.data.materials[0]
    if source not in materials:
        mat=source.copy()
        mat.name=f"현장사진 · {level} · {source.name.removeprefix('현장사진 · ')}"
        nt=mat.node_tree
        tex=nt.nodes.new("ShaderNodeTexImage");tex.image=image;tex.label="간접광 차폐"
        uv=nt.nodes.new("ShaderNodeUVMap");uv.uv_map=UV
        nt.links.new(uv.outputs["UV"],tex.inputs["Vector"])
        out=nt.nodes.new("ShaderNodeGroup");out.node_tree=ao_socket()
        nt.links.new(tex.outputs["Color"],out.inputs["Occlusion"])
        materials[source]=mat
    ob.data.materials[0]=materials[source]


def bake(objects):
    levels=defaultdict(list)
    for ob in objects:
        level=ob.get("survey_level")
        if level in ("inside3","inside4","inside6","inside8f1"):
            levels[level].append(ob)
    with tempfile.TemporaryDirectory(prefix="campus-room-ao-") as tmp:
        for level,parts in levels.items():
            patches=charts(parts)
            if not patches:continue
            tree=occluders(parts)
            width,height,locations=place(patches)
            buffer=np.full((height,width),255,dtype=np.uint8)
            touched=set()
            for (w,h,a,u,v,uv,loops,ob),(x,y) in zip(patches,locations):
                if ob not in touched:
                    for corner in uv.data:corner.uv=(3/width,3/height)
                    touched.add(ob)
                values=shade(tree,w,h,a,u,v)
                pad=PADDING
                buffer[y-pad:y+h+pad,x-pad:x+w+pad]=np.pad(values,pad,mode="edge")
                for i,(s,t) in zip(loops,[(0,0),(1,0),(1,1),(0,1)]):
                    uv.data[i].uv=((x+s*w)/width,(y+t*h)/height)
            image=packed_image(level,buffer,Path(tmp))
            materials={}
            for ob in touched:bind(ob,image,materials,level)
            print("Contact atlas",level,len(patches),"patches",width,height,flush=True)


def native_lights(objects):
    """Emit light from photographed fixtures when the editable file is rendered."""
    profiles={"inside3":(1,.94,.87),"inside4":(1,.85,.65),
              "inside6":(1,.96,.90),"inside8f1":(.96,.98,1)}
    lights=[]
    for ob in list(objects):
        level=ob.get("survey_level")
        if level not in profiles or ob.type!="MESH":continue
        mat=ob.data.materials[0]
        # Luminous LED lettering and translucent glazing keep their own surface
        # radiance. Only lamps and tubes are area fixtures in the editable file.
        if not mat.name.endswith((" · lamp"," · light")):continue
        groups=[]
        for poly in ob.data.polygons:
            if poly.area<.001 or (ob.matrix_world.to_3x3()@poly.normal).z>-.40:continue
            at=ob.matrix_world@poly.center
            group=next((g for g in groups if (g[0]-at).length<.65),None)
            if group is None:groups.append([at,poly.area])
            else:group[1]+=poly.area
        for at,area in groups:
            data=bpy.data.lights.new("촬영 구간 등기구","AREA");data.color=profiles[level]
            data.energy=min(440,66+85*area)
            data.shape="DISK";data.size=max(.26,min(2.4,sqrt(area)*1.35))
            lamp=bpy.data.objects.new(f"{ob.name} · 실내광",data)
            ob.users_collection[0].objects.link(lamp)
            lamp.parent=ob.parent;lamp.matrix_parent_inverse=ob.parent.matrix_world.inverted()
            lamp.location=at+Vector((0,0,-.08));lamp["survey_fixture_light"]=True
            lights.append(lamp)
    print("Editable fixture lights",len(lights),flush=True)

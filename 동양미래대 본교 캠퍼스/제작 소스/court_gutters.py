"""Visible basketball-deck drain covers, registered to the existing blue floor."""
from math import ceil
from pathlib import Path

import bpy

from ground_field import court_uv
from grounds import xy


ASSETS=Path(__file__).with_name('fixture_assets')
PHOTO='https://m.blog.naver.com/money1950/224062473501'
PHOTO_BASE=12.67


def material(name, color, roughness, metal, color_file=None, normal_file=None, masked=False):
    mat=bpy.data.materials.get(name)
    if mat:
        return mat
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*color,1.)
    mat.diffuse_color=(*color,1.)
    shader.inputs['Roughness'].default_value=roughness
    shader.inputs['Metallic'].default_value=metal
    def texture(filename,raw=False):
        image=bpy.data.images.load(str(ASSETS/filename),check_existing=True)
        if raw:
            image.colorspace_settings.name='Non-Color'
        if not image.packed_file:
            image.pack()
        node=mat.node_tree.nodes.new('ShaderNodeTexImage')
        node.image=image
        return node
    if color_file:
        node=texture(color_file)
        mat.node_tree.links.new(node.outputs['Color'],shader.inputs['Base Color'])
        if masked:
            alpha=mat.node_tree.nodes.new('ShaderNodeMath')
            alpha.operation='GREATER_THAN'
            alpha.inputs[1].default_value=.42
            mat.node_tree.links.new(node.outputs['Alpha'],alpha.inputs[0])
            mat.node_tree.links.new(alpha.outputs[0],shader.inputs['Alpha'])
            mat.use_backface_culling=False
    if normal_file:
        node=texture(normal_file,True)
        bump=mat.node_tree.nodes.new('ShaderNodeNormalMap')
        bump.inputs['Strength'].default_value=.52
        mat.node_tree.links.new(node.outputs['Color'],bump.inputs['Color'])
        mat.node_tree.links.new(bump.outputs['Normal'],shader.inputs['Normal'])
    return mat


def apply(scene,roots):
    name='농구장 배수 · 확인된 두 변의 덮개'
    if scene.objects.get(name) is not None:
        return
    land=roots['LAND']
    vertices,faces,slots,coords=[],[],[],[]
    def quad(a,b,c,d,z,slot,uvs=((0,1),(1,1),(1,0),(0,0))):
        xy_values=[xy(*court_uv(*q)) for q in (a,b,c,d)]
        ids=list(range(len(vertices),len(vertices)+4))
        vertices.extend((x,y,PHOTO_BASE+z) for x,y in xy_values)
        area=sum(xy_values[i][0]*xy_values[(i+1)%4][1]-xy_values[(i+1)%4][0]*xy_values[i][1] for i in range(4))
        if area<0:
            ids.reverse()
            uvs=tuple(reversed(uvs))
        faces.append(ids);coords.extend(uvs);slots.append(slot)

    def run(start,end,step,width,slot,point,a_offset=0.):
        # Drain centreline and lip share the projected edge coordinates.
        # A dark backing underneath the photographed holes shows recess depth.
        def strip(a,b,d,e,z,index,uvs=((0,1),(1,1),(1,0),(0,0))):
            quad(point(a,d),point(b,d),point(b,e),point(a,e),z,index,uvs)
        strip(start,end,a_offset,width,.015,0)
        strip(start,end,a_offset,a_offset+.24,.033,3)
        strip(start,end,width-.17,width,.029,3)
        for i in range(ceil((end-start)/step)):
            a=start+step*i
            b=min(end,a+step)
            if b-a<.08:
                continue
            t=(b-a)/step
            if slot==2:
                uv=((1,t),(1,0),(0,0),(0,t))
            elif slot==4:
                uv=((0,4),(t,4),(t,0),(0,0))
            else:
                uv=((0,1),(t,1),(t,0),(0,0))
            strip(a+.026,b-.026,a_offset+.25,width-.18,.030,slot,uv)

    # Looking from the academic-building end south into the block of flats,
    # the photo's left sideline borders the narrow green strip to the pitch.
    # The lower near baseline exits the frame partway beyond the goal.
    east=lambda t,depth:(300.+depth,t)
    north=lambda t,depth:(300.-t,-depth)
    run(0.,463.,17.9,6.0,2,east)
    run(0.,11.6,18.2,8.8,1,north)
    run(11.6,24.0,12.4,8.8,4,north)
    run(24.0,172.5,18.2,8.8,1,north)
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    materials=[
        material('배수구 · 커버 아래의 그늘',(.025,.024,.021),.86,.06),
        material('배수판 · 짧은 변 부채꼴과 가로 홈',(.43,.34,.22),.65,.26,'drain_transverse_color.png','drain_transverse_normal.png',True),
        material('배수판 · 긴 변 굽은 홈',(.38,.33,.25),.71,.22,'drain_long_color.png','drain_long_normal.png',True),
        material('코트 배수판 · 가는 은회색 모서리',(.42,.44,.43),.42,.57),
        material('코트 배수 · 은빛 체크 점검판',(.42,.42,.40),.53,.55,'drain_hatch.jpg','drain_hatch_normal.png')
    ]
    for mat in materials:
        mesh.materials.append(mat)
    mesh.polygons.foreach_set('material_index',slots)
    uv=mesh.uv_layers.new(name='실제 배수판 투시 보정')
    for item,rect in zip(uv.data,coords):
        item.uv=rect
    mesh.update()
    ob=bpy.data.objects.new(name,mesh)
    next(m for m in land.children_recursive if m.type=='MESH' and '농구장 청색 바닥' in m.get('부위','')).users_collection[0].objects.link(ob)
    ob.parent=land
    ob.matrix_parent_inverse=land.matrix_world.inverted()
    ob['부위']='농구장 외곽 배수판 · 사진에서 보이는 구간'
    ob['근거 사진']=PHOTO
    ob['표현 범위']='사진에서 보이는 동쪽 긴 변과 북쪽 짧은 변 일부. 두 종류의 홈과 점검판을 실제 사진에서 투시 보정. 끝점·부품 치수는 사진 비례. 가려진 구간 미확인.'
    return ob

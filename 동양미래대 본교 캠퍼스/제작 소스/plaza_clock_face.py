"""Photographed lawn clock face, raised worn hands, and gilt lettering."""
from pathlib import Path
import bpy
import bmesh

ASSETS=Path(__file__).with_name('fixture_assets')
SOURCE='https://m.blog.naver.com/money1950/224062473501'
LONG=[(48,231),(58,229),(61,235),(71,232),(82,227),(89,231),(96,237),(122,237),(172,249),(218,254),(248,260),(262,264),(306,272),(317,273),(315,293),(303,293),(272,285),(251,286),(207,275),(167,274),(120,262),(88,259),(47,249)]
SHORT=[(199,301),(222,282),(251,267),(292,240),(331,211),(362,190),(378,208),(373,217),(332,247),(294,274),(266,288),(246,299),(214,325),(207,323)]


def photo_material(title,key,rough,metal,letter=False):
    mat=bpy.data.materials.new(title)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    shader=nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=rough
    shader.inputs['Metallic'].default_value=metal
    def image(key,raw=False):
        node=nodes.new('ShaderNodeTexImage')
        node.image=bpy.data.images.load(str(ASSETS/('plaza_clock_'+key)),check_existing=True)
        if raw:node.image.colorspace_settings.name='Non-Color'
        if not node.image.packed_file:node.image.pack()
        node.extension='EXTEND'
        return node
    link=mat.node_tree.links.new
    link(image(key+'.jpg').outputs['Color'],shader.inputs['Base Color'])
    if letter:
        normal=nodes.new('ShaderNodeNormalMap')
        normal.inputs['Strength'].default_value=.67
        link(image('motto_normal.png',True).outputs['Color'],normal.inputs['Color'])
        link(normal.outputs['Normal'],shader.inputs['Normal'])
        split=nodes.new('ShaderNodeSeparateColor')
        link(image('motto_orm.png',True).outputs['Color'],split.inputs[0])
        link(split.outputs['Green'],shader.inputs['Roughness'])
        link(split.outputs['Blue'],shader.inputs['Metallic'])
    else:
        shader.inputs['Coat Weight'].default_value=.36 if key=='face' else .12
        shader.inputs['Coat Roughness'].default_value=.18
    mat['사진']=SOURCE
    return mat


def apply(scene,roots):
    dial=scene.objects.get('광장 시계 · 푸른 문자판')
    badge=scene.objects.get('광장 시계 · 푸른 명패')
    rim=scene.objects.get('광장 시계 · 앞면 테두리와 바늘 세부')
    if dial is None or badge is None or rim is None or dial.get('현장 숫자판'):return
    face_mat=photo_material('광장 시계 · 현장 사진의 숫자와 화면','face',.37,.05)
    hand_mat=photo_material('광장 시계 · 손실된 은색 도막','hands',.39,.51)
    badge_mat=photo_material('광장 시계 · 실제 금색 글자와 청색 바탕','motto',.38,.15,True)
    # Remove the earlier reconstructed numerals and hands so printed edges,
    # photographed ticks, and the measured outlines each appear exactly once.
    for ob in list(dial.parent.children):
        if ob.name.startswith(('광장 시계 · 숫자','광장 시계 · 성실 명패','광장 시계 · 눈금','광장 시계 · 사진 속 바늘','광장 시계 · 둥근 문자판')):
            bpy.data.objects.remove(ob,do_unlink=True)
    front,cy,cz=dial.location
    # The V2 detail object also holds metal shell lips and their support brackets.
    bm=bmesh.new()
    bm.from_mesh(rim.data)
    ridges=[p for p in bm.faces if all(v.co.x>front+.023 and abs(v.co.z-cz)<.35 for v in p.verts)]
    bmesh.ops.delete(bm,geom=ridges,context='FACES')
    bm.to_mesh(rim.data)
    bm.free()
    rim.data.update()
    def facing_uv(ob,new,whole,nominal_size):
        mesh=ob.data
        mesh.materials.append(new)
        uv=mesh.uv_layers.active or mesh.uv_layers.new()
        for p in mesh.polygons:
            if not whole and p.normal.x<.97:continue
            p.material_index=len(mesh.materials)-1
            for i in p.loop_indices:
                vertex=mesh.vertices[mesh.loops[i].vertex_index].co
                uv.data[i].uv=(vertex.y/nominal_size[0]+.5,vertex.z/nominal_size[1]+.5)
        mesh.update()
    facing_uv(dial,face_mat,True,(.912,.9))
    facing_uv(badge,badge_mat,False,(.96,.30))
    # Both hands have depth in the original, with the shorter hand nearer the lens.
    # A dedicated UV projection prevents the chipped enamel running onto the dial.
    verts,faces=[],[]
    for idx,pts in enumerate([LONG,SHORT]):
        n=len(pts)
        start=len(verts)
        for depth in (.010+idx*.006,.015+idx*.006):
            for u,v in pts:
                verts.append((front+depth,cy+(u/512-.5)*.912,cz+(.5-v/512)*.9))
        # The image polygons wind clockwise or counterclockwise; orient towards +X.
        winding=sum(p[0]*q[1]-p[1]*q[0] for p,q in zip(pts,pts[1:]+pts[:1]))
        loop=list(range(start+n,start+2*n))
        faces.append(tuple(reversed(loop)) if winding>0 else tuple(loop))
        for j in range(n):
            k=(j+1)%n
            faces.append((start+j,start+k,start+k+n,start+j+n))
    mesh=bpy.data.meshes.new('현장 시계 · 바늘 외곽')
    mesh.from_pydata(verts,[],faces)
    mesh.materials.append(hand_mat)
    mesh.update()
    uv=mesh.uv_layers.new(name='숫자판 좌표')
    for poly in mesh.polygons:
        for i in poly.loop_indices:
            v=mesh.vertices[mesh.loops[i].vertex_index].co
            uv.data[i].uv=((v.y-cy)/.912+.5,(v.z-cz)/.9+.5)
    ob=bpy.data.objects.new('광장 시계 · 사진 추적 바늘 두 개',mesh)
    dial.users_collection[0].objects.link(ob)
    ob.parent=dial.parent
    ob['근거']=SOURCE
    dial['현장 숫자판']='2025-10-31 지상 사진에서 앞면을 원근 보정. 시각은 촬영 당시.'
    badge['현장 명패']='실제 誠實 글자의 자획과 금색 금속 표면을 적용. 실제 음각·양각 깊이 모름.'

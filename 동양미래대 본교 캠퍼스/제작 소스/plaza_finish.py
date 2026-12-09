"""Ground-photo finishes for the original courtyard fixtures."""
from pathlib import Path
import math

import bpy
from mathutils import Vector

import fixture_surfaces

ASSETS = Path(__file__).with_name('fixture_assets')
SOURCE = 'https://m.blog.naver.com/money1950/224062473501'
TITLE = dict(dark='진회색 수목함 몸체',redcap='갈색 분절 덮개',
             rose='분홍빛 화단 측면',rosecap='화단 덮개석',hewn='동상 상단 거친 받침',
             polished='동상 받침 윤이 나는 흑색 석재',inscription='동상 받침 실사 명문')
MATCH = {
    '광장 수목함 · 짙은 몸체':('dark',.82),'광장 수목함 · 윗테':('redcap',.125),
    '동쪽 화단 · 연분홍 판석':('rose',.61),'동쪽 화단 · 덮개':('rosecap',.88)
}


def image(nodes,name,raw=False):
    tex=nodes.new('ShaderNodeTexImage')
    tex.image=bpy.data.images.load(str(ASSETS/name),check_existing=True)
    if raw:
        tex.image.colorspace_settings.name='Non-Color'
    if not tex.image.packed_file:
        tex.image.pack()
    return tex


def material(kind):
    name='광장 사진 질감 · '+TITLE[kind]
    existing=bpy.data.materials.get(name)
    if existing:
        return existing
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    mat['출처']=SOURCE
    mat['근거 범위']='2025년 10월 31일 광장 사진 3·10번에서 보이는 색·윤기·표면 입자. 자재 품명과 거칠기 실측값 모름.'
    nt=mat.node_tree
    shader=nt.nodes.get('Principled BSDF')
    color='plaza_inscription.png' if kind=='inscription' else f'plaza_{kind}_base.jpg'
    nt.links.new(image(nt.nodes,color).outputs['Color'],shader.inputs['Base Color'])
    orm=image(nt.nodes,f'plaza_{kind}_orm.jpg',True)
    separate=nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(orm.outputs['Color'],separate.inputs[0])
    nt.links.new(separate.outputs['Green'],shader.inputs['Roughness'])
    nt.links.new(separate.outputs['Blue'],shader.inputs['Metallic'])
    normal_kind='polished' if kind=='inscription' else kind
    norm=nt.nodes.new('ShaderNodeNormalMap')
    norm.inputs['Strength'].default_value=.74
    nt.links.new(image(nt.nodes,f'plaza_{normal_kind}_normal.jpg',True).outputs['Color'],norm.inputs['Color'])
    nt.links.new(norm.outputs['Normal'],shader.inputs['Normal'])
    return mat


def metric_uv(ob,slot,repeat):
    data=ob.data
    uv=data.uv_layers.active or data.uv_layers.new(name='UVMap')
    for poly in data.polygons:
        if poly.material_index!=slot:
            continue
        vs=[data.vertices[i].co for i in poly.vertices]
        n=poly.normal
        if abs(n.z)>.72:
            dx=max(p.x for p in vs)-min(p.x for p in vs)
            dy=max(p.y for p in vs)-min(p.y for p in vs)
            # Top strips have their joints transverse to their long axis.
            tangent,vertical=((Vector((1,0,0)),Vector((0,1,0))) if dx>=dy
                              else (Vector((0,1,0)),Vector((-1,0,0))))
        else:
            tangent=Vector((-n.y,n.x,0)).normalized()
            vertical=Vector((0,0,1))
        for idx,pos in zip(poly.loop_indices,vs):
            uv.data[idx].uv=((pos.dot(tangent)+.037)/repeat,(pos.dot(vertical)+.119)/repeat)


def project_title(ob):
    mesh=ob.data
    front=next(p for p in mesh.polygons if p.normal.x<-.99)
    ymin,ymax=min(v.co.y for v in mesh.vertices),max(v.co.y for v in mesh.vertices)
    zmin,zmax=min(v.co.z for v in mesh.vertices),max(v.co.z for v in mesh.vertices)
    idx=len(mesh.materials)
    mesh.materials.append(material('inscription'))
    front.material_index=idx
    uv=mesh.uv_layers.active
    for loop in front.loop_indices:
        p=mesh.vertices[mesh.loops[loop].vertex_index].co
        uv.data[loop].uv=((ymax-p.y)/(ymax-ymin),(p.z-zmin)/(zmax-zmin))
    ob['명문']='촬영 사진 10번에 보이는 중앙 제목과 연도를 원근 보정한 자리에 투영. 하단 가림 부분 제외.'


def project_bronze(ob,foot):
    mesh=ob.data
    coords=(foot.location.x-.035,foot.location.y)
    zmin=min(v.co.z for v in mesh.vertices)
    front=mesh.materials[1]
    front_shader=front.node_tree.nodes.get('Principled BSDF')
    if front_shader.inputs['Base Color'].is_linked:
        picture=front_shader.inputs['Base Color'].links[0].from_node
        if picture.type=='TEX_IMAGE':
            picture.image=bpy.data.images.load(str(ASSETS/'plaza_bronze_oblique.jpg'),check_existing=True)
            if not picture.image.packed_file:
                picture.image.pack()
    front_shader.inputs['Metallic'].default_value=.58
    mat=front.copy()
    mat.name='만우 동상 · 교내 영상에서 보이는 재킷 뒷면과 바짓단'
    shader=mat.node_tree.nodes.get('Principled BSDF')
    texture=image(mat.node_tree.nodes,'plaza_bronze_views.png')
    texture.extension='EXTEND'
    mat.node_tree.links.new(texture.outputs['Color'],shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value=.50
    shader.inputs['Metallic'].default_value=.47
    front.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.49
    mesh.materials.append(mat)
    uv=mesh.uv_layers.active
    views=[(125,1.171,25,370,69,69,0),(148,1.008,21,370,220,209,145)]
    for face in mesh.polygons:
        if face.material_index!=0 or abs(face.normal.z)>.77:
            continue
        facing=[-math.cos(math.radians(v[0]))*face.normal.x-math.sin(math.radians(v[0]))*face.normal.y for v in views]
        view=max(range(2),key=lambda i:facing[i])
        if facing[view]<.48:
            continue
        angle,aspect,top,bottom,head,shoe,left=views[view]
        cs,sn=math.cos(math.radians(angle)),math.sin(math.radians(angle))
        face.material_index=len(mesh.materials)-1
        for li in face.loop_indices:
            v=mesh.vertices[mesh.loops[li].vertex_index].co
            dx,dy=v.x+ob.location.x-coords[0],v.y+ob.location.y-coords[1]
            h=(v.z-zmin)/2.95
            px=shoe+(head-shoe)*h+(-dy*cs+dx*sn)*(bottom-top)/(aspect*2.95)
            py=bottom-(bottom-top)*h
            uv.data[li].uv=((view+min(.998,max(.002,(px-left)/135)))/2,1-(py-10)/370)
    ob['측후면 대조']='교내 캠퍼스 투어 측면과 뒤쪽 프레임에서 관찰되는 재킷의 큰 주름과 바짓단. 해상도 밖의 글씨·세부 주름은 미확인.'
    # Keep the original registration intact. The separate UV layer maps a
    # sharper observed angle only where it faces the camera and has a contour.
    old_uv=uv.name
    projection=mesh.uv_layers.new(name='만우 동상 · 4도 고해상 사진')
    uv=mesh.uv_layers[old_uv]
    mesh.uv_layers.active=uv
    uv.active_render=True
    portrait=front.copy()
    portrait.name='만우 동상 · 현장 정면 사진의 안경과 재킷'
    nodes=portrait.node_tree.nodes
    texture=image(nodes,'plaza_bronze_portrait.jpg')
    texture.extension='EXTEND'
    space=nodes.new('ShaderNodeUVMap')
    space.uv_map=projection.name
    portrait.node_tree.links.new(space.outputs['UV'],texture.inputs['Vector'])
    portrait.node_tree.links.new(texture.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])
    mesh.materials.append(portrait)
    c4,s4=math.cos(math.radians(4)),math.sin(math.radians(4))
    c24,s24=math.cos(math.radians(24)),math.sin(math.radians(24))
    for face in mesh.polygons:
        a=-c4*face.normal.x-s4*face.normal.y
        b=-c24*face.normal.x-s24*face.normal.y
        if face.material_index not in (0,1) or a<.41 or a<b-.19:
            continue
        face.material_index=len(mesh.materials)-1
        for li in face.loop_indices:
            v=mesh.vertices[mesh.loops[li].vertex_index].co
            dx,dy=v.x+ob.location.x-coords[0],v.y+ob.location.y-coords[1]
            h=(v.z-zmin)/2.95
            px=368+(343-368)*h+(-dy*c4+dx*s4)*354/(1.126*2.95)
            py=370-354*h
            projection.data[li].uv=((px-290)/135,1-(py-10)/370)
    ob['정면 고해상 근거']='2025-10-31 현장 정면 사진을 기존 모형 윤곽 촬영축에 축척 정합. 눈가·안경·라펠과 옷 앞 단추의 실사 명암.'


def apply(scene,roots):
    site=roots['SITE']
    count=0
    for ob in site.children_recursive:
        if ob.type!='MESH' or ob.get('광장 마감 대조'):
            continue
        changed=False
        for idx,mat in enumerate(ob.data.materials):
            if not mat:
                continue
            name=mat.name
            if name in MATCH:
                key,repeat=MATCH[name]
            elif name=='동상 받침 흑석':
                key=('hewn' if ob.name=='동상 · 상단 낮은 받침' else 'polished')
                repeat=.32 if key=='hewn' else .65
            elif name=='동상 · 사진에 보이는 어두운 금속':
                metric_uv(ob,idx,.27)
                ob.data.materials[idx]=fixture_surfaces.material('bronze')
                changed=True
                continue
            elif (name.startswith('광장 시계 · ') and
                  any(word in name for word in ('밝은 금속','· 틀','은회색 금속','모서리','안쪽 금속'))):
                key='dark_steel' if '안쪽 금속' in name else 'steel'
                ob.data.materials[idx]=fixture_surfaces.material(key)
                metric_uv(ob,idx,.34)
                changed=True
                continue
            elif name=='서쪽 화단 · 벽돌':
                ob.data.materials[idx]=fixture_surfaces.material('honed_granite')
                metric_uv(ob,idx,.52)
                changed=True
                continue
            else:
                continue
            ob.data.materials[idx]=material(key)
            metric_uv(ob,idx,repeat)
            changed=True
        if changed:
            if ob.name=='동상 · 각석 받침':
                project_title(ob)
            elif ob.name=='인물상 · 사진 네 방향 외곽':
                project_bronze(ob,scene.objects['동상 · 각석 받침'])
            ob['광장 마감 대조']=SOURCE
            count+=1
    import plaza_clock_face
    plaza_clock_face.apply(scene,roots)
    print('Photo-mapped plaza fixture meshes',count,flush=True)
    return count

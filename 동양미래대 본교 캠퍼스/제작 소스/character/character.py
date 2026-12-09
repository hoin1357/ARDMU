"""Build Donggrae in Blender 4.5, including three native and glTF animation clips.

Local feet at 0, front -Y in Blender and +Z in glTF. Dimensions are in metres.
References: DMU's official character turnaround, char1.png and the supplied pose.
Run with Blender's bundled Python: python character.py [--render].
"""
from pathlib import Path
import json
import math
import struct
import sys

import bpy
from mathutils import Euler, Matrix, Vector
from mathutils.geometry import tessellate_polygon

HERE = Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
TAU = math.tau
SCENE = None
CHAR = None
STUDIO = None
MATERIALS = {}
PIVOTS = {}
REST = {}


def material(name, hex_color, roughness):
    color = tuple(int(hex_color[i:i+2],16)/255 for i in (0,2,4))
    rgba = tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in color)+(1.,)
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=rgba
    mat.use_nodes=True
    node=mat.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value=rgba
    node.inputs['Roughness'].default_value=roughness
    node.inputs['Specular IOR Level'].default_value=.27
    MATERIALS[name]=mat
    return mat


def pivot(name,at,parent=None):
    obj=bpy.data.objects.new(name,None)
    CHAR.objects.link(obj)
    obj.empty_display_size=.035
    if parent:
        obj.parent=PIVOTS[parent]
    REST[name]=Vector(at)
    obj.location=REST[name]-(REST[parent] if parent else Vector((0,0,0)))
    PIVOTS[name]=obj
    return obj


def mesh(name,verts,faces,mat,parent,smooth=True):
    center=sum((Vector(p) for p in verts),Vector((0,0,0)))/len(verts)
    data=bpy.data.meshes.new(name)
    data.from_pydata([Vector(p)-center for p in verts],[],faces)
    data.update()
    data.materials.append(MATERIALS[mat])
    if smooth:
        data.polygons.foreach_set('use_smooth',[True]*len(data.polygons))
    ob=bpy.data.objects.new(name,data)
    CHAR.objects.link(ob)
    ob.parent=PIVOTS[parent]
    ob.location=center-REST[parent]
    return ob


def spow(value,p):
    return math.copysign(abs(value)**p,value)


def ellipsoid(name,centre,radii,mat,parent,power=(1,1),basis=None,lon=28,lat=18):
    centre=Vector(centre)
    basis=basis or Matrix.Identity(3)
    points=[centre+basis@Vector((0,0,-radii[2]))]
    faces=[]
    for j in range(1,lat):
        t=-math.pi/2+math.pi*j/lat
        horizontal=math.cos(t)**power[0]
        for k in range(lon):
            p=TAU*k/lon
            v=Vector((radii[0]*horizontal*spow(math.cos(p),power[1]),
                  radii[1]*horizontal*spow(math.sin(p),power[1]),
                  radii[2]*spow(math.sin(t),power[0])))
            points.append(centre+basis@v)
    cap=len(points)
    points.append(centre+basis@Vector((0,0,radii[2])))
    for k in range(lon):
        l=(k+1)%lon
        faces.append((0,1+l,1+k))
        for j in range(lat-2):
            a=1+j*lon
            faces.append((a+k,a+l,a+lon+l,a+lon+k))
        a=1+(lat-2)*lon
        faces.append((a+k,a+l,cap))
    return mesh(name,points,faces,mat,parent)


def profile_object(name,sections,mat,parent,segments=40):
    """Elliptical rings specified as (x,y,z,radius_x,radius_y,superellipse power)."""
    points=[]
    faces=[]
    for x,y,z,rx,ry,power in sections:
        for k in range(segments):
            a=TAU*k/segments
            points.append((x+rx*spow(math.cos(a),power),y+ry*spow(math.sin(a),power),z))
    faces.append(tuple(reversed(range(segments))))
    for j in range(len(sections)-1):
        a=j*segments
        for k in range(segments):
            l=(k+1)%segments
            faces.append((a+k,a+l,a+l+segments,a+k+segments))
    a=(len(sections)-1)*segments
    faces.append(tuple(a+i for i in range(segments)))
    return mesh(name,points,faces,mat,parent)


def face_y(x,z):
    rz=abs((z-1.105)/.394)
    cross=max(1e-6,1-rz**2.60)**(1/2.60)
    return -.429*cross*max(0.,1-abs(x/(.618*cross))**2.35)**(1/2.35)


def lower_tone(obj,zcentre,radius,base,shade):
    """Keep the mascot's cool lower edge visible in the campus's outdoor fill light."""
    data=obj.data
    color=data.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
    mid=obj.location.z+REST[obj.parent.name].z
    for vertex,cell in zip(data.vertices,color.data):
        z=(vertex.co.z+mid-zcentre)/radius
        t=max(0.,min(1.,(-z-.20)/.80))
        t=t*t*(3-2*t)
        cell.color_srgb=tuple((a+(b-a)*t)/255 for a,b in zip(base,shade))+(1.,)
    matname=data.materials[0].name+' · 그늘빛'
    mat=bpy.data.materials.get(matname)
    if mat is None:
        mat=data.materials[0].copy()
        mat.name=matname
        pigment=mat.node_tree.nodes.new('ShaderNodeVertexColor')
        pigment.layer_name=color.name
        mat.node_tree.links.new(pigment.outputs['Color'],mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    data.materials[0]=mat


def eye(s):
    name='왼눈' if s<0 else '오른눈'
    x,z=s*.323,1.138
    normal=Vector((s*.36,-.925,.10)).normalized()
    horizontal=Vector((-.0,0,1)).cross(normal).normalized()
    up=normal.cross(horizontal).normalized()
    # Column Y points inward. Column Z tracks the curved front of the head.
    basis=Matrix((horizontal,-normal,up)).transposed()
    c=Vector((x,face_y(x,z)-.014,z))
    white=ellipsoid(name+' · 흰자',c,(.202,.094,.201),'흰자','Head',basis=basis,lon=40,lat=28)
    lower_tone(white,c.z,.201,(249,246,251),(216,206,221))
    px,pz=-.009,.078
    protrude=.094*math.sqrt(1-(px/.202)**2-(pz/.201)**2)
    pupil_center=c+horizontal*px+up*pz+normal*(protrude-.001)
    pn=(normal+up*.21+horizontal*(px/.202*.33)).normalized()
    ph=Vector((0,0,1)).cross(pn).normalized()
    pu=pn.cross(ph).normalized()
    eye_basis=Matrix((ph,-pn,pu)).transposed()
    ellipsoid(name+' · 눈동자',pupil_center,(.069,.014,.070),'눈동자','Head',
              basis=eye_basis,lon=34,lat=19)


def smile():
    # The outer edges meet around one soft raised, asymmetric lip. A recessed
    # coral groove separates the two lobes, as on the character turnaround.
    cols=32
    points=[]
    faces=[]
    entry=[(0.,-math.cos(t*math.pi/2)*.038,math.sin(t*math.pi/2)) for t in (1/6,2/6,3/6,4/6,5/6)]
    body=[(i/40,0.,1.) for i in range(41)]
    end=[(1.,math.sin(t*math.pi/2)*.038,math.cos(t*math.pi/2)) for t in (1/6,2/6,3/6,4/6,5/6)]
    sections=entry+body+end
    for u,extension,taper in sections:
        x=-.166+.281*u
        z=.958+.079*u-.078*math.sin(math.pi*u)
        slope=(.079-.078*math.pi*math.cos(math.pi*u))/.281
        along=Vector((1,0,slope)).normalized()
        outward=Vector((0,-1,0))
        vertical=Vector((-slope,0,1)).normalized()
        x+=extension*along.x
        z+=extension*along.z
        center=Vector((x,face_y(x,z)-.016,z))
        for j in range(cols):
            angle=TAU*j/cols
            h=math.cos(angle)
            e=math.sin(angle)
            width=(.042 if h<0 else .044)*taper
            outer=(.048 if e>=0 else .020)*taper
            indent=.012*math.exp(-((h-.05)/.24)**2)*max(e,0)*taper
            points.append(center+vertical*(width*h)+outward*(outer*e-indent))
    rows=len(sections)
    for i in range(rows-1):
        for j in range(cols):
            l=(j+1)%cols
            faces.append((i*cols+j,i*cols+l,(i+1)*cols+l,(i+1)*cols+j))
    faces.append(tuple(range(cols)))
    faces.append(tuple(reversed(range((rows-1)*cols,rows*cols))))
    lip=mesh('미소 · 산호빛 입술',points,faces,'입술','Head')
    lip.data.materials.append(MATERIALS['입술 골'])
    for i in range(2,rows-3):
        lip.data.polygons[i*cols+7].material_index=1


SHIRT=[
    (.322,.249,.148),(.326,.264,.167),(.337,.280,.173),(.347,.285,.175),
    (.361,.284,.176),(.44,.273,.168),(.53,.262,.161),(.608,.248,.15),
    (.645,.240,.145),(.673,.215,.132),(.695,.164,.103),(.707,.113,.092),
]


def torso():
    profile_object('상의 · 몸통',[(0,0,z,x,y,.91) for z,x,y in SHIRT],
                   '상의','Body',48)
    profile_object('상의 · 밑단',[(0,0,z,rx,ry,.91) for z,rx,ry in [
        (.328,.265,.167),(.333,.276,.172),(.338,.281,.174),(.342,.283,.175),
        (.347,.286,.176),(.351,.286,.176)]],'옷단','Body',48)
    ellipsoid('목 · 하늘색',(0,.006,.72),(.123,.104,.083),'하늘색','Body',lon=28,lat=16)
    profile_object('상의 · 목둘레',[(0,0,z,rx,ry,.96) for z,rx,ry in [
        (.683,.146,.115),(.689,.151,.120),(.695,.150,.118),(.702,.130,.103),
        (.708,.117,.096)]],'옷단','Body',42)
    ellipsoid('바지 · 허리',(0,0,.302),(.267,.157,.105),'청남색','Body',
              power=(.84,.86),lon=44,lat=24)
    for s,side in ((-1,'L'),(1,'R')):
        pivot('Leg.'+side,(s*.131,0,.261),'Body')
        levels=[(.001,.060,.069),(.004,.073,.084),(.013,.085,.094),(.031,.098,.106),
                (.065,.106,.110),(.130,.114,.119),(.197,.121,.128),(.277,.126,.132),
                (.306,.123,.131),(.331,.102,.119)]
        profile_object('바짓단 '+side,[(s*(.137-.011*z/.33),-.008,z,rx,ry,.9)
                                      for z,rx,ry in levels],
                       '청남색','Leg.'+side,32)
        pivot('Arm.'+side,(s*.222,.003,.645),'Body')
        sleeve=[(.341,.351,.059,.067),(.347,.351,.068,.070),(.359,.349,.070,.072),
                (.399,.339,.071,.073),(.485,.320,.073,.076),(.54,.303,.078,.082),
                (.603,.276,.080,.08),(.638,.258,.077,.077),(.665,.235,.062,.068)]
        profile_object('긴팔 '+side,[(s*x,.002,z,rx,ry,.99) for z,x,rx,ry in sleeve],
                       '상의','Arm.'+side,32)
        profile_object('소맷단 '+side,[(s*x,.002,z,rx,ry,1.) for z,x,rx,ry in [
            (.342,.351,.064,.069),(.346,.351,.069,.073),(.353,.35,.072,.075),
            (.360,.35,.071,.074)]],'옷단','Arm.'+side,32)
        ellipsoid('손 '+side,(s*.356,-.005,.313),(.058,.060,.082),'하늘색','Arm.'+side,
                  lon=26,lat=18)
        ellipsoid('엄지 '+side,(s*.324,-.048,.310),(.031,.036,.048),'하늘색','Arm.'+side,
                  lon=21,lat=14)


def shirt_front(x,z):
    for (za,xa,ya),(zb,xb,yb) in zip(SHIRT,SHIRT[1:]):
        if za<=z<=zb:
            t=(z-za)/(zb-za)
            rx=xa+(xb-xa)*t
            ry=ya+(yb-ya)*t
            n=2/.91
            return -ry*max(0,1-abs(x/rx)**n)**(1/n)
    raise ValueError(z)


def chest_mark():
    polygons=json.loads((HERE/'wordmark_paths.json').read_text(encoding='utf8'))['polygons']
    for j,poly in enumerate(polygons):
        px=[Vector(((u-.5)*.335,v*.335+.467,0)) for u,v in poly]
        faces=tessellate_polygon([px])
        if not faces:
            raise ValueError('Unusable official wordmark contour')
        verts=[(p.x,shirt_front(p.x,p.y)-.0065,p.y) for p in px]
        # Culling orientation is clockwise in X/Z when viewed from the front.
        triangles=[]
        for a,b,c in faces:
            va,vb,vc=[Vector(verts[i]) for i in (a,b,c)]
            triangles.append((a,b,c) if (vb-va).cross(vc-va).y<0 else (a,c,b))
        mesh('셔츠 DMU '+str(j+1),verts,triangles,'워드마크','Body',False)


def setup():
    global SCENE,CHAR,STUDIO
    bpy.ops.wm.read_factory_settings(use_empty=True)
    SCENE=bpy.context.scene
    SCENE.name='동그래 · 캐릭터'
    CHAR=bpy.data.collections.new('동그래')
    STUDIO=bpy.data.collections.new('미리보기 스튜디오')
    SCENE.collection.children.link(CHAR)
    SCENE.collection.children.link(STUDIO)
    for label,code,rough in [
        ('하늘색','78c8f0',.53),('흰자','f9f6fb',.56),('눈동자','19151b',.62),
        ('입술','f6a59f',.57),('입술 골','ee8b82',.63),('상의','e5e2ec',.66),
        ('옷단','cbc9d7',.66),('청남색','30466d',.64),('워드마크','118ec8',.58),
        ('촬영 바닥','e1e9ee',.80)]:
        material(label,code,rough)
    root=pivot('Donggrae',(0,0,0))
    root['이름']='동그래'
    root['공식 원본']='https://www.dongyang.ac.kr/dmu/4350/subview.do'
    root['동작']='Idle / Walk / Jump'
    root['앞방향']='Blender -Y, glTF +Z'
    pivot('Body',(0,0,0),'Donggrae')
    pivot('Head',(0,0,.709),'Body')
    head=ellipsoid('머리 · 둥근 하늘색',(0,0,1.105),(.618,.429,.394),'하늘색','Head',
                   power=(2/2.60,2/2.35),lon=64,lat=42)
    lower_tone(head,1.105,.394,(120,200,240),(86,153,201))
    eye(-1)
    eye(1)
    smile()
    torso()
    chest_mark()
    from outfit_finish import apply as finish_costume
    finish_costume(CHAR)


def pose(clip,t):
    phase=TAU*t
    s=math.sin(phase)
    c=math.cos(phase)
    vals={n:([0.,0.,0.],[0.,0.,0.]) for n in PIVOTS if n!='Donggrae'}
    def rotate(n,x=0,y=0,z=0):
        vals[n][1][:]=[math.radians(a) for a in (x,y,z)]
    if clip=='Idle':
        vals['Body'][0][2]=.005*(1-c)
        rotate('Head',x=.9*s,y=.6*s,z=1.4*s)
        rotate('Arm.L',x=1.2*s,y=-1.3*(1-c))
        rotate('Arm.R',x=-1.2*s,y=1.3*(1-c))
    if clip=='Walk':
        vals['Body'][0][2]=.024*(1-math.cos(phase*2))*.5
        rotate('Body',y=2.8*s,z=2.4*s)
        rotate('Head',x=-1.4*math.cos(phase*2),y=-2.0*s,z=-3.2*s)
        rotate('Arm.L',x=-24*s-2,y=-3)
        rotate('Arm.R',x=24*s-2,y=3)
        rotate('Leg.L',x=28*s)
        rotate('Leg.R',x=-28*s)
    if clip=='Jump':
        up=math.sin(math.pi*t)
        bend=up*up
        rotate('Body',x=3*math.sin(phase))
        rotate('Head',x=3*bend)
        rotate('Arm.L',x=-19*bend,y=50*bend)
        rotate('Arm.R',x=-19*bend,y=-50*bend)
        rotate('Leg.L',x=18*bend,y=-7*bend)
        rotate('Leg.R',x=-9*bend,y=7*bend)
    return vals


CLIPS={'Idle':(1,49), 'Walk':(60,21), 'Jump':(96,19)}
FPS=24


def add_native_animation():
    for clip,(start,samples) in CLIPS.items():
        tracks={n:[] for n in PIVOTS if n!='Donggrae'}
        for f in range(samples):
            values=pose(clip,f/(samples-1))
            for n,values_for_node in values.items():
                tracks[n].append(values_for_node)
        for n,states in tracks.items():
            ob=PIVOTS[n]
            rest=ob.location.copy()
            data=ob.animation_data_create()
            action=bpy.data.actions.new(clip+' · '+n)
            data.action=action
            for f,(offset,euler) in enumerate(states):
                ob.location=rest+Vector(offset)
                ob.rotation_euler=euler
                ob.keyframe_insert(data_path='location',frame=f+1,group='이동')
                ob.keyframe_insert(data_path='rotation_euler',frame=f+1,group='회전')
            data.action=None
            ob.location=rest
            ob.rotation_euler=(0,0,0)
            track=data.nla_tracks.new()
            track.name=clip
            strip=track.strips.new(clip,start,action)
            strip.extrapolation='NOTHING'
        SCENE.timeline_markers.new(clip,frame=start)
    SCENE.frame_start=1
    SCENE.frame_end=max(start+samples-1 for start,samples in CLIPS.values())
    SCENE.render.fps=FPS
    SCENE.frame_set(1)


def binary_with_clips(path):
    source=path.read_bytes()
    jlen,jtype=struct.unpack_from('<I4s',source,12)
    assert jtype==b'JSON'
    doc=json.loads(source[20:20+jlen])
    blen,btype=struct.unpack_from('<I4s',source,20+jlen)
    assert btype==b'BIN\0'
    data=bytearray(source[28+jlen:28+jlen+blen])
    nodes={n['name']:i for i,n in enumerate(doc['nodes'])}
    def accessor(values,dim,kind):
        while len(data)%4: data.append(0)
        offset=len(data)
        entries=[x for row in values for x in row]
        data.extend(struct.pack('<'+'f'*len(entries),*entries))
        view=len(doc['bufferViews'])
        doc['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':len(data)-offset})
        acc={'bufferView':view,'componentType':5126,'count':len(values),'type':kind}
        if dim==1:
            acc.update(min=[min(entries)],max=[max(entries)])
        doc['accessors'].append(acc)
        return len(doc['accessors'])-1
    basis=Matrix.Rotation(-math.pi/2,3,'X')
    inv=basis.transposed()
    doc['animations']=[]
    for clip,(_,samples) in CLIPS.items():
        times=accessor([(k/FPS,) for k in range(samples)],1,'SCALAR')
        anim={'name':clip,'samplers':[],'channels':[]}
        sequence=[pose(clip,i/(samples-1)) for i in range(samples)]
        for n in sequence[0]:
            idx=nodes[n]
            rest=Vector(doc['nodes'][idx].get('translation',[0,0,0]))
            for target,d,k in [('rotation',4,'VEC4'),('translation',3,'VEC3')]:
                values=[]
                for state in sequence:
                    off,rot=state[n]
                    if target=='translation':
                        values.append(tuple(rest+basis@Vector(off)))
                    else:
                        q=(basis@Euler(rot).to_matrix()@inv).to_quaternion()
                        values.append((q.x,q.y,q.z,q.w))
                if max(abs(v-v0) for row in values for v,v0 in zip(row,values[0]))<1e-5 and all(
                    abs(v-v0)<1e-5 for v,v0 in zip(values[0],(0,0,0,1) if d==4 else rest)):
                    continue
                out=accessor(values,d,k)
                anim['channels'].append({'sampler':len(anim['samplers']),'target':{'node':idx,'path':target}})
                anim['samplers'].append({'input':times,'output':out,'interpolation':'LINEAR'})
        doc['animations'].append(anim)
    doc['buffers'][0]['byteLength']=len(data)
    encoded=json.dumps(doc,ensure_ascii=False,separators=(',',':')).encode('utf-8')
    encoded+=b' '*(-len(encoded)%4)
    data+=b'\0'*(-len(data)%4)
    path.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(encoded)+len(data))+
                     struct.pack('<I4s',len(encoded),b'JSON')+encoded+
                     struct.pack('<I4s',len(data),b'BIN\0')+data)


def studio():
    world=bpy.data.worlds.new('부드러운 환경광')
    SCENE.world=world
    world.use_nodes=True
    world.node_tree.nodes['Background'].inputs['Color'].default_value=(.74,.84,.97,1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value=.48
    def aim(o,target):
        o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    for name,at,power,size in [('주광',(-2.7,-3.1,4.2),290,3),('반사',(2.5,-2.4,2),91,3),
                                 ('테두리',(.2,1.6,3.9),175,2.4)]:
        dat=bpy.data.lights.new(name,'AREA')
        dat.energy=power*.71 if name=='주광' else (power*.41 if name=='반사' else power*.63)
        dat.shape='DISK'
        dat.size=size
        ob=bpy.data.objects.new(name,dat)
        STUDIO.objects.link(ob)
        ob.location=at
        aim(ob,(0,0,.8))
    cam=bpy.data.cameras.new('동그래 미리보기')
    cam.type='ORTHO'
    cam.ortho_scale=1.84
    ob=bpy.data.objects.new('동그래 미리보기',cam)
    STUDIO.objects.link(ob)
    ob.location=(1.28,-3.4,1.25)
    aim(ob,(0,0,.765))
    SCENE.camera=ob
    plane=bpy.data.meshes.new('촬영 바닥')
    plane.from_pydata([(-100,-100,-.003),(100,-100,-.003),(100,100,-.003),(-100,100,-.003)],[],[(0,1,2,3)])
    plane.materials.append(MATERIALS['촬영 바닥'])
    floor=bpy.data.objects.new('촬영 바닥',plane)
    STUDIO.objects.link(floor)
    for o in STUDIO.objects:
        o.hide_set(True)
    for s in bpy.data.screens:
        for area in s.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.shading.color_type='MATERIAL'
                view.region_3d.view_rotation=ob.rotation_euler.to_quaternion()
                view.region_3d.view_distance=2.85
                view.region_3d.view_location=(0,0,.77)
    SCENE.render.engine='CYCLES'
    SCENE.render.threads_mode='FIXED'
    SCENE.render.threads=3
    SCENE.cycles.samples=14
    SCENE.cycles.max_bounces=3
    SCENE.cycles.use_denoising=True
    SCENE.render.resolution_x=512
    SCENE.render.resolution_y=512
    SCENE.render.resolution_percentage=100
    SCENE.view_settings.view_transform='Standard'
    SCENE.view_settings.look='None'
    SCENE.render.image_settings.file_format='PNG'


def main():
    setup()
    bpy.context.view_layer.update()
    for ob in CHAR.objects: ob.select_set(True)
    glb=HERE/'donggrae.glb'
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',use_selection=True,
                             export_animations=False,export_cameras=False,export_lights=False,
                             export_extras=True,export_texcoords=True,export_tangents=False)
    binary_with_clips(glb)
    for ob in CHAR.objects: ob.select_set(False)
    add_native_animation()
    studio()
    SCENE.unit_settings.system='METRIC'
    SCENE.unit_settings.scale_length=1
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'donggrae.blend'),compress=True)
    if '--render' in sys.argv:
        SCENE.render.filepath=str(HERE/'동그래.png')
        bpy.ops.render.render(write_still=True)


if __name__=='__main__':
    main()

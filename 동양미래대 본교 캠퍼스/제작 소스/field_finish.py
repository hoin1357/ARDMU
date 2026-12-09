"""Photo-registered sports frames, nets, sleeves and transparent hoop boards."""
from math import cos, sin, pi
from pathlib import Path
import bpy
from mathutils import Vector
from ground_field import court_uv, pitch_uv
from grounds import xy
from street_details import FIELD_Z, COURT_Z, SCHOOL_SPORT, COURT_PHOTO, GROUND_PHOTO

ASSETS=Path(__file__).with_name('fixture_assets')

def mesh_object(label,root,template,verts,faces,mat,uvs=None,smooth=False,source=SCHOOL_SPORT):
    mesh=bpy.data.meshes.new(label)
    mesh.from_pydata(verts,[],faces)
    mesh.materials.append(mat)
    mesh.update()
    if smooth:
        for face in mesh.polygons:
            face.use_smooth=len(face.vertices)==4
    if uvs is not None:
        layer=mesh.uv_layers.new(name='실제 사진 비례')
        for face,coords in zip(mesh.polygons,uvs):
            for loop,coord in zip(face.loop_indices,coords):
                layer.data[loop].uv=coord
    ob=bpy.data.objects.new(label,mesh)
    template.users_collection[0].objects.link(ob)
    ob.parent=root
    ob.location=-root.location
    ob['부위']=label
    ob['사진']=source
    ob['v3_field_finish']=True
    return ob

def replace(target,verts,faces,uvs=None,smooth=False,mat=None):
    old=target.data
    mesh=bpy.data.meshes.new(old.name+' · 사진 보정')
    mesh.from_pydata(verts,[],faces)
    for item in ([mat] if mat else old.materials):
        mesh.materials.append(item)
    mesh.update()
    if uvs is not None:
        layer=mesh.uv_layers.new(name='실제 사진 비례')
        for face,coords in zip(mesh.polygons,uvs):
            for loop,coord in zip(face.loop_indices,coords):
                layer.data[loop].uv=coord
    if smooth:
        for face in mesh.polygons:
            face.use_smooth=len(face.vertices)==4
    target.data=mesh
    if old.users==0:
        bpy.data.meshes.remove(old)
    if mat:
        target['v3_field_finish']=True

def ring_path(verts,faces,points,radius,sides=10):
    """Join a set of tube sections with a frame transported along the centreline."""
    start=len(verts)
    side=None
    for i,point in enumerate(points):
        tangent=(points[min(i+1,len(points)-1)]-points[max(i-1,0)]).normalized()
        if side is None:
            seed=Vector((0,0,1)) if abs(tangent.z)<.85 else Vector((1,0,0))
            side=tangent.cross(seed).normalized()
        else:
            side=(side-tangent*side.dot(tangent)).normalized()
        across=tangent.cross(side)
        verts.extend(point+radius*(cos(2*pi*j/sides)*side+sin(2*pi*j/sides)*across) for j in range(sides))
        if i:
            a=start+(i-1)*sides
            for j in range(sides):
                k=(j+1)%sides
                faces.append((a+j,a+k,a+sides+k,a+sides+j))
    faces.extend([tuple(start+j for j in reversed(range(sides))),
                  tuple(start+(len(points)-1)*sides+j for j in range(sides))])

def round_bars(obj):
    points=[v.co.copy() for v in obj.data.vertices]
    verts=[];faces=[]
    for i in range(0,len(points),8):
        box=points[i:i+8]
        a=sum(box[:4],Vector())/4; b=sum(box[4:],Vector())/4
        r=(box[1]-box[0]).length/2
        if (b-a).length>4 and '골대 프레임' in obj.get('부위',''):
            r*=1.12
        ring_path(verts,faces,[a,b],r,12)
    replace(obj,verts,faces,smooth=True)

def surface(name,colour,rough,metal=0,alpha=1.):
    mat=bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes=True; mat.diffuse_color=(*colour,alpha)
    bs=mat.node_tree.nodes.get('Principled BSDF')
    for key,value in [('Base Color',(*colour,1)),('Roughness',rough),('Metallic',metal),('Alpha',alpha)]:
        bs.inputs[key].default_value=value
    return mat,bs

def image_node(mat,filename,noncolor=False):
    im=bpy.data.images.load(str(ASSETS/filename),check_existing=True)
    if noncolor:
        im.colorspace_settings.name='Non-Color'
    if not im.packed_file:
        im.pack()
    node=mat.node_tree.nodes.new('ShaderNodeTexImage')
    node.image=im; node.extension='REPEAT'
    return node

def cord_material(light):
    name='골망 · 매듭 흰 줄' if light else '방구망 · 사진 사각 눈'
    mat,bs=surface(name,(.56,.55,.50) if light else (.033,.034,.03),.86)
    mat.surface_render_method='BLENDED'
    tile=image_node(mat,'field_goal_cord.png' if light else 'field_stop_cord.png')
    mat.node_tree.links.new(tile.outputs['Color'],bs.inputs['Base Color'])
    mat.node_tree.links.new(tile.outputs['Alpha'],bs.inputs['Alpha'])
    mat['근거']=SCHOOL_SPORT
    return mat

def pad_material():
    mat,bs=surface('축구장 · 사진의 감청색 쿠션',(.05,.065,.18),.36)
    tile=image_node(mat,'field_pad_vinyl.jpg')
    normal=image_node(mat,'field_pad_relief.png',True)
    nm=mat.node_tree.nodes.new('ShaderNodeNormalMap')
    nm.inputs['Strength'].default_value=.68
    links=mat.node_tree.links
    links.new(tile.outputs['Color'],bs.inputs['Base Color'])
    links.new(normal.outputs['Color'],nm.inputs['Color'])
    links.new(nm.outputs['Normal'],bs.inputs['Normal'])
    mat['사진']=SCHOOL_SPORT
    return mat

def football_pads(ob):
    verts=[];faces=[];uvs=[]
    old=[p.co.copy() for p in ob.data.vertices]
    for off in range(0,len(old),8):
        box=old[off:off+8]
        a=sum(box[:4],Vector())/4; b=sum(box[4:],Vector())/4
        radius=(box[1]-box[0]).length*.58
        # Keep the exact original underside for the foot-contact compiler. The
        # padded body rounds above it and the compressed ends roll inward.
        sides=16; start=len(verts)
        for v,scale in ((0,.99),(.012,.99),(.027,1.02),(.10,1.),(.34,1.025),(.57,1.01),(.88,1.),(.987,1.01),(1.,.93)):
            c=a.lerp(b,v)
            for j in range(sides):
                u=j/sides
                angle=2*pi*u
                if v==0:
                    k=(-(j//4))%4
                    pt=box[k].lerp(box[(k-1)%4],(j%4)/4)
                else:
                    # lower box starts at (-X,+Y) for a vertical bar
                    phi=angle+3*pi/4
                    r=radius*scale*(1+.013*sin(2*phi+v*6)+.005*sin(5*phi-v*7))
                    pt=c+Vector((r*cos(phi),r*sin(phi),0))
                verts.append(pt)
        heights=[0,.012,.027,.10,.34,.57,.88,.987,1.]
        faces.append(tuple(start+j for j in reversed(range(sides))))
        uvs.append([(.5+.4*cos(2*pi*j/sides),.5+.4*sin(2*pi*j/sides)) for j in reversed(range(sides))])
        for i in range(8):
            s=start+sides*i
            for j in range(sides):
                k=(j+1)%sides
                faces.append((s+j,s+k,s+sides+k,s+sides+j))
                uvs.append([(j/sides*2,heights[i]),((j+1)/sides*2,heights[i]),((j+1)/sides*2,heights[i+1]),(j/sides*2,heights[i+1])])
        top=start+sides*8
        faces.append(tuple(top+j for j in range(sides)))
        uvs.append([(.5+.4*cos(2*pi*j/sides),.5+.4*sin(2*pi*j/sides)) for j in range(sides)])
    replace(ob,verts,faces,uvs,True,pad_material())
    ob['사진']=SCHOOL_SPORT

def field_pos(mapper,x,y,z):
    return Vector((*xy(*mapper(x,y)),z))

def net_patch(vs,fs,uv,point,nx,ny,repeat_u,repeat_v):
    start=len(vs)
    for j in range(ny+1):
        for i in range(nx+1):
            vs.append(point(i/nx,j/ny))
    for j in range(ny):
        for i in range(nx):
            a=start+i+j*(nx+1)
            fs.append((a,a+1,a+nx+2,a+nx+1))
            uv.append([(repeat_u*x/nx,repeat_v*y/ny) for x,y in ((i,j),(i+1,j),(i+1,j+1),(i,j+1))])

def goals(root,lookup):
    frame=lookup['축구장 · 골대 프레임']
    round_bars(frame)
    football_pads(lookup['축구장 · 진청색 골대 보호대'])
    net=lookup['축구장 · 골망']
    vs=[];fs=[];uv=[]; ties=[];tie_faces=[]
    mat=cord_material(True)
    for x,back in ((0,-12),(584,597)):
        def p(u,v,h):
            return field_pos(pitch_uv,x+(back-x)*v,135+64*u,FIELD_Z+h)
        def roof(u,v):
            return p(u,v,2.45-.49*v-.17*sin(pi*u)*sin(pi*v))
        def rear(u,t):
            return p(u,1+.057*sin(pi*t)*sin(pi*u),.065+1.895*t)
        for side in (0,1):
            def end(v,t):
                offset=(1 if side else -1)*.008*sin(pi*t)*sin(pi*v)
                return p(side+offset,v,.065+t*(2.385-.49*v))
            net_patch(vs,fs,uv,end,8,12,1.60,4.5)
        net_patch(vs,fs,uv,roof,30,10,7.35,2.9)
        net_patch(vs,fs,uv,rear,30,14,7.35,3.8)
        # The source shows a single white cord circling the crossbar in a helix.
        a=p(0,0,2.45); b=p(1,0,2.45)
        axis=(b-a).normalized(); side=axis.cross(Vector((0,0,1))).normalized()
        up=side.cross(axis)
        turns=55; n=turns*9
        loop=[a.lerp(b,i/n)+.049*(cos(2*pi*turns*i/n)*side+sin(2*pi*turns*i/n)*up) for i in range(n+1)]
        ring_path(ties,tie_faces,loop,.0037,5)
    local=net.matrix_world.inverted()
    replace(net,[local@point for point in vs],fs,uv,mat=mat)
    net['사진']=SCHOOL_SPORT
    net['표현']='사진 속 위·뒤·옆의 흰 망과 눌린 윗선. 망 간격과 처짐은 사진 비례.'
    lace,_=surface('골대 · 밝은 감김끈',(.70,.69,.60),.79)
    mesh_object('축구장 · 횡봉의 감김끈',root,frame,ties,tie_faces,lace,smooth=True)

def baskets(root,lookup):
    rim=lookup['농구장 · 붉은 림']
    vs=[];fs=[];pane=[];pane_faces=[]
    for far in (False,True):
        def cp(x,y,h):
            return field_pos(court_uv,x,491-y if far else y,COURT_Z+h)
        ring=[cp(150+4.1*cos(i*pi/24),34.2+4.1*sin(i*pi/24),3.05) for i in range(49)]
        ring_path(vs,fs,ring,.010,8)
        s=len(pane)
        pane.extend([cp(x,29.10,h) for x,h in [(133.7,2.975),(166.3,2.975),(166.3,3.974),(133.7,3.974)]])
        pane_faces.append((s,s+1,s+2,s+3))
    local=rim.matrix_world.inverted()
    replace(rim,[local@point for point in vs],fs,smooth=True)
    glass,_=surface('농구대 · 빛이 비치는 반투명 보드',(.62,.72,.69),.19,.13,.19)
    glass.surface_render_method='BLENDED'
    mesh_object('농구장 · 투명 반사판',root,rim,pane,pane_faces,glass,source=COURT_PHOTO)
    round_bars(lookup['농구장 골대 · 림 아래 그물'])

def apply(scene,roots):
    root=roots['LAND']
    lookup={o.get('부위',o.name):o for o in root.children_recursive if o.type=='MESH'}
    goals(root,lookup)
    baskets(root,lookup)
    round_bars(lookup['운동장 중앙 단상 · 은색 난간'])
    stop=cord_material(False)
    for label,ob in lookup.items():
        if '방구망 사각 망' in label:
            ob.data.materials[0]=stop
            # The swatch contains 8 by 4 photographed cells before repetition.
            for entry in ob.data.uv_layers.active.data:
                entry.uv[0]/=8; entry.uv[1]/=4
            ob['v3_field_finish']=True
            ob['사진']=GROUND_PHOTO+' · '+SCHOOL_SPORT
    print('Sports fixtures: 2 rounded goals, 4 photo-sampled pads, 2 hoop panes and rims, 2 woven ball stops',flush=True)

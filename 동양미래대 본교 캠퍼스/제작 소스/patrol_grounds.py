"""Campus exterior fixtures registered to the 2025 ground photographs and Seoul ortho."""
from pathlib import Path
from math import sin,cos,tau
from collections import defaultdict
import json
import bpy
from mathutils import Vector
import ground_seating as seating
import patrol_plaza_features
import patrol_pitch_lights
import patrol_court_edge

PHOTO='https://m.blog.naver.com/money1950/224062473501'
ORTHO='https://smap2.eseoul.go.kr:5432/tile.sqlite/ortho_drone_25cm_2025/10/542/479.jpg'
ASSET=Path(__file__).with_name('patrol_grounds_assets')/'stands'
BASE=seating.PITCH_Z
RISE=.336
DELTA=4*(RISE-seating.STEP_HEIGHT)

def P(t,d,z):
    return Vector((*seating.xy(seating.uv(t,d)),BASE+z))

O=P(0,0,0); U=P(1,0,0)-O; V=P(0,1,0)-O
DET=U.x*V.y-U.y*V.x
def td(q):
    v=q-O
    return (v.x*V.y-v.y*V.x)/DET,(U.x*v.y-U.y*v.x)/DET

def clamp(v):return min(1.,max(0.,v))

def material(name,rgb,rough=.68,metal=0,alpha=1,img=None):
    name='관람석 실사진 · '+name
    m=bpy.data.materials.get(name)
    if m:return m
    m=bpy.data.materials.new(name);m.use_nodes=True
    rgb=[x/255. for x in rgb]
    linear=tuple(x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in rgb)+(alpha,)
    m.diffuse_color=linear
    bs=m.node_tree.nodes.get('Principled BSDF')
    for key,val in [('Base Color',linear),('Alpha',alpha),('Roughness',rough),('Metallic',metal)]:bs.inputs[key].default_value=val
    if img:
        tex=m.node_tree.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(ASSET/img),check_existing=True)
        tex.image.pack();m.node_tree.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
    m['사진']=PHOTO
    return m

class Shape:
    def __init__(self):self.faces=[]
    def polygon(self,coords,m,uv=None):self.faces.append(([Vector(p) for p in coords],m,uv))
    def box(self,t0,t1,d0,d1,z0,z1,m):
        points=[P(t,d,z) for z in (z0,z1) for t,d in [(t0,d0),(t1,d0),(t1,d1),(t0,d1)]]
        for idx in ((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):self.polygon([points[j] for j in idx],m)
    def rod(self,a,b,width,m,n=8):
        a,b=Vector(a),Vector(b);d=(b-a).normalized();across=d.cross(Vector((0,0,1)))
        if across.length<.001:across=d.cross(Vector((1,0,0)))
        across.normalize();perp=d.cross(across).normalized()
        ring=[width*(cos(tau*i/n)*across+sin(tau*i/n)*perp) for i in range(n)]
        self.polygon([a+v for v in reversed(ring)],m); self.polygon([b+v for v in ring],m)
        for i,k in enumerate(ring):
            q=ring[(i+1)%n];self.polygon([a+k,a+q,b+q,b+k],m)
    def write(self,root,name,uncertainty,role='facade_detail'):
        positions=[];loops=[];used=[];indices=[];uvs=[]
        for points,m,uv in self.faces:
            n=len(positions);loops.append(list(range(n,n+len(points))));positions+=points
            if m not in used:used.append(m)
            indices.append(used.index(m));uvs.append(uv)
        name='운동장 관람석 · '+name
        origin=sum(positions,Vector((0,0,0)))/len(positions)
        mesh=bpy.data.meshes.new(name);mesh.from_pydata([p-origin for p in positions],[],loops);mesh.update()
        for m in used:mesh.materials.append(m)
        layer=mesh.uv_layers.new(name='실사진 정면') if any(uvs) else None
        for f,k,uv in zip(mesh.polygons,indices,uvs):
            f.material_index=k
            if uv:
                for i,p in zip(f.loop_indices,uv):layer.data[i].uv=p
        obj=bpy.data.objects.new(name,mesh);root.users_collection[0].objects.link(obj);obj.parent=root
        obj.location=root.matrix_world.inverted()@origin
        obj['부위']=name;obj['component_role']=role;obj['campus_part']=role;obj['campus_field_deck']=True
        obj['근거']=PHOTO+' · 2025-10-31, 20·22번 사진 및 '+ORTHO
        obj['미확인']=uncertainty
        return obj

def lift_existing(roots):
    surf=None; adjusted=0
    for ob in list(bpy.data.objects):
        if ob.type!='MESH':continue
        label=ob.get('부위','')+' '+ob.name
        timber=('운동장 관람석 ·' in label and any(s in label for s in ('목재 좌석','좁은 중간 계단','중앙 단상','계단 앞 표시','판재 이음')))
        deck='6호관 앞 관람석 위' in label and '포장' in label
        attached=any(s in label for s in ('운동장 중앙 단상 · 은색 난간','관람석 가로수','운동장 가로수 · 흙이'))
        if not (timber or deck or attached):continue
        if ob.get('관람석 v5 보정'):continue
        wm=ob.matrix_world.copy(); inv=wm.inverted()
        if ob.data.users>1:ob.data=ob.data.copy()
        if deck and len(ob.data.materials):surf=ob.data.materials[0]
        for v in ob.data.vertices:
            q=wm@v.co;t,d=td(q)
            if timber:
                h=q.z-BASE
                # Preserve relief on the top faces and the measured deck's fixed underside.
                if h>0:q.z+=min(DELTA,h*(RISE/seating.STEP_HEIGHT-1))
            elif attached:q.z+=DELTA
            else:
                front=11.5 if t<17 else 19.4
                span=clamp((t+22)/14.2)*clamp((269-t)/19.8)
                q.z+=DELTA*span*clamp((43.5-d)/(43.5-front))
            v.co=inv@q
        ob.data.update();ob['관람석 v5 보정']=True;adjusted+=1
    return surf,adjusted

def stepside(root,surf):
    if not surf:return
    # Photo 22 exposes the east end boards and the sloping pavers beside them.
    # The existing upper apron starts at d=19.4. Join on that very line;
    # at t=269 the new wedge settles back into the old, almost level paving.
    tvalues=(249.2,250.7,255.,261.,269.)
    offsets=((0,.002),(7,.134),(15,.521),(19.4,1.343))
    m=Shape()
    def z(t,h):return .020+h*clamp((269-t)/19.8)
    for a,b in zip(tvalues,tvalues[1:]):
        for (d,h),(D,H) in zip(offsets,offsets[1:]):
            q=[P(a,d,z(a,h)),P(b,d,z(b,h)),P(b,D,z(b,H)),P(a,D,z(a,H))]
            uv=[(pt.x*.38,pt.y*.38) for pt in q]
            m.polygon([q[0],q[1],q[2]],surf,uv[:3]);m.polygon([q[0],q[2],q[3]],surf,[uv[0],uv[2],uv[3]])
    m.write(root,'동측 포장 오름면','경사 폭·중간 구배는 사진 비례, 실측 미확인','walk_surface')

def close_west_apron(root):
    # Both strips are sampled from the coincident upper/lower terrain boundary
    # of '건물 사이 외부 마당과 보행 공간'. No top-surface coordinates are moved.
    edge=json.loads((ASSET/'apron-edge.json').read_text(encoding='utf8'))
    face=Shape();stone=material('보도 노출단의 회색 마감',(143,142,135),.88)
    for a,b in edge:
        face.polygon([(a[0],a[1],a[3]-.01),(b[0],b[1],b[3]-.01),
                      (b[0],b[1],b[2]),(a[0],a[1],a[2])],stone)
    item=face.write(root,'6호관 서측 통로 포장 노출단','두 지면의 높이는 기존 측면 좌표. 내측 마감 소재 미확인')
    item['근거']='https://www.dongyang.ac.kr/CrossEditor/binary/images/000047/노들체전08수정_1.jpg'

def fixtures(root):
    blue=material('바랜 군청 도장',(24,55,102),.54,.13)
    silver=material('은회색 금속틀',(153,158,158),.53,.48)
    dark=material('등기구 흑회색',(63,70,70),.45,.55)
    darkglass=material('경사 유리면',(108,133,130),.23,.26,.79)
    wood=material('짙은 화단 앞판',(94,73,59),.84)
    soil=material('식재 흙',(86,77,58),.97)
    glassface=material('안내판 앞면',(255,255,255),.56,.1,img='field-sign.jpg')
    notices=material('게시면',(255,255,255),.61,.05,img='posters.jpg')
    # 2025-10-31 field photo 20 gives the front direction; photo 22 gives the feet.
    s=Shape();t=250.7
    s.box(t-.19,t+.19,14.0,16.3,.50,1.812,blue)
    s.box(t-.47,t+.44,13.89,16.41,.484,.512,silver)
    s.polygon([P(t+.195,14.07,.512),P(t+.195,16.23,.512),P(t+.195,16.23,1.802),P(t+.195,14.07,1.802)],glassface,[(0,0),(1,0),(1,1),(0,1)])
    s.write(root,'동쪽 이용 안내판','안내문 전문과 뒷면·설치 규격 미확인','walk_fixture')
    board=Shape()
    for d in [33.5,38.7,43.8]:
        board.box(250.76,251.25,d-.23,d+.23,.095,2.82,silver)
    board.box(250.76,251.0,33.7,43.58,.80,2.70,silver)
    board.polygon([P(251.013,33.76,1.40),P(251.013,43.55,1.40),P(251.013,43.55,2.63),P(251.013,33.76,2.63)],notices,[(0,0),(1,0),(1,1),(0,1)])
    board.write(root,'동쪽 두 칸 게시대','2025년 사진에 보이는 게시물, 현재 내용과 후면 미확인','walk_fixture')
    base=Shape(); base.box(194.8,246.3,42,48.5,.028,1.13,wood)
    base.box(194.8,246.3,42.0,48.5,1.13,1.16,soil)
    base.write(root,'경사 유리 앞 목재 화단','화단 뒤쪽 가림 및 내부 깊이 미확인','walk_fixture')
    panes=Shape()
    low=46.5;hi=52.;z1=1.17;z2=1.91
    for i in range(7):
        a=194.8+i*(246.3-194.8)/7;b=194.8+(i+1)*(246.3-194.8)/7
        panes.polygon([P(a,low,z1),P(b,low,z1),P(b,hi,z2),P(a,hi,z2)],darkglass)
        panes.rod(P(a,low,z1),P(a,hi,z2),.038,silver)
        for d,z in [(low,z1),(hi,z2)]:panes.rod(P(a,d,z),P(b,d,z),.038,silver)
    panes.rod(P(246.3,low,z1),P(246.3,hi,z2),.038,silver)
    panes.write(root,'가로수 뒤에 보이는 경사 유리','서단 연결과 후면·내부 폭 및 용도 미확인')
    # The photograph shows four permanent curved public path lights. Anniversary
    # banners were dated 2025 and are deliberately not permanent geometry.
    for i,t in enumerate((-.3,69.9,158.6,238.5),1):
        s=Shape();d=44.5
        foot=1.16 if t>194 else .00
        s.rod(P(t,d,foot),P(t,d,2.1),.073,dark,12)
        s.rod(P(t,d,2.1),P(t,d,5.31),.045,silver,10)
        q=[P(t,d,5.28),P(t-.08,d-.18,5.44),P(t-.16,d-.68,5.51),P(t-.20,d-1.14,5.52)]
        for a,b in zip(q,q[1:]):s.rod(a,b,.037,silver)
        s.box(t-.84,t+.20,d-2.05,d-.90,5.41,5.52,dark)
        s.write(root,f'상부 보도 굽은 가로등 {i}', '등기구 뒷면·전구 사양·행사 배너 현재 상태 미확인','walk_post')

def apply(roots):
    if not roots['H8'].get('관람석 사진 대조 v5'):
        surf,count=lift_existing(roots);stepside(roots['H8'],surf);fixtures(roots['H8'])
        roots['H8']['관람석 사진 대조 v5']=f'기존 메시 {count}개 보정. 촬영 사진 22와 2025 정사사진의 계단 8점, 나무 밑동 4점. 한 단 0.336 m 사진 비례 추정. 실측 미확인.'
    if roots['H8'].get('6호관 서측 포장 노출단 보정')!=2:
        for old in list(roots['H8'].children):
            if old.get('부위')=='운동장 관람석 · 6호관 서측 통로 포장 노출단':
                bpy.data.objects.remove(old,do_unlink=True)
        close_west_apron(roots['H8']);roots['H8']['6호관 서측 포장 노출단 보정']=2
    patrol_plaza_features.apply(roots)
    patrol_pitch_lights.apply(roots)
    patrol_court_edge.apply(roots)

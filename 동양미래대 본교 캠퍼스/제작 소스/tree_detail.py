"""Photo-informed foliage and branching in the registered plaza and field plantings."""
from math import cos, sin, pi, tau, sqrt
from pathlib import Path
from random import Random
import bpy
from mathutils import Vector

ASSETS=Path(__file__).parent/'tree_assets'
UP=Vector((0.,0.,1.))
SCHOOL='https://www.dongyang.ac.kr/sites/dmu/images/sub/campus1-2.jpg'
GROUND='https://m.blog.naver.com/money1950/224062473501'

def material(name,filename,cutout=False,normal_file=None,normal_strength=.34):
    mat=bpy.data.materials.get(name)
    if mat:
        return mat
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    mat.diffuse_color=(.13,.19,.055,1) if cutout else (.15,.12,.085,1)
    nodes=mat.node_tree.nodes
    bsdf=nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value=.76 if cutout else .87
    bsdf.inputs['Specular IOR Level'].default_value=.24 if cutout else .20
    tex=nodes.new('ShaderNodeTexImage')
    tex.image=bpy.data.images.load(str(ASSETS/filename),check_existing=True)
    tex.image.pack()
    tex.location=(-510,250)
    links=mat.node_tree.links
    links.new(tex.outputs['Color'],bsdf.inputs['Base Color'])
    if normal_file:
        normal_source=nodes.new('ShaderNodeTexImage')
        normal_source.image=bpy.data.images.load(str(ASSETS/normal_file),check_existing=True)
        normal_source.image.colorspace_settings.name='Non-Color'
        normal_source.image.pack()
        normal_source.location=(-530,-160)
        normal=nodes.new('ShaderNodeNormalMap')
        normal.inputs['Strength'].default_value=normal_strength
        normal.location=(-250,-160)
        links.new(normal_source.outputs['Color'],normal.inputs['Color'])
        links.new(normal.outputs['Normal'],bsdf.inputs['Normal'])
    if cutout:
        cut=nodes.new('ShaderNodeMath')
        cut.operation='GREATER_THAN'
        cut.inputs[1].default_value=.39
        links.new(tex.outputs['Alpha'],cut.inputs[0])
        links.new(cut.outputs[0],bsdf.inputs['Alpha'])
        mat.use_backface_culling=False
        mat.surface_render_method='DITHERED'
        # Small colour lift for diffuse light transmitted through a leaf. Kept
        # low, and portable in glTF, so the underside still reads as shaded.
        bsdf.inputs['Emission Color'].default_value=(.012,.022,.0025,1)
        bsdf.inputs['Emission Strength'].default_value=.32
        mat['사진 근거']='학교 광장 지상사진의 실제 잔가지 실루엣·잎 색. 개별 잎 배열 및 수종 미확인.'
    else:
        mat['사진 근거']='2025-10-31 광장과 관람석 줄기 표면. 넓은 음영을 누른 반복 텍스처, 미세 요철은 명암으로 근사.'
    return mat

class TreeMesh:
    def __init__(self):
        self.xyz=[];self.faces=[];self.uv=[]
        self.slots=[];self.smooth=[]
        self.light_frame=None
        self.custom={}

    def add(self,points):
        start=len(self.xyz)
        self.xyz.extend(points)
        return start

    def face(self,indices,uv,mat,smooth=False):
        self.faces.append(indices)
        self.uv.extend(uv)
        self.slots.append(mat)
        self.smooth.append(smooth)

    def stem(self,line,radii,n):
        last=None;dist=0.;previous=0.
        repeat=max(.34,tau*radii[0]/.48)
        phase=(line[0].x*.69+line[0].y*.32+line[0].z*.23)%tau
        for j,(p,rad) in enumerate(zip(line,radii)):
            axis=(line[min(j+1,len(line)-1)]-line[max(0,j-1)]).normalized()
            if last is None:
                side=axis.cross(UP if abs(axis.z)<.88 else Vector((1.,0.,0.))).normalized()
            else:
                side=(last-axis*last.dot(axis)).normalized()
            other=axis.cross(side).normalized()
            last=side
            ring=[]
            for k in range(n):
                angle=tau*k/n
                # Subtle ridges persist through the branch taper; at the foot
                # the cross section flares around several shallow buttresses.
                ripple=1+.045*cos(3*angle+phase)+.030*sin(5*angle-phase)
                if j==0 and n>=10:
                    ripple+=.105*max(0,cos(4*angle+phase))
                ring.append(p+rad*ripple*(cos(angle)*side+sin(angle)*other))
            i=self.add(ring)
            if j==0:
                self.face(tuple(i+k for k in reversed(range(n))),[(.5,.2)]*n,0)
                continue
            previous,dist=dist,dist+(line[j]-line[j-1]).length
            for k in range(n):
                l=(k+1)%n
                a,b=k/n*repeat,(k+1)/n*repeat
                self.face((i-n+k,i-n+l,i+l,i+k),[(a,previous/.74),(b,previous/.74),(b,dist/.74),(a,dist/.74)],0,True)
        self.face(tuple(i+k for k in range(n)),[(.5,.5)]*n,0)

    def spray(self,base,axis,width,length,cell,roll,bend):
        axis=axis.normalized()
        flat=axis.cross(UP)
        if flat.length_squared<.002:flat=Vector((1.,0.,0.))
        flat.normalize()
        side=.5*width*(flat*cos(roll)+axis.cross(flat)*sin(roll))
        mid=base+axis*(length*.50)
        tip=base+axis*length-UP*(bend*length)
        # A shallow crease across each sprig turns its two halves to different
        # angles. The supporting twigs still meet the photographic basal stem.
        crease=side.cross(axis).normalized()*width*.070
        i=self.add((base-side,base+crease*.42,base+side,
                    mid-side,mid+crease,mid+side,
                    tip-side*.92,tip+crease*.26,tip+side*.92))
        cx,cy=cell%2,cell//2
        def uv(a,b):
            return ((cx+.007+.986*a)/2,(cy+.007+.986*b)/2)
        for j,a,b in ((0,0,.50),(3,.50,1.)):
            for k in range(2):
                self.face((i+j+k,i+j+k+1,i+j+k+4,i+j+k+3),
                          [uv(k/2,a),uv((k+1)/2,a),uv((k+1)/2,b),uv(k/2,b)],1,True)
        if self.light_frame:
            center,scales=self.light_frame
            for vi in range(i,i+9):
                p=self.xyz[vi]-center
                # Wrap a portion of canopy light around folded leaflets while
                # retaining the turn of this particular sprig.
                v=Vector((p.x/scales[0],p.y/scales[1],p.z/scales[2]+.58))
                face=crease.normalized()
                if face.z<0:face.negate()
                self.custom[vi]=(v.normalized()*.69+face*.31).normalized()

    def replace(self,ob,mats):
        inv=ob.matrix_world.inverted()
        mesh=bpy.data.meshes.new(ob.name+' · 가지와 잎')
        mesh.from_pydata([tuple(inv@v) for v in self.xyz],[],self.faces)
        for m in mats:mesh.materials.append(m)
        mesh.polygons.foreach_set('material_index',self.slots)
        mesh.polygons.foreach_set('use_smooth',self.smooth)
        if self.custom:
            m=ob.matrix_world.to_3x3().transposed()
            mesh.normals_split_custom_set_from_vertices([tuple((m@self.custom[k]).normalized()) if k in self.custom else (0,0,0) for k in range(len(self.xyz))])
        uv=mesh.uv_layers.new(name='UVMap')
        uv.data.foreach_set('uv',[c for pair in self.uv for c in pair])
        mesh.update()
        old=ob.data;ob.data=mesh
        if old.users==0:bpy.data.meshes.remove(old)

def tree_limits(crown,stem):
    positions=[crown.matrix_world@v.co for v in crown.data.vertices]
    lo=[min(p[i] for p in positions) for i in range(3)]
    hi=[max(p[i] for p in positions) for i in range(3)]
    points=[stem.matrix_world@v.co for v in stem.data.vertices]
    low=min(v.z for v in points)
    roots={(round(v.x,5),round(v.y,5)) for v in points if v.z<low+.0015}
    base=Vector((sum(v[0] for v in roots)/len(roots),sum(v[1] for v in roots)/len(roots),low))
    return base,(hi[0]-lo[0])*.5,(hi[1]-lo[1])*.5,hi[2]-low

def grow(bounds,field,index,bark,leaves):
    base,rx,ry,h=bounds
    rng=Random(9131+index*881)
    a0=rng.uniform(0,tau)
    lean=rng.uniform(.035,.103)
    stretch=rng.uniform(.033,.090)
    height_offset=rng.uniform(-.015,.015)
    leaves.light_frame=(base+Vector((0,0,.69*h)),(rx,ry,h*.48))
    def at(angle,r,z):
        reach=1.+stretch*cos(angle-a0)+.045*sin(3*angle+a0)
        shift=lean*z*z
        return base+Vector((rx*(r*reach*cos(angle)+shift*cos(a0)),ry*(r*reach*sin(angle)+shift*sin(a0)),h*z))
    def radial(a,pitch):
        return Vector((cos(a)*cos(pitch),sin(a)*cos(pitch),sin(pitch)))
    radius=.105 if field else max(.09,min(.23,.029*h))
    split=rng.uniform(.37,.46) if field else rng.uniform(.245,.35)
    fork=at(a0+.4,.045,split)
    bark.stem([base,at(a0,.003,.026),at(a0-.21,.012,split*.48),at(a0+.14,.029,split*.81),fork],
              [radius*1.29,radius*1.08,radius*.98,radius*.88,radius*.80],12)
    leaders=[]
    count=2 if field else 3
    for k in range(count):
        a=a0+tau*k/count+rng.uniform(-.18,.18)
        mid=at(a,.11 if field else .19,.55)
        peak=at(a+.16,.19 if field else .29,.80)
        tail=at(a+.30,.15 if field else .24,.93)
        # Forks begin on three slightly different levels instead of meeting at
        # an artificial crown of co-planar branches.
        collar=at(a0+.4,.043,split*(1-.062*k))
        bark.stem([collar,collar.lerp(mid,.40)+Vector((.022*cos(a),.026*sin(a),0)),mid,peak,tail],
                  [radius*.76,radius*.65,radius*.49,radius*.18,radius*.042],8)
        leaders.append((a,mid,peak))
    # Broad bifurcated, shallow tiered crowns on the lawn. The eight younger
    # field trees carry a taller, narrower and more open crown in the same season.
    levels=((5,.33,.53,.77),(6,.40,.665,.94),(5,.53,.805,.72),(4,.66,.94,.42))
    if field:
        levels=((5,.44,.48,.58),(5,.51,.62,.79),(5,.60,.73,.70),(4,.68,.83,.49),(3,.77,.93,.22))
    for stage,(count,oh,th,extent) in enumerate(levels):
        for k in range(count):
            a=a0+stage*.74+tau*k/count+rng.uniform(-.33,.33)
            branch_top=th+height_offset+.025*sin(a-a0+stage*.48)+rng.uniform(-.018,.018)
            amplitude=extent*rng.uniform(.84,1.07)
            _,mid,peak=min(leaders,key=lambda p:-cos(a-p[0]))
            origin=(fork.lerp(mid,max(0,(oh-split)/(.55-split))) if oh<=.55
                    else mid.lerp(peak,(oh-.55)/(.80-.55)))
            elbow=at(a-.11,amplitude*.46,oh+(branch_top-oh)*.41)
            tip=at(a+rng.uniform(-.16,.16),amplitude,branch_top+rng.uniform(-.032,.015))
            knee=elbow.lerp(tip,.57)+Vector((.035*cos(a),.035*sin(a),h*rng.uniform(-.015,.018)))
            bark.stem([origin,elbow,knee,tip],[radius*.37,radius*.21,radius*.10,radius*.035],6)
            for j in range(4 if field else 5):
                t=(j+.34)/(4 if field else 5)
                start=elbow.lerp(tip,.09+.82*t)
                side=(1 if j%2 else -1)*rng.uniform(.29,.75)
                target=at(a+side*.52,min(1.01,amplitude*(.61+t*.27)+rng.uniform(.025,.12)),branch_top+rng.uniform(-.034,.044))
                bark.stem([start,target],[radius*.075,radius*.023],4)
                size=(.48 if field else .64)*sqrt(max(.70,min(1.68,(rx+ry)/4)))
                # Distinct outer sprays and small back-shoots leave real gaps
                # underneath the pruned lateral scaffold. Field crowns are lean.
                sprays=3 if field else (5 if stage<3 else 4)
                for s in range(sprays):
                    direction=a+side+s*2.394+rng.uniform(-.43,.43)
                    pos=start.lerp(target,rng.uniform(.57,1.10))
                    pitch=rng.uniform(-.12,.46)
                    if stage==len(levels)-1:pitch=rng.uniform(.06,.58)
                    elif s%4==0:pitch=rng.uniform(-.23,.02)
                    scale=size*rng.uniform(.78,1.26)
                    leaves.spray(pos,radial(direction,pitch),scale*rng.uniform(.81,1.11),scale,
                                 rng.randrange(4),rng.uniform(-1.05,1.16),rng.uniform(.08,.30))

def crown_apply(scene,roots):
    canopy=material('수목 · 광장 실사 잔가지와 잎','foliage.png',True,'foliage_normal.jpg',.38)
    mats=(material('수목 · 광장의 얼룩 껍질','bark.jpg',normal_file='bark_normal.jpg',normal_strength=.41),canopy)
    field_mats=(material('수목 · 관람석의 세로 박피','bark_field.jpg',normal_file='bark_field_normal.jpg',normal_strength=.36),canopy)
    site,land=roots['SITE'],roots['LAND']
    plaza=sorted([o for o in site.children_recursive if o.type=='MESH' and o.name.endswith(' · 나무')],key=lambda o:o.name)
    if len(plaza)!=16:
        raise ValueError(f'Expected the registered 16 plaza trees. Got {len(plaza)}')
    for i,ob in enumerate(plaza):
        geo=TreeMesh()
        grow(tree_limits(ob,ob),False,i,geo,geo)
        geo.replace(ob,mats)
        ob['표현']='화단 중심과 수관 폭은 항공사진. 아래에서 갈라져 넓게 퍼지는 가지·잎은 지상사진의 대표 형태. 개별 잎·수종 모름.'
    field_trees=[ob for ob in land.children_recursive
                 if ob.type=='MESH' and '관람석 가로수' in ob.get('부위','')]
    crowns=sorted((ob for ob in field_trees if '수관' in ob['부위']),key=lambda ob:ob['부위'])
    stems=sorted((ob for ob in field_trees if '줄기' in ob['부위']),key=lambda ob:ob['부위'])
    if len(stems)!=8 or len(crowns)!=8:
        raise ValueError('Expected the eight registered field seating trees')
    for i,(crown,stem) in enumerate(zip(crowns,stems)):
        wood=TreeMesh();leaves=TreeMesh()
        grow(tree_limits(crown,stem),True,24+i,wood,leaves)
        wood.replace(stem,field_mats)
        leaves.replace(crown,field_mats)
        crown['표현']='원경과 정사영상에 보이는 길고 성긴 개별 수관. 개별 가지의 방향·수종은 모름.'
    site['수목 근거']=SCHOOL+' · '+GROUND
    print('Registered foliage',len(plaza),len(stems),flush=True)
    return mats[1]

def apply(scene,roots):
    leaves=crown_apply(scene,roots)
    import tree_shrubs,trees_faculty,wood_canopy
    tree_shrubs.apply(scene,roots)
    trees_faculty.apply(scene,roots,leaves)
    wood_canopy.apply(scene,roots,leaves)

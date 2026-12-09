"""Build small collision data from the same GLB shown in the offline viewer."""
from pathlib import Path
import argparse
import hashlib
import json
import math
import struct
import numpy as np
from walk_roofs import add_roof_surfaces
from walk_vegetation import canopy_surface, planting_ground

HALLS={f'h{n}' for n in range(2,9)}
MAIN_GROUPS=HALLS|{'hq','lib','link','site','land'}

def glb_meshes(path):
    raw=path.read_bytes()
    size,tag=struct.unpack_from('<I4s',raw,12)
    assert tag==b'JSON'
    doc=json.loads(raw[20:20+size])
    data=memoryview(raw)[28+size:]
    types={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}
    def attribute(i):
        a=doc['accessors'][i]
        b=doc['bufferViews'][a['bufferView']]
        dtype=np.dtype(types[a['componentType']])
        dim={'SCALAR':1,'VEC3':3}[a['type']]
        offset=b.get('byteOffset',0)+a.get('byteOffset',0)
        return np.ndarray((a['count'],dim),dtype=dtype,buffer=data,offset=offset,
                          strides=(b.get('byteStride',dim*dtype.itemsize),dtype.itemsize))
    def walk(index,world,parent_group):
        n=doc['nodes'][index]
        name=n.get('name','')
        extras=n.get('extras',{})
        if any(extras.get(key) for key in ('campus_room', 'campus_plan_floor', 'campus_plan_photo')):
            return  # Surveyed interiors build their own navigation in plan coordinates.
        if 'matrix' in n:
            mat=np.array(n['matrix']).reshape(4,4).T
        else:
            x,y,z,w=n.get('rotation',(0,0,0,1))
            mat=np.eye(4)
            mat[:3,:3]=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
                                [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
                                [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])@np.diag(n.get('scale',[1,1,1]))
            mat[:3,3]=n.get('translation',[0,0,0])
        world=world@mat
        prefix=name.split(' · ')[0]
        group=('LAND' if extras.get('campus_field_deck') else
               extras.get('campus_id',prefix if prefix in ('HQ','LIB','LINK','SITE','LAND') else parent_group))
        if 'mesh' in n:
            out=[]
            materials=[]
            face_count=0
            for prim in doc['meshes'][n['mesh']]['primitives']:
                if prim.get('mode',4)!=4:continue
                points=attribute(prim['attributes']['POSITION']).astype(float)@world[:3,:3].T+world[:3,3]
                indices=attribute(prim['indices']).ravel() if 'indices' in prim else np.arange(len(points))
                faces=points[indices].reshape(-1,3,3)
                out.append(faces)
                material=doc['materials'][prim['material']].get('name','') if 'material' in prim else ''
                materials.append((face_count,face_count+len(faces),material))
                face_count+=len(faces)
            if out:yield str(group).lower(),name,{**extras,'_primitive_materials':materials},np.concatenate(out,axis=0)
        for child in n.get('children',[]):
            yield from walk(child,world,group)
    for root in doc['scenes'][doc.get('scene',0)]['nodes']:
        yield from walk(root,np.eye(4),'')


def hull(points):
    p=sorted(set(tuple(v) for v in points))
    def half(order):
        q=[]
        for pt in order:
            while len(q)>1:
                a,b=q[-2:]
                if (b[0]-a[0])*(pt[1]-a[1])-(b[1]-a[1])*(pt[0]-a[0])>0:break
                q.pop()
            q.append(pt)
        return q[:-1]
    return half(p)+half(reversed(p)) if len(p)>2 else p


def area2(p):
    return abs(sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(p,p[1:]+p[:1])))


def sloped_wall_solids(tris, thickness):
    """Follow the marked wall's actual front faces and the coping behind them."""
    panels={}
    for tri in tris:
        xz=np.round(tri[:,[0,2]],4)
        ends=tuple(sorted(set(map(tuple,xz))))
        if len(ends)!=2:
            continue
        normal=np.cross(tri[1]-tri[0],tri[2]-tri[0])[[0,2]]
        length=np.linalg.norm(normal)
        if not length:
            continue
        levels,back=panels.setdefault(ends,([[],[]],-normal*(thickness/length)))
        for i,end in enumerate(ends):
            levels[i].extend(tri[(xz==end).all(axis=1),1])
    for ends,(levels,back) in panels.items():
        a,b=np.asarray(ends)
        low_a,low_b=map(min,levels)
        top_a,top_b=map(max,levels)
        # Each stored body has a flat top. Bound its height error along the slope.
        count=max(1,math.ceil(abs(top_b-top_a)/.035))
        edges=np.linspace(a,b,count+1)
        lows=np.linspace(low_a,low_b,count+1)
        tops=np.linspace(top_a,top_b,count+1)
        for i,(p,q) in enumerate(zip(edges,edges[1:])):
            yield [p,q,q+back,p+back],min(lows[i:i+2]),max(tops[i:i+2])


def trunk_obstacle(tris):
    """Use the stem at walking height, above the root flare and below the crown."""
    low = float(tris[:, :, 1].min())
    high = float(tris[:, :, 1].max())
    level = low + min(.60, (high - low) / 2)
    # Intersect edges, even when a long leaning stem has no vertex at this height.
    ends = np.roll(tris, -1, axis=1)
    crossing = (tris[:, :, 1] <= level) != (ends[:, :, 1] <= level)
    starts, ends = tris[crossing], ends[crossing]
    if not len(starts):
        return [], low, high
    t = (level - starts[:, 1]) / (ends[:, 1] - starts[:, 1])
    ring = starts[:, [0, 2]] + t[:, None] * (ends[:, [0, 2]] - starts[:, [0, 2]])
    # The crown has its own one-way foot contacts. Extruding the stem several
    # metres higher would leave an invisible post in the air on a leaning tree.
    return hull(np.round(ring, 3)), low, min(high, low + 2.2)


def build(path,records):
    floor_vertices=[]
    vert_lookup={}
    floor_faces=[]
    solids=[]
    shell_roots=set()
    floor_records=[]
    nets={}
    net_rails=[]
    def floor_index(p):
        key=tuple(round(float(v)*100) for v in p)
        if key not in vert_lookup:
            vert_lookup[key]=len(floor_vertices)
            floor_vertices.append(key)
        return vert_lookup[key]
    def solid(p,low,high,stepped=False):
        q=[[round(float(a),3),round(float(b),3)] for a,b in p]
        if len(q)>2 and area2(q)>.0001:
            record=[round(float(low),3),round(float(high),3),q]
            if stepped:record.append('step')
            solids.append(record)
    def add_floor(t,section,kind,upper_only=False):
        normals=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])
        vertical=normals[:,1] if upper_only else np.abs(normals[:,1])
        slopes=vertical/np.maximum(.00000001,np.linalg.norm(normals,axis=1))
        # The crown comes from vertical rays: even a steep transition between
        # leaf clusters is a valid aerial landing. Ordinary ground keeps its
        # walking slope limit.
        min_up=.0001 if kind=='canopy' else .50
        valid=t[(slopes>min_up)&(np.abs(normals[:,1])>.0002)]
        start=len(floor_faces)
        for tri in valid:
            idx=[floor_index(point) for point in tri]
            if len(set(idx))==3:floor_faces.append(idx)
        if len(floor_faces)>start:
            floor_records.append([start,len(floor_faces),section,kind])
    def add_tread_solids(tris,low):
        normals=np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0])
        for tri in tris[(normals[:,1]>.00001)&(np.ptp(tris[:,:,1],axis=1)<.015)]:
            solid([tuple(p[[0,2]]) for p in tri],low,float(np.mean(tri[:,1])),stepped=True)
    for group,name,meta,tris in glb_meshes(path):
        if group not in MAIN_GROUPS:continue
        label=meta.get('부위','')
        part=meta.get('component_role','')
        if part in ('distant_scenery','survey_interior') or meta.get('survey_door_leaf') is not None:continue
        full=name+' '+label
        if meta.get('tree_part') == 'trunk':
            solid(*trunk_obstacle(tris))
            continue
        add_roof_surfaces(group,name,meta,tris,add_floor,solid)
        crown=canopy_surface(group,name,meta,tris)
        if crown is not None:
            add_floor(crown,group,'canopy',upper_only=True)
        net=next((side for side in ('남측','동측') if side+' 방구망' in full),'')
        if net and '사각 망' in full:
            nets[net]=float(tris[:,:,1].max())
        terrain=(group=='land' and ('지면 ·' in full or '축구장 인조잔디' in full or '농구장 청색 바닥' in full
                                     or '계단 디딤' in full or '보행 단' in full))
        plaza=(group=='site' and ('잔디광장 · 바닥과 녹지' in label or '잔디 경계석' in name))
        front=group in ('hq','lib') and any(w in name for w in ('세 단 돌계단','차양 밑 현관 참','문턱'))
        terraced=group=='land' and '운동장 관람석 ·' in full and any(
            w in full for w in ('좁은 중간 계단','목재 좌석','중앙 단상'))
        terraced = terraced or part == 'walk_step'
        posts=group=='land' and any(w in full for w in (
            '골대 보호대','방구망 기둥','농구장 · 골대 지주','관람석 가로수')) and '수관' not in full
        posts = posts or part == 'walk_post'
        planter=group=='site' and '· 수목함' in name
        bed=part=='walk_planting' and '생울타리' not in full
        fill=meta.get('terrain_fill_ceiling')
        if fill is not None:
            base=tris[:,:,1].min()
            for face in tris[np.max(tris[:,:,1],axis=1)<base+.018]:
                solid(face[:,[0,2]],base,fill)
        if terrain or plaza or front or terraced or part=='walk_surface':
            floor_tris=tris
            if group=='h7' and part=='walk_surface' and 'zone5_walk_quads' in meta:
                # The grooves in the rendered concrete are narrower than a collision
                # cell. Use the same continuous ramp edges before rounding to cm.
                quads=np.asarray(json.loads(meta['zone5_walk_quads']),dtype=float)
                if quads.ndim!=3 or quads.shape[1:]!=(4,3) or not len(quads) or not np.isfinite(quads).all():
                    raise ValueError(f'Invalid registered ramp on {name}')
                world=quads[:,:,[0,2,1]]
                world[:,:,2]*=-1
                strips=[]
                for start_r,end_r,end_l,start_l in world:
                    # A turning ramp is twisted between its corner landings. Retain
                    # the rendered 16 cm cross sections so shoes follow that twist.
                    length=np.linalg.norm((end_r+end_l-start_r-start_l)*.5)
                    count=max(1,round(length/.16))
                    rows=np.linspace([start_r,start_l],[end_r,end_l],count+1)
                    strips.extend(np.stack((rows[:-1,0],rows[1:,0],rows[1:,1],rows[:-1,1]),axis=1))
                floor_tris=np.asarray(strips)[:,[0,1,2,0,2,3]].reshape(-1,3,3)
            add_floor(floor_tris,group,'pitch' if '축구장 인조잔디' in full else 'ground',upper_only=terraced or fill is not None)
            if group=='land' and part=='walk_surface' and 'terrace_walk_surfaces' in meta:
                # The exterior footing carries finish tops from the registered terrace
                # drawing. Positions are campus east/north, elevations are absolute.
                finish_faces=[]
                for west,south,east,north,top in json.loads(meta['terrace_walk_surfaces']):
                    if not (west<east and south<north and np.isfinite([west,south,east,north,top]).all()):
                        raise ValueError(f'Invalid terrace walking bounds on {name}')
                    sw=(west,top,-south)
                    se=(east,top,-south)
                    ne=(east,top,-north)
                    nw=(west,top,-north)
                    finish_faces.extend(((sw,se,ne),(sw,ne,nw)))
                if finish_faces:
                    add_floor(np.asarray(finish_faces),group,'ground',upper_only=True)
        elif planter or bed:
            add_floor(tris,group,'ground',upper_only=True)
        else:
            turf=planting_ground(meta,tris)
            if turf is not None:
                add_floor(turf,group,'ground')
        planted=group=='site' and ('동상 · 각석 받침' in name or '시계탑 · 하단' in name)
        shell=part in ('shell_proxy','footprint_shell')
        door=group in ('hq','lib') and part in ('door_leaf','removable_door_backing')
        surveyed=part in ('walk_planting','walk_fence_line','walk_fixture')
        if not (planted or planter or shell or door or posts or terraced or surveyed):continue
        pts=tris.reshape(-1,3)
        low=pts[:,1].min(); high=pts[:,1].max()
        if planter or bed or terraced:
            # Only the individual real treads/lips are solid. A convex hull around
            # the full beds would bridge the soil and several disconnected stones.
            add_tread_solids(tris,low)
        elif part=='walk_planting':
            # The upper foliage supports feet from above. There is no masonry
            # wall over the planted soil at a hedge's maximum height.
            continue
        elif part=='walk_fence_line' and meta.get('walk_wall_thickness'):
            for footprint,bottom,top in sloped_wall_solids(tris,float(meta['walk_wall_thickness'])):
                solid(footprint,bottom,top)
        elif surveyed and label.endswith(' · 회색 콘크리트 전주'):
            # Earlier exports batch the two H4 roadside poles in one mesh.
            # Their shafts are 0.37 m wide with a clear east-west gap of 19 m.
            ordered=pts[np.argsort(pts[:,0])]
            for shaft in np.split(ordered,np.flatnonzero(np.diff(ordered[:,0])>1)+1):
                solid(hull(np.round(shaft[:,[0,2]],3)),shaft[:,1].min(),shaft[:,1].max())
        elif surveyed:
            poly=hull(np.round(pts[:,[0,2]],3))
            if net and '하단' in full:
                net_rails.append((net,poly,low,high))
            else:
                solid(poly,low,high)
        elif posts:
            for tri in tris[np.max(tris[:,:,1],axis=1)<low+.021]:
                solid([tuple(p[[0,2]]) for p in tri],low,high)
        elif planted:
            near=pts[pts[:,1]<low+.15]
            poly=hull(np.round(near[:,[0,2]],3))
            solid(poly,low,high)
        elif door:
            poly=hull(np.round(pts[:,[0,2]],3))
            solid(poly,low,high)
        else:
            if shell:shell_roots.add(group)
            bottom=tris[np.max(tris[:,:,1],axis=1)<low+.018]
            count=len(solids)
            for tri in bottom:
                solid([tuple(p[[0,2]]) for p in tri],low,high)
            if len(solids)==count:
                near=pts[pts[:,1]<low+.025]
                solid(hull(np.round(near[:,[0,2]],3)),low,high)
    for side,poly,low,high in net_rails:
        solid(poly,low,nets.get(side,high))
    halls={}
    for key,record in records.items():
        poly=[[x,-y] for x,y in record.get('polygon',[])]
        if len(poly)<3:continue
        code=key.lower()
        if code not in HALLS:continue
        halls[code]=poly
        if code not in shell_roots:
            solid(poly,-100,300)
    halls.update(hq=[[45,-28],[62,-28]],lib=[[5,-28],[37,-28]])
    return {'version':1,'source_sha256':hashlib.sha256(path.read_bytes()).hexdigest(),
            'axis':'Three.js world metres; Y up','unit':.01,
            'v':floor_vertices,'f':floor_faces,'sections':floor_records,
            'solids':solids,'halls':halls,
            'starts':{'main':[56.537,12.92,-35.50,-1.52],'field':[-117.86,12.40,-70.32,.5*math.pi],
                      # Field-side pavers facing the two glazed entrance banks.
                      'h8':[-80.37,12.18,-33.67,-1.37358],
                      'hqstreet':[41.1,.66,16,0], 'h8street':[-125.5,-.31,-11.6,.23],
                      'rear':[-57.10,11.71,-121.52,-2.904], 'driveway':[105,1.55,-12,-.14]}}


if __name__=='__main__':
    root=Path(__file__).resolve().parent
    parser=argparse.ArgumentParser()
    parser.add_argument('--model',type=Path,required=True)
    parser.add_argument('--footprints',type=Path,default=root/'footprints-main.json')
    parser.add_argument('--out',type=Path,default=root/'walk-data.json')
    args=parser.parse_args()
    records=json.loads(args.footprints.read_text(encoding='utf-8-sig'))['buildings']
    result=build(args.model,records)
    args.out.write_text(json.dumps(result,separators=(',',':'),ensure_ascii=False),encoding='utf-8')
    print('Walkable triangles',len(result['f']),'solid footprints',len(result['solids']),'bytes',args.out.stat().st_size)

"""Repair the severed leaders visible at the Hall 4 clock garden.

The lawn-facing photo shows three separate foreground silhouettes and the main
rear pine. The six overhead foreground patches are crown lobes. Counting them
as six separate trees would invent stem positions. The unseen lower portions
of other modelled poles are withdrawn to the nearest existing foliage.
"""
import json
from mathutils import Vector

PHOTO = 'https://m.blog.naver.com/money1950/224062473501'
VIDEO = 'https://www.youtube.com/watch?v=34GkgoJ5cNw&t=36s'
OFFICIAL = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus5-1.jpg'
AIR = 'https://smap2.eseoul.go.kr:5432/tile.sqlite/ortho_drone_25cm_2025/10/542/479.jpg'
TITLE = '4호관 시계 화단 · '
S = .23898706521332963
# Horizontal site registration in the 2025 visitor's 4000px lawn-facing
# photograph, fitted at its 966px preview scale against twelve lawn landmarks.
HORIZONTAL_FIT=(479.35875625147463,-345.2122984898676,427.29659988214587,
                -.6723082624636885,-.06399983291329649)
SOIL = '광장 서편 · 시계 화단'
UNCERTAIN = '원본 사진 9·12에서 보이는 줄기와 갈라진 가지를 맞춤. 밑동의 깊이·정확한 접지점·가려진 나무 수는 미확인.'


def ring(obj, indices):
    return [obj.matrix_world @ obj.data.vertices[i].co for i in indices]


def center(points):
    return sum(points,Vector())/len(points)


def set_ring(obj, indices, old, new, scale):
    before=center(old)
    inverse=obj.matrix_world.inverted()
    for i,p in zip(indices,old):
        obj.data.vertices[i].co=inverse @ (new + (p-before)*scale)


def ground_point(obj,x,y):
    inv=obj.matrix_world.inverted()
    success,contact,_,_=obj.ray_cast(inv@Vector((x,y,30)),(inv.to_3x3()@Vector((0,0,-1))).normalized())
    if not success:
        raise ValueError(f'Clock-bed stem lies outside the real registered soil mesh: {(x,y)}')
    return (obj.matrix_world@contact).z


def bearing(model,x,pixel):
    # Image y is unused: the hedge occludes the physical foot. Constrain the
    # horizontal bearing at the depth of the corresponding mapped crown.
    a,b,d,e,f=model
    q=pixel*966/4000
    X=x/S/100
    Y=(a+b*X-q*(1+e*X))/(q*f-d)
    return (Y*100+200.5)*S


def register_axis(obj,first,soil,pixel,diameter,model):
    idx=list(range(first,first+7)); pts=ring(obj,idx)
    p=center(pts); r=sum((v-p).length for v in pts)/7
    y=bearing(model,p.x,pixel)
    foot_z=ground_point(soil,p.x,y)
    z_before=ground_point(soil,p.x,p.y)
    p2=Vector((p.x,y,foot_z-.065))
    # The hedge hides the actual land contact. Sink the short finish in the
    # modelled bed so the visible segment continues into the planting.
    set_ring(obj,idx,pts,p2,diameter/(2*r))
    ids2=list(range(first+7,first+14)); pts2=ring(obj,ids2)
    mid=center(pts2)
    # The first photographed stem section is only gently inclined. Carry part
    # of the registered offset into the first fork, preserving the upper crown.
    shift=Vector((0,y-p.y,0))*.61
    set_ring(obj,ids2,pts2,mid+shift,1.0)
    result=center(ring(obj,idx))
    return dict(kind='visible_stem',image_x=pixel,original_xy=[p.x,p.y],
                bed_point=list(result),surface=foot_z,gap_before_m=p.z-z_before,
                gap_after_m=result.z-foot_z,depth_source='existing crown depth',
                foot_verification='occluded by hedge; model continuation only')


def withdraw(obj,first,stop):
    """End an unverified leader inside its own foliage instead of over paving."""
    idx=list(range(first,first+7)); pts=ring(obj,idx); p=center(pts)
    upper=center(ring(obj,range(first+7,first+14)))
    radius=sum((v-p).length for v in pts)/len(pts)
    # Search actual face centres of this particular crown lobe. Its seed in
    # the overhead image is not evidence of a separate tree beneath it.
    leaf=[]
    for poly in obj.data.polygons:
        if poly.material_index==0:continue
        v=poly.vertices[0]
        if first<=v<stop:
            leaf.append(obj.matrix_world@poly.center)
    if not leaf:raise ValueError(f'Missing foliage for {obj.name}/{first}')
    seed=p.lerp(upper,.73)
    candidates=[v for v in leaf if p.z+.08 < v.z < upper.z-.08]
    if not candidates:
        candidates=leaf
    q=min(candidates,key=lambda v:(v-seed).length_squared)
    set_ring(obj,idx,pts,q,min(1,.008/radius))
    return dict(kind='hidden_contact',original_xyz=list(p),finish_xyz=list(q),
                foliage_contact_m=(center(ring(obj,idx))-q).length,
                earlier_cap_diameter=2*radius,remaining_cap_diameter=.016,
                foot_verification='no visible contact; no trunk below the crown')


def apply(roots):
    land=roots['LAND']
    if land.get('시계 화단 줄기 판본')==7:
        return json.loads(land['시계 화단 줄기 측정'])
    # Values of this robust fit are reproduced by contact_qa/resection.py with
    # twelve well-separated lawn-planter/bed reference points. The first three
    # and last two coefficients are the numerator and denominator respectively.
    model=HORIZONTAL_FIT
    soil=next(o for o in land.children_recursive if o.get('부위')==SOIL)
    patches={
        '뒤쪽 층진 큰 수관':{0:(2149,.35)},
        '벽 가까운 넓은 수관':{},
        '앞쪽에 겹쳐 보이는 전정 수관':{2:(2006,.155),3:(1934.5,.17),5:(1878,.14)},
    }
    report=[]
    for suffix,seen in patches.items():
        obj=next(o for o in land.children_recursive if o.get('부위')==TITLE+suffix)
        caps=[p for p in obj.data.polygons if p.material_index==0 and len(p.vertices)==7][::2]
        starts=[min(p.vertices) for p in caps]
        expected=6 if '앞쪽' in suffix else 1
        if len(starts)!=expected:raise ValueError(f'{suffix}: {len(starts)} registered lobes')
        for i,first in enumerate(starts):
            if i in seen:
                item=register_axis(obj,first,soil,*seen[i],model)
            else:
                item=withdraw(obj,first,starts[i+1] if i+1<len(starts) else len(obj.data.vertices))
            item.update(label=suffix,patch=i+1)
            report.append(item)
        obj.data.update()
        obj['미확인']=UNCERTAIN
        obj['근거 사진·영상']=PHOTO+' · '+VIDEO+' · '+OFFICIAL+' · '+AIR
        obj['접지 범위']='4호관 앞 사진 9·12의 식재 윤곽과 노출된 가지. 가려진 나무 수와 실제 땅속 위치 미확인.'
    if any(abs(i['gap_after_m']+.065)>.002 for i in report if i['kind']=='visible_stem'):
        raise AssertionError('Clock-bed contact changed under parent transform.')
    land['시계 화단 줄기 판본']=7
    land['시계 화단 줄기 측정']=json.dumps(report,ensure_ascii=False)
    return report

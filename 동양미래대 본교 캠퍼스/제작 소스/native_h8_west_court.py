"""West outdoor stairs, landings and the court at the street end of Hall 8.

Movie 12 passes a double door at 63.875 s, then descends facing the CU
forecourt to the street. Photo 68 shows at least 23 uninterrupted nosings.
The intermediate-storey switchback and the surveyed 2F/3F door thresholds
keep their original positions. Dimensions between photographed anchors are
estimates in metres, using the storey heights and existing rail width.
"""
import bpy
from mathutils import Vector

from survey_facade_doors import cut_prism
from photo_h8_upper_porch import apply_h8_upper_porch
from survey_geometry import Space, _materials
from survey_switchback import ANGLE, CONCRETE, FULL, TURN, INNER, LEVELS, ORIGIN, OUTER, WIDTH, flight, rail_edge, slab


def remove_parts(root, matches):
    for obj in list(root.children_recursive):
        if obj.type != 'MESH' or not matches(obj.get('부위', '')):
            continue
        data = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        if data.users == 0:
            bpy.data.meshes.remove(data)


def space(roots, label, height=0, owner='H8'):
    return Space(roots, owner, '8호관 서문 · ' + label, (*ORIGIN, height), ANGLE)


def street_flight(roots):
    # The long first run serves the street. The two shorter flights of the
    # next storey still reverse around their common landing in the 42–52 s pan.
    low, high = LEVELS[:2]
    riser = (high - low) / 26
    going = .31
    upper_steps, lower_steps = 2, 24
    upper_foot = FULL - upper_steps * going
    split = upper_foot - .98
    foot = split - lower_steps * going
    lane0, lane1 = OUTER - WIDTH/2, OUTER + WIDTH/2
    lower = space(roots, '1층 마당에서 오르는 실외계단', low)
    flight(lower, '거리 쪽 긴 구간', foot, split, OUTER, lower_steps*riser, lower_steps)
    lower.finish()
    landing = space(roots, '2층 문 앞 직선 계단참', high - upper_steps*riser)
    slab(landing, '문 앞쪽 짧은 수평참', split, upper_foot, lane0, lane1, 0)
    for v in (lane0+.025, lane1-.025):
        rail_edge(landing, '수평참 바깥쪽' if v < OUTER else '수평참 안쪽',
                  (split,v,0), (upper_foot,v,0))
    flight(landing, '문턱 아래 마지막 구간', upper_foot, FULL-.025, OUTER,
           upper_steps*riser, upper_steps)
    landing.finish()

    court = space(roots, '거리 쪽 계단 하부 포장', low)
    # The aerial terrain before the previous 1F landing lies on top of the
    # foot of the observed street flight. Remove only the replaced paving.
    origin=Vector(court.origin)
    axes=(Vector((court.cs,court.sn,0)),Vector((-court.sn,court.cs,0)),Vector((0,0,1)))
    xmin = -14.60
    for obj in list(roots['LAND'].children_recursive):
        if obj.type=='MESH' and obj.get('부위')=='지면 · 건물 사이 외부 마당과 보행 공간':
            cut_prism(obj, origin, axes, ((xmin,-8.448),(-4.48,1.65),(-.24,2.60)),
                      preserve_paving=False)
    # The paved forecourt joins the older street at its 0.32 m higher datum.
    for a,b,za,zb in ((xmin,foot, .32,0), (foot,-8.448,0,0)):
        court.face('서문 앞 보도와 연결된 경사 포장', [(a,-4.49,za),(b,-4.49,zb),
                   (b,1.65,zb),(a,1.65,za)], 'paving', 'walk_surface',
                   uv=[(a/1.0,-4.49),(b/1.0,-4.49),(b/1.0,1.65),(a/1.0,1.65)])
    court.finish()


def balconies(roots):
    # The façade in 68 reaches the solid wall below both balconies. Glazed
    # upper doors open onto these decks on the building side of the stairs.
    front, back = -3.34, 2.93
    side, facade = -.025, 4.62
    xmid, vmid = (front+back)/2, (side+facade)/2
    low = LEVELS[0]
    base=space(roots, '마당의 발코니 하부', low)
    base.box('화단 뒤 콘크리트 막벽',front+.12,vmid,0,.22,facade-side,
             LEVELS[1]-low-.14,CONCRETE,'walk_fence_line')
    base.box('계단 쪽 낮은 옆벽',xmid,side+.08,0,back-front,.16,
             LEVELS[1]-low-.14,CONCRETE,'walk_fence_line')
    # The raised planting strip, visible along the stair in 68, leaves the
    # walking band open between the street paving and the shop colonnade.
    bed0, bed1, v0, v1 = -9.72, front, -.72, .78
    base.box('화단 토양',(bed0+bed1)/2,(v0+v1)/2,0,bed1-bed0,v1-v0,.25,
             'earth','walk_planting')
    for v in (v0,v1):
        base.box('화단 경계석',(bed0+bed1)/2,v,.02,bed1-bed0,.10,.29,CONCRETE)
    base.box('화단 끝 경계석',bed0,(v0+v1)/2,.02,.10,v1-v0,.29,CONCRETE)
    base.finish()
    for k in (1,2):
        level=space(roots,f'{k+1}층 서문 발코니',LEVELS[k])
        # The retained floor landing already occupies the centre of this
        # footprint up to v=1.55. Join its edges without coplanar upper skins.
        for a,b,v0,v1 in ((front,FULL-.025,side,facade),
                          (FULL-.025,1.65,1.55,facade),(1.65,back,side,facade)):
            slab(level,'실외 층참과 연속되는 발코니',a,b,v0,v1,0,CONCRETE)
        level.box('밝은 콘크리트 앞 보',front+.11,vmid,-.30,.22,facade-side,.20,CONCRETE)
        rail_edge(level,'마당 정면 난간',(front+.045,side+.06,0),(front+.045,facade-.08,0))
        rail_edge(level,'계단 쪽 난간',(front+.045,side+.06,0),(FULL-.04,side+.06,0))
        level.finish()


def join_field_canopy(roots):
    # Photo 68 shows a short square support below the third-floor balcony
    # and a much taller round column up to the field pavilion roof. Film 12
    # at 15–24 s shows a clear upper walk below this roof.
    hall=roots['H8']
    remove_parts(hall,lambda n:n.startswith('8호관 서문 · 서문 상단 깊은 처마 ·') or
                 (n.startswith('8호관 서문 · ') and n.endswith(' · 윗층 판을 받치는 사각 기둥')))
    roof=next(o for o in hall.children_recursive if o.get('부위')=='운동장 위 금속 차양')
    s=space(roots,'서문 발코니 금속 차양')
    vertices=[roof.matrix_world @ v.co for v in roof.data.vertices]
    bottom=min(v.z for v in vertices)
    top=max(v.z for v in vertices)
    local=[]
    for p in vertices:
        if abs(p.z-bottom)<.001:
            x,y=p.x-ORIGIN[0],p.y-ORIGIN[1]
            local.append((x*s.cs+y*s.sn,-x*s.sn+y*s.cs))
    # Use the actual skewed edge of the retained roof. Matching this edge
    # excludes the 3.5 m overlap produced by moving the old slab straight up.
    a,b=sorted(sorted(set(local))[:2],key=lambda p:p[1])
    def join_u(v):
        return a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1])
    normal_matrix=roof.matrix_world.to_3x3().inverted_safe().transposed()
    for face in roof.data.polygons:
        nz=(normal_matrix @ face.normal).normalized().z
        kind='top' if nz>.7 else 'soffit' if nz<-.7 else 'fascia'
        _materials['west_canopy_'+kind]=roof.data.materials[face.material_index]
    v0,v1=-.26,4.855
    front=-3.765
    footprint=[(front,v0),(join_u(v0),v0),(join_u(v1),v1),(front,v1)]
    s.face('서문 차양 상판',[(u,v,top) for u,v in footprint],'west_canopy_top')
    s.face('서문 차양 금속 천장',[(u,v,bottom) for u,v in reversed(footprint)],'west_canopy_soffit')
    # The fourth edge is shared with the existing pavilion. Leave that
    # internal join open so adjacent faces cannot flicker when viewed below.
    for i,j in ((0,1),(2,3),(3,0)):
        u,v=footprint[i]
        x,y=footprint[j]
        s.face('서문 차양 금속 테두리',[(u,v,bottom),(x,y,bottom),(x,y,top),(u,v,top)],
               'west_canopy_fascia')
    u,v=-3.02,2.32
    s.box('하부 발코니 사각 기둥',u,v,LEVELS[1],.30,.30,LEVELS[2]-.16-LEVELS[1],
          CONCRETE,'walk_fixture')
    s.rod('3층 발코니에서 차양까지의 원형 기둥',(u,v,LEVELS[2]),(u,v,bottom),
          .135,'west_canopy_fascia','walk_fixture',sides=20)
    s.finish()
    # The ground-floor camera sees right past the airy return. Guard the
    # actual cut-out on the upper landing, leaving the street stair mouth free.
    rail=space(roots,'운동장층 서문 층참의 난간',LEVELS[-1])
    rail_edge(rail,'발코니 위쪽 층참 끝', (FULL-.025,1.55,0),(1.65,1.55,0))
    rail_edge(rail,'층참에서 보도로 꺾이는 끝',(1.65,1.55,0),(1.65,.18,0))
    rail_edge(rail,'윗보도 안쪽 단차',(1.65,.18,0),(3.95,.18,0))
    rail.finish()


def service_wall(roots):
    # At the top of the run the coping descends toward the west street beyond
    # the landing. The original wall stopped 3 m before the foot of the stair.
    s=space(roots,'외부계단 서측 옹벽',.05,'LAND')
    v=-4.51
    for a,b,top in ((-14.6,-10.1,2.28),(-10.1,-6.9,3.35),(-6.9,-3.0,5.08),
                    (-3.0,1.6,7.00),(1.6,6.4,8.48),(6.4,10.5,8.06),(10.5,16.0,7.76)):
        s.box('석벽의 두겁',(a+b)/2,v,top,b-a,.28,.095,'outdoor_stripstone')
        for y in (v-.13,v+.13):
            s.face('계단과 평행한 석벽',[(a,y,-.75),(b,y,-.75),(b,y,top),(a,y,top)],
                   'alley_wall',uv=[(a/1.6,-.5),(b/1.6,-.5),(b/1.6,top/1.6),(a/1.6,top/1.6)])
        s.box(f'단차 {a:g}m 옹벽 몸체',(a+b)/2,v,-.75,b-a,.25,top+.75,
              CONCRETE,'walk_fence_line')
    s.finish()


def brick_front(roots):
    # The four window bands in 61, 62 and 68 continue beside the long street
    # flight. Follow the existing bay spacing and register the adjoining seam.
    from survey_fieldside_repairs import brick_facade
    s=space(roots,'거리 계단 건너 벽돌 외벽',.05,'LAND')
    brick_facade(s,-15.84,-7.8,6,(-13.94,))
    s.finish()


def finish_stair_enclosure(roots):
    from survey_thresholds import upper8_envelope
    from survey_switchback import upper_walk_paving
    hall=roots['H8']
    if hall.get('west_stair_envelope_revision') == 3:
        return
    for mat in bpy.data.materials:
        if mat.name.startswith('현장사진 · '):
            _materials.setdefault(mat.name.removeprefix('현장사진 · '),mat)
    for floor in (2,3):
        title=f'8호관 {floor}층 출입문'
        parts={'출입문 옆 노출콘크리트','문 위 콘크리트 인방','출입동 외벽 돌림면','출입동 후면 마감','출입동 상부 마감'}
        remove_parts(hall,lambda name: name.startswith(title+' · ') and name.split(' · ')[-1] in parts)
        threshold=Space(roots,'H8',title,(*ORIGIN,LEVELS[floor-1]),ANGLE,f'inside8f{floor}')
        upper8_envelope(threshold,LEVELS[floor]-LEVELS[floor-1],floor==3)
        threshold.finish()
    # Photo 63: the inner flight descends along a solid side wall. Its rail
    # on the opposite side and the route from the landing to the door stay open.
    title='8호관 서문 · 3층 안쪽 계단 옆벽 · '
    remove_parts(hall,lambda name: name.startswith(title))
    wall=space(roots,'3층 안쪽 계단 옆벽',LEVELS[2])
    near=INNER+WIDTH/2
    far=near+.14
    rise=(LEVELS[3]-LEVELS[2])/2
    edge=[(FULL,-.20),(TURN,rise-.20),(TURN,min(rise+2.58,2*rise-.16)),(FULL,2.58)]
    label='경사판부터 이어지는 콘크리트 옆벽'
    for v,column in ((near,list(reversed(edge))),(far,edge)):
        wall.face(label,[(u,v,h) for u,h in column],'concrete','walk_fence_line')
    for (u,z),(x,h) in zip(edge,edge[1:]+edge[:1]):
        wall.face(label,[(u,far,z),(u,near,z),(x,near,h),(x,far,h)],'concrete','walk_fence_line')
    # Tie the inner cheek and the existing lamp wall into the two fixed
    # door wings. The glazed centre and the approach across the landing stay clear.
    for u,v0,h in ((-1.59,far,2.82),(1.77,.175,2.45)):
        wall.box('층참에서 출입동으로 이어지는 벽',u,(v0+1.455)/2,-.04,
                 .16,1.455-v0,h+.04,'concrete','walk_fence_line')
    wall.finish()
    title='8호관 서문 운동장 옆 윗보도'
    remove_parts(hall,lambda name: name==title+' · 운동장과 계단 상부 사이 보도')
    top=Space(roots,'H8',title,(*ORIGIN,LEVELS[3]),ANGLE)
    upper_walk_paving(top)
    top.finish()
    hall['west_stair_envelope_revision']=3


def apply_h8_west_court(roots):
    hall=roots['H8']
    if hall.get('west_court_joined_roof'):
        finish_stair_enclosure(roots)
        return apply_h8_upper_porch(roots)
    for mat in bpy.data.materials:
        if mat.name.startswith('현장사진 · '):
            _materials.setdefault(mat.name.removeprefix('현장사진 · '),mat)
    if not hall.get('west_court_street_geometry'):
        remove_parts(hall,lambda n:n.startswith('8호관 서문 1층 위 ') or
                     n.startswith('8호관 계단 아래 열린 외부 마당 · 마당 '))
        remove_parts(roots['LAND'],lambda n:n.startswith('8호관 바깥 계단 옆 경계 석벽 · '))
        street_flight(roots)
        balconies(roots)
        service_wall(roots)
        brick_front(roots)
        hall['west_court_street_geometry']=True
    join_field_canopy(roots)
    hall['west_court_joined_roof']=True
    finish_stair_enclosure(roots)
    apply_h8_upper_porch(roots)
    return 1

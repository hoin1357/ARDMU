"""Hall 8 street to sports-field stairs. Each floor has two opposing flights."""
import math

import bpy

from survey_geometry import Space


ORIGIN = (-99.85, 31.10)
ANGLE = -13
LEVELS = (-.75, 3.39, 7.87, 12.35)
FULL, TURN = -1.05, -5.35
INNER, OUTER = -.94, -2.75
WIDTH, LAND = 1.80, 1.70
STONE = "outdoor_stairtread"
CONCRETE = "outdoor_stairconcrete"
RAIL = "outdoor_rail8"


def retire_old_flight(hall):
    # These are the specific photographic-proxy components superseded by the
    # return stairs. Retain the shop front, structural facade and upper entrance.
    old_parts = {
        "외부 계단 돌 디딤", "외부 계단 앞코", "외부 계단 중간참", "계단과 이어지는 외부 참",
        "돌계단 경사 손스침", "돌계단 난간 기둥", "중간참 손스침", "중간참 끝 기둥",
        "외부 참 난간", "외부 참 세로살", "2층 돌출 발코니 바닥", "2층 발코니 앞턱",
        "중간참과 발코니 사이 기둥", "2층 발코니 돌아가는 난간", "2층 발코니 보이는 난간살",
    }
    for obj in list(hall.children_recursive):
        if obj.type == "MESH" and obj.get("부위", "").removeprefix("서문 ") in old_parts:
            mesh = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            if mesh.users == 0:
                bpy.data.meshes.remove(mesh)


def slab(s, label, x0, x1, v0, v1, h, finish=STONE):
    s.box(label, (x0+x1)/2, (v0+v1)/2, h-.16, x1-x0, v1-v0, .16, finish, "walk_step")


def rail(s, label, a, b, gap=.115):
    x0,y0,z0 = a
    x1,y1,z1 = b
    length = math.hypot(x1-x0,y1-y0)
    divs = max(1, round(length/1.35))
    slats = max(1, round(length/gap))
    def point(t, h):
        return (x0+t*(x1-x0), y0+t*(y1-y0), z0+t*(z1-z0)+h)
    for i in range(divs+1):
        t = i/divs
        s.rod(label+" 원형 기둥",point(t,0),point(t,1.02),.042,RAIL)
    for i in range(1,slats):
        x,y,z=point(i/slats,0)
        s.box(label+" 세로살",x,y,z+.12,.022,.028,.86,RAIL)
    for h,r in ((.12,.023),(.98,.034)):
        s.rod(label+" 손스침",point(0,h),point(1,h),r,RAIL)


def rail_edge(s, label, a, b):
    """Straight horizontal kerb under the pickets is the real collision edge."""
    x0,y0,z = a
    x1,y1,_ = b
    # Split the continuous edging by straight side; a hull across the whole
    # landing would close the turn or the doorway.
    s.box(label+" 난간 받침",(x0+x1)/2,(y0+y1)/2,z-.012,
          max(.052,abs(x1-x0)),max(.052,abs(y1-y0)),.096,CONCRETE,"walk_fence_line")
    rail(s,label,a,b)


def flight(s, label, x0, x1, lane, rise, count):
    # Separate mesh groups per half-flight keep the space below the next
    # floor open in the height-aware walker.
    run = (x1-x0)/count
    for j in range(count):
        x = x0+(j+.5)*run
        h = (j+1)*rise/count
        s.box("돌계단 디딤판",x,lane,h-.18,abs(run),WIDTH,.18,STONE,"walk_step")
        edge = x0+j*run+.022*(1 if run>0 else -1)
        s.box("디딤판 앞코",edge,lane,h,.044,WIDTH-.012,.004,STONE)
        if j in (0,count-1):
            s.box("노란 미끄럼 방지 띠",edge,lane,h+.004,.049,WIDTH-.06,.003,"yellow")
    # In photo 63 the inner return follows a concrete wall. The remaining
    # sides show the silver-painted vertical pickets in photos 61, 62 and 67.
    for side in (-1,1):
        y = lane+side*(WIDTH/2-.025)
        if lane==INNER and side==1:
            continue
        edge_label=label+(" 왼쪽" if side<0 else " 오른쪽")
        rail(s,edge_label,(x0,y,0),(x1,y,rise))
        for j in range(count):
            x = x0+(j+.5)*run
            h = (j+1)*rise/count
            s.box(edge_label+" 측면 턱",x,y,h-.018,abs(run),.045,.11,CONCRETE,"walk_fence_line")
    # The exposed soffit in photo 64 is continuous sloping concrete. Thin
    # treads rather than full-height prisms give the flight underneath headroom.
    y0,y1=lane-WIDTH/2,lane+WIDTH/2
    for y in (y0,y1):
        s.face("계단 옆 콘크리트 경사판",[(x0,y,-.2),(x1,y,rise-.2),(x1,y,rise-.04),(x0,y,-.04)],CONCRETE)
    s.face("계단 밑 경사 콘크리트",[(x0,y0,-.2),(x0,y1,-.2),(x1,y1,rise-.2),(x1,y0,rise-.2)],CONCRETE)


def clear_lower_yard(roots):
    """Remove the older sloping yard only beneath the two level street slabs."""
    from mathutils import Vector
    from survey_facade_doors import cut_prism
    cs,sn=math.cos(math.radians(ANGLE)),math.sin(math.radians(ANGLE))
    center=Vector((*ORIGIN,LEVELS[0]))
    axes=(Vector((cs,sn,0)),Vector((-sn,cs,0)),Vector((0,0,1)))
    touched=0
    for obj in roots["LAND"].children_recursive:
        if obj.type=="MESH" and obj.get("부위")=="지면 · 건물 사이 외부 마당과 보행 공간":
            for u,v in (((-8.449,1.649),(-4.859,.064)),((-7.799,1.649),(.031,2.339))):
                touched+=cut_prism(obj,center,axes,(u,v,(-.23,2.6)),preserve_paving=False)
    return touched


def finish_landing_edges(roots):
    """Photos 61, 62 and 64 look out over open rails; 63 faces a lit return."""
    v0=OUTER-WIDTH/2
    v1=INNER+WIDTH/2
    for i,(bottom,top) in enumerate(zip(LEVELS,LEVELS[1:]),1):
        turn=Space(roots,"H8",f"8호관 서문 {i}층 위 180도 회전 중간참",(*ORIGIN,(bottom+top)/2),ANGLE)
        rail_edge(turn,"바깥길을 향한 가로 난간",(TURN-LAND,v0,0),(TURN-LAND,v1,0))
        turn.finish()
    wall=Space(roots,"H8","8호관 서문 3층 출입문 쪽 층참",(*ORIGIN,LEVELS[2]),ANGLE)
    rail_edge(wall,"층참 막단",(1.65,v0,0),(1.65,INNER-WIDTH/2,0))
    # On the descending inner run the lit face is straight ahead and its short
    # left return is beyond the side entrance. Keep the door's approach clear.
    wall.box("안쪽 계단 정면 콘크리트 벽",1.77,-.87,-.16,.19,2.0,2.61,CONCRETE,"walk_fence_line")
    wall.box("안쪽 계단 왼쪽 콘크리트 벽",1.38,.11,-.16,.94,.13,2.61,CONCRETE,"walk_fence_line")
    wall.box("계단 정면 직사각 벽등",1.655,-1.29,1.20,.07,.43,.16,"chalk")
    wall.finish()


def clear_street_court(roots):
    """Expose the small open court photographed below the west terrace in 68."""
    from mathutils import Vector
    from survey_facade_doors import cut_prism
    s=Space(roots,"H8","8호관 계단 아래 열린 외부 마당",(*ORIGIN,LEVELS[0]),ANGLE)
    axes=(Vector((s.cs,s.sn,0)),Vector((-s.sn,s.cs,0)),Vector((0,0,1)))
    old_sections={"정면 돌계단 아래 · 운동장 연결 바닥","옥상 운동장 · 지면과 만나는 절단면"}
    for ob in roots["H8"].children_recursive:
        if ob.type=="MESH" and ob.get("부위") in old_sections:
            # Survey sections above still carry the actual sports-field pavement.
            # Remove only their unobserved DEM undersides facing the street.
            cut_prism(ob,Vector(s.origin),axes,((-8.5,16),(-4.86,5.6),(-.15,12.65)),preserve_paving=False)
    # At the end of the court the photograph shows a straight low facing, two
    # offset upper slabs and a square post; their hidden interior stays closed.
    s.box("계단 옆 마당 끝벽",2.90,2.23,-.06,.27,4.76,3.98,"chalk","walk_fence_line")
    for elevation in (LEVELS[1],LEVELS[2],LEVELS[3]):
        z=elevation-LEVELS[0]
        s.box("마당 쪽 발코니 수평 턱",2.40,2.23,z-.23,1.28,4.80,.24,CONCRETE)
    for v in (.26,4.38):
        s.box("마당 발코니 기둥",2.13,v,3.90,.22,.24,8.92,CONCRETE,"walk_fixture")
    s.finish()


def upper_walk_paving(top):
    # The landing ends at u=1.65. The previous first 5 cm overlapped it.
    slab(top,"운동장과 계단 상부 사이 보도",1.65,18.65,-1.88,.18,0,"paving")


def apply(roots):
    retire_old_flight(roots["H8"])
    clear_lower_yard(roots)
    clear_street_court(roots)
    v0,v1=OUTER-WIDTH/2,INNER+WIDTH/2
    def space(label,height):
        return Space(roots,"H8","8호관 서문 "+label,(*ORIGIN,height),ANGLE)
    for floor,height in enumerate(LEVELS,1):
        s=space(f"{floor}층 출입문 쪽 층참",height)
        slab(s,"돌 층참",FULL-.025,1.65,v0,1.55,0)
        if floor>1:
            rail_edge(s,"바깥 모서리",(FULL,v0,0),(1.65,v0,0))
        if floor==2:
            rail_edge(s,"층참 막단",(1.65,v0,0),(1.65,.25,0))
        if floor<4:
            # The post under the landing slab in #64 is on the building side,
            # between the stair and the door, clear of both points of travel.
            h=LEVELS[floor]-height
            s.box("윗층 계단참 받치는 사각 기둥",1.45,.48,.03,.29,.31,h-.19,CONCRETE,"walk_fixture")
        s.finish()
    for i,(bottom,top) in enumerate(zip(LEVELS,LEVELS[1:]),1):
        rise=(top-bottom)/2
        count=13 if i==1 else 14
        first=space(f"{i}층 위 안쪽 반층",bottom)
        flight(first,"안쪽 반층",FULL,TURN,INNER,rise,count)
        first.finish()
        turn=space(f"{i}층 위 180도 회전 중간참",bottom+rise)
        slab(turn,"중간참",TURN-LAND,TURN+.025,v0,v1,0)
        rail_edge(turn,"중간참 바깥 난간",(TURN-LAND,v0,0),(TURN,v0,0))
        turn.finish()
        second=space(f"{i}층 위 바깥 반층",bottom+rise)
        flight(second,"바깥 반층",TURN,FULL,OUTER,rise,count)
        second.finish()

    finish_landing_edges(roots)
    lower=space("1층 서문에서 계단까지 보도",LEVELS[0])
    # #68 looks up from grade alongside the outer stair, at local (-5.8,-3.8).
    # The source terrain stops short of this edge of the old external stair.
    # Join the slabs at grade, preserving headroom below the upper flights.
    slab(lower,"계단 아래 1층 바깥 보도",-8.45,1.65,-4.86,.065,-.010,"paving")
    slab(lower,"점포 앞 보도에서 이어지는 길",-7.8,1.65,.03,2.34,0,"paving")
    # Tactile route runs parallel to the storefront with a short branch towards the glass.
    lower.box("보행 유도블록",-3.24,1.57,.003,8.84,.28,.014,"yellow")
    lower.box("유리문 방향 유도블록",-5.67,2.49,.003,.28,2.08,.014,"yellow")
    lower.finish()
    top=space("운동장 옆 윗보도",LEVELS[-1])
    # Join the field-side sidewalk behind the pavilion at its original datum.
    upper_walk_paving(top)
    rail_edge(top,"운동장층 보도 외측",(1.65,-1.88,0),(18.5,-1.88,0))
    top.finish()

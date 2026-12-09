"""Campus-side faces seen from the public lane behind H3/H5.

XY follows the georegistered Kakao camera track and the 2025 S-Map curb.
Z is relative to the actual road DEM, not the raised campus floor. In
particular the north windows of the design lab are below the campus plinth.
"""
from bisect import bisect_right
import math
from pathlib import Path

from campus_dem import ground_z
from survey_geometry import Space, material, image_node


# Center of the public lane in Blender XY. The return at the east end and
# alley branch near −56 are not part of the longitudinal wall.
TRACK = ((-57.7,121.1),(-50.354,119.606),(-40.44,117.29),(-30.526,114.975),
         (-20.613,112.659),(-10.911,110.683),(-1.1,108.55),(8.6,106.94),
         (18.2,106.43),(27.888,106.559),(48.089,107.36),(58.083,107.931),
         (68.203,109.053))
STATIONS = tuple(p[0] for p in TRACK)
DIR = Path(__file__).with_name("survey_outdoor_assets")


def lane(x):
    i = max(0, min(bisect_right(STATIONS,x)-1,len(TRACK)-2))
    a,b=TRACK[i:i+2]
    return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])


def grade(x):
    return ground_z(x,lane(x))


def finishes():
    for key,repeat,colour,roughness in (
        ("roadedge-lichen",True,None,.91),("roadedge-strata",True,None,.84),
        ("roadedge-redbrick",True,None,.85),("roadedge-lab",False,None,.34),
        ("roadedge-cement",True,None,.82),("roadedge-lab-sign",False,None,.74),
        ("roadedge-east-paving",True,None,.87),
        ("roadedge-blade",False,(.104,.059,.083),.56),
        ("roadedge-sill",False,(.23,.22,.192),.78),
        ("roadedge-perforated",False,(.46,.49,.50),.65)):
        m=material(key)
        bs=m.node_tree.nodes.get("Principled BSDF")
        bs.inputs["Roughness"].default_value=roughness
        if colour is not None:
            bs.inputs["Base Color"].default_value=(*colour,1)
            continue
        tex=image_node(m,DIR/(key+".jpg"))
        tex.extension="REPEAT" if repeat else "EXTEND"
        m.node_tree.links.new(tex.outputs["Color"],bs.inputs["Base Color"])


def ribbon(s,label,xa,xb,setback,low,high,finish,scale=(1.3,1.0),step=1.0):
    """Outward (+Y) face. Sample the road grade at the same chainage."""
    count=max(1,math.ceil((xb-xa)/step))
    for j in range(count):
        a,b=xa+(xb-xa)*j/count,xa+(xb-xa)*(j+1)/count
        p=[(a,lane(a)-setback,low(a)),(a,lane(a)-setback,high(a)),
           (b,lane(b)-setback,high(b)),(b,lane(b)-setback,low(b))]
        uv=[((x-xa)/scale[0],z/scale[1]) for x,y,z in p]
        s.face(label,p,finish,uv=uv)


def topstrip(s,label,xa,xb,outer,inner,z,mat,step=1.0):
    count=max(1,math.ceil((xb-xa)/step))
    for j in range(count):
        a,b=xa+(xb-xa)*j/count,xa+(xb-xa)*(j+1)/count
        s.face(label,[(a,lane(a)-inner,z(a)),(b,lane(b)-inner,z(b)),
                      (b,lane(b)-outer,z(b)),(a,lane(a)-outer,z(a))],mat)


def h3(s):
    # The fieldstone finishes at the brick wing beside the gate in 0950.
    a,b=12.7,57.4
    setback=1.66
    top=lambda x:grade(x)+1.78
    ribbon(s,"골목의 자연석 축대",a,b,setback,lambda x:grade(x)-.32,top,"roadedge-lichen",(1.32,1.0))
    topstrip(s,"축대 윗면",a,b,setback,setback+.31,top,"roadedge-lichen")
    for t in (.25,1.14):
        ribbon(s,"울타리 뒤 수평 각관",a,b,setback+.14,lambda x:top(x)+t,
               lambda x:top(x)+t+.043,"roadedge-blade")
    # Individually profiled, folded steel blades: the street photograph shows
    # open slots with vegetation visible behind, rather than an opaque fence.
    for j in range(math.ceil((b-a)/.182)):
        x=a+j*.182
        y=lane(x)-setback
        h=top(x)
        s.box("자줏빛 세로 루버 앞날",x,y,h-.01,.057,.15,1.54,"roadedge-blade")
        s.box("루버 절곡부",x+.031,y-.061,h-.005,.043,.032,1.53,"roadedge-blade")
    ribbon(s,"문 옆 벽돌 축대",b,65.2,setback,lambda x:grade(x)-.20,
           lambda x:grade(x)+2.30,"roadedge-redbrick",(1.02,.48))
    topstrip(s,"벽돌 담장 윗면",b,65.2,setback,setback+.26,lambda x:grade(x)+2.31,"roadedge-sill")
    # Leave the gate opening at the east end clear.


def h5(s):
    # Street-side boundary in front of the northwest red brick wing.
    a,b=-57.25,-42.25
    edge=1.9
    stone=lambda x:grade(x)+.78
    ribbon(s,"아래 돌축대",a,b,edge,lambda x:grade(x)-.25,stone,"roadedge-lichen")
    ribbon(s,"북서 골목 벽돌담",a,b,edge+.12,stone,lambda x:grade(x)+2.14,"roadedge-redbrick",(1.12,.50))
    topstrip(s,"담장 벽돌 윗돌",a,b,edge+.10,edge+.34,lambda x:grade(x)+2.15,"roadedge-redbrick")
    for j in range(6):
        x=a+.28+j*2.58
        s.box("벽돌 담장 기둥",x,lane(x)-edge-.06,stone(x),.24,.20,1.37,"roadedge-redbrick")

    # Beneath the light-grey wing the lane falls away from campus level.
    # Bay break positions were matched to fixed columns, not camera positions.
    a,b=-41.95,-17.0
    front=2.21
    floor=lambda x:grade(x)+.33
    head=lambda x:min(12.78,floor(x)+2.62)
    ribbon(s,"골목쪽 낮은 석재 기단",a,b,1.60,lambda x:grade(x)-.24,floor,"roadedge-sill")
    topstrip(s,"채광창 앞 기단",a,b,1.60,front+.08,floor,"roadedge-sill")
    ribbon(s,"지하층 채광 외벽",a,b,front,floor,lambda x:13.10,"roadedge-cement",(1.16,1.48))
    for left,right in ((-40.9,-37.6),(-36.6,-33.2),(-32.3,-28.8),(-27.8,-24.4),(-23.3,-19.5)):
        zl,zr=floor(left)+.12,floor(right)+.12
        top=min(head(left),head(right))
        ya,yb=lane(left)-front+.035,lane(right)-front+.035
        s.face("거리뷰에 보이는 하부 유리",[(left,ya,zl),(left,ya,top),(right,yb,top),(right,yb,zr)],
               "roadedge-lab",uv=[(0,0),(0,1),(1,1),(1,0)])
        for t in (0,.50,1):
            x=left+t*(right-left)
            s.box("하부 검은 창틀",x,lane(x)-front+.06,floor(x)+.07,
                  .055,.075,top-floor(x)-.03,"steel")
        ribbon(s,"하부 유리 상부틀",left,right,front-.07,lambda x:top-.055,lambda x:top+.015,"steel",step=5)
        ribbon(s,"창 앞의 짧은 금속 차양",left-.12,right+.12,front-.16,
               lambda x:top+.11,lambda x:top+.17,"steel",step=5)
    left,right=-22.48,-20.38
    low=head(right)+.21
    s.face("스마트 융합 디자인 공예 연구실 표지",
           [(left,lane(left)-front+.045,low),(left,lane(left)-front+.045,low+.86),
            (right,lane(right)-front+.045,low+.86),(right,lane(right)-front+.045,low)],
           "roadedge-lab-sign",uv=[(1,0),(1,1),(0,1),(0,0)])
    # 0992 shows a stacked horizontal stone wall below a pale perforated
    # metal face. Match the two separate observed materials along the turn.
    a,b=-16.9,1.05
    top=lambda x:grade(x)+2.30
    ribbon(s,"회색 가로 석재 마감",a,b,1.75,lambda x:grade(x)-.23,top,"roadedge-strata",(2.35,.98))
    ribbon(s,"석재벽 상단 금속 마감",a,b,1.82,top,lambda x:grade(x)+4.55,"roadedge-perforated")
    for j in range(15):
        x=a+j*1.27
        s.box("금속판 세로 이음",x,lane(x)-1.8,top(x),.023,.04,2.24,"base")


def h2(s,land):
    # Camera 1213083832 looks at the grey barred gate between brick piers.
    # The storey above the little court is already part of the original H2.
    from survey_roadviews import NORTH_TURN, east_grade, lerp, pavement_height
    def point(y,inset,h=0):
        for (a,b),(c,d) in zip(NORTH_TURN,NORTH_TURN[1:]):
            if a[0]<100 or not c[1]<=y<=a[1]:continue
            t=(y-a[1])/(c[1]-a[1]);lo,hi=lerp(a,c,t),lerp(b,d,t)
            mid=lerp(lo,hi,.5);x=lo[0]-inset
            edge=pavement_height(*lo,mid,east_grade)
            return x,y,edge+.115+h
        raise ValueError(f"Outside east frontage at {y}")

    lo,hi=86.,104.9
    # The previous DEM interpolated the raised courtyard all the way onto the
    # pavement. Cut only the observed footway and the apron visible behind the
    # grille; keep the rest of the building block and its ground untouched.
    if not land.get("roadview_h2_pavement_cut"):
        from campus_rear_gate import trim_ground
        ys=(lo,90.2,100.7,hi)
        path=[point(y,0)[:2] for y in ys]+[point(y,3.18)[:2] for y in reversed(ys)]
        apron=[point(y,i)[:2] for y,i in ((95.54,3.18),(99.81,3.18),(99.81,6.05),(95.54,6.05))]
        trim_ground(land,[path,apron])
        land["roadview_h2_pavement_cut"]=True
    for j in range(26):
        a,b=lo+(hi-lo)*j/26,lo+(hi-lo)*(j+1)/26
        for start,end,name,mat,z in (
                (-.10,.10,"골목 보도 연석","chalk",0),
                (.10,3.18,"적색 인터로킹 보도","roadedge-east-paving",0),
                (1.23,1.54,"황색 유도블록","yellow",.012)):
            quad=[point(a,start,z),point(b,start,z),point(b,end,z),point(a,end,z)]
            uv=[(u/1.33,v/.78) for u,v,h in quad]
            s.face(name,quad,mat,"walk_surface" if z==0 else None,uv)
        for i in range(4):
            u=1.248+i*.079
            quad=[point(a,u,.016),point(b,u,.016),point(b,u+.018,.016),point(a,u+.018,.016)]
            s.face("유도블록 길이방향 돌기",quad,"basket_paving")
        s.face("연석 단면",[point(a,-.10,-.12),point(b,-.10,-.12),point(b,-.10),point(a,-.10)],"chalk")
    def section(label,a,b,z0,z1,depth,mat,period=(1,.55)):
        quad=[point(a,depth,z0),point(b,depth,z0),point(b,depth,z1),point(a,depth,z1)]
        s.face(label,quad,mat,uv=[(y/period[0],h/period[1]) for x,y,h in quad])
    section("차량문 남쪽 적벽돌 담",92.2,95.4,-.02,1.10,3.13,"roadedge-redbrick")
    section("차량문 북쪽 밝은 담",100.1,104.9,-.02,1.40,3.13,"roadedge-cement")
    section("상부 짙은 가림판",100.1,104.9,1.40,2.12,3.21,"black")
    for y in (95.27,100.04):
        x,yy,z=point(y,3.10)
        s.box("차량 경계 벽돌 문주",x,yy,z,.36,.42,1.75,"roadedge-redbrick")
        s.box("기둥 윗돌",x,yy,z+1.75,.40,.46,.065,"roadedge-sill")
    a,b=95.54,99.81
    for j in range(7):
        y0,y1=a+(b-a)*j/7,a+(b-a)*(j+1)/7
        near0,near1=point(y0,3.18),point(y1,3.18)
        p0,p1=point(y0,6.05),point(y1,6.05)
        far0=(*p0[:2],ground_z(*p0[:2])+.016)
        far1=(*p1[:2],ground_z(*p1[:2])+.016)
        s.face("격자문 뒤 보이는 마당", [near0,near1,far1,far0],"asphalt","walk_surface")
    for z in (.088,1.24):
        section("회색 대문 가로틀",a,b,z,z+.075,3.20,"metal")
    for j in range(29):
        y=a+(b-a)*j/28
        x,yy,z=point(y,3.19)
        w=.052 if j not in (0,14,28) else .072
        s.box("대문 세로살",x,yy,z+.10,.062,w,1.18,"metal","walk_fixture")
    for y in (96.7,98.68):
        section("철문 안내판",y-.20,y+.20,.57,.79,3.145,"blue")


def apply(roots):
    finishes()
    for owner,title,build in (("H3","3호관 북쪽 골목 외측 축대",h3),
                              ("H5","5호관 북쪽 골목 쪽 하부",h5),
                              ("H2","2호관 동측 보도와 경계",lambda s:h2(s,roots["LAND"]))):
        section=Space(roots,owner,title,(0,0,0))
        build(section)
        section.finish()

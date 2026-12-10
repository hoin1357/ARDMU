"""Architectural details visible in photos 82, 83 and 87, in the survey's local metres."""
import math

from survey_geometry import PALETTE, material


def threshold_frame(s,u):
    """The two white, doorless portals on the east/west sides of the central lobby."""
    for v in (-1.408,1.408):
        s.box("복도 통문 흰 문설주",u,v,.015,.15,.09,2.66,"h4_frame")
    s.box("복도 통문 흰 인방",u,0,2.65,.16,2.89,.16,"h4_frame")
    s.box("통문 위 벽",u,0,2.81,.17,2.96,.50,"white")


def track_ceiling(s,lo,hi):
    s.box("검은 선형 조명 레일",(lo+hi)/2,0,2.995,hi-lo,.073,.066,"black")
    for v in (-1.27,1.21):
        s.box("복도 설비 덕트",(lo+hi)/2,v,3.107,hi-lo,.19,.173,"h4_beam")
    for i in range(math.floor((hi-lo)/2.3)):
        u=lo+.83+i*2.3
        s.box("복도 노출 천장보",u,0,3.058,.148,2.96,.26,"h4_beam")
        # In both directions the heads hang under the continuous track;
        # short sections of the diffuser are brighter than its black carrier.
        base=(u+.36,0,3.0)
        tip=(u+.40,(-1 if i%2 else 1)*.064,2.857)
        s.rod("조명 레일 스포트 본체",base,tip,.047,"black",sides=8)
        end=(tip[0]+.003,tip[1],tip[2]-.009)
        s.rod("스포트 조명 렌즈",tip,end,.039,"light",sides=8)
        if i%2==0:s.box("레일 직선 확산등",u+1.13,0,2.973,.85,.051,.028,"light")


def lockers(s):
    # Looking towards the lift in 87, the left-hand bay is turquoise. Its
    # small locker doors and locks are visible in front of the lift landing.
    s.box("청록색 사물함 몸체",7.25,1.266,.065,3.90,.37,2.37,"h4_locker",block=True)
    s.box("사물함 아래 받침",7.25,1.246,.01,3.94,.38,.073,"h4_locker_edge")
    for i in range(9):
        u=5.47+i*.444
        for j in range(5):
            z=.095+j*.454
            s.box("개별 청록 사물함 문짝",u,1.068,z,.431,.025,.439,"h4_locker")
            s.box("사물함 자물쇠",u-.139,1.045,z+.269,.035,.025,.038,"metal")
    # Radius of the cyan canopy at the lobby-facing corner of the cabinet.
    outline=[(5.18,1.45),(9.24,1.45),(9.24,.92),(5.40,.92)]
    for j in range(1,9):
        a=(j/8)*math.pi*.5
        outline.append((5.40-.22*math.sin(a),1.14-.22*math.cos(a)))
    outline.reverse()  # Counterclockwise upper surface and outward-facing fascia.
    s.face("청록색 굽은 처마 밑",[(x,y,2.535) for x,y in reversed(outline)],
           "h4_locker",uv=tuple(reversed(outline)))
    s.face("청록색 굽은 처마 위",[(x,y,2.684) for x,y in outline],"h4_locker",uv=outline)
    for i,p in enumerate(outline):
        q=outline[(i+1)%len(outline)]
        s.face("청록색 처마 모서리",[(*p,2.535),(*q,2.535),(*q,2.684),(*p,2.684)],"h4_locker")
    floor=[(5.1,1.406),(5.1,.43),(6.01,.77),(9.27,.935),(9.27,1.406)]
    s.face("사물함 앞 청록 바닥",[(u,v,.003) for u,v in floor],"h4_locker_floor",uv=floor)


def hall4_wings(s):
    PALETTE.update({"h4_beam":("53565a",.76),"h4_frame":("d8d8d2",.39),
                    "h4_locker":("5aabba",.47),"h4_locker_edge":("3a727c",.48),
                    "h4_locker_floor":("779c9b",.70),"h4_window":("aac6cd",.31),
                    "h4_marble":("dbd8d0",.24),"h4_seam":("bfbeb7",.60),
                    "h4_vein":("bab6b2",.38),"h4_notice":("e9e7dc",.64)})
    for u in (-4.35,5.06):threshold_frame(s,u)
    track_ceiling(s,-17.8,-4.44)
    track_ceiling(s,5.14,31.95)
    lockers(s)
    # The end of 83 is a daylight window below a blind, not a blank white wall.
    pane=material("h4_window").node_tree.nodes.get("Principled BSDF")
    pane.inputs["Emission Color"].default_value=(.34,.49,.55,1)
    pane.inputs["Emission Strength"].default_value=.35
    s.box("복도 끝 채광창 외틀",-17.873,0,.94,.13,1.49,1.74,"h4_frame")
    s.panel("복도 끝 채광 유리",-17.798,0,1.015,1.32,1.57,(1,0),"h4_window")
    s.box("채광창 가로 살",-17.784,0,1.67,.043,1.35,.049,"metal")
    # V25 00:09.267 and 00:09.501 show one unobstructed upper pane; retain the horizontal transom.
    for j in range(6):
        s.box("복도 창 상단 블라인드",-17.773,0,2.597-j*.043,.048,1.35,.028,"h4_frame")
    # Door returns and shallow piers flank the long wings in 83 and 87.
    for side,us in [(-1,(-7.1,-10.8,-14.6,9.2,14.8,20.5,25.4)),(1,(-16.2,19.3,24.7,29.6))]:
        for u in us:
            s.box("복도 흰 벽 돌출면",u,side*1.407,.10,.28,.13,2.83,"white")
    s.box("복도 화장실 돌출 표찰",-4.96,1.19,2.29,.044,.44,.28,"blue")
    for v in (1.087,1.264):
        s.rod("화장실 표찰 사람 머리",(-4.934,v,2.496),(-4.924,v,2.496),.025,"white",sides=10)
        s.box("화장실 표찰 사람 몸", -4.929,v,2.36,.011,.047,.106,"white")
    # A guide near the opening on the elevator side, including its darker top edge.
    s.box("회색 층별 안내판",-4.303,1.65,1.29,.044,.48,.84,"h4_frame")
    for j in range(8):
        s.box("층별 안내 줄",-4.276,1.65,1.33+j*.083,.01,.42,.014,"h4_seam")


def hall4_lobby_surfaces(s):
    # The polished marble exhibition wall is on the left when looking out of 82.
    for u,near,far in [(4.3,-11.18,-4.54),(4.99,-4.43,-1.66)]:
        length=far-near
        rows,cols=2,math.ceil(length/1.2)
        for j in range(cols):
            v=near+(j+.5)*length/cols
            for i in range(rows):
                z=.09+1.42*i
                s.box("광택 석판 게시 벽",u,v,z,.051,length/cols-.013,1.406,"h4_marble")
                # Subtle grey bifurcations seen in the pale wall, at stone scale.
                y=v-.24+.14*((3*j+i)%4)
                x=u-.028
                s.rod("대리석 옅은 돌결",(x,y-.14,z+.13),(x,y+.087,z+.35),.0026,"h4_vein",sides=3)
                s.rod("대리석 옅은 돌결",(x,y+.087,z+.35),(x,y+.19,z+.59),.0022,"h4_vein",sides=3)
                s.rod("대리석 옅은 돌결",(x,y+.087,z+.35),(x,y+.18,z+.42),.0017,"h4_vein",sides=3)
    for i,(v,w,h,c) in enumerate([(-9.69,.55,.83,"blue"),(-8.77,.59,.83,"aqua"),
                                  (-7.78,.58,.83,"green"),(-6.81,.58,.83,"oak")]):
        u=4.255
        s.box("게시 안내지 얇은 틀",u,v,1.07,.021,w+.025,h+.025,"metal")
        s.box("게시 안내지",u-.016,v,1.081,.009,w,h,"h4_notice")
        s.box("안내지 표제 띠",u-.022,v,1.75,.006,w*.83,.057,c)
        for j in range(5):
            length=w*(.67 if (j+i)%3 else .42)
            s.box("안내지 인쇄 행",u-.022,v+(w*.67-length)/2,1.62-j*.077,.006,length,.012,"h4_seam")
    # Four small legs, transparent side walls and shelf lighting separate the
    # cabinet from the wooden battens behind it, as seen at the right of 82.
    for v in (-7.87,-2.99):
        for u in (-3.08,-2.52):s.box("진열장 받침발",u,v,.01,.038,.041,.09,"steel")
        s.box("진열장 옆 유리",-2.82,v,.315,.64,.012,1.46,"glass")
    s.box("진열장 내부 조명",-2.58,-5.44,1.753,.024,4.91,.018,"light")


def hall4_fern(s,u,v,z):
    """Arching pinnate fronds, silhouetted against the glass entrance in 82."""
    for index in range(19):
        angle=2.40*index
        dx,dy=math.cos(angle),math.sin(angle)
        reach=.22+.24*(index%6)/5
        height=.23+.38*((index+2)%7)/6
        def spine(t):
            return (u+dx*reach*t,v+dy*reach*t,z+height*(1.7*t-.83*t*t))
        material_key="green" if index%4==0 else "leaf"
        for a,b in ((0,.4),(.4,.75),(.75,1)):
            s.rod("로비 양치식물 잎자루",spine(a),spine(b),.005 if not a else .003,"green",sides=4)
        for j in range(7):
            t=.17+j*.112
            x,y,h=spine(t)
            span=.07*math.sin(math.pi*t)+.02
            for side in (-1,1):
                ox=-dy*span*side;oy=dx*span*side
                s.face("로비 양치식물 잎 조각",[(x,y,h),(x+ox*.56+dx*.015,y+oy*.56+dy*.015,h+.007),
                        (x+ox+dx*.03,y+oy+dy*.03,h-.015),(x+ox*.46,y+oy*.46,h-.004)],material_key)

"""The split north stair visible from the Building 4 front lobby in photo 86."""

from survey_geometry import material


def rear_landing(s):
    # The left flight rises ahead of the front door. On the other side of the
    # stair divider the short flight descends to the photographed rear exit.
    left,right=1.45,4.4
    u=(left+right)/2
    for i in range(3):
        v=4+i*.32
        h=-(i+1)*.16
        if h>-.48:
            s.box("후문 하행 디딤판",u,v+.16,-.48,right-left,.32,h+.48,"darkstone")
        s.box("후문 디딤판 앞코",u,v+.035,h,right-left,.043,.009,"base")
        s.treads.append([left,v,right,v+.32,h])
    for x in (1.52,4.31):
        s.rod("후문 하행 손스침",(x,3.75,.91),(x,5.12,.40),.027,"metal")
        s.rod("후문 통로 손스침",(x,5.12,.40),(x,9.79,.40),.027,"metal")
        for y in (5.17,7.3,9.72):
            s.rod("후문 손스침 세로대",(x,y,-.48),(x,y,.40),.019,"steel")

    # An actual sloping soffit sits above the lower passage in the photograph.
    near,far=3.96,9.67
    bottom=[(1.48,near,3.27),(4.36,near,3.27),
            (4.36,far,2.12),(1.48,far,2.12)]
    top=[(x,y,z+.15) for x,y,z in bottom]
    s.face("되돌아가는 계단 하부",list(reversed(bottom)),"base")
    for i in range(4):
        j=(i+1)%4
        s.face("상부 계단 옆면",[bottom[i],bottom[j],top[j],top[i]],"chalk")

    # The divider and sign leave the middle line of the lobby clear.
    for v in (4.27,5.18,6.16,7.14,8.13):
        bottom_h=min(1.92,max(0,(v-4)*.16/.31))
        s.box("두 계단 사이 난간 기둥",1.42,v,-.48,.08,.08,bottom_h+1.4,"oak",block=True)
    s.rod("두 계단 사이 나무난간",(1.42,4.14,.93),(1.42,7.86,2.84),.049,"oak")
    s.box("후문 주황 안내판",1.95,4.43,.07,1.20,.09,1.64,"orange",block=True)
    for x in (1.37,2.53):
        s.box("후문 안내대 받침",x,4.43,-.15,.062,.10,1.99,"oak")
    s.panel("후문 안내",1.95,4.376,1.04,1.07,.55,(0,-1),"back4")

    # Back-lit windows above the landing: individual panes and frames.
    s.aperture(-1.145,10.72,(0,-1),4.06,2.47,1.95)
    pane="h4_landing_dayglass"
    bsdf=material(pane).node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value=(.71,.83,.88,1)
    bsdf.inputs["Roughness"].default_value=.18
    bsdf.inputs["Emission Color"].default_value=(.60,.76,.81,1)
    bsdf.inputs["Emission Strength"].default_value=.68
    bsdf.inputs["Coat Weight"].default_value=.58
    for k in range(5):
        x=-3.175+(k+.5)*.812
        for z,h in [(2.48,.53),(3.07,1.33)]:
            s.box("후문 계단참 유리",x,10.705,z,.772,.026,h,pane)
    for k in range(6):
        s.box("후문 계단참 창선틀",-3.175+k*.812,10.646,2.45,.049,.093,2.0,"chalk")
    for z in (2.445,3.015,4.402):
        s.box("후문 계단참 창턱",-1.145,10.643,z,4.11,.093,.055,"chalk")
    for x in (-2.49,-1.60):
        s.box("계단참 목재 의자",x,10.10,2.35,.45,.44,.046,"oak",block=True)
        s.box("계단참 등받이",x,10.295,2.57,.45,.045,.24,"base")
        for dx in (-.18,.18):
            for dy in (-.16,.16):
                s.box("계단참 의자 다리",x+dx,10.10+dy,1.92,.034,.034,.44,"steel")
            s.box("의자 등받이 지주",x+dx,10.28,2.39,.025,.025,.39,"steel")

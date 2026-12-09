"""The open car-park shelter and the two photographed H8 entrance recesses."""
import math

from survey_geometry import Space
from survey_model_details import lettering, plaque


def parking_canopy(roots):
    from mathutils import Vector
    from survey_facade_doors import cut_prism
    from survey_interiors import finish, glazed_panel, outside

    # The gap between the original hedge beds is 35.3–41.1 in world X.
    # The open gap beside the red capstone is its eastern end, as seen in #27.
    s = Space(roots, "LINK", "도서관과 1호관 사이 주차장 유리 차양",
              (38.2, 31.91, 12.98), level="threshold1")
    s.h = 3.15
    s.rects = [[1.46,-1.53,2.88,1.78],[-3.0,1.60,12.4,10.4]]
    s.box("출입구 바닥",2.17,1.39,-.10,1.44,.52,.10,"paving")
    # The glazed western bay encloses the descending stairwell. Only the
    # initial treads visible at the opening are accessible.
    center = Vector(s.origin)
    axis = [Vector((1,0,0)), Vector((0,1,0)), Vector((0,0,1))]
    low, high = -1.53,1.15
    for root in roots.values():
        for ob in root.children_recursive:
            if ob.type!="MESH" or ob.get("photo_survey"):
                continue
            name = ob.get("부위","") + " " + ob.name
            if ("광장 둘레와 잔디 사이 보행로" in name or
                "지면 · 건물 사이 외부" in name):
                cut_prism(ob, center, axis, [(-2.83,2.88),(low,high),(-1.30,.10)],
                          preserve_paving=False)
    run,rise=.335,.144
    for i in range(8):
        near=high-i*run
        top=-(i+1)*rise
        s.box("주차장 첫 계단 바닥",2.17,near-run/2,top-.10,1.42,run,.10,"stone","walk_step")
        s.box("주차장 계단 앞면",2.17,near+.004,top,1.42,.012,rise,"concrete")
        s.treads.append([1.46,near-run,2.88,near,top])
    # The rear and side cheeks close the photographed depth, below grade.
    for u in (-2.84,2.90):
        s.box("주차장 계단 옆면",u,-.18,-1.29,.12,2.77,1.31,"concrete")
    s.box("주차장 계단 들머리 안쪽 옹벽",.02,-1.57,-1.29,5.77,.10,1.31,"concrete")
    s.box("차양 안쪽 내려다보이는 바닥",-0.68,-.19,-1.24,4.29,2.69,.04,"concrete")
    for u in (1.47,2.85):
        for h in (.40,.82):
            s.rod("주차장 계단 경사 난간",(u,1.18,h),(u,-1.47,h-1.12),.024,"steel")
        for j in (0,3,7):
            v=1.14-run*(j+.5);z=-rise*(j+1)
            s.rod("주차장 계단 난간 기둥",(u,v,z),(u,v,z+.87),.022,"steel")
    for u in (-2.83,-.72,1.39,2.92):
        for v in (-1.69,1.60):
            s.box("차양 스테인리스 기둥",u,v,0,.078,.093,2.83,"metal")
        s.box("차양 깊이방향 보",u,-.04,2.68,.085,3.49,.136,"steel")
    for v in (-1.69,-.10,1.60):
        s.box("차양 가로보",.05,v,2.69,5.97,.083,.127,"steel")
    for left,right in ((-2.98,-.73),(-.72,1.38),(1.39,3.05)):
        for near,far in ((-1.87,-.10),(-.09,1.84)):
            s.box("접합유리 지붕",(left+right)/2,(near+far)/2,2.88,right-left,far-near,.022,"glass")
    for u in (-2.83,-.72,1.39,2.92):
        for v in (-1.56,-.16,1.49):
            for du in (-.16,.16):
                s.rod("유리 지붕 점지지",(u,v,2.78),(u+du,v+.065,2.88),.016,"metal")
                s.rod("유리 고정 볼트",(u+du,v+.065,2.876),(u+du,v+.065,2.912),.037,"metal")
    for u in (-2.83,2.92):
        for v0,v1 in ((-1.64,-.08),(-.07,1.56)):
            glazed_panel(s,"차양 측면 통유리",(u,v0),(u,v1),.14,2.66,bar=.024)
    for u0,u1 in ((-2.80,-.72),(-.71,1.40)):
        glazed_panel(s,"차양 전면 고정 유리",(u0,1.59),(u1,1.59),.13,2.65,bar=.027)
    s.panel("유리 캐릭터 인쇄",-2.12,1.622,.49,.92,.98,(0,1),"canopy_print")
    lettering(s,"차양 유리 상단 글씨",.27,1.627,2.13,1.16,.12,(0,1),"CREATE WHAT'S NEXT","white")
    lettering(s,"차양 유리 부제",.27,1.627,1.99,1.18,.06,(0,1),"The future begins at Dongyang Mirae University","chalk")
    plaque(s,"주차장 안내판",2.15,1.68,2.52,1.1,.29,(0,1),"black")
    lettering(s,"차양의 주차장 표지",2.15,1.699,2.57,.94,.175,(0,1),"1 주차장","white")
    for u in (-2.83,2.92):
        s.box("유리 옆면 석재 턱",u,-.06,.0,.12,3.38,.14,"stone")
    # The end face of the blue number has a rounded top and a thicker foot.
    shape=[(-.32,0),(.34,0),(.34,.15),(.23,.23),(.23,1.44),(.16,1.52),
           (.06,1.58),(-.24,1.58),(-.31,1.54),(-.35,1.45),(-.35,1.32),
           (-.31,1.24),(-.17,1.22),(-.17,.22),(-.32,.14)]
    faces=[[(x-4.07,v,z+.14) for x,z in shape] for v in (.50,.78)]
    for sides,order in ((faces[0],-1),(faces[1],1)):
        s.face("파란 입체 건물번호 단면",sides[::order],"blue",uv=[(0,0)]*len(sides))
    for i in range(len(shape)):
        j=(i+1)%len(shape)
        s.face("입체 숫자 옆면",[faces[0][i],faces[0][j],faces[1][j],faces[1][i]],"blue")
    finish(s,[2.15,2.35,-90],[outside("도서관·1호관 사이 광장 보행로",[2.17,1.98,-90],
           [40.37,12.98,-34.2,0],2.8,opening=[2.17,1.60,-90])],
           "27–28","1호관·도서관 사이 주차장 차양",open_air=True)


def information(s, u):
    # The same enamel schedule is legible at left in both threshold photographs.
    normal=(0,-1)
    plaque(s,"파란 층 안내판",u,1.423,1.02,.42,.48,normal,"white")
    for z in (1.02,1.402):
        plaque(s,"층 안내 파란 띠",u,1.403,z,.42,.096,normal,"blue",.008)
    lettering(s,"층 안내 영문",u,1.391,1.425,.34,.037,normal,"INFORMATION","white")
    for j, line in enumerate(("3F   구내식당","2F   서점  모닝글로리  카페",
                              "1F   대강당  국민은행  CU편의점  서브웨이","B1   주차장")):
        lettering(s,"층 안내 행",u,1.394,1.339-j*.068,.37,.037,normal,line,"black")


def upper8_envelope(s, level_height, uppermost):
    # 65–66 place the information and CCTV plates left of the sidelight.
    # In 68 the round roof support stands outside the upper vestibule.
    west, east, near, back = -2.60, 2.93, 1.455, 4.62
    bottom, head, top = -.04, 2.925, level_height-.16
    for start,end in ((west,-1.46),(1.46,east)):
        s.box("출입문 옆 노출콘크리트",(start+end)/2,near+.105,bottom,
              end-start,.21,top-bottom,"concrete")
    s.box("문 위 콘크리트 인방",0,near+.105,head,2.92,.21,top-head,"concrete")
    rear_start=near+.21
    for u in (west+.075,east-.075):
        s.box("출입동 외벽 돌림면",u,(rear_start+back-.15)/2,bottom,
              .15,back-.15-rear_start,top-bottom,"concrete")
    s.box("출입동 후면 마감",(west+east)/2,back-.075,bottom,east-west,.15,top-bottom,"concrete")
    if uppermost:
        # The 3F deck already closes the 2F pocket. This cap bears only on
        # the four upper walls; the adjoining balcony and stairs remain open.
        s.box("출입동 상부 마감",(west+east)/2,(near+back)/2,top,
              east-west,back-near,.16,"concrete")


def upper8(roots):
    from survey_interiors import door, finish, glazed_panel, outside, recessed_light
    for floor,h in ((2,3.39),(3,7.87)):
        # The return flights share a landing stack, facing the same facade.
        s=Space(roots,"H8",f"8호관 {floor}층 출입문",(-99.85,31.10,h),-13,"inside8f"+str(floor))
        s.h=3.65
        s.rects=[[-1.86,-2.30,1.86,1.60],[-1.40,1.54,1.40,3.40]]
        s.box("계단참 바닥",0,-.34,-.045,3.75,3.91,.052,"stone")
        s.box("유리문 안쪽 바닥",0,2.45,-.045,2.88,1.90,.059,"stone")
        upper8_envelope(s,4.48,floor==3)
        for u in (-1.44,1.44):
            s.box("유리문 안쪽 콘크리트 벽",u,2.48,.01,.09,1.94,2.93,"concrete")
        s.box("사진에서 보이는 현관 안쪽 천장",0,2.49,2.90,2.96,1.96,.09,"white")
        # End the available floor at the back lighting/shadow line shown by the photo.
        s.box("문 너머 보이는 짧은 구간 끝",0,3.45,.0,2.96,.10,2.92,"concrete")
        recessed_light(s,-.55,2.55,2.90)
        recessed_light(s,.70,3.03,2.90)
        for left,right in ((-1.46,-.91),(.91,1.46)):
            glazed_panel(s,"측면 고정창",(left,1.53),(right,1.53),.012,2.43,pane="glass",bar=.046)
        glazed_panel(s,"출입문 상부 고정창",(-1.46,1.53),(1.46,1.53),2.41,2.925,pane="glass",bar=.051)
        information(s,-1.92)
        if floor==2:
            door(s,0,1.52,(0,-1),1.82,2.42,leaf="glass",passage_id="h8-2-threshold")
            plaque(s,"CCTV 안내판",-2.39,1.423,1.08,.29,.265,(0,-1),"blue")
            lettering(s,"촬영 표지",-2.39,1.402,1.24,.24,.046,(0,-1),"CCTV 촬영중","white")
            s.box("출입문 옆 카드리더",1.49,1.40,.98,.064,.046,.15,"black")
            # In #65 the freestanding signs are on the camera side of the jamb.
            for u,v,mat,head in ((1.75,.34,"white","동양미래대학교"),(2.18,-.06,"yellow","8호관")):
                s.box("계단참 안내 입간판",u,v,.015,.54,.125,1.64,mat,block=True)
                s.box("입간판 밑발",u,v,.0,.61,.43,.067,"steel")
                lettering(s,"계단참 안내 제목",u,v-.071,1.26,.47,.14,(0,-1),head,"black")
                if mat=="yellow":
                    lettering(s,"입간판 출입 안내",u,v-.071,1.03,.47,.09,(0,-1),"출입 통제","red")
            # The second, recessed glass line appears in the reflection behind the doors.
            for u in (-.74,.74):
                glazed_panel(s,"안쪽 고정 유리",(u-.70,3.37),(u+.70,3.37),.035,2.35,bar=.031)
        else:
            # The photo exposes the inside face of the left leaf at an angle,
            # the matching right leaf, the side light and the lettering beyond.
            door(s,-.455,1.52,(0,-1),.91,2.42,leaf="glass",passage_id="h8-food-threshold",opened=True,leaves=1)
            glazed_panel(s,"오른쪽 열린 유리 날개",(.91,1.52),(.91,2.42),.017,2.42,pane="glass",bar=.052)
            s.rod("오른쪽 세로 손잡이",(.88,2.20,.90),(.88,2.20,1.48),.017,"metal")
            plaque(s,"푸드 현관 벽체 띠",-.43,3.39,1.47,1.89,.23,(0,-1),"black")
            lettering(s,"동양미래푸드 입체 글씨",-.43,3.36,1.48,1.80,.225,(0,-1),"동양미래푸드","white")
        finish(s,[0,-.60,90],[outside(f"8호관 {floor}층 바깥 계단참",[0,-1.33,90],
               [-99.85,h,-31.10,math.pi],1.85,"h8",opening=[0,-1.78,90])],
               str(63+floor),f"8호관 {floor}층 "+("유리문 앞" if floor==2 else "동양미래푸드 문 앞"),open_air=True)

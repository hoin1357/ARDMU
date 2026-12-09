"""The Subway frontage, CU aisle and lockers visible in photographs 79–80."""
from survey_geometry import PALETTE
from survey_interiors import door, glazed_panel, horizontal_bar


def shop_window(s, p, q, height):
    """Fixed glazed pane adjoining a working shop door."""
    glazed_panel(s, "점포 통유리와 검은 틀", p, q, .045, height,
                 frame="shop_frame", pane="glass", bar=.042)
    s.blocks.append([min(p[0],q[0])-.025, min(p[1],q[1])-.025,
                     max(p[0],q[0])+.025, max(p[1],q[1])+.025, .02,height])


def table(s, x, y):
    s.box("매장 테이블",x,y,.70,.59,.56,.045,"oak",block=True)
    s.box("테이블 금속 받침",x,y,.016,.36,.35,.019,"shop_frame")
    s.box("테이블 금속 받침",x,y,.035,.05,.05,.66,"steel")


def chair(s, x, y, facing):
    width=.405
    s.box("매장 검은 의자",x,y,.429,width,.38,.043,"shop_frame",block=True)
    back=y-facing*.17
    for dx in (-.157,.157):
        for dy in (-.146,.146):
            s.box("매장 의자 다리",x+dx,y+dy,.02,.028,.027,.417,"shop_frame")
        s.box("매장 의자 등받이",x+dx,back,.467,.025,.035,.37,"shop_frame")
    for z in (.646,.773):
        s.box("매장 의자 등받이",x,back,z,.34,.031,.074,"shop_frame")


def subway(s):
    front=4.05
    # The black sign hangs within the top lights. The glazing itself stays clear.
    door(s,.45,front,(0,-1),1.55,2.23,leaf="glass",passage_id="h8-subway-counter")
    for left,right in ((-.83,-.325),(1.225,2.35),(2.35,3.60)):
        shop_window(s,(left,front),(right,front),2.23)
    for left,right in ((-.83,.21),(.21,1.225),(1.225,2.35),(2.35,3.60)):
        glazed_panel(s,"서브웨이 상부 고정창",(left,front),(right,front),2.225,2.66,
                     frame="shop_frame",bar=.043)
    s.box("서브웨이 입면 상부",1.39,4.06,2.67,4.53,.23,.63,"concrete")
    s.box("서브웨이 창 안쪽 간판",.10,4.095,2.34,2.06,.035,.274,"black")
    s.panel("서브웨이 표지",.10,4.072,2.355,2.02,.245,(0,-1),"subway")
    # Each print is mounted on its own window. Sight lines remain open beside them.
    for x,upper,lower in ((1.80,"h8f1_sub_salad","h8f1_sub_sandwich"),
                          (2.99,"h8f1_sub_wrap","h8f1_sub_soup")):
        s.panel("서브웨이 창 광고",x,front-.037,1.08,.54,.74,(0,-1),upper)
        s.panel("서브웨이 창 광고",x,front-.037,.18,.54,.74,(0,-1),lower)

    s.box("점포 사이 콘크리트 기둥",3.87,4.11,0,.51,.37,3.25,"concrete",block=True)
    s.box("서브웨이 통로 옆 벽",3.60,5.86,.015,.13,3.18,3.06,"shop_offwhite",block=True)
    s.box("서브웨이 뒤 조리대 벽",1.39,7.24,.015,4.39,.12,2.87,"shop_offwhite")
    s.box("서브웨이 식사공간 천장",1.39,5.68,2.86,4.45,3.15,.10,"shop_frame")
    for x in (-.40,.43,1.27,2.11,2.96):
        for y in (4.52,5.49,6.54):
            s.box("매장 천장등 확산판",x,y,2.835,.30,.42,.022,"light")
    for x in (-.24,3.18):
        s.rod("식탁 위 펜던트 줄",(x,5.34,2.32),(x,5.34,2.83),.009,"steel")
        s.rod("식탁 위 펜던트",(x,5.34,2.22),(x,5.34,2.34),.060,"lamp")

    # Two short ranks of tables, a wall bench and the actual counter seen through the doors.
    s.box("밝은 목재 벽벤치",3.20,5.53,.06,.65,1.87,.35,"oak",block=True)
    s.box("매장 벽벤치 좌판",3.19,5.53,.41,.65,1.86,.08,"shop_seat")
    s.box("매장 벽벤치 등받이",3.46,5.53,.49,.105,1.87,.48,"shop_seat")
    for x,y in ((2.73,5.05),(2.73,6.02),(-.29,5.30),(.55,6.19)):
        table(s,x,y)
    for x,y,face in ((2.16,5.09,1),(2.16,6.04,-1),(-.31,4.81,1),(-.31,5.78,-1),(.57,5.75,1)):
        chair(s,x,y,face)
    s.box("조리 카운터",.91,6.94,.02,3.16,.49,.87,"wood",block=True)
    s.box("조리대 상판",.91,6.92,.89,3.22,.55,.055,"metal")
    for x in (-.54,.25,1.04):
        for y in (6.784,6.969):
            s.box("샌드위치 조리대 재료통",x,y,.949,.58,.14,.030,"steel")
        s.box("조리대 유리 지지대",x-.31,6.70,.93,.028,.045,.31,"metal")
    glazed_panel(s,"조리대 투명 가림판",(-.85,6.70),(1.48,6.70),.949,1.27,bar=.023)
    s.box("조리대 위 메뉴 라이트박스",.98,7.147,1.92,2.78,.056,.51,"black")
    s.panel("조리대 메뉴판",.98,7.109,1.947,2.71,.459,(0,-1),"h8f1_sub_menu")
    # Fire extinguisher standing behind the right-most window.
    s.rod("서브웨이 소화기",(3.43,4.24,.04),(3.43,4.24,.42),.091,"red",sides=10)
    s.rod("소화기 손잡이",(3.38,4.24,.46),(3.48,4.24,.46),.017,"steel")


def cu(s):
    wall=5.71
    # Short return around the storefront gives the passage its real corner in #80.
    s.box("CU 앞 복도 인방",5.04,4.10,2.68,2.36,.26,.62,"concrete")
    s.box("CU 입구 돌출벽",6.52,4.45,0,.82,.43,3.26,"concrete",block=True)
    s.box("CU 입구 안쪽 끝벽",6.53,10.43,0,1.56,.13,2.63,"shop_offwhite",block=True)
    door(s,wall,5.6,(-1,0),1.04,2.18,leaf="glass",passage_id="h8-cu-shopfront",leaves=1)
    for start,end in ((4.65,5.08),(6.12,6.84),(6.84,7.56),(7.56,8.28),
                      (8.28,9.0),(9.0,9.72),(9.72,10.42)):
        shop_window(s,(wall,start),(wall,end),2.18)
    shelf_x=6.98
    s.box("CU 보이는 진열 선반 뒤판",shelf_x+.17,7.51,.06,.07,5.56,1.84,"shop_offwhite",block=True)
    s.blocks.append([shelf_x-.24,4.73,shelf_x+.21,10.29,.01,1.90])
    for j,z in enumerate((.22,.55,.87,1.19,1.51)):
        s.box("CU 상품 선반",shelf_x-.02,7.51,z,.45,5.56,.035,"shop_offwhite")
        s.box("CU 선반 가격표 띠",shelf_x-.24,7.51,z-.012,.023,5.56,.058,"chalk")
        for i in range(23):
            y=4.88+i*.24
            mat=("yellow","red","shop_lime","blue","orange","purple","white")[(i+2*j)%7]
            if j in (0,1):
                s.rod("CU 음료 용기",(shelf_x-.10,y,z+.037),(shelf_x-.10,y,z+.203),.052,mat,sides=8)
                s.rod("CU 음료 뚜껑",(shelf_x-.10,y,z+.202),(shelf_x-.10,y,z+.224),.031,"white",sides=8)
            else:
                s.box("CU 진열 포장",shelf_x-.095,y,z+.036,.138,.124,.166+.025*((i+j)%3),mat)
                s.box("CU 포장 라벨",shelf_x-.167,y,z+.093,.006,.082,.043,"chalk")
    # Visited area stops at the end of the photographed display.
    s.blocks.append([7.18,4.18,8.72,10.49,0,2.65])
    s.box("CU 매장 안쪽 바닥",6.42,7.53,.001,1.37,5.76,.008,"tile")
    s.box("CU 매장 천장",6.46,7.53,2.60,1.51,5.77,.08,"white")
    for y in (4.92,5.86,6.80,7.74,8.68,9.62):
        s.box("CU 매장 천장등",6.43,y,2.581,.18,.56,.024,"light")
    s.box("CU 연두색 간판",wall,7.46,2.19,.124,5.86,.29,"shop_lime")
    s.box("CU 간판 끝 보라 테두리",wall-.015,4.52,2.20,.139,.073,.28,"purple")
    s.box("CU 돌출 로고 몸체",5.925,4.51,2.06,.36,.12,.36,"white")
    s.panel("CU 돌출 로고 앞면",5.925,4.443,2.074,.328,.326,(0,-1),"h8f1_cu_logo")
    s.box("CU 옆 음료 홍보대",5.98,4.76,.03,.50,.53,1.65,"shop_pink",block=True)
    s.panel("CU 음료 홍보물",5.98,4.482,.105,.46,1.49,(0,-1),"h8f1_smoothie")
    s.box("CU 출입문 옆 점검함",5.996,4.98,.38,.062,.31,.61,"steel")
    s.box("CU 점검함 표시등",5.957,4.94,.85,.018,.11,.045,"red")
    # The short masonry return closes the nook between the end of the glass
    # and the outer pier, leaving the shop door as the route into the display.
    s.box("CU 현관 측면 짧은 벽",5.92,4.58,0,.46,.14,2.62,"concrete",block=True)


def lobby_fittings(s):
    # In photo 80 the map is on the foreground concrete return, facing the lens.
    normal=(-.26,-.9656)
    s.blocks.append([5.43,2.58,6.59,3.29,.00,3.16])
    horizontal_bar(s,"로비 안내도 콘크리트 돌출벽",(5.47,3.07),(6.55,2.779),.012,.44,3.15,"concrete")
    horizontal_bar(s,"피난안내도 게시대",(5.55,2.824),(6.34,2.611),.94,.045,.68,"metal")
    s.panel("로비 피난안내도",5.939,2.691,.957,.79,.65,normal,"h8_plan")
    for offset in (-.372,.372):
        x=5.939+offset*.9656
        y=2.691-offset*.26
        for z in (.993,1.57):
            s.rod("안내도 고정핀",(x,y,z),(x-.003,y-.011,z),.014,"metal")
    # Grey service door, call plate and two-level white lockers next to the exterior vestibule (#79).
    s.box("로비 관리문 문틀",-.86,-3.51,.01,.09,1.04,2.43,"steel")
    s.panel("로비 관리문",-.805,-3.51,.06,.94,1.93,(1,0),"base")
    s.panel("로비 관리문 상단 창",-.805,-3.51,2.02,.91,.37,(1,0),"tint")
    for i in range(4):
        y=-3.12+i*.292
        s.box("로비 흰 사물함",-.61,y,.041,.43,.285,1.76,"shop_offwhite",block=True)
        for j in range(2):
            z=.052+j*.872
            s.box("사물함 여닫이문",-.378,y,z,.031,.278,.861,"white")
            s.box("사물함 손잡이",-.353,y+.097,z+.55,.027,.014,.077,"metal")
            s.box("사물함 이름표",-.357,y,z+.67,.016,.095,.045,"chalk")


def build_shops(s):
    # Colours sampled from the sign fascia, frames and seating visible through the glass.
    PALETTE.update(shop_frame=("343735",.42), shop_lime=("c6ec32",.41),
                   shop_seat=("454346",.57), shop_offwhite=("d6d4c9",.65),
                   shop_pink=("cc859a",.57))
    subway(s)
    cu(s)
    lobby_fittings(s)

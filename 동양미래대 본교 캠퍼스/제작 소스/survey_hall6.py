"""The photographed court entrance, timber stair, central junction and lift bay."""
import math
from survey_geometry import Space, PALETTE, material


COURT_END = -16.2
H5_END = 68.4
LIFT_END = 7.9
HALF_WIDTH = 1.53
COURT_DOOR = (-3.35,-8.85)

# Plane axis and position, clear span on that plane, and sill/head heights.
WINDOWS = [(0, COURT_END, -1.34, 1.34, .95, 2.80),
           (0, H5_END, -1.04, 1.04, .22, 2.45),
           (1, LIFT_END, -1.23, .79, .14, 2.91),
           (1, 6.45, -4.19, -3.03, 1.69, 2.95)]


def daylight_windows(s):
    # A luminous, translucent pane and real rails give the glass edges parallax.
    # No image is projected through the window or painted onto the wall behind it.
    glass = material("h6_day_glass")
    node = glass.node_tree.nodes.get("Principled BSDF")
    node.inputs["Base Color"].default_value=(.58,.72,.81,1)
    node.inputs["Roughness"].default_value=.19
    node.inputs["Alpha"].default_value=.34
    node.inputs["Emission Color"].default_value=(.71,.84,.95,1)
    node.inputs["Emission Strength"].default_value=.82
    glass.surface_render_method="DITHERED"
    for axis,plane,a,b,sill,head in WINDOWS:
        def part(label,t,z,w,d,h,mat):
            if axis==0:s.box(label,plane,t,z,d,w,h,mat)
            else:s.box(label,t,plane,z,w,d,h,mat)
        mid=(a+b)/2
        if axis==0:s.aperture(plane,mid,(1,0),b-a,sill,head-sill)
        else:s.aperture(mid,plane,(0,1),b-a,sill,head-sill)
        part("창턱과 물끊기",mid,sill-.033,b-a+.14,.205,.066,"chalk")
        for t in (a+.028,b-.028):
            part("채광창 섀시",t,sill,.055,.114,head-sill,"steel")
        rail=sill+.63 if plane==COURT_END else sill+.71
        for z in (sill,rail,head-.06):
            part("채광창 가로 프레임",mid,z,b-a,.113,.058,"steel")
        if plane!=COURT_END:
            part("채광창 세로 프레임",mid,sill,.054,.108,head-sill,"steel")
            if plane==LIFT_END:
                part("승강장 창 가로 손스침",mid,1.27,b-a,.102,.065,"steel")
        else:
            part("창 아래쪽 작은 미닫이틀",mid,sill,.045,.10,rail-sill,"steel")
        center=(plane,mid) if axis==0 else (mid,plane)
        normal=(1,0) if axis==0 else (0,-1)
        s.panel("반투명 채광 유리",*center,sill+.042,b-a-.079,head-sill-.082,normal,"h6_day_glass")
        if plane==COURT_END:
            for t in (a+.34,mid,b-.34):
                part("창 아래 통풍구",t,.055,.66,.153,.134,"steel")
    # 51 shows a shrub rising toward the right in front of a pale plinth and
    # blue-grey facing. These separate objects are visible through the opening.
    # The photographed fragment behind the glass has no walking surface.
    import random
    rng=random.Random(51)
    x=COURT_END
    s.box("창 너머 낮은 콘크리트 벽",x-3.9,.0,.05,.24,4.8,1.50,"chalk")
    s.box("창 너머 회색 외장판",x-4.25,0,1.55,.16,5.1,2.35,"h6_farwall")
    for v in (-1.57,-.62,.33,1.28):
        s.box("외장판 세로 이음",x-4.15,v,1.55,.023,.019,2.35,"h6_duct")
    for i in range(6):
        s.box("외장판 수평 줄눈",x-4.15,0,1.59+i*.37,.025,5.08,.017,"h6_farwall_joint")
    for i in range(5):
        v=-.95+i*.46
        s.box("창 너머 비탈 돌",x-2.60,v,.45+i*.097,.64,.60,.43,"concrete")
    for i in range(11):
        v=-1.1+i*.25
        stem=(x-2.13+rng.uniform(-.16,.16),v,.8+max(0,v)*.19)
        tip=(stem[0]+rng.uniform(-.15,.11),v+rng.uniform(-.25,.2),
             1.57+.30*i/2.3+rng.uniform(-.12,.12))
        s.rod("창 밖 관목 가지",stem,tip,.017,"oak",sides=5)
        for j in range(46):
            theta=rng.random()*2*math.pi
            spread=rng.random()**.6*.32
            vx=tip[0]+spread*math.cos(theta); vy=tip[1]+spread*math.sin(theta)
            z=tip[2]+rng.uniform(-.27,.17)
            dx=.061*math.cos(theta);dy=.061*math.sin(theta)
            w=.026+rng.random()*.018
            s.face("창 밖 관목 잎",[(vx-dx,vy-dy,z-.012),(vx-w*math.sin(theta),vy+w*math.cos(theta),z+.023),
                               (vx+dx,vy+dy,z+.045),(vx+w*math.sin(theta),vy-w*math.cos(theta),z+.002)],
                   "h6_window_leaf" if j%3 else "h6_window_foliage")
    for name in ("h6_window_leaf","h6_window_foliage","h6_farwall"):
        mat=material(name)
        shader=mat.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Emission Color"].default_value=shader.inputs["Base Color"].default_value
        shader.inputs["Emission Strength"].default_value=.08


def timber_door(s,u,side):
    """Closed classroom doors with their timber liners, transom and latch (#51/53)."""
    face=side*(HALF_WIDTH-.114)
    for dx in (-.487,.487):
        s.box("목재 방문 문설주",u+dx,face,0,.069,.098,2.60,"oak")
    for z in (2.0,2.55):
        s.box("방문 상인방",u,face,z,1.04,.105,.069,"oak")
    s.box("목재 방문",u,face-side*.008,.017,.897,.078,1.977,"wood")
    s.box("문 위 고정 유리",u,face,2.079,.905,.033,.46,"tint")
    s.box("문 손잡이 받침",u+.316,face-side*.07,.93,.037,.047,.13,"metal")
    s.box("문 레버",u+.366,face-side*.101,.997,.122,.029,.030,"steel")
    s.box("작은 호실 안내판",u-.697,face-side*.036,1.50,.18,.034,.077,"metal")


def corridor(s):
    from survey_interiors import horizontal_bar
    # Independent walls on either side of the confirmed 51/53 shared station.
    # Cladding stops at the actual entrance, lift bay and open stair alcoves.
    def panels(a,b,side,finish):
        cnt=math.ceil((b-a)/1.12)
        span=(b-a)/cnt
        for i in range(cnt):
            u=a+(i+.5)*span
            for z,top in ((.084,.89),(.896,2.79)):
                s.box("복도 목재 벽판" if finish=="wood" else "5호관 방향 회색 석판",
                      u,side*(HALF_WIDTH-.05),z,span-.007,.058,top-z,finish)
    panels(COURT_END,-6.65,-1,"wood")
    panels(-.3,2.38,-1,"wood")
    panels(3.86,H5_END,-1,"wood")
    panels(COURT_END,-6.82,1,"wood")
    panels(1.48,12.25,1,"hall6_wall")
    panels(12.25,H5_END,1,"wood")
    for u,side in [(-9.1,-1),(-8.54,1),(-10.85,1),(6.75,-1),(13.8,-1),
                   (21.25,-1),(28.6,-1),(15.12,1),(23.1,1),(30.65,1)]:
        timber_door(s,u,side)
    # Flush grey-faced return on the left in 53. The door to the photographed
    # fire-stair landing is on the opposite side of this continuous surface.
    for u,sign in [(-4.35,1),(7.65,-1)]:
        v=-1.46
        s.box("흰 안내벽",u,v,.075,.24,.67,2.66,"white",block=True)
        for ring in range(1,9):
            rad=.083+ring*.073
            for j in range(17):
                a=(j-8.5)*math.pi/25
                b=(j+1-8.5)*math.pi/25
                y0=v-.29+rad*math.cos(a);y1=v-.29+rad*math.cos(b)
                if max(y0,y1)>v+.33:continue
                front=u+sign*.123
                s.rod("안내벽 청록색 동심 무늬",(front,y0,1.00+rad*math.sin(a)),
                      (front,y1,1.00+rad*math.sin(b)),.0045,"h6_mark",sides=4)
    # Different ceiling systems have separate profiles and hangers. The near
    # red luminaire in 51/53 runs down the corridor with a slight diagonal.
    for v,r in [(-1.26,.055),(-1.04,.073),(-.82,.115),(-.56,.087),(-.35,.102),
                (.47,.029),(.58,.030),(.73,.035),(.82,.032)]:
        s.rod("노출 천장 배관",(COURT_END+.12,v,3.056),(H5_END-.13,v,3.056),r,"h6_duct",sides=12)
    for v in (.94,1.37):
        s.box("검은 천장 케이블 선반",(COURT_END+H5_END)/2,v,2.977,H5_END-COURT_END-.10,.032,.094,"steel")
    for j in range(int((H5_END-COURT_END)/.33)):
        u=COURT_END+.22+j*.33
        s.box("선반 가로살",u,1.155,2.961,.024,.458,.033,"h6_duct")
    for j in range(int((H5_END-COURT_END)/2.5)):
        u=COURT_END+.6+j*2.5
        s.box("천장 배관 지지대",u,0,3.006,.063,2.86,.059,"h6_duct")
    for j,u in enumerate((-10.7,-7.1,-3.9,2.8,7.3,11.5,16.1,20.9,25.1,29.6,33.8,
                          38.2,42.7,47.2,51.7,56.1,60.6,65.1)):
        v0,v1=(.38,-.27) if j%2 else (-.35,.23)
        if -4<u<4:v0,v1=(-.08,-.50) if u>0 else (.39,.11)
        p=(u-.99,v0);q=(u+.99,v1)
        horizontal_bar(s,"붉은 사선 등기구",p,q,2.770,.139,.104,"red")
        horizontal_bar(s,"사선 조명 확산판",p,q,2.761,.104,.012,"light")
        for t in (.16,.84):
            x=p[0]+(q[0]-p[0])*t;y=p[1]+(q[1]-p[1])*t
            s.rod("등기구 검은 매달림선",(x,y,2.873),(x,y,3.165),.006,"black",sides=4)
    for u in (-10,-6.1,1.9,6.2,12,18.8,25,31.8):
        for side in (-1,1):
            v=side*1.28
            s.rod("벽 비추는 검은 원통 조명",(u,v,2.802),(u,v,2.955),.045,"black",sides=10)
            s.rod("스폿 조명 렌즈",(u,v,2.792),(u,v,2.805),.037,"light",sides=10)
    # The rectangular granite units are laid in offset courses.
    for a,b,c,d in [(COURT_END,-HALF_WIDTH,H5_END,HALF_WIDTH),(-1.56,HALF_WIDTH,1.56,LIFT_END)]:
        y=b; row=0
        while y<d:
            top=min(d,y+.60)
            s.box("석재 포장 줄눈",(a+c)/2,y,.002,c-a,.006,.0015,"h6_grout")
            x=a+.60 if row%2 else a+1.20
            while x<c-.012:
                s.box("석재 포장 줄눈",x,(y+top)/2,.002,.006,top-y,.0015,"h6_grout")
                x+=1.20
            y=top;row+=1


def build(roots):
    from survey_interiors import door, outside, finish, flight, lift_door, recessed_light, horizontal_bar
    from survey_showcase_props import vending_front, pepsi_side
    PALETTE.update(h6_duct=("494b49",.65), h6_mark=("4e8481",.62),
                   h6_grout=("696861",.76), h6_bluegrey=("84949b",.67),
                   h6_farwall=("94a2b5",.77),h6_farwall_joint=("8791a4",.78),
                   h6_window_leaf=("8ca481",.84),h6_window_foliage=("779178",.85))
    # Align the centre and inward normal of the field-side door in 49 with
    # the third facade bay from the court. +U follows the corridor toward H5.
    angle=math.pi-2.918426
    cs,sn=math.cos(-angle),math.sin(-angle)
    u,v=COURT_DOOR
    origin=(-144.1474-cs*u+sn*v,112.6982-sn*u-cs*v,12.73)
    s=Space(roots,"H6","6호관 중앙과 농구장 쪽 출입부",origin,-math.degrees(angle),"inside6")
    # Photo 50 was taken in the glazed entrance before crossing the main hall.
    # Its left-hand timber stair and the lift bay to its right share one wall.
    # The second set of glazed doors can already be seen beyond the outer pair
    # in 49. The landing window at the opposite side of the building fixes the
    # lift bay depth seen with the wide lens in 52.
    s.shell([[COURT_END,-HALF_WIDTH,H5_END,HALF_WIDTH],[-6.65,-2.85,-.30,-HALF_WIDTH],
             [-4.92,COURT_DOOR[1],-1.78,-2.85],
             [-6.82,HALF_WIDTH,-1.57,6.45],[-1.57,HALF_WIDTH,1.57,LIFT_END],
             [2.38,-3.86,3.86,-HALF_WIDTH]],"stone","chalk","black",3.2)
    corridor(s)
    daylight_windows(s)
    door(s,*COURT_DOOR,(0,1),2.35,2.30,key="농구장 쪽 양개 유리문",passage_id="h6-court")
    door(s,-3.35,-6.11,(0,1),3.14,2.30,key="농구장 현관 안쪽 유리문",
         passage_id="h6-court-windbreak")
    for edge in (-4.44,-2.26):
        s.box("현관 안쪽 유리문 고정 쇠기둥",edge,-6.11,.0,.054,.098,2.36,"metal",block=True)
    for y in (-8.19,-6.72,-4.72):recessed_light(s,-3.35,y,3.188)
    # Wide wood pocket leaves flank the opening; the first part of the stair is
    # visible on the right, with the concrete landing/soffit to its left.
    for u,w in [(-6.25,1.14),(-2.24,1.34)]:
        s.box("계단 미닫이 양옆 나무벽",u,1.90,.04,w,.18,2.83,"wood",block=True)
        s.box("미닫이 상부 알루미늄 레일",u,1.766,2.26,w,.103,.069,"metal")
    s.box("계단 문 상부 목재 인방",-4.19,1.90,2.35,5.28,.17,.57,"wood")
    door(s,-4.28,1.89,(0,-1),2.62,2.31,key="농구장 쪽 계단 목재 미닫이",
         leaf="wood",glass=False,passage_id="h6-court-stair",opened=True,motion="slide",leaves=2)
    s.panel("목재 계단문 계단 표지",-4.28,1.79,2.42,.26,.25,(0,-1),"stairs")
    s.box("계단문 카드 스위치",-2.17,1.778,1.13,.11,.078,.14,"black")
    flight(s,-3.60,3.55,9,1.39,run=.292,finish="stone")
    s.box("계단 아래 콘크리트 측벽",-5.88,4.52,0,.16,3.00,2.69,"concrete",block=True)
    s.box("계단참 아래 콘크리트 보",-5.30,4.96,1.83,1.75,2.88,.31,"concrete")
    # Photo 54 is shot at the opposite wall of the junction. The right edge
    # of this shallow photographed landing is occupied by an electrical riser.
    door(s,3.12,-1.61,(0,1),1.19,2.23,key="열린 계단실 방화문",leaf="base",glass=False,
         passage_id="h6-stair-vestibule",opened=True,leaves=1)
    closer_leaf=s.title+" h6-stair-vestibule 왼쪽 문짝"
    s.box(closer_leaf,3.43,-1.558,2.07,.21,.076,.078,"metal")
    s.rod(closer_leaf,(3.46,-1.516,2.141),(3.64,-1.559,2.212),.012,"steel")
    s.box("방화문 옆 흰벽",1.81,-1.451,.01,1.37,.139,2.73,"white")
    s.panel("계단 표지",2.30,-1.372,1.58,.22,.29,(0,1),"stairs")
    s.box("계단실 카드 리더기",2.11,-1.363,1.05,.113,.061,.153,"black")
    s.box("계단실 흰 천장",3.12,-2.73,2.41,1.47,2.13,.079,"white")
    s.box("계단실 청회색 뒷벽",3.12,-3.78,.03,1.46,.055,2.84,"h6_bluegrey")
    s.box("계단실 걸레받이",3.12,-3.73,.02,1.46,.054,.11,"steel")
    s.box("계단실 키 큰 수납함",2.60,-3.27,.02,.43,.84,2.02,"steel",block=True)
    s.box("점검함 가장자리",3.28,-3.720,.69,.52,.049,.75,"base")
    s.box("점검구 문",3.28,-3.686,.72,.46,.034,.665,"h6_bluegrey")
    for i in range(6):
        s.box("점검구 환기살",3.28,-3.657,.77+i*.073,.41,.017,.017,"steel")
    for dx in (-.14,.03,.14):
        s.box("점검구 계기창",3.28+dx,-3.652,1.28,.052,.018,.058,"black")
    slab=(LIFT_END-HALF_WIDTH)/5
    for i in range(5):
        v=HALF_WIDTH+(i+.5)*slab
        s.box("승강장 돌 마감",1.52,v,.09,.09,slab-.009,2.80,"hall6_wall")
        s.box("승강장 왼쪽 나무 벽판",-1.51,v,.11,.10,slab-.009,2.79,"wood",block=True)
    lift_door(s,1.42,5.78,(-1,0),1.30)
    s.panel("승강기 표지",1.31,5.78,2.35,.53,.2,(-1,0),"lift")
    s.box("승강장 회색 점검문",1.454,3.06,.29,.06,1.16,1.82,"h6_duct")
    for offset in (-.292,.292):
        s.box("점검문 양쪽 회색 문짝",1.416,3.06+offset,.32,.022,.575,1.75,"base")
        s.box("점검문 한 쌍 손잡이",1.391,3.06+offset*.18,.99,.035,.044,.069,"steel")
    s.box("승강장 흰 천장",0,5.32,2.91,3.1,5.20,.13,"white")
    s.box("승강장 목벽 위 낮은 천장",-1.13,5.40,2.79,.80,5.00,.13,"white")
    for u,r in ((.30,.067),(.54,.083),(.77,.092),(1.03,.072),(1.27,.10)):
        s.rod("승강장 앞 노출배관",(u,.74,3.02),(u,2.77,3.02),r,"h6_duct",sides=12)
    for v in (1.32,1.79,2.25,2.58):
        s.box("승강장 전선 사다리",0,v,2.94,3.06,.031,.066,"steel")
    for i in range(17):
        s.box("승강장 전선 사다리 가로대",-1.46+i*.18,2.415,2.938,.025,.34,.028,"h6_duct")
    horizontal_bar(s,"교차부 붉은 등기구",(-1.51,1.21),(-.72,1.57),2.79,.15,.102,"red")
    horizontal_bar(s,"교차부 등기구 확산판",(-1.49,1.22),(-.74,1.56),2.783,.108,.011,"light")
    s.box("승강장 천장 경계보",0,2.67,2.79,3.10,.15,.23,"black")
    for v in (3.23,4.36,5.48,6.60,7.46):recessed_light(s,-1.23,v,2.793)
    for v in (4.42,6.37,7.55):recessed_light(s,.90,v,2.911)
    s.box("파란 음료 자판기",-1.14,5.82,.035,.65,.83,1.76,"blue",block=True)
    pepsi_side(s,"복도에서 보는 자판기 상표",-1.14,5.392,.13,.62,1.55,(0,-1))
    s.box("자판기 검은 바닥받침",-1.14,5.82,.016,.61,.79,.086,"black")
    vending_front(s,"자동판매기 상품면",-.801,5.82,.105,.72,1.62,(1,0),theme="hall6")
    s.box("승강장 점자 블록",1.04,5.78,.008,.46,1.12,.013,"yellow")
    s.box("복도 중앙 유도 블록",6.03,.57,.008,.31,.31,.009,"yellow")
    for i in range(3):
        for j in range(7):
            u=.91+i*.12;v=5.32+j*.153
            s.rod("점자 돌기",(u,v,.021),(u,v,.029),.021,"yellow",sides=8)
    finish(s,[0,0,0],[outside("6호관 농구장 쪽 현관",[-3.35,-8.01,90],
                               [-144.55,12.70,-110.94,-2.918426],3,"field",key="h6-court")],
           "49–54","6호관 중앙 복도")

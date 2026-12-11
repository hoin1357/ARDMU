"""Visible surfaces at the entrances and the street between halls 3, 4 and 5."""
import math
import random
from pathlib import Path

import bpy
from survey_geometry import Space, image_node, material


ASSETS = Path(__file__).with_name("survey_outdoor_assets")


def finishes():
    for path in sorted(ASSETS.glob("alley-*.jpg")):
        name = path.stem.removeprefix("alley-")
        mat = material("alley_" + name)
        node = mat.node_tree.nodes.get("Principled BSDF")
        tex = image_node(mat, path)
        mat.node_tree.links.new(tex.outputs["Color"], node.inputs["Base Color"])
        fine_glass = any(k in name for k in ("glaze", "blueglass", "bluevent", "window", "inner_leaf", "bridge_glass"))
        node.inputs["Roughness"].default_value = .29 if fine_glass else .82
        if fine_glass:
            node.inputs["Coat Weight"].default_value = .31
    tones = {"blueframe":"397f9f", "porcelain":"c9c5b8", "granite":"a29f94",
             "anthracite":"30363b","darkgreen":"40543c","sage":"647448","drygreen":"7d7652",
             "silver":"b5b6b1","greypanel":"b9babc","facadegray":"a5a6a5","joint":"67696c",
             "basket_dark":"5e5c53","railred":"893d3c", "cobalt":"373b89","nonslip":"b39454"}
    for key,color in tones.items():
        mat=material("alley_"+key)
        node=mat.node_tree.nodes.get("Principled BSDF")
        rgb=[((int(color[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]
        node.inputs["Base Color"].default_value=(*rgb,1)
        node.inputs["Roughness"].default_value=.41 if key in ("blueframe","silver","cobalt") else .76


def tactile(s,u,v,width,depth,mode="line",base=.018):
    s.box("보행 유도 타일",u,v,base,width,depth,.011,"alley_nonslip")
    if mode=="dots":
        for i in range(max(1,round(width/.065))):
            for j in range(max(1,round(depth/.065))):
                x=u-width/2+.034+i*.065; y=v-depth/2+.034+j*.065
                s.rod("점자 돌기",(x,y,base+.011),(x,y,base+.019),.014,"yellow",sides=6)
    else:
        along=depth>width
        for i in range(4):
            offset=(i-1.5)*.061
            s.box("유도 타일 선형 돌기",u+(offset if along else 0),v+(0 if along else offset),base+.011,
                  .018 if along else width-.03,depth-.03 if along else .018,.009,"yellow")


def lift_landing_handrails(s):
    """Survey 04: two short stainless rails on the lift-side part of the slab."""
    # The door aperture stops at U=-.955. Keep the inboard rail beyond its
    # jamb and the route through the middle of the unchanged slab clear.
    # Foot positions and heights use the existing slab as scale, not a survey.
    silver = "alley_silver"
    cap = .043
    for side, v, a, b, height, posts in (
        ("유리탑 쪽", .32, -2.19, -1.085, .89, (-2.10, -1.15)),
        ("보도 쪽", 1.86, -2.19, -.45, .90, (-2.10, -1.32, -.53)),
    ):
        z = cap + height
        hand = side + " 짧은 손스침"
        stem = side + " 지주와 바닥 고정부"
        arch = ((a, z-.103), (a, z-.048), (a+.018, z-.014), (a+.048, z),
                (b-.048, z), (b-.018, z-.014), (b, z-.048), (b, z-.103))
        for (u,h),(u1,h1) in zip(arch,arch[1:]):
            s.rod(hand, (u,v,h), (u1,v,h1), .019, silver, sides=10)
        for u in posts:
            s.box(stem, u, v, cap, .095, .079, .011, silver)
            s.box(stem, u, v, cap+.010, .035, .036, height-.023, silver)
        for key in (hand, stem):
            s.part_properties[key] = {"photo_reference_id":"survey-04",
                                      "measurement_status":"photo_estimate"}


def entrance4(roots):
    # Local U points along the front to the visitor's right, V leads into the hall.
    s=Space(roots,"H4","01번 정문 바깥 안내대와 송수구",(-46.30,52.60,12.94),90)
    s.box("현관 앞 판석",0,-1.42,-.066,7.24,2.78,.062,"stone","walk_surface")
    s.box("입구 왼쪽 흰 타일벽",-3.55,-1.35,.04,.12,2.58,2.47,"alley_porcelain")
    for i in range(21):
        s.box("잔타일 세로 줄눈",-3.483,-2.62+i*.125,.07,.009,.006,2.40,"base")
    for i in range(11):
        s.box("잔타일 수평 줄눈",-3.483,-1.35,.11+i*.23,.009,2.55,.006,"base")
    s.box("송수구 아래 흰 벽돌 턱",-3.37,-1.67,.005,.38,2.74,.57,"chalk")
    s.box("송수구 돌 두겁",-3.36,-1.67,.576,.43,2.77,.07,"alley_granite")
    for j in range(5):
        v=-2.56+j*.43
        s.rod("송수구 원형 배관",(-3.20,v,.38),(-3.04,v,.38),.075,"black",sides=12)
        for dv in (-.061,.061):
            s.rod("송수구 적색 마개",(-3.07,v+dv,.371),(-3.015,v+dv,.371),.037,"alley_railred",sides=10)
    s.box("안내대 받침",-2.42,-.68,.004,.57,.45,.075,"alley_granite")
    s.box("안내대 기둥",-2.42,-.68,.08,.20,.17,.96,"alley_silver")
    a,b=-2.82,-2.02
    s.face("안내대 사진 표면",[(a,-.967,1.015),(b,-.967,1.015),(b,-.56,1.253),(a,-.56,1.253)],
           "alley_kiosk",uv=[(0,0),(1,0),(1,1),(0,1)])
    for u in (a,b):
        s.rod("안내대 측면 프레임",(u,-.97,1.014),(u,-.56,1.254),.018,"alley_silver")
    tactile(s,0,-1.81,.32,2.13)
    tactile(s,0,-.62,1.66,.31,"dots")
    tactile(s,-2.42,-1.23,.58,.27,"dots")
    for j in range(36):
        s.box("현관 차양 아래 세로 루버",-3.56+j*.203,-1.34,2.83,.047,2.60,.095,"alley_porcelain")
    s.finish()

    s=Space(roots,"H4","04번 승강기 현관 앞의 판석과 안전봉",(-54.9,89.31,12.75))
    # The near return seen to the left of photo 04 is warm aggregate render with
    # a muted green belt. Leave the entire 3.35 m glazed frame free on both sides.
    cream=material("alley_warm_render")
    cream.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(.465,.409,.300,1)
    belt=material("alley_greenbelt")
    belt.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(.196,.245,.237,1)
    s.box("현관 옆 황토색 외벽",3.05,.051,.025,2.38,.065,5.50,"alley_warm_render")
    s.box("현관 옆 녹회색 띠",3.05,.089,2.69,2.39,.016,.67,"alley_greenbelt")
    s.box("모서리 황토색 돌아간 면",4.28,-.93,.03,.085,2.06,5.49,"alley_warm_render")
    s.box("모서리 녹회색 띠",4.33,-.93,2.69,.017,2.08,.67,"alley_greenbelt")
    s.box("승강기 현관 흰 금속 차양",0,.55,2.66,3.59,1.16,.235,"alley_silver")
    for j in range(80):
        s.box("작은 차양 전면 골",-1.745+j*.044,1.142,2.665,.018,.018,.222,"alley_porcelain")
    for u in (-1.26,0,1.26):
        s.rod("차양 매입등",(u,.95,2.644),(u,.95,2.662),.043,"light",sides=12)
    s.box("승강기 현관 낮은 판석참",0,1.01,-.012,4.60,2.02,.055,"stone","walk_surface")
    for side in (-1,1):
        s.box("현관 판석참 옆 표시",side*2.26,1.01,.045,.034,1.92,.006,"yellow")
    s.box("판석참 바깥쪽 표시",0,1.99,.045,4.50,.03,.006,"yellow")
    s.rod("주황 탄성 안전봉",(2.05,1.74,.053),(2.05,1.74,.86),.046,"orange",sides=12)
    s.rod("탄성 안전봉 바닥 플랜지",(2.05,1.74,.052),(2.05,1.74,.08),.105,"orange",sides=12)
    for z in (.56,.67):s.rod("안전봉 반사띠",(2.05,1.74,z),(2.05,1.74,z+.042),.047,"alley_silver",sides=12)
    lift_landing_handrails(s)
    s.finish()


def alleys(roots):
    s=Space(roots,"SITE","02·03·05번 연결교 바로 밑 포장",(-44,78,12.76))
    left,right=-1.96,2.37
    s.face("주황 벽 앞 황갈색 포장",[(left,-11.4,0),(right,-11.4,0),(right,11.85,0),(left,11.85,0)],
           "alley_alley_pavers","walk_surface",[(0,0),(4.33/1.04,0),(4.33/1.04,23.25/.85),(0,23.25/.85)])
    s.box("벽 바로 밑 회색 경계석",2.29,.2,.004,.16,23.25,.033,"alley_granite")
    s.box("반대편 벽의 짙은 보도",-2.18,.2,-.011,.40,23.25,.055,"asphalt","walk_surface")
    for v in (-3.85,2.15,6.30):
        s.box("배수 격자 테두리",.05,v,.006,.68,.48,.012,"alley_basket_dark")
        for j in range(15):
            s.box("배수 격자 홈",-.251+j*.043,v,.019,.014,.42,.006,"alley_joint")
    for v in (2.46,5.04):
        s.rod("주황 벽 수직 우수관",(2.289,v,.17),(2.289,v,7.1),.042,"alley_silver",sides=10)
        s.rod("우수관 하부 토출부",(2.289,v,.19),(2.20,v,.09),.044,"alley_silver")
    for y in (2.43,5.18):
        # Light and vertical mullions inside the single photographed stack. Each
        # sampled pane belongs to the bridge itself, and contains no sky backdrop.
        n=(0,-1) if y<3.8 else (0,1)
        for z in (3.4,7.45,11.5):
            for j in range(8):
                s.panel("교량 창에 반사되는 빛",-2.285+j*.65,y,z+.984-.08,.575,1.49,n,"alley_bridge_glass")
    s.finish()

    # In 02 the opposite side of the passage is the windowed grey elevation
    # of Hall 4. A band-only LOD on that end left a continuous white blind wall.
    s=Space(roots,"H4","02번 연결교 맞은편 회색 외벽",(-46.20,66.82,12.68),90)
    s.box("회색 기층",9.69,0,.08,19.38,.065,9.62,"alley_facadegray")
    for z in (3.07,6.29,9.52):
        s.box("층 사이 돌출 수평띠",9.69,-.11,z,19.38,.26,.20,"alley_porcelain")
    for row,z in enumerate((.71,3.83,7.08)):
        for u in (1.24,4.02,6.79,9.56,12.33,15.10,17.87):
            s.box("창 주위 어두운 벽감",u,-.061,z,1.88,.08,1.42,"alley_joint")
            s.box("창 주위 흰 테두리",u,-.108,z+.035,1.82,.027,1.35,"alley_silver")
            for du in (-.442,.442):
                s.panel("은색 창틀 사이 유리",u+du,-.126,z+.088,.831,1.227,(0,-1),"alley_rear_window")
            s.box("돌 창턱",u,-.14,z-.022,1.99,.27,.085,"alley_porcelain")
            if row==0:
                for j in range(9):
                    s.rod("저층 창의 가는 세로 봉",(u-.80+j*.20,-.206,z+.09),
                          (u-.80+j*.20,-.206,z+1.30),.009,"alley_silver",sides=5)
    s.finish()


def shrub(s,rx,ry,z,size,rng,tall=False):
    """Small closed clusters rather than camera-facing photos of a whole tree."""
    radius=size*(.37 if tall else .63)
    height=size*(1.5 if tall else .85)
    count=7
    for layer in range(3):
        rr=radius*[.71,1,.52][layer];zz=z+height*[.11,.48,.82][layer]
        np=[]
        for k in range(count):
            a=math.tau*(k+.12*(layer%2))/count
            r=rr*rng.uniform(.89,1.10)
            np.append((rx+r*math.cos(a),ry+r*math.sin(a),zz+height*rng.uniform(-.064,.064)))
        if layer:
            for j in range(count):
                s.face("화단 관목 잎덩이",[last[j],last[(j+1)%count],np[(j+1)%count],np[j]],
                       rng.choice(("alley_darkgreen","alley_sage","alley_drygreen")))
        last=np
    for j in range(count):
        s.face("화단 관목 잎끝",[last[j],last[(j+1)%count],(rx,ry,z+height)],"alley_sage")


def studio(roots):
    root=roots["H5"]
    # Reuse the measured building line and retain the upper floors. The old tour
    # frame had two incompatible ground-floor frontages on this one physical wall.
    for ob in list(root.children_recursive):
        part=ob.get("부위","")
        if not ob.get("스튜디오 사진 정합") or not part.startswith("후퇴한 남동측 스튜디오"):continue
        if any(word in part for word in ("상층","윗창의","하부 두 창","세로 벽감")):continue
        mesh=ob.data
        bpy.data.objects.remove(ob,do_unlink=True)
        if not mesh.users:bpy.data.meshes.remove(mesh)
    x,y=-34.23,98.76
    angle=math.degrees(math.atan2(95.80-y,-19.29-x))
    s=Space(roots,"H5","07·09·10번 피디랩 스튜디오 저층 입면",(x,y,12.68),angle)
    s.face("입구층 붉은 벽돌",[(0,-.11,.01),(15.15,-.11,.01),(15.15,-.11,3.10),(0,-.11,3.10)],
           "alley_studio_brick",uv=[(0,0),(15.15/.79,0),(15.15/.79,3.09/.72),(0,3.09/.72)])
    for start in (.44,3.79):
        s.box("두 저층 창의 깊은 테두리",start+1.46,-.22,.85,2.98,.22,1.97,"alley_blueframe")
        for k in range(2):
            u=start+.73+k*1.45
            s.panel("푸른 창틀 안 윗유리",u,-.338,1.47,1.37,1.27,(0,-1),"alley_studio_blueglass")
            for du in (-.337,.337):
                s.panel("푸른 창틀 안 환기창",u+du,-.338,.95,.615,.40,(0,-1),"alley_studio_bluevent")
    s.box("파란 창 상부 회색 인방",3.68,-.29,2.83,7.34,.46,.32,"base")
    # Visible green planter below the blue windows, with a rounded shrub and
    # the staked young trees in photograph 07. Its kerb stops at the glass door.
    s.box("저층 창 앞 흙",3.72,-.78,.01,7.27,1.12,.09,"earth")
    s.box("화단 돌 테두리",3.71,-1.35,.00,7.30,.115,.14,"alley_granite")
    s.box("화단 옆 돌 테두리",7.30,-.81,.00,.10,1.17,.14,"alley_granite")
    rng=random.Random(907)
    for u in (.98,4.11):
        s.rod("소교목 줄기",(u,-.86,.11),(u+.04,-.82,2.46),.041,"oak")
        for ang in (0,2.1,4.2):
            s.rod("어린 나무 지주",(u+.43*math.cos(ang),-.83+.43*math.sin(ang),.10),
                  (u,-.83,1.41),.035,"wood")
        for h in (1.18,1.69,2.12):shrub(s,u,-.84,h,.79 if h<2 else .57,rng,tall=True)
    shrub(s,5.43,-.91,.09,1.5,rng)
    for j in range(24):shrub(s,rng.uniform(.31,7.06),rng.uniform(-1.25,-.68),.09,rng.uniform(.17,.36),rng)

    left,right=7.64,14.76
    width=right-left
    s.box("검은 유리 현관 틀",(left+right)/2,-.43,.09,width,.62,2.70,"alley_anthracite")
    materials=["studio_glaze_a","studio_glaze_b","studio_glaze_c","studio_glaze_a",
               "studio_glaze_gold","studio_inner_leaf","studio_glaze_b"]
    at=[0,.12,.27,.43,.53,.65,.82,1]
    for i,(a,b) in enumerate(zip(at,at[1:])):
        u=left+width*(a+b)/2;w=(b-a)*width
        s.panel("반사와 노란 안쪽 문이 보이는 유리",u,-.749,.16,w-.067,2.53,(0,-1),"alley_"+materials[i])
    for f in at:
        s.box("검은 세로 유리틀",left+f*width,-.758,.085,.051,.075,2.66,"alley_anthracite")
    for f in (.272,.289,.814,.838):
        u=left+f*width
        s.rod("스튜디오 유리문 손잡이",(u,-.84,.77),(u,-.84,1.93),.020,"metal",sides=10)
    s.box("유리 앞 낮은 돌 문턱",11.19,-.77,.006,7.66,1.35,.095,"stone","walk_surface")
    s.box("긴 은빛 차양",11.11,-.91,2.82,8.34,1.67,.66,"alley_silver")
    s.panel("차양의 실제 PDLAB 글자",8.33,-1.751,2.849,2.72,.594,(0,-1),"alley_studio_letters")
    for u in [7.04,8.17,9.33,10.49,11.65,12.81,13.97,15.14]:
        s.box("차양에 난 얇은 세로 줄눈",u,-1.753,2.842,.012,.008,.618,"base")
    s.box("스튜디오 차양 안 짙은 하부",11.11,-.91,2.798,8.28,1.63,.027,"alley_anthracite")
    # Small excluded-equipment cabinet and pedestal round ashtray seen in 10–11.
    s.box("옆면의 금속 보관함",15.42,-.34,.07,.57,.53,1.13,"alley_silver")
    for z in (.35,.60,.93):s.box("보관함 황색 띠",15.42,-.616,z,.57,.012,.023,"yellow")
    s.rod("안내대 바닥판",(15.4,-.90,.01),(15.4,-.90,.04),.185,"alley_silver",sides=20)
    s.rod("안내대 기둥",(15.4,-.90,.04),(15.4,-.90,.51),.034,"steel",sides=12)
    s.rod("원형 재떨이",(15.4,-.90,.51),(15.4,-.90,.55),.154,"alley_silver",sides=20)
    s.finish()


def main_entry5(roots):
    # Same facade baseline as the measured red-brick south wall. Its actual blue
    # 5 is a freestanding solid already in the file; the brick and glazed plinth
    # are slipped behind that solid instead of painting another numeral.
    start=(-60.95,99.14)
    angle=math.degrees(math.atan2(93.50-start[1],-35.97-start[0]))
    s=Space(roots,"H5","08번 5호관 출입구의 벽돌 모서리",(*start,12.68),angle)
    s.face("파란 5 뒤 벽돌 기단",[(22.05,-.19,0),(25.51,-.19,0),(25.51,-.19,1.74),(22.05,-.19,1.74)],
           "alley_studio_brick",uv=[(0,0),(4.38,0),(4.38,2.42),(0,2.42)])
    s.face("옆으로 돌아가는 벽돌 기단",[(25.51,-.19,0),(25.51,1.92,0),(25.51,1.92,1.74),(25.51,-.19,1.74)],
           "alley_studio_brick",uv=[(0,0),(2.67,0),(2.67,2.42),(0,2.42)])
    s.box("창 아래 밝은 인방",23.78,-.25,1.74,3.55,.32,.16,"alley_porcelain")
    s.box("모서리 옆 인방",25.47,.87,1.74,.27,2.26,.16,"alley_porcelain")
    for i in range(3):
        u=22.11+i*1.12+.55
        s.panel("기단 상부 창",u,-.235,1.91,1.06,1.67,(0,-1),"alley_rear_window")
        s.box("기단 창 은색 프레임",u-.54,-.248,1.89,.054,.056,1.74,"alley_silver")
        s.box("기단 창 상하 프레임",u,-.25,2.98,1.11,.064,.052,"alley_silver")
    s.box("수직 선홈통",21.85,-.262,.19,.091,.09,3.55,"alley_silver")
    s.rod("홈통 배수 끝",(21.85,-.262,.22),(21.85,-.411,.08),.054,"alley_silver")
    s.box("5호관 현관 석재 앞마당",20.13,-.86,-.031,4.23,1.52,.071,"stone","walk_surface")
    tactile(s,19.94,-1.13,1.50,.31,base=.043)
    tactile(s,19.94,-2.11,1.62,.32,base=.002)
    s.finish()


def rear3(roots):
    s=Space(roots,"H3","06·11~13번 건물 뒤편 아스팔트와 외장",(-38,89.85,12.64))
    # The north facade steps towards the fence at building U=51.36–62.55.
    for a,b,wall in ((0,51.36,.03),(51.36,62.55,2.30),(62.55,98,.03)):
        za=.010+a*.00018;zb=.010+b*.00018
        top=5.06
        s.face("건물과 담장 사이 아스팔트",[(a,wall,za),(b,wall,zb),(b,top,zb),(a,top,za)],"asphalt","walk_surface")
    # Wider approach in front of the H5 studio; beyond its right-hand corner
    # the same asphalt passes between a low kerb and the silver then black fence.
    s.face("스튜디오 앞 아스팔트",[(0,4.90,.017),(19.1,4.90,.017),(19.1,5.96,.017),(0,9.73,.017)],"asphalt","walk_surface")
    for a,b in ((1.0,44.1),(49.9,51.35)):
        s.box("창 밑 정사각 바닥타일",(a+b)/2,.64,.012,b-a,1.16,.038,"alley_porcelain","walk_surface")
        for j in range(math.ceil((b-a)/.23)):
            s.box("흰 보도 타일 줄눈",a+j*.23,.64,.05,.008,1.16,.0035,"base")
        for j in range(6):
            s.box("흰 보도 타일 가로줄",(a+b)/2,.079+j*.23,.05,b-a,.008,.0035,"base")
    # Flat panels below the older aerial survey's first identifiable window row.
    # Keep the central user-confirmed exit open at world X 9.5.
    for a,b in ((3.0,44.8),(50.1,51.3)):
        s.box("1층 회색 금속판 바탕",(a+b)/2,.107,.055,b-a,.085,4.59,"alley_facadegray")
        for j in range(math.ceil((b-a)/1.23)):
            s.box("외장판 세로 줄눈",a+j*1.23,.154,.065,.012,.006,4.56,"alley_joint")
        for j in range(9):
            s.box("외장판 수평 줄눈",(a+b)/2,.155,.18+j*.535,b-a,.006,.011,"alley_joint")
    # The lower storeys visible in 13 have silver cassette panels. Keep the
    # existing surveyed window centres on the upper floor, including its spacings.
    s.box("2층 은회색 판재 바탕",23.90,.095,3.43,41.80,.08,6.27,"alley_greypanel")
    for i in range(34):
        s.box("2층 판재 세로 줄눈",3.04+i*1.264,.14,3.43,.013,.008,6.27,"alley_joint")
    for i in range(12):
        s.box("2층 판재 수평 줄눈",23.90,.143,3.48+i*.555,41.80,.008,.013,"alley_joint")
    for px in (675,726,776,827,879,930,980,1030):
        u=102-px/11
        if not 4.3<u<44.0:continue
        for sill in (4.35,7.78):
            s.box("상층 창의 들어간 벽감",u,.15,sill,2.17,.08,1.61,"alley_joint")
            s.box("상층 창의 엷은 테두리",u,.194,sill+.035,2.08,.025,1.54,"alley_silver")
            for du in (-.50,.50):
                s.panel("상층 창 윗유리",u+du,.211,sill+.44,.942,1.065,(0,1),"alley_rear_window")
                s.panel("상층 창 아래 환기창",u+du,.211,sill+.095,.942,.285,(0,1),"alley_rear_window_low")
    for u in (5.65,9.85,14.09,19.13,23.98,29.22,33.82,39.32,42.74):
        s.box("낮은 창 개구의 회색 깊이",u,.17,.72,2.51,.20,1.57,"alley_joint")
        s.box("창의 은회색 프레임",u,.274,.749,2.39,.026,1.5,"alley_silver")
        for du in (-.584,.584):
            s.panel("창 위옆 실제 유리",u+du,.293,1.246,1.107,.942,(0,1),"alley_rear_window")
            s.panel("작은 아래 창",u+du,.294,.807,1.107,.365,(0,1),"alley_rear_window_low")
    for a,b in ((5.8,12.19),(16.9,35.57),(37.1,44.3)):
        s.box("사진 속 저층 연속 차양",(a+b)/2,.73,2.93,b-a,1.48,.34,"alley_greypanel")
        s.box("차양 어두운 아랫면",(a+b)/2,.77,2.896,b-a-.02,1.37,.036,"alley_joint")
        for j in range(math.ceil((b-a)/1.22)):
            s.box("차양 전면 이음",a+j*1.22,1.474,2.946,.009,.008,.30,"base")
    for u in (10.58,25.92,38.64):
        s.rod("배수관",(u,.279,.24),(u,.279,8.80),.042,"alley_silver",sides=10)
        s.rod("배수관 굽은 끝",(u,.279,.24),(u,.39,.094),.045,"alley_silver")
    # The silver access gates directly meet the studio corner, before the dark
    # slatted fence starts at world X=-14. They carry a small printed notice.
    s.box("은색 대문 낮은 경계석",21.45,5.00,.016,5.10,.23,.17,"alley_granite")
    for j in range(5):
        u=19.42+j*1.02
        s.box("타공 강판의 프레임",u,4.999,.178,1.018,.064,1.67,"alley_silver")
        s.face("은색 타공 대문",[(u-.49,4.961,.205),(u+.49,4.961,.205),(u+.49,4.961,1.82),(u-.49,4.961,1.82)],
               "alley_perforated_gate",uv=[(0,0),(2.65,0),(2.65,4.3),(0,4.3)])
        s.box("대문 세로 기둥",u-.50,5.00,.16,.053,.104,1.75,"steel")
    s.panel("은색 문 점검 안내판",20.02,4.947,.95,.41,.26,(0,-1),"alley_rear_warning")
    for u in (29.8,39.7):
        s.panel("가로 펜스에 붙은 안내",u,4.944,1.02,.285,.20,(0,-1),"alley_rear_warning")
    for u in (38.1,45.3):
        for v in (5.19,7.28):
            s.box("펜스 너머 차양 기둥",u,v,.05,.075,.081,2.12,"alley_anthracite")
    s.box("펜스 너머 짙은 차양",41.70,6.25,2.17,7.43,2.37,.093,"alley_anthracite")
    # The small two-wheel handcart stands against the louvres in photos 11 and 12.
    u,v=29.45,4.40
    s.box("손수레 목제 적재함",u,v,.23,1.03,.59,.075,"oak")
    for du in (-.48,.48):
        s.box("손수레 끝판",u+du,v,.30,.043,.57,.23,"wood")
    for dv in (-.343,.343):
        for j in range(12):
            a=math.tau*j/12;b=math.tau*(j+1)/12
            p=(u+.133+.26*math.sin(a),v+dv,.29+.26*math.cos(a))
            q=(u+.133+.26*math.sin(b),v+dv,.29+.26*math.cos(b))
            s.rod("손수레 바퀴",p,q,.021,"black",sides=6)
            if j%2==0:s.rod("바퀴살",(u+.133,v+dv,.29),p,.008,"steel",sides=4)
    s.finish()


def apply(roots):
    finishes()
    entrance4(roots)
    alleys(roots)
    studio(roots)
    main_entry5(roots)
    rear3(roots)

    from photo_h35_exterior import apply_existing as correct_photographed_facades
    correct_photographed_facades(roots)
    from photo_h3_upper_exterior import apply_existing as correct_upper_rear_windows
    correct_upper_rear_windows(roots)

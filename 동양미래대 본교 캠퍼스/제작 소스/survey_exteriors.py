"""Photographed circulation and grounds at the places ringed on the overview."""
import math
from pathlib import Path
import bpy
from campus_dem import ground_z
from survey_geometry import Space, material
from survey_interiors import door

OUTDOOR = Path(__file__).with_name("survey_outdoor_assets")


def outdoor_materials():
    # PBR values apply only to the photographed exterior fixtures.
    surfaces={
        "rail8": ("9da5b1",.42,.32,1), "shelterframe": ("494c4b",.53,.51,1),
        "bronze_roof": ("694e42",.43,.10,.82), "bridgeglass": ("849799",.20,.25,.46),
        "bridgeframe": ("9b9992",.35,.58,1), "bridgepanel": ("d0d0cd",.48,.24,1),
        "fasciarib": ("c1c3bc",.46,.3,1), "stripstone": ("b1a399",.68,0,1),
        "stonewall": ("ffffff",.95,0,1),"notice": ("ffffff",.74,0,1),
        "rear4": ("ffffff",.30,.08,1),"polab": ("ffffff",.31,.08,1),
        "court-glass": ("ffffff",.26,.13,1), "orangeclad": ("ffffff",.51,.06,1),
        "stairtread": ("ffffff",.84,0,1), "stairconcrete": ("ffffff",.87,0,1),
    }
    for suffix,(rgb,roughness,metallic,alpha) in surfaces.items():
        mat=material("outdoor_"+suffix)
        node=mat.node_tree.nodes.get("Principled BSDF")
        color=[((int(rgb[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]
        node.inputs["Base Color"].default_value=(*color,1)
        node.inputs["Roughness"].default_value=roughness
        node.inputs["Metallic"].default_value=metallic
        node.inputs["Alpha"].default_value=alpha
        if alpha<1:
            mat.surface_render_method="DITHERED"
        if suffix in ("stonewall","notice","rear4","polab","court-glass","orangeclad","stairtread","stairconcrete"):
            path=OUTDOOR/(suffix+".jpg")
            tex=mat.node_tree.nodes.new("ShaderNodeTexImage")
            tex.image=bpy.data.images.load(str(path),check_existing=True)
            if not tex.image.packed_file:tex.image.pack()
            mat.node_tree.links.new(tex.outputs["Color"],node.inputs["Base Color"])
            if suffix=="stonewall":
                relief=mat.node_tree.nodes.new("ShaderNodeTexImage")
                relief.image=bpy.data.images.load(str(OUTDOOR/"stonewall-normal.jpg"),check_existing=True)
                relief.image.colorspace_settings.name="Non-Color"
                if not relief.image.packed_file:relief.image.pack()
                normal=mat.node_tree.nodes.new("ShaderNodeNormalMap")
                normal.inputs["Strength"].default_value=.78
                mat.node_tree.links.new(relief.outputs["Color"],normal.inputs["Color"])
                mat.node_tree.links.new(normal.outputs["Normal"],node.inputs["Normal"])


def segment(roots, owner, name, start, end):
    dx,dy=end[0]-start[0],end[1]-start[1]
    s=Space(roots,owner,name,start,math.degrees(math.atan2(dy,dx)))
    return s,math.hypot(dx,dy)


def sloped_path(s,length,width,rise,mat,divisions=8):
    for i in range(divisions):
        a,b=length*i/divisions,length*(i+1)/divisions
        za,zb=rise*i/divisions,rise*(i+1)/divisions
        s.face("보행 포장",[(a,-width/2,za),(b,-width/2,zb),(b,width/2,zb),(a,width/2,za)],mat,"walk_surface")


def rail(s,a,b,v,ha,hb,h=.98):
    count=max(1,math.ceil((b-a)/1.48))
    for i in range(count+1):
        t=i/count;u=a+(b-a)*t; z=ha+(hb-ha)*t
        s.rod("난간 지주",(u,v,z),(u,v,z+h),.034,"steel")
    for dz in (.38,h):
        s.rod("난간 손스침",(a,v,ha+dz),(b,v,hb+dz),.034,"metal")


def picket_rail(s,start,end,v,bottom,top):
    # The west stairs have light-painted round posts and closely spaced flat pickets (61–64).
    n=max(1,round((end-start)/1.65))
    for i in range(n+1):
        t=i/n;u=start+(end-start)*t;z=bottom+(top-bottom)*t
        s.rod("외부계단 난간 주기둥",(u,v,z),(u,v,z+1.03),.047,"outdoor_rail8")
        s.box("기둥 상부 캡",u,v,z+1.03,.109,.109,.021,"outdoor_rail8")
    for dz in (.15,1.01):
        s.rod("외부계단 연속 손스침",(start,v,bottom+dz),(end,v,top+dz),.028 if dz<1 else .041,"outdoor_rail8")
    spacing=.125
    for i in range(1,round((end-start)/spacing)):
        t=i*spacing/(end-start);z=bottom+(top-bottom)*t
        s.box("외부계단 세로 난간살",start+i*spacing,v,z+.14,.025,.022,.85,"outdoor_rail8")


def stairs(s,count,run,rise,width,base=0,start=0,sides="rail",door_clearance=0):
    for i in range(count):
        u=start+(i+.5)*run;h=base+(i+1)*rise
        s.box("계단 디딤",u,0,h-.165,run,width,.165,"stone","walk_step")
        s.box("계단 앞코",u-run/2+.032,0,h+.005,.06,width,.009,
              "yellow" if i in (0,count-1) else "base")
    if sides=="stone":
        # Number 39 shows solid low stone edging and an exposed rubble bank.
        for v in (-width/2,width/2):
            for i in range(count):
                h=base+(i+1)*rise
                s.box("석재 계단 옆 경계",start+(i+.5)*run,v,h-.19,run,.15,.34,"outdoor_stripstone")
    else:
        make_rail=picket_rail if sides=="picket" else rail
        for v in (-width/2,width/2):
            inset=door_clearance if v>0 else 0
            make_rail(s,start+inset,start+count*run-inset,v,
                      base+inset*rise/run,base+count*rise-inset*rise/run)


def canopy(s,u,v,z,w,d):
    for x in (u-w/2,u+w/2):
        for y in (v-d/2,v+d/2):
            s.box("차양 금속 기둥",x,y,z,.093,.093,2.64,"steel")
    for x in (u-w/2,u,u+w/2):
        s.box("차양 보",x,v,z+2.66,.09,d+.22,.1,"metal")
    for y in (v-d/2,v+d/2):
        s.box("차양 보",u,y,z+2.6,w+.26,.085,.1,"steel")
    s.box("채광 차양",u,v,z+2.74,w+.35,d+.3,.064,"glass")


def rear_brick_path(roots):
    from survey_north_repairs import BACK_START, BACK_END
    # 36–39. The bicycle shelter and short flights lie on the OUTER side of Hall 6.
    s,L=segment(roots,"LAND","6호관 뒤 벽돌 보행로와 자전거 거치대",
                BACK_START,BACK_END)
    sloped_path(s,L,2.55,1.0,"brick",28)
    # The narrow darker band in 33, 36 and 38 runs the length of the brickwork.
    s.face("벽돌길의 어두운 중앙 띠",[(0,-.24,.008),(L,-.24,1.008),(L,.11,1.008),(0,.11,.008)],"darkstone")
    # approach() builds the retaining wall and paving together at the
    # registered staircase grades. The shelter stands on that brick shoulder.
    u=10.671; z=u/L
    # November photo 36 and both aerial dates register the roof, separate from
    # the photographer on the brick lane. The canopy axis follows Hall 6.
    def roof(t):
        return -1.475-1.92*t,z+2.17+.115*math.sin(t*math.pi)-.17*t
    for x in (u-4.22,u-2.11,u,u+2.11,u+4.22):
        foot=x/L
        top=roof((-3.165+1.475)/-1.92)[1]
        s.box("거치대 사각 기둥",x,-3.165,foot-.006,.073,.073,top-foot+.006,"outdoor_shelterframe")
        for i in range(4):
            va,ha=roof(i/4);vb,hb=roof((i+1)/4)
            s.rod("차양의 가로 리브",(x,va,ha-.025),(x,vb,hb-.025),.026,"outdoor_shelterframe",sides=6)
        s.rod("차양 버팀대",(x,-3.165,z+1.74),(x,-2.765,z+2.10),.026,"outdoor_shelterframe")
    for t in (0,1):
        v,h=roof(t)
        s.box("차양 길이방향 테두리",u,v,h-.024,8.60,.072,.065,"outdoor_shelterframe")
    for i in range(8):
        va,ha=roof(i/8);vb,hb=roof((i+1)/8)
        s.face("갈색 반투명 차양",[(u-4.3,va,ha),(u-4.3,vb,hb),(u+4.3,vb,hb),(u+4.3,va,ha)],"outdoor_bronze_roof")
    for i in range(11):
        x=u-3.65+.72*i
        for dy in (0,.14):
            y=-1.845-dy
            base=x/L
            p=[(x,y,base+.06),(x,y-.22,base+.44),(x,y-.32,base+.58),(x,y-.50,base+.6),(x,y-.57,base+.53),(x,y-.65,base+.08)]
            for a,b in zip(p,p[1:]):s.rod("자전거 앞바퀴 거치 고리",a,b,.014,"metal",sides=6)
    for y in (-1.895,-2.595):
        a,b=u-4.085,u+4.085
        s.rod("거치대 하부 가로대",(a,y,a/L+.04),(b,y,b/L+.04),.029,"outdoor_shelterframe",sides=6)
    rail(s,4,L-6,1.33,.05,.94)
    s.finish()


def backcourt(roots):
    rear_brick_path(roots)
    s,L=segment(roots,"LAND","7호관 앞마당 진입 계단",(-151.4,135.3,13.84),(-146.1,149.9))
    stairs(s,45,L/45,(21.58-13.84)/45,2.35,sides="stone");s.finish()
    s=Space(roots,"H7","7호관 앞마당 표지와 담장 벤치",(-144.9,151.1,21.62),90)
    for u in (2.8,7.1,11.5):
        for x in (u-.69,u+.69):
            s.rod("벤치 주철 다리",(x,-2.5,.03),(x,-2.36,.42),.037,"outdoor_shelterframe")
            s.rod("벤치 주철 다리",(x,-1.94,.03),(x,-2.15,.43),.037,"outdoor_shelterframe")
            s.rod("벤치 등받이 받침",(x,-2.43,.35),(x,-2.59,.91),.031,"outdoor_shelterframe")
        for j in range(4):
            s.box("벤치 나무 좌판",u,-2.49+j*.14,.39,2.05,.102,.09,"oak")
        for j in range(3):
            s.box("벤치 등판 나무살",u,-2.51-j*.03,.57+j*.115,2.05,.062,.09,"oak")
    for i in range(8):
        s.box("앞마당 노란 노면 표시",1.6+i*.62,.8,.028,.24,1.87,.015,"yellow")
    rail(s,-.6,11.5,-3,0,0);s.finish()
    s,L=segment(roots,"LAND","7호관에서 농구장으로 내려오는 단",
                (-160.8,116.3,12.65),(-163.2,134.5))
    stairs(s,34,L/34,.158,2.46)
    # Photo 45 shows the enclosed overhead soffit and a low timber bench.
    s.box("농구장 방향 연결통로 금속 천장",L-1.9,0,7.91,4.02,3.42,.27,"outdoor_bridgepanel")
    for x in (L-3.4,L-2.2,L-1):
        s.box("금속 천장 패널 줄눈",x,0,7.901,.019,3.4,.012,"outdoor_shelterframe")
    for i in range(4):
        s.box("통로 옆 나무 벤치",L-1.35,1.53+i*.095,5.39,2.05,.078,.11,"oak")
    s.finish()
    # Photo 48 looks across the court from the northern foul lane. The tower
    # stands beyond the southern baseline, on the football-field side of the hoop.
    s=Space(roots,"LAND","농구장 끝 유리 출입 시설",(-163.5,74.2,12.66),167.5)
    for x in [-2.3,2.3]:
        s.box("코트 옆 유리벽",x,0,0,.09,2.2,2.75,"outdoor_bridgeglass")
    s.box("유리 출입 시설 뒤판",0,1.1,0,4.64,.1,2.77,"tint")
    canopy(s,0,0,0,4.75,2.38);door(s,0,-1.06,(0,-1),2.94)
    s.box("코트 옆 유리탑",1.34,.1,0,2.06,2.25,4.81,"outdoor_bridgeglass")
    s.panel("코트 옆 유리탑 반사",1.34,-1.04,.08,1.97,4.63,(0,-1),"outdoor_court-glass")
    for u in (.31,1.36,2.37):
        s.box("유리탑 세로 프레임",u,-1.059,0,.045,.063,4.82,"outdoor_bridgeframe")
    s.box("유리탑 옥개 테두리",1.34,.1,4.80,2.32,2.56,.14,"outdoor_shelterframe")
    s.finish()


def h8steps(roots):
    from survey_switchback import apply
    apply(roots)


def junctions(roots):
    s=Space(roots,"H4","3·4호관 사이 연결교와 게시판",(-44,78,12.68))
    for y in (3.8,):
        for z in (3.4,7.45,11.5):
            s.box("연결교 바닥",0,y,z,5.25,2.8,.37,"chalk")
            s.box("연결교 하부 띠",0,y,z+.35,5.25,2.78,.63,"outdoor_bridgepanel")
            for v in (y-1.33,y+1.33):
                side=1 if v>y else -1
                s.box("연결교 창",0,v,z+.96,5.25,.02,1.57,"outdoor_bridgeglass")
                for j in range(9):
                    x=-2.6+j*.65
                    s.box("연결교 세로 창틀",x,v,z+.92,.054,.085,1.66,"outdoor_bridgeframe")
                for h in (.94,2.29,2.51):
                    s.box("연결교 수평 프레임",0,v,z+h,5.25,.085,.047,"outdoor_bridgeframe")
                for x in (-1.96,-.65,.65,1.96):
                    s.box("금속 하부 띠 세로 줄눈",x,y+side*1.397,z+.36,.017,.011,.61,"base")
            s.box("연결교 상부",0,y,z+2.53,5.27,2.83,.18,"chalk")
    # Orange weather panels in the two reverse views of the same passage (02 and 05).
    s.box("연결통로 외장패널 줄눈 바탕",2.42,-.65,.08,.064,20.7,11.87,"base")
    for row in range(22):
        for col in range(15):
            s.panel("통로 옆 주황 외장판",2.381,-10.32+col*1.38,.10+row*.534,
                    1.365,.522,(-1,0),"outdoor_orangeclad")
    s.box("외장판 중간 금속 띠",2.365,-.65,3.69,.056,20.72,.23,"outdoor_bridgeframe")
    # The two blue boards are on opposite sides of the same bridge doorway in 03 and 05.
    for center in (-2.0,7.18):
        for y in (center-1.45,center+1.45):
            s.box("파란 게시판 기둥",2.11,y,0,.093,.105,1.64,"blue")
            s.box("게시판 파란 받침",2.11,y,0,.265,.22,.085,"blue")
        s.box("게시판 테두리",2.11,center,.43,.105,3.02,1.25,"blue")
        s.panel("연결통로 게시물",2.054,center,.49,2.90,1.105,(-1,0),"outdoor_notice")
    for y in (-7.2,-3.0,1.3,5.5,9.6):
        x=-1.82
        s.rod("통로 진입 볼라드",(x,y,.022),(x,y,.70),.046,"black",sides=12)
        for h in (.31,.48,.63):
            s.rod("볼라드 반사 띠",(x,y,h),(x,y,h+.042),.047,"yellow",sides=12)
    s.finish()
    s=Space(roots,"H4","운동장 보도 쪽 4호관 후문",(-66.3,51.1,12.71),90)
    s.box("후문 고정식 금속 차양",0,1.18,2.53,5.03,2.52,.31,"outdoor_fasciarib")
    for i in range(117):
        s.box("차양 전면 세로 골",-2.49+i*.043,2.453,2.536,.021,.022,.306,"outdoor_fasciarib")
    s.box("차양 밑면 그늘",0,1.2,2.49,4.97,2.45,.04,"outdoor_shelterframe")
    door(s,0,.12,(0,1),3.88,2.40,leaf="tint")
    s.panel("후문 유리에 비친 실제 모습",0,.217,.06,3.88,2.29,(0,1),"outdoor_rear4")
    s.panel("차양 숫자 4",-2.23,2.471,2.56,.38,.25,(0,1),"h4door")
    for u in (-2.66,2.66):
        s.box("후문 옆 낮은 석재 단",u,1.05,0,.51,2.58,.39,"outdoor_stripstone")
    s.finish()
    # The photographic studio frontage, paved alley and perforated gate are generated
    # in survey_alley_repairs. The louvred fence starts AFTER that gate (photos 06–12).
    s=Space(roots,"H3","3호관 뒤편 펜스와 아스팔트",(-38,93.25,12.63))
    for u in range(24,98,3):
        s.box("뒤편 펜스 기둥",u,1.61,0,.086,.085,1.84,"steel")
        s.box("펜스 하부 콘크리트 턱",u+1.47,1.61,0,2.94,.18,.19,"concrete")
        for k in range(12):
            s.box("가로 루버 펜스",u+1.49,1.61,.26+k*.14,2.88,.052,.084,"outdoor_shelterframe")
    s.finish()


def plaza(roots):
    for owner,label,p,q,w,mat in [
        ("SITE","4호관과 도서관 사이 보행 포장",(-38.7,36.5,12.95),(-13.1,36.5),2.48,"paving"),
        ("SITE","1·2호관 사이 보도 띠",(60.6,36.1,12.96),(66.9,66.7),2.05,"paving")]:
        s,L=segment(roots,owner,label,p,q)
        sloped_path(s,L,w,0,mat);s.finish()
    # Street-side corners not covered by the indoor shots: follow the local ortho and DEM.
    # Individual triangular colour-mapped surfaces keep the real ground silhouette.
    texture=material("aerial_edge")
    p=Path(__file__).with_name("배치 대조")/"seoul2025.jpg"
    tex=texture.node_tree.nodes.new("ShaderNodeTexImage")
    tex.image=bpy.data.images.load(str(p),check_existing=True)
    if not tex.image.packed_file:tex.image.pack()
    texture.node_tree.links.new(tex.outputs["Color"],texture.node_tree.nodes.get("Principled BSDF").inputs["Base Color"])
    for label,polygon in [
        ("도서관 서측 지면",[(-4,12),(-5.3,3),(2.5,1.1),(4.4,10.8)]),
        ("도서관 경인로 쪽 비탈",[(4,1.2),(11,-5.4),(23,-6.4),(23,1.2)]),
        ("도서관 측면과 유리 연결부 사이",[(34.5,13.1),(35.1,8.1),(37.05,9.6),(37.05,14.7)]),
    ]:
        s=Space(roots,"LAND",label,(0,0,0))
        def point(i,j):
            a,b,c,d=polygon
            x=(1-j)*((1-i)*a[0]+i*b[0])+j*((1-i)*d[0]+i*c[0])
            y=(1-j)*((1-i)*a[1]+i*b[1])+j*((1-i)*d[1]+i*c[1])
            return x,y,ground_z(x,y)+.09
        for i in range(5):
            for j in range(5):
                quad=[point(i/5,j/5),point((i+1)/5,j/5),point((i+1)/5,(j+1)/5),point(i/5,(j+1)/5)]
                for idx in ((0,1,2),(0,2,3)):
                    pts=[quad[k] for k in idx]
                    if (pts[1][0]-pts[0][0])*(pts[2][1]-pts[0][1])<(pts[1][1]-pts[0][1])*(pts[2][0]-pts[0][0]):
                        pts.reverse()
                    uv=[((x+203.736473)/338.166697,(y+28.917435)/276.269047) for x,y,z in pts]
                    s.face("정사영상 지면",pts,"aerial_edge","walk_surface",uv)
        s.finish()


def apply(roots):
    import survey_alley_repairs
    import survey_north_repairs
    import survey_plaza_repairs
    import survey_road_pass
    import survey_skyline
    outdoor_materials()
    backcourt(roots)
    h8steps(roots)
    junctions(roots)
    plaza(roots)
    survey_alley_repairs.apply(roots)
    survey_north_repairs.apply(roots)
    survey_plaza_repairs.apply(roots)
    from survey_hq_ramp import apply as add_hq_plaza_ramp
    add_hq_plaza_ramp(roots)
    survey_road_pass.apply(roots)
    survey_skyline.apply(roots)

"""Interior side of the H5–H6 rear gate in photographs 30 through 35.

Local U runs between the two gateposts. Positive V points out to Jangteogol.
The gate leaves, piers and outside road already belong to campus_rear_gate.
"""
import math
from pathlib import Path

HERE = Path(__file__).parent
ASSETS = HERE / "survey_gate_assets"
ORIGIN = (-65.14, 119.64)
ANGLE = math.degrees(math.atan2(-1.93, 8.14))


def photo_assets():
    import csv
    from PIL import Image, ImageOps

    with (HERE / "photo-survey.tsv").open(encoding="utf8", newline="") as f:
        files = {int(row["id"]): HERE.parents[1]/row["file"]
                 for row in csv.DictReader(f, delimiter="\t")}
    # Points on one planar subject, clockwise from top left. The preview
    # coordinate system is included explicitly because source orientations differ.
    patches = {
        "notice_left": (32,(920,518),[(288,178),(405,165),(415,362),(300,368)],(208,312)),
        "notice_right": (32,(920,518),[(412,160),(539,150),(550,362),(424,365)],(208,312)),
        "info_glass": (35,(920,518),[(489,154),(666,132),(677,298),(498,305)],(350,268)),
        "info_brick": (35,(920,518),[(682,213),(777,207),(779,305),(690,315)],(166,164)),
        "fall_sign": (33,(670,377),[(47,231),(117,231),(118,265),(46,265)],(180,90)),
        "parking": (30,(355,630),[(5,446),(351,448),(350,589),(0,576)],(356,210)),
        "pipe_tag": (32,(920,518),[(140,296),(166,295),(166,314),(142,315)],(75,43)),
        "pier": (35,(920,518),[(146,225),(182,233),(180,278),(146,269)],(124,139)),
        "corner_metal": (31,(355,630),[(111,143),(159,139),(160,278),(109,273)],(182,400)),
        "corner_blue": (31,(355,630),[(162,139),(186,143),(188,260),(164,266)],(106,365)),
    }
    ASSETS.mkdir(exist_ok=True)
    for name,(number,(w,h),corners,size) in patches.items():
        with Image.open(files[number]) as source:
            im = ImageOps.exif_transpose(source).convert("RGB")
            points = [(x*im.width/w, y*im.height/h) for x,y in corners]
            # PIL takes top left, bottom left, bottom right, top right.
            quad = tuple(value for i in (0,3,2,1) for value in points[i])
            patch = im.transform(size,Image.Transform.QUAD,quad,Image.Resampling.BICUBIC)
            patch.save(ASSETS/(name+".jpg"),quality=91,subsampling=0,optimize=True)


def surfaces():
    from survey_geometry import image_node, material
    for key in ("notice_left","notice_right","info_glass","info_brick","fall_sign","parking","pipe_tag",
                "pier","corner_metal","corner_blue"):
        mat=material("rear_"+key)
        shader=mat.node_tree.nodes.get("Principled BSDF")
        tex=image_node(mat,ASSETS/(key+".jpg"))
        mat.node_tree.links.new(tex.outputs["Color"],shader.inputs["Base Color"])
        shader.inputs["Roughness"].default_value=.31 if key=="info_glass" else .79
    for key,colour,rough,metal in (
        ("painted_rail",(205,204,192),.47,.22),("drain",(78,81,79),.57,.4),
        ("traffic_red",(151,66,53),.89,0),("line",(217,205,180),.79,0),
        ("stripe",(193,156,73),.81,0),("casing",(193,188,168),.66,0),
        ("downpipe",(112,53,42),.66,.15),("boardpost",(138,153,158),.52,.19),
        ("wallpanel",(126,123,117),.53,.17),("roof",(85,92,100),.80,.11),
        ("housing",(198,193,180),.84,0),("solarframe",(167,166,154),.50,.32)):
        mat=material("rear_"+key)
        shader=mat.node_tree.nodes.get("Principled BSDF")
        rgb=tuple(((v/255+.055)/1.055)**2.4 for v in colour)
        shader.inputs["Base Color"].default_value=(*rgb,1)
        shader.inputs["Roughness"].default_value=rough
        shader.inputs["Metallic"].default_value=metal


class Pavement:
    """Drape paint and the access lane on the existing visible terrain facets."""
    def __init__(self, space, land):
        from mathutils import Vector
        from mathutils.bvhtree import BVHTree
        self.space=space
        self.trees=[]
        for ob in land.children_recursive:
            name=ob.get("부위","")
            if ob.type!="MESH" or not (name.startswith("지면 ·") or "문 앞 회색 진입면" in name):
                continue
            corners=[ob.matrix_world@Vector(v) for v in ob.bound_box]
            if (max(p.x for p in corners)<-103 or min(p.x for p in corners)>-55 or
                max(p.y for p in corners)<91 or min(p.y for p in corners)>132):continue
            mesh=ob.data
            tree=BVHTree.FromPolygons([ob.matrix_world@v.co for v in mesh.vertices],
                                      [f.vertices[:] for f in mesh.polygons],all_triangles=False)
            self.trees.append(tree)
        self.cache={}

    def __call__(self,u,v):
        key=(round(u,5),round(v,5))
        if key not in self.cache:
            from campus_dem import ground_z
            x,y,_=self.space.world(u,v,0)
            hits=(tree.ray_cast((x,y,16),(0,0,-1),7)[0] for tree in self.trees)
            self.cache[key]=max((h.z for h in hits if h is not None),default=ground_z(x,y))
        return self.cache[key]

    def patch(self,label,quad,mat,lift,grid=(1,1),unit=False):
        a,b,c,d=quad
        def uv(u,v):
            return tuple((1-v)*((1-u)*a[k]+u*b[k])+v*((1-u)*d[k]+u*c[k]) for k in (0,1))
        for j in range(grid[1]):
            for i in range(grid[0]):
                st=[(i/grid[0],j/grid[1]),((i+1)/grid[0],j/grid[1]),
                    ((i+1)/grid[0],(j+1)/grid[1]),(i/grid[0],(j+1)/grid[1])]
                points=[uv(u,v) for u,v in st]
                verts=[(u,v,self(u,v)+lift) for u,v in points]
                for ix in ((0,1,2),(0,2,3)):
                    self.space.face(label,[verts[k] for k in ix],mat,
                                    uv=[st[k] for k in ix] if unit else None)

    def rect(self,label,a,b,c,d,mat,lift,grid=(1,1),unit=False):
        self.patch(label,[(a,b),(c,b),(c,d),(a,d)],mat,lift,grid,unit)


def board_and_booth(s,g):
    # The existing model had a plain white footprint side at the guard window.
    # Follow the wall's registered angle and tile the real adjacent brick patch.
    v0,v1=-18.85,-3.20
    def side(v):return 8.54-.014*(v+3.1)
    low=12.5
    s.face("안내실이 붙은 서측 벽돌벽",[(side(v1),v1,low),(side(v0),v0,low),
           (side(v0),v0,low+8.8),(side(v1),v1,low+8.8)],"rear_info_brick",
           uv=[(0,0),((v1-v0)/.73,0),((v1-v0)/.73,8.8/.80),(0,8.8/.80)])
    # In the original the signboards sit on a grey return. End precisely at
    # the first glazed doorway and on the mesh corner that adjoins the grating.
    for col in range(4):
        va,vb=-13.11+col*1.38,-13.11+(col+1)*1.38
        for i in range(3):
            a,b=12.63+i*2.25,12.63+(i+1)*2.25-.012
            x0,x1=-.815-.023*(va+10),-.815-.023*(vb+10)
            s.face("쌍안내판이 있는 회색 복합판 벽",
                   [(x0,va,a),(x1,vb-.016,a),(x1,vb-.016,b),(x0,va,b)],"rear_wallpanel")
    # The H6 corner is u=-0.90,v=-7.58; the H5 brick return is u=8.59,v=-3.1.
    # The board is immediately left of the corner in 32. Separate its legs
    # from its panels so the open 30 cm foot clearance remains visible.
    u,v=-.70,-10.54
    z=g(u+.14,v)
    for k in (-1,0,1):
        s.box("쌍안내판 판걸이",u+.11,v+k*1.05,z,.081,.085,2.15,"rear_boardpost","walk_post")
    for k,key in [(-.525,"notice_left"),(.525,"notice_right")]:
        s.box("긁힌 아연 안내판",u+.12,v+k,z+.31,.056,.96,1.64,"metal")
        s.panel("후문 쌍안내판의 실제 앞면",u+.151,v+k,z+.31,.96,1.64,(1,0),"rear_"+key)
    for k in range(3):
        p=v-2.01-k*.23
        s.rod("회색 벽 연결송수관",(u-.03,p,z+.61),(u+.17,p,z+.61),.069,
              "metal" if k==2 else "rear_downpipe")
        s.rod("송수구 캡",(u+.17,p,z+.61),(u+.19,p,z+.61),.049,"metal")
    s.panel("송수관 흰 안내",u+.018,v-2.23,z+.74,.27,.145,(1,0),"rear_pipe_tag")
    # Window recessed in a brick reveal. The same real backboard also occurs
    # behind the pedestrian gate in 34; leave its central walking passage open.
    u,v=8.46,-5.05
    z=g(u-.36,v)
    s.box("경비창 벽돌 받침",u+.11,v,z-.015,.51,2.56,.94,"brick")
    s.panel("관찰한 경비실 창 아래 벽돌",u-.151,v,z+.01,2.53,.91,(-1,0),"rear_info_brick")
    s.box("경비창 기밀 테두리",u+.023,v,z+.91,.32,2.50,1.80,"rear_boardpost")
    s.panel("안내실 INFORMATION 유리와 아래 미닫이",u-.143,v,z+.96,2.35,1.68,(-1,0),"rear_info_glass")
    s.box("경비창 창턱",u-.008,v,z+.89,.48,2.66,.073,"rear_casing")
    s.box("경비창 직사각 차양",u-.20,v,z+2.69,1.27,3.15,.29,"rear_casing")
    s.rod("경비창 조명 목",(u-.61,v,z+2.68),(u-.61,v,z+2.55),.040,"steel")
    s.rod("경비창 작은 원형 유리등",(u-.61,v,z+2.54),(u-.61,v,z+2.66),.093,"lamp",sides=14)
    p=v-2.27
    s.rod("갈색 낙수관",(u+.01,p,z+.02),(u+.01,p,z+3.07),.077,"rear_downpipe")
    s.rod("차양 옆 수평 배관",(u+.01,p,z+3.06),(u+.01,v-.45,z+3.06),.061,"rear_downpipe")
    s.box("벽 부착 외함",u-.03,p,z+1.20,.26,.69,.62,"metal")
    for k in (1.00,1.14):
        s.rod("배관 표시띠",(u+.01,p,z+k),(u+.01,p,z+k+.05),.079,"rear_line")


def surface_marks(s,g):
    g.rect("후문 차량로 아스팔트",-.50,-20.5,8.28,-1.3,"asphalt",.022,(10,24))
    # The red pedestrian strip turns towards the left-hand building in 31.
    for a,b,c,d in ((-.39,-20.4,2.30,-14.4),(-.39,-15.73,4.23,-14.4)):
        g.rect("붉은 도막 보행띠",a,b,c,d,"rear_traffic_red",.04,(4,8))
    for a,b,c,d in ((-.4,-20.4,-.31,-15.75),(2.21,-20.4,2.30,-15.73),
                    (2.21,-15.83,4.23,-15.73),(4.14,-15.75,4.23,-14.4),
                    (-.40,-14.49,4.21,-14.4)):
        g.rect("보행띠 폭을 감싸는 백색선",a,b,c,d,"rear_line",.051)
    for i in range(10):
        v=-13.46+i*1.15
        for u,side in [(-.16,1),(6.37,-1)]:
            g.patch("후문 노란 사선 경계",[(u,v),(u+1.30,v+.28*side),(u+1.30,v+.68+.28*side),(u,v+.68)],
                    "rear_stripe",.047,(2,2))
    # The small upright barrier in 34 and 35 stands just inside the pedestrian pier.
    z=g(5.94,-.92)
    s.box("차단기 돌 받침",5.94,-.92,z,.40,.42,.085,"chalk","walk_fixture")
    s.box("노란 차단기 본체",5.94,-.92,z+.083,.27,.32,.99,"yellow","walk_fixture")
    s.box("차단기 검은 덮개",5.94,-.92,z+1.066,.29,.337,.105,"black")
    s.rod("세워 놓은 차단기 봉",(5.95,-.88,z+1.14),(5.95,-.88,z+4.25),.024,"rear_line")
    for dz in (1.37,2.43,3.50):
        s.rod("봉의 주황 반사띠",(5.95,-.88,z+dz),(5.95,-.88,z+dz+.23),.026,"orange")
    # H5-side raised strip is visible from the length of the access aisle.
    for j in range(20):
        a,b=-18.72+j*.78,-18.72+(j+1)*.78
        g.rect("경비실 앞으로 이어진 보도",7.17,a,8.56,b,"basket_paving",.136,(2,1))
        s.box("경비실 보도 턱",7.18,(a+b)/2,g(7.18,(a+b)/2)+.009,.12,.785,.124,"concrete")


def parking_and_canopy(s,g):
    # The blue accessible bay and white roof are also visible where the red
    # aisle returns on the 2025 orthophoto, south of the gate in photograph 30.
    ua,ub,va,vb=4.4,8.15,-30.0,-26.0
    g.patch("후문 진입 전 청색 장애인 주차 표시",[(ub,vb),(ua,vb),(ua,va),(ub,va)],
            "rear_parking",.055,(4,6),True)
    for x in (ua,ub):
        g.rect("장애인면 백색선",x-.045,va,x+.045,vb,"rear_line",.060,(1,4))
    g.rect("주차면 앞 백색선",ua,vb-.042,ub,vb+.042,"rear_line",.060,(4,1))
    # Photograph 30 shows the open metal-and-glass canopy next to the entrance
    # down to the lower level. Only its top landing is represented here.
    u,v,z=11.45,-32.55,g(8.7,-31.1)
    w,d=4.6,5.0
    for i in range(3):
        y=v-d/2+i*d/2
        for x in (u-w/2,u+w/2):
            s.box("계단 차양 각기둥",x,y,z,.095,.097,2.81,"rear_solarframe","walk_post")
        s.box("차양 하부 횡보",u,y,z+2.73,w+.22,.095,.115,"rear_solarframe")
    for x in (u-w/2,u,u+w/2):
        s.box("차양 세로보",x,v,z+2.83,.083,d+.27,.094,"rear_solarframe")
    for i in range(4):
        for j in range(4):
            s.box("차양의 투명 유리",u+w*((i+.5)/4-.5),v+d*((j+.5)/4-.5),z+2.92,w/4-.023,d/4-.023,.022,"glass")
    for y in (v-d/2,v+d/2):
        for h in (.30,.63,.99):s.rod("차양 아래 보이는 손스침",(u-w/2,y,z+h),(u+w/2,y,z+h),.021,"metal")


def rear_street(s,g):
    # Street-width and building footprints follow the orthophoto. The narrow
    # glazed corner on the left and pitched roof on the right appear in 31/34.
    z=g(2,3)
    for u,size in [(0,.36),(6.38,.33),(8.365,.34)]:
        h=g(u,0)-.04
        width=2*size-.06
        for k in range(5):
            s.panel("안에서 본 문기둥 거친 돌결",u,-.334,h+.09+k*.409,width,.375,(0,-1),"rear_pier")
    s.box("골목 건너 골강판 건물",-4,9,z-.66,7.3,8.1,10.65,"steel")
    s.panel("회색 골강판 거리 입면",-4,4.937,z+.05,7.26,9.54,(0,-1),"rear_corner_metal")
    s.panel("돌출 창 옆 실물 표면",-.34,9,z+.05,8.03,9.54,(1,0),"rear_corner_metal")
    # The photographed corner bay has three glazed faces; their colours come
    # from its front pane, with the metal vertical jambs kept in real geometry.
    bay=[(-1.92,4.87),(-1.64,4.51),(-.91,4.38),(-.32,4.65),(-.29,5.42)]
    for a,b in zip(bay,bay[1:]):
        s.face("골목 모서리 청록 유리 돌출창",[(*a,z+2.46),(*b,z+2.46),(*b,z+9.86),(*a,z+9.86)],
               "rear_corner_blue",uv=[(0,0),(1,0),(1,1),(0,1)])
        s.rod("돌출창 세로틀",(*a,z+2.45),(*a,z+9.94),.043,"steel")
    # Roadview 1213081021 looks down the branch past this corner. The
    # southwest body corner is at (-53.48, 125.85), east of its kerb.
    u,v=14.59778,12.14249
    s.box("골목 건너 낮은 박공지붕집",u,v,z-.8,9.37,6.82,4.58,"rear_housing")
    x,v0,v1=4.96,v-3.68,v+3.65
    peak=z+5.82;eave=z+3.79
    s.face("길에서 보이는 흰 삼각 박공",[(u-x+.22,v0+.20,eave),(u+x-.22,v0+.20,eave),
           (u,v0+.20,peak-.08)],"rear_housing")
    for side in (-1,1):
        a=u+side*x
        s.face("박공지붕 어두운 두 경사면",[(a,v0,eave),(a,v1,eave),(u,v1,peak),(u,v0,peak)],"rear_roof")
        s.rod("주택 처마 홈통",(a,v0,eave),(a,v1,eave),.072,"rear_roof")
    # Approximate pole/cable silhouettes that break up the otherwise empty
    # horizon. End at the first visible span across the gate.
    for u,v,h in [(-4.5,5.65,8.6),(6.80,6.64,9.5)]:
        s.rod("도로변 전봇대",(u,v,z-.65),(u,v,z+h),.114,"concrete")
        s.rod("전주 가로 지지대",(u-1.05,v,z+h-.40),(u+1.05,v,z+h-.40),.052,"steel")
    for offset in (-.65,0,.65):
        a=(-4.5+offset,5.65,z+8.42);b=(6.8+offset,6.64,z+9.30)
        mid=tuple((a[i]+b[i])/2-(.35 if i==2 else 0) for i in range(3))
        s.rod("도로 위 늘어진 가공선",a,mid,.016,"black",sides=5)
        s.rod("도로 위 늘어진 가공선",mid,b,.016,"black",sides=5)


def grating(s,g):
    # Separate raised grey grating and lower red-brick route in photo 33.
    # Existing longitudinal handrail begins at u=-8.7. Do not double its posts.
    a,b=-30.1,-.98
    near,far=-7.46,-5.93
    z=g(b,far)+.31
    s.box("창가 걷는 망판의 콘크리트 받침",(a+b)/2,(near+far)/2,z-.39,b-a,far-near,.37,"concrete","walk_step")
    s.box("창가 금속 바닥",(a+b)/2,(near+far)/2,z-.024,b-a,far-near,.027,"rear_drain","walk_step")
    for i in range(36):
        v=near+i*(far-near)/35
        s.box("회색 그레이팅 길이살",(a+b)/2,v,z+.002,b-a,.010,.011,"steel")
    for i in range(143):
        u=a+i*(b-a)/142
        s.box("금속망 가로 밑살",u,(near+far)/2,z+.004,.012,far-near,.012,"rear_boardpost")
    for v in (near,far):
        s.rod("가드레일 꺾이는 기둥",(b,v,z),(b,v,z+.95),.031,"rear_painted_rail")
    for h in (.28,.64,.94):
        s.rod("추락주의 쪽 세 단 가드레일",(b,near,z+h),(b,far,z+h),.025,"rear_painted_rail")
        s.rod("보행로 옆 흰색 가드레일",(-8.62,far,z+h),(b,far,z+h),.023,"rear_painted_rail")
    for i in range(1,6):
        u=b-i*1.32
        s.rod("가드레일 발기둥",(u,far,z),(u,far,z+.95),.027,"rear_painted_rail")
    s.panel("추락위험 난간 안내",b+.03,(near+far)/2,z+.46,.67,.32,(1,0),"rear_fall_sign")


def apply(roots):
    from survey_geometry import Space
    surfaces()
    s=Space(roots,"LAND","후문 안쪽 현장 30–35",(*ORIGIN,0),ANGLE)
    ground=Pavement(s,roots["LAND"])
    board_and_booth(s,ground)
    surface_marks(s,ground)
    grating(s,ground)
    parking_and_canopy(s,ground)
    rear_street(s,ground)
    s.finish()


if __name__=="__main__":
    photo_assets()

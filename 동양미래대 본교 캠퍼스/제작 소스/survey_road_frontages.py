"""Street-facing walls either side of the photographed public approach to Hall 8.

The 2025 orthophoto locates the roof edges. Kakao viewpoints 1212986283,
1212986285, 1212986289 and 1212986291 distinguish the two separate alleys,
the shopfronts and their signs. The published captures show exterior faces.
"""
import math
from pathlib import Path

from street_gate_approaches import west_z
from survey_geometry import Space, image_node, material


ASSETS = Path(__file__).with_name("survey_road_assets")
ORIGIN = (-128.0, 12.8)
ANGLE = -12.845
WEST_FRONTAGE = "8호관 서문 접근로 양쪽 외관"
TREE_STEM = "서문 담장 뒤 가는 줄기"
TREE_U, TREE_V = 7.90, 14.10


def finishes():
    for path in sorted(ASSETS.glob("west-*.jpg")):
        mat = material(path.stem)
        shader = mat.node_tree.nodes.get("Principled BSDF")
        sample = image_node(mat, path)
        mat.node_tree.links.new(sample.outputs["Color"], shader.inputs["Base Color"])
        shader.inputs["Roughness"].default_value = .38 if "glass" in path.stem else .72
    leaf = material("west-plant")
    leaf.use_backface_culling = False
    leaf.surface_render_method = "DITHERED"
    shader = leaf.node_tree.nodes.get("Principled BSDF")
    sample = image_node(leaf, ASSETS/"west-plant.png")
    cut = leaf.node_tree.nodes.new("ShaderNodeMath")
    cut.operation = "GREATER_THAN"
    cut.inputs[1].default_value = .48
    leaf.node_tree.links.new(sample.outputs["Color"], shader.inputs["Base Color"])
    leaf.node_tree.links.new(sample.outputs["Alpha"], cut.inputs[0])
    leaf.node_tree.links.new(cut.outputs[0], shader.inputs["Alpha"])


def facade(s, title, p, q, base, top, finish, uv_scale=None):
    uv = ((0,0),(1,0),(1,1),(0,1))
    if uv_scale:
        u = math.dist(p, q)/uv_scale[0]
        v = (top-base)/uv_scale[1]
        uv = ((0,0),(u,0),(u,v),(0,v))
    s.face(title, [(*p,base),(*q,base),(*q,top),(*p,top)], finish, uv=uv)


def glazing(s, start, end, depth, bottom, top, bay_width, finish, title):
    count = max(1, round((end-start)/bay_width))
    width = (end-start)/count
    # One photographed frontage continues behind the physical mullions.
    facade(s,title,(start,depth),(end,depth),bottom,top,finish)
    for i in range(count):
        a = start + i*width
        s.box("금속 창살",a,depth-.015,bottom,.055,.055,top-bottom,"steel")
    s.box("창 하부",.5*(start+end),depth-.01,bottom,end-start,.065,.055,"metal")


def shopfront(s, left, right, height, fascia, upper, front=.63):
    w = right-left
    finish = "west-brick" if fascia in ("west-moms","west-kyoc") else "chalk"
    facade(s,"도로 쪽 외장", (left,front),(right,front),-.25,height,finish,
           (1.6,.38) if finish=="west-brick" else None)
    lower = {"west-moms":"west-burger-front","west-kyoc":"west-chicken-front",
             "west-lot":"west-lot-front","west-toast":"west-toast-front"}.get(fascia,"west-cafeglass")
    glazing(s,left+.08,right-.08,front-.055,.12,2.62,1.3,lower,"상가 전면 유리")
    s.box("간판 돌출 받침",.5*(left+right),front-.11,2.60,w+.025,.22,.78,"steel")
    facade(s,"도로에서 보이는 간판",(left,front-.23),(right,front-.23),2.62,3.37,fascia)
    upper_glass = {"west-moms":"west-burger-up","west-kyoc":"west-chicken-up"}.get(fascia,"west-glass-h")
    glazing(s,left+.22,right-.22,front-.043,3.64,5.28,1.33,upper_glass,"2층 통창")
    if upper:
        facade(s,"2층 간판",(left+.2,front-.065),(right-.2,front-.065),5.32,6.41,upper)
    if height>8:
        glazing(s,left+.3,right-.28,front-.045,6.76,min(height-.44,8.32),
                1.43,"west-glass-h","상층 창")


def west_tree_stem(s):
    # Project the existing stem axis below both boundaries of the closed
    # recess. Its visible lean and contact with the original crown stay fixed.
    x,y,_ = s.world(TREE_U,TREE_V,0)
    wall_x,wall_y,_ = s.world(5.90,TREE_V,0)
    z=min(west_z(x,y),west_z(wall_x,wall_y),s.origin[2]-.20)-s.origin[2]-.10
    foot_u = TREE_U + (z-.03)*(.08/(3.15-.03))
    s.rod(TREE_STEM,(foot_u,TREE_V,z),(TREE_U+.08,TREE_V,3.15),.079,"wood",sides=8)


def rebuild_west_tree_stem(roots):
    from native_h8_west_court import remove_parts
    from survey_geometry import reuse_registered_materials
    remove_parts(roots["LAND"],lambda name: name == WEST_FRONTAGE+" · "+TREE_STEM)
    reuse_registered_materials()
    s = Space(roots,"LAND",WEST_FRONTAGE,(*ORIGIN,west_z(*ORIGIN)),ANGLE)
    west_tree_stem(s)
    s.finish()


def west(roots):
    finishes()
    b = west_z(*ORIGIN)
    s = Space(roots,"LAND",WEST_FRONTAGE,(*ORIGIN,b),ANGLE)
    # Left corner at the registered west alley. The glazed café facade faces
    # the main road and its long pale side returns down the passage.
    front=.22
    left,right=-9.28,-.46
    s.box("서문 좌측 카페 외벽",.5*(left+right),front+.11,-.14,right-left,.22,6.81,"base","walk_fixture")
    glazing(s,left+.12,right-.10,front-.02,.17,2.59,2.1,"west-coffee-front","카페 거리 창")
    facade(s,"짙은 회색 층 사잇띠",(left,front-.055),(right,front-.055),2.58,3.76,"west-canopy")
    glazing(s,left+.10,right-.12,front-.05,3.82,5.84,2.47,"west-glass-d","카페 블라인드 창")
    s.box("처마와 난간 띠",.5*(left+right),front-.015,5.95,right-left,.32,.28,"steel")
    side=right
    s.box("카페 흰 골목 벽",side-.085,5.75,-.14,.17,11.03,6.46,"chalk","walk_fixture")
    for v in (.39,3.35,6.32,9.29):
        facade(s,"골목 쪽 긴 블라인드",(side+.015,v),(side+.015,v+2.75),3.47,4.95,"west-glass-d")
        s.box("골목 창 기둥",side+.019,v-.03,.05,.08,.14,5.24,"white")
    facade(s,"카페 골목 쪽 글씨",(side+.022,.64),(side+.022,10.76),5.00,5.91,"west-twosome")
    facade(s,"카페 아래 벽 글씨",(side+.023,1.80),(side+.023,5.04),1.56,2.12,"west-cafesign")
    s.box("카페 옥상 가장자리",.5*(left+right),5.65,6.19,right-left,10.84,.16,"base")

    # Across the alley the red masonry wall, sparse windows, compressor and
    # shop facade give very different views from the two neighbouring panos.
    left,right=9.38,19.98
    front=.55
    s.box("붉은 벽돌 상가 골목 벽",left+.09,8.83,-.26,.18,16.58,9.68,"brick","walk_fixture")
    facade(s,"골목 쪽 벽돌면",(left-.015,17.1),(left-.015,front),-.22,9.42,"west-brick",(1.60,.38))
    for v,z,w,h in [(4.25,4.12,.89,1.02),(8.05,5.43,.78,.87),(11.40,4.56,1.56,1.18),
                    (3.10,7.56,2.01,1.10),(6.05,7.62,1.97,1.08),(10.06,7.62,2.63,1.08)]:
        facade(s,"벽돌 옆면 창",(left-.035,v+w/2),(left-.035,v-w/2),z,z+h,"west-glass-h")
    for v in (2.00,3.52):
        s.box("실외기 케이스",left-.11,v,1.61,.25,.86,.52,"chalk")
        s.box("실외기 전면 그릴",left-.25,v,1.67,.05,.63,.39,"base")
    shopfront(s,left,right,9.42,"west-moms",None,front)
    shopfront(s,right,28.55,10.07,"west-kyoc",None,front)
    facade(s,"치킨점 옆 벽",(28.55,front),(28.55,15.3),-.16,10.07,"west-brick",(1.60,.38))
    s.box("상가 옥상 모서리",18.98,7.57,9.36,19.17,14.36,.15,"base")

    # A second, narrower driveway separates the chicken store and Lotteria.
    # Keep both photographed openings passable, also on the street-facing edge.
    shopfront(s,32.00,41.10,10.25,"west-lot","west-noodle",.72)
    shopfront(s,41.10,43.78,10.25,"west-pc",None,.72)
    shopfront(s,43.78,49.20,9.60,"west-toast",None,.72)
    facade(s,"두 번째 골목 서측 벽",(32.00,14.25),(32.00,.72),-.20,10.25,"west-brick",(1.6,.38))
    s.box("패스트푸드 상가 지붕",40.47,7.12,9.64,16.93,12.87,.15,"base")
    for u in (28.75,31.60):
        s.rod("골목 입구 전주",(u,-1.27,-.05),(u,-1.27,9.22),.15,"concrete",sides=10)
        for z in (.20,.56,.92):
            s.rod("전주 보호띠",(u,-1.27,z),(u,-1.27,z+.15),.159,"yellow",sides=10)
    for u in (28.88,30.22,31.48):
        s.rod("골목 입구 고정 볼라드",(u,2.87,.03),(u,2.87,.83),.065,"steel",sides=8)
        s.rod("볼라드 황색 띠",(u,2.87,.58),(u,2.87,.69),.071,"yellow",sides=8)
    for u in (-8.88,-5.60,-.91):
        s.rod("카페 앞 화분",(u,-.19,-.01),(u,-.19,.42),.20,"earth",sides=10)
        for du,dv in ((0,0),(.08,.05),(-.09,.05),(-.01,-.12)):
            s.rod("낮은 식재",(u+du,-.19+dv,.38),(u+du*.5,-.19+dv*.5,.67),.12,"leaf",sides=9)
    # Isolate the single visible crown in #6291 from its concrete background.
    # It is behind the existing low right-hand wall and below the playing field.
    tree_u,tree_v=TREE_U,TREE_V
    west_tree_stem(s)
    for angle,width,h in ((0,3.09,3.04),(1.19,2.72,2.88),(2.12,2.74,2.93)):
        dx,dy=.5*width*math.cos(angle),.5*width*math.sin(angle)
        facade(s,"서문 담장 뒤 촬영된 수관",(tree_u-dx,tree_v-dy),(tree_u+dx,tree_v+dy),
               1.76,1.76+h,"west-plant")
    s.finish()


def apply(roots):
    from survey_library_road import apply as library_approach
    west(roots)
    library_approach(roots)

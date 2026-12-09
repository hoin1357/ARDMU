"""Public exterior details seen in the three hillside halls during the campus walk."""
from math import cos, sin, pi
from pathlib import Path

import bpy
from facade_7 import Front, FRONT_PHOTO
from campus_dem import ground_z
from campus_mesh import rgb_material
from shot_entrances import FaceParts, remove


ASSETS = Path(__file__).with_name("patrol_h678_assets") / "h7"


def material(label, swatch, roughness, metal=0., photo=None, emission=0.):
    name = "7호관 현관 순회 · " + label
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    if mat.use_nodes:
        return mat
    mat.use_nodes = True
    mat.diffuse_color = rgb_material(swatch).diffuse_color[:]
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metal
    if photo:
        name = photo + ".jpg"
        image = bpy.data.images.load(str(ASSETS / name), check_existing=True)
        image.pack()
        image.filepath = "//patrol_h678_assets/h7/" + name
        node = mat.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = image
        node.extension = "EXTEND"
        mat.node_tree.links.new(node.outputs["Color"],shader.inputs["Base Color"])
        if emission:
            mat.node_tree.links.new(node.outputs["Color"],shader.inputs["Emission Color"])
            shader.inputs["Emission Strength"].default_value = emission
    return mat


def handrail(parts, u, base, mat):
    """Extruded handles of the two centre leaves, including their short returns."""
    name = "두 여닫이문 · 금속 당김 손잡이"
    for i in range(10):
        a, b = i * 2*pi / 10, (i+1) * 2*pi / 10
        pairs = [(u+.011*cos(t), .411+.011*sin(t)) for t in (a,b)]
        parts.quad(name,mat,[(*pairs[0],base+.57),(*pairs[1],base+.57),
                             (*pairs[1],base+1.73),(*pairs[0],base+1.73)])
    for z in (.595,1.70):
        parts.block(name,mat,u-.009,u+.009,.328,.410,base+z-.009,base+z+.009)


def hall7(root):
    if root.get("7호관 동쪽 순회판")==1:
        return
    frame = Front(None)
    parts = FaceParts(root,frame.origin,frame.axis)
    base = frame.grade
    original = set(root.children_recursive)
    remove(root, {"현관 문틀","현관 유리","현관 금속 프레임","현관 가로 프레임",
                  "차양의 흰색 7호관 글자"})
    outer = material("금속 문설주","#ac9d7f",.40,.45)
    silver = material("문짝 서까래와 하부판","#b4ae98",.36,.50)
    seal = material("유리 주위 고무패킹","#48423a",.83)
    handle = material("문 당김 손잡이","#c0b9a0",.25,.65)
    # The landing sits at grade + .13 in the integrated terrain model.
    parts.block("바깥 문틀",outer,-1.66,1.66,.285,.335,base+.125,base+2.367)
    # Limits of the four pieces of glass are visible between the jambs, pair
    # of stiles and the central meeting seam. Ratios use the existing aperture.
    for key, x0, x1 in (("l",-1.584,-.928),("cl",-.797,-.089),
                        ("cr",.084,.777),("r",.928,1.584)):
        mat = material("현관 각 유리면 "+key,"#637066",.36,.08,"h7-glass-"+key,.25)
        parts.front("유리 둘레 패킹",seal,x0-.014,x1+.014,.345,base+.194,base+2.315)
        parts.front("광장에서 보이는 네 유리면",mat,x0,x1,.349,base+.208,base+2.302)
        parts.block("문짝 아래의 금속판",silver,x0-.014,x1+.014,.339,.357,base+.130,base+.208)
    for u in (-.057,.055):
        handrail(parts,u,base,handle)
    # Keep the existing canopy depth, with the photo-derived face registered
    # to its front metal sheet. No projection of lettering onto the sidewalls.
    canopy = material("차양의 편평한 청회색 판과 실제 글씨","#748798",.54,.15,"h7-canopy",.12)
    parts.front("학교 사진 속 청회색 차양 판",canopy,-2.482,2.482,1.872,base+2.38,base+3.16)
    def horizontal(pixel):
        return (pixel-288.5)*(3.28/287.)
    def vertical(pixel):
        return base+(782-pixel)*(2.36/202.)
    # The source resolves blinds and the glazing behind two barred openings.
    # The remaining east bays have no equivalent close-up.
    for center,key in ((0.0,"left"),(4.50,"right")):
        glazing=material("2층 창의 블라인드 "+key,"#95afaa",.37,.06,"h7-upper-window-"+key,.13)
        parts.front("현관과 화단 위의 금속살 창 두 칸",glazing,center-1.59,center+1.59,
                    .306,base+4.55,base+5.95)
        for z in (4.75,5.34):
            parts.block("실제 창살 앞의 가로 금속대",silver,center-1.586,center+1.586,
                        .307,.331,base+z-.009,base+z+.009)
    stone=material("현관 위 회색 석판의 수직 줄눈","#abaaa2",.84,0.,"h7-stone-over-door")
    parts.front("현관 차양 위의 화강석 판",stone,-1.64,1.64,.180,base+3.18,base+4.53)
    for name, left,top,right,bottom in (("left-high",115,622,134,648),
          ("left-low",102,657,142,686),("right",445,647,479,673)):
        face = material("벽 부착 안내판 "+name,"#c7c6b4",.64,.04,"h7-notice-"+name,.09)
        parts.front("현관 옆벽의 안내판",face,horizontal(left),horizontal(right),.248,
                    vertical(bottom),vertical(top))
    # Only the front edge and its short return by the door are present in the
    # published view. The bed continues outside the right edge of the picture.
    curb = material("화단 앞 경계석","#acb3af",.88,0.,"h7-curb")
    dark = material("화단 경계석 줄눈","#797b70",.92)
    l,r=horizontal(515),horizontal(1039)
    curb_front=1.91
    for a,b in zip((l,horizontal(572),horizontal(664),horizontal(754),horizontal(848),horizontal(946)),
                   (horizontal(572),horizontal(664),horizontal(754),horizontal(848),horizontal(946),r)):
        parts.block("화단 전면의 낮은 경계석",curb,a+.005,b-.005,curb_front-.125,curb_front,
                    base+.005,base+.100)
        if b<r:
            parts.front("경계석 사이의 접합부",dark,b-.005,b+.005,curb_front-.003,base+.01,base+.095)
    parts.block("현관 옆 화단 경계의 꺾임",curb,l,l+.125,.79,curb_front,base+.005,base+.100)
    # Exposed plant bed ends at the university photo edge. Follow the local
    # terrain under the planting, with the top just inside the stone lip.
    bed=material("관목 아래 보이는 땅","#555949",.94,0.,"h7-bed-ground")
    bank=[]
    for u,d in ((l+.121,.80),(l+.121,curb_front-.12),(r,curb_front-.12),(r,.80)):
        xy=frame.point(u,0,d)[:2]
        bank.append((u,d,ground_z(*xy)+.030))
    parts.quad("화단 안쪽 흙과 녹색 지피의 노출부",bed,bank)
    # Low underplanting that hides the pruned tree's lower trunk in the photo.
    # Enter the coloured canopy outlines only in the visible front band.
    for side,contour in (
          ("left",[(502,791),(512,773),(531,766),(543,756),(554,754),
                   (569,759),(586,752),(590,763),(581,778),(575,784),(572,799),(540,804),(511,801)]),
          ("right",[(674,796),(679,782),(695,779),(694,763),(710,754),
                    (726,754),(743,762),(759,763),(783,755),(801,761),(793,778),
                    (798,788),(785,798),(754,802),(719,804),(690,803)])):
        foliage=material("낮은 관목잎 "+side,"#4e6735",.91,0.,"h7-shrub-"+side)
        xmin,ymin,xmax,ymax=(502,749,591,805) if side=="left" else (674,752,804,806)
        px=list(reversed(contour))
        dims=[(horizontal(x),1.60,base+.112+(805-y)*.011) for x,y in px]
        uv=[((x-xmin)/(xmax-xmin),(ymax-y)/(ymax-ymin)) for x,y in px]
        parts.quad("다듬은 나무 아래 사진에 드러난 낮은 식재",foliage,dims,uv)
    # Reconstruct only the visible rock faces with the actual outline/colour.
    # All dimensions normal to the photo remain unknown, so leave the back open.
    rocks = (([(580,801),(588,792),(605,774),(615,765),(624,764),(641,787),(649,801)],"h7-rock-1"),
             ([(920,802),(924,788),(931,778),(936,776),(948,784),(958,800)],"h7-rock-2"),
             ([(963,801),(968,779),(974,768),(980,765),(987,769),(997,798)],"h7-rock-3"))
    for profile,name in rocks:
        photo = material("화단에 보이는 자연석 "+name,"#a5a596",.94,0.,name)
        xmin,xmax=min(x for x,y in profile),max(x for x,y in profile)
        ymin,ymax=min(y for x,y in profile),max(y for x,y in profile)
        coords=[(horizontal(x),1.66,base+.11+(ymax-y)*.011) for x,y in reversed(profile)]
        uv=[((x-xmin)/(xmax-xmin),(ymax-y)/(ymax-ymin)) for x,y in reversed(profile)]
        parts.quad("화단의 사진에서 보이는 세 자연석 앞면",photo,coords,uv)
    parts.save()
    for obj in root.children_recursive:
        if obj not in original:
            obj["근거"] = FRONT_PHOTO
    root["7호관 동쪽 순회판"]=1
    root["7호관 순회 사진"]=FRONT_PHOTO
    root["7호관 미확인"]="전정목 뒤의 벽과 화단이 사진 밖으로 이어지는 부분, 화단 돌의 깊이, 북쪽 끝벽 하부. 출입문을 통과한 실내는 별도."
    bpy.context.view_layer.update()


def apply(roots):
    import patrol_h6_field
    import patrol_h8_public
    hall7(roots["H7"])
    patrol_h6_field.apply(roots)
    patrol_h8_public.apply(roots)

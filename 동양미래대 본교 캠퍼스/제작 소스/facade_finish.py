"""Photograph-matched finishes for the identified exterior parts of the Guro campus."""
from collections import Counter
import json
import math
from pathlib import Path

import bpy

from facade_glass import glaze

TILES = Path(__file__).with_name("facade_tiles")
SURFACES = json.loads((TILES / "manifest.json").read_text(encoding="utf-8"))
for extra in ("panels.json","panel_photo.json"):
    SURFACES.update(json.loads((TILES / extra).read_text(encoding="utf-8")))
PALETTE = {
    "rose_granite": (190,160,148), "light_stone": (191,187,175),
    "coated_metal": (238,238,237), "light_stone_panel": (191,187,175),
    "soffit_satin": (238,238,237),
    "library_stone": (184,157,146),"field_stone":(205,197,183),
    "court_stone":(194,192,181),"h6_spandrel":(228,229,222),
    "paint_fine":(234,234,231),"h5_light":(234,234,231),
}
BRICKS = {"H2":"brick_red", "H4":"brick_brown", "H5":"brick_brown", "H7":"brick_rose"}
COURSE_GEOMETRY = {
    "H5": {"남측 긴 벽 · 벽돌 세로줄눈", "남측 긴 벽 · 줄눈"},
    "H7": {"현관 부근 벽돌 줄눈", "상하층 사이 벽돌띠 줄눈"},
}
ORIGINAL_METAL = {"차양 금속", "가장자리 금속캡", "진회색 창틀",
                  "공식 영상의 청동빛 문틀", "은회색 알루미늄"}
METAL_NAMES = ("금속틀","금속 프레임","금속 기둥","금속 마감","금속 차양","금속 지붕",
               "금속 옆면","금속살","은색 가로살","은색 세로살","문틀","창살","창틀","세로틀",
               "가로틀","세로살","가로살","난간 손스침","난간살","차양 수평 날","수평 루버")


def _family(hall, label, original):
    name=original.name
    if "세부 모름" in label or "미확인" in label or "모름" in name:
        return None
    if hall in {"HQ","LIB","LINK"}:
        if name.startswith("연분홍 외장판") or name in {"북측 창 아래 어두운 석재","외장판 짙은 띠",
                                                        "도서관 · 안으로 꺾인 벽 분홍 판재"}:
            return "library_stone" if hall=="LIB" else "rose_granite"
        if name=="광장 현관 돌계단":
            return "light_stone"
        if name in ORIGINAL_METAL:
            return "coated_metal"
        return None
    if not name.startswith("캠퍼스 외장 · "):
        return None
    color=name.rsplit(" ",1)[-1]
    if hall=="H2" and color in {"814F44","955B4D"}:
        return BRICKS[hall]
    if hall=="H2" and label.endswith(("백색 수직 기둥","흰 가로보","밝은 가로보","밝은 보","원주형 기둥 위치")):
        return "paint_fine"
    if hall=="H3":
        if label in {"정문 쪽 짧은 면 · 주황 패널","주황 띠 패널","서쪽 끝 · 항공사사진으로 확인한 주황 벽"}:
            return "h3_orange"
        if label in {"중앙 회색 패널","광장 정면 은회색 기둥"}:
            return "h3_silver"
        if label in {"상단 백색 패널","광장 정면 · 밝은 바탕","창 사이 밝은 사각기둥"}:
            return "h3_white"
    if hall=="H4" and label.endswith("붉은 벽돌띠"):
        return BRICKS[hall]
    if hall=="H5" and label.endswith(("붉은 벽돌","사진상 벽돌 면","벽돌 외장")):
        return BRICKS[hall]
    if hall=="H5" and label.endswith(("밝은 벽","엷은 외장","밝은 인방","저층에서 보이는 인방","옅은 돌림띠")):
        return "h5_light"
    if hall=="H7" and label in {"붉은 벽돌 세로 기둥","상하층 사이 벽돌띠"}:
        return BRICKS[hall]
    if hall=="H7" and (label.endswith("도장") or label in {"중정 쪽 밝은 상부 벽","수림 쪽 회베이지색 외장"}):
        return "paint_fine"
    if hall=="H7" and label=="중정에서 확인한 회색 석재 벽":
        return "court_stone"
    if hall=="H6" and ("하부 패널" in label and "이음" not in label or label=="북측 밝은 스팬드럴"):
        return "h6_spandrel"
    if hall=="H4" and color=="C9C2AC":
        return "light_stone_panel" if "light_stone_panel" in SURFACES else "light_stone"
    if hall=="H8" and label=="운동장 위 금속 차양":
        return "coated_metal"
    if hall=="H6" and label=="현관 처마 밑면":
        return "soffit_satin" if "soffit_satin" in SURFACES else "coated_metal"
    if ("석재" in label and "줄눈" not in label or
        any(v in label for v in ("돌기둥","돌 바닥","돌계단","돌 인방","트인 층 돌띠")) or
        hall=="H6" and label in {"본체 · 외곽","현관 옆면"} and color in {"D4CABB","A6A093"}):
        return "field_stone" if hall=="H6" else "light_stone"
    if any(v in label for v in METAL_NAMES):
        return "coated_metal"
    return None


def _linear(value):
    value=value/255.
    return value/12.92 if value<=.04045 else ((value+.055)/1.055)**2.4


def _material(family, original):
    tint=PALETTE.get(family)
    key=f"외벽 · {family}"+(" · "+original.name.split(" · ")[-1] if tint else "")
    if (existing:=bpy.data.materials.get(key)) is not None:
        return existing
    m=bpy.data.materials.new(key)
    m.diffuse_color=original.diffuse_color
    m.use_nodes=True
    n=m.node_tree.nodes
    link=m.node_tree.links.new
    bsdf=n.get("Principled BSDF")
    spec=SURFACES[family]
    def texture(channel,colorspace):
        filename=spec[channel]
        image=bpy.data.images.get(filename)
        if image is None:
            image=bpy.data.images.load(str(TILES/filename))
            image.name=filename
            image.colorspace_settings.name=colorspace
            image.pack()
            image.filepath="//facade_tiles/"+filename
        node=n.new("ShaderNodeTexImage")
        node.image=image
        return node.outputs["Color"]
    base=texture("base","sRGB")
    if tint:
        mix=n.new("ShaderNodeMix")
        mix.data_type="RGBA"
        mix.blend_type="MULTIPLY"
        mix.inputs[0].default_value=1.
        # The same neutral stone or coated-metal tile preserves photographed
        # colour differences in panels, bands, frames and piers.
        mix.inputs[7].default_value=tuple(min(1.,v/_linear(c)) for v,c in zip(original.diffuse_color,tint))+(1.,)
        link(base,mix.inputs[6])
        base=mix.outputs[2]
    link(base,bsdf.inputs["Base Color"])
    normal=n.new("ShaderNodeNormalMap")
    normal.inputs["Strength"].default_value=.76 if family.startswith("brick") else .62
    link(texture("normal","Non-Color"),normal.inputs["Color"])
    link(normal.outputs["Normal"],bsdf.inputs["Normal"])
    channels=n.new("ShaderNodeSeparateColor")
    link(texture("orm","Non-Color"),channels.inputs["Color"])
    link(channels.outputs["Green"],bsdf.inputs["Roughness"])
    link(channels.outputs["Blue"],bsdf.inputs["Metallic"])
    bsdf.inputs["IOR"].default_value=1.49
    m["surface_family"]=family
    m["사진"]=spec["source_reference"]
    if "source_sample" in spec:
        m["색과 표면 표본"]=spec["source_sample"]
    m["단위"]="줄눈과 표면 입자는 사진에 맞춘 근사값. 자재 규격 미실측."
    return m


def _project(obj,index,family):
    mesh=obj.data
    uv=mesh.uv_layers.active or mesh.uv_layers.new(name="외벽 실척")
    width,height=SURFACES[family]["span_m"]
    world=obj.matrix_world
    normals=world.to_3x3().inverted_safe().transposed()
    for face in mesh.polygons:
        if face.material_index!=index:
            continue
        n=(normals@face.normal).normalized()
        horizontal=abs(n.z)>.77
        length=math.hypot(n.x,n.y)
        if not horizontal and length>1e-6:
            a,b=-n.y/length,n.x/length
            if (a if abs(a)>=abs(b) else b)<0:
                a,b=-a,-b
        else:
            horizontal=True
        for loop in face.loop_indices:
            v=world@mesh.vertices[mesh.loops[loop].vertex_index].co
            u,t=(v.x,v.y) if horizontal else (a*v.x+b*v.y,v.z)
            uv.data[loop].uv=(u/width,t/height)


def apply(scene, roots):
    stats=Counter()
    for hall in ("HQ","LIB","LINK","H2","H3","H4","H5","H6","H7","H8"):
        for obj in list(roots[hall].children_recursive):
            if obj.type!="MESH":
                continue
            label=obj.get("부위",obj.name)
            if label in COURSE_GEOMETRY.get(hall,set()):
                # The new photo-matched brick tile contains both head and bed
                # joints. Remove only the old thin stripes that duplicate them.
                bpy.data.objects.remove(obj,do_unlink=True)
                stats["superseded_joint_meshes"]+=1
                continue
            if obj.data.users>1:
                obj.data=obj.data.copy()
            for i,slot in enumerate(list(obj.material_slots)):
                original=slot.material
                if not original:
                    continue
                glass=glaze(obj,i,original,hall)
                if glass:
                    slot.material=glass
                    stats["glass"]+=1
                    continue
                family=_family(hall,label,original)
                if family:
                    if hall=="H8" and label=="운동장 위 금속 차양" and "soffit_satin" in SURFACES:
                        normal_matrix=obj.matrix_world.to_3x3().inverted_safe().transposed()
                        below=[p for p in obj.data.polygons if p.material_index==i and
                               (normal_matrix@p.normal).normalized().z<-.65]
                        if below:
                            new_index=len(obj.data.materials)
                            obj.data.materials.append(_material("soffit_satin",original))
                            for p in below:
                                p.material_index=new_index
                            _project(obj,new_index,"soffit_satin")
                            stats["soffit_satin"]+=1
                    _project(obj,i,family)
                    slot.material=_material(family,original)
                    stats[family]+=1
    from roof_finishes import apply as apply_roofs
    apply_roofs(scene,roots)
    scene["외벽 재질 대조"]=json.dumps(stats,ensure_ascii=False)
    print("Facade finishes:",dict(stats),flush=True)
    return stats

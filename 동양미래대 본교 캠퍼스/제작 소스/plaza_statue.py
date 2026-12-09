"""Courtyard inscription read directly from the photographer's October 2025 image."""
from pathlib import Path
import bpy

SOURCE = "https://m.blog.naver.com/money1950/224062473501"
VIDEO = "https://www.youtube.com/watch?v=34GkgoJ5cNw&t=39s"
FRONT = '동상 · 각석 받침'
NAME = '동상 받침 정면 · 호와 이름, 직함 및 생몰연도'
KEY = 'plaza_statue_inscription_2025'


def add_inscription(root):
    if any(obj.get(KEY) for obj in root.children_recursive):
        return
    plinth = next(obj for obj in root.children_recursive if obj.name == FRONT)
    xs, ys, zs = zip(*(tuple(corner) for corner in plinth.bound_box))
    # The base is local axis-aligned. Its lettered face looks down the long lawn (-X).
    x = min(xs) - .002
    y = (min(ys) + max(ys)) * .5
    width = .675 * (max(ys) - min(ys))
    upper = max(zs) - .177 * (max(zs) - min(zs))
    lower = upper - width * 196 / 768
    left, right = y + width / 2, y - width / 2
    mesh = bpy.data.meshes.new(NAME)
    mesh.from_pydata([(x, left, lower), (x, right, lower), (x, right, upper), (x, left, upper)], [], [(0,1,2,3)])
    mesh.update()
    uv = mesh.uv_layers.new(name='사진에서 읽은 두 줄')
    for item, value in zip(uv.data, ((0,0),(1,0),(1,1),(0,1))):
        item.uv = value
    obj = bpy.data.objects.new(NAME, mesh)
    plinth.users_collection[0].objects.link(obj)
    obj.parent = plinth
    obj[KEY] = True
    obj["판독"] = "晩愚 趙洪濟 理事長 / (1906-1984)"
    obj["출처"] = SOURCE + " | " + VIDEO
    obj["표현"] = "원본 사진에서 두 줄의 글, 배치와 비례를 판독. 서체는 읽힌 문자를 비슷한 명조로 다시 조판."
    mat = bpy.data.materials.new(NAME)
    mat.use_nodes = True
    mat.diffuse_color = (.15, .14, .13, 1)
    if hasattr(mat, "surface_render_method"):
        mat.surface_render_method = "DITHERED"
    elif hasattr(mat, "blend_method"):
        mat.blend_method = "HASHED"
    image = bpy.data.images.load(str(Path(__file__).with_name("plaza_inscription.png")), check_existing=True)
    image.pack()
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = .8
    tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
    tex.image = image
    tex.extension = 'CLIP'
    mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    mat.node_tree.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    mesh.materials.append(mat)

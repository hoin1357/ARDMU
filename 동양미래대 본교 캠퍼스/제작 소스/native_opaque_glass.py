"""Apply the viewer's glazing finishes to the editable model and verify its GLB."""
from collections import Counter
import json
from pathlib import Path
import re
import struct


POLICY_FILE = Path(__file__).parent / 'viewer' / 'glazing_policy.json'


def load_policy():
    policy = json.loads(POLICY_FILE.read_text(encoding='utf-8'))
    return (re.compile(policy['exclude'], re.I),
            [(re.compile(term, re.I), style) for term, style in policy['rules']],
            policy['styles'])


def choose_style(name, flagged, policy):
    exclude, rules, _ = policy
    if exclude.search(name):
        return None
    for pattern, style in rules:
        if pattern.search(name):
            return style
    return 'facade' if flagged else None


def srgb_to_linear(value):
    return value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4


def base_color(style):
    value = style['color'].removeprefix('#')
    return [srgb_to_linear(int(value[i:i + 2], 16) / 255) for i in (0, 2, 4)]


def flatten_etch(bpy, source, tint):
    # The two-column source stores the etching density ramp. Composite it
    # onto the pane itself so its pattern remains visible from either side.
    image = bpy.data.images.new('4호관 유리 · 불투명 에칭', width=source.size[0],
                                height=source.size[1], alpha=False)
    image.colorspace_settings.name = source.colorspace_settings.name
    pixels = [0.] * (source.size[0] * source.size[1] * 4)
    source.pixels.foreach_get(pixels)
    for i in range(0, len(pixels), 4):
        alpha = pixels[i + 3]
        pixels[i:i + 4] = [pixels[i + k] * alpha + tint[k] * (1 - alpha) for k in range(3)] + [1.]
    image.pixels.foreach_set(pixels)
    image.update()
    image.pack()
    return image


def set_finish(bpy, material, key, style):
    rgb = base_color(style)
    material.diffuse_color = (*rgb, 1.)
    material.use_backface_culling = False
    material.use_nodes = True
    tree = material.node_tree
    source = tree.nodes.get('에칭 농도') if style.get('etch') else None
    etched = flatten_etch(bpy, source.image, rgb) if source and source.image else None
    # A few old panes use mixed transparent shaders; an explicit Principled
    # surface also ensures the glTF exporter cannot retain a transmission path.
    tree.nodes.clear()
    surface = tree.nodes.new('ShaderNodeBsdfPrincipled')
    output = tree.nodes.new('ShaderNodeOutputMaterial')
    tree.links.new(surface.outputs['BSDF'], output.inputs['Surface'])
    surface.inputs['Base Color'].default_value = (*rgb, 1.)
    surface.inputs['Metallic'].default_value = style['metalness']
    surface.inputs['Roughness'].default_value = style['roughness']
    surface.inputs['Alpha'].default_value = 1.
    surface.inputs['Transmission Weight'].default_value = 0.
    if etched:
        tex = tree.nodes.new('ShaderNodeTexImage')
        tex.image = etched
        tex.extension = 'EXTEND'
        tree.links.new(tex.outputs['Color'], surface.inputs['Base Color'])
    material['campus_opaque_glass'] = True
    material['campus_glass_style'] = key


def make_architectural_glass_opaque(objects):
    import bpy

    policy = load_policy()
    counts = Counter()
    materials = {slot.material for obj in objects if obj.type == 'MESH'
                 for slot in obj.material_slots if slot.material}
    for material in sorted(materials, key=lambda m: m.name):
        key = choose_style(material.name, material.get('campus_glass'), policy)
        if not key:
            continue
        if not material.get('campus_opaque_glass') or material.get('campus_glass_style') != key:
            set_finish(bpy, material, key, policy[2][key])
        counts[key] += 1
    return dict(counts)


def validate_glb_glass(path):
    policy = load_policy()
    with Path(path).open('rb') as f:
        magic, version, _, size, tag = struct.unpack('<4sIII4s', f.read(20))
        if (magic, version, tag) != (b'glTF', 2, b'JSON'):
            raise ValueError('Expected glTF 2.0 JSON chunk')
        doc = json.loads(f.read(size))
    used = {prim['material'] for mesh in doc['meshes'] for prim in mesh['primitives'] if 'material' in prim}
    counts, failures = Counter(), []
    for index in sorted(used):
        material = doc['materials'][index]
        name, extra = material.get('name', ''), material.get('extras', {})
        key = choose_style(name, extra.get('campus_glass'), policy)
        if not key:
            continue
        pbr = material.get('pbrMetallicRoughness', {})
        style = policy[2][key]
        rgba = pbr.get('baseColorFactor', [1., 1., 1., 1.])
        has_etch = bool(style.get('etch') and 'baseColorTexture' in pbr)
        tint_error = max(abs(a - b) for a, b in zip(rgba[:3], base_color(style)))
        extensions = material.get('extensions', {})
        transmission = extensions.get('KHR_materials_transmission', {})
        diffuse = extensions.get('KHR_materials_diffuse_transmission', {})
        if (extra.get('campus_opaque_glass') is not True or
                extra.get('campus_glass_style') != key or
                material.get('alphaMode', 'OPAQUE') != 'OPAQUE' or abs(rgba[3] - 1) > .00001 or
                (not has_etch and tint_error > .001) or
                abs(pbr.get('roughnessFactor', 1.) - style['roughness']) > .001 or
                abs(pbr.get('metallicFactor', 1.) - style['metalness']) > .001 or
                transmission.get('transmissionFactor', 0) or 'transmissionTexture' in transmission or
                diffuse.get('diffuseTransmissionFactor', 0) or 'diffuseTransmissionTexture' in diffuse or
                not material.get('doubleSided') or
                ('baseColorTexture' in pbr and not has_etch)):
            failures.append(name)
        counts[key] += 1
    if failures:
        raise ValueError('Opaque glazing verification failed: ' + ', '.join(failures))
    if not counts:
        raise ValueError('No architectural glass in exported model')
    return dict(counts)


if __name__ == '__main__':
    import sys
    print(validate_glb_glass(sys.argv[1]))

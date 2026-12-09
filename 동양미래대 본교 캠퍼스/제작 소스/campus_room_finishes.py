"""Project the campus survey's photographed grain and stone onto the video room models."""
from functools import lru_cache
from pathlib import Path
import struct
import sys
import tempfile
import zlib

import bpy
import numpy as np


# Projected repeat sizes in metres. The oak photo's grain runs vertically.
SURFACES = {
    'oak': ('oak.jpg', (.61, 1.45), .17),
    'granite': ('stone.jpg', (.62, .62), .30),
    'tile': ('atrium_floor.jpg', (1.8, 1.8), .11),
}
TYPES = {
    **dict.fromkeys(('oak','oak-light','oak-mid','oak-dark','oakLight','oakShade',
                     'plankA','plankB','plankC','birch','walnut','wood-panel'),'oak'),
    'terrazzo':'granite', 'darktile':'tile', 'paleTile':'tile',
    'tile-a':'tile','tile-b':'tile','tile-c':'tile',
}


def survey_directory():
    for base in [Path(__file__).resolve().parent, *(Path(p) for p in sys.path if p)]:
        directory = base/'survey_assets'
        if (directory/'oak.jpg').is_file():
            return directory
    raise FileNotFoundError("Cannot find the project's survey_assets indoor surface photos")


@lru_cache(maxsize=3)
def photo_variation(kind):
    name, _, contrast = SURFACES[kind]
    source = bpy.data.images.load(str(survey_directory()/name), check_existing=False)
    try:
        # A repeatable neutral detail map keeps the finish colours from the video.
        source.scale(256, 256)
        data = np.empty(256*256*4, dtype=np.float32)
        source.pixels.foreach_get(data)
        rgb = data.reshape(256, 256, 4)[:,:,:3]
        lum = rgb @ np.array([.2126,.7152,.0722], dtype=np.float32)
        centered = lum-np.median(lum)
        # Mirror the texture across alternating tiles to avoid seams in long runs.
        amplitude = max(.004, np.percentile(np.abs(centered), 95))
        return np.clip(centered/amplitude, -1.55, 1.55) * contrast + 1.
    finally:
        bpy.data.images.remove(source)


def _chunk(key, payload):
    return struct.pack('>I',len(payload))+key+payload+struct.pack('>I',zlib.crc32(key+payload))


def material_image(material, kind):
    image_name = '실내 사진 질감 · '+material.name
    existing = bpy.data.images.get(image_name)
    if existing:
        return existing
    swatch = np.asarray(material.diffuse_color[:3], dtype=np.float32)
    pixels = np.clip(photo_variation(kind)[:,:,None] * swatch, 0, 1)
    srgb = np.where(pixels<=.0031308,pixels*12.92,1.055*pixels**(1/2.4)-.055)
    srgb = np.rint(srgb[::-1]*255).astype(np.uint8)
    # Flip the photo back over itself to guarantee equal opposite repeat edges.
    half = srgb[::2,::2]
    row = np.concatenate((half, np.flip(half,axis=1)),axis=1)
    tile = np.concatenate((row,np.flip(row,axis=0)),axis=0)
    filtered = b''.join(b'\x00'+r.tobytes() for r in tile)
    header=struct.pack('>IIBBBBB',tile.shape[1],tile.shape[0],8,2,0,0,0)
    png=b'\x89PNG\r\n\x1a\n'+_chunk(b'IHDR',header)+_chunk(b'IDAT',zlib.compress(filtered))+_chunk(b'IEND',b'')
    with tempfile.TemporaryDirectory() as directory:
        path = Path(directory)/'finish.png'
        path.write_bytes(png)
        img=bpy.data.images.load(str(path),check_existing=False)
        img.name=image_name
        img.pack()
    return img


def assign_uv(mesh, repeat):
    uv=mesh.uv_layers.active or mesh.uv_layers.new(name='Indoor photo UV')
    for face in mesh.polygons:
        axis=max(range(3),key=lambda i:abs(face.normal[i]))
        for idx in face.loop_indices:
            x,y,z=mesh.vertices[mesh.loops[idx].vertex_index].co
            u,v=(x,y) if axis==2 else ((y,z) if axis==0 else (x,z))
            uv.data[idx].uv=(u/repeat[0],v/repeat[1])


def apply(objects):
    count=0
    for obj in objects:
        if obj.type!='MESH' or len(obj.data.materials)!=1:
            continue
        mat=obj.data.materials[0]
        if not mat or not mat.name.startswith(('Campus Commons / ','Library / ')):
            continue
        kind=TYPES.get(mat.name.rsplit(' / ',1)[-1])
        if kind is None:
            continue
        assign_uv(obj.data, SURFACES[kind][1])
        tree=mat.node_tree
        if not tree.nodes.get('Room survey photo'):
            node=tree.nodes.new('ShaderNodeTexImage')
            node.name='Room survey photo'
            node.label='현장 표면 사진 · '+SURFACES[kind][0]
            node.image=material_image(mat,kind)
            tree.links.new(node.outputs['Color'],tree.nodes['Principled BSDF'].inputs['Base Color'])
        count+=1
    return count

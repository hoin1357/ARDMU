"""Bake the fraction of nearby sky blocked by the model, independently of sun and surface colour."""
from pathlib import Path
from math import cos, sin, sqrt, tau
import struct
import tempfile
import zlib

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


UV_NAME = '실제 배치 · 지면 주변광'
PIXEL_M = .27
RADIUS_M = 3.4


def is_ground(mat):
    return mat and (mat.name.startswith('보행면 · ') or mat.get('campus_ground', False))


def sampling_geometry(roots):
    casters, faces, receivers = [], [], []
    for root in roots.values():
        for obj in root.children_recursive:
            if obj.type != 'MESH':
                continue
            mesh = obj.data
            selected = {i for i, mat in enumerate(mesh.materials) if is_ground(mat)}
            if selected:
                receivers.append((obj, selected))
            if obj.get('component_role') == 'floor_registration_anchor':
                continue
            # The filled rectangle around a leaf or net thread is transparent.
            # Actual trunks, wall returns and planter rims contribute normally.
            opaque = {i for i, mat in enumerate(mesh.materials) if mat and i not in selected
                      and not any(k in mat.name for k in ('잎','수관','솔가지','방구망 망눈','그물','골망'))}
            for i in list(opaque):
                mat = mesh.materials[i]
                if mat.use_nodes and any(n.type=='BSDF_PRINCIPLED' and (
                    n.inputs['Alpha'].is_linked or n.inputs['Alpha'].default_value < .90)
                    for n in mat.node_tree.nodes):
                    opaque.discard(i)
            if not opaque:
                continue
            polys = [tuple(p.vertices) for p in mesh.polygons if p.material_index in opaque]
            if not polys:
                continue
            offset = len(casters)
            casters.extend(obj.matrix_world @ v.co for v in mesh.vertices)
            faces.extend(tuple(offset+i for i in p) for p in polys)
    return BVHTree.FromPolygons(casters,faces), receivers


def floor_triangles(receivers):
    polys = []
    for obj, selected in receivers:
        mesh = obj.data
        mesh.calc_loop_triangles()
        vertices = np.asarray([tuple(obj.matrix_world @ v.co) for v in mesh.vertices])
        for tri in mesh.loop_triangles:
            if tri.material_index not in selected:
                continue
            pts = vertices[list(tri.vertices)]
            cross = np.cross(pts[1]-pts[0], pts[2]-pts[0])
            if abs(cross[2]) > .6*np.linalg.norm(cross) and abs(cross[2]) > .0001:
                polys.append(pts)
    return np.asarray(polys)


def height_at_texels(triangles):
    mins = np.floor(triangles[:,:,:2].min(axis=(0,1))) - 1
    maxs = np.ceil(triangles[:,:,:2].max(axis=(0,1))) + 1
    width,height = np.ceil((maxs-mins)/PIXEL_M).astype(int)
    levels = np.full((height,width), -np.inf, dtype=np.float32)
    for pts in triangles:
        uv = (pts[:,:2]-mins)/PIXEL_M - .5
        x0,y0 = np.maximum(0,np.ceil(uv.min(axis=0))).astype(int)
        x1,y1 = np.minimum([width-1,height-1],np.floor(uv.max(axis=0))).astype(int)
        if x1<x0 or y1<y0:
            continue
        a,b,c = uv
        ab,ac = b-a,c-a
        det = ab[0]*ac[1]-ab[1]*ac[0]
        y,x = np.ogrid[y0:y1+1,x0:x1+1]
        s = ((x-a[0])*ac[1]-(y-a[1])*ac[0])/det
        t = (ab[0]*(y-a[1])-ab[1]*(x-a[0]))/det
        inside = (s>=-1.e-7)&(t>=-1.e-7)&(s+t<=1.0000001)
        target = levels[y0:y1+1,x0:x1+1]
        z = pts[0,2] + s*(pts[1,2]-pts[0,2]) + t*(pts[2,2]-pts[0,2])
        np.maximum(target,z,out=target,where=inside)
    return mins, levels


def sky_visibility(tree, origin, levels):
    result = np.full(levels.shape,255,np.uint8)
    rays = []
    # Fixed cosine-weighted directions keep the exposure stable over each paver.
    for i in range(16):
        u=(i+.5)/16
        a=tau*i*.61803398875
        rays.append(Vector((cos(a)*sqrt(u),sin(a)*sqrt(u),sqrt(1-u))))
    for row,col in zip(*np.where(np.isfinite(levels))):
        p = Vector((origin[0]+(col+.5)*PIXEL_M,origin[1]+(row+.5)*PIXEL_M,levels[row,col]+.065))
        hidden=0.
        for ray in rays:
            dist=tree.ray_cast(p,ray,RADIUS_M)[3]
            if dist is not None:
                hidden+=(1-dist/RADIUS_M)**1.5
        result[row,col]=round(255*(1-.83*hidden/len(rays)))
    return result


def packed_image(values):
    def chunk(kind, data):
        return struct.pack('>I',len(data))+kind+data+struct.pack('>I',zlib.crc32(kind+data))
    h,w = values.shape
    rows = b''.join(b'\x00'+row.tobytes() for row in values[::-1])
    file = (b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',w,h,8,0,0,0,0))+
            chunk(b'IDAT',zlib.compress(rows,9))+chunk(b'IEND',b''))
    with tempfile.TemporaryDirectory() as t:
        path=Path(t)/'campus-ground-occlusion.png'
        path.write_bytes(file)
        im=bpy.data.images.load(str(path),check_existing=False)
        im.name=UV_NAME
        im.colorspace_settings.name='Non-Color'
        im.pack()
        return im


def assign_map(mat, im):
    from io_scene_gltf2.blender.com.material_helpers import create_settings_group, get_gltf_node_name
    nodes=mat.node_tree.nodes
    group=bpy.data.node_groups.get(get_gltf_node_name()) or create_settings_group(get_gltf_node_name())
    out=next((n for n in nodes if n.type=='GROUP' and n.node_tree==group),None)
    if out is None:
        out=nodes.new('ShaderNodeGroup')
        out.node_tree=group
    if out.inputs['Occlusion'].is_linked:
        return
    out.location=(330,-450)
    tex=nodes.new('ShaderNodeTexImage')
    tex.image=im
    tex.extension='EXTEND'
    tex.location=(-60,-460)
    uv=nodes.new('ShaderNodeUVMap')
    uv.uv_map=UV_NAME
    uv.location=(-270,-460)
    mat.node_tree.links.new(uv.outputs['UV'],tex.inputs['Vector'])
    mat.node_tree.links.new(tex.outputs['Color'],out.inputs['Occlusion'])


def apply(scene, roots):
    tree, receivers = sampling_geometry(roots)
    origin, heights = height_at_texels(floor_triangles(receivers))
    values = sky_visibility(tree,origin,heights)
    image = packed_image(values)
    size=np.array([values.shape[1],values.shape[0]])*PIXEL_M
    mats=set()
    for obj, selected in receivers:
        mesh=obj.data
        if mesh.users>1:
            mesh=obj.data=mesh.copy()
        primary=mesh.uv_layers.active
        uv=mesh.uv_layers.new(name=UV_NAME)
        xy=np.asarray([tuple(obj.matrix_world @ v.co)[:2] for v in mesh.vertices])
        points=(xy-origin)/size
        ids=np.empty(len(mesh.loops),dtype=np.int32)
        mesh.loops.foreach_get('vertex_index',ids)
        uv.data.foreach_set('uv',points[ids].astype(np.float32).ravel())
        if primary:
            mesh.uv_layers.active=primary
        mats.update(mesh.materials[i] for i in selected)
    for mat in mats:
        assign_map(mat,image)
    meta=f'{values.shape[1]} × {values.shape[0]} · {PIXEL_M} m/px · {len(receivers)} meshes · {len(mats)} materials'
    scene['지면 주변광']=meta
    print('Ground sky visibility',meta,'darkest',int(values.min()),flush=True)

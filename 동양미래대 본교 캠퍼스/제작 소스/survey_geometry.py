"""Local metres for the November photo survey. Blender is Z-up, the viewer is Y-up."""
from collections import defaultdict
import math
import json
from pathlib import Path

import bpy

ASSETS = Path(__file__).with_name("survey_assets")
SURFACE_METRES = json.loads((ASSETS/"surface_scales.json").read_text(encoding="utf8"))
PALETTE = {
    "white": ("e7e6e0", .63), "chalk": ("c8c8be", .73), "base": ("93958e", .55),
    "tile": ("d9dcdb", .32), "stone": ("aca99f", .46), "darkstone": ("57564f", .51),
    "wood": ("c79b69", .55), "oak": ("a77c4c", .56), "concrete": ("c5c3b9", .76),
    "metal": ("a9b0af", .33), "steel": ("565e60", .34), "black": ("303234", .58),
    "glass": ("96b9c1", .24), "tint": ("485d65", .26), "pane": ("78969d", .25),
    "lamp": ("fff2c7", .28), "light": ("f4fffd", .32), "blue": ("134a97", .47),
    "aqua": ("27a5b6", .5), "red": ("953c45", .5), "orange": ("ca6b3e", .53),
    "yellow": ("eac04d", .57), "green": ("477342", .7), "leaf": ("779349", .7),
    "brick": ("ac765b", .83), "paving": ("ad9b86", .81), "asphalt": ("5e6062", .87),
    "earth": ("887e68", .89), "poster": ("f2efe3", .65), "purple": ("705383", .56),
    "lounge_back": ("747379",.86), "lounge_center": ("939297",.82), "lounge_frame": ("343335",.42),
    "sign_white": ("f3f2e9",.52), "sign_exit": ("297453",.51),
    "sign_cu_violet": ("73378f",.46), "sign_cu_green": ("84b934",.47),
    "sign_sub_yellow": ("eec337",.48), "sign_red": ("883d2f",.61),
    "sign_peach": ("eca48d",.60), "sign_plum": ("64496c",.62), "sign_rose": ("ad526b",.59),
    "screen_lilac": ("9587df",.37), "screen_violet": ("51456e",.36),
    "screen_pale": ("c5c2ec",.35), "screen_white": ("faf8fe",.32),
    "prop_vend_glow": ("b8d9f5",.35), "prop_cream": ("dfd7bd",.58),
    "prop_brass": ("b9a370",.32), "prop_seagreen": ("335c50",.48),
    "prop_colaglass": ("657974",.29), "prop_pepsi_blue": ("194391",.48),
    "vinyl_white": ("e6e7e1",.54),
}
_materials = {}
_loaded_images = {}

def image_node(mat,path,data=False):
    node=mat.node_tree.nodes.new("ShaderNodeTexImage")
    image=_loaded_images.get(path)
    if image is None:
        image=bpy.data.images.load(str(path),check_existing=True)
        # An editable .blend from a previous build can still contain a packed
        # photograph at this path. Load the current procedural map from disk.
        if image.packed_file and image.packed_file.data!=path.read_bytes():
            image=bpy.data.images.load(str(path),check_existing=False)
        if data:
            image.colorspace_settings.name="Non-Color"
        if not image.packed_file:
            image.pack()
        _loaded_images[path]=image
    node.image=image
    return node


def reuse_registered_materials():
    """Keep packed survey shaders when rebuilding a small part of a registered campus."""
    prefix="현장사진 · "
    for mat in bpy.data.materials:
        if mat.name.startswith(prefix):
            _materials[mat.name[len(prefix):]]=mat


def material(key):
    if key in _materials:
        return _materials[key]
    name = "현장사진 · " + key
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    for old in list(mat.node_tree.nodes):
        if old.type not in ("OUTPUT_MATERIAL","BSDF_PRINCIPLED"):
            mat.node_tree.nodes.remove(old)
    node = mat.node_tree.nodes.get("Principled BSDF")
    color, rough = PALETTE.get(key, ("ffffff", .64))
    rgb = [((int(color[i:i+2], 16)/255+.055)/1.055)**2.4 for i in (0, 2, 4)]
    node.inputs["Base Color"].default_value = (*rgb, 1)
    node.inputs["Roughness"].default_value = rough
    node.inputs["Alpha"].default_value=1
    node.inputs["Metallic"].default_value=0
    node.inputs["Coat Weight"].default_value=0
    node.inputs["Emission Strength"].default_value=0
    if key in ("steel", "metal","prop_brass"):
        node.inputs["Metallic"].default_value = .77
        node.inputs["Roughness"].default_value = .32 if key=="steel" else .25
    if key in ("lamp", "light"):
        node.inputs["Emission Color"].default_value = (*rgb, 1)
        node.inputs["Emission Strength"].default_value = .72
    if key.startswith("screen_") or key=="prop_vend_glow":
        node.inputs["Emission Color"].default_value = (*rgb,1)
        node.inputs["Emission Strength"].default_value = .29 if key=="prop_vend_glow" else .72
    if key == "glass":
        node.inputs["Alpha"].default_value = .19
        node.inputs["Roughness"].default_value=.10
        mat.surface_render_method = "DITHERED"
    if key in ("glass","pane","tint"):
        node.inputs["Coat Weight"].default_value=.6
        node.inputs["Coat Roughness"].default_value=.085
    if key in SURFACE_METRES:
        tex=image_node(mat,ASSETS/(key+".jpg"))
        mat.node_tree.links.new(tex.outputs["Color"], node.inputs["Base Color"])
        # Blender's glTF exporter recognises the tangent-space normal node and
        # the B/G channels of the packed metallic-roughness texture directly.
        links=mat.node_tree.links
        normal_tex=image_node(mat,ASSETS/(key+"_normal.jpg"),data=True)
        normal=mat.node_tree.nodes.new("ShaderNodeNormalMap")
        links.new(normal_tex.outputs["Color"],normal.inputs["Color"])
        links.new(normal.outputs["Normal"],node.inputs["Normal"])
        orm=image_node(mat,ASSETS/(key+"_orm.png"),data=True)
        channels=mat.node_tree.nodes.new("ShaderNodeSeparateColor")
        links.new(orm.outputs["Color"],channels.inputs["Color"])
        links.new(channels.outputs["Green"],node.inputs["Roughness"])
        links.new(channels.outputs["Blue"],node.inputs["Metallic"])
    _materials[key] = mat
    return mat


class Space:
    def __init__(self, roots, owner, title, origin, angle=0, level=None):
        self.root = roots[owner]
        self.title, self.origin = title, origin
        self.angle = math.radians(angle)
        self.cs, self.sn = math.cos(self.angle), math.sin(self.angle)
        self.level = level
        self.parts = defaultdict(lambda: ([], [], []))
        self.rects, self.blocks, self.treads, self.ceilings = [], [], [], []
        self.floor_levels = []
        self.apertures, self._shell_walls, self.door_entries = [], [], {}
        self.part_properties = {}
        self.h = 3.1

    def world(self, u, v, h):
        x, y, z = self.origin
        return (x + self.cs*u - self.sn*v, y + self.sn*u + self.cs*v, z + h)

    def face(self, key, points, mat, role=None, uv=None,grain_axis=None):
        if self.level and mat=="paving":
            mat="threshold_paving"
        verts, faces, coords = self.parts[(key, mat, role)]
        faces.append(tuple(range(len(verts), len(verts)+len(points))))
        verts.extend(self.world(*p) for p in points)
        if uv is None and mat in SURFACE_METRES:
            from mathutils import Vector
            a,b,c=(Vector(pt) for pt in points[:3])
            normal=(b-a).cross(c-a)
            dominant=max(range(3),key=lambda i:abs(normal[i]))
            axes=[i for i in range(3) if i!=dominant]
            if grain_axis==axes[0]:
                axes.reverse()
            width,height=SURFACE_METRES[mat]
            uv=[(p[axes[0]]/width,p[axes[1]]/height) for p in points]
        elif uv is None:
            a, b, c = points[:3]
            w, h = math.dist(a, b), math.dist(b, c)
            uv = ((0, 0), (w, 0), (w, h), (0, h))[:len(points)]
        coords.extend(uv)

    def box(self, key, u, v, z, w, d, h, mat, role=None, block=False):
        if min(w, d, h) <= .0001:
            return
        x, y, a, b, top = u-w/2, v-d/2, u+w/2, v+d/2, z+h
        low = [(x,y,z),(a,y,z),(a,b,z),(x,b,z)]
        high = [(px,py,top) for px,py,_ in low]
        grain=max(range(3),key=lambda i:(w,d,h)[i]) if mat in ("wood","oak") else None
        for j in range(4):
            k = (j+1)%4
            self.face(key, [low[j],low[k],high[k],high[j]], mat, role,grain_axis=grain)
        self.face(key, high, mat, role,grain_axis=grain)
        self.face(key, low[::-1], mat, role,grain_axis=grain)
        if block:
            self.blocks.append([x,y,a,b,z,top])

    def rod(self, key, p, q, width, mat, role=None, sides=8):
        from mathutils import Vector
        a, b = Vector(p), Vector(q)
        direction = (b-a).normalized()
        across = direction.cross(Vector((0,0,1)) if abs(direction.z)<.95 else Vector((1,0,0))).normalized()
        up = direction.cross(across)
        circle = [width*(across*math.cos(2*math.pi*j/sides)+up*math.sin(2*math.pi*j/sides)) for j in range(sides)]
        for j, r in enumerate(circle):
            t = circle[(j+1)%sides]
            self.face(key, [a+r,a+t,b+t,b+r], mat, role)
        for a0, rings in [(a,circle[::-1]),(b,circle)]:
            for j in range(1,sides-1):
                self.face(key, [a0+rings[0],a0+rings[j],a0+rings[j+1]], mat, role)

    def panel(self, key, u, v, z, width, height, normal, mat):
        from survey_model_details import model_panel
        if model_panel(self,key,u,v,z,width,height,normal,mat):
            return
        # Right vector as seen from in front of the lettering.
        nx, ny = normal
        dx, dy = -ny*width/2, nx*width/2
        self.face(key, [(u-dx,v-dy,z),(u+dx,v+dy,z),(u+dx,v+dy,z+height),(u-dx,v-dy,z+height)],
                  mat, uv=((0,0),(1,0),(1,1),(0,1)))

    def wall(self, key, p, q, z, height, mat, thickness=.12, role=None):
        x,y=p; a,b=q
        self.box(key,(x+a)/2,(y+b)/2,z,abs(x-a)+thickness,abs(y-b)+thickness,height,mat,role)

    def aperture(self, u, v, normal, width, z, height):
        """Open a rectangular gap in the perimeter, including its skirting."""
        axis = 0 if abs(normal[0]) > abs(normal[1]) else 1
        at = (u, v)
        across = at[1-axis]
        self.apertures.append((axis,at[axis],across-width/2,across+width/2,z,z+height))

    def _build_shell_walls(self):
        for key,p,q,z,h,mat,thick in self._shell_walls:
            axis = 0 if p[0] == q[0] else 1
            along = 1-axis
            extent = (min(p[along],q[along])-thick/2,max(p[along],q[along])+thick/2)
            segments = [(*extent,z,z+h)]
            for cut_axis,plane,left,right,base,top in self.apertures:
                if axis != cut_axis or abs(p[axis]-plane) > .45:continue
                blocks = []
                for lo,hi,low,high in segments:
                    a,b = max(lo,left),min(hi,right)
                    l,t = max(low,base),min(high,top)
                    if a>=b or l>=t:
                        blocks.append((lo,hi,low,high))
                        continue
                    blocks.extend(((lo,a,low,high),(b,hi,low,high),(a,b,low,l),(a,b,t,high)))
                segments = blocks
            for lo,hi,low,high in segments:
                xy=[0.,0.]; xy[axis]=p[axis]; xy[along]=(lo+hi)/2
                size=[0.,0.]; size[axis]=thick; size[along]=hi-lo
                self.box(key,*xy,low,*size,high-low,mat)
        self._shell_walls.clear()

    def shell(self, rects, floor="tile", wall="white", ceiling="white", height=3.1, ceilings=(),floor_levels=()):
        """Merge touching room rectangles and leave shared entries physically open."""
        self.rects, self.h = rects, height
        self.ceilings=list(ceilings)
        self.floor_levels=list(floor_levels)
        cuts=[*rects,*ceilings,*floor_levels]
        xs = sorted({x for r in cuts for x in (r[0],r[2])})
        ys = sorted({y for r in cuts for y in (r[1],r[3])})
        cells = {(i,j) for i,(x,a) in enumerate(zip(xs,xs[1:])) for j,(y,b) in enumerate(zip(ys,ys[1:]))
                 if any(l<(x+a)/2<r and s<(y+b)/2<t for l,s,r,t in rects)}
        for i,j in sorted(cells):
            x,a,y,b=xs[i],xs[i+1],ys[j],ys[j+1]
            def top(ii,jj):
                u,v=(xs[ii]+xs[ii+1])/2,(ys[jj]+ys[jj+1])/2
                return next((r[4] for r in ceilings if r[0]<u<r[2] and r[1]<v<r[3]),height)
            h=top(i,j)
            base = next((r[4] for r in floor_levels if r[0]<(x+a)/2<r[2] and r[1]<(y+b)/2<r[3]),0)
            finish=floor
            if self.level=="inside8f1" and floor=="stone":
                finish="atrium_floor"
            elif self.level=="inside4" and -10.6<=(x+a)/2<=-5.4 and (y+b)/2>1.48:
                finish="lounge_floor"
            self.face("바닥",[(x,y,base),(a,y,base),(a,b,base),(x,b,base)],finish)
            self.face("천장",[(x,b,h),(a,b,h),(a,y,h),(x,y,h)],ceiling)
            for n,p,q in [((i-1,j),(x,y),(x,b)),((i+1,j),(a,y),(a,b)),
                          ((i,j-1),(x,y),(a,y)),((i,j+1),(x,b),(a,b))]:
                if n not in cells:
                    self._shell_walls.append(("벽체",p,q,base,h-base,wall,.12))
                    self._shell_walls.append(("걸레받이",p,q,base+.01,.11,"base",.16))
                elif top(*n)<h:
                    neighbor=top(*n)
                    self.wall("천장 단차",p,q,neighbor,h-neighbor,wall)

    def finish(self):
        self._build_shell_walls()
        bpy.context.view_layer.update()
        for (key, mat, role), (verts, faces, coords) in self.parts.items():
            name = self.title + " · " + key
            mesh = bpy.data.meshes.new(name)
            mesh.from_pydata(verts, [], faces)
            mesh.materials.append(material(mat))
            uv = mesh.uv_layers.new()
            for loop, xy in zip(uv.data, coords):
                loop.uv = xy
            mesh.update()
            ob = bpy.data.objects.new(name, mesh)
            self.root.users_collection[0].objects.link(ob)
            ob.parent = self.root
            ob.matrix_parent_inverse = self.root.matrix_world.inverted()
            ob["photo_survey"] = True
            ob["부위"] = name
            ob["component_role"] = role or ("survey_interior" if self.level else "survey_exterior")
            if self.level:
                ob["survey_level"] = self.level
            for prop,value in self.part_properties.get(key,{}).items():
                ob[prop]=value

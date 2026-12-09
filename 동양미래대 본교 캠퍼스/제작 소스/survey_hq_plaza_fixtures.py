"""Visible fixtures in photos 28, 29, 88 and 89 of the November walk."""
import csv
import math
from functools import lru_cache
from pathlib import Path
from random import Random
import struct
import tempfile
import zlib

import bpy
import numpy as np
from mathutils import Vector

from survey_geometry import Space, material


GRADE = 12.94
SRC = Path(__file__).resolve().parent


def png_rgb(path, rgb):
    def chunk(tag, payload):
        crc = zlib.crc32(tag + payload)
        return struct.pack(">I", len(payload)) + tag + payload + struct.pack(">I", crc)

    h, w, _ = rgb.shape
    scanlines = b"".join(b"\x00" + row.tobytes() for row in rgb)
    header = struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) +
                     chunk(b"IDAT", zlib.compress(scanlines, 9)) + chunk(b"IEND", b""))


def pack_samples(photo, samples, directory):
    # Quads use TL/TR/BR/BL in the 850px-wide upright survey preview.
    # Only these small object surfaces enter the model.
    image = bpy.data.images.load(str(photo), check_existing=False)
    try:
        w, h = image.size
        image.scale(1700, round(h * 1700 / w))
        w, h = image.size
        data = np.empty(w * h * 4, dtype=np.float32)
        image.pixels.foreach_get(data)
        pixels = data.reshape(h, w, 4)[::-1, :, :3]
        for key, sw, sh, quad in samples:
            tl, tr, br, bl = np.asarray(quad, dtype=float) * w / 850
            u = (np.arange(sw)[None, :, None] + .5) / sw
            v = (np.arange(sh)[:, None, None] + .5) / sh
            pos = (1-v)*((1-u)*tl+u*tr) + v*((1-u)*bl+u*br)
            coords = np.floor(pos).astype(int)
            x, y = coords[..., 0], coords[..., 1]
            dx, dy = (pos - coords)[..., :1], (pos - coords)[..., 1:]
            linear = (1-dy)*((1-dx)*pixels[y,x]+dx*pixels[y,x+1]) + dy*((1-dx)*pixels[y+1,x]+dx*pixels[y+1,x+1])
            srgb = np.where(linear <= .0031308, linear*12.92, 1.055*np.maximum(linear, 0)**(1/2.4)-.055)
            path = directory / (key + ".png")
            png_rgb(path, np.rint(np.clip(srgb, 0, 1)*255).astype(np.uint8))
            mat = material(key)
            nt = mat.node_tree
            shader = nt.nodes.get("Principled BSDF")
            tex = nt.nodes.new("ShaderNodeTexImage")
            tex.image = bpy.data.images.load(str(path))
            tex.image.pack()
            nt.links.new(tex.outputs["Color"], shader.inputs["Base Color"])
            shader.inputs["Roughness"].default_value = .77
    finally:
        bpy.data.images.remove(image)


def prepare_materials():
    with (SRC / "photo-survey.tsv").open(encoding="utf8", newline="") as f:
        names = {int(row["id"]): row["file"] for row in csv.DictReader(f, delimiter="\t")}
    photos = SRC.parents[1] / "사진"
    if not photos.is_dir():
        photos = SRC.parents[1]
    with tempfile.TemporaryDirectory(prefix="survey_assets-plaza-") as td:
        folder = Path(td)
        signs = [
            ("plaza_hq_stone", 300, 154, [(250, 205), (385, 205), (385, 274), (250, 274)]),
            ("plaza_pointer_two", 160, 29, [(178, 56), (234, 73), (234, 85), (178, 68)]),
            ("plaza_pointer_three", 160, 34, [(249, 87), (292, 77), (292, 90), (249, 100)]),
            ("plaza_pointer_4567", 191, 31, [(250, 106), (318, 109), (318, 121), (250, 118)]),
            ("plaza_pointer_eight", 191, 31, [(250, 121), (318, 123), (318, 135), (250, 134)]),
            ("plaza_pointer_field", 191, 31, [(250, 136), (318, 137), (318, 149), (250, 149)]),
        ]
        pack_samples(photos/names[28], signs, folder)
        pack_samples(photos/names[29], [
            ("plaza_access_notice", 122, 223, [(128, 241), (179, 242), (175, 337), (124, 337)]),
        ], folder)
        pack_samples(photos/names[88], [
            ("plaza_pine_binding", 104, 112, [(169, 279), (188, 278), (190, 305), (166, 307)]),
            ("plaza_clipped_leaf", 255, 165, [(294,399),(456,385),(480,458),(291,461)]),
        ], folder)
        # The photo has the same .2 m setts through the ochre stripe. Preserve
        # their joints and surface grain rather than switching to brick bond.
        gray = bpy.data.images.load(str(SRC/"survey_assets"/"paving.jpg"))
        try:
            w,h = gray.size
            pixels=np.empty(w*h*4,dtype=np.float32);gray.pixels.foreach_get(pixels)
            linear=pixels.reshape(h,w,4)[::-1,:,:3]
            srgb=np.where(linear<.00313,linear*12.92,1.055*linear**(1/2.4)-.055)
            path=folder/"plaza_ochre_setts.png"
            png_rgb(path,np.rint(255*np.clip(srgb*np.array([1.11,.94,.76]),0,1)).astype(np.uint8))
            mat=material("plaza_ochre_setts")
            tex=mat.node_tree.nodes.new("ShaderNodeTexImage")
            tex.image=bpy.data.images.load(str(path));tex.image.pack()
            mat.node_tree.links.new(tex.outputs["Color"],mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"])
        finally:
            bpy.data.images.remove(gray)


def plaza_grade(roots):
    """Re-use the actual outdoor walking faces; exclude trees, canopies and roofs."""
    from campus_dem import ground_z
    candidates = []
    for owner in ("LAND","SITE","H2"):
        for obj in roots[owner].children_recursive:
            if obj.type!="MESH":
                continue
            name=obj.get("부위",obj.name)
            if not (obj.get("component_role")=="walk_surface" or name.startswith("지면 ·")
                    or "잔디광장 · 바닥과 녹지" in name):
                continue
            bounds=[obj.matrix_world@Vector(p) for p in obj.bound_box]
            xx=[p.x for p in bounds];yy=[p.y for p in bounds]
            x0,x1,y0,y1=min(xx),max(xx),min(yy),max(yy)
            if x0>94 or x1<53 or y0>62 or y1<35:
                continue
            inv=obj.matrix_world.inverted_safe()
            down=(inv.to_3x3()@Vector((0,0,-1))).normalized()
            candidates.append((obj, inv, down, x0, x1, y0, y1))
    @lru_cache(maxsize=None)
    def height(x,y):
        terrain=ground_z(x,y)
        for obj,inv,down,x0,x1,y0,y1 in candidates:
            if x0-.005<=x<=x1+.005 and y0-.005<=y<=y1+.005:
                hit,position,_,_=obj.ray_cast(inv@Vector((x,y,13.3)),down)
                if hit:
                    terrain=max(terrain,(obj.matrix_world@position).z)
        return min(13.09,terrain)
    return height


def long_plaza_bed(roots):
    # The 2025 orthophoto fixes the capsule around the existing lamp. The
    # southern strip follows the slope of the paved H1/H2 approach in #26.
    # The paved ramp below it remains open to traffic.
    s=Space(roots,"SITE","1·2호관 사이 사진 속 돌화단과 보도",(0,0,0))
    # An older photo-survey strip cut diagonally through the new stonework at
    # a fixed elevation. Its eastern tip floated above the downhill path.
    for obj in list(roots["SITE"].children_recursive):
        if obj.get("photo_survey") and obj.get("부위","").startswith("1·2호관 사이 보도 띠 · "):
            mesh=obj.data
            bpy.data.objects.remove(obj,do_unlink=True)
            if mesh.users==0:bpy.data.meshes.remove(mesh)
    grade=plaza_grade(roots)
    stations=np.linspace(56.3,92.,45)
    supports=[max(GRADE-.158*max(0.,x-61.),
                  *(grade(x,y) for y in (49.53,51.4,53.2,55.1,57.0,58.8,60.42))) for x in stations]
    # A continuous longitudinal grade covers residual DEM triangles at the
    # registered seams. Limit slope over short paver and band segments.
    heights=[max(h-.175*abs(x-u) for u,h in zip(stations,supports)) for x in stations]
    def ramp(x):
        return float(np.interp(x,stations,heights))
    def cap(outset):
        x0,x1,y,r = 59.98,90.4,48.03,1.39+outset
        pts=[(x0+(x1-x0)*i/30,y-r) for i in range(31)]
        pts.extend((x1+r*math.cos(k*math.pi/12-math.pi/2),y+r*math.sin(k*math.pi/12-math.pi/2)) for k in range(1,13))
        pts.extend((x1-(x1-x0)*i/30,y+r) for i in range(1,31))
        pts.extend((x0+r*math.cos(k*math.pi/12+math.pi/2),y+r*math.sin(k*math.pi/12+math.pi/2)) for k in range(1,12))
        return pts
    outside,inside,hedge=cap(0),cap(-.16),cap(-.34)
    for i,a in enumerate(outside):
        j=(i+1)%len(outside);b=outside[j]
        qa,qb=inside[i],inside[j];ha,hb=hedge[i],hedge[j]
        def lift(p,h):return (*p,ramp(p[0])+h)
        s.face("분홍 화강석 화단 외벽",[lift(a,-.04),lift(b,-.04),lift(b,.45),lift(a,.45)],"plaza_ochre_setts",
               uv=[(0,0),(.44,0),(.44,.30),(0,.30)])
        s.face("화단 덮개석",[lift(a,.452),lift(b,.452),lift(qb,.452),lift(qa,.452)],"stone")
        s.face("화단 속 낮게 깎은 생울타리",[lift(qa,.42),lift(qb,.42),lift(hb,.76),lift(ha,.76)],
               "plaza_clipped_leaf",uv=[(0,0),(math.dist(a,b)/.68,0),(math.dist(a,b)/.68,.8),(0,.8)])
        midpoint=(min(90.4,max(59.98,ha[0])),48.03)
        midpoint_b=(min(90.4,max(59.98,hb[0])),48.03)
        top=[lift(ha,.76),lift(hb,.76),lift(midpoint_b,.79),lift(midpoint,.79)]
        if math.dist(midpoint,midpoint_b)<.001:top=top[:3]
        s.face("생울타리 윗면",top,"plaza_clipped_leaf",uv=[(p[0]/.82,p[1]/.65) for p in top])

    def tiles(xlist,ylist,ochre_x,ochre_y,level):
        for x0,x1 in zip(xlist,xlist[1:]):
            for y0,y1 in zip(ylist,ylist[1:]):
                mat="plaza_ochre_setts" if any(a<x0+.02<b for a,b in ochre_x) or any(a<y0+.02<b for a,b in ochre_y) else "paving"
                corners=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
                # Triangles conform to changes of slope; both triangles share
                # the same campus-scale UV grid, even across the ochre strip.
                pts=[(x,y,level(x,y)) for x,y in corners]
                for inds in ((0,1,2),(0,2,3)):
                    s.face("사진에 이어지는 보도 포석",[pts[k] for k in inds],mat,"walk_surface",
                           uv=[(pts[k][0]/.60,pts[k][1]/.80) for k in inds])
    # Don't floor over the photographed flowerbed. Only tile the unbroken
    # approach north of it and the visible H1 stone forecourt west of the ramp.
    xs=sorted({56.3,58.35,63.2,63.6,70.0,70.4,*[60+i*1.5 for i in range(21)],91.4})
    ys=[49.50,51.1,52.65,53.05,54.5,56.0,57.5,59.0,60.45]
    tiles(xs,ys,[(63.2,63.6),(70,70.4)],[(52.65,53.05)],
          lambda x,y:ramp(x)+.031)
    tx=[54.3,56,57.4,57.8,59.4,61.0,63.2,63.6,65.0,66.5,67.52]
    ty=[37.37,38.5,40.0,41.5,41.9,43.5,45.0,46.55]
    tiles(tx,ty,[(57.4,57.8),(63.2,63.6)],[(41.5,41.9)],lambda x,y:max(12.91,grade(x,y))+.028)
    s.finish()
    from pine_pads import model
    from trees_faculty import child
    from tree_detail import TreeMesh, material as tree_finish
    foliage=TreeMesh()
    for k,(x,spread,h) in enumerate(((62.0,1.15,2.25),(68.2,1.45,2.55),(74.6,1.32,2.32),(83.3,1.05,2.02))):
        location=Vector((x,48.06,ramp(x)+.57+h*.5))
        model(foliage,Random(2830+k),location,Vector((spread,min(1.25,spread),h*.5)),"layered")
    label="1호관 앞 긴 화단 · 사진 속 전정 소나무"
    obj=child(roots["LAND"],label,Vector((70.,48.,12.)))
    needles=tree_finish("수목 · 전정한 바늘잎","needle_spray.png",True)
    foliage.replace(obj,[tree_finish("수목 · 세로 결 껍질","bark.jpg"),needles,needles,
                        tree_finish("수목 · 바늘잎 속의 촘촘한 잎송이","needle_pad.png",True)])
    obj["photo_survey"]=True;obj["부위"]=label


def campus_headquarters(roots):
    # The 28 frontage has the canopy to the west and the HQ steps on the east.
    # Use the already registered planted rectangle between them, not the aisle.
    s = Space(roots, "SITE", "1호관 차양 옆 현장 화단", (44.1, 31.50, GRADE))
    ring = [(.03,.23), (.08,.48), (.17,.69), (.35,.77), (.55,.98), (.66,.95),
            (.75,.85), (.89,.71), (.97,.58), (.99,.38), (.95,.17), (.79,.10),
            (.60,.06), (.40,.04), (.14,.03)]
    center = (.49,.49)
    def rock(u, h, depth):
        return (-1.86*(u-.5), depth, .69+h*.96)
    for i, (u,h) in enumerate(ring):
        v,j = ring[(i+1) % len(ring)]
        # Facets carry the same registered UVs over their shared edges.
        s.face("화단 석명판 전면",
               [rock(*center,.40),rock(v,j,.29),rock(u,h,.29)],
               "plaza_hq_stone", uv=[center, (v,j), (u,h)])
        back_a = rock(.5+.82*(u-.5), .5+.86*(h-.5), -.36)
        back_b = rock(.5+.82*(v-.5), .5+.86*(j-.5), -.36)
        s.face("화단 석명판 측면",[rock(u,h,.29),back_a,back_b,rock(v,j,.29)],"darkstone")
        s.face("화단 석명판 후면",[back_b,back_a,rock(.5,.5,-.42)],"darkstone")

    x,y = 1.03,.28
    s.rod("방향 표지 기둥",(x,y,.03),(x,y,3.34),.054,"metal",sides=12)
    s.rod("방향 표지 하부 보호캡",(x,y,.03),(x,y,.63),.081,"base",sides=12)
    blades = [("two",1.01, 1, .35),("three",.84,-1,-.28),
              ("4567",1.15,-1,.02),("eight",1.15,-1,.02),("field",1.15,-1,.02)]
    for i,(label,length,direction,slope) in enumerate(blades):
        z = 2.98-i*.175
        w = length / math.sqrt(1+slope*slope)
        end=(x+direction*w,y+slope*w)
        p=(x,y);q=end
        if direction==1:
            p,q=q,p
        front=[(p[0],p[1]+.022,z),(q[0],q[1]+.022,z),
               (q[0],q[1]+.022,z+.155),(p[0],p[1]+.022,z+.155)]
        s.face("방향판 사진 면",front,"plaza_pointer_"+label,uv=[(0,0),(1,0),(1,1),(0,1)])
        s.face("방향판 뒷면",[(a,b-.044,c) for a,b,c in reversed(front)],"steel")
        s.face("방향판 윗날",[front[3],front[2],(q[0],q[1]-.022,z+.155),(p[0],p[1]-.022,z+.155)],"metal")
    s.finish()

    # Photo 29 places this sign immediately beside the existing forecourt light.
    s = Space(roots, "SITE", "1호관 앞 둥근 화단 안내문", (59.65,48.05,GRADE))
    x,y=-1.00,.39
    s.rod("안내문 둥근 기둥",(x,y,.02),(x,y,1.22),.020,"metal")
    facing=(-.91,.415)
    s.panel("안내문 금속 테두리",x,y,.28,.458,.84,facing,"metal")
    s.panel("안내문 현장 사진",x+facing[0]*.011,y+facing[1]*.011,
            .297,.426,.808,facing,"plaza_access_notice")
    s.finish()


def refresh_clock_hedges(roots):
    """Replace only the three beds seen from photo station 88."""
    beds = (("촘촘한 앞 생울타리",-35.86,-29.59,41.50,49.60,.75),
            ("소나무 아래 뒤 생울타리",-35.10,-25.15,50.14,52.23,.70),
            ("덮개와 시계 사이 낮은 식재",-29.02,-24.92,41.70,44.55,.68))
    title = "4호관 앞 사진의 화단"
    names = {title+" · "+bed[0] for bed in beds}
    for obj in list(roots["LAND"].children_recursive):
        if obj.get("photo_survey") and obj.get("부위") in names:
            mesh = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            if mesh.users == 0:
                bpy.data.meshes.remove(mesh)
    # The JPEG is sampled from the foreground of 88, with the baked daylight
    # removed once. Reading it as sRGB avoids brightening the crop twice.
    key = "plaza_clock_leaf_88"
    mat = material(key)
    nodes = mat.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    tex = next((n for n in nodes if n.type == "TEX_IMAGE"), None)
    if tex is None:
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(str(SRC/"survey_assets"/"clock_hedge_88.jpg"),check_existing=True)
        tex.image.pack()
    mat.node_tree.links.new(tex.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = .94
    shader.inputs["Specular IOR Level"].default_value = .16
    s = Space(roots,"LAND",title,(0,0,0))
    rng = Random(88)
    for bank,x0,x1,y0,y1,h in beds:
        cols,rows = math.ceil((x1-x0)/.44),math.ceil((y1-y0)/.44)
        def height(x,y):
            edge = max(0., min(1., min(x-x0,x1-x,y-y0,y1-y)/.35))
            return GRADE+h+.17*edge+.031*math.sin(3.1*x+.8*y)+.026*math.cos(1.2*x-3.2*y)
        def point(i,j):
            x = x0+(x1-x0)*i/cols
            y = y0+(y1-y0)*j/rows
            # Pull diagonal corners inward, like the rounded clipping in 88.
            if i in (0,cols) and j in (0,rows):
                x += .13 if i == 0 else -.13
                y += .13 if j == 0 else -.13
            return x,y,height(x,y)
        def top_uv(x,y,z):
            return ((x-x0+.12*(y-y0))/1.42, ((y-y0)-.12*(x-x0))/.79)
        for i in range(cols):
            for j in range(rows):
                p = [point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)]
                s.face(bank,p,key,uv=[top_uv(*v) for v in p])
        border = ([(i,0) for i in range(cols)]+[(cols,j) for j in range(rows)]+
                  [(i,rows) for i in range(cols,0,-1)]+[(0,j) for j in range(rows,0,-1)])
        along = 0
        for a,b in zip(border,border[1:]+border[:1]):
            x,y,z = point(*a)
            u,v,w = point(*b)
            end = along+math.hypot(u-x,v-y)/1.42
            base = GRADE+.25
            s.face(bank,[(x,y,base),(u,v,base),(u,v,w),(x,y,z)],key,
                   uv=[(along,0),(end,0),(end,(w-base)/.79),(along,(z-base)/.79)])
            along = end
        # Short irregular shoots above the rounded canopy break the hard edge
        # at eye level. Use the leaf colours from the same photographic swatch.
        for _ in range(round((x1-x0)*(y1-y0)*18)):
            x,y = rng.uniform(x0+.06,x1-.06),rng.uniform(y0+.06,y1-.06)
            z = height(x,y)-.008
            angle = rng.random()*2*math.pi
            for i in range(3):
                direction = angle+i*2.1
                dx,dy = math.cos(direction),math.sin(direction)
                length = rng.uniform(.042,.092)
                width = length*.23
                lift = rng.uniform(.025,.064)
                leaf = [(x,y,z),(x+dx*length*.55-dy*width,y+dy*length*.55+dx*width,z+lift*.75),
                        (x+dx*length,y+dy*length,z+lift),(x+dx*length*.55+dy*width,y+dy*length*.55-dx*width,z+lift*.72)]
                u,v = rng.random(),rng.random()
                s.face(bank,leaf,key,uv=[(u,v),(u+.012,v+.009),(u+.024,v),(u+.012,v-.009)])
    s.finish()


def clock_garden(roots):
    from tree_contacts import TITLE, ring, center
    refresh_clock_hedges(roots)
    s = Space(roots, "LAND", "4호관 앞 사진의 화단", (0,0,0))
    # The trunk centres and inclination of the four visible pines are already
    # registered. Fit each straw mat to the actual bark at this height.
    shown = {"뒤쪽 층진 큰 수관":(0,), "앞쪽에 겹쳐 보이는 전정 수관":(2,3,5)}
    for suffix, ids in shown.items():
        obj = next((o for o in roots["LAND"].children_recursive if o.get("부위")==TITLE+suffix), None)
        if not obj:
            continue
        rings = [min(p.vertices) for p in obj.data.polygons
                 if p.material_index==0 and len(p.vertices)==7][::2]
        for i in ids:
            start = rings[i]
            a=ring(obj,range(start,start+7)); b=ring(obj,range(start+7,start+14))
            c,d=center(a),center(b)
            if d.z-c.z <= .20:
                continue
            middle=min(c.z+1.15,d.z-.12)
            heights=[middle-.19,middle-.13,middle+.15,middle+.20]
            sides=[]
            for z,factor in zip(heights,(1.24,1.17,1.15,1.20)):
                t=(z-c.z)/(d.z-c.z)
                axis=c.lerp(d,t)
                end=[pa.lerp(pb,t) for pa,pb in zip(a,b)]
                sides.append([axis+(p-axis)*factor for p in end])
            for j in range(7):
                k=(j+1)%7
                for r,v0,v1 in [(0,0,.14),(1,.14,.88),(2,.88,1)]:
                    s.face("소나무 볏짚 보호띠",[sides[r][j],sides[r][k],sides[r+1][k],sides[r+1][j]],
                           "plaza_pine_binding",uv=[(0,v0),(1,v0),(1,v1),(0,v1)])

    # Only the visible louvred cover in #88, entirely inside the clock bed.
    x,y=-30.15,46.25
    s.box("낮은 루버 덮개",x,y,GRADE+.38,3.45,1.85,.81,"black")
    for layer in range(5):
        z=GRADE+.46+layer*.135
        s.box("루버 그림자와 턱",x,y,z,3.53,1.93,.043,"steel")
    s.box("루버 윗덮개",x,y,GRADE+1.19,3.60,2.00,.058,"steel")
    s.finish()


def lawn_edge(roots):
    # Walking side of the south-west corner of the central lawn. The chain
    # stays inside the grass, leaving the full paving width available.
    s = Space(roots, "SITE", "광장 잔디 안쪽 낮은 통제줄", (0,0,GRADE))
    path=[(-16.55,39.91),(-13.85,39.91),(-11.15,39.91)]
    for x,y in path:
        s.rod("받침 원판",(x,y,.055),(x,y,.092),.132,"metal",sides=14)
        s.rod("은색 줄 기둥",(x,y,.09),(x,y,.70),.022,"metal",sides=9)
        s.rod("둥근 기둥 마개",(x,y,.68),(x,y,.73),.040,"metal",sides=9)
    for a,b in zip(path,path[1:]):
        def at(t):
            return (a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),.655-.70*t*(1-t))
        for j in range(18):
            s.rod("연두색 통제줄",at(j/18),at((j+1)/18),.010,"leaf",sides=5)
    s.finish()
    # Photo 89 looks down the corridor between the clock garden and the west
    # side of the central lawn. Its square stone rows cover the full aisle.
    # The edges below follow the registered clock kerb and lawn lip; a strip
    # through the adjacent planting would obscure the existing lawn/benches.
    s=Space(roots,"SITE","도서관·4호관 사이 실사 보도",(0,0,GRADE))
    xs=(-24.0,-21.8,-19.55,-17.05)
    ys=(33.65,36.,39.40,43.0,47.2,51.0,54.1,57.50)
    for x0,x1 in zip(xs,xs[1:]):
        for y0,y1 in zip(ys,ys[1:]):
            corners=[(x0,y0,.026),(x1,y0,.026),(x1,y1,.026),(x0,y1,.026)]
            s.face("회색 정방형 포석",corners,"paving","walk_surface",
                   uv=[(x/.60,y/.80) for x,y,_ in corners])
    s.finish()


def apply(roots):
    prepare_materials()
    campus_headquarters(roots)
    long_plaza_bed(roots)
    clock_garden(roots)
    lawn_edge(roots)

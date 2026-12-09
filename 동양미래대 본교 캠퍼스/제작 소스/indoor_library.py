"""Walkable library interiors composed from details visible in the campus footage.

Both rooms use local coordinates, floor level 0 and camera-facing opening at -Y.
The furniture and finishes are recognizable reconstructions of the visible spaces.
"""
from collections import defaultdict
from math import cos, pi, sin
from random import Random

import bpy
from mathutils import Vector


# Values are sRGB paint/surface swatches. Blender shaders consume linear values.
PALETTE = {
    "plaster": "#edece4", "chalk": "#f7f4e8", "milk": "#efebdb",
    "oak": "#ab7d51", "oak-light": "#c49970", "oak-mid": "#b78d65",
    "oak-dark": "#976f4f", "walnut": "#71513f", "wood-panel": "#775a47",
    "groove": "#554d45", "tile-a": "#9d9994", "tile-b": "#a6a39c",
    "tile-c": "#a09d98", "carpet": "#77787a", "graphite": "#353a3a",
    "rubber": "#23292a", "alloy": "#adb1aa", "chrome": "#a2aaa9",
    "blind": "#c4c3bb", "day-glass": "#9cbdcd", "day-reflection": "#bbd3d8",
    "soft-gray": "#aaa8a7", "sofa-edge": "#92918f", "oat": "#c7b99d",
    "blush": "#ce9ea9", "denim": "#667e92", "marble": "#e1ded5",
    "mint": "#a6cec0", "mint-grout": "#c3dfd4", "mint-tile": "#a1c6b7",
    "pale-mint": "#c5dfd2", "ceiling": "#c0d9cc", "base": "#707671",
    "light": "#fff5dc", "warm-light": "#ffdfb0", "blue": "#6c97b0",
    "green": "#89a675", "forest": "#547856", "leaf-light": "#a3b77d",
    "coral": "#cb7d78", "amber": "#d0b575", "plum": "#9987a3",
    "paper": "#eee4cf", "sky-ink": "#536b7a", "black-glass": "#344349",
}
METALLIC = {"alloy": .65, "chrome": .8}
EMISSIVE = {"light": 1.35, "warm-light": .95, "day-glass": .30,
            "day-reflection": .28}
COVER_COLORS = ["blue", "coral", "chalk", "green", "plum", "amber", "denim"]
FLOOR_SIZE = (12.0, 10.0)


def swatch(hex_value):
    vals = [int(hex_value[n:n+2], 16) / 255 for n in (1, 3, 5)]
    return tuple(v / 12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in vals)+(1,)


def material(key):
    name = "Library / " + key
    existing = bpy.data.materials.get(name)
    if existing:
        return existing
    mat = bpy.data.materials.new(name)
    rgba = swatch(PALETTE[key])
    mat.diffuse_color = rgba
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Metallic"].default_value = METALLIC.get(key, 0)
    bsdf.inputs["Roughness"].default_value = .32 if key in METALLIC else .72
    if key in EMISSIVE:
        bsdf.inputs["Emission Color"].default_value = rgba
        bsdf.inputs["Emission Strength"].default_value = EMISSIVE[key]
    return mat


class Room:
    """Batch disconnected solids by surface, for a modest number of GLB draw calls."""
    def __init__(self, prefix):
        self.prefix = prefix
        self.batches = defaultdict(lambda: ([], []))

    def mesh(self, surface, vertices, polygons):
        points, faces = self.batches[surface]
        offset = len(points)
        points.extend(vertices)
        faces.extend(tuple(index + offset for index in face) for face in polygons)

    def ring_solid(self, surface, rings):
        n = len(rings[0])
        faces = [tuple(reversed(range(n)))]
        for k in range(len(rings)-1):
            for i in range(n):
                j = (i+1) % n
                faces.append((k*n+i, k*n+j, (k+1)*n+j, (k+1)*n+i))
        faces.append(tuple((len(rings)-1)*n+i for i in range(n)))
        self.mesh(surface, [p for ring in rings for p in ring], faces)

    def box(self, color, x, y, bottom, w, d, h):
        corners = ((x-w/2,y-d/2), (x+w/2,y-d/2), (x+w/2,y+d/2), (x-w/2,y+d/2))
        self.ring_solid(color, [[(a,b,z) for a,b in corners] for z in (bottom,bottom+h)])

    def cushion(self, color, x, y, z, width, depth, height, radius=.055):
        """Soft-edged pad with a bevel around both the top and bottom faces."""
        bevel = min(height*.19, radius*.48)
        rings = []
        for level, reduction in ((z,bevel),(z+bevel,0),(z+height-bevel,0),(z+height,bevel)):
            hw, hd = width/2-reduction, depth/2-reduction
            r = min(radius,hw*.75,hd*.75)
            ring = []
            for i,(a,b) in enumerate(((hw-r,hd-r),(-hw+r,hd-r),(-hw+r,-hd+r),(hw-r,-hd+r))):
                for step in range(4):
                    angle = (i + step/3) * pi/2
                    ring.append((x+a+r*cos(angle), y+b+r*sin(angle), level))
            rings.append(ring)
        self.ring_solid(color, rings)

    def rod(self, color, start, end, radius, top_radius=None, sides=8):
        a, b = Vector(start), Vector(end)
        axis = (b-a).normalized()
        seed = Vector((0,1,0)) if abs(axis.z)>.85 else Vector((0,0,1))
        u = axis.cross(seed).normalized()
        v = axis.cross(u)
        rings = []
        for pos,r in ((a,radius),(b,radius if top_radius is None else top_radius)):
            rings.append([tuple(pos + r*(u*cos(i*2*pi/sides)+v*sin(i*2*pi/sides)))
                          for i in range(sides)])
        self.ring_solid(color, rings)

    def finish(self):
        collection = bpy.data.collections.new(self.prefix)
        bpy.context.scene.collection.children.link(collection)
        for color,(verts,faces) in self.batches.items():
            mesh = bpy.data.meshes.new(self.prefix+' '+color)
            mesh.from_pydata(verts, [], faces)
            mesh.materials.append(material(color))
            mesh.update()
            obj = bpy.data.objects.new(mesh.name, mesh)
            collection.objects.link(obj)
        return collection


def wood_floor(r):
    rng=Random(141)
    colors = ["oak-mid","oak-light","oak","oak-mid"]
    r.box("oak-dark",0,0,-.12,12,10,.116)
    for row in range(50):
        x = -5.99+row*.24
        y = -5 - rng.uniform(0,1.35)
        while y < 5:
            next_y = y + rng.uniform(1.35,2.5)
            start,end=max(y,-5),min(next_y,5)
            if end-start>.015:
                r.box(rng.choice(colors),x+.11,(start+end)/2,-.008,.237,end-start-.006,.008)
            y=next_y


def concrete_floor(r):
    colors=["tile-a","tile-b","tile-c","tile-a","tile-c"]
    r.box("base",0,0,-.12,12,10,.116)
    for i in range(8):
        for j in range(10):
            r.box(colors[(i*13+j*7)%len(colors)],-5.25+i*1.5,-4.5+j,-.008,1.494,.994,.008)
    r.box("carpet",0,.15,.001,4.28,4.9,.005)


def windows(r, mint):
    # Back wall is a daylight backing inside the freestanding set.
    r.box("mint-grout" if mint else "wood-panel",0,4.95,0,12,.10,3.32)
    for i in range(6):
        x=-4.83+1.93*i
        r.box("day-glass",x,4.872,.87,1.83,.035,1.78)
        r.box("day-reflection",x+.56,4.846,.94,.28,.012,.41)
        r.box("graphite",x,4.835,1.52,1.84,.05,.045)
        r.box("blind",x,4.823,1.68,1.83,.058,.91)
        r.box("alloy",x,4.782,1.67,1.84,.025,.023)
        r.box("chrome",x-.932,4.827,.85,.044,.06,1.83)
    r.box("chrome",0,4.78,.83,11.7,.19,.055)
    r.box("plaster",0,4.79,2.63,11.8,.19,.14)


def reading_chair(r,x,y,angle=0,rolling=False,high=False):
    # Chair faces local +Y. Short back, jointed frame and feet are distinct.
    seat=.73 if high else .46
    c,s=cos(angle),sin(angle)
    def p(dx,dy,z):
        return x+dx*c-dy*s, y+dx*s+dy*c, z
    def pad(color,dx,dy,z,w,d,h,radius):
        # Used at quarter-turns, so exchange the footprint axes when needed.
        a,b,_=p(dx,dy,z)
        if abs(s)>.7:
            w,d=d,w
        r.cushion(color,a,b,z,w,d,h,radius)
    shell="graphite" if rolling else "soft-gray"
    metal="graphite" if rolling else "chalk"
    pad(shell,0,0,seat-.063,.44,.42,.078,.06)
    pad(shell,0,-.178,seat+.11,.42,.075,.24,.036)
    for dx in (-.155,.155):
        r.rod(metal,p(dx,-.13,seat-.01),p(dx,-.18,seat+.22),.014,sides=5)
    if rolling:
        r.rod("chrome",p(0,0,.10),p(0,0,seat-.04),.025,sides=8)
        for i in range(5):
            a=i*2*pi/5
            dx,dy=.222*cos(a),.222*sin(a)
            r.rod("graphite",p(0,0,.13),p(dx,dy,.073),.014,sides=5)
            r.rod("rubber",p(dx-.014,dy,.043),p(dx+.014,dy,.043),.037,sides=8)
        for dx in (-.238,.238):
            r.rod("graphite",p(dx,-.10,seat-.025),p(dx,-.10,seat+.11),.017,sides=6)
            r.rod("graphite",p(dx,-.14,seat+.11),p(dx,.085,seat+.11),.018,sides=6)
    else:
        for dx in (-.15,.15):
            for dy in (-.14,.14):
                r.rod(metal,p(dx*1.28,dy*1.4,.018),p(dx,dy,seat-.025),.014,sides=7)
        if high:
            r.rod(metal,p(-.18,.17,.29),p(.18,.17,.29),.014,sides=6)


def lamp(r,x,y,z):
    r.rod("chrome",(x,y,z),(x,y,z+.018),.095,sides=14)
    r.rod("alloy",(x,y,z+.017),(x,y,z+.30),.012,sides=8)
    r.rod("chalk",(x,y,z+.28),(x,y,z+.47),.153,.069,sides=18)
    r.rod("light",(x,y,z+.277),(x,y,z+.281),.139,sides=16)


def counter(r,x,y,width,depth,wood,top=.77):
    r.box("oak" if wood else "chalk",x,y,top-.055,width,depth,.055)
    for dx in (-width*.39,width*.39):
        if wood:
            r.box("walnut",x+dx,y,.014,.075,depth*.87,top-.069)
        else:
            for dy in (-depth*.34,depth*.34):
                r.box("graphite",x+dx,y+dy,.006,.032,.035,top-.061)
            r.box("graphite",x+dx,y,.085,.034,depth*.70,.031)


def partner_desk(r,x,y):
    r.cushion("oak",x,y,.716,3.05,1.24,.065,.024)
    for dx in (-1.31,1.31):
        r.box("walnut",x+dx,y,.01,.085,1.14,.707)
    for dx in (-.76,.76):
        # Video shows wide trapezoidal reading lights on paired black stems.
        for leg in (-.53,.53):
            r.rod("graphite",(x+dx+leg,y,.78),(x+dx+leg,y,1.08),.019,sides=6)
        r.box("graphite",x+dx,y,1.068,1.43,.13,.035)
        rings=[]
        for z,w,d in ((1.10,1.43,.18),(1.36,1.38,.095)):
            rings.append([(x+dx-w/2,y-d/2,z),(x+dx+w/2,y-d/2,z),
                          (x+dx+w/2,y+d/2,z),(x+dx-w/2,y+d/2,z)])
        r.ring_solid("milk",rings)
        for dy in (-.23,.23):
            r.box("graphite",x+dx,y+dy,.781,.195,.058,.007)
    for dx in (-.93,.02,.97):
        reading_chair(r,x+dx,y-.94,rolling=True)
        reading_chair(r,x+dx,y+.94,pi,rolling=True)


def planter(r,x,y):
    r.box("walnut",x,y,.012,.53,2.05,.59)
    r.box("groove",x,y,.6,.47,1.97,.035)
    rng=Random(445)
    for _ in range(58):
        xx=x+rng.uniform(-.17,.17)
        yy=y+rng.uniform(-.91,.91)
        zz=rng.uniform(.78,1.08)
        ang=rng.uniform(0,2*pi)
        dx,dy=cos(ang)*.22,sin(ang)*.22
        base=Vector((xx,yy,.628))
        mid=Vector((xx+dx*.39,yy+dy*.39,zz))
        tip=Vector((xx+dx,yy+dy,zz-.03))
        across=Vector((-dy*.23,dx*.23,.0))
        color=rng.choice(("forest","green","leaf-light"))
        r.mesh(color,[tuple(base),tuple(mid+across),tuple(mid+Vector((0,0,.02))),
                      tuple(mid-across),tuple(tip)],[(0,1,2),(2,1,4),(0,2,3),(3,2,4)])


def glass_booth(r):
    # Thin metalwork with clear open sightlines; no alpha-sorted room shells.
    x,y=4.48,-2.13
    for xx in (3.10,5.87):
        for yy in (-3.38,-.88):
            r.box("alloy",xx,yy,0,.025,.025,2.36)
        r.box("alloy",xx,y,2.34,.028,2.53,.035)
        r.box("alloy",xx,y,.005,.028,2.53,.026)
    for yy in (-3.38,-.88):
        r.box("alloy",x,yy,2.34,2.80,.025,.035)
        for xx in (3.28,3.49,3.70,5.23,5.44,5.65):
            r.box("milk",xx,yy,1.26,.087,.014,.035)
    # Handle consists of two short standoffs and one vertical pull.
    for z in (.87,1.23):
        r.rod("chrome",(3.97,-3.38,z),(3.97,-3.44,z),.012)
    r.rod("chrome",(3.97,-3.44,.87),(3.97,-3.44,1.23),.014)
    counter(r,x,y,1.65,.69,False)
    for xx in (4.01,4.95):
        reading_chair(r,xx,y-.54)
        reading_chair(r,xx,y+.54,pi)


def reading_room(r):
    wood_floor(r)
    windows(r,False)
    for side in (-1,1):
        r.box("wood-panel",side*5.95,0,0,.1,10,3.3)
        r.box("walnut",side*5.874,0,.02,.052,10,.105)
        for i in range(12):
            r.box("walnut",side*5.892,-4.6+i*.84,.12,.015,.012,2.59)
        for y in (-2.3,.2,2.7):
            r.box("alloy",side*5.866,y,1.49,.045,.18,.52)
            r.box("warm-light",side*5.835,y,1.55,.035,.105,.41)
    r.box("milk",0,0,3.26,12,10,.055)
    for x in (-3.8,-1.26,1.26,3.8):
        r.box("groove",x,0,3.249,.026,9.99,.01)
        for y in (-2.7,.1,2.8):
            for delta in (-.11,.11):
                r.rod("light",(x+delta,y,3.236),(x+delta,y,3.25),.056,sides=12)
    for side in (-1,1):
        # Cove soffit has a stepped inward curve and a concealed warm strip.
        rings = []
        for y in (-4.99,4.99):
            rings.append([(side*x,y,z) for x,z in ((5.89,2.62),(5.61,2.69),
                          (5.40,2.84),(5.24,3.08),(5.17,3.27),(5.89,3.27))])
        r.ring_solid("milk",rings if side<0 else [list(reversed(q)) for q in rings])
        r.box("warm-light",side*5.76,0,2.61,.12,9.96,.028)
    for x in (-3.86,0,3.86):
        counter(r,x,4.40,3.68,.65,True)
        for dx in (-1.22,0,1.22):
            reading_chair(r,x+dx,3.70,rolling=True)
            r.rod("chrome",(x+dx,4.3,1.95),(x+dx,4.3,2.64),.011)
            r.rod("milk",(x+dx,4.3,1.85),(x+dx,4.3,1.98),.165,.047,sides=14)
    partner_desk(r,-2.95,-.26)
    partner_desk(r,-2.95,2.04)
    partner_desk(r,1.38,1.34)
    glass_booth(r)
    planter(r,-4.93,-3.11)


def lounge_sofa(r,x):
    sign=1 if x>0 else -1
    r.box("sofa-edge",x,.03,.184,.89,4.32,.195)
    for y in (-1.98,-.05,2.0):
        for dx in (-.33,.33):
            r.rod("graphite",(x+dx,y,.015),(x+dx,y,.215),.021)
    for y in (-1.58,-.51,.56,1.63):
        r.cushion("soft-gray",x-.05*sign,y,.345,.76,1.064,.128,.061)
        r.cushion("soft-gray",x+.372*sign,y,.339,.16,1.064,.51,.06)
        r.cushion("pale-mint",x+.56*sign,y,.10,.19,1.035,1.01,.045)
    for y,color in ((-1.63,"blush"),(1.69,"denim")):
        r.cushion(color,x+.17*sign,y,.477,.25,.51,.31,.082)


def round_table(r,x,y):
    r.rod("marble",(x,y,.424),(x,y,.463),.319,sides=24)
    # Thin U frames instead of a solid pedestal.
    for dx in (-.189,.189):
        for dy in (-.17,.17):
            r.rod("chrome",(x+dx,y+dy,.025),(x+dx,y+dy,.426),.012)
        r.rod("chrome",(x+dx,y-.17,.026),(x+dx,y+.17,.026),.012)


def stool(r,x,y,color):
    r.cushion(color,x,y,.354,.38,.39,.09,.046)
    for dx in (-.145,.145):
        for dy in (-.142,.142):
            r.rod("chrome",(x+dx,y+dy,.022),(x+dx,y+dy,.36),.012,sides=6)
        r.rod("chrome",(x+dx,y-.142,.025),(x+dx,y+.142,.025),.012,sides=6)


def front_shelf(r,x,y):
    width=2.8
    r.box("chalk",x,y+.17,.055,width,.055,1.28)
    for i in range(4):
        r.box("chalk",x,y,.065+i*.417,width,.43,.035)
    for i in range(5):
        xx=x-width/2+i*width/4
        r.box("chalk",xx,y,.065,.042,.43,1.285)
    for row in range(3):
        for col in range(4):
            for k in range(2):
                xx=x-width/2+.19+col*width/4+k*.29
                z=.108+row*.417
                index=(row*8+col*2+k)
                color=COVER_COLORS[(index*3)%len(COVER_COLORS)]
                r.box("paper",xx,y-.108,z,.218,.038,.296)
                r.box(color,xx,y-.134,z+.012,.21,.01,.275)
                r.box("paper",xx-.015,y-.14,z+.218,.142,.003,.018)
                r.box("sky-ink",xx+.019,y-.141,z+.110,.096,.003,.075)
                r.box("chalk",xx,y-.222,z-.014,.225,.030,.026)


def tiled_column(r,x,y,width,depth):
    r.box("mint-grout",x,y,.018,width,depth,3.16)
    # The square tile grid is visible on both exposed sides.
    for i in range(int(width/.175)):
        for j in range(18):
            xx=x-width/2+.0875+i*.175
            r.box("mint-tile",xx,y-depth/2-.003,.024+j*.175,.170,.014,.170)
    for side in (-1,1):
        for i in range(int(depth/.175)):
            for j in range(18):
                yy=y-depth/2+.0875+i*.175
                r.box("mint-tile",x+side*(width/2+.006),yy,.024+j*.175,.014,.170,.170)


def letter_stroke(r, points, y, line_width, close=False):
    """Face-on lettering in the X/Z plane, independent of system fonts."""
    verts = []
    for i,(x,z) in enumerate(points):
        p = points[(i-1)%len(points)] if close or i else points[i]
        q = points[(i+1)%len(points)] if close or i<len(points)-1 else points[i]
        dx,dz = q[0]-p[0],q[1]-p[1]
        scale = line_width/(2*(dx*dx+dz*dz)**.5)
        verts.extend(((x-dz*scale,y,z+dx*scale),(x+dz*scale,y,z-dx*scale)))
    faces = []
    for i in range(len(points) if close else len(points)-1):
        j=(i+1)%len(points)
        faces.append((2*i+1,2*j+1,2*j,2*i))
    r.mesh("graphite",verts,faces)


def hello_alcove(r):
    # Separate wood-finished setting. Camera-facing order is taken from the film:
    # a white service counter, oak grid behind it and a perpendicular bookcase.
    x0,x1=2.20,5.80
    front,back=2.63,4.81
    for i in range(12):
        r.box(("oak","oak-mid","oak-dark")[i%3],x0+.15+i*.30,(front+back)/2,
              .002,.297,back-front,.009)
    r.box("walnut",(x0+x1)/2,back,.012,x1-x0,.14,2.83)
    r.box("walnut",x1,3.98,.012,.09,1.70,2.83)
    r.box("groove",(x0+x1)/2,4.15,2.82,x1-x0,1.45,.09)
    for i in range(7):
        xx=x0+i*.59+.035
        r.box("oak",xx,4.59,.055,.040,.39,2.70)
    for j in range(6):
        z=.065+j*.535
        r.box("oak",(x0+x1)/2,4.59,z,x1-x0,.40,.034)
        r.box("oak",5.65,4.10,z,.31,1.37,.034)
    for yy in (3.43,3.91,4.39):
        r.box("oak",5.65,yy,.055,.32,.033,2.70)
    rng=Random(1547)
    for row in range(5):
        for col in range(6):
            left=x0+.072+col*.59
            z=.104+.535*row
            if (row+col)%4==0:
                color=rng.choice(COVER_COLORS)
                r.box(color,left+.20,4.49,z,.243,.060,.35)
                r.box("paper",left+.20,4.455,z+.197,.161,.006,.061)
            else:
                for k in range(2+rng.randrange(4)):
                    w=rng.uniform(.032,.063)
                    h=rng.uniform(.21,.39)
                    r.box(rng.choice(COVER_COLORS),left+w/2,4.56,z,w,.22,h)
                    r.box("paper",left+w/2,4.447,z+.07,w*.75,.004,.017)
                    left+=w+.017
    for j in (1,2,4):
        for yy in (3.65,4.13):
            z=.106+j*.535
            r.box(rng.choice(COVER_COLORS),5.57,yy,z,.061,.23,.31)
            r.box("paper",5.536,yy,z+.185,.006,.17,.029)
    r.cushion("chalk",4.04,3.49,.042,2.74,.51,.84,.022)
    r.box("alloy",4.04,3.496,.01,2.59,.43,.051)
    r.box("marble",4.04,3.49,.883,2.76,.53,.041)
    # Black "Hello" mark on the white desk front, visible in video at 45–49 s.
    y,z=3.232,.30
    for xx in (2.92,3.14):
        letter_stroke(r,[(xx,z),(xx,z+.34)],y,.033)
    letter_stroke(r,[(2.92,z+.176),(3.14,z+.176)],y,.033)
    cx,cz=3.31,z+.114
    letter_stroke(r,[(cx+.102*cos(t*pi/17),cz+.112*sin(t*pi/17))
                     for t in range(32)],y,.032)
    letter_stroke(r,[(cx-.082,cz+.008),(cx+.095,cz+.008)],y,.029)
    for xx in (3.49,3.59):
        letter_stroke(r,[(xx,z),(xx,z+.34)],y,.034)
    letter_stroke(r,[(3.77+.105*cos(i*pi/14),cz+.113*sin(i*pi/14))
                     for i in range(28)],y,.033,True)
    for x in (3.40,4.88):
        r.rod("graphite",(x,3.57,.928),(x,3.57,1.045),.023)
        r.box("graphite",x,3.57,1.036,.47,.045,.23)
    r.box("paper",4.23,3.48,.927,.25,.055,.22)
    r.box("sky-ink",4.23,3.449,1.032,.17,.006,.027)
    r.box("light",4.03,4.18,2.65,1.78,.075,.16)


def mint_lounge(r):
    concrete_floor(r)
    windows(r,True)
    r.box("ceiling",0,0,3.29,12,10,.06)
    for x in (-5.4,-3.65,-1.83,0,1.83,3.65,5.4):
        r.box("mint",x,0,3.155,.112,10,.14)
        for i,y in enumerate((-3.75,-1.38,1.0,3.4)):
            offset=.26 if (i+round(x))%2 else -.20
            r.box("plaster",x+.22,y+offset,3.067,.065,1.48,.045)
            r.box("light",x+.22,y+offset,3.063,.044,1.45,.007)
    for side in (-1,1):
        x=side*5.94
        r.box("mint",x,0,0,.12,10,3.30)
        r.box("base",side*5.862,0,.01,.037,10,.09)
        for y in (-2.88,.4,3.55):
            r.box("blind",side*5.857,y,1.56,.034,2.89,.94)
            r.box("day-glass",side*5.849,y,.91,.042,2.89,.60)
            r.box("alloy",side*5.82,y,1.53,.04,2.91,.026)
        for dy in (-1.25,.15,1.55):
            # White study counter and task lamps outside each sofa bank.
            xx=side*4.50
            r.box("chalk",xx,dy,.726,.78,1.395,.047)
            for oy in (-.58,.58):
                for ox in (-.29,.29):
                    r.box("graphite",xx+ox,dy+oy,.008,.025,.025,.72)
            lamp(r,xx+.20*side,dy,.773)
            reading_chair(r,xx-.72*side,dy,-side*pi/2)
    for x in (-1.68,1.68):
        lounge_sofa(r,x)
    for x,y in ((-.40,-1.70),(.39,-1.39),(-.32,-.38),(.43,-.08),(-.36,.95),(.39,1.34)):
        round_table(r,x,y)
    for x,y,c in ((.42,-2.05,"oat"),(-.43,-2.21,"blush"),(-.43,-1.02,"denim"),
                  (.43,-.75,"blush"),(-.42,.28,"oat"),(.39,.61,"denim"),
                  (-.38,1.63,"denim"),(.38,1.99,"oat")):
        stool(r,x,y,c)
    front_shelf(r,0,2.95)
    # Standing bar near the room threshold, with pale tubular high stools.
    r.box("mint",3.99,-3.13,1.021,2.84,.64,.105)
    for x in (2.65,5.33):
        r.box("mint",x,-3.13,.01,.15,.64,1.016)
    for x in (3.10,3.98,4.86):
        reading_chair(r,x,-3.62,high=True)
    # Turquoise tile pillar/counter and search screens form a far-side landmark.
    tiled_column(r,-5.10,3.60,.7,.53)
    r.box("mint", -3.80,3.69,.012,1.9,.57,.88)
    for x in (-4.19,-3.41):
        r.rod("alloy",(x,3.66,.894),(x,3.66,1.025),.025)
        r.box("chalk",x,3.66,1.023,.53,.046,.30)
        r.box("black-glass",x,3.629,1.045,.484,.014,.254)
        r.box("graphite",x,3.48,.899,.34,.116,.015)
    hello_alcove(r)


def build_floor(key):
    """Create and return one isolated public-space collection. Camera faces +Y."""
    if key not in ("lib-1f","lib-4f"):
        raise ValueError("Unknown library scene: "+str(key))
    room=Room(key)
    if key=="lib-1f":
        reading_room(room)
    else:
        mint_lounge(room)
    return room.finish()


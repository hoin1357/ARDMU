"""Local photo-based facade geometry. Blender +Z, metres, reversible estimates.

Preserves existing materials, doors, ground and all non-target mesh data. The
same small edit can also be applied to the registered campus GLB in Blender.
"""
import math

import bpy
from mathutils import Vector


REAR = "06·11~13번 건물 뒤편 아스팔트와 외장 · "
STUDIO = "07·09·10번 피디랩 스튜디오 저층 입면 · "
REAR_FRAME = (-38., 89.85, 12.64, 0.)
STUDIO_FRAME = (-34.23, 98.76, 12.68, math.atan2(-2.96, 14.94))
REAR_BAYS = (5.65, 9.85, 14.09, 19.13, 23.98, 29.22, 33.82, 39.32, 42.74)
REAR_WIDTH = 2.51
REAR_OPEN_Z = (.72, 2.29)
# Photo 22's front rectification. 24 confirms the separate glass return.
# Seven fields facing the lane; paired openings meet at fractions .290 and .825.
STUDIO_EDGES = (0., .115, .290, .447, .553, .655, .825, 1.)
STUDIO_LEFT, STUDIO_RIGHT = 7.64, 14.76
UV = ((0., 0.), (1., 0.), (1., 1.), (0., 1.))


def _world(frame, p):
    x, y, z, a = frame
    u, v, h = p
    return Vector((x + math.cos(a)*u - math.sin(a)*v,
                   y + math.sin(a)*u + math.cos(a)*v, z+h))


def _local_u(frame, p):
    x,y,_,a=frame
    return (p.x-x)*math.cos(a) + (p.y-y)*math.sin(a)


class Batch:
    def __init__(self):
        self.v, self.f, self.uv, self.slots = [], [], [], []

    def face(self, p, slot=0):
        self.f.append(tuple(range(len(self.v),len(self.v)+len(p))))
        self.v.extend(p)
        self.uv.extend(UV[:len(p)])
        self.slots.append(slot)

    def box(self, x0,x1,y0,y1,z0,z1,slot=0):
        if min(x1-x0,y1-y0,z1-z0) <= .0001:
            return
        p=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),
           (x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
        for ii in ((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):
            self.face([p[i] for i in ii],slot)

    def vertical_rod(self, u,v,z0,z1,r, n=10):
        p=[(u+r*math.cos(i*math.tau/n),v+r*math.sin(i*math.tau/n),z0) for i in range(n)]
        q=[(a,b,z1) for a,b,_ in p]
        for i in range(n):
            k=(i+1)%n
            self.face([p[i],p[k],q[k],q[i]])
        for i in range(1,n-1):
            self.face([p[0],p[i+1],p[i]])
            self.face([q[0],q[i],q[i+1]])

    def replace(self,obj,frame,mats=None):
        old=obj.data
        inv=obj.matrix_world.inverted()
        mesh=bpy.data.meshes.new(old.name+" · 외부 형태 정정")
        mesh.from_pydata([inv@_world(frame,p) for p in self.v],[],self.f)
        for mat in (mats or list(old.materials)):
            mesh.materials.append(mat)
        layer=mesh.uv_layers.new(name=old.uv_layers[0].name if old.uv_layers else "UVMap")
        for p,slot in zip(mesh.polygons,self.slots):
            p.material_index=slot
        layer.data.foreach_set("uv",[k for pair in self.uv for k in pair])
        mesh.update()
        obj.data=mesh
        if not old.users:
            bpy.data.meshes.remove(old)


def _parts(root,prefix,part):
    return [o for o in root.children_recursive if o.type=="MESH" and o.get("부위")==prefix+part]


def _part(root,prefix,part):
    out=_parts(root,prefix,part)
    if len(out)!=1:
        raise RuntimeError(f"{prefix}{part}: expected one registered mesh; got {len(out)}")
    return out[0]


def _ranges(start,end,holes):
    for a,b in sorted(holes):
        if b<=start or a>=end:
            continue
        if a>start:
            yield start,a
        start=max(start,b)
    if start<end:
        yield start,end


def _shift(obj, delta):
    inv=obj.matrix_world.inverted()
    # Imported/source meshes are not always stored in world coordinates.
    # Never edit a mesh shared with a non-target object.
    if obj.data.users>1:
        obj.data=obj.data.copy()
    for v in obj.data.vertices:
        d=delta(obj.matrix_world@v.co)
        if d is not None:
            v.co+=inv.to_3x3()@Vector(d)
    obj.data.update()


def _rear(root):
    keys=("1층 회색 금속판 바탕","외장판 세로 줄눈","외장판 수평 줄눈","낮은 창 개구의 회색 깊이",
          "창의 은회색 프레임","창 위옆 실제 유리","작은 아래 창","배수관","배수관 굽은 끝")
    wall, joints_v, joints_h, reveal, frame, glass, low, pipe, bend=(_part(root,REAR,k) for k in keys)
    if wall.get("h35_exterior_revision"):
        return
    zb,zt=REAR_OPEN_Z
    holes=[(u-REAR_WIDTH/2, u+REAR_WIDTH/2) for u in REAR_BAYS]
    boxes,rows,columns,recess=Batch(),Batch(),Batch(),Batch()
    for a,b in ((3.,44.8),(50.1,51.3)):
        for z0,z1 in ((.055,zb),(zt,4.645)):
            boxes.box(a,b,.0645,.1495,z0,z1)
        for l,r in _ranges(a,b,holes):
            boxes.box(l,r,.0645,.1495,zb,zt)
        for j in range(math.ceil((b-a)/1.23)):
            u=a+j*1.23
            cut=((zb,zt),) if any(l-.006<u<r+.006 for l,r in holes) else ()
            for z0,z1 in _ranges(.065,4.625,cut):
                columns.box(u-.006,u+.006,.151,.157,z0,z1)
        for j in range(9):
            z=.18+j*.535
            cut=holes if zb<z+.0055 and z-.0055<zt else ()
            for l,r in _ranges(a,b,cut):
                rows.box(l,r,.152,.158,z-.0055,z+.0055)
    # Recess 0.20 m within the existing skin, not a new opening into a room.
    # Four short self-shadowing returns plus the existing opaque backing.
    jamb=.054
    for a,b in holes:
        recess.box(a,a+jamb,-.086,.1495,zb,zt,1)
        recess.box(b-jamb,b,-.086,.1495,zb,zt,1)
        recess.box(a+jamb,b-jamb,-.086,.1495,zb,zb+.028,1)
        recess.box(a+jamb,b-jamb,-.086,.1495,zt-.031,zt,1)
        recess.box(a+jamb,b-jamb,-.127,-.101,zb+.028,zt-.031,0)
    facade=wall.data.materials[0]
    shade=reveal.data.materials[0]
    boxes.replace(wall,REAR_FRAME)
    rows.replace(joints_h,REAR_FRAME)
    columns.replace(joints_v,REAR_FRAME)
    recess.replace(reveal,REAR_FRAME,[shade,facade])
    for obj in (frame,glass,low):
        _shift(obj, lambda _: (0.,-.347,0.))

    def outside_aperture(p):
        u=p.x-REAR_FRAME[0]
        if abs(u-10.58)<.14:
            return (.65,0.,0.)
        if abs(u-38.64)<.14:
            return (-.73,0.,0.)
    for obj in (pipe,bend):
        _shift(obj,outside_aperture)
    wall["h35_exterior_revision"]=1


def _studio(root):
    surround=_part(root,STUDIO,"검은 유리 현관 틀")
    if surround.get("h35_exterior_revision"):
        return
    stiles=_part(root,STUDIO,"검은 세로 유리틀")
    handles=_part(root,STUDIO,"스튜디오 유리문 손잡이")
    old_panes=_parts(root,STUDIO,"반사와 노란 안쪽 문이 보이는 유리")
    orig = [(_local_u(STUDIO_FRAME, o.matrix_world@poly.center), o.data.materials[poly.material_index])
                  for o in old_panes for poly in o.data.polygons
                  # Imported glTF quads are triangulated; either tri has the same mat.
                  if poly.area>.15]
    if not orig or len({m.name for _,m in orig}) < 5:
        raise RuntimeError("PDLAB registered glazing materials not found.")
    L,R=STUDIO_LEFT,STUDIO_RIGHT
    w=R-L
    def find_mat(f):
        return min(orig,key=lambda m:abs(m[0]-(L+w*f)))[1]
    selected=[find_mat(q) for q in (.060,.195,.350,.480,.590,.735,.910,.060)]
    rails, mullions, glass, pulls=Batch(),Batch(),Batch(),Batch()
    # Preserve occlusion of the unmodelled inside. Use the existing glass on
    # the exposed left return; right edge remains at the brick and is closed.
    rails.box(L,R,-.149,-.120,.090,2.790)
    rails.box(L-.014,R+.014,-.785,-.704,.090,.153)
    rails.box(L-.014,R+.014,-.785,-.704,2.682,2.790)
    rails.box(L-.014,L+.056,-.750,-.140,.090,.153)
    rails.box(L-.014,L+.056,-.750,-.140,2.682,2.790)
    rails.box(R-.052,R+.014,-.700,-.120,.090,2.790)
    mullions.box(L-.016,L+.058,-.785,-.704,.151,2.682)
    mullions.box(L-.016,L+.058,-.176,-.118,.151,2.682)
    mullions.box(R-.057,R+.016,-.785,-.704,.151,2.682)
    xs=[L+f*w for f in STUDIO_EDGES]
    for j,x in enumerate(xs[1:-1],1):
        if j in (2,6):
            mullions.box(x-.057,x-.004,-.783,-.714,.151,2.682)
            mullions.box(x+.004,x+.057,-.783,-.714,.151,2.682)
            for sign in (-1.,1.):
                u=x+sign*.084
                pulls.vertical_rod(u,-.850,.770,1.930,.020)
                for z in (.814,1.886):
                    pulls.box(u-.016,u+.016,-.852,-.746,z-.016,z+.016)
        else:
            mullions.box(x-.031,x+.031,-.783,-.714,.151,2.682)
    for j,(a,b) in enumerate(zip(xs,xs[1:])):
        a,b=a+.027,b-.027
        glass.face([(a,-.749,.153),(b,-.749,.153),(b,-.749,2.689),(a,-.749,2.689)],j)
    glass.face([(L+.019,-.182,.153),(L+.019,-.706,.153),
                (L+.019,-.706,2.689),(L+.019,-.182,2.689)],7)
    rails.replace(surround,STUDIO_FRAME)
    mullions.replace(stiles,STUDIO_FRAME)
    pulls.replace(handles,STUDIO_FRAME)
    visible=old_panes[0]
    glass.replace(visible,STUDIO_FRAME,selected)
    for obj in old_panes[1:]:
        data=obj.data
        bpy.data.objects.remove(obj,do_unlink=True)
        if not data.users:
            bpy.data.meshes.remove(data)
    surround["h35_exterior_revision"]=1


def apply_existing(roots):
    """Only these two photographed outer sections; safe to rerun."""
    bpy.context.view_layer.update()
    if "H3" in roots:
        _rear(roots["H3"])
    if "H5" in roots:
        _studio(roots["H5"])
    bpy.context.view_layer.update()

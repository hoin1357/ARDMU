"""Editable exterior correction for the Hall 1 plaza ramp in photo 29."""
from json import loads
from pathlib import Path
import bmesh
import bpy
from mathutils import Vector

SPEC = loads(Path(__file__).with_name("viewer").joinpath("hq_plaza_ramp_photo.json").read_text(encoding="utf-8"))


def _bounds(obj):
    corners = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return tuple(tuple(fn(point[i] for point in corners) for i in range(3)) for fn in (min,max))


def _trim(stairs,x0):
    transform=stairs.matrix_world.copy()
    inverse=transform.inverted()
    bm=bmesh.new()
    try:
        bm.from_mesh(stairs.data)
        bm.transform(transform)
        bmesh.ops.bisect_plane(bm,geom=[*bm.verts,*bm.edges,*bm.faces],dist=1e-6,
                              plane_co=Vector((x0,0,0)),plane_no=Vector((1,0,0)),clear_outer=True)
        bm.transform(inverse)
        if stairs.data.users>1: stairs.data=stairs.data.copy()
        bm.to_mesh(stairs.data)
        stairs.data.update()
        stairs["hq_ramp_stair_cut"]=True
    finally:
        bm.free()


def apply(roots):
    root=roots["HQ"]
    if any(o.get("photo_hq_ramp")==SPEC["id"] for o in root.children_recursive):
        return False
    def get(name):
        found=[obj for obj in root.children_recursive if obj.type=="MESH" and obj.name==name]
        return found[0] if len(found)==1 else None
    stairs,land,metal_anchor=(get(key) for key in (SPEC["stairs"],SPEC["landing"],"차양 보 위쪽 덧판"))
    if not all((stairs,land,metal_anchor)):return False
    bpy.context.view_layer.update()
    (sx,sy,_),(tx,ty,_)=_bounds(stairs)
    (_,_ ,_),(_,jy,jz)=_bounds(land)
    x0,x1,y0,y1,high,low=SPEC["deck"]
    base=SPEC["base"]
    if abs(sx-51.76)>.025 or abs(sy-30.128)>.025 or abs(ty-31.118)>.025 or abs(jy-y0)>.025 or abs(jz-high)>.025: return False
    already=bool(stairs.get("hq_ramp_stair_cut"))
    if abs(tx-(x0 if already else 62.403))>.025: return False
    stone=land.data.materials[0]
    metal=metal_anchor.data.materials[0]
    w=SPEC["wallRail"]
    f=SPEC["freeRail"]
    def z_at(y):
        return high+(low-high)*min(1,max(0,(y-y0)/(y1-y0)))
    def on_rail(rail,y):
        a,b=rail
        return a[2]+(b[2]-a[2])*(y-a[1])/(b[1]-a[1])
    def mesh(name,vertices,faces,mat,role):
        g=bpy.data.meshes.new(name);g.from_pydata(vertices,[],faces);g.materials.append(mat)
        uv=g.uv_layers.new(name="plaza coordinates")
        for i,loop in enumerate(g.loops):
            v=vertices[loop.vertex_index]
            uv.data[i].uv=(v[0]/.6,v[1]/.6)
        g.update()
        o=bpy.data.objects.new(name,g)
        root.users_collection[0].objects.link(o);o.parent=root;o.matrix_parent_inverse=root.matrix_world.inverted()
        o["photo_survey"]=True;o["photo_hq_ramp"]=SPEC["id"];o["estimate"]=True
        o["부위"]=name;o["component_role"]=role
        return o
    def prism(name,a,b,c,d,t0,t1,mat,role="facade_detail"):
        vertices=[(a,c,base),(b,c,base),(b,d,base),(a,d,base),(a,c,t0),(b,c,t0),(b,d,t1),(a,d,t1)]
        faces=[(4,5,6,7),(3,2,1,0),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
        return mesh(name,vertices,faces,mat,role)
    def box(name,a,b,c,d,z,k):
        vertices=[(x,y,h) for h in (z,k) for x,y in ((a,c),(b,c),(b,d),(a,d))]
        faces=[(4,5,6,7),(3,2,1,0),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
        return mesh(name,vertices,faces,stone,"walk_fixture")
    def tube(name,a,b,r):
        from math import cos,sin,tau
        a,b=Vector(a),Vector(b);delta=(b-a).normalized()
        e=delta.cross(Vector((0,0,1))) if abs(delta.z)<.94 else delta.cross(Vector((1,0,0)))
        e.normalize();f=delta.cross(e).normalized()
        n=10
        vertices=[tuple(q+r*(cos(i*tau/n)*e+sin(i*tau/n)*f)) for q in (a,b) for i in range(n)]
        faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]
        faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
        return mesh(name,vertices,faces,metal,"walk_fixture")
    if not already: _trim(stairs,x0)
    prism("대학본부 현관 옆 경사면",x0,x1,y0,y1,high,low,stone,"walk_surface")
    prism("경사로 벽 쪽 돌 턱",62.397,62.484,y0,y1,high+.048,low+.048,stone)
    prism("경사로 낮은 돌 턱",x0,x0+.092,32.03,y1,z_at(32.03)+.045,low+.045,stone)
    b0,b1,j0,j1,btop,ctop=SPEC["separator"]
    box("계단과 경사로 사이 돌 칸막이",b0,b1,j0,j1,base,btop)
    box("돌 칸막이 윗면 돌",b0-.022,b1+.022,j0-.018,j1+.025,btop,ctop)
    tube("벽 고정 경사 난간",*w,SPEC["railRadius"])
    tube("계단 쪽 독립 경사 난간",*f,SPEC["railRadius"])
    for y in SPEC["brackets"]:
        h=on_rail(w,y);tube("벽 난간 짧은 지지",(62.483,y,h-.08),(62.340,y,h-.025),.016)
    for y in SPEC["posts"]:
        tube("경사로 독립 난간 세로지지",(60.98,y,z_at(y)),(60.98,y,on_rail(f,y)),.018)
    return True

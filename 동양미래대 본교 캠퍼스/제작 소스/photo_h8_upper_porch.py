"""Exterior-only footprint correction at the sports-field entrance of Hall 8."""
from math import cos, sin, tau
from pathlib import Path
import json

import bpy
from mathutils import Vector

D = json.loads((Path(__file__).with_name('viewer') /
                'photo_h8_upper_porch.json').read_text(encoding='utf8'))


def apply_h8_upper_porch(roots):
    hall = roots['H8']
    grade = hall.get('base_z')
    if grade is None or abs(grade-D['canonicalGrade']) > .012:
        return 0
    objs = [o for o in hall.children_recursive if o.type == 'MESH' and not o.get('survey_level')]
    if any(o.get(D['tag']) or o.get('부위') == D['padPart'] for o in objs):
        return 0
    targets = {}
    for key,part in dict(D['targets'], grate=D['grate'], topStrip=D['topStrip']).items():
        label = part if key in ('grate', 'topStrip') else D['legacyPrefix']+part
        found = [o for o in objs if o.get('부위') == label]
        if len(found) != 1:
            return 0
        targets[key] = found[0]

    a = Vector(D['origin'])
    u = (Vector(D['axisEnd'])-a).normalized()
    n = Vector((u.y,-u.x))
    def xyz(x,y,z):
        w = a+x*u+y*n
        return Vector((w.x,w.y,grade+z))
    def local(o):
        for vertex in o.data.vertices:
            p = o.matrix_world @ vertex.co
            q = p.xy-a
            yield (q.dot(u),q.dot(n),p.z-grade)
    coords = {k:list(local(ob)) for k,ob in targets.items()}
    def bounds(k,i):
        v = [p[i] for p in coords[k]]
        return min(v),max(v)
    def close(a,b,tol=.016):
        return all(abs(y-x)<tol for x,y in zip(a,b))

    stripmat = targets['strip'].active_material
    if (not stripmat or stripmat.name != '현장사진 · yellow' or
        not close(bounds('strip',0),(7.968,8.258)) or
        not close(bounds('strip',1),(-3.731,-.025)) or
        not close(bounds('ribs',1),D['legacyRun']) or
        not close(bounds('topStrip',1),(-.13,.09)) or
        not close(bounds('grate',0),(9.949,10.377)) or
        not close(bounds('grate',1),(-.856,-.516)) or
        not close(bounds('mouth',0),(9.927,9.936)) or
        not all(close(bounds('body',i),D['oldBox'][2*i:2*i+2]) for i in range(3))):
        return 0
    def update(k, f):
        ob = targets[k]
        if ob.data.users>1:
            ob.data = ob.data.copy()
        inverse = ob.matrix_world.inverted()
        for v,p in zip(ob.data.vertices,coords[k]):
            v.co = inverse @ xyz(*f(*p))
        ob.data.update()

    # The visible join, viewed both before and after the threshold in the film.
    # Stretch only the v dimension of each strip, stopping at both dot bands.
    for k in ('strip','ribs'):
        lo,hi = bounds(k,1)
        y0,y1 = D['newRun']
        update(k,lambda x,y,z:(x,y0+(y-lo)*(y1-y0)/(hi-lo),z))

    X1,Y1,Z1 = D['newBox'][0::2]
    X2,Y2,Z2 = D['newBox'][1::2]
    old,new = D['oldBox'],D['newBox']
    def body(*p):
        return [new[2*i]+(v-old[2*i])*(new[2*i+1]-new[2*i])/(old[2*i+1]-old[2*i]) for i,v in enumerate(p)]
    update('body',body)
    # Single drain box below the original repaired grate. Circular mouth
    # faces the approach instead of being left two metres back by the glass.
    bx,by = bounds('mouth',0)[0],sum(bounds('mouth',1))/2
    update('mouth',lambda x,y,z:((X1+X2)/2-(y-by),Y2+.001+(x-bx),z+Z1-old[4]))
    for k in ('lid','slots'):
        bpy.data.objects.remove(targets[k],do_unlink=True)

    x0,x1,y0,y1,z0,z1 = D['pad']
    nx,ny,r,top_r,top = D['bumps']
    pts,faces = [],[]
    ring = [(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
    pts += [(x,y,z) for z in (z0,z1) for x,y in ring]
    faces += [(3,2,1,0),(4,5,6,7)]
    faces += [(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]
    for i in range(nx):
        for j in range(ny):
            x=x0+(i+.5)*(x1-x0)/nx
            y=y0+(j+.5)*(y1-y0)/ny
            base=len(pts)
            for height,w in ((z1,r),(top,top_r)):
                pts.extend((x+w*cos(s*tau/8),y+w*sin(s*tau/8),height) for s in range(8))
            faces.extend((base+k,base+(k+1)%8,base+(k+1)%8+8,base+k+8) for k in range(8))
            faces.append(tuple(base+8+k for k in range(8)))
    # (u,n,z) is left-handed, so reverse the local loops in Blender.
    m=bpy.data.meshes.new(D['padPart'])
    m.from_pydata([xyz(*p) for p in pts],[],[f[::-1] for f in faces])
    m.materials.append(stripmat)
    m.update()
    ob=bpy.data.objects.new(D['padPart'],m)
    targets['strip'].users_collection[0].objects.link(ob)
    ob.parent=hall
    ob.matrix_parent_inverse=hall.matrix_world.inverted()
    ob['부위']=D['padPart']
    ob['component_role']='facade_detail'
    ob['campus_part']='facade_detail'
    ob[D['tag']]=True
    ob['estimate']=True
    bpy.context.view_layer.update()
    return 1

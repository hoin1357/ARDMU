"""Optional second pass: recess the two registered upper bands on Hall 3's rear.

Photo 18 also shows these recessed above the repaired lower row. No floor or
opening coordinates beyond these existing exterior cassette panels are changed.
"""
import math
from photo_h35_exterior import Batch, REAR, REAR_FRAME, REAR_BAYS, REAR_WIDTH, REAR_OPEN_Z
from photo_h35_exterior import _part, _ranges, _shift

UPPER_BAYS=tuple(102-px/11 for px in (675,726,776,827,879,930,980,1030))
UPPER_ROWS=(4.35,7.78)
PARTS=("2층 은회색 판재 바탕","2층 판재 세로 줄눈","2층 판재 수평 줄눈",
       "상층 창의 들어간 벽감","상층 창의 엷은 테두리","상층 창 윗유리","상층 창 아래 환기창")


def _strip(a,b,z0,z1,v0,v1,holes,cols,rows):
    """Partition the existing wall at its opening heights and trim its tiny joints."""
    boxes,vert,hori=Batch(),Batch(),Batch()
    edges=sorted({z0,z1}|{min(max(z0,h),z1) for p in holes for h in p[2:]})
    for za,zb in zip(edges,edges[1:]):
        cut=[(l,r) for l,r,lo,hi in holes if lo<.5*(za+zb)<hi]
        for x,y in _ranges(a,b,cut):
            boxes.box(x,y,v0,v1,za,zb)
    for u0,u1,vmin,vmax,za,zb in cols:
        cut=[(lo,hi) for l,r,lo,hi in holes if l<u1 and u0<r]
        for x,y in _ranges(za,zb,cut):
            vert.box(u0,u1,vmin,vmax,x,y)
    for za,zb,vmin,vmax in rows:
        cut=[(l,r) for l,r,lo,hi in holes if lo<zb and za<hi]
        for x,y in _ranges(a,b,cut):
            hori.box(x,y,vmin,vmax,za,zb)
    return boxes,vert,hori


def apply_existing(roots):
    root=roots.get("H3")
    if not root:
        return
    lower,lower_v,lower_h=(_part(root,REAR,k) for k in
        ("1층 회색 금속판 바탕","외장판 세로 줄눈","외장판 수평 줄눈"))
    if not lower.get("h35_exterior_revision"):
        raise RuntimeError("Apply photo_h35_exterior before the Hall 3 upper adjustment.")
    wall,jv,jh,reveal,frame,pane,vent=(_part(root,REAR,k) for k in PARTS)
    if wall.get("h3_rear_upper_revision"):
        return
    holes=[(u-1.085,u+1.085,z,z+1.61) for z in UPPER_ROWS for u in UPPER_BAYS]
    low=[(u-REAR_WIDTH/2,u+REAR_WIDTH/2,*REAR_OPEN_Z) for u in REAR_BAYS]+holes
    def colrange(a,b):
        for j in range(math.ceil((b-a)/1.23)):
            u=a+j*1.23
            yield u-.006,u+.006,.151,.157,.065,4.625
    lowpieces=[_strip(a,b,.055,4.645,.0645,.1495,low,list(colrange(a,b)),
                     [(.18+i*.535-.0055,.18+i*.535+.0055,.152,.158) for i in range(9)])
               for a,b in ((3.,44.8),(50.1,51.3))]
    for i,obj in enumerate((lower,lower_v,lower_h)):
        batch=Batch()
        for other in (p[i] for p in lowpieces):
            offset=len(batch.v)
            batch.v+=other.v
            batch.f+=[tuple(k+offset for k in f) for f in other.f]
            batch.uv+=other.uv
            batch.slots+=other.slots
        batch.replace(obj,REAR_FRAME)
    high=_strip(3.,44.8,3.43,9.70,.055,.135,holes,
                [(u-.0065,u+.0065,.136,.144,3.43,9.70)
                 for u in (3.04+i*1.264 for i in range(34))],
                [(z,z+.013,.139,.147) for z in (3.48+i*.555 for i in range(12))])
    stock=wall.data.materials[0]
    for batch,obj in zip(high,(wall,jv,jh)):
        batch.replace(obj,REAR_FRAME)
    returns=Batch()
    for a,b,z0,z1 in holes:
        jamb=.048
        y=.1495 if z0<4.645 else .135
        returns.box(a,a+jamb,-.071,y,z0,z1,1)
        returns.box(b-jamb,b,-.071,y,z0,z1,1)
        returns.box(a+jamb,b-jamb,-.071,y,z0,z0+.036,1)
        returns.box(a+jamb,b-jamb,-.071,.135,z1-.031,z1,1)
        returns.box(a+jamb,b-jamb,-.124,-.100,z0+.036,z1-.031,0)
    returns.replace(reveal,REAR_FRAME,[reveal.data.materials[0],stock])
    for obj in (frame,pane,vent):
        _shift(obj,lambda _: (0,-.261,0))
    for k in ("배수관","배수관 굽은 끝"):
        obj=_part(root,REAR,k)
        _shift(obj,lambda p: (-.44,0,0) if abs(p.x-REAR_FRAME[0]-25.92)<.13 else None)
    wall["h3_rear_upper_revision"]=1

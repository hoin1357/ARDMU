"""Hall 8 window exhibition corridor, V12 02:39: only the first blue beam-seat's pads."""
import math

LABEL = "창가 파랑 연결 의자 · V12-03 앞 4쿠션"
COLOR = "waiting_blue_photo_e"
PITCH = .384
RINGS = (
    (.392, .217, .151, .045), (.401, .239, .171, .057), (.418, .248, .181, .065),
    (.441, .246, .178, .067), (.455, .231, .165, .066), (.464, .191, .128, .056),
)


def caps(space, u, v):
    """Only rounded seat surfaces; use the existing three brackets, beam and T feet."""
    from survey_geometry import PALETTE
    PALETTE[COLOR] = ("315699", .56)
    points, faces, uv = space.parts[(LABEL,COLOR,None)]
    arc = 6
    count = 4*(arc+1)
    for pad in range(4):
        vc=v+(pad-1.5)*PITCH
        start=len(points)
        for h, ru, rv, r in RINGS:
            for corner in range(4):
                cu=(1 if corner in (0,3) else -1)*(ru-r)
                cv=(1 if corner<2 else -1)*(rv-r)
                for j in range(arc+1):
                    t=math.pi*.5*(corner+j/arc)
                    points.append(space.world(u+cu+r*math.cos(t),vc+cv+r*math.sin(t),h))
        for k in range(len(RINGS)-1):
            for i in range(count):
                j=(i+1)%count
                a,b=start+k*count+i,start+k*count+j
                c,d=b+count,a+count
                faces.extend(((a,b,c),(a,c,d)))
        bottom=len(points); top=bottom+1; last=start+(len(RINGS)-1)*count
        points.extend((space.world(u,vc,.392),space.world(u,vc,.467)))
        for i in range(count):
            j=(i+1)%count
            faces.extend(((bottom,start+j,start+i),(top,last+i,last+j)))
    uv.extend(item for _ in faces for item in ((0.,0.),(1.,0.),(0.,1.)))
    space.part_properties[LABEL] = {"h8_photo_bench_e": True, "photographic_estimate": True}


def smooth_cap_normals(space):
    for o in space.root.children:
        if o.type=="MESH" and o.get("survey_level")=="inside8f1" and o.get("h8_photo_bench_e"):
            for polygon in o.data.polygons:
                polygon.use_smooth=True
            o.data.update()

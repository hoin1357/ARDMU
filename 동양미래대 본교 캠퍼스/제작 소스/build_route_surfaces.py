"""Reproduce route survey patches from the shared terrain and registered images."""
from collections import defaultdict
from pathlib import Path
import gzip
import json
import math
import sys

from ground_seating import COS, SIN, xy, uv, PITCH_Z, STEP_HEIGHT
from route_ground import BLOCK_PAVING, FORECOURT, LANE

ROOT=Path(__file__).resolve().parent
if (ROOT/'grounds_work'/'packages').is_dir():
    sys.path.insert(0,str(ROOT/'grounds_work'/'packages'))
from shapely.geometry import Polygon
from shapely import union_all, constrained_delaunay_triangles


def fore_xy(t,back):
    return xy(uv(t,back))


def fore_local(x,y):
    u=x/.23898706521332963+362
    v=384.5-y/.23898706521332963
    du,dv=u+264,v+32
    t=du*COS+dv*SIN
    return t, -.15+.022*t-(-du*SIN+dv*COS)


def build():
    # Two separately visible paved gaps between the west garden beds. A canopy
    # shadow crosses the northern path in the summer photo.
    boxes=[(-36.03,38.90,-24.06,41.15),(-40.90,52.72,-24.08,57.51)]
    pts=defaultdict(list)
    for xmin,ymin,xmax,ymax in boxes:
        corners=[(xmin,ymin,12.945),(xmax,ymin,12.945),(xmax,ymax,12.945),(xmin,ymax,12.945)]
        pts[(BLOCK_PAVING,'#bcab8c')].extend([[corners[i] for i in face] for face in ((0,1,2),(0,2,3))])
    lane=union_all([
        Polygon([(-46.38,65.0),(-41.45,65.0),(-41.45,89.85),(-46.38,89.85)]),
        Polygon([(-46.38,86.5),(-41.45,89.85),(-41.46,93.55),(-48.5,94.0),
                 (-54.5,94.85),(-63.3,94.92),(-70.5,93.86),(-74.4,90.9),(-73.0,89.45),
                 (-66.1,90.18),(-59.1,90.45),(-52.1,90.45),(-46.38,89.6)])])
    # The stand apron must meet the back of every actual tread at the same
    # elevation. Divide it into parallel strips so the slope fits the old
    # terrain without adding a lip. The first, shallow end has shorter seats.
    strips=[]
    # Feather the apron along its length too: one public approach joins the
    # eastern end sideways instead of entering across the long rear edge.
    spans=[(-25.8,-16.8,11.5),(-16.8,-7.8,11.5),(-7.8,17.,11.5),
           (17.,249.2,19.4),(249.2,258.2,19.4),(258.2,267.2,19.4)]
    for start,end,depth in spans:
        for j,k in zip((0.,.3,.7,1.),(.3,.7,1.)):
            d0=depth-.08+j*(41.-depth+.08)
            d1=depth-.08+k*(41.-depth+.08)
            poly=Polygon([fore_xy(start,d0),fore_xy(end,d0),fore_xy(end,d1),fore_xy(start,d1)])
            strips.append((poly,depth))
    parts=json.loads(gzip.decompress((ROOT/'grounds_terrain.json.gz').read_bytes()))['parts']
    def clip_triangle(original,polygon,tag,color,depth=None):
        a,b,c=original
        ax,ay,az=a
        bx,by=b[0]-ax,b[1]-ay
        cx,cy=c[0]-ax,c[1]-ay
        det=bx*cy-cx*by
        if abs(det)<1e-8:return
        overlay=Polygon([v[:2] for v in original]).intersection(polygon)
        for piece in constrained_delaunay_triangles(overlay).geoms:
            if piece.area<.00003:continue
            points=list(piece.exterior.coords)[:3]
            if (points[1][0]-points[0][0])*(points[2][1]-points[0][1]) < (points[2][0]-points[0][0])*(points[1][1]-points[0][1]):
                points[1],points[2]=points[2],points[1]
            tri=[]
            for x,y in points:
                alpha=((x-ax)*cy-(y-ay)*cx)/det
                beta=(bx*(y-ay)-by*(x-ax))/det
                z=az+(b[2]-az)*alpha+(c[2]-az)*beta
                if depth is not None:
                    t,back=fore_local(x,y)
                    wind=max(0.,min(1.,(41.-back)/(41.-depth)))
                    wind*=max(0.,min(1.,(t+25.8)/18.,(267.2-t)/18.))
                    z=max(z,z+(PITCH_Z+4*STEP_HEIGHT-z)*wind)
                tri.append((x,y,z+.010))
            pts[(tag,color)].append(tri)
    for part in parts:
        if not part['label'].startswith('지면 · ') or '관람석 바탕' in part['label']:continue
        for face in part['f']:
            original=[part['v'][i] for i in face]
            if len(original)!=3:continue
            xx=[p[0] for p in original]; yy=[p[1] for p in original]
            if min(yy)>130 or max(yy)<64 or min(xx)>-39 or max(xx)<-155:continue
            for shape,name,col,depth in [(lane,LANE,'#a09e97',None),*[(p,FORECOURT,'#b9b6aa',d) for p,d in strips]]:
                left,bottom,right,top=shape.bounds
                if max(xx)<left or min(xx)>right or max(yy)<bottom or min(yy)>top:continue
                clip_triangle(original,shape,name,col,depth)
    out=[]
    for (name,col),tris in pts.items():
        idx,vertices,faces={},[],[]
        for tri in tris:
            face=[]
            for q in tri:
                key=tuple(round(v,5) for v in q)
                if key not in idx:idx[key]=len(vertices);vertices.append(key)
                face.append(idx[key])
            if len(set(face))==3:faces.append(face)
        out.append(dict(label=name,color=col,v=vertices,f=faces))
        print(name,len(faces))
    (ROOT/'route-surfaces.json.gz').write_bytes(gzip.compress(json.dumps(out,ensure_ascii=False,separators=(',',':')).encode(),mtime=0))


if __name__=='__main__':build()

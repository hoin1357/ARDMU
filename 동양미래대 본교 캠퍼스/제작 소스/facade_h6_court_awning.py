"""One confirmed court-side entrance canopy on Hall 6; no portal or pavement edits."""
import json,math
from pathlib import Path
DATA=json.loads((Path(__file__).parent/'viewer'/'photo_h6_court_awning.json').read_text(encoding='utf8'))
BLADES='농구장 출입구 · 둥근 차양 앞턱과 가로살'
RIBS='농구장 출입구 · 차양 분할 받침'

def add_court_entrance_awning(h, i, x0, x1, head, cold, dark):
    a,b,L,n=h.edge(i)
    if h.key != 'H6' or any(math.dist(p,q)>.026 for p,q in zip((a,b),DATA['front'])):
        raise ValueError('H6 field side is no longer registered to the photo balcony')
    u0,u1=x0*L,x1*L
    off=DATA['lipOverhang']
    def point(t,d,z):return h.point(i,t/L,z,d)
    def section(label,mat,u,v,profile):
        n=len(profile)
        p=[point(t,d,head+z) for t in (u,v) for d,z in profile]
        faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]
        faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
        # The profile is clockwise in (out, z), CCW in the world-facing (in, z) section.
        h.mesh(label,p,faces,mat)
    for d,z,r in DATA['rodProfiles']:
        circ=[(d-r*math.cos(t),z+r*math.sin(t)) for t in [2*math.pi*k/DATA['rodSides'] for k in range(DATA['rodSides'])]]
        section(BLADES,cold,u0-off,u1+off,circ)
    for f in DATA['ribFractions']:
        u=u0+f*(u1-u0); half=DATA['ribWidth']/2
        section(RIBS,dark,u-half,u+half,DATA['ribSection'])
    h.note('농구장 보조현관 차양 판독','사진에서 보이는 가는 살 다섯 줄과 둥근 앞턱. 문과 고정창은 유지, 깊이와 부재 단면은 사진 비례의 추정.')

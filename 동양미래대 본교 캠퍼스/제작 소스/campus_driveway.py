"""Outdoor drive from Gyeongin-ro: registered street mouth, garage forecourt and uphill plaza approach."""
from math import sin, pi
import bmesh
import bpy
from mathutils import Vector
from campus_dem import ground_z
from ground_finish import mapping, material
from patrol_path_assets.gate_seam import inside, cut_line
from street_gate_approaches import outline, surface, part, ribbon

AIR = 'https://smap.seoul.go.kr/ · 서울 2025년 정사영상 25cm와 1m 지형'
VIEW = 'https://map.kakao.com/?panoid=1213084044&pan=310&tilt=1&zoom=0'
GATE = 'https://map.kakao.com/?panoid=1213084028&pan=334.5&tilt=32.8&zoom=1'
SOURCE = AIR+' · '+VIEW
# Edges in campus metres, read from 배치 대조/seoul2025.jpg. The two lanes
# diverge where the curved asphalt meets the pale paved forecourt.
MOUTH = [((101.40,9.00),(111.20,12.45)),((99.45,13.8),(109.02,16.7))]
GARAGE = [((90.,39.65),(90.,46.20)),((84.,39.63),(84.,46.28)),
          ((74.,39.62),(74.,46.24)),((67.70,39.69),(67.70,46.18))]
UPPER = [((92.4,49.62),(94.9,60.20)),((89.,49.62),(89.,60.22)),
         ((82.,49.61),(82.,60.25)),((69.,49.63),(69.,60.28)),
         ((59.0,49.70),(59.0,60.27)),((55.5,49.70),(55.5,60.28))]
def garage_edge(x,side):
    for row_a,row_b in zip(GARAGE,GARAGE[1:]):
        x0,y0=row_a[side]; x1,y1=row_b[side]
        if x>=x1:
            return y0+(y1-y0)*(x-x0)/(x1-x0)
    return GARAGE[-1][side][1]

def planter_far(x):
    for row_a,row_b in zip(UPPER,UPPER[1:]):
        x0,y0=row_a[0]; x1,y1=row_b[0]
        if x>=x1:return y0+(y1-y0)*(x-x0)/(x1-x0)
    return UPPER[-1][0][1]

STATIONS=sorted({67.7,90.,*[float(x) for x in range(68,90)]})
NORTH_STRIP=[((x,garage_edge(x,1)),(x,planter_far(x))) for x in STATIONS]
SOUTH_STRIP=[((x,38.30),(x,garage_edge(x,0))) for x in STATIONS]
# The east side of the fork retains its native ground and city gradient;
# this polygon is its measured transition to the campus upper walk.
def smooth(t):
    t=max(0.,min(1.,t)); return t*t*(3-2*t)

def upper_z(x,y):
    # Match the existing, level plaza, including its surveyed datum.
    w=smooth((x-55.5)/6.5)
    return 12.92*(1.-w)+w*ground_z(x,y)

def garage_z(x,y):
    # Stop the exposed ramp exactly at the garage mouth. The last few DEM
    # posts straddle the roof and facade, so interpolate the pavement grade
    # from the last visible run instead of raising the floor through its lintel.
    center=ground_z(max(70.,x),42.8)
    floor=center+(max(70.,x)-x)*.032+(y-42.8)*.009
    # The curved asphalt has a crossfall at the turn. Match its entire
    # existing edge, not merely the two roads' matching central elevations.
    join=smooth((x-85.)/5.)
    return floor*(1.-join)+ground_z(x,y)*join

def bounds_touch(bounds,ring):
    return (max(x for x,y in ring)>=bounds[0] and min(x for x,y in ring)<=bounds[1]
      and max(y for x,y in ring)>=bounds[2] and min(y for x,y in ring)<=bounds[3])

def cut_and_grade(roots):
    garage=outline(GARAGE);upper=outline(UPPER);mouth=outline(MOUTH)
    # Dividing the old flat plaza also by the measured planter and building
    # apron prevents its long triangles spanning across both new elevations.
    rings=(garage,upper,mouth,outline(NORTH_STRIP),outline(SOUTH_STRIP))
    for root in (roots['LAND'],roots['SITE']):
        for obj in list(root.children_recursive):
            label=obj.get('부위','')
            if obj.type!='MESH' or not label.startswith(('지면 ·','모형 절단면','잔디광장 · 바닥과 녹지','잔디광장 · 경계와 단면','정문 보도 ·')):
                continue
            mat=obj.matrix_world.copy(); corners=[mat@Vector(p) for p in obj.bound_box]
            bounds=(min(p.x for p in corners),max(p.x for p in corners),
                    min(p.y for p in corners),max(p.y for p in corners))
            local=[r for r in rings if bounds_touch(bounds,r)]
            near_upper=bounds_touch(bounds,[(55,46.2),(96,61.2)])
            if not local and not near_upper:continue
            bm=bmesh.new();bm.from_mesh(obj.data);bm.transform(mat)
            for ring in local:
                for a,b in zip(ring,ring[1:]+ring[:1]):
                    cut_line(bm,a,b)
            remove=[f for f in bm.faces if any(inside(*f.calc_center_median()[:2],ring) for ring in local)]
            if remove:bmesh.ops.delete(bm,geom=remove,context='FACES')
            # Subdivide the adjacent strip of planting. Otherwise the old flat
            # slab leaves a wall of greenery across the uphill road at its end.
            if near_upper:
                for x in range(56,96,2):
                    cut_line(bm,(x,46.19),(x,61.15))
                for y in (46.21,47.0,48.0,49.62,60.2,61.15):
                    cut_line(bm,(55.5,y),(95.5,y))
                for v in bm.verts:
                    x,y,h=v.co
                    if 55.4<=x<=95.7 and 46.16<=y<=61.15 and h>=ground_z(x,y)-.25:
                        # Adjoining north-side planting and paving sit at the
                        # upper approach, while the photographed garage sits below.
                        mix=smooth((x-55.5)/4.)*smooth((95.7-x)/1.6)
                        if y>=60.3:mix*=smooth((61.15-y)/.85)
                        h1=upper_z(x,max(49.62,y))
                        v.co.z=h+(h1-h)*mix
            bm.transform(mat.inverted_safe());bm.normal_update();bm.to_mesh(obj.data);bm.free();obj.data.update()

def wall_height(x,side):
    if side:return upper_z(x,planter_far(x))+.13
    return garage_z(x,garage_edge(x,0))+.65+1.10*smooth((90-x)/14.)

def garage_shoulders(land):
    for side in (0,1):
        s=1 if side else -1
        verts=[]; faces=[]
        for x in STATIONS:
            y=garage_edge(x,side)
            low=garage_z(x,y)-.24
            high=wall_height(x,side)
            verts.extend(((x,y,low),(x,y,high),(x,y+s*.24,high),
                          (x,y+s*.24,low)))
        for i in range(len(STATIONS)-1):
            for j in range(4):
                q=4*i+j; t=4*i+(j+1)%4
                faces.append((q,q+4,t+4,t) if side else (q,t,t+4,q+4))
        faces.extend([(0,1,2,3),tuple(reversed(range(len(verts)-4,len(verts))))])
        part(land,'정문 주차장 진입부 · '+('북측' if side else '남측')+' 돌판 옹벽',
             verts,faces,'a58e7c',SOURCE)
    # Garage-side planted bank and adjoining H1 apron meet the actual wall
    # edges. The old flat planting polygon is cut only across these strips.
    # The north boundary is shared with the edge of the rising plaza walk.
    def soil_z(x,y):
        a=garage_edge(x,1); b=planter_far(x)
        w=max(0.,min(1.,(y-a-.20)/(b-a-.20)))
        return (1-w)*(wall_height(x,1)-.065)+w*upper_z(x,b)
    north=[((x,garage_edge(x,1)+.19),(x,planter_far(x))) for x in STATIONS]
    surface(land,'정문 주차장 · 옹벽 뒤 식재지 흙',north,soil_z,'loam',SOURCE)
    south=[((x,38.30),(x,garage_edge(x,0)-.19)) for x in STATIONS]
    surface(land,'정문 주차장 · 본관 벽과 옹벽 사이',south,
            lambda x,y:wall_height(x,0)-.11,'hq_landing',SOURCE)
    # In the close roadview a continuous hedge fills this raised strip.
    # Preserve the visible sloping canopy and leave individual stems hidden.
    import tree_shrubs
    leaf=tree_shrubs.greenery_material('주차장 옹벽 식재 · 낮은 생울타리','hedge_broadleaf.jpg')
    verts=[];faces=[]
    for j in range(56):
        x=67.70+j*(88.95-67.70)/55
        a=garage_edge(x,1)+.36;b=planter_far(x)-.12
        for t in (0,.12,.31,.55,.81,.94,1.):
            y=a+t*(b-a)+.043*sin(1.4*x+t*3)
            crown=(.39+.10*sin(x*.89)+.045*sin(x*3.3+t*2))*sin(pi*t)**.45
            edge=min(1.,(x-67.70)/.55,(88.95-x)/.55)
            verts.append((x,y,soil_z(x,y)-.012+crown*max(0.,edge)))
    for j in range(55):
        for k in range(6):
            i=7*j+k;faces.append((i,i+7,i+8,i+1))
    hedge=part(land,'정문 주차장 · 옹벽을 따라 자란 생울타리',verts,faces,'435c39',SOURCE,'grounds')
    hedge.data.materials[0]=leaf
    bpy.context.view_layer.update()
    mapping(hedge,{0:('woodland',.74,0)})

def garage_markings(land):
    # Yellow separators with dark joints, plus a transverse black/yellow
    # speed hump only on the outward (southern) lane in the 2026 panorama.
    for i in range(18):
        x=68.05+i*1.20
        rows=[((a,42.84),(a,42.97)) for a in (x,x+.98)]
        ribbon(land,'정문 주차장 · 노란 중앙 분리 표식',rows,garage_z,'ceaf57',SOURCE,.018)
    x=75.5
    for i in range(7):
        y=39.99+i*.421
        rows=[((x+a,y),(x+a,y+.421)) for a in (-.14,-.09,0,.09,.14)]
        ribbon(land,'정문 주차장 · 출구 차로 낮은 방지턱',rows,
               lambda a,b:garage_z(a,b)+.053*max(0.,1-((a-x)/.14)**2),
               '383734' if i%2==0 else 'c6a85c',SOURCE,.006)

def portal(land):
    x=67.70;lo=39.69;hi=46.18
    floor=garage_z(x,42.8)
    def front(label,y0,y1,z0,z1,x_face,color,role='facade_detail'):
        return part(land,'정문 주차장 입구 · '+label,
          [(x_face,y0,z0),(x_face,y1,z0),(x_face,y1,z1),(x_face,y0,z1)],
          [(0,1,2,3)],color,SOURCE,role)
    # Photo shows a single dark fascia, two lanes and a central pier. Stop
    # the model at the exterior plane; there is no backing interior geometry.
    front('두 차로의 그늘',lo,hi,floor-.08,floor+3.05,x-.016,'222a2b')
    front('위쪽 돌판',lo,hi,floor+2.94,12.92,x,'a79a8d')
    front('짙은 안내 띠',lo+.12,hi-.12,floor+2.29,floor+3.08,x+.012,'39444e')
    front('가운데 정산기 몸체',42.72,43.13,floor+.11,floor+1.70,x+.035,'878d88')
    front('정산기 표시창',42.76,43.09,floor+1.08,floor+1.60,x+.04,'699284')
    # One small opaque collider backs the two shadowed openings at the end
    # of the exterior excursion and stops visitors inside the unmapped garage.
    x0=x-.13
    vs=[(xx,yy,zz) for zz in (floor-.5,12.92) for xx,yy in [(x0,lo),(x,lo),(x,hi),(x0,hi)]]
    ob=part(land,'정문 주차장 입구 · 외부 끝면',vs,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],'292d2d',SOURCE,'walk_fixture')
    # Recess the stop slightly behind the visible face to prevent z-fighting.
    ob.location.x-=.08
    garage_shoulders(land)
    garage_markings(land)

def apply(roots):
    land=roots['LAND']
    if land.get('차량 정문과 광장 오르막'):return
    previous=[ob for ob in land.children_recursive if ob.type=='MESH' and '경인로에서 안마당으로 굽는' in ob.get('부위','')]
    if not previous:raise RuntimeError('등록된 경인로 정문 아스팔트를 찾지 못했습니다.')
    for ob in previous:ob['access_route']='driveway'
    cut_and_grade(roots)
    for label,rows,level,finish,source in (
        ('경인로에서 횡단보도까지',MOUTH,ground_z,'lane',GATE),
        ('주차장 앞 밝은 블록 차도',GARAGE,garage_z,'pavers_light',SOURCE),
        ('2호관 앞에서 광장까지 이어지는 오르막',UPPER,upper_z,'pavers_warm',SOURCE)):
        ob=surface(land,'정문 차도 · '+label,rows,level,finish,source)
        ob['access_route']='driveway'
    # Older road and street mouth are independently triangulated. Their
    # rounded web collision vertices used to leave a hairline at the join.
    (a,b)=MOUTH[-1]
    joint=[((a[0],a[1]+dy),(b[0],b[1]+dy)) for dy in (-.13,.13)]
    surface(land,'경인로 정문 · 횡단보도 접합 하부',joint,
            lambda x,y:ground_z(x,y)-.036,'lane',GATE)
    portal(land)
    import driveway_portal_finish
    driveway_portal_finish.apply(roots)
    import driveway_fixtures
    driveway_fixtures.apply(roots)
    land['차량 정문과 광장 오르막']=SOURCE
    bpy.context.view_layer.update()

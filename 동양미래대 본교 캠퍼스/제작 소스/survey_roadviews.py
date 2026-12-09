"""Public pavement under the archived Kakao roadview camera positions.

The surveyed strips use the project XY frame. Their edges follow the 2025
Seoul orthophoto and, at the southern junction, the original VWorld tiles.
The street imagery supplies the lane finish, markings and camera centreline.
"""
import math

from campus_dem import ground_z
from survey_geometry import Space, material


# (cross-section X, south edge Y, north edge Y). The long narrow north street
# is separate from the higher campus-side service drive behind its retaining wall.
NORTH = [
    (-120,132.0,137.6),(-117.04,131.1,136.2),(-107.33,129.2,134.1),
    (-97.42,126.9,131.8),(-87.85,124.5,129.5),(-78.14,122.6,127.4),
    (-68.23,120.2,125.1),(-58.0,117.8,122.9),(-50.35,117.4,122.0),
    (-40.44,115.0,119.9),(-30.53,112.6,117.5),(-20.61,110.4,115.0),
    (-10.91,108.4,113.0),(0,105.8,110.1),(6.6,104.2,108.9),
    (12.5,103.9,108.2),(27.89,104.1,108.5),(48.09,104.8,109.7),
    (58.06,105.3,110.3),(64.3,104.7,110.4),(69.7,105.5,111.2),
]
# The public turn goes around the building at the east end of the alley.
# Side-to-side paired corners avoid cutting diagonally through its footprint.
NORTH_TURN = [
    ((69.7,105.5),(69.7,111.2)),((72.1,106.4),(68.9,112.2)),
    ((73.7,120.1),(68.4,120.9)),((75.1,135.5),(69.9,136.7)),
    ((76.1,137.6),(70.5,143.9)),((84.4,135.8),(85.5,142.6)),
    ((95.9,132.0),(99.0,140.7)),((101.3,128.1),(106.8,131.1)),
    ((106.0,111.3),(111.8,110.5)),((108.4,100.7),(113.8,99.8)),
    ((110.3,90.2),(116.1,89.1)),((114.2,70.4),(120.4,69.2)),
    ((118.0,50.5),(124.4,49.3)),((122.2,30.7),(128.7,29.5)),
    ((123.0,25.5),(130.0,24.2)),((122.4,23.2),(130.3,20.4)),
    ((120.6,21.2),(128.8,16.4)),((116.7,18.7),(124.8,12.7)),
    ((111.2,12.45),(111.2,6.0)),
]
# Across the rear gate junction is the branch captured at 1213081021/1027/1032.
BRANCH = [
    ((-59.3,123.2),(-54.1,122.1)),((-58.8,126.1),(-53.9,125.2)),
    ((-56.8,135.5),(-51.9,134.6)),((-54.6,145.6),(-49.7,144.5)),
    ((-53.9,148.6),(-49.0,147.6)),
]
SOUTH_BUS = [
    (-136,5.5,11.7),(-129,4.1,10.1),(-120,1.5,7.8),(-110,-.1,5.6),
    (-100,-2.4,2.8),(-90,-4.4,1.3),(-80,-6.4,-1.2),(-70,-9.4,-3.4),
    (-60,-11,-5.7),(-50,-13.2,-8.0),(-40,-15.5,-10.4),(-30,-19.7,-12.7),
    (-20,-23.2,-14.7),(-12,-24.8,-16.3),(0,-27.2,-18.2),(10,-28.9,-19.8),
    (17,-29.9,-20.8),(27,-31.8,-23.5),(36.6,-33,-25),
]
# Through lanes in front of the campus, including the two documented crossings.
SOUTH_ROAD = [
    (36.6,-55.4,-22.9),(44.95,-52,-18.00),(50,-50.2,-15.40),
    (56,-47.5,-12.50),(65,-43,-8.7),(75,-39,-4.5),(85,-35,0),
    (95,-31.5,4.7),(101.4,-28.8,9),(105,-27.2,10.27),(111.2,-24.6,12.45),
]


def sections(rows):
    return [((x,lo),(x,hi)) for x,lo,hi in rows]


def lerp(a,b,t):
    return tuple(p+(q-p)*t for p,q in zip(a,b))


def signed_area(poly):
    return sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(poly,poly[1:]+poly[:1]))/2


def split_half_plane(poly,a,b):
    """Keep the two halves of a small XY polygon, with interpolated elevations."""
    left,right=[],[]
    def side(p):
        return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
    for p,q in zip(poly,poly[1:]+poly[:1]):
        sp,sq=side(p),side(q)
        if sp>=0:left.append(p)
        if sp<=0:right.append(p)
        if sp*sq<0:
            crossing=lerp(p,q,sp/(sp-sq))
            left.append(crossing)
            right.append(crossing)
    return left,right


def omit(poly,mask):
    """Return fragments outside one convex existing street or junction."""
    xmin,ymin,xmax,ymax,ring=mask
    if max(p[0] for p in poly)<=xmin or min(p[0] for p in poly)>=xmax or max(p[1] for p in poly)<=ymin or min(p[1] for p in poly)>=ymax:
        return [poly]
    outside=[]
    inside=poly
    for a,b in zip(ring,ring[1:]+ring[:1]):
        inside,rest=split_half_plane(inside,a,b)
        if len(rest)>=3 and abs(signed_area(rest))>1e-7:outside.append(rest)
        if len(inside)<3:break
    return outside


def stencil(ring):
    ring=list(ring)
    if signed_area(ring)<0:ring.reverse()
    return (min(p[0] for p in ring),min(p[1] for p in ring),
            max(p[0] for p in ring),max(p[1] for p in ring),ring)


def stamped_rows(rows):
    return [stencil([a,b,d,c]) for (a,b),(c,d) in zip(rows,rows[1:])]


def east_grade(x,y):
    base=ground_z(x,y)
    if x<100 or not 74<y<113:return base
    # At this one-lane frontage the DEM falls several metres per pixel into
    # the parallel underpass. Anchor the road grade at the two pano tracks.
    weight=min(1,(y-74)/13.,(113-y)/11.)
    h0=ground_z(114.225,89.588)
    h1=ground_z(111.839,99.441)
    t=max(0,min(1,(y-89.588)/(99.441-89.588)))
    return base*(1-weight)+((1-t)*h0+t*h1)*weight


def pavement_height(x,y,mid,profile):
    base=profile(*mid)
    margin=.045*math.dist((x,y),mid)
    return max(base-margin,min(base+margin,ground_z(x,y)))+.027


def build_strip(s,label,rows,masks=(),profile=ground_z):
    for (a,b),(c,d) in zip(rows,rows[1:]):
        steps=max(1,math.ceil(max(math.dist(a,c),math.dist(b,d))/1.3))
        across=max(2,math.ceil(max(math.dist(a,b),math.dist(c,d))/1.7))
        previous=None
        for i in range(steps+1):
            lo,hi=lerp(a,c,i/steps),lerp(b,d,i/steps)
            mid=lerp(lo,hi,.5)
            row=[]
            for j in range(across+1):
                t=j/across
                x,y=lerp(lo,hi,t)
                # A 1 m DEM cell next to a retaining wall can include its top.
                # The road's crossfall must stay continuous with its centre.
                h=pavement_height(x,y,mid,profile)
                row.append((x,y,h))
            if previous:
                for j in range(across):
                    cell=[previous[j],row[j],row[j+1],previous[j+1]]
                    if signed_area(cell)<0:cell.reverse()
                    pieces=[cell]
                    for mask in masks:
                        pieces=[part for poly in pieces for part in omit(poly,mask)]
                    for poly in pieces:
                        if len(poly)>=3 and abs(signed_area(poly))>.00001:
                            s.face(label,poly,"asphalt","walk_surface",
                                   [(p[0]/1.6,p[1]/1.6) for p in poly])
            previous=row


def crosswalk(s,p,q,width):
    length=math.dist(p,q)
    forward=((q[0]-p[0])/length,(q[1]-p[1])/length)
    normal=(-forward[1],forward[0])
    count=round(length/.95)
    for i in range(count):
        pts=[]
        for t,side in [(i+.24,-1),(i+.76,-1),(i+.76,1),(i+.24,1)]:
            x=p[0]+forward[0]*length*t/count+normal[0]*width*.5*side
            y=p[1]+forward[1]*length*t/count+normal[1]*width*.5*side
            # The stripe follows the same centreline/crossfall as the roadway.
            next_row=next(k for k,row in enumerate(SOUTH_ROAD) if row[0]>=x)
            l,r=SOUTH_ROAD[next_row-1],SOUTH_ROAD[next_row]
            f=(x-l[0])/(r[0]-l[0])
            mid=(l[1]+l[2]+(r[1]+r[2]-l[1]-l[2])*f)*.5
            base=ground_z(x,mid)
            margin=.045*abs(y-mid)
            h=max(base-margin,min(base+margin,ground_z(x,y)))+.047
            pts.append((x,y,h))
        s.face("경인로 횡단보도 도색",pts,"chalk")


def trench_edge(s):
    # The H2 panorama shows the low concrete parapet and yellow edge line on
    # the outer side of the service road. Stop at the two road junctions.
    for index,((a,b),(c,d)) in enumerate(zip(NORTH_TURN[6:14],NORTH_TURN[7:15])):
        steps=math.ceil(math.dist(b,d)/2.5)
        last=None
        key=f"2호관 동측 지하차도 방호벽 {index+1}"
        for i in range(steps+1):
            lo,hi=lerp(a,c,i/steps),lerp(b,d,i/steps)
            mid=lerp(lo,hi,.5)
            width=math.dist(lo,hi)
            def pt(offset,up=0):
                x,y=lerp(hi,lo,offset/width)
                return x,y,pavement_height(x,y,mid,east_grade)+up
            row=[pt(0),pt(.21),pt(.21,.72),pt(0,.72),pt(.49,.02),pt(.585,.02)]
            if last:
                for j,k in ((0,3),(3,2),(2,1)):
                    quad=[last[j],row[j],row[k],last[k]]
                    if j==3 and signed_area(quad)<0:quad.reverse()
                    s.face(key,quad,"concrete","walk_fixture")
                stripe=[last[4],row[4],row[5],last[5]]
                if signed_area(stripe)<0:stripe.reverse()
                s.face("차로 가장자리 황색 표시",stripe,"yellow")
            last=row


def road_material(key):
    import bpy
    from survey_geometry import ASSETS, image_node
    name="로드뷰 차로 · "+key
    mat=bpy.data.materials.get(name)
    if mat:
        return mat
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    bsdf=mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value=.93
    tex=image_node(mat,ASSETS/(key+".jpg"))
    mat.node_tree.links.new(tex.outputs["Color"],bsdf.inputs["Base Color"])
    return mat


def fit_hall6_road_edge(roots):
    """Join the public road to the campus side's photographed retaining wall."""
    from survey_north_repairs import BACK_START, BACK_END, REAR_WALL_PROFILE, STEP_END, rear_path_rise
    label="현장 로드뷰 공공도로 · 안양천로537나길 북쪽 골목"
    road=next(ob for ob in roots["LAND"].children if ob.get("부위")==label)
    if road.get("hall6_wall_edge"):return
    dx,dy=BACK_END[0]-BACK_START[0],BACK_END[1]-BACK_START[1]
    length=math.hypot(dx,dy)
    cs,sn=dx/length,dy/length
    # The stone coping extends from v-.24 to v-.52. The block wall rises
    # from v-.38 to v-.54. Bury the road edge inside that physical join.
    wall=[]
    for u,v in (*REAR_WALL_PROFILE,(STEP_END+2.,REAR_WALL_PROFILE[-1][1])):
        v-=.46
        wall.append((BACK_START[0]+cs*u-sn*v,BACK_START[1]+sn*u+cs*v))
    # Transition back to the unchanged street just beyond the actual work.
    def road_limits(x):
        left,right=next((a,b) for a,b in zip(NORTH,NORTH[1:]) if a[0]<=x<=b[0])
        t=(x-left[0])/(right[0]-left[0])
        return lerp(left[1:],right[1:],t)
    for x in (wall[0][0]+2.,wall[-1][0]-2.):
        wall.append((x,road_limits(x)[0]))
    wall.sort()
    mesh=road.data
    changed=set()
    for vertex in mesh.vertices:
        x,y=vertex.co[:2]
        if not wall[0][0]<x<wall[-1][0]:continue
        lo,hi=road_limits(x)
        a,b=next((a,b) for a,b in zip(wall,wall[1:]) if a[0]<=x<=b[0])
        edge=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])
        weight=max(0.,min(1.,(hi-y)/(hi-lo)))
        vertex.co.y=y+(edge-lo)*weight
        # The 1 m DEM interpolates through the top of the wall near the
        # first riser. Keep the road against the masonry below its coping.
        # Retain the measured street centre and its entire opposite half.
        u=(x-BACK_START[0])*cs+(edge-BACK_START[1])*sn
        if 1.<=u<=STEP_END+2.:
            coping=BACK_START[2]+rear_path_rise(u,length)+1.56+.81
            vertex.co.z-=max(0.,vertex.co.z-(coping-.55))*max(0.,2*weight-1.)
        changed.add(vertex.index)
    uv=mesh.uv_layers.active.data
    for loop in mesh.loops:
        if loop.vertex_index in changed:
            x,y,_=mesh.vertices[loop.vertex_index].co
            uv[loop.index].uv=(x/.54,y/.44)
    mesh.update()
    road["hall6_wall_edge"]=True


def finish_road_pavement(roots):
    """Also accepts an already-built scene; no walk geometry is replaced."""
    land=roots["LAND"]
    prefix="현장 로드뷰 공공도로 · "
    roads=[o for o in land.children if o.type=="MESH" and
           o.get("부위","").startswith(prefix) and o.get("component_role")=="walk_surface"]
    if not roads:
        return 0
    grey=road_material("roadview_asphalt")
    red=road_material("roadview_red_paving")
    south=None
    for obj in roads:
        bus=obj.get("부위")==prefix+"경인로 버스 차로"
        if bus:
            south=obj
        mesh=obj.data
        mesh.materials.clear()
        mesh.materials.append(grey)
        if bus:
            mesh.materials.append(red)
        uv=mesh.uv_layers.active.data
        for poly in mesh.polygons:
            # The red protected-zone pavement ends at the next crosswalk approach.
            painted=bus and poly.center.x<27
            poly.material_index=1 if painted else 0
            for idx in poly.loop_indices:
                x,y,_=mesh.vertices[mesh.loops[idx].vertex_index].co
                uv[idx].uv=(x/.8,(y+.222*x)/.8) if painted else (x/.54,y/.44)
        mesh.update()
    if south:
        finish_curb_lines(roots,south)
    return len(roads)


def finish_curb_lines(roots,south):
    # Yellow curb restrictions along the shop-side gutter are intermittent in
    # 6291, 6289, 6285, 6283, and solid in the 6266 frontage.
    import bpy
    from mathutils import Vector
    prefix="경인로 보호구역 · "
    land=roots["LAND"]
    if any(o.get("부위","").startswith(prefix) for o in land.children):
        return
    bpy.context.view_layer.update()
    s=Space(roots,"LAND","경인로 보호구역",(0,0,0))
    def strip_at(x):
        lower,upper=next((a,b) for a,b in zip(SOUTH_BUS,SOUTH_BUS[1:]) if a[0]<=x<=b[0])
        t=(x-lower[0])/(upper[0]-lower[0])
        edge=lower[2]+(upper[2]-lower[2])*t
        row=[]
        for offset in (.32,.47):
            y=edge-offset
            hit,p,_,_=south.ray_cast(Vector((x,y,50)),Vector((0,0,-1)))
            if not hit:
                return None
            row.append((x,y,p.z+.013))
        return row
    def segment(x0,x1):
        count=math.ceil((x1-x0)/.4)
        previous=None
        for i in range(count+1):
            row=strip_at(x0+(x1-x0)*i/count)
            if previous and row:
                s.face("상점가측 황색 가장자리",[previous[1],row[1],row[0],previous[0]],"yellow")
            previous=row
    for start,end in ((-135.9,-119),(-106,-86)):
        x=start
        while x<end:
            segment(x,min(end,x+3.0))
            x+=4.2
    segment(-18,-5)
    s.finish()


def apply(roots):
    from campus_rear_gate import END,trim_ground,xy
    from street_gate_approaches import SOUTH_STREET,WEST_STREET,outline
    land=roots["LAND"]
    # The older ortho-ground labelled 경인로·정문 앞 보도 extends over the
    # surveyed H2 frontage. At (110.836,101.528) it made a .62 m step
    # into the carriageway. Cut its sector along the new travel surface.
    if not land.get("survey_h2_frontage_cut"):
        trim_ground(land,[outline(NORTH_TURN[6:13])])
        land["survey_h2_frontage_cut"]=True
    rear=stencil([xy(-4,1.4),xy(END+4,1.4),xy(END+4,5.75),xy(-4,5.75)])
    main=sections(NORTH)
    south=sections(SOUTH_ROAD)
    s=Space(roots,"LAND","현장 로드뷰 공공도로",(0,0,0))
    build_strip(s,"안양천로537나길 북쪽 골목",main,[rear])
    build_strip(s,"안양천로537가길 갈림",BRANCH,[rear,*stamped_rows(main)])
    build_strip(s,"2호관 동쪽 골목 연결",NORTH_TURN,stamped_rows(main),east_grade)
    build_strip(s,"경인로 버스 차로",sections(SOUTH_BUS),stamped_rows(WEST_STREET))
    build_strip(s,"정문 앞 경인로",south,stamped_rows(SOUTH_STREET))
    crosswalk(s,(47.4,-19.0),(52.3,-27.3),6.5)
    crosswalk(s,(56.7,-32.2),(68.0,-46.9),6.5)
    trench_edge(s)
    s.finish()
    for obj in roots["LAND"].children:
        if obj.get("부위","").startswith(s.title):
            obj["근거"]="카카오 로드뷰 촬영 좌표 · 서울시 2025년 25cm 정사영상 · 1m 수치 지형"
    finish_road_pavement(roots)
    fit_hall6_road_edge(roots)

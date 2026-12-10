"""Photographed November fittings and surfaces on the Hall 7 approach (40–44)."""
import math
import random
from pathlib import Path
import bpy
from mathutils import Vector
from campus_dem import ground_z
from survey_geometry import Space, material, image_node

ASSETS = Path(__file__).with_name("survey_forecourt_assets")
PREFIX = "7호관 앞마당 표지와 담장 벤치 · "


def surfaces():
    for key, file, hexcol in [
        ("fore_wall","garden-wall.jpg",None),("fore_bark","tree-bark.jpg",None),
        ("fore_roof","metal-roof.jpg",None),("fore_pavers","courtyard-paver.jpg",None),
        ("fore_paint","play-paint.png",None),("fore_twig",None,"4a3b30"),
        ("fore_leaf",None,"977134"),("fore_gold",None,"bf9147"),("fore_leaflitter",None,"ad8a52"),
        ("fore_hedge",None,"7f7552"),("fore_bench",None,"584033"),
        ("fore_benchrail",None,"343637"),("fore_redbag",None,"9e493c"),
        ("fore_lamp",None,"676a64"),("fore_globe",None,"cecab7"),
    ]:
        mat=material(key); nt=mat.node_tree; bs=nt.nodes.get("Principled BSDF")
        bs.inputs["Roughness"].default_value=.48 if key=="fore_lamp" else .87
        if file:
            tex=image_node(mat,ASSETS/file)
            nt.links.new(tex.outputs["Color"],bs.inputs["Base Color"])
            if key=="fore_paint":
                nt.links.new(tex.outputs["Alpha"],bs.inputs["Alpha"])
                mat.surface_render_method="DITHERED"
        else:
            bs.inputs["Base Color"].default_value=(*[((int(hexcol[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)],1)


def ground_sampler(roots):
    objects=[]
    for obj in roots["LAND"].children_recursive:
        name=obj.get("부위","")
        if obj.type=="MESH" and any(i in name for i in ("7호관 동쪽","외부 마당","7호관 남쪽")):
            inv=obj.matrix_world.inverted()
            objects.append((obj,inv,inv.to_3x3()@Vector((0,0,-1))))
    def grade(x,y):
        origin=Vector((x,y,40))
        hits=[]
        for obj,inv,down in objects:
            ok,at,_,_=obj.ray_cast(inv@origin,down)
            if ok:hits.append((obj.matrix_world@at).z)
        return max(hits,default=ground_z(x,y))
    return grade


def pavement(s,grade):
    # The November photos show the paved strip along the hall and the flare
    # across the south end. Keep the pale dirt playing area beyond it intact.
    def ribbon(x0,x1,y0,y1):
        nx=max(1,math.ceil((x1-x0)/1.1));ny=max(1,math.ceil((y1-y0)/1.1))
        for i in range(nx):
            for j in range(ny):
                pts=[(x0+(x1-x0)*(i+u)/nx,y0+(y1-y0)*(j+v)/ny) for u,v in ((0,0),(1,0),(1,1),(0,1))]
                s.face("사진의 회갈색 보도블록",[(x,y,grade(x,y)+.033) for x,y in pts],
                       "fore_pavers",uv=[(x/.77,y/.49) for x,y in pts])
    ribbon(-146.15,-134.40,151.8,160.5)
    ribbon(-146.05,-143.32,160.5,173)
    # Project the worn coloured paint only. Its source holds the hopscotch
    # circle and wheel symbols visible together from the opposite viewpoint.
    x0,x1=-144.9,-136.5; y0,y1=153.9,160.45
    for i in range(9):
        for j in range(7):
            uvs=[((i+a)/9,(j+b)/7) for a,b in ((0,0),(1,0),(1,1),(0,1))]
            xy=[(x0+v*(x1-x0),y1-u*(y1-y0)) for u,v in uvs]
            s.face("황색 노면 표시와 흰 자전거 문양",[(x,y,grade(x,y)+.054) for x,y in xy],
                   "fore_paint",uv=[(u,v) for u,v in uvs])


def trunk_segment(s,start,end,r0,r1,mat):
    zaxis=Vector(end)-Vector(start); zaxis.normalize()
    across=zaxis.cross(Vector((0,0,1)) if abs(zaxis.z)<.94 else Vector((1,0,0))).normalized()
    other=zaxis.cross(across)
    rings=[]
    sides=7
    for at,r in ((start,r0),(end,r1)):
        rings.append([Vector(at)+(across*math.cos(2*math.pi*k/sides)+other*math.sin(2*math.pi*k/sides))*r
                      for k in range(sides)])
    length=(Vector(end)-Vector(start)).length
    for k in range(sides):
        n=(k+1)%sides
        s.face("앞마당 낙엽수 줄기와 잔가지",
               [rings[0][k],rings[0][n],rings[1][n],rings[1][k]],mat,
               uv=[(k/sides,0),((k+1)/sides,0),((k+1)/sides,length/1.4),(k/sides,length/1.4)])


def tree(s,grade,x,y,size,seed,leaves,*,beside_hall_front=True):
    rng=random.Random(seed);z=grade(x,y)
    shoots=random.Random(seed+41044)
    from facade_7 import Front
    front=Front(None)
    normal=Vector((*front.normal,0))
    wall=Vector((*front.origin,0))
    def limb(p,yaw,tilt,length,radius,depth):
        direction=Vector((math.cos(yaw)*math.sin(tilt),math.sin(yaw)*math.sin(tilt),math.cos(tilt)))
        q=p+length*direction
        # The outermost upper window trims stand proud of the registered wall.
        # End the limb at the last fork outside them, including leaf width.
        if beside_hall_front and (q-wall).dot(normal) < .60+radius:
            return
        trunk_segment(s,p,q,radius,radius*.70,"fore_bark" if radius>.038 else "fore_twig")
        if depth:
            for turn in (-1,1):
                limb(q,yaw+turn*rng.uniform(.52,1.58),max(.17,min(1.32,tilt+rng.uniform(-.36,.42))),
                     length*rng.uniform(.60,.76),radius*.64,depth-1)
        elif leaves:
            for j in range(7):
                at=p.lerp(q,(j+.5)/7)
                attached_leaf(s,"가지 끝에 남은 가을잎",at,yaw+j*2.4,
                              rng.uniform(.06,.11),rng.choice(("fore_leaf","fore_gold")))
            # In photos 41 and 44 ochre foliage hangs in distinct sprays from
            # fine side shoots; the major forks and parts of the crown are open.
            for j in range(shoots.choice((2,3,4,5))):
                start=p.lerp(q,shoots.uniform(.18,.96))
                heading=yaw+(-1 if j%2 else 1)*shoots.uniform(.45,1.30)
                end=start+Vector((math.cos(heading),math.sin(heading),shoots.uniform(-.22,.46))).normalized()*shoots.uniform(.28,.51)
                if beside_hall_front and min((start-wall).dot(normal),(end-wall).dot(normal)) < .75:
                    continue
                trunk_segment(s,start,end,.006,.002,"fore_twig")
                count=shoots.randint(7,11)
                for k in range(count):
                    at=start.lerp(end,(k+.5)/count)
                    bearing=heading+(-1 if k%2 else 1)*shoots.uniform(.55,1.25)
                    attached_leaf(s,"가지 끝에 남은 가을잎",at,bearing,shoots.uniform(.08,.135),
                                  shoots.choice(("fore_leaf","fore_gold","fore_gold")),shoots.uniform(-1.05,-.22))
    p=Vector((x,y,z-.025));q=p+Vector((.083*size,-.10*size,2.7*size))
    trunk_segment(s,p,q,.265*size,.18*size,"fore_bark")
    for i in range(7):
        limb(p.lerp(q,rng.uniform(.74,.99)),i*2.39,rng.uniform(.27,.97),
             size*rng.uniform(1.75,2.7),size*rng.uniform(.075,.132),4)


def attached_leaf(s,label,at,yaw,length,mat,dip=-.27):
    """The blade starts on the twig. Its raised midrib gives both sides depth."""
    along=Vector((math.cos(yaw),math.sin(yaw),dip)).normalized()*length
    across=Vector((-math.sin(yaw),math.cos(yaw),.15))*length*.27
    mid=at+along*.46
    ridge=mid+Vector((0,0,length*.09))
    tip=at+along
    for a,b in ((at,mid-across),(mid-across,tip),(tip,mid+across),(mid+across,at)):
        s.face(label,[a,b,ridge],mat)


def bench(s,grade,x,y):
    z=grade(x,y)
    for i in range(5):
        s.box("담장 쪽 벤치 나무 좌판",x+i*.078,y,z+.413,.065,1.68,.048,"fore_bench")
    for i in range(4):
        s.box("담장 쪽 벤치 등판",x+.34+i*.013,y,z+.49+i*.084,.045,1.68,.065,"fore_bench")
    for d in (-.65,.65):
        for a,b in [((x-.01,y+d,z),(x+.14,y+d,z+.41)),
                    ((x+.41,y+d,z),(x+.24,y+d,z+.41)),
                    ((x+.24,y+d,z+.41),(x+.4,y+d,z+.82))]:
            s.rod("벤치 주철 다리",a,b,.026,"fore_benchrail")


def forecourt_benches(roots,grade):
    root=roots["H7"]
    title="7호관 촬영 앞마당"
    members=("담장 쪽 벤치 나무 좌판","담장 쪽 벤치 등판","벤치 주철 다리")
    for ob in list(root.children_recursive):
        label=ob.get("부위","")
        if ob.get("photo_survey") and (label in {title+" · "+k for k in members}
                or label.startswith("7호관 큰나무 뒤 벤치")):
            mesh=ob.data;bpy.data.objects.remove(ob,do_unlink=True)
            if not mesh.users:bpy.data.meshes.remove(mesh)
    edge=Space(roots,"H7",title,(0,0,0))
    for x,y in ((-136.6,159.2),(-135.6,168.0)):
        bench(edge,grade,x,y)
    edge.finish()
    # In 41 the front of the three-rail bed is unobstructed. In reverse
    # (44) two seats turn a right angle immediately behind the mature tree.
    # About one seat length from the lip, registered relative to that trunk.
    for label,x,y,angle in (("가로",-145.51,155.76,90),("세로",-144.59,156.83,0)):
        seat=Space(roots,"H7","7호관 큰나무 뒤 벤치 "+label,(x,y,grade(x,y)+.034),angle)
        bench(seat,lambda u,v:0.,0,0)
        seat.finish()


def lamp(s,grade,x,y):
    z=grade(x,y)
    s.rod("등기둥",(x,y,z),(x,y,z+4.14),.056,"fore_lamp",sides=9)
    start=(x,y,z+3.72)
    for t in (.25,.5,.75,1.):
        end=(x-.64*t,y,z+3.72+.52*math.sin(t*math.pi*.78))
        s.rod("등 상단 굽은 팔",start,end,.032,"fore_lamp");start=end
    x-=.64
    def dome(rings,mat):
        for (r,h),(rad,hi) in zip(rings,rings[1:]):
            for k in range(12):
                a=k*math.tau/12;b=(k+1)*math.tau/12
                s.face("중정 가로등 갓",[(x+r*math.cos(a),y+r*math.sin(a),z+h),
                         (x+r*math.cos(b),y+r*math.sin(b),z+h),
                         (x+rad*math.cos(b),y+rad*math.sin(b),z+hi),
                         (x+rad*math.cos(a),y+rad*math.sin(a),z+hi)],mat)
    dome([(.018,3.72),(.105,3.76),(.17,3.85),(.183,3.94)],"fore_globe")
    dome([(.24,3.935),(.196,3.99),(.075,4.055),(.012,4.068)],"fore_lamp")


def courtyard_gate(s, grade):
    """Survey 40: closed twin leaves with four framed sections."""
    # Keep the original boundary between the two existing stone piers.
    start, end = 151.71, 155.58
    center = (start + end) / 2
    slope = .171
    run = math.hypot(1., slope)
    depth_x, depth_y = 1. / run, -slope / run
    x_at = lambda y: -132.5 + (y-148.)*slope
    lo, hi = grade(x_at(start),start), grade(x_at(end),end)
    metal = "metal"
    label = "닫힌 두짝 철문 틀"
    wire = "철문 원형 살과 긴 고리"
    label2 = "철문 칸막이와 곧은 살"

    def pt(y,z,depth=0.):
        return x_at(y)+depth*depth_x, y+depth*depth_y, lo+(hi-lo)*(y-start)/(end-start)+z

    def block(part,y0,y1,z0,z1,thickness=.045):
        def ring(z):
            return (pt(y0,z,-thickness/2), pt(y0,z,thickness/2),
                    pt(y1,z,thickness/2), pt(y1,z,-thickness/2))
        lower, upper = ring(z0), ring(z1)
        for i in range(4):
            j=(i+1)%4
            s.face(part, (lower[i],lower[j],upper[j],upper[i]), metal)
        s.face(part, lower[::-1], metal)
        s.face(part, upper, metal)

    def stroke(vertices):
        for a,b in zip(vertices,vertices[1:]+vertices[:1]):
            s.rod(wire, pt(*a), pt(*b), .0078, metal, sides=6)

    # The thin central seam distinguishes the two leaves without opening a route.
    for a,b in ((start,center-.017),(center+.017,end)):
        mid=(a+b)/2
        jamb=.052 / run
        for u0,u1 in ((a,a+jamb), (mid-jamb/2,mid+jamb/2), (b-jamb,b)):
            block(label,u0,u1,.107,1.623)
        for z0,z1 in ((.107,.149),(1.581,1.623)):
            block(label,a+jamb,b-jamb,z0,z1)
        for z0,z1 in ((.753,.781),(1.395,1.424)):
            block(label2,a+jamb,b-jamb,z0,z1,.039)
        for a0,b0 in ((a,mid),(mid,b)):
            for fraction in (.25,.75):
                u=a0+(b0-a0)*fraction
                # One small ring above each tall, round-ended loop.
                stroke([(u+.073*math.cos(k*math.tau/16)/run,
                         1.501+.073*math.sin(k*math.tau/16)) for k in range(16)])
                arc=[(u+.093*math.cos(k*math.pi/8)/run,
                      1.279+.093*math.sin(k*math.pi/8)) for k in range(9)]
                arc += [(u+.093*math.cos(math.pi+k*math.pi/8)/run,
                         .252+.093*math.sin(math.pi+k*math.pi/8)) for k in range(9)]
                stroke(arc)
            u=(a0+b0)/2
            block(label2,u-.009/run,u+.009/run,.149,1.354,.017)
    for key in (label,label2,wire):
        s.part_properties[key] = {"photo_reference_id":"survey-40",
                                  "measurement_status":"photo_estimate"}


def boundary(s,grade):
    # A low dark block wall separates the court from two existing houses. The
    # gate is the break visible in 40, not a path into the neighbouring lot.
    for start,end in ((147.5,151.5),(155.8,182.4)):
        for i in range(math.ceil(end-start)):
            ya=start+i;yb=min(end,ya+1)
            xa=-132.5+(ya-148)*.171;xb=-132.5+(yb-148)*.171
            za,zb=grade(xa,ya),grade(xb,yb)
            s.face("주택 경계 블록담",[(xa,ya,za),(xb,yb,zb),(xb,yb,zb+1.76),(xa,ya,za+1.76)],
                   "fore_wall",uv=[(ya/.67,0),(yb/.67,0),(yb/.67,1.76/.4),(ya/.67,1.76/.4)])
            s.rod("담장 덮개",(xa,ya,za+1.76),(xb,yb,zb+1.76),.084,"base",sides=5)
    for y in (151.50,155.80):
        x=-132.5+(y-148)*.171; z=grade(x,y)
        s.box("옆문 돌기둥",x,y,z,.42,.42,1.91,"concrete")
    courtyard_gate(s,grade)
    # Only roofs and the narrow upper walls visible above the filmed boundary.
    for x,y,w,d,eave,roof,tint in [(-122.8,152.9,7.6,10.1,23.50,"fore_roof","chalk"),
                                   (-122.1,166.0,7.3,9.4,23.84,"base","chalk")]:
        s.box("담장 너머 주택의 윗벽",x,y,eave-1.24,w-.42,d-.44,1.24,tint,"distant_scenery")
        for sign in (-1,1):
            s.face("담장 너머 주택 지붕",[(x+sign*w/2,y-d/2,eave),(x+sign*w/2,y+d/2,eave),
               (x,y+d/2-.85,eave+2.15),(x,y-d/2+.85,eave+2.15)],roof,"distant_scenery",
               uv=[(0,0),(d,0),(d-.85,3),(.85,3)])
            s.face("담장 너머 지붕 끝면",[(x-w/2,y+sign*d/2,eave),(x+w/2,y+sign*d/2,eave),
                   (x,y+sign*(d/2-.85),eave+2.15)],roof,"distant_scenery",uv=[(0,0),(w,0),(w/2,2.4)])


def hedge(s,grade):
    rng=random.Random(43)
    # The hedge is behind the benches. The end branches still carry a few
    # pale leaves while most of the thin wood is exposed in 40, 42 and 43.
    for y in (149.1,150.2,156.4,157.4,158.4,160.1,161.4,162.5,164.1,165.2,167.1,168.4,170.1,172.5,174.4,176.3):
        x=-133.25+(y-148)*.171;z=grade(x,y)
        for k in range(12):
            angle=rng.uniform(0,math.tau);width=rng.uniform(.14,.48);height=rng.uniform(.46,1.27)
            a=(x+rng.uniform(-.2,.2),y+rng.uniform(-.23,.23),z);b=(a[0]+math.cos(angle)*width,a[1]+math.sin(angle)*width,z+height)
            s.rod("경계 화단 관목가지",a,b,.009,"fore_twig",sides=4)
            for j in range(4):
                at=Vector(a).lerp(Vector(b),.58+j*.12)
                attached_leaf(s,"낙엽기 관목 잎",at,angle+j*2.4,rng.uniform(.045,.075),
                              rng.choice(("fore_hedge","fore_hedge","fore_gold")))


def leaf_bags(s,grade):
    for x,y,color in [(-137.35,163.73,"fore_redbag"),(-137.76,164.0,"fore_redbag"),
                       (-136.94,164.05,"fore_redbag"),(-137.26,160.4,"yellow")]:
        rings=[(.17,.02),(.32,.15),(.30,.41),(.18,.66),(.085,.69)]
        base=grade(x,y)+.032
        for j,((a,za),(b,zb)) in enumerate(zip(rings,rings[1:])):
            for k in range(8):
                def point(i,r,z,row):
                    phi=i*math.tau/8;rr=r*(1+.10*math.cos(phi*3+row*.6))
                    return (x+rr*math.cos(phi)+row*.014,y+.83*rr*math.sin(phi),base+z+.018*math.sin(phi+row*.5))
                s.face("낙엽을 담아 놓은 자루",[point(k,a,za,j),point(k+1,a,za,j),point(k+1,b,zb,j+1),point(k,b,zb,j+1)],color)


def refresh_trees(roots):
    """Rebuild only the registered November foreground vegetation on a saved master."""
    root=roots["H7"]
    if root.get("forecourt_tree_revision")==3:
        return
    title="7호관 촬영 앞마당"
    labels={title+" · "+key for key in ("앞마당 낙엽수 줄기와 잔가지","가지 끝에 남은 가을잎",
                                      "경계 화단 관목가지","낙엽기 관목 잎")}
    for obj in list(root.children_recursive):
        if obj.get("photo_survey") and obj.get("부위") in labels:
            mesh=obj.data
            bpy.data.objects.remove(obj,do_unlink=True)
            if not mesh.users:
                bpy.data.meshes.remove(mesh)
    s=Space(roots,"H7",title,(0,0,0))
    grade=ground_sampler(roots)
    for x,y,scale,seed,leaves in [(-145.42,154.9,1.16,42,True),(-137.35,164.25,1.18,43,False),
                                   (-136.09,171.2,1.03,44,False),(-135.53,176.6,.89,40,False)]:
        tree(s,grade,x,y,scale,seed,leaves)
    hedge(s,grade)
    s.finish()
    root["forecourt_tree_revision"]=3


def apply(roots):
    # Replace only the provisional row of benches, paint rectangles and rail
    # previously placed directly across the camera station and approach.
    for o in list(roots["H7"].children_recursive):
        if o.get("photo_survey") and o.get("부위","").startswith(PREFIX):
            mesh=o.data;bpy.data.objects.remove(o,do_unlink=True)
            if mesh.users==0:bpy.data.meshes.remove(mesh)
    bpy.context.view_layer.update()
    surfaces();grade=ground_sampler(roots)
    s=Space(roots,"H7","7호관 촬영 앞마당",(0,0,0))
    pavement(s,grade)
    refresh_trees(roots)
    for x,y in [(-134.95,160.95),(-132.36,176.0),(-145.72,150.68)]:lamp(s,grade,x,y)
    boundary(s,grade)
    leaf_bags(s,grade)
    rng=random.Random(44)
    for _ in range(330):
        x=rng.uniform(-146.0,-134.45);y=rng.uniform(152,173)
        if y>160.5 and x>-143.32:continue
        z=grade(x,y)+.063;w=rng.uniform(.018,.057)
        s.face("앞마당 낙엽",[(x-w,y,z),(x,y+w*.6,z+.004),(x+w,y,z+.008),(x,y-w*.57,z)],"fore_leaflitter")
    s.finish()
    forecourt_benches(roots,grade)
    from survey_h7_planter import apply as add_raised_bed
    add_raised_bed(roots)

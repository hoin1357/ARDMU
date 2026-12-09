"""The raised planting bed and low stainless rails beside the Hall 7 ramp, photo 41."""
from math import atan2, cos, hypot, pi, sin
import bpy
from survey_geometry import Space, image_node, material
from survey_forecourt_repairs import ASSETS

TITLE = "41번 7호관 경사로 옆 돌화단"
BED = [(-147.45,150.48),(-146.91,150.51),(-146.62,150.61),(-146.40,150.84),
       (-146.28,151.18),(-146.16,152.07),(-145.99,153.16),(-145.79,154.18),
       (-145.70,155.08),(-145.78,155.31),(-146.01,155.42),(-147.48,155.42)]
CAP = 22.28


def squat_pine(s,x,y,z,offset):
    """Short pine with the layered, pruned outline visible behind the stone lip."""
    from facade_7 import Front
    from shapely.geometry import LineString, Polygon
    front=Front(None)
    nx,ny=front.normal
    def depth(px,py):
        return (px-front.origin[0])*nx+(py-front.origin[1])*ny
    # The first filmed stem is in a narrow bed between the railing and the
    # outer face of the window trim. Its bark must remain inside that soil.
    shift=max(0.,.405-depth(x,y))
    x+=shift*nx
    y+=shift*ny
    bed=Polygon(BED).buffer(-.10)
    s.rod("화단 소나무 줄기",(x,y,z),(x+.07,y,z+1.66),.059,"fore_bark")
    for i,(radius,at) in enumerate(((.60,.62),(.51,1.10),(.39,1.53),(.29,1.83))):
        phi=i*2.37+offset
        a=x+.075+.05*cos(phi); b=y+.21*sin(phi); top=z+at
        s.rod("화단 소나무 굵은 가지",(x+.023,y,top-.40),(a,b,top),.032,"fore_bark",sides=6)
        # Limit each lobe to the filmed planter and registered facade. The
        # greater spread stays along the bed. Close the top and bottom too.
        rays=[]
        for k in range(12):
            t=k*2*pi/12
            dx,dy=cos(t),sin(t)
            ray=LineString([(a,b),(a+2*dx,b+2*dy)])
            available=bed.intersection(ray).length
            inward=dx*nx+dy*ny
            if inward < 0:
                available=min(available,(depth(a,b)-.36)/-inward)
            rays.append(min(max(0.,available)*.98,radius*(.81+.19*abs(dy))
                            *(1+.09*sin(3*t+phi)+.046*sin(5*t))))
        rings=[(.025,-.113),(.83,-.094),(1.,.0),(.76,.115),(.025,.182)]
        def p(k,r,h):
            t=k*2*pi/12
            return a+r*rays[k]*cos(t),b+r*rays[k]*sin(t),top+h+r*.027*sin(4*t+phi)
        for r,h in (rings[0],rings[-1]):
            for k in range(12):
                end=[p(k,r,h),p((k+1)%12,r,h)]
                s.face("전정한 솔잎층",[(a,b,top+h),*(end if h>0 else reversed(end))],"h7_pine_41")
        for (ra,ha),(rb,hb) in zip(rings,rings[1:]):
            for k in range(12):
                other=(k+1)%12
                s.face("전정한 솔잎층",[p(k,ra,ha),p(other,ra,ha),p(other,rb,hb),p(k,rb,hb)],"h7_pine_41")


def refresh_pines(roots):
    root=roots["H7"]
    if root.get("planter_pine_revision")==2:
        return
    keys={TITLE+" · "+k for k in ("전정한 솔잎층","화단 소나무 줄기","화단 소나무 굵은 가지")}
    for ob in list(root.children_recursive):
        if ob.get("photo_survey") and ob.get("부위") in keys:
            mesh=ob.data
            bpy.data.objects.remove(ob,do_unlink=True)
            if not mesh.users:
                bpy.data.meshes.remove(mesh)
    s=Space(roots,"H7",TITLE,(0,0,0))
    for x,y,seed in [(-146.98,151.37,1.),(-146.87,153.0,1.6),(-146.66,154.71,3.)]:
        squat_pine(s,x,y,CAP-.02,seed)
    s.finish()
    root["planter_pine_revision"]=2


def apply(roots):
    title=TITLE
    root=roots["H7"]
    if any(obj.get("photo_survey") and obj.get("부위","").startswith(title+" · ") for obj in root.children_recursive):
        return
    stone=material("h7_planter_41");bs=stone.node_tree.nodes.get("Principled BSDF")
    if not bs.inputs["Base Color"].is_linked:
        tex=image_node(stone,ASSETS/"planter-courses.jpg")
        stone.node_tree.links.new(tex.outputs["Color"],bs.inputs["Base Color"])
    bs.inputs["Roughness"].default_value=.88
    pine=material("h7_pine_41").node_tree.nodes.get("Principled BSDF")
    pine.inputs["Base Color"].default_value=(.045,.075,.027,1)
    pine.inputs["Roughness"].default_value=.89
    s=Space(roots,"H7",title,(0,0,0))
    # The rounded corner belongs to the south end of the bed. The stair
    # approach at (-146.1,149.9) and the apron to its east remain open.
    points=BED
    cap=CAP
    distance=0
    for a,b in zip(points,points[1:]+points[:1]):
        dx,dy=b[0]-a[0],b[1]-a[1];length=hypot(dx,dy)
        s.face("거친 화강석 석축 줄눈",[(*a,20.88),(*b,20.88),(*b,cap),(*a,cap)],
               "h7_planter_41","walk_fixture",uv=[(distance/.97,0),((distance+length)/.97,0),
               ((distance+length)/.97,1.40/.485),(distance/.97,1.40/.485)])
        theta=atan2(dy,dx);nx,ny=-sin(theta)*.105,cos(theta)*.105
        s.face("석축 덮개돌",[(*a,cap+.009),(*b,cap+.009),(b[0]+nx,b[1]+ny,cap+.009),
                              (a[0]+nx,a[1]+ny,cap+.009)],"darkstone")
        distance+=length
    s.face("석축 화단의 흙",[(*p,cap-.009) for p in points],"earth",
           uv=[(x,y) for x,y in points])
    # Photographed pipe rails follow only the exposed curved and long sides.
    rail=[(x-.065,y+.034) for x,y in points[:11]]
    for x,y in (rail[i] for i in (0,2,4,5,6,7,8,10)):
        s.rod("화단 난간 세로 기둥",(x,y,cap),(x,y,cap+.648),.023,"metal")
    for dz,r in ((.16,.014),(.38,.016),(.643,.025)):
        for a,b in zip(rail,rail[1:]):
            s.rod("화단의 세 줄 손스침",(*a,cap+dz),(*b,cap+dz),r,"metal")
    s.finish()
    refresh_pines(roots)

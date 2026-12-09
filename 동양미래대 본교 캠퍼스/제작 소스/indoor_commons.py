"""Video-inspired public interior vignettes for the campus walk.

Local coordinates are Blender XYZ in a 12 x 10 stage. Furniture and walls describe
the photographed finishes and silhouettes; each vignette is composed independently.
build_floor(key) creates ordinary material-batched Blender meshes. floor_meshes(key)
is the matching dependency-free data entry point for model baking and verification.
"""
import math
import random
from collections import defaultdict

HEIGHT = 3.65
# sRGB swatch, roughness, metallic, luminaire emission strength.
SWATCHES = {
    'plaster': ('e7e6dc', .79, 0, 0), 'cream': ('f7efe1', .68, 0, 0),
    'charcoal': ('343b3d', .65, 0, 0), 'carbon': ('222628', .72, .08, 0),
    'steel': ('989e9b', .33, .64, 0), 'satin': ('b8bcba', .25, .55, 0),
    'darktile': ('78736f', .27, .06, 0), 'terrazzo': ('8c847b', .58, 0, 0),
    'joint': ('99988f', .72, 0, 0), 'paleTile': ('dddcd1', .32, 0, 0),
    'speck': ('aaa59c', .69, 0, 0), 'cocoa': ('736d65', .72, 0, 0),
    'oak': ('bc9871', .61, 0, 0), 'oakLight': ('d1b48e', .62, 0, 0),
    'oakShade': ('ac8964', .62, 0, 0), 'birch': ('dfc59c', .62, 0, 0),
    'plankA': ('bb9e7e', .68, 0, 0), 'plankB': ('c2a686', .70, 0, 0),
    'plankC': ('b49979', .70, 0, 0), 'greyWall': ('8e8a8c', .83, 0, 0),
    'blackSeat': ('303839', .75, 0, 0), 'whiteSeat': ('f5f0e3', .71, 0, 0),
    'mint': ('b6c9ac', .74, 0, 0), 'sage': ('799476', .76, 0, 0),
    'moss': ('46664e', .78, 0, 0), 'red': ('af3450', .82, 0, 0),
    'blue': ('6989a7', .8, 0, 0), 'yellow': ('d9be62', .81, 0, 0),
    'lemon': ('e4c856', .61, 0, 0), 'orange': ('c87854', .83, 0, 0),
    'wool': ('82767a', .88, 0, 0), 'purple': ('75516e', .86, 0, 0),
    'teal': ('8cc5be', .55, .05, 0), 'violet': ('b2a0bb', .55, .05, 0),
    'pane': ('a9bfc3', .25, .18, 0), 'night': ('384653', .26, .22, 0),
    'nightSky': ('495764', .33, .12, 0), 'sky': ('bdd2d6', .35, .1, 0),
    'lamp': ('fff7dd', .38, 0, 1.5), 'screen': ('67a6cc', .32, .1, .28),
    'plinth': ('818da4', .35, .16, 0), 'displayBlue': ('73b5eb', .28, .08, .42),
    'paper': ('f5ede2', .88, 0, 0), 'graphite': ('696c67', .72, 0, 0),
    'brick': ('c2b9aa', .78, 0, 0), 'posterPink': ('cb7297', .65, 0, 0),
    'posterLime': ('bad575', .65, 0, 0), 'posterAqua': ('74bcba', .64, 0, 0),
    'leaf': ('58825f', .76, 0, 0), 'leafLight': ('819961', .75, 0, 0),
    'soil': ('655549', .86, 0, 0),
}


class Geometry:
    def __init__(self):
        self.chunks = defaultdict(lambda: [[], []])
        self.part = 'Shell'

    def add(self, verts, faces, material):
        vs, fs = self.chunks[self.part, material]
        n = len(vs)
        vs.extend(verts)
        fs.extend(tuple(n+i for i in face) for face in faces)

    def box(self, x, y, z, w, d, h, mat, angle=0):
        # Base z, centered footprint; rotation around Z is in radians.
        co, si = math.cos(angle), math.sin(angle)
        points = [(x+u*co-v*si,y+u*si+v*co) for u,v in
                  ((-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2))]
        self.prism(points,z,h,mat)

    def prism(self, pts, z, height, mat):
        count = len(pts)
        vs = [(x,y,z) for x,y in pts]+[(x,y,z+height) for x,y in pts]
        faces = [tuple(reversed(range(count))),tuple(range(count,count*2))]
        faces += [(i,(i+1)%count,(i+1)%count+count,i+count) for i in range(count)]
        self.add(vs,faces,mat)

    def cushion(self,x,y,z,w,d,h,mat,r=.09,angle=0):
        # A ring at the top inset gives the soft edge visible on upholstered seats.
        co,si=math.cos(angle),math.sin(angle)
        r=min(r,w/3,d/3)
        bevel=min(.025,r*.3,h*.18)
        rings=[]
        for zz,inset in ((z,bevel),(z+bevel,0),(z+h-bevel,0),(z+h,bevel)):
            points=[]
            rr=r-inset
            for cx,cy,start in ((w/2-r,-d/2+r,-90),(w/2-r,d/2-r,0),
                                (-w/2+r,d/2-r,90),(-w/2+r,-d/2+r,180)):
                for j in range(5):
                    a=math.radians(start+90*j/4)
                    xx,yy=cx+rr*math.cos(a),cy+rr*math.sin(a)
                    points.append((x+co*xx-si*yy,y+si*xx+co*yy,zz))
            rings.append(points)
        n=len(rings[0])
        faces=[tuple(reversed(range(n))),tuple(range(3*n,4*n))]
        for row in range(3):
            for i in range(n):
                j=(i+1)%n
                faces.append((row*n+i,row*n+j,(row+1)*n+j,(row+1)*n+i))
        self.add(sum(rings,[]),faces,mat)

    def rod(self,a,b,r,mat,sides=10,top_radius=None):
        vec=tuple(v-u for u,v in zip(a,b))
        length=math.sqrt(sum(v*v for v in vec))
        t=tuple(v/length for v in vec)
        reference=(0,1,0) if abs(t[2])>.9 else (0,0,1)
        def cross(p,q):
            return (p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0])
        u=cross(reference,t)
        norm=math.sqrt(sum(i*i for i in u))
        u=tuple(i/norm for i in u)
        v=cross(t,u)
        verts=[]
        for pos,rad in ((a,r),(b,r if top_radius is None else top_radius)):
            for i in range(sides):
                theta=2*math.pi*i/sides
                verts.append(tuple(pos[k]+rad*(math.cos(theta)*u[k]+math.sin(theta)*v[k])
                                   for k in range(3)))
        faces=[tuple(reversed(range(sides))),tuple(range(sides,sides*2))]
        for i in range(sides):
            j=(i+1)%sides
            faces.append((i,j,sides+j,sides+i))
        self.add(verts,faces,mat)

    def circle(self,x,y,z,r,h,mat,sides=24):
        self.rod((x,y,z),(x,y,z+h),r,mat,sides)


def shell(g, floor, ceiling='plaster', wood=False):
    g.part='Room finishes'
    g.box(0,0,-.14,12,10,.14,floor)
    g.box(0,4.98,0,12,.12,HEIGHT,'plaster')
    g.box(0,-5.02,0,12,.12,HEIGHT,'plaster')
    for x in (-5.98,5.98):
        g.box(x,0,0,.12,10,HEIGHT,'plaster')
        g.box(x- math.copysign(.07,x),0,0,.04,10,.095,'joint')
    g.box(0,0,HEIGHT,12,10,.11,ceiling)
    if wood:
        boards(g,-5.87,5.87,-4.91,4.90)
    else:
        for i in range(-5,6):
            g.box(i,0,.001,.009,9.89,.002,'joint')
        for j in range(-4,5):
            g.box(0,j,.001,11.9,.009,.002,'joint')


def boards(g,x0,x1,y0,y1):
    r=random.Random(27)
    stripe=.27
    row=0
    while x0+row*stripe<x1:
        start=x0+row*stripe
        width=min(stripe,x1-start)
        y=y0
        length=(.63,1.47,2.15)[row%3]
        while y<y1-.005:
            end=min(y1,y+length)
            tone=r.choices(('plankA','plankB','plankC'),(12,5,2))[0]
            g.box(start+width/2,(end+y)/2,.002,width-.008,end-y-.009,.008,tone)
            y=end
            length=2.15
        row+=1


def daylight_bay(g, start, end, night=False):
    y=4.88
    for i in range(5):
        width=(end-start)/5
        x=start+(i+.5)*width
        g.box(x,y,.52,width-.025,.065,2.68,'night' if night else 'pane')
        g.box(x,y-.038,1.92,width-.035,.018,1.24,'nightSky' if night else 'sky')
        g.box(x-width/2,y-.064,.49,.042,.065,2.76,'satin')
    g.box((start+end)/2,y-.06,1.87,end-start,.074,.047,'satin')
    g.box((start+end)/2,y-.06,.49,end-start,.13,.06,'satin')
    g.box((start+end)/2,y-.07,3.18,end-start,.13,.07,'satin')


def strip_lighting(g, axis='x'):
    for v in (-3.2,-.8,1.6,3.95):
        if axis=='x':
            g.box(0,v,HEIGHT-.085,4.8,.14,.06,'satin')
            g.box(0,v,HEIGHT-.094,4.66,.088,.015,'lamp')
        else:
            g.box(v,0,HEIGHT-.085,.13,7,.06,'satin')
            g.box(v,0,HEIGHT-.094,.08,6.9,.015,'lamp')


def chair(g,x,y,angle=0,seat='blackSeat',leg='carbon'):
    co,si=math.cos(angle),math.sin(angle)
    def at(u,v,z):
        return x+co*u-si*v,y+si*u+co*v,z
    for u in (-.165,.165):
        for v in (-.15,.15):
            g.rod(at(u*1.14,v*1.17,.025),at(u,v,.445),.014,leg,8,.021)
        g.rod(at(u,.145,.42),at(u,.235,.73),.015,leg,8)
    g.cushion(x,y,.425,.46,.46,.055,seat,.08,angle)
    bx,by,_=at(0,.215,0)
    g.cushion(bx,by,.57,.44,.077,.28,seat,.032,angle)


def table(g,x,y,w,d,top='birch',leg='steel'):
    g.cushion(x,y,.72,w,d,.05,top,.048)
    for dx in (-w/2+.10,w/2-.10):
        for dy in (-d/2+.115,d/2-.115):
            g.box(x+dx,y+dy,.023,.047,.047,.69,leg)
        g.box(x+dx,y,.022,.047,d-.185,.036,leg)


def coffee(g,x,y,r=.33):
    g.circle(x,y,.53,r,.046,'whiteSeat')
    for a in (0,2*math.pi/3,4*math.pi/3):
        co,si=math.cos(a),math.sin(a)
        g.rod((x+r*.80*co,y+r*.80*si,.02),(x+r*.43*co,y+r*.43*si,.54),.017,'satin',8)


def plinth_seat(g,x,y,w,d,material):
    g.cushion(x,y,.035,w-.10,d-.10,.08,'carbon',.04)
    g.cushion(x,y,.08,w,d,.33,'oak',.05)
    g.cushion(x,y,.405,w+.025,d+.025,.092,material,.068)


def plant(g,x,y,z=0,scale=1):
    def pt(v):return (x+v[0]*scale,y+v[1]*scale,z+v[2]*scale)
    g.rod(pt((0,0,.006)),pt((0,0,.39)),.125*scale,'cream',14,.18*scale)
    g.circle(x,y,z+.39*scale,.155*scale,.012*scale,'soil',14)
    for i in range(19):
        a=i*2.4
        reach=.15+.11*(i%4)
        rise=.51+.12*(i%6)
        sx,sy=math.cos(a),math.sin(a)
        tip=pt((sx*reach,sy*reach,rise))
        mid=(sx*reach*.43,sy*reach*.43,rise+.075)
        root=pt((0,0,.38))
        g.rod(root,pt(mid),.008*scale,'moss',5)
        wide=.036+.011*(i%3)
        points=[root,pt((mid[0]-sy*wide,mid[1]+sx*wide,mid[2])),tip,
                pt((mid[0]+sy*wide,mid[1]-sx*wide,mid[2]))]
        g.add(points,[(0,1,2),(0,2,3),(2,1,0),(3,2,0)],'leafLight' if i%3==0 else 'leaf')


def lounge_hq(g):
    shell(g,'darktile','carbon')
    g.part='Welcome Lounge'
    g.box(-1.6,4.87,.08,8.35,.11,3.48,'carbon')
    # Basketweave blockwork seen behind the shared tables.
    for j in range(17):
        for i in range(27):
            x=-5.60+i*.295+(j%2)*.15
            g.box(x,4.79,.14+j*.195,.265,.11,.117,'brick')
    for x,tones in ((-3.4,('posterAqua','posterPink','posterLime')),(-.65,('posterLime','posterAqua','posterPink'))):
        g.box(x,4.66,1.35,1.87,.12,1.16,'carbon')
        g.box(x,4.59,1.39,1.79,.028,1.08,tones[0])
        for j in range(5):
            xx=x-.79+j*.32
            pts=[(xx,4.565,1.43),(xx+.62,4.565,2.41),(xx+.33,4.565,1.43)]
            g.add(pts,[(0,1,2),(2,1,0)],tones[1+j%2])
    table(g,-1.45,1.33,1.22,4.05,'graphite','satin')
    for y in (-.18,.72,1.63,2.50):
        chair(g,-2.32,y,math.pi/2)
        chair(g,-.58,y,-math.pi/2)
    table(g,-4.32,.2,.95,1.6,'graphite','carbon')
    chair(g,-3.53,.40,-math.pi/2)
    chair(g,-5.1,-.12,math.pi/2)
    plant(g,-4.92,3.78,scale=1.34)
    g.part='Gallery display'
    g.box(5.78,1.45,.02,.12,5.40,3.50,'pane')
    g.cushion(4.95,1.08,.08,.9,1.51,.82,'plinth',.08)
    g.box(4.95,.315,.14,.77,.018,.66,'displayBlue')
    g.box(4.95,1.08,.92,.88,1.48,.026,'satin')
    g.cushion(5.26,3.32,.08,.80,2.02,.45,'cream',.14)
    g.part='Track lighting'
    for x in (-3.4,1.2,4.2):
        g.box(x,0,HEIGHT-.19,.065,7.7,.07,'charcoal')
        for y in (-3,-1.1,.8,2.7):
            g.circle(x,y,HEIGHT-.34,.082,.14,'charcoal',12)
            g.circle(x,y,HEIGHT-.346,.063,.011,'lamp',12)


def hq_upper(g):
    shell(g,'darktile','charcoal')
    g.part='Window lounge'
    daylight_bay(g,-5.77,5.77,night=True)
    for x in (-4.8,0,4.8):
        g.circle(x,4.6,.025,.205,3.58,'cream',20)
    for x in (-3.6,-1.8,0,1.8,3.6):
        g.cushion(x,4.16,.06,1.79,.71,.44,'red',.08)
        g.cushion(x,4.47,.43,1.79,.14,.22,'red',.055)
    for i,tone in enumerate(('blue','yellow','blue','yellow','wool','cream')):
        x=-3.8+i*1.1
        g.circle(x,2.80+(i%2)*.11,.045,.275,.402,tone,28)
        g.circle(x,2.80+(i%2)*.11,.437,.268,.033,tone,28)
    for x in (-2.60,.28,3.50):coffee(g,x,3.32)
    for x,y,angle in ((2.1,.40,.45),(3.55,.56,-.6),(4.45,1.49,-1.2),(2.9,1.62,.32)):
        chair(g,x,y,angle,'mint','oak')
    coffee(g,3.22,1.06)
    g.part='Yellow study nook'
    g.box(-5.75,-.48,.06,.13,3.7,2.54,'lemon')
    g.box(-4.93,-.48,2.5,1.72,3.7,.15,'lemon')
    table(g,-4.77,-.52,.86,2.02,'oak','satin')
    for y in (-1.18,-.48,.22):
        chair(g,-4.04,y,-math.pi/2,'whiteSeat','steel')
    plant(g,-5.12,1.38,scale=1.05)
    g.part='Disc pendants'
    for x,y,r in ((-3.4,1.7,.60),(-1.35,-.25,.49),(.60,2.45,.62),(3.28,.40,.49),(4.15,3.38,.35)):
        g.circle(x,y,3.43,r,.11,'steel',28)
        g.circle(x,y,3.415,r*.96,.018,'lamp',28)


def hall3(g):
    shell(g,'paleTile','plaster')
    g.part='Limestone lobby banding'
    for y in (-2.85,-.95):
        g.box(0,y,.006,11.7,.118,.007,'charcoal')
    daylight_bay(g,-4.28,4.28)
    g.part='Lobby stair study'
    for j in range(7):
        y=1.35+j*.36
        g.box(0,y,0,4.25,.36,(j+1)*.142,'charcoal')
        g.box(0,y-.165,(j+1)*.142,4.25,.035,.009,'graphite')
    g.box(0,4.15,0,4.25,1.03,.994,'charcoal')
    for x in (-2.24,2.24):
        a=(x,1.15,.88);b=(x,3.70,1.875)
        g.rod(a,b,.032,'satin',12)
        for j in (0,3,6):
            y=1.35+j*.36
            g.rod((x,y,j*.142),(x,y,.92+j*.142),.023,'satin',8)
    g.part='Oak leaflet trolley'
    x,y=-3.40,.72
    for dx in (-.38,.38):
        for dy in (-.18,.18):
            g.circle(x+dx,y+dy,.035,.056,.06,'carbon',10)
    for dx in (-.44,.44):
        g.cushion(x+dx,y,.12,.052,.56,1.02,'oak',.02)
    g.box(x,y+.24,.13,.89,.052,1.0,'oakLight')
    colors=('paper','posterAqua','whiteSeat','lemon','posterPink')
    for j in range(3):
        z=.22+j*.28;yy=y-.21+j*.115
        g.box(x,yy,z,.87,.24,.04,'oak')
        g.box(x,yy-.105,z+.03,.86,.035,.10,'oakLight')
        for i in range(4):
            g.box(x-.30+.20*i,yy-.05+i*.009,z+.07,.15,.021,.17+(i%2)*.025,colors[(i+j)%len(colors)])
    g.part='Freestanding placard'
    g.box(3.22,.85,.02,.62,.37,.055,'carbon')
    g.box(3.22,.85,.07,.52,.085,1.70,'charcoal')
    g.box(3.22,.80,1.52,.35,.012,.065,'paper')
    for j in range(11):
        g.box(3.15+(j%2)*.02,.801,.35+j*.086,.21+(j%3)*.04,.011,.016,'joint')
    strip_lighting(g)


def glass_booth(g,x,number):
    # The pale tinted back is a solid diffuse surface; the front remains visually open.
    g.box(x,4.67,.03,1.56,.10,2.44,'mint' if number%2 else 'birch')
    for dx in (-.77,.77):
        g.box(x+dx,4.14,.035,.08,1.12,2.47,'cream')
        g.box(x+dx,3.55,.035,.055,.069,2.47,'charcoal')
    g.box(x,3.56,2.46,1.59,.105,.08,'charcoal')
    g.box(x,3.56,.035,1.59,.075,.04,'charcoal')
    g.box(x-.05,3.56,.06,.031,.052,2.40,'graphite')
    g.box(x+.28,3.54,.91,.025,.04,.27,'charcoal')
    plinth_seat(g,x+.18,4.14,.73,.52,'moss')
    # Small neutral study-bay number; seven-segment geometry reads at walk distance.
    digits=('abcdef','bc','abdeg','abcdg','bcfg')
    for k,digit in enumerate((0,number)):
        xx=x-.70+k*.125;z=2.56
        parts={'a':(.033,.116,.066,.012),'b':(.069,.087,.011,.050),
               'c':(.069,.030,.011,.050),'d':(.033,.001,.066,.012),
               'e':(-.002,.030,.011,.050),'f':(-.002,.087,.011,.050),
               'g':(.033,.058,.066,.012)}
        for seg in digits[digit]:
            dx,dz,w,h=parts[seg]
            g.box(xx+dx*1.43,3.524,z+dz*1.43,w*1.43,.016,h*1.43,'charcoal')


def locker_bank(g,x,y,count,tone):
    for i in range(count):
        yy=y+i*.48
        g.box(x,yy,.08,.43,.467,1.78,tone)
        front=x+(.226 if x<0 else -.226)
        for z in (.19,.74,1.29):
            g.box(front,yy,z,.013,.436,.54,tone)
            g.box(front+(.009 if x<0 else -.009),yy-.138,z+.30,.019,.021,.075,'steel')
            g.box(front+(.010 if x<0 else -.010),yy+.066,z+.38,.019,.086,.035,'cream')


def wall_wordmark(g):
    # Stroke lettering lives on the face of the bench wall, in the three lines
    # visible in v05 47.3 s. A full face of the panel provides contrast.
    angle=math.radians(-65)
    ux,uy=math.cos(angle),math.sin(angle)
    nx,ny=uy,-ux
    def on_wall(u,z,depth=.11):
        return (5.12+ux*u+nx*depth,2.20+uy*u+ny*depth,z)
    g.box(5.12,2.20,.02,2.78,.18,3.51,'greyWall',angle)
    outlines={
        'D': [[(0,0),(0,1),(.36,.96),(.62,.72),(.58,.34),(.37,.09),(0,0)]],
        'O': [[(.08,.20),(.02,.54),(.16,.85),(.43,.96),(.64,.76),(.64,.42),(.45,.11),(.17,.04),(.08,.20)]],
        'N': [[(.01,.02),(.03,.96),(.57,.12),(.59,1)]],
        'G': [[(.62,.86),(.44,1),(.18,.83),(.03,.55),(.08,.22),(.32,.05),(.61,.16),(.63,.49),(.38,.47)]],
        'Y': [[(0,.97),(.27,.55),(.61,1)],[(.27,.55),(.24,.02)]],
        'A': [[(0,0),(.37,1),(.67,.08)],[(.16,.38),(.55,.42)]],
        'M': [[(0,0),(.07,1),(.33,.57),(.64,.99),(.64,.02)]],
        'I': [[(.05,.07),(.57,.09)],[(.30,.07),(.34,.98)],[(.13,.97),(.56,1)]],
        'R': [[(.02,.04),(.02,.98),(.39,.99),(.57,.82),(.54,.62),(.32,.50),(.05,.49)],[(.30,.52),(.62,.05)]],
        'E': [[(.03,.83),(.62,.97)],[(.05,.49),(.61,.64)],[(.06,.15),(.61,.30)]],
    }
    for word,z,height in (('DONG',2.25,.39),('YANG',1.88,.34),('MIRAE',1.48,.39)):
        advance=height*.80
        left=-((len(word)-1)*advance+.65*height)/2
        for i,char in enumerate(word):
            for stroke in outlines[char]:
                points=[on_wall(left+i*advance+(u+.09*v)*height,z+v*height) for u,v in stroke]
                for start,end in zip(points,points[1:]):
                    g.rod(start,end,.021,'carbon',7)
    g.part='Bench below wall lettering'
    x,y,_=on_wall(0,0,.55)
    g.cushion(x,y,.04,1.91,.60,.38,'oak',.045,angle)
    g.cushion(x,y,.416,1.94,.63,.105,'wool',.060,angle)


def hall4(g):
    shell(g,'terrazzo')
    g.part='Study lounge'
    boards(g,-3.72,5.75,-.91,4.89)
    g.box(.88,4.235,2.52,7.90,1.37,.94,'plaster')
    for i in range(4):
        glass_booth(g,-1.96+i*1.82,i+1)
    plinth_seat(g,-.62,1.46,1.26,1.06,'orange')
    plinth_seat(g,-.62,.39,1.26,1.06,'yellow')
    plinth_seat(g,.68,.92,1.31,2.14,'wool')
    g.part='Lounge wall lettering'
    wall_wordmark(g)
    g.part='Pastel lockers'
    locker_bank(g,-5.55,-3.30,8,'violet')
    locker_bank(g,5.55,-3.06,5,'teal')
    g.part='Lobby ceiling'
    for x in (-4.1,-1.4,1.4,4.1):
        for y in (-2.64,.05,2.55):
            g.circle(x,y,HEIGHT-.044,.119,.04,'satin',16)
            g.circle(x,y,HEIGHT-.05,.091,.014,'lamp',16)


def club_floor(g):
    shell(g,'terrazzo')
    g.part='Mineral aggregate'
    rng=random.Random(88)
    for _ in range(780):
        x=rng.uniform(-5.88,5.88);y=rng.uniform(-4.90,4.90)
        width=rng.uniform(.003,.014)
        g.add([(x-width,y-width,.005),(x+width,y-width*.50,.005),(x+width*.20,y+width,.005)],
              [(0,1,2)],'speck' if rng.random()<.7 else 'cocoa')
    g.part='Mint glazing'
    for j in range(6):
        y=-3.9+j*1.55
        g.box(5.79,y,0,.12,.11,3.35,'mint')
        g.box(5.854,y+.72,.06,.058,1.38,3.17,'pane')
        g.box(5.80,y+.72,.09,.055,1.32,.78,'mint')
        g.box(5.80,y+.72,2.05,.04,1.33,.037,'satin')
        g.box(5.80,y+.72,3.13,.09,1.42,.10,'mint')
    g.part='Soft end light'
    daylight_bay(g,-2.40,2.40)
    strip_lighting(g)


def hc6(g):
    shell(g,'terrazzo')
    boards(g,-5.88,5.88,-1.75,4.88)
    g.part='Window blinds'
    daylight_bay(g,-5.56,.93)
    for row in range(24):
        z=1.02+row*.088
        g.box(-2.32,4.745,z,6.44,.060,.042,'oakLight' if row%3 else 'oak')
    for x in (-5.18,-2.25,.26):
        g.box(x,4.735,1.0,.018,.025,2.17,'birch')
    g.part='Shared table and fluted bench'
    table(g,-1.57,1.95,1.22,2.52,'birch','carbon')
    for y in (1.04,1.82,2.62):
        chair(g,-2.42,y,math.pi/2,'blue')
        chair(g,-.71,y,-math.pi/2,'blue')
    g.cushion(-.82,-.67,.06,3.6,.78,.39,'birch',.23)
    for i in range(61):
        g.box(-2.40+i*.053,-1.062,.10,.012,.018,.31,'oakShade')
    g.cushion(-1.72,-.67,.44,1.8,.8,.085,'purple',.13)
    g.cushion(.065,-.67,.44,1.76,.8,.085,'wool',.13)
    g.part='Recessed print counter'
    for x in (1.4,2.42,4.11,5.6):
        g.box(x,4.20,.02,.13,1.37,2.88,'oakLight')
    g.box(3.5,4.22,2.75,4.35,1.35,.38,'oakLight')
    for x in (1.7,2.15):
        g.box(x,3.54,.035,.44,.09,2.69,'birch')
    g.box(3.35,4.42,.73,1.42,.72,.084,'oak')
    g.box(3.50,4.44,.82,.09,.13,.24,'carbon')
    g.box(3.50,4.45,1.02,.65,.08,.38,'carbon')
    g.box(3.5,4.40,1.05,.60,.02,.31,'night')
    g.box(3.50,4.13,.82,.40,.15,.026,'graphite')
    chair(g,3.45,3.66,math.pi,'graphite','steel')
    g.cushion(2.85,3.84,.036,.66,.65,.79,'cream',.065)
    g.box(2.85,3.51,.52,.56,.024,.22,'charcoal')
    for z in (.17,.28):
        g.box(2.85,3.503,z,.54,.018,.019,'steel')
    g.box(2.85,3.88,.83,.64,.57,.095,'paleTile')
    g.box(2.9,3.86,.929,.47,.42,.04,'steel')
    plinth_seat(g,4.89,4.10,1.32,.75,'charcoal')
    g.box(1.00,3.72,.04,.56,.46,1.81,'moss')
    g.box(1.0,3.477,.67,.49,.018,.95,'screen')
    for j,color in enumerate(('paper','posterLime','whiteSeat')):
        g.box(.98,3.463,.78+j*.24,.38,.012,.095,color)
    strip_lighting(g,axis='y')


FLOORS={'1h-1f':lounge_hq,'1h-4f':hq_upper,'3h-1f':hall3,
        '4h-1f':hall4,'4h-6f':club_floor,'6h-1f':hc6}


def floor_meshes(key):
    g=Geometry()
    FLOORS[key](g)
    return [{'name':part,'material':mat,'vertices':v,'faces':f}
            for (part,mat),(v,f) in g.chunks.items()]


def _blender_material(bpy,key):
    name='Campus Commons / '+key
    mat=bpy.data.materials.get(name)
    if mat:
        return mat
    rgb,roughness,metallic,emission=SWATCHES[key]
    channels=[int(rgb[i:i+2],16)/255 for i in (0,2,4)]
    rgba=tuple(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in channels)+(1,)
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=rgba
    mat.use_nodes=True
    bsdf=mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=rgba
    bsdf.inputs['Roughness'].default_value=roughness
    bsdf.inputs['Metallic'].default_value=metallic
    if emission:
        (bsdf.inputs.get('Emission Color') or bsdf.inputs['Emission']).default_value=rgba
        bsdf.inputs['Emission Strength'].default_value=emission
    return mat


def build_floor(key):
    import bpy
    collection=bpy.context.collection or bpy.context.scene.collection
    objects=[]
    for chunk in floor_meshes(key):
        name=f"{key} / {chunk['name']} / {chunk['material']}"
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(chunk['vertices'],[],chunk['faces'])
        mesh.update()
        mesh.materials.append(_blender_material(bpy,chunk['material']))
        obj=bpy.data.objects.new(name,mesh)
        collection.objects.link(obj)
        objects.append(obj)
    return objects

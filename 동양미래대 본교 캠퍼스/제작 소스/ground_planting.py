"""Planted beds and observable crown envelopes, measured in registered aerial pixels.

The two ground photographs constrain the height of the crowns relative to the windows.
Their exact heights, species, ground contact and the number of trees in joined crowns
are unknown. Connected street-front canopies are drawn as one group, without trunks.
"""
from math import cos,pi,sin
from campus_dem import ground_z


S=.23898706521332963
def xy(u,v):
    return ((u-362)*S,(384.5-v)*S)


def crown(g,label,u,v,rx,ry,lower,upper,color):
    """Closed tapered envelope. rx and ry mark the two visible plan radii in pixels."""
    x,y=xy(u,v)
    z=ground_z(x,y)
    n=14
    faze=(u+v)%6*.23
    coords=[(x,y,z+lower)]
    # One plane controls the measured width. Other rings change only the vertical
    # silhouette. The waviness is a rendering convention and has no plot location.
    for r,h in ((.57,.09),(.90,.29),(1.,.52),(.79,.79),(.45,.94)):
        for i in range(n):
            a=2*pi*i/n
            texture=1+.036*sin(3*a+faze)+.026*sin(5*a-faze)
            coords.append((x+rx*S*r*texture*cos(a),y+ry*S*r*texture*sin(a),
                           z+lower+(upper-lower)*(h+.021*sin(2*a+faze))))
    top=len(coords)
    coords.append((x,y,z+upper))
    faces=[(0,1+(i+1)%n,1+i) for i in range(n)]
    for j in range(4):
        k=1+j*n
        faces.extend((k+i,k+(i+1)%n,k+n+(i+1)%n,k+n+i) for i in range(n))
    k=1+4*n
    faces.extend((k+i,k+(i+1)%n,top) for i in range(n))
    g.h.mesh(label,coords,faces,color)


def hedge(g,label,points,height,color):
    """Continuous hedge traced as an elongated bed, with a low rounded top."""
    # Pixel V grows south; reverse a clockwise plan before capping the upper surface.
    if sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(points,points[1:]+points[:1]))>0:
        points=list(reversed(points))
    n=len(points)
    cu=sum(p[0] for p in points)/n
    cv=sum(p[1] for p in points)/n
    verts=[]
    for t,h in ((.92,.06),(1.,.65),(.91,.93),(.71,1.)):
        for u,v in points:
            x,y=xy(cu+t*(u-cu),cv+t*(v-cv))
            verts.append((x,y,ground_z(x,y)+h*height))
    faces=[tuple(reversed(range(n)))]
    for j in range(3):
        k=n*j
        faces.extend((k+i,k+(i+1)%n,k+n+(i+1)%n,k+n+i) for i in range(n))
    faces.append(tuple(range(3*n,4*n)))
    g.h.mesh(label,verts,faces,color)


def street_envelope(g,label,sections,color):
    """Directly trace the joined near/far edges of a crown strip across its length.

    The visually inseparable street planting stays a single editable piece. The
    model heights are approximate summer foliage heights inferred from the Guro
    street photograph; the sections do not represent individual tree positions.
    """
    section_shape=((0.,.46),(.16,.23),(.5,.13),(.84,.22),(1.,.48),
                   (.88,.75),(.65,.96),(.39,1.),(.13,.75))
    pts=[]
    for u,near,far,peak in sections:
        x,y=xy(u,.5*(near+far))
        z0=ground_z(x,y)
        for t,z in section_shape:
            x1,y1=xy(u,near+t*(far-near))
            pts.append((x1,y1,z0+z*peak))
    width=len(section_shape)
    # This section winds toward -X. Keep its order on the first end.
    faces=[tuple(range(width))]
    for j in range(len(sections)-1):
        start=j*width
        faces.extend((start+i,start+width+i,start+width+(i+1)%width,start+(i+1)%width) for i in range(width))
    faces.append(tuple(reversed(range(len(pts)-width,len(pts)))))
    g.h.mesh(label,pts,faces,color)


def build(g):
    # Two detached large green crowns and a smaller dark crown are visible in both
    # the VWorld summer view and Seoul 2025. Do not derive trunk locations from them.
    for k,(u,v,ru,rv,zlo,zhi,col) in enumerate((
            (692,45,25,18,2.15,7.65,'#697f50'),
            (691,106,23,19,2.15,7.80,'#618054'),
            (636,114,15,14,1.35,5.45,'#807762')),1):
        crown(g,'2호관 안마당 · 항공사진 수관 '+str(k),u,v,ru,rv,zlo,zhi,col)
    hedge(g,'2호관 안마당 · 짧은 둥근 생울타리',[(627,98),(631,95),(652,97),(656,100),
         (654,102),(629,102)],.87,'#708550')
    hedge(g,'2호관 안마당 · 남쪽 낮은 생울타리',[(618,120),(628,120),(650,121),
         (676,119),(716,120),(739,121),(744,127),(739,130),(627,129),(617,127)],
         .95,'#78834f')
    hedge(g,'2호관 안마당 · 동쪽 생울타리',[(735,100),(737,94),(742,92),(747,98),
         (749,122),(746,126),(739,125)],1.05,'#718558')
    # Crop u=174..627, v=80..126. A paved gap at the center is visible between
    # the two rows. Each envelope below has an identifiable crown; adjacent low
    # planting which cannot be separated is left as a continuous hedge.
    frontage=((199,109,16,7,1.0,3.6),(241,109.8,13,7,.8,3.4),
              (286,107.9,10,6.4,1.1,3.9),(315,108.1,10,6.2,1.55,4.8),
              (337,110,9,6,1.1,3.9),(422,109.7,12,7,1.65,5.2),
              (445,109.5,10,6,.95,3.8),(499,109.2,10,7,1.05,4.1),
              (531,110,10,6,1.,3.8),(559,110,11,7,1.1,4.4),
              (584,109.5,10,7,1.05,3.9),(610,109,15,8,1.4,4.7))
    for i,(u,v,ru,rv,low,high) in enumerate(frontage):
        crown(g,'3호관 광장면 · 식재 띠의 수관',u,v,ru,rv,low,high,
              ('#748b57','#637d56','#788953')[i%3])
    for lo,hi in ((188,385),(410,606)):
        hedge(g,'3호관 광장면 · 낮은 식재 띠',[(lo,106),(hi,106),(hi,115.4),(lo,115.3)],
              .83,'#71835a')
    street_envelope(g,'대학본부 경인로 쪽 · 이어진 수관',
                    [(539,410,417,4.0),(546,384,426,5.8),(557,361,431,6.4),
                     (573,359,427,7.3),(591,358,419,6.3),(609,355,411,7.4),
                     (628,355,406,8.0),(647,350,399,6.8),(664,348,386,6.2),
                     (676,347,378,5.2),(690,341,373,6.4),(706,332,368,7.0),
                     (721,314,356,7.5),(735,303,350,6.5),(750,298,343,5.9),
                     (762,308,331,4.65),(766,315,323,3.7)],'#6b805b')
    street_envelope(g,'도서관 경인로 쪽 · 이어진 수관',
                    [(418,409,420,3.6),(428,399,432,5.3),(441,401,436,6.1),
                     (452,420,436,4.7),(464,426,445,5.4),(477,420,457,6.5),
                     (490,422,460,7.2),(504,423,458,6.8),(516,428,451,5.5),
                     (524,434,443,4.2)],'#72845b')
    g.h.note('2·3호관·경인로 식재','국토부 위성지도와 서울 2025년 정사영상에서 수관 범위를 대조. 2호관 https://www.dongyang.ac.kr/sites/dmu/images/sub/campus3-1.jpg · 3호관 https://www.dongyang.ac.kr/sites/dmu/images/sub/campus4-1.jpg · 구로구 https://www.guro.go.kr/www/selectBbsNttView.do?bbsNo=1141&key=4115&nttNo=196375 . 상하 형상은 사진 비례. 나무가 겹친 경인로 쪽은 연속 수관. 개별 나무 수와 정확한 수고·수종·줄기 위치는 모름.')

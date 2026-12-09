"""Mesh relief for the small, mounted shop prints visible in lobby photo 80."""
import math


SHOP_GRAPHICS = frozenset('h8f1_'+name for name in (
    'sub_salad','sub_sandwich','sub_wrap','sub_soup','sub_menu','cu_logo','smoothie'))


def draw_shop_graphic(s,key,u,v,z,w,h,normal,kind):
    if kind not in SHOP_GRAPHICS:
        return False
    from survey_geometry import PALETTE
    from survey_model_details import at, lettering, plaque
    PALETTE.setdefault('poster_umber',('967353',.77))

    def p(x,y,d):
        return at(u,v,z,normal,x*w,y*h,d)

    def paper(mat,x=0,y=0,width=1,height=1,d=0,thickness=.002):
        plaque(s,key,*p(x,y,d),width*w,height*h,normal,mat,thickness)

    def words(body,mat,x,y,width,height):
        lettering(s,key,*p(x,y,.006),w*width,h*height,normal,body,mat)

    def shape(points,mat,d=.003):
        # Product artwork is ink relief on the real physical advertisement.
        # Convex contours are triangulated to keep the same layout on the GLB.
        corners=[p(x,y,d) for x,y in points]
        for i in range(1,len(corners)-1):
            s.face(key,[corners[0],corners[i],corners[i+1]],mat)

    def oval(x,y,rx,ry,mat,d=.004,tilt=0):
        cs,sn=math.cos(tilt),math.sin(tilt)
        pts=[]
        for i in range(18):
            angle=2*math.pi*i/18
            dx,dy=rx*math.cos(angle),ry*math.sin(angle)
            pts.append((x+cs*dx-sn*dy,y+sn*dx+cs*dy))
        shape(pts,mat,d)

    name=kind.removeprefix('h8f1_')
    if name=='cu_logo':
        paper('sign_white',thickness=.014)
        for rad,mat,d in ((.46,'sign_cu_green',.002),(.417,'sign_white',.003)):
            oval(0,.50,rad,rad,mat,d)
        words('CU','sign_cu_violet',0,.24,.73,.46)
    elif name=='smoothie':
        paper('poster',thickness=.008)
        paper('red',-.41,0,.18,1,.002)
        words('Smoothie','red',.061,.57,.70,.11)
        for x,y,rx,ry,mat in ((.33,.93,.14,.041,'red'),(-.12,.84,.16,.047,'yellow'),
                              (.31,.30,.13,.053,'orange'),(-.24,.14,.15,.072,'green'),
                              (.02,.09,.17,.065,'red')):
            oval(x,y,rx,ry,mat)
    elif name=='sub_menu':
        paper('black',thickness=.010)
        for i in range(6):
            xx=-.417+i*.167
            light=i<3
            paper('prop_cream' if light else 'steel',xx,.024,.162,.95,.002)
            for j in range(4):
                cy=.16+j*.194
                oval(xx+.041,cy+.035,.025,.061,'poster_umber' if light else 'prop_brass')
                paper('steel' if light else 'chalk',xx-.025,cy+.014,.057,.015,.005)
                paper('steel' if light else 'chalk',xx-.031,cy-.026,.045,.011,.005)
    else:
        background={'sub_salad':'black','sub_sandwich':'black',
                    'sub_wrap':'prop_seagreen','sub_soup':'prop_brass'}[name]
        paper(background)
        paper('poster',0,.002,.98,.022,.002)
        if name=='sub_salad':
            words('쉬림프 아보카도','sign_white',-.035,.805,.86,.105)
            words('그레인 샐러드','sign_white',-.075,.690,.73,.11)
            oval(0,.355,.47,.247,'chalk')
            oval(0,.359,.432,.208,'prop_seagreen',.005)
            for i in range(22):
                a=i*2.399963
                r=.86*math.sqrt((i+.45)/22)
                xx=.34*r*math.cos(a)
                yy=.355+.16*r*math.sin(a)
                oval(xx,yy,.054,.027,('leaf','prop_cream','orange','green','poster_umber')[i%5],.006,tilt=.15*math.sin(a))
        elif name=='sub_sandwich':
            words('램 컬렉션','prop_cream',.015,.79,.82,.136)
            for xx,yy,size in ((-.10,.55,.34),(.095,.27,.36)):
                oval(xx,yy,size,.069,'poster_umber',tilt=.08)
                oval(xx,yy+.033,size*.93,.052,'green',.005,tilt=.08)
                oval(xx,yy+.075,size,.078,'prop_brass',.006,tilt=.08)
        elif name=='sub_wrap':
            words('3,900원','orange',0,.687,.91,.181)
            shape([(-.32,.09),(-.063,.106),(.165,.58),(-.13,.585)],'prop_cream')
            oval(.011,.565,.172,.086,'poster_umber',.004,.045)
            for i,mat in enumerate(('leaf','red','prop_brass','green','prop_cream')):
                oval(-.087+i*.047,.558+(i%2)*.02,.044,.03,mat,.005)
            oval(.295,.258,.14,.061,'poster_umber',tilt=-.1)
        else:
            words('오늘을','sign_white',0,.826,.66,.125)
            words('든든하게','sign_white',0,.695,.79,.13)
            words('SUBWAY SOUP','black',0,.607,.73,.052)
            for xx,yy,sz in ((-.244,.391,.197),(.215,.40,.195),(.004,.191,.213)):
                shape([(xx-sz*.78,yy-.09),(xx+sz*.78,yy-.09),
                       (xx+sz,yy+.113),(xx-sz,yy+.113)],'sign_white')
                oval(xx,yy+.111,sz,.064,'prop_cream',.004)
                oval(xx,yy+.112,sz*.82,.047,'poster_umber',.005)
    return True

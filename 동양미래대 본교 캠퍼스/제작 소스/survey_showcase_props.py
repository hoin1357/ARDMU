"""Solid objects visible inside the hall 4 cabinet and the photographed vending machines."""
import math


class _Front:
    """Right, outward and up in the local coordinates of one cabinet face."""

    def __init__(self, space, title, u, v, z, normal):
        self.space, self.title = space, title
        self.u, self.v, self.z = u, v, z
        length = math.hypot(*normal)
        self.nx, self.ny = normal[0] / length, normal[1] / length

    def pt(self, right, depth, height):
        return (self.u - self.ny*right + self.nx*depth,
                self.v + self.nx*right + self.ny*depth, self.z + height)

    def box(self, part, x, depth, z, width, thickness, height, mat):
        x0, x1 = x-width/2, x+width/2
        d0, d1 = depth-thickness/2, depth+thickness/2
        lower = [self.pt(x0,d1,z), self.pt(x1,d1,z), self.pt(x1,d0,z), self.pt(x0,d0,z)]
        upper = [(px,py,pz+height) for px,py,pz in lower]
        key = self.title + ' · ' + part
        self.space.face(key, lower[::-1], mat)
        self.space.face(key, upper, mat)
        for i in range(4):
            j=(i+1)%4
            self.space.face(key,[lower[i],lower[j],upper[j],upper[i]],mat)

    def ring(self, part, x, depth, z, profile, sides=8):
        """Revolve a (height, radius, side finish) profile about vertical."""
        key=self.title + ' · ' + part
        circle=[(math.cos(i*2*math.pi/sides),-math.sin(i*2*math.pi/sides)) for i in range(sides)]
        previous=None
        for h,r,mat in profile:
            row=[self.pt(x+dx*r, depth+dy*r, z+h) for dx,dy in circle]
            if previous is None:
                start=self.pt(x,depth,z+h)
                for j in range(1,sides+1):
                    self.space.face(key,[start,row[j%sides],row[j-1]],mat)
            else:
                for j in range(sides):
                    k=(j+1)%sides
                    self.space.face(key,[previous[j],previous[k],row[k],row[j]],mat)
            previous=row
        end=self.pt(x,depth,z+h)
        for j in range(1,sides+1):
            self.space.face(key,[end,row[j-1],row[j%sides]],mat)

    def pin(self, part, x, depth, z, length, radius, mat):
        self.space.rod(self.title+' · '+part,self.pt(x,depth,z),self.pt(x,depth+length,z),radius,mat,sides=8)


def vending_front(s, key, u, v, z, w, h, normal, theme='lounge'):
    """A lit sample rack, individual cans/bottles, button bars, reader and flap.

    The separate cabinet body sits behind the supplied face. These shallow
    components are wholly within its outline and project at most 0.105 m.
    """
    if theme not in ('lounge','hall6'):
        raise ValueError(theme)
    f=_Front(s,key,u,v,z,normal)
    trim='prop_seagreen' if theme=='lounge' else 'prop_pepsi_blue'
    f.box('도어 외피',0,.014,0,w,.026,h,trim)
    rack_w=w*.89
    lower=h*.526
    upper=h*.953
    f.box('진열부 안쪽 차광 테두리',0,.034,lower-.018,rack_w+.023,.015,upper-lower+.04,'steel')
    f.box('진열부 확산등 뒤판',0,.045,lower,rack_w,.014,upper-lower,'prop_vend_glow')
    body_colors=('blue','aqua','prop_cream','green','red','aqua','purple','prop_colaglass')
    pitch=(upper-lower)/3
    for j in range(3):
        base=lower+j*pitch+.028
        f.box('상품 선반',0,.070,base-.014,rack_w,.065,.020,'chalk')
        f.box('선택 버튼 띠',0,.095,base-.021,rack_w,.015,.035,'steel')
        for i in range(8):
            dx=rack_w*((i+.5)/8-.5)
            diameter=min(rack_w*.088,.076)
            tall=pitch*(.62 if (i+j)%4==0 else .72)
            body=body_colors[(i+2*j)%len(body_colors)]
            if (i+j)%3:
                profile=[(0,diameter*.32,'prop_colaglass'),(.015,diameter*.46,'prop_colaglass'),
                         (tall*.34,diameter*.47,body),(tall*.65,diameter*.47,body),
                         (tall*.75,diameter*.46,'prop_colaglass'),(tall*.86,diameter*.23,'prop_colaglass'),
                         (tall*.93,diameter*.23,'white'),(tall,diameter*.24,body)]
            else:
                profile=[(0,diameter*.40,'metal'),(.008,diameter*.48,'metal'),
                         (tall*.73,diameter*.48,body),(tall*.82,diameter*.48,'prop_cream'),
                         (tall-.007,diameter*.47,body),(tall,diameter*.42,'metal')]
            f.ring('진열 음료',dx,.070,base+.01,profile)
            f.pin('상품 선택 버튼',dx,.103,base-.004,.007,.012,'prop_vend_glow')
    # The product window is a real sheet in front of all three sample rows.
    center=f.pt(0,.116,lower+.015)
    s.panel(key+' · 진열창 유리',*center,rack_w-.010,upper-lower-.022,normal,'glass')
    for x in (-rack_w/2,rack_w/2):
        f.box('진열창 수직 가스켓',x,.100,lower,.017,.021,upper-lower,'steel')
    f.box('상부 결제판',w*.155,.035,h*.365,w*.47,.026,h*.139,'black')
    f.box('금액 표시기',w*.064,.052,h*.455,w*.14,.008,.043,'steel')
    f.box('표시기 점등',w*.077,.057,h*.467,w*.066,.006,.010,'red')
    f.box('지폐 투입 테두리',w*.139,.056,h*.390,w*.23,.025,.051,'metal')
    f.box('지폐 투입구',w*.139,.070,h*.403,w*.20,.006,.014,'black')
    f.pin('동전 투입 금속링',w*.300,.050,h*.453,.027,.042,'prop_brass')
    f.box('동전 세로 슬롯',w*.30,.081,h*.437,.007,.009,.035,'black')
    f.box('카드 단말기',w*.20,.054,h*.303,w*.18,.045,.106,'chalk')
    f.box('카드 판독부',w*.20,.079,h*.325,w*.123,.008,.046,'metal')
    for x,zz,pw,ph in [(-.235,.345,.32,.142),(.28,.255,.18,.063)]:
        f.box('안내지',x*w,.033,zz*h,w*pw,.004,h*ph,'poster')
        for i in range(4):
            f.box('안내지 인쇄선',x*w,.036,(zz+ph*.19+i*ph*.17)*h,w*pw*(.66 if i==2 else .83),.0016,.003,
                  'blue' if i==3 else 'steel')
    f.box('상품 출구 턱',0,.039,h*.077,w*.70,.059,h*.128,'steel')
    f.box('상품 출구 내부',0,.072,h*.093,w*.63,.012,h*.099,'black')
    f.box('출구 힌지 덮개',0,.082,h*.118,w*.61,.023,h*.075,'metal')
    f.box('환기 그릴',0,.033,h*.034,w*.78,.021,.045,'black')
    for i in range(3):
        f.box('환기 그릴 수평살',0,.047,h*.036+i*.014,w*.76,.012,.005,trim)


def pepsi_side(s,key,u,v,z,w,h,normal):
    """The broad blue side faces photo 52. The vertical word is raised geometry."""
    f=_Front(s,key,u,v,z,normal)
    f.box('파란 옆판',0,.008,0,w,.017,h,'prop_pepsi_blue')
    for dx in (-.486,.486):
        f.box('검은 모서리 몰딩',dx*w,.024,.008,w*.026,.022,h-.016,'steel')
    # Glyph coordinates read horizontally; rotate the baseline 90 degrees up
    # the cabinet side as in the original. Each stroke is a narrow solid bar.
    step=h*.150
    span=w*.390
    def p(glyph, along, across, d=.024):
        return f.pt((.53-across)*span,d,.161*h+step*(glyph+along))
    def line(glyph, path):
        for a,b in zip(path,path[1:]):
            s.rod(key+' · 세로 로고 획',p(glyph,*a),p(glyph,*b),min(span*.080,.023),'white',sides=6)
    def arc(cx,cy,rx,ry,begin,end,count=14):
        return [(cx+rx*math.cos(t),cy+ry*math.sin(t)) for t in
                [begin+(end-begin)*j/count for j in range(count+1)]]
    for i in (0,2):
        line(i,[(.11,-.27),(.11,.84)])
        line(i,arc(.44,.48,.33,.43,-math.pi,math.pi,24))
    line(1,arc(.44,.46,.37,.42,.0,math.pi*1.84,23))
    line(1,[(.81,.46),(.12,.46)])
    line(3,[(.76,.81),(.59,.90),(.30,.88),(.14,.71),(.17,.56),(.58,.45),(.75,.32),
            (.71,.17),(.51,.07),(.24,.08),(.10,.16)])
    line(4,[(.23,.07),(.23,.88)])
    s.rod(key+' · 로고 점',p(4,.23,1.12),p(4,.23,1.12,.035),.036,'white',sides=12)
    # The small red/white/blue medallion sits inside the second 'p'.
    for j in range(24):
        a,b=2*math.pi*j/24,2*math.pi*(j+1)/24
        cx,cy,rx,ry=.43,.48,.24,.28
        points=[p(2,cx,cy,.031),p(2,cx+rx*math.cos(a),cy+ry*math.sin(a),.031),
                p(2,cx+rx*math.cos(b),cy+ry*math.sin(b),.031)]
        s.face(key+' · 원형 엠블럼',points,'red' if math.sin((a+b)/2)>.10 else 'blue')
    line(2,[(.25,.39),(.36,.39),(.49,.49),(.62,.58)])


def stock_showcase(s):
    """Shelf displays, labels and latch pairs within the actual hall 4 case."""
    f=_Front(s,'로비 진열장',-2.83,-5.44,0,(1,0))
    levels=(.31,.69,1.08,1.45)
    for j,floor in enumerate(levels):
        z=floor+.021
        # Photo 82 shows groups on plinths and individual freestanding labels.
        for i in range(8):
            x=-2.13+i*.595
            if (j,i) in ((0,1),(1,4),(3,2)):
                continue
            depth=(-.067,.025,-.022)[(j+i)%3]
            width=(.22,.268,.23)[i%3]
            f.box('전시품 받침',x,depth,z,width,.151,.027,'darkstone' if i%3==0 else 'oak')
            if j==0 or (j==2 and i%3):
                # Dark open-sided cases and stepped wooden models occupy the
                # bottom row; their sides remain visible when walking past.
                f.box('소형 전시 모형 상판',x,depth,z+.124,width*.89,.13,.019,'prop_brass')
                for k in (-1,1):
                    for m in (-1,1):
                        f.box('소형 모형 기둥',x+k*width*.39,depth+m*.058,z+.027,.013,.013,.097,'steel')
                f.box('전시 모형 중단',x-.018,depth,z+.029,width*.54,.098,.055,'oak' if i%2 else 'chalk')
            elif (i+j)%3==1:
                profile=[(0,.061,'black'),(.028,.078,'darkstone'),(.035,.042,'prop_brass'),
                         (.10,.023,'metal'),(.15,.047,'prop_brass'),(.203,.074,'prop_brass'),
                         (.216,.073,'metal')]
                f.ring('금속 전시품',x,depth,z+.028,profile,sides=12)
            else:
                board='prop_cream' if (j+i)%2 else 'metal'
                f.box('세워진 기념패',x,depth,z+.027,width*.77,.037,.214,'oak' if i%2 else 'steel')
                f.box('기념패 판면',x,depth+.021,z+.046,width*.67,.009,.166,board)
                f.pin('기념패 문장',x,depth+.025,z+.161,.009,.024,'prop_brass')
                for k in range(3):
                    f.box('기념패 명각',x,depth+.027,z+.081+k*.015,width*(.36 if k==0 else .48),.003,.003,'steel')
            # Narrow folded, free-standing white information cards in front.
            x+=.09
            a,b=x-.053,x+.053
            d=.154
            p=[f.pt(a,d,z),f.pt(b,d,z),f.pt(b,d-.023,z+.062),f.pt(a,d-.023,z+.062)]
            s.face('진열장 · 접은 작품 설명표',p,'poster')
            s.face('진열장 · 설명표 뒷면',[p[3],p[2],f.pt(b,d-.059,z),f.pt(a,d-.059,z)],'chalk')
    for joint in (-1.49,-.49,.51,1.51):
        for delta in (-.035,.035):
            f.pin('유리문 은색 손잡이',joint+delta,.388,.941,.028,.018,'metal')

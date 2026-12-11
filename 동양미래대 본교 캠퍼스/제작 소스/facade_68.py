"""Sports-field elevations. Axes and distances follow the shared local metre grid."""
from math import hypot


SCHOOL = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/'
HISTORY = 'https://www.dongyang.ac.kr/bbs/dmu/758/61351/download.do#page=18'
FIELD_PHOTOS = 'https://m.blog.naver.com/money1950/224062473501'
STONE = '#d4cabb'
GLASS = '#526267'
MULLION = '#41474a'
CAP = '#918f88'
BLUE = '#153b91'


def outward_edge(h, direction, min_length=0):
    """Select the source-facing elevation irrespective of footprint starting vertex."""
    candidates=[]
    for i in range(len(h.poly)):
        _,_,length,normal=h.edge(i)
        if length>=min_length:
            candidates.append((sum(a*b for a,b in zip(direction,normal)),length,i))
    return max(candidates)[-1]


class Face:
    """Plane whose x increases left-to-right for an observer facing the wall."""
    def __init__(self,a,b):
        self.a=a
        self.length=hypot(b[0]-a[0],b[1]-a[1])
        self.along=((b[0]-a[0])/self.length,(b[1]-a[1])/self.length)
        self.out=(self.along[1],-self.along[0])

    def point(self,x,y,z):
        return (self.a[0]+x*self.along[0]+y*self.out[0],
                self.a[1]+x*self.along[1]+y*self.out[1],z)

    def solid(self,h,label,x0,x1,out0,out1,z0,z1,material):
        corners=[self.point(x,y,0)[:2] for x,y in ((x0,out0),(x1,out0),(x1,out1),(x0,out1))]
        h.prism(label,corners,z0,z1,material)

    def pane(self,h,label,x0,x1,out,z0,z1,material):
        h.face(label,[self.point(x,out,z) for x,z in ((x0,z0),(x1,z0),(x1,z1),(x0,z1))],material)


def number_sign(h,plane,n,x,depth,z,width,height):
    # Front outline and cutouts of the two photographed freestanding blue numerals.
    def stroke(ya,yb,l0,l1,r0,r1):
        corners=[(l0,ya),(r0,ya),(r1,yb),(l1,yb)]
        for side in (0,.21):
            pts=[plane.point(x+u*width,depth+side,z+v*height) for u,v in corners]
            h.face(f'현관 파란 숫자 {n}',pts if side else reversed(pts),BLUE)
        for i in range(4):
            j=(i+1)%4
            a,b=corners[i],corners[j]
            if a==b:
                continue
            h.face('숫자 표지 금속 옆면',[
                plane.point(x+u*width,depth+d,z+v*height)
                for (u,v),d in ((a,0),(b,0),(b,.21),(a,.21))],'#a2a7a6')

    profile=((0,.10,.89),(.025,.05,.95),(.08,.014,.989),(.14,0,1),
             (.24,0,1),(.425,0,1),(.49,0,1),(.60,0,1),(.625,0,1),
             (.76,0,1),(.85,0,1),(.92,.025,.99),(.976,.09,.96),(1,.16,.89))
    for (lo,l0,r0),(hi,l1,r1) in zip(profile,profile[1:]):
        if (.24<=lo and hi<=.425) or (n==8 and .625<=lo and hi<=.76):
            stroke(lo,hi,l0,l1,.23,.23)
            stroke(lo,hi,.76,.76,r0,r1)
        elif n==6 and .625<=lo and hi<=.85:
            stroke(lo,hi,l0,l1,.235,.235)
        else:
            stroke(lo,hi,l0,l1,r0,r1)


def curtain(h,plane,label,start,end,out,base,top,frame_count,rows):
    # Each existing mullion or transom separates two independently glazed lites.
    levels=(0,*rows,1)
    for col in range(frame_count):
        x0=start+(end-start)*col/frame_count
        x1=start+(end-start)*(col+1)/frame_count
        for low,high in zip(levels,levels[1:]):
            plane.pane(h,label+' · 유리',x0,x1,out,base+low*(top-base),base+high*(top-base),'#537075')
    for ratio in (0,*rows,1):
        z=base+ratio*(top-base)
        plane.solid(h,label+' · 가로틀',start,end,out+.008,out+.067,z-.032,z+.032,MULLION)
    for j in range(frame_count+1):
        x=start+(end-start)*j/frame_count
        plane.solid(h,label+' · 세로틀',x-.035,x+.035,out+.012,out+.071,base,top,MULLION)


def inscription(h,plane,text,x,out,z,w,color):
    from letters68 import SIGNS
    width,height,runs=SIGNS[text]
    unit=w/width
    for left,right,y0,y1 in runs:
        plane.pane(h,'실물 표기 · '+text,x+left*unit,x+right*unit,out,
                   z+(height-y1)*unit,z+(height-y0)*unit,color)


def sixth_shell_and_portico(h):
    i=outward_edge(h,(.976,-.212),10)
    a,b,width,_=h.edge(i)
    plane=Face(a,b)
    h.roles['본체 · 외곽']='footprint_shell'
    h.roles['본체 · 지붕']='roof_outline'
    for j,first in enumerate(h.poly):
        second=h.poly[(j+1)%len(h.poly)]
        if j!=i:
            h.face('본체 · 외곽',[(*first,h.z0),(*second,h.z0),(*second,h.z1),(*first,h.z1)],
                   '#bcbfbb')
    h.face('본체 · 외곽',[(*p,h.z0) for p in reversed(h.poly)],'#bcbfbb')
    h.face('본체 · 지붕',[(*p,h.z1) for p in h.poly],'#bbb7aa')
    high=h.z1-h.z0
    cap=h.z0+high*.377
    left,right=.153*width,.657*width
    plane.pane(h,'본체 · 외곽',0,width,0,cap,h.z1,STONE)
    plane.pane(h,'현관 오른쪽 밝은 석재',right,width,0,h.z0,cap,STONE)
    plane.pane(h,'현관 돌기둥',0,left,0,h.z0,cap,'#a6a093')
    # In both exterior photographs the glazing is angled beneath the deep soffit.
    d_left,d_right=-3.0,-.70
    front_l,front_r=plane.point(left,0,cap),plane.point(right,0,cap)
    back_l,back_r=plane.point(left,d_left,cap),plane.point(right,d_right,cap)
    h.face('현관 처마 밑면',[front_l,front_r,back_r,back_l],'#a39c8c')
    for x,d,mat in [(left,d_left,'#a6a093'),(right,d_right,STONE)]:
        h.face('현관 옆면',[plane.point(x,0,h.z0),plane.point(x,d,h.z0),
                          plane.point(x,d,cap),plane.point(x,0,cap)],mat)
    h.face('현관 돌 바닥',[plane.point(left,0,h.z0+.025),plane.point(right,0,h.z0+.025),
                           plane.point(right,d_right,h.z0+.025),plane.point(left,d_left,h.z0+.025)],'#b0a99f')
    glass=Face(plane.point(left,d_left,0)[:2],plane.point(right,d_right,0)[:2])
    curtain(h,glass,'오목한 유리 현관',0,glass.length,.013,h.z0+.03,cap,5,(.33,.47,.78))
    inscription(h,glass,'6호관',glass.length*.203,.097,h.z0+(cap-h.z0)*.36,
                width*.072,'#d2cfbd')
    for frac in (.19,.27,.36,.44):
        glass.solid(h,'외관용 유리문 금속틀',glass.length*frac-.025,glass.length*frac+.025,
                    .095,.145,h.z0+.06,h.z0+2.36,'#a6aaa7')
    number_sign(h,plane,6,left+width*.004,-.38,h.z0+.05,width*.104,high*.127)
    # Central slit of the short eastern elevation. Separately visible upper spandrels.
    for row in range(3):
        y0=cap+(high-(cap-h.z0))*row/3
        y1=cap+(high-(cap-h.z0))*(row+.98)/3
        x0,x1=width*.493,width*.625
        plane.pane(h,'동쪽 세로 연속창',x0,x1,.045,y0,y1,GLASS)
        plane.pane(h,'동쪽 연속창 하부 패널',x0,x1,.053,y0,y0+(y1-y0)*.20,'#bcc7b9')
        plane.solid(h,'동쪽 창 가로틀',x0,x1,.055,.083,y0+(y1-y0)*.47,y0+(y1-y0)*.47+.06,MULLION)
    for x in (0.11,.24,.38,.47,.64,.76,.87):
        base=cap if x<.657 else h.z0
        plane.pane(h,'동쪽 석재 판 줄눈',width*x,width*x+.019,.027,base,h.z1,'#9c958a')
    h.note('현관 위치','동쪽 짧은 면의 운동장 쪽에 있는 두 층 높이의 기둥과 오목한 유리. 학교 시설 사진 및 2018년 정면 사진으로 확인. 깊이·높이는 사진 비례.')


def field_facade(h):
    i=outward_edge(h,(-.22,-.97),40)
    _,_,length,_=h.edge(i)
    h.panel('운동장 면 밝은 석재',i,0,1,h.z0,h.z1,STONE,.014,.02)
    floor=(h.z1-h.z0)*.96/5
    bay=1/15
    for col in range(15):
        x=(col+.13)*bay
        end=(col+.88)*bay
        for row in range(5):
            # The S-Map image supplies the central bottom row, formerly masked by
            # landscaping in ground photos. The two shaded end bays remain unresolved.
            if row==0 and col in (13,14):
                continue
            sill=h.z0+floor*(row+.06)
            head=h.z0+floor*(row+.93)
            cut=sill+(head-sill)*.33
            h.panel('운동장 면 창유리',i,x,end,sill,head,GLASS,.04,.015)
            # Group-specific warm inserts read directly from the facade image.
            warm_by_row=({2},{0,2,6,9},{3,10,12},{1,6,8},{2,10})
            ochre=col in warm_by_row[row]
            opaque='#decdac' if ochre else '#cdd5c8'
            h.panel('운동장 면 불투명 하부 패널',i,x,end,sill,cut,opaque,.063,.012)
            h.panel('창 하부 패널 이음',i,x,end,cut,cut+.055,MULLION,.078,.025)
            for j in range(5):
                center=x+(end-x)*j/4
                h.panel('운동장 면 창 세로 지지대',i,center-.048/length,center+.048/length,
                        sill,head,MULLION,.071,.13)
            # Repeated horizontal metal sunshade. Top photo shows individual blades.
            if row == 0 and col == 2:
                from facade_h6_court_awning import add_court_entrance_awning
                add_court_entrance_awning(h,i,x,end,head,CAP,MULLION)
            else:
                for offset in (.08,.25,.42,.59):
                    h.panel('운동장 면 가로 차양살',i,x-.065/length,end+.065/length,
                            head-.035,head+.035,CAP,offset,.085)
                for t in (x,(x+end)/2,end):
                    h.panel('차양 받침',i,t-.04/length,t+.04/length,head-.085,head+.015,
                            MULLION,.055,.64)
    h.note('운동장 면 판독','학교 학보 18쪽, 2025년 현장 사진과 서울시 입면 사진. 5개 층, 15개 창 묶음과 4분할 프레임, 반복 차양. 서울시 사진의 넓은 색 띠에서 황색/연녹색 위치를 판독. 그늘진 동쪽 끝의 1층 창 일부 모름.')


def northern_facade(h):
    # Long dark elevation directly below the sunlit field elevation in S-Map's 1024px atlas.
    # The tile contains both wall images and the identifiable four solar groups.
    i=outward_edge(h,(.223,.974),40)
    _,_,length,_=h.edge(i)
    total=h.z1-h.z0
    step=total*.942/5
    h.panel('북측 석재 외장',i,0,1,h.z0,h.z1,'#b6b2ab',.016,.022)
    spans=[(8,40),(48,81),(96,113),(129,145),(169,201),(210,242),
           (250,282),(290,322),(330,362),(370,402),(410,443),
           (466,483),(499,517),(532,564),(572,604)]
    for index,(a,b) in enumerate(spans):
        x0,x1=a/610,b/610
        narrow=(b-a)<20
        divisions=2 if narrow else 4
        # The two stair-like ribbons visibly break midway between adjacent window rows.
        stagger=index in (2,12)
        h.panel('북측 연속 유리창',i,x0,x1,h.z0+.21,h.z0+total*.935,
                '#536a72',.045,.029)
        for row in range(5):
            base=h.z0+row*step
            stripe=base+step*(.58 if stagger else .21)
            band=.12*step if stagger else .23*step
            h.panel('북측 밝은 스팬드럴',i,x0,x1,stripe,stripe+band,
                    '#9fafac',.08,.013)
            h.panel('북측 창 가로틀',i,x0,x1,stripe-.05,stripe+.02,
                    '#485558',.098,.014)
        for j in range(divisions+1):
            x=x0+(x1-x0)*j/divisions
            h.panel('북측 창 세로틀',i,x-.04/length,x+.04/length,
                    h.z0+.22,h.z0+total*.935,'#4a5453',.094,.025)
    from facade_h6_photo_geometry import add_rear_fins
    add_rear_fins(h, i, spans)
    h.note('북측 입면 판독','서울시 2025 사진 텍스처와 3D 정점 UV 대조. 북측 띠 왼쪽은 5호관 쪽, 오른쪽은 7호관 쪽. 넓은 4분할 창과 좁은 2분할 창, 엇갈린 밝은 수평 띠를 사진에서 판독. 그늘 아래 실제 마감 색·유리 투과율 모름.')
    h.note('서울시 외벽 사진','https://smap1.eseoul.go.kr:5432/tile.sqlite/building_2025/10/543/480.jpg')


def sixth(h):
    sixth_shell_and_portico(h)
    field_facade(h)
    northern_facade(h)
    # Seoul S-Map long-face top vertices: ABS 46.8–46.9 m, roof surface 46.27 m.
    for direction in ((-.22,-.97),(.22,.97)):
        i=outward_edge(h,direction,40)
        h.panel('긴 면 옥상 난간벽',i,0,1,h.z1-.006,h.z1+.56,
                '#bdbbb2',-.19,.18)
    h.note('외관 사진',SCHOOL+'campus7-1.jpg | '+HISTORY+' | '+FIELD_PHOTOS+
           ' | https://blog.naver.com/kmu2333/221381375104')
    h.note('미확인','창 깊이, 수목에 가려진 개구부, 서쪽의 입면 일부 모름. 지하 면적과 8호관 연결 내부는 표현 범위 밖.')


def street_wall(h):
    """Only the photographed southern edge of the sports deck is exposed here."""
    a=(-139.0,44.6)
    joint=(-122.2,41.1)
    b=(-100.4,36.1)
    curb=-.78
    deck=h.z0
    height=deck-curb
    cream='#d9d1bb'
    face=Face(joint,b)
    width=face.length
    # Reference photos and aerial establish the roadside face. Its concealed depth is unknown.
    face.solid(h,'서문 하부 노출벽',0,width,-.28,-.035,curb,deck,cream)
    for lo,hi in ((.342,.578),(.67,.876)):
        sill,head=curb+height*lo,curb+height*hi
        curtain(h,face,'서문 긴 창',.018*width,.992*width,0,sill,head,
                18,(.53,))
    face.pane(h,'서문 흰 상인방',0,width,.023,curb+height*.883,deck,cream)
    inscription(h,face,'동양미래대학교',.171*width,.046,curb+height*.925,
                .222*width,'#495454')
    # The low arcade is visible across a central stretch in both ground photos.
    reveal_lo=.25*width
    reveal_hi=.88*width
    face.pane(h,'서문 1층 그늘',reveal_lo,reveal_hi,.008,curb+.11,
              curb+height*.29,'#3f4947')
    for ratio in (.25,.53,.865):
        face.solid(h,'서문 1층 돌기둥',width*ratio,width*ratio+.48,
                   .02,.28,curb,curb+height*.305,'#b7b2a7')
    terrace=Face(a,joint)
    w=terrace.length
    terrace.solid(h,'서문 테라스 후방 그늘',0,w,-.28,-.10,curb,deck,'#555b57')
    curtain(h,terrace,'서문 테라스 아래 창',w*.10,w*.995,-.012,
            curb+height*.37,curb+height*.58,11,(.53,))
    for lo,hi in ((.29,.36),(.595,.675),(.877,.926)):
        terrace.solid(h,'서문 트인 층 돌띠',0,w,-.17,.11,curb+height*lo,
                      curb+height*hi,cream)
    sill,rail=curb+height*.677,curb+height*.797
    terrace.solid(h,'서문 트인 층 난간 손스침',0,w,.10,.17,rail,rail+.06,'#9da4a2')
    for j in range(63):
        x=w*(j+.35)/63
        terrace.solid(h,'서문 트인 층 난간살',x-.019,x+.019,.11,.155,sill,rail,'#a1a5a4')
    h.note('서문 아래 입면','두 줄 창, 학교 이름이 붙은 밝은 상인방, 서쪽 열린 테라스는 2018년과 2025년 지상 사진 및 서울시 정사영상 대조. 확인 길이 약 22.4m+17.2m. 양 끝·가려진 아래층과 실내 깊이는 모름. 바닥은 인접 DEM에 맞췄습니다.')
    h.note('서문 남변 영상','https://smap2.eseoul.go.kr:5432/tile.sqlite/ortho_drone_25cm_2025/10/542/479.jpg')


def eighth(h):
    i=outward_edge(h,(.98,-.20),4)
    a,b,length,_=h.edge(i)
    plane=Face(a,b)
    depths=[-((pt[0]-a[0])*plane.out[0]+(pt[1]-a[1])*plane.out[1]) for pt in h.poly]
    deep=max(depths)
    grade,top=h.z0,h.z1
    height=top-grade
    eave=top-height*.145
    # Front image, straight-on: glass starts just beyond the middle of the canopy.
    front=-deep*.22
    rear=-deep*.88
    left,right=.545*length,.855*length
    outline=[plane.point(x,depth,0)[:2] for x,depth in ((left,front),(right,front),
                                                          (right,rear),(left,rear))]
    h.shell(outline,grade+.32,eave,label='운동장 출입동 유리 코어',
            wall='#778187',roof='#898c8a')
    curtain(h,plane,'출입동 정면',left,right,front+.035,grade+.35,eave,4,(.72,))
    side=Face(plane.point(left,rear,0)[:2],plane.point(left,front,0)[:2])
    curtain(h,side,'출입동 남동쪽 사진에 보이는 옆 유리',side.length*.46,
            side.length,.028,grade+.37,eave,4,())
    far_side=Face(plane.point(right,front,0)[:2],plane.point(right,rear,0)[:2])
    curtain(h,far_side,'출입동 운동장 쪽 유리 모서리',0,
            far_side.length*.31,.028,grade+.37,eave,2,())
    h.prism('운동장 위 금속 차양',h.poly,eave,top,'#adaaa4')
    h.roles['운동장 위 금속 차양']='roof_outline'
    for j in range(1,5):
        x=length*j/5
        plane.solid(h,'차양 패널 이음',x-.012,x+.012,.004,.018,eave+.015,top-.01,'#777671')
    plane.solid(h,'차양 상부 진회색 끝선',0,length,-.06,.025,top-.07,top,'#616462')
    inscription(h,plane,'8호관',length*.418,.045,eave+(top-eave)*.23,length*.137,'#ebe7d3')
    for x in (.36*length,.84*length):
        plane.solid(h,'정면 금속 기둥',x-.12,x+.12,front+.38,front+.57,
                    grade+.32,eave,'#959696')
    # Two widths of curb/landing can be seen; the remainder is concealed by the lawn grade.
    for j in range(4):
        plane.solid(h,'정면 돌계단',.09*length,.91*length,front-.06,
                    .15+(3-j)*.31,grade+.015,grade+(j+1)*.095,'#b2a498')
    number_sign(h,plane,8,.391*length,front+.44,grade+.39,.134*length,height*.40)
    street_wall(h)
    h.note('외관 사진',SCHOOL+'campus9-1.jpg | '+HISTORY+' | '+FIELD_PHOTOS)
    h.note('출입동','운동장과 같은 높이에 올라온 8호관 출입동만 지도에서 보임. 정면 유리와 차양 대 기둥 비례는 2025년 사진. 코어의 후방 깊이와 차양 실측 높이 모름.')


def build(h):
    if h.key=='H6':
        sixth(h)
    elif h.key=='H8':
        eighth(h)
    else:
        return
    from roof68 import build as roof_details
    roof_details(h)

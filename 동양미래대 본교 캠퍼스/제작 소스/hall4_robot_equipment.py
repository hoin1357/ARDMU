"""The three bench-mounted arms and computer stations visible through window 85."""

from math import cos, pi, sin


def workbench(s, x, y):
    s.box("로봇 작업대 하부", x, y, .08, .66, .66, .65, "chalk")
    s.box("로봇 작업대 검은 받침", x, y, .032, .63, .63, .062, "black")
    s.box("로봇 작업대 상판", x, y, .73, .69, .69, .039, "white")
    s.box("제어함 덮개", x, y-.334, .16, .59, .014, .51, "chalk")
    s.box("제어함 손잡이", x+.17, y-.347, .58, .10, .016, .023, "steel")
    for i in range(5):
        s.box("제어함 환기구", x+.15, y-.344, .28+i*.024, .13, .012, .010, "steel")


def arm(s, x, y):
    # The shoulder stands upright; the forearm turns across the bench and the
    # short wrist hangs downward. The repeated dark joints are distinct from
    # the grey metal collars and the light tool at the end.
    s.rod("로봇 고정판", (x,y,.769), (x,y,.814), .143, "metal", sides=16)
    s.rod("로봇 회전대", (x,y,.814), (x,y,.975), .112, "black", sides=16)
    s.rod("로봇 회전대 링", (x,y,.912), (x,y,.938), .115, "steel", sides=16)
    shoulder=(x,y,.995)
    elbow=(x+.085,y+.025,1.69)
    wrist=(x+.565,y+.025,1.66)
    s.rod("로봇 상완", shoulder, elbow, .071, "steel", sides=12)
    s.rod("로봇 수평 팔", elbow, wrist, .065, "steel", sides=12)
    for center,radius in ((shoulder,.113),(elbow,.097),(wrist,.074)):
        a,b,z=center
        s.rod("로봇 회전 관절", (a,b-.08,z), (a,b+.08,z), radius, "black", sides=16)
        s.rod("관절 앞 원판", (a,b-.084,z), (a,b-.079,z), radius*.78, "steel", sides=16)
    for dx in (.14,.43):
        s.rod("전완 보호 링", (x+dx,y+.025,1.69-(dx-.085)*.0625),
              (x+dx+.024,y+.025,1.69-(dx-.061)*.0625), .074, "metal", sides=12)
    a,b,z=wrist
    s.rod("로봇 손목", (a,b,z), (a,b,1.465), .041, "black", sides=12)
    s.rod("로봇 도구 끝", (a,b,1.394), (a,b,1.477), .048, "metal", sides=12)
    for side in (-1,1):
        s.box("로봇 집게", a+side*.025,b,1.344,.013,.024,.055,"black")
    # A short loose lead hangs below each horizontal link in the photo.
    path=[(x+.30,y+.068,1.651), (x+.30,y+.067,1.465),
          (x+.34,y+.066,1.419), (x+.413,y+.066,1.412),
          (x+.482,y+.063,1.432), (a,b+.032,1.503)]
    for p,q in zip(path,path[1:]):
        s.rod("로봇 케이블",p,q,.009,"black",sides=5)


def monitor_desk(s, x, y):
    s.box("컴퓨터 책상 상판", x,y,.722,.79,.52,.044,"white")
    for dx in (-.35,.35):
        s.box("컴퓨터 책상 다리",x+dx,y,.045,.043,.44,.68,"chalk")
        s.box("컴퓨터 책상 발",x+dx,y,.022,.067,.48,.039,"metal")
    s.box("모니터 받침",x,y+.06,.766,.25,.151,.022,"metal")
    s.box("모니터 스탠드",x,y+.087,.787,.052,.047,.134,"metal")
    s.box("모니터 테두리",x,y+.077,.895,.555,.040,.313,"black")
    s.box("모니터 화면",x,y+.054,.913,.530,.008,.280,"lounge_frame")
    s.box("모니터 아래 테",x,y+.052,.897,.55,.009,.013,"metal")
    s.box("작업대 키보드",x-.044,y-.104,.767,.329,.116,.019,"black")
    s.box("작업대 마우스",x+.213,y-.105,.767,.047,.071,.026,"lounge_frame")


def chair(s, x, y):
    s.box("실습실 의자 좌판",x,y,.420,.381,.328,.055,"black")
    s.box("실습실 의자 등판",x,y-.151,.508,.369,.044,.239,"lounge_frame")
    s.rod("의자 등 지지대",(x,y-.13,.44),(x,y-.157,.59),.019,"steel",sides=8)
    s.rod("의자 중심 기둥",(x,y,.116),(x,y,.418),.026,"metal",sides=8)
    for i in range(5):
        ang=2*pi*i/5
        tip=(x+.21*cos(ang),y+.21*sin(ang),.066)
        s.rod("의자 받침살",(x,y,.135),tip,.015,"steel",sides=6)
        s.rod("의자 바퀴",(tip[0]-.011,tip[1],.035),(tip[0]+.011,tip[1],.035),
              .032,"black",sides=8)


def populate(s):
    # Separate near, middle and rear work surfaces retain their own parallax.
    for x,y in ((-14.92,2.63),(-13.84,3.68),(-12.78,4.72)):
        workbench(s,x,y)
        arm(s,x,y)
        monitor_desk(s,x+.69,y-.26)
        chair(s,x+.67,y-.65)

"""Guard booth and raised arm visible at the fork in the August 2026 roadview."""
import math
import bpy
from street_gate_approaches import solid, part

SOURCE='https://map.kakao.com/?panoid=1213084044&pan=310&tilt=1&zoom=0'
def apply(roots):
    land=roots['LAND']
    if land.get('정문 굽이 안내실'):return
    from campus_driveway import upper_z
    x,y=90.32,47.64
    # In the ortho the booth stands on the eastern end of the planting island.
    z=upper_z(x,49.62)
    def ring(rx,ry):
        return [(x+rx*math.cos(i*math.tau/24),y+ry*math.sin(i*math.tau/24)) for i in range(24)]
    def layer(label,rx,ry,bottom,height,color,role='facade_detail'):
        return solid(land,'정문 굽이 안내실 · '+label,ring(rx,ry),z+bottom,height,color,SOURCE,role)
    layer('석재 하단',1.23,.97,-.52,1.05,'917a68','walk_fixture')
    layer('낮은 원형 석재 턱',1.27,1.01,.52,.12,'ab9484')
    layer('은회색 하부',1.07,.84,.64,.30,'a1a29c')
    layer('앞쪽 창',1.06,.84,.94,.97,'526567')
    layer('창 위 금속 마감',1.08,.86,1.90,.29,'b8bab5')
    layer('지붕 테두리',1.22,.99,2.19,.11,'77695f')
    for angle in [-1.40,-.77,-.12,.48,1.08,1.69,2.27,2.91]:
        px=x+1.06*math.cos(angle);py=y+.84*math.sin(angle)
        q=[(px-.020,py-.025),(px+.020,py-.025),(px+.020,py+.025),(px-.020,py+.025)]
        solid(land,'정문 굽이 안내실 · 창틀',q,z+.91,1.015,'aeafab',SOURCE,'facade_detail')
    # The arm is upright in the roadview; it does not span the public path.
    bx,by=92.02,48.16;bz=upper_z(bx,by)
    def box(name,rx,ry,b,h,colour,role='facade_detail'):
        ring=[(bx-rx,by-ry),(bx+rx,by-ry),(bx+rx,by+ry),(bx-rx,by+ry)]
        solid(land,'정문 오르막 차단기 · '+name,ring,bz+b,h,colour,SOURCE,role)
    box('황색 받침',.19,.22,-.16,.93,'d8ab50','walk_fixture')
    box('세워진 차단봉',.042,.041,.77,3.30,'efeee4')
    for h in (1.15,1.95,2.75,3.55):
        box('적색 띠',.044,.043,h,.34,'b6413f')
    land['정문 굽이 안내실']=SOURCE

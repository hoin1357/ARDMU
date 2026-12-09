"""Needle-bearing branch pads and asymmetric deciduous crowns, in registered envelopes."""
from math import cos, sin, sqrt, tau

from mathutils import Vector


def along(angle, height=0):
    return Vector((cos(angle),sin(angle),height))


def leaf_fan(mesh, base, axis, width, length, rng, slot, roll):
    start=len(mesh.slots)
    mesh.spray(base,axis,width,length,rng.randrange(4),roll,rng.uniform(.04,.19))
    mesh.slots[start:]=[slot]*(len(mesh.slots)-start)


def tuft(mesh,rng,center,major,minor,rx,ry,depth):
    # Only the compact needle cushions are dense. Each little curved fan has
    # a photographic silhouette, an uneven contour, and space under its branch.
    cell=rng.randrange(4)
    def tex(u,v):
        return ((cell%2+.008+.984*u)*.5,(cell//2+.008+.984*v)*.5)
    points=[];uv=[]
    for v in (-1.,0.,1.):
        for u in (-1.,0.,1.):
            drop=(u*u*.73+v*v*.59)*depth
            points.append(center+major*(u*rx)+minor*(v*ry)+Vector((0,0,depth-drop)))
            uv.append(tex((u+1)*.5,(v+1)*.5))
    first=mesh.add(points)
    for j in (0,1,3,4):
        ids=(j,j+1,j+4,j+3)
        mesh.face(tuple(first+k for k in ids),[uv[k] for k in ids],3,True)


def pad(mesh,rng,center,angle,rx,ry,rz,slot):
    """Make a branch fan with needles at the ends, including the lower silhouette."""
    major=along(angle)
    minor=along(angle+tau/4)
    phase=rng.uniform(0,tau)
    if slot==2:
        # The 2025 near view resolves a domed crown of needle fans at each
        # twig end. These small overlapping folds sit under the exposed tips.
        for j in range(7):
            a=phase+2.39996*j
            rr=.56*sqrt(j/6)
            point=center+major*(rx*rr*cos(a))+minor*(ry*rr*sin(a))
            point.z+=rz*(.12+.45*(1-rr*rr))
            tuft(mesh,rng,point,major,minor,rx*rng.uniform(.41,.59),ry*rng.uniform(.41,.56),rz*.57)
    count=round(min(64,max(19,18+(rx+ry)*11))*(1.38 if slot==2 else 1))
    # Needles in a pruned pine collect on many twig tips. An open, crossed set of
    # shoots can show the branch underneath; solid ellipsoids hide that feature.
    for j in range(count):
        turn=phase+2.39996*j+rng.uniform(-.16,.16)
        radius=sqrt((j+.55)/count)
        longitudinal=cos(turn)*rx
        lateral=sin(turn)*ry
        shoot=major*longitudinal+minor*lateral
        pos=center+shoot*(radius*.90)
        pos.z+=rz*(.12+.64*(1-radius*radius)+rng.uniform(-.15,.17))
        az=angle+rng.uniform(-.56,.56) if radius<.31 else angle+turn+rng.uniform(-.52,.52)
        if slot==2:
            # Broad but low pads. A steep upward-facing spray spans the next
            # tier and turns a pruned pine into a continuous cone in perspective.
            slope=rng.uniform(-.14,.33)
            scale=max(.13,(rx+ry)*rng.uniform(.19,.31))
            lean=rng.choice((-1,1))*rng.uniform(.28,1.0)
        else:
            slope=rng.uniform(.22,1.22) if j%5 else rng.uniform(-.38,.23)
            scale=max(.16,(rx+ry)*rng.uniform(.22,.39))
            lean=rng.uniform(-1.48,1.48)
        leaf_fan(mesh,pos,along(az,slope),scale*rng.uniform(.88,1.14),scale*1.15,rng,slot,lean)


def model(mesh,rng,center,radius,profile):
    rx,ry,rz=radius
    bottom=center.z-rz
    height=2*rz
    phase=rng.random()*tau
    slot=1 if profile=='broad' else 2
    def pos(a,r,h):
        return Vector((center.x+rx*r*cos(a),center.y+ry*r*sin(a),bottom+height*h))
    # Trunks under the observed crown cannot be positioned from the overhead
    # images. Restrict the branch skeleton to the measured canopy envelope.
    if profile=='evergreen':
        levels=((.11,.62,.32,4),(.30,.59,.32,4),(.49,.46,.31,4),(.66,.38,.26,3),
                (.82,.23,.20,3),(.95,.06,.14,2))
        stem_curve=((.05,.04),(.36,.055),(.62,.07),(.87,.02),(.97,.025))
    elif profile=='layered':
        levels=((.14,.55,.40,3),(.43,.51,.40,3),(.70,.34,.39,3),(.93,.075,.26,2))
        stem_curve=((.075,.055),(.30,.16),(.53,.14),(.74,.035),(.88,.08))
    else:
        # Broadleaf tree crowns have offset primary forks, rather than a stair-step profile.
        levels=((.21,.51,.39,3),(.32,.58,.37,5),(.49,.58,.40,5),(.64,.46,.38,5),(.81,.25,.35,4))
        stem_curve=((.10,.08),(.34,.12),(.64,.09),(.80,.02))
    leading=[pos(phase+1.75*i,r,z) for i,(z,r) in enumerate(stem_curve)]
    thickness=min(rx,ry)*(.043 if profile=='evergreen' else .037)
    mesh.stem(leading,[thickness*(1-.91*i/(len(leading)-1)) for i in range(len(leading))],7)
    for j,(h,spread,span,count) in enumerate(levels):
        for k in range(count):
            a=phase+j*1.97+tau*k/count+rng.uniform(-.23,.23)
            z=h+rng.uniform(-.018,.018) if slot==2 else h+rng.uniform(-.033,.033)
            # Project a fork first outward, then upward into a pad. Some branches
            # have a counter-sweeping twig, seen especially beneath the low Korean topiary.
            branch=pos(a,max(.025,spread*.095),max(.105,z-.065))
            elbow=pos(a+rng.uniform(-.24,.24),spread*.53,max(.08,z-.058))
            tip=pos(a,spread*rng.uniform(.88,1.12),z)
            thick=thickness*(.56 if j<len(levels)-2 else .31)
            mesh.stem((branch,elbow,tip),(thick,thick*.58,thick*.16),5)
            longitudinal=rx*span*rng.uniform(.83,1.09)
            lateral=ry*span*rng.uniform(.88,1.10)
            pad_z=min(height*(.068 if slot==2 else .103),(longitudinal+lateral)*.34)
            for side in (-1,1):
                root=elbow.lerp(tip,rng.uniform(.57,.78))
                bud=tip+along(a+side*rng.uniform(.60,.96))*min(longitudinal,lateral)*.64
                bud.z+=pad_z*rng.uniform(.11,.52)
                mesh.stem((root,bud),(thick*.32,thick*.055),4)
            pad(mesh,rng,tip,a,longitudinal,lateral,pad_z,slot)

"""Solid signs and mounted print details for the Building 8 lobby and gallery."""
from survey_model_details import at, lettering, plaque


def printed_fixture(s,key,u,v,z,w,h,normal,kind):
    def board(mat,x=0,y=0,width=1,height=1,depth=0,thickness=.012):
        plaque(s,key,*at(u,v,z,normal,x*w,y*h,depth),width*w,height*h,normal,mat,thickness)

    def text(content,mat,x=0,y=0,width=1,height=1,depth=.004):
        lettering(s,key,*at(u,v,z,normal,x*w,y*h,depth),width*w,height*h,normal,content,mat)

    def disc(x,y,r,mat,depth=.004):
        p=at(u,v,z,normal,x*w,y*h,depth)
        q=at(u,v,z,normal,x*w,y*h,depth+.004)
        s.rod(key,p,q,r,mat,sides=12)

    if kind=="h8f1_stair_sign":
        board("steel",thickness=.025)
        text("‹   6호관 | 강당","sign_white",-.36,.18,.25,.58)
        text("1F","sign_white",0,.10,.15,.79)
        text("화장실   승강기   ›","sign_white",.34,.18,.28,.58)
    elif kind=="h8f1_recycling_labels":
        for idx,word in enumerate(("플라스틱","종이류","일반쓰레기")):
            x=(idx-1)/3
            board("sign_white",x,.02,.30,.94)
            text(word,"black",x,.13,.27,.73)
    elif kind.startswith("h8f1_history_"):
        section=int(kind.rsplit("_",1)[1])
        board("sign_white",thickness=.014)
        first=section==1
        if first:
            board("blue",-.32,0,.34,1,.002,.002)
            text("연혁","sign_white",-.31,.61,.26,.20,.006)
        left=-.145 if first else -.47
        span=.47-left
        board("blue",left+span/2,.382,span,.018,.004,.002)
        count=3 if first else 5
        for i in range(count):
            x=left+span*(i+.24)/count
            # Medallions are individually mounted. Their interior print is
            # below legibility in the source, so retain its shape and value.
            for row in range(2):
                mid=.22 if row==0 else .60
                xx=x+(.019 if not row else 0)
                board("base",xx,.246 if not row else .40,.0014,.135 if not row else .155,.003,.002)
                disc(xx,mid,min(w/count*.105,h*.069),("base","steel","lounge_back")[(i+section+row)%3])
                for j in range(3):
                    board("base",xx+.046,mid+.027-j*.038,.036-j*.005,.005,.005,.002)
    elif kind=="h8f1_notice":
        board("chalk",thickness=.018)
        board("blue",0,.915,.99,.065,.003,.002)
        for x,y,width,height,color in ((-.31,.22,.15,.49,"sign_plum"),(-.10,.29,.12,.44,"poster"),
                                       (.12,.15,.20,.63,"sign_white"),(.30,.23,.11,.51,"steel")):
            board(color,x,y,width,height,.006,.003)
            for j in range(4):
                board("sign_white" if color in ("steel","sign_plum") else "base",
                      x,y+height*.73-j*.054,width*(.67-.08*j),.010,.010,.002)
    elif kind=="h8f1_firebox":
        board("metal",thickness=.025)
        board("steel",0,.016,.945,.70,.004,.012)
        disc(-.18,.84,min(w,h)*.12,"red",.025)
        disc(.22,.84,min(w,h)*.055,"sign_red",.022)
        text("소화전","black",0,.30,.38,.12,.022)
    elif kind=="h8f1_intercom":
        board("sign_white",thickness=.024)
        for j in range(8):
            board("base",0,.70+j*.025,.68,.009,.004,.002)
        board("black",0,.17,.39,.15,.005,.006)
    elif kind.startswith("h8f1_stripe_"):
        board("poster")
        # Stripes clipped to the rectangular adhesive sign.
        for j in range(-1,8):
            a=(j*.19-.74)
            ring=[(a,0),(a+.075,0),(a+.48,1),(a+.405,1)]
            for bound,sign in ((-.5,1),(.5,-1)):
                out=[]
                for p,q in zip(ring,ring[1:]+ring[:1]):
                    d0=(p[0]-bound)*sign;d1=(q[0]-bound)*sign
                    if d0>=0:out.append(p)
                    if (d0>=0)!=(d1>=0):
                        t=d0/(d0-d1)
                        out.append((bound,p[1]+(q[1]-p[1])*t))
                ring=out
            if len(ring)>=3:
                pts=[at(u,v,z,normal,x*w,y*h,.004) for x,y in ring]
                for i in range(1,len(pts)-1):
                    s.face(key,[pts[0],pts[i],pts[i+1]],"sign_rose")
        if kind.endswith("left"):
            board("sign_white",0,.46,.27,.12,.007,.002)
            text("출입 금지","black",0,.475,.22,.08,.009)
    elif kind=="h8f1_anniversary_visible":
        board("blue",thickness=.017)
        text("60년","sign_white",.17,.55,.53,.12)
        text("미래","sign_white",.16,.40,.56,.14)
        for i,c in enumerate(("sign_plum","green","sign_peach")):
            board(c,0,.19+i*.02,.97,.019,.003,.002)
    elif kind=="h8f1_expo_stand":
        board("chalk",thickness=.016)
        board("blue",-.23,.04,.19,.81,.003,.002)
        for i in range(3):
            board("steel",.14,.20+i*.050,.29-i*.046,.013,.004,.002)
    else:
        return False
    return True

"""Articulated, photographed doors. All dimensions are local metres.

Geometry stays in campus coordinates in the native model. A shared hinge in
viewer world coordinates lets the runtime move a leaf's glass, frame and handle
together even after glTF batching has separated their materials.
"""
import json
import math

from survey_geometry import Space


def world_hinge(space,u,v,sill):
    x,y,z=space.world(u,v,sill)
    return [x,z,-y]


def frame(space,u,v,normal,width,height,key,side,leaf,glass,*,sill=0,
          opening_width=None,leaves=2,motion="swing",opened=False):
    nx,ny=normal
    tx,ty=-ny,nx
    span=opening_width if opening_width is not None else width
    span=min(span,width)
    label=space.title+" "+key

    def box(part,t,bottom,w,h,depth,mat,n=0):
        # Portal wall normals coincide with an axis in the author's local frame.
        space.box(part,u+tx*t+nx*n,v+ty*t+ny*n,sill+bottom,
                  depth if nx else w,w if nx else depth,h,mat)

    fixed=label+" 고정 문틀"
    for t in (-width/2,width/2):
        box(fixed,t,0,.052,height+.05,.14,"metal")
    box(fixed,0,height,width+.07,.055,.14,"metal")
    for sign in (-1,1):
        sidewidth=(width-span)/2
        if sidewidth<.04:continue
        count=max(1,round(sidewidth/1.18));cell=sidewidth/count
        for col in range(count):
            at=sign*(span/2+(col+.5)*cell)
            box(fixed,at,.04,cell-.038,height-.061,.016,"glass")
            box(fixed,at,1.02,cell,.027,.045,"metal")
            box(fixed,sign*(span/2+col*cell),0,.047,height,.092,"metal")
        box(fixed,sign*(span/2+sidewidth/2),.015,sidewidth,.041,.082,"metal")
    for sign in ((-1,1) if leaves==2 else (-1,)):
        moving=label+(" 왼쪽 문짝" if sign==-1 else " 오른쪽 문짝")
        w=span/leaves
        hinge=sign*span/2
        center=hinge-sign*w/2
        meta={"survey_door_key":key,"survey_door_side":side,"survey_door_leaf":sign,
              "survey_door_pivot":world_hinge(space,u+tx*hinge,v+ty*hinge,sill)}
        if motion=="slide":
            # A sliding panel clears its own opening tangentially.
            dx=sign*(w-.035)*tx; dy=sign*(w-.035)*ty
            meta["survey_door_slide"]=[space.cs*dx-space.sn*dy,-space.sn*dx-space.cs*dy]
        else:
            meta["survey_door_angle"]=math.radians(93)*sign*(1 if side=="outer" else -1)
        space.part_properties[moving]=meta
        material="glass" if glass else leaf
        box(moving,center,.048,w-.085,height-.102,.020 if glass else .047,material)
        stile="metal" if glass else ("oak" if leaf=="wood" else "steel")
        for t in (center-w/2+.029,center+w/2-.029):
            box(moving,t,.03,.048,height-.049,.067,stile)
        for z,h in ((.031,.065),(height-.07,.065)):
            box(moving,center,z,w-.012,h,.068,stile)
        latch=hinge-sign*(w-.12)
        if glass:
            box(moving,center,1.005,w-.089,.032,.052,"metal")
        for face in (-1,1):
            box(moving,latch,.89,.025,.32,.027,"steel",face*.079)
            for z in (.9,1.18):
                box(moving,latch,z,.032,.028,.072,"metal",face*.052)
    heading=math.degrees(math.atan2(ny,nx))
    return dict(key=key,inner=[u,v,heading],width=span,previewWidth=width,height=height,sill=sill,
                mode=motion,leaves=leaves,opened=opened)


def moving_door(space,u,v,normal,width,height,leaf,glass,passage_id,
                opened,motion,leaves,sill):
    if not passage_id:
        return False
    if passage_id in space.door_entries:
        raise ValueError("Duplicate door in "+space.level+": "+passage_id)
    # A wide glazed lobby frontage has fixed lights beside its centre pair.
    # The view remains transparent when standing inside or outside the doorway.
    from survey_facade_doors import DOORS
    if passage_id in DOORS:
        clear=min(width,DOORS[passage_id][4])
    else:
        clear=min(width,2.18) if glass and width>3.1 else width
    entry=frame(space,u,v,normal,width,height,passage_id,"inner",leaf,glass,
                sill=sill,opening_width=clear,leaves=leaves,motion=motion,opened=opened)
    space.aperture(u,v,normal,width+.01,sill,height+.008)
    space.door_entries[passage_id]=entry
    return True


def outdoor_specs(space,portals):
    """Associate a real indoor plane with each authored outside destination."""
    remaining=dict(space.door_entries)
    for portal in portals:
        if space.level in ("inside8f2","inside8f3","threshold1"):
            opening=portal.pop("opening",None)
            if opening is None:
                opening=[2.12,1.60,-90] if space.level=="threshold1" else [0,-1.62,90]
            u,v,heading=opening[:3]
            clear=opening[3] if len(opening)>3 else (1.76 if space.level=="threshold1" else 2.)
            inner_angle=space.angle+math.radians(heading)
            x,y,z=space.world(u,v,0)
            portal.update(key=space.level+"-landing",mode="passage",inner=[u,v,heading],
                          width=clear,height=2.65,outer=[x,z,-y,math.pi*1.5-inner_angle],outerWidth=clear)
            continue
        key=portal.get("key")
        if key is None:
            candidates=[(math.dist(entry["inner"][:2],portal["at"][:2]),k)
                        for k,entry in remaining.items()]
            if candidates and min(candidates)[0]<3.5:key=min(candidates)[1]
        if key not in remaining:
            raise ValueError(f"{space.level}: no physical door for {portal['label']}")
        portal.update(remaining.pop(key))
    return list(remaining.values())


def finish_exteriors(roots):
    """Prepare the old facade once, then add a matching swing leaf on its face."""
    from survey_facade_doors import prepare
    entries=[]; plans=[]
    for owner,root in roots.items():
        for obj in list(root.children):
            serialized=obj.get("survey_plan")
            if not serialized:continue
            plan=json.loads(serialized)
            room=Space(roots,owner,plan["label"],tuple(plan["origin"]),
                       math.degrees(plan["angle"]),plan["id"])
            plans.append((obj,plan))
            for entry in plan["doors"]:
                if entry.get("mode")!="passage":entries.append((room,entry))
    prepare(roots,entries)
    owners={root.name:owner for owner,root in roots.items()}
    for room,entry in entries:
        x,y,z,yaw=entry["outer"]
        # Rotating the local +v axis to the Three.js outward heading.
        space=Space(roots,owners[room.root.name],"외부 출입문",(x,-z,y),math.degrees(-yaw))
        frame(space,0,0,(0,1),entry["outerWidth"],entry["height"],entry["key"],
              "outer","glass",True,leaves=entry["leaves"],motion=entry["mode"])
        space.finish()
    for obj,plan in plans:
        obj["survey_plan"]=json.dumps(plan,ensure_ascii=False,separators=(",",":"))
    print("Facade doorways",len(entries),flush=True)

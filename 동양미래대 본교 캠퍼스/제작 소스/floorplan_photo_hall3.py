"""Photo registration of the third building in local plan metres."""


def apply(plan):
    # Photo 16: fit jambs at the head and sill of both glazed banks. Using
    # 2.15 m clear height, the operable centre pairs are 1.74 / 1.72 m wide;
    # the sidelights stay at the threshold when the leaves open.
    front = sorted((d for d in plan["doors"] if d["orient"] == "H" and d["y"] == 3),
                   key=lambda d: d["x"])
    banks = [(48.76, 3.24, 1.74), (52.62, 3.24, 1.72)]
    for door, (x, _, width) in zip(front, banks):
        door.update(x=x, w=width, headHeight=2.15, transomTop=2.62, access="entrance")
    pier = next(c for c in plan["columns"] if c["y"] == 3)
    pier.update(x=50.69, w=.62)
    # Keep the outer 8 m bay fixed to the campus shell. The end returns and
    # centre pier frame two independent banks. split_walls cuts their leaves.
    front_wall = next(w for w in plan["walls"]
                      if w["kind"] == "glass" and w["y1"] == w["y2"] == 3)
    segments = [(46.60, 47.14, "ext"), (47.14, 50.38, "glass"),
                (51.00, 54.24, "glass"), (54.24, 54.60, "ext")]
    where = plan["walls"].index(front_wall)
    plan["walls"][where:where+1] = [dict(front_wall,x1=a,x2=b,kind=k) for a,b,k in segments]
    # Photo 15: the middle two leaves cover about 44% of the 4.2 m bay;
    # the narrow transom continues over the fixed sidelights. Its head is
    # about 1.16 times leaf height. The taller front transom is from photo 16.
    rear = next(d for d in plan["doors"] if d["orient"] == "H" and d["y"] == 24)
    rear.update(w=1.84, headHeight=2.15, transomTop=2.49, access="entrance")
    for wall in plan["walls"]:
        if wall["kind"] == "glass" and wall["y1"] == wall["y2"] and wall["y1"] in (3, 24):
            wall.update(transomBase=2.15, windowTop=2.62 if wall["y1"] == 3 else 2.49)
    for mat,(x,_,_) in zip(sorted((f for f in plan["furniture"] if "정문 대형 현관 매트" in f["name"]),
                                    key=lambda f: f["x"]), banks):
        mat["x"] = x

    # Photos 20 and 21: a second, glazed inner bank at the 2H-side exit.
    # Projecting the base of the blue doorway along the same wall puts the
    # nearest hinge roughly 0.8 m past its east jamb (plan x=95.89).
    # This door stays in the H3 level; the outdoor transition is at x=101.4.
    plan["walls"].append(dict(x1=96.7, y1=11.3, x2=96.7, y2=13.7, kind="int"))
    plan["doors"].append(dict(x=96.7, y=12.5, orient="V", kind="double", side=1,
                              w=2.20, headHeight=2.15, access="entrance", source="photo",
                              photoRole="h3-east-inner"))

    # The official map locates the end stairs. Neither the photos nor the
    # film locate a doorway through these two continuous corridor walls.
    # Keep the portal slots for saved indices, without cutting the walls.
    for door in plan["doors"]:
        if door.get("inferred") and (door["x"], door["y"]) in ((2.4, 13.7), (98.7, 13.7)):
            door["sealed"] = True

    # The map shows a 2 m restroom entrance and the central partition
    # starting 1.8 m behind it. End the public view at that partition line.
    # The closed backing is a modelling boundary for the unsurveyed rooms.
    washroom = next(z for z in plan["zones"] if "장애인 화장실" in z["name"])
    plan["walls"].append(dict(x1=washroom["x"], y1=15.5, x2=washroom["x"]+washroom["w"],
                              y2=15.5, kind="int"))
    plan["furniture"] = [f for f in plan["furniture"] if f["kind"] != "restroom"]

    # Register the west wall and first nosing to the existing stair entrance.
    # Photo 17 gives ten visible risers. With the plan's 165 mm riser and the
    # phone lens, the best fit is a 3.09 m bay and 247 mm going. Following the
    # left wall to the rear window puts its face about 7.4 m after the first nose.
    flight = plan["stairs"][0]
    flight.update(w=3.10, h=7.64, risers=10, going=.25)
    right_wall = 49.76
    for wall in plan["walls"]:
        if (wall["x1"],wall["y1"],wall["x2"],wall["y2"]) == (50.6,13.7,50.6,24.0):
            wall.update(x1=right_wall,x2=right_wall)
        elif wall["kind"] == "int" and (wall["x1"],wall["y1"]) == (50.6,13.7):
            wall["x1"] = right_wall
    for zone in plan["zones"]:
        if zone["name"].startswith("중앙 계단실"):
            zone.update(w=round(right_wall-zone["x"],2), h=8.24)
        elif zone["name"].startswith("중앙 코어(INFORMATION"):
            east = zone["x"] + zone["w"]
            zone.update(x=right_wall, w=round(east-right_wall,2))
    # The archived photo mesh supplies this opaque two-pane window, sill and
    # seat bank. The frame/lining is also a true solid in the walking mesh.
    plan["walls"].append(dict(x1=46.5,y1=21.94,x2=right_wall,y2=21.94,kind="int",
                              stairLandingWindow=True))
    seat = next(f for f in plan["furniture"] if f["name"]=="계단 중간참 5~6석 연결 의자")
    seat.update(x=47.0,y=18.86)

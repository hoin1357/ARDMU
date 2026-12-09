"""Locate the club corridor's roof exit against the photographed end wall."""


def apply(plan):
    if plan["id"] != "4h-6f":
        return
    # At 3.5–6.0 s the west opening has two mint-framed leaves between
    # narrow sidelights. A 2.18 m door head gives about 0.95 m per leaf.
    # The rest of this six-metre stair bay is a solid corridor wall.
    stair = next(d for d in plan["doors"] if (d["x"], d["y"]) == (9.5, 26.8))
    stair.update(kind="double", w=1.90, access="stair", frameFinish="#96aa94",
                 photoRole="club-central-stair")
    bank = next(w for w in plan["walls"] if (w["x1"], w["y1"], w["y2"]) == (9.5, 24, 30))
    left, right = stair["y"] - stair["w"]/2 - .40, stair["y"] + stair["w"]/2 + .40
    i = plan["walls"].index(bank)
    plan["walls"][i:i+1] = [dict(bank, y2=left, kind="int"),
                             dict(bank, y1=left, y2=right, frameFinish="mint",
                                  windowTop=2.18, sillHeight=.045),
                             dict(bank, y1=right, kind="int")]

    # 4호관 6층 취미동아리.mp4, 19.875 s, 378 x 672 reference.
    # At the threshold, the right leaf spans ~90 pixels, and the wall
    # between its jamb and the east corridor corner spans ~80 pixels.
    # Keep the drawn 2.60 m corridor. The west jamb is almost flush.
    door = next(d for d in plan["doors"] if d["orient"] == "H" and d["y"] == 51.5)
    old_x = door["x"]
    door.update(x=10.46, w=1.80, access="entrance", photoRole="club-roof-door")
    # The recorded route passes through the west leaf of this bank.
    for point in plan["route"]:
        if point == [old_x, door["y"]]:
            point[0] = round(door["x"] - door["w"] / 4, 2)

    # At 22.375 s, the end of the plank strip projects to ~165 pixels
    # beside a door frame ~175 pixels high (drawn head height 2.18 m).
    # Keep the recorded west-leaf approach on the boards. Gravel strips
    # and the screens behind them follow the same plank edges.
    deck_left, deck_right, drain = 9.95, 12.05, .55
    rail_west, rail_east = deck_left-drain, deck_right+drain
    for zone in plan["zones"]:
        name = zone["name"]
        # The camera stays inside the south exit. Keep the drawn fifth-floor
        # roof visible, without assigning its unknown level to the 6F walk.
        if name.startswith(("남측 옥상 여백", "5층 평지붕 옥상", "북측 옥상")):
            zone["displayOnly"] = True
        if "옥상 목재 데크 브리지" in name:
            zone.update(x=deck_left, w=round(deck_right-deck_left, 2))
        elif name.startswith("서측 자갈 배수로"):
            zone.update(x=rail_west)
        elif name.startswith("동측 자갈 배수로"):
            zone.update(x=deck_right)
        elif name.startswith("북측 옥상 (데크 서측"):
            zone["w"] = round(rail_west-zone["x"], 2)
        elif name.startswith("북측 옥상 · 실외기"):
            east = zone["x"]+zone["w"]
            zone.update(x=rail_east, w=round(east-rail_east, 2))
    for wall in plan["walls"]:
        if {wall["y1"],wall["y2"]} != {51.5,58.5} or wall["x1"]!=wall["x2"]:
            continue
        if wall["x1"] in (9.2,13.2):
            x = rail_west if wall["x1"] == 9.2 else rail_east
            wall.update(x1=x, x2=x, photoRole="club-deck-screen")

    # Looking into the stair core at 31.250 s, the narrower west panel
    # stays shut. The opening to its right is about 2.6 times wider.
    deck_center = (deck_left+deck_right)/2
    panel, clear = .40, 1.05
    jamb = deck_center-(panel+clear)/2
    gate = next(d for d in plan["doors"] if d["orient"] == "H" and d["y"] == 58.5)
    gate.update(x=round(jamb+panel+clear/2,3), w=clear, kind="swing", hinge=1,
                access="entrance", photoRole="club-core-door", fixedPanelWidth=panel)
    for point in plan["route"]:
        if point[1] == 58.5:
            point[0] = gate["x"]

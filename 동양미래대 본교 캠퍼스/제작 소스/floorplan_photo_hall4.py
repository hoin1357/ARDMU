"""Ground-floor lobby geometry in local drawing metres, registered to photo 82."""


def apply(plan):
    if plan["id"] != "4h-1f":
        return

    # Four leaves, two distinct pairs of handles and a central mullion are
    # visible in photo 82. The two exterior survey records give their widths
    # and the 1.79 m centre spacing. Preserve unrelated drawing door indices.
    south = next(d for d in plan["doors"] if d["x"] == 23.57 and d["orient"] == "V")
    south.update(y=26.77, w=1.58, headHeight=2.34, access="entrance",
                 routeKey="h4-plaza", source="photo-82")
    north = dict(south, y=28.56, w=1.80, routeKey="h4-plaza-east")
    plan["doors"].append(north)

    # The marble notice wall returns into the north side of the lobby. The
    # floor edge seen in photo 82 intersects the door plane just beyond the
    # north bank. Back-projection against the two door jambs puts its visible
    # face at y≈29.9, with the near return around x≈17.5. The outer envelope
    # and the measured corridor-to-room wall at y31.49 remain in place.
    plan["walls"].extend([
        dict(x1=17.55, y1=31.49, x2=17.55, y2=29.95, kind="int"),
        dict(x1=17.55, y1=29.95, x2=23.57, y2=29.95, kind="int"),
    ])
    # 37.25–37.75 s: the directory wall continues to the first nosing.
    # The drawing paints the whole core walkable, including a blind strip
    # between its south partition and the stair. Preserve the 3 m treads and
    # rear route; the plaster return closes this unfilmed wall cavity.
    stair_south = plan["stairs"][0]["y"]
    outer_y = stair_south - .06
    plan["walls"].extend([
        dict(x1=.76, y1=outer_y, x2=9.35, y2=outer_y, kind="int"),
        dict(x1=9.35, y1=23.83, x2=9.35, y2=outer_y, kind="int"),
    ])
    plan["zones"].append(dict(x=.76, y=23.83, w=8.59, h=outer_y-23.83,
                              type="unseen", name="중앙계단 남측 마감벽 뒤", walkable=False))

    # 38.5–39.0 s: the passage right of the orange sign descends, then
    # levels out against the field exit glazing. Rectified horizontal rails
    # put the sloping part at 30–40% of the 8.14 m run and the fall around
    # 1.52 rail heights. Tread count and absolute height remain unmeasured.
    rear = plan["stairs"][1]
    rear.update(x=.76, y=29.11, w=8.14, h=2.32, label="운동장 후문 하행 및 하단참",
                photoRole="field-exit", landingZ=-1.36, risers=9, going=.30)
    for door in plan["doors"][1:3]:
        door.update(thresholdZ=rear["landingZ"], leafStyle="field-exit")
    for wall in plan["walls"]:
        if (wall["kind"] == "int" and wall["y1"] == wall["y2"] == 31.49
                and wall["x1"] == .76 and wall["x2"] == 9.35):
            wall.update(photoRole="field-stair-wall", thresholdZ=rear["landingZ"])
        if (wall["kind"] == "glass" and wall["x1"] == wall["x2"] == .76
                and 27.0 <= wall["y1"] < wall["y2"] <= 31.49):
            wall["thresholdZ"] = rear["landingZ"]

    # Photo 85 and 51.75–53.50 s: a single white-framed observation pane,
    # flanked by solid wall. Rectifying the four pane edges against the
    # 2.38 m survey height gives ~1.64 m of glass, not the 6 m drawing band.
    for wall in plan["walls"]:
        # The opposed lobby portals in #83 and #87 have a measured image
        # width-to-height ratio of .86–.89. The corridor stays 2.90 m wide.
        if (wall["kind"] == "low" and wall["y1"] == wall["y2"] in (23.83, 31.49)
                and wall["x1"] == 9.35 and wall["x2"] == 12.25):
            wall.update(photoRole="lobby-corridor-portal", clearWidth=2.31, headHeight=2.65)
        if wall["x1"] != 9.35 or wall["x2"] != 9.35:
            continue
        if wall["y2"] == 10.5:
            wall["y2"] = 12.64
        elif wall["y1"] == 16.5:
            wall["y1"] = 14.36
        elif wall["kind"] == "glass" and (wall["y1"], wall["y2"]) == (10.5, 16.5):
            wall.update(y1=12.64, y2=14.36, photoRole="robot-observation")

    # Four numbered three-track study booths in photo 84 and 46.5 s.
    # Keep the existing room and route indices stable by appending the doors.
    for bay in [item for item in plan["furniture"] if item["kind"] == "study_booth"]:
        plan["doors"].append(dict(x=bay["x"], y=18.37, w=1.05, orient="H",
                                  kind="sliding", access="study", headHeight=2.32,
                                  photoRole="lounge-study-booth", photoBay=bay["short"], source="photo-84",
                                  parkSide=-1 if bay["short"] == "04" else 1))
    for item in plan["furniture"]:
        if item["name"].startswith("4호관 층별 안내판"):
            item.update(x=8.68, y=25.022, w=.48, d=.044)
        elif item["name"] == "북측 대리석 벽 대형 포스터·게시판":
            item.update(x=20.2, y=29.84, w=3.5)
        elif item["name"] == "단차형 목재 플린스 벤치":
            item.update(x=18.95, y=27.24, w=2.72, d=1.70)
        elif item["name"] == "통합 사각 화분 + 야자수 식물":
            item.update(x=18.32, y=27.17, w=.64, d=.64)

"""Register the filmed library 4F partitions in drawing coordinates (metres)."""

# Number 4 is the south-window room. The north end of the bank and its three
# intermediate partitions were read on the school library plan, registered to
# the existing 36 x 27 m envelope. The film (16.45–23.125 s) locates the
# hinged glass doors beside the dividers, with a single broad fixed pane.
STUDY_EDGES = (0.0, 3.20, 6.21, 9.24, 12.26)
STUDY_FRONT = 32.10


def register_fourth_floor(plan):
    # The inferred west-stair opening cuts a continuous line on both school
    # plans. The library walkthrough never shows access here. Retain the door
    # index for saved views, but keep the drawn partition intact at this bay.
    west_stair_gap = next(d for d in plan["doors"] if (d["x"], d["y"]) == (7.2, 9.68))
    west_stair_gap["sealed"] = True
    rooms = [z for z in plan["zones"] if z["name"].startswith("STUDY ROOM")]
    openings = sorted((d for d in plan["doors"] if d["x"] == 32.2 and d["orient"] == "V"),
                      key=lambda d: d["y"])
    walls = [
        w for w in plan["walls"]
        if not (w["x1"] == 32.2 and w["y1"] < 13.31
                and w["kind"] in ("glass", "int"))
    ]
    for index, (low, high) in enumerate(zip(STUDY_EDGES, STUDY_EDGES[1:])):
        room_number = 4 - index
        room = next(z for z in rooms if z["name"].startswith(f"STUDY ROOM {room_number} "))
        room.update(x=STUDY_FRONT, y=low, w=round(36-STUDY_FRONT, 2), h=round(high-low, 2))
        center = round((low+high)/2, 3)
        for item in plan["furniture"]:
            if item["name"].startswith(f"STUDY ROOM {room_number} "):
                item["y"] = center
        door = openings[index]
        door.update(x=STUDY_FRONT, y=round(high-.71, 2), w=.96,
                    access="study", studyRoom=room_number, headHeight=2.22)
        # Each panel ends at the photographed solid pilaster. Drawing the
        # glass only below its head leaves room for the actual door label.
        walls.extend([
            dict(x1=STUDY_FRONT, y1=low, x2=STUDY_FRONT, y2=low+.12, kind="int"),
            dict(x1=STUDY_FRONT, y1=low+.12, x2=STUDY_FRONT, y2=round(high-.17, 2),
                 kind="glass", sillHeight=.045, windowTop=2.22, studyFront=True),
            dict(x1=STUDY_FRONT, y1=round(high-.17, 2), x2=STUDY_FRONT, y2=high, kind="int"),
            dict(x1=STUDY_FRONT, y1=high, x2=36.0, y2=high, kind="int"),
        ])
    plan["walls"] = walls
    for z in plan["zones"]:
        if z["name"].startswith("스터디룸 복도"):
            z["w"] = round(STUDY_FRONT-z["x"], 2)
        elif z["name"].startswith("동측 홀"):
            z.update(x=STUDY_FRONT, y=STUDY_EDGES[-1], w=round(36-STUDY_FRONT, 2),
                     h=round(17.5-STUDY_EDGES[-1], 2))
    # The two complete banks and turning landing occupy the same documented
    # stair core. Their shapes are built from these spans in plan_library_stair.
    for stair in plan["stairs"]:
        if stair["label"].startswith("중앙계단"):
            stair.update(x=16.8 if "DN" in stair["label"] else 22.6,
                         y=9.95, w=3.6, h=4.35)
    for item in plan["furniture"]:
        if item["name"] == "Hello 안내·대출·반납 데스크":
            # 45.125 s. Leave the staff portal in the left quarter of the view.
            item.update(x=11.95, w=3.50)
        elif item["name"].startswith("스탠드형 백색 정수기 (Restroom"):
            # 49.55 s. The dispenser stands inside the north jamb under the
            # projecting sign, next to the cubby end without cutting into it.
            item.update(x=7.39, y=17.07, rot=90)
        elif item["name"] == "중앙계단 하부 2단 붙박이 목재 벤치":
            item.update(name="중앙계단 하부 목재 붙박이 벤치", x=20.8, y=15.0,
                        w=7.8, d=.76, color="veneer:#916d4d", rot=180)


def open_toktok_stair_front(plan):
    """Keep the photographed flush stone-to-wood approach, not the inferred glass screen."""
    if plan.get("id") != "lib-4f":
        return
    # The lounge and the view back from the central stair show the same clear
    # approach. Remove only this erroneously placed desk and this wall span;
    # the neighboring bar, sofas, wire tables, rail and other glazing are real.
    plan["walls"] = [
        w for w in plan["walls"]
        if not (w.get("kind") == "glass" and w["x1"] == w["x2"] == 15.2
                and sorted((w["y1"], w["y2"])) == [10.5, 16.0])
    ]
    plan["furniture"] = [
        f for f in plan["furniture"]
        if not (f.get("kind") == "study_table"
                and f.get("name") == "톡톡마루 남측 6인 열람 테이블 + 스탠드"
                and (f["x"], f["y"], f["w"], f["d"]) == (11.5, 10.8, 4.2, .95))
    ]

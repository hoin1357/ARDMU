"""Model-only passage completions for the library and Building 1 plans.

The source JSON remains the record of drawn doors. These additions are tagged
as inferred by the compiler and connect otherwise enclosed footprint zones.
All coordinates are metres in the source drawing's east/north frame.
"""

OPENINGS = {
    "1h-1f": [
        # Two south-facing pairs of doors appear in the exterior glass model.
        (2.358, 3.45, 1.94, "H"),
        (5.50, 3.45, 1.94, "H"),
        (40.2, 27.85, 1.3, "V"),
        (40.2, 24.35, 1.3, "V"),
    ],
    "1h-4f": [
        # South-facing offices are separated from the common hall by one
        # continuous frontage in the drawing. Use that frontage for entry.
        (1.7, 9.65, 1.15, "H"),
        (4.95, 9.65, 1.15, "H"),
        (11.3, 9.65, 1.4, "H"),
        (20.9, 9.65, 1.5, "H"),
        # Restroom thresholds at the curved lounge and the north vestibule.
        (39.0, 12.05, 1.15, "H"),
        (37.7, 20.05, 1.15, "H"),
        # The two labelled service rooms share their north wall with 401.
        (47.5, 20.05, 1.15, "H"),
        (52.2, 20.05, 1.15, "H"),
        (33.6, 24.25, 1.3, "V"),
        (33.6, 27.45, 1.3, "V"),
    ],
    "lib-1f": [
        # The design exhibition room adjoins the public Blue Cube hall.
        (32.2, 18.3, 1.4, "H"),
        (22.3, 25.0, 1.3, "H"),
        # Blank official-plan rooms retain their footprint and a single
        # virtual threshold. Their interior fittings are undocumented.
        (11.5, 30.25, 1.1, "V"),
        (18.0, 25.0, 1.1, "H"),
        (25.1, 28.6, 1.1, "H"),
        (29.05, 28.6, 1.1, "H"),
    ],
    "lib-4f": [
        (7.2, 9.68, 1.2, "V"),  # West stair landing clear of the filmed bookshelf.
        (3.85, 22.0, 1.1, "V"),  # Book preparation room beside office 401.
        (22.6, 17.6, 1.3, "H"),
    ],
}

WALK_PATCHES = {
    # The tower hall fill ends at x=40 while the public elevator fronts start
    # at x=40.2. Close the narrow modelling seam under the entrance sills.
    "1h-1f": [(40.0, 22.5, .2, 7.55)],
    # The filmed eastward walk crosses the gap between the common hall
    # and the curved lounge at y=10.6.
    "1h-4f": [(36.1, 9.65, .8, 2.4)],
    # The western partitions terminate at x=5.7. The corridor wall and
    # its drawn entrance lie at x=6.9, leaving this strip between them.
    "lib-1f": [(5.7, 19.6, 1.2, 7.5)],
    # Library 4F public plan: all these strips lie inside the continuous hall
    # surrounding the central stair. The independent room rectangles stop on
    # either side of them. Keep the outdoor southwest cutout untouched.
    # In the library film (00:18–00:36) the grey concourse runs on both sides.
    "lib-4f": [
        (26.2, 9.7, 3.0, 5.5, "중앙계단 동측 순환 홀 (짙은 회색 석재)"),
        (15.2, 9.7, 1.5, 5.5, "중앙계단 서측 순환 홀 (짙은 회색 석재)"),
        (16.7, 9.7, 9.5, .1, "중앙계단 남측 바닥 이음 (회색 석재)"),
        (14.6, 16.5, .6, 1.0, "대출대와 중앙 홀 사이 바닥 이음 (회색 석재)"),
    ],
}

# 1호관정문부터길까지와옆도서관쪽문.mp4, 00:07–00:15 shows a continuous flush
# meeting of dark deck and pale plaza tile. The two finishes already model
# this boundary. A free-standing low wall would obstruct the whole terrace.
OMIT_WALLS = {"lib-1f": [(7.0, 4.4, 31.6, 4.4)]}

# At 00:07 of 도서관4층온빛마루.mp4 the camera looks east from beside
# the western sofa ends. The diagram pin was over the row of seats itself.
VIEWPOINTS = {"lib-4f": {3: (17.5, 5.6)}}


def register_hq_fourth(plan):
    # The 8.12–12.65 s lounge sweep shows a finished pink partition. The
    # drawing has a continuous wall. Keep the old inferred door index for
    # saved views, but leave the partition intact at the unverified threshold.
    door = next(d for d in plan["doors"] if (d["x"], d["y"]) == (39.0, 12.05))
    door["sealed"] = True
    wall = next(w for w in plan["walls"] if
                (w["x1"], w["y1"], w["x2"], w["y2"]) == (36.1, 12.05, 45.2, 12.05))
    wall.update(publicFace="lounge-pink", x2=45.3)  # join the curved glass jamb
    for col in plan["columns"]:
        if (col["x"], col["y"]) == (36.5, 12.05):
            col["color"] = "hqLoungePink"
        if (col["x"], col["y"]) == (41.5, 7.65):
            # Two white columns are embedded behind the red bench in the
            # 12.65 s sweep. The old square column passed through a side table.
            col.update(x=40.25, y=4.82, w=.75, h=.75, shape="round")
    plan["columns"].append(dict(x=44.13, y=8.70, w=.75, h=.75, shape="round"))
    # Geometry only: add the four central glazed lounge crosspieces.
    # Z is a relative estimate, not a measured as-built elevation.
    lounge_transom_chords = {
        (41.37, 4.94, 42.14, 5.48),
        (42.14, 5.48, 42.84, 6.11),
        (42.84, 6.11, 43.47, 6.81),
        (43.47, 6.81, 44.01, 7.58),
    }
    matched_transom_chords = set()
    for pane in plan["walls"]:
        edge = tuple(pane[k] for k in ("x1", "y1", "x2", "y2"))
        if pane["kind"] == "glass" and edge in lounge_transom_chords:
            pane["transomBase"] = 2.44
            matched_transom_chords.add(edge)
    if matched_transom_chords != lounge_transom_chords:
        raise ValueError("Four central 1H4 lounge glass chord identifiers changed")
    # The film pans from the pink threshold to the mint seats. The two
    # beige stools appear last, at the southern end of the curved bench.
    stools = sorted((f for f in plan["furniture"] if "원통 스툴" in f["name"]),
                    key=lambda f: f["y"])
    for item, color in zip(stools, ["beige", "beige", "yellow", "blue", "yellow", "blue", "blue"]):
        item["color"] = color
        item["name"] = {"beige": "베이지", "yellow": "노랑", "blue": "파랑"}[color] + " 원통 스툴"
    extinguisher = next(f for f in plan["furniture"] if f["name"] == "소화기 (곡면 라운지 입구)")
    extinguisher["color"] = "frame"
    # 31.50 and 32.95 s: the two closed doors match the green wall on
    # the west and north sides. Only the north stretch right of its door
    # is fluted. Preserve the other faces of these partitions.
    # The wind lobby and SOCIAL HUB trace the same window jamb. The longer
    # exterior wall already spans y=20.75..30.05 through both zones.
    plan["walls"] = [w for w in plan["walls"] if
                     (w["x1"], w["y1"], w["x2"], w["y2"], w["kind"]) !=
                     (24.2, 20.75, 24.2, 23.4, "ext")]
    for part in plan["walls"]:
        edge = (part["x1"], part["y1"], part["x2"], part["y2"])
        if edge in [(24.2, 16.15, 24.2, 20.75), (24.2, 22.65, 30.7, 22.65)]:
            part["publicFace"] = "social-olive"
    for door in plan["doors"]:
        if (door["x"], door["y"]) in [(24.2, 17.95), (26.0, 22.65)]:
            door.update(leafFinish="#859252", frameFinish="#728044", surroundFinish="#879257")
    for item in plan["furniture"]:
        if item["name"] == "소화기 (소셜허브 서벽 남단)":
            item["color"] = "frame"
        if item["name"] == "베이지 사각 오토만 스툴 #2":
            item["color"] = "#bd997e"


def register_library_ground(plan):
    # The 00:35–00:40 exit view shows a continuous charcoal wall from
    # the side partitions to the glass door. Use the opposing HQ drawing's
    # 2.20 m opening for the same two leaves on both sides of this seam.
    exit_door = next(d for d in plan["doors"] if (d["x"], d["y"]) == (36, 22))
    exit_door.update(drawingWidth=exit_door["w"], w=2.20, leafStyle="library-link",
                     surroundFinish="#343536")
    for wall in plan["walls"]:
        if wall["x1"] == wall["x2"] == 36:
            if wall["kind"] == "glass" and (wall["y1"], wall["y2"]) == (20, 24):
                wall.update(y1=18.3, y2=25, kind="ext", finish="#343536")
            elif wall["y2"] == 20:
                wall["y2"] = 18.3
            elif wall["y1"] == 24:
                wall["y1"] = 25
    # Film 14, 00:00.625. Compared with the end door (about .95 x 2.10 m)
    # and two floor tile joints at the threshold, the clear walnut opening
    # is about 1.3–1.4 m. The wall-to-wall passage behind it stays wider.
    jambs = (22.78, 24.12)
    for wall in plan["walls"]:
        if wall["x1"] == wall["x2"] == 14.8:
            if wall["y2"] == 22.5:
                wall["y2"] = jambs[0]
            if wall["y1"] == 24.4:
                wall["y1"] = jambs[1]
    plan["studyEntrance"] = {"x": 14.8, "jambs": jambs}
    # Clip 14, 00:31.5–35.2. Two display bays flank the full-height pier
    # under the transition from the mirrored ceiling to the cream ceiling.
    # Its front spans about 205:530 px at 31.50 s and 235:615 px at 32.30 s.
    for wall in plan["walls"]:
        if (wall["x1"], wall["y1"], wall["x2"], wall["y2"]) == (23.8, 25.0, 30.9, 25.0):
            wall.update(x1=27.53, x2=28.67, kind="int", finish="displayPier")
        if wall["kind"] == "glass" and wall["y1"] == wall["y2"] == 24.4:
            wall.update(studyFront=True, frameFinish="studyBronze", sillHeight=.025,
                        windowTop=2.945)
    # 00:04.0 shows a raised two-panel access cabinet at the blind end,
    # not a person-height entrance into the service space behind it.
    plan["doors"] = [d for d in plan["doors"] if (d["x"], d["y"]) != (6.9, 23.4)]
    for door in plan["doors"]:
        if door["y"] == 24.4 and door["x"] in (8.6, 13.1):
            door.update(access="study", studyTransom=True)
    plan["furniture"].append(dict(kind="appliance", name="D-Study 복도 끝 매입 점검함",
                                  x=6.964, y=23.4, w=.012, d=.95, color="gray"))
    # 00:35.2 and 00:37.0 separate the extinguisher from the dark inset.
    # The finished corridor face of this 120 mm wall is at y=24.94.
    for item in plan["furniture"]:
        if item["name"] == "벽면 매립 도서반납 슬롯 + 소화기":
            item.update(name="벽면 매립 도서반납 슬롯", x=35.30, y=24.937, w=.54, d=.012)
            break
    plan["furniture"].append(dict(kind="appliance", name="도서반납 벽 앞 소화기",
                                  x=32.2, y=24.77, w=.27, d=.27, color="red"))
    # 00:35.750–00:38.500 shows four metal machines, followed on the
    # public-hall side by a separate pair of upright book detectors. A
    # pedestal is ~1.01 m tall; in the frontal frame its adjacent machine
    # is 0.80–0.86 times that height away. Preserve the centreline to HQ.
    gate = next(d for d in plan["doors"] if d["kind"] == "gate" and d["orient"] == "V")
    gate.update(lanes=3, w=2.52, bodyDepth=1.13,
                bookDetector={"x": 33.06, "y": 22.0, "spacing": 1.20})
    # The southeast exit has two machines with a single reader lane (00:25.25).
    south = next(d for d in plan["doors"] if d["kind"] == "gate" and d["orient"] == "H")
    south.update(w=.95, bodyDepth=1.13)
    for pin in plan["pins"]:
        if pin["num"] == 6:
            pin["note"] = "3통로 스피드게이트(4대)와 도서감지기 2대, 1호관 연결 양개 유리문"


def register_hq_ground(plan):
    link = next(d for d in plan["doors"] if (d["x"], d["y"]) == (0, 11.5))
    link["leafStyle"] = "library-link"
    # The walk ends at the unsurveyed annex in the metric drawing. Keep its
    # interior concealed along both edges adjoining public floor. The west
    # exterior wall already reaches 90 mm inside the plan's centreline.
    annex = next(z for z in plan["zones"] if z["name"].startswith("연결부 북측 부속실"))
    lobby = next(z for z in plan["zones"] if z["name"].startswith("1호관 중앙 로비"))
    east, south = annex["x"] + annex["w"], annex["y"]
    return_end = lobby["y"] + lobby["h"]
    plan["walls"].extend([
        dict(x1=annex["x"] + .09, y1=south, x2=east + .06, y2=south, kind="int"),
        dict(x1=east, y1=south + .06, x2=east, y2=return_end, kind="int"),
    ])
    # 00:45.875: stair nose and booth frontage are about a tread
    # apart in depth. The flanking pier returns forward into the lobby.
    for zone in plan["zones"]:
        if "INFORMATION 매트블랙 부스" in zone["name"]:
            zone.update(y=11.98)
    for col in plan["columns"]:
        if (col["x"], col["y"]) == (16.3, 12.7):
            col.update(x=16.275, y=12.505, w=.95, h=1.89, color="#343536")
    # Clip 14, 01:01.250 and 01:02.625. Rectifying the two opposing
    # skirting lines along the gallery gives offset fractions of
    # .13/.84 on the north office wall and .13/.26 on the south wall.
    # Keep the measured wall endpoints and the existing door widths.
    office_fronts = {12.65: {30.8: 29.2, 32.6: 33.0},
                     9.65: {29.5: 28.3, 32.2: 29.6, 35.3: 35.75}}
    for door in plan["doors"]:
        targets = office_fronts.get(door["y"], {})
        if door["orient"] == "H" and door["x"] in targets:
            old_y = door["y"]
            door.update(drawingX=door["x"], drawingY=old_y, x=targets[door["x"]],
                        y=12.35 if old_y == 12.65 else 9.95, source="video-14")

    # At the first door, the black perimeter soffit is about 1.20 times
    # the leaf height. The width-to-soffit-height ratio in the reverse
    # perspective is about .88. Retain a 2.40 m wall-centre span.
    for wall in plan["walls"]:
        x1, y1, x2, y2 = (wall[k] for k in ("x1", "y1", "x2", "y2"))
        if y1 == y2 == 12.65 and 28.5 <= x1 < x2 <= 33.8:
            wall.update(y1=12.35, y2=12.35, kind="int")
        elif y1 == y2 == 9.65 and (x1, x2) == (27.0, 36.9):
            wall.update(y1=9.95, y2=9.95)
        elif x1 == x2 and x1 in (28.5, 33.8) and y1 == 12.65:
            wall["y1"] = 12.35
        elif x1 == x2 == 27.0 and y2 == 9.65:
            wall["y2"] = 9.95
    # Solid skirting runs below the high windows between the doors.
    for x1, x2, y in [(29.91, 32.28, 12.35), (30.36, 32.45, 9.95), (32.68, 34.50, 9.95)]:
        plan["walls"].append(dict(x1=x1, y1=y, x2=x2, y2=y, kind="window",
                                  sillHeight=2.06, windowTop=2.49))
    for item in plan["furniture"]:
        if "INFORMATION 매립 블루 모니터" in item["name"]:
            item["y"] = 12.08
        if item["name"] in ("복도 남벽 소화전함", "동남 끝 양개문 옆 소화기"):
            item["y"] += .30

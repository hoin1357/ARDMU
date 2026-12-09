"""Hall 6 lift lobbies, registered to the photo triplet at the corridor junction."""


def apply(plan):
    if plan["id"] != "6h-1f":
        return

    # The first glass door opens into the wind lobby. The film reaches the
    # real stair only after crossing the second glass bank and turning right.
    # 00:01.0–00:01.6 shows a dark, closed glazed assembly set into the
    # granite wall. The camera turns left towards the separate inner bank.
    # Keep published route/door indices intact by placing the fixed door last.
    recess = next(d for d in plan["doors"] if (d["x"], d["y"]) == (88, 13))
    plan["doors"].remove(recess)
    recess.update(access="closed", photoRole="h6-vestibule-recess", revealDepth=.32,
                  leafFinish="#4a504e", frameFinish="#8c918d", surroundFinish="h6VestibuleWall")
    plan["doors"].append(recess)
    plan["zones"].append(dict(x=recess["x"]-recess["w"]/2, y=recess["y"], w=recess["w"],
                              h=recess["revealDepth"], type="floor_tile", name="동측 정문 방풍실 북벽 문턱"))
    for door in plan["doors"]:
        pos = (door["x"], door["y"])
        if pos in {(81.8, 12.5), (13.5, 12.5), (28, 9.7)}:
            door["access"] = "stair"
            if door["kind"] == "sliding":
                door.update(trackOffset=-.13, exposedEdge=.18)
            if pos == (13.5, 12.5):
                # Photo 50: net opening ~1.13 times the 2.18 m leaf height.
                door["w"] = 2.80
        elif pos in {(85.8, 12), (85.8, 10.2)}:
            door.update(photoRole="h6-inner-glass", transomTop=3.27)
        elif pos == (15.8, 2.2):
            door["routeKey"] = "h6-court"
    # At 00:11.750 the two flights share the floor landing. The left side
    # goes down while the right rises. Both are reached from the corridor.
    east_stair = next(stair for stair in plan["stairs"] if stair["label"] == "동측 계단 (단일)")
    east_stair.update(x=83.16, w=2.04, label="동측 복도 계단 상행")
    plan["stairs"].append(dict(east_stair, x=81.0, label="동측 복도 계단 하행"))
    # The separate west entrance is registered by photo 50 and the 01:03
    # pan. Both flights begin at the hall: left down and right up.
    west_stair = next(s for s in plan["stairs"] if s["label"] == "서측 계단")
    half = (west_stair["w"] - .12) / 2
    west_stair.update(w=half, label="서측 복도 계단 하행")
    plan["stairs"].append(dict(west_stair, x=west_stair["x"]+half+.12, label="서측 복도 계단 상행"))
    plan["walls"].append(dict(x1=85.8, y1=13, x2=85.8, y2=20, kind="int"))

    # In photo 52 the back wall spans about 160 x 129 pixels in a 560 px
    # wide upright view. Its 2.65 m high lining gives a 3.3 m clear bay.
    # The photographed north-facing station is shared with photos 51/53.
    # Keep the exterior facade and shaft line registered while moving the
    # lobby's west wall and interior window reveal, not the camera forward.
    for wall in plan["walls"]:
        edge = (wall["x1"], wall["y1"], wall["x2"], wall["y2"])
        if edge in {(85.8, 13, 90.2, 13), (90.2, 13, 85.8, 13)}:
            wall["finish"] = "h6VestibuleWall"
        if wall["kind"] != "int":
            continue
        if (wall["x1"], wall["y1"], wall["x2"], wall["y2"]) == (0, 12.5, 19, 12.5):
            wall["x2"] = 20.30
        elif (wall["x1"], wall["y1"], wall["x2"], wall["y2"]) == (19, 12.5, 19, 20):
            wall.update(x1=20.30, x2=20.30, y2=18.43)
    plan["walls"].append(dict(x1=20.30, y1=18.43, x2=26, y2=18.43, kind="int"))
    for zone in plan["zones"]:
        if zone["name"].startswith("동측 정문 방풍실 ("):
            zone["name"] = "동측 정문 방풍실 (현무암 타일 · 외문과 복도 쪽 유리 복문)"
        elif zone["name"].startswith("동측 계단실"):
            zone.update(w=5.8, name="동측 복도 계단실")
        elif zone["name"].startswith("서측 계단실"):
            zone["name"] = "서측 계단실 (목재 미닫이·좌측 하행·우측 상행)"
        elif zone["name"].startswith(("동중부 화장실", "서중부 화장실")):
            # 00:16–00:23 and 00:39–00:44 establish only the entrances.
            # End the model after a single floor module. This finish is a
            # survey limit, not the surveyed back wall of either restroom.
            zone["h"] = .60
            rear = zone["y"] + zone["h"]
            plan["walls"].append(dict(x1=zone["x"], y1=rear,
                                      x2=zone["x"]+zone["w"], y2=rear,
                                      kind="int", finish="#a19f98"))
        elif zone["name"].startswith("서측 승강장 #2"):
            zone.update(x=20.30, w=5.70, h=5.93, name="서측 승강장 #2 (승강기 2대·점검문·자판기)")
        elif zone["name"].startswith("동측 승강장 #1"):
            zone["name"] = "동측 승강장 #1 (승강기 2대·목재 점검문)"
    for item in plan["furniture"]:
        if item["name"] == "받침대형 은색 소화기 #2":
            item.update(x=20.55, y=12.95)
        elif item["name"] == "pepsi. 파란색 음료 자판기":
            item.update(x=20.84, y=16.65)
        elif item["name"] == "회색 쓰레기통 + 스텐 2구 컵/분리수거대":
            item.update(x=20.79, y=17.70, w=.62, d=.76)
    for pin in plan["pins"]:
        if pin["num"] == 1:
            pin.update(note="파란 6 조형물 옆 외문을 지나 방풍실을 건너면 복도 쪽에 유리 복문 두 조가 있다.")
        elif pin["num"] == 2:
            pin.update(note="유리 복문을 지나면 왼쪽에 학생 라운지, 복도 오른쪽에 동측 계단이 있다.")
        elif pin["num"] == 3:
            pin.update(title="동측 승강장 #1", note="승강기 두 대와 목재 점검문, 뒤쪽 큰 창")
        elif pin["num"] == 6:
            pin.update(title="서측 승강장 #2", note="승강기 두 대와 석재 벽, 자판기와 수거대")

    # The operator confirmed two cars in each lobby. Keep the filmed car's
    # registration and the drawing's paired shafts along the same wall. The
    # second front is nearer the corridor; its exact offset is an estimate.
    # Its shell stays behind the finished wall and clear of the first car.
    for cab in plan["elevators"]:
        if cab["label"] == "EV#1-1":
            cab.update(y=15.06)
        elif cab["label"] == "EV#1-2":
            cab.update(y=12.65, h=2.24)
        elif cab["label"] == "EV#2-1":
            cab.update(y=14.65)
        elif cab["label"] == "EV#2-2":
            cab.update(y=12.52, h=2.03)

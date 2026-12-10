"""Photo-supported, reversible 1F corner and admissions-pocket topology.

Apply to the *split* drawing rather than its SVG: the public compiled package
can be repaired with the same function as a complete local source rebuild.
Only the direction/closure is observed; the alcove dimensions are estimates.
"""
from floorplan_data import floor_surfaces


def apply(plan):
    if plan["id"] != "1h-1f":
        raise ValueError("Expected HQ 1F")
    if any(w.get("photoRole") == "hq-admissions-pocket-back" for w in plan["walls"]):
        return
    def front(a, b):
        return next(w for w in plan["walls"] if w["kind"] == "int" and
                    (w["x1"], w["y1"], w["x2"], w["y2"]) == (a, 5.15, b, 5.15))

    w1, w2 = front(16.5, 20.7), front(22.3, 27.0)
    door = next(d for d in plan["doors"] if (d["x"], d["y"], d["orient"]) == (21.5, 5.15, "H"))
    hidden = next(z for z in plan["zones"] if z["name"].startswith("입시지원팀") and z["type"] == "official_only")
    timeline = next(i for i in plan["furniture"] if i["name"] == "1965 연혁 타임라인 벽")
    # In the close still the recessed timeline immediately adjoins the raised
    # campus map. Keep the map + its paired seat bays on their existing wall.
    # Keep the nine labels attached to the photographed full-height wall.
    # The separate low front display base is not part of this wall.
    old = (timeline["x"], timeline["y"])
    assert old == (18.8, 5.35)
    gallery_y, chart_edge, west, back = 5.15, 22.36, 17.45, 3.28
    timeline.update(x=round(chart_edge - timeline["w"]/2, 3), y=4.90)
    pocket_end = round(timeline["x"] - timeline["w"]/2, 3)
    wall_y = round(timeline["y"] + .02, 3)
    # Keep all pre-existing wall and door indices. In place of the old
    # head-on double opening there is a continuous, stepped exhibition wall.
    w1.update(x1=pocket_end, x2=chart_edge, y1=wall_y, y2=wall_y, photoRole="hq-timeline-face")
    w2["x1"] = chart_edge
    hidden["walkable"] = False
    def patch(name,x1,y1,x2,y2):
        return dict(name=name, type="floor_lounge", x=x1, y=y1,
                    w=round(x2-x1,3), h=round(y2-y1,3), inferred=True, skipAutoLights=True)
    plan["zones"].extend([
        patch("1965 연혁벽 옆 공개 전실 (폭·깊이 추정)",west,back,pocket_end,gallery_y),
        patch("연혁벽 앞 연결 바닥",pocket_end,wall_y,chart_edge,gallery_y),
    ])
    # The visible leaf is on the left when looking into the pocket, not on the
    # gallery front. It stays shut with the existing opaque-frost material;
    # the unseen space behind it has no public floor or automatic door bank.
    center, width = 3.855, .89
    lower, upper = round(center - width / 2,3), round(center + width / 2,3)
    door.update(drawingX=door["x"], drawingY=door["y"], x=pocket_end, y=center, w=width, orient="V",
                kind="swing", side=1, leafFinish="glass", frameFinish="frame",
                source="photo-registered-estimate", photoRole="hq-admissions-side")
    def wall(x1,y1,x2,y2,role):
        return dict(x1=x1,y1=y1,x2=x2,y2=y2,kind="int",photoRole=role,inferred=True)
    edge=hidden["x"]
    plan["walls"].extend([
        wall(edge,0,edge,gallery_y,"hq-unseen-lobby-boundary"),
        wall(edge,gallery_y,west,gallery_y,"hq-unseen-gallery-boundary"),
        wall(west,back,west,gallery_y,"hq-admissions-pocket-side"),
        wall(west,back,pocket_end,back,"hq-admissions-pocket-back"),
        wall(pocket_end,back,pocket_end,lower,"hq-admissions-pocket-jamb"),
        wall(pocket_end,upper,pocket_end,wall_y,"hq-admissions-pocket-jamb"),
        wall(chart_edge,wall_y,chart_edge,gallery_y,"hq-gallery-map-step"),
    ])
    plan["walkPolygons"],plan["floorPatches"] = floor_surfaces(plan["zones"])

"""Hall 1 ground-floor shared doorway, beside the video wall, not at the end of a room."""
from floorplan_data import floor_surfaces

SEAM = 6.80
CENTER = 6.21
DOOR_WIDTH = 2.20

def apply(plan):
    assert plan["id"] == "1h-1f"
    link = plan["doors"][0]
    assert (link["x"], link["y"], link["orient"], link["leafStyle"],link["w"]) == (0,6.616,"V","library-link",DOOR_WIDTH)
    # Ref 20261204_162159 sees the gate through the door against the video
    # wall's own edge. V14 00:35.500 through 00:43 confirms it is one door,
    # not the outer end of an added connector room.
    link.update(x=SEAM, y=CENTER, source="registered-library-link",
                drawingX=0.0, priorCenterY=6.616,
                surroundFinish="#343536", photoRole="video-wall-library-door")
    plan["zones"] = [z for z in plan["zones"]
                     if not z["name"].startswith(("도서관 연결부 (LINK","연결부 북측 부속실"))]
    plan["walls"] = [w for w in plan["walls"]
                     if not (max(w["x1"],w["x2"])<=SEAM and min(w["x1"],w["x2"])<SEAM)
                     and not (w["x1"],w["y1"],w["x2"],w["y2"])==(0.09,14.95,6.86,14.95)
                     and not (w["x1"]==w["x2"]==SEAM and (w["y1"],w["y2"])==(15.01,17.15))]
    # Keep the narrow entry through the only pictured door. Tie the new
    # upper side to the existing full-height screen wall and the lobby end.
    plan["walls"].extend([
        dict(x1=SEAM, y1=3.45, x2=SEAM, y2=round(CENTER-DOOR_WIDTH/2,3),kind="ext",finish="#343536"),
        dict(x1=SEAM,y1=11.99,x2=SEAM,y2=19.75,kind="ext",finish="#343536"),
    ])
    # Remove only the two drawing-door records for the deleted phantom strip.
    # The existing HQ main door and the actual exterior mesh are not modified.
    plan["doors"] = [d for idx,d in enumerate(plan["doors"]) if idx==0 or not
                      (d.get("source")=="exterior-model" and d["orient"]=="H" and d["y"]==3.45 and d["x"]<SEAM)]
    for pin in plan["pins"]:
        if pin["num"]==1:
            pin.update(x=7.56,y=CENTER,note="도서관 게이트에서 양개문을 지나 전광판 옆 로비로 바로 연결")
    plan["route"] = [[u,v] for u,v in plan["route"] if u>=SEAM]
    plan["walkPolygons"],plan["floorPatches"]=floor_surfaces(plan["zones"])

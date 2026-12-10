"""Compile the metric source of the eight supplied SVG plans for the campus walk.

Coordinates stay in drawing space: +x east, +y north, distances in metres.
The SVG exporter erases a centered span at each door symbol. The same opening
must be cut into the wall segments used for both the mesh and collision.
"""
from pathlib import Path
import json
import math

SRC = Path(__file__).resolve().parent
PLAN_DIR = SRC.parent.parent / "실내 도면 자료" / "03 정밀 평면도"
OUTPUT = SRC / "viewer" / "floorplan_data.json"


def outline(zone):
    if "poly" in zone:
        return zone["poly"]
    x, y, w, h = (zone[k] for k in ("x", "y", "w", "h"))
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]


def contains(poly, x, y):
    inside = False
    for (ax, ay), (bx, by) in zip(poly, poly[1:] + poly[:1]):
        if (ay > y) != (by > y) and x < ax + (bx - ax) * (y - ay) / (by - ay):
            inside = not inside
    return inside


def floor_surfaces(zones):
    """Decompose the visible floor union into trapezoids, preserving holes.

    Walls and the interior finishes are separate from this floor mask. Later
    evidence layers override the underlying fills, as in the source SVG.
    """
    layers = [(outline(z), z.get("walkable", z["type"] not in ("void", "unseen"))) for z in zones]
    cuts = {round(x, 8) for poly, _ in layers for x, _ in poly}
    edges = []
    for poly, _ in layers:
        for (ax, ay), (bx, by) in zip(poly, poly[1:] + poly[:1]):
            if abs(ax - bx) > 1e-8:
                m = (by - ay) / (bx - ax)
                edges.append((min(ax, bx), max(ax, bx), m, ay - m * ax))
    for i, (left, right, m, b) in enumerate(edges):
        for left2, right2, m2, b2 in edges[:i]:
            if abs(m - m2) < 1e-8:
                continue
            cx = (b2 - b) / (m - m2)
            if max(left, left2) < cx < min(right, right2):
                cuts.add(round(cx, 8))
    # The nav mesh merges adjacent zones, while the visible surfaces retain
    # exact material boundaries from the source painter's order.
    slabs = []
    finish_slabs = []
    x_cuts = sorted(cuts)
    for x0, x1 in zip(x_cuts, x_cuts[1:]):
        mid = (x0 + x1) / 2
        lines = sorted({(round(m, 9), round(b, 8)) for a, c, m, b in edges if a < mid < c},
                       key=lambda line: line[0] * mid + line[1])
        lo = None
        zone_start, zone_id = None, None
        for lower, upper in zip(lines, lines[1:]):
            y = ((lower[0] + upper[0]) * mid + lower[1] + upper[1]) / 2
            which = next((i for i in reversed(range(len(layers))) if contains(layers[i][0], mid, y)), None)
            if which is not None and not layers[which][1]:
                which = None
            if which != zone_id:
                if zone_id is not None:
                    finish_slabs.append((x0, x1, zone_start, lower, zone_id))
                zone_start, zone_id = lower, which
            # Some roof outlines remain visible from a surveyed doorway
            # although their exterior landing and height were never filmed.
            on_route = which is not None and not zones[which].get("displayOnly", False)
            if on_route and lo is None:
                lo = lower
            if not on_route and lo is not None:
                slabs.append((x0, x1, lo, lower, None))
                lo = None
        if lo is not None:
            slabs.append((x0, x1, lo, lines[-1], None))
        if zone_id is not None:
            finish_slabs.append((x0, x1, zone_start, lines[-1], zone_id))

    nav = [poly for _, poly in joined_polygons(slabs)]
    finishes = {}
    for zone_id, poly in joined_polygons(finish_slabs):
        finishes.setdefault(zone_id, []).append(poly)
    return nav, [dict(zone=i, polygons=finishes[i]) for i in sorted(finishes)]


def joined_polygons(slabs):
    groups = {}
    for x0, x1, lo, hi, zone_id in slabs:
        intervals = groups.setdefault((zone_id, lo, hi), [])
        if intervals and abs(intervals[-1][1] - x0) < 1e-8:
            intervals[-1][1] = x1
        else:
            intervals.append([x0, x1])
    for (zone_id, lo, hi), intervals in groups.items():
        for x0, x1 in intervals:
            poly = [[round(x, 5), round(m * x + b, 5)]
                    for x, (m, b) in ((x0, lo), (x1, lo), (x1, hi), (x0, hi))]
            poly = [p for i, p in enumerate(poly) if p != poly[i - 1]]
            if len(poly) >= 3:
                yield zone_id, poly


def mark_photo_wall(walls, y, left, right):
    """Separate a registered photographic model's wall from the generic mesh.

    Its geometry, including sill and window panes, is supplied by the photo
    model. All pieces keep their original collision line.
    """
    result = []
    for wall in walls:
        a, b = sorted((wall["x1"], wall["x2"]))
        if abs(wall["y1"] - y) > .001 or abs(wall["y2"] - y) > .001 or b <= left or a >= right:
            result.append(wall)
            continue
        points = sorted({a, max(a, left), min(b, right), b}, reverse=wall["x2"] < wall["x1"])
        for x1, x2 in zip(points, points[1:]):
            piece = dict(wall, x1=x1, x2=x2)
            if left <= (x1 + x2) / 2 <= right:
                piece["photoWall"] = True
            result.append(piece)
    return result


def remainder(wall, cuts):
    """Keep disjoint spans outside the given along-wall intervals."""
    x, y, x2, y2 = (wall[k] for k in ("x1", "y1", "x2", "y2"))
    length = math.hypot(x2 - x, y2 - y)
    if length <= .0001:
        return
    vx, vy = (x2 - x) / length, (y2 - y) / length
    last = 0
    for a, b in sorted(cuts) + [(length, length)]:
        if a - last > .001:
            yield dict(wall, x1=round(x + vx * last, 5), y1=round(y + vy * last, 5),
                       x2=round(x + vx * a, 5), y2=round(y + vy * a, 5))
        last = max(last, b)


def expose_glazing(walls):
    """Windows and glass are drawn over continuous base wall strokes in SVG."""
    glazing = [w for w in walls if w["kind"] in ("window", "glass")]
    exposed = []
    for wall in walls:
        if wall["kind"] not in ("ext", "int", "mint") or wall.get("overhead"):
            exposed.append(wall)
            continue
        x, y, end_x, end_y = (wall[k] for k in ("x1", "y1", "x2", "y2"))
        dx, dy = end_x - x, end_y - y
        length = math.hypot(dx, dy)
        if length < .0001:
            continue
        vx, vy = dx / length, dy / length
        cuts = []
        for panel in glazing:
            offsets = [(panel[kx] - x, panel[ky] - y) for kx, ky in (("x1", "y1"), ("x2", "y2"))]
            if any(abs(px * vy - py * vx) > .005 for px, py in offsets):
                continue
            a, b = sorted(px * vx + py * vy for px, py in offsets)
            a, b = max(0, a), min(length, b)
            if b - a > .01:
                cuts.append((a, b))
                if wall["kind"] == "mint":
                    panel["frameFinish"] = "mint"
        exposed.extend(remainder(wall, cuts))
    return exposed


def split_walls(walls, doors):
    segments = []
    for wall in walls:
        x, y, x2, y2 = (wall[k] for k in ("x1", "y1", "x2", "y2"))
        length = math.hypot(x2 - x, y2 - y)
        if length < .0001:
            continue
        along_x, along_y = (x2 - x) / length, (y2 - y) / length
        cuts = []
        for door in doors:
            if door.get("sealed"):
                continue
            parallel = along_x if door["orient"] == "H" else along_y
            dx, dy = door["x"] - x, door["y"] - y
            if abs(parallel) < .97 or abs(dx * along_y - dy * along_x) > .16:
                continue
            at, half = dx * along_x + dy * along_y, door["w"] / 2
            a, b = max(0, at - half), min(length, at + half)
            if a < b:
                cuts.append((a, b))
        segments.extend(remainder(wall, cuts))
    return segments


def load_plans():
    import floorplan_data_east as east
    import floorplan_data_west as west
    import floorplan_photo_hall3
    import floorplan_photo_hall4
    import floorplan_photo_hall4_upper
    import floorplan_photo_hall6
    from floorplan_data_library import open_toktok_stair_front, register_fourth_floor
    corrections_by_floor = {
        "1h-4f": west.register_hq_fourth,
        "3h-1f": floorplan_photo_hall3.apply,
        "4h-1f": floorplan_photo_hall4.apply,
        "4h-6f": floorplan_photo_hall4_upper.apply,
        "6h-1f": floorplan_photo_hall6.apply,
    }
    source = json.loads((PLAN_DIR / "실내_설계_데이터.json").read_text(encoding="utf-8-sig"))
    compiled = {}
    for floor in source["floors"]:
        fid = floor["id"]
        # Source/capture references are retained; presentation and editorial
        # sections used only for the printable plan are left with the originals.
        plan = {key: floor[key] for key in ("id", "short_name", "filename", "width_m", "height_m",
                "sources", "zones", "walls", "doors", "stairs", "elevators", "columns", "furniture",
                "route", "pins")}
        corrections = east if fid.startswith(("3h-", "4h-", "6h-")) else west
        if fid == "1h-1f":
            west.register_hq_ground(plan)
        viewpoints = getattr(corrections, "VIEWPOINTS", {}).get(fid, {})
        for pin in plan["pins"]:
            if pin["num"] not in viewpoints:
                continue
            x, y = viewpoints[pin["num"]]
            original = [pin["x"], pin["y"]]
            pin.update(drawingX=original[0], drawingY=original[1], x=x, y=y)
            plan["route"] = [[x, y] if pt == original else pt for pt in plan["route"]]
        # Both drawings describe one shared glass doorway, but use different
        # offsets along the west facade. Align its physical opening with the
        # observed library threshold so a crossing keeps world position.
        link_y = {"1h-1f": (11.5, 6.616), "1h-4f": (14.5, 11.543)}.get(fid)
        if link_y:
            for door in plan["doors"]:
                if door["x"] == 0 and door["y"] == link_y[0] and door["orient"] == "V":
                    door.update(drawingY=link_y[0], y=link_y[1], source="registered-library-link")
        for x, y, width, axis in corrections.OPENINGS.get(fid, ()):
            door = dict(x=x, y=y, w=width, orient=axis, kind="open",
                        source="inferred-connection", inferred=True)
            if fid == "3h-1f" and (x, y) == (94.7, 13.7):
                # Photographs 19–21, immediately east of the viewing bay.
                door.update(kind="double", source="photo", frame="photo-model",
                            color="blue", headHeight=2.30, inferred=False)
            elif fid == "1h-1f" and y == 3.45:
                door.update(kind="double", source="exterior-model", inferred=False)
            elif fid == "6h-1f" and (x, y) == (29.15, 6.4):
                door.update(source="photo-video", inferred=False)
            plan["doors"].append(door)
        patches = getattr(corrections, "WALK_PATCHES", {}).get(fid, ())
        for x, y, w, h, *label in patches:
            plan["zones"].append(dict(x=x, y=y, w=w, h=h, type="floor_corridor",
                                      name=label[0] if label else "연결 문턱", inferred=True))
        if fid == "lib-1f":
            west.register_library_ground(plan)
            for zone in plan["zones"]:
                if zone["name"] == "서북 부속실 (미개방)":
                    zone["walkable"] = False
        if fid == "lib-4f":
            register_fourth_floor(plan)
        if fid in corrections_by_floor:
            corrections_by_floor[fid](plan)
        overhead = getattr(corrections, "OVERHEAD", {}).get(fid, ())
        omit = getattr(corrections, "OMIT_WALLS", {}).get(fid, ())
        walls = []
        for w in plan["walls"]:
            edge = tuple(w[k] for k in ("x1", "y1", "x2", "y2"))
            if edge in omit or edge[2:] + edge[:2] in omit:
                continue
            if edge in overhead or edge[2:] + edge[:2] in overhead:
                w["overhead"] = True
            # Photograph 86: the opening is measured from the intermediate
            # stair landing, 1.815 m above the ground floor.
            if fid == "4h-1f" and w["kind"] == "window" and edge == (.76, 24.3, .76, 26.8):
                w.update(sillHeight=2.65, windowTop=4.24, height=4.335)
            walls.append(w)
        plan["walkPolygons"], plan["floorPatches"] = floor_surfaces(plan["zones"])
        plan["walls"] = split_walls(expose_glazing(walls), plan["doors"])
        if fid == "lib-4f":
            open_toktok_stair_front(plan)
        if fid == "1h-1f":
            from floorplan_photo_hq_lobby import apply as correct_hq_lobby
            correct_hq_lobby(plan)
            from floorplan_photo_hq_link import apply as fit_ground_library_door
            fit_ground_library_door(plan)
            from floorplan_photo_hq_front_walls import apply as fit_hq_front_walls
            fit_hq_front_walls(plan)
        if fid == "3h-1f":
            plan["walls"] = mark_photo_wall(plan["walls"], 13.7, 83.0, 92.2)
        compiled[fid] = plan
    return compiled


if __name__ == "__main__":
    data = load_plans()
    tmp = OUTPUT.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(OUTPUT)
    print(f"{len(data)} plans, {sum(len(p['walkPolygons']) for p in data.values())} floor polygons")

"""Replace individually registered deciduous trees at their existing survey positions.

Photos 23–26 show golden and russet crowns in Hall 2's courtyard and on the
east side of the lawn. Photos 55–57 show the nearly bare field row facing
ochre/red Hall 4 maples. Photo 89 shows the darker, open-branched lawn trees.
Species names below select asset shapes and autumn variants, not identifications.
"""
from collections import Counter
import re


STAND_TREE = re.compile(r"운동장 관람석 가로수 (\d+) · (줄기|수관 단순화)")
EAST_FIELD = re.compile(r"8호관 운동장 동변 · 잎나무 (\d+)")
HALL4_MAPLE = re.compile(r"4호관 후문 · 사진 속 단풍나무 (\d+)")
COURTYARD = re.compile(r"2호관 안마당 · 항공사진 수관 ([12])")


def replace_registered_trees(roots, place_existing):
    """Place one asset per complete old tree; its planter, soil and rail stay in place."""
    counts = Counter()

    def replace(obj, species, zone, index, companion=None):
        if place_existing(obj, species, zone, index, companion=companion):
            counts[zone] += 1

    # Each of the sixteen planting boxes and trees shares the same survey label;
    # the independently modelled box/hedge is retained, including its collisions.
    plaza = sorted((o for o in roots["SITE"].children_recursive
                    if o.type == "MESH" and o.get("부위") == "광장 수목함과 나무"
                    and o.name.endswith(" · 나무")), key=lambda o: o.name)
    for i, tree in enumerate(plaza, 1):
        if tree.name.startswith("둥근 잔디"):
            species = "amber-maple" if "남변" in tree.name else "autumn-maple"
        else:
            species = "bare-oak" if i % 3 else "winter-maple"
        replace(tree, species, "광장 수목함", i)

    # These are two different rows on opposite edges of the playing field.
    # The bleacher row's wood and leaves were separate Blender objects.
    stand = {}
    east = []
    for obj in roots["H8"].children_recursive:
        if obj.type != "MESH":
            continue
        label = obj.get("부위", "")
        match = EAST_FIELD.fullmatch(label)
        if match:
            east.append((int(match[1]), obj))
        match = STAND_TREE.fullmatch(label)
        if match:
            stand.setdefault(int(match[1]), {})[match[2]] = obj
    for index, tree in sorted(east):
        replace(tree, "winter-maple", "운동장 동변", index)
    for index, parts in sorted(stand.items()):
        if "줄기" in parts and "수관 단순화" in parts:
            replace(parts["줄기"], "bare-oak", "운동장 관람석", index, parts["수관 단순화"])

    for root, pattern, zone, species in (
        (roots["H4"], HALL4_MAPLE, "4호관 후문", ("autumn-maple", "amber-maple")),
        (roots["LAND"], COURTYARD, "2호관 안마당", ("autumn-maple", "amber-maple")),
    ):
        for tree in list(root.children_recursive):
            match = pattern.fullmatch(tree.get("부위", "")) if tree.type == "MESH" else None
            if match:
                index = int(match[1])
                replace(tree, species[index - 1], zone, index)
    return dict(counts)

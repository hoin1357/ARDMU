"""Local topology corrections in drawing metres (x east, y north).

Inferred openings mark access from a drawn common passage into a mapped room
when the source has a continuous wall but omits the door symbol. Their exact
centres are approximate. Unmapped rooms are excluded.
"""

OPENINGS = {
    '3h-1f': [
        # South of the main corridor, ordered west to east.
        (3.4, 11.3, 1.05, 'H'), (12.7, 11.3, 1.05, 'H'),
        (56.85, 11.3, 1.05, 'H'), (63.9, 11.3, 1.05, 'H'),
        (73.3, 11.3, 1.05, 'H'), (82.8, 11.3, 1.05, 'H'),
        (95.35, 11.3, 1.05, 'H'),
        # North of the main corridor, including the two end stair landings.
        (2.4, 13.7, 1.15, 'H'), (16.25, 13.7, 1.05, 'H'),
        (25.4, 13.7, 1.05, 'H'), (57.7, 13.7, 1.05, 'H'),
        (60.5, 13.7, 1.30, 'H'),  # Corridor-facing entrance to the drawn EV? cabin.
        (66.8, 13.7, 1.05, 'H'), (71.45, 13.7, 1.05, 'H'),
        (77.9, 13.7, 1.05, 'H'),
        (94.7, 13.7, 2.38, 'H'),  # Photographed entry east of the observation windows.
        (98.7, 13.7, 1.15, 'H'),
    ],
    # Fourth room in the row, aligned with its three drawn neighbours.
    '4h-6f': [(9.5, 22, 0.95, 'V')],
    # Photo 54 and 6호관정문에서시작한내부.mp4 (00:46) show the inner stair
    # passage to the right of the panel on the vestibule wall.
    '6h-1f': [(29.15, 6.4, 1.20, 'H')],
}

# Only these low lines run across a confirmed route. Other low walls, e.g.
# terrace parapets, retain their ordinary physical behaviour.
OVERHEAD = {
    # Steel canopy perimeter above the front approach, visible in video pin 1.
    '3h-1f': [(46.8, 0.3, 54.8, 0.3), (46.8, 0.3, 46.8, 3), (54.8, 0.3, 54.8, 3)],
    '4h-1f': [(9.35, 23.83, 12.25, 23.83), (9.35, 31.49, 12.25, 31.49)],
    '4h-6f': [(9.17, y, 16.41, y) for y in (59.8, 61.3, 62.8)],
    '6h-1f': [(41, 9.7, 41, 12.5)],
}

# Photo 86 and the 00:39 video view show the two projected sides of the
# return flight. Their rails and stringers are part of the modelled stair.
OMIT_WALLS = {
    '4h-1f': [(2.6, 28.2, 9.1, 28.2), (2.6, 29.8, 9.1, 29.8)],
}

# Drawn stair lobby threshold. The wing corridor ends at y=12.5 and the stair
# room's fill only begins at y=13 despite its doorway at (81.8, 12.5).
WALK_PATCHES = {
    '6h-1f': [(80, 12.5, 5.8, 0.5)],
}

"""Outdoor public approaches confirmed in the university's entrance photographs."""
from patrol_path_assets import east, gate_seam, h7, north, upper, west


def apply(roots):
    east.apply(roots)
    gate_seam.apply(roots)
    h7.apply(roots)
    north.apply(roots)
    upper.apply(roots)
    west.apply(roots)

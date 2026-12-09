"""Exterior surfaces documented by the street-level camera survey."""
from survey_road_edges import apply as build_retaining_walls
from survey_road_frontages import apply as build_frontages
from survey_road_poles import apply as build_street_fittings
from survey_roadviews import apply as build_road_surfaces


def apply(roots):
    build_road_surfaces(roots)
    build_retaining_walls(roots)
    build_frontages(roots)
    build_street_fittings(roots)

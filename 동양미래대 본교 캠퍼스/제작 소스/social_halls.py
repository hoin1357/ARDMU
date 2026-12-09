"""Apply the source-checked exterior details for Halls 2 through 5."""
from social_halls_assets.h23 import social_h23
from social_halls_assets.h45 import social_h45


def apply(roots):
    social_h23.apply(roots)
    social_h45.apply(roots)

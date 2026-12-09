"""Seoul's 2025 S-Map 1 m terrain, aligned with the local campus model."""
from math import floor
from pathlib import Path
import numpy as np

VERTICAL_OFFSET_M = 13.62
with np.load(Path(__file__).with_name('seoul-terrain-2025.npz'),allow_pickle=False) as archive:
    _height = archive['height_cm']
    _x0, _y0 = map(int, archive['origin_xy'])


def absolute_height(x, y):
    """Interpolate the city's digital terrain elevation in metres."""
    u, v = x - _x0, y - _y0
    i, j = floor(u), floor(v)
    if not (0 <= i < _height.shape[1]-1 and 0 <= j < _height.shape[0]-1):
        raise ValueError(f'Outside the campus DEM at ({x:g}, {y:g})')
    a, b = u-i, v-j
    low = (1-a)*_height[j,i]+a*_height[j,i+1]
    high = (1-a)*_height[j+1,i]+a*_height[j+1,i+1]
    return float(((1-b)*low+b*high)/100)


def ground_z(x, y):
    """Return model Z, adopted from the 12.92 m plaza at the library."""
    return absolute_height(x, y) - VERTICAL_OFFSET_M

"""Common ground frame for the Dongyang Mirae VWorld 1000 × 733 reference.

Pixel integer indices address pixel CENTRES. Slippy-map tile bounds address
pixel EDGES. Campus-local +X points along the south façades towards building
1; +Y points across the plaza. Heights are independent of this XY system.
Uses the VWorld web-mercator tile grid, not the illustrated campus map.
"""
import math

ZOOM = 19
TILE_SIZE = 256
FIRST_TILE = (446906, 203151)
ORIGIN = (362.0, 384.5)
A = 6378137.0
ECC2 = 0.0066943799901413165
WORLD_PIXELS = TILE_SIZE * 2 ** ZOOM
MERCATOR_PIXEL = 2 * math.pi * A / WORLD_PIXELS


def unrotate(p, centre, angle):
    dx, dy = p[0] - centre[0], p[1] - centre[1]
    t = math.radians(angle)
    c, s = math.cos(t), math.sin(t)
    return (centre[0] + c * dx - s * dy, centre[1] + s * dx + c * dy)


def mosaic_pixel(u, v):
    """Continuous original EPSG:3857 tile mosaic coordinates (edges at integers)."""
    # Revert PIL.rotate(+2.5°), thumbnail 1010×740→1000×733, crop
    # [170,340,1180,1080], then PIL.rotate(+29.4°) on the 1280-square mosaic.
    r, s = unrotate((u + .5, v + .5), (500.0,366.5), 2.5)
    return unrotate((170.0 + r * 1010 / 1000, 340.0 + s * 740 / 733),
                    (640.0,640.0), 29.4)


def lonlat(u, v):
    rx, ry = mosaic_pixel(u, v)
    px = FIRST_TILE[0] * TILE_SIZE + rx
    py = FIRST_TILE[1] * TILE_SIZE + ry
    return (px / WORLD_PIXELS * 360 - 180,
            math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * py / WORLD_PIXELS)))))


ORIGIN_LON_LAT = lonlat(*ORIGIN)
_latitude = math.radians(ORIGIN_LON_LAT[1])
_sine = math.sin(_latitude)
_den = 1 - ECC2 * _sine * _sine
# Exact differential of WGS84 ellipsoid arc lengths with respect to EPSG:3857
# metres, at the origin. East and north differ slightly in pseudo-Mercator.
_east_scale = math.cos(_latitude) / math.sqrt(_den)
_north_scale = math.cos(_latitude) * (1 - ECC2) / _den ** 1.5
METRES_PER_PIXEL = (MERCATOR_PIXEL * math.sqrt(_east_scale * _north_scale)
                    * math.sqrt((1010/1000) * (740/733)))


def xy(u, v):
    """Rectified raster pixel centre → local metric XY (matching façade axes)."""
    return (float(u - ORIGIN[0]) * METRES_PER_PIXEL,
            float(ORIGIN[1] - v) * METRES_PER_PIXEL)


def uv(x, y):
    return (ORIGIN[0] + x / METRES_PER_PIXEL, ORIGIN[1] - y / METRES_PER_PIXEL)


def geodetic_en(u, v):
    """Tangent-grid metres east and north, for independent distance QA."""
    a, b = mosaic_pixel(*ORIGIN)
    c, d = mosaic_pixel(u, v)
    return ((c-a) * MERCATOR_PIXEL * _east_scale,
            (b-d) * MERCATOR_PIXEL * _north_scale)


def raster_matrix():
    s = METRES_PER_PIXEL
    return [[s, 0.0, -s*ORIGIN[0]], [0.0, -s, s*ORIGIN[1]], [0.0, 0.0, 1.0]]

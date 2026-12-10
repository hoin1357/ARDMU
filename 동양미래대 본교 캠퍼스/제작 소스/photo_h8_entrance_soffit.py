"""Build only the sloping underside visible right of the entrance stair (Hall 8 1F)."""
import json
import math
from pathlib import Path

import bpy

from survey_geometry import Space, _materials

DATA = json.loads((Path(__file__).with_name('viewer') /
                   'photo_h8_entrance_soffit.json').read_text(encoding='utf8'))


def apply_entrance_soffit(roots):
    hall = roots['H8']
    objects = [o for o in hall.children if o.type == 'MESH'
               and o.get('survey_level') == DATA['floor']]
    if any(o.get(DATA['tag']) or o.get('부위', '').endswith(' · ' + DATA['part']) for o in objects):
        return 0
    sources = [o for o in objects if o.get('부위', '').endswith(' · 반전 계단 콘크리트 밑면')]
    pocket = [o for o in objects if o.get('부위', '').endswith(' · 승강기 전실 측벽')]
    anchors = [o for o in objects if o.get('survey_plan')]
    if len(anchors) != 1 or len(sources) != 1 or not pocket:
        return 0
    p = json.loads(anchors[0]['survey_plan'])
    shift = p.get('stairShift', ())
    if len(shift) != 2 or not (-3 < shift[0] < 0 and -5 < shift[1] < -1):
        return 0
    # Keep the existing concrete shader intact, including any packed maps.
    mat = sources[0].active_material
    if not mat or mat.name != '현장사진 · concrete':
        return 0
    _materials['concrete'] = mat
    angle = math.degrees(p['angle'])
    entrance = Space(roots,'H8','8호관 1층 입구',p['origin'],angle,DATA['floor'])
    s = Space(roots,'H8','8호관 1층 입구',entrance.world(*shift,0),angle,DATA['floor'])
    # No new flight, floor, furniture or destination. The shallow notch
    # protects the filmed flat lift vestibule behind its existing partition.
    s.part_properties[DATA['part']] = {DATA['tag']:True,'estimate':True}
    for face in DATA['quads']:
        coords = [DATA['points'][i] for i in face]
        # UVs in stair-local metres, same projection in Blender and Three.
        n = [(coords[1][(i+1)%3]-coords[0][(i+1)%3])*(coords[2][(i+2)%3]-coords[0][(i+2)%3])
             -(coords[1][(i+2)%3]-coords[0][(i+2)%3])*(coords[2][(i+1)%3]-coords[0][(i+1)%3]) for i in range(3)]
        axis = max(range(3),key=lambda i:abs(n[i]))
        uv = [tuple(x[k] for k in range(3) if k != axis) for x in coords]
        s.face(DATA['part'],coords,'concrete',uv=uv)
    s.finish()
    return 1

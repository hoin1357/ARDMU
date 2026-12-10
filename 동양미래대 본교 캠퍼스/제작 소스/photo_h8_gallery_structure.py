"""User-marked 8H gallery stair/planter and wall; dimensions are model-relative."""
from pathlib import Path
import json

def build(s):
    data=json.loads((Path(__file__).parent/'viewer'/'photo_h8_gallery_structure.json').read_text(encoding='utf8'))
    door=json.loads((Path(__file__).parent/'viewer'/'photo_h8_closed_return.json').read_text(encoding='utf8'))
    label='갤러리 뒤막음과 계단 화단'
    for typ,mat,*a in data['gallery']+door['parts']:
        if typ=='box': s.box(label,*a,mat)
        elif typ=='rod':
            p,q,r,n=a;s.rod(label,p,q,r,mat,sides=n)
        elif typ=='face':s.face(label,a[0],mat)
        else:raise ValueError(typ)
    s.blocks.extend(r.copy() for r in data['galleryBlocks'])

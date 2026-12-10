"""Registered ground-floor correction at the side of the ATM (not a new building link)."""
from pathlib import Path
import json

def add_mouth(space, sections):
    data=json.loads((Path(__file__).parent/'viewer'/'photo_h8_atm_mouth.json').read_text(encoding='utf8'))
    label='ATM 옆 실내복도 입구'
    for mat,*a in data['boxes']:space.box(label,*a,mat)
    space.blocks.extend(r.copy() for r in data['blocks'])
    # The room bay is review-only and not present in a stand-alone native file.
    # Close on the far side of the short threshold there, never behind the ATM.
    space.box('ATM 근접 촬영 범위 경계',8.54,-5.665,0,.02,1.12,2.55,'concrete',block=True)
    sections.append(data['bridge'].copy())

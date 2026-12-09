"""Generate compact, seamless facade finish maps for the Dongyang Mirae campus.

The palette and finish types come from the university exterior photographs.
The chips, pores and joints are illustrative surface detail at plausible scale.
The tiles do not copy photograph lighting, windows or other site features.
"""
from pathlib import Path
import json

import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parent
TARGET = ROOT / 'facade_tiles'
SIZE = 1024
FAMILIES = {
    'brick_red': {
        'seed': 23, 'brick': [155,98,78], 'mortar': [177,157,138],
        'variance': [12,8,6], 'clinker_rate':.08, 'span': [1.60,1.072],
        'source': 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus3-1.jpg',
    },
    'brick_brown': {
        'seed': 45, 'brick': [131,81,63], 'mortar': [151,137,119],
        'variance': [15,9,6], 'clinker_rate':.17, 'span': [1.60,1.072],
        'source': 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus6-1.jpg',
    },
    'brick_rose': {
        'seed': 72, 'brick': [176,118,108], 'mortar': [196,194,191],
        'variance': [15,10,9], 'clinker_rate':.19, 'span': [1.60,1.072],
        'source': 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus8-1.jpg',
    },
    'rose_granite': {
        'seed': 131, 'base': [190,160,148], 'span': [1.0,1.0],
        'source': 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus1-2.jpg',
    },
    'light_stone': {
        'seed': 143, 'base': [191,187,175], 'span': [1.0,1.0],
        'source': 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus5-1.jpg',
    },
    'coated_metal': {
        'seed': 161, 'base': [238,238,237], 'span': [1.0,1.0],
        'source': 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus9-1.jpg',
    },
}


def smooth(x):
    t=np.clip(x,0.,1.)
    return t*t*(3.-2.*t)


class Noise:
    """Periodic value noise at several physical scales with one seed per material."""
    def __init__(self,seed):
        self.rng=np.random.default_rng(seed)
        axis=(np.arange(SIZE,dtype=np.float32)+.5)/SIZE
        self.u,self.v=np.meshgrid(axis,axis)

    def field(self,nx,ny=None):
        ny=ny or nx
        a=self.rng.standard_normal((ny,nx),dtype=np.float32)
        sx=(self.u*nx).astype(np.float32); sy=(self.v*ny).astype(np.float32)
        ix=sx.astype(np.int32);iy=sy.astype(np.int32)
        tx=smooth(sx-ix).astype(np.float32)
        ty=smooth(sy-iy).astype(np.float32)
        ax=(ix+1)%nx; ay=(iy+1)%ny
        row0=a[iy,ix]*(1.-tx)+a[iy,ax]*tx
        row1=a[ay,ix]*(1.-tx)+a[ay,ax]*tx
        return (row0*(1.-ty)+row1*ty)*1.32

    def sand(self):
        return self.rng.normal(0.,1.,(SIZE,SIZE)).astype(np.float32)


def materials_brick(n,spec):
    # Eight stretchers across sixteen alternating courses, 10-mm nominal joints.
    # The slight edge irregularity is generated once over the repeating surface.
    misalign_x=n.field(92,118)*.00043+n.field(28,24)*.00032
    misalign_y=n.field(104,82)*.00045+n.field(20,18)*.00038
    world_x=n.u*spec['span'][0]+misalign_x
    world_y=n.v*spec['span'][1]+misalign_y
    course=np.floor(world_y/.067).astype(np.int32)
    x_with_bond=world_x+(course%2)*.1
    bx=np.floor(x_with_bond/.20).astype(np.int32)%8
    by=course%16
    dx=np.minimum(x_with_bond%.20,.20-x_with_bond%.20)
    dy=np.minimum(world_y%.067,.067-world_y%.067)
    # Inside a unit, a softly irregular bevel meets a recessed mortar joint.
    signed_distance=np.minimum(dx-.0045,dy-.0045)
    coverage=smooth((signed_distance+.0009)/.0022)
    bevel=smooth((signed_distance+.0017)/.0047)
    unit=n.rng.normal(0.,.82,(16,8)).astype(np.float32)[by,bx]
    firing=n.rng.normal(0.,.8,(16,8)).astype(np.float32)[by,bx]
    cinnamon=n.field(48,40)
    baked=n.field(112,86)
    clay_grit=n.field(295,270)
    grain=n.sand()
    stain=n.field(7,9)
    oxide=smooth((n.field(38,48)-1.25)*2.5)
    quartz=smooth((n.field(292,245)-1.45)*2.25)
    pores=smooth((n.field(240,228)-1.45)*3.)
    clay=np.zeros((SIZE,SIZE,3),np.float32)+np.asarray(spec['brick'],np.float32)
    clay+=unit[:,:,None]*np.asarray(spec['variance'],np.float32)
    clay+=firing[:,:,None]*np.asarray([5.,.4,-3.5],np.float32)
    # Some individual bricks change toward plum, charcoal and umber in the
    # H5 and H7 close views. The color shift follows brick outlines.
    dark_units=(n.rng.uniform(size=(16,8))<spec['clinker_rate']).astype(np.float32)[by,bx]
    clay-=dark_units[:,:,None]*np.asarray([26.,13.,7.],np.float32)
    clay+=(4.0*cinnamon+3.1*baked+3.9*clay_grit+2.0*grain+1.7*stain)[:,:,None]
    clay+=oxide[:,:,None]*np.asarray([-9.,-7.,-4.5],np.float32)
    clay+=quartz[:,:,None]*np.asarray([12.,12.,10.],np.float32)
    clay-=pores[:,:,None]*14.
    mortar=np.zeros((SIZE,SIZE,3),np.float32)+np.asarray(spec['mortar'],np.float32)
    mortar+=(4.9*baked+3.1*clay_grit+2.6*grain+2.3*stain)[:,:,None]
    base=mortar*(1.-coverage[:,:,None])+clay*coverage[:,:,None]
    relief=bevel*(.0038+.00028*unit+.00032*cinnamon+.00016*baked)
    relief+=.00017*clay_grit+.000095*grain+.00016*quartz-.00034*pores
    rough=np.clip(.78+.04*cinnamon+.025*grain+.075*(1.-coverage),.62,.96)
    # A small physical amount of ambient occlusion is limited to the joint bevel.
    occlusion=.96+.04*bevel
    return base,relief,rough,occlusion,0.


def materials_stone(n,spec,rose):
    broad=n.field(7,9)
    cloud=n.field(43,38)
    clusters=n.field(149,132)
    crystal=n.field(315,278)
    fine=n.sand()
    # Discrete mineral inclusions. The light aggregate is fine and evenly colored.
    mica=smooth((clusters*.62+crystal*.62-1.02)*2.95)
    feldspar=smooth((n.field(155,132)+.34*cloud-.93)*2.6)
    quartz=smooth((crystal*-1.-.99)*2.3)
    base=np.zeros((SIZE,SIZE,3),np.float32)+np.asarray(spec['base'],np.float32)
    variation=1.65*broad+2.25*cloud+1.8*clusters+2.1*crystal+1.55*fine
    base+=variation[:,:,None]
    if rose:
        base-=mica[:,:,None]*np.asarray([44.,37.,32.],np.float32)
        base+=feldspar[:,:,None]*np.asarray([10.,5.,4.],np.float32)
        base+=quartz[:,:,None]*np.asarray([18.,19.,19.],np.float32)
        relief=.000115*clusters+.000060*crystal+.000065*fine-.000115*mica
        rough=np.clip(.53+.05*cloud+.04*mica-.065*quartz,.37,.69)
    else:
        base-=mica[:,:,None]*np.asarray([21.,19.,17.],np.float32)
        base+=feldspar[:,:,None]*np.asarray([7.,7.,6.],np.float32)
        base+=quartz[:,:,None]*np.asarray([10.,10.,9.],np.float32)
        relief=.00011*clusters+.000068*crystal+.000070*fine-.00011*mica
        rough=np.clip(.68+.035*cloud+.035*mica-.04*quartz,.53,.80)
    return base,relief,rough,np.ones_like(fine),0.


def materials_coating(n,spec):
    orange_peel=n.field(167,153)
    gloss=n.field(16,23)
    grain=n.sand()
    base=np.zeros((SIZE,SIZE,3),np.float32)+np.asarray(spec['base'],np.float32)
    base+=(.85*gloss+1.8*orange_peel+.55*grain)[:,:,None]
    relief=.00005*orange_peel+.000027*grain
    rough=np.clip(.43+.021*gloss+.027*orange_peel,.34,.52)
    return base,relief,rough,np.ones_like(rough),.15


def tangent_normals(height,span):
    ux=(np.roll(height,-1,1)-np.roll(height,1,1))*(SIZE/(2*span[0]))
    vy=(np.roll(height,-1,0)-np.roll(height,1,0))*(SIZE/(2*span[1]))
    # Image rows point down; tangent-space +Y points toward increasing Blender V.
    inv=1./np.sqrt(1.+ux*ux+vy*vy)
    result=np.stack((-ux*inv,vy*inv,inv),axis=-1)
    return (result*.5+.5)*255.


def jpeg(name,arr,quality):
    data=np.rint(np.clip(arr,0,255)).astype(np.uint8)
    Image.fromarray(data).save(TARGET/name,quality=quality,subsampling=0,optimize=True)


def generate():
    TARGET.mkdir(exist_ok=True,parents=True)
    manifest={}
    for family,spec in FAMILIES.items():
        n=Noise(spec['seed'])
        if family.startswith('brick'):
            base,height,rough,occ,metal=materials_brick(n,spec)
        elif family=='coated_metal':
            base,height,rough,occ,metal=materials_coating(n,spec)
        else:
            base,height,rough,occ,metal=materials_stone(n,spec,family=='rose_granite')
        normals=tangent_normals(height,spec['span'])
        orm=np.stack((occ,rough,np.full_like(rough,metal)),axis=-1)
        jpeg(f'{family}_base.jpg',base,88)
        jpeg(f'{family}_normal.jpg',normals,90)
        jpeg(f'{family}_orm.jpg',orm*255.,88)
        manifest[family]={
            'span_m':spec['span'],
            'base':f'{family}_base.jpg',
            'normal':f'{family}_normal.jpg',
            'orm':f'{family}_orm.jpg',
            'base_color_space':'sRGB',
            'normal_convention':'OpenGL +Y',
            'roughness_approx':round(float(np.median(rough)),2),
            'metallic':metal,
            'source_reference':spec['source'],
            'mapping':'벽돌·표면 입자의 크기와 미세 요철은 사진 인상을 재현한 물리 단위 표현값입니다. 개별 자재 실측값은 모름.',
        }
        print(family,flush=True)
    (TARGET/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')


if __name__=='__main__':
    generate()

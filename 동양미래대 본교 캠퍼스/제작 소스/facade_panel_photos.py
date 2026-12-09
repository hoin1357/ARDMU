"""Generate de-lit finish maps from the photographed panel interiors.

The source pixels are stored as small crops in panel_photo/samples.npz. No 
windows, façade graphics, cast shadows or building outlines enter the map.
The existing facade geometry supplies all surveyed joints.
"""
from pathlib import Path
import json

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent
TARGET = ROOT / 'facade_tiles' / 'panel_photo'
H3 = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus4-1.jpg'
FIELD = 'https://m.blog.naver.com/money1950/224062473501'
H7 = 'https://smap1.eseoul.go.kr:5432/tile.sqlite/building_2025/10/543/480.jpg'
H5 = 'https://smap2.eseoul.go.kr:5432/tile.sqlite/building_2025/10/544/479.jpg'
PHOTO = {
    'h3': (ROOT/'evidence23/campus4-1.jpg', H3),
    'field': (ROOT.parent/'dmu-courtyard-evidence/naver25-22.jpg', FIELD),
    'h7': (ROOT/'reference7/ortho-east-0-1.jpg', H7),
    'h5': (ROOT/'refs45/atlas-small-h5.jpg', H5),
}
# Each box is inside a single panel between seams. The field samples come
# from the same green and warm opaque ribbons on the right of the photograph.
RECT = {
    'h3_orange': ('h3', [(153,295,182,301),(191,295,220,301),(266,305,294,310),
                         (677,296,699,301),(708,305,739,311),(785,294,816,300),
                         (190,398,219,402),(260,410,288,415)]),
    'h3_silver': ('h3', [(421,286,458,293),(470,297,516,304),(526,285,571,292),
                         (580,310,618,317),(430,396,460,401),(533,411,567,415)]),
    'h3_white': ('h3', [(165,100,201,111),(273,117,315,130),(329,136,374,146),
                        (740,97,762,109),(840,117,884,127)]),
    'h6_spandrel': ('field', [(836,196,851,211),(875,191,893,204),(928,183,942,196),
                              (844,66,857,78),(888,62,898,69),(921,50,934,60)]),
    'paint_fine': ('h7', [(1063,124,1096,132),(1141,125,1178,138),(1203,179,1239,191),
                          (924,198,960,208),(1414,125,1444,134)]),
    'h5_light': ('h5', [(320,118,338,129),(324,143,338,155),
                         (407,131,421,139),(461,132,475,138)]),
}
# The reference colors of H6/H7/H5 are neutral normalization targets used
# by the Blender shader to preserve the separate photographed colour zones.
NEUTRAL = {'h6_spandrel': (228,229,222), 'paint_fine': (234,234,231),
           'h5_light': (234,234,231)}
ROUGH = {'h3_orange':.49,'h3_silver':.40,'h3_white':.50,
         'h6_spandrel':.47,'paint_fine':.79,'h5_light':.78}
SIZE = 320


def load_samples():
    archive=TARGET/'samples.npz'
    if archive.exists():
        with np.load(archive) as source:
            return {k:[source[f'{k}_{i}'] for i in range(len(boxes))]
                    for k,(_,boxes) in RECT.items()}
    samples={}
    for name,(photo,boxes) in RECT.items():
        picture=Image.open(PHOTO[photo][0]).convert('RGB')
        samples[name]=[np.asarray(picture.crop(b)) for b in boxes]
    np.savez_compressed(archive,**{f'{k}_{i}': a for k,series in samples.items()
                                   for i,a in enumerate(series)})
    return samples


def median_rgb(samples):
    return np.median([np.median(a,axis=(0,1)) for a in samples],axis=0)


def subtract_light(tile):
    """Remove overall exposure and the broad light gradient per crop/channel."""
    h,w=tile.shape[:2]
    y,x=np.mgrid[-1:1:complex(h),-1:1:complex(w)]
    terms=np.stack((np.ones_like(x),x,y),axis=-1).reshape(-1,3)
    observed=tile.reshape(-1,3).astype(float)
    plane=terms@np.linalg.lstsq(terms,observed,rcond=None)[0]
    return np.clip(observed-plane,-9,9).reshape(h,w,3)


def periodic_sample(tile,u,v):
    """Use reflection at the sample edges to close the map with continuous values."""
    h,w=tile.shape[:2]
    def index(coord,limit):
        p=(1-np.abs(2*(coord % 1)-1))*(limit-1)
        i=np.minimum(p.astype(int),limit-2)
        return i,(p-i)[:,:,None]
    x,fx=index(u,w)
    y,fy=index(v,h)
    top=tile[y,x]*(1-fx)+tile[y,x+1]*fx
    bottom=tile[y+1,x]*(1-fx)+tile[y+1,x+1]*fx
    return top*(1-fy)+bottom*fy


def generate():
    TARGET.mkdir(exist_ok=True,parents=True)
    samples=load_samples()
    manifest={}
    white=median_rgb(samples['h3_white'])
    y,x=(np.mgrid[:SIZE,:SIZE]+.5)/SIZE
    for index,(name,tiles) in enumerate(samples.items()):
        median=median_rgb(tiles)
        # White panel in the same shot is the scene-relative reference.
        # Recover a sane base colour under neutral lighting. Direct sun clipped
        # some orange-channel highlights so this is not a measured albedo.
        if name in NEUTRAL:
            calibrated=np.array(NEUTRAL[name],float)
        else:
            calibrated=np.clip(median/white*np.array([218.,217.,211.]),0,249)
        layers=np.zeros((SIZE,SIZE,3),float)
        delta=np.array([np.median(t,axis=(0,1))-median for t in tiles])
        # Differences in panel interiors and photographed grain are both kept.
        # Remove broad cast-light gradients and mute JPEG/chroma speckles.
        for i,t in enumerate(tiles):
            phase=i*.387+index*.137
            weight=(1+np.cos(2*np.pi*(x+i*.732)))*(1+np.sin(2*np.pi*(y+i*.579)))
            res=subtract_light(t)
            level=periodic_sample(res,(1+i%3)*x+phase,(2+(i+1)%4)*y+phase*.73)
            mixed=.65*level+.35*np.mean(level,axis=-1,keepdims=True)
            layers+=(weight[:,:,None]*(mixed+np.clip(delta[i],-5,5)*.5))/len(tiles)
        layers-=np.mean(layers,axis=(0,1))
        base=calibrated+1.3*layers
        luma=np.einsum('ijk,k->ij',layers,[.213,.715,.072])
        # Submillimetre response, fitted to the smoothness visible in the image.
        gx=(np.roll(luma,-1,1)-np.roll(luma,1,1))*.018
        gy=(np.roll(luma,-1,0)-np.roll(luma,1,0))*.018
        normal=np.stack((-gx,gy,np.ones_like(gx)),axis=-1)
        normal/=np.linalg.norm(normal,axis=2,keepdims=True)
        rough=np.clip(ROUGH[name]+luma*.008,.22,.95)
        orm=np.stack((np.ones_like(x),rough,np.full_like(x,.0)),axis=-1)*255
        maps={}
        for key,pixels in [('base',base),('normal',(normal+1)*127.5),('orm',orm)]:
            fn=f'{name}_{key}.png'
            Image.fromarray(np.uint8(np.clip(pixels+.5,0,255))).save(TARGET/fn,optimize=True)
            maps[key]='panel_photo/'+fn
        pid,boxes=RECT[name]
        manifest[name]=dict(maps,span_m=[1.36,.88],source_reference=PHOTO[pid][1],
                            rgb_reference=calibrated.round().astype(int).tolist(),
                            rgb_photograph=median.round().astype(int).tolist(),
                            source_image=PHOTO[pid][0].name,source_patch_boxes=boxes,
                            mapping='사진 속 판 내부의 밝기 기울기를 뺀 표본. 거칠기와 표면 반응은 사진 인상에 맞춘 근사값. 실제 재료 규격 미확인.')
    result=TARGET.parent/'panel_photo.json'
    result.write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
    print({k:v['rgb_reference'] for k,v in manifest.items()})


if __name__=='__main__':
    generate()

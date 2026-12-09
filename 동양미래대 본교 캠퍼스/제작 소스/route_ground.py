"""Campus walkway boundaries read against the 2025 orthophoto and school images.

XY axes use the common Blender metre frame. The compressed patches consist of
clipped triangles, retaining the existing terrain height at all outer joins.
"""
import gzip
import json
from pathlib import Path


BLOCK_PAVING = '광장 서편 화단 사이 · 황갈색 블록 포장'
LANE = '3·4호관 사이 · 어두운 포장'
FORECOURT = '6호관 앞 관람석 위 · 석재 포장'
SCALE = .23898706521332963
REFERENCE = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus5-1.jpg'
AIR = 'https://smap2.eseoul.go.kr:5432/tile.sqlite/ortho_drone_25cm_2025/10/542/479.jpg'
# Horizontal edges are registered in the same scale as the old plaza clock.
# Tree crowns visibly overhang some beds. Their outline is not a collision hull.
BEDS = (
    ('시계 화단', [(-36.13,41.18),(-24.12,41.18),(-24.06,52.56),(-36.13,52.62)]),
    ('남쪽 낮은 생울타리', [(-35.07,35.35),(-24.48,35.36),(-24.08,35.72),(-24.08,37.63),
                         (-24.32,38.32),(-24.88,38.51),(-35.07,38.51),(-35.18,37.90)]),
    ('북쪽 화단 남변 생울타리', [(-33.88,57.57),(-24.23,57.57),(-24.23,58.57),(-33.88,58.57)]),
    ('북쪽 화단 동변 생울타리', [(-25.23,58.57),(-24.23,58.57),(-24.23,64.1),(-25.23,64.1)]),
)


def build(g):
    patches = json.loads(gzip.decompress(Path(__file__).with_name('route-surfaces.json.gz').read_bytes()))
    for part in patches:
        label = part['label']
        g.h.mesh(label, part['v'], part['f'], part['color'])
        g.h.roles[label] = 'walk_surface'
    for detail, outline in BEDS:
        label = '광장 서편 · '+detail
        if '생울타리' in detail:
            # Only the edges visible outside the shelter roof are traced.
            # The low clipped outline and its height follow the ground view.
            height=.44
            cx=sum(p[0] for p in outline)/len(outline)
            cy=sum(p[1] for p in outline)/len(outline)
            n=len(outline)
            verts=[(cx+(x-cx)*scale,cy+(y-cy)*scale,12.93+dz)
                   for scale,dz in ((.982,.02),(1.,height-.09),(.98,height)) for x,y in outline]
            faces=[(i+j*n,(i+1)%n+j*n,(i+1)%n+(j+1)*n,i+(j+1)*n) for i in range(n) for j in (0,1)]
            faces.append(tuple(range(n*2,n*3)))
            g.h.mesh(label,verts,faces,'#667748')
        else:
            g.h.prism(label, outline, 12.923, 12.931, '#526445')
        g.h.roles[label] = 'walk_planting'
    g.h.note('보행로와 화단 근거', AIR+' · '+REFERENCE+' · 위에서 보이는 식재대 지면 윤곽과 보행 간격. 수관 돌출부는 보행 경계에서 제외.')
    g.h.note('관람석 상부 접합', '2025년 지상사진과 정사영상의 연속 보행면을 기존 관람석 맨 윗단에 연결. 배수 경사와 단높이 실측값은 모름. https://m.blog.naver.com/money1950/224062473501')

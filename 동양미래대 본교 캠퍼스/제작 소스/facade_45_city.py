"""Editable outer-wall details read from Seoul S-Map's 2025 registered photos.

Fractions start on each CCW footprint edge and run from courtyard grade to
the main eave. No atlas pixels or baked shadows are assigned to the mesh.
"""

SOURCE='https://smap.seoul.go.kr/smap/'
TILES='https://smap2.eseoul.go.kr:5432/tile.sqlite/building_2025/10/544/'


def _draw(h,idx,name,a,b,lo,hi,color,depth=.034):
    height=h.z1-h.z0
    h.panel(name,idx,a,b,h.z0+lo*height,h.z0+hi*height,color,offset=depth,depth=0)


def _plain_window(h,idx,tag,center,width,lo,hi,glass='#526568',split=None):
    a,b=center-width/2,center+width/2
    _draw(h,idx,tag+' 창 테두리',a,b,lo,hi,'#aaa99c',.052)
    border=.065/h.edge(idx)[2]
    dz=.065/(h.z1-h.z0)
    _draw(h,idx,tag+' 창의 어두운 면',a+border,b-border,lo+dz,hi-dz,glass,.06)
    if split is not None:
        z=lo+(hi-lo)*split
        _draw(h,idx,tag+' 가로창틀',a+border,b-border,z,z+dz,'#b0b1a7',.065)


def _four(h):
    # The drone texture shows five vertically spaced dark marks, through
    # the flat southern end. At this source resolution their purpose is unclear.
    _draw(h,0,'남측 짧은 면 · 외장',0,1,0,1,'#bec1b8')
    for lo,hi in ((.009,.040),(.202,.242),(.398,.435)):
        _draw(h,0,'남측 짧은 면 · 수평 띠',.015,.981,lo,hi,'#6b7779',.047)
    for low,high in ((.061,.164),(.258,.360),(.455,.550),(.653,.748),(.844,.942)):
        _draw(h,0,'남측 중앙의 짙은 부분 · 세부 모름',.505,.566,low,high,'#637074',.054)
    # Narrow northern wings beyond either side of the separately modeled
    # glass tower. In deep shade two dark courses are readable, other details
    # lack the resolution needed to identify independent windows.
    for edge in (6,10):
        _draw(h,edge,'북측 짧은 면 · 외장',.01,.99,.07,1,'#b8bdb7')
        for lo,hi in ((.176,.210),(.385,.422)):
            if edge==10:
                _draw(h,edge,'북측 서편 · 사진에 보이는 두 띠',.012,.955,lo,hi,'#788587',.05)
    h.note('남북 짧은 면 사진',SOURCE+' · 2025 건물. '+TILES+'478.jpg')
    h.note('남북 짧은 면 판독','3D 정점·사진 UV를 묶어 정사 투영. 남면 수평 띠와 중앙의 5개 짙은 부분을 판독. 중앙부 용도와 북면 그늘 속 창틀은 모름.')


def _five(h):
    # The short east return has two single stacked openings above a lower
    # panel. The steep triangular edge at right is an occluder in the atlas.
    _draw(h,3,'동측 끝면 · 밝은 벽',.012,.546,.292,1,'#d0cfc2')
    _draw(h,3,'동측 끝면 · 저층 마감',.130,.955,.012,.273,'#aaaead')
    for center in (.445,.769):
        _draw(h,3,'동측 끝면 · 옅은 돌림띠',.035,.54,center+.094,center+.112,'#a8aca3',.048)
        _plain_window(h,3,'동측 끝면',.407,.120,center-.089,center+.094,'#53605c',split=.68)
    # The long north-east rear face has five aligned bays. The top of the
    # highest row is clipped by the source surface; only its observed lower
    # part is represented.
    _draw(h,4,'북측 동익 · 밝은 벽',.085,.988,.035,.707,'#c0beb0')
    for u in (.170,.335,.502,.665,.835):
        for lo,hi in ((.115,.270),(.344,.530)):
            _plain_window(h,4,'북측 동익',u,.080,lo,hi)
        _draw(h,4,'북측 동익 · 윗줄 창의 확인된 아랫부분',u-.037,u+.037,.633,.722,'#69787a',.057)
        _draw(h,4,'북측 동익 · 윗줄 창턱',u-.041,u+.042,.628,.641,'#aead9e',.06)
    # On the shaded rear of the west brick wing, individual lintels can be
    # read. The image does not establish pane divisions for those openings.
    _draw(h,6,'북측 서익 · 사진상 벽돌 면',.041,.992,.055,.663,'#926757')
    for a,b in ((.052,.212),(.240,.427),(.515,.635),(.656,.773),(.799,.959)):
        _draw(h,6,'북측 서익 · 확인된 개구',a,b,.382,.543,'#596264',.049)
        _draw(h,6,'북측 서익 · 밝은 인방',a,b,.542,.556,'#aaa195',.061)
    for a,b in ((.063,.203),(.301,.424),(.651,.761),(.818,.975)):
        _draw(h,6,'북측 서익 · 저층에서 보이는 인방',a,b,.234,.250,'#a39b92',.060)
    # West end has two paired dark openings per visible upper row; lower left
    # is screened. Only the continuous sill at the lower storey can be traced.
    _draw(h,7,'서측 끝면 · 벽돌 외장',.207,.983,.181,1,'#8c6052')
    for u in (.466,.765):
        for lo,hi in ((.410,.580),(.721,.901)):
            _draw(h,7,'서측 끝면 · 개구 윤곽',u-.126,u+.126,lo,hi,'#556061',.049)
            _draw(h,7,'서측 끝면 · 밝은 인방',u-.127,u+.128,hi-.002,hi+.015,'#a49f92',.061)
    _draw(h,7,'서측 끝면 · 저층 수평선',.316,.925,.246,.262,'#aaa395',.06)
    h.note('후면·끝면 사진',SOURCE+' · 2025 건물. '+TILES+'479.jpg')
    h.note('후면·끝면 판독','서울시 모델 외벽 좌표와 사진 UV로 정사 투영. 북동쪽 5열, 짧은 동면 세로 2창, 서쪽 2열과 북서측 인방. 그늘 속 창틀·가려진 하층·북쪽 최상단은 모름.')


def build(h):
    if h.key=='H4':
        _four(h)
    elif h.key=='H5':
        _five(h)

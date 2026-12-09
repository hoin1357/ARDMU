"""Classify photographic window assemblies before baking their glTF finishes."""
from glass_assets import panes

ORIGINAL_GLAZING = {
    '짙은 반사 유리','청록 창유리','청록 창유리 · A','청록 창유리 · B',
    '옅은 청록 유리','그늘 속 현관 유리 · 내부 모름','광장 현관 연한 유리 차양',
}


def _read_profile(obj,base,hall):
    if not base:
        return None
    source=base.name
    if source in ORIGINAL_GLAZING:
        label=obj.name+' '+source
    elif source.startswith('캠퍼스 외장 · '):
        label=obj.get('부위',obj.name)
        if '하부 패널' in label or '스팬드럴' in label:
            return None
        # The per-object labels in the construction sources keep panes, frames,
        # slab edges and unresolved openings separate even if they share a colour.
        leaf=label.rsplit(' · ',1)[-1].strip()
        if (not any(token in leaf for token in (
            '유리','가로창','가로 창','세로 창','상단창','좁은 창','녹색 창',
            '둥근 창','창띠','연속창','높이의 창','넓은 창','부분창','환기창',
            '마지막 창 일부','창의 어두운 면','창의 확인된 아랫부분','노출창',
            '가운데 층 창','청록 세로창'))
            or any(token in leaf for token in (
                '프레임','테두리','지지','금속','이음','가운뎃살','가로살','창살',
                '세로살','가로틀','창틀','세로틀','차양','바탕','코어 ·','주변','간판','숫자',
                '돌출 유리띠','세부 모름','옆 수목','중앙 유리탑의 단차','물끊기'))):
            return None
        if any(token in label for token in ('외곽','모름','아래쪽 박스','코어 · 지붕')):
            return None
    else:
        return None
    if hall=='H2' and label.endswith('유리 패널') and source.rsplit(' ',1)[-1] in ('3A4B50','3B5052'):
        return '어두운 창띠'
    if '차양' in source or ('차양' in label or '캐노피' in label) and '유리' in label.rsplit(' · ',1)[-1]:
        return '차양'
    if (source=='그늘 속 현관 유리 · 내부 모름' or '문짝' in label or '그늘 속' in label or '짙은 유리' in label):
        return '그늘진 문'
    if any(tok in label for tok in ('현관','커튼월','연결부','코어','유리탑','수직부','출입동')):
        return '현관과 커튼월'
    return '창'


def glaze(obj,slot_index,base_material,hall):
    profile=_read_profile(obj,base_material,hall)
    return panes.apply(obj,slot_index,base_material,hall,profile) if profile else None

"""Photo review markers. Positions and exterior normals are in Blender world space."""

import csv
import json
import math
from pathlib import Path

MARKERS = [
    ('hq-north-shrubs', 'HQ', '광장 현관 옆 관목 뒤', '관목이 가린 벽 맨 아래 약 0.9m의 마감은 확인할 수 없습니다.', (44.47, 27.66, 13.35), (0, 1, 0)),
    ('lib-roof-panel', 'LIB', '도로 쪽 옥상의 줄무늬 판', '항공사진에 청회색 줄무늬가 보입니다. 판의 용도와 실제 높이는 미확인입니다.', (21.43, 5.13, 27.25), (0, 0, 1)),
    ('lib-southwest-lower', 'LIB', '남서쪽 꺾인 벽의 하단', '도로 쪽에서 나무와 시설물이 가리는 구간입니다. 낮은 부분의 문·창과 마감은 미확인입니다.', (4.9, 8.45, 7.8), (0, -1, 0)),
    ('link-roof', 'LINK', '연결부 지붕', '사진으로 연결부의 위치와 윤곽을 확인했습니다. 위쪽 마감 재료는 미확인입니다.', (40.76, 19.07, 16.35), (0, 0, 1)),
    ('statue-east-curve', 'SITE', '동상 앞 둥근 잔디의 동쪽 끝', '항공사진에서 보이는 양 끝을 이어 그린 구간입니다. 포장과 잔디가 만나는 곡선의 정확한 위치는 미확인입니다.', (51.057, 48.396, 12.99), (0, 0, 1)),
    ('lib-garden-rail', 'SITE', '도서관 북동쪽 난간 안쪽', '난간 일부와 석재 경계는 사진에서 보입니다. 화단 사이 안쪽의 높이 차이와 벽 마감은 미확인입니다.', (38.2, 31.5, 12.97), (0, 0, 1)),
    ('lib-garden-sign', 'SITE', '도서관 동쪽 화단의 작은 표찰', '사진에서 검고 기울어진 표찰은 보입니다. 표찰에 적힌 글씨는 읽을 수 없습니다.', (43.5, 33.4, 13.28), (0, 1, 0)),
    ('h2-north-after-work', 'H2', '북쪽 코어 옆 벽돌벽', '기존 사진에는 벽돌이 보입니다. 2025년 공사 뒤에도 같은 색과 마감인지는 미확인입니다.', (99.5, 94.5, 16), (0, 1, 0)),
    ('h2-court-entry', 'H2', '안마당 현관 앞', '공식 전경에서는 나무 위로 흰 차양이 보입니다. 차양 지지부와 이 현관의 계단·난간 배치는 미확인입니다.', (93.2, 84.1, 12.4), (0, -1, 0)),
    ('h3-north-ground', 'H3', '북쪽 긴 동의 1층', '앞 건물과 나무가 서쪽 구간의 1층을 가립니다. 이 구간의 창 배치와 벽 마감이 미확인입니다.', (-24, 89.86, 14.2), (0, 1, 0)),
    ('h3-west-end', 'H3', '서쪽 끝벽의 아래층', '겨울 항공사진에서도 앞 건물과 겹쳐서 아래층 창과 벽 마감을 판독할 수 없습니다.', (-41.55, 79, 14.5), (-1, 0, 0)),
    ('h3-east-wing', 'H3', '정문 쪽 낮은 날개의 하단', '항공자료에서 낮은 날개의 윤곽을 확인했습니다. 가려진 하부 벽의 마감과 문 배치는 미확인입니다.', (62.56, 82.4, 13.55), (1, 0, 0)),
    ('h4-north-panel', 'H4', '북측 유리탑 옆 아래층', '사진에 보이는 불투명한 판과 이음새를 표현했습니다. 판이 문인지와 가려진 창 배치는 미확인입니다.', (-61.45, 86.48, 14.17), (0, 1, 0)),
    ('h4-field', 'H4', '운동장 쪽 계단창 아래', '철망과 나무가 가린 계단창의 맨 아래와 벽이 땅에 닿는 부분은 미확인입니다.', (-66.10, 55.3, 13.7), (-1, 0, 0)),
    ('h4-south-insets', 'H4', '남쪽 벽 가운데 짙은 면', '여러 층에 걸친 짙은 면은 사진에 보입니다. 이 면의 용도는 미확인입니다.', (-55.63, 25.67, 21.60), (0, -1, 0)),
    ('h5-entry-plaque', 'H5', '주현관 오른쪽 명판', '사진에서 작은 명판의 위치는 보이지만 적힌 글씨를 읽을 수 없습니다.', (-38.55, 93.97, 14.36), (-.22, -.98, 0)),
    ('h5-brick-base', 'H5', '북서 벽돌 날개 하단', '로드뷰에서 담장과 돌축대가 가리는 지면 위 약 1m 구간의 마감은 미확인입니다.', (-49.5, 112.9, 13.1), (.215, .977, 0)),
    ('h5-northeast-window', 'H5', '북동쪽 위층 창', '창의 아래쪽만 사진에서 보입니다. 윗부분까지의 높이와 창틀 배치는 미확인입니다.', (-29.9, 111, 21.8), (.245, .97, 0)),
    ('h6-field-east', 'H6', '운동장 쪽 동쪽 끝 1층', '운동장 쪽 맨 동쪽 두 칸은 새 체전 사진에도 나오지 않습니다. 이 부분의 창 크기와 배열이 미확인입니다.', (-75, 95.8, 14.3), (-.221, -.975, 0)),
    ('h7-entry-stone-edge', 'H7', '현관 왼쪽 돌띠 바깥', '학교 사진에서 밝은 돌띠를 확인했습니다. 그 바깥에 있는 어두운 바닥의 재질과 가려진 포장 경계는 미확인입니다.', (-145.78, 159.02, 21.50), (0, 0, 1)),
    ('h7-north-end', 'H7', '북쪽 끝벽과 나무 아래', '나무와 옆 건물이 가린 지상층의 창과 벽 마감은 미확인입니다. 북쪽에서 서쪽으로 돌아가는 나무 아래에 실제 통로가 있는지, 그 포장과 경계가 어떤지도 확인할 수 없습니다.', (-155, 186.5, 32), (0, 1, 0)),
    ('h8-roof-housing', 'H8', '북서쪽 옥탑 상면', '사진에서 네모난 옥탑이 보입니다. 내부 용도는 미확인입니다.', (-96.4, 37.0, 17.76), (0, 0, 1)),
    ('h8-field-connection', 'H8', '운동장과 8호관 현관 사이', '학교 사진에서 정면 돌계단과 양옆 난간을 확인했습니다. 운동장에서 이 현관으로 이어지는 실외 통로의 위치와 높이는 미확인입니다. 시작 위치에서 8호관 운동장층 현관 앞을 선택해 둘러볼 수 있습니다.', (-84.10, 36.60, 12.28), (0, 0, 1)),
    ('h8-field-rear', 'H8', '운동장 출입동 뒤편', '학교 사진은 출입동 정면을 보여 줍니다. 뒤쪽과 모서리를 돌아가는 측면의 마감·지지 구조는 미확인입니다.', (-93.307, 34.541, 13.76), (-.9806, .1959, 0)),
    ('field-east-board', 'LAND', '관람석 동쪽 안내판', '사진으로 파란 안내판의 위치를 확인했습니다. 작은 글씨와 뒤쪽 게시판의 뒷면은 미확인입니다.', (-90.47, 89.64, 13.5), (0, -1, 0)),
    ('field-glass', 'LAND', '관람석 뒤 경사 유리', '사진에서는 기울어진 유리의 일부만 보입니다. 유리 뒤 구조의 용도와 폭, 서쪽으로 가려진 구간의 길이는 미확인입니다.', (-96.44, 99.35, 14.0), (0, 0, 1)),
    ('field-west-light', 'LAND', '서쪽 골대 너머 투광등', '이 표식은 골대 너머를 보는 방향을 가리킵니다. 사진에는 투광등 윗부분만 보여 기둥 밑동의 위치와 학교 경계 안팎은 미확인입니다.', (-148.94, 90.12, 14.72), (.974, -.228, 0)),
    ('court-west-shelter', 'LAND', '농구장 서쪽 유리 차양', '지붕과 코트 쪽 유리 칸은 확인했습니다. 조경을 향한 서쪽 면의 재료와 창 구성, 지붕 아래 가려진 부분은 미확인입니다.', (-180.2, 87.2, 14.2), (-1, 0, 0)),
    ('court-nw-trees', 'LAND', '농구장 북서쪽 나무 아래', '항공사진에는 나무 윗부분이 보입니다. 그 아래 개별 나무의 밑동 위치와 수종·밀도는 미확인입니다.', (-176, 99.5, 14.2), (0, 0, 1)),
    ('gate-bend-bed', 'LAND', '정문 첫 굽이 안쪽 화단', '도로와 연석은 거리뷰에서 보입니다. 그 너머 녹지는 수풀에 가려 모형 비탈의 높이와 경계가 실제와 일치하는지 미확인입니다.', (90.5, 47.7, 10.2), (0, 0, 1)),
    ('gate-stone-back', 'LAND', '정문 화단의 자연석 뒤', '도로에 면한 앞면은 사진으로 확인했습니다. 뒷면의 윤곽과 각인, 수풀에 묻힌 밑동은 미확인입니다.', (91.9, 61.7, 10.64), (-.32, .947, 0)),
]


# Local plan metres: east, north. Unknown-room pins sit at their plan centres.
# These interiors were not surveyed in the two entrance walkthroughs.
ZONE2_NOTES = (
    ('lib1-vending-niche', 'LIB', (18.0, 21.35), '자판기·정수기 니치', '자판기와 정수기(19.65, 21.50)의 방향·외장, 니치와 북서쪽 벤치 치수는 도면에서만 확인됩니다.'),
    ('lib1-central-stair', 'LIB', (23.70, 20.25), 'Blue Cube 중앙 동계단', '도면에는 동계단 하나가 있습니다. 실제 단수·꺾임·상부와 옆 벽 높이는 확인되지 않습니다.'),
    ('lib1-east-gate-desk', 'LIB', (34.21, 19.33), '연결 개찰구 왼쪽 안내 데스크', '들어올 때 왼쪽의 작은 ㄷ자 형태는 현장 사용자 피드백에 따랐습니다. 가로·깊이·높이와 직원 출입 방향은 확인되지 않습니다.'),
    ('lib1-study-1-to-3', 'LIB', (8.55, 30.75), '스터디룸 1·2·3 내부', '1번 (8.55, 33.25), 2번 (8.55, 30.75), 3번 (8.55, 28.20). 개별 방의 책상 방향과 의자 수는 확인되지 않습니다.'),
    ('lib1-washrooms', 'LIB', (2.85, 25.35), '서측 남녀 화장실 내부', '여자 (2.85, 25.35)·남자 (2.85, 21.60) 화장실의 칸막이와 위생기기 배치는 확인되지 않습니다.'),
    ('lib1-west-stair', 'LIB', (3.45, 17.80), '서측 별도 계단실', '이곳은 중앙 라운지 밖의 계단실입니다. 디딤판·층참·난간은 촬영되지 않았습니다.'),
    ('lib1-lift-interior', 'LIB', (22.25, 26.45), '승강기 내부', '영상에는 승강장 문이 보입니다. 승강기 내부는 확인되지 않습니다.'),
    ('lib1-design-interior', 'LIB', (32.05, 12.90), '디자인 홍보센터 전시 선반 뒤', '유리에 면한 전시는 촬영됐습니다. 그 뒤쪽 방 배치는 확인되지 않습니다.'),
    ('lib1-south-gate-desk', 'LIB', (26.80, 8.90), '남측 개찰구 주변 데스크', '표식 위치는 개찰구 중심입니다. 입장 왼쪽 창가석은 보이며 별도 ㄷ자 데스크의 정확한 위치와 치수는 확인되지 않습니다.'),
    ('lib1-exhibition-front', 'LIB', (28.10, 25.00), 'D-Lounge 전시 전면 가동 유리', '31.50초와 32.30초에 전시 전면은 열려 있습니다. 벽 안에 수납된 가동 유리가 있는지는 확인되지 않습니다.'),
    ('lib1-northwest-service', 'LIB', (3.45, 30.80), '서북 부속실 내부', '도면에서 외곽만 확인됩니다.'),
    ('lib1-admin-archive', 'LIB', (16.85, 31.30), '행정서고 내부', '학교 안내도에서 용도와 위치만 확인됩니다.'),
    ('lib1-records', 'LIB', (17.80, 26.55), '학적서고 내부', '학교 안내도에서 용도와 위치만 확인됩니다.'),
    ('lib1-newspaper', 'LIB', (24.70, 31.55), '학보사실 내부', '학교 안내도에서 용도와 위치만 확인됩니다.'),
    ('lib1-pr-store', 'LIB', (29.05, 31.55), '홍보센터 창고 내부', '학교 안내도에서 용도와 위치만 확인됩니다.'),
    ('lib1-ambassadors', 'LIB', (33.45, 29.75), '홍보대사실 내부', '라운지에 면한 벽은 영상에 나오지만 방 안의 모습은 확인되지 않습니다.'),
    ('hq1-link-annex', 'HQ', (3.40, 17.35), '도서관 연결부 북측 부속실', '도면에 미확인 구역으로 표시돼 있으며 촬영 동선에서 방 안은 보이지 않습니다.'),
)


ZONE3_NOTES = (
    ('hq4-room405', 'HQ', (1.6, 6.55), '405호 회의실', '확인되지 않은 부분은 내부 배치와 마감입니다.'),
    ('hq4-room404', 'HQ', (5.0, 6.55), '404호 학생부처장실', '확인되지 않은 부분은 내부 배치와 마감입니다.'),
    ('hq4-room402-west', 'HQ', (11.4, 4.83), '402호 학생활동지원팀', '확인되지 않은 부분은 창구 너머 안쪽의 가구 배치입니다.'),
    ('hq4-room402-east', 'HQ', (20.9, 4.83), '402호 교육지원팀', '확인되지 않은 부분은 창구 너머 안쪽의 가구 배치입니다.'),
    ('hq4-staff-room', 'HQ', (27.45, 26.35), '관리실', '확인되지 않은 부분은 문 뒤의 배치와 마감입니다.'),
    ('hq4-room401', 'HQ', (46.8, 25.05), '401호 취업지원센터·안쪽 상담실', '확인되지 않은 부분은 전실 너머의 실내 배치입니다.'),
    ('hq4-room401-1', 'HQ', (47.65, 16.05), '401-1호 학생성공지원팀', '확인되지 않은 부분은 내부 배치와 마감입니다.'),
    ('hq4-room401-2', 'HQ', (52.25, 16.05), '401-2호 현장실습·공학기술교육혁신센터', '확인되지 않은 부분은 내부 배치와 마감입니다.'),
    ('hq4-washroom-north', 'HQ', (40.65, 18.1), '북측 여자화장실', '확인되지 않은 부분은 내부 칸막이와 기구 배치입니다.'),
    ('hq4-washroom-south', 'HQ', (40.65, 14.1), '남측 남자화장실', '확인되지 않은 부분은 내부 칸막이와 기구 배치입니다.'),
    ('hq4-lift', 'HQ', (34.9, 26.05), '승강기 내부', '확인되지 않은 부분은 승강기 안쪽의 실제 마감입니다.'),
    ('lib4-sorting-room', 'LIB', (1.93, 23.35), '도서정리실', '확인되지 않은 부분은 내부 배치와 마감입니다.'),
    ('lib4-lift', 'LIB', (22.6, 19.15), '승강기 내부', '확인되지 않은 부분은 승강기 안쪽의 실제 마감입니다.'),
    ('lib4-west-stair', 'LIB', (7.20, 9.68), '서측 비상계단과 서가 남단', '학교 안내도에는 계단실이 표시됩니다. 실내 영상에서 이 위치의 문·전실·내부 단수·손잡이를 식별할 수 없어 도면의 연속 벽을 유지했습니다.'),
    ('lib4-restroom', 'LIB', (3.60, 15.80), '서측 화장실 내부', '서가 아래 (7.20, 16.70) 입구와 정수기만 보입니다. 안쪽 꺾임의 깊이, 칸막이와 위생기기 배치는 확인되지 않습니다.'),
    ('lib4-north-vestibule', 'LIB', (17.70, 25.00), '북측 출입홀 게이트 너머', '영상은 남쪽에서 게이트를 비춥니다. 게이트와 광장문 사이의 정확한 깊이와 상부 마감은 확인되지 않습니다.'),
    ('hq4-lounge-wall', 'HQ', (39.00, 12.05), '남동 라운지 북벽', '11.75초 측면 영상은 분홍 벽과 소화기를 보여줍니다. 이 위치의 문과 벽 뒤 실내는 확인되지 않습니다.'),
    ('hq4-west-stair', 'HQ', (3.40, 16.05), '도서관 연결 서계단', '3층 방향의 실제 단높이, 두 칸막이의 손잡이 재질·접합 및 아래층 모습은 확인되지 않습니다. 미구현 층 경계는 사용자 지시에 따라 닫았습니다.'),
    ('hq4-west-window', 'HQ', (3.40, 19.66), '도서관 연결 계단 앞 큰 창', '큰 창의 위치는 사용자 제보를 따랐습니다. 창턱 높이, 창틀 분할과 실제 창 너비는 확인되지 않습니다.'),
    ('lib4-east-gate-desk', 'LIB', (34.59, 16.01), '동측 개찰구 직원 데스크', '동측 데스크 앞면은 영상에서 확인됩니다. 직원 쪽 뒷면, 실제 깊이와 출입 방향은 확인되지 않습니다.'),
    ('lib4-central-stair', 'LIB', (21.50, 12.13), '중앙 계단과 목재 벤치', '영상에는 계단 측면과 벤치가 보입니다. 전체 단수와 반층 높이, 가려진 상부 보의 접합부는 확인되지 않습니다.'),
    ('lib4-office-depth', 'LIB', (8.90, 24.00), '401호 도서관사무실 안쪽', '영상에는 개구부를 통해 보이는 전면만 나옵니다. 책상 뒤 사각지대와 깊은 곳의 가구 수·방향은 확인되지 않습니다.'),
)


# Each position is in metres on the named floor. The note describes the unseen
# part only; a partly filmed entrance or machine remains a valid landmark.
UNFILMED_ROOM = '도면에는 방이 표시됩니다. 문 뒤의 실제 내부 배치와 마감은 촬영되지 않았습니다.'
ZONE4_NOTES = {
    '3h-1f': (
        ('west-corridor', (16.35, 12.50), '서측 원거리 복도', '사진 14의 세부 촬영 지점은 추정입니다. 서쪽 끝까지 이어지는 개별 벽의 실제 길이와 개구부 위치는 확인되지 않습니다.'),
        ('west-stair', (2.35, 17.40), '서단 계단', '계단 단수와 꺾임, 난간은 촬영되지 않았습니다.'),
        ('east-stair', (98.80, 16.60), '동단 계단', '계단 단수와 꺾임, 난간은 촬영되지 않았습니다.'),
        ('central-lift', (60.50, 15.00), '중앙 코어 추정 승강기', '실제 승강기 위치와 대수, 승강장 안쪽은 확인되지 않습니다.'),
        ('cleanroom', (87.60, 18.85), '109-3호 클린룸 내부', '사진 19–21에 보이는 관찰창과 문 너머 안쪽 설비의 배치와 실제 벽 길이는 확인되지 않습니다.'),
        ('east-connector', (96.70, 12.50), '동측 2호관 방향 출입문', '사진 20–21에 출입문 두 조가 보입니다. 파란 클린룸 문에서 안쪽 문턱까지, 이어서 바깥문까지의 실제 간격을 정할 실측 기준은 보이지 않습니다.'),
        ('central-stair', (48.15, 21.94), '중앙 계단 중간참', '사진 17의 창과 계단참을 지난 다음 층의 꺾임과 상부 마감은 확인되지 않습니다.'),
        ('washrooms', (9.30, 18.85), '북측 남·여·장애인 화장실', '촬영된 전실 너머의 실제 칸막이와 기구 배치는 확인되지 않습니다.'),
        ('room101', (3.40, 7.15), '101호 여학생휴게실', UNFILMED_ROOM),
        ('room102', (12.70, 7.15), '102호 전산실습실', UNFILMED_ROOM),
        ('room104', (25.65, 7.15), '104호 첨단 강의실', UNFILMED_ROOM),
        ('room105', (39.65, 7.15), '105호 첨단 강의실', UNFILMED_ROOM),
        ('room106', (56.85, 7.15), '106호 장애학생 지원실', UNFILMED_ROOM),
        ('room107', (63.90, 7.15), '107호 상담실', UNFILMED_ROOM),
        ('room108', (73.30, 7.15), '108호 보건실', UNFILMED_ROOM),
        ('room109-1', (82.80, 7.15), '109-1호 전산실습실', UNFILMED_ROOM),
        ('service', (88.50, 7.15), '남측 설비·창고', UNFILMED_ROOM),
        ('room109-2', (95.35, 7.15), '109-2호 전산실습실', UNFILMED_ROOM),
        ('room114', (16.25, 18.85), '114호 세미나실', UNFILMED_ROOM),
        ('room103', (25.65, 18.85), '103호 첨단 강의실', UNFILMED_ROOM),
        ('service-north', (41.70, 18.85), '정수기 배면 관리·부속실', UNFILMED_ROOM),
        ('room112', (59.25, 18.85), '112호 총학생회실', UNFILMED_ROOM),
        ('room111', (66.80, 18.85), '111호 총학생회실', UNFILMED_ROOM),
        ('room110-2', (71.45, 18.85), '110-2호 컴퓨터공학부 학회실', UNFILMED_ROOM),
        ('room110-1', (77.90, 18.85), '110-1호 공동 훈련센터', UNFILMED_ROOM),
    ),
    '4h-1f': (
        ('r109', (5.06, 37.09), '109호 실내', '공사 도면 I-004에 11.20 × 8.20 m가 기재되어 있습니다. 준공 뒤의 실측 치수와 설비 배치는 촬영되지 않았습니다.'),
        ('r109-store', (5.06, 44.09), '109호 북측 준비실', '준비실 안쪽 배치와 마감은 촬영되지 않았습니다.'),
        ('northwest-labs', (5.06, 53.45), '북서 실습실 구간', '복도에서 문 뒤의 실내 구획과 설비 배치를 확인할 수 없습니다.'),
        ('northeast-labs', (16.42, 45.49), '북동 실습실 구간', '복도에서 문 뒤의 실내 구획과 설비 배치를 확인할 수 없습니다.'),
        ('southeast-labs', (16.42, 14.67), '남동 강의·실습실 구간', '닫힌 실내의 가구와 설비 배치는 촬영되지 않았습니다.'),
        ('southeast-service', (17.12, 3.11), '남동단 보조실', '문 뒤의 실내 배치와 마감은 촬영되지 않았습니다.'),
        ('washroom-w', (2.40, 18.80), '여자 화장실', '안쪽 칸막이와 위생 기구 배치는 촬영되지 않았습니다.'),
        ('washroom-m', (2.40, 22.10), '남자 화장실', '안쪽 칸막이와 위생 기구 배치는 촬영되지 않았습니다.'),
        ('robot-south', (5.06, 5.20), '로봇방 남단', '사진 85에서 보이지 않는 남쪽 안쪽의 강의석과 장비 수를 확인할 수 없습니다.'),
        ('lift-inside', (10.25, 62.65), '북측 코어 승강기 내부', '영상은 승강장 문 앞을 보여 줍니다. 승강기 안쪽 뒷벽과 마감은 촬영되지 않았습니다.'),
        ('booth-track', (6.80, 18.37), '라운지 부스 01–04', '사진 84와 영상 46.5초에는 레일과 손잡이가 보입니다. 세 짝을 실제 여는 방향과 최대 이동 거리는 촬영되지 않았습니다.'),
        ('robot-window', (9.35, 13.50), '로봇방 관찰창', '사진 85의 원근에 맞췄습니다. 실제 문설주 폭과 복도 길이 방향의 창 중심까지 거리를 확정할 실측 기준은 보이지 않습니다.'),
        ('stair-wall-back', (6.00, 24.40), '중앙계단 남측 마감벽 뒤', '영상 37.25–37.75초에 안내판 벽과 계단 옆벽의 마감이 이어집니다. 그 뒤쪽의 깊이와 내부 구성은 촬영되지 않았습니다.'),
        ('rear-stair-level', (0.76, 30.40), '운동장 후문 하단 문턱', '사진 86과 영상 38.5–39.0초에 중앙 로비의 주황 안내판 오른쪽에서 서쪽으로 내려가 수평참과 후문 유리문에 이르는 동선이 보입니다. 실제 하행 단수, 전체 낙차와 하단 문턱의 절대 표고는 확인되지 않습니다.'),
    ),
    '4h-6f': (
        ('central-stair', (6.30, 27.00), '중앙 계단 아래쪽', '영상 3.5–6.5초에는 위쪽 평탄부, 검은 난간과 서측 창이 보입니다. 아래층까지의 단수와 아래쪽 계단참 깊이는 확인되지 않습니다.'),
        ('east-clubs', (14.55, 27.00), 'CCC 등 동측 동아리실 내부', '복도에서 문과 프레임을 촬영했습니다. 동아리실 안쪽의 칸막이와 가구 배치는 확인되지 않습니다.'),
        ('west-clubs', (7.00, 36.20), '서측 동아리실 내부', '복도에서 문과 프레임을 촬영했습니다. 동아리실 안쪽의 칸막이와 가구 배치는 확인되지 않습니다.'),
        ('roof-equipment', (15.00, 55.00), '옥상 동측 실외기 구간', '메시 울타리 너머 실외기 뒷면과 배관 배치는 확인되지 않습니다.'),
        ('roof-west', (7.00, 55.00), '옥상 서측 화단', '영상 28–30초에 세로 골 패널 너머 윤곽만 보입니다. 화단 안쪽과 외벽이 만나는 부분은 확인되지 않습니다.'),
        ('roof-south', (10.80, 4.36), '남측 옥상', '남단 비상문 너머의 옥상 바닥과 시설은 촬영되지 않았습니다.'),
        ('lift-inside', (10.20, 61.70), '북측 전망 승강기 내부', '영상 45.5–49초에는 열린 금속문과 후면 유리·보강재가 보입니다. 양 측벽의 마감과 내부 버튼 배열은 가려져 있습니다.'),
        ('south-exit', (10.80, 8.00), '남단 비상문', '영상 첫 장면의 원경만 있습니다. 문 반대편의 동선과 문턱 높이는 확인되지 않습니다.'),
    ),
    '6h-1f': (
        ('vestibule', (88.00, 13.00), '동측 정문 방풍실 옆문', '영상 1.0–1.6초의 어두운 유리문과 손잡이는 보입니다. 문 뒤 (88.00, 14.00)의 용도와 깊이, 실제 문 유효 폭은 확인되지 않습니다.'),
        ('east-lifts', (76.20, 13.77), '동측 1번 승강장', '승강기 두 대는 사용자 확인 사항입니다. 복도에 가까운 두 번째 문의 정확한 중심과 유효 폭은 확인되지 않습니다.'),
        ('west-lifts', (23.70, 13.535), '서측 2번 승강장', '승강기 두 대는 사용자 확인 사항입니다. 복도에 가까운 두 번째 문의 정확한 중심과 유효 폭은 확인되지 않습니다.'),
        ('west-stair', (13.50, 18.85), '서측 계단 반층참', '반층참 너머의 계단과 위층 접속부는 촬영되지 않았습니다.'),
        ('east-stair', (83.10, 18.60), '동측 계단 반층참', '반층참 너머의 계단과 위층 접속부는 촬영되지 않았습니다.'),
        ('south-west', (6.50, 9.70), '서측 남쪽 강의실', UNFILMED_ROOM),
        ('south-centre', (35.00, 9.70), '중앙 남측 강의실', UNFILMED_ROOM),
        ('south-east1', (57.50, 9.70), '중동부 남측 강의실 서쪽 문', UNFILMED_ROOM),
        ('south-east2', (67.50, 9.70), '중동부 남측 강의실 동쪽 문', UNFILMED_ROOM),
        ('north-west', (5.50, 12.50), '서측 북쪽 실', UNFILMED_ROOM),
        ('north-centre1', (42.50, 12.50), '중동부 북측 실 1', UNFILMED_ROOM),
        ('north-centre2', (48.00, 12.50), '중동부 북측 실 2', UNFILMED_ROOM),
        ('north-centre3', (55.00, 12.50), '중동부 북측 실 3', UNFILMED_ROOM),
        ('north-centre4', (62.00, 12.50), '중동부 북측 실 4', UNFILMED_ROOM),
        ('west-service', (17.50, 16.00), '서측 보조실', '도면의 보조실에 출입하는 모습과 내부 배치는 확인되지 않았습니다.'),
        ('southwest-room', (22.50, 5.95), '서남부 강의실', UNFILMED_ROOM),
        ('northwest-service', (28.00, 16.25), '북측 보조실', UNFILMED_ROOM),
        ('washroom-east', (71.25, 16.25), '동중부 화장실', '영상 17–22초는 복도 쪽 출입구를 보여 줍니다. 실제 안쪽 깊이, 칸막이와 기구 배치는 확인되지 않았습니다. 모델의 차폐벽은 미구현 경계입니다.'),
        ('washroom-west', (33.50, 16.25), '서중부 화장실', '영상 40–43초는 복도 쪽 출입구를 보여 줍니다. 실제 안쪽 깊이, 칸막이와 기구 배치는 확인되지 않았습니다. 모델의 차폐벽은 미구현 경계입니다.'),
        ('openlab-west', (40.90, 9.70), '중앙 오픈랩 서쪽', '복도에서 보이는 유리 바깥 면 너머, 실험실 안쪽 깊이와 설비 배치는 확인되지 않습니다.'),
        ('openlab-east', (45.60, 9.70), '중앙 오픈랩 동쪽', '복도에서 보이는 D 로고 유리문 너머, 실험실 안쪽 깊이와 설비 배치는 확인되지 않습니다.'),
    ),
}


def zone2_records():
    return indoor_records(ZONE2_NOTES, {'LIB': ('lib-1f', .83, -8.334, .03),
                                       'HQ': ('1h-1f', 36.83, 7.05, .03)})


def zone3_records():
    return indoor_records(ZONE3_NOTES, {'LIB': ('lib-4f', .83, .743, 13.03754),
                                       'HQ': ('1h-4f', 36.83, 7.05, 13.51510)})


def indoor_records(notes, origins, angle=0):
    # plan_registration.js uses east/north; native annotations are Blender Z-up.
    rows = []
    cs, sn = math.cos(angle), math.sin(angle)
    for key, owner, (x, y), title, note in notes:
        floor, east, north, base = origins[owner]
        xy = ', '.join(f'{v:.2f}' if round(v, 2) == v else str(v) for v in (x, y))
        detail = f'근거 사진·영상 없음 (확인 필요) · {floor} 도면 ({xy}) m. {note}'
        rows.append(dict(id=key, group=owner, title=title, detail=detail, previous_detail=note,
                         position=(east+cs*x-sn*y, north+sn*x+cs*y, round(base+1.30, 5)), normal=(sn, -cs, 0),
                         status='partial', sources=[]))
    return rows


def zone4_records(floors=None):
    # The raw campus build precedes the floor-model export. Use the same
    # court-door anchor as plan_registration.js when no export is available.
    if floors is None:
        angle = 2.918426 - math.pi
        cs, sn = math.cos(angle), math.sin(angle)
        floors = {
            '3h-1f': dict(origin=(-41.33, 65.17, 12.53), angle=0),
            '4h-1f': dict(origin=(-67, 25, 12.85), angle=0),
            '4h-6f': dict(origin=(-67, 25, 30.55), angle=0),
            '6h-1f': dict(origin=(-144.1474-cs*15.8+sn*2.2, 112.6982-sn*15.8-cs*2.2, 12.73), angle=angle),
        }
    rows = []
    for fid, entries in ZONE4_NOTES.items():
        if fid not in floors:
            continue
        owner = 'H' + fid.split('h-', 1)[0]
        notes = [(f'{fid}-{key}', owner, point, title, note) for key, point, title, note in entries]
        registration = floors[fid]
        placed = indoor_records(notes, {owner: (fid, *registration['origin'])}, registration['angle'])
        for row, (_, point, _, _) in zip(placed, entries):
            row.update(floor=fid, plan_position=point)
        rows.extend(placed)
    return rows


def zone5_records():
    """Keep the uncertainty on the surveyed camera station, outside building meshes."""
    src = Path(__file__).resolve().parent
    cameras = json.loads((src / 'viewer' / 'outdoor_photos.json').read_text(encoding='utf-8'))
    with (src / 'photo-survey.tsv').open(encoding='utf-8', newline='') as table:
        survey = {int(row['id']): row for row in csv.DictReader(table, delimiter='\t')}
    result = []
    for camera in cameras:
        number = camera['id']
        row = survey[number]
        if row['status'] != '추정':
            continue
        east, south, ground = camera['position']
        detail = (f"근거 사진·영상 없음 (확인 필요) · 사진 {number:02d}의 정확한 촬영점. "
                  f"항공사진 추정 위치 ({row['x']}, {row['y']}) px. {row['note']}")
        result.append(dict(id=f'zone5-photo-{number:02d}', group='SITE', title=f"{number:02d} · {row['place']} 촬영점",
                           detail=detail, previous_detail=row['note'], position=(east, -south, ground + .35),
                           normal=(0, 0, 1), status='partial', sources=[]))
    # Place these at visible boundaries or observation points. The hidden
    # structure and individual trunks have no surveyed world coordinates.
    boundaries = (
        ('scan-w03', '4호관 남측 보행로 아래', (-41.60, 23.57, 11.35),
         'B(-41.60, 23.57, 11.35). 사진 59·60과 4호관 옆길 영상 18–32초는 상부 접근로와 옆벽을 보여 줍니다. '
         '광장 보도 아래의 지반 접합, 옆벽 안쪽과 하부 마감은 촬영되지 않았습니다.'),
        ('f04-west-wall-tree', '8호관 서문 담장 뒤 줄기와 벽 하부', (-117.16, 24.79, -.12),
         '사진 61·64와 8호관엘베입구와계단.mp4 66~72초에도 이 줄기의 밑동과 담장 뒤 지반은 가려집니다. '
         '접합 위치와 마감은 모형의 보도와 벽 하단에 맞췄으며 실제 높이·재료는 미확인입니다.'),
        ('south-gate-west-foot', '남문 서측 석재 문기둥 기단', (36.63, -9.17, .01),
         '1호관 정문 영상 0~1초에 남문이 보입니다. 역광으로 서측 기둥 밑과 '
         '화단이 맞닿는 실제 모양, 기단의 깊이와 마감은 확인할 수 없습니다.'),
        ('hq-street-10', '1호관 남문 도로 쪽 가로수열 동쪽 끝', (92.0, 18.5, 3.66),
         '월드 (92.00, 18.50) m, 기존 모형 지면 높이 3.31 m입니다. 1호관 정문 영상 2~6초에 '
         '가로수열은 보이지만 차양에 가려진 동쪽 끝 개별 줄기의 위치와 높이는 확인할 수 없습니다.'),
        ('terrace-west', '도서관 테라스 서쪽 데크 끝', (7.4, -2.9, .38),
         '월드 (7.4, -2.9) m는 모델의 서쪽 데크 끝입니다. 1호관 정문 영상 13초의 '
         '관찰 위치 (32.63, -3.084) m에서 보이는 회색 구조물은 수목에 가려집니다. '
         '담장 전체 길이·높이, 뒤쪽 연결부와 실제 위치를 확인할 수 없습니다. '
         'F25-EXT 실외 조준점 B(9.48, -0.33, 2.29)에서 보이는 서쪽 벽 바깥 '
         'B(5.6, 0.0, 0.72) 부근은 1호관 정문 영상과 도서관 1층 영상 모두 하부 접합을 보여 주지 않습니다.'),
        ('h7-woodland-ground', '7호관 앞마당에서 본 산쪽 수목', (-137.1, 155.8, 21.7),
         '월드 (-137.1, 155.8) m는 사진 44번 관찰 위치입니다. 사진 42·44와 농구장→7호관 '
         '영상 54~61초에는 수관 윤곽이 보입니다. 잎에 가린 각 줄기의 밑동과 실제 지면 높이, '
         '개별 수종과 수고는 확인할 수 없습니다. 북쪽 건물과 숲이 만나는 월드 (-154, 187) m '
         '부근은 지표 경계, 가려진 건물 내측 마감과 보행로 유무도 확인할 수 없습니다.'),
        ('z06-hill-ground', '7호관 뒤 산쪽 지면', (-142.50, 214.50, 38.24),
         'Z06 월드 (-142.50, 214.50, 38.24) m. 사진 42·44와 농구장에서 7호관으로 가는 '
         '영상은 앞마당에서 본 수관을 보여 줍니다. 산쪽 지면의 재질·실제 경사는 확인할 수 없습니다.'),
    )
    for key, title, position, note in boundaries:
        result.append(dict(id=f'zone5-{key}', group='SITE', title=title, position=position, normal=(0, 0, 1),
                           detail=f'근거 사진·영상 없음 (확인 필요) · {note}', previous_detail=note,
                           status='partial', sources=[]))
    return result


def records():
    keys = ('id', 'group', 'title', 'detail', 'position', 'normal')
    path = Path(__file__).with_name('social-review.json')
    reviews = json.loads(path.read_text(encoding='utf-8-sig'))
    by_id = {review['id']: review for review in reviews}
    if len(by_id) != len(reviews) or set(by_id) != {marker[0] for marker in MARKERS}:
        raise ValueError('사진 재조사 목록의 표식 범위가 기존 31곳과 일치하지 않습니다.')
    result = []
    for marker in MARKERS:
        item = dict(zip(keys, marker))
        review = by_id[item['id']]
        if review['status'] == 'confirmed':
            continue
        if review['status'] not in ('unknown', 'partial') or not review['detail'].strip():
            raise ValueError(f"재조사 결과를 확인하세요: {item['id']}")
        item['previous_detail'] = item['detail']
        item['detail'] = review['detail']
        item['status'] = review['status']
        item['sources'] = review['sources']
        if item['id'] in ('gate-bend-bed', 'gate-stone-back'):
            item['area'] = 'GATE'
        result.append(item)
    return result + zone2_records() + zone3_records() + zone4_records() + zone5_records()


def apply_zone2(roots):
    apply(roots, active=zone2_records(), prefixes=('lib1-', 'hq1-link-'))


def apply_zone3(roots):
    apply(roots, active=zone3_records(), prefixes=('lib4-', 'hq4-'))


def apply_zone4(roots, floors):
    prefixes = tuple(fid + '-' for fid in ZONE4_NOTES if fid in floors)
    if prefixes:
        apply(roots, active=zone4_records(floors), prefixes=prefixes)


def apply_zone5(roots):
    apply(roots, active=zone5_records(), prefixes=('zone5-',))


def apply(roots, active=None, prefixes=()):
    import bpy
    from mathutils import Vector

    bpy.context.view_layer.update()
    collection = bpy.data.collections.get('사진 대조 · 미확인 위치')
    if collection is None:
        collection = bpy.data.collections.new('사진 대조 · 미확인 위치')
        bpy.context.scene.collection.children.link(collection)
    existing = {obj.get('annotation_id'): obj for obj in collection.objects}
    if prefixes:
        existing = {key: obj for key, obj in existing.items() if key and key.startswith(prefixes)}
    if active is None:
        active = records()
    active_ids = {item['id'] for item in active}
    for key, obj in existing.items():
        if obj.get('component_role') == 'uncertainty_annotation' and key not in active_ids:
            bpy.data.objects.remove(obj, do_unlink=True)
    for item in active:
        key, group, title, detail, position, normal = (
            item[field] for field in ('id', 'group', 'title', 'detail', 'position', 'normal'))
        root = roots[group]
        marker = existing.get(key)
        if marker is None:
            marker = bpy.data.objects.new(f'미확인 · {title}', None)
            collection.objects.link(marker)
        marker.parent = root
        marker.location = root.matrix_world.inverted() @ Vector(position)
        marker.empty_display_type = 'CIRCLE'
        marker.empty_display_size = 0.42
        local_normal = root.matrix_world.to_3x3().inverted() @ Vector(normal)
        marker.rotation_euler = local_normal.to_track_quat('Z', 'Y').to_euler()
        marker['component_role'] = 'uncertainty_annotation'
        marker['annotation_id'] = key
        marker['annotation_group'] = group
        if 'floor' in item:
            marker['annotation_floor'] = item['floor']
            marker['annotation_plan_position'] = list(item['plan_position'])
        if key in ('gate-bend-bed', 'gate-stone-back'):
            marker['annotation_area'] = 'GATE'
        marker['annotation_title'] = title
        marker['annotation_detail'] = detail
        marker['annotation_previous_detail'] = item['previous_detail']
        marker['annotation_status'] = item['status']
        marker['annotation_sources'] = json.dumps(item['sources'], ensure_ascii=False)
        marker['annotation_normal'] = list(normal)
    bpy.context.view_layer.update()

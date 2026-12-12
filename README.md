# ARDMU · 동양미래대학교 3D 캠퍼스

**[3D 캠퍼스 열기](https://hoin1357.github.io/ARDMU/campus-walk/)** · [웹사이트 홈](https://hoin1357.github.io/ARDMU/) · [실내 평면도](https://hoin1357.github.io/ARDMU/동양미래대%20실내%20구조도.html)

PC와 휴대폰 브라우저에서 설치 없이 동양미래대학교 구로 캠퍼스를 둘러볼 수 있습니다. 광장에서 건물 안까지 걸어 들어가거나 하늘에서 주변 거리를 내려다보세요.

[![동양미래대학교 3D 캠퍼스의 낮 전경](preview/day.webp)](https://hoin1357.github.io/ARDMU/campus-walk/)

## 바로 걸어보기

[동그래와 산책](https://hoin1357.github.io/ARDMU/campus-walk/?mode=walk&start=main&avatar=donggrae) · [저녁 광장](https://hoin1357.github.io/ARDMU/campus-walk/?mode=walk&start=main&time=evening) · [한볕뜰 물길](https://hoin1357.github.io/ARDMU/campus-walk/?mode=walk&start=plaza-water) · [3호관 입구](https://hoin1357.github.io/ARDMU/campus-walk/?mode=walk&start=floor-review-3h-1f)

화면 아래에서 **1인칭 걷기**를 선택한 뒤 **출발 위치**를 바꿀 수 있습니다. 오른쪽 위 달과 해 버튼으로 저녁과 낮을 전환합니다.

| 동작 | PC | 휴대폰 |
| --- | --- | --- |
| 둘러보기 | 드래그로 회전, 휠로 확대·축소 | 한 손가락으로 회전, 두 손가락으로 확대·축소 |
| 걷기 | WASD 또는 방향키로 이동, 드래그로 시점 변경 | 왼쪽 조이스틱으로 이동, 화면을 드래그해 시점 변경 |
| 문 열기·승강기 호출 | E 또는 화면 버튼 | 문 앞에 나타나는 버튼 |
| 비행 | Space 상승, Shift 하강, X 착지 | 비행 버튼을 누른 뒤 상승·하강·착지 |

## 구현 범위

1–8호관과 도서관의 외관, 1·3·4·6·8호관과 도서관의 12개 층에 걸친 실내 공간을 둘러볼 수 있습니다. 2·5·7호관은 현관 안쪽까지 추정해 만들었고, 8호관 2–4층은 일부 구역만 구현했습니다.

남녀 화장실 8곳은 스케치를 바탕으로 배치했습니다. 실제 치수와 다를 수 있으며, 저녁 조명과 사진에서 확인되지 않은 주변 건물의 일부 외관은 추정했습니다.

[지도·건물 자료 출처](campus-walk/dist/context-sources.json) · [층별 실내 보기](https://hoin1357.github.io/ARDMU/campus-review-v34/dist/) · [전체 평면도 PDF](https://hoin1357.github.io/ARDMU/동양미래대%20실내%20평면도.pdf)

## 내 컴퓨터에서 실행하기

저장소를 내려받고 루트 폴더에서 Python 3으로 다음 명령을 실행한 뒤 [로컬 뷰어](http://localhost:8000/)를 엽니다.

```sh
python campus-walk/tools/assemble-campus.py
python -m http.server 8000 --directory campus-walk/dist
```
